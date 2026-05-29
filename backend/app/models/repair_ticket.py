import uuid
from datetime import datetime
from typing import Optional
from sqlalchemy import String, DateTime, Text, Float, ForeignKey, Enum as SAEnum
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.db.base import Base
import enum


class RepairStatus(str, enum.Enum):
    open = "open"
    in_progress = "in_progress"
    waiting_parts = "waiting_parts"
    completed = "completed"
    cancelled = "cancelled"


class RepairTicket(Base):
    __tablename__ = "repair_tickets"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    ticket_number: Mapped[str] = mapped_column(String(50), unique=True, nullable=False, index=True)
    device_id: Mapped[str] = mapped_column(String(36), ForeignKey("devices.id"), nullable=False, index=True)
    assigned_to: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("users.id"), nullable=True)
    status: Mapped[RepairStatus] = mapped_column(SAEnum(RepairStatus), default=RepairStatus.open)
    issue_description: Mapped[str] = mapped_column(Text, nullable=False)
    resolution_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    parts_cost: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    labor_cost: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    due_date: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)
    completed_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    created_by: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("users.id"), nullable=True)

    device: Mapped["Device"] = relationship("Device", back_populates="repair_tickets")
