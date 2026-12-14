import { FriendInviteTarget, LudoState, PlayerCount, PlayerSeatInfo, TableOpponentMode } from '../types';

// Ultra-vibrant high-contrast piece palette (deep saturation + strong dark/light separation)
export const COL_HEX = ['#DC0B2B', '#009E49', '#F59E0B', '#0B5FFF'] as const;
export const COL_DARK = ['#8A0016', '#005E29', '#B45309', '#0035A3'] as const;
export const COL_LIGHT = ['#FF5C75', '#34D37B', '#FCD34D', '#5B9BFF'] as const;
export const COLOR_NAMES = ['Rojo', 'Verde', 'Amarillo', 'Azul'] as const;

export const BASE = -1;

// Classic 15x15 constants
export const START = [0, 13, 26, 39] as const;
export const TRACK = 52;
export const LOOP_MAX = 50;
export const FINISH = 57;

// Compact Kill-Mode 9x9 constants (3-cell arms / 3 renglones, 28-cell endless kill ring, zero goal entry)
export const KILL_START = [0, 7, 14, 21] as const;
export const KILL_TRACK = 28;
export const KILL_LOOP_MAX = 27;
export const KILL_FINISH = 28;

// Classic 8 safe star squares on the 52-cell track (starts + stars)
export const SAFE_TRACK_INDICES = new Set([0, 8, 13, 21, 26, 34, 39, 47]);
export const STAR_ONLY_INDICES = new Set([8, 21, 34, 47]);

// Kill-Mode safe cells: ONLY the 4 start respawn points so pieces aren't spawn-trapped
export const KILL_SAFE_INDICES = new Set([0, 7, 14, 21]);

export const TRACK_XY: [number, number][] = [
  [6, 13], [6, 12], [6, 11], [6, 10], [6, 9],
  [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8],
  [0, 7], [0, 6],
  [1, 6], [2, 6], [3, 6], [4, 6], [5, 6],
  [6, 5], [6, 4], [6, 3], [6, 2], [6, 1], [6, 0],
  [7, 0], [8, 0],
  [8, 1], [8, 2], [8, 3], [8, 4], [8, 5],
  [9, 6], [10, 6], [11, 6], [12, 6], [13, 6], [14, 6],
  [14, 7], [14, 8],
  [13, 8], [12, 8], [11, 8], [10, 8], [9, 8],
  [8, 9], [8, 10], [8, 11], [8, 12], [8, 13], [8, 14],
  [7, 14], [6, 14],
];

export const KILL_TRACK_XY: [number, number][] = [
  [3, 8], [3, 7], [3, 6],
  [2, 5], [1, 5], [0, 5],
  [0, 4], [0, 3],
  [1, 3], [2, 3],
  [3, 2], [3, 1], [3, 0],
  [4, 0], [5, 0],
  [5, 1], [5, 2],
  [6, 3], [7, 3], [8, 3],
  [8, 4], [8, 5],
  [7, 5], [6, 5],
  [5, 6], [5, 7], [5, 8],
  [4, 8],
];

export const COL_XY: [number, number][][] = [
  [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9], [7, 8]],
  [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7], [6, 7]],
  [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5], [7, 6]],
  [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7], [8, 7]],
];

// Visual center divider tiles inside 9x9 Kill Mode arms (non-walkable)
export const KILL_COL_XY: [number, number][][] = [
  [[4, 7], [4, 6]],
  [[1, 4], [2, 4]],
  [[4, 1], [4, 2]],
  [[7, 4], [6, 4]],
];

export const BASE_XY: [number, number][][] = [
  [[1.4, 10.4], [3.6, 10.4], [1.4, 12.6], [3.6, 12.6]],
  [[1.4, 1.4], [3.6, 1.4], [1.4, 3.6], [3.6, 3.6]],
  [[10.4, 1.4], [12.6, 1.4], [10.4, 3.6], [12.6, 3.6]],
  [[10.4, 10.4], [12.6, 10.4], [10.4, 12.6], [12.6, 12.6]],
];

export const KILL_BASE_XY: [number, number][][] = [
  [[0.48, 6.48], [1.52, 6.48], [0.48, 7.52], [1.52, 7.52]],
  [[0.48, 0.48], [1.52, 0.48], [0.48, 1.52], [1.52, 1.52]],
  [[6.48, 0.48], [7.52, 0.48], [6.48, 1.52], [7.52, 1.52]],
  [[6.48, 6.48], [7.52, 6.48], [6.48, 7.52], [7.52, 7.52]],
];

