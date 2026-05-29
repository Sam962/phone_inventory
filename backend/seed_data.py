#!/usr/bin/env python3
"""Seed script to populate the database with sample data."""
import asyncio
import random
from app.db.session import AsyncSessionLocal
from app.repositories.device_repository import DeviceRepository
from app.repositories.user_repository import UserRepository
from app.schemas.device import DeviceCreate

BRANDS = [
    ("Apple", ["iPhone 15 Pro", "iPhone 15", "iPhone 14 Pro", "iPhone 14", "iPhone 13", "iPhone 12"]),
    ("Samsung", ["Galaxy S24 Ultra", "Galaxy S24", "Galaxy A54", "Galaxy S23"]),
    ("Google", ["Pixel 8 Pro", "Pixel 8", "Pixel 7 Pro", "Pixel 7"]),
    ("OnePlus", ["12", "11", "Nord 3"]),
]

STORAGES = ["64GB", "128GB", "256GB", "512GB", "1TB"]
COLORS = ["Black", "White", "Blue", "Green", "Purple", "Gold", "Silver"]
CARRIERS = ["Unlocked", "AT&T", "T-Mobile", "Verizon", "Sprint"]
STATUSES = ["intake", "testing", "repair", "available", "available", "available", "reserved", "sold", "locked"]
CONDITIONS = ["new", "like_new", "good", "good", "fair", "poor"]


async def seed():
    async with AsyncSessionLocal() as session:
        repo = DeviceRepository(session)
        user_repo = UserRepository(session)

        # Get or create admin user
        admin = await user_repo.get_by_email("admin@example.com")

        created = 0
        for _ in range(50):
            brand, models = random.choice(BRANDS)
            model = random.choice(models)
            status = random.choice(STATUSES)
            condition = random.choice(CONDITIONS)

            imei = "".join([str(random.randint(0, 9)) for _ in range(15)])

            purchase_price = round(random.uniform(100, 900), 2)
            sale_price = round(purchase_price * random.uniform(1.1, 1.5), 2)

            device_data = DeviceCreate(
                brand=brand,
                model=model,
                imei=imei,
                storage=random.choice(STORAGES),
                color=random.choice(COLORS),
                carrier=random.choice(CARRIERS),
                condition=condition,
                battery_health=random.randint(70, 100),
                is_locked=random.choice([True, False]),
                status=status,
                purchase_price=purchase_price,
                sale_price=sale_price,
                notes="Seeded device" if random.random() > 0.7 else None,
            )

            try:
                await repo.create(device_data)
                created += 1
            except Exception as e:
                print(f"Skipped: {e}")

        await session.commit()
        print(f"✓ Seeded {created} devices")


if __name__ == "__main__":
    asyncio.run(seed())
