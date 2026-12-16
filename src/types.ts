export type AppScreen =
  | 'home'
  | 'play'
  | 'garra'
  | 'bingo'
  | 'dados'
  | 'rueda'
  | 'shop'
  | 'friends'
  | 'wallet'
  | 'movements'
  | 'rank'
  | 'account';
export type PlayerCount = 2 | 3 | 4;
export type TableOpponentMode = 'online' | 'friends' | 'bots' | 'local';
export type GameMode = 'classic' | 'timed_3' | 'timed_5';
export type BetKind = 'free' | 'coins' | 'cash';
export type ArcadeGameType = 'claw' | 'taiwan_bingo' | 'dice' | 'wheel';
export type KycStatus = 'none' | 'pending' | 'verified';
export type MovementKind = 'partida' | 'recarga' | 'retiro' | 'tienda' | 'mision';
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
  | 'estadio'
  | 'basquet'
  | 'voley'
  | 'tenis'
  | 'boxeo'
  | 'natacion'
  | 'ciclismo'
  | 'mundial_oro'
  | 'mundial_plata'
  | 'bandera_peru'
  | 'bandera_argentina'
  | 'bandera_brasil'
  | 'bandera_espana'
  | 'bandera_mexico'
  | 'bandera_colombia'
  | 'bandera_chile'
  | 'bandera_ecuador'
  | 'bandera_uruguay'
  | 'bandera_corea'
  | 'bandera_japon'
  | 'bandera_francia'
  | 'bandera_alemania'
  | 'bandera_italia'
  | 'bandera_eeuu'
  | 'anime_ki'
  | 'anime_ninja'
  | 'anime_mecha'
  | 'anime_pirata'
  | 'anime_samurai'
  | 'peli_galaxia'
  | 'peli_super'
  | 'peli_magia'
  | 'peli_cine'
  | 'peli_terror'
  | 'peli_western';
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
  | 'navidena'
  | 'copa_mundial'
  | 'medalla_plata'
  | 'bandera_estrella'
  | 'balon_futbol'
  | 'balon_basquet'
  | 'balon_voley'
  | 'raqueta_tenis'
  | 'guante_box'
  | 'esfera_ki'
  | 'shuriken'
  | 'espada_pirata'
  | 'katana'
  | 'sable_galaxia'
  | 'escudo_hero'
  | 'sombrero_mago'
  | 'mascara_terror'
  | 'sombrero_vaquero';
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
  | 'esmeralda'
  | 'mundial_dado'
  | 'plata_dado'
  | 'peru_dado'
  | 'argentina_dado'
  | 'brasil_dado'
  | 'chile_dado'
  | 'ecuador_dado'
  | 'futbol_dado'
  | 'basquet_dado'
  | 'voley_dado'
  | 'boxeo_dado'
  | 'anime_dado'
  | 'ninja_dado'
  | 'pirata_dado'
  | 'samurai_dado'
  | 'galaxia_dado'
  | 'hero_dado'
  | 'magia_dado';

export type MusicTrackId =
  | 'christmas_menu'
  | 'christmas_shop'
  | 'battle_arena'
  | 'gold_casino'
  | 'festive_chimes'
  | 'tropical_bounce'
  | 'arcade_8bit'
  | 'estadio_hinchada'
  | 'samurai_zen'
  | 'galaxia_synth'
  | 'noche_terror'
  | 'fiesta_latina';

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
  balance: number; // integer cents (10 cents = 1 Crédito entero; 100 cents = S/ 1.00 = 10 Cr)
  coins: number; // integer gold coins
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
  unlockedMusic: MusicTrackId[];
  equippedBoard: BoardThemeId;
  equippedPiece: PieceStyleId;
  equippedDice: DiceStyleId;
  equippedMusic: MusicTrackId;
  nameChangesUsed?: number;
  claimedMissions?: string[];
  clawPlayed?: number;
  bingoPlayed?: number;
  arcadePlayed?: number;
  lastClaimRoomId?: string;
  lastMinesGameId?: string;
  lastArcadeGameId?: string;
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
  entryType:
    | 'match'
    | 'shop'
    | 'claw'
    | 'taiwan_bingo'
    | 'dice'
    | 'wheel'
    | 'mines'
    | 'roulette'
    | 'crash';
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
  uid?: string;
  playerId?: string;
  isBot: boolean;
  avatar: string;
  diceStyle?: DiceStyleId;
  boardTheme?: BoardThemeId;
}

export interface MatchRoomSeat {
  seatIndex: number;
  colorIndex: number;
  uid: string;
  playerId: string;
  name: string;
  avatar: string;
  diceStyle: DiceStyleId;
  boardTheme: BoardThemeId;
}

export interface MatchRoom {
  id: string;
  roomCode: string;
  hostUid: string;
  mode: 'online' | 'friends';
  gameMode: GameMode;
  betKind: BetKind;
  stakeAmount: number;
  playerCount: PlayerCount;
  status: 'waiting' | 'playing' | 'finished' | 'cancelled';
  participantUids: string[];
  seats: MatchRoomSeat[];
  stateTurn: number;
  statePhase: 'roll' | 'move' | 'finished';
  stateDice: number | null;
  stateConsecutiveSixes: number;
  stateWinner: number | null;
  statePassed: boolean;
  stateAllowAnyStart: boolean;
  stateArena: 'classic' | 'kill_short';
  pieces0: number[];
  pieces1: number[];
  pieces2: number[];
  pieces3: number[];
  kills: number[];
  rollCount: number;
  lastChatId: string;
  lastChatSenderIdx: number;
  lastChatSenderName: string;
  lastChatText: string;
  lastChatIsEmoji: boolean;
  winnerUid: string;
  createdAt: number;
  updatedAt: number;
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
