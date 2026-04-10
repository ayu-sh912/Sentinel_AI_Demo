import React, { useState, useEffect } from 'react';
import {
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Area, AreaChart
} from 'recharts';
import axios from 'axios';
import SecurityGlobe from './SecurityGlobe';

const API = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const getRiskColor = (s) => {
  if (s > 75) return '#ff3366';
  if (s > 50) return '#ffaa00';
  if (s > 25) return '#ffff00';
  return '#00ff87';
};
const getMethodClass = (m) => ({ GET: 'method-get', POST: 'method-post', DELETE: 'method-del' }[m] || 'method-get');
const SEV_ICONS = { critical: '🔴', high: '🟠', medium: '🟡', low: '🔵' };

function MetricCard({ label, value, color, subtext, percent }) {
  return (
    <div className="glass-card metric-card">
      <div className="glow-corner" style={{ background: color }} />
      <div className="metric-label">{label}</div>
      <div className="metric-value" style={{ color }}>{value}</div>
      {subtext && <div className="metric-sub">{subtext}</div>}
      <div className="metric-bar">
        <div className="metric-bar-fill" style={{ width: `${Math.min(percent || 0, 100)}%`, background: `linear-gradient(90deg, ${color}88, ${color})` }} />
      </div>
    </div>
  );
}

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div style={{ background: '#0d1627', border: '1px solid rgba(0,255,135,0.2)', borderRadius: 8, padding: '10px 14px' }}>
        <p style={{ color: '#7a9bb5', fontSize: '0.75rem', marginBottom: 4 }}>{label}</p>
        <p style={{ color: '#00ff87', fontFamily: 'Orbitron', fontSize: '0.9rem', fontWeight: 700 }}>
          {payload[0].value} <span style={{ fontSize: '0.7rem', opacity: 0.7 }}>risk</span>
        </p>
      </div>
    );
  }
  return null;
};