export const QUAD: [number, number][] = [
  [0, 9], [0, 0], [9, 0], [9, 9],
];

export const KILL_QUAD: [number, number][] = [
  [0, 6], [0, 0], [6, 0], [6, 6],
];

export const CENTER_TRI = [
  '240,360 360,360 300,300',
  '240,240 240,360 300,300',
  '240,240 360,240 300,300',
  '360,240 360,360 300,300',
] as const;

export const KILL_CENTER_TRI = [
  '150,300 300,300 225,225',
  '150,150 150,300 225,225',
  '150,150 300,150 225,225',
  '300,150 300,300 225,225',
] as const;

export const GOAL_CELL_POS: [number, number][] = [
  [7, 7.55],
  [6.45, 7],
  [7, 6.45],
  [7.55, 7],
];

export const KILL_GOAL_CELL_POS: [number, number][] = [
  [4, 4.45],
  [3.55, 4],
  [4, 3.55],
  [4.45, 4],
];

export const BOT_PROFILES = [
  { name: 'Duende Noel', avatar: '🧝' },
  { name: 'Reno Flash', avatar: '🦌' },
  { name: 'Estrella Polar', avatar: '🌟' },
] as const;

export function getArenaConfig(s: Pick<LudoState, 'arena'>) {
  const isKill = s.arena === 'kill_short';
  return {
    isKill,
    start: isKill ? KILL_START : START,
    trackLen: isKill ? KILL_TRACK : TRACK,
    loopMax: isKill ? KILL_LOOP_MAX : LOOP_MAX,
    finishPos: isKill ? KILL_FINISH : FINISH,
    safeSet: isKill ? KILL_SAFE_INDICES : SAFE_TRACK_INDICES,
    trackXY: isKill ? KILL_TRACK_XY : TRACK_XY,
    colXY: isKill ? KILL_COL_XY : COL_XY,
    baseXY: isKill ? KILL_BASE_XY : BASE_XY,
    goalCellPos: isKill ? KILL_GOAL_CELL_POS : GOAL_CELL_POS,
  };
}

export function buildSeats(
  playerName: string,
  count: PlayerCount,
  mode: TableOpponentMode,
  invitedFriends: FriendInviteTarget[] = [],
  hostPlayerId?: string,
  hostDiceStyle?: import('../types').DiceStyleId
): PlayerSeatInfo[] {
  const colorMap: Record<PlayerCount, number[]> = {
    2: [0, 2],
    3: [0, 1, 2],
    4: [0, 1, 2, 3],
  };
  const colors = colorMap[count];
  return colors.map((colorIndex, seatIndex) => {
    if (seatIndex === 0) {
      return {
        seatIndex,
        colorIndex,
        name: playerName || 'Tú',
        playerId: hostPlayerId,
        isBot: false,
        avatar: '👑',
        diceStyle: hostDiceStyle,
      };
    }

    const invited = invitedFriends[seatIndex - 1];
    if (invited) {
      return {
        seatIndex,
        colorIndex,
        name: invited.username,
        playerId: invited.playerId,
        isBot: mode === 'bots',
        avatar: ['🤝', '🌟', '💎'][seatIndex - 1] || '🤝',
      };
    }

    if (mode === 'local') {
      return {
        seatIndex,
        colorIndex,
        name: `Jugador ${seatIndex + 1}`,
        isBot: false,
        avatar: ['🎭', '⚡', '🔥'][seatIndex - 1] || '🎲',
      };
    }

    const bot = BOT_PROFILES[(seatIndex - 1) % BOT_PROFILES.length];
    return {
      seatIndex,
      colorIndex,
      name: bot.name,
      isBot: true,
      avatar: bot.avatar,
    };
  });
}

export function createInitialGame(count: PlayerCount, killMode = false): LudoState {
  const colorsByCount: Record<PlayerCount, number[]> = {
    2: [0, 2],
    3: [0, 1, 2],
    4: [0, 1, 2, 3],
  };
  const colors = colorsByCount[count];
  return {
    colors,
    turn: 0,
    phase: 'roll',
    dice: null,
    consecutiveSixes: 0,
    pieces: colors.map(() => (killMode ? [0, 0, 0, 0] : [BASE, BASE, BASE, BASE])),
    winner: null,
    passed: false,
    allowAnyStart: killMode,
    arena: killMode ? 'kill_short' : 'classic',
  };
}

