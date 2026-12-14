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
  serverTimestamp,
  setDoc,
  Timestamp,
  Unsubscribe,
  updateDoc,
  where,
} from 'firebase/firestore';
import type { User as FirebaseUser } from 'firebase/auth';
import { ADMIN_EMAIL, db, handleFirestoreError, OperationType } from '../firebase';
import {
  BoardThemeId,
  DiceStyleId,
  HouseCommissionEntry,
  Movement,
  PaymentRequest,
  PieceStyleId,
  PromoterConfig,
  PublicProfile,
  TreasuryLogEntry,
  UserAccount,
} from '../types';
import { APP_CFG, generatePlayerId, sha256 } from '../utils/storage';

const ADMIN_CRED_DIGEST =
  '35ebaed4e0680de63dadbc2f54cda4244663238110e37ac03d5039a1052f3e0c';

export const DEFAULT_PROMOTER_CONFIG: PromoterConfig = {
  promoterName: 'Promotor LudoCash',
  promoterPhone: '+51 987 654 321',
  yapeNumber: '987 654 321',
  yapeHolder: 'LudoCash Oficial',
  welcomeMessage:
    'Yapea el monto que deseas recargar, envía tu captura del Yape + tu ID (LC-...) y el promotor acreditará tus Créditos al instante.',
  houseFeePct: APP_CFG.houseFeePct,
};

export async function verifyAdminCredentials(
  identifier: string,
  password: string
): Promise<boolean> {
  const norm = identifier.trim().toLowerCase();
  if (norm !== 'ludocash' && norm !== ADMIN_EMAIL.toLowerCase()) {
    return false;
  }
  const digest = await sha256(`ludocash|${password}|v1`);
  return digest === ADMIN_CRED_DIGEST;
}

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
    equippedBoard: (data.equippedBoard as BoardThemeId) || 'navidad',
    equippedPiece: (data.equippedPiece as PieceStyleId) || 'clasica',
    equippedDice: (data.equippedDice as DiceStyleId) || 'marfil',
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
    equippedBoard: 'navidad',
    equippedPiece: 'clasica',
    equippedDice: 'marfil',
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
    return {
      promoterName: String(x.promoterName || DEFAULT_PROMOTER_CONFIG.promoterName),
      promoterPhone: String(x.promoterPhone || DEFAULT_PROMOTER_CONFIG.promoterPhone),
      yapeNumber: String(x.yapeNumber || DEFAULT_PROMOTER_CONFIG.yapeNumber),
      yapeHolder: String(x.yapeHolder || DEFAULT_PROMOTER_CONFIG.yapeHolder),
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
      promoterName: cfg.promoterName.trim().slice(0, 60) || 'Promotor LudoCash',
      promoterPhone: cfg.promoterPhone.trim().slice(0, 30) || '+51 987 654 321',
      yapeNumber: cfg.yapeNumber.trim().slice(0, 30) || '987 654 321',
      yapeHolder: cfg.yapeHolder.trim().slice(0, 60) || 'LudoCash Oficial',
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
