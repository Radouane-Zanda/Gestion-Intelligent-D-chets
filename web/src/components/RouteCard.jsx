
export default function RouteCard({ readings }) {
  const latestByBin = (() => {
    const map = new Map();
    for (const r of readings) if (!map.has(r.BIN_ID)) map.set(r.BIN_ID, r);
    return [...map.values()];
  })();

  const stops = [...latestByBin].sort((a, b) => b.FILL - a.FILL).slice(0, 5);
  const topIds = stops.slice(0, 3).map(s => `P${s.BIN_ID}`).join(' · ') || 'Aucune poubelle';

  return (
    <div className="card route-card">
      <div className="card-head">
        <div>
          <h2>Proposed priority route</h2>
          <p>Simulated collection order — priority to most-filled bins</p>
        </div>
      </div>
      <div className="route-pill">
        <span className="rp-ico">
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="6" cy="19" r="3"/><circle cx="18" cy="5" r="3"/><path d="M9 19h6a4 4 0 0 0 4-4V9"/></svg>
        </span>
        <div>
          <div className="rp-name">Route P-01 · Zone Rabat</div>
          <div className="rp-title">{topIds}</div>
        </div>
        <span className="rp-tag">Prototype</span>
      </div>
      <div className="route-meta">
        <div className="m">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 15"/></svg>
          <div><span>Period</span><b>Today</b></div>
        </div>
        <div className="m">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
          <div><span>Sensors</span><b>Ultrasonic + MQ</b></div>
        </div>
        <div className="m">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
          <div><span>Tracking</span><b>GPS + Serial</b></div>
        </div>
      </div>
      <div id="stops">
        {stops.length ? (
          stops.map((s, i) => {
            const c = s.FILL >= 85 ? 'var(--r)' : s.FILL >= 70 ? 'var(--o)' : 'var(--green)';
            return (
              <div key={s.BIN_ID} className="stop">
                <span className="n">{i + 1}</span>
                <div>
                  <div className="s-name">Bin {s.BIN_ID}</div>
                  <div className="s-sub">{s.source || 'unknown'} · dist. {s.DIST} cm</div>
                </div>
                <span className="s-pct" style={{ color: c }}>{s.FILL} %</span>
              </div>
            );
          })
        ) : (
          <div className="stops-empty">No readings. Use "Demo readings" to populate the route.</div>
        )}
      </div>
      <button className="view-route">View optimized route</button>
    </div>
  );
}
