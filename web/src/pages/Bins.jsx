import { useState, useEffect, useRef } from 'react';
import { fetchReadings } from '../api';
import BinModal from '../components/BinModal';

const statusClass = pct => (pct >= 85 ? 'hot' : pct >= 70 ? 'warn' : 'good');
const statusLabel = pct => (pct >= 85 ? 'Collection due' : pct >= 70 ? 'Nearly full' : 'Available');
const statusColor = pct => (pct >= 85 ? 'var(--r)' : pct >= 70 ? 'var(--o)' : 'var(--g)');

export default function Bins() {
  const [readings, setReadings] = useState([]);
  const [bins, setBins] = useState([]);
  const [modal, setModal] = useState(null); // null | { mode: 'add' | 'edit', bin? }

  useEffect(() => {
    fetchReadings().then(setReadings);
    fetch('/api/bins').then(r => r.ok && r.json()).then(d => { if (d) setBins(d); });
  }, []);

  const latestByBin = (() => {
    const map = new Map();
    for (const r of readings) if (!map.has(r.BIN_ID)) map.set(r.BIN_ID, r);
    return [...map.values()];
  })();

  function handleSaved(bin) {
    if (!bin) { setBins(b => b.filter(x => x.id !== modal?.bin?.id)); setModal(null); return; }
    setBins(b => {
      const i = b.findIndex(x => x.id === bin.id);
      if (i >= 0) { const n = [...b]; n[i] = bin; return n; }
      return [...b, bin];
    });
    setModal(null);
  }

  // Only a registered bin has a database id; BIN_ID is the bin number, not that id.
  function openEditor(r, binData) {
    if (binData) setModal({ mode: 'edit', bin: binData });
    else setModal({ mode: 'add', bin: { number: r.BIN_ID, ...(r.LAT != null && { lat: r.LAT, lon: r.LON }) } });
  }

  async function handleDelete(binData) {
    if (!confirm('Delete Bin ' + binData.number + '?')) return;
    try {
      const res = await fetch(`/api/bins/${binData.id}`, { method: 'DELETE' });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Failed to delete');
      }
      setBins(prev => prev.filter(b => b.id !== binData.id));
    } catch (err) {
      alert(err.message);
    }
  }

  const allBins = (() => {
    const sensorMap = new Map();
    for (const r of readings) if (!sensorMap.has(r.BIN_ID)) sensorMap.set(r.BIN_ID, r);
    const manual = bins.filter(b => !sensorMap.has(b.number)).map(b => ({
      BIN_ID: b.number, FILL: 0, DIST: 0, GAS: 0, ODOR: 0,
      LAT: b.lat, LON: b.lon, source: b.address, hasSensor: false,
    }));
    const sensorList = [...sensorMap.values()].map(r => ({ ...r, hasSensor: true }));
    return [...sensorList, ...manual].sort((a, b) => a.BIN_ID - b.BIN_ID);
  })();

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Bins across Fort Portal</h1>
          <p className="sub">Bin status, fill levels, and collection history</p>
        </div>
        <div className="head-actions">
          <button className="primary-btn" onClick={() => setModal({ mode: 'add' })}>+ Add bin</button>
        </div>
      </div>

      <div className="summary-cards">
        <div className="summary">
          <strong>{latestByBin.filter(r => r.FILL >= 80).length}</strong>
          <span>Collection due</span>
        </div>
        <div className="summary">
          <strong>{latestByBin.filter(r => r.FILL >= 70 && r.FILL < 80).length}</strong>
          <span>Nearly full</span>
        </div>
        <div className="summary">
          <strong>{latestByBin.filter(r => r.FILL < 70).length}</strong>
          <span>Available</span>
        </div>
      </div>

      <div className="card bins-card">
        <table>
          <thead>
            <tr>
              <th>Bin</th>
              <th>Address</th>
              <th>Coordinates</th>
              <th>Fill level</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {allBins.map(r => {
              const binData = bins.find(b => b.number === r.BIN_ID);
              return (
                <tr key={r.BIN_ID}>
                  <td><strong>Bin {r.BIN_ID}</strong></td>
                  <td>{binData?.address || r.source || '—'}</td>
                  <td>{r.LAT != null ? `${Number(r.LAT).toFixed(4)}, ${Number(r.LON).toFixed(4)}` : '—'}</td>
                  <td>
                    {r.hasSensor ? (
                      <div className="fill-wrap">
                        <div className="fill-bar"><div className="fill" style={{ width: `${r.FILL}%`, background: statusColor(r.FILL) }} /></div>
                        <span>{r.FILL}%</span>
                      </div>
                    ) : '—'}
                  </td>
                  <td>{r.hasSensor ? <span className={`st ${statusClass(r.FILL)}`}>{statusLabel(r.FILL)}</span> : '—'}</td>
                  <td>
                    <button className="act-btn" title={binData ? 'Edit' : 'Register this bin'} onClick={() => openEditor(r, binData)}>
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                    </button>
                    <button className="act-btn del" title={binData ? 'Delete' : 'Not registered: nothing to delete'} disabled={!binData} onClick={() => handleDelete(binData)}>
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
                    </button>
                  </td>
                </tr>
              );
            })}
            {!allBins.length && <tr><td colSpan="6" className="empty">No bins yet. Add one or seed demo readings.</td></tr>}
          </tbody>
        </table>
      </div>

      {readings.some(r => r.LAT != null && r.LON != null) && (
        <div className="card" style={{ marginTop: 14 }}>
          <h2 style={{ fontSize: 15.5, fontWeight: 700, margin: '0 0 12px' }}>Bin GPS locations</h2>
          <BinGpsMap readings={readings} />
        </div>
      )}

      {modal && (
        <BinModal
          mode={modal.mode}
          bin={modal.bin}
          onClose={() => setModal(null)}
          onSaved={handleSaved}
        />
      )}
    </div>
  );
}

function BinGpsMap({ readings }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!ref.current || !readings.length) return;
    const L = window.L;
    const map = L.map(ref.current, { scrollWheelZoom: false }).setView([33.228, -8.498], 14);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap'
    }).addTo(map);
    const latestByBin = new Map();
    for (const r of readings) if (!latestByBin.has(r.BIN_ID)) latestByBin.set(r.BIN_ID, r);
    [...latestByBin.values()].forEach(r => {
      if (r.LAT == null || r.LON == null) return;
      const color = r.FILL >= 85 ? 'var(--r)' : r.FILL >= 70 ? 'var(--o)' : 'var(--g)';
      const icon = L.divIcon({
        className: 'bin-pin',
        html: `<div class="pin" style="background:${color}"><span>${r.BIN_ID}</span></div>`,
        iconSize: [40, 40], iconAnchor: [20, 40],
      });
      const popup = `<div class="bin-tip"><strong>Bin ${r.BIN_ID}</strong><br/>Fill: ${r.FILL}% · Dist: ${r.DIST}cm<br/>Gas: ${r.GAS}ppm · Odor: ${r.ODOR ? 'Yes' : 'No'}</div>`;
      L.marker([r.LAT, r.LON], { icon }).addTo(map).bindPopup(popup);
    });
    return () => map.remove();
  }, [readings]);

  return <div ref={ref} style={{ height: 350, borderRadius: 14 }} />;
}
