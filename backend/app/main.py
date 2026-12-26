import os
import uuid
from contextlib import asynccontextmanager
from datetime import datetime, timezone

import redis
from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.models import Base, DrainageSensor, FloodIncident, FloodZone, SessionLocal, engine
from app.risk_model import predict_flood_risk
from app.schemas import DispatchRequest, RainfallIngest, RiskQuery

REDIS_URL = os.getenv("REDIS_URL", "redis://127.0.0.1:16405/0")
redis_client = redis.Redis.from_url(REDIS_URL, decode_responses=True, socket_connect_timeout=2)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def seed_if_empty(db: Session) -> None:
    if db.query(FloodZone).count() > 0:
        return
    db.add_all([
        FloodZone(id="zone-basin-a", name="Lower Creek Basin", elevation_m=2.8, impervious_ratio=0.86, latitude=37.768, longitude=-122.392, latest_risk_prob=0.62, alert_level="HIGH"),
        FloodZone(id="zone-dock-b", name="Harbor Docklands", elevation_m=1.9, impervious_ratio=0.91, latitude=37.775, longitude=-122.388, latest_risk_prob=0.78, alert_level="CRITICAL"),
        FloodZone(id="zone-ridge-c", name="Highland Ridge", elevation_m=24.0, impervious_ratio=0.22, latitude=37.759, longitude=-122.435, latest_risk_prob=0.12, alert_level="LOW"),
    ])
    db.flush()
    db.add_all([
        DrainageSensor(id="sen-1", zone_id="zone-basin-a", station_code="DRN-LCB-01", drain_load_pct=76.0, rainfall_mm_hr=48.0),
        DrainageSensor(id="sen-2", zone_id="zone-dock-b", station_code="DRN-HDL-04", drain_load_pct=89.0, rainfall_mm_hr=72.0),
        DrainageSensor(id="sen-3", zone_id="zone-ridge-c", station_code="DRN-HLR-02", drain_load_pct=28.0, rainfall_mm_hr=12.0),
    ])
    db.add(
        FloodIncident(
            id="inc-101",
            zone_id="zone-dock-b",
            severity="CRITICAL",
            description="Storm surge + culvert load 89% at Harbor Docklands",
            status="OPEN",
        )
    )
    db.commit()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        seed_if_empty(db)
    yield


cors_origins = [
    origin.strip()
    for origin in os.getenv("CORS_ORIGIN", "http://127.0.0.1:13105,http://localhost:13105").split(",")
    if origin.strip()
]

app = FastAPI(title="FloodGuard API", version="1.0.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)


@app.get("/api/v1/health")
def health(db: Session = Depends(get_db)):
    db_ok = False
    redis_ok = False
    try:
        db.execute(text("SELECT 1"))
        db_ok = True
    except Exception:
        db_ok = False
    try:
        redis_ok = bool(redis_client.ping())
    except Exception:
        redis_ok = False
    payload = {"status": "ok" if (db_ok and redis_ok) else "degraded", "service": "floodguard-api", "db": db_ok, "redis": redis_ok}
    return JSONResponse(status_code=200 if db_ok else 503, content=payload)


@app.get("/api/v1/zones")
def list_zones(db: Session = Depends(get_db)):
    zones = db.query(FloodZone).order_by(FloodZone.latest_risk_prob.desc()).all()
    return [
        {
            "id": z.id,
            "name": z.name,
            "elevation_m": z.elevation_m,
            "impervious_ratio": z.impervious_ratio,
            "latitude": z.latitude,
            "longitude": z.longitude,
            "latest_risk_prob": z.latest_risk_prob,
            "alert_level": z.alert_level,
        }
        for z in zones
    ]


@app.get("/api/v1/sensors")
def list_sensors(db: Session = Depends(get_db)):
    rows = db.query(DrainageSensor).order_by(DrainageSensor.recorded_at.desc()).limit(25).all()
    return [
        {
            "id": s.id,
            "zone_id": s.zone_id,
            "station_code": s.station_code,
            "drain_load_pct": s.drain_load_pct,
            "rainfall_mm_hr": s.rainfall_mm_hr,
            "recorded_at": s.recorded_at,
        }
        for s in rows
    ]


@app.get("/api/v1/incidents")
def list_incidents(db: Session = Depends(get_db)):
    rows = db.query(FloodIncident).order_by(FloodIncident.created_at.desc()).all()
    return [
        {
            "id": i.id,
            "zone_id": i.zone_id,
            "severity": i.severity,
            "description": i.description,
            "status": i.status,
            "assigned_crew": i.assigned_crew,
            "created_at": i.created_at,
        }
        for i in rows
    ]


@app.post("/api/v1/risk/predict")
def predict(q: RiskQuery):
    res = predict_flood_risk(q.rainfall_mm_hr, q.drain_load_pct, q.elevation_m, q.impervious_ratio)
    return {"zone_name": q.zone_name, **res}


@app.post("/api/v1/rainfall", status_code=201)
def ingest_rainfall(req: RainfallIngest, db: Session = Depends(get_db)):
    zone = db.query(FloodZone).filter(FloodZone.id == req.zone_id).first()
    if not zone:
        raise HTTPException(status_code=404, detail="Zone not found")

    sensor = DrainageSensor(
        id=f"sen-{uuid.uuid4().hex[:8]}",
        zone_id=zone.id,
        station_code=req.station_code,
        drain_load_pct=req.drain_load_pct,
        rainfall_mm_hr=req.rainfall_mm_hr,
        recorded_at=datetime.now(timezone.utc),
    )
    db.add(sensor)

    pred = predict_flood_risk(req.rainfall_mm_hr, req.drain_load_pct, zone.elevation_m, zone.impervious_ratio)
    zone.latest_risk_prob = pred["risk_probability"]
    zone.alert_level = pred["alert_level"]

    incident_id = None
    if pred["alert_level"] in ("HIGH", "CRITICAL"):
        incident_id = f"inc-{uuid.uuid4().hex[:8]}"
        db.add(
            FloodIncident(
                id=incident_id,
                zone_id=zone.id,
                severity=pred["alert_level"],
                description=f"XGBoost alert ({pred['risk_probability']}): {req.rainfall_mm_hr}mm/hr rain, {req.drain_load_pct}% drain load at {zone.name}",
                status="OPEN",
            )
        )
        try:
            redis_client.set(f"floodguard:alert:{zone.id}", pred["alert_level"], ex=3600)
        except Exception:
            pass

    db.commit()
    return {"sensor_id": sensor.id, "incident_id": incident_id, **pred}


@app.patch("/api/v1/incidents/{inc_id}/dispatch")
def dispatch_incident(inc_id: str, req: DispatchRequest, db: Session = Depends(get_db)):
    inc = db.query(FloodIncident).filter(FloodIncident.id == inc_id).first()
    if not inc:
        raise HTTPException(status_code=404, detail="Incident not found")
    if inc.status == "RESOLVED":
        raise HTTPException(status_code=409, detail="Incident is already resolved")
    if req.status == "RESOLVED" and inc.status == "OPEN" and not inc.assigned_crew:
        inc.assigned_crew = req.crew_name
    else:
        inc.assigned_crew = req.crew_name
    inc.status = req.status
    db.commit()
    return {"id": inc.id, "status": inc.status, "assigned_crew": inc.assigned_crew}
