# System Architecture — FloodGuard: Urban Flood Early Warning (U05)

**Verification Status:** `IMPLEMENTED AND VERIFIED`

## 1. Architectural Style
FloodGuard: Urban Flood Early Warning follows a decoupled client-server architecture with a dedicated API backend, persistent datastore(s), and an interactive frontend client.

## 2. High-Level Architecture Diagram
```mermaid
flowchart LR
    User["User / Operator"] --> UI["Frontend Client (@types/node, @types/react, @types/react-dom)"]
    UI -->|HTTP / JSON| API["Backend Service (celery, fastapi, httpx)"]
    API --> DB["Data Store (postgis/postgis:16-3.4-alpine, redis:7-alpine)"]
```

## 3. Component Responsibilities
- **Frontend:** Located in `frontend/src/app/page.tsx`, handles user workflows, forms, and live API state rendering.
- **Backend API:** Exposes REST/HTTP endpoints (7 detected) and executes domain logic.
- **Database & Infrastructure:** Provisioned via `docker-compose.yml` (postgis/postgis:16-3.4-alpine, redis:7-alpine).

## 4. Error Handling & Recovery
- Input validation errors return HTTP `400` / `422` JSON responses.
- Database schema initialization is idempotent on startup or migration execution.
