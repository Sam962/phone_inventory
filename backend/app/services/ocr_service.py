"""
OCR Service - Extract device info from images.
Uses EasyOCR / Tesseract for IMEI, serial number, and model extraction.
"""
import re
import io
from typing import Optional
from PIL import Image


def _extract_imei_from_text(text: str) -> Optional[str]:
    """Extract IMEI (15-digit number) from OCR text."""
    # IMEI is exactly 15 digits
    candidates = re.findall(r'\b\d{15}\b', text.replace(" ", "").replace("-", ""))
    for candidate in candidates:
        if _luhn_check(candidate):
            return candidate
    # Also try with spaces/dashes
    candidates2 = re.findall(r'\d[\d\s\-]{13,16}\d', text)
    for c in candidates2:
        clean = re.sub(r'[\s\-]', '', c)
        if len(clean) == 15 and _luhn_check(clean):
            return clean
    return None


def _luhn_check(num: str) -> bool:
    """Validate IMEI using Luhn algorithm."""
    try:
        digits = [int(d) for d in num]
        odd_digits = digits[-1::-2]
        even_digits = digits[-2::-2]
        total = sum(odd_digits)
        for d in even_digits:
            total += sum(divmod(d * 2, 10))
        return total % 10 == 0
    except Exception:
        return False


def _extract_serial_from_text(text: str) -> Optional[str]:
    """Extract serial number patterns."""
    patterns = [
        r'(?:S/N|Serial|SN)[:\s#]*([A-Z0-9]{8,20})',
        r'(?:serial number)[:\s]*([A-Z0-9]{8,20})',
    ]
    for pattern in patterns:
        m = re.search(pattern, text, re.IGNORECASE)
        if m:
            return m.group(1)
    return None


async def extract_device_info_from_image(image_bytes: bytes) -> dict:
    """
    Extract device info from an image using EasyOCR.
    Falls back gracefully if EasyOCR is not available.
    """
    result = {
        "imei": None,
        "serial_number": None,
        "model": None,
        "raw_text": "",
        "confidence": 0.0,
    }

    try:
        import easyocr
        import numpy as np

        reader = easyocr.Reader(['en'], gpu=False, verbose=False)
        img = Image.open(io.BytesIO(image_bytes)).convert("RGB")
        img_array = np.array(img)

        ocr_results = reader.readtext(img_array, detail=1)
        texts = [r[1] for r in ocr_results]
        confidences = [r[2] for r in ocr_results]
        full_text = " ".join(texts)

        result["raw_text"] = full_text
        result["confidence"] = sum(confidences) / len(confidences) if confidences else 0.0
        result["imei"] = _extract_imei_from_text(full_text)
        result["serial_number"] = _extract_serial_from_text(full_text)

        # Model detection heuristics
        known_brands = ["iPhone", "Samsung", "Galaxy", "Pixel", "OnePlus", "Xiaomi", "Motorola"]
        for brand in known_brands:
            if brand.lower() in full_text.lower():
                idx = full_text.lower().find(brand.lower())
                snippet = full_text[idx:idx+30]
                result["model"] = snippet.strip()
                break

    except ImportError:
        # EasyOCR not installed - return empty result
        pass
    except Exception as e:
        result["error"] = str(e)

    return result
