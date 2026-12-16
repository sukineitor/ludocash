import React from 'react';
import survivalEmblemImg from '../assets/images/survival_mode_emblem_1797247874485.jpg';
import { BoardThemeId, CaptureEvent, GoalEvent, LudoState, PieceStyleId } from '../types';
import {
  CENTER_TRI,
  COL_DARK,
  COL_HEX,
  COL_LIGHT,
  KILL_CENTER_TRI,
  KILL_QUAD,
  QUAD,
  STAR_ONLY_INDICES,
  cellForPiece,
  getArenaConfig,
  legalMoves,
} from '../utils/ludoEngine';
import { ConfettiCanvas } from './ConfettiCanvas';

interface LudoBoardProps {
  state: LudoState;
  canInteract: boolean;
  hoppingPieceKey: string | null;
  hopPulseTick: number;
  captureEvents: CaptureEvent[];
  goalEvents: GoalEvent[];
  goalConfettiKey: number;
  boardTheme?: BoardThemeId;
  pieceStyle?: PieceStyleId;
  previewMode?: boolean;
  onSelectPiece: (pieceId: number) => void;
}

function starPoints(cx: number, cy: number, outerR: number, innerR: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    pts.push(`${(cx + Math.cos(angle) * r).toFixed(1)},${(cy + Math.sin(angle) * r).toFixed(1)}`);
  }
  return pts.join(' ');
}

export const PieceGraphic: React.FC<{
  colorIndex: number;
  pieceStyle: PieceStyleId;
  scale?: number;
}> = React.memo(({ colorIndex, pieceStyle, scale = 1 }) => {
  const hex = COL_HEX[colorIndex];
  const dark = COL_DARK[colorIndex];
  const light = COL_LIGHT[colorIndex];
  const gradId = `pieceGrad-${colorIndex}`;

  const renderThemedPiece = (innerArtwork: React.ReactNode) => (
    <g transform={`scale(${scale})`}>
      <ellipse cx="0" cy="3.2" rx="15.2" ry="14.2" fill="#000000" fillOpacity={0.28} />
      <circle r={16.2} fill="#050811" />
      <circle r={15.3} fill={hex} />
      <circle r={14.5} fill={`url(#${gradId})`} stroke={light} strokeWidth={1.7} />
      <circle cx="0" cy="-12.4" r="1.05" fill="#ffffff" fillOpacity={0.85} />
      <circle cx="12.4" cy="0" r="1.05" fill="#ffffff" fillOpacity={0.85} />
      <circle cx="0" cy="12.4" r="1.05" fill="#ffffff" fillOpacity={0.85} />
      <circle cx="-12.4" cy="0" r="1.05" fill="#ffffff" fillOpacity={0.85} />
      <circle r={9.6} fill={dark} stroke="#ffffff" strokeWidth={1.7} />
      <g transform="scale(0.72)">{innerArtwork}</g>
    </g>
  );

  if (pieceStyle === 'arbolito') {
    return renderThemedPiece(
      <>
        <rect x="-2.2" y="7.2" width="4.4" height="4" rx="1" fill="#6b3e1b" />
        <path
          d="M 0 -11.5 L -7 -2.5 L -4 -2.5 L -9.5 3.5 L -5.5 3.5 L -11 8 L 11 8 L 5.5 3.5 L 9.5 3.5 L 4 -2.5 L 7 -2.5 Z"
          fill="#0f6b3a"
          stroke="#ffffff"
          strokeWidth={1.3}
          strokeLinejoin="round"
        />
        <path
          d="M -4.5 -1 Q 0 1.2 4.5 -1 M -7 4.2 Q 0 6.8 7 4.2"
          fill="none"
          stroke="#ffd166"
          strokeWidth={1.3}
          strokeLinecap="round"
        />
        <circle cx="-3.5" cy="2" r="1.6" fill={light} stroke="#ffffff" strokeWidth={0.5} />
        <circle cx="3.8" cy="5.2" r="1.6" fill="#ff4d5e" stroke="#ffffff" strokeWidth={0.5} />
        <circle cx="0" cy="-3.5" r="1.5" fill="#ffffff" />
        <polygon
          points={starPoints(0, -12.5, 4.4, 2)}
          fill="#ffd166"
          stroke="#fff7d6"
          strokeWidth={0.6}
        />
      </>
    );
  }

  if (pieceStyle === 'calabaza') {
    return renderThemedPiece(
      <>
        <path d="M -1.5 -8.5 L 1.5 -12.5 L 3.5 -11.5 L 1.5 -8 Z" fill="#15803d" />
        <ellipse cx="0" cy="1.5" rx="10.5" ry="8.5" fill="#f97316" stroke="#431407" strokeWidth="1.1" />
        <ellipse cx="0" cy="1.5" rx="5.5" ry="8.3" fill="none" stroke="#c2410c" strokeWidth="1" />
        <polygon points="-5,-2 -2,-2 -3.5,0.5" fill="#fef08a" />
        <polygon points="2,-2 5,-2 3.5,0.5" fill="#fef08a" />
        <path d="M -5 3.5 Q 0 7 5 3.5 L 3.5 5.2 L 1.5 4 L 0 5.5 L -1.5 4 L -3.5 5.2 Z" fill="#fef08a" />
      </>
    );
  }

  if (pieceStyle === 'corazon') {
    return renderThemedPiece(
      <>
        <circle r={11.5} fill="none" stroke="#fbcfe8" strokeWidth={1.1} strokeOpacity={0.85} />
        <path
          d="M 0 8.5 C -11 1.5 -10.5 -7.5 -4.5 -8.2 C -1.8 -8.5 0 -6.2 0 -4.8 C 0 -6.2 1.8 -8.5 4.5 -8.2 C 10.5 -7.5 11 1.5 0 8.5 Z"
          fill="#ff2e63"
          stroke="#ffffff"
          strokeWidth={1.4}
          strokeLinejoin="round"
        />
        <circle cx="-3.5" cy="-3.8" r="1.5" fill="#ffffff" fillOpacity={0.75} />
      </>
    );
  }

  if (pieceStyle === 'rosa_madre') {
    return renderThemedPiece(
      <>
        <ellipse cx="-6.5" cy="5.5" rx="4.5" ry="2.5" fill="#16a34a" transform="rotate(-25 -6.5 5.5)" />
        <ellipse cx="6.5" cy="5.5" rx="4.5" ry="2.5" fill="#16a34a" transform="rotate(25 6.5 5.5)" />
        <circle cx="0" cy="-4.5" r="4.8" fill="#f472b6" stroke="#ffffff" strokeWidth="0.9" />
        <circle cx="4.8" cy="-0.5" r="4.8" fill="#f472b6" stroke="#ffffff" strokeWidth="0.9" />
        <circle cx="-4.8" cy="-0.5" r="4.8" fill="#f472b6" stroke="#ffffff" strokeWidth="0.9" />
        <circle cx="3" cy="4.2" r="4.5" fill="#ec4899" stroke="#ffffff" strokeWidth="0.9" />
        <circle cx="-3" cy="4.2" r="4.5" fill="#ec4899" stroke="#ffffff" strokeWidth="0.9" />
        <circle cx="0" cy="0.2" r="3.5" fill="#ffd166" stroke="#b45309" strokeWidth="0.7" />
      </>
    );
  }

  if (pieceStyle === 'corbata_padre') {
    return renderThemedPiece(
      <>
        <circle r={11} fill="#0f172a" fillOpacity={0.9} />
        <path
          d="M 0 -2.5 C -3 -5.5 -7.5 -4.5 -8 -1 C -6 -0.2 -3.5 -0.8 0 -1.5 C 3.5 -0.8 6 -0.2 8 -1 C 7.5 -4.5 3 -5.5 0 -2.5 Z"
          fill="#f8fafc"
        />
        <polygon points="-7.5,2 -1,5 -7.5,8" fill="#ffd166" />
        <polygon points="7.5,2 1,5 7.5,8" fill="#ffd166" />
        <circle cx="0" cy="5" r="2.2" fill="#f59e0b" stroke="#ffffff" strokeWidth="0.7" />
      </>
    );
  }

  if (pieceStyle === 'globo_nino') {
    return renderThemedPiece(
      <>
        <polygon points="-6,4 -9.5,8 -3.5,6.5" fill="#ff4d5e" stroke="#ffffff" strokeWidth="0.7" />
        <polygon points="6,4 9.5,8 3.5,6.5" fill="#ff4d5e" stroke="#ffffff" strokeWidth="0.7" />
        <path d="M 0 -11 C 5 -5 5 3 3.5 6.5 L -3.5 6.5 C -5 3 -5 -5 0 -11 Z" fill="#ffffff" stroke="#1e293b" strokeWidth="0.8" />
        <path d="M 0 -11 C 2.5 -7.5 3 -5 3.3 -4 L -3.3 -4 C -3 -5 -2.5 -7.5 0 -11 Z" fill="#ffd166" />
        <circle cx="0" cy="0" r="2.3" fill="#38bdf8" stroke="#0284c7" strokeWidth="0.7" />
        <polygon points="-2,6.5 2,6.5 0,10.5" fill="#f97316" />
      </>
    );
  }

  if (pieceStyle === 'copa_anonuevo') {
    return renderThemedPiece(
      <>
        <circle r={10.8} fill="#090d16" />
        <polygon points={starPoints(0, 0, 8.5, 3.2)} fill="#ffd166" />
        <circle cx="-6" cy="-5" r="1.4" fill="#ffffff" />
        <circle cx="6.5" cy="-4.5" r="1.2" fill="#fde047" />
        <circle cx="5" cy="6" r="1.4" fill="#ffffff" />
      </>
    );
  }

  if (pieceStyle === 'huevo_pascua') {
    return renderThemedPiece(
      <>
        <ellipse cx="-3.5" cy="-9" rx="2.3" ry="5" fill="#ffffff" stroke="#ec4899" strokeWidth="0.8" transform="rotate(-12 -3.5 -9)" />
        <ellipse cx="3.5" cy="-9" rx="2.3" ry="5" fill="#ffffff" stroke="#ec4899" strokeWidth="0.8" transform="rotate(12 3.5 -9)" />
        <ellipse cx="0" cy="1.8" rx="7.5" ry="9" fill="#fef08a" stroke="#ffffff" strokeWidth="1.2" />
        <path d="M -7 0 L -3.5 2.2 L 0 0 L 3.5 2.2 L 7 0" fill="none" stroke="#ec4899" strokeWidth="1.6" strokeLinecap="round" />
        <circle cx="0" cy="5.5" r="1.6" fill="#38bdf8" />
        <circle cx="-3.8" cy="-3.2" r="1.3" fill="#4ade80" />
        <circle cx="3.8" cy="-3.2" r="1.3" fill="#4ade80" />
      </>
    );
  }

  if (pieceStyle === 'escarapela') {
    return renderThemedPiece(
      <>
        <circle r={10.8} fill="#dc2626" stroke="#ffffff" strokeWidth="1.2" />
        <circle r={6.8} fill="#ffffff" />
        <circle r={3.6} fill="#dc2626" />
        <circle r={1.8} fill="#ffd166" />
      </>
    );
  }

  if (pieceStyle === 'peon') {
    return (
      <g transform={`scale(${scale})`}>
        <ellipse cx="0" cy="9.6" rx="13.8" ry="6.4" fill="#000000" fillOpacity={0.3} />
        <ellipse cx="0" cy="7.5" rx="13.6" ry="7" fill="#050811" />
        <ellipse cx="0" cy="7.5" rx="12.8" ry="6.2" fill={dark} stroke="#ffffff" strokeWidth="2.2" />
        <path
          d="M -8.8 6 L -4 -6.5 L 4 -6.5 L 8.8 6 Z"
          fill={`url(#${gradId})`}
          stroke="#ffffff"
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
        <circle cx="0" cy="-8.8" r="6.4" fill={hex} stroke="#ffffff" strokeWidth="2.1" />
        <circle cx="-1.8" cy="-10.3" r="2.1" fill="#ffffff" fillOpacity={0.78} />
      </g>
    );
  }

  if (pieceStyle === 'estrella') {
    return renderThemedPiece(
      <>
        <circle r={10.8} fill={dark} />
        <polygon
          points={starPoints(0, 0, 8.8, 3.8)}
          fill="#ffd166"
          stroke="#ffffff"
          strokeWidth={0.9}
        />
      </>
    );
  }

  if (pieceStyle === 'corona') {
    return renderThemedPiece(
      <>
        <circle r={10.8} fill={dark} />
        <path
          d="M -7.5 4 L -8.5 -4.5 L -3.5 -0.5 L 0 -7 L 3.5 -0.5 L 8.5 -4.5 L 7.5 4 Z"
          fill="#ffd166"
          stroke="#ffffff"
          strokeWidth={0.9}
          strokeLinejoin="round"
        />
        <rect x="-7.5" y="4.5" width="15" height="2.4" rx="1" fill="#ffd166" />
      </>
    );
  }

  if (pieceStyle === 'navidena') {
    return (
      <g transform={`scale(${scale})`}>
        <ellipse cx="0" cy="3.2" rx="15" ry="14" fill="#000000" fillOpacity={0.28} />
        <circle r={15.8} fill="#050811" />
        <circle r={14.8} fill={`url(#${gradId})`} stroke="#ffffff" strokeWidth={2.4} />
        <rect
          x="-3.5"
          y="-16.5"
          width="7"
          height="3.2"
          rx="1.2"
          fill="#ffd166"
          stroke="#7a5200"
          strokeWidth="0.7"
        />
        <circle cx="0" cy="-18" r="1.8" fill="none" stroke="#ffd166" strokeWidth="1.3" />
        <path
          d="M -10.5 1.5 Q 0 6.5 10.5 1.5"
          fill="none"
          stroke="#ffd166"
          strokeWidth={2}
          strokeLinecap="round"
        />
        <circle cx="-4.2" cy="-4.2" r="3" fill="#ffffff" fillOpacity={0.62} />
      </g>
    );
  }

  if (pieceStyle === 'copa_mundial') {
    return renderThemedPiece(
      <>
        <circle r={11.2} fill="#0f172a" />
        <path
          d="M -6 -7.5 H 6 L 4.5 -0.5 C 4 2.5 1.8 4 0 4.5 C -1.8 4 -4 2.5 -4.5 -0.5 Z"
          fill="#ffd166"
          stroke="#78350f"
          strokeWidth={0.8}
        />
        <path d="M -6 -6 C -9.5 -6 -9.5 -1 -5.2 -1 M 6 -6 C 9.5 -6 9.5 -1 5.2 -1" fill="none" stroke="#fde047" strokeWidth={1.3} />
        <rect x="-2" y="4.2" width="4" height="3.2" fill="#f59e0b" />
        <rect x="-5" y="7.2" width="10" height="2.4" rx="1" fill="#ffd166" stroke="#78350f" strokeWidth={0.6} />
      </>
    );
  }

  if (pieceStyle === 'bandera_estrella') {
    return renderThemedPiece(
      <>
        <circle r={10.8} fill="#0b132b" />
        <path d="M -8 5 Q -10 -1 -5 -6 M 8 5 Q 10 -1 5 -6" fill="none" stroke="#fde047" strokeWidth={1.6} strokeLinecap="round" />
        <polygon points={starPoints(0, -0.5, 7, 3)} fill="#ffffff" stroke="#ffd166" strokeWidth={0.9} />
      </>
    );
  }

  if (pieceStyle === 'balon_futbol') {
    return renderThemedPiece(
      <>
        <circle r={10.6} fill="#ffffff" stroke="#0f172a" strokeWidth={1.2} />
        <polygon points={starPoints(0, 0, 3.8, 3.5)} fill="#0f172a" />
        <path
          d="M 0 -3.8 V -10 M -3.6 -1.2 L -9.4 -3.2 M 3.6 -1.2 L 9.4 -3.2 M -2.3 3.1 L -6.2 8.2 M 2.3 3.1 L 6.2 8.2"
          stroke="#0f172a"
          strokeWidth={1.1}
        />
      </>
    );
  }

  if (pieceStyle === 'balon_basquet') {
    return renderThemedPiece(
      <>
        <circle r={10.6} fill="#f97316" stroke="#431407" strokeWidth={1.2} />
        <line x1="-10" y1="0" x2="10" y2="0" stroke="#431407" strokeWidth={1.1} />
        <line x1="0" y1="-10" x2="0" y2="10" stroke="#431407" strokeWidth={1.1} />
        <path d="M -6.5 -7.5 Q -1.5 0 -6.5 7.5 M 6.5 -7.5 Q 1.5 0 6.5 7.5" fill="none" stroke="#431407" strokeWidth={1.1} />
      </>
    );
  }

  if (pieceStyle === 'balon_voley') {
    return renderThemedPiece(
      <>
        <circle r={10.6} fill="#fde047" stroke="#1e3a8a" strokeWidth={1.2} />
        <path d="M -9.5 -3 Q 0 -7 9.5 -3 L 7 6 Q 0 1 -7 6 Z" fill="#2563eb" fillOpacity={0.85} />
        <path d="M -5 8.5 Q 0 2 5 8.5" fill="#ffffff" />
        <path d="M -9.5 -2 Q 0 2 9.5 -2 M 0 -10 V 10" fill="none" stroke="#ffffff" strokeWidth={1} />
      </>
    );
  }

  if (pieceStyle === 'raqueta_tenis') {
    return renderThemedPiece(
      <>
        <circle r={10.6} fill="#bef264" stroke="#365314" strokeWidth={1.2} />
        <path d="M -6 -7.5 Q -1 0 -6 7.5 M 6 -7.5 Q 1 0 6 7.5" fill="none" stroke="#ffffff" strokeWidth={1.6} strokeLinecap="round" />
      </>
    );
  }

  if (pieceStyle === 'esfera_ki') {
    return renderThemedPiece(
      <>
        <circle r={10.6} fill="#f97316" stroke="#fed7aa" strokeWidth={1.2} />
        <circle cx="-3.5" cy="-3.5" r="2.2" fill="#ffffff" fillOpacity={0.6} />
        <polygon points={starPoints(-3.2, -1.5, 2.2, 0.9)} fill="#dc2626" />
        <polygon points={starPoints(3.2, -1.5, 2.2, 0.9)} fill="#dc2626" />
        <polygon points={starPoints(-3.2, 3.8, 2.2, 0.9)} fill="#dc2626" />
        <polygon points={starPoints(3.2, 3.8, 2.2, 0.9)} fill="#dc2626" />
      </>
    );
  }

  if (pieceStyle === 'shuriken') {
    return renderThemedPiece(
      <>
        <circle r={10.6} fill="#0f172a" />
        <polygon
          points="0,-10.5 3.1,-3.1 10.5,0 3.1,3.1 0,10.5 -3.1,3.1 -10.5,0 -3.1,-3.1"
          fill="#e2e8f0"
          stroke="#475569"
          strokeWidth={1}
          strokeLinejoin="round"
        />
        <circle r={3} fill="#0f172a" stroke="#ffd166" strokeWidth={1.2} />
      </>
    );
  }

  if (pieceStyle === 'sable_galaxia') {
    return renderThemedPiece(
      <>
        <circle r={10.8} fill="#020617" />
        <line x1="-7" y1="7" x2="7" y2="-7" stroke="#38bdf8" strokeWidth={3} strokeLinecap="round" />
        <line x1="-7" y1="7" x2="7" y2="-7" stroke="#ffffff" strokeWidth={1.2} strokeLinecap="round" />
        <line x1="7" y1="7" x2="-7" y2="-7" stroke="#ef4444" strokeWidth={3} strokeLinecap="round" />
        <line x1="7" y1="7" x2="-7" y2="-7" stroke="#ffffff" strokeWidth={1.2} strokeLinecap="round" />
      </>
    );
  }

  if (pieceStyle === 'escudo_hero') {
    return renderThemedPiece(
      <>
        <circle r={10.6} fill="#dc2626" />
        <circle r={7.8} fill="#ffffff" />
        <circle r={5.2} fill="#1d4ed8" />
        <polygon points={starPoints(0, 0, 4.4, 1.8)} fill="#ffffff" />
      </>
    );
  }

  if (pieceStyle === 'sombrero_mago') {
    return renderThemedPiece(
      <>
        <circle r={10.8} fill="#1e1b4b" />
        <path d="M 0 -10 L -7 4 H 7 Z" fill="#6d28d9" stroke="#e9d5ff" strokeWidth={0.9} strokeLinejoin="round" />
        <ellipse cx="0" cy="4.5" rx="9.5" ry="2.6" fill="#4c1d95" stroke="#ffd166" strokeWidth={1} />
        <polygon points={starPoints(0, -2, 2.8, 1.1)} fill="#ffd166" />
      </>
    );
  }

  if (pieceStyle === 'medalla_plata') {
    return renderThemedPiece(
      <>
        <circle r={10.8} fill="#1e293b" stroke="#cbd5e1" strokeWidth={1.2} />
        <polygon points={starPoints(0, -1, 7.6, 3.2)} fill="#f8fafc" stroke="#94a3b8" strokeWidth={0.8} />
        <path d="M -5 7 L 0 4 L 5 7" fill="none" stroke="#38bdf8" strokeWidth={1.8} strokeLinecap="round" />
      </>
    );
  }

  if (pieceStyle === 'guante_box') {
    return renderThemedPiece(
      <>
        <circle r={10.8} fill="#0f172a" />
        <path
          d="M -6 -2 C -7 -8 5 -9 7 -3 C 8 1 5 4 2 4 H -4 C -6 4 -7 1 -6 -2 Z"
          fill="#dc2626"
          stroke="#ffffff"
          strokeWidth={1.1}
        />
        <circle cx="-5.5" cy="0.5" r="2.6" fill="#ef4444" stroke="#ffffff" strokeWidth={0.9} />
        <rect x="-4.5" y="4" width="7.5" height="3.5" rx="1" fill="#ffd166" stroke="#78350f" strokeWidth={0.6} />
      </>
    );
  }

  if (pieceStyle === 'espada_pirata') {
    return renderThemedPiece(
      <>
        <circle r={10.8} fill="#0b132b" />
        <line x1="-6.5" y1="6.5" x2="7.5" y2="-7.5" stroke="#e2e8f0" strokeWidth={2.8} strokeLinecap="round" />
        <line x1="-2.5" y1="6.5" x2="-6.5" y2="2.5" stroke="#ffd166" strokeWidth={2.2} strokeLinecap="round" />
        <circle cx="0" cy="-1.5" r="2.3" fill="#ffffff" fillOpacity={0.35} />
      </>
    );
  }

  if (pieceStyle === 'katana') {
    return renderThemedPiece(
      <>
        <circle r={10.8} fill="#111827" />
        <path d="M -7 7 Q -1 1 7.5 -7.5 L 6 -8.5 Q -2 -1 -8 5.8 Z" fill="#f8fafc" stroke="#94a3b8" strokeWidth={0.5} />
        <rect x="-5.5" y="2.5" width="4.5" height="1.6" rx="0.6" fill="#ffd166" transform="rotate(45 -3.2 3.3)" />
        <line x1="-7.5" y1="7.5" x2="-4" y2="4" stroke="#dc2626" strokeWidth={2.4} strokeLinecap="round" />
      </>
    );
  }

  if (pieceStyle === 'mascara_terror') {
    return renderThemedPiece(
      <>
        <circle r={10.8} fill="#18181b" />
        <path d="M -6.5 -6 C -6.5 -9.5 6.5 -9.5 6.5 -6 L 5 6 C 3.5 9 -3.5 9 -5 6 Z" fill="#f8fafc" stroke="#dc2626" strokeWidth={1} />
        <ellipse cx="-2.6" cy="-1.5" rx="1.6" ry="2.2" fill="#09090b" />
        <ellipse cx="2.6" cy="-1.5" rx="1.6" ry="2.2" fill="#09090b" />
        <ellipse cx="0" cy="4.2" rx="1.5" ry="2.8" fill="#09090b" />
      </>
    );
  }

  if (pieceStyle === 'sombrero_vaquero') {
    return renderThemedPiece(
      <>
        <circle r={10.8} fill="#451a03" />
        <path d="M -5 1 L -3.5 -6 L 0 -4.5 L 3.5 -6 L 5 1 Z" fill="#b45309" stroke="#fef3c7" strokeWidth={0.9} />
        <ellipse cx="0" cy="2" rx="9.5" ry="2.6" fill="#92400e" stroke="#ffd166" strokeWidth={1.1} />
        <rect x="-4.5" y="-0.6" width="9" height="1.6" fill="#ffd166" />
      </>
    );
  }

  // Default: clasica (rich saturated enamel + dark rim + bright ring + crisp core)
  return (
    <g transform={`scale(${scale})`}>
      <ellipse cx="0" cy="3.2" rx="15" ry="14" fill="#000000" fillOpacity={0.28} />
      <circle r={15.8} fill="#050811" />
      <circle r={14.9} fill={`url(#${gradId})`} stroke="#ffffff" strokeWidth={2.3} />
      <circle r={9.6} fill="none" stroke="#ffffff" strokeOpacity={0.62} strokeWidth={1.4} />
      <circle r={5.4} fill={light} fillOpacity={0.8} stroke={dark} strokeOpacity={0.7} strokeWidth={1} />
      <circle cx="-4.6" cy="-5.2" r="2.3" fill="#ffffff" fillOpacity={0.75} />
    </g>
  );
});

