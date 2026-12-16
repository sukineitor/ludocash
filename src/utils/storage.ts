import { HouseCommissionEntry, Movement, TreasuryLogEntry, UserAccount, UsersDB } from '../types';

export const APP_CFG = {
  minStake: 100,
  maxStake: 1000000,
  houseFeePct: 5,
  dailyLimit: 100000,
  depositMin: 500,
  depositMax: 500000,
  withdrawMin: 2000,
  turnMs: 30000,
  maxStrikes: 3,
  botDelay: 360,
  payDelay: 2200,
  kycDelay: 1800,
  freeNameChanges: 2,
  nameChangeCostCents: 200, // 20 Créditos enteros (S/ 2.00)
};

const DB_KEY = 'ludoNavidad.demo.v2';
const SESSION_KEY = 'ludoNavidad.session.v2';

const HOUSE_COMM_KEY = 'ludoCash.houseCommissions.v1';
const TREASURY_LOG_KEY = 'ludoCash.treasuryLogs.v1';
const HOUSE_FEE_LOCAL_KEY = 'ludoCash.houseFeePct.v1';

// Integer-only currency rounding (cents for balance, whole numbers for coins)
export function roundCurrency(val: number): number {
  if (!Number.isFinite(val)) return 0;
  return Math.round(val);
}

// Snap Credits cents to integer Credits (multiples of 10 cents = 1 Cr)
export function toIntegerCreditCents(credits: number): number {
  if (!Number.isFinite(credits)) return 0;
  return Math.max(0, Math.round(credits) * 10);
}

export function centsToWholeCredits(cents: number): number {
  if (!Number.isFinite(cents)) return 0;
  const sign = cents < 0 ? -1 : 1;
  return sign * Math.floor(Math.abs(Math.round(cents)) / 10);
}

export function formatMoney(cents: number): string {
  return 'S/ ' + (Math.round(Number(cents || 0)) / 100).toFixed(2);
}

export function formatCoins(coins: number): string {
  const v = Math.floor(Math.max(0, Number(coins || 0)));
  return v.toLocaleString('es-PE');
}

export function formatCredits(cents: number): string {
  const cleanCents = Math.round(Number(cents || 0));
  const wholeCr = centsToWholeCredits(cleanCents);
  return wholeCr.toLocaleString('es-PE');
}

export function formatCreditsInput(cents: number): string {
  const wholeCr = Math.max(0, centsToWholeCredits(Number(cents || 0)));
  return String(wholeCr);
}

export function formatCreditsLabel(cents: number): string {
  return `${formatCredits(cents)} Cr`;
}

