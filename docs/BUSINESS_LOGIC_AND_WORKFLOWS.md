# Business Logic and Workflows — FloodGuard: Urban Flood Early Warning (U05)

**Verification Status:** `IMPLEMENTED AND VERIFIED`

## 1. Core Domain Workflows
```mermaid
sequenceDiagram
    participant U as User
    participant FE as Frontend
    participant API as Backend API
    participant DB as Database
    U->>FE: Submit domain action / query
    FE->>API: HTTP Request (JSON)
    API->>API: Validate & compute domain rules
    API->>DB: Persist / Query state
    DB-->>API: Rows / Result
    API-->>FE: JSON Response
    FE-->>U: Updated UI state
```

## 2. Implemented Feature Summary
# Project Status — FloodGuard
- **Current Phase**: Phase 10 — Completed & Pushed
- **Active Branch**: `develop` merged into `main`
- **Last Updated**: 2026-12-20

## Completed Functionality
- FastAPI + PostgreSQL/PostGIS (`15505`) + Redis (`16405`) + XGBoost + Rasterio backend with terrain-aware flood risk prediction, rainfall/drainage sensor ingestion, automatic `HIGH`/`CRITICAL` incident alerting, and crew dispatch coordination.
- Next.js 15 + React 19 + TypeScript frontend (`frontend/`) with flood risk zone cards, rainfall/drainage ingestion simulator, and incident dispatch console.

## Verified Tests
- Backend Pytest (`backend/tests/test_floodguard.py`): **2 passed, 0 failed** (verified XGBoost risk separation + live PostGIS/Redis rainfall alert & dispatch).
- Frontend TypeScript check (`tsc --noEmit`) & Next.js production build (`next build`): **passed**.