export function rollDieValue(): number {
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  return 1 + (arr[0] % 6);
}

export function legalMoves(s: LudoState): number[] {
  const dice = s.dice;
  if (dice === null) return [];
  const cfg = getArenaConfig(s);
  if (cfg.isKill) {
    // Pure Kill Mode: all 4 pieces continuously orbit the 28-cell ring
    return s.pieces[s.turn].map((_, id) => id);
  }
  const ids: number[] = [];
  s.pieces[s.turn].forEach((p, id) => {
    if (p === BASE) {
      if (s.allowAnyStart || dice === 6) ids.push(id);
    } else if (p + dice <= cfg.finishPos) {
      ids.push(id);
    }
  });
  return ids;
}

export function getStepSequence(
  fromPos: number,
  dice: number,
  allowAnyStart = false,
  arena: 'classic' | 'kill_short' = 'classic'
): number[] {
  if (arena === 'kill_short') {
    if (fromPos === BASE) return [0];
    return Array.from({ length: dice }, (_, i) => (fromPos + i + 1) % KILL_TRACK);
  }
  if (fromPos === BASE) {
    return allowAnyStart || dice === 6 ? [0] : [];
  }
  const steps: number[] = [];
  for (let i = 1; i <= dice; i++) {
    const next = fromPos + i;
    if (next <= FINISH) steps.push(next);
  }
  return steps;
}

export function cellForPiece(
  color: number,
  pos: number,
  pieceId: number,
  arena: 'classic' | 'kill_short' = 'classic'
): [number, number] {
  const cfg = getArenaConfig({ arena });
  if (pos === BASE) return cfg.baseXY[color][pieceId];
  if (cfg.isKill) {
    return cfg.trackXY[(cfg.start[color] + pos) % cfg.trackLen];
  }
  if (pos <= cfg.loopMax) return cfg.trackXY[(cfg.start[color] + pos) % cfg.trackLen];
  if (pos < cfg.finishPos) return cfg.colXY[color][pos - (cfg.loopMax + 1)];
  return cfg.goalCellPos[color];
}

export function nextSeatTurn(s: LudoState): number {
  return (s.turn + 1) % s.colors.length;
}

export function applyRoll(s: LudoState, forcedDice?: number): LudoState {
  const dice = forcedDice ?? rollDieValue();
  const nextSixes = dice === 6 ? s.consecutiveSixes + 1 : 0;

  // 3 consecutive sixes forfeits turn
  if (nextSixes >= 3) {
    return {
      ...structuredClone(s),
      dice,
      consecutiveSixes: 0,
      turn: nextSeatTurn(s),
      phase: 'roll',
      passed: true,
    };
  }

  const candidate: LudoState = {
    ...structuredClone(s),
    dice,
    consecutiveSixes: nextSixes,
    phase: 'move',
    passed: false,
  };

  if (legalMoves(candidate).length === 0) {
    return {
      ...candidate,
      turn: nextSeatTurn(candidate),
      phase: 'roll',
      consecutiveSixes: 0,
      passed: true,
    };
  }

  return candidate;
}

export interface MoveResolution {
  nextState: LudoState;
  capturedTargets: { seat: number; color: number; pieceId: number; x: number; y: number }[];
  reachedGoal: boolean;
  bonusTurn: boolean;
}

