'use client';

import { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

export default function Home() {
  const [data, setData] = useState<any>(null);
  const [status, setStatus] = useState('Connecting…');
  const [history, setHistory] = useState<any[]>([]);

  useEffect(() => {
    async function fetchTelemetry() {
      try {
        const res = await fetch('http://localhost:3000/telemetry/P-07');
        if (res.ok) {
          const json = await res.json();
          setData(json);
          setStatus('🟢 Live');

          // append this reading to the rolling history (last 20 points)
          const point = {
            time: new Date().toLocaleTimeString(),
            flow: Number(json.flow),      // Redis gives strings — convert for the chart
          };
          setHistory(prev => [...prev, point].slice(-20));
        } else {
          setData(null);
          setStatus('🟡 Pump idle (no recent data)');
        }
      } catch {
        setStatus('🔴 Backend unreachable');
      }
    }

    fetchTelemetry();
    const id = setInterval(fetchTelemetry, 2000);
    return () => clearInterval(id);
  }, []);

  return (
    <main style={{ padding: '2rem', fontFamily: 'sans-serif' }}>
    <h1>FuelGuard Dashboard</h1>
    <h2>Pump P-07 — <span>{status}</span></h2>

    {data ? (
      <>
      <p>Flow: {data.flow} L/min &nbsp;|&nbsp; Tank level: {data.level}%</p>
      <p style={{ color: '#888', fontSize: '0.85rem' }}>Updated: {data.updatedAt}</p>
      </>
    ) : (
      <p>Waiting for pump data…</p>
    )}

    <div style={{ width: '100%', maxWidth: 700, height: 320, marginTop: '1.5rem' }}>
    <ResponsiveContainer>
    <LineChart data={history}>
    <XAxis dataKey="time" tick={{ fontSize: 11 }} />
    <YAxis domain={[0, 20]} label={{ value: 'L/min', angle: -90, position: 'insideLeft' }} />
    <Tooltip />
    <Line
    type="monotone"
    dataKey="flow"
    stroke="#2563eb"
    strokeWidth={2}
    dot={false}
    isAnimationActive={false}
    />
    </LineChart>
    </ResponsiveContainer>
    </div>
    </main>
  );
}
