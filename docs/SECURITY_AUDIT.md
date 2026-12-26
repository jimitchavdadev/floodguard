# Security Audit — FloodGuard: Urban Flood Early Warning

## Verified Controls & Findings
- **CORS**: Restricted from `*` to `CORS_ORIGIN` (`http://127.0.0.1:13105,http://localhost:13105`).
- **Input Validation**: Enforced via `app/schemas.py` (`ge/le` bounds, `min_length`, whitespace stripping, `Literal` status enum).
- **SQL Injection**: All queries use SQLAlchemy ORM / parameterized `text('SELECT 1')`.
- **Auth Scope**: No user authentication module is implemented (internal operator console); adding JWT/RBAC is recommended before public exposure.

## Operational Note
Local development secrets in `.env` are non-production placeholders and must be replaced via a secret manager before any production deployment.
