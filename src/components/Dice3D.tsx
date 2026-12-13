import React, { useEffect, useRef, useState } from 'react';
import { DiceStyleId } from '../types';

interface Dice3DProps {
  value: number | null;
  rollCount: number;
  rolling: boolean;
  canRoll: boolean;
  accentColor: string;
  diceStyle?: DiceStyleId;
  previewOnly?: boolean;
  onRoll: () => void;
}

const TARGET_ANGLES: Record<number, { x: number; y: number }> = {
  1: { x: 0, y: 0 },
  2: { x: 0, y: 180 },
  3: { x: 0, y: -90 },
  4: { x: 0, y: 90 },
  5: { x: -90, y: 0 },
  6: { x: 90, y: 0 },
};

// 3x3 grid pip positions for faces 1..6
const PIP_LAYOUTS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

const ILLUSTRATED_STYLES = new Set<DiceStyleId>([
  'kringle',
  'jinglehorn',
  'polar',
  'gamer',
  'iluminado',
  'halloween_dado',
  'valentin_dado',
  'madre_dado',
  'padre_dado',
  'nino_dado',
  'anonuevo_dado',
  'pascua_dado',
  'patrias_dado',
]);

function renderFacePips(num: number) {
  const active = new Set(PIP_LAYOUTS[num]);
  return Array.from({ length: 9 }, (_, i) => (
    <span
      key={i}
      className={active.has(i) ? 'dice-pip' : 'w-[8px] h-[8px] opacity-0'}
    />
  ));
}

