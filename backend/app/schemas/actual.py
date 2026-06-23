# BMS 실적(Actual) Pydantic 스키마
from typing import List
from pydantic import BaseModel


class SheetUploadResult(BaseModel):
    sheet: str
    inserted: int
    updated: int
    errors: List[str] = []


class ActualUploadResponse(BaseModel):
    results: List[SheetUploadResult]
    total_inserted: int
    total_updated: int
    total_errors: int


class SalesComparisonRow(BaseModel):
    month: int
    plan_qty: int = 0
    act_qty: int = 0
    plan_amount: float = 0.0
    act_amount: float = 0.0
    qty_variance: int = 0
    amount_variance: float = 0.0


class ProductionComparisonRow(BaseModel):
    month: int
    plan_qty: int = 0
    act_qty: int = 0
    qty_variance: int = 0


class ExpenseComparisonRow(BaseModel):
    month: int
    plan_amount: float = 0.0
    act_amount: float = 0.0
    amount_variance: float = 0.0


class InvestmentComparisonRow(BaseModel):
    month: int
    plan_amount: float = 0.0
    act_amount: float = 0.0
    amount_variance: float = 0.0


class CashflowComparisonRow(BaseModel):
    month: int
    plan_amount: float = 0.0
    act_amount: float = 0.0
    amount_variance: float = 0.0
