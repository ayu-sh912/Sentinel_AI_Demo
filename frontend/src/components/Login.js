import React, { useState, useEffect, useRef } from 'react';

const DEMO_USERS = [
  { username: 'admin', password: 'sentinel123', role: 'Administrator' },
  { username: 'analyst', password: 'analyze123', role: 'Security Analyst' },
];

function MatrixRain({ canvasRef }) {
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animId;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const chars = '01アイウエオカキクケコサシスセソタチツテトナニヌネノ@#$%&ABCDEF';
    const fontSize = 14;
    let columns = Math.floor(canvas.width / fontSize);
    let drops = Array(columns).fill(0).map(() => Math.random() * -100);

    const draw = () => {
      ctx.fillStyle = 'rgba(6, 11, 20, 0.05)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = 'rgba(0, 255, 135, 0.5)';
      ctx.font = `${fontSize}px monospace`;

      columns = Math.floor(canvas.width / fontSize);
      if (drops.length !== columns) {
        drops = Array(columns).fill(0).map(() => Math.random() * -100);
      }

      for (let i = 0; i < drops.length; i++) {
        const char = chars[Math.floor(Math.random() * chars.length)];
        ctx.fillStyle = drops[i] < 5 ? 'rgba(0,255,135,0.9)' : 'rgba(0,255,135,0.25)';
        ctx.fillText(char, i * fontSize, drops[i] * fontSize);
        if (drops[i] * fontSize > canvas.height && Math.random() > 0.975) drops[i] = 0;
        drops[i]++;
      }
      animId = requestAnimationFrame(draw);
    };
    draw();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, [canvasRef]);

  return null;
}