export default function Dashboard({ socket }) {
  const [metrics, setMetrics] = useState({ totalRequests: 0, maliciousRequests: 0, blockedRequests: 0, detectionRate: 0 });
  const [requests, setRequests] = useState([]);
  const [liveAlerts, setLiveAlerts] = useState([]);
  const [riskTrend, setRiskTrend] = useState([]);
  const [avgRisk, setAvgRisk] = useState(0);

  const fetchAll = async () => {
    try {
      const [mRes, rRes, aRes] = await Promise.all([
        axios.get(`${API}/metrics`),
        axios.get(`${API}/requests?limit=20`),
        axios.get(`${API}/alerts?limit=5`),
      ]);
      setMetrics(mRes.data);
      setRequests(rRes.data);
      setLiveAlerts(aRes.data);
      const trend = [...rRes.data].reverse().map((r, i) => ({ t: i, score: r.riskScore || 0 }));
      setRiskTrend(trend);
      const avg = trend.reduce((a, c) => a + c.score, 0) / (trend.length || 1);
      setAvgRisk(avg);
    } catch (e) { /* fail silently */ }
  };

  useEffect(() => {
    fetchAll();
    const iv = setInterval(fetchAll, 5000);
    return () => clearInterval(iv);
  }, []);

  useEffect(() => {
    if (!socket) return;
    const handleReq = (req) => {
      setRequests(prev => [req, ...prev].slice(0, 20));
      setRiskTrend(prev => {
        const updated = [...prev, { t: prev.length, score: req.riskScore || 0 }].slice(-20);
        const avg = updated.reduce((a, c) => a + c.score, 0) / updated.length;
        setAvgRisk(avg);
        return updated;
      });
    };
    const handleAlert = (alert) => {
      setLiveAlerts(prev => [alert, ...prev].slice(0, 5));
    };
    socket.on('new_request', handleReq);
    socket.on('new_alert', handleAlert);
    return () => { socket.off('new_request', handleReq); socket.off('new_alert', handleAlert); };
  }, [socket]);

  return (
    <div>
      <div className="page-header">
        <div className="page-title">THREAT COMMAND CENTER</div>
        <div className="page-subtitle">Real-time hybrid AI intrusion detection · hybrid rule + ML engine · Socket.io live</div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-4" style={{ marginBottom: 20 }}>
        <MetricCard
          label="Total Requests"
          value={metrics.totalRequests.toLocaleString()}
          color="#00d4ff"
          subtext="All intercepted traffic"
          percent={(metrics.totalRequests / (metrics.totalRequests + 100)) * 100}
        />
        <MetricCard
          label="Malicious Detected"
          value={metrics.maliciousRequests}
          color="#ffaa00"
          subtext="Attack payloads identified"
          percent={(metrics.maliciousRequests / (metrics.totalRequests || 1)) * 100}
        />
        <MetricCard
          label="Requests Blocked"
          value={metrics.blockedRequests}
          color="#ff3366"
          subtext="High-risk score > 50"
          percent={(metrics.blockedRequests / (metrics.totalRequests || 1)) * 100}
        />
        <MetricCard
          label="Detection Rate"
          value={`${metrics.detectionRate}%`}
          color="#00ff87"
          subtext="Accuracy of detection engine"
          percent={parseFloat(metrics.detectionRate)}
        />
      </div>

      {/* Globe + Chart Row */}
      <div className="grid grid-12" style={{ marginBottom: 20 }}>
        {/* 3D Globe */}
        <div className="glass-card col-4" style={{ padding: '20px 20px 0' }}>
          <div className="card-title">THREAT SPHERE</div>
          <div className="globe-container">
            <SecurityGlobe globalRisk={avgRisk} />
          </div>
          <div className="globe-overlay" style={{ padding: '12px 0 16px', justifyContent: 'space-around' }}>
            <div className="globe-stat">
              <div className="globe-stat-value" style={{ color: getRiskColor(avgRisk) }}>{avgRisk.toFixed(0)}</div>
              <div className="globe-stat-label">AVG RISK</div>
            </div>
            <div className="globe-stat">
              <div className="globe-stat-value" style={{ color: '#00d4ff' }}>{metrics.totalRequests}</div>
              <div className="globe-stat-label">REQUESTS</div>
            </div>
            <div className="globe-stat">
              <div className="globe-stat-value" style={{ color: '#ff3366' }}>{metrics.blockedRequests}</div>
              <div className="globe-stat-label">BLOCKED</div>
            </div>
          </div>
        </div>

        {/* Risk Trend Chart */}
        <div className="glass-card col-8">
          <div className="card-title">RISK SCORE TIMELINE</div>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={riskTrend} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="riskGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#00ff87" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#00ff87" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
              <XAxis dataKey="t" hide />
              <YAxis domain={[0, 100]} stroke="rgba(255,255,255,0.15)" tick={{ fill: '#7a9bb5', fontSize: 11 }} />
              <Tooltip content={<CustomTooltip />} />
              <Area
                type="monotone" dataKey="score"
                stroke="#00ff87" strokeWidth={2}
                fill="url(#riskGrad)"
                dot={false}
                activeDot={{ r: 6, fill: '#00ff87', stroke: '#0d1627', strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Live Alerts + Traffic Table Row */}
      <div className="grid grid-12">
        {/* Live Alert Feed */}
        <div className="glass-card col-4">
          <div className="card-title">LIVE INCIDENT FEED</div>
          <div className="alert-feed">
            {liveAlerts.length === 0 && (
              <div style={{ textAlign: 'center', color: 'rgba(0,255,135,0.4)', padding: '40px 0', fontSize: '0.85rem' }}>
                <div style={{ fontSize: '2rem', marginBottom: 8 }}>✅</div>
                System Secure — No alerts
              </div>
            )}
            {liveAlerts.map((a, i) => (
              <div className="alert-item" key={a._id || i}>
                <div className={`alert-icon alert-${a.severity}`}>
                  {SEV_ICONS[a.severity] || '⚠'}
                </div>
                <div className="alert-body">
                  <div className="alert-type" style={{ color: a.severity === 'critical' ? '#ff3366' : a.severity === 'high' ? '#ffaa00' : '#ffff00' }}>
                    {(a.attackType || 'UNKNOWN').replace('_', ' ')}
                  </div>
                  <div className="alert-meta">{a.sourceIP} → {a.targetURL}</div>
                </div>
                <div className="alert-time">{new Date(a.timestamp).toLocaleTimeString()}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Traffic Table */}
        <div className="glass-card col-8">
          <div className="card-title">LIVE TRAFFIC ANALYSIS</div>
          <div style={{ overflowX: 'auto' }}>
            <table className="traffic-table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>IP Address</th>
                  <th>Method</th>
                  <th>URL</th>
                  <th>Risk Score</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {requests.length === 0 && (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', padding: '40px', color: 'rgba(122,155,181,0.5)' }}>
                      Waiting for traffic...
                    </td>
                  </tr>
                )}
                {requests.map((r, i) => (
                  <tr key={r._id || i}>
                    <td style={{ color: '#7a9bb5', fontSize: '0.75rem', whiteSpace: 'nowrap' }}>
                      {new Date(r.timestamp).toLocaleTimeString()}
                    </td>
                    <td><span className="ip-text">{r.ip}</span></td>
                    <td>
                      <span className={`method-badge ${getMethodClass(r.method)}`}>{r.method}</span>
                    </td>
                    <td><span className="url-text">{r.url}</span></td>
                    <td>
                      <div className="risk-bar-wrap">
                        <div className="risk-bar-track">
                          <div className="risk-bar-fill" style={{ width: `${r.riskScore}%`, background: getRiskColor(r.riskScore), boxShadow: `0 0 6px ${getRiskColor(r.riskScore)}` }} />
                        </div>
                        <span className="risk-score-text" style={{ color: getRiskColor(r.riskScore) }}>{Math.round(r.riskScore)}</span>
                      </div>
                    </td>
                    <td>
                      {r.blocked
                        ? <span className="status-badge status-blocked">BLOCKED</span>
                        : r.isMalicious
                          ? <span className="status-badge status-flagged">FLAGGED</span>
                          : <span className="status-badge status-safe">SAFE</span>
                      }
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
