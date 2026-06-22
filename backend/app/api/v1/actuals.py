# BMS 실적(Actual) Excel 업로드 및 계획 대비 비교 API
import io
from fastapi import APIRouter, Depends, UploadFile, File, Query, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
import openpyxl

from app.database import get_db
from app.models.actual import ActSales, ActProduction, ActExpense, ActIS, ActCF
from app.models.master import Item
from app.models.plan import PlanSales
from app.schemas.actual import (
    ActualUploadResponse, SheetUploadResult, SalesComparisonRow,
)

router = APIRouter(prefix="/actuals", tags=["actuals"])


async def _process_sales(ws, db: AsyncSession) -> SheetUploadResult:
    result = SheetUploadResult(sheet="매출", inserted=0, updated=0)
    for row in ws.iter_rows(min_row=2, values_only=True):
        year, month, code, qty, amount = (row + (None,) * 5)[:5]
        if not (year and month and code and qty is not None):
            continue
        try:
            item = (await db.execute(
                select(Item).where(Item.code == str(code))
            )).scalar_one_or_none()
            if not item:
                result.errors.append(f"품목코드 없음: {code}")
                continue
            existing = (await db.execute(
                select(ActSales).where(
                    ActSales.item_id == item.id,
                    ActSales.year == int(year),
                    ActSales.month == int(month),
                )
            )).scalar_one_or_none()
            if existing:
                existing.qty = int(qty)
                existing.amount_usd = float(amount) if amount is not None else None
                result.updated += 1
            else:
                db.add(ActSales(
                    item_id=item.id, year=int(year), month=int(month),
                    qty=int(qty),
                    amount_usd=float(amount) if amount is not None else None,
                ))
                result.inserted += 1
        except Exception as e:
            result.errors.append(str(e))
    return result


async def _process_production(ws, db: AsyncSession) -> SheetUploadResult:
    result = SheetUploadResult(sheet="생산", inserted=0, updated=0)
    for row in ws.iter_rows(min_row=2, values_only=True):
        year, month, code, qty = (row + (None,) * 4)[:4]
        if not (year and month and code and qty is not None):
            continue
        try:
            item = (await db.execute(
                select(Item).where(Item.code == str(code))
            )).scalar_one_or_none()
            if not item:
                result.errors.append(f"품목코드 없음: {code}")
                continue
            existing = (await db.execute(
                select(ActProduction).where(
                    ActProduction.item_id == item.id,
                    ActProduction.year == int(year),
                    ActProduction.month == int(month),
                )
            )).scalar_one_or_none()
            if existing:
                existing.qty = int(qty)
                result.updated += 1
            else:
                db.add(ActProduction(
                    item_id=item.id, year=int(year), month=int(month),
                    qty=int(qty),
                ))
                result.inserted += 1
        except Exception as e:
            result.errors.append(str(e))
    return result


async def _process_expense(ws, db: AsyncSession) -> SheetUploadResult:
    result = SheetUploadResult(sheet="원가", inserted=0, updated=0)
    for row in ws.iter_rows(min_row=2, values_only=True):
        year, month, category, account, amount = (row + (None,) * 5)[:5]
        if not (year and month and category and account and amount is not None):
            continue
        try:
            existing = (await db.execute(
                select(ActExpense).where(
                    ActExpense.year == int(year),
                    ActExpense.month == int(month),
                    ActExpense.category == str(category),
                    ActExpense.account == str(account),
                )
            )).scalar_one_or_none()
            if existing:
                existing.amount_usd = float(amount)
                result.updated += 1
            else:
                db.add(ActExpense(
                    year=int(year), month=int(month),
                    category=str(category), account=str(account),
                    amount_usd=float(amount),
                ))
                result.inserted += 1
        except Exception as e:
            result.errors.append(str(e))
    return result


async def _process_investment(ws, db: AsyncSession) -> SheetUploadResult:
    """투자 실적 → act_is (account='투자:{항목명}')"""
    result = SheetUploadResult(sheet="투자", inserted=0, updated=0)
    for row in ws.iter_rows(min_row=2, values_only=True):
        year, month, item_name, amount = (row + (None,) * 4)[:4]
        if not (year and month and item_name and amount is not None):
            continue
        try:
            account = f"투자:{item_name}"
            existing = (await db.execute(
                select(ActIS).where(
                    ActIS.year == int(year),
                    ActIS.month == int(month),
                    ActIS.account == account,
                )
            )).scalar_one_or_none()
            if existing:
                existing.amount_usd = float(amount)
                result.updated += 1
            else:
                db.add(ActIS(
                    year=int(year), month=int(month),
                    account=account, amount_usd=float(amount),
                ))
                result.inserted += 1
        except Exception as e:
            result.errors.append(str(e))
    return result


