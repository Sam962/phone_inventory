from sqlalchemy.orm import DeclarativeBase
from sqlalchemy import MetaData

convention = {
    "ix": "ix_%(column_0_label)s",
    "uq": "uq_%(table_name)s_%(column_0_name)s",
    "ck": "ck_%(table_name)s_%(constraint_name)s",
    "fk": "fk_%(table_name)s_%(column_0_name)s_%(referred_table_name)s",
    "pk": "pk_%(table_name)s",
}


class Base(DeclarativeBase):
    metadata = MetaData(naming_convention=convention)


# Import all models here so Alembic detects them
from app.models.user import User  # noqa
from app.models.device import Device, DevicePhoto, DeviceStatusHistory  # noqa
from app.models.location import Location  # noqa
from app.models.audit_log import AuditLog  # noqa
from app.models.repair_ticket import RepairTicket  # noqa
