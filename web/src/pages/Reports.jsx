import { useState, useEffect } from 'react';
import { fetchReadings } from '../api';

export default function Reports() {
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

  const maxFill = Math.max(...latestByBin.map(r => r.FILL), 100);

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Fort Portal reports</h1>
          <p className="sub">Analytics and trends</p>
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
            <h2>Fill level snapshot</h2>
          </div>
          <div className="chart">
            {latestByBin.map(r => (
              <div key={r.BIN_ID} className="bar-wrap">
                <div className="bar">
                  <div className="bar-fill" style={{ height: `${(r.FILL / maxFill) * 100}%`, background: r.FILL >= 85 ? 'var(--r)' : r.FILL >= 70 ? 'var(--o)' : 'var(--g)' }} />
                </div>
                <div className="bar-label">Bin {r.BIN_ID}</div>
                <div className="bar-value">{r.FILL}%</div>
              </div>
            ))}
            {!latestByBin.length && <div className="empty">No data.</div>}
          </div>
        </div>
      </div>
    </div>
  );
}
