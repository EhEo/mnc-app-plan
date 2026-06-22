# BMS 계획 결과 조회 API (P/M/L/O/E/I Plan)
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.database import get_db
from app.schemas.plan import (
    ProductionPlanResponse, MaterialPlanResponse,
    LaborFixedPlanCreate, LaborFixedPlanResponse, LaborDirectPlanResponse,
    OutsourcingPlanResponse, ExpensePlanResponse,
    InvestmentPlanCreate, InvestmentPlanResponse,
    FaLoanCreate, FaLoanResponse,
)
from app.schemas.common import APIResponse
from app.models.plan import (
    PlanProduction, PlanMaterial, PlanLaborFixed, PlanLaborDirect,
    PlanOutsourcing, PlanExpense, PlanInvestment, PlanFaLoan, PlanVersion,
)
from app.utils.deps import get_current_user

router = APIRouter(prefix="/plans", tags=["계획조회"])


# ── 생산계획 (P Plan) ──
@router.get("/production/{version_id}", response_model=List[ProductionPlanResponse])
async def list_production(version_id: int, year: Optional[int] = None, db: AsyncSession = Depends(get_db)):
    q = select(PlanProduction).where(PlanProduction.version_id == version_id)
    if year:
        q = q.where(PlanProduction.year == year)
    return (await db.execute(q)).scalars().all()

@router.put("/production/{plan_id}/override", response_model=APIResponse)
async def override_production(plan_id: int, override_qty: int, reason: str, db: AsyncSession = Depends(get_db), current_user=Depends(get_current_user)):
    obj = await db.get(PlanProduction, plan_id)
    if not obj:
        raise HTTPException(status_code=404)
    obj.override_qty = override_qty
    obj.override_reason = reason
    return APIResponse(message="Override 적용되었습니다.")


# ── 자재계획 (M Plan) ──
@router.get("/material/{version_id}", response_model=List[MaterialPlanResponse])
async def list_material(version_id: int, year: Optional[int] = None, db: AsyncSession = Depends(get_db)):
    q = select(PlanMaterial).where(PlanMaterial.version_id == version_id)
    if year:
        q = q.where(PlanMaterial.year == year)
    return (await db.execute(q)).scalars().all()


# ── 인원계획 (L Plan) ──
@router.get("/labor/fixed/{version_id}", response_model=List[LaborFixedPlanResponse])
async def list_labor_fixed(version_id: int, db: AsyncSession = Depends(get_db)):
    return (await db.execute(select(PlanLaborFixed).where(PlanLaborFixed.version_id == version_id))).scalars().all()

@router.post("/labor/fixed/{version_id}/batch", response_model=APIResponse)
async def save_labor_fixed(version_id: int, items: List[LaborFixedPlanCreate], db: AsyncSession = Depends(get_db), current_user=Depends(get_current_user)):
    for item in items:
        result = await db.execute(
            select(PlanLaborFixed).where(
                PlanLaborFixed.version_id == version_id,
                PlanLaborFixed.dept == item.dept,
                PlanLaborFixed.grade == item.grade,
                PlanLaborFixed.nationality == item.nationality,
                PlanLaborFixed.year == item.year,
                PlanLaborFixed.month == item.month,
            )
        )
        existing = result.scalar_one_or_none()
        if existing:
            existing.headcount = item.headcount
        else:
            db.add(PlanLaborFixed(version_id=version_id, **item.model_dump()))
    return APIResponse(message="저장되었습니다.")

@router.get("/labor/direct/{version_id}", response_model=List[LaborDirectPlanResponse])
async def list_labor_direct(version_id: int, db: AsyncSession = Depends(get_db)):
    return (await db.execute(select(PlanLaborDirect).where(PlanLaborDirect.version_id == version_id))).scalars().all()


# ── 외주계획 (O Plan) ──
@router.get("/outsourcing/{version_id}", response_model=List[OutsourcingPlanResponse])
async def list_outsourcing(version_id: int, db: AsyncSession = Depends(get_db)):
    return (await db.execute(select(PlanOutsourcing).where(PlanOutsourcing.version_id == version_id))).scalars().all()


# ── 비용계획 (E Plan) ──
@router.get("/expense/{version_id}", response_model=List[ExpensePlanResponse])
async def list_expense(version_id: int, category: Optional[str] = None, db: AsyncSession = Depends(get_db)):
    q = select(PlanExpense).where(PlanExpense.version_id == version_id)
    if category:
        q = q.where(PlanExpense.category == category)
    return (await db.execute(q)).scalars().all()


# ── 투자계획 (I Plan) ──
@router.get("/investment/{version_id}", response_model=List[InvestmentPlanResponse])
async def list_investment(version_id: int, db: AsyncSession = Depends(get_db)):
    return (await db.execute(select(PlanInvestment).where(PlanInvestment.version_id == version_id))).scalars().all()

@router.post("/investment/{version_id}", response_model=InvestmentPlanResponse)
async def create_investment(version_id: int, data: InvestmentPlanCreate, db: AsyncSession = Depends(get_db), current_user=Depends(get_current_user)):
    total = data.qty * data.unit_price_usd if data.unit_price_usd else None
    obj = PlanInvestment(version_id=version_id, **data.model_dump(), total_usd=total)
    db.add(obj)
    await db.flush()
    await db.refresh(obj)
    return obj


# ── 고정자산 대출 (FA Loan) ──
@router.get("/fa-loan/{version_id}", response_model=List[FaLoanResponse])
async def list_fa_loan(version_id: int, db: AsyncSession = Depends(get_db)):
    return (await db.execute(select(PlanFaLoan).where(PlanFaLoan.version_id == version_id))).scalars().all()

@router.post("/fa-loan/{version_id}", response_model=FaLoanResponse)
async def create_fa_loan(version_id: int, data: FaLoanCreate, db: AsyncSession = Depends(get_db), current_user=Depends(get_current_user)):
    obj = PlanFaLoan(version_id=version_id, **data.model_dump())
    db.add(obj)
    await db.flush()
    await db.refresh(obj)
    return obj
