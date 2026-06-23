# BMS 매출계획(S Plan) API 엔드포인트
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, delete

from app.database import get_db
from app.schemas.common import APIResponse
from app.schemas.plan import SalesPlanCreate, SalesPlanBatchCreate, SalesPlanResponse
from app.models.plan import PlanSales, PlanVersion
from app.models.master import Item, ItemPrice
from app.utils.deps import get_current_user

router = APIRouter(prefix="/plans/sales", tags=["매출계획"])


@router.get("/{version_id}", response_model=List[SalesPlanResponse])
async def list_sales_plans(
    version_id: int,
    year: Optional[int] = None,
    db: AsyncSession = Depends(get_db),
):
    q = select(PlanSales).where(PlanSales.version_id == version_id)
    if year:
        q = q.where(PlanSales.year == year)
    result = await db.execute(q)
    return result.scalars().all()


@router.post("/{version_id}/batch", response_model=APIResponse)
async def batch_save_sales_plans(
    version_id: int,
    data: SalesPlanBatchCreate,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_user),
):
    # 버전이 잠금 상태인지 확인
    ver = await db.get(PlanVersion, version_id)
    if not ver or ver.status == "locked":
        raise HTTPException(status_code=400, detail="잠금된 버전은 수정할 수 없습니다.")

    saved = 0
    for item in data.items:
        # 기존 데이터 조회
        result = await db.execute(
            select(PlanSales).where(
                PlanSales.version_id == version_id,
                PlanSales.item_id == item.item_id,
                PlanSales.year == item.year,
                PlanSales.month == item.month,
            )
        )
        existing = result.scalar_one_or_none()

        # 단가 결정: override 또는 마스터에서 가져오기
        unit_price = item.unit_price_usd
        if not unit_price:
            price_result = await db.execute(
                select(ItemPrice).where(ItemPrice.item_id == item.item_id).order_by(ItemPrice.effective_from.desc())
            )
            latest_price = price_result.scalars().first()
            unit_price = float(latest_price.price_usd) if latest_price else 0

        amount = item.qty * unit_price if unit_price else 0

        if existing:
            existing.qty = item.qty
            existing.unit_price_usd = unit_price
            existing.amount_usd = amount
            existing.override_price = item.override_price
            existing.override_reason = item.override_reason
        else:
            db.add(PlanSales(
                version_id=version_id,
                item_id=item.item_id,
                year=item.year,
                month=item.month,
                qty=item.qty,
                unit_price_usd=unit_price,
                amount_usd=amount,
                override_price=item.override_price,
                override_reason=item.override_reason,
            ))
        saved += 1

    return APIResponse(message=f"{saved}건 저장되었습니다.")


@router.post("/{version_id}/recalculate", response_model=APIResponse)
async def recalculate(version_id: int, db: AsyncSession = Depends(get_db), current_user=Depends(get_current_user)):
    """S Plan 저장 후 다운스트림 자동재계산 트리거"""
    from app.engine.calculator import PlanCalculator
    calc = PlanCalculator()
    ver = await db.get(PlanVersion, version_id)
    if not ver:
        raise HTTPException(status_code=404, detail="버전을 찾을 수 없습니다.")
    await calc.recalculate_all(db, version_id, ver.year)
    return APIResponse(message="재계산이 완료되었습니다.")
