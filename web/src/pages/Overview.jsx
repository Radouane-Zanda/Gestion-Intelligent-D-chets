import { useState, useEffect } from 'react';
import { fetchReadings, postTelemetry, DEMO_FRAMES } from '../api';
import KPICard from '../components/KPICard';
import MapCard from '../components/MapCard';
import RouteCard from '../components/RouteCard';

export default function Overview() {
  const [readings, setReadings] = useState([]);
  const [days, setDays] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    refresh();
  }, []);

  async function refresh() {
    setLoading(true);
    try {
      const rows = await fetchReadings();
      setReadings(rows);
    } finally {
      setLoading(false);
    }
  }

  async function seedDemo() {
    setLoading(true);
    try {
      await Promise.all(DEMO_FRAMES.map(frame => postTelemetry({ source: 'demo', frame })));
      await refresh();
    } finally {
      setLoading(false);
    }
  }

  const kpis = [
    {
      title: 'Waste generated daily',
      value: '90t',
      sub: 'Baseline estimate',
      tag: 'Estimate',
      tagVariant: 'ok',
      meterValue: 90,
      meterColor: 'var(--green)',
      icon: { bg: '#dff0e3', color: 'var(--green)', svg: <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg> },
    },
    {
      title: 'Current collection coverage',
      value: '70%',
      sub: 'City-wide',
      tag: 'Target 90%',
      tagVariant: 'warn',
      meterValue: 70,
      meterColor: 'var(--o)',
      icon: { bg: '#fde9d7', color: '#c06a1c', svg: <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg> },
    },
    {
      title: 'Plastic leakage daily',
      value: '500–1k',
      sub: 'Estimated range',
      tag: 'High',
      tagVariant: 'bad',
      meterValue: 60,
      meterColor: 'var(--r)',
      icon: { bg: '#fbdcdc', color: '#b03030', svg: <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg> },
    },
    {
      title: 'Pilot coverage',
      value: '2',
      sub: 'Active pilots',
      tag: 'On track',
      tagVariant: 'ok',
      meterValue: 40,
      meterColor: 'var(--green)',
      icon: { bg: '#e3e7fa', color: '#4a56c0', svg: <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg> },
    },
  ];

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Fort Portal waste baseline</h1>
          <p className="sub">Monitoring overview — fill, distance, gas and alerts calculated live from readings</p>
        </div>
        <div className="head-actions">
          <div className="range-toggle">
            {['Today', '7 days', '30 days'].map((label, idx) => (
              <button key={label} className={days === idx ? 'on' : ''} onClick={() => setDays(idx)}>
                {label}
              </button>
            ))}
          </div>
          <button id="demo" onClick={seedDemo} disabled={loading}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
            Demo readings
          </button>
        </div>
      </div>

      <div className="banner">
        <span className="pill">Proposal baseline</span>
        <p>Indicators below are calculated from recorded readings. Frames come from the Proteus simulator (source "serial") and demo tests — physical GPS/ultrasonic sensors will be deployed on real bins later.</p>
      </div>

      <div className="kpis">
        {kpis.map(k => <KPICard key={k.title} {...k} />)}
      </div>

      <div className="content-grid">
        <MapCard readings={readings} urgentOnly={false} onToggleUrgent={() => {}} />
        <RouteCard readings={readings} />
      </div>
    </div>
  );
}
