import React from 'react';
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
}> = ({ colorIndex, pieceStyle, scale = 1 }) => {
  const hex = COL_HEX[colorIndex];
  const dark = COL_DARK[colorIndex];
  const light = COL_LIGHT[colorIndex];
  const gradId = `pieceGrad-${colorIndex}`;

  const renderBaseDisc = (strokeColor = '#ffffff', strokeW = 2.2) => (
    <>
      <circle r={15.2} fill="#090e1a" />
      <circle r={14.5} fill={`url(#${gradId})`} stroke={strokeColor} strokeWidth={strokeW} />
      <circle r={11.8} fill="none" stroke={dark} strokeOpacity={0.55} strokeWidth={1.1} />
    </>
  );

  if (pieceStyle === 'arbolito') {
    return (
      <g filter="url(#pieceShadow)" transform={`scale(${scale})`}>
        {renderBaseDisc('#ffffff', 2.2)}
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
      </g>
    );
  }

  if (pieceStyle === 'calabaza') {
    return (
      <g filter="url(#pieceShadow)" transform={`scale(${scale})`}>
        {renderBaseDisc('#ffffff', 2.2)}
        <path d="M -1.5 -8.5 L 1.5 -12.5 L 3.5 -11.5 L 1.5 -8 Z" fill="#15803d" />
        <ellipse cx="0" cy="1.5" rx="10.5" ry="8.5" fill="#f97316" stroke="#431407" strokeWidth="1.1" />
        <ellipse cx="0" cy="1.5" rx="5.5" ry="8.3" fill="none" stroke="#c2410c" strokeWidth="1" />
        <polygon points="-5,-2 -2,-2 -3.5,0.5" fill="#fef08a" />
        <polygon points="2,-2 5,-2 3.5,0.5" fill="#fef08a" />
        <path d="M -5 3.5 Q 0 7 5 3.5 L 3.5 5.2 L 1.5 4 L 0 5.5 L -1.5 4 L -3.5 5.2 Z" fill="#fef08a" />
      </g>
    );
  }

  if (pieceStyle === 'corazon') {
    return (
      <g filter="url(#pieceShadow)" transform={`scale(${scale})`}>
        {renderBaseDisc('#ffffff', 2.2)}
        <circle r={11.5} fill="none" stroke="#fbcfe8" strokeWidth={1.1} strokeOpacity={0.85} />
        <path
          d="M 0 8.5 C -11 1.5 -10.5 -7.5 -4.5 -8.2 C -1.8 -8.5 0 -6.2 0 -4.8 C 0 -6.2 1.8 -8.5 4.5 -8.2 C 10.5 -7.5 11 1.5 0 8.5 Z"
          fill="#ff2e63"
          stroke="#ffffff"
          strokeWidth={1.4}
          strokeLinejoin="round"
        />
        <circle cx="-3.5" cy="-3.8" r="1.5" fill="#ffffff" fillOpacity={0.75} />
      </g>
    );
  }

  if (pieceStyle === 'rosa_madre') {
    return (
      <g filter="url(#pieceShadow)" transform={`scale(${scale})`}>
        {renderBaseDisc('#ffffff', 2.2)}
        <ellipse cx="-6.5" cy="5.5" rx="4.5" ry="2.5" fill="#16a34a" transform="rotate(-25 -6.5 5.5)" />
        <ellipse cx="6.5" cy="5.5" rx="4.5" ry="2.5" fill="#16a34a" transform="rotate(25 6.5 5.5)" />
        <circle cx="0" cy="-4.5" r="4.8" fill="#f472b6" stroke="#ffffff" strokeWidth="0.9" />
        <circle cx="4.8" cy="-0.5" r="4.8" fill="#f472b6" stroke="#ffffff" strokeWidth="0.9" />
        <circle cx="-4.8" cy="-0.5" r="4.8" fill="#f472b6" stroke="#ffffff" strokeWidth="0.9" />
        <circle cx="3" cy="4.2" r="4.5" fill="#ec4899" stroke="#ffffff" strokeWidth="0.9" />
        <circle cx="-3" cy="4.2" r="4.5" fill="#ec4899" stroke="#ffffff" strokeWidth="0.9" />
        <circle cx="0" cy="0.2" r="3.5" fill="#ffd166" stroke="#b45309" strokeWidth="0.7" />
      </g>
    );
  }

  if (pieceStyle === 'corbata_padre') {
    return (
      <g filter="url(#pieceShadow)" transform={`scale(${scale})`}>
        {renderBaseDisc('#ffd166', 2.3)}
        <circle r={11} fill="#0f172a" fillOpacity={0.85} />
        <path
          d="M 0 -2.5 C -3 -5.5 -7.5 -4.5 -8 -1 C -6 -0.2 -3.5 -0.8 0 -1.5 C 3.5 -0.8 6 -0.2 8 -1 C 7.5 -4.5 3 -5.5 0 -2.5 Z"
          fill="#f8fafc"
        />
        <polygon points="-7.5,2 -1,5 -7.5,8" fill="#ffd166" />
        <polygon points="7.5,2 1,5 7.5,8" fill="#ffd166" />
        <circle cx="0" cy="5" r="2.2" fill="#f59e0b" stroke="#ffffff" strokeWidth="0.7" />
      </g>
    );
  }

  if (pieceStyle === 'globo_nino') {
    return (
      <g filter="url(#pieceShadow)" transform={`scale(${scale})`}>
        {renderBaseDisc('#ffffff', 2.2)}
        <polygon points="-6,4 -9.5,8 -3.5,6.5" fill="#ff4d5e" stroke="#ffffff" strokeWidth="0.7" />
        <polygon points="6,4 9.5,8 3.5,6.5" fill="#ff4d5e" stroke="#ffffff" strokeWidth="0.7" />
        <path d="M 0 -11 C 5 -5 5 3 3.5 6.5 L -3.5 6.5 C -5 3 -5 -5 0 -11 Z" fill="#ffffff" stroke="#1e293b" strokeWidth="0.8" />
        <path d="M 0 -11 C 2.5 -7.5 3 -5 3.3 -4 L -3.3 -4 C -3 -5 -2.5 -7.5 0 -11 Z" fill="#ffd166" />
        <circle cx="0" cy="0" r="2.3" fill="#38bdf8" stroke="#0284c7" strokeWidth="0.7" />
        <polygon points="-2,6.5 2,6.5 0,10.5" fill="#f97316" />
      </g>
    );
  }

  if (pieceStyle === 'copa_anonuevo') {
    return (
      <g filter="url(#pieceShadow)" transform={`scale(${scale})`}>
        {renderBaseDisc('#ffd166', 2.4)}
        <circle r={10.5} fill="#090d16" fillOpacity={0.85} />
        <polygon points={starPoints(0, 0, 8.5, 3.2)} fill="#ffd166" />
        <circle cx="-6" cy="-5" r="1.4" fill="#ffffff" />
        <circle cx="6.5" cy="-4.5" r="1.2" fill="#fde047" />
        <circle cx="5" cy="6" r="1.4" fill="#ffffff" />
      </g>
    );
  }

  if (pieceStyle === 'huevo_pascua') {
    return (
      <g filter="url(#pieceShadow)" transform={`scale(${scale})`}>
        {renderBaseDisc('#ffffff', 2.2)}
        <ellipse cx="-3.5" cy="-9" rx="2.3" ry="5" fill="#ffffff" stroke="#ec4899" strokeWidth="0.8" transform="rotate(-12 -3.5 -9)" />
        <ellipse cx="3.5" cy="-9" rx="2.3" ry="5" fill="#ffffff" stroke="#ec4899" strokeWidth="0.8" transform="rotate(12 3.5 -9)" />
        <ellipse cx="0" cy="1.8" rx="7.5" ry="9" fill="#fef08a" stroke="#ffffff" strokeWidth="1.2" />
        <path d="M -7 0 L -3.5 2.2 L 0 0 L 3.5 2.2 L 7 0" fill="none" stroke="#ec4899" strokeWidth="1.6" strokeLinecap="round" />
        <circle cx="0" cy="5.5" r="1.6" fill="#38bdf8" />
        <circle cx="-3.8" cy="-3.2" r="1.3" fill="#4ade80" />
        <circle cx="3.8" cy="-3.2" r="1.3" fill="#4ade80" />
      </g>
    );
  }

  if (pieceStyle === 'escarapela') {
    return (
      <g filter="url(#pieceShadow)" transform={`scale(${scale})`}>
        {renderBaseDisc('#ffd166', 2.2)}
        <circle r={10.5} fill="#dc2626" stroke="#ffffff" strokeWidth="1.2" />
        <circle r={6.8} fill="#ffffff" />
        <circle r={3.6} fill="#dc2626" />
        <circle r={1.8} fill="#ffd166" />
      </g>
    );
  }

  if (pieceStyle === 'peon') {
    return (
      <g filter="url(#pieceShadow)" transform={`scale(${scale})`}>
        <ellipse cx="0" cy="7.5" rx="13.2" ry="6.6" fill="#090e1a" />
        <ellipse cx="0" cy="7.5" rx="12.5" ry="6" fill={dark} stroke="#ffffff" strokeWidth="2.1" />
        <path
          d="M -8.5 6 L -4 -6 L 4 -6 L 8.5 6 Z"
          fill={`url(#${gradId})`}
          stroke="#ffffff"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <circle cx="0" cy="-8.5" r="6.2" fill={hex} stroke="#ffffff" strokeWidth="2" />
        <circle cx="-1.8" cy="-10" r="2" fill="#ffffff" fillOpacity={0.75} />
      </g>
    );
  }

  if (pieceStyle === 'estrella') {
    return (
      <g filter="url(#pieceShadow)" transform={`scale(${scale})`}>
        {renderBaseDisc('#ffffff', 2.4)}
        <circle r={11} fill="none" stroke="#ffd166" strokeWidth={1.3} strokeOpacity={0.9} />
        <polygon
          points={starPoints(0, 0, 8.2, 3.6)}
          fill="#ffd166"
          stroke="#78350f"
          strokeWidth={0.7}
        />
      </g>
    );
  }

  if (pieceStyle === 'corona') {
    return (
      <g filter="url(#pieceShadow)" transform={`scale(${scale})`}>
        {renderBaseDisc('#ffd166', 2.5)}
        <path
          d="M -7.5 4 L -8.5 -4.5 L -3.5 -0.5 L 0 -7 L 3.5 -0.5 L 8.5 -4.5 L 7.5 4 Z"
          fill="#ffd166"
          stroke="#5c3d00"
          strokeWidth={0.8}
          strokeLinejoin="round"
        />
        <rect x="-7.5" y="4.5" width="15" height="2.4" rx="1" fill="#ffd166" />
      </g>
    );
  }

  if (pieceStyle === 'navidena') {
    return (
      <g filter="url(#pieceShadow)" transform={`scale(${scale})`}>
        <circle r={14.8} fill="#090e1a" />
        <circle r={14} fill={`url(#${gradId})`} stroke="#ffffff" strokeWidth={2.3} />
        <rect
          x="-3.5"
          y="-16"
          width="7"
          height="3.2"
          rx="1.2"
          fill="#ffd166"
          stroke="#7a5200"
          strokeWidth="0.7"
        />
        <circle cx="0" cy="-17.4" r="1.8" fill="none" stroke="#ffd166" strokeWidth="1.3" />
        <path
          d="M -10.5 1.5 Q 0 6.5 10.5 1.5"
          fill="none"
          stroke="#ffd166"
          strokeWidth={2}
          strokeLinecap="round"
        />
        <circle cx="-4.2" cy="-4.2" r="3" fill="#ffffff" fillOpacity={0.55} />
      </g>
    );
  }

  // Default: clasica (rich saturated enamel + dark rim + bright ring + crisp core)
  return (
    <g filter="url(#pieceShadow)" transform={`scale(${scale})`}>
      <circle r={15.3} fill="#090e1a" />
      <circle r={14.4} fill={`url(#${gradId})`} stroke="#ffffff" strokeWidth={2.3} />
      <circle r={9.2} fill="none" stroke="#ffffff" strokeOpacity={0.55} strokeWidth={1.3} />
      <circle r={5.2} fill={light} fillOpacity={0.75} stroke={dark} strokeOpacity={0.65} strokeWidth={0.9} />
      <circle cx="-4.6" cy="-5.2" r="2.3" fill="#ffffff" fillOpacity={0.7} />
    </g>
  );
};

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
    outerWrap: 'from-[#c8102e] via-[#8e0c20] to-[#0f5132] ring-[#ffd166]/70',
    innerBorder: 'bg-[#fffdf6] ring-[#d99b1e]/40',
    boardFill: '#fffaf0',
    cellFill: '#fffcf5',
    cellStroke: '#dfd5ba',
    starCellFill: '#fef3c7',
    starCellStroke: '#e6b84d',
    starIconColor: '#d99b1e',
    quadInnerFill: '#fffdf8',
    quadInnerStroke: '#e8d6a8',
    quadFillOpacity: 0.25,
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
    quadFillOpacity: 0.34,
    centerCircleFill: '#1e1b4b',
    centerCircleStroke: '#f97316',
  },
  san_valentin: {
    outerWrap: 'from-[#ec4899] via-[#be185d] to-[#9f1239] ring-[#fbcfe8]/85',
    innerBorder: 'bg-[#fff1f2] ring-[#f43f5e]/40',
    boardFill: '#fff1f2',
    cellFill: '#ffffff',
    cellStroke: '#fecdd3',
    starCellFill: '#ffe4e6',
    starCellStroke: '#fb7185',
    starIconColor: '#e11d48',
    quadInnerFill: '#fff5f7',
    quadInnerStroke: '#fda4af',
    quadFillOpacity: 0.45,
    centerCircleFill: '#9f1239',
    centerCircleStroke: '#fbcfe8',
  },
  dia_madre: {
    outerWrap: 'from-[#db2777] via-[#9d174d] to-[#831843] ring-[#fde68a]/80',
    innerBorder: 'bg-[#fdf2f8] ring-[#f472b6]/40',
    boardFill: '#fdf2f8',
    cellFill: '#ffffff',
    cellStroke: '#fbcfe8',
    starCellFill: '#fef3c7',
    starCellStroke: '#f59e0b',
    starIconColor: '#db2777',
    quadInnerFill: '#ffffff',
    quadInnerStroke: '#f472b6',
    quadFillOpacity: 0.36,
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
    quadFillOpacity: 0.85,
    centerCircleFill: '#0f172a',
    centerCircleStroke: '#fbbf24',
  },
  dia_nino: {
    outerWrap: 'from-[#0ea5e9] via-[#6366f1] to-[#ec4899] ring-[#fde047]/85',
    innerBorder: 'bg-[#f0f9ff] ring-[#38bdf8]/45',
    boardFill: '#f0f9ff',
    cellFill: '#ffffff',
    cellStroke: '#bae6fd',
    starCellFill: '#fef08a',
    starCellStroke: '#f59e0b',
    starIconColor: '#f97316',
    quadInnerFill: '#ffffff',
    quadInnerStroke: '#38bdf8',
    quadFillOpacity: 0.82,
    centerCircleFill: '#4f46e5',
    centerCircleStroke: '#fde047',
  },
  ano_nuevo: {
    outerWrap: 'from-[#422006] via-[#1c1917] to-[#09090b] ring-[#ffd166]/85',
    innerBorder: 'bg-[#111113] ring-[#fbbf24]/45',
    boardFill: '#09090b',
    cellFill: '#18181b',
    cellStroke: '#a16207',
    starCellFill: '#422006',
    starCellStroke: '#ffd166',
    starIconColor: '#ffd166',
    quadInnerFill: '#141417',
    quadInnerStroke: '#ffd166',
    quadFillOpacity: 0.25,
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
    quadFillOpacity: 0.28,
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
    quadFillOpacity: 0.42,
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
    quadFillOpacity: 0.4,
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
    quadFillOpacity: 0.36,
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
};

