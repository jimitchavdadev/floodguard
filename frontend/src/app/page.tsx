'use client';

import { useEffect, useState } from 'react';
import { IncidentDispatchPanel } from '../components/IncidentDispatchPanel';
import { RiskSimulatorPanel } from '../components/RiskSimulatorPanel';
import type { DrainageSensor, FloodIncident, FloodZone } from '../lib/types';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:14105/api/v1';

export default function FloodGuardPage() {
  const [zones, setZones] = useState<FloodZone[]>([]);
  const [sensors, setSensors] = useState<DrainageSensor[]>([]);
  const [incidents, setIncidents] = useState<FloodIncident[]>([]);
  const [selectedZoneId, setSelectedZoneId] = useState('zone-basin-a');
  const [stationCode, setStationCode] = useState('RG-AUTO-01');
  const [rainfall, setRainfall] = useState(82);
  const [drainLoad, setDrainLoad] = useState(88);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [busyIncidentId, setBusyIncidentId] = useState<string | null>(null);

  async function refresh() {
    try {
      const [zRes, sRes, iRes] = await Promise.all([
        fetch(`${API}/zones`),
        fetch(`${API}/sensors`),
        fetch(`${API}/incidents`),
      ]);
      if (!zRes.ok || !sRes.ok || !iRes.ok) {
        throw new Error('Failed to load telemetry from FloodGuard API');
      }
      const [z, s, i] = await Promise.all([zRes.json(), sRes.json(), iRes.json()]);
      setZones(z);
      setSensors(s);
      setIncidents(i);
      if (z.length > 0 && !z.some((item: FloodZone) => item.id === selectedZoneId)) {
        setSelectedZoneId(z[0].id);
      }
      setErrorMsg('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to reach FloodGuard backend');
    }
  }

  useEffect(() => {
    void refresh();
  }, []);

  async function ingestRainfall(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    try {
      const res = await fetch(`${API}/rainfall`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          zone_id: selectedZoneId,
          station_code: stationCode,
          rainfall_mm_hr: Number(rainfall),
          drain_load_pct: Number(drainLoad),
        }),
      });
      const out = await res.json();
      if (!res.ok) {
        setErrorMsg(typeof out?.detail === 'string' ? out.detail : 'Invalid rainfall sensor reading');
        return;
      }
      setStatusMsg(`Risk: ${(out.risk_probability * 100).toFixed(1)}% (${out.alert_level})`);
      await refresh();
    } catch {
      setErrorMsg('Network error submitting rainfall reading');
    } finally {
      setSubmitting(false);
    }
  }

  async function dispatchCrew(incId: string, crewName: string, status: 'DISPATCHED' | 'RESOLVED') {
    setErrorMsg('');
    setBusyIncidentId(incId);
    try {
      const res = await fetch(`${API}/incidents/${incId}/dispatch`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ crew_name: crewName, status }),
      });
      const out = await res.json();
      if (!res.ok) {
        setErrorMsg(typeof out?.detail === 'string' ? out.detail : 'Dispatch update failed');
        return;
      }
      setStatusMsg(`Incident ${incId} -> ${status}`);
      await refresh();
    } catch {
      setErrorMsg('Network error updating incident status');
    } finally {
      setBusyIncidentId(null);
    }
  }

  return (
    <main className="fg-shell">
      <header className="fg-header">
        <div>
          <h1 style={{ margin: 0, fontSize: 24, color: '#38bdf8' }}>FloodGuard · Urban Flood Early Warning</h1>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: '#94a3b8' }}>
            XGBoost Terrain Risk Prediction · Rainfall &amp; Drainage Sensors · Response Coordination
          </p>
        </div>
        {statusMsg ? (
          <span role="status" style={{ background: '#0c4a6e', color: '#7dd3fc', padding: '6px 12px', borderRadius: 999, fontSize: 12, fontWeight: 700 }}>
            {statusMsg}
          </span>
        ) : null}
      </header>

      {errorMsg ? (
        <div role="alert" style={{ background: '#450a0a', border: '1px solid #991b1b', color: '#fecaca', padding: '10px 14px', borderRadius: 8, marginBottom: 16, fontSize: 13 }}>
          {errorMsg}
        </div>
      ) : null}

      <section className="fg-zones-grid" aria-label="Monitored Flood Zones">
        {zones.map((z) => (
          <div key={z.id} className="fg-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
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

      <div className="fg-main-grid">
        <section className="fg-card">
          <h2 style={{ marginTop: 0, fontSize: 16 }}>Rainfall &amp; Drainage Sensor Ingestion</h2>
          <form onSubmit={ingestRainfall} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div>
              <label className="fg-label" htmlFor="ingest-zone">Target Flood Zone</label>
              <select id="ingest-zone" className="fg-input" value={selectedZoneId} onChange={(e) => setSelectedZoneId(e.target.value)}>
                {zones.map((z) => (
                  <option key={z.id} value={z.id}>{z.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="fg-label" htmlFor="ingest-station">Station Code</label>
              <input id="ingest-station" className="fg-input" value={stationCode} onChange={(e) => setStationCode(e.target.value)} required minLength={2} />
            </div>
            <div>
              <label className="fg-label" htmlFor="ingest-rain">Rainfall (mm/hr)</label>
              <input id="ingest-rain" className="fg-input" type="number" min={0} max={500} step="0.1" value={rainfall} onChange={(e) => setRainfall(Number(e.target.value))} required />
            </div>
            <div>
              <label className="fg-label" htmlFor="ingest-drain">Drain Load (%)</label>
              <input id="ingest-drain" className="fg-input" type="number" min={0} max={100} step="0.1" value={drainLoad} onChange={(e) => setDrainLoad(Number(e.target.value))} required />
            </div>
            <button type="submit" disabled={submitting} style={{ background: '#0284c7', color: '#fff', border: 'none', borderRadius: 8, padding: 10, fontWeight: 700, cursor: 'pointer' }}>
              {submitting ? 'Ingesting...' : 'Ingest & Run XGBoost Forecast'}
            </button>
          </form>

          <div style={{ marginTop: 16, paddingTop: 12, borderTop: '1px solid #1e293b' }}>
            <h3 style={{ margin: '0 0 8px', fontSize: 14 }}>Recent Drainage Sensors ({sensors.length})</h3>
            {sensors.slice(0, 5).map((s) => (
              <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#94a3b8', padding: '4px 0' }}>
                <span>{s.station_code} ({s.zone_id})</span>
                <span>{s.rainfall_mm_hr} mm/hr · {s.drain_load_pct}% load</span>
              </div>
            ))}
          </div>
        </section>

        <IncidentDispatchPanel incidents={incidents} busyId={busyIncidentId} onDispatch={dispatchCrew} />
      </div>

      <RiskSimulatorPanel apiBase={API} />
    </main>
  );
}
