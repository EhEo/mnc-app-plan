# BMS 외주계획(O Plan) 자동 산출 엔진
# FORMULA-O1: outsourced_item(sales) = WHERE item.outsourcing_flag = TRUE
# FORMULA-O2: out_qty = sales_qty
# FORMULA-O3: out_amount = qty * item.outsourcing_unit_price
from decimal import Decimal

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.engine.base import BaseEngine
from app.models.plan import PlanSales, PlanOutsourcing
from app.models.master import Item, ItemRouting


class OutsourcingEngine(BaseEngine):
    """매출계획(S Plan) → 외주계획(O Plan) 자동 산출"""

    async def calculate(self, db: AsyncSession, version_id: int, year: int) -> dict:
        # S Plan 데이터 조회
        sales_result = await db.execute(
            select(PlanSales).where(
                PlanSales.version_id == version_id,
                PlanSales.year == year,
            )
        )
        sales_list = sales_result.scalars().all()

        count = 0
        for sales in sales_list:
            item = await db.get(Item, sales.item_id)
            if not item or not item.outsourcing_flag:
                continue

            # 외주 단가 (없으면 0)
            unit_price = Decimal(str(item.outsourcing_unit_price or 0))
            qty = Decimal(str(sales.qty or 0))
            amount = qty * unit_price

            # 품목의 공정 라우팅 조회
            routing_result = await db.execute(
                select(ItemRouting).where(ItemRouting.item_id == sales.item_id)
            )
            routings = routing_result.scalars().all()

            if not routings:
                # 라우팅이 없으면 process_id=None 으로 단일 레코드 생성 불가
                # → 최소한의 레코드라도 보존 (process_id 필수이므로 skip)
                continue

            for routing in routings:
                # upsert: version_id + item_id + process_id + year + month
                existing = await db.execute(
                    select(PlanOutsourcing).where(
                        PlanOutsourcing.version_id == version_id,
                        PlanOutsourcing.item_id == sales.item_id,
                        PlanOutsourcing.process_id == routing.process_id,
                        PlanOutsourcing.year == year,
                        PlanOutsourcing.month == sales.month,
                    )
                )
                existing_rec = existing.scalar_one_or_none()

                if existing_rec:
                    existing_rec.qty = int(qty)
                    existing_rec.unit_price_usd = unit_price
                    existing_rec.amount_usd = amount
                else:
                    db.add(PlanOutsourcing(
                        version_id=version_id,
                        item_id=sales.item_id,
                        process_id=routing.process_id,
                        year=year,
                        month=sales.month,
                        qty=int(qty),
                        unit_price_usd=unit_price,
                        amount_usd=amount,
                    ))
                count += 1

        return {"calculated": count}