interface ThemePalette {
  outerWrap: string;
  innerBorder: string;
  boardFill: string;
  cellFill: string;
  cellStroke: string;
  starCellFill: string;
  starCellStroke: string;
  starIconColor: string;
  quadInnerFill: string;
  quadInnerStroke: string;
  quadFillOpacity: number;
  centerCircleFill: string;
  centerCircleStroke: string;
}

const BOARD_THEMES: Record<BoardThemeId, ThemePalette> = {
  navidad: {
    outerWrap: 'from-[#d61a3c] via-[#9e0b22] to-[#0c6b3f] ring-[#ffd166]/85',
    innerBorder: 'bg-[#fffaf0] ring-[#d99b1e]/55',
    boardFill: '#fff7e8',
    cellFill: '#fffdf7',
    cellStroke: '#d6c192',
    starCellFill: '#fde68a',
    starCellStroke: '#d97706',
    starIconColor: '#b45309',
    quadInnerFill: '#fffdf9',
    quadInnerStroke: '#ffffff',
    quadFillOpacity: 0.94,
    centerCircleFill: '#06301f',
    centerCircleStroke: '#ffd166',
  },
  halloween: {
    outerWrap: 'from-[#581c87] via-[#3b0764] to-[#1e1b4b] ring-[#f97316]/80',
    innerBorder: 'bg-[#1f1235] ring-[#fb923c]/40',
    boardFill: '#24143f',
    cellFill: '#321c54',
    cellStroke: '#6d28d9',
    starCellFill: '#f97316',
    starCellStroke: '#fed7aa',
    starIconColor: '#fef08a',
    quadInnerFill: '#180c2c',
    quadInnerStroke: '#fb923c',
    quadFillOpacity: 0.78,
    centerCircleFill: '#1e1b4b',
    centerCircleStroke: '#f97316',
  },
  san_valentin: {
    outerWrap: 'from-[#ec4899] via-[#be185d] to-[#9f1239] ring-[#fbcfe8]/85',
    innerBorder: 'bg-[#fff1f2] ring-[#f43f5e]/40',
    boardFill: '#fff1f2',
    cellFill: '#ffffff',
    cellStroke: '#fda4af',
    starCellFill: '#ffe4e6',
    starCellStroke: '#fb7185',
    starIconColor: '#e11d48',
    quadInnerFill: '#fff5f7',
    quadInnerStroke: '#ffffff',
    quadFillOpacity: 0.88,
    centerCircleFill: '#9f1239',
    centerCircleStroke: '#fbcfe8',
  },
  dia_madre: {
    outerWrap: 'from-[#db2777] via-[#9d174d] to-[#831843] ring-[#fde68a]/80',
    innerBorder: 'bg-[#fdf2f8] ring-[#f472b6]/40',
    boardFill: '#fdf2f8',
    cellFill: '#ffffff',
    cellStroke: '#f9a8d4',
    starCellFill: '#fef3c7',
    starCellStroke: '#f59e0b',
    starIconColor: '#db2777',
    quadInnerFill: '#ffffff',
    quadInnerStroke: '#f472b6',
    quadFillOpacity: 0.86,
    centerCircleFill: '#831843',
    centerCircleStroke: '#fde68a',
  },
  dia_padre: {
    outerWrap: 'from-[#1e3a8a] via-[#172554] to-[#0f172a] ring-[#fbbf24]/75',
    innerBorder: 'bg-[#f8fafc] ring-[#1e40af]/35',
    boardFill: '#f1f5f9',
    cellFill: '#ffffff',
    cellStroke: '#94a3b8',
    starCellFill: '#fef3c7',
    starCellStroke: '#d97706',
    starIconColor: '#b45309',
    quadInnerFill: '#0f172a',
    quadInnerStroke: '#fbbf24',
    quadFillOpacity: 0.9,
    centerCircleFill: '#0f172a',
    centerCircleStroke: '#fbbf24',
  },
  dia_nino: {
    outerWrap: 'from-[#0ea5e9] via-[#6366f1] to-[#ec4899] ring-[#fde047]/85',
    innerBorder: 'bg-[#f0f9ff] ring-[#38bdf8]/45',
    boardFill: '#f0f9ff',
    cellFill: '#ffffff',
    cellStroke: '#7dd3fc',
    starCellFill: '#fef08a',
    starCellStroke: '#f59e0b',
    starIconColor: '#f97316',
    quadInnerFill: '#ffffff',
    quadInnerStroke: '#38bdf8',
    quadFillOpacity: 0.9,
    centerCircleFill: '#4f46e5',
    centerCircleStroke: '#fde047',
  },
  ano_nuevo: {
    outerWrap: 'from-[#422006] via-[#1c1917] to-[#09090b] ring-[#ffd166]/85',
    innerBorder: 'bg-[#111113] ring-[#fbbf24]/45',
    boardFill: '#09090b',
    cellFill: '#18181b',
    cellStroke: '#ca8a04',
    starCellFill: '#422006',
    starCellStroke: '#ffd166',
    starIconColor: '#ffd166',
    quadInnerFill: '#141417',
    quadInnerStroke: '#ffd166',
    quadFillOpacity: 0.72,
    centerCircleFill: '#18181b',
    centerCircleStroke: '#ffd166',
  },
  pascua: {
    outerWrap: 'from-[#a855f7] via-[#ec4899] to-[#14b8a6] ring-[#fef08a]/85',
    innerBorder: 'bg-[#fefce8] ring-[#c084fc]/45',
    boardFill: '#f7fee7',
    cellFill: '#ffffff',
    cellStroke: '#d9f99d',
    starCellFill: '#fae8ff',
    starCellStroke: '#d946ef',
    starIconColor: '#c026d3',
    quadInnerFill: '#fffbeb',
    quadInnerStroke: '#f472b6',
    quadFillOpacity: 0.72,
    centerCircleFill: '#7e22ce',
    centerCircleStroke: '#fef08a',
  },
  fiestas_patrias: {
    outerWrap: 'from-[#dc2626] via-[#ffffff] to-[#dc2626] ring-[#ffd166]/85',
    innerBorder: 'bg-[#fffbeb] ring-[#dc2626]/40',
    boardFill: '#fffbeb',
    cellFill: '#ffffff',
    cellStroke: '#fca5a5',
    starCellFill: '#fee2e2',
    starCellStroke: '#dc2626',
    starIconColor: '#b91c1c',
    quadInnerFill: '#ffffff',
    quadInnerStroke: '#dc2626',
    quadFillOpacity: 0.75,
    centerCircleFill: '#b91c1c',
    centerCircleStroke: '#ffd166',
  },
  frostvale: {
    outerWrap: 'from-[#38bdf8] via-[#0284c7] to-[#0c4a6e] ring-[#e0f2fe]/80',
    innerBorder: 'bg-[#f0f9ff] ring-[#7dd3fc]/50',
    boardFill: '#e0f2fe',
    cellFill: '#ffffff',
    cellStroke: '#bae6fd',
    starCellFill: '#dbeafe',
    starCellStroke: '#38bdf8',
    starIconColor: '#0284c7',
    quadInnerFill: '#f8fafc',
    quadInnerStroke: '#7dd3fc',
    quadFillOpacity: 0.85,
    centerCircleFill: '#0369a1',
    centerCircleStroke: '#e0f2fe',
  },
  campout: {
    outerWrap: 'from-[#365314] via-[#14532d] to-[#052e16] ring-[#a3e635]/60',
    innerBorder: 'bg-[#1a2e1a] ring-[#65a30d]/40',
    boardFill: '#1e3522',
    cellFill: '#f5efe0',
    cellStroke: '#6b705c',
    starCellFill: '#fde68a',
    starCellStroke: '#d97706',
    starIconColor: '#b45309',
    quadInnerFill: '#142617',
    quadInnerStroke: '#84cc16',
    quadFillOpacity: 0.78,
    centerCircleFill: '#451a03',
    centerCircleStroke: '#fbbf24',
  },
  oceano: {
    outerWrap: 'from-[#06b6d4] via-[#0891b2] to-[#0e7490] ring-[#fde68a]/80',
    innerBorder: 'bg-[#fef3c7] ring-[#38bdf8]/40',
    boardFill: '#fef3c7',
    cellFill: '#fffbeb',
    cellStroke: '#fcd34d',
    starCellFill: '#cffafe',
    starCellStroke: '#06b6d4',
    starIconColor: '#0891b2',
    quadInnerFill: '#ecfeff',
    quadInnerStroke: '#22d3ee',
    quadFillOpacity: 0.85,
    centerCircleFill: '#0e7490',
    centerCircleStroke: '#fef08a',
  },
  jardin: {
    outerWrap: 'from-[#22c55e] via-[#15803d] to-[#166534] ring-[#bbf7d0]/75',
    innerBorder: 'bg-[#f7fee7] ring-[#4ade80]/45',
    boardFill: '#ecfccb',
    cellFill: '#ffffff',
    cellStroke: '#bef264',
    starCellFill: '#fef08a',
    starCellStroke: '#65a30d',
    starIconColor: '#65a30d',
    quadInnerFill: '#f7fee7',
    quadInnerStroke: '#86efac',
    quadFillOpacity: 0.85,
    centerCircleFill: '#166534',
    centerCircleStroke: '#fde047',
  },
  neon: {
    outerWrap: 'from-[#1e1b4b] via-[#0f172a] to-[#020617] ring-[#22d3ee]/75',
    innerBorder: 'bg-[#030712] ring-[#38bdf8]/40',
    boardFill: '#030712',
    cellFill: '#0b1120',
    cellStroke: '#1d4ed8',
    starCellFill: '#1e1b4b',
    starCellStroke: '#22d3ee',
    starIconColor: '#22d3ee',
    quadInnerFill: '#070d1f',
    quadInnerStroke: '#38bdf8',
    quadFillOpacity: 0.68,
    centerCircleFill: '#020617',
    centerCircleStroke: '#22d3ee',
  },
  madera: {
    outerWrap: 'from-[#8f5b2b] via-[#6e421b] to-[#4f2e12] ring-[#e3b778]/70',
    innerBorder: 'bg-[#e7c697] ring-[#5e3817]/40',
    boardFill: '#e8c896',
    cellFill: '#f3dcb4',
    cellStroke: '#8d5b2d',
    starCellFill: '#e2ba78',
    starCellStroke: '#73441b',
    starIconColor: '#73441b',
    quadInnerFill: '#f7e5c4',
    quadInnerStroke: '#7d4d23',
    quadFillOpacity: 0.9,
    centerCircleFill: '#5c3413',
    centerCircleStroke: '#f7e5c4',
  },
  estrellas: {
    outerWrap: 'from-[#d62828] via-[#2a9d8f] to-[#264653] ring-white/60',
    innerBorder: 'bg-white ring-slate-300',
    boardFill: '#ffffff',
    cellFill: '#ffffff',
    cellStroke: '#cbd5e1',
    starCellFill: '#fef9c3',
    starCellStroke: '#eab308',
    starIconColor: '#ca8a04',
    quadInnerFill: '#ffffff',
    quadInnerStroke: '#ffffff',
    quadFillOpacity: 0.96,
    centerCircleFill: '#ffffff',
    centerCircleStroke: '#1e293b',
  },
  magnetico: {
    outerWrap: 'from-[#284b9e] via-[#1b3678] to-[#132657] ring-[#93c5fd]/65',
    innerBorder: 'bg-[#f8fafc] ring-[#1e3a8a]/30',
    boardFill: '#f1f5f9',
    cellFill: '#ffffff',
    cellStroke: '#94a3b8',
    starCellFill: '#dbeafe',
    starCellStroke: '#3b82f6',
    starIconColor: '#2563eb',
    quadInnerFill: '#ffffff',
    quadInnerStroke: '#334155',
    quadFillOpacity: 0.95,
    centerCircleFill: '#1e3a8a',
    centerCircleStroke: '#ffd166',
  },
  negro: {
    outerWrap: 'from-[#1f242d] via-[#111419] to-[#06080a] ring-[#ffd166]/50',
    innerBorder: 'bg-[#0e1116] ring-white/20',
    boardFill: '#0e1116',
    cellFill: '#ffffff',
    cellStroke: '#1a1f28',
    starCellFill: '#e2e8f0',
    starCellStroke: '#0e1116',
    starIconColor: '#0f172a',
    quadInnerFill: '#181d26',
    quadInnerStroke: '#ffffff',
    quadFillOpacity: 0.92,
    centerCircleFill: '#0e1116',
    centerCircleStroke: '#ffffff',
  },
  fuego_infernal: {
    outerWrap: 'from-[#f97316] via-[#dc2626] to-[#450a0a] ring-[#fde047]/85',
    innerBorder: 'bg-[#1c0705] ring-[#fb923c]/55',
    boardFill: '#1a0604',
    cellFill: '#3b1109',
    cellStroke: '#c2410c',
    starCellFill: '#ea580c',
    starCellStroke: '#fde047',
    starIconColor: '#fef08a',
    quadInnerFill: '#240905',
    quadInnerStroke: '#fb923c',
    quadFillOpacity: 0.78,
    centerCircleFill: '#450a0a',
    centerCircleStroke: '#fde047',
  },
  tormenta_rayo: {
    outerWrap: 'from-[#0284c7] via-[#1d4ed8] to-[#090d2c] ring-[#7dd3fc]/85',
    innerBorder: 'bg-[#050b24] ring-[#38bdf8]/55',
    boardFill: '#050b24',
    cellFill: '#0f1b45',
    cellStroke: '#2563eb',
    starCellFill: '#1e3a8a',
    starCellStroke: '#fde047',
    starIconColor: '#fde047',
    quadInnerFill: '#081236',
    quadInnerStroke: '#38bdf8',
    quadFillOpacity: 0.76,
    centerCircleFill: '#0c1a4b',
    centerCircleStroke: '#fde047',
  },
  galaxia_oro: {
    outerWrap: 'from-[#6d28d9] via-[#1e1b4b] to-[#090817] ring-[#ffd166]/85',
    innerBorder: 'bg-[#09071a] ring-[#ffd166]/45',
    boardFill: '#09071a',
    cellFill: '#19143d',
    cellStroke: '#6d28d9',
    starCellFill: '#3b0764',
    starCellStroke: '#ffd166',
    starIconColor: '#ffd166',
    quadInnerFill: '#120e2e',
    quadInnerStroke: '#ffd166',
    quadFillOpacity: 0.74,
    centerCircleFill: '#1e1b4b',
    centerCircleStroke: '#ffd166',
  },
  estadio: {
    outerWrap: 'from-[#38bdf8] via-[#0284c7] to-[#0f172a] ring-[#7dd3fc]/85',
    innerBorder: 'bg-[#095d38] ring-[#38bdf8]/55',
    boardFill: '#0b7d4b',
    cellFill: '#10b981',
    cellStroke: '#064e3b',
    starCellFill: '#f8fafc',
    starCellStroke: '#0284c7',
    starIconColor: '#0284c7',
    quadInnerFill: '#16a34a',
    quadInnerStroke: '#ffffff',
    quadFillOpacity: 0.92,
    centerCircleFill: '#0f172a',
    centerCircleStroke: '#ffd166',
  },
  basquet: {
    outerWrap: 'from-[#ea580c] via-[#9a3412] to-[#1c1917] ring-[#fdba74]/80',
    innerBorder: 'bg-[#d97706] ring-[#7c2d12]/50',
    boardFill: '#e08e45',
    cellFill: '#f5cda7',
    cellStroke: '#9a3412',
    starCellFill: '#fed7aa',
    starCellStroke: '#ea580c',
    starIconColor: '#c2410c',
    quadInnerFill: '#b45309',
    quadInnerStroke: '#ffffff',
    quadFillOpacity: 0.85,
    centerCircleFill: '#7c2d12',
    centerCircleStroke: '#fed7aa',
  },
  voley: {
    outerWrap: 'from-[#0284c7] via-[#0369a1] to-[#eab308] ring-[#fef08a]/85',
    innerBorder: 'bg-[#fef3c7] ring-[#0284c7]/45',
    boardFill: '#fef3c7',
    cellFill: '#ffffff',
    cellStroke: '#7dd3fc',
    starCellFill: '#dbeafe',
    starCellStroke: '#0284c7',
    starIconColor: '#0369a1',
    quadInnerFill: '#0ea5e9',
    quadInnerStroke: '#fef08a',
    quadFillOpacity: 0.86,
    centerCircleFill: '#0369a1',
    centerCircleStroke: '#fef08a',
  },
  tenis: {
    outerWrap: 'from-[#15803d] via-[#166534] to-[#c2410c] ring-[#bef264]/85',
    innerBorder: 'bg-[#166534] ring-[#bef264]/50',
    boardFill: '#15803d',
    cellFill: '#ecfccb',
    cellStroke: '#166534',
    starCellFill: '#d9f99d',
    starCellStroke: '#65a30d',
    starIconColor: '#4d7c0f',
    quadInnerFill: '#14532d',
    quadInnerStroke: '#ffffff',
    quadFillOpacity: 0.85,
    centerCircleFill: '#365314',
    centerCircleStroke: '#bef264',
  },
  mundial_oro: {
    outerWrap: 'from-[#fbbf24] via-[#b45309] to-[#0f172a] ring-[#fef08a]/90',
    innerBorder: 'bg-[#0b132b] ring-[#ffd166]/65',
    boardFill: '#091124',
    cellFill: '#172554',
    cellStroke: '#d97706',
    starCellFill: '#ffd166',
    starCellStroke: '#fffbeb',
    starIconColor: '#78350f',
    quadInnerFill: '#111b36',
    quadInnerStroke: '#ffd166',
    quadFillOpacity: 0.82,
    centerCircleFill: '#111b36',
    centerCircleStroke: '#ffd166',
  },
  bandera_peru: {
    outerWrap: 'from-[#dc2626] via-[#ffffff] to-[#dc2626] ring-[#ffd166]/85',
    innerBorder: 'bg-[#fffbfb] ring-[#dc2626]/45',
    boardFill: '#ffffff',
    cellFill: '#fff5f5',
    cellStroke: '#fca5a5',
    starCellFill: '#fee2e2',
    starCellStroke: '#dc2626',
    starIconColor: '#b91c1c',
    quadInnerFill: '#ffffff',
    quadInnerStroke: '#dc2626',
    quadFillOpacity: 0.9,
    centerCircleFill: '#b91c1c',
    centerCircleStroke: '#ffd166',
  },
  bandera_argentina: {
    outerWrap: 'from-[#38bdf8] via-[#ffffff] to-[#38bdf8] ring-[#fbbf24]/85',
    innerBorder: 'bg-[#f0f9ff] ring-[#38bdf8]/45',
    boardFill: '#f0f9ff',
    cellFill: '#ffffff',
    cellStroke: '#7dd3fc',
    starCellFill: '#fef3c7',
    starCellStroke: '#f59e0b',
    starIconColor: '#d97706',
    quadInnerFill: '#ffffff',
    quadInnerStroke: '#38bdf8',
    quadFillOpacity: 0.9,
    centerCircleFill: '#0284c7',
    centerCircleStroke: '#fde047',
  },
  bandera_brasil: {
    outerWrap: 'from-[#16a34a] via-[#eab308] to-[#1d4ed8] ring-[#fde047]/85',
    innerBorder: 'bg-[#f0fdf4] ring-[#16a34a]/45',
    boardFill: '#dcfce7',
    cellFill: '#ffffff',
    cellStroke: '#4ade80',
    starCellFill: '#fef08a',
    starCellStroke: '#16a34a',
    starIconColor: '#15803d',
    quadInnerFill: '#16a34a',
    quadInnerStroke: '#fde047',
    quadFillOpacity: 0.9,
    centerCircleFill: '#1e3a8a',
    centerCircleStroke: '#fde047',
  },
  bandera_espana: {
    outerWrap: 'from-[#dc2626] via-[#facc15] to-[#b91c1c] ring-[#fde047]/85',
    innerBorder: 'bg-[#fffbeb] ring-[#dc2626]/45',
    boardFill: '#fef9c3',
    cellFill: '#ffffff',
    cellStroke: '#f59e0b',
    starCellFill: '#fee2e2',
    starCellStroke: '#dc2626',
    starIconColor: '#b91c1c',
    quadInnerFill: '#ffffff',
    quadInnerStroke: '#dc2626',
    quadFillOpacity: 0.9,
    centerCircleFill: '#b91c1c',
    centerCircleStroke: '#facc15',
  },
  bandera_mexico: {
    outerWrap: 'from-[#15803d] via-[#ffffff] to-[#dc2626] ring-[#fde047]/80',
    innerBorder: 'bg-[#f8fafc] ring-[#15803d]/45',
    boardFill: '#f8fafc',
    cellFill: '#ffffff',
    cellStroke: '#86efac',
    starCellFill: '#fee2e2',
    starCellStroke: '#dc2626',
    starIconColor: '#15803d',
    quadInnerFill: '#ffffff',
    quadInnerStroke: '#15803d',
    quadFillOpacity: 0.9,
    centerCircleFill: '#15803d',
    centerCircleStroke: '#ffd166',
  },
  bandera_colombia: {
    outerWrap: 'from-[#facc15] via-[#1d4ed8] to-[#dc2626] ring-[#fef08a]/85',
    innerBorder: 'bg-[#fefce8] ring-[#2563eb]/40',
    boardFill: '#fefce8',
    cellFill: '#ffffff',
    cellStroke: '#93c5fd',
    starCellFill: '#fef08a',
    starCellStroke: '#1d4ed8',
    starIconColor: '#dc2626',
    quadInnerFill: '#ffffff',
    quadInnerStroke: '#1d4ed8',
    quadFillOpacity: 0.9,
    centerCircleFill: '#1d4ed8',
    centerCircleStroke: '#facc15',
  },
  bandera_japon: {
    outerWrap: 'from-[#ffffff] via-[#fee2e2] to-[#dc2626] ring-[#f43f5e]/75',
    innerBorder: 'bg-[#ffffff] ring-[#e11d48]/35',
    boardFill: '#fffafa',
    cellFill: '#ffffff',
    cellStroke: '#fecdd3',
    starCellFill: '#ffe4e6',
    starCellStroke: '#e11d48',
    starIconColor: '#be123c',
    quadInnerFill: '#ffffff',
    quadInnerStroke: '#e11d48',
    quadFillOpacity: 0.9,
    centerCircleFill: '#dc2626',
    centerCircleStroke: '#ffffff',
  },
  bandera_francia: {
    outerWrap: 'from-[#1d4ed8] via-[#ffffff] to-[#dc2626] ring-[#93c5fd]/80',
    innerBorder: 'bg-[#f8fafc] ring-[#1d4ed8]/35',
    boardFill: '#f1f5f9',
    cellFill: '#ffffff',
    cellStroke: '#cbd5e1',
    starCellFill: '#dbeafe',
    starCellStroke: '#1d4ed8',
    starIconColor: '#dc2626',
    quadInnerFill: '#ffffff',
    quadInnerStroke: '#1d4ed8',
    quadFillOpacity: 0.9,
    centerCircleFill: '#1e3a8a',
    centerCircleStroke: '#ffffff',
  },
  bandera_alemania: {
    outerWrap: 'from-[#111827] via-[#dc2626] to-[#facc15] ring-[#fde047]/80',
    innerBorder: 'bg-[#18181b] ring-[#facc15]/45',
    boardFill: '#111113',
    cellFill: '#27272a',
    cellStroke: '#ef4444',
    starCellFill: '#facc15',
    starCellStroke: '#111827',
    starIconColor: '#991b1b',
    quadInnerFill: '#18181b',
    quadInnerStroke: '#facc15',
    quadFillOpacity: 0.82,
    centerCircleFill: '#111827',
    centerCircleStroke: '#facc15',
  },
  bandera_italia: {
    outerWrap: 'from-[#16a34a] via-[#ffffff] to-[#dc2626] ring-[#bbf7d0]/85',
    innerBorder: 'bg-[#f8fafc] ring-[#16a34a]/40',
    boardFill: '#f8fafc',
    cellFill: '#ffffff',
    cellStroke: '#bbf7d0',
    starCellFill: '#dcfce7',
    starCellStroke: '#16a34a',
    starIconColor: '#dc2626',
    quadInnerFill: '#ffffff',
    quadInnerStroke: '#16a34a',
    quadFillOpacity: 0.9,
    centerCircleFill: '#16a34a',
    centerCircleStroke: '#ffffff',
  },
  bandera_eeuu: {
    outerWrap: 'from-[#1e3a8a] via-[#dc2626] to-[#0f172a] ring-[#ffffff]/80',
    innerBorder: 'bg-[#0f172a] ring-[#ef4444]/45',
    boardFill: '#0f172a',
    cellFill: '#f8fafc',
    cellStroke: '#dc2626',
    starCellFill: '#1e3a8a',
    starCellStroke: '#ffffff',
    starIconColor: '#ffffff',
    quadInnerFill: '#172554',
    quadInnerStroke: '#ffffff',
    quadFillOpacity: 0.82,
    centerCircleFill: '#1e3a8a',
    centerCircleStroke: '#ffffff',
  },
  anime_ki: {
    outerWrap: 'from-[#f97316] via-[#facc15] to-[#1e1b4b] ring-[#fde047]/90',
    innerBorder: 'bg-[#1c1008] ring-[#fb923c]/55',
    boardFill: '#1f1005',
    cellFill: '#fff7ed',
    cellStroke: '#fb923c',
    starCellFill: '#facc15',
    starCellStroke: '#ea580c',
    starIconColor: '#dc2626',
    quadInnerFill: '#2b1407',
    quadInnerStroke: '#facc15',
    quadFillOpacity: 0.82,
    centerCircleFill: '#7c2d12',
    centerCircleStroke: '#fde047',
  },
  anime_ninja: {
    outerWrap: 'from-[#991b1b] via-[#111827] to-[#09090b] ring-[#ef4444]/85',
    innerBorder: 'bg-[#09090b] ring-[#ef4444]/50',
    boardFill: '#09090b',
    cellFill: '#1f191a',
    cellStroke: '#dc2626',
    starCellFill: '#7f1d1d',
    starCellStroke: '#fca5a5',
    starIconColor: '#ffffff',
    quadInnerFill: '#141416',
    quadInnerStroke: '#ef4444',
    quadFillOpacity: 0.78,
    centerCircleFill: '#7f1d1d',
    centerCircleStroke: '#e2e8f0',
  },
  anime_mecha: {
    outerWrap: 'from-[#6d28d9] via-[#1e1b4b] to-[#22c55e] ring-[#4ade80]/85',
    innerBorder: 'bg-[#0d071c] ring-[#4ade80]/55',
    boardFill: '#0d071c',
    cellFill: '#1b1138',
    cellStroke: '#4ade80',
    starCellFill: '#2e1065',
    starCellStroke: '#4ade80',
    starIconColor: '#4ade80',
    quadInnerFill: '#130b29',
    quadInnerStroke: '#4ade80',
    quadFillOpacity: 0.78,
    centerCircleFill: '#2e1065',
    centerCircleStroke: '#4ade80',
  },
  peli_galaxia: {
    outerWrap: 'from-[#0284c7] via-[#020617] to-[#dc2626] ring-[#38bdf8]/85',
    innerBorder: 'bg-[#020617] ring-[#38bdf8]/45',
    boardFill: '#020617',
    cellFill: '#0f172a',
    cellStroke: '#38bdf8',
    starCellFill: '#1e293b',
    starCellStroke: '#f87171',
    starIconColor: '#38bdf8',
    quadInnerFill: '#080e1f',
    quadInnerStroke: '#38bdf8',
    quadFillOpacity: 0.76,
    centerCircleFill: '#020617',
    centerCircleStroke: '#38bdf8',
  },
  peli_super: {
    outerWrap: 'from-[#dc2626] via-[#1d4ed8] to-[#0f172a] ring-[#facc15]/85',
    innerBorder: 'bg-[#0f172a] ring-[#facc15]/50',
    boardFill: '#0f172a',
    cellFill: '#1e293b',
    cellStroke: '#3b82f6',
    starCellFill: '#dc2626',
    starCellStroke: '#facc15',
    starIconColor: '#ffffff',
    quadInnerFill: '#172554',
    quadInnerStroke: '#facc15',
    quadFillOpacity: 0.8,
    centerCircleFill: '#dc2626',
    centerCircleStroke: '#facc15',
  },
  peli_magia: {
    outerWrap: 'from-[#581c87] via-[#311042] to-[#0f0720] ring-[#ffd166]/85',
    innerBorder: 'bg-[#120826] ring-[#ffd166]/50',
    boardFill: '#120826',
    cellFill: '#241247',
    cellStroke: '#a855f7',
    starCellFill: '#3b0764',
    starCellStroke: '#ffd166',
    starIconColor: '#ffd166',
    quadInnerFill: '#1a0c36',
    quadInnerStroke: '#ffd166',
    quadFillOpacity: 0.78,
    centerCircleFill: '#3b0764',
    centerCircleStroke: '#ffd166',
  },
  peli_cine: {
    outerWrap: 'from-[#991b1b] via-[#450a0a] to-[#09090b] ring-[#ffd166]/85',
    innerBorder: 'bg-[#180707] ring-[#ffd166]/55',
    boardFill: '#1c0808',
    cellFill: '#fffbeb',
    cellStroke: '#b91c1c',
    starCellFill: '#ffd166',
    starCellStroke: '#7f1d1d',
    starIconColor: '#7f1d1d',
    quadInnerFill: '#2a0b0b',
    quadInnerStroke: '#ffd166',
    quadFillOpacity: 0.8,
    centerCircleFill: '#450a0a',
    centerCircleStroke: '#ffd166',
  },
  boxeo: {
    outerWrap: 'from-[#dc2626] via-[#0f172a] to-[#1d4ed8] ring-[#fbbf24]/85',
    innerBorder: 'bg-[#0b1222] ring-[#ef4444]/55',
    boardFill: '#0b1222',
    cellFill: '#1e293b',
    cellStroke: '#475569',
    starCellFill: '#dc2626',
    starCellStroke: '#ffd166',
    starIconColor: '#ffd166',
    quadInnerFill: '#111827',
    quadInnerStroke: '#fbbf24',
    quadFillOpacity: 0.8,
    centerCircleFill: '#7f1d1d',
    centerCircleStroke: '#ffd166',
  },
  natacion: {
    outerWrap: 'from-[#06b6d4] via-[#0284c7] to-[#0369a1] ring-[#bae6fd]/85',
    innerBorder: 'bg-[#e0f2fe] ring-[#38bdf8]/45',
    boardFill: '#e0f2fe',
    cellFill: '#ffffff',
    cellStroke: '#7dd3fc',
    starCellFill: '#bae6fd',
    starCellStroke: '#0284c7',
    starIconColor: '#0369a1',
    quadInnerFill: '#0284c7',
    quadInnerStroke: '#ffffff',
    quadFillOpacity: 0.85,
    centerCircleFill: '#0369a1',
    centerCircleStroke: '#e0f2fe',
  },
  ciclismo: {
    outerWrap: 'from-[#16a34a] via-[#eab308] to-[#0f172a] ring-[#fde047]/85',
    innerBorder: 'bg-[#f8fafc] ring-[#eab308]/45',
    boardFill: '#f1f5f9',
    cellFill: '#ffffff',
    cellStroke: '#94a3b8',
    starCellFill: '#fef08a',
    starCellStroke: '#ca8a04',
    starIconColor: '#a16207',
    quadInnerFill: '#334155',
    quadInnerStroke: '#fde047',
    quadFillOpacity: 0.86,
    centerCircleFill: '#1e293b',
    centerCircleStroke: '#fde047',
  },
  mundial_plata: {
    outerWrap: 'from-[#e2e8f0] via-[#475569] to-[#0f172a] ring-[#cbd5e1]/90',
    innerBorder: 'bg-[#0f172a] ring-[#94a3b8]/60',
    boardFill: '#0f172a',
    cellFill: '#1e293b',
    cellStroke: '#64748b',
    starCellFill: '#cbd5e1',
    starCellStroke: '#f8fafc',
    starIconColor: '#0f172a',
    quadInnerFill: '#162033',
    quadInnerStroke: '#cbd5e1',
    quadFillOpacity: 0.8,
    centerCircleFill: '#1e293b',
    centerCircleStroke: '#f8fafc',
  },
  bandera_chile: {
    outerWrap: 'from-[#1d4ed8] via-[#ffffff] to-[#dc2626] ring-[#ffffff]/85',
    innerBorder: 'bg-[#f8fafc] ring-[#1d4ed8]/40',
    boardFill: '#f8fafc',
    cellFill: '#ffffff',
    cellStroke: '#93c5fd',
    starCellFill: '#dbeafe',
    starCellStroke: '#1d4ed8',
    starIconColor: '#dc2626',
    quadInnerFill: '#ffffff',
    quadInnerStroke: '#1d4ed8',
    quadFillOpacity: 0.9,
    centerCircleFill: '#1e3a8a',
    centerCircleStroke: '#ffffff',
  },
  bandera_ecuador: {
    outerWrap: 'from-[#facc15] via-[#1d4ed8] to-[#dc2626] ring-[#fde047]/85',
    innerBorder: 'bg-[#fefce8] ring-[#eab308]/45',
    boardFill: '#fefce8',
    cellFill: '#ffffff',
    cellStroke: '#fde047',
    starCellFill: '#fef08a',
    starCellStroke: '#1d4ed8',
    starIconColor: '#dc2626',
    quadInnerFill: '#ffffff',
    quadInnerStroke: '#eab308',
    quadFillOpacity: 0.9,
    centerCircleFill: '#1d4ed8',
    centerCircleStroke: '#facc15',
  },
  bandera_uruguay: {
    outerWrap: 'from-[#0284c7] via-[#ffffff] to-[#0284c7] ring-[#fde047]/85',
    innerBorder: 'bg-[#f0f9ff] ring-[#0284c7]/40',
    boardFill: '#f0f9ff',
    cellFill: '#ffffff',
    cellStroke: '#7dd3fc',
    starCellFill: '#fef3c7',
    starCellStroke: '#f59e0b',
    starIconColor: '#d97706',
    quadInnerFill: '#ffffff',
    quadInnerStroke: '#0284c7',
    quadFillOpacity: 0.9,
    centerCircleFill: '#0284c7',
    centerCircleStroke: '#fde047',
  },
  bandera_corea: {
    outerWrap: 'from-[#ffffff] via-[#dc2626] to-[#1d4ed8] ring-[#93c5fd]/85',
    innerBorder: 'bg-[#f8fafc] ring-[#0f172a]/35',
    boardFill: '#ffffff',
    cellFill: '#f8fafc',
    cellStroke: '#cbd5e1',
    starCellFill: '#fee2e2',
    starCellStroke: '#dc2626',
    starIconColor: '#1d4ed8',
    quadInnerFill: '#ffffff',
    quadInnerStroke: '#1e293b',
    quadFillOpacity: 0.9,
    centerCircleFill: '#dc2626',
    centerCircleStroke: '#1d4ed8',
  },
  anime_pirata: {
    outerWrap: 'from-[#dc2626] via-[#0c4a6e] to-[#090d16] ring-[#ffd166]/85',
    innerBorder: 'bg-[#091526] ring-[#ffd166]/50',
    boardFill: '#081324',
    cellFill: '#132744',
    cellStroke: '#38bdf8',
    starCellFill: '#ffd166',
    starCellStroke: '#dc2626',
    starIconColor: '#7f1d1d',
    quadInnerFill: '#0f1d33',
    quadInnerStroke: '#ffd166',
    quadFillOpacity: 0.8,
    centerCircleFill: '#7f1d1d',
    centerCircleStroke: '#ffd166',
  },
  anime_samurai: {
    outerWrap: 'from-[#991b1b] via-[#1c1917] to-[#f472b6] ring-[#fda4af]/85',
    innerBorder: 'bg-[#171214] ring-[#ef4444]/45',
    boardFill: '#171113',
    cellFill: '#291d21',
    cellStroke: '#dc2626',
    starCellFill: '#fbcfe8',
    starCellStroke: '#be123c',
    starIconColor: '#9f1239',
    quadInnerFill: '#1f1518',
    quadInnerStroke: '#fda4af',
    quadFillOpacity: 0.8,
    centerCircleFill: '#881337',
    centerCircleStroke: '#fbcfe8',
  },
  peli_terror: {
    outerWrap: 'from-[#18181b] via-[#7f1d1d] to-[#09090b] ring-[#ef4444]/85',
    innerBorder: 'bg-[#09090b] ring-[#dc2626]/55',
    boardFill: '#09090b',
    cellFill: '#18181b',
    cellStroke: '#7f1d1d',
    starCellFill: '#991b1b',
    starCellStroke: '#fca5a5',
    starIconColor: '#f8fafc',
    quadInnerFill: '#12080a',
    quadInnerStroke: '#dc2626',
    quadFillOpacity: 0.78,
    centerCircleFill: '#450a0a',
    centerCircleStroke: '#ef4444',
  },
  peli_western: {
    outerWrap: 'from-[#b45309] via-[#78350f] to-[#451a03] ring-[#fde68a]/80',
    innerBorder: 'bg-[#fef3c7] ring-[#92400e]/45',
    boardFill: '#fde68a',
    cellFill: '#fffbeb',
    cellStroke: '#b45309',
    starCellFill: '#fcd34d',
    starCellStroke: '#78350f',
    starIconColor: '#78350f',
    quadInnerFill: '#92400e',
    quadInnerStroke: '#fef3c7',
    quadFillOpacity: 0.88,
    centerCircleFill: '#78350f',
    centerCircleStroke: '#fde68a',
  },
};

