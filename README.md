# Phone Inventory Management System

A production-ready phone inventory management system with QR/barcode tracking, OCR intake, and a modern dashboard.

## Features

- **Device Inventory** — Full CRUD with IMEI, serial, storage, color, carrier, condition, status tracking
- **QR & Barcode** — Auto-generated on intake; scan with camera or hand scanner
- **OCR Intake** — Upload photo to auto-extract IMEI/serial via EasyOCR
- **Dashboard** — Live stats, status charts, recent activity
- **Search & Filters** — Full-text + field filters with URL-based pagination
- **Role-Based Auth** — admin / manager / staff / viewer with JWT
- **Reports** — CSV, Excel, PDF export; bulk CSV import
- **Locations** — Zone/shelf/bin organization
- **Docker** — Single `docker-compose up` for full stack

## Stack

| Layer | Tech |
|-------|------|
| Backend | FastAPI, Python 3.12, SQLAlchemy 2.0 async |
| Database | PostgreSQL 16 |
| Cache | Redis 7 |
| Frontend | Next.js 14, React 18, TypeScript, TailwindCSS |
| State | TanStack Query, Zustand |
| QR/Barcode | qrcode, python-barcode, html5-qrcode |
| OCR | EasyOCR, OpenCV |
| Reports | ReportLab, openpyxl |
| Proxy | Nginx |

## Quick Start (Docker)

```bash
# 1. Copy env files
cp backend/.env.example backend/.env
# Edit backend/.env — set SECRET_KEY, FIRST_ADMIN_EMAIL, FIRST_ADMIN_PASSWORD

# 2. Start all services
docker-compose up -d

# 3. Open browser
open http://localhost
```

Login with the credentials you set in `FIRST_ADMIN_EMAIL` / `FIRST_ADMIN_PASSWORD`.

## Local Development

### Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt

# Configure
cp .env.example .env
# Edit .env with your Postgres URL

# Run migrations (first time)
alembic upgrade head

# Start dev server
uvicorn app.main:app --reload --port 8000

# (Optional) Seed sample data
python seed_data.py
```

### Frontend

```bash
cd frontend
npm install

# Configure
echo "NEXT_PUBLIC_API_URL=http://localhost:8000" > .env.local

# Start dev server
npm run dev
```

Open http://localhost:3000.

## Environment Variables

Copy `backend/.env.example` to `backend/.env` and configure:

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | PostgreSQL connection string |
| `SECRET_KEY` | JWT signing secret (generate with `openssl rand -hex 32`) |
| `REDIS_URL` | Redis connection string |
| `FIRST_ADMIN_EMAIL` | Auto-created admin email on first run |
| `FIRST_ADMIN_PASSWORD` | Auto-created admin password |
| `FRONTEND_URL` | Base URL embedded in QR codes |
| `UPLOAD_DIR` | Directory for photo/QR/barcode storage |

## API Documentation

With the backend running, visit:

- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## Key Endpoints

```
POST   /api/v1/auth/login          # Login → JWT token
GET    /api/v1/auth/me             # Current user

GET    /api/v1/devices             # List/search devices (paginated)
POST   /api/v1/devices             # Create device (auto QR+barcode)
GET    /api/v1/devices/{id}        # Device detail
PUT    /api/v1/devices/{id}        # Update device
DELETE /api/v1/devices/{id}        # Delete (admin only)

POST   /api/v1/devices/{id}/photos          # Upload photo
POST   /api/v1/devices/{id}/regenerate-qr  # New QR code
POST   /api/v1/devices/bulk/status          # Bulk status update
POST   /api/v1/devices/bulk/location        # Bulk location update

GET    /api/v1/devices/dashboard/stats      # Dashboard stats

POST   /api/v1/ocr/extract         # Extract IMEI from photo
GET    /api/v1/reports/export      # Export (csv/xlsx/pdf)
POST   /api/v1/import/csv          # Bulk import from CSV

GET    /api/v1/locations           # List locations
POST   /api/v1/locations           # Create location

GET    /api/v1/users               # List users (admin)
POST   /api/v1/users               # Create user (admin)
```

## Project Structure

```
diag/
├── backend/
│   ├── app/
│   │   ├── api/v1/endpoints/   # Route handlers
│   │   ├── core/               # Config, auth, deps
│   │   ├── db/                 # Session, base
│   │   ├── models/             # SQLAlchemy models
│   │   ├── repositories/       # DB access layer
│   │   ├── schemas/            # Pydantic schemas
│   │   └── services/           # Business logic (QR, OCR, reports)
│   ├── seed_data.py
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── app/                # Next.js App Router pages
│   │   ├── components/         # UI components
│   │   ├── lib/                # API client, utils
│   │   ├── store/              # Zustand auth store
│   │   └── types/              # TypeScript interfaces
│   └── Dockerfile
├── nginx/nginx.conf
└── docker-compose.yml
```

## License

MIT
