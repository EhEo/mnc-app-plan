# BMS 기준정보 CRUD API 엔드포인트
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.database import get_db
from app.schemas.common import APIResponse
from app.schemas.master import (
    CustomerCreate, CustomerUpdate, CustomerResponse,
    ItemCreate, ItemUpdate, ItemResponse,
    ItemPriceCreate, ItemPriceUpdate, ItemPriceResponse,
    ProcessCreate, ProcessUpdate, ProcessResponse,
    WorkstationCreate, WorkstationUpdate, WorkstationResponse,
    EquipmentCreate, EquipmentUpdate, EquipmentResponse,
    MaterialCreate, MaterialUpdate, MaterialResponse,
    LaborRateCreate, LaborRateUpdate, LaborRateResponse,
    FxRateCreate, FxRateUpdate, FxRateResponse,
    RatioCreate, RatioUpdate, RatioResponse,
    WsUphCreate, WsUphUpdate, WsUphResponse,
    ItemRoutingCreate, ItemRoutingUpdate, ItemRoutingResponse,
)
from app.models.master import (
    Customer, Item, ItemPrice, Process, Workstation, Equipment,
    Material, LaborRate, FxRate, Ratio, WsUph, ItemRouting,
)

router = APIRouter(prefix="/master", tags=["기준정보"])


# ── 공통 CRUD 헬퍼 ──
async def _get_list(db: AsyncSession, model, skip: int = 0, limit: int = 100):
    result = await db.execute(select(model).offset(skip).limit(limit))
    return result.scalars().all()

async def _get_one(db: AsyncSession, model, item_id: int):
    result = await db.execute(select(model).where(model.id == item_id))
    obj = result.scalar_one_or_none()
    if not obj:
        raise HTTPException(status_code=404, detail=f"{model.__tablename__} ID {item_id}을(를) 찾을 수 없습니다.")
    return obj


# ── 고객사 ──
@router.get("/customers", response_model=List[CustomerResponse])
async def list_customers(skip: int = 0, limit: int = 100, db: AsyncSession = Depends(get_db)):
    return await _get_list(db, Customer, skip, limit)

@router.post("/customers", response_model=CustomerResponse)
async def create_customer(data: CustomerCreate, db: AsyncSession = Depends(get_db)):
    obj = Customer(**data.model_dump())
    db.add(obj)
    await db.flush()
    await db.refresh(obj)
    return obj

@router.put("/customers/{item_id}", response_model=CustomerResponse)
async def update_customer(item_id: int, data: CustomerUpdate, db: AsyncSession = Depends(get_db)):
    obj = await _get_one(db, Customer, item_id)
    for k, v in data.model_dump(exclude_unset=True).items():
        setattr(obj, k, v)
    await db.flush()
    await db.refresh(obj)
    return obj

@router.delete("/customers/{item_id}", response_model=APIResponse)
async def delete_customer(item_id: int, db: AsyncSession = Depends(get_db)):
    obj = await _get_one(db, Customer, item_id)
    await db.delete(obj)
    return APIResponse(message="삭제되었습니다.")


# ── 품목 ──
@router.get("/items", response_model=List[ItemResponse])
async def list_items(skip: int = 0, limit: int = 100, active_only: bool = False, db: AsyncSession = Depends(get_db)):
    q = select(Item)
    if active_only:
        q = q.where(Item.active == True)
    result = await db.execute(q.offset(skip).limit(limit))
    return result.scalars().all()

@router.post("/items", response_model=ItemResponse)
async def create_item(data: ItemCreate, db: AsyncSession = Depends(get_db)):
    obj = Item(**data.model_dump())
    db.add(obj)
    await db.flush()
    await db.refresh(obj)
    return obj

@router.put("/items/{item_id}", response_model=ItemResponse)
async def update_item(item_id: int, data: ItemUpdate, db: AsyncSession = Depends(get_db)):
    obj = await _get_one(db, Item, item_id)
    for k, v in data.model_dump(exclude_unset=True).items():
        setattr(obj, k, v)
    await db.flush()
    await db.refresh(obj)
    return obj