export const LudoBoard: React.FC<LudoBoardProps> = React.memo(({
  state,
  canInteract,
  hoppingPieceKey,
  hopPulseTick,
  captureEvents,
  goalEvents,
  goalConfettiKey,
  boardTheme = 'navidad',
  pieceStyle = 'clasica',
  previewMode = false,
  onSelectPiece,
}) => {
  const theme = BOARD_THEMES[boardTheme] || BOARD_THEMES.navidad;
  const cfg = getArenaConfig(state);
  const isKillArena = cfg.isKill;
  const cell = isKillArena ? 50 : 40;
  const viewSize = isKillArena ? 450 : 600;
  const quadList = isKillArena ? KILL_QUAD : QUAD;
  const quadOuterSize = isKillArena ? 144 : 234;
  const quadInnerOffset = isKillArena ? 18 : 26;
  const quadInnerSize = isKillArena ? 114 : 188;
  const quadHalf = isKillArena ? 75 : 120;
  const circleR = isKillArena ? 58 : 95;
  const circleInnerR = isKillArena ? 50 : 84;
  const centerTriangles = isKillArena ? KILL_CENTER_TRI : CENTER_TRI;
  const centerBoxPos = isKillArena ? 150 : 240;
  const centerBoxSize = isKillArena ? 150 : 120;
  const centerMid = viewSize / 2;
  const cellRectSize = cell - 4;
  const basePieceScale = isKillArena ? 1.05 : 1;

  const legal =
    canInteract && state.phase === 'move' ? new Set(legalMoves(state)) : new Set<number>();

  type PieceRenderItem = {
    seat: number;
    pieceId: number;
    color: number;
    pos: number;
    gx: number;
    gy: number;
    isCurrentTurn: boolean;
    isLegal: boolean;
  };

  const groups: Record<string, PieceRenderItem[]> = {};
  state.colors.forEach((color, seat) => {
    state.pieces[seat].forEach((pos, pieceId) => {
      const [gx, gy] = cellForPiece(color, pos, pieceId, state.arena);
      const cellKey = `${gx.toFixed(2)},${gy.toFixed(2)}`;
      if (!groups[cellKey]) groups[cellKey] = [];
      groups[cellKey].push({
        seat,
        pieceId,
        color,
        pos,
        gx,
        gy,
        isCurrentTurn: seat === state.turn,
        isLegal: seat === state.turn && legal.has(pieceId),
      });
    });
  });

  const flatPieces: { item: PieceRenderItem; cx: number; cy: number; scale: number }[] = [];
  Object.values(groups).forEach((list) => {
    const count = list.length;
    list.forEach((item, idx) => {
      let dx = 0;
      let dy = 0;
      let scale = basePieceScale;
      if (count > 1) {
        const ang = (idx * Math.PI * 2) / count;
        const radius = (count === 2 ? 8 : 9.5) * basePieceScale;
        dx = Math.cos(ang) * radius;
        dy = Math.sin(ang) * radius;
        scale = 0.84 * basePieceScale;
      }
      flatPieces.push({
        item,
        cx: item.gx * cell + cell / 2 + dx,
        cy: item.gy * cell + cell / 2 + dy,
        scale,
      });
    });
  });

  flatPieces.sort((a, b) => {
    if (a.item.isLegal !== b.item.isLegal) return a.item.isLegal ? 1 : -1;
    if (a.item.isCurrentTurn !== b.item.isCurrentTurn) return a.item.isCurrentTurn ? 1 : -1;
    return a.item.seat - b.item.seat;
  });

  const isDarkTheme =
    boardTheme === 'negro' ||
    boardTheme === 'neon' ||
    boardTheme === 'campout' ||
    boardTheme === 'halloween' ||
    boardTheme === 'ano_nuevo' ||
    boardTheme === 'fuego_infernal' ||
    boardTheme === 'tormenta_rayo' ||
    boardTheme === 'galaxia_oro' ||
    boardTheme === 'mundial_oro' ||
    boardTheme === 'mundial_plata' ||
    boardTheme === 'bandera_alemania' ||
    boardTheme === 'bandera_eeuu' ||
    boardTheme === 'anime_ki' ||
    boardTheme === 'anime_ninja' ||
    boardTheme === 'anime_mecha' ||
    boardTheme === 'anime_pirata' ||
    boardTheme === 'anime_samurai' ||
    boardTheme === 'peli_galaxia' ||
    boardTheme === 'peli_super' ||
    boardTheme === 'peli_magia' ||
    boardTheme === 'peli_cine' ||
    boardTheme === 'peli_terror' ||
    boardTheme === 'boxeo';

  return (
    <div
      className={`relative rounded-[22px] bg-gradient-to-br p-1.5 sm:p-2 shadow-[0_14px_38px_rgba(0,0,0,0.5)] ring-2 ${theme.outerWrap}`}
    >
      <div
        className={`relative overflow-hidden rounded-[17px] p-1 sm:p-1.5 ring-1 ${theme.innerBorder}`}
      >
        <svg
          viewBox={`0 0 ${viewSize} ${viewSize}`}
          className="block h-auto w-full select-none rounded-[13px]"
          aria-label="Tablero de Ludo"
        >
          <defs>
            {COL_HEX.map((hex, c) => (
              <radialGradient key={c} id={`pieceGrad-${c}`} cx="34%" cy="28%" r="74%">
                <stop offset="0%" stopColor={hex} />
                <stop offset="62%" stopColor={hex} />
                <stop offset="100%" stopColor={COL_DARK[c]} />
              </radialGradient>
            ))}
            <pattern
              id="candyStripe"
              width="16"
              height="16"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <rect width="8" height="16" fill="#c8102e" fillOpacity="0.1" />
              <rect x="8" width="8" height="16" fill="#22a958" fillOpacity="0.08" />
            </pattern>
            <pattern id="woodGrain" width="40" height="40" patternUnits="userSpaceOnUse">
              <path
                d="M0 10 Q 10 6 20 10 T 40 10 M0 28 Q 12 32 24 28 T 40 28"
                fill="none"
                stroke="#b07b44"
                strokeOpacity="0.24"
                strokeWidth="1.5"
              />
            </pattern>
            <pattern id="frostSnow" width="32" height="32" patternUnits="userSpaceOnUse">
              <circle cx="8" cy="10" r="1.8" fill="#ffffff" fillOpacity="0.7" />
              <circle cx="24" cy="24" r="1.4" fill="#ffffff" fillOpacity="0.6" />
              <circle cx="22" cy="7" r="1" fill="#38bdf8" fillOpacity="0.35" />
            </pattern>
            <pattern id="oceanWaves" width="40" height="24" patternUnits="userSpaceOnUse">
              <path
                d="M0 12 Q 10 6 20 12 T 40 12"
                fill="none"
                stroke="#06b6d4"
                strokeOpacity="0.2"
                strokeWidth="2"
              />
            </pattern>
            <pattern id="neonGrid" width="20" height="20" patternUnits="userSpaceOnUse">
              <path
                d="M 20 0 L 0 0 0 20"
                fill="none"
                stroke="#1d4ed8"
                strokeOpacity="0.28"
                strokeWidth="0.8"
              />
            </pattern>
            <pattern id="lavaCracks" width="44" height="44" patternUnits="userSpaceOnUse">
              <path
                d="M0 22 L14 14 L24 26 L44 18 M18 0 L24 14 L14 34 L22 44"
                fill="none"
                stroke="#f97316"
                strokeOpacity="0.28"
                strokeWidth="1.4"
              />
            </pattern>
            <pattern id="confettiDots" width="32" height="32" patternUnits="userSpaceOnUse">
              <circle cx="6" cy="8" r="2.2" fill="#f43f5e" fillOpacity="0.22" />
              <circle cx="22" cy="12" r="2" fill="#eab308" fillOpacity="0.26" />
              <circle cx="14" cy="25" r="2.2" fill="#22c55e" fillOpacity="0.22" />
              <circle cx="27" cy="26" r="1.8" fill="#8b5cf6" fillOpacity="0.22" />
            </pattern>
            <pattern id="goldStars" width="40" height="40" patternUnits="userSpaceOnUse">
              <circle cx="10" cy="10" r="1.4" fill="#ffd166" fillOpacity="0.45" />
              <circle cx="30" cy="24" r="1.8" fill="#fde047" fillOpacity="0.35" />
              <circle cx="16" cy="34" r="1.1" fill="#ffffff" fillOpacity="0.3" />
            </pattern>
            <pattern id="heartPattern" width="36" height="36" patternUnits="userSpaceOnUse">
              <path
                d="M 18 22 C 12 17 12 12 15.5 11.5 C 17 11.3 18 12.8 18 13.6 C 18 12.8 19 11.3 20.5 11.5 C 24 12 24 17 18 22 Z"
                fill="#f43f5e"
                fillOpacity="0.12"
              />
            </pattern>
            <pattern id="stadiumTurf" width="24" height="24" patternUnits="userSpaceOnUse">
              <rect width="12" height="24" fill="#16a34a" fillOpacity="0.28" />
              <rect x="12" width="12" height="24" fill="#15803d" fillOpacity="0.28" />
            </pattern>
            <pattern id="basketParquet" width="36" height="18" patternUnits="userSpaceOnUse">
              <rect width="18" height="9" fill="#c2410c" fillOpacity="0.2" />
              <rect x="18" y="9" width="18" height="9" fill="#9a3412" fillOpacity="0.2" />
            </pattern>
            <pattern id="sakuraDots" width="36" height="36" patternUnits="userSpaceOnUse">
              <circle cx="9" cy="12" r="2.2" fill="#f472b6" fillOpacity="0.3" />
              <circle cx="28" cy="26" r="1.8" fill="#fb7185" fillOpacity="0.25" />
            </pattern>
            <pattern id="animeSpeed" width="28" height="28" patternUnits="userSpaceOnUse" patternTransform="rotate(30)">
              <line x1="0" y1="6" x2="28" y2="6" stroke="#facc15" strokeOpacity="0.18" strokeWidth="1.5" />
              <line x1="0" y1="20" x2="28" y2="20" stroke="#fb923c" strokeOpacity="0.16" strokeWidth="1" />
            </pattern>
          </defs>

          {/* Base Board */}
          <rect x="0" y="0" width={viewSize} height={viewSize} rx="16" fill={theme.boardFill} />
          {(boardTheme === 'estadio' || boardTheme === 'tenis') && (
            <rect x="0" y="0" width={viewSize} height={viewSize} rx="16" fill="url(#stadiumTurf)" />
          )}
          {boardTheme === 'basquet' && (
            <rect x="0" y="0" width={viewSize} height={viewSize} rx="16" fill="url(#basketParquet)" />
          )}
          {(boardTheme === 'bandera_japon' || boardTheme === 'anime_samurai') && (
            <rect x="0" y="0" width={viewSize} height={viewSize} rx="16" fill="url(#sakuraDots)" />
          )}
          {boardTheme === 'anime_ki' && (
            <rect x="0" y="0" width={viewSize} height={viewSize} rx="16" fill="url(#animeSpeed)" />
          )}
          {boardTheme === 'navidad' && (
            <rect x="0" y="0" width={viewSize} height={viewSize} rx="16" fill="url(#candyStripe)" />
          )}
          {(boardTheme === 'madera' || boardTheme === 'peli_western') && (
            <rect x="0" y="0" width={viewSize} height={viewSize} rx="16" fill="url(#woodGrain)" />
          )}
          {boardTheme === 'frostvale' && (
            <rect x="0" y="0" width={viewSize} height={viewSize} rx="16" fill="url(#frostSnow)" />
          )}
          {(boardTheme === 'oceano' || boardTheme === 'voley' || boardTheme === 'natacion' || boardTheme === 'anime_pirata') && (
            <rect x="0" y="0" width={viewSize} height={viewSize} rx="16" fill="url(#oceanWaves)" />
          )}
          {(boardTheme === 'neon' || boardTheme === 'halloween' || boardTheme === 'tormenta_rayo' || boardTheme === 'anime_mecha' || boardTheme === 'boxeo') && (
            <rect x="0" y="0" width={viewSize} height={viewSize} rx="16" fill="url(#neonGrid)" />
          )}
          {(boardTheme === 'fuego_infernal' || boardTheme === 'peli_terror') && (
            <rect x="0" y="0" width={viewSize} height={viewSize} rx="16" fill="url(#lavaCracks)" />
          )}
          {(boardTheme === 'dia_nino' || boardTheme === 'pascua') && (
            <rect x="0" y="0" width={viewSize} height={viewSize} rx="16" fill="url(#confettiDots)" />
          )}
          {(boardTheme === 'ano_nuevo' || boardTheme === 'galaxia_oro' || boardTheme === 'mundial_oro' || boardTheme === 'mundial_plata' || boardTheme === 'peli_galaxia' || boardTheme === 'peli_magia') && (
            <rect x="0" y="0" width={viewSize} height={viewSize} rx="16" fill="url(#goldStars)" />
          )}
          {(boardTheme === 'san_valentin' || boardTheme === 'dia_madre') && (
            <rect x="0" y="0" width={viewSize} height={viewSize} rx="16" fill="url(#heartPattern)" />
          )}

          {/* 4 Home Quadrants */}
          {quadList.map(([qx, qy], c) => {
            const centerX = qx * cell + quadHalf;
            const centerY = qy * cell + quadHalf;
            const x0 = qx * cell + 3;
            const y0 = qy * cell + 3;
            return (
              <g key={`quad-${c}`}>
                <rect
                  x={x0}
                  y={y0}
                  width={quadOuterSize}
                  height={quadOuterSize}
                  rx={18}
                  fill={COL_HEX[c]}
                  fillOpacity={theme.quadFillOpacity}
                  stroke={boardTheme === 'negro' ? '#ffffff' : COL_HEX[c]}
                  strokeOpacity={boardTheme === 'negro' ? 0.35 : boardTheme === 'neon' ? 0.95 : 0.82}
                  strokeWidth={boardTheme === 'neon' ? 3 : 2.5}
                />

                {boardTheme === 'magnetico' ? (
                  <>
                    <circle
                      cx={centerX}
                      cy={centerY}
                      r={circleR}
                      fill="#ffffff"
                      stroke={COL_HEX[c]}
                      strokeWidth={3}
                    />
                    <circle
                      cx={centerX}
                      cy={centerY}
                      r={circleInnerR}
                      fill="none"
                      stroke="#cbd5e1"
                      strokeWidth={1.2}
                    />
                  </>
                ) : boardTheme === 'madera' ? (
                  <>
                    <circle
                      cx={centerX}
                      cy={centerY}
                      r={circleR}
                      fill={theme.quadInnerFill}
                      stroke={theme.quadInnerStroke}
                      strokeWidth={2.2}
                    />
                    <circle
                      cx={centerX}
                      cy={centerY}
                      r={circleInnerR}
                      fill="none"
                      stroke={COL_HEX[c]}
                      strokeOpacity={0.35}
                      strokeWidth={1.6}
                    />
                  </>
                ) : boardTheme === 'fuego_infernal' ? (
                  <>
                    <rect
                      x={qx * cell + quadInnerOffset}
                      y={qy * cell + quadInnerOffset}
                      width={quadInnerSize}
                      height={quadInnerSize}
                      rx={22}
                      fill={theme.quadInnerFill}
                      stroke="#fb923c"
                      strokeWidth={2.4}
                    />
                    {/* Animated Lava Glow & Flames */}
                    <circle
                      cx={centerX}
                      cy={centerY}
                      r={24}
                      fill="#ea580c"
                      fillOpacity={0.22}
                      className="anim-neon"
                    />
                    <path
                      d={`M ${centerX} ${centerY - 22} Q ${centerX + 16} ${centerY - 2} ${centerX} ${centerY + 12} Q ${centerX - 16} ${centerY - 2} ${centerX} ${centerY - 22} Z`}
                      fill="#f97316"
                      className="anim-fire"
                      style={{ animationDelay: `${c * 0.25}s` }}
                    />
                    <path
                      d={`M ${centerX} ${centerY - 12} Q ${centerX + 8} ${centerY} ${centerX} ${centerY + 10} Q ${centerX - 8} ${centerY} ${centerX} ${centerY - 12} Z`}
                      fill="#fde047"
                      className="anim-fire"
                      style={{ animationDelay: `${c * 0.25 + 0.15}s` }}
                    />
                    <circle
                      cx={centerX - 18}
                      cy={centerY - 8}
                      r={2.5}
                      fill="#fde047"
                      className="anim-ember"
                      style={{ animationDelay: `${c * 0.4}s` }}
                    />
                    <circle
                      cx={centerX + 18}
                      cy={centerY - 4}
                      r={2}
                      fill="#fb923c"
                      className="anim-ember"
                      style={{ animationDelay: `${c * 0.4 + 0.8}s` }}
                    />
                  </>
                ) : boardTheme === 'tormenta_rayo' ? (
                  <>
                    <rect
                      x={qx * cell + quadInnerOffset}
                      y={qy * cell + quadInnerOffset}
                      width={quadInnerSize}
                      height={quadInnerSize}
                      rx={20}
                      fill={theme.quadInnerFill}
                      stroke="#38bdf8"
                      strokeWidth={2.2}
                    />
                    {/* Animated Lightning Bolts */}
                    <polygon
                      points={`${centerX + 4},${centerY - 20} ${centerX - 8},${centerY + 1} ${centerX + 1},${centerY + 1} ${centerX - 4},${centerY + 20} ${centerX + 10},${centerY - 3} ${centerX + 1},${centerY - 3}`}
                      fill="#fde047"
                      stroke="#38bdf8"
                      strokeWidth={1.2}
                      className="anim-lightning"
                      style={{ animationDelay: `${c * 0.55}s` }}
                    />
                    <circle
                      cx={centerX}
                      cy={centerY}
                      r={26}
                      fill="none"
                      stroke="#38bdf8"
                      strokeWidth={1.2}
                      strokeDasharray="5 4"
                      className="anim-neon"
                    />
                  </>
                ) : boardTheme === 'galaxia_oro' ? (
                  <>
                    <circle
                      cx={centerX}
                      cy={centerY}
                      r={circleR}
                      fill={theme.quadInnerFill}
                      stroke="#ffd166"
                      strokeWidth={2.2}
                    />
                    <circle
                      cx={centerX}
                      cy={centerY}
                      r={circleInnerR}
                      fill="none"
                      stroke="#a78bfa"
                      strokeWidth={1.4}
                      strokeDasharray="6 4"
                      className="anim-neon"
                    />
                    <polygon
                      points={starPoints(centerX, centerY, 16, 6)}
                      fill="#ffd166"
                      className="anim-twinkle"
                      style={{ animationDelay: `${c * 0.35}s` }}
                    />
                    <circle
                      cx={x0 + 20}
                      cy={y0 + 20}
                      r={3}
                      fill="#fde047"
                      className="anim-twinkle"
                      style={{ animationDelay: `${c * 0.4 + 0.5}s` }}
                    />
                  </>
                ) : boardTheme === 'halloween' ? (
                  <>
                    <rect
                      x={qx * cell + quadInnerOffset}
                      y={qy * cell + quadInnerOffset}
                      width={quadInnerSize}
                      height={quadInnerSize}
                      rx={22}
                      fill={theme.quadInnerFill}
                      stroke="#f97316"
                      strokeWidth={2.2}
                    />
                    <path
                      d={`M ${x0 + 6} ${y0 + 38} Q ${x0 + 24} ${y0 + 24} ${x0 + 38} ${y0 + 6} M ${x0 + 6} ${y0 + 22} Q ${x0 + 16} ${y0 + 16} ${x0 + 22} ${y0 + 6}`}
                      fill="none"
                      stroke="#c4b5fd"
                      strokeOpacity={0.45}
                      strokeWidth={1.2}
                    />
                    <ellipse
                      cx={centerX}
                      cy={centerY + 2}
                      rx={14}
                      ry={11}
                      fill="#f97316"
                      fillOpacity={0.62}
                      className="anim-neon"
                    />
                    <rect x={centerX - 2} y={centerY - 13} width={4} height={5} fill="#22c55e" fillOpacity={0.75} />
                  </>
                ) : boardTheme === 'san_valentin' ? (
                  <>
                    <rect
                      x={qx * cell + quadInnerOffset}
                      y={qy * cell + quadInnerOffset}
                      width={quadInnerSize}
                      height={quadInnerSize}
                      rx={26}
                      fill={theme.quadInnerFill}
                      stroke="#fb7185"
                      strokeWidth={2.2}
                    />
                    <path
                      d={`M ${centerX} ${centerY + 12} C ${centerX - 18} ${centerY} ${centerX - 16} ${centerY - 13} ${centerX - 7} ${centerY - 14} C ${centerX - 2.5} ${centerY - 14.5} ${centerX} ${centerY - 10} ${centerX} ${centerY - 8} C ${centerX} ${centerY - 10} ${centerX + 2.5} ${centerY - 14.5} ${centerX + 7} ${centerY - 14} C ${centerX + 16} ${centerY - 13} ${centerX + 18} ${centerY} ${centerX} ${centerY + 12} Z`}
                      fill="#f43f5e"
                      fillOpacity={0.35}
                      className="anim-twinkle"
                    />
                  </>
                ) : boardTheme === 'dia_madre' ? (
                  <>
                    <circle
                      cx={centerX}
                      cy={centerY}
                      r={circleR}
                      fill="#ffffff"
                      stroke="#f472b6"
                      strokeWidth={2.4}
                    />
                    <circle
                      cx={centerX}
                      cy={centerY}
                      r={circleInnerR}
                      fill="none"
                      stroke="#fde68a"
                      strokeWidth={2}
                      strokeDasharray="4 4"
                    />
                    {[0, 60, 120, 180, 240, 300].map((deg) => (
                      <circle
                        key={deg}
                        cx={centerX + Math.cos((deg * Math.PI) / 180) * 9}
                        cy={centerY + Math.sin((deg * Math.PI) / 180) * 9}
                        r={5}
                        fill="#f472b6"
                        fillOpacity={0.45}
                      />
                    ))}
                    <circle cx={centerX} cy={centerY} r={5} fill="#fbbf24" fillOpacity={0.75} />
                  </>
                ) : boardTheme === 'dia_padre' ? (
                  <>
                    <rect
                      x={qx * cell + quadInnerOffset}
                      y={qy * cell + quadInnerOffset}
                      width={quadInnerSize}
                      height={quadInnerSize}
                      rx={18}
                      fill={theme.quadInnerFill}
                      stroke="#fbbf24"
                      strokeWidth={2.2}
                    />
                    <polygon
                      points={`${centerX - 16},${centerY - 7} ${centerX},${centerY} ${centerX - 16},${centerY + 7}`}
                      fill="#fbbf24"
                      fillOpacity={0.45}
                    />
                    <polygon
                      points={`${centerX + 16},${centerY - 7} ${centerX},${centerY} ${centerX + 16},${centerY + 7}`}
                      fill="#fbbf24"
                      fillOpacity={0.45}
                    />
                    <circle cx={centerX} cy={centerY} r={4} fill="#fbbf24" fillOpacity={0.7} />
                  </>
                ) : boardTheme === 'dia_nino' ? (
                  <>
                    <rect
                      x={qx * cell + quadInnerOffset}
                      y={qy * cell + quadInnerOffset}
                      width={quadInnerSize}
                      height={quadInnerSize}
                      rx={28}
                      fill="#ffffff"
                      stroke="#38bdf8"
                      strokeWidth={2.5}
                    />
                    <polygon
                      points={starPoints(centerX, centerY, 18, 7)}
                      fill="#fbbf24"
                      fillOpacity={0.48}
                      className="anim-twinkle"
                    />
                  </>
                ) : boardTheme === 'ano_nuevo' ? (
                  <>
                    <rect
                      x={qx * cell + quadInnerOffset}
                      y={qy * cell + quadInnerOffset}
                      width={quadInnerSize}
                      height={quadInnerSize}
                      rx={20}
                      fill={theme.quadInnerFill}
                      stroke="#ffd166"
                      strokeWidth={2.2}
                    />
                    <g className="anim-twinkle" style={{ animationDelay: `${c * 0.35}s` }}>
                      {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
                        <line
                          key={deg}
                          x1={centerX + Math.cos((deg * Math.PI) / 180) * 6}
                          y1={centerY + Math.sin((deg * Math.PI) / 180) * 6}
                          x2={centerX + Math.cos((deg * Math.PI) / 180) * 20}
                          y2={centerY + Math.sin((deg * Math.PI) / 180) * 20}
                          stroke="#ffd166"
                          strokeOpacity={0.65}
                          strokeWidth={1.6}
                          strokeLinecap="round"
                        />
                      ))}
                    </g>
                  </>
                ) : boardTheme === 'pascua' ? (
                  <>
                    <circle
                      cx={centerX}
                      cy={centerY}
                      r={circleR}
                      fill="#fffbeb"
                      stroke="#c084fc"
                      strokeWidth={2.4}
                    />
                    <ellipse cx={centerX} cy={centerY} rx={11} ry={14} fill="#f472b6" fillOpacity={0.35} />
                    <path
                      d={`M ${centerX - 10} ${centerY} L ${centerX - 4} ${centerY + 3} L ${centerX} ${centerY} L ${centerX + 4} ${centerY + 3} L ${centerX + 10} ${centerY}`}
                      fill="none"
                      stroke="#fbbf24"
                      strokeWidth={1.8}
                    />
                  </>
                ) : boardTheme === 'fiestas_patrias' ? (
                  <>
                    <rect
                      x={qx * cell + quadInnerOffset}
                      y={qy * cell + quadInnerOffset}
                      width={quadInnerSize}
                      height={quadInnerSize}
                      rx={20}
                      fill="#ffffff"
                      stroke="#dc2626"
                      strokeWidth={2.4}
                    />
                    <circle cx={centerX} cy={centerY} r={16} fill="#dc2626" fillOpacity={0.28} />
                    <circle cx={centerX} cy={centerY} r={10} fill="#ffffff" />
                    <circle cx={centerX} cy={centerY} r={5} fill="#dc2626" fillOpacity={0.45} />
                  </>
                ) : boardTheme === 'frostvale' ? (
                  <>
                    <rect
                      x={qx * cell + quadInnerOffset}
                      y={qy * cell + quadInnerOffset}
                      width={quadInnerSize}
                      height={quadInnerSize}
                      rx={22}
                      fill="#ffffff"
                      stroke="#7dd3fc"
                      strokeWidth={2.4}
                    />
                    <path
                      d={`M ${x0 + 22} ${y0 + 12} L ${x0 + 13} ${y0 + 27} L ${x0 + 31} ${y0 + 27} Z`}
                      fill="#0e7490"
                    />
                    <path
                      d={`M ${x0 + 22} ${y0 + 12} L ${x0 + 17} ${y0 + 20} L ${x0 + 27} ${y0 + 20} Z`}
                      fill="#ffffff"
                    />
                    <polygon
                      points={starPoints(centerX, centerY, 20, 6)}
                      fill="#7dd3fc"
                      fillOpacity={0.65}
                      className="anim-ice"
                      style={{ animationDelay: `${c * 0.35}s` }}
                    />
                    <circle
                      cx={centerX - 18}
                      cy={centerY + 14}
                      r={2.5}
                      fill="#38bdf8"
                      className="anim-twinkle"
                      style={{ animationDelay: `${c * 0.5}s` }}
                    />
                  </>
                ) : boardTheme === 'campout' ? (
                  <>
                    <rect
                      x={qx * cell + quadInnerOffset}
                      y={qy * cell + quadInnerOffset}
                      width={quadInnerSize}
                      height={quadInnerSize}
                      rx={22}
                      fill={theme.quadInnerFill}
                      stroke="#84cc16"
                      strokeOpacity={0.6}
                      strokeWidth={2}
                    />
                    <rect
                      x={centerX - 14}
                      y={centerY + 4}
                      width={28}
                      height={6}
                      rx={2}
                      fill="#78350f"
                      transform={`rotate(22 ${centerX} ${centerY + 7})`}
                    />
                    <rect
                      x={centerX - 14}
                      y={centerY + 4}
                      width={28}
                      height={6}
                      rx={2}
                      fill="#92400e"
                      transform={`rotate(-22 ${centerX} ${centerY + 7})`}
                    />
                    <path
                      d={`M ${centerX} ${centerY - 16} Q ${centerX + 12} ${centerY} ${centerX} ${centerY + 6} Q ${centerX - 12} ${centerY} ${centerX} ${centerY - 16} Z`}
                      fill="#f97316"
                      className="anim-fire"
                      style={{ animationDelay: `${c * 0.25}s` }}
                    />
                    <path
                      d={`M ${centerX} ${centerY - 9} Q ${centerX + 6} ${centerY} ${centerX} ${centerY + 5} Q ${centerX - 6} ${centerY} ${centerX} ${centerY - 9} Z`}
                      fill="#fde047"
                      className="anim-fire"
                      style={{ animationDelay: `${c * 0.25 + 0.1}s` }}
                    />
                    <circle
                      cx={centerX + 8}
                      cy={centerY - 8}
                      r={1.8}
                      fill="#fde047"
                      className="anim-ember"
                      style={{ animationDelay: `${c * 0.4}s` }}
                    />
                  </>
                ) : boardTheme === 'oceano' ? (
                  <>
                    <circle
                      cx={centerX}
                      cy={centerY}
                      r={circleR}
                      fill="#ecfeff"
                      stroke="#06b6d4"
                      strokeWidth={2.8}
                    />
                    <circle
                      cx={centerX}
                      cy={centerY}
                      r={circleInnerR}
                      fill="none"
                      stroke="#67e8f9"
                      strokeDasharray="6 4"
                      strokeWidth={1.8}
                    />
                    <circle
                      cx={centerX}
                      cy={centerY}
                      r={24}
                      fill="none"
                      stroke="#06b6d4"
                      strokeWidth={1.8}
                      className="anim-ripple"
                      style={{ animationDelay: `${c * 0.45}s` }}
                    />
                    <polygon
                      points={starPoints(centerX, centerY, 15, 6)}
                      fill="#fb7185"
                      fillOpacity={0.7}
                    />
                  </>
                ) : boardTheme === 'jardin' ? (
                  <>
                    <rect
                      x={qx * cell + quadInnerOffset}
                      y={qy * cell + quadInnerOffset}
                      width={quadInnerSize}
                      height={quadInnerSize}
                      rx={26}
                      fill="#ffffff"
                      stroke="#4ade80"
                      strokeWidth={2.5}
                    />
                    {[
                      [x0 + 18, y0 + 18],
                      [x0 + quadOuterSize - 18, y0 + 18],
                      [x0 + 18, y0 + quadOuterSize - 18],
                      [x0 + quadOuterSize - 18, y0 + quadOuterSize - 18],
                    ].map(([fx, fy], fi) => (
                      <g key={fi}>
                        <circle cx={fx} cy={fy} r={7} fill="#f472b6" fillOpacity={0.85} />
                        <circle cx={fx} cy={fy} r={3} fill="#fde047" />
                      </g>
                    ))}
                  </>
                ) : boardTheme === 'neon' ? (
                  <>
                    <rect
                      x={qx * cell + quadInnerOffset}
                      y={qy * cell + quadInnerOffset}
                      width={quadInnerSize}
                      height={quadInnerSize}
                      rx={20}
                      fill={theme.quadInnerFill}
                      stroke={COL_LIGHT[c]}
                      strokeWidth={2}
                      strokeOpacity={0.85}
                    />
                    <rect
                      x={qx * cell + quadInnerOffset + 6}
                      y={qy * cell + quadInnerOffset + 6}
                      width={quadInnerSize - 12}
                      height={quadInnerSize - 12}
                      rx={16}
                      fill="none"
                      stroke={COL_HEX[c]}
                      strokeWidth={1.4}
                      strokeDasharray="6 4"
                      className="anim-neon"
                    />
                  </>
                ) : boardTheme === 'estrellas' ? (
                  <rect
                    x={qx * cell + quadInnerOffset + 4}
                    y={qy * cell + quadInnerOffset + 4}
                    width={quadInnerSize - 8}
                    height={quadInnerSize - 8}
                    rx={16}
                    fill="#ffffff"
                    stroke={COL_HEX[c]}
                    strokeWidth={2}
                  />
                ) : boardTheme === 'estadio' ? (
                  <>
                    {/* Stadium Bleacher Frame */}
                    <rect
                      x={x0 + 3}
                      y={y0 + 3}
                      width={quadOuterSize - 6}
                      height={quadOuterSize - 6}
                      rx={16}
                      fill="#334155"
                      stroke={COL_HEX[c]}
                      strokeWidth={3}
                    />
                    <rect
                      x={x0 + 10}
                      y={y0 + 10}
                      width={quadOuterSize - 20}
                      height={quadOuterSize - 20}
                      rx={12}
                      fill="none"
                      stroke="#94a3b8"
                      strokeDasharray="4 3"
                      strokeWidth={2}
                      strokeOpacity={0.65}
                    />
                    {/* Green Soccer Pitch */}
                    <rect
                      x={qx * cell + quadInnerOffset}
                      y={qy * cell + quadInnerOffset}
                      width={quadInnerSize}
                      height={quadInnerSize}
                      rx={14}
                      fill="#16a34a"
                      stroke="#ffffff"
                      strokeWidth={2.2}
                    />
                    <rect
                      x={qx * cell + quadInnerOffset}
                      y={qy * cell + quadInnerOffset}
                      width={quadInnerSize}
                      height={quadInnerSize}
                      rx={14}
                      fill="url(#stadiumTurf)"
                    />
                    {/* Pitch Midfield Line & Center Circle */}
                    <line
                      x1={qx * cell + quadInnerOffset}
                      y1={centerY}
                      x2={qx * cell + quadInnerOffset + quadInnerSize}
                      y2={centerY}
                      stroke="#ffffff"
                      strokeOpacity={0.65}
                      strokeWidth={1.6}
                    />
                    <circle
                      cx={centerX}
                      cy={centerY}
                      r={24}
                      fill="none"
                      stroke="#ffffff"
                      strokeOpacity={0.75}
                      strokeWidth={1.6}
                    />
                    {/* Top & Bottom Penalty Boxes */}
                    <rect
                      x={centerX - 30}
                      y={qy * cell + quadInnerOffset}
                      width={60}
                      height={16}
                      fill="none"
                      stroke="#ffffff"
                      strokeOpacity={0.7}
                      strokeWidth={1.5}
                    />
                    <rect
                      x={centerX - 30}
                      y={qy * cell + quadInnerOffset + quadInnerSize - 16}
                      width={60}
                      height={16}
                      fill="none"
                      stroke="#ffffff"
                      strokeOpacity={0.7}
                      strokeWidth={1.5}
                    />
                    {/* Classic Soccer Ball in Center */}
                    <circle
                      cx={centerX}
                      cy={centerY}
                      r={10.5}
                      fill="#ffffff"
                      stroke="#0f172a"
                      strokeWidth={1.4}
                    />
                    <polygon
                      points={starPoints(centerX, centerY, 4.5, 4.2)}
                      fill="#0f172a"
                    />
                  </>
                ) : boardTheme === 'basquet' ? (
                  <>
                    <rect
                      x={qx * cell + quadInnerOffset}
                      y={qy * cell + quadInnerOffset}
                      width={quadInnerSize}
                      height={quadInnerSize}
                      rx={16}
                      fill="#d97706"
                      stroke="#ffffff"
                      strokeWidth={2.2}
                    />
                    <rect
                      x={qx * cell + quadInnerOffset}
                      y={qy * cell + quadInnerOffset}
                      width={quadInnerSize}
                      height={quadInnerSize}
                      rx={16}
                      fill="url(#basketParquet)"
                    />
                    <circle cx={centerX} cy={centerY} r={24} fill="none" stroke="#ffffff" strokeOpacity={0.75} strokeWidth={1.8} />
                    <circle cx={centerX} cy={centerY} r={11} fill="#f97316" stroke="#431407" strokeWidth={1.4} />
                  </>
                ) : boardTheme === 'voley' ? (
                  <>
                    <rect
                      x={qx * cell + quadInnerOffset}
                      y={qy * cell + quadInnerOffset}
                      width={quadInnerSize}
                      height={quadInnerSize}
                      rx={16}
                      fill="#0284c7"
                      stroke="#fef08a"
                      strokeWidth={2.2}
                    />
                    <line
                      x1={qx * cell + quadInnerOffset}
                      y1={centerY}
                      x2={qx * cell + quadInnerOffset + quadInnerSize}
                      y2={centerY}
                      stroke="#ffffff"
                      strokeDasharray="5 3"
                      strokeWidth={2.2}
                    />
                    <circle cx={centerX} cy={centerY} r={11} fill="#fde047" stroke="#1e3a8a" strokeWidth={1.4} />
                  </>
                ) : boardTheme === 'tenis' ? (
                  <>
                    <rect
                      x={qx * cell + quadInnerOffset}
                      y={qy * cell + quadInnerOffset}
                      width={quadInnerSize}
                      height={quadInnerSize}
                      rx={14}
                      fill="#15803d"
                      stroke="#ffffff"
                      strokeWidth={2.2}
                    />
                    <rect
                      x={qx * cell + quadInnerOffset + 12}
                      y={qy * cell + quadInnerOffset + 12}
                      width={quadInnerSize - 24}
                      height={quadInnerSize - 24}
                      fill="none"
                      stroke="#ffffff"
                      strokeOpacity={0.75}
                      strokeWidth={1.5}
                    />
                    <line x1={centerX} y1={qy * cell + quadInnerOffset} x2={centerX} y2={qy * cell + quadInnerOffset + quadInnerSize} stroke="#ffffff" strokeOpacity={0.65} strokeWidth={1.4} />
                    <circle cx={centerX} cy={centerY} r={9.5} fill="#bef264" stroke="#365314" strokeWidth={1.3} />
                  </>
                ) : boardTheme === 'mundial_oro' ? (
                  <>
                    <circle cx={centerX} cy={centerY} r={circleR} fill="#0f172a" stroke="#ffd166" strokeWidth={2.8} />
                    <circle cx={centerX} cy={centerY} r={circleInnerR} fill="none" stroke="#fde047" strokeDasharray="6 4" strokeWidth={1.4} className="anim-neon" />
                    <path d={`M ${centerX - 10} ${centerY - 12} H ${centerX + 10} L ${centerX + 7} ${centerY + 1} C ${centerX + 5} ${centerY + 6} ${centerX} ${centerY + 8} ${centerX} ${centerY + 8} C ${centerX} ${centerY + 8} ${centerX - 5} ${centerY + 6} ${centerX - 7} ${centerY + 1} Z`} fill="#ffd166" />
                    <rect x={centerX - 6} y={centerY + 8} width={12} height={4} rx={1} fill="#f59e0b" />
                  </>
                ) : boardTheme === 'bandera_peru' ||
                  boardTheme === 'bandera_argentina' ||
                  boardTheme === 'bandera_brasil' ||
                  boardTheme === 'bandera_espana' ||
                  boardTheme === 'bandera_mexico' ||
                  boardTheme === 'bandera_colombia' ||
                  boardTheme === 'bandera_japon' ||
                  boardTheme === 'bandera_francia' ||
                  boardTheme === 'bandera_alemania' ||
                  boardTheme === 'bandera_italia' ||
                  boardTheme === 'bandera_eeuu' ? (
                  (() => {
                    const ix = qx * cell + quadInnerOffset;
                    const iy = qy * cell + quadInnerOffset;
                    const w = quadInnerSize;
                    const h = quadInnerSize;
                    return (
                      <>
                        <rect x={ix} y={iy} width={w} height={h} rx={16} fill="#ffffff" stroke={theme.quadInnerStroke} strokeWidth={2.2} />
                        {boardTheme === 'bandera_peru' && (
                          <>
                            <rect x={ix} y={iy} width={w / 3} height={h} rx={10} fill="#dc2626" fillOpacity={0.85} />
                            <rect x={ix + (w * 2) / 3} y={iy} width={w / 3} height={h} rx={10} fill="#dc2626" fillOpacity={0.85} />
                            <circle cx={centerX} cy={centerY} r={12} fill="#fbbf24" fillOpacity={0.8} />
                          </>
                        )}
                        {boardTheme === 'bandera_argentina' && (
                          <>
                            <rect x={ix} y={iy} width={w} height={h / 3} rx={10} fill="#38bdf8" fillOpacity={0.85} />
                            <rect x={ix} y={iy + (h * 2) / 3} width={w} height={h / 3} rx={10} fill="#38bdf8" fillOpacity={0.85} />
                            <circle cx={centerX} cy={centerY} r={11} fill="#fbbf24" />
                          </>
                        )}
                        {boardTheme === 'bandera_brasil' && (
                          <>
                            <rect x={ix} y={iy} width={w} height={h} rx={14} fill="#16a34a" fillOpacity={0.9} />
                            <polygon points={`${centerX},${iy + 16} ${ix + w - 16},${centerY} ${centerX},${iy + h - 16} ${ix + 16},${centerY}`} fill="#facc15" />
                            <circle cx={centerX} cy={centerY} r={20} fill="#1d4ed8" />
                          </>
                        )}
                        {boardTheme === 'bandera_espana' && (
                          <>
                            <rect x={ix} y={iy} width={w} height={h * 0.27} rx={8} fill="#dc2626" />
                            <rect x={ix} y={iy + h * 0.27} width={w} height={h * 0.46} fill="#facc15" />
                            <rect x={ix} y={iy + h * 0.73} width={w} height={h * 0.27} rx={8} fill="#dc2626" />
                          </>
                        )}
                        {(boardTheme === 'bandera_mexico' || boardTheme === 'bandera_italia') && (
                          <>
                            <rect x={ix} y={iy} width={w / 3} height={h} rx={10} fill="#16a34a" fillOpacity={0.88} />
                            <rect x={ix + (w * 2) / 3} y={iy} width={w / 3} height={h} rx={10} fill="#dc2626" fillOpacity={0.88} />
                            {boardTheme === 'bandera_mexico' && (
                              <circle cx={centerX} cy={centerY} r={11} fill="#b45309" fillOpacity={0.75} />
                            )}
                          </>
                        )}
                        {boardTheme === 'bandera_colombia' && (
                          <>
                            <rect x={ix} y={iy} width={w} height={h * 0.5} rx={8} fill="#facc15" />
                            <rect x={ix} y={iy + h * 0.5} width={w} height={h * 0.25} fill="#1d4ed8" />
                            <rect x={ix} y={iy + h * 0.75} width={w} height={h * 0.25} rx={8} fill="#dc2626" />
                          </>
                        )}
                        {boardTheme === 'bandera_japon' && (
                          <circle cx={centerX} cy={centerY} r={24} fill="#dc2626" fillOpacity={0.9} />
                        )}
                        {boardTheme === 'bandera_francia' && (
                          <>
                            <rect x={ix} y={iy} width={w / 3} height={h} rx={10} fill="#1d4ed8" fillOpacity={0.88} />
                            <rect x={ix + (w * 2) / 3} y={iy} width={w / 3} height={h} rx={10} fill="#dc2626" fillOpacity={0.88} />
                          </>
                        )}
                        {boardTheme === 'bandera_alemania' && (
                          <>
                            <rect x={ix} y={iy} width={w} height={h / 3} rx={8} fill="#18181b" />
                            <rect x={ix} y={iy + h / 3} width={w} height={h / 3} fill="#dc2626" />
                            <rect x={ix} y={iy + (h * 2) / 3} width={w} height={h / 3} rx={8} fill="#facc15" />
                          </>
                        )}
                        {boardTheme === 'bandera_eeuu' && (
                          <>
                            <rect x={ix} y={iy} width={w} height={h} rx={14} fill="#ffffff" />
                            {[0, 2, 4, 6].map((idx) => (
                              <rect key={idx} x={ix} y={iy + (idx * h) / 7} width={w} height={h / 7} fill="#dc2626" />
                            ))}
                            <rect x={ix} y={iy} width={w * 0.48} height={h * 0.52} rx={8} fill="#1e3a8a" />
                            <polygon points={starPoints(ix + w * 0.24, iy + h * 0.26, 9, 3.8)} fill="#ffffff" />
                          </>
                        )}
                      </>
                    );
                  })()
                ) : boardTheme === 'anime_ki' ? (
                  <>
                    <rect x={qx * cell + quadInnerOffset} y={qy * cell + quadInnerOffset} width={quadInnerSize} height={quadInnerSize} rx={22} fill={theme.quadInnerFill} stroke="#facc15" strokeWidth={2.4} />
                    <circle cx={centerX} cy={centerY} r={28} fill="#f97316" fillOpacity={0.3} className="anim-neon" />
                    <circle cx={centerX} cy={centerY} r={14} fill="#f97316" stroke="#fef08a" strokeWidth={2} />
                    <polygon points={starPoints(centerX, centerY, 6, 2.5)} fill="#dc2626" />
                  </>
                ) : boardTheme === 'anime_ninja' ? (
                  <>
                    <rect x={qx * cell + quadInnerOffset} y={qy * cell + quadInnerOffset} width={quadInnerSize} height={quadInnerSize} rx={20} fill={theme.quadInnerFill} stroke="#ef4444" strokeWidth={2.2} />
                    <ellipse cx={centerX - 6} cy={centerY} rx={12} ry={6.5} fill="#dc2626" fillOpacity={0.78} />
                    <ellipse cx={centerX + 8} cy={centerY - 3} rx={9} ry={5} fill="#dc2626" fillOpacity={0.78} />
                    <polygon points={`${centerX},${centerY - 12} ${centerX + 4},${centerY - 4} ${centerX + 12},${centerY} ${centerX + 4},${centerY + 4} ${centerX},${centerY + 12} ${centerX - 4},${centerY + 4} ${centerX - 12},${centerY} ${centerX - 4},${centerY - 4}`} fill="#e2e8f0" fillOpacity={0.6} />
                  </>
                ) : boardTheme === 'anime_mecha' ? (
                  <>
                    <rect x={qx * cell + quadInnerOffset} y={qy * cell + quadInnerOffset} width={quadInnerSize} height={quadInnerSize} rx={18} fill={theme.quadInnerFill} stroke="#4ade80" strokeWidth={2.2} />
                    <polygon points={`${centerX},${centerY - 22} ${centerX + 20},${centerY} ${centerX},${centerY + 22} ${centerX - 20},${centerY}`} fill="none" stroke="#a855f7" strokeWidth={2.2} className="anim-neon" />
                    <circle cx={centerX} cy={centerY} r={7} fill="#4ade80" fillOpacity={0.7} />
                  </>
                ) : boardTheme === 'peli_galaxia' ? (
                  <>
                    <rect x={qx * cell + quadInnerOffset} y={qy * cell + quadInnerOffset} width={quadInnerSize} height={quadInnerSize} rx={20} fill={theme.quadInnerFill} stroke="#38bdf8" strokeWidth={2} />
                    <line x1={centerX - 18} y1={centerY + 18} x2={centerX + 18} y2={centerY - 18} stroke="#38bdf8" strokeWidth={4} strokeLinecap="round" className="anim-neon" />
                    <line x1={centerX + 18} y1={centerY + 18} x2={centerX - 18} y2={centerY - 18} stroke="#ef4444" strokeWidth={4} strokeLinecap="round" className="anim-neon" />
                  </>
                ) : boardTheme === 'peli_super' ? (
                  <>
                    <circle cx={centerX} cy={centerY} r={circleR} fill={theme.quadInnerFill} stroke="#facc15" strokeWidth={2.4} />
                    <circle cx={centerX} cy={centerY} r={22} fill="#dc2626" fillOpacity={0.5} />
                    <circle cx={centerX} cy={centerY} r={14} fill="#1d4ed8" fillOpacity={0.75} />
                    <polygon points={starPoints(centerX, centerY, 10, 4)} fill="#ffffff" />
                  </>
                ) : boardTheme === 'peli_magia' ? (
                  <>
                    <circle cx={centerX} cy={centerY} r={circleR} fill={theme.quadInnerFill} stroke="#ffd166" strokeWidth={2.2} />
                    <circle cx={centerX} cy={centerY} r={24} fill="none" stroke="#ffd166" strokeDasharray="5 4" strokeWidth={1.6} className="anim-neon" />
                    <polygon points={starPoints(centerX, centerY, 15, 6)} fill="#ffd166" fillOpacity={0.65} />
                  </>
                ) : boardTheme === 'peli_cine' ? (
                  <>
                    <rect x={qx * cell + quadInnerOffset} y={qy * cell + quadInnerOffset} width={quadInnerSize} height={quadInnerSize} rx={18} fill={theme.quadInnerFill} stroke="#ffd166" strokeWidth={2.4} />
                    <circle cx={centerX} cy={centerY} r={20} fill="#18181b" stroke="#ffd166" strokeWidth={2} />
                    <circle cx={centerX - 7} cy={centerY - 5} r={3.5} fill="#ffd166" />
                    <circle cx={centerX + 7} cy={centerY - 5} r={3.5} fill="#ffd166" />
                    <circle cx={centerX} cy={centerY + 8} r={3.5} fill="#ffd166" />
                  </>
                ) : boardTheme === 'boxeo' ? (
                  <>
                    <rect x={qx * cell + quadInnerOffset} y={qy * cell + quadInnerOffset} width={quadInnerSize} height={quadInnerSize} rx={16} fill="#111827" stroke="#fbbf24" strokeWidth={2.2} />
                    <line x1={qx * cell + quadInnerOffset + 10} y1={qy * cell + quadInnerOffset + 18} x2={qx * cell + quadInnerOffset + quadInnerSize - 10} y2={qy * cell + quadInnerOffset + 18} stroke="#dc2626" strokeWidth={2.5} />
                    <line x1={qx * cell + quadInnerOffset + 10} y1={qy * cell + quadInnerOffset + quadInnerSize - 18} x2={qx * cell + quadInnerOffset + quadInnerSize - 10} y2={qy * cell + quadInnerOffset + quadInnerSize - 18} stroke="#2563eb" strokeWidth={2.5} />
                    <circle cx={centerX} cy={centerY} r={14} fill="#dc2626" stroke="#ffffff" strokeWidth={1.6} />
                  </>
                ) : boardTheme === 'natacion' ? (
                  <>
                    <rect x={qx * cell + quadInnerOffset} y={qy * cell + quadInnerOffset} width={quadInnerSize} height={quadInnerSize} rx={16} fill="#0284c7" stroke="#ffffff" strokeWidth={2.2} />
                    {[-22, 0, 22].map((dy) => (
                      <line key={dy} x1={qx * cell + quadInnerOffset + 8} y1={centerY + dy} x2={qx * cell + quadInnerOffset + quadInnerSize - 8} y2={centerY + dy} stroke="#bae6fd" strokeDasharray="6 4" strokeWidth={2.2} />
                    ))}
                  </>
                ) : boardTheme === 'ciclismo' ? (
                  <>
                    <rect x={qx * cell + quadInnerOffset} y={qy * cell + quadInnerOffset} width={quadInnerSize} height={quadInnerSize} rx={18} fill="#334155" stroke="#fde047" strokeWidth={2.2} />
                    <circle cx={centerX - 16} cy={centerY + 4} r={11} fill="none" stroke="#f8fafc" strokeWidth={2.2} />
                    <circle cx={centerX + 16} cy={centerY + 4} r={11} fill="none" stroke="#f8fafc" strokeWidth={2.2} />
                    <path d={`M ${centerX - 16} ${centerY + 4} L ${centerX - 2} ${centerY - 10} L ${centerX + 16} ${centerY + 4} M ${centerX - 2} ${centerY - 10} H ${centerX + 12}`} fill="none" stroke="#fde047" strokeWidth={2} strokeLinecap="round" />
                  </>
                ) : boardTheme === 'mundial_plata' ? (
                  <>
                    <circle cx={centerX} cy={centerY} r={circleR} fill="#162033" stroke="#e2e8f0" strokeWidth={2.8} />
                    <circle cx={centerX} cy={centerY} r={circleInnerR} fill="none" stroke="#38bdf8" strokeDasharray="6 4" strokeWidth={1.4} className="anim-neon" />
                    <polygon points={starPoints(centerX, centerY, 16, 7)} fill="#e2e8f0" />
                  </>
                ) : boardTheme === 'bandera_chile' ||
                  boardTheme === 'bandera_ecuador' ||
                  boardTheme === 'bandera_uruguay' ||
                  boardTheme === 'bandera_corea' ? (
                  (() => {
                    const ix = qx * cell + quadInnerOffset;
                    const iy = qy * cell + quadInnerOffset;
                    const w = quadInnerSize;
                    const h = quadInnerSize;
                    return (
                      <>
                        <rect x={ix} y={iy} width={w} height={h} rx={16} fill="#ffffff" stroke={theme.quadInnerStroke} strokeWidth={2.2} />
                        {boardTheme === 'bandera_chile' && (
                          <>
                            <rect x={ix} y={iy + h * 0.5} width={w} height={h * 0.5} rx={8} fill="#dc2626" />
                            <rect x={ix} y={iy} width={w * 0.48} height={h * 0.5} rx={8} fill="#1d4ed8" />
                            <polygon points={starPoints(ix + w * 0.24, iy + h * 0.25, 11, 4.5)} fill="#ffffff" />
                          </>
                        )}
                        {boardTheme === 'bandera_ecuador' && (
                          <>
                            <rect x={ix} y={iy} width={w} height={h * 0.5} rx={8} fill="#facc15" />
                            <rect x={ix} y={iy + h * 0.5} width={w} height={h * 0.25} fill="#1d4ed8" />
                            <rect x={ix} y={iy + h * 0.75} width={w} height={h * 0.25} rx={8} fill="#dc2626" />
                            <circle cx={centerX} cy={centerY} r={10} fill="#fef08a" stroke="#78350f" strokeWidth={1.4} />
                          </>
                        )}
                        {boardTheme === 'bandera_uruguay' && (
                          <>
                            {[1, 3, 5, 7].map((row) => (
                              <rect key={row} x={ix} y={iy + (row * h) / 9} width={w} height={h / 9} fill="#0284c7" />
                            ))}
                            <rect x={ix} y={iy} width={w * 0.46} height={h * 0.46} rx={6} fill="#ffffff" />
                            <circle cx={ix + w * 0.23} cy={iy + h * 0.23} r={11} fill="#fbbf24" />
                          </>
                        )}
                        {boardTheme === 'bandera_corea' && (
                          <>
                            <path d={`M ${centerX - 18} ${centerY} A 18 18 0 0 1 ${centerX + 18} ${centerY} Z`} fill="#dc2626" />
                            <path d={`M ${centerX + 18} ${centerY} A 18 18 0 0 1 ${centerX - 18} ${centerY} Z`} fill="#1d4ed8" />
                          </>
                        )}
                      </>
                    );
                  })()
                ) : boardTheme === 'anime_pirata' ? (
                  <>
                    <rect x={qx * cell + quadInnerOffset} y={qy * cell + quadInnerOffset} width={quadInnerSize} height={quadInnerSize} rx={20} fill="#0f1d33" stroke="#ffd166" strokeWidth={2.2} />
                    <ellipse cx={centerX} cy={centerY + 4} rx={22} ry={5} fill="#facc15" />
                    <path d={`M ${centerX - 13} ${centerY + 3} C ${centerX - 13} ${centerY - 13} ${centerX + 13} ${centerY - 13} ${centerX + 13} ${centerY + 3} Z`} fill="#fde047" />
                    <rect x={centerX - 13} y={centerY - 2} width={26} height={4} fill="#dc2626" />
                  </>
                ) : boardTheme === 'anime_samurai' ? (
                  <>
                    <rect x={qx * cell + quadInnerOffset} y={qy * cell + quadInnerOffset} width={quadInnerSize} height={quadInnerSize} rx={20} fill="#1f1518" stroke="#fda4af" strokeWidth={2.2} />
                    <line x1={centerX - 20} y1={centerY + 18} x2={centerX + 20} y2={centerY - 18} stroke="#f8fafc" strokeWidth={3.2} strokeLinecap="round" />
                    <line x1={centerX + 20} y1={centerY + 18} x2={centerX - 20} y2={centerY - 18} stroke="#dc2626" strokeWidth={3.2} strokeLinecap="round" />
                    <circle cx={centerX} cy={centerY} r={6} fill="#fda4af" />
                  </>
                ) : boardTheme === 'peli_terror' ? (
                  <>
                    <rect x={qx * cell + quadInnerOffset} y={qy * cell + quadInnerOffset} width={quadInnerSize} height={quadInnerSize} rx={18} fill="#12080a" stroke="#dc2626" strokeWidth={2.2} />
                    <circle cx={centerX} cy={centerY} r={16} fill="#f8fafc" fillOpacity={0.85} />
                    <circle cx={centerX - 5} cy={centerY - 3} r={3} fill="#09090b" />
                    <circle cx={centerX + 5} cy={centerY - 3} r={3} fill="#09090b" />
                    <ellipse cx={centerX} cy={centerY + 7} rx={2.5} ry={4.5} fill="#09090b" />
                  </>
                ) : boardTheme === 'peli_western' ? (
                  <>
                    <rect x={qx * cell + quadInnerOffset} y={qy * cell + quadInnerOffset} width={quadInnerSize} height={quadInnerSize} rx={18} fill="#92400e" stroke="#fef3c7" strokeWidth={2.2} />
                    <polygon points={starPoints(centerX, centerY, 19, 8)} fill="#fbbf24" stroke="#451a03" strokeWidth={1.4} />
                    <circle cx={centerX} cy={centerY} r={5} fill="#451a03" />
                  </>
                ) : (
                  <>
                    <rect
                      x={qx * cell + quadInnerOffset}
                      y={qy * cell + quadInnerOffset}
                      width={quadInnerSize}
                      height={quadInnerSize}
                      rx={20}
                      fill={theme.quadInnerFill}
                      stroke={theme.quadInnerStroke}
                      strokeWidth={2}
                    />
                    <rect
                      x={qx * cell + quadInnerOffset + 3}
                      y={qy * cell + quadInnerOffset + 3}
                      width={quadInnerSize - 6}
                      height={quadInnerSize - 6}
                      rx={17}
                      fill={COL_HEX[c]}
                      fillOpacity={isDarkTheme ? 0.14 : 0.08}
                      stroke={COL_HEX[c]}
                      strokeOpacity={0.28}
                      strokeWidth={1.2}
                    />
                  </>
                )}

                {boardTheme === 'navidad' && (
                  <>
                    <polygon
                      points={starPoints(centerX, centerY, 22, 9)}
                      fill={COL_HEX[c]}
                      fillOpacity={0.22}
                    />
                    <circle cx={x0 + 13} cy={y0 + 13} r={4} fill="#ffffff" fillOpacity={0.95} className="anim-twinkle" />
                    <circle cx={x0 + 22} cy={y0 + 11} r={3.5} fill="#ffd166" fillOpacity={0.95} />
                    <circle cx={x0 + 11} cy={y0 + 22} r={3.5} fill="#ffd166" fillOpacity={0.95} />
                  </>
                )}
              </g>
            );
          })}

          {/* Main Track Cells (52 Classic OR 28 Compact Kill-Mode) */}
          {cfg.trackXY.map(([tx, ty], i) => {
            const startColorIdx = cfg.start.findIndex((s) => s === i);
            const isStarSafe = isKillArena ? false : STAR_ONLY_INDICES.has(i);
            const isStart = startColorIdx >= 0;
            const entryArrow = isKillArena
              ? null
              : ({
                  50: { color: 0, rot: -90 },
                  11: { color: 1, rot: 0 },
                  24: { color: 2, rot: 90 },
                  37: { color: 3, rot: 180 },
                }[i] ?? null);
            const cellCx = tx * cell + cell / 2;
            const cellCy = ty * cell + cell / 2;
            const defaultCellFill =
              boardTheme === 'estadio'
                ? i % 2 === 0
                  ? '#10b981'
                  : '#0d9488'
                : theme.cellFill;

            return (
              <g key={`track-${i}`}>
                <rect
                  x={tx * cell + 2}
                  y={ty * cell + 2}
                  width={cellRectSize}
                  height={cellRectSize}
                  rx={isDarkTheme ? 6 : 8}
                  fill={
                    isStart
                      ? COL_HEX[startColorIdx]
                      : isStarSafe
                        ? theme.starCellFill
                        : entryArrow
                          ? COL_HEX[entryArrow.color]
                          : defaultCellFill
                  }
                  fillOpacity={entryArrow && !isStart && !isStarSafe ? 0.16 : 1}
                  stroke={
                    isStart
                      ? boardTheme === 'neon' || boardTheme === 'tormenta_rayo'
                        ? COL_LIGHT[startColorIdx]
                        : '#ffffff'
                      : isStarSafe
                        ? theme.starCellStroke
                        : entryArrow
                          ? COL_HEX[entryArrow.color]
                          : theme.cellStroke
                  }
                  strokeWidth={isStart ? 1.8 : 1.1}
                />
                {(isStart || isStarSafe) && (
                  <polygon
                    points={starPoints(
                      cellCx,
                      cellCy,
                      isKillArena ? 12.5 : 10.5,
                      isKillArena ? 5.2 : 4.5
                    )}
                    fill={isStart ? '#ffffff' : theme.starIconColor}
                    fillOpacity={isStart ? 0.95 : 0.88}
                  />
                )}
                {entryArrow && !isStart && !isStarSafe && (
                  <g transform={`translate(${cellCx}, ${cellCy}) rotate(${entryArrow.rot})`}>
                    <path
                      d="M -6 -7 L 3 0 L -6 7 M 1 -7 L 9 0 L 1 7"
                      fill="none"
                      stroke={boardTheme === 'estadio' ? '#ffffff' : COL_HEX[entryArrow.color]}
                      strokeWidth={2.5}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      opacity={0.9}
                    />
                  </g>
                )}
              </g>
            );
          })}

          {/* Colored Home Columns (Classic) & Richly Colored Center Divider Lanes (Kill Mode) */}
          {cfg.colXY.map((cells, c) =>
            cells.map(([cx, cy], idx) => (
              <g key={`col-${c}-${idx}`}>
                <rect
                  x={cx * cell + 2}
                  y={cy * cell + 2}
                  width={cellRectSize}
                  height={cellRectSize}
                  rx={isDarkTheme ? 6 : 8}
                  fill={COL_HEX[c]}
                  fillOpacity={isKillArena ? 0.9 : boardTheme === 'neon' ? 0.88 : 0.94}
                  stroke={boardTheme === 'neon' ? COL_LIGHT[c] : '#ffffff'}
                  strokeOpacity={0.84}
                  strokeWidth={1.5}
                />
                {isKillArena ? (
                  <polygon
                    points={`${cx * cell + cell / 2},${cy * cell + cell / 2 - 7} ${cx * cell + cell / 2 + 7},${cy * cell + cell / 2} ${cx * cell + cell / 2},${cy * cell + cell / 2 + 7} ${cx * cell + cell / 2 - 7},${cy * cell + cell / 2}`}
                    fill="#ffffff"
                    fillOpacity={0.78}
                  />
                ) : (
                  <circle
                    cx={cx * cell + cell / 2}
                    cy={cy * cell + cell / 2}
                    r={boardTheme === 'estrellas' ? 5.5 : 4.5}
                    fill="#ffffff"
                    fillOpacity={boardTheme === 'estrellas' ? 0.55 : 0.42}
                  />
                )}
              </g>
            ))
          )}

          {/* Base Token Spots */}
          {cfg.baseXY.map((spots, c) =>
            spots.map(([bx, by], idx) => (
              <g key={`base-${c}-${idx}`} opacity={isKillArena ? 0.94 : 1}>
                <circle
                  cx={bx * cell + cell / 2}
                  cy={by * cell + cell / 2}
                  r={isKillArena ? 14.5 : 17.5}
                  fill={
                    boardTheme === 'estrellas'
                      ? COL_HEX[c]
                      : isDarkTheme || boardTheme === 'dia_padre'
                        ? '#0b1220'
                        : '#fffdf6'
                  }
                  fillOpacity={boardTheme === 'estrellas' ? 0.16 : 1}
                  stroke={boardTheme === 'neon' ? COL_LIGHT[c] : COL_HEX[c]}
                  strokeWidth={isKillArena ? 2.6 : 2.9}
                  strokeOpacity={0.98}
                />
                {boardTheme === 'estrellas' ? (
                  <polygon
                    points={starPoints(bx * cell + cell / 2, by * cell + cell / 2, isKillArena ? 8 : 10, isKillArena ? 3.5 : 4.2)}
                    fill={COL_HEX[c]}
                    fillOpacity={0.85}
                  />
                ) : (
                  <circle
                    cx={bx * cell + cell / 2}
                    cy={by * cell + cell / 2}
                    r={isKillArena ? 9.5 : 12}
                    fill={COL_HEX[c]}
                    fillOpacity={
                      boardTheme === 'magnetico' || boardTheme === 'neon' ? 0.42 : 0.34
                    }
                  />
                )}
              </g>
            ))
          )}

          {/* Center Emblem: Kill Arena Medallion (Kill Mode) OR Goal Triangles + Star (Classic) */}
          {isKillArena ? (
            <>
              <rect
                x={centerBoxPos}
                y={centerBoxPos}
                width={centerBoxSize}
                height={centerBoxSize}
                rx={12}
                fill="#110408"
                stroke="#ef4444"
                strokeWidth={2.8}
              />
              <defs>
                <clipPath id="survivalCenterClip">
                  <rect
                    x={centerBoxPos + 6}
                    y={centerBoxPos + 6}
                    width={centerBoxSize - 12}
                    height={centerBoxSize - 12}
                    rx={10}
                  />
                </clipPath>
              </defs>
              {/* Fallback Crossed Swords + Skull behind image */}
              <circle
                cx={centerMid}
                cy={centerMid}
                r={46}
                fill="#290810"
                stroke="#ef4444"
                strokeOpacity={0.55}
                strokeWidth={2}
                strokeDasharray="6 4"
              />
              <line x1={centerMid - 30} y1={centerMid + 30} x2={centerMid + 30} y2={centerMid - 30} stroke="#cbd5e1" strokeWidth={4.5} strokeLinecap="round" />
              <line x1={centerMid + 30} y1={centerMid + 30} x2={centerMid - 30} y2={centerMid - 30} stroke="#cbd5e1" strokeWidth={4.5} strokeLinecap="round" />
              <circle cx={centerMid} cy={centerMid} r={22} fill="#7f1d1d" stroke="#fca5a5" strokeWidth={2.5} />
              <circle cx={centerMid} cy={centerMid - 2} r={9.5} fill="#fef2f2" />
              <circle cx={centerMid - 3.6} cy={centerMid - 2} r={2.3} fill="#dc2626" />
              <circle cx={centerMid + 3.6} cy={centerMid - 2} r={2.3} fill="#dc2626" />
              {/* Generated Horror-Survival Emblem */}
              <image
                href={survivalEmblemImg}
                x={centerBoxPos + 6}
                y={centerBoxPos + 6}
                width={centerBoxSize - 12}
                height={centerBoxSize - 12}
                clipPath="url(#survivalCenterClip)"
                preserveAspectRatio="xMidYMid slice"
              />
              <rect
                x={centerBoxPos + 6}
                y={centerBoxPos + 6}
                width={centerBoxSize - 12}
                height={centerBoxSize - 12}
                rx={10}
                fill="none"
                stroke="#ef4444"
                strokeOpacity={0.75}
                strokeWidth={2}
              />
            </>
          ) : (
            <>
              <rect
                x={centerBoxPos}
                y={centerBoxPos}
                width={centerBoxSize}
                height={centerBoxSize}
                fill="#fffdf6"
                stroke={boardTheme === 'negro' || boardTheme === 'neon' ? '#22d3ee' : '#d99b1e'}
                strokeWidth={2}
              />
              {centerTriangles.map((pts, c) => (
                <polygon
                  key={`tri-${c}`}
                  points={pts}
                  fill={COL_HEX[c]}
                  stroke="#fffdf6"
                  strokeWidth={1.8}
                />
              ))}

              {/* Center Medallion */}
              <circle
                cx={centerMid}
                cy={centerMid}
                r={21}
                fill={theme.centerCircleFill}
                stroke={theme.centerCircleStroke}
                strokeWidth={3}
              />
              <polygon
                points={starPoints(centerMid, centerMid, 13.5, 5.8)}
                fill={boardTheme === 'frostvale' ? '#bae6fd' : '#ffd166'}
                stroke="#fff3c4"
                strokeWidth={1}
              />
            </>
          )}

          {/* Active Pieces Layer */}
          <g>
            {flatPieces.map(({ item, cx, cy, scale }) => {
              const pieceKey = `${item.seat}-${item.pieceId}`;
              const isHopping = hoppingPieceKey === pieceKey;
              return (
                <g
                  key={pieceKey}
                  className={`ludo-piece-group ${item.isLegal ? 'legal cursor-pointer' : ''}`}
                  style={{ transform: `translate(${cx}px, ${cy}px)` }}
                  onClick={() => {
                    if (item.isLegal && !previewMode) onSelectPiece(item.pieceId);
                  }}
                >
                  {item.isLegal && <circle r={24} fill="transparent" />}

                  <g
                    className={`ludo-piece-inner ${
                      isHopping ? (hopPulseTick % 2 === 0 ? 'step-a' : 'step-b') : ''
                    }`}
                  >
                    {item.isLegal && (
                      <circle className="ludo-piece-ring" r={19.5 * scale} />
                    )}
                    <PieceGraphic
                      colorIndex={item.color}
                      pieceStyle={pieceStyle}
                      scale={scale}
                    />
                  </g>
                </g>
              );
            })}
          </g>
        </svg>

        {!previewMode && (
          <ConfettiCanvas triggerKey={goalConfettiKey} mode="burst" originX={0.5} originY={0.5} />
        )}

        {/* Skull Capture Effects Layer */}
        {captureEvents.map((ev) => {
          const leftPct = ((ev.x * cell + cell / 2) / viewSize) * 100;
          const topPct = ((ev.y * cell + cell / 2) / viewSize) * 100;
          return (
            <div
              key={ev.id}
              className="pointer-events-none absolute z-30"
              style={{ left: `${leftPct}%`, top: `${topPct}%` }}
            >
              <div className="capture-shockwave-fx absolute h-14 w-14 rounded-full border-4 border-[#ff4d5e] bg-[#ff4d5e]/25" />
              <div className="capture-skull-fx flex flex-col items-center whitespace-nowrap">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#1a0b0e] text-2xl shadow-xl ring-2 ring-[#ff4d5e]">
                  💀
                </div>
                <span className="mt-1 rounded-md bg-[#8e0c20] px-2 py-0.5 text-[11px] font-extrabold text-white shadow-md">
                  ¡Eliminado!
                </span>
              </div>
            </div>
          );
        })}

        {/* Center Goal Celebration Badges (Classic Only) */}
        {!isKillArena &&
          goalEvents.map((ev) => (
            <div key={ev.id} className="pointer-events-none absolute left-1/2 top-1/2 z-40">
              <div className="goal-badge-fx flex flex-col items-center whitespace-nowrap">
                <div className="rounded-xl bg-[#06301f]/95 px-3 py-1.5 text-center shadow-2xl ring-2 ring-[#ffd166]">
                  <div className="text-sm font-extrabold text-[#ffd166]">
                    🎉 ¡A la meta! ({ev.finishedCount}/4)
                  </div>
                  <div className="text-[11px] font-semibold text-white">{ev.playerName}</div>
                </div>
              </div>
            </div>
          ))}
      </div>
    </div>
  );
});
