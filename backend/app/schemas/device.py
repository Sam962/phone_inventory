from pydantic import BaseModel, field_validator
from typing import Optional, List
from datetime import datetime
from app.models.device import DeviceStatus, DeviceCondition

_ALLOWED_SORT_FIELDS = {
    "created_at", "updated_at", "brand", "model", "status",
    "condition", "carrier", "purchase_price", "sale_price", "inventory_id",
}
_ALLOWED_SORT_ORDERS = {"asc", "desc"}


class DevicePhotoResponse(BaseModel):
    id: str
    url: str
    thumbnail_url: Optional[str] = None
    filename: str
    is_primary: bool

    model_config = {"from_attributes": True}


class DeviceStatusHistoryResponse(BaseModel):
    id: str
    from_status: Optional[str] = None
    to_status: str
    notes: Optional[str] = None
    changed_by: Optional[str] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class DeviceBase(BaseModel):
    brand: str
    model: str
    imei: Optional[str] = None
    imei2: Optional[str] = None
    serial_number: Optional[str] = None
    storage: Optional[str] = None
    color: Optional[str] = None
    carrier: Optional[str] = None
    condition: DeviceCondition = DeviceCondition.good
    battery_health: Optional[int] = None
    is_locked: bool = False
    is_unlocked: bool = True
    lock_carrier: Optional[str] = None
    status: DeviceStatus = DeviceStatus.intake
    purchase_price: Optional[float] = None
    sale_price: Optional[float] = None
    notes: Optional[str] = None
    internal_notes: Optional[str] = None
    location_id: Optional[str] = None

    @field_validator("battery_health")
    @classmethod
    def validate_battery(cls, v):
        if v is not None and not (0 <= v <= 100):
            raise ValueError("Battery health must be between 0 and 100")
        return v


class DeviceCreate(DeviceBase):
    pass


class DeviceUpdate(BaseModel):
    brand: Optional[str] = None
    model: Optional[str] = None
    imei: Optional[str] = None
    imei2: Optional[str] = None
    serial_number: Optional[str] = None
    storage: Optional[str] = None
    color: Optional[str] = None
    carrier: Optional[str] = None
    condition: Optional[DeviceCondition] = None
    battery_health: Optional[int] = None
    is_locked: Optional[bool] = None
    is_unlocked: Optional[bool] = None
    lock_carrier: Optional[str] = None
    status: Optional[DeviceStatus] = None
    purchase_price: Optional[float] = None
    sale_price: Optional[float] = None
    sold_price: Optional[float] = None
    notes: Optional[str] = None
    internal_notes: Optional[str] = None
    location_id: Optional[str] = None


class DeviceResponse(DeviceBase):
    id: str
    inventory_id: str
    qr_code_url: Optional[str] = None
    barcode_url: Optional[str] = None
    sold_price: Optional[float] = None
    sold_at: Optional[datetime] = None
    ai_condition_grade: Optional[str] = None
    suggested_price: Optional[float] = None
    created_at: datetime
    updated_at: datetime
    photos: List[DevicePhotoResponse] = []
    status_history: List[DeviceStatusHistoryResponse] = []

    model_config = {"from_attributes": True}


class DeviceListResponse(BaseModel):
    id: str
    inventory_id: str
    brand: str
    model: str
    imei: Optional[str] = None
    serial_number: Optional[str] = None
    storage: Optional[str] = None
    color: Optional[str] = None
    carrier: Optional[str] = None
    condition: DeviceCondition
    battery_health: Optional[int] = None
    is_locked: bool
    status: DeviceStatus
    purchase_price: Optional[float] = None
    sale_price: Optional[float] = None
    qr_code_url: Optional[str] = None
    created_at: datetime
    photos: List[DevicePhotoResponse] = []

    model_config = {"from_attributes": True}


class DeviceSearchParams(BaseModel):
    q: Optional[str] = None
    imei: Optional[str] = None
    inventory_id: Optional[str] = None
    brand: Optional[str] = None
    model: Optional[str] = None
    carrier: Optional[str] = None
    status: Optional[DeviceStatus] = None
    condition: Optional[DeviceCondition] = None
    is_locked: Optional[bool] = None
    location_id: Optional[str] = None
    page: int = 1
    page_size: int = 20
    sort_by: str = "created_at"
    sort_order: str = "desc"

    @field_validator("sort_by")
    @classmethod
    def validate_sort_by(cls, v: str) -> str:
        if v not in _ALLOWED_SORT_FIELDS:
            raise ValueError(f"Invalid sort_by field. Allowed: {sorted(_ALLOWED_SORT_FIELDS)}")
        return v

    @field_validator("sort_order")
    @classmethod
    def validate_sort_order(cls, v: str) -> str:
        if v not in _ALLOWED_SORT_ORDERS:
            raise ValueError("sort_order must be 'asc' or 'desc'")
        return v


class PaginatedDevices(BaseModel):
    items: List[DeviceListResponse]
    total: int
    page: int
    page_size: int
    pages: int


class BulkStatusUpdate(BaseModel):
    device_ids: List[str]
    status: DeviceStatus
    notes: Optional[str] = None


class BulkLocationUpdate(BaseModel):
    device_ids: List[str]
    location_id: str
