# FloodGuard — Urban Flood Early Warning Platform

![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688?logo=fastapi&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-15.5-000000?logo=nextdotjs&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL%20%2B%20PostGIS-16-4169E1?logo=postgresql&logoColor=white)
![XGBoost](https://img.shields.io/badge/XGBoost-Risk%20Scoring-EA580C)
![Redis](https://img.shields.io/badge/Redis-7-DC382D?logo=redis&logoColor=white)

FloodGuard is a terrain-aware urban flood early warning and response coordination platform. It ingests rainfall and drainage sensor telemetry, scores flood probability using an XGBoost classifier, raises `HIGH`/`CRITICAL` incidents with Redis alert caching, and coordinates field pump crew dispatch and resolution.

## Table of Contents

- [Real-World Problem & Value Proposition](#real-world-problem--value-proposition)
- [Key Capabilities](#key-capabilities)
- [Application Screenshots](#application-screenshots)
- [Technology Stack](#technology-stack)
- [System Architecture](#system-architecture)
- [Major Workflows](#major-workflows)
- [Database & Data Model](#database--data-model)
- [API Overview](#api-overview)
- [Security & Validation](#security--validation)
- [Project Structure](#project-structure)
- [Local Setup & Running](#local-setup--running)
- [Automated Tests & Verification](#automated-tests--verification)
- [Limitations & Roadmap](#limitations--roadmap)
- [Documentation Index](#documentation-index)

## Real-World Problem & Value Proposition

Municipal stormwater teams often monitor rainfall gauges and culvert load sensors in disconnected tools, delaying dispatch during flash-flood events. FloodGuard combines zone terrain attributes (elevation and impervious surface ratio) with live rainfall and drainage load telemetry to compute a flood risk probability and automatically generate actionable incident tickets.

## Key Capabilities

- **Monitored Flood Zones**: Tracks zone elevation, impervious ratio, coordinates, latest XGBoost risk probability, and alert level (`LOW`, `HIGH`, `CRITICAL`).
- **Rainfall & Drainage Sensor Ingestion**: Validates physical bounds (`0–500 mm/hr`, `0–100%` drain load), persists sensor telemetry, updates zone risk, and opens incidents on `HIGH`/`CRITICAL` predictions.
- **What-If Terrain Risk Simulator**: Stateless prediction endpoint (`POST /api/v1/risk/predict`) and interactive UI panel for scenario modeling.
- **Incident Dispatch & Lifecycle**: Status filtering (`ALL`, `OPEN`, `DISPATCHED`, `RESOLVED`), custom crew assignment, and `409 Conflict` guards preventing re-dispatch of resolved incidents.

## Application Screenshots

| Desktop Dashboard & Simulator | Mobile Responsive View (`375px`) |
|---|---|
| ![FloodGuard Desktop Dashboard](docs/assets/screenshots/dashboard.png) | ![FloodGuard Mobile View](docs/assets/screenshots/mobile-dashboard.png) |

| Screenshot | What It Demonstrates | Linked Verification |
|---|---|---|
| `docs/assets/screenshots/dashboard.png` | Zone risk cards, rainfall ingestion, sensor feed, incident dispatch/resolve, and what-if simulator | `frontend/e2e/run-e2e.mjs` (desktop `1280x800`) |
| `docs/assets/screenshots/tablet-dashboard.png` | Responsive grid at tablet width | `frontend/e2e/run-e2e.mjs` (tablet `768x1024`) |
| `docs/assets/screenshots/mobile-dashboard.png` | Single-column mobile layout with zero horizontal overflow | `frontend/e2e/run-e2e.mjs` (mobile `375x812`) |

## Technology Stack

- **Backend**: Python 3.14, FastAPI, Pydantic v2, SQLAlchemy 2, `psycopg` (v3), XGBoost, NumPy, Redis
- **Frontend**: Next.js 15.5 (App Router), React 19, TypeScript
- **Datastores**: PostgreSQL 16 + PostGIS 3.4 (`15505`), Redis 7 (`16405`)

## System Architecture

```mermaid
flowchart LR
    Operator["Operator Browser (Next.js 15 :13105)"] -->|REST / JSON| API["FastAPI Service (:14105)"]
    API --> XGB["XGBoost Classifier (app/risk_model.py)"]
    API --> PG["PostgreSQL + PostGIS (:15505)"]
    API --> Redis["Redis Alert Cache (:16405)"]
```

## Major Workflows

1. **Sensor Ingestion & Alerting**: Operator submits zone, station code, rainfall (`mm/hr`), and drain load (`%`). FastAPI validates bounds (`app/schemas.py`), persists `DrainageSensor`, runs `predict_flood_risk()`, updates `FloodZone`, and if `HIGH`/`CRITICAL`, creates a `FloodIncident` and caches `floodguard:alert:{zone_id}` in Redis.
2. **Crew Dispatch & Resolution**: Operator assigns a crew name (`>= 2` chars) to an `OPEN` incident (`DISPATCHED`), then marks it `RESOLVED`. Already-resolved incidents return `409 Conflict`.
3. **What-If Risk Simulation**: Operator tests arbitrary rainfall/drainage/elevation/impervious parameters without mutating database state.

## Database & Data Model

- `flood_zones`: `id`, `name`, `elevation_m`, `impervious_ratio`, `latitude`, `longitude`, `latest_risk_prob`, `alert_level`
- `drainage_sensors`: `id`, `zone_id` (FK), `station_code`, `drain_load_pct`, `rainfall_mm_hr`, `recorded_at`
- `flood_incidents`: `id`, `zone_id` (FK), `severity`, `description`, `status`, `assigned_crew`, `created_at`

## API Overview

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/v1/health` | PostgreSQL and Redis readiness (`503` if DB down) |
| `GET` | `/api/v1/zones` | List monitored zones ordered by risk |
| `GET` | `/api/v1/sensors` | Latest 25 drainage sensor readings |
| `GET` | `/api/v1/incidents` | List flood incidents |
| `POST` | `/api/v1/risk/predict` | Stateless XGBoost risk forecast |
| `POST` | `/api/v1/rainfall` | Ingest sensor reading & trigger alerts |
| `PATCH` | `/api/v1/incidents/{inc_id}/dispatch` | Dispatch crew or resolve incident |

## Security & Validation

- Server-side Pydantic validation (`app/schemas.py`) enforces numeric bounds and `Literal["DISPATCHED", "RESOLVED"]` status transitions.
- CORS is restricted via `CORS_ORIGIN` (defaulting to `http://127.0.0.1:13105,http://localhost:13105`).
- All SQL queries use SQLAlchemy ORM or bound statements.
- **Note**: Authentication/RBAC is not yet implemented; deploy behind an authenticated reverse proxy for non-local use.

## Project Structure

```text
floodguard/
├── backend/
│   ├── app/
│   │   ├── main.py          # FastAPI routes, lifespan, seeding
│   │   ├── models.py        # SQLAlchemy ORM models
│   │   ├── risk_model.py    # XGBoost classifier
│   │   └── schemas.py       # Pydantic input validation
│   ├── tests/test_floodguard.py
│   └── requirements.txt
├── frontend/
│   ├── e2e/run-e2e.mjs      # Playwright E2E suite
│   └── src/
│       ├── app/             # Next.js App Router pages & styles
│       ├── components/      # IncidentDispatchPanel, RiskSimulatorPanel
│       └── lib/types.ts
├── docs/                    # Architecture, audit, and verification docs
├── docker-compose.yml
└── docker-compose.host.yml
```

## Local Setup & Running

```bash
cp .env.example .env
docker compose -f docker-compose.yml -f docker-compose.host.yml up -d

# Backend
cd backend
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 14105

# Frontend (new terminal)
cd frontend
npm install && npm run build && npx next start -p 13105 -H 127.0.0.1
```

## Automated Tests & Verification

- **Backend Pytest** (`backend/.venv/bin/python -m pytest -v tests/test_floodguard.py`): **3 passed** (XGBoost separation, live PostGIS/Redis ingestion -> dispatch -> resolve -> 409 guard, 422/404 input validation).
- **Frontend TypeScript & Build** (`npm run lint && npm run build`): **passed** (`tsc --noEmit` + `next build`).
- **Playwright E2E** (`node frontend/e2e/run-e2e.mjs`): **passed** across desktop, tablet, and mobile viewports with reload persistence and 0 console/page errors.

## Limitations & Roadmap

- The XGBoost model trains at startup on 6 baseline synthetic feature vectors; production use should load a versioned model trained on historical basin hydrology.
- `rasterio` and `celery` are listed in `requirements.txt` for future GeoTIFF DEM ingestion and async workers, not wired into active request paths.
- Planned: JWT/RBAC authentication, Alembic migrations, and MapLibre flood polygon visualization.

## Documentation Index

- [Audit Report](docs/AUDIT_REPORT.md) · [Feature Verification Matrix](docs/FEATURE_VERIFICATION_MATRIX.md) · [Defect Register](docs/DEFECT_REGISTER.md)
- [E2E Test Report](docs/E2E_TEST_REPORT.md) · [Security Audit](docs/SECURITY_AUDIT.md) · [Final Quality Report](docs/FINAL_QUALITY_REPORT.md)
- [System Architecture](docs/SYSTEM_ARCHITECTURE.md) · [API & Integrations](docs/API_AND_INTEGRATIONS.md) · [Database Model](docs/DATABASE_AND_DATA_MODEL.md)

## License

Copyright 2026 Jimit Chavda. Licensed under the [Apache License, Version 2.0](LICENSE).
