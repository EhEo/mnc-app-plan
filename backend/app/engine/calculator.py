# BMS 계산엔진 오케스트레이터 (S → P → M/L/O → E → IS/CF)
from sqlalchemy.ext.asyncio import AsyncSession


class PlanCalculator:
    """마스터 계산 오케스트레이터
    매출계획(S Plan)으로부터 전체 계획 체인을 자동 산출합니다.
    """

    async def recalculate_all(self, db: AsyncSession, version_id: int, year: int):
        """전체 재계산: S → P → M/L/O → E → IS/CF"""
        from app.engine.production import ProductionEngine
        from app.engine.material import MaterialEngine
        from app.engine.labor import LaborEngine
        from app.engine.outsourcing import OutsourcingEngine
        from app.engine.expense import ExpenseEngine
        from app.engine.income_statement import ISEngine
        from app.engine.cash_flow import CFEngine

        # Step 1: S Plan → P Plan (매출 → 생산)
        prod_engine = ProductionEngine()
        await prod_engine.calculate(db, version_id, year)

        # Step 2: P Plan → M Plan (생산 → 자재)
        mat_engine = MaterialEngine()
        await mat_engine.calculate(db, version_id, year)

        # Step 3: P Plan → L Plan 생산직 (생산 → 인원)
        labor_engine = LaborEngine()
        await labor_engine.calculate(db, version_id, year)

        # Step 4: S Plan → O Plan (매출 → 외주)
        out_engine = OutsourcingEngine()
        await out_engine.calculate(db, version_id, year)

        # Step 5: 전체 → E Plan (비용 집계)
        exp_engine = ExpenseEngine()
        await exp_engine.calculate(db, version_id, year)

        # Step 6: E Plan → IS (손익계산서)
        is_engine = ISEngine()
        await is_engine.calculate(db, version_id, year)

        # Step 7: IS + I Plan → CF (현금흐름표)
        cf_engine = CFEngine()
        await cf_engine.calculate(db, version_id, year)
