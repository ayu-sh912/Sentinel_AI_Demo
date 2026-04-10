import React, { useState } from 'react';
import axios from 'axios';

const API = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const PAYLOADS = [
  {
    category: 'SAFE',
    color: '#00ff87',
    icon: '✅',
    attacks: [
      { label: 'Health Check', url: `${API}/health`, method: 'GET' },
      { label: 'Normal GET Request', url: `${API}/test?page=home`, method: 'GET' },
      { label: 'Search Query', url: `${API}/test?search=laptops&page=1`, method: 'GET' },
      { label: 'Login (normal)', url: `${API}/test?user=admin&id=42`, method: 'GET' },
    ]
  },
  {
    category: 'SQL INJECTION',
    color: '#ff3366',
    icon: '💉',
    attacks: [
      { label: "Classic OR 1=1", url: `${API}/test?username=' OR '1'='1`, method: 'GET' },
      { label: "UNION SELECT", url: `${API}/test?id=1 UNION SELECT * FROM users--`, method: 'GET' },
      { label: "DROP TABLE", url: `${API}/test?q=1; DROP TABLE users--`, method: 'GET' },
      { label: "Time-Based Blind", url: `${API}/test?id=1 AND SLEEP(5)--`, method: 'GET' },
    ]
  },
  {
    category: 'XSS',
    color: '#ffaa00',
    icon: '📜',
    attacks: [
      { label: 'Script Tag', url: `${API}/test?name=<script>alert('XSS')</script>`, method: 'GET' },
      { label: 'Img onerror', url: `${API}/test?msg=<img onerror=alert(1) src=x>`, method: 'GET' },
      // eslint-disable-next-line
      // eslint-disable-next-line no-script-url
      { label: 'Javascript: URI', url: `${API}/test?url=javascript:alert(document.cookie)`, method: 'GET' },
      { label: 'SVG Payload', url: `${API}/test?data=<svg onload=alert(1)></svg>`, method: 'GET' },
    ]
  },
  {
    category: 'PATH TRAVERSAL',
    color: '#00d4ff',
    icon: '📂',
    attacks: [
      { label: '/etc/passwd', url: `${API}/test?file=../../../../etc/passwd`, method: 'GET' },
      { label: 'Windows win.ini', url: `${API}/test?path=..\\..\\windows\\win.ini`, method: 'GET' },
      { label: 'Encoded Traversal', url: `${API}/test?file=%2e%2e%2f%2e%2e%2fetc%2fpasswd`, method: 'GET' },
      { label: '/bin/sh access', url: `${API}/test?cmd=../../bin/sh`, method: 'GET' },
    ]
  },
];

