'use client';

import { useEffect, useState } from 'react';

interface FloodZone {
  id: string;
  name: string;
  elevation_m: number;
  impervious_ratio: number;
  latitude: number;
  longitude: number;
  latest_risk_prob: number;
  alert_level: string;
}

interface FloodIncident {
  id: string;
  zone_id: string;
  severity: string;
  description: string;
  status: string;
  assigned_crew: string | null;
}

const API = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:14105/api/v1';

export default function FloodGuardPage() {
  const [zones, setZones] = useState<FloodZone[]>([]);
  const [incidents, setIncidents] = useState<FloodIncident[]>([]);
  const [selectedZoneId, setSelectedZoneId] = useState('zone-basin-a');
  const [rainfall, setRainfall] = useState(82);
  const [drainLoad, setDrainLoad] = useState(88);
  const [statusMsg, setStatusMsg] = useState('');

  async function refresh() {
    try {
      const [z, i] = await Promise.all([
        fetch(`${API}/zones`).then((r) => r.json()),
        fetch(`${API}/incidents`).then((r) => r.json()),
      ]);
      setZones(z);
      setIncidents(i);
    } catch {
      // ignore initial offline
    }
  }

  useEffect(() => {
    void refresh();
  }, []);

  async function ingestRainfall(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch(`${API}/rainfall`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        zone_id: selectedZoneId,
        rainfall_mm_hr: Number(rainfall),
        drain_load_pct: Number(drainLoad),
      }),
    });
    const out = await res.json();
    setStatusMsg(`Risk: ${(out.risk_probability * 100).toFixed(1)}% (${out.alert_level})`);
    await refresh();
  }

  async function dispatchCrew(incId: string, status: string) {
    await fetch(`${API}/incidents/${incId}/dispatch`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ crew_name: 'Pump Unit Alpha', status }),
    });
    setStatusMsg(`Incident ${incId} -> ${status}`);
    await refresh();
  }

  return (
    <div style={{ maxWidth: 1160, margin: '0 auto', padding: 24 }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, color: '#38bdf8' }}>FloodGuard · Urban Flood Early Warning</h1>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: '#94a3b8' }}>
            XGBoost Terrain Risk Prediction · Rainfall &amp; Drainage Sensors · Response Coordination
          </p>
        </div>
        {statusMsg ? (
          <span style={{ background: '#0c4a6e', color: '#7dd3fc', padding: '6px 12px', borderRadius: 999, fontSize: 12, fontWeight: 700 }}>
            {statusMsg}
          </span>
        ) : null}
      </header>

      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))', gap: 14, marginBottom: 20 }}>
        {zones.map((z) => (
          <div key={z.id} style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: 12, padding: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong>{z.name}</strong>
              <span style={{ fontSize: 12, fontWeight: 700, color: z.alert_level === 'CRITICAL' ? '#fb7185' : z.alert_level === 'HIGH' ? '#fbbf24' : '#34d399' }}>
                {z.alert_level} ({(z.latest_risk_prob * 100).toFixed(0)}%)
              </span>
            </div>
            <p style={{ fontSize: 12, color: '#94a3b8', margin: '6px 0 0' }}>
              Elev: {z.elevation_m}m · Impervious: {(z.impervious_ratio * 100).toFixed(0)}% · ({z.latitude.toFixed(3)}, {z.longitude.toFixed(3)})
            </p>
          </div>
        ))}
      </section>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <section style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: 12, padding: 16 }}>
          <h2 style={{ marginTop: 0, fontSize: 16 }}>Rainfall &amp; Drainage Sensor Ingestion</h2>
          <form onSubmit={ingestRainfall} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <select value={selectedZoneId} onChange={(e) => setSelectedZoneId(e.target.value)} style={{ padding: 8, background: '#020617', color: '#f8fafc', border: '1px solid #334155', borderRadius: 8 }}>
              {zones.map((z) => (
                <option key={z.id} value={z.id}>{z.name}</option>
              ))}
            </select>
            <input type="number" value={rainfall} onChange={(e) => setRainfall(Number(e.target.value))} placeholder="Rainfall mm/hr" style={{ padding: 8, background: '#020617', color: '#f8fafc', border: '1px solid #334155', borderRadius: 8 }} />
            <input type="number" value={drainLoad} onChange={(e) => setDrainLoad(Number(e.target.value))} placeholder="Drain load %" style={{ padding: 8, background: '#020617', color: '#f8fafc', border: '1px solid #334155', borderRadius: 8 }} />
            <button type="submit" style={{ background: '#0284c7', color: '#fff', border: 'none', borderRadius: 8, padding: 10, fontWeight: 700, cursor: 'pointer' }}>
              Ingest &amp; Run XGBoost Forecast
            </button>
          </form>
        </section>

        <section style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: 12, padding: 16 }}>
          <h2 style={{ marginTop: 0, fontSize: 16 }}>Flood Incidents &amp; Response ({incidents.length})</h2>
          {incidents.map((inc) => (
            <div key={inc.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid #1e293b', fontSize: 13, gap: 8 }}>
              <div>
                <strong style={{ color: '#fb7185' }}>{inc.severity}</strong> — {inc.description}
                <div style={{ fontSize: 11, color: '#94a3b8' }}>Status: {inc.status} {inc.assigned_crew ? `· ${inc.assigned_crew}` : ''}</div>
              </div>
              {inc.status === 'OPEN' ? (
                <button onClick={() => dispatchCrew(inc.id, 'DISPATCHED')} style={{ padding: '6px 10px', background: '#0f766e', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 11 }}>
                  Dispatch Crew
                </button>
              ) : inc.status === 'DISPATCHED' ? (
                <button onClick={() => dispatchCrew(inc.id, 'RESOLVED')} style={{ padding: '6px 10px', background: '#334155', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 11 }}>
                  Resolve
                </button>
              ) : null}
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}