export const LudoBoard: React.FC<LudoBoardProps> = ({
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
  const viewSize = isKillArena ? 550 : 600;
  const quadList = isKillArena ? KILL_QUAD : QUAD;
  const quadOuterSize = isKillArena ? 194 : 234;
  const quadInnerOffset = isKillArena ? 18 : 22;
  const quadInnerSize = isKillArena ? 164 : 196;
  const quadHalf = isKillArena ? 100 : 120;
  const circleR = isKillArena ? 78 : 95;
  const circleInnerR = isKillArena ? 68 : 84;
  const centerTriangles = isKillArena ? KILL_CENTER_TRI : CENTER_TRI;
  const centerBoxPos = isKillArena ? 200 : 240;
  const centerBoxSize = isKillArena ? 150 : 120;
  const centerMid = viewSize / 2;
  const cellRectSize = cell - 4;
  const basePieceScale = isKillArena ? 1.14 : 1;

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
    boardTheme === 'galaxia_oro';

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
            <filter id="pieceShadow" x="-40%" y="-40%" width="180%" height="180%">
              <feDropShadow dx="0" dy="2.8" stdDeviation="2.2" floodColor="#000" floodOpacity="0.62" />
            </filter>
          </defs>

          {/* Base Board */}
          <rect x="0" y="0" width={viewSize} height={viewSize} rx="16" fill={theme.boardFill} />
          {boardTheme === 'estadio' && (
            <rect x="0" y="0" width={viewSize} height={viewSize} rx="16" fill="url(#stadiumTurf)" />
          )}
          {boardTheme === 'navidad' && (
            <rect x="0" y="0" width={viewSize} height={viewSize} rx="16" fill="url(#candyStripe)" />
          )}
          {boardTheme === 'madera' && (
            <rect x="0" y="0" width={viewSize} height={viewSize} rx="16" fill="url(#woodGrain)" />
          )}
          {boardTheme === 'frostvale' && (
            <rect x="0" y="0" width={viewSize} height={viewSize} rx="16" fill="url(#frostSnow)" />
          )}
          {boardTheme === 'oceano' && (
            <rect x="0" y="0" width={viewSize} height={viewSize} rx="16" fill="url(#oceanWaves)" />
          )}
          {(boardTheme === 'neon' || boardTheme === 'halloween' || boardTheme === 'tormenta_rayo') && (
            <rect x="0" y="0" width={viewSize} height={viewSize} rx="16" fill="url(#neonGrid)" />
          )}
          {boardTheme === 'fuego_infernal' && (
            <rect x="0" y="0" width={viewSize} height={viewSize} rx="16" fill="url(#lavaCracks)" />
          )}
          {(boardTheme === 'dia_nino' || boardTheme === 'pascua') && (
            <rect x="0" y="0" width={viewSize} height={viewSize} rx="16" fill="url(#confettiDots)" />
          )}
          {(boardTheme === 'ano_nuevo' || boardTheme === 'galaxia_oro') && (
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
                ) : (
                  <rect
                    x={qx * cell + quadInnerOffset}
                    y={qy * cell + quadInnerOffset}
                    width={quadInnerSize}
                    height={quadInnerSize}
                    rx={22}
                    fill={theme.quadInnerFill}
                    stroke={theme.quadInnerStroke}
                    strokeWidth={1.8}
                  />
                )}

                {boardTheme === 'navidad' && (
                  <>
                    <polygon
                      points={starPoints(centerX, centerY, 22, 9)}
                      fill={COL_HEX[c]}
                      fillOpacity={0.14}
                    />
                    <circle cx={x0 + 13} cy={y0 + 13} r={4} fill="#c8102e" fillOpacity={0.85} className="anim-twinkle" />
                    <circle cx={x0 + 21} cy={y0 + 11} r={3.5} fill="#22a958" fillOpacity={0.85} />
                    <circle cx={x0 + 12} cy={y0 + 21} r={3.5} fill="#22a958" fillOpacity={0.85} />
                  </>
                )}
              </g>
            );
          })}

          {/* Main Track Cells (52 Classic OR 36 Compact Kill-Mode) */}
          {cfg.trackXY.map(([tx, ty], i) => {
            const startColorIdx = cfg.start.findIndex((s) => s === i);
            const isStarSafe = isKillArena ? false : STAR_ONLY_INDICES.has(i);
            const isStart = startColorIdx >= 0;
            const entryArrow = isKillArena
              ? ({
                  34: { color: 0, rot: -90 },
                  7: { color: 1, rot: 0 },
                  16: { color: 2, rot: 90 },
                  25: { color: 3, rot: 180 },
                }[i] ?? null)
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
                        : defaultCellFill
                  }
                  stroke={
                    isStart
                      ? boardTheme === 'neon' || boardTheme === 'tormenta_rayo'
                        ? COL_LIGHT[startColorIdx]
                        : COL_HEX[startColorIdx]
                      : isStarSafe
                        ? theme.starCellStroke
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

          {/* Colored Home Columns */}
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
                  fillOpacity={boardTheme === 'neon' ? 0.88 : 0.94}
                  stroke={boardTheme === 'neon' ? COL_LIGHT[c] : '#ffffff'}
                  strokeOpacity={0.78}
                  strokeWidth={1.4}
                />
                <circle
                  cx={cx * cell + cell / 2}
                  cy={cy * cell + cell / 2}
                  r={boardTheme === 'estrellas' ? 5.5 : 4.5}
                  fill="#ffffff"
                  fillOpacity={boardTheme === 'estrellas' ? 0.55 : 0.35}
                />
              </g>
            ))
          )}

          {/* Base Token Spots (shown as subtle home pads in Kill Mode since pieces start outside) */}
          {cfg.baseXY.map((spots, c) =>
            spots.map(([bx, by], idx) => (
              <g key={`base-${c}-${idx}`} opacity={isKillArena ? 0.55 : 1}>
                <circle
                  cx={bx * cell + cell / 2}
                  cy={by * cell + cell / 2}
                  r={isKillArena ? 19 : 17.5}
                  fill={
                    boardTheme === 'estrellas'
                      ? COL_HEX[c]
                      : isDarkTheme || boardTheme === 'dia_padre'
                        ? '#0b1220'
                        : '#fffdf6'
                  }
                  fillOpacity={boardTheme === 'estrellas' ? 0.16 : 1}
                  stroke={boardTheme === 'neon' ? COL_LIGHT[c] : COL_HEX[c]}
                  strokeWidth={2.8}
                  strokeOpacity={0.95}
                />
                {boardTheme === 'estrellas' ? (
                  <polygon
                    points={starPoints(bx * cell + cell / 2, by * cell + cell / 2, 10, 4.2)}
                    fill={COL_HEX[c]}
                    fillOpacity={0.85}
                  />
                ) : (
                  <circle
                    cx={bx * cell + cell / 2}
                    cy={by * cell + cell / 2}
                    r={isKillArena ? 12 : 11.5}
                    fill={COL_HEX[c]}
                    fillOpacity={
                      boardTheme === 'magnetico' || boardTheme === 'neon' ? 0.32 : 0.18
                    }
                  />
                )}
              </g>
            ))
          )}

          {/* Center Goal Triangles */}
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
            r={isKillArena ? 25 : 21}
            fill={theme.centerCircleFill}
            stroke={theme.centerCircleStroke}
            strokeWidth={3}
          />
          <polygon
            points={starPoints(centerMid, centerMid, isKillArena ? 16 : 13.5, isKillArena ? 6.8 : 5.8)}
            fill={boardTheme === 'frostvale' ? '#bae6fd' : '#ffd166'}
            stroke="#fff3c4"
            strokeWidth={1}
          />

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

        {/* Center Goal Celebration Badges */}
        {goalEvents.map((ev) => (
          <div key={ev.id} className="pointer-events-none absolute left-1/2 top-1/2 z-30">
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
};
