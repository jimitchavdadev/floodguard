export interface FloodZone {
  id: string;
  name: string;
  elevation_m: number;
  impervious_ratio: number;
  latitude: number;
  longitude: number;
  latest_risk_prob: number;
  alert_level: string;
}

export interface DrainageSensor {
  id: string;
  zone_id: string;
  station_code: string;
  drain_load_pct: number;
  rainfall_mm_hr: number;
  recorded_at: string;
}

export interface FloodIncident {
  id: string;
  zone_id: string;
  severity: string;
  description: string;
  status: string;
  assigned_crew: string | null;
  created_at: string;
}
