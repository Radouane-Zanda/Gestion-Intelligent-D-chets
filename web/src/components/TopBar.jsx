import { useLocation } from 'react-router-dom';

const titles = {
  '/': 'Fort Portal waste baseline',
  '/map': 'Fort Portal live map',
  '/bins': 'Bins across Fort Portal',
  '/routes': 'Fort Portal collection routes',
  '/notifications': 'Fort Portal waste baseline',
  '/reports': 'Fort Portal reports',
};

const subtitles = {
  '/': 'Smart waste monitoring overview',
  '/map': 'Real-time bin status and GPS tracking',
  '/bins': 'Bin status, fill levels, and collection history',
  '/routes': 'Planned and optimized collection routes',
  '/notifications': 'Alerts, attention items, and recent activity',
  '/reports': 'Analytics and trends',
};

export default function TopBar() {
  const location = useLocation();
  return (
    <div className="topbar">
      <div className="topbar-left">
        <h1 className="topbar-title">{titles[location.pathname] || 'Dashboard'}</h1>
        <p className="topbar-subtitle">{subtitles[location.pathname] || ''}</p>
      </div>
      <div className="topbar-actions">
        <input className="search-input" placeholder="Search bins, routes, reports…" />
        <button className="icon-btn" aria-label="Notifications">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
        </button>
        <button className="primary-btn">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          New collection
        </button>
        <div className="avatar">FP</div>
      </div>
    </div>
  );
}
