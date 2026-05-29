from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, or_, and_, desc, asc
from typing import Optional, List, Tuple
from app.models.device import Device, DevicePhoto, DeviceStatusHistory, DeviceStatus
from app.schemas.device import DeviceCreate, DeviceUpdate, DeviceSearchParams


class DeviceRepository:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def create(self, data: DeviceCreate, inventory_id: str, created_by: Optional[str] = None) -> Device:
        device = Device(
            **data.model_dump(exclude_none=True),
            inventory_id=inventory_id,
            created_by=created_by,
        )
        self.db.add(device)
        await self.db.flush()
        await self.db.refresh(device)
        return device

    async def get_by_id(self, device_id: str) -> Optional[Device]:
        result = await self.db.execute(
            select(Device).where(Device.id == device_id)
        )
        return result.scalar_one_or_none()

    async def get_by_inventory_id(self, inventory_id: str) -> Optional[Device]:
        result = await self.db.execute(
            select(Device).where(Device.inventory_id == inventory_id)
        )
        return result.scalar_one_or_none()

    async def get_by_imei(self, imei: str) -> Optional[Device]:
        result = await self.db.execute(
            select(Device).where(or_(Device.imei == imei, Device.imei2 == imei))
        )
        return result.scalar_one_or_none()

    async def search(self, params: DeviceSearchParams) -> Tuple[List[Device], int]:
        query = select(Device)
        conditions = []

        if params.q:
            q = f"%{params.q}%"
            conditions.append(or_(
                Device.brand.ilike(q),
                Device.model.ilike(q),
                Device.imei.ilike(q),
                Device.inventory_id.ilike(q),
                Device.serial_number.ilike(q),
                Device.carrier.ilike(q),
            ))
        if params.imei:
            conditions.append(or_(Device.imei == params.imei, Device.imei2 == params.imei))
        if params.inventory_id:
            conditions.append(Device.inventory_id.ilike(f"%{params.inventory_id}%"))
        if params.brand:
            conditions.append(Device.brand.ilike(f"%{params.brand}%"))
        if params.model:
            conditions.append(Device.model.ilike(f"%{params.model}%"))
        if params.carrier:
            conditions.append(Device.carrier.ilike(f"%{params.carrier}%"))
        if params.status:
            conditions.append(Device.status == params.status)
        if params.condition:
            conditions.append(Device.condition == params.condition)
        if params.is_locked is not None:
            conditions.append(Device.is_locked == params.is_locked)
        if params.location_id:
            conditions.append(Device.location_id == params.location_id)

        if conditions:
            query = query.where(and_(*conditions))

        # Count
        count_result = await self.db.execute(select(func.count()).select_from(query.subquery()))
        total = count_result.scalar_one()

        # Sort
        sort_col = getattr(Device, params.sort_by, Device.created_at)
        if params.sort_order == "asc":
            query = query.order_by(asc(sort_col))
        else:
            query = query.order_by(desc(sort_col))

        # Paginate
        offset = (params.page - 1) * params.page_size
        query = query.offset(offset).limit(params.page_size)

        result = await self.db.execute(query)
        devices = result.scalars().all()
        return list(devices), total

    async def update(self, device: Device, data: DeviceUpdate) -> Device:
        for field, value in data.model_dump(exclude_none=True).items():
            setattr(device, field, value)
        await self.db.flush()
        await self.db.refresh(device)
        return device

    async def delete(self, device: Device):
        await self.db.delete(device)
        await self.db.flush()

    async def get_dashboard_stats(self) -> dict:
        statuses = [s.value for s in DeviceStatus]
        stats = {}
        for status in statuses:
            result = await self.db.execute(
                select(func.count(Device.id)).where(Device.status == status)
            )
            stats[status] = result.scalar_one()

        # Total inventory value
        val_result = await self.db.execute(
            select(func.sum(Device.purchase_price)).where(Device.status != DeviceStatus.sold)
        )
        stats["total_inventory_value"] = float(val_result.scalar_one() or 0)

        # Sold value
        sold_val = await self.db.execute(
            select(func.sum(Device.sold_price)).where(Device.status == DeviceStatus.sold)
        )
        stats["total_sold_value"] = float(sold_val.scalar_one() or 0)

        total_result = await self.db.execute(select(func.count(Device.id)))
        stats["total"] = total_result.scalar_one()

        return stats

    async def add_photo(self, device_id: str, url: str, thumbnail_url: Optional[str], filename: str, is_primary: bool = False) -> DevicePhoto:
        photo = DevicePhoto(
            device_id=device_id,
            url=url,
            thumbnail_url=thumbnail_url,
            filename=filename,
            is_primary=is_primary,
        )
        self.db.add(photo)
        await self.db.flush()
        return photo

    async def add_status_history(self, device_id: str, from_status: Optional[str], to_status: str, notes: Optional[str] = None, changed_by: Optional[str] = None):
        entry = DeviceStatusHistory(
            device_id=device_id,
            from_status=from_status,
            to_status=to_status,
            notes=notes,
            changed_by=changed_by,
        )
        self.db.add(entry)
        await self.db.flush()

    async def bulk_update_status(self, device_ids: List[str], status: str, changed_by: Optional[str] = None, notes: Optional[str] = None):
        for device_id in device_ids:
            device = await self.get_by_id(device_id)
            if device:
                old_status = device.status
                device.status = status
                await self.add_status_history(device_id, old_status, status, notes, changed_by)
        await self.db.flush()

    async def bulk_update_location(self, device_ids: List[str], location_id: str):
        for device_id in device_ids:
            device = await self.get_by_id(device_id)
            if device:
                device.location_id = location_id
        await self.db.flush()

    async def get_recent_activity(self, limit: int = 20) -> List[DeviceStatusHistory]:
        result = await self.db.execute(
            select(DeviceStatusHistory)
            .order_by(desc(DeviceStatusHistory.created_at))
            .limit(limit)
        )
        return list(result.scalars().all())
