import numpy as np
import xgboost as xgb


def train_flood_risk_model() -> xgb.XGBClassifier:
    X = np.array([
        [10.0, 0.25, 18.0, 0.2],
        [25.0, 0.45, 12.0, 0.4],
        [65.0, 0.78, 4.5, 0.75],
        [95.0, 0.92, 2.1, 0.90],
        [15.0, 0.30, 22.0, 0.15],
        [80.0, 0.85, 3.0, 0.82],
    ])
    y = np.array([0, 0, 1, 1, 0, 1])
    model = xgb.XGBClassifier(n_estimators=20, max_depth=3, learning_rate=0.25, min_child_weight=0.1, eval_metric="logloss")
    model.fit(X, y)
    return model


_MODEL = train_flood_risk_model()


def predict_flood_risk(rainfall_mm_hr: float, drain_load_pct: float, elevation_m: float, impervious_ratio: float) -> dict:
    features = np.array([[rainfall_mm_hr, drain_load_pct / 100.0, elevation_m, impervious_ratio]])
    prob = float(_MODEL.predict_proba(features)[0][1])
    level = "CRITICAL" if prob >= 0.75 else "HIGH" if prob >= 0.5 else "LOW"
    return {"risk_probability": round(prob, 3), "alert_level": level}
