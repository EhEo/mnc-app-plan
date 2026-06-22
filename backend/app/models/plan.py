# BMS 계획 데이터 ORM 모델 (plan_* 12개 테이블)
from sqlalchemy import Column, Integer, String, Numeric, Boolean, Date, DateTime, ForeignKey, Text, CheckConstraint
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.database import Base


class PlanVersion(Base):
    __tablename__ = "plan_version"
    id = Column(Integer, primary_key=True, autoincrement=True)
    version_type = Column(String(20), nullable=False)
    version_name = Column(String(200), nullable=False)
    parent_id = Column(Integer, ForeignKey("plan_version.id"))
    status = Column(String(20), nullable=False, default="draft")
    scenario_type = Column(String(20))
    year = Column(Integer, nullable=False)
    description = Column(Text)
    created_by = Column(Integer, ForeignKey("mst_user.id"))
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    locked_at = Column(DateTime(timezone=True))
    locked_by = Column(Integer, ForeignKey("mst_user.id"))
    sales = relationship("PlanSales", back_populates="version", cascade="all, delete-orphan")
    production = relationship("PlanProduction", back_populates="version", cascade="all, delete-orphan")
    labor_fixed = relationship("PlanLaborFixed", back_populates="version", cascade="all, delete-orphan")
    labor_direct = relationship("PlanLaborDirect", back_populates="version", cascade="all, delete-orphan")
    materials = relationship("PlanMaterial", back_populates="version", cascade="all, delete-orphan")
    outsourcing = relationship("PlanOutsourcing", back_populates="version", cascade="all, delete-orphan")
    expenses = relationship("PlanExpense", back_populates="version", cascade="all, delete-orphan")
    investments = relationship("PlanInvestment", back_populates="version", cascade="all, delete-orphan")
    fa_loans = relationship("PlanFaLoan", back_populates="version", cascade="all, delete-orphan")
    is_records = relationship("PlanIS", back_populates="version", cascade="all, delete-orphan")
    cf_records = relationship("PlanCF", back_populates="version", cascade="all, delete-orphan")


class PlanSales(Base):
    __tablename__ = "plan_sales"
    id = Column(Integer, primary_key=True, autoincrement=True)
    version_id = Column(Integer, ForeignKey("plan_version.id"), nullable=False)
    item_id = Column(Integer, ForeignKey("mst_item.id"), nullable=False)
    year = Column(Integer, nullable=False)
    month = Column(Integer, nullable=False)
    qty = Column(Integer, nullable=False, default=0)
    unit_price_usd = Column(Numeric(12, 4))
    amount_usd = Column(Numeric(15, 2))
    override_price = Column(Boolean, default=False)
    override_reason = Column(Text)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
    version = relationship("PlanVersion", back_populates="sales")


class PlanProduction(Base):
    __tablename__ = "plan_production"
    id = Column(Integer, primary_key=True, autoincrement=True)
    version_id = Column(Integer, ForeignKey("plan_version.id"), nullable=False)
    item_id = Column(Integer, ForeignKey("mst_item.id"), nullable=False)
    year = Column(Integer, nullable=False)
    month = Column(Integer, nullable=False)
    plan_qty = Column(Integer, nullable=False, default=0)
    equipment_hours = Column(Numeric(12, 4))
    equip_count = Column(Numeric(8, 2))
    override_qty = Column(Integer)
    override_reason = Column(Text)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    version = relationship("PlanVersion", back_populates="production")


class PlanLaborFixed(Base):
    __tablename__ = "plan_labor_fixed"
    id = Column(Integer, primary_key=True, autoincrement=True)
    version_id = Column(Integer, ForeignKey("plan_version.id"), nullable=False)
    dept = Column(String(100), nullable=False)
    grade = Column(String(100), nullable=False)
    nationality = Column(String(20), nullable=False)
    year = Column(Integer, nullable=False)
    month = Column(Integer, nullable=False)
    headcount = Column(Integer, nullable=False, default=0)
    cost_usd = Column(Numeric(12, 2))
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
    version = relationship("PlanVersion", back_populates="labor_fixed")


class PlanLaborDirect(Base):
    __tablename__ = "plan_labor_direct"
    id = Column(Integer, primary_key=True, autoincrement=True)
    version_id = Column(Integer, ForeignKey("plan_version.id"), nullable=False)
    workstation_id = Column(Integer, ForeignKey("mst_workstation.id"), nullable=False)
    year = Column(Integer, nullable=False)
    month = Column(Integer, nullable=False)
    required_hours = Column(Numeric(12, 4))
    required_headcount = Column(Numeric(10, 2))
    override_headcount = Column(Integer)
    override_reason = Column(Text)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    version = relationship("PlanVersion", back_populates="labor_direct")


