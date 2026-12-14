import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  Unsubscribe,
  updateDoc,
  where,
} from 'firebase/firestore';
import type { User as FirebaseUser } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  BetKind,
  BoardThemeId,
  DiceStyleId,
  GameMode,
  HouseCommissionEntry,
  MatchRoom,
  MatchRoomSeat,
  Movement,
  MusicTrackId,
  PaymentRequest,
  PieceStyleId,
  PlayerCount,
  PromoterConfig,
  PublicProfile,
  TreasuryLogEntry,
  UserAccount,
} from '../types';
import { APP_CFG, generatePlayerId } from '../utils/storage';

export const DEFAULT_PROMOTER_CONFIG: PromoterConfig = {
  promoterName: 'Samy',
  promoterPhone: '+51 928 847 013',
  yapeNumber: '900543725',
  yapeHolder: 'Jhonatan Huaman',
  welcomeMessage:
    'Yapea al 900543725 (Jhonatan Huaman) y envía tu captura + tu ID (LC-...) al WhatsApp de Samy para acreditar tus Créditos al instante.',
  houseFeePct: APP_CFG.houseFeePct,
};

function toMs(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number') return val;
  return Date.now();
}

function sanitizeUsername(raw: string | null | undefined, email: string | null | undefined): string {
  const base = (raw || email?.split('@')[0] || 'Jugador').trim().replace(/\s+/g, ' ');
  const clamped = base.slice(0, 36);
  return clamped.length >= 2 ? clamped : 'Jugador';
}

export function normalizePlayerId(raw: string): string {
  const clean = raw.trim().toUpperCase();
  if (/^LC-[0-9]{6}$/.test(clean)) return clean;
  if (/^[0-9]{6}$/.test(clean)) return `LC-${clean}`;
  return clean;
}

export function mapDocToUserAccount(
  data: Record<string, unknown>,
  movs: Movement[] = []
): UserAccount {
  return {
    uid: String(data.uid || ''),
    email: String(data.email || ''),
    photoURL: String(data.photoURL || ''),
    playerId: String(data.playerId || 'LC-100000'),
    hash: 'google-auth',
    balance: Math.max(0, Math.round(Number(data.balance || 0))),
    coins: Math.max(0, Math.round(Number(data.coins ?? 150))),
    kyc: (data.kyc as UserAccount['kyc']) || 'none',
    played: Math.max(0, Math.round(Number(data.played || 0))),
    wins: Math.max(0, Math.round(Number(data.wins || 0))),
    excludedUntil: Math.max(0, Math.round(Number(data.excludedUntil || 0))),
    movs,
    created: toMs(data.createdAt),
    friends: Array.isArray(data.friends) ? data.friends.map(String) : [],
    unlockedBoards:
      Array.isArray(data.unlockedBoards) && data.unlockedBoards.length > 0
        ? (data.unlockedBoards as BoardThemeId[])
        : ['navidad'],
    unlockedPieces:
      Array.isArray(data.unlockedPieces) && data.unlockedPieces.length > 0
        ? (data.unlockedPieces as PieceStyleId[])
        : ['clasica'],
    unlockedDice:
      Array.isArray(data.unlockedDice) && data.unlockedDice.length > 0
        ? (data.unlockedDice as DiceStyleId[])
        : ['marfil'],
    unlockedMusic:
      Array.isArray(data.unlockedMusic) && data.unlockedMusic.length > 0
        ? (data.unlockedMusic as MusicTrackId[])
        : ['christmas_menu'],
    equippedBoard: (data.equippedBoard as BoardThemeId) || 'navidad',
    equippedPiece: (data.equippedPiece as PieceStyleId) || 'clasica',
    equippedDice: (data.equippedDice as DiceStyleId) || 'marfil',
    equippedMusic: (data.equippedMusic as MusicTrackId) || 'christmas_menu',
    nameChangesUsed: Math.max(0, Math.round(Number(data.nameChangesUsed || 0))),
    lastClaimRoomId: typeof data.lastClaimRoomId === 'string' ? data.lastClaimRoomId : '',
  };
}