@router.delete("/items/{item_id}", response_model=APIResponse)
async def delete_item(item_id: int, db: AsyncSession = Depends(get_db)):
    obj = await _get_one(db, Item, item_id)
    await db.delete(obj)
    return APIResponse(message="삭제되었습니다.")


# ── 공정 ──
@router.get("/processes", response_model=List[ProcessResponse])
async def list_processes(db: AsyncSession = Depends(get_db)):
    return await _get_list(db, Process)

@router.post("/processes", response_model=ProcessResponse)
async def create_process(data: ProcessCreate, db: AsyncSession = Depends(get_db)):
    obj = Process(**data.model_dump())
    db.add(obj)
    await db.flush()
    await db.refresh(obj)
    return obj

@router.put("/processes/{item_id}", response_model=ProcessResponse)
async def update_process(item_id: int, data: ProcessUpdate, db: AsyncSession = Depends(get_db)):
    obj = await _get_one(db, Process, item_id)
    for k, v in data.model_dump(exclude_unset=True).items():
        setattr(obj, k, v)
    await db.flush()
    await db.refresh(obj)
    return obj

@router.delete("/processes/{item_id}", response_model=APIResponse)
async def delete_process(item_id: int, db: AsyncSession = Depends(get_db)):
    obj = await _get_one(db, Process, item_id)
    await db.delete(obj)
    return APIResponse(message="삭제되었습니다.")


# ── 작업장 ──
@router.get("/workstations", response_model=List[WorkstationResponse])
async def list_workstations(db: AsyncSession = Depends(get_db)):
    return await _get_list(db, Workstation)

@router.post("/workstations", response_model=WorkstationResponse)
async def create_workstation(data: WorkstationCreate, db: AsyncSession = Depends(get_db)):
    obj = Workstation(**data.model_dump())
    db.add(obj)
    await db.flush()
    await db.refresh(obj)
    return obj

@router.put("/workstations/{item_id}", response_model=WorkstationResponse)
async def update_workstation(item_id: int, data: WorkstationUpdate, db: AsyncSession = Depends(get_db)):
    obj = await _get_one(db, Workstation, item_id)
    for k, v in data.model_dump(exclude_unset=True).items():
        setattr(obj, k, v)
    await db.flush()
    await db.refresh(obj)
    return obj

@router.delete("/workstations/{item_id}", response_model=APIResponse)
async def delete_workstation(item_id: int, db: AsyncSession = Depends(get_db)):
    obj = await _get_one(db, Workstation, item_id)
    await db.delete(obj)
    return APIResponse(message="삭제되었습니다.")


# ── 설비 ──
@router.get("/equipment", response_model=List[EquipmentResponse])
async def list_equipment(db: AsyncSession = Depends(get_db)):
    return await _get_list(db, Equipment)

@router.post("/equipment", response_model=EquipmentResponse)
async def create_equipment(data: EquipmentCreate, db: AsyncSession = Depends(get_db)):
    obj = Equipment(**data.model_dump())
    db.add(obj)
    await db.flush()
    await db.refresh(obj)
    return obj

@router.put("/equipment/{item_id}", response_model=EquipmentResponse)
async def update_equipment(item_id: int, data: EquipmentUpdate, db: AsyncSession = Depends(get_db)):
    obj = await _get_one(db, Equipment, item_id)
    for k, v in data.model_dump(exclude_unset=True).items():
        setattr(obj, k, v)
    await db.flush()
    await db.refresh(obj)
    return obj

@router.delete("/equipment/{item_id}", response_model=APIResponse)
async def delete_equipment(item_id: int, db: AsyncSession = Depends(get_db)):
    obj = await _get_one(db, Equipment, item_id)
    await db.delete(obj)
    return APIResponse(message="삭제되었습니다.")


# ── 소재 ──
@router.get("/materials", response_model=List[MaterialResponse])
async def list_materials(db: AsyncSession = Depends(get_db)):
    return await _get_list(db, Material)

@router.post("/materials", response_model=MaterialResponse)
async def create_material(data: MaterialCreate, db: AsyncSession = Depends(get_db)):
    obj = Material(**data.model_dump())
    db.add(obj)
    await db.flush()
    await db.refresh(obj)
    return obj

