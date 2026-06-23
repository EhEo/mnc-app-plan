# BMS 마스터 데이터 ORM 모델 (기준정보 14개 테이블)
from sqlalchemy import Column, Integer, String, Numeric, Boolean, Date, DateTime, ForeignKey, Text, CheckConstraint
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.database import Base


class Customer(Base):
    __tablename__ = "mst_customer"
    id = Column(Integer, primary_key=True, autoincrement=True)
    code = Column(String(50), unique=True, nullable=False)
    name = Column(String(200), nullable=False)
    country = Column(String(100))
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
    items = relationship("Item", back_populates="customer")


class Item(Base):
    __tablename__ = "mst_item"
    id = Column(Integer, primary_key=True, autoincrement=True)
    code = Column(String(50), unique=True, nullable=False)
    name = Column(String(200), nullable=False)
    customer_id = Column(Integer, ForeignKey("mst_customer.id"))
    category = Column(String(50), nullable=False)
    material_id = Column(Integer, ForeignKey("mst_material.id"), nullable=False)
    weight_shot = Column(Numeric(10, 4))
    weight_product = Column(Numeric(10, 4))
    cavity = Column(Integer, default=1)
    active = Column(Boolean, default=True)
    standard_cycle_time = Column(Numeric(10, 4))
    standard_utilization_rate = Column(Numeric(5, 4))
    standard_process_yield = Column(Numeric(5, 4))
    outsourcing_flag = Column(Boolean, default=False)
    outsourcing_vendor = Column(String(200))
    outsourcing_unit_price = Column(Numeric(12, 2))
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
    customer = relationship("Customer", back_populates="items")
    material_ref = relationship("Material", back_populates="items")
    prices = relationship("ItemPrice", back_populates="item")
    routings = relationship("ItemRouting", back_populates="item")


class ItemPrice(Base):
    __tablename__ = "mst_item_price"
    id = Column(Integer, primary_key=True, autoincrement=True)
    item_id = Column(Integer, ForeignKey("mst_item.id"), nullable=False)
    price_usd = Column(Numeric(12, 4), nullable=False)
    effective_from = Column(Date, nullable=False)
    effective_to = Column(Date)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    item = relationship("Item", back_populates="prices")


class Process(Base):
    __tablename__ = "mst_process"
    id = Column(Integer, primary_key=True, autoincrement=True)
    code = Column(String(50), unique=True, nullable=False)
    name = Column(String(200), nullable=False)
    type = Column(String(50), nullable=False)
    std_yield = Column(Numeric(5, 4), nullable=False, default=1.0)
    labor_coef = Column(Numeric(5, 4), default=1.0)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
    routings = relationship("ItemRouting", back_populates="process")
    workstations = relationship("Workstation", back_populates="process_ref")


class ItemRouting(Base):
    __tablename__ = "mst_item_routing"
    id = Column(Integer, primary_key=True, autoincrement=True)
    item_id = Column(Integer, ForeignKey("mst_item.id"), nullable=False)
    process_id = Column(Integer, ForeignKey("mst_process.id"), nullable=False)
    sequence = Column(Integer, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    item = relationship("Item", back_populates="routings")
    process = relationship("Process", back_populates="routings")


class Workstation(Base):
    __tablename__ = "mst_workstation"
    id = Column(Integer, primary_key=True, autoincrement=True)
    code = Column(String(50), unique=True, nullable=False)
    name = Column(String(200), nullable=False)
    process_id = Column(Integer, ForeignKey("mst_process.id"))
    daily_hours = Column(Numeric(6, 2), default=24)
    monthly_days = Column(Numeric(6, 2), default=26)
    utilization_rate = Column(Numeric(5, 4), default=0.9300)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
    process_ref = relationship("Process", back_populates="workstations")
    uph_records = relationship("WsUph", back_populates="workstation")


class WsUph(Base):
    __tablename__ = "mst_ws_uph"
    id = Column(Integer, primary_key=True, autoincrement=True)
    workstation_id = Column(Integer, ForeignKey("mst_workstation.id"), nullable=False)
    item_id = Column(Integer, ForeignKey("mst_item.id"), nullable=False)
    uph = Column(Numeric(10, 2), nullable=False)
    effective_from = Column(Date, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    workstation = relationship("Workstation", back_populates="uph_records")
    item = relationship("Item")


class Equipment(Base):
    __tablename__ = "mst_equipment"
    id = Column(Integer, primary_key=True, autoincrement=True)
    code = Column(String(50), unique=True, nullable=False)
    name = Column(String(200), nullable=False)
    type = Column(String(50), nullable=False)
    owned_qty = Column(Integer, default=0)
    leased_qty = Column(Integer, default=0)
    capa_per_day = Column(Numeric(10, 2))
    acquisition_cost = Column(Numeric(15, 2))
    useful_life_years = Column(Integer)
    lease_monthly_fee = Column(Numeric(12, 2))
    operational_from = Column(Date)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())


class Material(Base):
    __tablename__ = "mst_material"
    id = Column(Integer, primary_key=True, autoincrement=True)
    code = Column(String(50), unique=True, nullable=False)
    name = Column(String(200), nullable=False)
    price_usd_per_kg = Column(Numeric(10, 4), nullable=False)
    effective_from = Column(Date, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    items = relationship("Item", back_populates="material_ref")


class LaborRate(Base):
    __tablename__ = "mst_labor_rate"
    id = Column(Integer, primary_key=True, autoincrement=True)
    dept = Column(String(100), nullable=False)
    grade = Column(String(100), nullable=False)
    nationality = Column(String(20), nullable=False)
    monthly_salary_usd = Column(Numeric(12, 2), nullable=False)
    increase_rate = Column(Numeric(5, 4), default=0)
    insurance_rate = Column(Numeric(5, 4), default=0.235)
    meal_rate_usd = Column(Numeric(10, 2), default=0)
    welfare_rate = Column(Numeric(5, 4), default=0)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())


class FxRate(Base):
    __tablename__ = "mst_fx_rate"
    id = Column(Integer, primary_key=True, autoincrement=True)
    from_currency = Column(String(3), nullable=False, default="USD")
    to_currency = Column(String(3), nullable=False)
    rate = Column(Numeric(15, 6), nullable=False)
    rate_date = Column(Date, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class Ratio(Base):
    __tablename__ = "mst_ratio"
    id = Column(Integer, primary_key=True, autoincrement=True)
    category = Column(String(20), nullable=False)
    account = Column(String(200), nullable=False)
    ratio_pct = Column(Numeric(8, 4), nullable=False)
    effective_from = Column(Date, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class User(Base):
    __tablename__ = "mst_user"
    id = Column(Integer, primary_key=True, autoincrement=True)
    login_id = Column(String(100), unique=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    name = Column(String(200), nullable=False)
    dept = Column(String(100))
    role = Column(String(20), nullable=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())


class RolePermission(Base):
    __tablename__ = "mst_role_permission"
    id = Column(Integer, primary_key=True, autoincrement=True)
    role = Column(String(20), nullable=False)
    module = Column(String(50), nullable=False)
    can_create = Column(Boolean, default=False)
    can_read = Column(Boolean, default=True)
    can_update = Column(Boolean, default=False)
    can_delete = Column(Boolean, default=False)
    can_approve = Column(Boolean, default=False)
