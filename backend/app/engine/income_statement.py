# BMS 손익계산서(IS) 자동 산출 엔진
# FORMULA-IS1: 매출액 = SUM(plan_sales.amount_usd) by month
# FORMULA-IS2: 매출원가 = SUM(plan_expense COGS) by month
# FORMULA-IS3: 매출총이익 = 매출액 - 매출원가
# FORMULA-IS4: 판관비 = SUM(plan_expense SGA) by month
# FORMULA-IS5: 영업이익 = 매출총이익 - 판관비
# FORMULA-IS6: 영업외손익 = SUM(plan_expense NonOp) by month
# FORMULA-IS7: 이자비용 = SUM(plan_fa_loan.monthly_interest_usd) by month
# FORMULA-IS8: 세전이익 = 영업이익 - 영업외손익 - 이자비용
from decimal import Decimal

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from app.engine.base import BaseEngine
from app.models.plan import PlanSales, PlanExpense, PlanFaLoan, PlanIS


class ISEngine(BaseEngine):
    """비용계획(E Plan) → 손익계산서(IS) 자동 산출"""

    async def _upsert_is(
        self,
        db: AsyncSession,
        version_id: int,
        year: int,
        month: int,
        account: str,
        amount: Decimal,
    ) -> None:
        """PlanIS upsert 헬퍼."""
        existing = await db.execute(
            select(PlanIS).where(
                PlanIS.version_id == version_id,
                PlanIS.year == year,
                PlanIS.month == month,
                PlanIS.account == account,
            )
        )
        rec = existing.scalar_one_or_none()
        if rec:
            rec.amount_usd = amount
        else:
            db.add(PlanIS(
                version_id=version_id,
                year=year,
                month=month,
                account=account,
                amount_usd=amount,
            ))

    async def calculate(self, db: AsyncSession, version_id: int, year: int) -> dict:
        count = 0

        # ── 1. 매출액 ──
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

        for month, revenue in revenue_by_month.items():
            await self._upsert_is(db, version_id, year, month, "매출액", revenue)
            count += 1

        # ── 2. 매출원가 (COGS) ──
        cogs_result = await db.execute(
            select(PlanExpense.month, func.sum(PlanExpense.amount_usd))
            .where(
                PlanExpense.version_id == version_id,
                PlanExpense.year == year,
                PlanExpense.category == "COGS",
            )
            .group_by(PlanExpense.month)
        )
        cogs_by_month: dict[int, Decimal] = {}
        for month, total in cogs_result.all():
            cogs_by_month[month] = Decimal(str(total or 0))

        for month, cogs in cogs_by_month.items():
            await self._upsert_is(db, version_id, year, month, "매출원가", cogs)
            count += 1

        # ── 3. 매출총이익 ──
        all_months = set(revenue_by_month.keys()) | set(cogs_by_month.keys())
        gross_profit: dict[int, Decimal] = {}
        for month in all_months:
            gp = revenue_by_month.get(month, Decimal("0")) - cogs_by_month.get(month, Decimal("0"))
            gross_profit[month] = gp
            await self._upsert_is(db, version_id, year, month, "매출총이익", gp)
            count += 1

        # ── 4. 판관비 (SGA) ──
        sga_result = await db.execute(
            select(PlanExpense.month, func.sum(PlanExpense.amount_usd))
            .where(
                PlanExpense.version_id == version_id,
                PlanExpense.year == year,
                PlanExpense.category == "SGA",
            )
            .group_by(PlanExpense.month)
        )
        sga_by_month: dict[int, Decimal] = {}
        for month, total in sga_result.all():
            sga_by_month[month] = Decimal(str(total or 0))

        for month, sga in sga_by_month.items():
            await self._upsert_is(db, version_id, year, month, "판관비", sga)
            count += 1

        # ── 5. 영업이익 ──
        all_months = all_months | set(sga_by_month.keys())
        op_profit: dict[int, Decimal] = {}
        for month in all_months:
            op = gross_profit.get(month, Decimal("0")) - sga_by_month.get(month, Decimal("0"))
            op_profit[month] = op
            await self._upsert_is(db, version_id, year, month, "영업이익", op)
            count += 1

        # ── 6. 영업외손익 (NonOp) ──
        nonop_result = await db.execute(
            select(PlanExpense.month, func.sum(PlanExpense.amount_usd))
            .where(
                PlanExpense.version_id == version_id,
                PlanExpense.year == year,
                PlanExpense.category == "NonOp",
            )
            .group_by(PlanExpense.month)
        )
        nonop_by_month: dict[int, Decimal] = {}
        for month, total in nonop_result.all():
            nonop_by_month[month] = Decimal(str(total or 0))

        for month, nonop in nonop_by_month.items():
            await self._upsert_is(db, version_id, year, month, "영업외손익", nonop)
            count += 1

        # ── 7. 이자비용 (PlanFaLoan) ──
        interest_result = await db.execute(
            select(PlanFaLoan).where(PlanFaLoan.version_id == version_id)
        )
        loans = interest_result.scalars().all()

        interest_by_month: dict[int, Decimal] = {}
        for loan in loans:
            monthly_interest = Decimal(str(loan.monthly_interest_usd or 0))
            if monthly_interest == Decimal("0"):
                continue
            # 대출 시작월 ~ term_months 동안 이자 발생
            start_month = loan.start_date.month if loan.start_date else 1
            term = loan.term_months or 12
            for m_offset in range(term):
                m = start_month + m_offset
                if m > 12:
                    break
                if m < 1:
                    continue
                interest_by_month[m] = interest_by_month.get(m, Decimal("0")) + monthly_interest

        for month, interest in interest_by_month.items():
            await self._upsert_is(db, version_id, year, month, "이자비용", interest)
            count += 1

        # ── 8. 세전이익 ──
        all_months = all_months | set(nonop_by_month.keys()) | set(interest_by_month.keys())
        pretax_by_month: dict[int, Decimal] = {}
        for month in all_months:
            pretax = (
                op_profit.get(month, Decimal("0"))
                - nonop_by_month.get(month, Decimal("0"))
                - interest_by_month.get(month, Decimal("0"))
            )
            pretax_by_month[month] = pretax
            await self._upsert_is(db, version_id, year, month, "세전이익", pretax)
            count += 1

        # ── 9. 법인세 (베트남 20%, 적자 달 0 처리) ──
        TAX_RATE = Decimal("0.20")
        tax_by_month: dict[int, Decimal] = {}
        for month in all_months:
            pretax = pretax_by_month.get(month, Decimal("0"))
            tax = max(pretax, Decimal("0")) * TAX_RATE
            tax_by_month[month] = tax
            await self._upsert_is(db, version_id, year, month, "법인세", tax)
            count += 1

        # ── 10. 당기순이익 ──
        for month in all_months:
            net = pretax_by_month.get(month, Decimal("0")) - tax_by_month.get(month, Decimal("0"))
            await self._upsert_is(db, version_id, year, month, "당기순이익", net)
            count += 1

        return {"calculated": count}
