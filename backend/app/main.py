from fastapi import FastAPI
from pydantic import BaseModel
from app.risk_model import predict_flood_risk

app = FastAPI(title="FloodGuard API", version="1.0.0")


class RiskQuery(BaseModel):
    zone_name: str
    rainfall_mm_hr: float
    drain_load_pct: float
    elevation_m: float
    impervious_ratio: float


@app.get("/api/v1/health")
def health():
    return {"status": "ok", "service": "floodguard-api"}


@app.post("/api/v1/risk/predict")
def predict(q: RiskQuery):
    res = predict_flood_risk(q.rainfall_mm_hr, q.drain_load_pct, q.elevation_m, q.impervious_ratio)
    return {"zone_name": q.zone_name, **res}
