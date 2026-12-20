from fastapi.testclient import TestClient
from app.main import app, seed_if_empty
from app.models import SessionLocal
from app.risk_model import predict_flood_risk

with SessionLocal() as db:
    seed_if_empty(db)

client = TestClient(app)


def test_xgboost_risk_model_distinguishes_low_and_critical_risk():
    low = predict_flood_risk(10.0, 25.0, 22.0, 0.15)
    high = predict_flood_risk(92.0, 92.0, 2.0, 0.90)
    assert high["risk_probability"] > low["risk_probability"]
    assert high["alert_level"] in ("HIGH", "CRITICAL")


def test_rainfall_ingestion_triggers_alert_and_dispatch():
    h = client.get("/api/v1/health")
    assert h.status_code == 200
    assert h.json()["redis"] is True

    rain = client.post("/api/v1/rainfall", json={
        "zone_id": "zone-basin-a",
        "station_code": "RG-TEST-01",
        "rainfall_mm_hr": 90.0,
        "drain_load_pct": 92.0,
    })
    assert rain.status_code == 201
    data = rain.json()
    assert data["alert_level"] in ("HIGH", "CRITICAL")
    assert data["incident_id"] is not None

    disp = client.patch(f"/api/v1/incidents/{data['incident_id']}/dispatch", json={
        "crew_name": "Pump Unit Alpha",
        "status": "DISPATCHED",
    })
    assert disp.status_code == 200
    assert disp.json()["status"] == "DISPATCHED"
