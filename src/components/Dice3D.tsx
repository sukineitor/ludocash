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
  compact?: boolean;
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
  'mundial_dado',
  'plata_dado',
  'peru_dado',
  'argentina_dado',
  'brasil_dado',
  'chile_dado',
  'ecuador_dado',
  'futbol_dado',
  'basquet_dado',
  'voley_dado',
  'boxeo_dado',
  'anime_dado',
  'ninja_dado',
  'pirata_dado',
  'samurai_dado',
  'galaxia_dado',
  'hero_dado',
  'magia_dado',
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
  if (style === 'mundial_dado') {
    const gid = `mundial-${num}`;
    return (
      <svg viewBox="0 0 64 64" className="block h-full w-full rounded-[9px]">
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fde047" />
            <stop offset="55%" stopColor="#d97706" />
            <stop offset="100%" stopColor="#78350f" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="10" fill={`url(#${gid})`} />
        <rect x="3.5" y="3.5" width="57" height="57" rx="8" fill="none" stroke="#fffbeb" strokeWidth="2.8" />
        <polygon points="22,12 27,17 32,9 37,17 42,12 40,20 24,20" fill="#fffbeb" />
        <text
          x="32"
          y="48"
          textAnchor="middle"
          fontSize="31"
          fontWeight="900"
          fill="#0f172a"
          stroke="#fef08a"
          strokeWidth="2.2"
          paintOrder="stroke"
          style={{ fontFamily: 'Fraunces, serif' }}
        >
          {num}
        </text>
      </svg>
    );
  }

  if (style === 'plata_dado') {
    const gid = `plata-${num}`;
    return (
      <svg viewBox="0 0 64 64" className="block h-full w-full rounded-[9px]">
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f8fafc" />
            <stop offset="55%" stopColor="#cbd5e1" />
            <stop offset="100%" stopColor="#475569" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="10" fill={`url(#${gid})`} />
        <rect x="3.5" y="3.5" width="57" height="57" rx="8" fill="none" stroke="#1e40af" strokeWidth="2.8" />
        <text
          x="32"
          y="45"
          textAnchor="middle"
          fontSize="34"
          fontWeight="900"
          fill="#1e3a8a"
          stroke="#ffffff"
          strokeWidth="2.5"
          paintOrder="stroke"
        >
          {num}
        </text>
      </svg>
    );
  }

  if (style === 'chile_dado') {
    return (
      <svg viewBox="0 0 64 64" className="block h-full w-full rounded-[9px]">
        <rect width="64" height="32" x="0" y="0" fill="#ffffff" />
        <rect width="30" height="32" x="0" y="0" fill="#1d4ed8" />
        <rect width="64" height="32" x="0" y="32" fill="#dc2626" />
        <polygon points="15,8 17,14 23,14 18,17.5 20,23.5 15,19.8 10,23.5 12,17.5 7,14 13,14" fill="#ffffff" />
        <rect x="3" y="3" width="58" height="58" rx="8" fill="none" stroke="#0f172a" strokeWidth="2.4" />
        <text x="36" y="50" textAnchor="middle" fontSize="30" fontWeight="900" fill="#ffffff" stroke="#0f172a" strokeWidth="2.4" paintOrder="stroke">
          {num}
        </text>
      </svg>
    );
  }

  if (style === 'ecuador_dado') {
    return (
      <svg viewBox="0 0 64 64" className="block h-full w-full rounded-[9px]">
        <rect width="64" height="28" x="0" y="0" fill="#facc15" />
        <rect width="64" height="18" x="0" y="28" fill="#1d4ed8" />
        <rect width="64" height="18" x="0" y="46" fill="#dc2626" />
        <rect x="3" y="3" width="58" height="58" rx="8" fill="none" stroke="#92400e" strokeWidth="2.5" />
        <circle cx="32" cy="32" r="14" fill="#fffbeb" stroke="#d97706" strokeWidth="1.6" />
        <text x="32" y="42" textAnchor="middle" fontSize="28" fontWeight="900" fill="#0f172a">
          {num}
        </text>
      </svg>
    );
  }

  if (style === 'boxeo_dado') {
    return (
      <svg viewBox="0 0 64 64" className="block h-full w-full rounded-[9px]">
        <rect width="64" height="64" rx="10" fill="#b91c1c" />
        <line x1="0" y1="18" x2="64" y2="18" stroke="#fbbf24" strokeWidth="2.5" />
        <line x1="0" y1="46" x2="64" y2="46" stroke="#fbbf24" strokeWidth="2.5" />
        <rect x="3" y="3" width="58" height="58" rx="8" fill="none" stroke="#fef08a" strokeWidth="2.8" />
        <text x="32" y="43" textAnchor="middle" fontSize="34" fontWeight="900" fill="#ffffff" stroke="#450a0a" strokeWidth="3" paintOrder="stroke">
          {num}
        </text>
      </svg>
    );
  }

  if (style === 'pirata_dado') {
    return (
      <svg viewBox="0 0 64 64" className="block h-full w-full rounded-[9px]">
        <rect width="64" height="64" rx="10" fill="#0f172a" />
        <ellipse cx="32" cy="14" rx="14" ry="4" fill="#facc15" />
        <path d="M 22 14 C 22 6 42 6 42 14 Z" fill="#facc15" stroke="#dc2626" strokeWidth="2" />
        <rect x="3" y="3" width="58" height="58" rx="8" fill="none" stroke="#facc15" strokeWidth="2.6" />
        <text x="32" y="48" textAnchor="middle" fontSize="32" fontWeight="900" fill="#ffffff" stroke="#dc2626" strokeWidth="2.6" paintOrder="stroke">
          {num}
        </text>
      </svg>
    );
  }

  if (style === 'samurai_dado') {
    return (
      <svg viewBox="0 0 64 64" className="block h-full w-full rounded-[9px]">
        <rect width="64" height="64" rx="10" fill="#7f1d1d" />
        <circle cx="32" cy="32" r="22" fill="#dc2626" fillOpacity="0.65" />
        <line x1="10" y1="54" x2="54" y2="10" stroke="#e2e8f0" strokeWidth="3" />
        <rect x="3" y="3" width="58" height="58" rx="8" fill="none" stroke="#e2e8f0" strokeWidth="2.6" />
        <text x="32" y="44" textAnchor="middle" fontSize="34" fontWeight="900" fill="#ffffff" stroke="#09090b" strokeWidth="3" paintOrder="stroke">
          {num}
        </text>
      </svg>
    );
  }

  if (style === 'peru_dado') {
    return (
      <svg viewBox="0 0 64 64" className="block h-full w-full rounded-[9px]">
        <rect width="21" height="64" x="0" y="0" fill="#dc2626" />
        <rect width="22" height="64" x="21" y="0" fill="#ffffff" />
        <rect width="21" height="64" x="43" y="0" fill="#dc2626" />
        <rect x="3" y="3" width="58" height="58" rx="8" fill="none" stroke="#ffd166" strokeWidth="2.8" />
        <circle cx="32" cy="32" r="16" fill="#ffffff" stroke="#b91c1c" strokeWidth="2" />
        <text x="32" y="42" textAnchor="middle" fontSize="29" fontWeight="900" fill="#dc2626">
          {num}
        </text>
      </svg>
    );
  }

  if (style === 'argentina_dado') {
    return (
      <svg viewBox="0 0 64 64" className="block h-full w-full rounded-[9px]">
        <rect width="64" height="21" x="0" y="0" fill="#38bdf8" />
        <rect width="64" height="22" x="0" y="21" fill="#ffffff" />
        <rect width="64" height="21" x="0" y="43" fill="#38bdf8" />
        <rect x="3" y="3" width="58" height="58" rx="8" fill="none" stroke="#0284c7" strokeWidth="2.6" />
        <circle cx="32" cy="32" r="15" fill="#fbbf24" stroke="#d97706" strokeWidth="1.5" />
        <text x="32" y="42" textAnchor="middle" fontSize="28" fontWeight="900" fill="#0f172a">
          {num}
        </text>
      </svg>
    );
  }

  if (style === 'brasil_dado') {
    return (
      <svg viewBox="0 0 64 64" className="block h-full w-full rounded-[9px]">
        <rect width="64" height="64" rx="10" fill="#16a34a" />
        <polygon points="32,7 57,32 32,57 7,32" fill="#facc15" />
        <circle cx="32" cy="32" r="14.5" fill="#1e3a8a" />
        <rect x="3" y="3" width="58" height="58" rx="8" fill="none" stroke="#fde047" strokeWidth="2.5" />
        <text x="32" y="41" textAnchor="middle" fontSize="26" fontWeight="900" fill="#ffffff">
          {num}
        </text>
      </svg>
    );
  }

  if (style === 'futbol_dado') {
    return (
      <svg viewBox="0 0 64 64" className="block h-full w-full rounded-[9px]">
        <rect width="64" height="64" rx="10" fill="#15803d" />
        <rect x="3" y="3" width="58" height="58" rx="8" fill="none" stroke="#ffffff" strokeWidth="2.6" />
        <circle cx="32" cy="32" r="20" fill="#ffffff" stroke="#0f172a" strokeWidth="2" />
        <text x="32" y="43" textAnchor="middle" fontSize="31" fontWeight="900" fill="#0f172a">
          {num}
        </text>
      </svg>
    );
  }

  if (style === 'basquet_dado') {
    return (
      <svg viewBox="0 0 64 64" className="block h-full w-full rounded-[9px]">
        <rect width="64" height="64" rx="10" fill="#f97316" />
        <line x1="0" y1="32" x2="64" y2="32" stroke="#431407" strokeWidth="2.2" />
        <line x1="32" y1="0" x2="32" y2="64" stroke="#431407" strokeWidth="2.2" />
        <path d="M 10 6 Q 26 32 10 58 M 54 6 Q 38 32 54 58" fill="none" stroke="#431407" strokeWidth="2" />
        <rect x="3" y="3" width="58" height="58" rx="8" fill="none" stroke="#fed7aa" strokeWidth="2.5" />
        <text
          x="32"
          y="44"
          textAnchor="middle"
          fontSize="34"
          fontWeight="900"
          fill="#ffffff"
          stroke="#431407"
          strokeWidth="3"
          paintOrder="stroke"
        >
          {num}
        </text>
      </svg>
    );
  }

  if (style === 'voley_dado') {
    return (
      <svg viewBox="0 0 64 64" className="block h-full w-full rounded-[9px]">
        <rect width="64" height="64" rx="10" fill="#0284c7" />
        <polygon points="0,0 64,0 64,22 0,34" fill="#fde047" />
        <polygon points="0,46 64,34 64,64 0,64" fill="#ffffff" />
        <rect x="3" y="3" width="58" height="58" rx="8" fill="none" stroke="#1e3a8a" strokeWidth="2.6" />
        <text
          x="32"
          y="44"
          textAnchor="middle"
          fontSize="34"
          fontWeight="900"
          fill="#1e3a8a"
          stroke="#ffffff"
          strokeWidth="2.8"
          paintOrder="stroke"
        >
          {num}
        </text>
      </svg>
    );
  }

  if (style === 'anime_dado') {
    const gid = `anime-${num}`;
    return (
      <svg viewBox="0 0 64 64" className="block h-full w-full rounded-[9px]">
        <defs>
          <radialGradient id={gid} cx="35%" cy="30%" r="75%">
            <stop offset="0%" stopColor="#fde047" />
            <stop offset="55%" stopColor="#f97316" />
            <stop offset="100%" stopColor="#9a3412" />
          </radialGradient>
        </defs>
        <rect width="64" height="64" rx="10" fill={`url(#${gid})`} />
        <rect x="3" y="3" width="58" height="58" rx="8" fill="none" stroke="#fef08a" strokeWidth="2.8" />
        <circle cx="15" cy="16" r="3" fill="#dc2626" />
        <circle cx="49" cy="48" r="3" fill="#dc2626" />
        <text
          x="32"
          y="44"
          textAnchor="middle"
          fontSize="35"
          fontWeight="900"
          fill="#dc2626"
          stroke="#fef08a"
          strokeWidth="2.6"
          paintOrder="stroke"
        >
          {num}
        </text>
      </svg>
    );
  }

  if (style === 'ninja_dado') {
    return (
      <svg viewBox="0 0 64 64" className="block h-full w-full rounded-[9px]">
        <rect width="64" height="64" rx="10" fill="#09090b" />
        <ellipse cx="16" cy="14" rx="9" ry="4.5" fill="#dc2626" />
        <ellipse cx="48" cy="50" rx="9" ry="4.5" fill="#dc2626" />
        <rect x="3" y="3" width="58" height="58" rx="8" fill="none" stroke="#ef4444" strokeWidth="2.6" />
        <text
          x="32"
          y="44"
          textAnchor="middle"
          fontSize="35"
          fontWeight="900"
          fill="#e2e8f0"
          stroke="#dc2626"
          strokeWidth="2.6"
          paintOrder="stroke"
        >
          {num}
        </text>
      </svg>
    );
  }

  if (style === 'galaxia_dado') {
    return (
      <svg viewBox="0 0 64 64" className="block h-full w-full rounded-[9px]">
        <rect width="64" height="64" rx="10" fill="#020617" />
        <line x1="8" y1="56" x2="56" y2="8" stroke="#38bdf8" strokeWidth="3.5" strokeOpacity="0.65" />
        <line x1="56" y1="56" x2="8" y2="8" stroke="#ef4444" strokeWidth="3.5" strokeOpacity="0.65" />
        <rect x="3" y="3" width="58" height="58" rx="8" fill="none" stroke="#38bdf8" strokeWidth="2.5" />
        <text
          x="32"
          y="44"
          textAnchor="middle"
          fontSize="34"
          fontWeight="900"
          fill="#ffffff"
          stroke="#0284c7"
          strokeWidth="2.8"
          paintOrder="stroke"
        >
          {num}
        </text>
      </svg>
    );
  }

  if (style === 'hero_dado') {
    return (
      <svg viewBox="0 0 64 64" className="block h-full w-full rounded-[9px]">
        <rect width="64" height="64" rx="10" fill="#1d4ed8" />
        <circle cx="32" cy="32" r="23" fill="#dc2626" />
        <circle cx="32" cy="32" r="17" fill="#ffffff" />
        <circle cx="32" cy="32" r="12" fill="#1d4ed8" />
        <rect x="3" y="3" width="58" height="58" rx="8" fill="none" stroke="#facc15" strokeWidth="2.5" />
        <text x="32" y="41" textAnchor="middle" fontSize="26" fontWeight="900" fill="#ffffff">
          {num}
        </text>
      </svg>
    );
  }

  if (style === 'magia_dado') {
    return (
      <svg viewBox="0 0 64 64" className="block h-full w-full rounded-[9px]">
        <rect width="64" height="64" rx="10" fill="#2e1065" />
        <circle cx="32" cy="32" r="22" fill="none" stroke="#ffd166" strokeDasharray="4 3" strokeWidth="2" />
        <rect x="3" y="3" width="58" height="58" rx="8" fill="none" stroke="#ffd166" strokeWidth="2.6" />
        <text
          x="32"
          y="44"
          textAnchor="middle"
          fontSize="34"
          fontWeight="900"
          fill="#ffd166"
          stroke="#4c1d95"
          strokeWidth="2.5"
          paintOrder="stroke"
          style={{ fontFamily: 'Fraunces, serif' }}
        >
          {num}
        </text>
      </svg>
    );
  }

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

export const Dice3D: React.FC<Dice3DProps> = React.memo(({
  value,
  rollCount,
  rolling,
  canRoll,
  accentColor,
  diceStyle = 'marfil',
  previewOnly = false,
  compact = false,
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
      className={`group relative flex items-center justify-center transition-transform focus-visible:outline-2 focus-visible:outline-[#ffd166] dice-style-${diceStyle} ${
        compact ? 'rounded-xl p-0.5' : 'rounded-2xl p-1.5'
      } ${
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
      <div className={compact ? 'flex h-[42px] w-[42px] items-center justify-center' : ''}>
        <div className={`dice-scene ${compact ? 'scale-[0.72]' : ''}`}>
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
      </div>
      {canRoll && !rolling && !previewOnly && (
        <span
          className={`pointer-events-none absolute left-1/2 -translate-x-1/2 rounded-full bg-[#ffd166] font-extrabold uppercase tracking-wide text-[#3a2600] shadow ${
            compact ? '-bottom-1.5 px-1.5 py-0 text-[8px]' : '-bottom-2 px-2 py-0.5 text-[10px]'
          }`}
        >
          Tirar
        </span>
      )}
    </button>
  );
});
