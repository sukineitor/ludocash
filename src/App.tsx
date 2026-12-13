import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  ClipboardList,
  Copy,
  Crown,
  Dices,
  Home,
  MoreHorizontal,
  PauseCircle,
  Store,
  Trophy,
  User,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { FriendsScreen } from './components/FriendsScreen';
import { GameView } from './components/GameView';
import { LoadingSplash } from './components/LoadingSplash';
import { PlayLobby } from './components/PlayLobby';
import { ShopScreen } from './components/ShopScreen';
import {
  AppScreen,
  BetKind,
  BoardThemeId,
  DiceStyleId,
  FriendInviteTarget,
  GameMode,
  MovementKind,
  PieceStyleId,
  PlayerCount,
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
  formatDateShort,
  formatMoney,
  generatePlayerId,
  getDailyDeposited,
  hydrateUserAccount,
  loadDB,
  loadSession,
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

  const handleSplashFinish = useCallback(() => {
    setShowSplash(false);
  }, []);

  // Auth form state
  const [authUser, setAuthUser] = useState('');
  const [authPass, setAuthPass] = useState('');
  const [authErr, setAuthErr] = useState('');

  // Wallet state
  const [depAmount, setDepAmount] = useState('20');
  const [depMethod, setDepMethod] = useState<'yape' | 'tarjeta' | 'transfer'>('yape');
  const [depErr, setDepErr] = useState('');
  const [depBusy, setDepBusy] = useState(false);

  const [wdMethod, setWdMethod] = useState<'yape' | 'transferencia'>('yape');
  const [wdDest, setWdDest] = useState('');
  const [wdAmount, setWdAmount] = useState('20');
  const [wdErr, setWdErr] = useState('');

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
  const [activeMatch, setActiveMatch] = useState<ActiveMatch | null>(null);
  const [preselectedInvites, setPreselectedInvites] = useState<FriendInviteTarget[]>([]);

  const currentUser: UserAccount | null = useMemo(() => {
    if (!sessionUser) return null;
    return db.users[sessionUser] ?? null;
  }, [db, sessionUser]);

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
    if (sessionUser && !db.users[sessionUser]) {
      setSessionUser(null);
      saveSession(null);
    }
  }, [sessionUser, db.users]);

  // Auth actions
  const handleRegister = async () => {
    const name = authUser.trim();
    if (!/^[a-zA-Z0-9_]{3,20}$/.test(name)) {
      setAuthErr('Usuario: 3–20 letras, números o _');
      return;
    }
    if (authPass.length < 8) {
      setAuthErr('Mínimo 8 caracteres');
      return;
    }
    if (db.users[name]) {
      setAuthErr('Usuario ya registrado');
      return;
    }
    const hash = await sha256(authPass);
    updateDB((draft) => {
      draft.users[name] = hydrateUserAccount(
        {
          playerId: generatePlayerId(name),
          hash,
          balance: 0,
          coins: 150,
          created: Date.now(),
        },
        name
      );
    });
    setAuthErr('¡Listo! +150 🪙 de bienvenida. Pulsa Entrar.');
  };

  const handleLogin = async () => {
    const name = authUser.trim();
    const u = db.users[name];
    if (!u || u.hash !== (await sha256(authPass))) {
      setAuthErr('Datos incorrectos');
      return;
    }
    setAuthPass('');
    setAuthErr('');
    setSessionUser(name);
    saveSession(name);
    setScreen('home');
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
    showToast('👑 ¡Bienvenido a LUDO CASH!');
  };

  const handleLogout = () => {
    setConfirmDialog({
      title: '¿Cerrar sesión?',
      body: 'Tus datos quedan guardados en este navegador.',
      confirmLabel: 'Salir',
      onConfirm: () => {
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

  const handleAddFriend = useCallback(
    (query: string): { ok: boolean; msg: string } => {
      if (!sessionUser || !currentUser) return { ok: false, msg: 'Inicia sesión' };
      const q = query.trim().toLowerCase();
      const found = Object.entries(db.users).find(
        ([uname, acc]) => uname.toLowerCase() === q || acc.playerId.toLowerCase() === q
      );
      if (!found) {
        return { ok: false, msg: 'ID o usuario no encontrado.' };
      }
      const [targetName, targetAcc] = found;
      if (targetName === sessionUser) {
        return { ok: false, msg: 'No puedes agregarte a ti mismo.' };
      }
      if (currentUser.friends.includes(targetName)) {
        return { ok: false, msg: `${targetName} ya está en tus amigos.` };
      }
      updateDB((draft) => {
        const u = draft.users[sessionUser];
        if (u && !u.friends.includes(targetName)) {
          u.friends.push(targetName);
        }
      });
      showToast(`🤝 ${targetName} (${targetAcc.playerId}) agregado`);
      return { ok: true, msg: `Agregado: ${targetName} (${targetAcc.playerId})` };
    },
    [sessionUser, currentUser, db.users, updateDB, showToast]
  );

  const handleRemoveFriend = useCallback(
    (friendUsername: string) => {
      if (!sessionUser) return;
      updateDB((draft) => {
        const u = draft.users[sessionUser];
        if (!u) return;
        u.friends = u.friends.filter((f) => f !== friendUsername);
      });
      setPreselectedInvites((prev) => prev.filter((f) => f.username !== friendUsername));
      showToast(`Eliminado: ${friendUsername}`);
    },
    [sessionUser, updateDB, showToast]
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
    if (!sessionUser || !currentUser) return;
    if (opts.betKind === 'cash' && opts.stakeAmount > 0) {
      if (currentUser.balance < opts.stakeAmount) {
        showToast('Saldo S/ insuficiente.');
        return;
      }
      updateDB((draft) => {
        draft.users[sessionUser].balance -= opts.stakeAmount;
      });
    } else if (opts.betKind === 'coins' && opts.stakeAmount > 0) {
      if (currentUser.coins < opts.stakeAmount) {
        showToast('Monedas insuficientes.');
        return;
      }
      updateDB((draft) => {
        draft.users[sessionUser].coins -= opts.stakeAmount;
      });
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
      if (!sessionUser || !activeMatch) return;
      const { betKind, stakeAmount, playerCount, gameMode } = activeMatch;
      const cashStake = betKind === 'cash' ? stakeAmount : 0;
      const bonusCoins = calculateCoinReward(won, playerCount, cashStake, quitting);
      const modeLabel =
        gameMode === 'timed_3' ? 'Bajas 3m' : gameMode === 'timed_5' ? 'Bajas 5m' : 'Clásico';

      updateDB((draft) => {
        const u = draft.users[sessionUser];
        if (!u) return;
        u.played += 1;
        if (won) u.wins += 1;

        if (betKind === 'cash' && stakeAmount > 0) {
          u.coins = (u.coins || 0) + bonusCoins;
          const pot = stakeAmount * playerCount;
          const fee = Math.floor((pot * APP_CFG.houseFeePct) / 100);
          if (won) {
            u.balance += pot - fee;
            addMovement(u, {
              kind: 'partida',
              title: `Ganaste ${modeLabel} (${playerCount}P)`,
              detail: `${reason} · ${formatMoney(stakeAmount)}`,
              amount: pot - fee - stakeAmount,
              amount0: 0,
              result: 'ganada',
              status: 'paid',
              coinsEarned: bonusCoins,
            });
          } else {
            addMovement(u, {
              kind: 'partida',
              title: `Perdiste ${modeLabel} (${playerCount}P)`,
              detail: `Ganó ${winnerName} · ${formatMoney(stakeAmount)}`,
              amount: -stakeAmount,
              amount0: 0,
              result: 'perdida',
              status: 'paid',
              coinsEarned: bonusCoins,
            });
          }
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
    [sessionUser, activeMatch, updateDB]
  );

  // Shop Actions
  const handleBuyItem = useCallback(
    (category: 'board' | 'piece' | 'dice', itemId: string, currency: 'coins' | 'cash') => {
      if (!sessionUser || !currentUser) return;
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
        showToast('Saldo insuficiente. Recarga primero en Billetera.');
        return;
      }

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
        }
      });

      sound.playGoal();
      showToast(`✨ ¡${item.name} desbloqueado y equipado!`);
    },
    [sessionUser, currentUser, updateDB, showToast]
  );

  const handleEquipItem = useCallback(
    (category: 'board' | 'piece' | 'dice', itemId: string) => {
      if (!sessionUser || !currentUser) return;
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
      sound.playChatPop();
      showToast('✅ Diseño equipado para tu próxima partida.');
    },
    [sessionUser, currentUser, updateDB, showToast]
  );

  // Deposit
  const handleDeposit = () => {
    if (!sessionUser || !currentUser) return;
    setDepErr('');
    const cents = Math.round(Number(depAmount) * 100);
    if (!Number.isFinite(cents) || cents < APP_CFG.depositMin || cents > APP_CFG.depositMax) {
      setDepErr('El monto debe estar entre S/ 5 y S/ 5,000.');
      return;
    }
    if (getDailyDeposited(currentUser) + cents > APP_CFG.dailyLimit) {
      setDepErr('Superas tu límite diario de recargas (S/ 1,000).');
      return;
    }

    const methodLabels = { yape: 'Yape', tarjeta: 'Tarjeta', transfer: 'Transferencia' };
    const movId = `dep-${Date.now()}`;
    updateDB((draft) => {
      const u = draft.users[sessionUser];
      u.movs.unshift({
        id: movId,
        date: Date.now(),
        kind: 'recarga',
        title: 'Recarga',
        detail: `${methodLabels[depMethod]} · esperando confirmación`,
        amount: 0,
        amount0: cents,
        status: 'pending',
      });
    });

    setDepBusy(true);
    showToast('Procesando tu recarga…');
    window.setTimeout(() => {
      updateDB((draft) => {
        const u = draft.users[sessionUser];
        if (!u) return;
        const m = u.movs.find((x) => x.id === movId);
        if (m) {
          m.status = 'paid';
          m.detail = `${methodLabels[depMethod]} · completada`;
          m.amount = cents;
        }
        u.balance += cents;
      });
      setDepBusy(false);
      showToast('🎁 ¡Recarga recibida! Tu saldo se actualizó.');
    }, APP_CFG.payDelay);
  };

  // Withdraw
  const handleWithdraw = () => {
    if (!sessionUser || !currentUser) return;
    setWdErr('');
    if (currentUser.kyc !== 'verified') {
      setWdErr('Primero verifica tu identidad en Mi cuenta.');
      return;
    }
    const cents = Math.round(Number(wdAmount) * 100);
    if (!Number.isFinite(cents) || cents < APP_CFG.withdrawMin) {
      setWdErr('El retiro mínimo es S/ 20.');
      return;
    }
    if (cents > currentUser.balance) {
      setWdErr('No tienes saldo suficiente.');
      return;
    }
    if (wdDest.trim().length < 6) {
      setWdErr('Escribe el número de Yape o la cuenta bancaria.');
      return;
    }

    const movId = `wd-${Date.now()}`;
    const label = wdMethod === 'yape' ? 'Yape' : 'Transferencia';
    updateDB((draft) => {
      const u = draft.users[sessionUser];
      u.balance -= cents;
      u.movs.unshift({
        id: movId,
        date: Date.now(),
        kind: 'retiro',
        title: 'Retiro',
        detail: `${label} · en revisión`,
        amount: -cents,
        amount0: 0,
        status: 'requested',
      });
    });
    setWdDest('');
    setInfoDialog({
      title: '¡Solicitud recibida!',
      body: 'Tu dinero ya está apartado de tu saldo mientras procesamos el retiro.',
    });

    window.setTimeout(() => {
      updateDB((draft) => {
        const m = draft.users[sessionUser]?.movs.find((x) => x.id === movId);
        if (m && m.status === 'requested') {
          m.status = 'approved';
          m.detail = 'Aprobado · en transferencia';
        }
      });
    }, APP_CFG.payDelay);

    window.setTimeout(() => {
      updateDB((draft) => {
        const m = draft.users[sessionUser]?.movs.find((x) => x.id === movId);
        if (m && m.status === 'approved') {
          m.status = 'paid';
          m.detail = `${label} · completado`;
        }
      });
      showToast('Tu retiro fue enviado. ✅');
    }, APP_CFG.payDelay * 3);
  };

  // KYC
  const handleVerifyKyc = () => {
    if (!sessionUser || !currentUser || currentUser.kyc === 'verified') return;
    updateDB((draft) => {
      draft.users[sessionUser].kyc = 'pending';
    });
    showToast('Estamos revisando tus datos…');
    window.setTimeout(() => {
      updateDB((draft) => {
        if (draft.users[sessionUser]) draft.users[sessionUser].kyc = 'verified';
      });
      showToast('✅ Identidad verificada. Ya puedes retirar.');
    }, APP_CFG.kycDelay);
  };

  // Self-exclusion
  const handleExclude = (days: number) => {
    if (!sessionUser || !currentUser) return;
    setConfirmDialog({
      title: `¿Pausar apuestas por ${days} ${days === 1 ? 'día' : 'días'}?`,
      body: 'Durante este tiempo podrás jugar gratis, pero no apostar saldo. No se puede acortar después.',
      confirmLabel: 'Confirmar pausa',
      onConfirm: () => {
        updateDB((draft) => {
          const u = draft.users[sessionUser];
          u.excludedUntil = Math.max(u.excludedUntil, Date.now() + days * 86400000);
        });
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
    { id: 'wallet', label: 'Billetera', shortLabel: 'Cobrar', icon: <Wallet className="h-5 w-5" /> },
    { id: 'movements', label: 'Movimientos', shortLabel: 'Movs.', icon: <ClipboardList className="h-5 w-5" /> },
    { id: 'rank', label: 'Ranking', shortLabel: 'Top', icon: <Trophy className="h-5 w-5" /> },
    { id: 'account', label: 'Cuenta', shortLabel: 'Cuenta', icon: <User className="h-5 w-5" /> },
  ];

  const rankedUsers = useMemo(() => {
    return Object.entries(db.users).sort(
      (a, b) => b[1].wins - a[1].wins || a[1].played - b[1].played
    );
  }, [db.users]);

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

      {/* AUTH VIEW */}
      {!currentUser ? (
        <div className="relative z-10 mx-auto max-w-[440px] px-4 pb-12 pt-10">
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
            <p className="mt-1 text-xs text-[#bfe0cd]">
              Clásico · Bajas 3/5m · 2–4 jugadores
            </p>
            <div className="mt-3 rounded-xl border border-dashed border-[#ffd166]/55 bg-[#ffd166]/10 px-3 py-1.5 text-[11px] text-[#ffeec2]">
              Demo local · saldo de prueba
            </div>

            <div className="mt-5 space-y-3 text-left">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#bfe0cd]" htmlFor="auth-user">
                  Usuario
                </label>
                <input
                  id="auth-user"
                  value={authUser}
                  onChange={(e) => setAuthUser(e.target.value)}
                  placeholder="Ej: maria_gold"
                  autoCapitalize="none"
                  className="min-h-[46px] w-full rounded-xl border border-white/15 bg-black/30 px-3.5 text-base text-white outline-none focus:border-[#ffd166]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#bfe0cd]" htmlFor="auth-pass">
                  Contraseña
                </label>
                <input
                  id="auth-pass"
                  type="password"
                  value={authPass}
                  onChange={(e) => setAuthPass(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
                  placeholder="Mínimo 8 caracteres"
                  className="min-h-[46px] w-full rounded-xl border border-white/15 bg-black/30 px-3.5 text-base text-white outline-none focus:border-[#ffd166]"
                />
              </div>
            </div>

            <div className="mt-5 space-y-2.5">
              <button
                type="button"
                onClick={handleLogin}
                className="flex min-h-[48px] w-full items-center justify-center rounded-2xl bg-gradient-to-b from-[#ffe89e] via-[#ffd166] to-[#b8760b] font-extrabold text-[#2a1b00] shadow-[0_5px_0_#7a4c04] active:translate-y-1 cursor-pointer"
              >
                Entrar
              </button>
              <button
                type="button"
                onClick={handleRegister}
                className="flex min-h-[46px] w-full items-center justify-center rounded-2xl border border-white/20 bg-white/10 font-bold text-white hover:bg-white/15 cursor-pointer"
              >
                Crear cuenta
              </button>
              <button
                type="button"
                onClick={handleQuickDemo}
                className="flex min-h-[44px] w-full items-center justify-center rounded-2xl bg-gradient-to-b from-[#1d7a4a] to-[#0f5132] font-bold text-white shadow-[0_4px_0_#0a3a23] active:translate-y-0.5 cursor-pointer"
              >
                Demo rápida (S/ 20 + 250 🪙)
              </button>
            </div>
            {authErr && <p className="mt-3 text-sm font-medium text-[#ff8a8a]">{authErr}</p>}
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
                Saldo
                <div className="mt-0.5 text-lg font-extrabold text-[#ffd166] tabular-nums">
                  {formatMoney(currentUser.balance)}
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
                  className="whitespace-nowrap rounded-full bg-[#ffd166] px-2.5 py-1 text-[11px] font-extrabold text-[#3a2600] tabular-nums cursor-pointer"
                >
                  {formatMoney(currentUser.balance)}
                </button>
              </div>
            </header>

            {/* HOME */}
            {screen === 'home' && (
              <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                <div className="space-y-3">
                  <div className="relative overflow-hidden rounded-[20px] border-2 border-[#ffd166]/80 bg-gradient-to-br from-[#3b2904] via-[#1c3b1a] to-[#082416] p-4 shadow-xl">
                    <div className="pointer-events-none absolute -right-3 -top-3 text-5xl opacity-15 select-none">
                      👑
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-bold text-[#ffe9c2]">{sessionUser}</span>
                      <button
                        type="button"
                        onClick={() => handleCopyId(currentUser.playerId)}
                        className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#ffd166]/50 bg-black/35 px-2 py-0.5 font-mono text-[10px] font-bold text-[#ffd166] cursor-pointer"
                      >
                        <span>{currentUser.playerId}</span>
                        <Copy className="h-2.5 w-2.5" />
                      </button>
                    </div>
                    <div className="mt-1.5 flex items-baseline gap-2.5">
                      <div className="text-2xl font-extrabold text-[#fff7e0] tabular-nums sm:text-3xl">
                        {formatMoney(currentUser.balance)}
                      </div>
                      <div className="rounded-full border border-[#ffd166]/60 bg-black/35 px-2.5 py-0.5 text-xs font-extrabold text-[#ffd166] tabular-nums">
                        🪙 {currentUser.coins}
                      </div>
                    </div>
                  </div>

                  {/* Visual Icon Action Grid + Progressive "Más" Drawer */}
                  <div className="grid grid-cols-5 gap-2">
                    <button
                      type="button"
                      onClick={() => setScreen('play')}
                      className="flex flex-col items-center justify-center gap-1 rounded-2xl bg-gradient-to-b from-[#ffe89e] via-[#ffd166] to-[#b8760b] py-2.5 text-[11px] font-extrabold text-[#2a1b00] shadow-[0_4px_0_#7a4c04] active:translate-y-0.5 cursor-pointer"
                    >
                      <Dices className="h-5 w-5" />
                      <span>Jugar</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setScreen('shop')}
                      className="flex flex-col items-center justify-center gap-1 rounded-2xl bg-gradient-to-b from-[#e0263f] to-[#c8102e] py-2.5 text-[11px] font-bold text-white shadow-[0_4px_0_#8e0c20] active:translate-y-0.5 cursor-pointer"
                    >
                      <Store className="h-5 w-5" />
                      <span>Tienda</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setScreen('friends')}
                      className="flex flex-col items-center justify-center gap-1 rounded-2xl bg-gradient-to-b from-[#1d7a4a] to-[#0f5132] py-2.5 text-[11px] font-bold text-white shadow-[0_4px_0_#0a3a23] active:translate-y-0.5 cursor-pointer"
                    >
                      <Users className="h-5 w-5" />
                      <span>Amigos</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setScreen('wallet')}
                      className="flex flex-col items-center justify-center gap-1 rounded-2xl border border-[#ffd166]/45 bg-white/[0.08] py-2.5 text-[11px] font-bold text-[#ffd166] hover:bg-white/15 active:scale-95 cursor-pointer"
                    >
                      <Wallet className="h-5 w-5" />
                      <span>Caja</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowHomeMore((v) => !v)}
                      aria-label="Más opciones"
                      className={`flex flex-col items-center justify-center gap-1 rounded-2xl border py-2.5 text-[11px] font-bold transition-colors cursor-pointer ${
                        showHomeMore
                          ? 'border-[#ffd166] bg-[#ffd166]/20 text-[#ffd166]'
                          : 'border-white/15 bg-white/[0.08] text-[#bfe0cd] hover:bg-white/15'
                      }`}
                    >
                      <MoreHorizontal className="h-5 w-5" />
                      <span>Más</span>
                    </button>
                  </div>

                  {/* Secondary Buttons revealed on tapping "Más" */}
                  {showHomeMore && (
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => setScreen('movements')}
                        className="flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.08] py-2 text-[11px] font-bold text-[#bfe0cd] hover:bg-white/15 cursor-pointer"
                      >
                        <ClipboardList className="h-3.5 w-3.5 text-[#ffd166]" />
                        <span>Movs.</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setScreen('rank')}
                        className="flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.08] py-2 text-[11px] font-bold text-[#bfe0cd] hover:bg-white/15 cursor-pointer"
                      >
                        <Trophy className="h-3.5 w-3.5 text-[#ffd166]" />
                        <span>Ranking</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowNotebook(true)}
                        className="flex items-center justify-center gap-1.5 rounded-xl border border-[#ffd166]/40 bg-[#ffd166]/10 py-2 text-[11px] font-bold text-[#ffd166] hover:bg-[#ffd166]/20 cursor-pointer"
                      >
                        <BookOpen className="h-3.5 w-3.5" />
                        <span>Guía</span>
                      </button>
                    </div>
                  )}

                  {/* Compact Stats Strip */}
                  <div className="grid grid-cols-4 gap-2 rounded-[18px] border border-white/15 bg-white/[0.07] p-2.5 backdrop-blur-sm">
                    <div className="rounded-xl bg-black/25 p-2 text-center">
                      <div className="text-base font-extrabold text-[#ffd166] tabular-nums">
                        {currentUser.wins}
                      </div>
                      <div className="text-[10px] text-[#bfe0cd]">🏆</div>
                    </div>
                    <div className="rounded-xl bg-black/25 p-2 text-center">
                      <div className="text-base font-extrabold text-white tabular-nums">
                        {currentUser.played - currentUser.wins}
                      </div>
                      <div className="text-[10px] text-[#bfe0cd]">Derrotas</div>
                    </div>
                    <div className="rounded-xl bg-black/25 p-2 text-center">
                      <div className="text-base font-extrabold text-white tabular-nums">
                        {currentUser.played
                          ? `${Math.round((currentUser.wins / currentUser.played) * 100)}%`
                          : '—'}
                      </div>
                      <div className="text-[10px] text-[#bfe0cd]">Win %</div>
                    </div>
                    <div className="rounded-xl bg-black/25 p-2 text-center">
                      <div className="text-base font-extrabold text-white tabular-nums">
                        {currentUser.played}
                      </div>
                      <div className="text-[10px] text-[#bfe0cd]">Total</div>
                    </div>
                  </div>
                </div>

                {/* Compact Top 3 Players */}
                <div className="space-y-3">
                  <div className="rounded-[18px] border border-white/15 bg-white/[0.07] p-3.5 backdrop-blur-sm">
                    <div className="flex items-center justify-between">
                      <h3 className="flex items-center gap-1.5 text-sm font-bold text-white">
                        <Trophy className="h-4 w-4 text-[#ffd166]" />
                        <span>Top</span>
                      </h3>
                      <button
                        type="button"
                        onClick={() => setScreen('rank')}
                        className="rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-bold text-[#ffd166] hover:bg-white/20 cursor-pointer"
                      >
                        Ver todo
                      </button>
                    </div>
                    <div className="mt-2 divide-y divide-white/10">
                      {rankedUsers.length > 0 && rankedUsers[0][1].wins > 0 ? (
                        rankedUsers.slice(0, 3).map(([name, acc], i) => (
                          <div key={name} className="flex items-center gap-2.5 py-1.5">
                            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/10 text-xs">
                              {['🥇', '🥈', '🥉'][i] || i + 1}
                            </span>
                            <span className="flex-1 truncate text-xs font-semibold text-white">
                              {name}
                              {name === sessionUser ? ' (tú)' : ''}
                            </span>
                            <span className="text-xs font-bold text-[#ffd166] tabular-nums">
                              {acc.wins}🏆
                            </span>
                          </div>
                        ))
                      ) : (
                        <div className="py-4 text-center text-[11px] text-[#bfe0cd]">
                          Sin victorias aún.
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* PLAY LOBBY */}
            {screen === 'play' && (
              <PlayLobby
                user={currentUser}
                allUsers={db.users}
                preselectedInvites={preselectedInvites}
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
                username={sessionUser || ''}
                user={currentUser}
                allUsers={db.users}
                onAddFriend={handleAddFriend}
                onRemoveFriend={handleRemoveFriend}
                onInviteFriend={handleInviteFriend}
                onCopyId={handleCopyId}
              />
            )}

            {/* WALLET (Switchable Recargar / Retirar so only active panel is shown) */}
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
                  <div className="rounded-[20px] border border-white/15 bg-white/[0.08] p-4 backdrop-blur-sm">
                    <div className="flex items-center justify-between text-xs text-[#bfe0cd]">
                      <span className="font-bold text-white">Monto (S/ 5 – 5,000)</span>
                      <span>Límite S/ 1,000/día</span>
                    </div>
                    <div className="mt-2.5 grid grid-cols-4 gap-1.5">
                      {['10', '20', '50', '100'].map((val) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => setDepAmount(val)}
                          className={`rounded-xl border py-1.5 text-xs font-bold cursor-pointer ${
                            depAmount === val
                              ? 'border-[#ffd166] bg-[#ffd166] text-[#3a2600]'
                              : 'border-white/15 bg-white/10 text-white'
                          }`}
                        >
                          S/ {val}
                        </button>
                      ))}
                    </div>
                    <input
                      type="number"
                      min={5}
                      value={depAmount}
                      onChange={(e) => setDepAmount(e.target.value)}
                      className="mt-2.5 min-h-[42px] w-full rounded-xl border border-white/15 bg-black/25 px-3 text-sm text-white outline-none focus:border-[#ffd166]"
                    />

                    <div className="mt-2.5 grid grid-cols-3 gap-2">
                      {(
                        [
                          { id: 'yape', icon: '📱', name: 'Yape' },
                          { id: 'tarjeta', icon: '💳', name: 'Tarjeta' },
                          { id: 'transfer', icon: '🏦', name: 'Banco' },
                        ] as const
                      ).map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setDepMethod(m.id)}
                          className={`rounded-xl border-2 p-2 text-center text-[11px] font-bold cursor-pointer ${
                            depMethod === m.id
                              ? 'border-[#ffd166] bg-[#ffd166]/15 text-white'
                              : 'border-white/15 bg-black/20 text-[#bfe0cd]'
                          }`}
                        >
                          <div className="text-lg leading-none">{m.icon}</div>
                          <div className="mt-1">{m.name}</div>
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      disabled={depBusy}
                      onClick={handleDeposit}
                      className="mt-3 flex min-h-[44px] w-full items-center justify-center rounded-2xl bg-gradient-to-b from-[#e0263f] to-[#c8102e] text-sm font-bold text-white shadow-[0_4px_0_#8e0c20] active:translate-y-0.5 disabled:opacity-50 cursor-pointer"
                    >
                      {depBusy ? 'Procesando…' : 'Recargar'}
                    </button>
                    {depErr && <p className="mt-2 text-xs text-[#ff8a8a]">{depErr}</p>}
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="rounded-[20px] border border-white/15 bg-white/[0.08] p-4 backdrop-blur-sm">
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setWdMethod('yape')}
                          className={`rounded-xl border-2 p-2 text-xs font-bold cursor-pointer ${
                            wdMethod === 'yape'
                              ? 'border-[#ffd166] bg-[#ffd166]/15 text-white'
                              : 'border-white/15 bg-black/20 text-[#bfe0cd]'
                          }`}
                        >
                          📱 Yape
                        </button>
                        <button
                          type="button"
                          onClick={() => setWdMethod('transferencia')}
                          className={`rounded-xl border-2 p-2 text-xs font-bold cursor-pointer ${
                            wdMethod === 'transferencia'
                              ? 'border-[#ffd166] bg-[#ffd166]/15 text-white'
                              : 'border-white/15 bg-black/20 text-[#bfe0cd]'
                          }`}
                        >
                          🏦 Banco
                        </button>
                      </div>

                      <input
                        value={wdDest}
                        onChange={(e) => setWdDest(e.target.value)}
                        placeholder={wdMethod === 'yape' ? 'Número Yape (9 dígitos)' : 'CCI o cuenta'}
                        className="mt-2.5 min-h-[42px] w-full rounded-xl border border-white/15 bg-black/25 px-3 text-xs text-white outline-none focus:border-[#ffd166]"
                      />

                      <input
                        type="number"
                        min={20}
                        value={wdAmount}
                        onChange={(e) => setWdAmount(e.target.value)}
                        placeholder="Mínimo S/ 20"
                        className="mt-2 min-h-[42px] w-full rounded-xl border border-white/15 bg-black/25 px-3 text-xs text-white outline-none focus:border-[#ffd166]"
                      />

                      <button
                        type="button"
                        onClick={handleWithdraw}
                        className="mt-3 flex min-h-[44px] w-full items-center justify-center rounded-2xl bg-gradient-to-b from-[#1d7a4a] to-[#0f5132] text-sm font-bold text-white shadow-[0_4px_0_#0a3a23] active:translate-y-0.5 cursor-pointer"
                      >
                        Retirar (mín. S/ 20)
                      </button>
                      {wdErr && <p className="mt-2 text-xs text-[#ff8a8a]">{wdErr}</p>}
                    </div>

                    {currentUser.kyc !== 'verified' && (
                      <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#ffd166]/45 bg-[#ffd166]/10 px-3.5 py-2.5">
                        <span className="text-xs font-bold text-white">Verifica identidad para retirar</span>
                        <button
                          type="button"
                          onClick={() => setScreen('account')}
                          className="shrink-0 rounded-lg bg-[#ffd166] px-3 py-1.5 text-[11px] font-extrabold text-[#3a2600] cursor-pointer"
                        >
                          Verificar
                        </button>
                      </div>
                    )}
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
                    <div className="mt-1 text-xl font-extrabold text-[#5ee69a] tabular-nums">
                      {formatMoney(
                        currentUser.movs
                          .filter((m) => m.result === 'ganada')
                          .reduce((s, m) => s + Math.max(0, m.amount), 0)
                      )}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-white/15 bg-white/[0.08] p-3.5">
                    <div className="text-xs text-[#bfe0cd]">Perdido</div>
                    <div className="mt-1 text-xl font-extrabold text-[#ff8a8a] tabular-nums">
                      {formatMoney(
                        currentUser.movs
                          .filter((m) => m.result === 'perdida')
                          .reduce((s, m) => s + Math.abs(m.amount), 0)
                      )}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-white/15 bg-white/[0.08] p-3.5">
                    <div className="text-xs text-[#bfe0cd]">Recargado</div>
                    <div className="mt-1 text-xl font-extrabold text-white tabular-nums">
                      {formatMoney(
                        currentUser.movs
                          .filter((m) => m.kind === 'recarga' && m.status === 'paid')
                          .reduce((s, m) => s + m.amount, 0)
                      )}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-white/15 bg-white/[0.08] p-3.5">
                    <div className="text-xs text-[#bfe0cd]">Retirado</div>
                    <div className="mt-1 text-xl font-extrabold text-white tabular-nums">
                      {formatMoney(
                        currentUser.movs
                          .filter((m) => m.kind === 'retiro' && m.status === 'paid')
                          .reduce((s, m) => s + Math.abs(m.amount), 0)
                      )}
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
                                ? '💰'
                                : '🎁';
                        const amtText =
                          m.kind === 'recarga' && m.status !== 'paid'
                            ? '—'
                            : m.amount === 0
                              ? '—'
                              : `${m.amount > 0 ? '+ ' : '− '}${formatMoney(Math.abs(m.amount))}`;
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
                              : 'Límite recarga: S/ 1,000/día'}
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
                  <b className="text-[#1f1409]">Apuestas con Monedas o S/</b>
                  <p className="text-xs text-[#5c4328]">
                    Juega gratis, apuesta monedas del juego o saldo S/.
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
    </div>
  );
}
