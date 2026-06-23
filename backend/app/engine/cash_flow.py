# BMS 현금흐름표(CF) 자동 산출 엔진
# FORMULA-CF1: 영업현금흐름 = 세전이익 + 감가상각비
# FORMULA-CF2: 설비투자 = -SUM(plan_investment.total_usd) by month (cash outflow)
# FORMULA-CF3: 차입금 = SUM(plan_fa_loan.principal_usd) at start
# FORMULA-CF4: 차입금상환 = -SUM(plan_fa_loan.monthly_principal_usd) by month
from decimal import Decimal

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from app.engine.base import BaseEngine
from app.models.plan import PlanIS, PlanExpense, PlanInvestment, PlanFaLoan, PlanCF


class CFEngine(BaseEngine):
    """손익계산서(IS) + 투자/대출 → 현금흐름표(CF) 자동 산출"""

    async def _upsert_cf(
        self,
        db: AsyncSession,
        version_id: int,
        year: int,
        month: int,
        category: str,
        account: str,
        amount: Decimal,
    ) -> None:
        """PlanCF upsert 헬퍼."""
        existing = await db.execute(
            select(PlanCF).where(
                PlanCF.version_id == version_id,
                PlanCF.year == year,
                PlanCF.month == month,
                PlanCF.category == category,
                PlanCF.account == account,
            )
        )
        rec = existing.scalar_one_or_none()
        if rec:
            rec.amount_usd = amount
        else:
            db.add(PlanCF(
                version_id=version_id,
                year=year,
                month=month,
                category=category,
                account=account,
                amount_usd=amount,
            ))

    async def calculate(self, db: AsyncSession, version_id: int, year: int) -> dict:
        count = 0

        # ── 1. 영업현금흐름 = 세전이익 + 감가상각비 ──

        # 세전이익 조회
        pretax_result = await db.execute(
            select(PlanIS.month, PlanIS.amount_usd).where(
                PlanIS.version_id == version_id,
                PlanIS.year == year,
                PlanIS.account == "세전이익",
            )
        )
        pretax_by_month: dict[int, Decimal] = {}
        for month, amount in pretax_result.all():
            pretax_by_month[month] = Decimal(str(amount or 0))

        # 감가상각비 조회
        dep_result = await db.execute(
            select(PlanExpense.month, PlanExpense.amount_usd).where(
                PlanExpense.version_id == version_id,
                PlanExpense.year == year,
                PlanExpense.category == "COGS",
                PlanExpense.account == "감가상각비",
            )
        )
        dep_by_month: dict[int, Decimal] = {}
        for month, amount in dep_result.all():
            dep_by_month[month] = Decimal(str(amount or 0))

        op_cf_months = set(pretax_by_month.keys()) | set(dep_by_month.keys())
        for month in op_cf_months:
            net_income = pretax_by_month.get(month, Decimal("0"))
            depreciation = dep_by_month.get(month, Decimal("0"))
            operating_cf = net_income + depreciation
            await self._upsert_cf(
                db, version_id, year, month, "operating", "영업현금흐름", operating_cf,
            )
            count += 1

        # ── 2. 설비투자 (cash outflow → 음수) ──
        inv_result = await db.execute(
            select(PlanInvestment).where(PlanInvestment.version_id == version_id)
        )
        investments = inv_result.scalars().all()

        invest_by_month: dict[int, Decimal] = {}
        for inv in investments:
            if not inv.total_usd or not inv.acquisition_date:
                continue
            if inv.acquisition_date.year != year:
                continue
            month = inv.acquisition_date.month
            invest_by_month[month] = invest_by_month.get(month, Decimal("0")) + Decimal(str(inv.total_usd))

        for month, total in invest_by_month.items():
            await self._upsert_cf(
                db, version_id, year, month, "investing", "설비투자", -total,
            )
            count += 1

        # ── 3. 차입금 (시점) 및 차입금상환 (월별, 음수) ──
        loan_result = await db.execute(
            select(PlanFaLoan).where(PlanFaLoan.version_id == version_id)
        )
        loans = loan_result.scalars().all()

        loan_proceeds: dict[int, Decimal] = {}
        loan_repay: dict[int, Decimal] = {}

        for loan in loans:
            # 차입금 수령 (start_date 기준)
            if loan.start_date and loan.start_date.year == year:
                month = loan.start_date.month
                principal = Decimal(str(loan.principal_usd or 0))
                loan_proceeds[month] = loan_proceeds.get(month, Decimal("0")) + principal

            # 상환 (monthly_principal_usd)
            monthly_principal = Decimal(str(loan.monthly_principal_usd or 0))
            if monthly_principal == Decimal("0"):
                continue
            start_month = loan.start_date.month if loan.start_date else 1
            start_year = loan.start_date.year if loan.start_date else year
            term = loan.term_months or 12

            for m_offset in range(term):
                abs_month = (start_year * 12 + start_month - 1) + m_offset
                y = abs_month // 12
                m = (abs_month % 12) + 1
                if y != year:
                    continue
                loan_repay[m] = loan_repay.get(m, Decimal("0")) + monthly_principal

        for month, proceeds in loan_proceeds.items():
            await self._upsert_cf(
                db, version_id, year, month, "financing", "차입금", proceeds,
            )
            count += 1

        for month, repay in loan_repay.items():
            await self._upsert_cf(
                db, version_id, year, month, "financing", "차입금상환", -repay,
            )
            count += 1

        return {"calculated": count}
