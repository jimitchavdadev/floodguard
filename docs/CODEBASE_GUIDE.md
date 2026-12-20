# Codebase Guide — FloodGuard: Urban Flood Early Warning (U05)

**Verification Status:** `IMPLEMENTED AND VERIFIED`

## 1. Directory & File Inventory
Total tracked source/config files (excluding `node_modules`, `.next`, `.git`, build caches): **22**

```text
.env
.env.example
.gitignore
CHANGELOG.md
PROJECT_STATUS.md
README.md
TESTING.md
docker-compose.host.yml
docker-compose.yml
backend/requirements.txt
backend/app/main.py
backend/app/models.py
backend/app/risk_model.py
backend/tests/test_floodguard.py
frontend/next-env.d.ts
frontend/next.config.ts
frontend/package-lock.json
frontend/package.json
frontend/tsconfig.json
frontend/tsconfig.tsbuildinfo
frontend/src/app/layout.tsx
frontend/src/app/page.tsx
```

## 2. Entry Points & Key Files
- **Frontend entry/pages:**
- `frontend/src/app/page.tsx`
- **Test suites:**
- `backend/tests/test_floodguard.py`

## 3. Dependency Management
- **Backend packages:** celery, fastapi, httpx, numpy, psycopg[binary], pytest, rasterio, redis, scikit-learn, sqlalchemy, uvicorn[standard], xgboost
- **Frontend packages:** @types/node, @types/react, @types/react-dom, next, react, react-dom, typescript
