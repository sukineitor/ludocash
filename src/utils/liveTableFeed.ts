import { ArcadeGameType } from '../types';

export type LiveBetGameType = ArcadeGameType;
export type LiveBetStatus = 'betting' | 'playing' | 'won' | 'lost';

export interface LiveTableBetEntry {
  id: string;
  username: string;
  isUser?: boolean;
  isBot?: boolean;
  betKind: 'coins' | 'cash';
  stakeAmount: number; // integer coins or integer credit cents (10 cents = 1 Cr)
  status: LiveBetStatus;
  detail?: string;
  multiplierBps?: number; // integer multiple * 100 (e.g., 200 = 2×, 300 = 3×)
  payoutAmount: number; // integer coins or integer credit cents
  coinReward?: number; // optional integer gold coins won on cash claw play
  updatedAt: number;
}

const BOT_NAMES = [
  'Mateo_PE',
  'Valeria99',
  'DiegoGold',
  'CamilaVIP',
  'Sebas_77',
  'LuciaLuck',
  'AndresPro',
  'Sofi_Win',
  'JhonnyCr',
  'Renata_X',
  'Fabián88',
  'Katy_Oro',
  'BrunoMax',
  'NadiaTop',
  'Gabo_777',
  'TomiPlay',
  'Majo_PE',
  'LeoFortuna',
];

// Strictly integer Credits (10 cents = 1 Cr -> 1, 2, 5, 10, 20, 50 Cr) and integer Coins
const BOT_CASH_CENTS = [10, 20, 50, 100, 200, 500];
const BOT_COIN_STAKES = [20, 50, 100, 150, 250, 500];

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pickRandom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function buildBotNamePool(communityNames?: string[], excludeName?: string): string[] {
  const excluded = (excludeName || '').trim().toLowerCase();
  const seen = new Set<string>();
  const pool: string[] = [];

  for (const raw of [...(communityNames || []), ...BOT_NAMES]) {
    const clean = raw.trim();
    if (!clean || clean.toLowerCase() === excluded) continue;
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      pool.push(clean);
    }
  }
  return pool.length > 0 ? pool : BOT_NAMES;
}

export function generateClawBotEntry(
  seq: number,
  communityNames?: string[],
  excludeName?: string
): LiveTableBetEntry {
  const pool = buildBotNamePool(communityNames, excludeName);
  const username = pickRandom(pool);
  const stakeAmount = pickRandom(BOT_CASH_CENTS);
  const won = Math.random() < 0.36;
  if (!won) {
    return {
      id: `bot-claw-${seq}-${Date.now()}`,
      username,
      isBot: true,
      betKind: 'cash',
      stakeAmount,
      status: 'lost',
      detail: 'La garra soltó el premio',
      multiplierBps: 0,
      payoutAmount: 0,
      updatedAt: Date.now(),
    };
  }
  const wonCredits = Math.random() < 0.48;
  if (wonCredits) {
    const mult = pickRandom([2, 2, 3, 5]);
    return {
      id: `bot-claw-${seq}-${Date.now()}`,
      username,
      isBot: true,
      betKind: 'cash',
      stakeAmount,
      status: 'won',
      detail: `Cápsula Créditos (${mult}×)`,
      multiplierBps: mult * 100,
      payoutAmount: stakeAmount * mult,
      updatedAt: Date.now(),
    };
  }
  const stakeCr = Math.round(stakeAmount / 10);
  const coinReward = stakeCr * pickRandom([40, 60, 80, 120]);
  return {
    id: `bot-claw-${seq}-${Date.now()}`,
    username,
    isBot: true,
    betKind: 'cash',
    stakeAmount,
    status: 'won',
    detail: `Peluche Oro (+${coinReward} 🪙)`,
    multiplierBps: 100,
    payoutAmount: 0,
    coinReward,
    updatedAt: Date.now(),
  };
}

