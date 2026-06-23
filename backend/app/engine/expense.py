# BMS 비용계획(E Plan) 자동 산출 엔진
# FORMULA-E1: COGS 원재료비 = SUM(plan_material.amount_usd) by month
# FORMULA-E2: COGS 인건비 = SUM(plan_labor_fixed.cost_usd) by month
# FORMULA-E3: COGS 외주가공비 = SUM(plan_outsourcing.amount_usd) by month
# FORMULA-E4: COGS 비율항목 = total_revenue * ratio_pct / 100
# FORMULA-E5: 감가상각비 = total_usd / (useful_life_years * 12)
# FORMULA-E6: SGA 비율항목 = total_revenue * ratio_pct / 100
from decimal import Decimal

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from app.engine.base import BaseEngine
from app.models.plan import (
    PlanMaterial,
    PlanLaborFixed,
    PlanOutsourcing,
    PlanInvestment,
    PlanSales,
    PlanExpense,
)
from app.models.master import Ratio


class ExpenseEngine(BaseEngine):
    """상위 계획들 → 비용계획(E Plan) 자동 집계 산출"""

    async def _upsert_expense(
        self,
        db: AsyncSession,
        version_id: int,
        category: str,
        account: str,
        year: int,
        month: int,
        amount: Decimal,
        source: str = "auto",
    ) -> bool:
        """PlanExpense upsert 헬퍼. 레코드 존재하면 갱신, 없으면 생성."""
        existing = await db.execute(
            select(PlanExpense).where(
                PlanExpense.version_id == version_id,
                PlanExpense.category == category,
                PlanExpense.account == account,
                PlanExpense.year == year,
                PlanExpense.month == month,
            )
        )
        rec = existing.scalar_one_or_none()
        if rec:
            rec.amount_usd = amount
            return True
        db.add(PlanExpense(
            version_id=version_id,
            category=category,
            account=account,
            year=year,
            month=month,
            amount_usd=amount,
            source=source,
        ))
        return True

    async def calculate(self, db: AsyncSession, version_id: int, year: int) -> dict:
        count = 0

        # ── 1. COGS 원재료비: PlanMaterial 집계 ──
        mat_result = await db.execute(
            select(PlanMaterial.month, func.sum(PlanMaterial.amount_usd))
            .where(
                PlanMaterial.version_id == version_id,
                PlanMaterial.year == year,
            )
            .group_by(PlanMaterial.month)
        )
        for month, total in mat_result.all():
            await self._upsert_expense(
                db, version_id, "COGS", "원재료비", year, month,
                Decimal(str(total or 0)),
            )
            count += 1

        # ── 2. COGS 인건비: PlanLaborFixed 집계 ──
        labor_result = await db.execute(
            select(PlanLaborFixed.month, func.sum(PlanLaborFixed.cost_usd))
            .where(
                PlanLaborFixed.version_id == version_id,
                PlanLaborFixed.year == year,
            )
            .group_by(PlanLaborFixed.month)
        )
        for month, total in labor_result.all():
            await self._upsert_expense(
                db, version_id, "COGS", "인건비", year, month,
                Decimal(str(total or 0)),
            )
            count += 1

        # ── 3. COGS 외주가공비: PlanOutsourcing 집계 ──
        out_result = await db.execute(
            select(PlanOutsourcing.month, func.sum(PlanOutsourcing.amount_usd))
            .where(
                PlanOutsourcing.version_id == version_id,
                PlanOutsourcing.year == year,
            )
            .group_by(PlanOutsourcing.month)
        )
        for month, total in out_result.all():
            await self._upsert_expense(
                db, version_id, "COGS", "외주가공비", year, month,
                Decimal(str(total or 0)),
            )
            count += 1

        # ── 4. 총 매출액 (비율 계산용) ──
        rev_result = await db.execute(
            select(PlanSales.month, func.sum(PlanSales.amount_usd))
            .where(
                PlanSales.version_id == version_id,
                PlanSales.year == year,
            )
            .group_by(PlanSales.month)
        )
        revenue_by_month: dict[int, Decimal] = {}
        for month, total in rev_result.all():
            revenue_by_month[month] = Decimal(str(total or 0))

        # ── 5. COGS 비율 항목 (mst_ratio) ──
        cogs_ratio_result = await db.execute(
            select(Ratio).where(Ratio.category == "COGS")
        )
        cogs_ratios = cogs_ratio_result.scalars().all()

        for ratio in cogs_ratios:
            pct = Decimal(str(ratio.ratio_pct or 0))
            for month, revenue in revenue_by_month.items():
                amount = revenue * pct / Decimal("100")
                await self._upsert_expense(
                    db, version_id, "COGS", ratio.account, year, month, amount,
                )
                count += 1

        # ── 6. 감가상각비: PlanInvestment 정액법 ──
        inv_result = await db.execute(
            select(PlanInvestment).where(
                PlanInvestment.version_id == version_id,
            )
        )
        investments = inv_result.scalars().all()

        # 월별 감가상각비 집계
        depreciation_by_month: dict[int, Decimal] = {}
        for inv in investments:
            if not inv.total_usd or not inv.useful_life_years or inv.useful_life_years <= 0:
                continue
            monthly_dep = Decimal(str(inv.total_usd)) / Decimal(str(inv.useful_life_years * 12))
            # 취득월 이후부터 상각
            acq_month = None
            if inv.acquisition_date:
                acq_month = inv.acquisition_date.month
            for m in range(1, 13):
                if acq_month is not None and m < acq_month:
                    continue
                depreciation_by_month[m] = depreciation_by_month.get(m, Decimal("0")) + monthly_dep

        for month, dep_total in depreciation_by_month.items():
            await self._upsert_expense(
                db, version_id, "COGS", "감가상각비", year, month, dep_total,
            )
            count += 1

        # ── 7. SGA 비율 항목 (mst_ratio) ──
        sga_ratio_result = await db.execute(
            select(Ratio).where(Ratio.category == "SGA")
        )
        sga_ratios = sga_ratio_result.scalars().all()

        for ratio in sga_ratios:
            pct = Decimal(str(ratio.ratio_pct or 0))
            for month, revenue in revenue_by_month.items():
                amount = revenue * pct / Decimal("100")
                await self._upsert_expense(
                    db, version_id, "SGA", ratio.account, year, month, amount,
                )
                count += 1

        return {"calculated": count}
