import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  ClipboardList,
  Copy,
  Crown,
  Dices,
  ExternalLink,
  Home,
  MessageCircle,
  MoreHorizontal,
  PauseCircle,
  ShieldCheck,
  Skull,
  Store,
  Trophy,
  User,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { onAuthStateChanged, signInWithPopup, signOut, type User as FirebaseUser } from 'firebase/auth';
import { AdminConsole } from './components/AdminConsole';
import { CreditIcon } from './components/CreditIcon';
import { FriendsScreen } from './components/FriendsScreen';
import { GameView } from './components/GameView';
import { LoadingSplash } from './components/LoadingSplash';
import { PlayLobby } from './components/PlayLobby';
import { PromoterChatBubble } from './components/PromoterChatBubble';
import { ShopScreen } from './components/ShopScreen';
import { ADMIN_EMAIL, auth, googleProvider } from './firebase';
import {
  addCloudMovement,
  DEFAULT_PROMOTER_CONFIG,
  ensureFirebaseUserAccount,
  fetchPromoterConfig,
  fetchPublicProfiles,
  recordCloudHouseCommission,
  subscribeUserAccount,
  subscribeUserMovements,
  updateCloudUserFields,
} from './services/firestoreService';
import {
  AppScreen,
  BetKind,
  BoardThemeId,
  DiceStyleId,
  FriendInviteTarget,
  GameMode,
  Movement,
  MovementKind,
  PieceStyleId,
  PlayerCount,
  PromoterConfig,
  PublicProfile,
  TableOpponentMode,
  UserAccount,
  UsersDB,
} from './types';
import {
  BOARD_CATALOG,
  DICE_CATALOG,
  PIECE_CATALOG,
  calculateCoinReward,
} from './utils/catalog';
import { sound } from './utils/sound';
import {
  APP_CFG,
  addMovement,
  formatCredits,
  formatCreditsLabel,
  formatDateShort,
  generatePlayerId,
  hydrateUserAccount,
  loadDB,
  loadLocalHouseFeePct,
  loadSession,
  recordLocalHouseCommission,
  saveDB,
  saveSession,
  sha256,
} from './utils/storage';

interface ActiveMatch {
  matchId: number;
  playerCount: PlayerCount;
  opponentMode: TableOpponentMode;
  gameMode: GameMode;
  betKind: BetKind;
  stakeAmount: number;
  invitedFriends: FriendInviteTarget[];
}

