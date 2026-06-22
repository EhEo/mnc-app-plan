# BMS 생산계획(P Plan) 자동 산출 엔진
# FORMULA-P1: prod_qty = sales_qty / (utilization * cumulative_yield)
# FORMULA-P2: equip_hours = prod_qty * cycle_time / cavity / 3600
# FORMULA-P3: equip_count = equip_hours / (daily_hours * monthly_days)
from decimal import Decimal
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.engine.base import BaseEngine
from app.models.plan import PlanSales, PlanProduction
from app.models.master import Item, ItemRouting, Process, Workstation


class ProductionEngine(BaseEngine):
    """매출계획(S Plan) → 생산계획(P Plan) 자동 산출"""

    async def calculate(self, db: AsyncSession, version_id: int, year: int) -> dict:
        sales_result = await db.execute(
            select(PlanSales).where(PlanSales.version_id == version_id, PlanSales.year == year)
        )
        sales_list = sales_result.scalars().all()

        results = []
        for sale in sales_list:
            item = await db.get(Item, sale.item_id)
            if not item:
                continue

            # 공정 누적 수율 계산
            routing_result = await db.execute(
                select(ItemRouting, Process).join(Process, ItemRouting.process_id == Process.id)
                .where(ItemRouting.item_id == item.id)
                .order_by(ItemRouting.sequence)
            )
            routings = routing_result.all()
            cum_yield = Decimal("1.0")
            for routing, process in routings:
                cum_yield *= process.std_yield if process.std_yield is not None else Decimal("1.0")

            # 가동률
            utilization = item.standard_utilization_rate if item.standard_utilization_rate is not None else Decimal("0.93")

            # ── FORMULA-P1: 생산수량 ──
            sales_qty = Decimal(str(sale.qty))
            if utilization > 0 and cum_yield > 0:
                prod_qty = int((sales_qty / (utilization * cum_yield)).to_integral_value(rounding="ROUND_CEILING"))
            else:
                prod_qty = sale.qty

            # ── FORMULA-P2: 설비 소요시간 ──
            cycle_time = item.standard_cycle_time if item.standard_cycle_time is not None else Decimal("0")
            cavity = Decimal(str(item.cavity)) if item.cavity else Decimal("1")
            equip_hours = (
                Decimal(str(prod_qty)) * cycle_time / cavity / Decimal("3600")
                if cycle_time > 0 else Decimal("0")
            )

            # ── FORMULA-P3: 필요 설비 대수 (첫 번째 공정 작업장 기준) ──
            daily_hours = Decimal("24")
            monthly_days = Decimal("26")
            if routings:
                first_process_id = routings[0][1].id
                ws_result = await db.execute(
                    select(Workstation).where(Workstation.process_id == first_process_id).limit(1)
                )
                ws = ws_result.scalar_one_or_none()
                if ws:
                    daily_hours = ws.daily_hours if ws.daily_hours is not None else Decimal("24")
                    monthly_days = ws.monthly_days if ws.monthly_days is not None else Decimal("26")
            denom = daily_hours * monthly_days
            equip_count = equip_hours / denom if denom > 0 else Decimal("0")

            # 기존 P Plan 조회/갱신
            existing_result = await db.execute(
                select(PlanProduction).where(
                    PlanProduction.version_id == version_id,
                    PlanProduction.item_id == item.id,
                    PlanProduction.year == year,
                    PlanProduction.month == sale.month,
                )
            )
            existing = existing_result.scalar_one_or_none()

            if existing:
                existing.plan_qty = prod_qty
                existing.equipment_hours = equip_hours
                existing.equip_count = equip_count
            else:
                db.add(PlanProduction(
                    version_id=version_id,
                    item_id=item.id,
                    year=year,
                    month=sale.month,
                    plan_qty=prod_qty,
                    equipment_hours=equip_hours,
                    equip_count=equip_count,
                ))
            results.append({
                "item_id": item.id,
                "month": sale.month,
                "prod_qty": prod_qty,
                "equip_hours": float(equip_hours),
                "equip_count": float(equip_count),
            })

        return {"calculated": len(results), "results": results}
