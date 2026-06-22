# BMS 계획 Pydantic 스키마
from typing import Optional, List
from pydantic import BaseModel
from datetime import date, datetime


# ── 계획 버전 ──
class PlanVersionCreate(BaseModel):
    version_type: str
    version_name: str
    parent_id: Optional[int] = None
    scenario_type: Optional[str] = None
    year: int
    description: Optional[str] = None

class PlanVersionResponse(BaseModel):
    id: int
    version_type: str
    version_name: str
    parent_id: Optional[int] = None
    status: str
    scenario_type: Optional[str] = None
    year: int
    description: Optional[str] = None
    created_by: Optional[int] = None
    created_at: Optional[datetime] = None
    model_config = {"from_attributes": True}


# ── 매출계획 (S Plan) ──
class SalesPlanCreate(BaseModel):
    item_id: int
    year: int
    month: int
    qty: int = 0
    unit_price_usd: Optional[float] = None
    override_price: bool = False
    override_reason: Optional[str] = None

class SalesPlanBatchCreate(BaseModel):
    version_id: int
    items: List[SalesPlanCreate]

class SalesPlanResponse(BaseModel):
    id: int
    version_id: int
    item_id: int
    year: int
    month: int
    qty: int
    unit_price_usd: Optional[float] = None
    amount_usd: Optional[float] = None
    override_price: bool = False
    override_reason: Optional[str] = None
    model_config = {"from_attributes": True}


# ── 생산계획 (P Plan) ──
class ProductionPlanResponse(BaseModel):
    id: int
    version_id: int
    item_id: int
    year: int
    month: int
    plan_qty: int
    equipment_hours: Optional[float] = None
    equip_count: Optional[float] = None
    override_qty: Optional[int] = None
    override_reason: Optional[str] = None
    model_config = {"from_attributes": True}


# ── 인원계획 - 고정/기술직 (L Plan) ──
class LaborFixedPlanCreate(BaseModel):
    dept: str
    grade: str
    nationality: str
    year: int
    month: int
    headcount: int = 0

class LaborFixedPlanResponse(BaseModel):
    id: int
    version_id: int
    dept: str
    grade: str
    nationality: str
    year: int
    month: int
    headcount: int
    cost_usd: Optional[float] = None
    model_config = {"from_attributes": True}


# ── 인원계획 - 생산직 (L Plan 자동산출) ──
class LaborDirectPlanResponse(BaseModel):
    id: int
    version_id: int
    workstation_id: int
    year: int
    month: int
    required_hours: Optional[float] = None
    required_headcount: Optional[float] = None
    override_headcount: Optional[int] = None
    override_reason: Optional[str] = None
    model_config = {"from_attributes": True}


# ── 자재계획 (M Plan) ──
class MaterialPlanResponse(BaseModel):
    id: int
    version_id: int
    material_id: int
    year: int
    month: int
    qty_kg: float
    unit_price_usd_per_kg: Optional[float] = None
    amount_usd: Optional[float] = None
    model_config = {"from_attributes": True}


# ── 외주계획 (O Plan) ──
class OutsourcingPlanResponse(BaseModel):
    id: int
    version_id: int
    item_id: int
    process_id: int
    year: int
    month: int
    qty: int
    unit_price_usd: Optional[float] = None
    amount_usd: Optional[float] = None
    model_config = {"from_attributes": True}


# ── 비용계획 (E Plan) ──
class ExpensePlanResponse(BaseModel):
    id: int
    version_id: int
    category: str
    account: str
    year: int
    month: int
    amount_usd: float
    source: str
    model_config = {"from_attributes": True}


# ── 투자계획 (I Plan) ──
class InvestmentPlanCreate(BaseModel):
    category: str
    item_name: str
    qty: int = 1
    unit_price_usd: Optional[float] = None
    acquisition_date: Optional[date] = None
    finance_method: Optional[str] = None
    depreciation_method: str = "straight_line"
    useful_life_years: Optional[int] = None
    interest_rate: Optional[float] = None
    term_months: Optional[int] = None

class InvestmentPlanResponse(BaseModel):
    id: int
    version_id: int
    category: str
    item_name: str
    qty: int
    unit_price_usd: Optional[float] = None
    total_usd: Optional[float] = None
    acquisition_date: Optional[date] = None
    finance_method: Optional[str] = None
    depreciation_method: str
    useful_life_years: Optional[int] = None
    model_config = {"from_attributes": True}


# ── 고정자산 대출 (FA Loan) ──
class FaLoanCreate(BaseModel):
    equipment_name: str
    lender: Optional[str] = None
    principal_usd: float
    remaining_principal_usd: Optional[float] = None
    term_months: Optional[int] = None
    interest_rate: Optional[float] = None
    start_date: Optional[date] = None
    monthly_principal_usd: Optional[float] = None
    monthly_interest_usd: Optional[float] = None

class FaLoanResponse(BaseModel):
    id: int
    version_id: int
    equipment_name: str
    lender: Optional[str] = None
    principal_usd: float
    remaining_principal_usd: Optional[float] = None
    term_months: Optional[int] = None
    interest_rate: Optional[float] = None
    start_date: Optional[date] = None
    monthly_principal_usd: Optional[float] = None
    monthly_interest_usd: Optional[float] = None
    created_at: Optional[datetime] = None
    model_config = {"from_attributes": True}


# ── 손익계산서 (IS) ──
class ISResponse(BaseModel):
    id: int
    version_id: int
    year: int
    month: int
    account: str
    amount_usd: float
    model_config = {"from_attributes": True}


# ── 현금흐름표 (CF) ──
class CFResponse(BaseModel):
    id: int
    version_id: int
    year: int
    month: int
    category: str
    account: str
    amount_usd: float
    model_config = {"from_attributes": True}
