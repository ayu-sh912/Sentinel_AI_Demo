import React, { useState, useEffect, useCallback } from 'react';

const SEV_CONFIG = {
  critical: { bg: 'rgba(255,51,102,0.12)', border: '#ff3366', icon: '🔴', label: 'CRITICAL', glow: 'rgba(255,51,102,0.4)' },
  high:     { bg: 'rgba(255,170,0,0.12)',  border: '#ffaa00', icon: '🟠', label: 'HIGH',     glow: 'rgba(255,170,0,0.4)' },
  medium:   { bg: 'rgba(255,220,0,0.1)',   border: '#ffdc00', icon: '🟡', label: 'MEDIUM',   glow: 'rgba(255,220,0,0.3)' },
  low:      { bg: 'rgba(0,212,255,0.1)',   border: '#00d4ff', icon: '🔵', label: 'LOW',      glow: 'rgba(0,212,255,0.3)' },
};

const ATTACK_LABELS = {
  SQL_INJECTION: '💉 SQL Injection',
  XSS: '📜 XSS Attack',
  PATH_TRAVERSAL: '📂 Path Traversal',
  CSRF: '🌀 CSRF',
  none: '⚠ Unknown',
};

let toastId = 0;

// Global toast event emitter
const listeners = new Set();
export const emitToast = (alert) => listeners.forEach(fn => fn({ ...alert, _toastId: ++toastId }));

export default function NotificationSystem({ socket }) {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((alert) => {
    const id = ++toastId;
    setToasts(prev => [{ ...alert, _toastId: id }, ...prev].slice(0, 5));

    // Auto-remove after 6s (critical stays longer)
    const timeout = alert.severity === 'critical' ? 8000 : 6000;
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t._toastId !== id));
    }, timeout);

    // Play audio beep for critical/high
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = 'sine';
      osc.frequency.value = alert.severity === 'critical' ? 880 : 660;
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
      osc.start();
      osc.stop(ctx.currentTime + 0.5);
    } catch (e) { /* audio blocked silently */ }
  }, []);

  useEffect(() => {
    listeners.add(addToast);
    return () => listeners.delete(addToast);
  }, [addToast]);

  useEffect(() => {
    if (!socket) return;
    socket.on('new_alert', addToast);
    return () => socket.off('new_alert', addToast);
  }, [socket, addToast]);

  const dismiss = (id) => setToasts(prev => prev.filter(t => t._toastId !== id));

  if (toasts.length === 0) return null;

  return (
    <div style={{
      position: 'fixed',
      top: 80,
      right: 24,
      zIndex: 9999,
      display: 'flex',
      flexDirection: 'column',
      gap: 10,
      pointerEvents: 'none',
    }}>
      {toasts.map((toast) => {
        const cfg = SEV_CONFIG[toast.severity] || SEV_CONFIG.low;
        return (
          <div
            key={toast._toastId}
            style={{
              pointerEvents: 'all',
              background: cfg.bg,
              border: `1px solid ${cfg.border}`,
              borderLeft: `4px solid ${cfg.border}`,
              borderRadius: 12,
              padding: '14px 16px',
              minWidth: 320,
              maxWidth: 380,
              backdropFilter: 'blur(20px)',
              boxShadow: `0 8px 32px ${cfg.glow}, 0 0 0 1px ${cfg.border}22`,
              animation: 'toastIn 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)',
              cursor: 'pointer',
            }}
            onClick={() => dismiss(toast._toastId)}
          >
            <style>{`
              @keyframes toastIn {
                from { opacity: 0; transform: translateX(40px) scale(0.9); }
                to   { opacity: 1; transform: translateX(0) scale(1); }
              }
            `}</style>

            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 16 }}>{cfg.icon}</span>
                <span style={{
                  fontFamily: 'Orbitron, monospace',
                  fontSize: '0.65rem',
                  fontWeight: 900,
                  color: cfg.border,
                  letterSpacing: '2px',
                  textShadow: `0 0 10px ${cfg.glow}`,
                }}>
                  {cfg.label} — ATTACK BLOCKED
                </span>
              </div>
              <span style={{ color: 'rgba(255,255,255,0.3)', fontSize: '0.8rem', cursor: 'pointer' }}>✕</span>
            </div>

            {/* Attack Type */}
            <div style={{ fontSize: '0.88rem', fontWeight: 600, color: '#e8f4fd', marginBottom: 6 }}>
              {ATTACK_LABELS[toast.attackType] || toast.attackType}
            </div>

            {/* Meta */}
            <div style={{ display: 'flex', gap: 12, fontSize: '0.72rem', color: 'rgba(255,255,255,0.45)' }}>
              <span>🌐 {toast.sourceIP}</span>
              <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                → {toast.targetURL}
              </span>
              <span>{new Date(toast.timestamp).toLocaleTimeString()}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
