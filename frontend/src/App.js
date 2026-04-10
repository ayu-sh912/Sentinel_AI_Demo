import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation, useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import ParticleBackground from './components/ParticleBackground';
import Dashboard from './components/Dashboard';
import Alerts from './components/Alerts';
import Metrics from './components/Metrics';
import AttackTester from './components/AttackTester';
import NotificationSystem from './components/NotificationSystem';
import Login from './components/Login';
import './index.css';

const SOCKET_URL = process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000';

const NAV_ITEMS = [
  { path: '/', label: 'Dashboard', icon: '⬡' },
  { path: '/alerts', label: 'Alerts', icon: '⚠' },
  { path: '/metrics', label: 'Metrics', icon: '◈' },
  { path: '/tester', label: 'Attack Tester', icon: '⚡' },
];

function NavBar({ socket, user, onLogout }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!socket) return;
    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));
    if (socket.connected) setConnected(true);
  }, [socket]);

  return (
    <nav className="navbar">
      <div className="navbar-brand" onClick={() => navigate('/')}>
        <svg className="navbar-logo" viewBox="0 0 40 40" fill="none">
          <polygon points="20,2 37,11 37,29 20,38 3,29 3,11" fill="none" stroke="#00ff87" strokeWidth="1.5"/>
          <polygon points="20,7 32,14 32,26 20,33 8,26 8,14" fill="none" stroke="#00ff87" strokeWidth="0.7" opacity="0.4"/>
          <path d="M14 20 L18 24 L26 16" stroke="#00ff87" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
          <circle cx="20" cy="20" r="2" fill="#00ff87" opacity="0.8"/>
        </svg>
        <span className="brand-name">SENTINEL<span style={{ color: '#00d4ff' }}>AI</span></span>
        <span className="brand-badge">WAF</span>
      </div>

      <ul className="navbar-nav">
        {NAV_ITEMS.map(item => (
          <li key={item.path}>
            <button
              className={`nav-btn ${location.pathname === item.path ? 'active' : ''}`}
              onClick={() => navigate(item.path)}
            >
              <span>{item.icon}</span>
              {item.label}
            </button>
          </li>
        ))}
      </ul>

      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        {/* Status */}
        <div className="navbar-status">
          <span className="status-dot" style={{ background: connected ? '#00ff87' : '#ff3366', boxShadow: `0 0 8px ${connected ? '#00ff87' : '#ff3366'}` }} />
          <span style={{ fontSize: '0.75rem', letterSpacing: '1px' }}>{connected ? 'LIVE' : 'OFFLINE'}</span>
        </div>

        {/* User Badge + Logout */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            background: 'rgba(0,255,135,0.08)',
            border: '1px solid rgba(0,255,135,0.2)',
            borderRadius: 8,
            padding: '6px 12px',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
          }}>
            <span style={{ fontSize: '0.75rem' }}>👤</span>
            <div>
              <div style={{ fontSize: '0.72rem', color: '#00ff87', fontFamily: 'Orbitron', fontWeight: 700 }}>{user?.user?.toUpperCase()}</div>
              <div style={{ fontSize: '0.62rem', color: '#7a9bb5' }}>{user?.role}</div>
            </div>
          </div>
          <button
            onClick={onLogout}
            style={{
              background: 'rgba(255,51,102,0.08)',
              border: '1px solid rgba(255,51,102,0.25)',
              borderRadius: 8,
              padding: '8px 12px',
              color: '#ff3366',
              cursor: 'pointer',
              fontSize: '0.75rem',
              fontFamily: 'Inter',
              transition: 'all 0.3s',
            }}
            onMouseEnter={e => { e.target.style.background = 'rgba(255,51,102,0.15)'; }}
            onMouseLeave={e => { e.target.style.background = 'rgba(255,51,102,0.08)'; }}
          >
            ⏻ Logout
          </button>
        </div>
      </div>
    </nav>
  );
}

function App() {
  const [socket, setSocket] = useState(null);
  const [user, setUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);

  // Check localStorage for existing session on mount
  useEffect(() => {
    const stored = localStorage.getItem('sentinel_auth');
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        // Session valid for 24 hours
        if (Date.now() - parsed.ts < 24 * 60 * 60 * 1000) {
          setUser(parsed);
        } else {
          localStorage.removeItem('sentinel_auth');
        }
      } catch {
        localStorage.removeItem('sentinel_auth');
      }
    }
    setAuthChecked(true);
  }, []);

  // Socket connection (only when logged in)
  useEffect(() => {
    if (!user) return;
    const newSocket = io(SOCKET_URL, { transports: ['websocket', 'polling'] });
    setSocket(newSocket);
    return () => newSocket.close();
  }, [user]);

  const handleLogin = (userData) => {
    setUser(userData);
  };

  const handleLogout = () => {
    localStorage.removeItem('sentinel_auth');
    setUser(null);
    if (socket) socket.close();
    setSocket(null);
  };

  // Don't render until auth state is checked (prevents flash)
  if (!authChecked) return null;

  // Show login page if not authenticated
  if (!user) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <Router>
      <div className="app-shell">
        <ParticleBackground />
        <NotificationSystem socket={socket} />
        <NavBar socket={socket} user={user} onLogout={handleLogout} />
        <main className="page-content">
          <Routes>
            <Route path="/" element={<Dashboard socket={socket} />} />
            <Route path="/alerts" element={<Alerts socket={socket} />} />
            <Route path="/metrics" element={<Metrics />} />
            <Route path="/tester" element={<AttackTester />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;
