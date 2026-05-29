from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Request
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List
import csv
import io

from app.db.session import get_db
from app.core.deps import require_staff
from app.models.user import User
from app.schemas.device import DeviceCreate
from app.repositories.device_repository import DeviceRepository
from app.services.qr_service import generate_inventory_id, generate_qr_code, generate_barcode, get_device_url
from app.models.device import DeviceCondition, DeviceStatus
from app.main import limiter

router = APIRouter(prefix="/import", tags=["import"])

_CSV_MAX_BYTES = 5 * 1024 * 1024  # 5 MB


@router.post("/csv")
@limiter.limit("10/minute")
async def import_from_csv(
    request: Request,
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_staff),
):
    """Bulk import devices from CSV. Returns count of created/failed."""
    content = await file.read()
    if len(content) > _CSV_MAX_BYTES:
        raise HTTPException(status_code=413, detail="CSV file too large (max 5 MB)")

    text = content.decode("utf-8-sig")
    reader = csv.DictReader(io.StringIO(text))

    repo = DeviceRepository(db)
    created = 0
    failed = []
    duplicates = []

    for i, row in enumerate(reader):
        try:
            imei = row.get("imei", "").strip() or None
            if imei:
                existing = await repo.get_by_imei(imei)
                if existing:
                    duplicates.append({"row": i + 2, "imei": imei, "existing_id": existing.inventory_id})
                    continue

            data = DeviceCreate(
                brand=row.get("brand", "Unknown").strip(),
                model=row.get("model", "Unknown").strip(),
                imei=imei,
                serial_number=row.get("serial_number", "").strip() or None,
                storage=row.get("storage", "").strip() or None,
                color=row.get("color", "").strip() or None,
                carrier=row.get("carrier", "").strip() or None,
                condition=DeviceCondition(row.get("condition", "good").strip().lower()) if row.get("condition") else DeviceCondition.good,
                battery_health=int(row["battery_health"]) if row.get("battery_health", "").strip() else None,
                is_locked=str(row.get("is_locked", "false")).lower() in ("true", "1", "yes"),
                purchase_price=float(row["purchase_price"]) if row.get("purchase_price", "").strip() else None,
                sale_price=float(row["sale_price"]) if row.get("sale_price", "").strip() else None,
                notes=row.get("notes", "").strip() or None,
                status=DeviceStatus(row.get("status", "intake").strip().lower()) if row.get("status") else DeviceStatus.intake,
            )

            inventory_id = generate_inventory_id()
            while await repo.get_by_inventory_id(inventory_id):
                inventory_id = generate_inventory_id()

            device = await repo.create(data, inventory_id, created_by=user.id)
            device_url = get_device_url(inventory_id)
            device.qr_code_url = generate_qr_code(inventory_id, device_url)
            device.barcode_url = generate_barcode(inventory_id)
            await repo.add_status_history(device.id, None, data.status.value, "Imported from CSV", user.id)
            created += 1

        except Exception as e:
            # Do NOT echo raw row data — it may contain sensitive fields
            failed.append({"row": i + 2, "error": str(e)})

    await db.commit()
    return {"created": created, "duplicates": duplicates, "failed": failed}
