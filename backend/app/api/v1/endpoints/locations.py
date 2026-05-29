from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import List

from app.db.session import get_db
from app.core.deps import get_current_user, require_staff
from app.schemas.location import LocationCreate, LocationResponse
from app.models.location import Location
from app.models.user import User

router = APIRouter(prefix="/locations", tags=["locations"])


@router.get("/", response_model=List[LocationResponse])
async def list_locations(
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    result = await db.execute(select(Location).order_by(Location.zone, Location.shelf, Location.bin))
    return [LocationResponse.model_validate(l) for l in result.scalars().all()]


@router.post("/", response_model=LocationResponse, status_code=201)
async def create_location(
    data: LocationCreate,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_staff),
):
    loc = Location(**data.model_dump(exclude_none=True))
    db.add(loc)
    await db.commit()
    await db.refresh(loc)
    return LocationResponse.model_validate(loc)


@router.delete("/{location_id}", status_code=204)
async def delete_location(
    location_id: str,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_staff),
):
    result = await db.execute(select(Location).where(Location.id == location_id))
    loc = result.scalar_one_or_none()
    if not loc:
        raise HTTPException(status_code=404, detail="Location not found")
    await db.delete(loc)
    await db.commit()
