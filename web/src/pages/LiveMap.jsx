import { useState, useEffect } from 'react';
import { fetchReadings } from '../api';
import MapCard from '../components/MapCard';

export default function LiveMap() {
  const [readings, setReadings] = useState([]);
  const [search, setSearch] = useState('');
  const [urgentOnly, setUrgentOnly] = useState(false);

  useEffect(() => {
    fetchReadings().then(setReadings);
  }, []);

  const filtered = readings.filter(r => {
    if (urgentOnly && r.FILL < 80) return false;
    if (!search) return true;
    const q = search.toLowerCase();
    return String(r.BIN_ID).includes(q) || (r.source || '').toLowerCase().includes(q);
  });

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Fort Portal live map</h1>
          <p className="sub">Real-time bin status and GPS tracking</p>
        </div>
      </div>
      <div className="top-tools">
        <input className="search-input" placeholder="Search bin ID or source…" value={search} onChange={e => setSearch(e.target.value)} />
        <div className="chips">
          <button className={`chip ${!urgentOnly ? 'on' : ''}`} onClick={() => setUrgentOnly(false)}>All bins</button>
          <button className={`chip ${urgentOnly ? 'on' : ''}`} onClick={() => setUrgentOnly(true)}>Urgent</button>
        </div>
      </div>
      <div className="map-legend-bar">
        <span><i style={{ background: 'var(--g)' }} /> 0–69 %</span>
        <span><i style={{ background: 'var(--o)' }} /> 70–84 %</span>
        <span><i style={{ background: 'var(--r)' }} /> 85 %+</span>
      </div>
      <MapCard readings={filtered} urgentOnly={urgentOnly} onToggleUrgent={setUrgentOnly} />
    </div>
  );
}
