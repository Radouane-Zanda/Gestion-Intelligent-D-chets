import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { useState } from 'react';
import Sidebar from './components/Sidebar';
import TopBar from './components/TopBar';
import Overview from './pages/Overview';
import LiveMap from './pages/LiveMap';
import Bins from './pages/Bins';
import RoutesPage from './pages/Routes';
import Notifications from './pages/Notifications';
import Reports from './pages/Reports';
import './App.css';

export default function App() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <BrowserRouter>
      <div className="app">
        <button className="menu-toggle" onClick={() => setSidebarOpen(o => !o)}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
        </button>
        <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        <div className="main">
          <TopBar />
          <main className="content">
            <Routes>
              <Route path="/" element={<Overview />} />
              <Route path="/map" element={<LiveMap />} />
              <Route path="/bins" element={<Bins />} />
              <Route path="/routes" element={<RoutesPage />} />
              <Route path="/notifications" element={<Notifications />} />
              <Route path="/reports" element={<Reports />} />
            </Routes>
          </main>
        </div>
        {sidebarOpen && <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)} />}
      </div>
    </BrowserRouter>
  );
}