export default function Login({ onLogin }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [shake, setShake] = useState(false);
  const canvasRef = useRef(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    // Simulate async auth delay
    await new Promise(r => setTimeout(r, 900));

    const user = DEMO_USERS.find(
      u => u.username === username && u.password === password
    );

    if (user) {
      localStorage.setItem('sentinel_auth', JSON.stringify({ user: user.username, role: user.role, ts: Date.now() }));
      onLogin(user);
    } else {
      setError('Invalid credentials. Try admin / sentinel123');
      setShake(true);
      setTimeout(() => setShake(false), 600);
    }
    setLoading(false);
  };

  const fillDemo = () => {
    setUsername('admin');
    setPassword('sentinel123');
    setError('');
  };

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 5000, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#060b14' }}>
      {/* Matrix Rain BG */}
      <canvas ref={canvasRef} style={{ position: 'absolute', inset: 0, zIndex: 0 }} />
      <MatrixRain canvasRef={canvasRef} />

      {/* Radial glow */}
      <div style={{
        position: 'absolute', inset: 0, zIndex: 1,
        background: 'radial-gradient(ellipse 80% 60% at 50% 50%, rgba(0,255,135,0.04) 0%, transparent 70%)',
        pointerEvents: 'none',
      }} />

      {/* Login Card */}
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          width: 420,
          background: 'rgba(10, 14, 23, 0.92)',
          border: '1px solid rgba(0,255,135,0.25)',
          borderRadius: 20,
          padding: '48px 40px',
          backdropFilter: 'blur(30px)',
          boxShadow: '0 0 80px rgba(0,255,135,0.08), 0 32px 64px rgba(0,0,0,0.6)',
          animation: shake ? 'loginShake 0.5s ease' : 'loginFadeIn 0.6s ease',
        }}
      >
        <style>{`
          @keyframes loginFadeIn {
            from { opacity: 0; transform: translateY(20px) scale(0.97); }
            to   { opacity: 1; transform: translateY(0) scale(1); }
          }
          @keyframes loginShake {
            0%,100% { transform: translateX(0); }
            20%,60% { transform: translateX(-8px); }
            40%,80% { transform: translateX(8px); }
          }
          @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
          .login-input { transition: all 0.3s; }
          .login-input:focus { border-color: rgba(0,255,135,0.6) !important; box-shadow: 0 0 0 3px rgba(0,255,135,0.1), 0 0 20px rgba(0,255,135,0.1); outline: none; }
          .login-btn:hover:not(:disabled) { background: linear-gradient(135deg, #00cc70, #00ff87) !important; box-shadow: 0 0 40px rgba(0,255,135,0.4) !important; transform: translateY(-1px); }
          .login-btn:active { transform: translateY(0); }
          .demo-btn:hover { background: rgba(0,212,255,0.12) !important; border-color: rgba(0,212,255,0.4) !important; }
        `}</style>

        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 36 }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 16 }}>
            <svg width="64" height="64" viewBox="0 0 64 64" fill="none">
              <polygon points="32,4 58,18 58,46 32,60 6,46 6,18" fill="none" stroke="#00ff87" strokeWidth="2"/>
              <polygon points="32,12 50,22 50,42 32,52 14,42 14,22" fill="none" stroke="#00ff87" strokeWidth="1" opacity="0.4"/>
              <path d="M22 32 L28 38 L42 24" stroke="#00ff87" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
              <circle cx="32" cy="32" r="3" fill="#00ff87" opacity="0.9"/>
              <circle cx="32" cy="32" r="8" fill="none" stroke="rgba(0,255,135,0.2)" strokeWidth="1"/>
            </svg>
          </div>
          <div style={{ fontFamily: 'Orbitron, monospace', fontSize: '1.6rem', fontWeight: 900, color: '#00ff87', textShadow: '0 0 30px rgba(0,255,135,0.5)', letterSpacing: '3px', marginBottom: 4 }}>
            SENTINEL<span style={{ color: '#00d4ff' }}>AI</span>
          </div>
          <div style={{ fontSize: '0.75rem', color: '#7a9bb5', letterSpacing: '3px', textTransform: 'uppercase' }}>
            WAF Command Center
          </div>
        </div>

        {/* Divider */}
        <div style={{ height: 1, background: 'linear-gradient(90deg, transparent, rgba(0,255,135,0.3), transparent)', marginBottom: 32 }} />

        {/* Form */}
        <form onSubmit={handleSubmit}>
          {/* Username */}
          <div style={{ marginBottom: 16 }}>
            <label style={{ display: 'block', fontSize: '0.72rem', letterSpacing: '2px', color: '#7a9bb5', textTransform: 'uppercase', marginBottom: 8, fontFamily: 'Orbitron, monospace' }}>
              Username
            </label>
            <div style={{ position: 'relative' }}>
              <span style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: '#7a9bb5', fontSize: '1rem' }}>👤</span>
              <input
                type="text"
                className="login-input"
                value={username}
                onChange={e => setUsername(e.target.value)}
                placeholder="Enter username"
                autoFocus
                required
                style={{
                  width: '100%',
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: 10,
                  padding: '14px 14px 14px 42px',
                  color: '#e8f4fd',
                  fontSize: '0.9rem',
                  fontFamily: 'Inter, sans-serif',
                  boxSizing: 'border-box',
                }}
              />
            </div>
          </div>

          {/* Password */}
          <div style={{ marginBottom: 24 }}>
            <label style={{ display: 'block', fontSize: '0.72rem', letterSpacing: '2px', color: '#7a9bb5', textTransform: 'uppercase', marginBottom: 8, fontFamily: 'Orbitron, monospace' }}>
              Password
            </label>
            <div style={{ position: 'relative' }}>
              <span style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: '#7a9bb5', fontSize: '1rem' }}>🔐</span>
              <input
                type={showPass ? 'text' : 'password'}
                className="login-input"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="Enter password"
                required
                style={{
                  width: '100%',
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: 10,
                  padding: '14px 44px 14px 42px',
                  color: '#e8f4fd',
                  fontSize: '0.9rem',
                  fontFamily: 'Inter, sans-serif',
                  boxSizing: 'border-box',
                }}
              />
              <button type="button" onClick={() => setShowPass(p => !p)}
                style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#7a9bb5', fontSize: '1rem', padding: 0 }}>
                {showPass ? '🙈' : '👁️'}
              </button>
            </div>
          </div>

          {/* Error */}
          {error && (
            <div style={{
              background: 'rgba(255,51,102,0.1)', border: '1px solid rgba(255,51,102,0.3)',
              borderRadius: 8, padding: '10px 14px', marginBottom: 16,
              color: '#ff6688', fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: 8
            }}>
              <span>⚠️</span> {error}
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            className="login-btn"
            disabled={loading}
            style={{
              width: '100%',
              background: 'linear-gradient(135deg, #00e07a, #00ff87)',
              border: 'none',
              borderRadius: 10,
              padding: '15px',
              color: '#060b14',
              fontFamily: 'Orbitron, monospace',
              fontSize: '0.82rem',
              fontWeight: 900,
              letterSpacing: '2px',
              cursor: loading ? 'not-allowed' : 'pointer',
              opacity: loading ? 0.7 : 1,
              transition: 'all 0.3s',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
              boxShadow: '0 0 24px rgba(0,255,135,0.25)',
              marginBottom: 12,
            }}
          >
            {loading
              ? <><span style={{ display: 'inline-block', animation: 'spin 1s linear infinite' }}>⟳</span> AUTHENTICATING...</>
              : <>🛡️ ACCESS COMMAND CENTER</>
            }
          </button>

          {/* Demo */}
          <button type="button" onClick={fillDemo} className="demo-btn"
            style={{
              width: '100%',
              background: 'rgba(0,212,255,0.06)',
              border: '1px solid rgba(0,212,255,0.2)',
              borderRadius: 10,
              padding: '11px',
              color: '#00d4ff',
              fontFamily: 'Inter, sans-serif',
              fontSize: '0.8rem',
              cursor: 'pointer',
              transition: 'all 0.3s',
              letterSpacing: '0.5px',
            }}>
            ⚡ Use Demo Credentials
          </button>
        </form>

        {/* Footer hint */}
        <div style={{ textAlign: 'center', marginTop: 24, color: 'rgba(122,155,181,0.5)', fontSize: '0.72rem', letterSpacing: '1px' }}>
          admin / sentinel123 &nbsp;·&nbsp; analyst / analyze123
        </div>
      </div>
    </div>
  );
}
