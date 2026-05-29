from pydantic import BaseModel
from typing import Optional
from datetime import datetime


class LocationCreate(BaseModel):
    name: str
    zone: Optional[str] = None
    shelf: Optional[str] = None
    bin: Optional[str] = None
    description: Optional[str] = None
    parent_id: Optional[str] = None


class LocationResponse(LocationCreate):
    id: str
    created_at: datetime

    model_config = {"from_attributes": True}
