from fastapi import APIRouter, Depends, HTTPException, Query, Request
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Optional
import io

from app.db.session import get_db
from app.core.deps import get_current_user
from app.models.user import User
from app.repositories.device_repository import DeviceRepository
from app.schemas.device import DeviceSearchParams
from app.services.report_service import generate_csv, generate_excel, generate_pdf_inventory
from app.main import limiter

router = APIRouter(prefix="/reports", tags=["reports"])


@router.get("/export")
@limiter.limit("30/minute")
async def export_devices(
    request: Request,
    format: str = Query("csv", regex="^(csv|xlsx|pdf)$"),
    status: Optional[str] = Query(None),
    q: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """Export devices as CSV, Excel, or PDF."""
    from app.models.device import DeviceStatus
    params = DeviceSearchParams(
        q=q,
        status=DeviceStatus(status) if status else None,
        page=1,
        page_size=10000,
    )
    repo = DeviceRepository(db)
    devices, _ = await repo.search(params)

    if format == "csv":
        content = generate_csv(devices)
        return StreamingResponse(
            io.BytesIO(content),
            media_type="text/csv",
            headers={"Content-Disposition": "attachment; filename=inventory.csv"},
        )
    elif format == "xlsx":
        content = generate_excel(devices)
        return StreamingResponse(
            io.BytesIO(content),
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={"Content-Disposition": "attachment; filename=inventory.xlsx"},
        )
    elif format == "pdf":
        content = generate_pdf_inventory(devices)
        return StreamingResponse(
            io.BytesIO(content),
            media_type="application/pdf",
            headers={"Content-Disposition": "attachment; filename=inventory.pdf"},
        )
