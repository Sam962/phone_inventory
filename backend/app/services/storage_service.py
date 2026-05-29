import os
import uuid
from pathlib import Path
from typing import Optional
from fastapi import UploadFile
from PIL import Image
import io
from app.core.config import settings


ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".heic"}
MAX_SIZE_BYTES = 20 * 1024 * 1024  # 20MB
THUMBNAIL_SIZE = (300, 300)

# Magic-byte signatures for allowed image types
_MAGIC_BYTES: list[tuple[bytes, int]] = [
    (b"\xff\xd8\xff", 0),          # JPEG
    (b"\x89PNG\r\n\x1a\n", 0),     # PNG
    (b"RIFF", 0),                   # WebP (checked together with offset-8 below)
]


def _is_allowed_image(data: bytes) -> bool:
    """Verify file content matches an allowed image type via magic bytes."""
    if data[:3] == b"\xff\xd8\xff":
        return True
    if data[:8] == b"\x89PNG\r\n\x1a\n":
        return True
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return True
    # HEIC/HEIF: ftyp box starting at offset 4
    if len(data) >= 12 and data[4:8] == b"ftyp":
        return True
    return False


async def save_device_photo(file: UploadFile, device_id: str) -> dict:
    """Save uploaded photo and generate thumbnail. Returns URLs."""
    ext = Path(file.filename or "photo.jpg").suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise ValueError(f"File type {ext} not allowed")

    content = await file.read()
    if len(content) > MAX_SIZE_BYTES:
        raise ValueError("File too large (max 20MB)")

    # Validate actual file content via magic bytes — reject disguised files
    if not _is_allowed_image(content):
        raise ValueError("File content does not match an allowed image type")

    # Save original
    photo_dir = os.path.join(settings.UPLOAD_DIR, "photos", device_id)
    os.makedirs(photo_dir, exist_ok=True)
    filename = f"{uuid.uuid4()}{ext}"
    filepath = os.path.join(photo_dir, filename)

    with open(filepath, "wb") as f:
        f.write(content)

    # Generate thumbnail
    thumb_dir = os.path.join(settings.UPLOAD_DIR, "thumbnails", device_id)
    os.makedirs(thumb_dir, exist_ok=True)
    thumb_filename = f"thumb_{filename.replace(ext, '.jpg')}"
    thumb_filepath = os.path.join(thumb_dir, thumb_filename)

    try:
        img = Image.open(io.BytesIO(content))
        img.thumbnail(THUMBNAIL_SIZE, Image.LANCZOS)
        img = img.convert("RGB")
        img.save(thumb_filepath, "JPEG", quality=85)
        thumbnail_url = f"/uploads/thumbnails/{device_id}/{thumb_filename}"
    except Exception:
        thumbnail_url = None

    return {
        "url": f"/uploads/photos/{device_id}/{filename}",
        "thumbnail_url": thumbnail_url,
        "filename": file.filename or filename,
    }


def delete_photo_files(url: str, thumbnail_url: Optional[str] = None):
    """Delete photo files from disk, guarded against path traversal."""
    upload_base = Path(settings.UPLOAD_DIR).resolve()

    for path_url in [url, thumbnail_url]:
        if not path_url:
            continue
        # Strip the leading /uploads prefix to get the relative path
        prefix = "/uploads/"
        if not path_url.startswith(prefix):
            continue
        rel = path_url[len(prefix):]
        # Resolve and confirm the target stays inside UPLOAD_DIR
        target = (upload_base / rel).resolve()
        if not str(target).startswith(str(upload_base) + os.sep):
            continue  # Path traversal attempt — skip silently
        if target.exists() and target.is_file():
            target.unlink()
