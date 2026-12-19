import { useEffect, useRef } from 'react';
import L from 'leaflet';

export default function MapCard({ readings, urgentOnly, onToggleUrgent }) {
  const mapRef = useRef(null);
  const mapInstance = useRef(null);
  const markersRef = useRef([]);
  const routeRef = useRef(null);

  const latestByBin = (() => {
    const map = new Map();
    for (const r of readings) if (!map.has(r.BIN_ID)) map.set(r.BIN_ID, r);
    return [...map.values()];
  })();

  const withGps = latestByBin.filter(r => typeof r.LAT === 'number');

  useEffect(() => {
    if (!mapRef.current || mapInstance.current) return;
    const map = L.map(mapRef.current, { zoomControl: true }).setView([33.2316, -8.5007], 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap',
    }).addTo(map);
    setTimeout(() => map.invalidateSize(), 60);
    mapInstance.current = map;
  }, []);

  useEffect(() => {
    const map = mapInstance.current;
    if (!map) return;
    markersRef.current.forEach(m => map.removeLayer(m));
    markersRef.current = [];
    if (routeRef.current) { map.removeLayer(routeRef.current); routeRef.current = null; }

    const shown = urgentOnly ? withGps.filter(r => r.FILL >= 80) : withGps;

    for (const p of shown) {
      const c = p.FILL >= 85 ? 'var(--r)' : p.FILL >= 70 ? 'var(--o)' : 'var(--g)';
      const icon = L.divIcon({
        className: 'bin-pin',
        html: `<div class="pin" style="background:${c}"><span>${p.FILL}</span></div>`,
        iconSize: [40, 40],
        iconAnchor: [20, 36],
      });
      const marker = L.marker([p.LAT, p.LON], { icon }).addTo(map);
      marker.bindTooltip(`Poubelle ${p.BIN_ID} · ${p.FILL} %`, { direction: 'top', offset: [0, -26], className: 'bin-tip' });
      marker.bindPopup(
        `<b>Poubelle ${p.BIN_ID}</b> (${p.source || 'unknown'})<div class="pop-grid">` +
        `<span>Remplissage</span><span>${p.FILL} %</span>` +
        `<span>Distance</span><span>${p.DIST} cm</span>` +
        `<span>Gaz</span><span>${p.GAS}</span>` +
        `<span>Odeur</span><span>${p.ODOR ? 'Active' : 'None'}</span></div>`
      );
      markersRef.current.push(marker);
    }

    const stops = [...withGps].sort((a, b) => b.FILL - a.FILL).slice(0, 5);
    if (stops.length > 1) {
      routeRef.current = L.polyline(stops.map(s => [s.LAT, s.LON]), {
        color: 'var(--green)',
        weight: 2.5,
        opacity: 0.8,
        dashArray: '6 10',
      }).addTo(map);
    }

    if (shown.length) {
      map.fitBounds(shown.map(p => [p.LAT, p.LON]), { padding: [30, 30], maxZoom: 14 });
    }
  }, [readings, urgentOnly]);

  return (
    <div className="card map-card">
      <div className="card-head">
        <div>
          <h2>Prototype sensor network</h2>
          <p>Bins geolocated — latest fill reading in window</p>
        </div>
        <div className="spacer" />
        <div className="map-tools">
          <button className={`chip ${!urgentOnly ? 'on' : ''}`} onClick={() => onToggleUrgent(false)}>All bins</button>
          <button className={`chip ${urgentOnly ? 'on' : ''}`} onClick={() => onToggleUrgent(true)} style={{ display: withGps.some(r => r.FILL >= 80) ? '' : 'none' }}>Urgent</button>
        </div>
      </div>
      <div className="map-wrap">
        <div ref={mapRef} style={{ height: 430, borderRadius: 14, border: '1px solid var(--line)', position: 'relative', zIndex: 0 }} />
        {!withGps.length && (
          <div className="map-fallback">
            <strong>No readings with GPS.</strong>
            <br />Click "Demo readings" to place bins 2–5 around Rabat.
          </div>
        )}
        <div className="legend">
          <span><i style={{ background: 'var(--g)' }} /> 0–69 %</span>
          <span><i style={{ background: 'var(--o)' }} /> 70–84 %</span>
          <span><i style={{ background: 'var(--r)' }} /> 85 %+</span>
        </div>
      </div>
    </div>
  );
}
