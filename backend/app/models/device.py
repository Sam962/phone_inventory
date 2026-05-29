import uuid
from datetime import datetime
from typing import Optional
from sqlalchemy import String, Float, Integer, Boolean, DateTime, Text, Enum as SAEnum, ForeignKey, JSON
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.db.base import Base
import enum


class DeviceStatus(str, enum.Enum):
    intake = "intake"
    testing = "testing"
    repair = "repair"
    available = "available"
    reserved = "reserved"
    sold = "sold"
    locked = "locked"
    parts = "parts"
    archived = "archived"


class DeviceCondition(str, enum.Enum):
    new = "new"
    like_new = "like_new"
    good = "good"
    fair = "fair"
    poor = "poor"
    for_parts = "for_parts"


class Device(Base):
    __tablename__ = "devices"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    inventory_id: Mapped[str] = mapped_column(String(50), unique=True, nullable=False, index=True)

    # Device info
    brand: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    model: Mapped[str] = mapped_column(String(200), nullable=False, index=True)
    imei: Mapped[Optional[str]] = mapped_column(String(20), nullable=True, index=True)
    imei2: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)
    serial_number: Mapped[Optional[str]] = mapped_column(String(100), nullable=True, index=True)
    storage: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)
    color: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    carrier: Mapped[Optional[str]] = mapped_column(String(100), nullable=True, index=True)

    # Condition
    condition: Mapped[DeviceCondition] = mapped_column(SAEnum(DeviceCondition), default=DeviceCondition.good)
    battery_health: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)  # percentage
    is_locked: Mapped[bool] = mapped_column(Boolean, default=False)
    is_unlocked: Mapped[bool] = mapped_column(Boolean, default=True)
    lock_carrier: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)

    # Status
    status: Mapped[DeviceStatus] = mapped_column(SAEnum(DeviceStatus), default=DeviceStatus.intake, index=True)

    # Financial
    purchase_price: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    sale_price: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    sold_price: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    sold_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)

    # Notes
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    internal_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Location
    location_id: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("locations.id"), nullable=True)
    location: Mapped[Optional["Location"]] = relationship("Location", back_populates="devices")

    # QR / Barcode
    qr_code_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    barcode_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)

    # AI grading
    ai_condition_grade: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    ai_condition_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    suggested_price: Mapped[Optional[float]] = mapped_column(Float, nullable=True)

    # Metadata
    extra_data: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    created_by: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("users.id"), nullable=True)

    # Relationships
    photos: Mapped[list["DevicePhoto"]] = relationship("DevicePhoto", back_populates="device", cascade="all, delete-orphan")
    status_history: Mapped[list["DeviceStatusHistory"]] = relationship("DeviceStatusHistory", back_populates="device", cascade="all, delete-orphan", order_by="DeviceStatusHistory.created_at")
    repair_tickets: Mapped[list["RepairTicket"]] = relationship("RepairTicket", back_populates="device", cascade="all, delete-orphan")


class DevicePhoto(Base):
    __tablename__ = "device_photos"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    device_id: Mapped[str] = mapped_column(String(36), ForeignKey("devices.id"), nullable=False, index=True)
    url: Mapped[str] = mapped_column(String(500), nullable=False)
    thumbnail_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    filename: Mapped[str] = mapped_column(String(255), nullable=False)
    is_primary: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    device: Mapped["Device"] = relationship("Device", back_populates="photos")


class DeviceStatusHistory(Base):
    __tablename__ = "device_status_history"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    device_id: Mapped[str] = mapped_column(String(36), ForeignKey("devices.id"), nullable=False, index=True)
    from_status: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    to_status: Mapped[str] = mapped_column(String(50), nullable=False)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    changed_by: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("users.id"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    device: Mapped["Device"] = relationship("Device", back_populates="status_history")
