from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from app.core.config import settings

# Pass asyncpg SSL mode via connect_args so the DB connection is encrypted.
# Values: "disable" | "prefer" | "require" | "verify-ca" | "verify-full"
_connect_args = {"ssl": settings.DB_SSL_MODE} if settings.DB_SSL_MODE != "disable" else {}

engine = create_async_engine(
    settings.get_database_url(),
    echo=settings.DEBUG,
    pool_pre_ping=True,
    pool_size=10,
    max_overflow=20,
    connect_args=_connect_args,
)

AsyncSessionLocal = async_sessionmaker(
    engine, class_=AsyncSession, expire_on_commit=False
)


async def get_db():
    async with AsyncSessionLocal() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()