function renderIllustratedFace(num: number, style: DiceStyleId) {
  if (style === 'halloween_dado') {
    return (
      <svg viewBox="0 0 64 64" className="block h-full w-full rounded-[9px]">
        <defs>
          <linearGradient id="hwBg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#581c87" />
            <stop offset="100%" stopColor="#1e1b4b" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="10" fill="url(#hwBg)" />
        <rect x="3" y="3" width="58" height="58" rx="8" fill="none" stroke="#f97316" strokeWidth="2.8" />
        {/* Cobweb corner */}
        <path d="M 4 22 Q 16 16 22 4 M 4 13 Q 11 11 13 4" fill="none" stroke="#c4b5fd" strokeOpacity="0.55" strokeWidth="1.4" />
        <circle cx="52" cy="52" r="4" fill="#f97316" fillOpacity="0.65" />
        <text
          x="32"
          y="44"
          textAnchor="middle"
          fontSize="35"
          fontWeight="900"
          fill="#fb923c"
          stroke="#fef08a"
          strokeWidth="2"
          paintOrder="stroke"
          style={{ fontFamily: 'Plus Jakarta Sans, sans-serif' }}
        >
          {num}
        </text>
      </svg>
    );
  }

  if (style === 'valentin_dado') {
    return (
      <svg viewBox="0 0 64 64" className="block h-full w-full rounded-[9px]">
        <defs>
          <linearGradient id="valBg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fb7185" />
            <stop offset="100%" stopColor="#be123c" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="10" fill="url(#valBg)" />
        <rect x="3" y="3" width="58" height="58" rx="8" fill="none" stroke="#fbcfe8" strokeWidth="2.6" />
        <path
          d="M 14 17 C 10 14 10 10 12.5 9.8 C 13.5 9.7 14 10.7 14 11.2 C 14 10.7 14.5 9.7 15.5 9.8 C 18 10 18 14 14 17 Z"
          fill="#fff1f2"
          fillOpacity="0.85"
        />
        <path
          d="M 50 55 C 46 52 46 48 48.5 47.8 C 49.5 47.7 50 48.7 50 49.2 C 50 48.7 50.5 47.7 51.5 47.8 C 54 48 54 52 50 55 Z"
          fill="#fff1f2"
          fillOpacity="0.85"
        />
        <text
          x="32"
          y="44"
          textAnchor="middle"
          fontSize="34"
          fontWeight="900"
          fill="#ffffff"
          stroke="#881337"
          strokeWidth="2.8"
          paintOrder="stroke"
          style={{ fontFamily: 'Fraunces, serif' }}
        >
          {num}
        </text>
      </svg>
    );
  }

  if (style === 'madre_dado') {
    return (
      <svg viewBox="0 0 64 64" className="block h-full w-full rounded-[9px]">
        <defs>
          <linearGradient id="madreBg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fdf2f8" />
            <stop offset="100%" stopColor="#fbcfe8" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="10" fill="url(#madreBg)" />
        <rect x="3" y="3" width="58" height="58" rx="8" fill="none" stroke="#db2777" strokeWidth="2.6" />
        <circle cx="12" cy="12" r="4" fill="#f472b6" />
        <circle cx="12" cy="12" r="1.8" fill="#fbbf24" />
        <circle cx="52" cy="52" r="4" fill="#f472b6" />
        <circle cx="52" cy="52" r="1.8" fill="#fbbf24" />
        <text
          x="32"
          y="44"
          textAnchor="middle"
          fontSize="34"
          fontWeight="900"
          fill="#9d174d"
          stroke="#ffffff"
          strokeWidth="2.5"
          paintOrder="stroke"
          style={{ fontFamily: 'Fraunces, serif' }}
        >
          {num}
        </text>
      </svg>
    );
  }

  if (style === 'padre_dado') {
    return (
      <svg viewBox="0 0 64 64" className="block h-full w-full rounded-[9px]">
        <defs>
          <linearGradient id="padreBg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1e3a8a" />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="10" fill="url(#padreBg)" />
        <line x1="18" y1="4" x2="18" y2="60" stroke="#3b82f6" strokeOpacity="0.22" strokeWidth="1" />
        <line x1="46" y1="4" x2="46" y2="60" stroke="#3b82f6" strokeOpacity="0.22" strokeWidth="1" />
        <rect x="3.5" y="3.5" width="57" height="57" rx="8" fill="none" stroke="#fbbf24" strokeWidth="2.8" />
        {/* Tiny bow tie at top */}
        <polygon points="24,10 32,14 24,18" fill="#fbbf24" />
        <polygon points="40,10 32,14 40,18" fill="#fbbf24" />
        <circle cx="32" cy="14" r="2" fill="#ffffff" />
        <text
          x="32"
          y="46"
          textAnchor="middle"
          fontSize="32"
          fontWeight="900"
          fill="#fbbf24"
          stroke="#020617"
          strokeWidth="2.5"
          paintOrder="stroke"
          style={{ fontFamily: 'Plus Jakarta Sans, sans-serif' }}
        >
          {num}
        </text>
      </svg>
    );
  }

  if (style === 'nino_dado') {
    return (
      <svg viewBox="0 0 64 64" className="block h-full w-full rounded-[9px]">
        <defs>
          <linearGradient id="ninoBg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#6366f1" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="10" fill="url(#ninoBg)" />
        <rect x="3" y="3" width="58" height="58" rx="8" fill="none" stroke="#fde047" strokeWidth="2.8" />
        <circle cx="13" cy="14" r="3" fill="#fde047" />
        <circle cx="51" cy="13" r="2.5" fill="#fb7185" />
        <circle cx="14" cy="51" r="2.5" fill="#4ade80" />
        <circle cx="50" cy="51" r="3" fill="#fde047" />
        <text
          x="32"
          y="44"
          textAnchor="middle"
          fontSize="35"
          fontWeight="900"
          fill="#ffffff"
          stroke="#4338ca"
          strokeWidth="3"
          paintOrder="stroke"
          style={{ fontFamily: 'Plus Jakarta Sans, sans-serif' }}
        >
          {num}
        </text>
      </svg>
    );
  }

  if (style === 'anonuevo_dado') {
    return (
      <svg viewBox="0 0 64 64" className="block h-full w-full rounded-[9px]">
        <defs>
          <linearGradient id="anBg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#27272a" />
            <stop offset="100%" stopColor="#09090b" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="10" fill="url(#anBg)" />
        <rect x="3.5" y="3.5" width="57" height="57" rx="8" fill="none" stroke="#ffd166" strokeWidth="2.8" />
        <rect x="8" y="8" width="48" height="48" rx="5" fill="none" stroke="#a16207" strokeWidth="1" />
        <circle cx="13" cy="13" r="2" fill="#ffd166" />
        <circle cx="51" cy="13" r="2" fill="#ffffff" />
        <circle cx="13" cy="51" r="2" fill="#ffffff" />
        <circle cx="51" cy="51" r="2" fill="#ffd166" />
        <text
          x="32"
          y="44"
          textAnchor="middle"
          fontSize="34"
          fontWeight="900"
          fill="#ffd166"
          stroke="#422006"
          strokeWidth="2.4"
          paintOrder="stroke"
          style={{ fontFamily: 'Fraunces, serif' }}
        >
          {num}
        </text>
      </svg>
    );
  }

  if (style === 'pascua_dado') {
    return (
      <svg viewBox="0 0 64 64" className="block h-full w-full rounded-[9px]">
        <defs>
          <linearGradient id="pascuaBg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#dcfce7" />
            <stop offset="100%" stopColor="#f3e8ff" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="10" fill="url(#pascuaBg)" />
        <path d="M 4 50 L 16 44 L 28 50 L 40 44 L 52 50 L 60 46" fill="none" stroke="#f472b6" strokeWidth="2.4" />
        <rect x="3" y="3" width="58" height="58" rx="8" fill="none" stroke="#a855f7" strokeWidth="2.4" />
        <text
          x="32"
          y="41"
          textAnchor="middle"
          fontSize="33"
          fontWeight="900"
          fill="#7e22ce"
          stroke="#ffffff"
          strokeWidth="2.6"
          paintOrder="stroke"
          style={{ fontFamily: 'Plus Jakarta Sans, sans-serif' }}
        >
          {num}
        </text>
      </svg>
    );
  }

  if (style === 'patrias_dado') {
    return (
      <svg viewBox="0 0 64 64" className="block h-full w-full rounded-[9px]">
        <rect width="21" height="64" x="0" y="0" fill="#dc2626" />
        <rect width="22" height="64" x="21" y="0" fill="#ffffff" />
        <rect width="21" height="64" x="43" y="0" fill="#dc2626" />
        <rect x="3.5" y="3.5" width="57" height="57" rx="8" fill="none" stroke="#ffd166" strokeWidth="3" />
        <circle cx="32" cy="32" r="17" fill="#fffbeb" stroke="#b91c1c" strokeWidth="2" />
        <text
          x="32"
          y="42"
          textAnchor="middle"
          fontSize="29"
          fontWeight="900"
          fill="#b91c1c"
          style={{ fontFamily: 'Plus Jakarta Sans, sans-serif' }}
        >
          {num}
        </text>
      </svg>
    );
  }

  if (style === 'polar') {
    return (
      <svg viewBox="0 0 64 64" className="block h-full w-full rounded-[9px]">
        <defs>
          <linearGradient id="polarBg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="65%" stopColor="#e0f2fe" />
            <stop offset="100%" stopColor="#bae6fd" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="10" fill="url(#polarBg)" />
        <rect
          x="3"
          y="3"
          width="58"
          height="58"
          rx="8"
          fill="none"
          stroke="#7dd3fc"
          strokeWidth="2.5"
        />
        <path d="M 4 14 L 14 4 L 4 4 Z" fill="#bae6fd" />
        <path d="M 60 50 L 50 60 L 60 60 Z" fill="#7dd3fc" fillOpacity="0.65" />
        <circle cx="13" cy="14" r="2" fill="#38bdf8" fillOpacity="0.6" />
        <circle cx="51" cy="13" r="1.6" fill="#0284c7" fillOpacity="0.45" />
        <circle cx="14" cy="51" r="1.6" fill="#0284c7" fillOpacity="0.45" />
        <text
          x="32"
          y="44"
          textAnchor="middle"
          fontSize="36"
          fontWeight="900"
          fill="#0284c7"
          stroke="#ffffff"
          strokeWidth="2.4"
          paintOrder="stroke"
          style={{ fontFamily: 'Plus Jakarta Sans, sans-serif' }}
        >
          {num}
        </text>
      </svg>
    );
  }

  if (style === 'gamer') {
    return (
      <svg viewBox="0 0 64 64" className="block h-full w-full rounded-[9px]">
        <defs>
          <linearGradient id="gamerBg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1e1b4b" />
            <stop offset="55%" stopColor="#090d16" />
            <stop offset="100%" stopColor="#2e1065" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="10" fill="url(#gamerBg)" />
        <rect
          x="3"
          y="3"
          width="58"
          height="58"
          rx="8"
          fill="none"
          stroke="#22d3ee"
          strokeWidth="2.5"
        />
        <path
          d="M 8 16 L 16 8 M 48 8 L 56 16 M 8 48 L 16 56 M 48 56 L 56 48"
          stroke="#ec4899"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <circle cx="12" cy="32" r="2" fill="#22d3ee" />
        <circle cx="52" cy="32" r="2" fill="#ec4899" />
        <text
          x="32"
          y="44"
          textAnchor="middle"
          fontSize="35"
          fontWeight="900"
          fill="#fde047"
          stroke="#06b6d4"
          strokeWidth="2.2"
          paintOrder="stroke"
          style={{ fontFamily: 'Plus Jakarta Sans, sans-serif' }}
        >
          {num}
        </text>
      </svg>
    );
  }

  if (style === 'kringle') {
    return (
      <svg viewBox="0 0 64 64" className="block h-full w-full rounded-[9px]">
        <defs>
          <linearGradient id="kringleBg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ef2d48" />
            <stop offset="100%" stopColor="#7f091b" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="10" fill="url(#kringleBg)" />
        <rect
          x="3.5"
          y="3.5"
          width="57"
          height="57"
          rx="8"
          fill="none"
          stroke="#ffd166"
          strokeWidth="3"
        />
        <ellipse cx="13" cy="11" rx="5.5" ry="2.8" fill="#16a34a" transform="rotate(-30 13 11)" />
        <ellipse cx="19" cy="13" rx="5.5" ry="2.8" fill="#15803d" transform="rotate(20 19 13)" />
        <circle cx="15" cy="13" r="2.2" fill="#ffd166" />
        <path
          d="M 5 54 Q 18 49 32 54 T 59 54 L 59 59 L 5 59 Z"
          fill="#ffffff"
          fillOpacity="0.9"
        />
        <text
          x="32"
          y="42"
          textAnchor="middle"
          fontSize="34"
          fontWeight="900"
          fill="#ffd166"
          stroke="#4a0410"
          strokeWidth="3"
          paintOrder="stroke"
          style={{ fontFamily: 'Fraunces, serif' }}
        >
          {num}
        </text>
      </svg>
    );
  }

  if (style === 'jinglehorn') {
    return (
      <svg viewBox="0 0 64 64" className="block h-full w-full rounded-[9px]">
        <defs>
          <linearGradient id="jingleBg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#16a34a" />
            <stop offset="100%" stopColor="#064e3b" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="10" fill="url(#jingleBg)" />
        <rect x="27" y="0" width="10" height="64" fill="#c8102e" fillOpacity="0.72" />
        <rect x="0" y="27" width="64" height="10" fill="#c8102e" fillOpacity="0.72" />
        <rect
          x="3.5"
          y="3.5"
          width="57"
          height="57"
          rx="8"
          fill="none"
          stroke="#ffd166"
          strokeWidth="3"
        />
        <circle cx="32" cy="32" r="17" fill="#064e3b" stroke="#ffd166" strokeWidth="2.2" />
        <text
          x="32"
          y="42"
          textAnchor="middle"
          fontSize="28"
          fontWeight="900"
          fill="#fffbeb"
          stroke="#7f1d1d"
          strokeWidth="2.2"
          paintOrder="stroke"
          style={{ fontFamily: 'Plus Jakarta Sans, sans-serif' }}
        >
          {num}
        </text>
      </svg>
    );
  }

  // iluminado
  return (
    <svg viewBox="0 0 64 64" className="block h-full w-full rounded-[9px]">
      <defs>
        <linearGradient id="ilumBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1d4ed8" />
          <stop offset="50%" stopColor="#1e1b4b" />
          <stop offset="100%" stopColor="#991b1b" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="10" fill="url(#ilumBg)" />
      <polygon
        points="32,5 59,32 32,59 5,32"
        fill="#0f172a"
        fillOpacity="0.65"
        stroke="#ffd166"
        strokeWidth="2.5"
      />
      <rect
        x="3.5"
        y="3.5"
        width="57"
        height="57"
        rx="8"
        fill="none"
        stroke="#fbbf24"
        strokeWidth="2.5"
      />
      <circle cx="10" cy="10" r="2.3" fill="#ffd166" />
      <circle cx="54" cy="10" r="2.3" fill="#ffd166" />
      <circle cx="10" cy="54" r="2.3" fill="#ffd166" />
      <circle cx="54" cy="54" r="2.3" fill="#ffd166" />
      <text
        x="32"
        y="42"
        textAnchor="middle"
        fontSize="29"
        fontWeight="900"
        fill="#ffd166"
        stroke="#7f1d1d"
        strokeWidth="2.5"
        paintOrder="stroke"
        style={{ fontFamily: 'Fraunces, serif' }}
      >
        {num}
      </text>
    </svg>
  );
}

