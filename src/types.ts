export type AppScreen =
  | 'home'
  | 'play'
  | 'shop'
  | 'friends'
  | 'wallet'
  | 'movements'
  | 'rank'
  | 'account';
export type PlayerCount = 2 | 3 | 4;
export type TableOpponentMode = 'bots' | 'local';
export type GameMode = 'classic' | 'timed_3' | 'timed_5';
export type BetKind = 'free' | 'coins' | 'cash';
export type KycStatus = 'none' | 'pending' | 'verified';
export type MovementKind = 'partida' | 'recarga' | 'retiro' | 'tienda';
export type MovementStatus = 'paid' | 'pending' | 'requested' | 'approved' | 'failed';

export type BoardThemeId =
  | 'navidad'
  | 'fuego_infernal'
  | 'frostvale'
  | 'tormenta_rayo'
  | 'galaxia_oro'
  | 'campout'
  | 'oceano'
  | 'jardin'
  | 'neon'
  | 'halloween'
  | 'san_valentin'
  | 'dia_madre'
  | 'dia_padre'
  | 'dia_nino'
  | 'ano_nuevo'
  | 'pascua'
  | 'fiestas_patrias'
  | 'madera'
  | 'negro'
  | 'estrellas'
  | 'magnetico'
  | 'estadio';
export type PieceStyleId =
  | 'clasica'
  | 'arbolito'
  | 'calabaza'
  | 'corazon'
  | 'rosa_madre'
  | 'corbata_padre'
  | 'globo_nino'
  | 'copa_anonuevo'
  | 'huevo_pascua'
  | 'escarapela'
  | 'peon'
  | 'estrella'
  | 'corona'
  | 'navidena';
export type DiceStyleId =
  | 'marfil'
  | 'kringle'
  | 'jinglehorn'
  | 'polar'
  | 'gamer'
  | 'iluminado'
  | 'halloween_dado'
  | 'valentin_dado'
  | 'madre_dado'
  | 'padre_dado'
  | 'nino_dado'
  | 'anonuevo_dado'
  | 'pascua_dado'
  | 'patrias_dado'
  | 'madera_dado'
  | 'obsidiana'
  | 'rubi'
  | 'esmeralda';

export interface Movement {
  id: string;
  date: number;
  kind: MovementKind;
  title: string;
  detail: string;
  amount: number;
  amount0: number;
  status: MovementStatus;
  result?: 'ganada' | 'perdida';
  free?: boolean;
  coinsEarned?: number;
  coinDelta?: number;
}

export interface UserAccount {
  uid?: string;
  email?: string;
  photoURL?: string;
  playerId: string;
  hash: string;
  balance: number; // in cents (100 = 1 Crédito = S/ 1.00)
  coins: number; // game coins
  kyc: KycStatus;
  played: number;
  wins: number;
  excludedUntil: number;
  movs: Movement[];
  created: number;
  friends: string[]; // usernames or LC-XXXXXX IDs of added friends
  unlockedBoards: BoardThemeId[];
  unlockedPieces: PieceStyleId[];
  unlockedDice: DiceStyleId[];
  equippedBoard: BoardThemeId;
  equippedPiece: PieceStyleId;
  equippedDice: DiceStyleId;
}

export interface UsersDB {
  users: Record<string, UserAccount>;
}

export interface PublicProfile {
  uid: string;
  playerId: string;
  username: string;
  wins: number;
  played: number;
  updatedAt?: number;
}

export interface PromoterConfig {
  promoterName: string;
  promoterPhone: string;
  yapeNumber: string;
  yapeHolder: string;
  welcomeMessage: string;
  houseFeePct?: number;
  updatedAt?: number;
}

export interface HouseCommissionEntry {
  id: string;
  uid: string;
  playerId: string;
  username: string;
  entryType: 'match' | 'shop';
  mode: string;
  playerCount: number;
  stakeCents: number;
  potCents: number;
  prizeCents: number;
  feeCents: number;
  feePct: number;
  won: boolean;
  createdAt: number;
}

export interface TreasuryLogEntry {
  id: string;
  targetUid: string;
  playerId: string;
  username: string;
  operation: 'recarga_cash' | 'recarga_coins' | 'retiro_cash';
  amountValue: number;
  note: string;
  handledBy: string;
  createdAt: number;
}

export type PaymentRequestStatus = 'pending' | 'completed' | 'rejected';

export interface PaymentRequest {
  id: string;
  uid: string;
  playerId: string;
  username: string;
  kind: 'recarga' | 'retiro';
  requestedAmountCents: number;
  approvedAmountCents: number;
  yapeTarget: string;
  proofImage: string;
  note: string;
  status: PaymentRequestStatus;
  handledBy: string;
  createdAt: number;
  updatedAt: number;
}

export interface FriendInviteTarget {
  username: string;
  playerId: string;
}

export interface PlayerSeatInfo {
  seatIndex: number;
  colorIndex: number;
  name: string;
  playerId?: string;
  isBot: boolean;
  avatar: string;
}

export interface LudoState {
  colors: number[];
  turn: number;
  phase: 'roll' | 'move' | 'finished';
  dice: number | null;
  consecutiveSixes: number;
  pieces: number[][];
  winner: number | null;
  passed: boolean;
  allowAnyStart?: boolean;
  arena?: 'classic' | 'kill_short';
}

export interface CaptureEvent {
  id: string;
  x: number; // grid 0..14
  y: number; // grid 0..14
  attackerName: string;
  victimName: string;
  victimColor: number;
}

export interface GoalEvent {
  id: string;
  playerName: string;
  colorIndex: number;
  finishedCount: number;
}

export interface ChatMessage {
  id: string;
  senderName: string;
  senderColor: number | null;
  isMe: boolean;
  text: string;
  isBigEmoji?: boolean;
  timestamp: number;
}

export interface GameLogEntry {
  id: string;
  text: string;
  tone?: 'normal' | 'capture' | 'goal' | 'warn';
}