@router.put("/materials/{item_id}", response_model=MaterialResponse)
async def update_material(item_id: int, data: MaterialUpdate, db: AsyncSession = Depends(get_db)):
    obj = await _get_one(db, Material, item_id)
    for k, v in data.model_dump(exclude_unset=True).items():
        setattr(obj, k, v)
    await db.flush()
    await db.refresh(obj)
    return obj

@router.delete("/materials/{item_id}", response_model=APIResponse)
async def delete_material(item_id: int, db: AsyncSession = Depends(get_db)):
    obj = await _get_one(db, Material, item_id)
    await db.delete(obj)
    return APIResponse(message="삭제되었습니다.")


# ── 인력단가 ──
@router.get("/labor-rates", response_model=List[LaborRateResponse])
async def list_labor_rates(db: AsyncSession = Depends(get_db)):
    return await _get_list(db, LaborRate)

@router.post("/labor-rates", response_model=LaborRateResponse)
async def create_labor_rate(data: LaborRateCreate, db: AsyncSession = Depends(get_db)):
    obj = LaborRate(**data.model_dump())
    db.add(obj)
    await db.flush()
    await db.refresh(obj)
    return obj

@router.put("/labor-rates/{item_id}", response_model=LaborRateResponse)
async def update_labor_rate(item_id: int, data: LaborRateUpdate, db: AsyncSession = Depends(get_db)):
    obj = await _get_one(db, LaborRate, item_id)
    for k, v in data.model_dump(exclude_unset=True).items():
        setattr(obj, k, v)
    await db.flush()
    await db.refresh(obj)
    return obj

@router.delete("/labor-rates/{item_id}", response_model=APIResponse)
async def delete_labor_rate(item_id: int, db: AsyncSession = Depends(get_db)):
    obj = await _get_one(db, LaborRate, item_id)
    await db.delete(obj)
    return APIResponse(message="삭제되었습니다.")


# ── 환율 ──
@router.get("/fx-rates", response_model=List[FxRateResponse])
async def list_fx_rates(db: AsyncSession = Depends(get_db)):
    return await _get_list(db, FxRate)

@router.post("/fx-rates", response_model=FxRateResponse)
async def create_fx_rate(data: FxRateCreate, db: AsyncSession = Depends(get_db)):
    obj = FxRate(from_currency="USD", **data.model_dump())
    db.add(obj)
    await db.flush()
    await db.refresh(obj)
    return obj

@router.put("/fx-rates/{item_id}", response_model=FxRateResponse)
async def update_fx_rate(item_id: int, data: FxRateUpdate, db: AsyncSession = Depends(get_db)):
    obj = await _get_one(db, FxRate, item_id)
    for k, v in data.model_dump(exclude_unset=True).items():
        setattr(obj, k, v)
    await db.flush()
    await db.refresh(obj)
    return obj

@router.delete("/fx-rates/{item_id}", response_model=APIResponse)
async def delete_fx_rate(item_id: int, db: AsyncSession = Depends(get_db)):
    obj = await _get_one(db, FxRate, item_id)
    await db.delete(obj)
    return APIResponse(message="삭제되었습니다.")


# ── 비율 ──
@router.get("/ratios", response_model=List[RatioResponse])
async def list_ratios(db: AsyncSession = Depends(get_db)):
    return await _get_list(db, Ratio)

@router.post("/ratios", response_model=RatioResponse)
async def create_ratio(data: RatioCreate, db: AsyncSession = Depends(get_db)):
    obj = Ratio(**data.model_dump())
    db.add(obj)
    await db.flush()
    await db.refresh(obj)
    return obj

@router.put("/ratios/{item_id}", response_model=RatioResponse)
async def update_ratio(item_id: int, data: RatioUpdate, db: AsyncSession = Depends(get_db)):
    obj = await _get_one(db, Ratio, item_id)
    for k, v in data.model_dump(exclude_unset=True).items():
        setattr(obj, k, v)
    await db.flush()
    await db.refresh(obj)
    return obj

@router.delete("/ratios/{item_id}", response_model=APIResponse)
async def delete_ratio(item_id: int, db: AsyncSession = Depends(get_db)):
    obj = await _get_one(db, Ratio, item_id)
    await db.delete(obj)
    return APIResponse(message="삭제되었습니다.")