async def _process_cashflow(ws, db: AsyncSession) -> SheetUploadResult:
    """자금 실적 → act_cf"""
    result = SheetUploadResult(sheet="자금", inserted=0, updated=0)
    for row in ws.iter_rows(min_row=2, values_only=True):
        year, month, category, account, amount = (row + (None,) * 5)[:5]
        if not (year and month and account and amount is not None):
            continue
        try:
            full_account = f"{category}:{account}" if category else str(account)
            existing = (await db.execute(
                select(ActCF).where(
                    ActCF.year == int(year),
                    ActCF.month == int(month),
                    ActCF.account == full_account,
                )
            )).scalar_one_or_none()
            if existing:
                existing.amount_usd = float(amount)
                result.updated += 1
            else:
                db.add(ActCF(
                    year=int(year), month=int(month),
                    account=full_account, amount_usd=float(amount),
                ))
                result.inserted += 1
        except Exception as e:
            result.errors.append(str(e))
    return result


_SHEET_HANDLERS = {
    "매출": _process_sales,
    "생산": _process_production,
    "원가": _process_expense,
    "투자": _process_investment,
    "자금": _process_cashflow,
}


@router.post("/upload", response_model=ActualUploadResponse)
async def upload_actuals(
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
):
    if not file.filename or not file.filename.endswith((".xlsx", ".xlsm")):
        raise HTTPException(status_code=400, detail="xlsx 파일만 업로드 가능합니다.")

    content = await file.read()
    try:
        wb = openpyxl.load_workbook(io.BytesIO(content), read_only=False, data_only=True)
    except Exception:
        raise HTTPException(status_code=400, detail="Excel 파일을 읽을 수 없습니다.")

    sheet_results = []
    for sheet_name, handler in _SHEET_HANDLERS.items():
        if sheet_name in wb.sheetnames:
            res = await handler(wb[sheet_name], db)
        else:
            res = SheetUploadResult(
                sheet=sheet_name, inserted=0, updated=0,
                errors=[f"시트 '{sheet_name}'가 없습니다."],
            )
        sheet_results.append(res)

    await db.commit()

    return ActualUploadResponse(
        results=sheet_results,
        total_inserted=sum(r.inserted for r in sheet_results),
        total_updated=sum(r.updated for r in sheet_results),
        total_errors=sum(len(r.errors) for r in sheet_results),
    )


@router.get("/comparison/sales", response_model=list[SalesComparisonRow])
async def get_sales_comparison(
    version_id: int = Query(...),
    year: int = Query(...),
    db: AsyncSession = Depends(get_db),
):
    """매출 계획 vs 실적 월별 비교 (수량 + 금액)"""
    plan_rows = {
        r.month: r
        for r in (await db.execute(
            select(
                PlanSales.month,
                func.sum(PlanSales.qty).label("plan_qty"),
                func.sum(PlanSales.amount_usd).label("plan_amount"),
            )
            .where(PlanSales.version_id == version_id, PlanSales.year == year)
            .group_by(PlanSales.month)
        )).all()
    }

    act_rows = {
        r.month: r
        for r in (await db.execute(
            select(
                ActSales.month,
                func.sum(ActSales.qty).label("act_qty"),
                func.sum(ActSales.amount_usd).label("act_amount"),
            )
            .where(ActSales.year == year)
            .group_by(ActSales.month)
        )).all()
    }

    result = []
    for month in range(1, 13):
        p = plan_rows.get(month)
        a = act_rows.get(month)
        plan_qty = int(p.plan_qty) if p and p.plan_qty else 0
        act_qty = int(a.act_qty) if a and a.act_qty else 0
        plan_amount = float(p.plan_amount) if p and p.plan_amount else 0.0
        act_amount = float(a.act_amount) if a and a.act_amount else 0.0
        result.append(SalesComparisonRow(
            month=month,
            plan_qty=plan_qty,
            act_qty=act_qty,
            plan_amount=plan_amount,
            act_amount=act_amount,
            qty_variance=act_qty - plan_qty,
            amount_variance=act_amount - plan_amount,
        ))
    return result
