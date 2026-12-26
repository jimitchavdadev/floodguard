# Audit Report — FloodGuard: Urban Flood Early Warning

**Audit Date:** 2026-12-26  
**Branch:** `audit/remediation`  
**Stack:** FastAPI + SQLAlchemy + PostgreSQL/PostGIS (`15505`) + Redis (`16405`) + XGBoost + Next.js 15 / React 19

## 1. Executive Summary
An independent adversarial audit was conducted against `floodguard` covering source code, database schema, live API endpoints, security boundaries, responsive UI, and browser-driven end-to-end workflows.

## 2. Baseline Findings (Pre-Remediation)
- **Backend (`app/main.py`)**: Used deprecated `@app.on_event('startup')`, `CORSMiddleware(allow_origins=['*'])`, and lacked numeric bounds on `RainfallIngest` / `RiskQuery` and enum constraints on `DispatchRequest.status`.
- **Live Baseline Probe**: `POST /api/v1/rainfall` accepted negative rainfall (`-50`) and `drain_load_pct: 500` (HTTP 201); `PATCH /api/v1/incidents/inc-101/dispatch` accepted arbitrary `status: 'HACKED'` and empty `crew_name` (HTTP 200).
- **Frontend (`frontend/src/app/page.tsx`)**: Had horizontal overflow at 375px mobile viewport (`overflow: true`), 404 console error for missing `favicon.ico`, hardcoded `'Pump Unit Alpha'` crew name, no UI for `/api/v1/risk/predict` or `/api/v1/sensors`, and no error banner on failed requests.

## 3. Remediation & Verification Outcome
All identified P0/P1/P2 defects were remediated and re-verified after final edits:
- **Verification Suite:** `.venv/bin/python -m pytest -v tests/test_floodguard.py` (3 passed), `npm run lint && npm run build` (passed), `node e2e/run-e2e.mjs` (desktop/tablet/mobile passed, 0 console errors)
- **Final Rating:** `D. PROFESSIONALLY ENGINEERED — DEMONSTRATION READY`
