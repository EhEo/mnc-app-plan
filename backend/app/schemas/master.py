# BMS 기준정보 Pydantic 스키마
from typing import Optional
from pydantic import BaseModel
from datetime import date


# ── 고객사 ──
class CustomerCreate(BaseModel):
    code: str
    name: str
    country: Optional[str] = None

class CustomerUpdate(BaseModel):
    name: Optional[str] = None
    country: Optional[str] = None

class CustomerResponse(BaseModel):
    id: int
    code: str
    name: str
    country: Optional[str] = None
    model_config = {"from_attributes": True}


# ── 품목(Item) ──
class ItemCreate(BaseModel):
    code: str
    name: str
    customer_id: Optional[int] = None
    category: str
    material_id: int
    weight_shot: Optional[float] = None
    weight_product: Optional[float] = None
    cavity: int = 1
    active: bool = True
    standard_cycle_time: Optional[float] = None
    standard_utilization_rate: Optional[float] = None
    standard_process_yield: Optional[float] = None
    outsourcing_flag: bool = False
    outsourcing_vendor: Optional[str] = None
    outsourcing_unit_price: Optional[float] = None

class ItemUpdate(BaseModel):
    name: Optional[str] = None
    customer_id: Optional[int] = None
    category: Optional[str] = None
    material_id: Optional[int] = None
    weight_shot: Optional[float] = None
    weight_product: Optional[float] = None
    cavity: Optional[int] = None
    active: Optional[bool] = None
    standard_cycle_time: Optional[float] = None
    standard_utilization_rate: Optional[float] = None
    standard_process_yield: Optional[float] = None
    outsourcing_flag: Optional[bool] = None
    outsourcing_vendor: Optional[str] = None
    outsourcing_unit_price: Optional[float] = None

class ItemResponse(BaseModel):
    id: int
    code: str
    name: str
    customer_id: Optional[int] = None
    category: str
    material_id: int
    weight_shot: Optional[float] = None
    weight_product: Optional[float] = None
    cavity: int
    active: bool
    outsourcing_flag: bool
    model_config = {"from_attributes": True}


# ── 품목 단가 ──
class ItemPriceCreate(BaseModel):
    item_id: int
    price_usd: float
    effective_from: date

class ItemPriceResponse(BaseModel):
    id: int
    item_id: int
    price_usd: float
    effective_from: date
    effective_to: Optional[date] = None
    model_config = {"from_attributes": True}


# ── 공정 ──
class ProcessCreate(BaseModel):
    code: str
    name: str
    type: str
    std_yield: float = 1.0
    labor_coef: float = 1.0

class ProcessResponse(BaseModel):
    id: int
    code: str
    name: str
    type: str
    std_yield: float
    labor_coef: float
    model_config = {"from_attributes": True}


# ── 작업장 ──
class WorkstationCreate(BaseModel):
    code: str
    name: str
    process_id: Optional[int] = None
    daily_hours: float = 24
    monthly_days: float = 26
    utilization_rate: float = 0.93

class WorkstationResponse(BaseModel):
    id: int
    code: str
    name: str
    process_id: Optional[int] = None
    daily_hours: float
    monthly_days: float
    utilization_rate: float
    model_config = {"from_attributes": True}


# ── 설비 ──
class EquipmentCreate(BaseModel):
    code: str
    name: str
    type: str
    owned_qty: int = 0
    leased_qty: int = 0
    capa_per_day: Optional[float] = None
    acquisition_cost: Optional[float] = None
    useful_life_years: Optional[int] = None
    lease_monthly_fee: Optional[float] = None

class EquipmentResponse(BaseModel):
    id: int
    code: str
    name: str
    type: str
    owned_qty: int
    leased_qty: int
    capa_per_day: Optional[float] = None
    acquisition_cost: Optional[float] = None
    useful_life_years: Optional[int] = None
    model_config = {"from_attributes": True}


# ── 소재 ──
class MaterialCreate(BaseModel):
    code: str
    name: str
    price_usd_per_kg: float
    effective_from: date

class MaterialResponse(BaseModel):
    id: int
    code: str
    name: str
    price_usd_per_kg: float
    effective_from: date
    model_config = {"from_attributes": True}


