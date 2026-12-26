from fastapi.testclient import TestClient
from app.main import app
from app.risk_model import predict_flood_risk


def test_xgboost_risk_model_distinguishes_low_and_critical_risk():
    low = predict_flood_risk(10.0, 25.0, 22.0, 0.15)
    high = predict_flood_risk(92.0, 92.0, 2.0, 0.90)
    assert high["risk_probability"] > low["risk_probability"]
    assert high["alert_level"] in ("HIGH", "CRITICAL")


def test_rainfall_ingestion_triggers_alert_and_dispatch():
    with TestClient(app) as client:
        h = client.get("/api/v1/health")
        assert h.status_code == 200
        assert h.json()["db"] is True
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

        res = client.patch(f"/api/v1/incidents/{data['incident_id']}/dispatch", json={
            "crew_name": "Pump Unit Alpha",
            "status": "RESOLVED",
        })
        assert res.status_code == 200
        assert res.json()["status"] == "RESOLVED"

        # Cannot re-dispatch a resolved incident
        again = client.patch(f"/api/v1/incidents/{data['incident_id']}/dispatch", json={
            "crew_name": "Pump Unit Beta",
            "status": "DISPATCHED",
        })
        assert again.status_code == 409


def test_input_validation_and_error_handling():
    with TestClient(app) as client:
        bad_rain = client.post("/api/v1/rainfall", json={
            "zone_id": "zone-basin-a",
            "rainfall_mm_hr": -10.0,
            "drain_load_pct": 150.0,
        })
        assert bad_rain.status_code == 422

        missing_zone = client.post("/api/v1/rainfall", json={
            "zone_id": "zone-does-not-exist",
            "rainfall_mm_hr": 25.0,
            "drain_load_pct": 40.0,
        })
        assert missing_zone.status_code == 404

        bad_dispatch = client.patch("/api/v1/incidents/inc-101/dispatch", json={
            "crew_name": " ",
            "status": "HACKED",
        })
        assert bad_dispatch.status_code == 422

        pred = client.post("/api/v1/risk/predict", json={
            "zone_name": "Test Basin",
            "rainfall_mm_hr": 85.0,
            "drain_load_pct": 88.0,
            "elevation_m": 2.0,
            "impervious_ratio": 0.9,
        })
        assert pred.status_code == 200
        assert pred.json()["alert_level"] in ("HIGH", "CRITICAL")
