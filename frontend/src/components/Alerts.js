import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const SEV_ICONS = { critical: '🔴', high: '🟠', medium: '🟡', low: '🔵' };
const ATTACK_ICONS = { SQL_INJECTION: '💉', XSS: '📜', PATH_TRAVERSAL: '📂', none: '✅' };

export default function Alerts({ socket }) {
  const [alerts, setAlerts] = useState([]);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');

  const fetchAlerts = async () => {
    try {
      const res = await axios.get(`${API}/alerts?limit=200`);
      setAlerts(res.data);
    } catch (e) {}
  };

  useEffect(() => {
    fetchAlerts();
    const iv = setInterval(fetchAlerts, 5000);
    return () => clearInterval(iv);
  }, []);

  useEffect(() => {
    if (!socket) return;
    const h = (alert) => setAlerts(prev => [alert, ...prev]);
    socket.on('new_alert', h);
    return () => socket.off('new_alert', h);
  }, [socket]);

  const filtered = alerts.filter(a => {
    const matchSev = filter === 'all' || a.severity === filter;
    const matchSearch = !search || a.sourceIP?.includes(search) || a.targetURL?.includes(search) || a.attackType?.toLowerCase().includes(search.toLowerCase());
    return matchSev && matchSearch;
  });

  const counts = {
    all: alerts.length,
    critical: alerts.filter(a => a.severity === 'critical').length,
    high: alerts.filter(a => a.severity === 'high').length,
    medium: alerts.filter(a => a.severity === 'medium').length,
    low: alerts.filter(a => a.severity === 'low').length,
  };

  return (
    <div>
      <div className="page-header">
        <div className="page-title">INCIDENT LOG</div>
        <div className="page-subtitle">All detected security events · auto-refreshes every 5 seconds</div>
      </div>

      {/* Summary Row */}
      <div className="grid grid-4" style={{ marginBottom: 20 }}>
        {['all', 'critical', 'high', 'medium'].map(sev => {
          const colors = { all: '#00d4ff', critical: '#ff3366', high: '#ffaa00', medium: '#ffff00' };
          const color = colors[sev];
          return (
            <div key={sev} className="glass-card metric-card" onClick={() => setFilter(sev)}
              style={{ cursor: 'pointer', borderColor: filter === sev ? color : '', boxShadow: filter === sev ? `0 0 20px ${color}22` : '' }}>
              <div className="glow-corner" style={{ background: color, opacity: filter === sev ? 0.4 : 0.15 }} />
              <div className="metric-label">{sev.toUpperCase()}</div>
              <div className="metric-value" style={{ color }}>{counts[sev]}</div>
              <div className="metric-sub">incidents {sev === 'all' ? 'total' : `severity`}</div>
            </div>
          );
        })}
      </div>

      {/* Alerts Table */}
      <div className="glass-card">
        {/* Search Bar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <div className="card-title" style={{ marginBottom: 0 }}>SECURITY EVENTS</div>
          <div style={{ position: 'relative' }}>
            <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#7a9bb5', fontSize: '0.85rem' }}>🔍</span>
            <input
              type="text"
              placeholder="Search IP, URL, attack type..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid rgba(0,255,135,0.15)',
                borderRadius: 8,
                padding: '8px 14px 8px 34px',
                color: '#e8f4fd',
                fontSize: '0.82rem',
                outline: 'none',
                width: 260,
                fontFamily: 'Inter',
              }}
            />
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table className="traffic-table">
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Severity</th>
                <th>Attack Type</th>
                <th>Source IP</th>
                <th>Target URL</th>
                <th>Details</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '60px 0', color: 'rgba(0,255,135,0.4)' }}>
                    <div style={{ fontSize: '2rem', marginBottom: 12 }}>🛡️</div>
                    <div>No incidents found</div>
                  </td>
                </tr>
              )}
              {filtered.map((a, i) => (
                <tr key={a._id || i}>
                  <td style={{ color: '#7a9bb5', fontSize: '0.75rem', whiteSpace: 'nowrap' }}>
                    {new Date(a.timestamp).toLocaleString()}
                  </td>
                  <td>
                    <span className={`sev-chip ${`sev-${a.severity}`}`}>
                      {SEV_ICONS[a.severity]} {a.severity?.toUpperCase()}
                    </span>
                  </td>
                  <td>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.82rem' }}>
                      {ATTACK_ICONS[a.attackType] || '⚠'}
                      <span style={{ color: '#e8f4fd' }}>{(a.attackType || 'UNKNOWN').replace('_', ' ')}</span>
                    </span>
                  </td>
                  <td><span className="ip-text">{a.sourceIP}</span></td>
                  <td><span className="url-text">{a.targetURL}</span></td>
                  <td style={{ color: '#7a9bb5', fontSize: '0.75rem', maxWidth: 240 }}>
                    <span style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {a.details}
                    </span>
                  </td>
                  <td>
                    <span className={`status-badge ${a.resolved ? 'status-safe' : 'status-blocked'}`}>
                      {a.resolved ? 'RESOLVED' : 'ACTIVE'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
