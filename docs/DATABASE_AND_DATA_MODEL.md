# Database and Data Model — FloodGuard: Urban Flood Early Warning (U05)

**Verification Status:** `IMPLEMENTED AND VERIFIED`

## 1. Database Technology
- Infrastructure images: postgis/postgis:16-3.4-alpine, redis:7-alpine

## 2. Detected Entities / Tables
- `flood_zones`
- `drainage_sensors`
- `flood_incidents`

## 3. Entity Relationship Diagram
```mermaid
erDiagram
    flood_zones {
        int id PK
    }
    drainage_sensors {
        int id PK
    }
    flood_incidents {
        int id PK
    }
```

## 4. Migrations & Seed Data
- Schema creation and seed data are executed during service startup or via project migration commands documented in `DEVELOPMENT_AND_SETUP.md`.
