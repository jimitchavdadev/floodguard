from typing import Literal
from pydantic import BaseModel, Field, field_validator


class RiskQuery(BaseModel):
    zone_name: str = Field(..., min_length=1, max_length=120)
    rainfall_mm_hr: float = Field(..., ge=0.0, le=500.0)
    drain_load_pct: float = Field(..., ge=0.0, le=100.0)
    elevation_m: float = Field(..., ge=-50.0, le=5000.0)
    impervious_ratio: float = Field(..., ge=0.0, le=1.0)

    @field_validator("zone_name")
    @classmethod
    def strip_zone_name(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("zone_name cannot be blank")
        return cleaned


class RainfallIngest(BaseModel):
    zone_id: str = Field(..., min_length=1, max_length=64)
    station_code: str = Field("RG-AUTO-01", min_length=2, max_length=40)
    rainfall_mm_hr: float = Field(..., ge=0.0, le=500.0)
    drain_load_pct: float = Field(..., ge=0.0, le=100.0)

    @field_validator("station_code", "zone_id")
    @classmethod
    def strip_non_empty(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("field cannot be blank")
        return cleaned


class DispatchRequest(BaseModel):
    crew_name: str = Field(..., min_length=2, max_length=80)
    status: Literal["DISPATCHED", "RESOLVED"] = "DISPATCHED"

    @field_validator("crew_name")
    @classmethod
    def strip_crew(cls, v: str) -> str:
        cleaned = v.strip()
        if len(cleaned) < 2:
            raise ValueError("crew_name must be at least 2 non-space characters")
        return cleaned
