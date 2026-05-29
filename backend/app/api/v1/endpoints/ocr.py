from fastapi import APIRouter, Depends, UploadFile, File, HTTPException, Request
from app.core.deps import get_current_user
from app.models.user import User
from app.services.ocr_service import extract_device_info_from_image
from app.services.storage_service import _is_allowed_image, MAX_SIZE_BYTES
from app.main import limiter

router = APIRouter(prefix="/ocr", tags=["ocr"])


@router.post("/extract")
@limiter.limit("20/minute")
async def extract_from_image(
    request: Request,
    file: UploadFile = File(...),
    user: User = Depends(get_current_user),
):
    """Extract device info (IMEI, serial, model) from an uploaded image using OCR."""
    content = await file.read()
    if len(content) > MAX_SIZE_BYTES:
        raise HTTPException(status_code=413, detail="File too large (max 20MB)")
    if not _is_allowed_image(content):
        raise HTTPException(status_code=415, detail="Unsupported file type. Upload a JPEG, PNG, WebP, or HEIC image.")
    result = await extract_device_info_from_image(content)
    # Never return raw OCR text to the caller — it may contain unintended PII
    result.pop("raw_text", None)
    return result
