# BMS 이력/감사 로그 ORM 모델
from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, JSON
from sqlalchemy.sql import func

from app.database import Base


class MasterUpdateProposal(Base):
    __tablename__ = "master_update_proposal"
    id = Column(Integer, primary_key=True, autoincrement=True)
    master_table = Column(String(100), nullable=False)
    master_id = Column(Integer, nullable=False)
    field = Column(String(200), nullable=False)
    current_value = Column(Text)
    proposed_value = Column(Text)
    basis = Column(Text)
    weight_config = Column(String(100))
    approval_status = Column(String(20), nullable=False, default="pending")
    approver_id = Column(Integer, ForeignKey("mst_user.id"))
    approved_at = Column(DateTime(timezone=True))
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class AuditLog(Base):
    __tablename__ = "audit_log"
    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("mst_user.id"))
    action = Column(String(20), nullable=False)
    table_name = Column(String(100), nullable=False)
    record_id = Column(Integer)
    before_json = Column(JSON)
    after_json = Column(JSON)
    timestamp = Column(DateTime(timezone=True), server_default=func.now())


class ChangeLog(Base):
    __tablename__ = "change_log"
    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("mst_user.id"))
    version_id = Column(Integer, ForeignKey("plan_version.id"))
    summary = Column(String(500))
    reason = Column(Text)
    timestamp = Column(DateTime(timezone=True), server_default=func.now())
