from fastapi import APIRouter, Depends, HTTPException, status, Query, UploadFile, File, Form
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Optional, List
from datetime import datetime
import math

from app.db.session import get_db
from app.schemas.device import (
    DeviceCreate, DeviceUpdate, DeviceResponse, DeviceListResponse,
    DeviceSearchParams, PaginatedDevices, BulkStatusUpdate, BulkLocationUpdate,
)
from app.repositories.device_repository import DeviceRepository
from app.services.qr_service import generate_inventory_id, generate_qr_code, generate_barcode, get_device_url
from app.services.storage_service import save_device_photo
from app.core.deps import get_current_user, require_staff, require_admin
from app.models.user import User

router = APIRouter(prefix="/devices", tags=["devices"])


@router.post("/", response_model=DeviceResponse, status_code=201)
async def create_device(
    data: DeviceCreate,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_staff),
):
    repo = DeviceRepository(db)

    # Check duplicate IMEI
    if data.imei:
        existing = await repo.get_by_imei(data.imei)
        if existing:
            raise HTTPException(status_code=409, detail=f"Device with IMEI {data.imei} already exists (ID: {existing.inventory_id})")

    inventory_id = generate_inventory_id()
    # Ensure uniqueness
    while await repo.get_by_inventory_id(inventory_id):
        inventory_id = generate_inventory_id()

    device = await repo.create(data, inventory_id, created_by=user.id)

    # Generate QR and barcode
    device_url = get_device_url(inventory_id)
    device.qr_code_url = generate_qr_code(inventory_id, device_url)
    device.barcode_url = generate_barcode(inventory_id)

    # Add initial status history
    await repo.add_status_history(device.id, None, data.status.value, "Device created", user.id)

    await db.commit()
    await db.refresh(device)
    return DeviceResponse.model_validate(device)


@router.get("/", response_model=PaginatedDevices)
async def list_devices(
    q: Optional[str] = Query(None),
    imei: Optional[str] = Query(None),
    inventory_id: Optional[str] = Query(None),
    brand: Optional[str] = Query(None),
    model: Optional[str] = Query(None),
    carrier: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    condition: Optional[str] = Query(None),
    is_locked: Optional[bool] = Query(None),
    location_id: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    sort_by: str = Query("created_at"),
    sort_order: str = Query("desc"),
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    from app.models.device import DeviceStatus, DeviceCondition
    params = DeviceSearchParams(
        q=q, imei=imei, inventory_id=inventory_id, brand=brand, model=model,
        carrier=carrier,
        status=DeviceStatus(status) if status else None,
        condition=DeviceCondition(condition) if condition else None,
        is_locked=is_locked, location_id=location_id,
        page=page, page_size=page_size, sort_by=sort_by, sort_order=sort_order,
    )
    repo = DeviceRepository(db)
    devices, total = await repo.search(params)
    return PaginatedDevices(
        items=[DeviceListResponse.model_validate(d) for d in devices],
        total=total,
        page=page,
        page_size=page_size,
        pages=math.ceil(total / page_size),
    )


@router.get("/dashboard/stats")
async def dashboard_stats(
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    repo = DeviceRepository(db)
    stats = await repo.get_dashboard_stats()
    activity = await repo.get_recent_activity(20)
    stats["recent_activity"] = [
        {
            "device_id": a.device_id,
            "from_status": a.from_status,
            "to_status": a.to_status,
            "notes": a.notes,
            "created_at": a.created_at.isoformat(),
        }
        for a in activity
    ]
    return stats


@router.get("/{device_id}", response_model=DeviceResponse)
async def get_device(
    device_id: str,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    repo = DeviceRepository(db)
    # Try by UUID first, then by inventory_id
    device = await repo.get_by_id(device_id)
    if not device:
        device = await repo.get_by_inventory_id(device_id)
    if not device:
        raise HTTPException(status_code=404, detail="Device not found")
    return DeviceResponse.model_validate(device)


@router.put("/{device_id}", response_model=DeviceResponse)
async def update_device(
    device_id: str,
    data: DeviceUpdate,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_staff),
):
    repo = DeviceRepository(db)
    device = await repo.get_by_id(device_id)
    if not device:
        raise HTTPException(status_code=404, detail="Device not found")

    old_status = device.status
    device = await repo.update(device, data)

    if data.status and data.status != old_status:
        await repo.add_status_history(device_id, old_status, data.status.value, data.model_dump().get("notes"), user.id)
        if data.status.value == "sold":
            device.sold_at = datetime.utcnow()

    await db.commit()
    await db.refresh(device)
    return DeviceResponse.model_validate(device)


@router.delete("/{device_id}", status_code=204)
async def delete_device(
    device_id: str,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_admin),
):
    repo = DeviceRepository(db)
    device = await repo.get_by_id(device_id)
    if not device:
        raise HTTPException(status_code=404, detail="Device not found")
    await repo.delete(device)
    await db.commit()


@router.post("/{device_id}/photos", status_code=201)
async def upload_photo(
    device_id: str,
    file: UploadFile = File(...),
    is_primary: bool = Form(False),
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_staff),
):
    repo = DeviceRepository(db)
    device = await repo.get_by_id(device_id)
    if not device:
        raise HTTPException(status_code=404, detail="Device not found")

    saved = await save_device_photo(file, device_id)
    photo = await repo.add_photo(
        device_id=device_id,
        url=saved["url"],
        thumbnail_url=saved.get("thumbnail_url"),
        filename=saved["filename"],
        is_primary=is_primary,
    )
    await db.commit()
    return {"id": photo.id, "url": photo.url, "thumbnail_url": photo.thumbnail_url}


@router.post("/{device_id}/regenerate-qr")
async def regenerate_qr(
    device_id: str,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_staff),
):
    repo = DeviceRepository(db)
    device = await repo.get_by_id(device_id)
    if not device:
        raise HTTPException(status_code=404, detail="Device not found")

    device_url = get_device_url(device.inventory_id)
    device.qr_code_url = generate_qr_code(device.inventory_id, device_url)
    device.barcode_url = generate_barcode(device.inventory_id)
    await db.commit()
    return {"qr_code_url": device.qr_code_url, "barcode_url": device.barcode_url}


@router.post("/bulk/status", status_code=200)
async def bulk_update_status(
    data: BulkStatusUpdate,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_staff),
):
    repo = DeviceRepository(db)
    await repo.bulk_update_status(data.device_ids, data.status.value, user.id, data.notes)
    await db.commit()
    return {"updated": len(data.device_ids)}


@router.post("/bulk/location", status_code=200)
async def bulk_update_location(
    data: BulkLocationUpdate,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_staff),
):
    repo = DeviceRepository(db)
    await repo.bulk_update_location(data.device_ids, data.location_id)
    await db.commit()
    return {"updated": len(data.device_ids)}
