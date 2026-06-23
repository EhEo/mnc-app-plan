# BMS 인원계획(L Plan) 생산직 자동 산출 엔진 (핵심)
# FORMULA-L1: req_hours(ws, item, m) = prod_qty / UPH(ws, item)
# FORMULA-L2: total_hours(ws, m) = SUM(req_hours)
# FORMULA-L3: direct_headcount(ws, m) = total_hours / (daily_hours * monthly_days) * labor_coef
# FORMULA-L4: dept_direct(dept, m) = SUM(direct_headcount)
# FORMULA-L5: labor_cost = headcount * salary * (1 + insurance_rate)
from decimal import Decimal
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.engine.base import BaseEngine
from app.models.plan import PlanProduction, PlanLaborDirect
from app.models.master import WsUph, Workstation, Item


class LaborEngine(BaseEngine):
    """생산계획(P Plan) → 생산직 인원 자동 산출"""

    async def calculate(self, db: AsyncSession, version_id: int, year: int) -> dict:
        # P Plan 데이터 조회
        prod_result = await db.execute(
            select(PlanProduction).where(PlanProduction.version_id == version_id, PlanProduction.year == year)
        )
        prod_list = prod_result.scalars().all()

        # 작업장×월별 필요시간 집계
        ws_hours: dict = {}  # (workstation_id, month) -> total_hours
        for prod in prod_list:
            qty = prod.override_qty if prod.override_qty else prod.plan_qty
            if qty == 0:
                continue

            # 해당 품목의 모든 UPH 레코드 조회
            uph_result = await db.execute(
                select(WsUph).where(WsUph.item_id == prod.item_id)
            )
            uph_records = uph_result.scalars().all()

            for uph_rec in uph_records:
                if uph_rec.uph and uph_rec.uph > 0:
                    req_hours = Decimal(str(qty)) / uph_rec.uph
                    key = (uph_rec.workstation_id, prod.month)
                    ws_hours[key] = ws_hours.get(key, Decimal("0")) + req_hours

        # 작업장별 필요인원 산출
        results = []
        for (ws_id, month), total_hours in ws_hours.items():
            ws = await db.get(Workstation, ws_id)
            if not ws:
                continue

            daily_hours = ws.daily_hours or Decimal("24")
            monthly_days = ws.monthly_days or Decimal("26")
            labor_coef = Decimal("1.0")  # 공수계수 (추후 공정에서 가져오도록 확장)

            if daily_hours > 0 and monthly_days > 0:
                headcount = total_hours / (daily_hours * monthly_days) * labor_coef
            else:
                headcount = Decimal("0")

            # 기존 레코드 갱신 또는 생성
            existing = await db.execute(
                select(PlanLaborDirect).where(
                    PlanLaborDirect.version_id == version_id,
                    PlanLaborDirect.workstation_id == ws_id,
                    PlanLaborDirect.year == year,
                    PlanLaborDirect.month == month,
                )
            )
            existing_rec = existing.scalar_one_or_none()

            if existing_rec:
                existing_rec.required_hours = total_hours
                existing_rec.required_headcount = headcount
            else:
                db.add(PlanLaborDirect(
                    version_id=version_id,
                    workstation_id=ws_id,
                    year=year,
                    month=month,
                    required_hours=total_hours,
                    required_headcount=headcount,
                ))
            results.append({"ws_id": ws_id, "month": month, "hours": float(total_hours), "headcount": float(headcount)})

        return {"calculated": len(results)}
