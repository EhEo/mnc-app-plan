# BMS 실적/차이 데이터 ORM 모델
from sqlalchemy import Column, Integer, String, Numeric, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.database import Base


class ActSales(Base):
    __tablename__ = "act_sales"
    id = Column(Integer, primary_key=True, autoincrement=True)
    item_id = Column(Integer, ForeignKey("mst_item.id"), nullable=False)
    year = Column(Integer, nullable=False)
    month = Column(Integer, nullable=False)
    qty = Column(Integer, nullable=False, default=0)
    unit_price_act = Column(Numeric(12, 4))
    amount_usd = Column(Numeric(15, 2))
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class ActProduction(Base):
    __tablename__ = "act_production"
    id = Column(Integer, primary_key=True, autoincrement=True)
    item_id = Column(Integer, ForeignKey("mst_item.id"), nullable=False)
    workstation_id = Column(Integer, ForeignKey("mst_workstation.id"))
    year = Column(Integer, nullable=False)
    month = Column(Integer, nullable=False)
    qty = Column(Integer, nullable=False, default=0)
    actual_yield = Column(Numeric(5, 4))
    actual_uph = Column(Numeric(10, 2))
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class ActLabor(Base):
    __tablename__ = "act_labor"
    id = Column(Integer, primary_key=True, autoincrement=True)
    dept = Column(String(100), nullable=False)
    workstation_id = Column(Integer, ForeignKey("mst_workstation.id"))
    grade = Column(String(100))
    year = Column(Integer, nullable=False)
    month = Column(Integer, nullable=False)
    headcount = Column(Integer, nullable=False, default=0)
    work_hours = Column(Numeric(10, 2))
    cost_usd = Column(Numeric(12, 2))
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class ActMaterial(Base):
    __tablename__ = "act_material"
    id = Column(Integer, primary_key=True, autoincrement=True)
    material_id = Column(Integer, ForeignKey("mst_material.id"), nullable=False)
    year = Column(Integer, nullable=False)
    month = Column(Integer, nullable=False)
    qty_kg = Column(Numeric(15, 4), nullable=False, default=0)
    unit_price_act = Column(Numeric(10, 4))
    amount_usd = Column(Numeric(15, 2))
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class ActOutsourcing(Base):
    __tablename__ = "act_outsourcing"
    id = Column(Integer, primary_key=True, autoincrement=True)
    item_id = Column(Integer, ForeignKey("mst_item.id"), nullable=False)
    process_id = Column(Integer, ForeignKey("mst_process.id"), nullable=False)
    year = Column(Integer, nullable=False)
    month = Column(Integer, nullable=False)
    qty = Column(Integer, nullable=False, default=0)
    unit_price_act = Column(Numeric(12, 4))
    amount_usd = Column(Numeric(15, 2))
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class ActExpense(Base):
    __tablename__ = "act_expense"
    id = Column(Integer, primary_key=True, autoincrement=True)
    category = Column(String(20), nullable=False)
    account = Column(String(200), nullable=False)
    year = Column(Integer, nullable=False)
    month = Column(Integer, nullable=False)
    amount_usd = Column(Numeric(15, 2), nullable=False, default=0)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class ActIS(Base):
    __tablename__ = "act_is"
    id = Column(Integer, primary_key=True, autoincrement=True)
    year = Column(Integer, nullable=False)
    month = Column(Integer, nullable=False)
    account = Column(String(200), nullable=False)
    amount_usd = Column(Numeric(15, 2), nullable=False, default=0)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class ActCF(Base):
    __tablename__ = "act_cf"
    id = Column(Integer, primary_key=True, autoincrement=True)
    year = Column(Integer, nullable=False)
    month = Column(Integer, nullable=False)
    account = Column(String(200), nullable=False)
    amount_usd = Column(Numeric(15, 2), nullable=False, default=0)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class VarianceReport(Base):
    __tablename__ = "variance_report"
    id = Column(Integer, primary_key=True, autoincrement=True)
    plan_version_id = Column(Integer, ForeignKey("plan_version.id"), nullable=False)
    year = Column(Integer, nullable=False)
    month = Column(Integer, nullable=False)
    dimension = Column(String(100), nullable=False)
    metric = Column(String(200), nullable=False)
    plan_value = Column(Numeric(15, 2))
    actual_value = Column(Numeric(15, 2))
    variance_abs = Column(Numeric(15, 2))
    variance_pct = Column(Numeric(8, 4))
    created_at = Column(DateTime(timezone=True), server_default=func.now())
