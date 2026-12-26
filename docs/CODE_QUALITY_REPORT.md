# Code Quality & Architecture Report — FloodGuard: Urban Flood Early Warning

## Findings
- **Backend**: `app/main.py` (207 lines), `app/models.py` (52 lines), `app/risk_model.py` (27 lines), `app/schemas.py` (46 lines).
- **Frontend**: `src/app/page.tsx` (186 lines), `src/components/IncidentDispatchPanel.tsx` (81 lines), `src/components/RiskSimulatorPanel.tsx` (84 lines).
- **Observation**: `rasterio` and `celery` are listed in `requirements.txt` as planned/supporting dependencies, while the active prediction path uses `xgboost` + `numpy` synchronously.