export function formatDateShort(ms: number): string {
  return new Date(ms).toLocaleString('es-PE', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function dayStartMs(): number {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export async function sha256(plain: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(plain));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function generatePlayerId(seed: string): string {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const num = 100000 + (Math.abs(hash) % 900000);
  return `LC-${num}`;
}

export function hydrateUserAccount(u: Partial<UserAccount>, username = ''): UserAccount {
  return {
    playerId: u.playerId || generatePlayerId(username || u.hash || String(u.created || Math.random())),
    hash: u.hash || '',
    balance: Math.max(0, Math.floor(Number(u.balance || 0))),
    coins: typeof u.coins === 'number' ? Math.max(0, Math.floor(u.coins)) : 150,
    kyc: u.kyc || 'none',
    played: Math.max(0, Math.floor(Number(u.played || 0))),
    wins: Math.max(0, Math.floor(Number(u.wins || 0))),
    excludedUntil: Math.max(0, Math.floor(Number(u.excludedUntil || 0))),
    movs: Array.isArray(u.movs) ? u.movs : [],
    created: Number(u.created || Date.now()),
    friends: Array.isArray(u.friends) ? u.friends : [],
    unlockedBoards: Array.isArray(u.unlockedBoards) && u.unlockedBoards.length > 0 ? u.unlockedBoards : ['navidad'],
    unlockedPieces: Array.isArray(u.unlockedPieces) && u.unlockedPieces.length > 0 ? u.unlockedPieces : ['clasica'],
    unlockedDice: Array.isArray(u.unlockedDice) && u.unlockedDice.length > 0 ? u.unlockedDice : ['marfil'],
    unlockedMusic: Array.isArray(u.unlockedMusic) && u.unlockedMusic.length > 0 ? u.unlockedMusic : ['christmas_menu'],
    equippedBoard: u.equippedBoard || 'navidad',
    equippedPiece: u.equippedPiece || 'clasica',
    equippedDice: u.equippedDice || 'marfil',
    equippedMusic: u.equippedMusic || 'christmas_menu',
    nameChangesUsed: typeof u.nameChangesUsed === 'number' ? Math.max(0, Math.floor(u.nameChangesUsed)) : 0,
    claimedMissions: Array.isArray(u.claimedMissions) ? u.claimedMissions.map(String) : [],
    clawPlayed: Math.max(0, Math.floor(Number(u.clawPlayed || 0))),
    bingoPlayed: Math.max(0, Math.floor(Number(u.bingoPlayed || 0))),
    arcadePlayed: Math.max(0, Math.floor(Number(u.arcadePlayed || 0))),
  };
}

const COMMUNITY_SEEDS: { username: string; playerId: string; wins: number; played: number }[] = [
  { username: 'carlos_gold', playerId: 'LC-774210', wins: 12, played: 18 },
  { username: 'sofia_vip', playerId: 'LC-539104', wins: 9, played: 15 },
  { username: 'mateo_pro', playerId: 'LC-882315', wins: 7, played: 14 },
  { username: 'lucia_oro', playerId: 'LC-315902', wins: 5, played: 11 },
];

function ensureCommunityPlayers(users: Record<string, UserAccount>): void {
  for (const seed of COMMUNITY_SEEDS) {
    if (!users[seed.username]) {
      users[seed.username] = hydrateUserAccount(
        {
          playerId: seed.playerId,
          hash: 'community-seed-account',
          balance: 2500,
          coins: 300,
          wins: seed.wins,
          played: seed.played,
          created: Date.now() - 86400000 * 5,
        },
        seed.username
      );
    }
  }
}

export function loadDB(): UsersDB {
  try {
    const raw = localStorage.getItem(DB_KEY) || localStorage.getItem('ludoNavidad.demo.v1');
    if (raw) {
      const parsed = JSON.parse(raw) as UsersDB;
      if (parsed && typeof parsed.users === 'object') {
        const hydrated: Record<string, UserAccount> = {};
        for (const [name, acc] of Object.entries(parsed.users)) {
          hydrated[name] = hydrateUserAccount(acc, name);
        }
        ensureCommunityPlayers(hydrated);
        return { users: hydrated };
      }
    }
  } catch {
    // fallback
  }
  const initialUsers: Record<string, UserAccount> = {};
  ensureCommunityPlayers(initialUsers);
  return { users: initialUsers };
}

export function saveDB(db: UsersDB): void {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
  } catch {
    // ignore quota errors
  }
}

export function loadSession(): string | null {
  try {
    return sessionStorage.getItem(SESSION_KEY) || sessionStorage.getItem('ludoNavidad.session');
  } catch {
    return null;
  }
}

export function saveSession(username: string | null): void {
  try {
    if (username) {
      sessionStorage.setItem(SESSION_KEY, username);
    } else {
      sessionStorage.removeItem(SESSION_KEY);
      sessionStorage.removeItem('ludoNavidad.session');
    }
  } catch {
    // ignore
  }
}

export function addMovement(u: UserAccount, mov: Omit<Movement, 'id' | 'date'>): void {
  u.movs.unshift({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    date: Date.now(),
    ...mov,
  });
  u.movs = u.movs.slice(0, 200);
}

export function getDailyDeposited(u: UserAccount): number {
  const start = dayStartMs();
  return u.movs
    .filter((m) => m.kind === 'recarga' && m.date >= start && m.status !== 'failed')
    .reduce((sum, m) => sum + (m.amount0 || 0), 0);
}

export function loadLocalHouseFeePct(): number {
  try {
    const raw = localStorage.getItem(HOUSE_FEE_LOCAL_KEY);
    if (raw !== null) {
      const n = Math.round(Number(raw));
      if (Number.isFinite(n) && n >= 0 && n <= 25) return n;
    }
  } catch {
    // ignore
  }
  return APP_CFG.houseFeePct;
}

export function saveLocalHouseFeePct(pct: number): void {
  try {
    const clamped = Math.max(0, Math.min(25, Math.round(pct)));
    localStorage.setItem(HOUSE_FEE_LOCAL_KEY, String(clamped));
  } catch {
    // ignore
  }
}

export function loadLocalHouseCommissions(): HouseCommissionEntry[] {
  try {
    const raw = localStorage.getItem(HOUSE_COMM_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as HouseCommissionEntry[]) : [];
  } catch {
    return [];
  }
}

export function recordLocalHouseCommission(
  entry: Omit<HouseCommissionEntry, 'id' | 'createdAt'>
): void {
  try {
    const list = loadLocalHouseCommissions();
    list.unshift({
      ...entry,
      id: `hc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: Date.now(),
    });
    localStorage.setItem(HOUSE_COMM_KEY, JSON.stringify(list.slice(0, 200)));
  } catch {
    // ignore
  }
}

export function loadLocalTreasuryLogs(): TreasuryLogEntry[] {
  try {
    const raw = localStorage.getItem(TREASURY_LOG_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as TreasuryLogEntry[]) : [];
  } catch {
    return [];
  }
}

export function recordLocalTreasuryLog(
  entry: Omit<TreasuryLogEntry, 'id' | 'createdAt'>
): void {
  try {
    const list = loadLocalTreasuryLogs();
    list.unshift({
      ...entry,
      id: `tr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: Date.now(),
    });
    localStorage.setItem(TREASURY_LOG_KEY, JSON.stringify(list.slice(0, 200)));
  } catch {
    // ignore
  }
}
