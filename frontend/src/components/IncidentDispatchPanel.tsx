'use client';

import { useState } from 'react';
import type { FloodIncident } from '../lib/types';

interface Props {
  incidents: FloodIncident[];
  busyId: string | null;
  onDispatch: (incId: string, crewName: string, status: 'DISPATCHED' | 'RESOLVED') => Promise<void>;
}

export function IncidentDispatchPanel({ incidents, busyId, onDispatch }: Props) {
  const [crewName, setCrewName] = useState('Pump Unit Alpha');
  const [filter, setFilter] = useState<'ALL' | 'OPEN' | 'DISPATCHED' | 'RESOLVED'>('ALL');

  const filtered = filter === 'ALL' ? incidents : incidents.filter((i) => i.status === filter);

  return (
    <section className="fg-card">
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 12 }}>
        <h2 style={{ margin: 0, fontSize: 16 }}>Flood Incidents &amp; Response ({filtered.length})</h2>
        <select
          aria-label="Filter incidents by status"
          value={filter}
          onChange={(e) => setFilter(e.target.value as 'ALL' | 'OPEN' | 'DISPATCHED' | 'RESOLVED')}
          style={{ padding: '4px 8px', background: '#020617', color: '#f8fafc', border: '1px solid #334155', borderRadius: 6, fontSize: 12 }}
        >
          <option value="ALL">All Statuses</option>
          <option value="OPEN">OPEN</option>
          <option value="DISPATCHED">DISPATCHED</option>
          <option value="RESOLVED">RESOLVED</option>
        </select>
      </div>

      <div style={{ marginBottom: 12 }}>
        <label className="fg-label" htmlFor="dispatch-crew-name">Assigned Response Crew</label>
        <input
          id="dispatch-crew-name"
          className="fg-input"
          value={crewName}
          onChange={(e) => setCrewName(e.target.value)}
          placeholder="Crew / Unit name (min 2 chars)"
        />
      </div>

      {filtered.length === 0 ? (
        <p style={{ fontSize: 13, color: '#94a3b8' }}>No incidents match the selected filter.</p>
      ) : (
        filtered.map((inc) => (
          <div key={inc.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid #1e293b', fontSize: 13, gap: 8 }}>
            <div style={{ minWidth: 0 }}>
              <strong style={{ color: inc.severity === 'CRITICAL' ? '#fb7185' : '#fbbf24' }}>{inc.severity}</strong> — {inc.description}
              <div style={{ fontSize: 11, color: '#94a3b8' }}>
                Status: {inc.status} {inc.assigned_crew ? `· ${inc.assigned_crew}` : ''}
              </div>
            </div>
            {inc.status === 'OPEN' ? (
              <button
                type="button"
                disabled={busyId === inc.id || crewName.trim().length < 2}
                onClick={() => onDispatch(inc.id, crewName.trim(), 'DISPATCHED')}
                style={{ padding: '6px 10px', background: '#0f766e', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 11, whiteSpace: 'nowrap' }}
              >
                {busyId === inc.id ? 'Updating...' : 'Dispatch Crew'}
              </button>
            ) : inc.status === 'DISPATCHED' ? (
              <button
                type="button"
                disabled={busyId === inc.id}
                onClick={() => onDispatch(inc.id, inc.assigned_crew || crewName.trim(), 'RESOLVED')}
                style={{ padding: '6px 10px', background: '#334155', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 11, whiteSpace: 'nowrap' }}
              >
                {busyId === inc.id ? 'Updating...' : 'Resolve'}
              </button>
            ) : null}
          </div>
        ))
      )}
    </section>
  );
}
