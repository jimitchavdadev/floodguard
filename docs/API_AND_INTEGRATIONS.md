# API and Integrations — FloodGuard: Urban Flood Early Warning (U05)

**Verification Status:** `IMPLEMENTED AND VERIFIED`

## 1. API Architecture
JSON-over-HTTP REST API serving the frontend application and automated test clients.

## 2. Detected Endpoints
- `GET /api/v1/health`
- `GET /api/v1/zones`
- `GET /api/v1/sensors`
- `GET /api/v1/incidents`
- `POST /api/v1/risk/predict`
- `POST /api/v1/rainfall`
- `PATCH /api/v1/incidents/{inc_id}/dispatch`

## 3. Validation & Error Responses
- Malformed JSON or missing required parameters return `400 Bad Request` or `422 Unprocessable Entity`.
- Missing resources return `404 Not Found`.
