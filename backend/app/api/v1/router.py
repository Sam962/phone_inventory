from fastapi import APIRouter
from app.api.v1.endpoints import auth, devices, users, locations, ocr, reports, imports

api_router = APIRouter()
api_router.include_router(auth.router)
api_router.include_router(devices.router)
api_router.include_router(users.router)
api_router.include_router(locations.router)
api_router.include_router(ocr.router)
api_router.include_router(reports.router)
api_router.include_router(imports.router)
