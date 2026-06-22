# BMS V1 API 라우터 통합
from fastapi import APIRouter, Depends

from app.api.v1.auth import router as auth_router
from app.api.v1.master import router as master_router
from app.api.v1.sales_plan import router as sales_router
from app.api.v1.plans import router as plans_router
from app.api.v1.financial import router as financial_router
from app.api.v1.actuals import router as actuals_router
from app.utils.deps import get_current_user

router = APIRouter(prefix="/api/v1")
router.include_router(auth_router)
router.include_router(master_router, dependencies=[Depends(get_current_user)])
router.include_router(sales_router, dependencies=[Depends(get_current_user)])
router.include_router(plans_router, dependencies=[Depends(get_current_user)])
router.include_router(financial_router, dependencies=[Depends(get_current_user)])
router.include_router(actuals_router, dependencies=[Depends(get_current_user)])