export function applyMove(s: LudoState, pieceId: number): MoveResolution {
  const n = structuredClone(s);
  const cfg = getArenaConfig(n);
  const me = n.turn;
  const color = n.colors[me];
  const dice = n.dice ?? 0;
  const cur = n.pieces[me][pieceId];
  const np = cfg.isKill
    ? cur === BASE
      ? 0
      : (cur + dice) % cfg.trackLen
    : cur === BASE
      ? 0
      : cur + dice;
  n.pieces[me][pieceId] = np;

  const capturedTargets: { seat: number; color: number; pieceId: number; x: number; y: number }[] = [];

  if (np >= 0 && np <= cfg.loopMax) {
    const abs = (cfg.start[color] + np) % cfg.trackLen;
    if (!cfg.safeSet.has(abs)) {
      const [gx, gy] = cfg.trackXY[abs];
      n.pieces.forEach((pcs, otherSeat) => {
        if (otherSeat === me) return;
        pcs.forEach((q, k) => {
          if (q >= 0 && q <= cfg.loopMax) {
            const otherAbs = (cfg.start[n.colors[otherSeat]] + q) % cfg.trackLen;
            if (otherAbs === abs) {
              // In Kill Mode, captured pieces respawn OUTSIDE at their start cell (0)
              pcs[k] = cfg.isKill ? 0 : BASE;
              capturedTargets.push({
                seat: otherSeat,
                color: n.colors[otherSeat],
                pieceId: k,
                x: gx,
                y: gy,
              });
            }
          }
        });
      });
    }
  }

  // Kill Mode NEVER enters a star goal and wins purely by kills when timer ends
  const reachedGoal = cfg.isKill ? false : np === cfg.finishPos;
  if (!cfg.isKill && n.pieces[me].every((p) => p === cfg.finishPos)) {
    return {
      nextState: {
        ...n,
        phase: 'finished',
        winner: me,
        passed: false,
      },
      capturedTargets,
      reachedGoal,
      bonusTurn: false,
    };
  }

  const bonusTurn = dice === 6 || capturedTargets.length > 0 || reachedGoal;
  return {
    nextState: {
      ...n,
      turn: bonusTurn ? me : nextSeatTurn(n),
      phase: 'roll',
      consecutiveSixes: dice === 6 ? n.consecutiveSixes : 0,
      passed: false,
    },
    capturedTargets,
    reachedGoal,
    bonusTurn,
  };
}

export function botChoosePiece(s: LudoState, aggressiveKills = false): number {
  const ids = legalMoves(s);
  if (ids.length === 0) return 0;
  const cfg = getArenaConfig(s);
  let bestId = ids[0];
  let bestScore = -1e9;

  for (const id of ids) {
    const cur = s.pieces[s.turn][id];
    const res = applyMove(s, id);
    let score = 0;

    if (!cfg.isKill && res.nextState.winner === s.turn) score += 10000;
    if (!cfg.isKill && res.reachedGoal) score += aggressiveKills ? 260 : 450;
    if (res.capturedTargets.length > 0) {
      score += (aggressiveKills || cfg.isKill ? 1600 : 320) * res.capturedTargets.length;
    }
    if (cur === BASE) score += 200;

    const np = res.nextState.pieces[s.turn][id];
    if (np >= 0 && np <= cfg.loopMax) {
      const abs = (cfg.start[s.colors[s.turn]] + np) % cfg.trackLen;
      if (cfg.safeSet.has(abs)) {
        score += cfg.isKill ? 25 : 90;
      } else if (cfg.isKill) {
        // Prefer stepping out onto the track & stalking nearby opponents
        if (cur === 0 && np > 0) score += 180;
        for (let otherSeat = 0; otherSeat < s.colors.length; otherSeat++) {
          if (otherSeat === s.turn) continue;
          for (const enemyPos of s.pieces[otherSeat]) {
            if (enemyPos < 0) continue;
            const enemyAbs = (cfg.start[s.colors[otherSeat]] + enemyPos) % cfg.trackLen;
            if (cfg.safeSet.has(enemyAbs)) continue;
            const aheadDist = (enemyAbs - abs + cfg.trackLen) % cfg.trackLen;
            if (aheadDist >= 1 && aheadDist <= 6) score += 55;
          }
        }
      }
    }

    if (!cfg.isKill) {
      score += cur === BASE ? 0 : cur * 1.6;
      if (cur >= 0 && cur <= cfg.loopMax) {
        const curAbs = (cfg.start[s.colors[s.turn]] + cur) % cfg.trackLen;
        if (!cfg.safeSet.has(curAbs)) score += 25;
      }
    }

    score += Math.random() * 5;

    if (score > bestScore) {
      bestScore = score;
      bestId = id;
    }
  }
  return bestId;
}

export function hasTimedKillTieOrZero(s: LudoState, kills: number[]): boolean {
  const counts = s.colors.map((_, seat) => kills[seat] || 0);
  const maxKills = Math.max(...counts, 0);
  if (maxKills <= 0) return true;
  const leaders = counts.filter((k) => k === maxKills).length;
  return leaders > 1;
}

export function determineTimedWinner(
  s: LudoState,
  kills: number[]
): { winnerSeat: number; reason: string } {
  let bestSeat = 0;
  let bestKills = -1;

  s.colors.forEach((_, seat) => {
    const k = kills[seat] || 0;
    if (k > bestKills) {
      bestSeat = seat;
      bestKills = k;
    }
  });

  return {
    winnerSeat: bestSeat,
    reason: `${bestKills} ${bestKills === 1 ? 'baja' : 'bajas'} en el duelo`,
  };
}