class PlanMaterial(Base):
    __tablename__ = "plan_material"
    id = Column(Integer, primary_key=True, autoincrement=True)
    version_id = Column(Integer, ForeignKey("plan_version.id"), nullable=False)
    material_id = Column(Integer, ForeignKey("mst_material.id"), nullable=False)
    year = Column(Integer, nullable=False)
    month = Column(Integer, nullable=False)
    qty_kg = Column(Numeric(15, 4), nullable=False, default=0)
    unit_price_usd_per_kg = Column(Numeric(10, 4))
    amount_usd = Column(Numeric(15, 2))
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    version = relationship("PlanVersion", back_populates="materials")


class PlanOutsourcing(Base):
    __tablename__ = "plan_outsourcing"
    id = Column(Integer, primary_key=True, autoincrement=True)
    version_id = Column(Integer, ForeignKey("plan_version.id"), nullable=False)
    item_id = Column(Integer, ForeignKey("mst_item.id"), nullable=False)
    process_id = Column(Integer, ForeignKey("mst_process.id"), nullable=False)
    year = Column(Integer, nullable=False)
    month = Column(Integer, nullable=False)
    qty = Column(Integer, nullable=False, default=0)
    unit_price_usd = Column(Numeric(12, 4))
    amount_usd = Column(Numeric(15, 2))
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    version = relationship("PlanVersion", back_populates="outsourcing")


class PlanExpense(Base):
    __tablename__ = "plan_expense"
    id = Column(Integer, primary_key=True, autoincrement=True)
    version_id = Column(Integer, ForeignKey("plan_version.id"), nullable=False)
    category = Column(String(20), nullable=False)
    account = Column(String(200), nullable=False)
    year = Column(Integer, nullable=False)
    month = Column(Integer, nullable=False)
    amount_usd = Column(Numeric(15, 2), nullable=False, default=0)
    source = Column(String(20), nullable=False, default="auto")
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    version = relationship("PlanVersion", back_populates="expenses")


class PlanInvestment(Base):
    __tablename__ = "plan_investment"
    id = Column(Integer, primary_key=True, autoincrement=True)
    version_id = Column(Integer, ForeignKey("plan_version.id"), nullable=False)
    category = Column(String(50), nullable=False)
    item_name = Column(String(200), nullable=False)
    qty = Column(Integer, nullable=False, default=1)
    unit_price_usd = Column(Numeric(15, 2))
    total_usd = Column(Numeric(15, 2))
    acquisition_date = Column(Date)
    finance_method = Column(String(20))
    depreciation_method = Column(String(20), default="straight_line")
    useful_life_years = Column(Integer)
    interest_rate = Column(Numeric(5, 4))
    term_months = Column(Integer)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    version = relationship("PlanVersion", back_populates="investments")


class PlanFaLoan(Base):
    __tablename__ = "plan_fa_loan"
    id = Column(Integer, primary_key=True, autoincrement=True)
    version_id = Column(Integer, ForeignKey("plan_version.id"), nullable=False)
    equipment_name = Column(String(200), nullable=False)
    lender = Column(String(200))
    principal_usd = Column(Numeric(15, 2), nullable=False)
    remaining_principal_usd = Column(Numeric(15, 2))
    term_months = Column(Integer)
    interest_rate = Column(Numeric(5, 4))
    start_date = Column(Date)
    monthly_principal_usd = Column(Numeric(12, 2))
    monthly_interest_usd = Column(Numeric(12, 2))
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    version = relationship("PlanVersion", back_populates="fa_loans")


class PlanIS(Base):
    __tablename__ = "plan_is"
    id = Column(Integer, primary_key=True, autoincrement=True)
    version_id = Column(Integer, ForeignKey("plan_version.id"), nullable=False)
    year = Column(Integer, nullable=False)
    month = Column(Integer, nullable=False)
    account = Column(String(200), nullable=False)
    amount_usd = Column(Numeric(15, 2), nullable=False, default=0)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    version = relationship("PlanVersion", back_populates="is_records")


class PlanCF(Base):
    __tablename__ = "plan_cf"
    id = Column(Integer, primary_key=True, autoincrement=True)
    version_id = Column(Integer, ForeignKey("plan_version.id"), nullable=False)
    year = Column(Integer, nullable=False)
    month = Column(Integer, nullable=False)
    category = Column(String(20), nullable=False)
    account = Column(String(200), nullable=False)
    amount_usd = Column(Numeric(15, 2), nullable=False, default=0)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    version = relationship("PlanVersion", back_populates="cf_records")