export default function AttackTester() {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(null);

  const fireAttack = async (attack, categoryColor) => {
    const id = `${attack.label}-${Date.now()}`;
    setLoading(id);
    const start = Date.now();

    try {
      const res = await axios.get(attack.url, { timeout: 5000 });
      const latency = Date.now() - start;
      setResults(prev => [{
        id,
        label: attack.label,
        url: attack.url,
        status: res.status,
        statusText: 'PASSED',
        color: '#00ff87',
        latency,
        time: new Date().toLocaleTimeString()
      }, ...prev].slice(0, 20));
    } catch (err) {
      const latency = Date.now() - start;
      const is403 = err.response?.status === 403;
      setResults(prev => [{
        id,
        label: attack.label,
        url: attack.url,
        status: err.response?.status || 'ERR',
        statusText: is403 ? 'BLOCKED' : 'ERROR',
        color: is403 ? '#ff3366' : '#ffaa00',
        latency,
        time: new Date().toLocaleTimeString()
      }, ...prev].slice(0, 20));
    } finally {
      setLoading(null);
    }
  };

  const fireAll = async () => {
    for (const cat of PAYLOADS) {
      for (const atk of cat.attacks) {
        await fireAttack(atk, cat.color);
        await new Promise(r => setTimeout(r, 300));
      }
    }
  };

  return (
    <div>
      <div className="page-header">
        <div className="page-title">ATTACK SIMULATOR</div>
        <div className="page-subtitle">Fire test payloads and watch the WAF respond in real-time</div>
      </div>

      {/* Fire All Button */}
      <div style={{ marginBottom: 24, display: 'flex', gap: 12 }}>
        <button
          onClick={fireAll}
          style={{
            background: 'linear-gradient(135deg, #ff336644, #ff3366)',
            border: '1px solid #ff3366',
            color: '#fff',
            padding: '12px 28px',
            borderRadius: 10,
            cursor: 'pointer',
            fontFamily: 'Orbitron, monospace',
            fontSize: '0.8rem',
            fontWeight: 700,
            letterSpacing: '1px',
            boxShadow: '0 0 20px rgba(255,51,102,0.3)',
            transition: 'all 0.3s',
          }}
        >
          🚀 FIRE ALL ATTACKS
        </button>
        <button
          onClick={() => setResults([])}
          style={{
            background: 'transparent',
            border: '1px solid rgba(122,155,181,0.3)',
            color: '#7a9bb5',
            padding: '12px 24px',
            borderRadius: 10,
            cursor: 'pointer',
            fontFamily: 'Inter',
            fontSize: '0.82rem',
          }}
        >
          Clear Results
        </button>
      </div>

      <div className="grid grid-2" style={{ marginBottom: 24 }}>
        {PAYLOADS.map((cat) => (
          <div key={cat.category} className="glass-card" style={{ borderColor: `${cat.color}22` }}>
            <div className="card-title" style={{ color: cat.color, marginBottom: 16 }}>
              {cat.icon} {cat.category}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {cat.attacks.map((atk) => {
                const id = `${atk.label}-`;
                return (
                  <button
                    key={atk.label}
                    onClick={() => fireAttack(atk, cat.color)}
                    disabled={loading !== null}
                    style={{
                      background: loading?.startsWith(id) ? `${cat.color}22` : 'rgba(255,255,255,0.02)',
                      border: `1px solid ${cat.color}33`,
                      borderRadius: 8,
                      padding: '12px 16px',
                      cursor: 'pointer',
                      color: '#e8f4fd',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      transition: 'all 0.2s',
                      fontFamily: 'Inter',
                      fontSize: '0.82rem',
                      textAlign: 'left',
                    }}
                    onMouseEnter={e => { e.currentTarget.style.background = `${cat.color}15`; e.currentTarget.style.borderColor = `${cat.color}66`; }}
                    onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.02)'; e.currentTarget.style.borderColor = `${cat.color}33`; }}
                  >
                    <span>{atk.label}</span>
                    <span style={{
                      fontSize: '0.65rem',
                      padding: '2px 8px',
                      borderRadius: 4,
                      background: `${cat.color}22`,
                      color: cat.color,
                      fontFamily: 'monospace',
                      letterSpacing: '1px'
                    }}>FIRE →</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Results Log */}
      {results.length > 0 && (
        <div className="glass-card">
          <div className="card-title">RESPONSE LOG</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {results.map((r) => (
              <div key={r.id} style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                padding: '10px 14px',
                borderRadius: 8,
                background: 'rgba(255,255,255,0.02)',
                border: `1px solid ${r.color}33`,
                fontFamily: 'Inter',
                fontSize: '0.8rem',
                animation: 'slideIn 0.3s ease',
              }}>
                <span style={{
                  padding: '3px 10px',
                  border: `1px solid ${r.color}55`,
                  borderRadius: 20,
                  color: r.color,
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  letterSpacing: '1px',
                  minWidth: 70,
                  textAlign: 'center',
                }}>{r.statusText}</span>
                <span style={{ color: '#e8f4fd', fontWeight: 500, minWidth: 140 }}>{r.label}</span>
                <span style={{ color: '#7a9bb5', flex: 1, fontFamily: 'Courier New', fontSize: '0.72rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.url}</span>
                <span style={{ color: r.color, fontFamily: 'Orbitron', fontSize: '0.7rem', minWidth: 50, textAlign: 'right' }}>{r.status}</span>
                <span style={{ color: '#7a9bb5', fontSize: '0.7rem', minWidth: 50, textAlign: 'right' }}>{r.latency}ms</span>
                <span style={{ color: '#7a9bb5', fontSize: '0.7rem', minWidth: 70, textAlign: 'right' }}>{r.time}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
