import React, { useState, useEffect } from 'react';
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts';
import axios from 'axios';

const API = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
const COLORS = ['#ff3366', '#ffaa00', '#00d4ff', '#00ff87', '#bf00ff'];

const CustomPieLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent, name }) => {
  const RADIAN = Math.PI / 180;
  const r = innerRadius + (outerRadius - innerRadius) * 0.5;
  const x = cx + r * Math.cos(-midAngle * RADIAN);
  const y = cy + r * Math.sin(-midAngle * RADIAN);
  return percent > 0.05 ? (
    <text x={x} y={y} fill="white" textAnchor="middle" dominantBaseline="central" fontSize="11">
      {`${(percent * 100).toFixed(0)}%`}
    </text>
  ) : null;
};

const CustomTooltip = ({ active, payload }) => {
  if (active && payload?.length) {
    return (
      <div style={{ background: '#0d1627', border: '1px solid rgba(0,255,135,0.2)', borderRadius: 8, padding: '10px 14px', fontSize: '0.82rem' }}>
        <p style={{ color: payload[0].payload.fill || '#00ff87', fontWeight: 700 }}>{payload[0].name}</p>
        <p style={{ color: '#e8f4fd' }}>{payload[0].value} attacks</p>
      </div>
    );
  }
  return null;
};

const HOURLY_MOCK = [
  { hour: '08:00', SQLi: 3, XSS: 2, PATH: 0 },
  { hour: '09:00', SQLi: 8, XSS: 4, PATH: 1 },
  { hour: '10:00', SQLi: 22, XSS: 11, PATH: 4 },
  { hour: '11:00', SQLi: 15, XSS: 7, PATH: 2 },
  { hour: '12:00', SQLi: 35, XSS: 18, PATH: 8 },
  { hour: '13:00', SQLi: 12, XSS: 5, PATH: 3 },
  { hour: '14:00', SQLi: 6, XSS: 3, PATH: 1 },
];

export default function Metrics() {
  const [metrics, setMetrics] = useState({ totalRequests: 0, maliciousRequests: 0, blockedRequests: 0, detectionRate: 0, attackDistribution: [] });

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await axios.get(`${API}/metrics`);
        setMetrics(res.data);
      } catch (e) {}
    };
    fetch();
    const iv = setInterval(fetch, 5000);
    return () => clearInterval(iv);
  }, []);

  const pieData = (metrics.attackDistribution || []).map(d => ({
    name: (d._id || 'Unknown').replace('_', ' '),
    value: d.count
  }));

  const statsCards = [
    { label: 'Total Intercepted', value: metrics.totalRequests, color: '#00d4ff' },
    { label: 'Malicious Payloads', value: metrics.maliciousRequests, color: '#ffaa00' },
    { label: 'Hard Blocked', value: metrics.blockedRequests, color: '#ff3366' },
    { label: 'Detection Accuracy', value: `${metrics.detectionRate}%`, color: '#00ff87' },
  ];

  return (
    <div>
      <div className="page-header">
        <div className="page-title">DEFENSE ANALYTICS</div>
        <div className="page-subtitle">Attack pattern breakdown · detection performance metrics</div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-4" style={{ marginBottom: 20 }}>
        {statsCards.map((s, i) => (
          <div key={i} className="glass-card" style={{ textAlign: 'center', padding: '28px 20px' }}>
            <div style={{ fontFamily: 'Orbitron', fontSize: '2.2rem', fontWeight: 900, color: s.color, textShadow: `0 0 20px ${s.color}66`, marginBottom: 8 }}>
              {s.value}
            </div>
            <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '2px', color: '#7a9bb5' }}>
              {s.label}
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-2">
        {/* Pie Chart */}
        <div className="glass-card">
          <div className="card-title">ATTACK VECTOR BREAKDOWN</div>
          {pieData.length === 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: 300, color: 'rgba(0,255,135,0.4)' }}>
              <div style={{ fontSize: '2.5rem', marginBottom: 12 }}>🛡️</div>
              <div style={{ fontSize: '0.85rem' }}>No attack data yet — send some test requests!</div>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={320}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%" cy="50%"
                  outerRadius={120} innerRadius={55}
                  paddingAngle={4}
                  dataKey="value"
                  labelLine={false}
                  label={CustomPieLabel}
                >
                  {pieData.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]}
                      stroke={COLORS[i % COLORS.length]}
                      strokeWidth={0}
                      style={{ filter: `drop-shadow(0 0 8px ${COLORS[i % COLORS.length]}88)` }}
                    />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
                <Legend
                  formatter={(value) => <span style={{ color: '#a0b4c8', fontSize: '0.8rem' }}>{value}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Bar Chart */}
        <div className="glass-card">
          <div className="card-title">ATTACKS BY HOUR (SAMPLE)</div>
          <ResponsiveContainer width="100%" height={320}>
            <BarChart data={HOURLY_MOCK} margin={{ top: 5, right: 20, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
              <XAxis dataKey="hour" stroke="rgba(255,255,255,0.15)" tick={{ fill: '#7a9bb5', fontSize: 11 }} />
              <YAxis stroke="rgba(255,255,255,0.15)" tick={{ fill: '#7a9bb5', fontSize: 11 }} />
              <Tooltip
                contentStyle={{ background: '#0d1627', border: '1px solid rgba(0,255,135,0.2)', borderRadius: 8, fontSize: '0.8rem' }}
                labelStyle={{ color: '#7a9bb5' }}
              />
              <Legend formatter={(v) => <span style={{ color: '#a0b4c8', fontSize: '0.8rem' }}>{v}</span>} />
              <Bar dataKey="SQLi" stackId="a" fill="#ff3366" name="SQL Injection" radius={[0,0,0,0]} />
              <Bar dataKey="XSS" stackId="a" fill="#ffaa00" name="XSS" />
              <Bar dataKey="PATH" stackId="a" fill="#00d4ff" name="Path Traversal" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
