# BMS 자재계획(M Plan) 자동 산출 엔진
# FORMULA-M1: material_kg = prod_qty * shot_weight
# FORMULA-M2: by_material(mat, m) = SUM(material_kg for items grouped by material_id)
# FORMULA-M3: material_cost = qty_kg * price_per_kg
from decimal import Decimal
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.engine.base import BaseEngine
from app.models.plan import PlanProduction, PlanMaterial
from app.models.master import Item, Material


class MaterialEngine(BaseEngine):
    """생산계획(P Plan) → 자재계획(M Plan) 자동 산출"""

    async def calculate(self, db: AsyncSession, version_id: int, year: int) -> dict:
        # P Plan 데이터 조회
        prod_result = await db.execute(
            select(PlanProduction).where(PlanProduction.version_id == version_id, PlanProduction.year == year)
        )
        prod_list = prod_result.scalars().all()

        # 자재ID×월별 소요 집계
        material_usage: dict = {}  # (material_id, month) -> total_kg
        for prod in prod_list:
            item = await db.get(Item, prod.item_id)
            if not item or not item.weight_shot or not item.material_id:
                continue
            qty = prod.override_qty if prod.override_qty is not None else prod.plan_qty
            usage_kg = Decimal(str(qty)) * item.weight_shot
            key = (item.material_id, prod.month)
            material_usage[key] = material_usage.get(key, Decimal("0")) + usage_kg

        # 자재별 단가 조회 및 저장
        for (mat_id, month), total_kg in material_usage.items():
            material = await db.get(Material, mat_id)

            price_per_kg = float(material.price_usd_per_kg) if material else 0
            amount = float(total_kg) * price_per_kg

            existing = await db.execute(
                select(PlanMaterial).where(
                    PlanMaterial.version_id == version_id,
                    PlanMaterial.material_id == mat_id,
                    PlanMaterial.year == year,
                    PlanMaterial.month == month,
                )
            )
            existing_rec = existing.scalar_one_or_none()

            if existing_rec:
                existing_rec.qty_kg = total_kg
                existing_rec.amount_usd = amount
            else:
                db.add(PlanMaterial(
                    version_id=version_id,
                    material_id=mat_id,
                    year=year,
                    month=month,
                    qty_kg=total_kg,
                    unit_price_usd_per_kg=price_per_kg,
                    amount_usd=amount,
                ))

        return {"calculated": len(material_usage)}
