from sqlalchemy.ext.asyncio import AsyncSession
from app.db.session import AsyncSessionLocal
from app.repositories.user_repository import UserRepository
from app.core.config import settings


async def init_db():
    """Create the first admin user if it doesn't exist."""
    async with AsyncSessionLocal() as db:
        try:
            repo = UserRepository(db)
            existing = await repo.get_by_email(settings.FIRST_ADMIN_EMAIL)
            if not existing:
                await repo.create(
                    email=settings.FIRST_ADMIN_EMAIL,
                    password=settings.FIRST_ADMIN_PASSWORD,
                    full_name=settings.FIRST_ADMIN_NAME,
                    role="admin",
                )
                await db.commit()
        except Exception as e:
            await db.rollback()
            print(f"Warning: Could not create admin user: {e}")