const SNOWFLAKES = Array.from({ length: 20 }, (_, i) => ({
  id: i,
  char: ['❄', '❅', '✦'][i % 3],
  left: `${(i * 5.1 + (i % 5) * 3) % 100}vw`,
  size: `${11 + (i % 5) * 3}px`,
  duration: `${10 + (i % 7) * 2}s`,
  delay: `${-((i * 2.1) % 18)}s`,
  dx: `${(i % 2 === 0 ? 1 : -1) * (15 + (i % 4) * 10)}px`,
}));

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [db, setDb] = useState<UsersDB>(() => loadDB());
  const [sessionUser, setSessionUser] = useState<string | null>(() => loadSession());
  const [screen, setScreen] = useState<AppScreen>('home');

  // Firebase Google Auth & Cloud Sync state
  const [authReady, setAuthReady] = useState(false);
  const [fbUser, setFbUser] = useState<FirebaseUser | null>(null);
  const [cloudUser, setCloudUser] = useState<UserAccount | null>(null);
  const [cloudUsername, setCloudUsername] = useState<string | null>(null);
  const [cloudMovs, setCloudMovs] = useState<Movement[]>([]);
  const [publicProfiles, setPublicProfiles] = useState<PublicProfile[]>([]);
  const [promoterConfig, setPromoterConfig] = useState<PromoterConfig>(() => ({
    ...DEFAULT_PROMOTER_CONFIG,
    houseFeePct: loadLocalHouseFeePct(),
  }));
  const [authBusy, setAuthBusy] = useState(false);

  // Admin & Promoter Chat Bubble
  const [showAdminConsole, setShowAdminConsole] = useState(false);
  const [promoterChatOpen, setPromoterChatOpen] = useState(false);
  const [promoterChatMode, setPromoterChatMode] = useState<'recarga' | 'retiro'>('recarga');

  const handleSplashFinish = useCallback(() => {
    setShowSplash(false);
  }, []);

  // Auth form state
  const [authErr, setAuthErr] = useState('');

  // Movements filter
  const [movFilter, setMovFilter] = useState<'all' | MovementKind>('all');

  // Toast & Dialogs
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [infoDialog, setInfoDialog] = useState<{ title: string; body: string } | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<{
    title: string;
    body: string;
    confirmLabel: string;
    onConfirm: () => void;
  } | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const [showNotebook, setShowNotebook] = useState(false);
  const [showHomeMore, setShowHomeMore] = useState(false);
  const [walletTab, setWalletTab] = useState<'deposit' | 'withdraw'>('deposit');
  const [showPauseMenu, setShowPauseMenu] = useState(false);

  // Active Match & Friend Invites
  const [selectedPlayMode, setSelectedPlayMode] = useState<GameMode>('classic');
  const [activeMatch, setActiveMatch] = useState<ActiveMatch | null>(null);
  const [preselectedInvites, setPreselectedInvites] = useState<FriendInviteTarget[]>([]);

  // Subscribe to Firebase Auth readiness
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFbUser(user);
      if (user) {
        try {
          const { account, username } = await ensureFirebaseUserAccount(user);
          setCloudUser(account);
          setCloudUsername(username);
          setSessionUser(username);
          saveSession(null);
          const [cfg, profiles] = await Promise.all([
            fetchPromoterConfig(),
            fetchPublicProfiles(),
          ]);
          setPromoterConfig(cfg);
          setPublicProfiles(profiles);
        } catch (err) {
          console.error('Firebase user init error:', err);
        }
      } else {
        setCloudUser(null);
        setCloudUsername(null);
        setCloudMovs([]);
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Live Firestore listeners once signed in
  useEffect(() => {
    if (!authReady || !fbUser) return;
    const unsubAcc = subscribeUserAccount(fbUser.uid, (acc, uname) => {
      setCloudUser(acc);
      setCloudUsername(uname);
      setSessionUser(uname);
    });
    const unsubMovs = subscribeUserMovements(fbUser.uid, (movs) => {
      setCloudMovs(movs);
    });
    return () => {
      unsubAcc();
      unsubMovs();
    };
  }, [authReady, fbUser]);

  const isCloudMode = Boolean(fbUser && cloudUser);
  const isGoogleAdmin = Boolean(
    fbUser?.emailVerified && fbUser.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()
  );

  const currentUser: UserAccount | null = useMemo(() => {
    if (isCloudMode && cloudUser) {
      return { ...cloudUser, movs: cloudMovs };
    }
    if (!sessionUser) return null;
    return db.users[sessionUser] ?? null;
  }, [isCloudMode, cloudUser, cloudMovs, sessionUser, db]);

  const effectiveUsername = (isCloudMode ? cloudUsername : sessionUser) || 'Jugador';

  // Combined directory for Friends / PlayLobby / Ranking
  const directoryUsers: Record<string, UserAccount> = useMemo(() => {
    if (!isCloudMode) return db.users;
    const map: Record<string, UserAccount> = { ...db.users };
    for (const p of publicProfiles) {
      map[p.username] = hydrateUserAccount(
        {
          uid: p.uid,
          playerId: p.playerId,
          wins: p.wins,
          played: p.played,
        },
        p.username
      );
    }
    if (cloudUser && cloudUsername) {
      map[cloudUsername] = { ...cloudUser, movs: cloudMovs };
    }
    return map;
  }, [isCloudMode, db.users, publicProfiles, cloudUser, cloudUsername, cloudMovs]);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 3200);
  }, []);

  const updateDB = useCallback((updater: (draft: UsersDB) => void) => {
    setDb((prev) => {
      const next: UsersDB = structuredClone(prev);
      updater(next);
      saveDB(next);
      return next;
    });
  }, []);

  useEffect(() => {
    if (!isCloudMode && sessionUser && !db.users[sessionUser]) {
      setSessionUser(null);
      saveSession(null);
    }
  }, [isCloudMode, sessionUser, db.users]);

  // Auth actions (Google Sign-In primary + Demo fallback)
  const handleGoogleSignIn = async () => {
    setAuthErr('');
    setAuthBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
      setScreen('home');
      showToast('👑 ¡Bienvenido a LUDO CASH!');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'No se pudo iniciar con Google.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthErr('No se pudo conectar con Google. Intenta de nuevo.');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleQuickDemo = async () => {
    const demoName = 'jugador_demo';
    if (!db.users[demoName]) {
      const hash = await sha256('demo12345');
      updateDB((draft) => {
        draft.users[demoName] = hydrateUserAccount(
          {
            playerId: generatePlayerId(demoName),
            hash,
            balance: 2000,
            coins: 250,
            movs: [
              {
                id: `demo-${Date.now()}`,
                date: Date.now(),
                kind: 'recarga',
                title: 'Bono demo',
                detail: 'Saldo inicial + 250 🪙',
                amount: 2000,
                amount0: 2000,
                status: 'paid',
              },
            ],
            created: Date.now(),
          },
          demoName
        );
      });
    }
    setAuthErr('');
    setSessionUser(demoName);
    saveSession(demoName);
    setScreen('home');
    showToast('👑 ¡Bienvenido a LUDO CASH (Demo)!');
  };

  const handleLogout = () => {
    setConfirmDialog({
      title: '¿Cerrar sesión?',
      body: isCloudMode
        ? 'Tu cuenta Google y saldo quedan guardados en la nube.'
        : 'Tus datos quedan guardados en este navegador.',
      confirmLabel: 'Salir',
      onConfirm: () => {
        if (fbUser) {
          void signOut(auth);
        }
        setSessionUser(null);
        saveSession(null);
        setConfirmDialog(null);
      },
    });
  };

  const handleCopyId = useCallback(
    (id: string) => {
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(id).catch(() => {});
      }
      showToast(`📋 ID copiado: ${id}`);
    },
    [showToast]
  );

  const handleCopyText = useCallback(
    (label: string, val: string) => {
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(val).catch(() => {});
      }
      showToast(`📋 ${label} copiado: ${val}`);
    },
    [showToast]
  );

  const handleAddFriend = useCallback(
    (queryStr: string): { ok: boolean; msg: string } => {
      if (!currentUser) return { ok: false, msg: 'Inicia sesión' };
      const q = queryStr.trim().toLowerCase();
      const found = Object.entries(directoryUsers).find(
        ([uname, acc]) => uname.toLowerCase() === q || acc.playerId.toLowerCase() === q
      );
      if (!found) {
        return { ok: false, msg: 'ID o usuario no encontrado.' };
      }
      const [targetName, targetAcc] = found;
      if (targetName === effectiveUsername || targetAcc.playerId === currentUser.playerId) {
        return { ok: false, msg: 'No puedes agregarte a ti mismo.' };
      }
      if (currentUser.friends.includes(targetName)) {
        return { ok: false, msg: `${targetName} ya está en tus amigos.` };
      }
      const nextFriends = [...currentUser.friends, targetName].slice(0, 50);
      if (isCloudMode && fbUser) {
        void updateCloudUserFields(fbUser.uid, currentUser.playerId, { friends: nextFriends });
      } else if (sessionUser) {
        updateDB((draft) => {
          const u = draft.users[sessionUser];
          if (u && !u.friends.includes(targetName)) {
            u.friends.push(targetName);
          }
        });
      }
      showToast(`🤝 ${targetName} (${targetAcc.playerId}) agregado`);
      return { ok: true, msg: `Agregado: ${targetName} (${targetAcc.playerId})` };
    },
    [currentUser, directoryUsers, effectiveUsername, isCloudMode, fbUser, sessionUser, updateDB, showToast]
  );

  const handleRemoveFriend = useCallback(
    (friendUsername: string) => {
      if (!currentUser) return;
      const nextFriends = currentUser.friends.filter((f) => f !== friendUsername);
      if (isCloudMode && fbUser) {
        void updateCloudUserFields(fbUser.uid, currentUser.playerId, { friends: nextFriends });
      } else if (sessionUser) {
        updateDB((draft) => {
          const u = draft.users[sessionUser];
          if (!u) return;
          u.friends = u.friends.filter((f) => f !== friendUsername);
        });
      }
      setPreselectedInvites((prev) => prev.filter((f) => f.username !== friendUsername));
      showToast(`Eliminado: ${friendUsername}`);
    },
    [currentUser, isCloudMode, fbUser, sessionUser, updateDB, showToast]
  );

  const handleInviteFriend = useCallback(
    (friend: FriendInviteTarget) => {
      setPreselectedInvites((prev) => {
        if (prev.some((x) => x.username === friend.username)) return prev;
        return [...prev.slice(-2), friend];
      });
      setScreen('play');
      showToast(`📩 ${friend.username} listo en tu mesa`);
    },
    [showToast]
  );

  // Start Match
  const handleStartMatch = (opts: {
    gameMode: GameMode;
    betKind: BetKind;
    stakeAmount: number;
    playerCount: PlayerCount;
    opponentMode: TableOpponentMode;
    invitedFriends: FriendInviteTarget[];
  }) => {
    if (!currentUser) return;
    if (opts.betKind === 'cash' && opts.stakeAmount > 0) {
      if (currentUser.balance < opts.stakeAmount) {
        showToast('Créditos insuficientes.');
        return;
      }
      if (isCloudMode && fbUser) {
        void updateCloudUserFields(fbUser.uid, currentUser.playerId, {
          balance: currentUser.balance - opts.stakeAmount,
        });
      } else if (sessionUser) {
        updateDB((draft) => {
          draft.users[sessionUser].balance -= opts.stakeAmount;
        });
      }
    } else if (opts.betKind === 'coins' && opts.stakeAmount > 0) {
      if (currentUser.coins < opts.stakeAmount) {
        showToast('Monedas insuficientes.');
        return;
      }
      if (isCloudMode && fbUser) {
        void updateCloudUserFields(fbUser.uid, currentUser.playerId, {
          coins: currentUser.coins - opts.stakeAmount,
        });
      } else if (sessionUser) {
        updateDB((draft) => {
          draft.users[sessionUser].coins -= opts.stakeAmount;
        });
      }
    }

    setPreselectedInvites([]);
    setActiveMatch({
      matchId: Date.now(),
      playerCount: opts.playerCount,
      opponentMode: opts.opponentMode,
      gameMode: opts.gameMode,
      betKind: opts.betKind,
      stakeAmount: opts.stakeAmount,
      invitedFriends: opts.invitedFriends,
    });
  };

  // Finish Match
  const handleFinishGame = useCallback(
    (won: boolean, winnerName: string, reason: string, quitting: boolean) => {
      if (!activeMatch || !currentUser) return;
      const { betKind, stakeAmount, playerCount, gameMode } = activeMatch;
      const cashStake = betKind === 'cash' ? stakeAmount : 0;
      const bonusCoins = calculateCoinReward(won, playerCount, cashStake, quitting);
      const modeLabel =
        gameMode === 'timed_3' ? 'Bajas 3m' : gameMode === 'timed_5' ? 'Bajas 5m' : 'Clásico';

      const nextPlayed = currentUser.played + 1;
      const nextWins = currentUser.wins + (won ? 1 : 0);

      const feePct = Math.max(
        0,
        Math.min(25, Math.round(promoterConfig.houseFeePct ?? APP_CFG.houseFeePct))
      );

      if (isCloudMode && fbUser) {
        let nextBalance = currentUser.balance;
        let nextCoins = currentUser.coins;
        let movPayload: Omit<Movement, 'id' | 'date'>;

        if (betKind === 'cash' && stakeAmount > 0) {
          nextCoins += bonusCoins;
          const pot = stakeAmount * playerCount;
          const fee = Math.floor((pot * feePct) / 100);
          const netPrize = pot - fee;
          if (won) {
            nextBalance += netPrize;
            movPayload = {
              kind: 'partida',
              title: `Ganaste ${modeLabel} (${playerCount}P)`,
              detail: `${reason} · ${formatCreditsLabel(stakeAmount)}`,
              amount: netPrize - stakeAmount,
              amount0: 0,
              result: 'ganada',
              status: 'paid',
              coinsEarned: bonusCoins,
            };
          } else {
            movPayload = {
              kind: 'partida',
              title: `Perdiste ${modeLabel} (${playerCount}P)`,
              detail: `Ganó ${winnerName} · ${formatCreditsLabel(stakeAmount)}`,
              amount: -stakeAmount,
              amount0: 0,
              result: 'perdida',
              status: 'paid',
              coinsEarned: bonusCoins,
            };
          }
          void recordCloudHouseCommission({
            uid: fbUser.uid,
            playerId: currentUser.playerId,
            username: effectiveUsername,
            entryType: 'match',
            mode: gameMode,
            playerCount,
            stakeCents: stakeAmount,
            potCents: pot,
            prizeCents: won ? netPrize : 0,
            feeCents: fee,
            feePct,
            won,
          });
        } else if (betKind === 'coins' && stakeAmount > 0) {
          const coinPrize = stakeAmount * playerCount;
          const totalEarned = (won ? coinPrize : 0) + bonusCoins;
          nextCoins += totalEarned;
          const coinNet = (won ? coinPrize : 0) - stakeAmount + bonusCoins;
          movPayload = {
            kind: 'partida',
            title: `${won ? 'Ganaste' : 'Perdiste'} ${modeLabel} (${playerCount}P)`,
            detail: `${won ? reason : `Ganó ${winnerName}`} · apuesta 🪙 ${stakeAmount}`,
            amount: 0,
            amount0: 0,
            result: won ? 'ganada' : 'perdida',
            status: 'paid',
            coinsEarned: totalEarned,
            coinDelta: coinNet,
          };
        } else {
          nextCoins += bonusCoins;
          movPayload = {
            kind: 'partida',
            title: `${won ? 'Ganaste' : 'Partida'} ${modeLabel} (${playerCount}P)`,
            detail: won ? reason : `Ganó ${winnerName}`,
            amount: 0,
            amount0: 0,
            result: won ? 'ganada' : 'perdida',
            status: 'paid',
            free: true,
            coinsEarned: bonusCoins,
          };
        }

        void updateCloudUserFields(
          fbUser.uid,
          currentUser.playerId,
          {
            played: nextPlayed,
            wins: nextWins,
            balance: nextBalance,
            coins: nextCoins,
          },
          { played: nextPlayed, wins: nextWins }
        );
        void addCloudMovement(fbUser.uid, movPayload);
        return;
      }

      if (!sessionUser) return;
      updateDB((draft) => {
        const u = draft.users[sessionUser];
        if (!u) return;
        u.played += 1;
        if (won) u.wins += 1;

        if (betKind === 'cash' && stakeAmount > 0) {
          u.coins = (u.coins || 0) + bonusCoins;
          const pot = stakeAmount * playerCount;
          const fee = Math.floor((pot * feePct) / 100);
          const netPrize = pot - fee;
          if (won) {
            u.balance += netPrize;
            addMovement(u, {
              kind: 'partida',
              title: `Ganaste ${modeLabel} (${playerCount}P)`,
              detail: `${reason} · ${formatCreditsLabel(stakeAmount)}`,
              amount: netPrize - stakeAmount,
              amount0: 0,
              result: 'ganada',
              status: 'paid',
              coinsEarned: bonusCoins,
            });
          } else {
            addMovement(u, {
              kind: 'partida',
              title: `Perdiste ${modeLabel} (${playerCount}P)`,
              detail: `Ganó ${winnerName} · ${formatCreditsLabel(stakeAmount)}`,
              amount: -stakeAmount,
              amount0: 0,
              result: 'perdida',
              status: 'paid',
              coinsEarned: bonusCoins,
            });
          }
          recordLocalHouseCommission({
            uid: sessionUser,
            playerId: u.playerId,
            username: effectiveUsername,
            entryType: 'match',
            mode: gameMode,
            playerCount,
            stakeCents: stakeAmount,
            potCents: pot,
            prizeCents: won ? netPrize : 0,
            feeCents: fee,
            feePct,
            won,
          });
        } else if (betKind === 'coins' && stakeAmount > 0) {
          const coinPrize = stakeAmount * playerCount;
          const totalEarned = (won ? coinPrize : 0) + bonusCoins;
          u.coins = (u.coins || 0) + totalEarned;
          const coinNet = (won ? coinPrize : 0) - stakeAmount + bonusCoins;

          addMovement(u, {
            kind: 'partida',
            title: `${won ? 'Ganaste' : 'Perdiste'} ${modeLabel} (${playerCount}P)`,
            detail: `${won ? reason : `Ganó ${winnerName}`} · apuesta 🪙 ${stakeAmount}`,
            amount: 0,
            amount0: 0,
            result: won ? 'ganada' : 'perdida',
            status: 'paid',
            coinsEarned: totalEarned,
            coinDelta: coinNet,
          });
        } else {
          u.coins = (u.coins || 0) + bonusCoins;
          addMovement(u, {
            kind: 'partida',
            title: `${won ? 'Ganaste' : 'Partida'} ${modeLabel} (${playerCount}P)`,
            detail: won ? reason : `Ganó ${winnerName}`,
            amount: 0,
            amount0: 0,
            result: won ? 'ganada' : 'perdida',
            status: 'paid',
            free: true,
            coinsEarned: bonusCoins,
          });
        }
      });
    },
    [
      activeMatch,
      currentUser,
      promoterConfig.houseFeePct,
      isCloudMode,
      fbUser,
      effectiveUsername,
      sessionUser,
      updateDB,
    ]
  );

  // Shop Actions
  const handleBuyItem = useCallback(
    (category: 'board' | 'piece' | 'dice', itemId: string, currency: 'coins' | 'cash') => {
      if (!currentUser) return;
      const catalog =
        category === 'board'
          ? BOARD_CATALOG
          : category === 'piece'
            ? PIECE_CATALOG
            : DICE_CATALOG;
      const item = catalog.find((x) => x.id === itemId);
      if (!item) return;

      if (currency === 'coins' && currentUser.coins < item.coinPrice) {
        showToast('No tienes suficientes monedas gratis todavía.');
        return;
      }
      if (currency === 'cash' && currentUser.balance < item.cashPriceCents) {
        showToast('Créditos insuficientes. Recarga con el promotor en Caja.');
        return;
      }

      if (isCloudMode && fbUser) {
        const patch: Record<string, unknown> = {};
        if (category === 'board') {
          const bId = itemId as BoardThemeId;
          if (currentUser.unlockedBoards.includes(bId)) return;
          patch.unlockedBoards = [...currentUser.unlockedBoards, bId];
          patch.equippedBoard = bId;
        } else if (category === 'piece') {
          const pId = itemId as PieceStyleId;
          if (currentUser.unlockedPieces.includes(pId)) return;
          patch.unlockedPieces = [...currentUser.unlockedPieces, pId];
          patch.equippedPiece = pId;
        } else {
          const dId = itemId as DiceStyleId;
          if (currentUser.unlockedDice.includes(dId)) return;
          patch.unlockedDice = [...currentUser.unlockedDice, dId];
          patch.equippedDice = dId;
        }

        if (currency === 'coins') {
          patch.coins = currentUser.coins - item.coinPrice;
          void addCloudMovement(fbUser.uid, {
            kind: 'tienda',
            title: `Compra: ${item.name}`,
            detail: `Canjeado con ${item.coinPrice} 🪙`,
            amount: 0,
            amount0: 0,
            status: 'paid',
            coinDelta: -item.coinPrice,
          });
        } else {
          patch.balance = currentUser.balance - item.cashPriceCents;
          void addCloudMovement(fbUser.uid, {
            kind: 'tienda',
            title: `Compra: ${item.name}`,
            detail: 'Tienda de personalización',
            amount: -item.cashPriceCents,
            amount0: 0,
            status: 'paid',
          });
          void recordCloudHouseCommission({
            uid: fbUser.uid,
            playerId: currentUser.playerId,
            username: effectiveUsername,
            entryType: 'shop',
            mode: `${category}:${item.id}`,
            playerCount: 1,
            stakeCents: item.cashPriceCents,
            potCents: item.cashPriceCents,
            prizeCents: 0,
            feeCents: item.cashPriceCents,
            feePct: 25,
            won: false,
          });
        }

        void updateCloudUserFields(fbUser.uid, currentUser.playerId, patch);
        sound.playGoal();
        showToast(`✨ ¡${item.name} desbloqueado y equipado!`);
        return;
      }

      if (!sessionUser) return;
      updateDB((draft) => {
        const u = draft.users[sessionUser];
        if (!u) return;

        if (category === 'board') {
          const bId = itemId as BoardThemeId;
          if (u.unlockedBoards.includes(bId)) return;
          u.unlockedBoards.push(bId);
          u.equippedBoard = bId;
        } else if (category === 'piece') {
          const pId = itemId as PieceStyleId;
          if (u.unlockedPieces.includes(pId)) return;
          u.unlockedPieces.push(pId);
          u.equippedPiece = pId;
        } else {
          const dId = itemId as DiceStyleId;
          if (u.unlockedDice.includes(dId)) return;
          u.unlockedDice.push(dId);
          u.equippedDice = dId;
        }

        if (currency === 'coins') {
          u.coins -= item.coinPrice;
          addMovement(u, {
            kind: 'tienda',
            title: `Compra: ${item.name}`,
            detail: `Canjeado con ${item.coinPrice} 🪙`,
            amount: 0,
            amount0: 0,
            status: 'paid',
            coinDelta: -item.coinPrice,
          });
        } else {
          u.balance -= item.cashPriceCents;
          addMovement(u, {
            kind: 'tienda',
            title: `Compra: ${item.name}`,
            detail: 'Tienda de personalización',
            amount: -item.cashPriceCents,
            amount0: 0,
            status: 'paid',
          });
          recordLocalHouseCommission({
            uid: sessionUser,
            playerId: u.playerId,
            username: effectiveUsername,
            entryType: 'shop',
            mode: `${category}:${item.id}`,
            playerCount: 1,
            stakeCents: item.cashPriceCents,
            potCents: item.cashPriceCents,
            prizeCents: 0,
            feeCents: item.cashPriceCents,
            feePct: 25,
            won: false,
          });
        }
      });

      sound.playGoal();
      showToast(`✨ ¡${item.name} desbloqueado y equipado!`);
    },
    [currentUser, isCloudMode, fbUser, effectiveUsername, sessionUser, updateDB, showToast]
  );

  const handleEquipItem = useCallback(
    (category: 'board' | 'piece' | 'dice', itemId: string) => {
      if (!currentUser) return;
      if (isCloudMode && fbUser) {
        const patch: Record<string, unknown> = {};
        if (category === 'board' && currentUser.unlockedBoards.includes(itemId as BoardThemeId)) {
          patch.equippedBoard = itemId as BoardThemeId;
        } else if (category === 'piece' && currentUser.unlockedPieces.includes(itemId as PieceStyleId)) {
          patch.equippedPiece = itemId as PieceStyleId;
        } else if (category === 'dice' && currentUser.unlockedDice.includes(itemId as DiceStyleId)) {
          patch.equippedDice = itemId as DiceStyleId;
        }
        if (Object.keys(patch).length > 0) {
          void updateCloudUserFields(fbUser.uid, currentUser.playerId, patch);
        }
      } else if (sessionUser) {
        updateDB((draft) => {
          const u = draft.users[sessionUser];
          if (!u) return;
          if (category === 'board' && u.unlockedBoards.includes(itemId as BoardThemeId)) {
            u.equippedBoard = itemId as BoardThemeId;
          } else if (category === 'piece' && u.unlockedPieces.includes(itemId as PieceStyleId)) {
            u.equippedPiece = itemId as PieceStyleId;
          } else if (category === 'dice' && u.unlockedDice.includes(itemId as DiceStyleId)) {
            u.equippedDice = itemId as DiceStyleId;
          }
        });
      }
      sound.playChatPop();
      showToast('✅ Diseño equipado para tu próxima partida.');
    },
    [currentUser, isCloudMode, fbUser, sessionUser, updateDB, showToast]
  );

  // KYC
  const handleVerifyKyc = () => {
    if (!currentUser || currentUser.kyc === 'verified') return;
    if (isCloudMode && fbUser) {
      void updateCloudUserFields(fbUser.uid, currentUser.playerId, { kyc: 'pending' });
      showToast('Estamos revisando tus datos…');
      window.setTimeout(() => {
        void updateCloudUserFields(fbUser.uid, currentUser.playerId, { kyc: 'verified' });
        showToast('✅ Identidad verificada.');
      }, APP_CFG.kycDelay);
      return;
    }
    if (!sessionUser) return;
    updateDB((draft) => {
      draft.users[sessionUser].kyc = 'pending';
    });
    showToast('Estamos revisando tus datos…');
    window.setTimeout(() => {
      updateDB((draft) => {
        if (draft.users[sessionUser]) draft.users[sessionUser].kyc = 'verified';
      });
      showToast('✅ Identidad verificada.');
    }, APP_CFG.kycDelay);
  };

  // Self-exclusion
  const handleExclude = (days: number) => {
    if (!currentUser) return;
    setConfirmDialog({
      title: `¿Pausar apuestas por ${days} ${days === 1 ? 'día' : 'días'}?`,
      body: 'Durante este tiempo podrás jugar gratis, pero no apostar saldo. No se puede acortar después.',
      confirmLabel: 'Confirmar pausa',
      onConfirm: () => {
        const until = Math.max(currentUser.excludedUntil, Date.now() + days * 86400000);
        if (isCloudMode && fbUser) {
          void updateCloudUserFields(fbUser.uid, currentUser.playerId, { excludedUntil: until });
        } else if (sessionUser) {
          updateDB((draft) => {
            const u = draft.users[sessionUser];
            u.excludedUntil = until;
          });
        }
        setConfirmDialog(null);
        showToast('Apuestas pausadas.');
      },
    });
  };

  const navItems: { id: AppScreen; label: string; shortLabel: string; icon: React.ReactNode }[] = [
    { id: 'home', label: 'Inicio', shortLabel: 'Inicio', icon: <Home className="h-5 w-5" /> },
    { id: 'play', label: 'Jugar', shortLabel: 'Jugar', icon: <Dices className="h-5 w-5" /> },
    { id: 'shop', label: 'Tienda', shortLabel: 'Tienda', icon: <Store className="h-5 w-5" /> },
    { id: 'friends', label: 'Amigos', shortLabel: 'Amigos', icon: <Users className="h-5 w-5" /> },
    { id: 'wallet', label: 'Billetera', shortLabel: 'Caja', icon: <Wallet className="h-5 w-5" /> },
    { id: 'movements', label: 'Movimientos', shortLabel: 'Movs.', icon: <ClipboardList className="h-5 w-5" /> },
    { id: 'rank', label: 'Ranking', shortLabel: 'Top', icon: <Trophy className="h-5 w-5" /> },
    { id: 'account', label: 'Cuenta', shortLabel: 'Cuenta', icon: <User className="h-5 w-5" /> },
  ];

  const rankedUsers = useMemo(() => {
    return Object.entries(directoryUsers).sort(
      (a, b) => b[1].wins - a[1].wins || a[1].played - b[1].played
    );
  }, [directoryUsers]);

  return (
    <div className="relative min-h-screen">
      {showSplash && <LoadingSplash onFinish={handleSplashFinish} />}
      <div className="garland-lights" />
      {SNOWFLAKES.map((f) => (
        <i
          key={f.id}
          aria-hidden="true"
          className="snowflake not-italic"
          style={
            {
              left: f.left,
              fontSize: f.size,
              animationDuration: f.duration,
              animationDelay: f.delay,
              '--dx': f.dx,
            } as React.CSSProperties
          }
        >
          {f.char}
        </i>
      ))}

      {/* AUTH VIEW (Google Sign-In Primary + Admin & Demo shortcuts) */}
      {!currentUser ? (
        <div className="relative z-10 mx-auto max-w-[420px] px-4 pb-12 pt-12">
          <div className="relative overflow-hidden rounded-[26px] border-2 border-[#ffd166]/80 bg-gradient-to-b from-[#172814]/95 via-[#072618]/95 to-[#2b0910]/95 p-7 text-center shadow-[0_20px_60px_rgba(0,0,0,0.65)] backdrop-blur-md">
            <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-[#ffd166]/20 blur-2xl" />
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-b from-[#ffe89e] via-[#ffd166] to-[#b8760b] text-[#2a1b00] shadow-lg">
              <Crown className="h-8 w-8" />
            </div>
            <div className="mt-3 flex items-center justify-center gap-2">
              <h1 className="bg-gradient-to-r from-[#fff3c4] via-[#ffd166] to-[#e59a18] bg-clip-text text-3xl font-black tracking-wide text-transparent">
                LUDO CASH
              </h1>
              <span className="rounded-md bg-gradient-to-r from-[#ffe89e] to-[#b8760b] px-1.5 py-0.5 text-[10px] font-black tracking-wider text-[#2a1b00]">
                GOLD
              </span>
            </div>
            <p className="mt-1.5 text-xs text-[#bfe0cd]">
              Clásico · Bajas 3/5m · 2–4 jugadores
            </p>

            <div className="mt-6 space-y-2.5">
              <button
                type="button"
                disabled={authBusy}
                onClick={handleGoogleSignIn}
                className="flex min-h-[50px] w-full items-center justify-center gap-2.5 rounded-2xl bg-white px-4 text-sm font-extrabold text-[#1f2937] shadow-[0_5px_0_#cbd5e1] transition active:translate-y-0.5 disabled:opacity-60 cursor-pointer"
              >
                <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                  />
                </svg>
                <span>{authBusy ? 'Conectando…' : 'Continuar con Google'}</span>
              </button>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleQuickDemo}
                  className="flex min-h-[42px] items-center justify-center rounded-xl border border-white/15 bg-white/10 text-xs font-bold text-[#bfe0cd] hover:bg-white/15 cursor-pointer"
                >
                  Demo local
                </button>
                <button
                  type="button"
                  onClick={() => setShowAdminConsole(true)}
                  className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-black/40 text-xs font-bold text-white hover:bg-black/60 cursor-pointer"
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-[#ffd166]" />
                  <span>Admin</span>
                </button>
              </div>
            </div>
            {authErr && <p className="mt-3 text-xs font-medium text-[#ff8a8a]">{authErr}</p>}
          </div>
        </div>
      ) : !activeMatch ? (
        /* APP SHELL */
        <div className="relative z-10 min-h-screen pb-20 pt-6 lg:pb-10 lg:pl-[248px]">
          {/* Desktop Sidebar */}
          <aside className="fixed bottom-4 left-4 top-6 z-20 hidden w-[216px] flex-col rounded-[24px] border-2 border-[#ffd166]/80 bg-[#041e13]/95 p-3.5 backdrop-blur-md lg:flex">
            <div className="mb-3 flex items-center gap-2.5 border-b border-white/15 px-1.5 pb-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-b from-[#ffe89e] to-[#b8760b] text-[#2a1b00] shadow">
                <Crown className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-display text-base font-black tracking-wide text-[#ffd166] leading-tight">
                    LUDO CASH
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopyId(currentUser.playerId)}
                  className="mt-0.5 inline-flex items-center gap-1 font-mono text-[11px] font-bold text-[#bfe0cd] hover:text-[#ffd166] cursor-pointer"
                >
                  <span>{currentUser.playerId}</span>
                  <Copy className="h-2.5 w-2.5" />
                </button>
              </div>
            </div>

            <nav className="space-y-1">
              {navItems.map((item) => {
                const active = screen === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setScreen(item.id)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-bold transition-colors cursor-pointer ${
                      active
                        ? 'bg-gradient-to-r from-[#ffe89e] to-[#d99b1e] text-[#2a1b00]'
                        : 'text-[#bfe0cd] hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    {item.icon}
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="mt-auto space-y-2 rounded-xl border border-[#ffd166]/30 bg-black/30 p-3 text-xs text-[#bfe0cd]">
              <div>
                Créditos
                <div className="mt-0.5 flex items-center gap-1.5 text-lg font-extrabold text-[#ffd166] tabular-nums">
                  <CreditIcon className="h-5 w-5" />
                  <span>{formatCredits(currentUser.balance)}</span>
                </div>
              </div>
              <div className="flex items-center justify-between border-t border-white/10 pt-2">
                <span>Monedas</span>
                <span className="font-extrabold text-[#ffd166] tabular-nums">
                  🪙 {currentUser.coins}
                </span>
              </div>
            </div>
          </aside>

          {/* Main Content Container */}
          <div className="mx-auto max-w-[1100px] px-4">
            {/* Mobile Top Header (crisp single-line badges, zero wrapping) */}
            <header className="mb-3 flex items-center justify-between gap-2 lg:hidden">
              <div className="flex min-w-0 items-center gap-2">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-b from-[#ffe89e] to-[#b8760b] text-[#2a1b00] shadow">
                  <Crown className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-1 font-display text-sm font-black tracking-wide text-[#ffd166] leading-none">
                    <span className="truncate">LUDO CASH</span>
                    <span className="shrink-0 rounded bg-[#ffd166] px-1 py-0.5 text-[7px] font-black text-[#2a1b00]">
                      GOLD
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyId(currentUser.playerId)}
                    className="mt-0.5 inline-flex items-center gap-1 whitespace-nowrap font-mono text-[10px] font-bold text-[#bfe0cd] cursor-pointer"
                  >
                    <span>{currentUser.playerId}</span>
                    <Copy className="h-2.5 w-2.5 shrink-0" />
                  </button>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setScreen('shop')}
                  className="whitespace-nowrap rounded-full border border-[#ffd166]/60 bg-[#0b3b27] px-2.5 py-1 text-[11px] font-extrabold text-[#ffd166] tabular-nums cursor-pointer"
                >
                  🪙 {currentUser.coins}
                </button>
                <button
                  type="button"
                  onClick={() => setScreen('wallet')}
                  className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-[#ffd166] px-2.5 py-1 text-[11px] font-extrabold text-[#3a2600] tabular-nums cursor-pointer"
                >
                  <CreditIcon className="h-3.5 w-3.5" />
                  <span>{formatCredits(currentUser.balance)}</span>
                </button>
              </div>
            </header>

            {/* HOME (Game-First Arcade Hub) */}
            {screen === 'home' && (
              <div className="mx-auto max-w-[680px] space-y-5 py-1">
                {/* Clean Unboxed Player Strip + Emblem */}
                <div className="flex flex-col items-center text-center">
                  <div className="flex items-center gap-2.5 text-xs font-bold text-[#d7f0e2]">
                    <span className="truncate max-w-[160px] text-white">{effectiveUsername}</span>
                    <span aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={() => handleCopyId(currentUser.playerId)}
                      className="inline-flex items-center gap-1 font-mono font-bold text-[#ffd166] hover:underline cursor-pointer"
                    >
                      <span>{currentUser.playerId}</span>
                      <Copy className="h-3 w-3" />
                    </button>
                    <span aria-hidden="true">·</span>
                    <span className="font-extrabold text-[#ffd166] tabular-nums">
                      🏆 {currentUser.wins}
                    </span>
                  </div>

                  {/* Iconic Game Emblem */}
                  <div className="mt-3 flex flex-col items-center">
                    <div className="relative flex h-16 w-16 items-center justify-center rounded-[22px] bg-gradient-to-b from-[#ffe89e] via-[#ffd166] to-[#b8760b] text-[#2a1b00] shadow-[0_6px_0_#7a4c04,0_14px_30px_rgba(0,0,0,0.45)]">
                      <Crown className="h-9 w-9 drop-shadow-sm" />
                    </div>
                    <div className="mt-2 font-display text-2xl font-black tracking-wide text-[#ffd166] drop-shadow-[0_3px_8px_rgba(0,0,0,0.65)] sm:text-3xl">
                      LUDO CASH
                    </div>
                    <div className="mt-1 flex items-center gap-3 text-sm font-extrabold tabular-nums">
                      <span className="inline-flex items-center gap-1.5 text-[#fff7e0]">
                        <CreditIcon className="h-4 w-4" />
                        <span>{formatCreditsLabel(currentUser.balance)}</span>
                      </span>
                      <span className="text-[#ffd166]/60">·</span>
                      <span className="text-[#ffd166]">🪙 {currentUser.coins}</span>
                    </div>
                  </div>
                </div>

                {/* Big Glossy 3D Arcade Mode Tiles */}
                <div className="grid grid-cols-2 gap-3.5">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedPlayMode('classic');
                      setScreen('play');
                    }}
                    className="group relative flex flex-col items-center justify-center gap-2 overflow-hidden rounded-[28px] border-t border-white/40 bg-gradient-to-b from-[#34d399] via-[#16a34a] to-[#15803d] px-4 py-6 text-white shadow-[0_8px_0_#0b4a22,0_16px_32px_rgba(0,0,0,0.45)] transition-transform active:translate-y-1 cursor-pointer"
                  >
                    {/* Mini 4-color Ludo Emblem */}
                    <div className="grid h-14 w-14 grid-cols-2 gap-1 rounded-2xl border-2 border-white/80 bg-white/95 p-1.5 shadow-md transition-transform group-hover:scale-105">
                      <span className="rounded-md bg-[#009E49]" />
                      <span className="rounded-md bg-[#F59E0B]" />
                      <span className="rounded-md bg-[#DC0B2B]" />
                      <span className="rounded-md bg-[#0B5FFF]" />
                    </div>
                    <span className="text-lg font-black tracking-tight drop-shadow sm:text-xl">
                      Clásico
                    </span>
                    <span className="text-[11px] font-extrabold text-white/90">4 ★</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedPlayMode('timed_3');
                      setScreen('play');
                    }}
                    className="group relative flex flex-col items-center justify-center gap-2 overflow-hidden rounded-[28px] border-t border-white/40 bg-gradient-to-b from-[#fb923c] via-[#f97316] to-[#dc2626] px-4 py-6 text-white shadow-[0_8px_0_#7f1d1d,0_16px_32px_rgba(0,0,0,0.45)] transition-transform active:translate-y-1 cursor-pointer"
                  >
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-white/80 bg-black/25 shadow-md transition-transform group-hover:scale-105">
                      <Skull className="h-8 w-8 text-[#fef08a] drop-shadow" />
                    </div>
                    <span className="text-lg font-black tracking-tight drop-shadow sm:text-xl">
                      Matar
                    </span>
                    <span className="text-[11px] font-extrabold text-white/90">3m · 5m</span>
                  </button>
                </div>

                {/* Compact Game Dock (Icon-first, zero box clutter) */}
                <div className="grid grid-cols-5 gap-2">
                  <button
                    type="button"
                    onClick={() => setScreen('shop')}
                    className="flex flex-col items-center justify-center gap-1 rounded-2xl bg-gradient-to-b from-[#38bdf8] to-[#0284c7] py-2.5 text-[11px] font-extrabold text-white shadow-[0_4px_0_#075985] active:translate-y-0.5 cursor-pointer"
                  >
                    <Store className="h-5 w-5" />
                    <span>Tienda</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setScreen('friends')}
                    className="flex flex-col items-center justify-center gap-1 rounded-2xl bg-gradient-to-b from-[#a78bfa] to-[#6d28d9] py-2.5 text-[11px] font-extrabold text-white shadow-[0_4px_0_#4c1d95] active:translate-y-0.5 cursor-pointer"
                  >
                    <Users className="h-5 w-5" />
                    <span>Amigos</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setScreen('wallet')}
                    className="flex flex-col items-center justify-center gap-1 rounded-2xl bg-gradient-to-b from-[#ffe89e] to-[#d99b1e] py-2.5 text-[11px] font-extrabold text-[#2a1b00] shadow-[0_4px_0_#8a5a05] active:translate-y-0.5 cursor-pointer"
                  >
                    <Wallet className="h-5 w-5" />
                    <span>Caja</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setScreen('rank')}
                    className="flex flex-col items-center justify-center gap-1 rounded-2xl bg-gradient-to-b from-[#f43f5e] to-[#be123c] py-2.5 text-[11px] font-extrabold text-white shadow-[0_4px_0_#881337] active:translate-y-0.5 cursor-pointer"
                  >
                    <Trophy className="h-5 w-5" />
                    <span>Top</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowHomeMore((v) => !v)}
                    aria-label="Más opciones"
                    className={`flex flex-col items-center justify-center gap-1 rounded-2xl py-2.5 text-[11px] font-extrabold shadow-[0_4px_0_rgba(0,0,0,0.45)] active:translate-y-0.5 cursor-pointer ${
                      showHomeMore
                        ? 'bg-[#ffd166] text-[#2a1b00]'
                        : 'bg-white/15 text-white hover:bg-white/20'
                    }`}
                  >
                    <MoreHorizontal className="h-5 w-5" />
                    <span>Más</span>
                  </button>
                </div>

                {/* Secondary Buttons revealed on tapping "Más" */}
                {showHomeMore && (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setScreen('movements')}
                      className="flex items-center justify-center gap-1.5 rounded-2xl bg-black/35 py-2.5 text-xs font-bold text-[#bfe0cd] hover:bg-black/45 cursor-pointer"
                    >
                      <ClipboardList className="h-4 w-4 text-[#ffd166]" />
                      <span>Movimientos</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowNotebook(true)}
                      className="flex items-center justify-center gap-1.5 rounded-2xl bg-black/35 py-2.5 text-xs font-bold text-[#ffd166] hover:bg-black/45 cursor-pointer"
                    >
                      <BookOpen className="h-4 w-4" />
                      <span>Guía</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* PLAY LOBBY */}
            {screen === 'play' && (
              <PlayLobby
                user={currentUser}
                allUsers={directoryUsers}
                preselectedInvites={preselectedInvites}
                initialGameMode={selectedPlayMode}
                onGoFriends={() => setScreen('friends')}
                onStartMatch={handleStartMatch}
              />
            )}

            {/* SHOP */}
            {screen === 'shop' && (
              <ShopScreen
                user={currentUser}
                onBuyItem={handleBuyItem}
                onEquipItem={handleEquipItem}
              />
            )}

            {/* FRIENDS */}
            {screen === 'friends' && (
              <FriendsScreen
                username={effectiveUsername}
                user={currentUser}
                allUsers={directoryUsers}
                onAddFriend={handleAddFriend}
                onRemoveFriend={handleRemoveFriend}
                onInviteFriend={handleInviteFriend}
                onCopyId={handleCopyId}
              />
            )}

            {/* WALLET (Promoter-assisted Yape Recargar / Retirar) */}
            {screen === 'wallet' && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2 rounded-2xl border border-white/15 bg-black/30 p-1">
                  <button
                    type="button"
                    onClick={() => setWalletTab('deposit')}
                    className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-extrabold transition-all cursor-pointer ${
                      walletTab === 'deposit'
                        ? 'bg-gradient-to-b from-[#e0263f] to-[#c8102e] text-white shadow'
                        : 'text-[#bfe0cd] hover:text-white'
                    }`}
                  >
                    <span>➕</span>
                    <span>Recargar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setWalletTab('withdraw')}
                    className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-extrabold transition-all cursor-pointer ${
                      walletTab === 'withdraw'
                        ? 'bg-gradient-to-b from-[#1d7a4a] to-[#0f5132] text-white shadow'
                        : 'text-[#bfe0cd] hover:text-white'
                    }`}
                  >
                    <span>➖</span>
                    <span>Retirar</span>
                  </button>
                </div>

                {walletTab === 'deposit' ? (
                  <div className="space-y-3 rounded-[20px] border border-white/15 bg-white/[0.08] p-4 backdrop-blur-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#ffd166]">
                        Recarga de Créditos vía Yape
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopyId(currentUser.playerId)}
                        className="inline-flex items-center gap-1 rounded-full bg-black/35 px-2.5 py-0.5 font-mono text-[11px] font-bold text-white cursor-pointer"
                      >
                        <span>{currentUser.playerId}</span>
                        <Copy className="h-3 w-3 text-[#ffd166]" />
                      </button>
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
                      <div className="rounded-xl bg-black/25 p-2">
                        <div className="text-base">📱</div>
                        <div className="mt-0.5 font-bold text-white">1. Yapea</div>
                      </div>
                      <div className="rounded-xl bg-black/25 p-2">
                        <div className="text-base">📸</div>
                        <div className="mt-0.5 font-bold text-white">2. Captura + ID</div>
                      </div>
                      <div className="rounded-xl bg-black/25 p-2">
                        <div className="mx-auto flex h-6 items-center justify-center">
                          <CreditIcon className="h-5 w-5" />
                        </div>
                        <div className="mt-0.5 font-bold text-white">3. Créditos</div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between rounded-xl border border-[#ffd166]/40 bg-black/30 px-3 py-2.5 text-xs">
                      <div>
                        <div className="text-[10px] text-[#bfe0cd]">
                          Yape ({promoterConfig.yapeHolder})
                        </div>
                        <div className="font-mono text-sm font-extrabold text-[#ffd166]">
                          {promoterConfig.yapeNumber}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopyText('Yape', promoterConfig.yapeNumber)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#ffd166] px-2.5 py-1.5 text-[11px] font-extrabold text-[#2a1b00] cursor-pointer"
                      >
                        <Copy className="h-3 w-3" />
                        <span>Copiar</span>
                      </button>
                    </div>

                    <a
                      href={`https://wa.me/${promoterConfig.promoterPhone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
                        `Hola ${promoterConfig.promoterName}, soy ${effectiveUsername} (ID: ${currentUser.playerId}). Te envío la captura de mi Yape para recargar Créditos en LUDO CASH.`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl bg-[#25D366] text-xs font-extrabold text-[#052912] shadow-[0_4px_0_#15803d] active:translate-y-0.5"
                    >
                      <span>Enviar captura por WhatsApp</span>
                      <ExternalLink className="h-4 w-4" />
                    </a>

                    <button
                      type="button"
                      onClick={() => {
                        setPromoterChatMode('recarga');
                        setPromoterChatOpen(true);
                      }}
                      className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 text-xs font-bold text-white hover:bg-white/15 cursor-pointer"
                    >
                      <MessageCircle className="h-4 w-4 text-[#ffd166]" />
                      <span>Ver burbuja del Promotor ({promoterConfig.promoterPhone})</span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3 rounded-[20px] border border-white/15 bg-white/[0.08] p-4 backdrop-blur-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-[#bfe0cd]">Créditos disponibles</span>
                      <span className="inline-flex items-center gap-1.5 text-lg font-extrabold text-[#ffd166] tabular-nums">
                        <CreditIcon className="h-5 w-5" />
                        <span>{formatCreditsLabel(currentUser.balance)}</span>
                      </span>
                    </div>
                    <p className="text-[11px] leading-relaxed text-[#bfe0cd]">
                      Solicita tu retiro por WhatsApp indicando tu ID (<b className="text-white">{currentUser.playerId}</b>) y el Yape destino (1 Crédito = S/ 1.00). El promotor descontará los Créditos y enviará tu Yape.
                    </p>
                    <a
                      href={`https://wa.me/${promoterConfig.promoterPhone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
                        `Hola ${promoterConfig.promoterName}, soy ${effectiveUsername} (ID: ${currentUser.playerId}). Quiero retirar mis Créditos (${formatCreditsLabel(
                          currentUser.balance
                        )}) a mi Yape.`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl bg-[#25D366] text-xs font-extrabold text-[#052912] shadow-[0_4px_0_#15803d] active:translate-y-0.5"
                    >
                      <span>Solicitar retiro por WhatsApp</span>
                      <ExternalLink className="h-4 w-4" />
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        setPromoterChatMode('retiro');
                        setPromoterChatOpen(true);
                      }}
                      className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 text-xs font-bold text-white hover:bg-white/15 cursor-pointer"
                    >
                      <MessageCircle className="h-4 w-4 text-[#ffd166]" />
                      <span>Ver contacto del Promotor</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* MOVEMENTS */}
            {screen === 'movements' && (
              <div className="space-y-4">
                <h2 className="text-2xl font-bold text-white">Mis movimientos</h2>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-2xl border border-white/15 bg-white/[0.08] p-3.5">
                    <div className="text-xs text-[#bfe0cd]">Ganado</div>
                    <div className="mt-1 flex items-center gap-1.5 text-xl font-extrabold text-[#5ee69a] tabular-nums">
                      <CreditIcon className="h-4 w-4" />
                      <span>
                        {formatCreditsLabel(
                          currentUser.movs
                            .filter((m) => m.result === 'ganada')
                            .reduce((s, m) => s + Math.max(0, m.amount), 0)
                        )}
                      </span>
                    </div>
                  </div>
                  <div className="rounded-2xl border border-white/15 bg-white/[0.08] p-3.5">
                    <div className="text-xs text-[#bfe0cd]">Perdido</div>
                    <div className="mt-1 flex items-center gap-1.5 text-xl font-extrabold text-[#ff8a8a] tabular-nums">
                      <CreditIcon className="h-4 w-4" />
                      <span>
                        {formatCreditsLabel(
                          currentUser.movs
                            .filter((m) => m.result === 'perdida')
                            .reduce((s, m) => s + Math.abs(m.amount), 0)
                        )}
                      </span>
                    </div>
                  </div>
                  <div className="rounded-2xl border border-white/15 bg-white/[0.08] p-3.5">
                    <div className="text-xs text-[#bfe0cd]">Recargado</div>
                    <div className="mt-1 flex items-center gap-1.5 text-xl font-extrabold text-white tabular-nums">
                      <CreditIcon className="h-4 w-4" />
                      <span>
                        {formatCreditsLabel(
                          currentUser.movs
                            .filter((m) => m.kind === 'recarga' && m.status === 'paid')
                            .reduce((s, m) => s + m.amount, 0)
                        )}
                      </span>
                    </div>
                  </div>
                  <div className="rounded-2xl border border-white/15 bg-white/[0.08] p-3.5">
                    <div className="text-xs text-[#bfe0cd]">Retirado</div>
                    <div className="mt-1 flex items-center gap-1.5 text-xl font-extrabold text-white tabular-nums">
                      <CreditIcon className="h-4 w-4" />
                      <span>
                        {formatCreditsLabel(
                          currentUser.movs
                            .filter((m) => m.kind === 'retiro' && m.status === 'paid')
                            .reduce((s, m) => s + Math.abs(m.amount), 0)
                        )}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      { id: 'all', label: 'Todo' },
                      { id: 'partida', label: 'Partidas' },
                      { id: 'tienda', label: 'Tienda' },
                      { id: 'recarga', label: 'Recargas' },
                      { id: 'retiro', label: 'Retiros' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setMovFilter(f.id)}
                      className={`rounded-full border px-4 py-1.5 text-sm font-bold cursor-pointer ${
                        movFilter === f.id
                          ? 'border-[#ffd166] bg-[#ffd166] text-[#3a2600]'
                          : 'border-white/15 bg-white/10 text-white'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="divide-y divide-white/10 rounded-[20px] border border-white/15 bg-white/[0.08] px-4 backdrop-blur-sm">
                  {currentUser.movs.filter((m) => movFilter === 'all' || m.kind === movFilter)
                    .length === 0 ? (
                    <div className="py-10 text-center text-sm text-[#bfe0cd]">
                      Todavía no tienes movimientos en esta categoría. 🎲
                    </div>
                  ) : (
                    currentUser.movs
                      .filter((m) => movFilter === 'all' || m.kind === movFilter)
                      .map((m) => {
                        const icon =
                          m.kind === 'partida'
                            ? m.result === 'ganada'
                              ? '🏆'
                              : '🎲'
                            : m.kind === 'tienda'
                              ? '🛍️'
                              : m.kind === 'recarga'
                                ? '💎'
                                : '🎁';
                        const amtText =
                          m.kind === 'recarga' && m.status !== 'paid'
                            ? '—'
                            : m.amount === 0
                              ? '—'
                              : `${m.amount > 0 ? '+ ' : '− '}${formatCreditsLabel(Math.abs(m.amount))}`;
                        return (
                          <div key={m.id} className="flex items-center gap-3 py-3.5">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-lg">
                              {icon}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="truncate font-bold text-white">{m.title}</div>
                              <div className="truncate text-xs text-[#bfe0cd]">
                                {m.detail} · {formatDateShort(m.date)}
                                {m.status === 'pending' && ' · Esperando'}
                                {m.status === 'requested' && ' · En revisión'}
                                {m.status === 'approved' && ' · Aprobado'}
                              </div>
                            </div>
                            <div className="text-right">
                              <span
                                className={`block text-sm font-extrabold tabular-nums ${
                                  m.amount > 0
                                    ? 'text-[#5ee69a]'
                                    : m.amount < 0
                                      ? 'text-[#ff8a8a]'
                                      : 'text-[#bfe0cd]'
                                }`}
                              >
                                {amtText}
                              </span>
                              {typeof m.coinDelta === 'number' && m.coinDelta !== 0 ? (
                                <span
                                  className={`text-[11px] font-bold tabular-nums ${
                                    m.coinDelta > 0 ? 'text-[#ffd166]' : 'text-[#ff8a8a]'
                                  }`}
                                >
                                  {m.coinDelta > 0 ? `+${m.coinDelta}` : m.coinDelta} 🪙
                                </span>
                              ) : m.coinsEarned && m.coinsEarned > 0 ? (
                                <span className="text-[11px] font-bold text-[#ffd166] tabular-nums">
                                  +{m.coinsEarned} 🪙
                                </span>
                              ) : null}
                            </div>
                          </div>
                        );
                      })
                  )}
                </div>
              </div>
            )}

            {/* RANKING */}
            {screen === 'rank' && (
              <div className="space-y-4">
                <h2 className="text-2xl font-bold text-white">🏆 Ranking</h2>
                <div className="divide-y divide-white/10 rounded-[20px] border border-white/15 bg-white/[0.08] px-4 backdrop-blur-sm">
                  {rankedUsers.map(([name, acc], idx) => (
                    <div key={name} className="flex items-center gap-3 py-3.5">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-lg">
                        {['🥇', '🥈', '🥉'][idx] || idx + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-bold text-white">
                          {name}
                          {name === sessionUser ? ' (tú)' : ''}
                        </div>
                        <div className="text-xs text-[#bfe0cd] tabular-nums">
                          {acc.playerId} · {acc.played} jugadas
                        </div>
                      </div>
                      <span className="font-extrabold text-[#ffd166] tabular-nums">
                        {acc.wins}🏆
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ACCOUNT */}
            {screen === 'account' && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                  <div className="rounded-[20px] border border-white/15 bg-white/[0.08] p-4 backdrop-blur-sm">
                    <h3 className="flex items-center gap-1.5 text-sm font-bold text-white">
                      <User className="h-4 w-4 text-[#ffd166]" />
                      <span>Mi cuenta</span>
                    </h3>
                    <div className="mt-2 divide-y divide-white/10 text-xs">
                      <div className="flex items-center justify-between py-2">
                        <span className="text-[#bfe0cd]">Usuario</span>
                        <b className="text-white">{sessionUser}</b>
                      </div>
                      <div className="flex items-center justify-between py-2">
                        <span className="text-[#bfe0cd]">ID</span>
                        <button
                          type="button"
                          onClick={() => handleCopyId(currentUser.playerId)}
                          className="inline-flex items-center gap-1 font-mono font-extrabold text-[#ffd166] cursor-pointer"
                        >
                          <span>{currentUser.playerId}</span>
                          <Copy className="h-3 w-3" />
                        </button>
                      </div>
                      <div className="flex items-center justify-between py-2">
                        <span className="text-[#bfe0cd]">Identidad</span>
                        <span
                          className={`font-bold ${
                            currentUser.kyc === 'verified'
                              ? 'text-[#5ee69a]'
                              : currentUser.kyc === 'pending'
                                ? 'text-[#ffd166]'
                                : 'text-[#bfe0cd]'
                          }`}
                        >
                          {currentUser.kyc === 'verified'
                            ? 'Verificada'
                            : currentUser.kyc === 'pending'
                              ? 'En revisión'
                              : 'Sin verificar'}
                        </span>
                      </div>
                    </div>
                    {currentUser.kyc === 'none' && (
                      <button
                        type="button"
                        onClick={handleVerifyKyc}
                        className="mt-3 flex min-h-[42px] w-full items-center justify-center rounded-xl bg-gradient-to-b from-[#ffe08a] to-[#d99b1e] text-xs font-extrabold text-[#3a2600] shadow-[0_3px_0_#9a6b10] cursor-pointer"
                      >
                        Verificar identidad
                      </button>
                    )}
                  </div>

                  <div className="space-y-3">
                    <div className="rounded-[20px] border border-white/15 bg-white/[0.08] p-4 backdrop-blur-sm">
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-xs">
                          <div className="font-bold text-white">Pausar apuestas</div>
                          <div className="text-[11px] text-[#bfe0cd]">
                            {currentUser.excludedUntil > Date.now()
                              ? `Hasta ${new Date(currentUser.excludedUntil).toLocaleDateString('es-PE')}`
                              : 'Límite recarga: 1,000 Cr/día'}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setShowPauseMenu((v) => !v)}
                          className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-bold text-[#ffd166] hover:bg-white/20 cursor-pointer"
                        >
                          <PauseCircle className="h-3.5 w-3.5" />
                          <span>{showPauseMenu ? 'Ocultar' : 'Pausar'}</span>
                        </button>
                      </div>
                      {showPauseMenu && (
                        <div className="mt-3 grid grid-cols-3 gap-2">
                          {[1, 7, 30].map((d) => (
                            <button
                              key={d}
                              type="button"
                              onClick={() => handleExclude(d)}
                              className="rounded-xl border border-white/15 bg-white/10 py-1.5 text-xs font-bold text-white hover:bg-white/20 cursor-pointer"
                            >
                              {d}d
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowAdminConsole(true)}
                      className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl border border-white/20 bg-black/45 text-xs font-bold text-[#ffd166] hover:bg-black/65 cursor-pointer"
                    >
                      <ShieldCheck className="h-4 w-4" />
                      <span>Panel Admin (Promotor)</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex min-h-[44px] w-full items-center justify-center rounded-2xl border border-white/20 bg-white/10 text-xs font-bold text-white hover:bg-white/15 cursor-pointer"
                    >
                      Cerrar sesión
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Mobile Bottom Navigation (Compact <= 60px) */}
          <nav className="fixed bottom-0 left-0 right-0 z-20 flex h-14 items-center justify-around border-t border-[#ffd166]/60 bg-[#041e13]/95 backdrop-blur-md lg:hidden">
            {navItems
              .filter((item) => item.id !== 'rank' && item.id !== 'movements')
              .map((item) => {
                const active = screen === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setScreen(item.id)}
                    className={`flex flex-1 flex-col items-center justify-center gap-0.5 text-[10px] font-semibold cursor-pointer ${
                      active ? 'text-[#ffd166]' : 'text-[#bfe0cd]'
                    }`}
                  >
                    {item.icon}
                    <span>{item.shortLabel}</span>
                  </button>
                );
              })}
          </nav>
        </div>
      ) : null}

      {/* ACTIVE GAME OVERLAY */}
      {currentUser && activeMatch && (
        <GameView
          key={activeMatch.matchId}
          playerName={sessionUser || 'Tú'}
          hostPlayerId={currentUser.playerId}
          playerCount={activeMatch.playerCount}
          opponentMode={activeMatch.opponentMode}
          gameMode={activeMatch.gameMode}
          betKind={activeMatch.betKind}
          stakeAmount={activeMatch.stakeAmount}
          houseFeePct={promoterConfig.houseFeePct ?? APP_CFG.houseFeePct}
          invitedFriends={activeMatch.invitedFriends}
          boardTheme={currentUser.equippedBoard}
          pieceStyle={currentUser.equippedPiece}
          diceStyle={currentUser.equippedDice}
          onFinishGame={handleFinishGame}
          onPlayAgain={() => {
            setActiveMatch(null);
            setScreen('play');
          }}
          onGoHome={() => {
            setActiveMatch(null);
            setScreen('home');
          }}
        />
      )}

      {/* Toast */}
      {toastMsg && (
        <div className="fixed bottom-20 left-1/2 z-[60] max-w-[90vw] -translate-x-1/2 rounded-2xl border-2 border-[#ffd166] bg-[#0b2e1f] px-4 py-2.5 text-sm font-semibold text-white shadow-2xl">
          {toastMsg}
        </div>
      )}

      {/* Info Dialog */}
      {infoDialog && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-[400px] rounded-[24px] border-2 border-[#ffd166] bg-gradient-to-b from-[#14603c] to-[#0a3a25] p-6 text-center shadow-2xl">
            <h2 className="text-2xl font-bold text-white">{infoDialog.title}</h2>
            <p className="mt-2 text-sm text-[#e4f7ea]">{infoDialog.body}</p>
            <button
              type="button"
              onClick={() => setInfoDialog(null)}
              className="mt-5 flex min-h-[46px] w-full items-center justify-center rounded-2xl bg-gradient-to-b from-[#e0263f] to-[#c8102e] font-bold text-white shadow-[0_4px_0_#8e0c20] cursor-pointer"
            >
              Entendido
            </button>
          </div>
        </div>
      )}

      {/* Confirm Dialog */}
      {confirmDialog && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
          <div className="w-full max-w-[400px] rounded-[24px] border-2 border-[#ffd166] bg-gradient-to-b from-[#14603c] to-[#0a3a25] p-6 text-center shadow-2xl">
            <h2 className="text-xl font-bold text-white">{confirmDialog.title}</h2>
            <p className="mt-2 text-sm text-[#e4f7ea]">{confirmDialog.body}</p>
            <div className="mt-5 space-y-2.5">
              <button
                type="button"
                onClick={confirmDialog.onConfirm}
                className="flex min-h-[46px] w-full items-center justify-center rounded-2xl bg-gradient-to-b from-[#e0263f] to-[#c8102e] font-bold text-white shadow-[0_4px_0_#8e0c20] cursor-pointer"
              >
                {confirmDialog.confirmLabel}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDialog(null)}
                className="flex min-h-[44px] w-full items-center justify-center rounded-2xl border border-white/20 bg-white/10 font-bold text-white hover:bg-white/15 cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Cuadernito de Novedades Modal */}
      {showNotebook && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-[440px] overflow-hidden rounded-[24px] border-2 border-[#d99b1e] bg-[#fff9eb] text-[#2d1e0f] shadow-2xl">
            {/* Spiral binding header */}
            <div className="flex items-center justify-between border-b-2 border-[#e8d5a7] bg-gradient-to-r from-[#8e0c20] to-[#0f5132] px-5 py-3.5 text-white">
              <div className="flex items-center gap-2">
                <BookOpen className="h-5 w-5 text-[#ffd166]" />
                <h2 className="font-display text-lg font-bold">Cuadernito de novedades</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowNotebook(false)}
                aria-label="Cerrar cuadernito"
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15 text-white hover:bg-white/25 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[65vh] divide-y divide-[#e8d5a7] overflow-y-auto px-5 py-2 text-sm">
              <div className="flex items-start gap-3 py-2.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#c8102e] text-xs font-extrabold text-white">
                  1
                </span>
                <div>
                  <b className="text-[#1f1409]">Clásico y Bajas 3m / 5m</b>
                  <p className="text-xs text-[#5c4328]">
                    Gana llegando con 4 fichas o logrando más 💀 antes que acabe el reloj.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 py-2.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0f5132] text-xs font-extrabold text-white">
                  2
                </span>
                <div>
                  <b className="text-[#1f1409]">ID de jugador y Amigos</b>
                  <p className="text-xs text-[#5c4328]">
                    Comparte tu ID, agrega amistades e invítalas a mesas de 2 a 4 jugadores.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 py-2.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#d97706] text-xs font-extrabold text-white">
                  3
                </span>
                <div>
                  <b className="text-[#1f1409]">Apuestas con Monedas o Créditos</b>
                  <p className="text-xs text-[#5c4328]">
                    Juega gratis, apuesta monedas del juego o Créditos.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 py-2.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#7c3aed] text-xs font-extrabold text-white">
                  4
                </span>
                <div>
                  <b className="text-[#1f1409]">Tienda de Festividades</b>
                  <p className="text-xs text-[#5c4328]">
                    18 tableros, 14 fichas y 18 dados 3D desbloqueables.
                  </p>
                </div>
              </div>
            </div>

            <div className="border-t border-[#e8d5a7] bg-[#fdf3dc] px-5 py-3">
              <button
                type="button"
                onClick={() => setShowNotebook(false)}
                className="flex min-h-[42px] w-full items-center justify-center rounded-xl bg-gradient-to-b from-[#1d7a4a] to-[#0f5132] font-bold text-white shadow-[0_4px_0_#0a3a23] active:translate-y-0.5 cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Promoter Chat Bubble (Recargas / Retiros por WhatsApp) */}
      {currentUser && !activeMatch && !showAdminConsole && (
        <PromoterChatBubble
          open={promoterChatOpen}
          onToggle={setPromoterChatOpen}
          playerId={currentUser.playerId}
          username={effectiveUsername}
          balanceCents={currentUser.balance}
          promoter={promoterConfig}
          initialMode={promoterChatMode}
          onCopyText={handleCopyText}
        />
      )}

      {/* iOS-Style Admin Console (Black / White / Cream RGBA) */}
      {showAdminConsole && (
        <AdminConsole
          firebaseEmail={fbUser?.email || null}
          firebaseVerified={Boolean(fbUser?.emailVerified)}
          onGoogleAdminSignIn={handleGoogleSignIn}
          promoterConfig={promoterConfig}
          onPromoterConfigSaved={setPromoterConfig}
          localDB={db}
          onUpdateLocalDB={updateDB}
          onExit={() => setShowAdminConsole(false)}
          initialUnlocked={isGoogleAdmin}
        />
      )}
    </div>
  );
}
