# BMS 손익/현금흐름/버전 API 엔드포인트
from typing import List, Literal, Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, case

from app.database import get_db
from app.schemas.plan import (
    PlanVersionCreate, PlanVersionResponse,
    ISResponse, CFResponse,
)
from app.schemas.common import APIResponse
from app.models.plan import PlanVersion, PlanIS, PlanCF
from app.utils.deps import get_current_user

router = APIRouter(tags=["재무/버전"])


# ── 버전 관리 ──
@router.get("/versions", response_model=List[PlanVersionResponse])
async def list_versions(year: Optional[int] = None, db: AsyncSession = Depends(get_db)):
    q = select(PlanVersion).order_by(PlanVersion.created_at.desc())
    if year:
        q = q.where(PlanVersion.year == year)
    return (await db.execute(q)).scalars().all()

@router.post("/versions", response_model=PlanVersionResponse)
async def create_version(data: PlanVersionCreate, db: AsyncSession = Depends(get_db), current_user=Depends(get_current_user)):
    obj = PlanVersion(**data.model_dump(), created_by=current_user.id)
    db.add(obj)
    await db.flush()
    await db.refresh(obj)
    return obj

@router.post("/versions/{version_id}/snapshot", response_model=PlanVersionResponse)
async def create_snapshot(version_id: int, name: str, db: AsyncSession = Depends(get_db), current_user=Depends(get_current_user)):
    """기존 버전을 복사하여 새 스냅샷 생성"""
    src = await db.get(PlanVersion, version_id)
    if not src:
        raise HTTPException(status_code=404, detail="버전을 찾을 수 없습니다.")
    new_ver = PlanVersion(
        version_type=src.version_type,
        version_name=name,
        parent_id=src.id,
        status="draft",
        year=src.year,
        created_by=current_user.id,
    )
    db.add(new_ver)
    await db.flush()
    await db.refresh(new_ver)
    return new_ver

@router.put("/versions/{version_id}/status", response_model=APIResponse)
async def update_version_status(version_id: int, status: Literal['draft', 'review', 'approved', 'locked'], db: AsyncSession = Depends(get_db), current_user=Depends(get_current_user)):
    ver = await db.get(PlanVersion, version_id)
    if not ver:
        raise HTTPException(status_code=404)
    ver.status = status
    return APIResponse(message=f"상태가 {status}(으)로 변경되었습니다.")


# ── 손익계산서 (IS) ──
@router.get("/financial/is/{version_id}", response_model=List[ISResponse])
async def get_is(version_id: int, year: Optional[int] = None, month: Optional[int] = None, db: AsyncSession = Depends(get_db)):
    q = select(PlanIS).where(PlanIS.version_id == version_id)
    if year:
        q = q.where(PlanIS.year == year)
    if month:
        q = q.where(PlanIS.month == month)
    return (await db.execute(q)).scalars().all()


# ── 현금흐름표 (CF) ──
@router.get("/financial/cf/{version_id}", response_model=List[CFResponse])
async def get_cf(version_id: int, year: Optional[int] = None, month: Optional[int] = None, db: AsyncSession = Depends(get_db)):
    q = select(PlanCF).where(PlanCF.version_id == version_id)
    if year:
        q = q.where(PlanCF.year == year)
    if month:
        q = q.where(PlanCF.month == month)
    return (await db.execute(q)).scalars().all()


# ── 대시보드 요약 ──
@router.get("/dashboard/summary")
async def dashboard_summary(version_id: Optional[int] = None, db: AsyncSession = Depends(get_db), current_user=Depends(get_current_user)):
    """현재 버전의 요약 KPI 반환"""
    from app.models.plan import PlanSales
    from sqlalchemy import func as sa_func

    if not version_id:
        # 승인된 버전 우선, 없으면 최신 버전 사용
        result = await db.execute(
            select(PlanVersion).order_by(
                case((PlanVersion.status == "approved", 0), else_=1),
                PlanVersion.created_at.desc(),
            )
        )
        ver = result.scalars().first()
        if not ver:
            return {"success": True, "data": None, "message": "등록된 버전이 없습니다."}
        version_id = ver.id

    # 매출 합계
    sales_result = await db.execute(
        select(PlanSales).where(PlanSales.version_id == version_id)
    )
    sales = sales_result.scalars().all()
    total_sales = sum(float(s.amount_usd or 0) for s in sales)
    total_qty = sum(s.qty for s in sales)

    # 손익계산서에서 비용/이익 집계
    is_result = await db.execute(
        select(PlanIS).where(PlanIS.version_id == version_id)
    )
    is_rows = is_result.scalars().all()
    is_map: dict[str, float] = {}
    for row in is_rows:
        is_map[row.account] = is_map.get(row.account, 0.0) + float(row.amount_usd or 0)

    total_cost = is_map.get("매출원가", 0.0)
    operating_profit = is_map.get("영업이익", 0.0)

    return {
        "success": True,
        "data": {
            "version_id": version_id,
            "total_sales_usd": total_sales,
            "total_qty": total_qty,
            "total_cost_usd": total_cost,
            "operating_profit_usd": operating_profit,
        },
    }
