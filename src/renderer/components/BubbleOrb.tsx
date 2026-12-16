import React, { useEffect, useState } from 'react';

type OrbState = 'idle' | 'listening' | 'thinking' | 'speaking' | 'alert';

interface BubbleOrbProps {
  state?: string;
  reducedMotion?: boolean;
  onClick?: () => void;
}

const STATES: OrbState[] = ['idle', 'listening', 'thinking', 'speaking', 'alert'];

const GLOW: Record<OrbState, string> = {
  idle: 'rgba(120,170,255,0.45)',
  listening: 'rgba(70,215,140,0.8)',
  thinking: 'rgba(170,120,255,0.8)',
  speaking: 'rgba(80,175,255,0.85)',
  alert: 'rgba(255,165,30,0.9)',
};

const drag = { WebkitAppRegion: 'drag' } as React.CSSProperties;
const noDrag = { WebkitAppRegion: 'no-drag' } as React.CSSProperties;

export const BubbleOrb: React.FC<BubbleOrbProps> = ({ state, reducedMotion, onClick }) => {
  const st: OrbState = STATES.includes(state as OrbState) ? (state as OrbState) : 'idle';
  const [blink, setBlink] = useState(false);
  const [look, setLook] = useState({ x: 0, y: 0 });

  useEffect(() => {
    if (reducedMotion) return;
    let t: ReturnType<typeof setTimeout>;
    const loop = () => {
      t = setTimeout(() => {
        setBlink(true);
        setTimeout(() => setBlink(false), 140);
        loop();
      }, 2500 + Math.random() * 3000);
    };
    loop();
    return () => clearTimeout(t);
  }, [reducedMotion]);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      const dx = e.clientX - window.innerWidth / 2;
      const dy = e.clientY - window.innerHeight / 2;
      const len = Math.sqrt(dx * dx + dy * dy) || 1;
      const k = Math.min(len / 40, 1) * 3;
      setLook({ x: (dx / len) * k, y: (dy / len) * k });
    };
    window.addEventListener('mousemove', onMove);
    return () => window.removeEventListener('mousemove', onMove);
  }, []);

  const eyeRy = blink ? 0.8 : st === 'alert' ? 6.5 : 5.5;
  const eyeRx = st === 'alert' ? 5 : 4.2;

  let mouth: React.ReactNode;
  if (st === 'listening') {
    mouth = <ellipse cx="50" cy="64" rx="4" ry="4.5" fill="#2b2f3a" />;
  } else if (st === 'thinking') {
    mouth = <path d="M43 65 L57 65" stroke="#2b2f3a" strokeWidth="2.6" strokeLinecap="round" fill="none" />;
  } else if (st === 'speaking') {
    mouth = <ellipse className="ob-talk" cx="50" cy="64" rx="6" ry="4.5" fill="#2b2f3a" />;
  } else if (st === 'alert') {
    mouth = <path d="M41 67 Q50 59 59 67" stroke="#2b2f3a" strokeWidth="2.6" strokeLinecap="round" fill="none" />;
  } else {
    mouth = <path d="M40 62 Q50 70 60 62" stroke="#2b2f3a" strokeWidth="2.6" strokeLinecap="round" fill="none" />;
  }

  const animate = !reducedMotion;

  return (
    <div
      style={{
        ...drag,
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'transparent',
        position: 'relative',
      }}
    >
      <style>{`
        @keyframes ob-float { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-3px); } }
        @keyframes ob-pulse {
          0%,100% { box-shadow: 0 0 14px 3px var(--glow), inset -6px -8px 14px rgba(120,130,160,0.35); }
          50% { box-shadow: 0 0 26px 8px var(--glow), inset -6px -8px 14px rgba(120,130,160,0.35); }
        }
        @keyframes ob-talk { 0%,100% { transform: scaleY(0.35); } 50% { transform: scaleY(1); } }
        .ob-talk { transform-box: fill-box; transform-origin: center; animation: ob-talk 0.3s infinite ease-in-out; }
      `}</style>

      <div
        style={{
          width: 80,
          height: 80,
          borderRadius: '50%',
          ['--glow' as any]: GLOW[st],
          background:
            'radial-gradient(circle at 32% 26%, #ffffff 0%, #f5f7fb 35%, #dde2ec 75%, #bcc4d3 100%)',
          boxShadow: '0 0 16px 4px var(--glow), inset -6px -8px 14px rgba(120,130,160,0.35)',
          animation: animate
            ? 'ob-float 3.2s infinite ease-in-out' + (st === 'idle' ? '' : ', ob-pulse 1.4s infinite ease-in-out')
            : 'none',
          position: 'relative',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 10,
            left: 16,
            width: 26,
            height: 14,
            borderRadius: '50%',
            background: 'rgba(255,255,255,0.85)',
            filter: 'blur(2px)',
            transform: 'rotate(-25deg)',
          }}
        />
        <svg viewBox="0 0 100 100" width="80" height="80" style={{ position: 'absolute', inset: 0 }}>
          <ellipse cx={36 + look.x} cy={44 + look.y} rx={eyeRx} ry={eyeRy} fill="#2b2f3a" />
          <ellipse cx={64 + look.x} cy={44 + look.y} rx={eyeRx} ry={eyeRy} fill="#2b2f3a" />
          {mouth}
        </svg>
      </div>

      <div
        onClick={onClick}
        style={{
          ...noDrag,
          position: 'absolute',
          width: 54,
          height: 54,
          borderRadius: '50%',
          cursor: 'pointer',
          background: 'transparent',
        }}
      />
    </div>
  );
};