# ── 작업장 UPH ──
@router.get("/ws-uph", response_model=List[WsUphResponse])
async def list_ws_uph(db: AsyncSession = Depends(get_db)):
    return await _get_list(db, WsUph)

@router.post("/ws-uph", response_model=WsUphResponse)
async def create_ws_uph(data: WsUphCreate, db: AsyncSession = Depends(get_db)):
    obj = WsUph(**data.model_dump())
    db.add(obj)
    await db.flush()
    await db.refresh(obj)
    return obj

@router.put("/ws-uph/{item_id}", response_model=WsUphResponse)
async def update_ws_uph(item_id: int, data: WsUphUpdate, db: AsyncSession = Depends(get_db)):
    obj = await _get_one(db, WsUph, item_id)
    for k, v in data.model_dump(exclude_unset=True).items():
        setattr(obj, k, v)
    await db.flush()
    await db.refresh(obj)
    return obj

@router.delete("/ws-uph/{item_id}", response_model=APIResponse)
async def delete_ws_uph(item_id: int, db: AsyncSession = Depends(get_db)):
    obj = await _get_one(db, WsUph, item_id)
    await db.delete(obj)
    return APIResponse(message="삭제되었습니다.")


# ── 품목 단가 ──
@router.get("/item-prices", response_model=List[ItemPriceResponse])
async def list_item_prices(item_id: Optional[int] = None, db: AsyncSession = Depends(get_db)):
    q = select(ItemPrice)
    if item_id:
        q = q.where(ItemPrice.item_id == item_id)
    result = await db.execute(q.order_by(ItemPrice.item_id, ItemPrice.effective_from))
    return result.scalars().all()

@router.post("/item-prices", response_model=ItemPriceResponse)
async def create_item_price(data: ItemPriceCreate, db: AsyncSession = Depends(get_db)):
    obj = ItemPrice(**data.model_dump())
    db.add(obj)
    await db.flush()
    await db.refresh(obj)
    return obj

@router.put("/item-prices/{item_id}", response_model=ItemPriceResponse)
async def update_item_price(item_id: int, data: ItemPriceUpdate, db: AsyncSession = Depends(get_db)):
    obj = await _get_one(db, ItemPrice, item_id)
    for k, v in data.model_dump(exclude_unset=True).items():
        setattr(obj, k, v)
    await db.flush()
    await db.refresh(obj)
    return obj

@router.delete("/item-prices/{item_id}", response_model=APIResponse)
async def delete_item_price(item_id: int, db: AsyncSession = Depends(get_db)):
    obj = await _get_one(db, ItemPrice, item_id)
    await db.delete(obj)
    return APIResponse(message="삭제되었습니다.")


# ── 품목 라우팅 ──
@router.get("/item-routing", response_model=List[ItemRoutingResponse])
async def list_item_routing(item_id: Optional[int] = None, db: AsyncSession = Depends(get_db)):
    q = select(ItemRouting)
    if item_id:
        q = q.where(ItemRouting.item_id == item_id)
    result = await db.execute(q.order_by(ItemRouting.item_id, ItemRouting.sequence))
    return result.scalars().all()

@router.post("/item-routing", response_model=ItemRoutingResponse)
async def create_item_routing(data: ItemRoutingCreate, db: AsyncSession = Depends(get_db)):
    obj = ItemRouting(**data.model_dump())
    db.add(obj)
    await db.flush()
    await db.refresh(obj)
    return obj

@router.put("/item-routing/{item_id}", response_model=ItemRoutingResponse)
async def update_item_routing(item_id: int, data: ItemRoutingUpdate, db: AsyncSession = Depends(get_db)):
    obj = await _get_one(db, ItemRouting, item_id)
    for k, v in data.model_dump(exclude_unset=True).items():
        setattr(obj, k, v)
    await db.flush()
    await db.refresh(obj)
    return obj

@router.delete("/item-routing/{item_id}", response_model=APIResponse)
async def delete_item_routing(item_id: int, db: AsyncSession = Depends(get_db)):
    obj = await _get_one(db, ItemRouting, item_id)
    await db.delete(obj)
    return APIResponse(message="삭제되었습니다.")