export function generateTaiwanBingoBotEntry(
  seq: number,
  communityNames?: string[],
  excludeName?: string
): LiveTableBetEntry {
  const pool = buildBotNamePool(communityNames, excludeName);
  const username = pickRandom(pool);
  const betKind: 'coins' | 'cash' = Math.random() < 0.45 ? 'cash' : 'coins';
  const stakeAmount = betKind === 'cash' ? pickRandom(BOT_CASH_CENTS) : pickRandom(BOT_COIN_STAKES);
  const won = Math.random() < 0.28;
  const fruits = [
    { name: '🍒 Cereza', mult: 2 },
    { name: '🍊 Naranja', mult: 2 },
    { name: '🍉 Sandía', mult: 3 },
    { name: '🔔 Campana', mult: 4 },
    { name: '⭐ Estrella', mult: 6 },
    { name: '77 Siete', mult: 10 },
  ];
  const pick = pickRandom(fruits);
  return {
    id: `bot-tb-${seq}-${Date.now()}`,
    username,
    isBot: true,
    betKind,
    stakeAmount,
    status: won ? 'won' : 'lost',
    detail: won ? `4× ${pick.name}` : 'Sin línea de 4',
    multiplierBps: won ? pick.mult * 100 : 0,
    payoutAmount: won ? stakeAmount * pick.mult : 0,
    updatedAt: Date.now(),
  };
}

export interface IntegerBetBotEntry extends LiveTableBetEntry {
  pickKind: string;
}

export function generateDiceBotBets(
  roundNum: number,
  communityNames?: string[],
  excludeName?: string
): IntegerBetBotEntry[] {
  const pool = buildBotNamePool(communityNames, excludeName);
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  const count = randInt(5, 8);
  const now = Date.now();
  const options = [
    { kind: 'low', label: 'Menor (2–6)' },
    { kind: 'high', label: 'Mayor (8–12)' },
    { kind: 'even', label: 'Par' },
    { kind: 'odd', label: 'Impar' },
    { kind: 'seven', label: 'Exacto 7' },
    { kind: 'double', label: 'Doble' },
  ];

  return shuffled.slice(0, count).map((username, idx) => {
    const betKind: 'coins' | 'cash' = Math.random() < 0.45 ? 'cash' : 'coins';
    const stakeAmount = betKind === 'cash' ? pickRandom(BOT_CASH_CENTS) : pickRandom(BOT_COIN_STAKES);
    const pick = pickRandom(options);
    return {
      id: `bot-dc-${roundNum}-${idx}`,
      username,
      isBot: true,
      betKind,
      stakeAmount,
      status: 'playing',
      detail: pick.label,
      pickKind: pick.kind,
      payoutAmount: 0,
      updatedAt: now,
    };
  });
}

export function generateWheelBotBets(
  roundNum: number,
  communityNames?: string[],
  excludeName?: string
): IntegerBetBotEntry[] {
  const pool = buildBotNamePool(communityNames, excludeName);
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  const count = randInt(5, 8);
  const now = Date.now();
  const options = [
    { kind: 'x2', label: 'Esmeralda 2×' },
    { kind: 'x2', label: 'Esmeralda 2×' },
    { kind: 'x3', label: 'Zafiro 3×' },
    { kind: 'x5', label: 'Rubí 5×' },
    { kind: 'x12', label: 'Corona 12×' },
  ];

  return shuffled.slice(0, count).map((username, idx) => {
    const betKind: 'coins' | 'cash' = Math.random() < 0.45 ? 'cash' : 'coins';
    const stakeAmount = betKind === 'cash' ? pickRandom(BOT_CASH_CENTS) : pickRandom(BOT_COIN_STAKES);
    const pick = pickRandom(options);
    return {
      id: `bot-wh-${roundNum}-${idx}`,
      username,
      isBot: true,
      betKind,
      stakeAmount,
      status: 'playing',
      detail: pick.label,
      pickKind: pick.kind,
      payoutAmount: 0,
      updatedAt: now,
    };
  });
}