export const Dice3D: React.FC<Dice3DProps> = ({
  value,
  rollCount,
  rolling,
  canRoll,
  accentColor,
  diceStyle = 'marfil',
  previewOnly = false,
  onRoll,
}) => {
  const spinRef = useRef({ x: -24, y: 32 });
  const [transform, setTransform] = useState('rotateX(-24deg) rotateY(32deg)');
  const isIllustrated = ILLUSTRATED_STYLES.has(diceStyle);

  useEffect(() => {
    if (value === null && rollCount === 0) {
      spinRef.current = { x: -24, y: 32 };
      setTransform('rotateX(-24deg) rotateY(32deg)');
      return;
    }
    if (value !== null) {
      const target = TARGET_ANGLES[value] || TARGET_ANGLES[1];
      const currentXTurns = Math.round(spinRef.current.x / 360) * 360;
      const currentYTurns = Math.round(spinRef.current.y / 360) * 360;
      const extraX = (2 + (rollCount % 2)) * 360;
      const extraY = (2 + ((rollCount + 1) % 2)) * 360;
      const nextX = currentXTurns + extraX + target.x;
      const nextY = currentYTurns + extraY + target.y;
      spinRef.current = { x: nextX, y: nextY };
      setTransform(`rotateX(${nextX}deg) rotateY(${nextY}deg)`);
    }
  }, [value, rollCount]);

  return (
    <button
      type="button"
      onClick={() => (canRoll || previewOnly) && onRoll()}
      disabled={!canRoll && !previewOnly}
      aria-label={canRoll ? 'Tirar el dado 3D' : `Dado mostrando ${value ?? 'listo'}`}
      className={`group relative flex items-center justify-center rounded-2xl p-1.5 transition-all focus-visible:outline-2 focus-visible:outline-[#ffd166] dice-style-${diceStyle} ${
        canRoll
          ? 'cursor-pointer bg-gradient-to-b from-[#155b39] to-[#0a3822] ring-2 ring-[#ffd166] shadow-[0_0_22px_rgba(255,209,102,0.45)] hover:scale-105 active:scale-95'
          : previewOnly
            ? 'cursor-pointer bg-black/25 ring-1 ring-white/15 hover:ring-[#ffd166]/60'
            : 'cursor-default bg-black/30 ring-1 ring-white/15'
      }`}
      style={{
        boxShadow: canRoll ? `0 0 22px ${accentColor}66` : undefined,
      }}
    >
      <div className="dice-scene">
        <div className={`dice-tray-shadow ${rolling ? 'bouncing' : ''}`} />
        <div className={`dice-cube-wrapper ${rolling ? 'rolling' : ''}`}>
          <div className="dice-cube" style={{ transform }}>
            {[1, 2, 3, 4, 5, 6].map((num) => (
              <div
                key={num}
                className={`dice-face dice-face-${num} ${
                  isIllustrated ? 'is-illustrated' : ''
                }`}
              >
                {isIllustrated
                  ? renderIllustratedFace(num, diceStyle)
                  : renderFacePips(num)}
              </div>
            ))}
          </div>
        </div>
      </div>
      {canRoll && !rolling && !previewOnly && (
        <span className="pointer-events-none absolute -bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-[#ffd166] px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-[#3a2600] shadow">
          Tirar
        </span>
      )}
    </button>
  );
};
