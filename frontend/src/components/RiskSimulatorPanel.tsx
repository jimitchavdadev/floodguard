'use client';

import { useState } from 'react';

interface Props {
  apiBase: string;
}

export function RiskSimulatorPanel({ apiBase }: Props) {
  const [zoneName, setZoneName] = useState('Custom Basin Scenario');
  const [rainfall, setRainfall] = useState(55);
  const [drainLoad, setDrainLoad] = useState(70);
  const [elevation, setElevation] = useState(4.5);
  const [impervious, setImpervious] = useState(0.75);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ risk_probability: number; alert_level: string } | null>(null);

  async function runForecast(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch(`${apiBase}/risk/predict`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          zone_name: zoneName,
          rainfall_mm_hr: Number(rainfall),
          drain_load_pct: Number(drainLoad),
          elevation_m: Number(elevation),
          impervious_ratio: Number(impervious),
        }),
      });
      const body = await res.json();
      if (!res.ok) {
        setError(typeof body?.detail === 'string' ? body.detail : 'Invalid simulation parameters');
        return;
      }
      setResult(body);
    } catch {
      setError('Unable to reach risk prediction API');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="fg-card" style={{ marginTop: 16 }}>
      <h2 style={{ marginTop: 0, fontSize: 16 }}>What-If Terrain Risk Simulator</h2>
      <form onSubmit={runForecast} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, alignItems: 'end' }}>
        <div>
          <label className="fg-label" htmlFor="sim-zone">Scenario Name</label>
          <input id="sim-zone" className="fg-input" value={zoneName} onChange={(e) => setZoneName(e.target.value)} required />
        </div>
        <div>
          <label className="fg-label" htmlFor="sim-rain">Rainfall (mm/hr)</label>
          <input id="sim-rain" className="fg-input" type="number" min={0} max={500} step="0.1" value={rainfall} onChange={(e) => setRainfall(Number(e.target.value))} required />
        </div>
        <div>
          <label className="fg-label" htmlFor="sim-drain">Drain Load (%)</label>
          <input id="sim-drain" className="fg-input" type="number" min={0} max={100} step="0.1" value={drainLoad} onChange={(e) => setDrainLoad(Number(e.target.value))} required />
        </div>
        <div>
          <label className="fg-label" htmlFor="sim-elev">Elevation (m)</label>
          <input id="sim-elev" className="fg-input" type="number" min={-50} max={5000} step="0.1" value={elevation} onChange={(e) => setElevation(Number(e.target.value))} required />
        </div>
        <div>
          <label className="fg-label" htmlFor="sim-imp">Impervious (0-1)</label>
          <input id="sim-imp" className="fg-input" type="number" min={0} max={1} step="0.01" value={impervious} onChange={(e) => setImpervious(Number(e.target.value))} required />
        </div>
        <button type="submit" disabled={loading} style={{ background: '#0369a1', color: '#fff', border: 'none', borderRadius: 8, padding: '10px 14px', fontWeight: 700, cursor: 'pointer' }}>
          {loading ? 'Forecasting...' : 'Run Forecast'}
        </button>
      </form>
      {error ? <p role="alert" style={{ color: '#fb7185', fontSize: 12, marginTop: 10 }}>{error}</p> : null}
      {result ? (
        <div data-testid="forecast-result" style={{ marginTop: 12, fontSize: 13, color: '#cbd5e1' }}>
          Forecast Result: <strong>{(result.risk_probability * 100).toFixed(1)}%</strong> ({result.alert_level})
        </div>
      ) : null}
    </section>
  );
}
