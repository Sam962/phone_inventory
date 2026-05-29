import uuid
import os
import io
from typing import Optional
import qrcode
from qrcode.image.pure import PyPNGImage
import barcode
from barcode.writer import ImageWriter
from app.core.config import settings


def generate_inventory_id(prefix: str = "PI") -> str:
    """Generate a unique inventory ID like PI-2024-XXXX"""
    import random
    import string
    suffix = ''.join(random.choices(string.ascii_uppercase + string.digits, k=6))
    return f"{prefix}-{suffix}"


def generate_qr_code(inventory_id: str, device_url: str) -> str:
    """Generate a QR code PNG and save to uploads. Returns relative URL."""
    qr = qrcode.QRCode(
        version=1,
        error_correction=qrcode.constants.ERROR_CORRECT_H,
        box_size=10,
        border=4,
    )
    qr.add_data(device_url)
    qr.make(fit=True)

    img = qr.make_image(fill_color="black", back_color="white")

    qr_dir = os.path.join(settings.UPLOAD_DIR, "qr")
    os.makedirs(qr_dir, exist_ok=True)
    filename = f"{inventory_id}_qr.png"
    filepath = os.path.join(qr_dir, filename)
    img.save(filepath)

    return f"/uploads/qr/{filename}"


def generate_barcode(inventory_id: str) -> str:
    """Generate a Code128 barcode PNG. Returns relative URL."""
    try:
        barcode_dir = os.path.join(settings.UPLOAD_DIR, "barcodes")
        os.makedirs(barcode_dir, exist_ok=True)
        filename = f"{inventory_id}_barcode"
        filepath = os.path.join(barcode_dir, filename)

        Code128 = barcode.get_barcode_class("code128")
        bc = Code128(inventory_id, writer=ImageWriter())
        bc.save(filepath)

        return f"/uploads/barcodes/{filename}.png"
    except Exception:
        return ""


def get_device_url(inventory_id: str) -> str:
    return f"{settings.FRONTEND_URL}/devices/{inventory_id}"