# ── 인력단가 ──
class LaborRateCreate(BaseModel):
    dept: str
    grade: str
    nationality: str
    monthly_salary_usd: float
    increase_rate: float = 0
    insurance_rate: float = 0.235
    meal_rate_usd: float = 0
    welfare_rate: float = 0

class LaborRateResponse(BaseModel):
    id: int
    dept: str
    grade: str
    nationality: str
    monthly_salary_usd: float
    increase_rate: float
    insurance_rate: float
    meal_rate_usd: float
    welfare_rate: float
    model_config = {"from_attributes": True}


# ── 환율 ──
class FxRateCreate(BaseModel):
    to_currency: str
    rate: float
    rate_date: date

class FxRateResponse(BaseModel):
    id: int
    from_currency: str
    to_currency: str
    rate: float
    rate_date: date
    model_config = {"from_attributes": True}


# ── 비율 ──
class RatioCreate(BaseModel):
    category: str
    account: str
    ratio_pct: float
    effective_from: date

class RatioResponse(BaseModel):
    id: int
    category: str
    account: str
    ratio_pct: float
    effective_from: date
    model_config = {"from_attributes": True}


# ── 작업장 UPH ──
class WsUphCreate(BaseModel):
    workstation_id: int
    item_id: int
    uph: float
    effective_from: date

class WsUphUpdate(BaseModel):
    uph: Optional[float] = None
    effective_from: Optional[date] = None

class WsUphResponse(BaseModel):
    id: int
    workstation_id: int
    item_id: int
    uph: float
    effective_from: date
    model_config = {"from_attributes": True}


# ── 공정 업데이트 ──
class ProcessUpdate(BaseModel):
    name: Optional[str] = None
    type: Optional[str] = None
    std_yield: Optional[float] = None
    labor_coef: Optional[float] = None


# ── 작업장 업데이트 ──
class WorkstationUpdate(BaseModel):
    name: Optional[str] = None
    process_id: Optional[int] = None
    daily_hours: Optional[float] = None
    monthly_days: Optional[float] = None
    utilization_rate: Optional[float] = None


# ── 설비 업데이트 ──
class EquipmentUpdate(BaseModel):
    name: Optional[str] = None
    type: Optional[str] = None
    owned_qty: Optional[int] = None
    leased_qty: Optional[int] = None
    capa_per_day: Optional[float] = None
    acquisition_cost: Optional[float] = None
    useful_life_years: Optional[int] = None
    lease_monthly_fee: Optional[float] = None


# ── 소재 업데이트 ──
class MaterialUpdate(BaseModel):
    name: Optional[str] = None
    price_usd_per_kg: Optional[float] = None
    effective_from: Optional[date] = None


# ── 인력단가 업데이트 ──
class LaborRateUpdate(BaseModel):
    dept: Optional[str] = None
    grade: Optional[str] = None
    nationality: Optional[str] = None
    monthly_salary_usd: Optional[float] = None
    increase_rate: Optional[float] = None
    insurance_rate: Optional[float] = None
    meal_rate_usd: Optional[float] = None
    welfare_rate: Optional[float] = None


# ── 환율 업데이트 ──
class FxRateUpdate(BaseModel):
    to_currency: Optional[str] = None
    rate: Optional[float] = None
    rate_date: Optional[date] = None


# ── 비율 업데이트 ──
class RatioUpdate(BaseModel):
    category: Optional[str] = None
    account: Optional[str] = None
    ratio_pct: Optional[float] = None
    effective_from: Optional[date] = None


# ── 품목 단가 업데이트 ──
class ItemPriceUpdate(BaseModel):
    price_usd: Optional[float] = None
    effective_from: Optional[date] = None
    effective_to: Optional[date] = None


# ── 품목 라우팅 ──
class ItemRoutingCreate(BaseModel):
    item_id: int
    process_id: int
    sequence: int

class ItemRoutingUpdate(BaseModel):
    process_id: Optional[int] = None
    sequence: Optional[int] = None

class ItemRoutingResponse(BaseModel):
    id: int
    item_id: int
    process_id: int
    sequence: int
    model_config = {"from_attributes": True}
