"""
Report generation service - CSV, Excel, PDF exports.
"""
import io
import csv
from typing import List
from datetime import datetime


def generate_csv(devices: list) -> bytes:
    """Generate CSV export of devices."""
    output = io.StringIO()
    fieldnames = [
        "inventory_id", "brand", "model", "imei", "serial_number",
        "storage", "color", "carrier", "condition", "battery_health",
        "is_locked", "status", "purchase_price", "sale_price",
        "sold_price", "notes", "created_at",
    ]
    writer = csv.DictWriter(output, fieldnames=fieldnames, extrasaction="ignore")
    writer.writeheader()
    for d in devices:
        row = {f: getattr(d, f, "") for f in fieldnames}
        writer.writerow(row)
    return output.getvalue().encode()


def generate_excel(devices: list) -> bytes:
    """Generate Excel export using openpyxl."""
    try:
        import openpyxl
        from openpyxl.styles import Font, PatternFill, Alignment

        wb = openpyxl.Workbook()
        ws = wb.active
        ws.title = "Inventory"

        headers = [
            "Inventory ID", "Brand", "Model", "IMEI", "Serial Number",
            "Storage", "Color", "Carrier", "Condition", "Battery %",
            "Locked", "Status", "Purchase Price", "Sale Price",
            "Sold Price", "Notes", "Created At",
        ]
        fields = [
            "inventory_id", "brand", "model", "imei", "serial_number",
            "storage", "color", "carrier", "condition", "battery_health",
            "is_locked", "status", "purchase_price", "sale_price",
            "sold_price", "notes", "created_at",
        ]

        # Header row
        header_fill = PatternFill(start_color="1E293B", end_color="1E293B", fill_type="solid")
        header_font = Font(color="FFFFFF", bold=True)
        for col, header in enumerate(headers, 1):
            cell = ws.cell(row=1, column=col, value=header)
            cell.fill = header_fill
            cell.font = header_font
            cell.alignment = Alignment(horizontal="center")
            ws.column_dimensions[cell.column_letter].width = 15

        # Data rows
        for row_idx, d in enumerate(devices, 2):
            for col_idx, field in enumerate(fields, 1):
                val = getattr(d, field, "")
                if isinstance(val, datetime):
                    val = val.strftime("%Y-%m-%d %H:%M")
                ws.cell(row=row_idx, column=col_idx, value=val)

        buf = io.BytesIO()
        wb.save(buf)
        return buf.getvalue()
    except ImportError:
        return generate_csv(devices)


def generate_pdf_inventory(devices: list, title: str = "Inventory Report") -> bytes:
    """Generate PDF report using reportlab."""
    try:
        from reportlab.lib.pagesizes import letter, landscape
        from reportlab.lib import colors
        from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
        from reportlab.lib.styles import getSampleStyleSheet

        buf = io.BytesIO()
        doc = SimpleDocTemplate(buf, pagesize=landscape(letter))
        styles = getSampleStyleSheet()
        elements = []

        elements.append(Paragraph(title, styles["Title"]))
        elements.append(Paragraph(f"Generated: {datetime.now().strftime('%Y-%m-%d %H:%M')}", styles["Normal"]))
        elements.append(Spacer(1, 12))

        headers = ["ID", "Brand", "Model", "IMEI", "Storage", "Condition", "Status", "Purchase", "Sale"]
        data = [headers]
        for d in devices:
            data.append([
                str(getattr(d, "inventory_id", "")),
                str(getattr(d, "brand", "")),
                str(getattr(d, "model", "")),
                str(getattr(d, "imei", "") or ""),
                str(getattr(d, "storage", "") or ""),
                str(getattr(d, "condition", "")),
                str(getattr(d, "status", "")),
                f"${getattr(d, 'purchase_price', 0) or 0:.2f}",
                f"${getattr(d, 'sale_price', 0) or 0:.2f}",
            ])

        table = Table(data, repeatRows=1)
        table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1E293B")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F8FAFC")]),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#E2E8F0")),
            ("FONTSIZE", (0, 0), (-1, -1), 8),
            ("PADDING", (0, 0), (-1, -1), 4),
        ]))
        elements.append(table)
        doc.build(elements)
        return buf.getvalue()
    except ImportError:
        return generate_csv(devices)
