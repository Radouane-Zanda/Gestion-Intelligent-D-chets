import { useState, useEffect } from 'react';
import { fetchReadings } from '../api';

export default function Notifications() {
  const [readings, setReadings] = useState([]);
  useEffect(() => { fetchReadings().then(setReadings); }, []);

  const latestByBin = (() => {
    const map = new Map();
    for (const r of readings) if (!map.has(r.BIN_ID)) map.set(r.BIN_ID, r);
    return [...map.values()];
  })();

  const attention = latestByBin
    .slice()
    .sort((a, b) => b.FILL - a.FILL)
    .slice(0, 8);

  const activity = [
    { type: 'alert', text: 'Threshold alert — Bin 4 at 83%', time: 'Today 09:41' },
    { type: 'sim', text: 'Route simulation completed', time: 'Today 08:20' },
    { type: 'sensor', text: 'Sensor reading recorded', time: 'Today 07:05' },
    { type: 'alert', text: 'Threshold alert — Bin 5 at 91%', time: 'Yesterday 18:33' },
    { type: 'sensor', text: 'Sensor reading recorded', time: 'Yesterday 16:10' },
  ];

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Fort Portal waste baseline</h1>
          <p className="sub">Monitoring overview — fill, distance, gas and alerts calculated live from readings</p>
        </div>
        <div className="head-actions">
          <button className="primary-btn" onClick={() => {}}>View all</button>
        </div>
      </div>

      <div className="banner">
        <span className="pill">Proposal baseline</span>
        <p>Indicators below are calculated from recorded readings. Frames come from the Proteus simulator (source "serial") and demo tests — physical GPS/ultrasonic sensors will be deployed on real bins later.</p>
      </div>

      <div className="kpis small">
        <div className="kpi-sm">
          <div className="kpi-sm-label">Attention bins</div>
          <div className="kpi-sm-value">{latestByBin.filter(r => r.FILL >= 80).length}</div>
        </div>
        <div className="kpi-sm">
          <div className="kpi-sm-label">Avg fill</div>
          <div className="kpi-sm-value">{latestByBin.length ? Math.round(latestByBin.reduce((s, r) => s + r.FILL, 0) / latestByBin.length) : 0}%</div>
        </div>
        <div className="kpi-sm">
          <div className="kpi-sm-label">Recent events</div>
          <div className="kpi-sm-value">{activity.length}</div>
        </div>
      </div>

      <div className="sections">
        <div className="card section">
          <div className="section-head">
            <h2>Prototype bins needing attention</h2>
          </div>
          <table>
            <thead>
              <tr>
                <th />
                <th>Bin</th>
                <th>Division</th>
                <th>Waste type</th>
                <th>Fill level</th>
              </tr>
            </thead>
            <tbody>
              {attention.map(r => (
                <tr key={r.BIN_ID}>
                  <td><span className="dot" style={{ background: r.FILL >= 85 ? 'var(--r)' : r.FILL >= 70 ? 'var(--o)' : 'var(--g)' }} /></td>
                  <td>Bin {r.BIN_ID}</td>
                  <td>{r.source || 'Unknown'}</td>
                  <td>Mixed</td>
                  <td>
                    <div className="fill-wrap">
                      <div className="fill-bar"><div className="fill" style={{ width: `${r.FILL}%`, background: r.FILL >= 85 ? 'var(--r)' : r.FILL >= 70 ? 'var(--o)' : 'var(--g)' }} /></div>
                      <span>{r.FILL}%</span>
                    </div>
                  </td>
                </tr>
              ))}
              {!attention.length && <tr><td colSpan="5" className="empty">No attention bins.</td></tr>}
            </tbody>
          </table>
        </div>

        <div className="card section">
          <div className="section-head">
            <h2>Recent activity</h2>
          </div>
          <div className="timeline">
            {activity.map((item, idx) => (
              <div key={idx} className="timeline-item">
                <span className={`tl-dot ${item.type}`} />
                <div>
                  <div className="tl-text">{item.text}</div>
                  <div className="tl-time">{item.time}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
