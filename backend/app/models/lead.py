from datetime import datetime
from typing import List, Optional
from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base
from app.models.base_utils import utcnow


class Lead(Base):
    __tablename__ = "leads"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    lead_reference: Mapped[str] = mapped_column(String(32), unique=True, index=True, nullable=False)
    full_name: Mapped[str] = mapped_column(String(120), nullable=False)
    email: Mapped[str] = mapped_column(String(255), index=True, nullable=False)
    mobile: Mapped[str] = mapped_column(String(20), nullable=False)
    interested_service: Mapped[str] = mapped_column(String(150), index=True, nullable=False)
    message: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    consent_given: Mapped[bool] = mapped_column(Boolean, nullable=False)
    consent_timestamp: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    source: Mapped[str] = mapped_column(String(20), index=True, nullable=False, default="website")
    chat_session_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("chat_sessions.id", ondelete="SET NULL"), index=True, nullable=True
    )
    status: Mapped[str] = mapped_column(String(20), index=True, nullable=False, default="New")
    idempotency_key: Mapped[Optional[str]] = mapped_column(String(100), unique=True, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True, nullable=False, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow
    )

    chat_session: Mapped[Optional["ChatSession"]] = relationship("ChatSession", back_populates="leads")
    follow_up_task: Mapped[Optional["FollowUpTask"]] = relationship(
        "FollowUpTask", back_populates="lead", uselist=False, cascade="all, delete-orphan"
    )
    automation_logs: Mapped[List["AutomationLog"]] = relationship(
        "AutomationLog", back_populates="lead", cascade="all, delete-orphan"
    )