export async function ensureFirebaseUserAccount(
  fbUser: FirebaseUser
): Promise<{ account: UserAccount; username: string }> {
  const userPath = `users/${fbUser.uid}`;
  let existingSnap;
  try {
    existingSnap = await getDoc(doc(db, 'users', fbUser.uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  if (existingSnap && existingSnap.exists()) {
    const data = existingSnap.data() as Record<string, unknown>;
    const account = mapDocToUserAccount(data, []);
    return { account, username: String(data.username || 'Jugador') };
  }

  // Pick collision-free LC-XXXXXX ID
  let playerId = generatePlayerId(fbUser.uid);
  for (let i = 0; i < 4; i++) {
    try {
      const pubCheck = await getDoc(doc(db, 'publicProfiles', playerId));
      if (!pubCheck.exists() || pubCheck.data()?.uid === fbUser.uid) {
        break;
      }
      playerId = generatePlayerId(`${fbUser.uid}-${i + 1}`);
    } catch {
      break;
    }
  }

  const username = sanitizeUsername(fbUser.displayName, fbUser.email);
  const email = (fbUser.email || '').slice(0, 120);
  const photoURL = (fbUser.photoURL || '').slice(0, 500);

  const newUserDoc = {
    uid: fbUser.uid,
    username,
    email,
    photoURL,
    playerId,
    balance: 0,
    coins: 150,
    kyc: 'none',
    played: 0,
    wins: 0,
    excludedUntil: 0,
    friends: [],
    unlockedBoards: ['navidad'],
    unlockedPieces: ['clasica'],
    unlockedDice: ['marfil'],
    unlockedMusic: ['christmas_menu'],
    equippedBoard: 'navidad',
    equippedPiece: 'clasica',
    equippedDice: 'marfil',
    equippedMusic: 'christmas_menu',
    nameChangesUsed: 0,
    lastClaimRoomId: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'users', fbUser.uid), newUserDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, userPath);
  }

  try {
    await setDoc(doc(db, 'publicProfiles', playerId), {
      uid: fbUser.uid,
      playerId,
      username,
      wins: 0,
      played: 0,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `publicProfiles/${playerId}`);
  }

  return {
    username,
    account: mapDocToUserAccount({ ...newUserDoc, createdAt: Date.now() }, []),
  };
}

export function subscribeUserAccount(
  uid: string,
  onData: (account: UserAccount, username: string) => void
): Unsubscribe {
  const path = `users/${uid}`;
  return onSnapshot(
    doc(db, 'users', uid),
    (snap) => {
      if (!snap.exists()) return;
      const raw = snap.data() as Record<string, unknown>;
      onData(mapDocToUserAccount(raw, []), String(raw.username || 'Jugador'));
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export function subscribeUserMovements(
  uid: string,
  onData: (movs: Movement[]) => void
): Unsubscribe {
  const path = `users/${uid}/movements`;
  const q = query(collection(db, 'users', uid, 'movements'), orderBy('createdAt', 'desc'), limit(60));
  return onSnapshot(
    q,
    (snap) => {
      const movs: Movement[] = snap.docs.map((d) => {
        const x = d.data() as Record<string, unknown>;
        return {
          id: d.id,
          date: toMs(x.createdAt),
          kind: x.kind as Movement['kind'],
          title: String(x.title || ''),
          detail: String(x.detail || ''),
          amount: Math.round(Number(x.amount || 0)),
          amount0: Math.round(Number(x.amount0 || 0)),
          status: x.status as Movement['status'],
          result: (x.result as Movement['result']) || undefined,
          free: typeof x.free === 'boolean' ? x.free : undefined,
          coinsEarned: typeof x.coinsEarned === 'number' ? x.coinsEarned : undefined,
          coinDelta: typeof x.coinDelta === 'number' ? x.coinDelta : undefined,
        };
      });
      onData(movs);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function updateCloudUserFields(
  uid: string,
  playerId: string,
  patch: Record<string, unknown>,
  publicStats?: { username?: string; wins?: number; played?: number }
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      ...patch,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }

  if (publicStats) {
    try {
      await updateDoc(doc(db, 'publicProfiles', playerId), {
        ...publicStats,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `publicProfiles/${playerId}`);
    }
  }
}

export async function addCloudMovement(
  uid: string,
  mov: Omit<Movement, 'id' | 'date'>
): Promise<void> {
  const path = `users/${uid}/movements`;
  const payload: Record<string, unknown> = {
    uid,
    kind: mov.kind,
    title: mov.title.slice(0, 80),
    detail: mov.detail.slice(0, 160),
    amount: Math.round(mov.amount),
    amount0: Math.round(mov.amount0),
    status: mov.status,
    createdAt: serverTimestamp(),
  };
  if (mov.result) payload.result = mov.result;
  if (typeof mov.free === 'boolean') payload.free = mov.free;
  if (typeof mov.coinsEarned === 'number') payload.coinsEarned = Math.round(mov.coinsEarned);
  if (typeof mov.coinDelta === 'number') payload.coinDelta = Math.round(mov.coinDelta);

  try {
    await addDoc(collection(db, 'users', uid, 'movements'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchPublicProfiles(): Promise<PublicProfile[]> {
  const path = 'publicProfiles';
  try {
    const q = query(collection(db, path), orderBy('wins', 'desc'), limit(25));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const x = d.data() as Record<string, unknown>;
      return {
        uid: String(x.uid || ''),
        playerId: String(x.playerId || d.id),
        username: String(x.username || 'Jugador'),
        wins: Math.round(Number(x.wins || 0)),
        played: Math.round(Number(x.played || 0)),
        updatedAt: toMs(x.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function lookupPublicProfileById(playerIdRaw: string): Promise<PublicProfile | null> {
  const normalized = normalizePlayerId(playerIdRaw);
  if (!/^LC-[0-9]{6}$/.test(normalized)) return null;
  const path = `publicProfiles/${normalized}`;
  try {
    const snap = await getDoc(doc(db, 'publicProfiles', normalized));
    if (!snap.exists()) return null;
    const x = snap.data() as Record<string, unknown>;
    return {
      uid: String(x.uid || ''),
      playerId: String(x.playerId || snap.id),
      username: String(x.username || 'Jugador'),
      wins: Math.round(Number(x.wins || 0)),
      played: Math.round(Number(x.played || 0)),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchPromoterConfig(): Promise<PromoterConfig> {
  const path = 'config/promoter';
  try {
    const snap = await getDoc(doc(db, 'config', 'promoter'));
    if (!snap.exists()) return DEFAULT_PROMOTER_CONFIG;
    const x = snap.data() as Record<string, unknown>;
    const rawName = String(x.promoterName || '').trim();
    const rawPhone = String(x.promoterPhone || '').trim();
    const rawYape = String(x.yapeNumber || '').trim();
    const rawHolder = String(x.yapeHolder || '').trim();

    const promoterName =
      !rawName || rawName === 'Promotor LudoCash' ? DEFAULT_PROMOTER_CONFIG.promoterName : rawName;
    const promoterPhone =
      !rawPhone || rawPhone === '+51 987 654 321' || rawPhone === '+51 900 543 725'
        ? DEFAULT_PROMOTER_CONFIG.promoterPhone
        : rawPhone;
    const yapeNumber =
      !rawYape || rawYape === '987 654 321' || rawYape === '987654321'
        ? DEFAULT_PROMOTER_CONFIG.yapeNumber
        : rawYape;
    const yapeHolder =
      !rawHolder || rawHolder === 'LudoCash Oficial' ? DEFAULT_PROMOTER_CONFIG.yapeHolder : rawHolder;

    return {
      promoterName,
      promoterPhone,
      yapeNumber,
      yapeHolder,
      welcomeMessage: String(x.welcomeMessage || DEFAULT_PROMOTER_CONFIG.welcomeMessage),
      houseFeePct: Math.max(
        0,
        Math.min(25, Math.round(Number(x.houseFeePct ?? APP_CFG.houseFeePct)))
      ),
      updatedAt: toMs(x.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function savePromoterConfig(cfg: PromoterConfig): Promise<void> {
  const path = 'config/promoter';
  const feePct = Math.max(0, Math.min(25, Math.round(Number(cfg.houseFeePct ?? APP_CFG.houseFeePct))));
  try {
    await setDoc(doc(db, 'config', 'promoter'), {
      promoterName: cfg.promoterName.trim().slice(0, 60) || DEFAULT_PROMOTER_CONFIG.promoterName,
      promoterPhone: cfg.promoterPhone.trim().slice(0, 30) || DEFAULT_PROMOTER_CONFIG.promoterPhone,
      yapeNumber: cfg.yapeNumber.trim().slice(0, 30) || DEFAULT_PROMOTER_CONFIG.yapeNumber,
      yapeHolder: cfg.yapeHolder.trim().slice(0, 60) || DEFAULT_PROMOTER_CONFIG.yapeHolder,
      welcomeMessage: cfg.welcomeMessage.trim().slice(0, 300),
      houseFeePct: feePct,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function recordCloudHouseCommission(
  entry: Omit<HouseCommissionEntry, 'id' | 'createdAt'>
): Promise<void> {
  const path = 'houseCommissions';
  try {
    await addDoc(collection(db, path), {
      uid: entry.uid,
      playerId: entry.playerId,
      username: entry.username.slice(0, 40) || 'Jugador',
      entryType: entry.entryType,
      mode: entry.mode.slice(0, 30),
      playerCount: Math.max(1, Math.min(4, Math.round(entry.playerCount))),
      stakeCents: Math.max(0, Math.round(entry.stakeCents)),
      potCents: Math.max(0, Math.round(entry.potCents)),
      prizeCents: Math.max(0, Math.round(entry.prizeCents)),
      feeCents: Math.max(0, Math.round(entry.feeCents)),
      feePct: Math.max(0, Math.min(25, Math.round(entry.feePct))),
      won: Boolean(entry.won),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function adminFetchHouseCommissions(): Promise<HouseCommissionEntry[]> {
  const path = 'houseCommissions';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const x = d.data() as Record<string, unknown>;
      return {
        id: d.id,
        uid: String(x.uid || ''),
        playerId: String(x.playerId || ''),
        username: String(x.username || 'Jugador'),
        entryType: x.entryType === 'shop' ? 'shop' : 'match',
        mode: String(x.mode || 'classic'),
        playerCount: Math.round(Number(x.playerCount || 4)),
        stakeCents: Math.round(Number(x.stakeCents || 0)),
        potCents: Math.round(Number(x.potCents || 0)),
        prizeCents: Math.round(Number(x.prizeCents || 0)),
        feeCents: Math.round(Number(x.feeCents || 0)),
        feePct: Math.round(Number(x.feePct || 0)),
        won: Boolean(x.won),
        createdAt: toMs(x.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminFetchTreasuryLogs(): Promise<TreasuryLogEntry[]> {
  const path = 'treasuryLogs';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const x = d.data() as Record<string, unknown>;
      return {
        id: d.id,
        targetUid: String(x.targetUid || ''),
        playerId: String(x.playerId || ''),
        username: String(x.username || 'Jugador'),
        operation: (x.operation as TreasuryLogEntry['operation']) || 'recarga_cash',
        amountValue: Math.round(Number(x.amountValue || 0)),
        note: String(x.note || ''),
        handledBy: String(x.handledBy || ''),
        createdAt: toMs(x.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function compressReceiptImage(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('No se pudo leer la captura.'));
    reader.readAsDataURL(file);
  });

  return await new Promise<string>((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 540;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('No se pudo procesar la captura.'));
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      let out = canvas.toDataURL('image/jpeg', 0.68);
      if (out.length > 110000) {
        out = canvas.toDataURL('image/jpeg', 0.45);
      }
      resolve(out.slice(0, 118000));
    };
    img.onerror = () => reject(new Error('Formato de imagen no compatible.'));
    img.src = dataUrl;
  });
}

export async function submitPaymentRequest(params: {
  uid: string;
  playerId: string;
  username: string;
  kind: 'recarga' | 'retiro';
  requestedAmountCents: number;
  yapeTarget: string;
  proofImage: string;
  note: string;
}): Promise<void> {
  const path = 'paymentRequests';
  try {
    await addDoc(collection(db, path), {
      uid: params.uid,
      playerId: params.playerId,
      username: params.username.slice(0, 40),
      kind: params.kind,
      requestedAmountCents: Math.max(0, Math.round(params.requestedAmountCents)),
      approvedAmountCents: 0,
      yapeTarget: params.yapeTarget.trim().slice(0, 80),
      proofImage: params.proofImage.slice(0, 118000),
      note: params.note.trim().slice(0, 200),
      status: 'pending',
      handledBy: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

function mapPaymentReq(id: string, x: Record<string, unknown>): PaymentRequest {
  return {
    id,
    uid: String(x.uid || ''),
    playerId: String(x.playerId || ''),
    username: String(x.username || ''),
    kind: (x.kind as PaymentRequest['kind']) || 'recarga',
    requestedAmountCents: Math.round(Number(x.requestedAmountCents || 0)),
    approvedAmountCents: Math.round(Number(x.approvedAmountCents || 0)),
    yapeTarget: String(x.yapeTarget || ''),
    proofImage: String(x.proofImage || ''),
    note: String(x.note || ''),
    status: (x.status as PaymentRequest['status']) || 'pending',
    handledBy: String(x.handledBy || ''),
    createdAt: toMs(x.createdAt),
    updatedAt: toMs(x.updatedAt),
  };
}

export async function fetchMyPaymentRequests(uid: string): Promise<PaymentRequest[]> {
  const path = 'paymentRequests';
  try {
    const q = query(
      collection(db, path),
      where('uid', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(20)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapPaymentReq(d.id, d.data() as Record<string, unknown>));
  } catch {
    // Fallback without composite index if needed
    try {
      const q2 = query(collection(db, path), where('uid', '==', uid), limit(25));
      const snap2 = await getDocs(q2);
      return snap2.docs
        .map((d) => mapPaymentReq(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => b.createdAt - a.createdAt);
    } catch (error2) {
      handleFirestoreError(error2, OperationType.LIST, path);
    }
  }
}

export async function adminFetchPaymentRequests(): Promise<PaymentRequest[]> {
  const path = 'paymentRequests';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(40));
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapPaymentReq(d.id, d.data() as Record<string, unknown>));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminLookupUserByPlayerId(
  playerIdRaw: string
): Promise<{ uid: string; username: string; account: UserAccount } | null> {
  const normalized = normalizePlayerId(playerIdRaw);
  if (!/^LC-[0-9]{6}$/.test(normalized)) return null;
  const path = 'users';
  try {
    const q = query(collection(db, 'users'), where('playerId', '==', normalized), limit(1));
    const snap = await getDocs(q);
    if (snap.empty) return null;
    const d = snap.docs[0];
    const data = d.data() as Record<string, unknown>;
    return {
      uid: d.id,
      username: String(data.username || 'Jugador'),
      account: mapDocToUserAccount(data, []),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminFetchRecentUsers(): Promise<
  { uid: string; username: string; account: UserAccount }[]
> {
  const path = 'users';
  try {
    const q = query(collection(db, 'users'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        uid: d.id,
        username: String(data.username || 'Jugador'),
        account: mapDocToUserAccount(data, []),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminApplyBalanceOperation(params: {
  targetUid: string;
  operation: 'recarga_cash' | 'recarga_coins' | 'retiro_cash';
  amountValue: number; // cents for cash, integer for coins
  note: string;
  handledBy: string;
  requestId?: string;
}): Promise<{ newBalance: number; newCoins: number }> {
  const userRef = doc(db, 'users', params.targetUid);
  let snap;
  try {
    snap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${params.targetUid}`);
  }
  if (!snap || !snap.exists()) {
    throw new Error('Usuario no encontrado.');
  }

  const current = mapDocToUserAccount(snap.data() as Record<string, unknown>);
  const delta = Math.max(0, Math.round(params.amountValue));
  if (delta <= 0) {
    throw new Error('Ingresa un monto mayor a 0.');
  }

  let newBalance = current.balance;
  let newCoins = current.coins;

  if (params.operation === 'recarga_cash') {
    newBalance += delta;
  } else if (params.operation === 'recarga_coins') {
    newCoins += delta;
  } else if (params.operation === 'retiro_cash') {
    if (current.balance < delta) {
      throw new Error('El jugador no tiene saldo suficiente para retirar ese monto.');
    }
    newBalance -= delta;
  }

  try {
    await updateDoc(userRef, {
      balance: newBalance,
      coins: newCoins,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${params.targetUid}`);
  }

  if (params.operation === 'recarga_cash') {
    await addCloudMovement(params.targetUid, {
      kind: 'recarga',
      title: 'Recarga de Créditos',
      detail: params.note.trim() || 'Verificado por promotor',
      amount: delta,
      amount0: delta,
      status: 'paid',
    });
  } else if (params.operation === 'recarga_coins') {
    await addCloudMovement(params.targetUid, {
      kind: 'recarga',
      title: 'Recarga de Monedas',
      detail: params.note.trim() || 'Acreditado por promotor',
      amount: 0,
      amount0: 0,
      status: 'paid',
      coinsEarned: delta,
      coinDelta: delta,
    });
  } else {
    await addCloudMovement(params.targetUid, {
      kind: 'retiro',
      title: 'Retiro de Créditos',
      detail: params.note.trim() || 'Enviado por promotor',
      amount: -delta,
      amount0: 0,
      status: 'paid',
    });
  }

  try {
    await addDoc(collection(db, 'treasuryLogs'), {
      targetUid: params.targetUid,
      playerId: current.playerId,
      username: String(snap.data().username || 'Jugador').slice(0, 40),
      operation: params.operation,
      amountValue: delta,
      note: params.note.trim().slice(0, 200),
      handledBy: params.handledBy.slice(0, 80),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'treasuryLogs');
  }

  if (params.requestId) {
    try {
      await updateDoc(doc(db, 'paymentRequests', params.requestId), {
        approvedAmountCents: params.operation === 'recarga_coins' ? 0 : delta,
        status: 'completed',
        handledBy: params.handledBy.slice(0, 80),
        note: params.note.trim().slice(0, 200),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `paymentRequests/${params.requestId}`);
    }
  }

  return { newBalance, newCoins };
}

export async function adminRejectPaymentRequest(
  requestId: string,
  note: string,
  handledBy: string
): Promise<void> {
  try {
    await updateDoc(doc(db, 'paymentRequests', requestId), {
      status: 'rejected',
      handledBy: handledBy.slice(0, 80),
      note: (note.trim() || 'Rechazado por promotor').slice(0, 200),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `paymentRequests/${requestId}`);
  }
}

export async function adminVerifyUserKyc(targetUid: string): Promise<void> {
  const path = `users/${targetUid}`;
  try {
    await updateDoc(doc(db, 'users', targetUid), {
      kyc: 'verified',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ==========================================
// REAL-TIME MULTIPLAYER MATCH ROOMS
// ==========================================

const ROOM_COLOR_MAP: Record<PlayerCount, number[]> = {
  2: [0, 2],
  3: [0, 1, 2],
  4: [0, 1, 2, 3],
};

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const arr = new Uint32Array(6);
  crypto.getRandomValues(arr);
  return Array.from(arr, (n) => chars[n % chars.length]).join('');
}

function mapDocToMatchRoom(id: string, x: Record<string, unknown>): MatchRoom {
  const rawSeats = Array.isArray(x.seats) ? x.seats : [];
  const seats: MatchRoomSeat[] = rawSeats.map((s) => {
    const o = (s || {}) as Record<string, unknown>;
    return {
      seatIndex: Math.round(Number(o.seatIndex || 0)),
      colorIndex: Math.round(Number(o.colorIndex || 0)),
      uid: String(o.uid || ''),
      playerId: String(o.playerId || 'LC-100000'),
      name: String(o.name || 'Jugador'),
      avatar: String(o.avatar || '🎲'),
      diceStyle: (o.diceStyle as DiceStyleId) || 'marfil',
      boardTheme: (o.boardTheme as BoardThemeId) || 'navidad',
    };
  });
  const toIntArr = (v: unknown, def: number[]): number[] =>
    Array.isArray(v) && v.length === 4 ? v.map((n) => Math.round(Number(n))) : def;

  return {
    id,
    roomCode: String(x.roomCode || id),
    hostUid: String(x.hostUid || ''),
    mode: x.mode === 'friends' ? 'friends' : 'online',
    gameMode: (x.gameMode as GameMode) || 'classic',
    betKind: (x.betKind as BetKind) || 'free',
    stakeAmount: Math.max(0, Math.round(Number(x.stakeAmount || 0))),
    playerCount: ([2, 3, 4].includes(Number(x.playerCount)) ? Number(x.playerCount) : 2) as PlayerCount,
    status: (x.status as MatchRoom['status']) || 'waiting',
    participantUids: Array.isArray(x.participantUids) ? x.participantUids.map(String) : [],
    seats,
    stateTurn: Math.max(0, Math.round(Number(x.stateTurn || 0))),
    statePhase: (x.statePhase as MatchRoom['statePhase']) || 'roll',
    stateDice: typeof x.stateDice === 'number' ? Math.round(x.stateDice) : null,
    stateConsecutiveSixes: Math.max(0, Math.round(Number(x.stateConsecutiveSixes || 0))),
    stateWinner: typeof x.stateWinner === 'number' ? Math.round(x.stateWinner) : null,
    statePassed: Boolean(x.statePassed),
    stateAllowAnyStart: Boolean(x.stateAllowAnyStart),
    stateArena: x.stateArena === 'kill_short' ? 'kill_short' : 'classic',
    pieces0: toIntArr(x.pieces0, [-1, -1, -1, -1]),
    pieces1: toIntArr(x.pieces1, [-1, -1, -1, -1]),
    pieces2: toIntArr(x.pieces2, [-1, -1, -1, -1]),
    pieces3: toIntArr(x.pieces3, [-1, -1, -1, -1]),
    kills: toIntArr(x.kills, [0, 0, 0, 0]),
    rollCount: Math.max(0, Math.round(Number(x.rollCount || 0))),
    lastChatId: String(x.lastChatId || ''),
    lastChatSenderIdx: Math.round(Number(x.lastChatSenderIdx || 0)),
    lastChatSenderName: String(x.lastChatSenderName || ''),
    lastChatText: String(x.lastChatText || ''),
    lastChatIsEmoji: Boolean(x.lastChatIsEmoji),
    winnerUid: String(x.winnerUid || ''),
    createdAt: toMs(x.createdAt),
    updatedAt: toMs(x.updatedAt),
  };
}

function buildInitialRoomPayload(params: {
  roomCode: string;
  mode: 'online' | 'friends';
  gameMode: GameMode;
  betKind: BetKind;
  stakeAmount: number;
  playerCount: PlayerCount;
  hostSeat: MatchRoomSeat;
}) {
  const isKill = params.gameMode !== 'classic';
  const initPieces = isKill ? [0, 0, 0, 0] : [-1, -1, -1, -1];
  return {
    roomCode: params.roomCode,
    hostUid: params.hostSeat.uid,
    mode: params.mode,
    gameMode: params.gameMode,
    betKind: params.betKind,
    stakeAmount: Math.max(0, Math.round(params.stakeAmount)),
    playerCount: params.playerCount,
    status: 'waiting',
    participantUids: [params.hostSeat.uid],
    seats: [params.hostSeat],
    stateTurn: 0,
    statePhase: 'roll',
    stateDice: null,
    stateConsecutiveSixes: 0,
    stateWinner: null,
    statePassed: false,
    stateAllowAnyStart: isKill,
    stateArena: isKill ? 'kill_short' : 'classic',
    pieces0: [...initPieces],
    pieces1: [...initPieces],
    pieces2: [...initPieces],
    pieces3: [...initPieces],
    kills: [0, 0, 0, 0],
    rollCount: 0,
    lastChatId: '',
    lastChatSenderIdx: 0,
    lastChatSenderName: '',
    lastChatText: '',
    lastChatIsEmoji: false,
    winnerUid: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

export async function createMatchRoom(params: {
  mode: 'online' | 'friends';
  gameMode: GameMode;
  betKind: BetKind;
  stakeAmount: number;
  playerCount: PlayerCount;
  hostUid: string;
  hostPlayerId: string;
  hostName: string;
  hostDiceStyle: DiceStyleId;
  hostBoardTheme: BoardThemeId;
}): Promise<MatchRoom> {
  const code = generateRoomCode();
  const colors = ROOM_COLOR_MAP[params.playerCount];
  const hostSeat: MatchRoomSeat = {
    seatIndex: 0,
    colorIndex: colors[0],
    uid: params.hostUid,
    playerId: params.hostPlayerId,
    name: params.hostName.slice(0, 40) || 'Jugador',
    avatar: '👑',
    diceStyle: params.hostDiceStyle,
    boardTheme: params.hostBoardTheme,
  };
  const payload = buildInitialRoomPayload({
    roomCode: code,
    mode: params.mode,
    gameMode: params.gameMode,
    betKind: params.betKind,
    stakeAmount: params.stakeAmount,
    playerCount: params.playerCount,
    hostSeat,
  });
  const roomRef = doc(db, 'matchRooms', code);
  const userRef = doc(db, 'users', params.hostUid);
  const stake = Math.max(0, Math.round(params.stakeAmount));

  try {
    await runTransaction(db, async (tx) => {
      if (params.betKind !== 'free' && stake > 0) {
        const userSnap = await tx.get(userRef);
        if (!userSnap.exists()) {
          throw new Error('Tu perfil no está disponible.');
        }
        const user = mapDocToUserAccount(userSnap.data() as Record<string, unknown>);
        if (params.betKind === 'cash') {
          if (user.excludedUntil > Date.now()) {
            throw new Error('Tus apuestas están pausadas.');
          }
          if (user.balance < stake) {
            throw new Error('Créditos insuficientes.');
          }
          tx.update(userRef, {
            balance: user.balance - stake,
            updatedAt: serverTimestamp(),
          });
        } else {
          if (user.coins < stake) {
            throw new Error('Monedas insuficientes.');
          }
          tx.update(userRef, {
            coins: user.coins - stake,
            updatedAt: serverTimestamp(),
          });
        }
      }
      tx.set(roomRef, payload);
    });
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message.includes('insuficientes') ||
        error.message.includes('pausadas') ||
        error.message.includes('no está disponible'))
    ) {
      throw error;
    }
    handleFirestoreError(error, OperationType.CREATE, `matchRooms/${code}`);
  }
  return mapDocToMatchRoom(code, { ...payload, createdAt: Date.now(), updatedAt: Date.now() });
}

export async function peekMatchRoom(roomId: string): Promise<MatchRoom | null> {
  const cleanId = roomId.trim().toUpperCase();
  if (!/^[A-Z0-9]{6}$/.test(cleanId)) return null;
  const path = `matchRooms/${cleanId}`;
  try {
    const snap = await getDoc(doc(db, 'matchRooms', cleanId));
    if (!snap.exists()) return null;
    return mapDocToMatchRoom(snap.id, snap.data() as Record<string, unknown>);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function joinMatchRoomTransaction(params: {
  roomId: string;
  uid: string;
  playerId: string;
  name: string;
  diceStyle: DiceStyleId;
  boardTheme: BoardThemeId;
}): Promise<MatchRoom> {
  const cleanId = params.roomId.trim().toUpperCase();
  const roomRef = doc(db, 'matchRooms', cleanId);
  const userRef = doc(db, 'users', params.uid);
  try {
    const result = await runTransaction(db, async (tx) => {
      const snap = await tx.get(roomRef);
      const userSnap = await tx.get(userRef);

      if (!snap.exists()) {
        throw new Error('Sala no encontrada. Verifica el código.');
      }
      const room = mapDocToMatchRoom(snap.id, snap.data() as Record<string, unknown>);
      if (room.participantUids.includes(params.uid)) {
        return room;
      }
      if (room.status !== 'waiting') {
        throw new Error('Esta sala ya comenzó o fue cancelada.');
      }
      if (room.seats.length >= room.playerCount) {
        throw new Error('La sala ya está llena.');
      }
      if (!userSnap.exists()) {
        throw new Error('Tu perfil no está disponible.');
      }

      const user = mapDocToUserAccount(userSnap.data() as Record<string, unknown>);
      if (room.betKind === 'cash' && room.stakeAmount > 0) {
        if (user.excludedUntil > Date.now()) {
          throw new Error('Tus apuestas están pausadas.');
        }
        if (user.balance < room.stakeAmount) {
          throw new Error('Créditos insuficientes para entrar a esta sala.');
        }
        tx.update(userRef, {
          balance: user.balance - room.stakeAmount,
          updatedAt: serverTimestamp(),
        });
      } else if (room.betKind === 'coins' && room.stakeAmount > 0) {
        if (user.coins < room.stakeAmount) {
          throw new Error('Monedas insuficientes para entrar a esta sala.');
        }
        tx.update(userRef, {
          coins: user.coins - room.stakeAmount,
          updatedAt: serverTimestamp(),
        });
      }

      const colors = ROOM_COLOR_MAP[room.playerCount];
      const nextSeatIdx = room.seats.length;
      const avatars = ['👑', '🤝', '🌟', '💎'];
      const newSeat: MatchRoomSeat = {
        seatIndex: nextSeatIdx,
        colorIndex: colors[nextSeatIdx] ?? nextSeatIdx,
        uid: params.uid,
        playerId: params.playerId,
        name: params.name.slice(0, 40) || 'Jugador',
        avatar: avatars[nextSeatIdx] || '🎲',
        diceStyle: params.diceStyle,
        boardTheme: params.boardTheme,
      };
      const nextSeats = [...room.seats, newSeat];
      const nextParticipants = [...room.participantUids, params.uid];
      const nextStatus = nextSeats.length >= room.playerCount ? 'playing' : 'waiting';

      tx.update(roomRef, {
        seats: nextSeats,
        participantUids: nextParticipants,
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });

      return {
        ...room,
        seats: nextSeats,
        participantUids: nextParticipants,
        status: nextStatus,
      } as MatchRoom;
    });
    return result;
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message.includes('Sala no encontrada') ||
        error.message.includes('ya comenzó') ||
        error.message.includes('ya está llena') ||
        error.message.includes('insuficientes') ||
        error.message.includes('pausadas') ||
        error.message.includes('no está disponible'))
    ) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, `matchRooms/${cleanId}`);
  }
}

export async function findOrCreateOnlineMatchRoom(params: {
  gameMode: GameMode;
  betKind: BetKind;
  stakeAmount: number;
  playerCount: PlayerCount;
  uid: string;
  playerId: string;
  name: string;
  diceStyle: DiceStyleId;
  boardTheme: BoardThemeId;
}): Promise<MatchRoom> {
  const path = 'matchRooms';
  try {
    const q = query(collection(db, path), where('status', '==', 'waiting'), limit(15));
    const snap = await getDocs(q);
    for (const d of snap.docs) {
      const candidate = mapDocToMatchRoom(d.id, d.data() as Record<string, unknown>);
      if (
        candidate.mode === 'online' &&
        candidate.gameMode === params.gameMode &&
        candidate.betKind === params.betKind &&
        candidate.stakeAmount === params.stakeAmount &&
        candidate.playerCount === params.playerCount &&
        !candidate.participantUids.includes(params.uid) &&
        candidate.seats.length < candidate.playerCount
      ) {
        try {
          return await joinMatchRoomTransaction({
            roomId: d.id,
            uid: params.uid,
            playerId: params.playerId,
            name: params.name,
            diceStyle: params.diceStyle,
            boardTheme: params.boardTheme,
          });
        } catch {
          // If race happened, continue looking or create fresh room
        }
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }

  return createMatchRoom({
    mode: 'online',
    gameMode: params.gameMode,
    betKind: params.betKind,
    stakeAmount: params.stakeAmount,
    playerCount: params.playerCount,
    hostUid: params.uid,
    hostPlayerId: params.playerId,
    hostName: params.name,
    hostDiceStyle: params.diceStyle,
    hostBoardTheme: params.boardTheme,
  });
}

export function subscribeMatchRoom(
  roomId: string,
  onData: (room: MatchRoom | null) => void
): Unsubscribe {
  const path = `matchRooms/${roomId}`;
  return onSnapshot(
    doc(db, 'matchRooms', roomId),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      onData(mapDocToMatchRoom(snap.id, snap.data() as Record<string, unknown>));
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export async function cancelWaitingMatchRoom(
  roomId: string,
  uid?: string
): Promise<boolean> {
  const cleanId = roomId.trim().toUpperCase();
  const roomRef = doc(db, 'matchRooms', cleanId);
  try {
    let refunded = false;
    await runTransaction(db, async (tx) => {
      const roomSnap = await tx.get(roomRef);
      if (!roomSnap.exists()) return;
      const room = mapDocToMatchRoom(roomSnap.id, roomSnap.data() as Record<string, unknown>);

      const userRef = uid ? doc(db, 'users', uid) : null;
      const claimRef = uid ? doc(db, 'matchRooms', cleanId, 'claims', uid) : null;
      const userSnap = userRef ? await tx.get(userRef) : null;
      const claimSnap = claimRef ? await tx.get(claimRef) : null;

      if (room.status === 'waiting') {
        tx.update(roomRef, {
          status: 'cancelled',
          updatedAt: serverTimestamp(),
        });
      } else if (room.status !== 'cancelled') {
        return;
      }

      if (
        uid &&
        userRef &&
        claimRef &&
        userSnap?.exists() &&
        !claimSnap?.exists() &&
        room.participantUids.includes(uid) &&
        room.betKind !== 'free' &&
        room.stakeAmount > 0
      ) {
        const user = mapDocToUserAccount(userSnap.data() as Record<string, unknown>);
        if (room.betKind === 'cash') {
          tx.update(userRef, {
            balance: user.balance + room.stakeAmount,
            lastClaimRoomId: cleanId,
            updatedAt: serverTimestamp(),
          });
        } else if (room.betKind === 'coins') {
          tx.update(userRef, {
            coins: user.coins + room.stakeAmount,
            lastClaimRoomId: cleanId,
            updatedAt: serverTimestamp(),
          });
        }
        tx.set(claimRef, {
          uid,
          kind: 'refund',
          amount: room.stakeAmount,
          createdAt: serverTimestamp(),
        });
        refunded = true;
      }
    });
    return refunded;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `matchRooms/${cleanId}`);
  }
}

export async function claimCancelledRoomRefund(roomId: string, uid: string): Promise<boolean> {
  return cancelWaitingMatchRoom(roomId, uid);
}

export async function finishCloudMatchAndClaim(params: {
  roomId?: string;
  uid: string;
  playerId: string;
  won: boolean;
  betKind: BetKind;
  stakeAmount: number;
  playerCount: PlayerCount;
  netPrize: number;
  totalCoinGain: number;
}): Promise<boolean> {
  const cleanRoomId = params.roomId?.trim().toUpperCase();
  if (!cleanRoomId) {
    const userSnap = await getDoc(doc(db, 'users', params.uid));
    if (!userSnap.exists()) return false;
    const current = mapDocToUserAccount(userSnap.data() as Record<string, unknown>);
    const nextPlayed = current.played + 1;
    const nextWins = current.wins + (params.won ? 1 : 0);
    const nextCoins = current.coins + Math.max(0, Math.round(params.totalCoinGain));
    await updateCloudUserFields(
      params.uid,
      params.playerId,
      {
        played: nextPlayed,
        wins: nextWins,
        coins: nextCoins,
      },
      { played: nextPlayed, wins: nextWins }
    );
    return true;
  }

  const userRef = doc(db, 'users', params.uid);
  const pubRef = doc(db, 'publicProfiles', params.playerId);
  const roomRef = doc(db, 'matchRooms', cleanRoomId);
  const claimRef = doc(db, 'matchRooms', cleanRoomId, 'claims', params.uid);

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const applied = await runTransaction(db, async (tx) => {
        const [userSnap, pubSnap, roomSnap, claimSnap] = await Promise.all([
          tx.get(userRef),
          tx.get(pubRef),
          tx.get(roomRef),
          tx.get(claimRef),
        ]);

        if (claimSnap.exists()) {
          return false;
        }
        if (!userSnap.exists() || !roomSnap.exists()) {
          return false;
        }

        const room = mapDocToMatchRoom(roomSnap.id, roomSnap.data() as Record<string, unknown>);
        if (room.status !== 'finished') {
          throw new Error('ROOM_NOT_FINISHED');
        }
        if (params.won && room.winnerUid !== params.uid) {
          throw new Error('NOT_WINNER');
        }

        const user = mapDocToUserAccount(userSnap.data() as Record<string, unknown>);
        const nextPlayed = user.played + 1;
        const nextWins = user.wins + (params.won ? 1 : 0);
        const cashGain =
          params.won && room.betKind === 'cash' && room.stakeAmount > 0
            ? Math.min(room.stakeAmount * room.playerCount, Math.max(0, Math.round(params.netPrize)))
            : 0;
        const coinGain = Math.min(2200, Math.max(0, Math.round(params.totalCoinGain)));

        tx.update(userRef, {
          played: nextPlayed,
          wins: nextWins,
          balance: user.balance + cashGain,
          coins: user.coins + coinGain,
          lastClaimRoomId: cleanRoomId,
          updatedAt: serverTimestamp(),
        });

        if (pubSnap.exists()) {
          tx.update(pubRef, {
            played: nextPlayed,
            wins: nextWins,
            updatedAt: serverTimestamp(),
          });
        }

        tx.set(claimRef, {
          uid: params.uid,
          kind: params.won ? 'win' : 'loss',
          amount: cashGain,
          createdAt: serverTimestamp(),
        });
        return true;
      });
      return applied;
    } catch (error) {
      if (error instanceof Error && error.message === 'ROOM_NOT_FINISHED' && attempt < 2) {
        await new Promise((r) => setTimeout(r, 350));
        continue;
      }
      if (error instanceof Error && error.message === 'NOT_WINNER') {
        return false;
      }
      handleFirestoreError(error, OperationType.UPDATE, `matchRooms/${cleanRoomId}`);
    }
  }
  return false;
}

export async function pushMatchRoomTurnUpdate(
  roomId: string,
  patch: {
    stateTurn: number;
    statePhase: 'roll' | 'move' | 'finished';
    stateDice: number | null;
    stateConsecutiveSixes: number;
    stateWinner: number | null;
    statePassed: boolean;
    pieces0: number[];
    pieces1: number[];
    pieces2: number[];
    pieces3: number[];
    kills: number[];
    rollCount: number;
    status?: 'playing' | 'finished';
    winnerUid?: string;
  }
): Promise<void> {
  const path = `matchRooms/${roomId}`;
  try {
    await updateDoc(doc(db, 'matchRooms', roomId), {
      ...patch,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function pushMatchRoomChatUpdate(
  roomId: string,
  chat: {
    lastChatId: string;
    lastChatSenderIdx: number;
    lastChatSenderName: string;
    lastChatText: string;
    lastChatIsEmoji: boolean;
  }
): Promise<void> {
  const path = `matchRooms/${roomId}`;
  try {
    await updateDoc(doc(db, 'matchRooms', roomId), {
      ...chat,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
