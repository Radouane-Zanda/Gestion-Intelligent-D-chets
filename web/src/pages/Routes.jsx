import { useState, useEffect } from 'react';
import { fetchReadings } from '../api';

const statusVariant = s => (s === 'Completed' ? 'ok' : s === 'Scheduled' ? 'warn' : 'good');

export default function RoutesPage() {
  const [readings, setReadings] = useState([]);
  useEffect(() => { fetchReadings().then(setReadings); }, []);

  const routes = (() => {
    const bins = (() => {
      const map = new Map();
      for (const r of readings) if (!map.has(r.BIN_ID)) map.set(r.BIN_ID, r);
      return [...map.values()];
    })();
    const stops = [...bins].sort((a, b) => b.FILL - a.FILL);
    const statuses = ['In progress', 'Scheduled', 'Completed'];
    const names = ['Central Market Loop', 'Division A Loop', 'Industrial Route', 'Residential Sweep'];
    return names.map((name, idx) => ({
      name,
      status: statuses[idx % statuses.length],
      stops: stops.slice(idx * 2, idx * 2 + 3),
      truckId: `T-${100 + idx}`,
      distance: `${(3 + idx * 1.5).toFixed(1)} km`,
    }));
  })();

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Fort Portal collection routes</h1>
          <p className="sub">Planned and optimized collection routes</p>
        </div>
        <div className="head-actions">
          <button className="primary-btn">Plan route</button>
        </div>
      </div>
      <div className="routes-grid">
        {routes.map(route => (
          <div key={route.name} className="card route-card-item">
            <div className="route-card-head">
              <span className="route-ico">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="6" cy="19" r="3"/><circle cx="18" cy="5" r="3"/><path d="M9 19h6a4 4 0 0 0 4-4V9"/></svg>
              </span>
              <div>
                <div className="route-card-title">{route.name}</div>
                <span className={`tag ${statusVariant(route.status)}`}>{route.status}</span>
              </div>
            </div>
            <div className="route-stops">
              {route.stops.length ? route.stops.map((s, i) => (
                <div key={s.BIN_ID} className="mini-stop">
                  <span className="mini-n">{i + 1}</span>
                  <span>Bin {s.BIN_ID}</span>
                  <span className="mini-pct" style={{ color: s.FILL >= 85 ? 'var(--r)' : s.FILL >= 70 ? 'var(--o)' : 'var(--green)' }}>{s.FILL}%</span>
                </div>
              )) : <div className="empty">No stops yet</div>}
            </div>
            <div className="route-foot">
              <span>{route.stops.length} stops</span>
              <span>{route.distance}</span>
              <span>Truck {route.truckId}</span>
            </div>
            <div className="route-progress"><i style={{ width: '65%' }} /></div>
          </div>
        ))}
      </div>
    </div>
  );
}
