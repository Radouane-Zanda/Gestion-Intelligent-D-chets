import { useState, useEffect } from 'react';

export async function fetchReadings() {
  const res = await fetch('/api/readings');
  if (!res.ok) throw new Error('Failed to fetch readings');
  return res.json();
}

export async function postTelemetry({ source, frame }) {
  const res = await fetch('/api/telemetry', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ source, frame }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Failed to post telemetry');
  }
  return res.json();
}

export const DEMO_FRAMES = [
  'BIN_ID=2;DIST=96;FILL=54;GAS=512;ODOR=0;GPS=1;LAT=33.2355;LON=-8.5060;',
  'BIN_ID=3;DIST=62;FILL=71;GAS=640;ODOR=0;GPS=1;LAT=33.2280;LON=-8.4950;',
  'BIN_ID=4;DIST=41;FILL=83;GAS=760;ODOR=1;GPS=1;LAT=33.2365;LON=-8.4975;',
  'BIN_ID=5;DIST=27;FILL=91;GAS=930;ODOR=1;GPS=1;LAT=33.2260;LON=-8.5090;',
];
