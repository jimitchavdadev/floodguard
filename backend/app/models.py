import os
from datetime import datetime, timezone
from sqlalchemy import Column, DateTime, Float, ForeignKey, Integer, String, Text, create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql+psycopg://floodguard:floodguard_dev_password@127.0.0.1:15505/floodguard",
)
if DATABASE_URL.startswith("postgresql://"):
    DATABASE_URL = DATABASE_URL.replace("postgresql://", "postgresql+psycopg://", 1)

engine = create_engine(DATABASE_URL, pool_pre_ping=True)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)
Base = declarative_base()


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class FloodZone(Base):
    __tablename__ = "flood_zones"
    id = Column(String, primary_key=True)
    name = Column(String, nullable=False)
    elevation_m = Column(Float, nullable=False)
    impervious_ratio = Column(Float, nullable=False)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    latest_risk_prob = Column(Float, nullable=False, default=0.1)
    alert_level = Column(String, nullable=False, default="LOW")


class DrainageSensor(Base):
    __tablename__ = "drainage_sensors"
    id = Column(String, primary_key=True)
    zone_id = Column(String, ForeignKey("flood_zones.id"), nullable=False)
    station_code = Column(String, nullable=False)
    drain_load_pct = Column(Float, nullable=False)
    rainfall_mm_hr = Column(Float, nullable=False)
    recorded_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)


class FloodIncident(Base):
    __tablename__ = "flood_incidents"
    id = Column(String, primary_key=True)
    zone_id = Column(String, ForeignKey("flood_zones.id"), nullable=False)
    severity = Column(String, nullable=False)  # CRITICAL, HIGH, MODERATE
    description = Column(Text, nullable=False)
    status = Column(String, nullable=False, default="OPEN")  # OPEN, DISPATCHED, RESOLVED
    assigned_crew = Column(String, nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)
