import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  Check,
  ClipboardList,
  Copy,
  Crown,
  Dices,
  Edit3,
  ExternalLink,
  Globe,
  Home,
  Loader2,
  MessageCircle,
  MoreHorizontal,
  Music,
  PauseCircle,
  ShieldCheck,
  Skull,
  Store,
  Trophy,
  User,
  Users,
  Volume2,
  VolumeX,
  Wallet,
  X,
} from 'lucide-react';
import { onAuthStateChanged, signInWithPopup, signOut, type User as FirebaseUser } from 'firebase/auth';
import classicEmblemImg from './assets/images/classic_mode_emblem_1797248841653.jpg';
import friendsBtnImg from './assets/images/friends_button_icon_1797248843600.jpg';
import rankingBtnImg from './assets/images/ranking_button_icon_1797248843859.jpg';
import shopBtnImg from './assets/images/shop_button_icon_1797248841807.jpg';
import survivalEmblemImg from './assets/images/survival_mode_emblem_1797247874485.jpg';
import walletBtnImg from './assets/images/wallet_button_icon_1797248843352.jpg';
import { AdminConsole } from './components/AdminConsole';
import { CreditIcon } from './components/CreditIcon';
import { FriendsScreen } from './components/FriendsScreen';
import { GameView } from './components/GameView';
import { LoadingSplash } from './components/LoadingSplash';
import { PlayLobby } from './components/PlayLobby';
import { PromoterChatBubble } from './components/PromoterChatBubble';
import { ShopScreen } from './components/ShopScreen';
import { Snowfall } from './components/Snowfall';
import { ADMIN_EMAIL, auth, googleProvider } from './firebase';
import {
  addCloudMovement,
  cancelWaitingMatchRoom,
  claimCancelledRoomRefund,
  createMatchRoom,
  DEFAULT_PROMOTER_CONFIG,
  ensureFirebaseUserAccount,
  fetchPromoterConfig,
  fetchPublicProfiles,
  findOrCreateOnlineMatchRoom,
  finishCloudMatchAndClaim,
  joinMatchRoomTransaction,
  peekMatchRoom,
  recordCloudHouseCommission,
  subscribeMatchRoom,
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
  MatchRoom,
  Movement,
  MovementKind,
  MusicTrackId,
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
  MUSIC_CATALOG,
  PIECE_CATALOG,
  calculateCoinReward,
} from './utils/catalog';
import { maskProfanity } from './utils/chatFilter';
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
  roomId?: string;
  initialRoom?: MatchRoom;
}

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

  // Active Match, Waiting Room & Profile Tabs
  const [selectedPlayMode, setSelectedPlayMode] = useState<GameMode>('classic');
  const [activeMatch, setActiveMatch] = useState<ActiveMatch | null>(null);
  const [waitingRoom, setWaitingRoom] = useState<MatchRoom | null>(null);
  const [roomBusy, setRoomBusy] = useState(false);
  const [preselectedInvites, setPreselectedInvites] = useState<FriendInviteTarget[]>([]);
  const [sfxMuted, setSfxMuted] = useState(() => sound.isMuted());
  const [menuMusicMuted, setMenuMusicMuted] = useState(() => sound.isMusicMuted());
  const [accountTab, setAccountTab] = useState<'perfil' | 'logros'>('perfil');
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  const [nameSaving, setNameSaving] = useState(false);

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

  // Combined directory for Friends / PlayLobby / Ranking (cloud mode strictly excludes offline local seeds)
  const directoryUsers: Record<string, UserAccount> = useMemo(() => {
    if (!isCloudMode) return db.users;
    const map: Record<string, UserAccount> = {};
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

  // Global first-gesture Web Audio unlock
  useEffect(() => {
    const unlock = () => sound.unlockAudio();
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  // Re-sync mute toggles after returning from a match
  useEffect(() => {
    if (!activeMatch) {
      setSfxMuted(sound.isMuted());
      setMenuMusicMuted(sound.isMusicMuted());
    }
  }, [activeMatch]);

  // Play festive Christmas or equipped music in Menu / Lobby and switch track in Shop
  useEffect(() => {
    if (activeMatch) return;
    if (currentUser && !showAdminConsole && !showSplash) {
      if (screen !== 'shop') {
        sound.stopPreview(false);
      }
      sound.startMenuMusic(screen === 'shop', currentUser.equippedMusic);
    } else {
      sound.stopMusic();
    }
  }, [currentUser, activeMatch, showAdminConsole, showSplash, screen]);

  const toggleAppSfxMute = () => {
    const next = !sfxMuted;
    sound.setMuted(next);
    setSfxMuted(next);
    if (!next) sound.unlockAudio();
  };

  const toggleAppMusicMute = () => {
    const next = !menuMusicMuted;
    sound.setMusicMuted(next);
    setMenuMusicMuted(next);
    if (!next) sound.unlockAudio();
  };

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

  // Live Waiting Room subscription for Online / Friends matchmaking
  useEffect(() => {
    const wId = waitingRoom?.id;
    if (!wId || !currentUser || !fbUser) return;
    const unsub = subscribeMatchRoom(wId, (room) => {
      if (!room || room.status === 'cancelled') {
        setWaitingRoom(null);
        if (room?.status === 'cancelled') {
          if (
            room.betKind !== 'free' &&
            room.stakeAmount > 0 &&
            room.participantUids.includes(fbUser.uid)
          ) {
            void claimCancelledRoomRefund(room.id, fbUser.uid);
          }
          showToast('La sala fue cancelada.');
        }
        return;
      }

      if (room.status === 'playing') {
        setWaitingRoom(null);
        setPreselectedInvites([]);
        setActiveMatch({
          matchId: Date.now(),
          playerCount: room.playerCount,
          opponentMode: room.mode,
          gameMode: room.gameMode,
          betKind: room.betKind,
          stakeAmount: room.stakeAmount,
          invitedFriends: [],
          roomId: room.id,
          initialRoom: room,
        });
        return;
      }

      setWaitingRoom(room);
    });
    return unsub;
  }, [waitingRoom?.id, currentUser, fbUser, showToast]);

  // Start Match (Online/Friends real-time rooms or IA/Local immediate)
  const handleStartMatch = async (opts: {
    gameMode: GameMode;
    betKind: BetKind;
    stakeAmount: number;
    playerCount: PlayerCount;
    opponentMode: TableOpponentMode;
    invitedFriends: FriendInviteTarget[];
  }) => {
    if (!currentUser) return;
    const isLocal = opts.opponentMode === 'local';
    const isBots = opts.opponentMode === 'bots';
    const isRemote = opts.opponentMode === 'online' || opts.opponentMode === 'friends';

    // Strict safeguard: never allow real-money Credits against IA bots or in Local mode
    if (isBots && opts.betKind === 'cash') {
      showToast('Créditos solo disponibles en En línea o Amigos (personas reales).');
      return;
    }

    const effectiveBetKind: BetKind = isLocal ? 'free' : opts.betKind;
    const effectiveStake = isLocal ? 0 : opts.stakeAmount;

    if (effectiveBetKind === 'cash' && effectiveStake > 0) {
      if (currentUser.excludedUntil > Date.now()) {
        showToast('Tus apuestas están pausadas. Usa 🪙 o Libre.');
        return;
      }
      if (currentUser.balance < effectiveStake) {
        showToast('Créditos insuficientes.');
        return;
      }
    } else if (effectiveBetKind === 'coins' && effectiveStake > 0) {
      if (currentUser.coins < effectiveStake) {
        showToast('Monedas insuficientes.');
        return;
      }
    }

    if (isRemote) {
      if (!isCloudMode || !fbUser) {
        showToast('Inicia sesión con Google para jugar En línea o con Amigos.');
        return;
      }
      setRoomBusy(true);
      try {
        const room =
          opts.opponentMode === 'online'
            ? await findOrCreateOnlineMatchRoom({
                gameMode: opts.gameMode,
                betKind: effectiveBetKind,
                stakeAmount: effectiveStake,
                playerCount: opts.playerCount,
                uid: fbUser.uid,
                playerId: currentUser.playerId,
                name: effectiveUsername,
                diceStyle: currentUser.equippedDice,
                boardTheme: currentUser.equippedBoard,
              })
            : await createMatchRoom({
                mode: 'friends',
                gameMode: opts.gameMode,
                betKind: effectiveBetKind,
                stakeAmount: effectiveStake,
                playerCount: opts.playerCount,
                hostUid: fbUser.uid,
                hostPlayerId: currentUser.playerId,
                hostName: effectiveUsername,
                hostDiceStyle: currentUser.equippedDice,
                hostBoardTheme: currentUser.equippedBoard,
              });
        setWaitingRoom(room);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'No se pudo abrir la sala.';
        showToast(msg);
      } finally {
        setRoomBusy(false);
      }
      return;
    }

    // Immediate launch for IA Bots or Local Pass-and-Play
    if (effectiveBetKind === 'coins' && effectiveStake > 0) {
      if (isCloudMode && fbUser) {
        void updateCloudUserFields(fbUser.uid, currentUser.playerId, {
          coins: currentUser.coins - effectiveStake,
        });
      } else if (sessionUser) {
        updateDB((draft) => {
          draft.users[sessionUser].coins -= effectiveStake;
        });
      }
    }

    setPreselectedInvites([]);
    setActiveMatch({
      matchId: Date.now(),
      playerCount: opts.playerCount,
      opponentMode: opts.opponentMode,
      gameMode: opts.gameMode,
      betKind: effectiveBetKind,
      stakeAmount: effectiveStake,
      invitedFriends: isLocal ? [] : opts.invitedFriends,
    });
  };

  const handleJoinRoomCode = async (rawCode: string) => {
    if (!currentUser || !isCloudMode || !fbUser) {
      showToast('Inicia sesión con Google para unirte a una sala.');
      return;
    }
    const clean = rawCode.trim().toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(clean)) {
      showToast('Código inválido. Debe tener 6 caracteres.');
      return;
    }
    setRoomBusy(true);
    try {
      const preview = await peekMatchRoom(clean);
      if (!preview) {
        showToast('Sala no encontrada. Verifica el código.');
        return;
      }
      if (preview.status !== 'waiting' && !preview.participantUids.includes(fbUser.uid)) {
        showToast('Esta sala ya comenzó o fue cancelada.');
        return;
      }
      if (preview.betKind === 'cash' && preview.stakeAmount > 0) {
        if (currentUser.excludedUntil > Date.now()) {
          showToast('Tus apuestas están pausadas.');
          return;
        }
        if (currentUser.balance < preview.stakeAmount) {
          showToast(`Necesitas ${formatCreditsLabel(preview.stakeAmount)} para entrar a esta sala.`);
          return;
        }
      } else if (preview.betKind === 'coins' && preview.stakeAmount > 0) {
        if (currentUser.coins < preview.stakeAmount) {
          showToast(`Necesitas 🪙 ${preview.stakeAmount} monedas para entrar.`);
          return;
        }
      }
      const joined = await joinMatchRoomTransaction({
        roomId: clean,
        uid: fbUser.uid,
        playerId: currentUser.playerId,
        name: effectiveUsername,
        diceStyle: currentUser.equippedDice,
        boardTheme: currentUser.equippedBoard,
      });
      setWaitingRoom(joined);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'No se pudo entrar a la sala.';
      showToast(msg);
    } finally {
      setRoomBusy(false);
    }
  };

  const handleCancelWaitingRoom = async () => {
    if (!waitingRoom) return;
    const wId = waitingRoom.id;
    const uid = fbUser?.uid;
    setWaitingRoom(null);
    try {
      const refunded = await cancelWaitingMatchRoom(wId, uid);
      if (refunded) {
        showToast('Sala cancelada · apuesta devuelta.');
      }
    } catch {
      // Ignore cleanup errors
    }
  };

  // Finish Match
  const handleFinishGame = useCallback(
    (won: boolean, winnerName: string, reason: string, quitting: boolean) => {
      if (!activeMatch || !currentUser) return;
      const isLocal = activeMatch.opponentMode === 'local';
      const isBots = activeMatch.opponentMode === 'bots';
      const betKind: BetKind = isLocal
        ? 'free'
        : isBots && activeMatch.betKind === 'cash'
          ? 'coins'
          : activeMatch.betKind;
      const stakeAmount = isLocal ? 0 : activeMatch.stakeAmount;
      const { playerCount, gameMode } = activeMatch;
      const cashStake = betKind === 'cash' ? stakeAmount : 0;
      const bonusCoins = isLocal ? 0 : calculateCoinReward(won, playerCount, cashStake, quitting);
      const modeLabel =
        gameMode === 'timed_3'
          ? 'Supervivencia 3m'
          : gameMode === 'timed_5'
            ? 'Supervivencia 5m'
            : 'Clásico';

      const nextPlayed = currentUser.played + 1;
      const nextWins = currentUser.wins + (won ? 1 : 0);

      const feePct = Math.max(
        0,
        Math.min(25, Math.round(promoterConfig.houseFeePct ?? APP_CFG.houseFeePct))
      );

      if (isCloudMode && fbUser) {
        let movPayload: Omit<Movement, 'id' | 'date'>;
        let netPrize = 0;
        let totalCoinGain = bonusCoins;

        if (betKind === 'cash' && stakeAmount > 0) {
          const pot = stakeAmount * playerCount;
          const fee = Math.floor((pot * feePct) / 100);
          netPrize = pot - fee;
          if (won) {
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
          totalCoinGain = (won ? coinPrize : 0) + bonusCoins;
          const coinNet = (won ? coinPrize : 0) - stakeAmount + bonusCoins;
          movPayload = {
            kind: 'partida',
            title: `${won ? 'Ganaste' : 'Perdiste'} ${modeLabel} (${playerCount}P)`,
            detail: `${won ? reason : `Ganó ${winnerName}`} · apuesta 🪙 ${stakeAmount}`,
            amount: 0,
            amount0: 0,
            result: won ? 'ganada' : 'perdida',
            status: 'paid',
            coinsEarned: totalCoinGain,
            coinDelta: coinNet,
          };
        } else {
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

        void finishCloudMatchAndClaim({
          roomId: activeMatch.roomId,
          uid: fbUser.uid,
          playerId: currentUser.playerId,
          won,
          betKind,
          stakeAmount,
          playerCount,
          netPrize,
          totalCoinGain,
        }).then((applied) => {
          if (applied) {
            void addCloudMovement(fbUser.uid, movPayload);
          }
        });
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
    (category: 'board' | 'piece' | 'dice' | 'music', itemId: string, currency: 'coins' | 'cash') => {
      if (!currentUser) return;
      const catalog =
        category === 'board'
          ? BOARD_CATALOG
          : category === 'piece'
            ? PIECE_CATALOG
            : category === 'dice'
              ? DICE_CATALOG
              : MUSIC_CATALOG;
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
        } else if (category === 'dice') {
          const dId = itemId as DiceStyleId;
          if (currentUser.unlockedDice.includes(dId)) return;
          patch.unlockedDice = [...currentUser.unlockedDice, dId];
          patch.equippedDice = dId;
        } else {
          const mId = itemId as MusicTrackId;
          if (currentUser.unlockedMusic.includes(mId)) return;
          patch.unlockedMusic = [...currentUser.unlockedMusic, mId];
          patch.equippedMusic = mId;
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
        if (category === 'music') {
          sound.stopPreview(false);
          sound.startMenuMusic(screen === 'shop', itemId as MusicTrackId);
        }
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
        } else if (category === 'dice') {
          const dId = itemId as DiceStyleId;
          if (u.unlockedDice.includes(dId)) return;
          u.unlockedDice.push(dId);
          u.equippedDice = dId;
        } else {
          const mId = itemId as MusicTrackId;
          if (!u.unlockedMusic) u.unlockedMusic = ['christmas_menu'];
          if (u.unlockedMusic.includes(mId)) return;
          u.unlockedMusic.push(mId);
          u.equippedMusic = mId;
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

      if (category === 'music') {
        sound.stopPreview(false);
        sound.startMenuMusic(screen === 'shop', itemId as MusicTrackId);
      }
      sound.playGoal();
      showToast(`✨ ¡${item.name} desbloqueado y equipado!`);
    },
    [currentUser, isCloudMode, fbUser, effectiveUsername, sessionUser, screen, updateDB, showToast]
  );

  const handleEquipItem = useCallback(
    (category: 'board' | 'piece' | 'dice' | 'music', itemId: string) => {
      if (!currentUser) return;
      if (isCloudMode && fbUser) {
        const patch: Record<string, unknown> = {};
        if (category === 'board' && currentUser.unlockedBoards.includes(itemId as BoardThemeId)) {
          patch.equippedBoard = itemId as BoardThemeId;
        } else if (category === 'piece' && currentUser.unlockedPieces.includes(itemId as PieceStyleId)) {
          patch.equippedPiece = itemId as PieceStyleId;
        } else if (category === 'dice' && currentUser.unlockedDice.includes(itemId as DiceStyleId)) {
          patch.equippedDice = itemId as DiceStyleId;
        } else if (category === 'music' && currentUser.unlockedMusic.includes(itemId as MusicTrackId)) {
          patch.equippedMusic = itemId as MusicTrackId;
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
          } else if (
            category === 'music' &&
            (u.unlockedMusic || ['christmas_menu']).includes(itemId as MusicTrackId)
          ) {
            u.equippedMusic = itemId as MusicTrackId;
          }
        });
      }
      if (category === 'music') {
        sound.stopPreview(false);
        sound.startMenuMusic(screen === 'shop', itemId as MusicTrackId);
        sound.playChatPop();
        showToast('🎵 ¡Música equipada!');
      } else {
        sound.playChatPop();
        showToast('✅ Diseño equipado para tu próxima partida.');
      }
    },
    [currentUser, isCloudMode, fbUser, sessionUser, screen, updateDB, showToast]
  );

  // KYC (Cloud verification requires Admin approval; never self-verify on client)
  const handleVerifyKyc = () => {
    if (!currentUser || currentUser.kyc !== 'none') return;
    if (isCloudMode && fbUser) {
      void updateCloudUserFields(fbUser.uid, currentUser.playerId, { kyc: 'pending' });
      showToast('Solicitud de verificación enviada al promotor/admin.');
      return;
    }
    if (!sessionUser) return;
    updateDB((draft) => {
      draft.users[sessionUser].kyc = 'pending';
    });
    showToast('Identidad marcada en revisión (modo demo).');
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

  const handleChangeUsername = async () => {
    if (!currentUser || nameSaving) return;
    const raw = nameDraft.trim().replace(/\s+/g, ' ');
    const clean = maskProfanity(raw).slice(0, 24).trim();
    if (clean.length < 2) {
      showToast('El nombre debe tener al menos 2 caracteres.');
      return;
    }
    if (clean === effectiveUsername) {
      setEditingName(false);
      return;
    }

    const used = currentUser.nameChangesUsed ?? 0;
    const isFree = used < APP_CFG.freeNameChanges;
    if (!isFree && currentUser.balance < APP_CFG.nameChangeCostCents) {
      showToast(`Necesitas ${formatCreditsLabel(APP_CFG.nameChangeCostCents)} para cambiar tu nombre.`);
      return;
    }

    const nextUsed = used + 1;
    const nextBalance = isFree
      ? currentUser.balance
      : currentUser.balance - APP_CFG.nameChangeCostCents;

    setNameSaving(true);
    try {
      if (isCloudMode && fbUser) {
        await updateCloudUserFields(
          fbUser.uid,
          currentUser.playerId,
          {
            username: clean,
            nameChangesUsed: nextUsed,
            balance: nextBalance,
          },
          { username: clean }
        );
        if (!isFree) {
          void addCloudMovement(fbUser.uid, {
            kind: 'tienda',
            title: 'Cambio de nombre',
            detail: `Nuevo nombre: ${clean}`,
            amount: -APP_CFG.nameChangeCostCents,
            amount0: 0,
            status: 'paid',
          });
          void recordCloudHouseCommission({
            uid: fbUser.uid,
            playerId: currentUser.playerId,
            username: clean,
            entryType: 'shop',
            mode: 'rename',
            playerCount: 1,
            stakeCents: APP_CFG.nameChangeCostCents,
            potCents: APP_CFG.nameChangeCostCents,
            prizeCents: 0,
            feeCents: APP_CFG.nameChangeCostCents,
            feePct: 25,
            won: false,
          });
        }
        setCloudUsername(clean);
        setSessionUser(clean);
      } else if (sessionUser) {
        if (db.users[clean] && clean !== sessionUser) {
          showToast('Ese nombre ya está ocupado en este navegador.');
          return;
        }
        updateDB((draft) => {
          const oldAcc = draft.users[sessionUser];
          if (!oldAcc) return;
          const updatedAcc: UserAccount = {
            ...oldAcc,
            nameChangesUsed: nextUsed,
            balance: nextBalance,
          };
          if (!isFree) {
            addMovement(updatedAcc, {
              kind: 'tienda',
              title: 'Cambio de nombre',
              detail: `Nuevo nombre: ${clean}`,
              amount: -APP_CFG.nameChangeCostCents,
              amount0: 0,
              status: 'paid',
            });
            recordLocalHouseCommission({
              uid: clean,
              playerId: updatedAcc.playerId,
              username: clean,
              entryType: 'shop',
              mode: 'rename',
              playerCount: 1,
              stakeCents: APP_CFG.nameChangeCostCents,
              potCents: APP_CFG.nameChangeCostCents,
              prizeCents: 0,
              feeCents: APP_CFG.nameChangeCostCents,
              feePct: 25,
              won: false,
            });
          }
          delete draft.users[sessionUser];
          draft.users[clean] = updatedAcc;
        });
        saveSession(clean);
        setSessionUser(clean);
      }

      setEditingName(false);
      showToast(
        isFree
          ? `✅ Nombre actualizado (${Math.max(0, APP_CFG.freeNameChanges - nextUsed)} gratis restantes)`
          : `✅ Nombre actualizado (-${formatCreditsLabel(APP_CFG.nameChangeCostCents)})`
      );
    } catch {
      showToast('No se pudo actualizar el nombre.');
    } finally {
      setNameSaving(false);
    }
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
      {!showAdminConsole && !activeMatch && <Snowfall zClass="z-[2]" />}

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
              Clásico · Supervivencia 3/5m · 2–4 jugadores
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
              <div className="grid grid-cols-2 gap-1.5 border-t border-white/10 pt-2">
                <button
                  type="button"
                  onClick={toggleAppMusicMute}
                  className={`flex items-center justify-center gap-1 rounded-lg border py-1 text-[11px] font-bold cursor-pointer ${
                    menuMusicMuted || sfxMuted
                      ? 'border-white/15 bg-white/5 text-white/45'
                      : 'border-[#ffd166]/45 bg-[#ffd166]/15 text-[#ffd166]'
                  }`}
                >
                  <Music className="h-3.5 w-3.5" />
                  <span>Música</span>
                </button>
                <button
                  type="button"
                  onClick={toggleAppSfxMute}
                  className={`flex items-center justify-center gap-1 rounded-lg border py-1 text-[11px] font-bold cursor-pointer ${
                    sfxMuted
                      ? 'border-white/15 bg-white/5 text-[#ff8a8a]'
                      : 'border-[#5ee69a]/40 bg-[#5ee69a]/15 text-[#5ee69a]'
                  }`}
                >
                  {sfxMuted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                  <span>Audio</span>
                </button>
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
                  onClick={toggleAppMusicMute}
                  aria-label={menuMusicMuted ? 'Activar música' : 'Silenciar música'}
                  className={`flex h-7 w-7 items-center justify-center rounded-full border cursor-pointer ${
                    menuMusicMuted || sfxMuted
                      ? 'border-white/15 bg-white/10 text-white/45'
                      : 'border-[#ffd166]/60 bg-[#0b3b27] text-[#ffd166]'
                  }`}
                >
                  <Music className="h-3.5 w-3.5" />
                </button>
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
              <div className="mx-auto flex min-h-[calc(100dvh-150px)] max-w-[680px] flex-col justify-between gap-4 py-1 lg:min-h-0 lg:block lg:space-y-6">
                {/* Clean Unboxed Player Strip + Emblem */}
                <div className="flex flex-col items-center text-center pt-1">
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
                  <div className="mt-4 flex flex-col items-center">
                    <div className="relative flex h-20 w-20 items-center justify-center rounded-[26px] bg-gradient-to-b from-[#ffe89e] via-[#ffd166] to-[#b8760b] text-[#2a1b00] shadow-[0_7px_0_#7a4c04,0_14px_30px_rgba(0,0,0,0.45)]">
                      <Crown className="h-11 w-11 drop-shadow-sm" />
                    </div>
                    <div className="mt-2.5 font-display text-3xl font-black tracking-wide text-[#ffd166] drop-shadow-[0_3px_8px_rgba(0,0,0,0.65)] sm:text-4xl">
                      LUDO CASH
                    </div>
                    <div className="mt-1.5 flex items-center gap-3 text-sm font-extrabold tabular-nums">
                      <span className="inline-flex items-center gap-1.5 text-[#fff7e0]">
                        <CreditIcon className="h-4.5 w-4.5" />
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
                    className="group relative flex min-h-[178px] flex-col items-center justify-center gap-2.5 overflow-hidden rounded-[30px] border-t border-white/40 bg-gradient-to-b from-[#34d399] via-[#16a34a] to-[#15803d] px-4 py-7 text-white shadow-[0_8px_0_#0b4a22,0_16px_32px_rgba(0,0,0,0.45)] transition-transform active:translate-y-1 sm:min-h-[196px] cursor-pointer"
                  >
                    <div className="relative flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl border-2 border-[#ffd166]/90 bg-[#0d4f25] shadow-[0_6px_16px_rgba(0,0,0,0.4)] transition-transform group-hover:scale-105">
                      <div className="grid h-12 w-12 grid-cols-2 gap-1 rounded-xl bg-white/95 p-1">
                        <span className="rounded bg-[#009E49]" />
                        <span className="rounded bg-[#F59E0B]" />
                        <span className="rounded bg-[#DC0B2B]" />
                        <span className="rounded bg-[#0B5FFF]" />
                      </div>
                      <img
                        src={classicEmblemImg}
                        alt="Modo Clásico"
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                        className="absolute inset-0 h-full w-full object-cover"
                      />
                    </div>
                    <span className="text-xl font-black tracking-tight drop-shadow sm:text-2xl">
                      Clásico
                    </span>
                    <span className="rounded-full bg-black/20 px-3 py-0.5 text-xs font-extrabold text-white/95">
                      4 ★
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedPlayMode('timed_3');
                      setScreen('play');
                    }}
                    className="group relative flex min-h-[178px] flex-col items-center justify-center gap-2.5 overflow-hidden rounded-[30px] border-t border-red-400/35 bg-gradient-to-b from-[#7f1d1d] via-[#450a0a] to-[#140306] px-4 py-7 text-white shadow-[0_8px_0_#2b0509,0_16px_32px_rgba(0,0,0,0.6)] transition-transform active:translate-y-1 sm:min-h-[196px] cursor-pointer"
                  >
                    <div className="relative flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl border-2 border-[#ef4444]/80 bg-black/60 shadow-[0_0_16px_rgba(220,38,38,0.45)] transition-transform group-hover:scale-105">
                      <Skull className="h-8 w-8 text-[#fca5a5]" />
                      <img
                        src={survivalEmblemImg}
                        alt="Modo Supervivencia"
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                        className="absolute inset-0 h-full w-full object-cover"
                      />
                    </div>
                    <span className="text-lg font-black tracking-tight text-[#fff1f2] drop-shadow sm:text-xl">
                      Supervivencia
                    </span>
                    <span className="rounded-full border border-red-500/30 bg-black/35 px-3 py-0.5 text-xs font-extrabold text-[#fca5a5]">
                      3m · 5m · Sobrevive
                    </span>
                  </button>
                </div>

                {/* Enlarged 3D Image Game Dock */}
                <div className="space-y-3">
                  <div className="grid grid-cols-5 gap-2">
                    <button
                      type="button"
                      onClick={() => setScreen('shop')}
                      className="group flex min-h-[78px] flex-col items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-b from-[#38bdf8] to-[#0284c7] py-2.5 text-xs font-extrabold text-white shadow-[0_5px_0_#075985] active:translate-y-0.5 cursor-pointer"
                    >
                      <span className="relative flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl border border-white/55 bg-[#0369a1] shadow-md transition-transform group-hover:scale-105">
                        <Store className="h-5 w-5" />
                        <img
                          src={shopBtnImg}
                          alt="Tienda"
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
                          className="absolute inset-0 h-full w-full object-cover"
                        />
                      </span>
                      <span>Tienda</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setScreen('friends')}
                      className="group flex min-h-[78px] flex-col items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-b from-[#a78bfa] to-[#6d28d9] py-2.5 text-xs font-extrabold text-white shadow-[0_5px_0_#4c1d95] active:translate-y-0.5 cursor-pointer"
                    >
                      <span className="relative flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl border border-white/55 bg-[#5b21b6] shadow-md transition-transform group-hover:scale-105">
                        <Users className="h-5 w-5" />
                        <img
                          src={friendsBtnImg}
                          alt="Amigos"
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
                          className="absolute inset-0 h-full w-full object-cover"
                        />
                      </span>
                      <span>Amigos</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setScreen('wallet')}
                      className="group flex min-h-[78px] flex-col items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-b from-[#ffe89e] to-[#d99b1e] py-2.5 text-xs font-extrabold text-[#2a1b00] shadow-[0_5px_0_#8a5a05] active:translate-y-0.5 cursor-pointer"
                    >
                      <span className="relative flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl border border-[#7a4c04]/45 bg-[#b4780d] text-white shadow-md transition-transform group-hover:scale-105">
                        <Wallet className="h-5 w-5" />
                        <img
                          src={walletBtnImg}
                          alt="Caja"
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
                          className="absolute inset-0 h-full w-full object-cover"
                        />
                      </span>
                      <span>Caja</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setScreen('rank')}
                      className="group flex min-h-[78px] flex-col items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-b from-[#f43f5e] to-[#be123c] py-2.5 text-xs font-extrabold text-white shadow-[0_5px_0_#881337] active:translate-y-0.5 cursor-pointer"
                    >
                      <span className="relative flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl border border-[#ffd166]/70 bg-[#881337] shadow-md transition-transform group-hover:scale-105">
                        <Trophy className="h-5 w-5" />
                        <img
                          src={rankingBtnImg}
                          alt="Top"
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
                          className="absolute inset-0 h-full w-full object-cover"
                        />
                      </span>
                      <span>Top</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowHomeMore((v) => !v)}
                      aria-label="Más opciones"
                      className={`group flex min-h-[78px] flex-col items-center justify-center gap-1.5 rounded-2xl py-2.5 text-xs font-extrabold shadow-[0_5px_0_rgba(0,0,0,0.45)] active:translate-y-0.5 cursor-pointer ${
                        showHomeMore
                          ? 'bg-gradient-to-b from-[#ffe89e] to-[#d99b1e] text-[#2a1b00]'
                          : 'bg-gradient-to-b from-[#1e4d38] to-[#0d2d1f] text-white hover:from-[#265f46]'
                      }`}
                    >
                      <span
                        className={`flex h-10 w-10 items-center justify-center rounded-xl border shadow-md transition-transform group-hover:scale-105 ${
                          showHomeMore
                            ? 'border-[#7a4c04]/40 bg-white/35 text-[#2a1b00]'
                            : 'border-white/25 bg-black/35 text-[#ffd166]'
                        }`}
                      >
                        <MoreHorizontal className="h-5 w-5" />
                      </span>
                      <span>Más</span>
                    </button>
                  </div>

                  {/* Secondary Buttons revealed on tapping "Más" */}
                  {showHomeMore && (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setScreen('movements')}
                        className="flex min-h-[50px] items-center justify-center gap-2 rounded-2xl border border-white/12 bg-gradient-to-b from-black/35 to-black/55 py-2.5 text-xs font-bold text-[#bfe0cd] shadow-[0_4px_0_rgba(0,0,0,0.35)] hover:from-black/45 cursor-pointer"
                      >
                        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#ffd166]/20 text-[#ffd166]">
                          <ClipboardList className="h-4 w-4" />
                        </span>
                        <span>Movimientos</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowNotebook(true)}
                        className="flex min-h-[50px] items-center justify-center gap-2 rounded-2xl border border-white/12 bg-gradient-to-b from-black/35 to-black/55 py-2.5 text-xs font-bold text-[#ffd166] shadow-[0_4px_0_rgba(0,0,0,0.35)] hover:from-black/45 cursor-pointer"
                      >
                        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#ffd166]/20 text-[#ffd166]">
                          <BookOpen className="h-4 w-4" />
                        </span>
                        <span>Guía</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* PLAY LOBBY */}
            {screen === 'play' && (
              <PlayLobby
                user={currentUser}
                allUsers={directoryUsers}
                isCloudMode={isCloudMode}
                roomBusy={roomBusy}
                preselectedInvites={preselectedInvites}
                initialGameMode={selectedPlayMode}
                onGoFriends={() => setScreen('friends')}
                onGoShop={() => setScreen('shop')}
                onJoinRoomCode={handleJoinRoomCode}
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
                      Solicita tu retiro por WhatsApp indicando tu ID (<b className="text-white">{currentUser.playerId}</b>) y tu Yape (10 Créditos = S/ 1.00). El promotor descontará los Créditos y enviará tu Yape.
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

            {/* ACCOUNT / PROFILE & ACHIEVEMENTS */}
            {screen === 'account' && (() => {
              const xpTotal = currentUser.wins * 40 + currentUser.played * 15;
              const playerLevel = Math.floor(xpTotal / 100) + 1;
              const xpInLevel = xpTotal % 100;
              const winRate =
                currentUser.played > 0
                  ? Math.round((currentUser.wins / currentUser.played) * 100)
                  : 0;
              const totalCreditsWon = currentUser.movs
                .filter((m) => m.result === 'ganada')
                .reduce((s, m) => s + Math.max(0, m.amount), 0);
              const collectionCount =
                currentUser.unlockedBoards.length +
                currentUser.unlockedPieces.length +
                currentUser.unlockedDice.length +
                (currentUser.unlockedMusic?.length ?? 1);
              const usedNames = currentUser.nameChangesUsed ?? 0;
              const freeNamesLeft = Math.max(0, APP_CFG.freeNameChanges - usedNames);

              const achievements = [
                {
                  id: 'first_win',
                  icon: '🏆',
                  title: 'Primera Victoria',
                  desc: 'Gana tu primera partida',
                  val: currentUser.wins,
                  target: 1,
                },
                {
                  id: 'streak_10',
                  icon: '🔥',
                  title: 'Campeón Dorado',
                  desc: 'Alcanza 10 victorias',
                  val: currentUser.wins,
                  target: 10,
                },
                {
                  id: 'veteran_25',
                  icon: '🎲',
                  title: 'Veterano de Mesa',
                  desc: 'Juega 25 partidas',
                  val: currentUser.played,
                  target: 25,
                },
                {
                  id: 'collector',
                  icon: '🎨',
                  title: 'Coleccionista',
                  desc: 'Desbloquea 6 diseños',
                  val: currentUser.unlockedBoards.length + currentUser.unlockedPieces.length,
                  target: 6,
                },
                {
                  id: 'music_fan',
                  icon: '🎵',
                  title: 'Melómano',
                  desc: 'Obtén 2 melodías',
                  val: currentUser.unlockedMusic?.length ?? 1,
                  target: 2,
                },
                {
                  id: 'social',
                  icon: '🤝',
                  title: 'Mesa Completa',
                  desc: 'Agrega 3 amigos',
                  val: currentUser.friends.length,
                  target: 3,
                },
              ];

              return (
                <div className="mx-auto max-w-[740px] space-y-3">
                  {/* Profile | Logros Segmented Bar */}
                  <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-white/15 bg-black/35 p-1">
                    {(
                      [
                        { id: 'perfil', label: 'Perfil', icon: <User className="h-4 w-4" /> },
                        { id: 'logros', label: 'Logros', icon: <Award className="h-4 w-4" /> },
                      ] as const
                    ).map((t) => {
                      const active = accountTab === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setAccountTab(t.id)}
                          className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                            active
                              ? 'bg-gradient-to-b from-[#ffe89e] to-[#d99b1e] text-[#2a1b00] shadow'
                              : 'text-[#bfe0cd] hover:text-white'
                          }`}
                        >
                          {t.icon}
                          <span>{t.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {accountTab === 'perfil' ? (
                    <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                      {/* Left Column: Avatar, Name, Reference ID, Level & Stats */}
                      <div className="space-y-3 rounded-[22px] border border-[#ffd166]/35 bg-gradient-to-b from-[#0d3b27]/95 to-[#061e13]/95 p-4 shadow-xl">
                        {/* Player Hero Header */}
                        <div className="flex items-center gap-3.5">
                          <div className="relative h-16 w-16 shrink-0">
                            {currentUser.photoURL ? (
                              <img
                                src={currentUser.photoURL}
                                alt={effectiveUsername}
                                referrerPolicy="no-referrer"
                                className="h-16 w-16 rounded-2xl border-2 border-[#ffd166] object-cover shadow-md"
                              />
                            ) : (
                              <div className="flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-[#ffd166] bg-gradient-to-b from-[#ffe89e] to-[#b8760b] text-[#2a1b00] shadow-md">
                                <Crown className="h-8 w-8" />
                              </div>
                            )}
                            <span
                              title="Perú"
                              className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full border border-white/40 bg-[#082519] text-xs shadow"
                            >
                              🇵🇪
                            </span>
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <h2 className="truncate text-lg font-black text-white">
                                {effectiveUsername}
                              </h2>
                              <button
                                type="button"
                                onClick={() => {
                                  setNameDraft(effectiveUsername);
                                  setEditingName((v) => !v);
                                }}
                                aria-label="Editar nombre"
                                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-[#ffd166] hover:bg-white/20 cursor-pointer"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                              </button>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleCopyId(currentUser.playerId)}
                              className="mt-1 inline-flex items-center gap-1.5 rounded-lg bg-black/35 px-2 py-0.5 font-mono text-[11px] font-bold text-[#ffd166] hover:bg-black/50 cursor-pointer"
                            >
                              <span className="text-[#bfe0cd]">Ref:</span>
                              <span>{currentUser.playerId}</span>
                              <Copy className="h-3 w-3" />
                            </button>
                          </div>
                        </div>

                        {/* Inline Name Editor (2 free, then 20 Cr) */}
                        {editingName && (
                          <div className="space-y-2 rounded-2xl border border-[#ffd166]/45 bg-black/40 p-3">
                            <div className="flex items-center justify-between gap-2 text-[11px]">
                              <span className="font-bold text-white">Cambiar nombre</span>
                              {freeNamesLeft > 0 ? (
                                <span className="rounded-full bg-[#5ee69a]/15 px-2 py-0.5 font-extrabold text-[#5ee69a]">
                                  Gratis ({freeNamesLeft}/2)
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 rounded-full bg-[#ffd166]/15 px-2 py-0.5 font-extrabold text-[#ffd166]">
                                  <CreditIcon className="h-3 w-3" />
                                  <span>{formatCreditsLabel(APP_CFG.nameChangeCostCents)}</span>
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5">
                              <input
                                type="text"
                                maxLength={24}
                                value={nameDraft}
                                onChange={(e) => setNameDraft(e.target.value)}
                                placeholder="Nuevo nombre..."
                                className="min-h-[38px] flex-1 rounded-xl border border-white/15 bg-black/45 px-3 text-xs font-bold text-white outline-none focus:border-[#ffd166]"
                              />
                              <button
                                type="button"
                                disabled={nameSaving}
                                onClick={handleChangeUsername}
                                className="flex min-h-[38px] items-center gap-1 rounded-xl bg-gradient-to-b from-[#34d399] to-[#15803d] px-3 text-xs font-black text-white disabled:opacity-50 cursor-pointer"
                              >
                                <Check className="h-3.5 w-3.5" />
                                <span>Guardar</span>
                              </button>
                            </div>
                          </div>
                        )}

                        {/* Level & XP Bar */}
                        <div className="rounded-2xl border border-white/10 bg-black/30 p-3">
                          <div className="flex items-center justify-between text-xs font-extrabold">
                            <span className="inline-flex items-center gap-1 text-[#ffd166]">
                              <span>★</span>
                              <span>Nivel {playerLevel}</span>
                            </span>
                            <span className="text-[#bfe0cd] tabular-nums">{xpInLevel} / 100 XP</span>
                          </div>
                          <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-black/50">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-[#34d399] via-[#ffd166] to-[#f59e0b]"
                              style={{ width: `${Math.max(8, xpInLevel)}%` }}
                            />
                          </div>
                        </div>

                        {/* Estadísticas Card */}
                        <div>
                          <div className="mb-2 flex items-center justify-between">
                            <span className="text-xs font-black tracking-wide text-[#ffd166] uppercase">
                              Estadísticas
                            </span>
                            <span className="text-[11px] font-bold text-[#bfe0cd]">
                              Colección: {collectionCount} diseños
                            </span>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <div className="rounded-xl bg-black/30 p-2.5">
                              <div className="text-[10px] text-[#bfe0cd]">Ganancias totales</div>
                              <div className="mt-0.5 flex items-center gap-1 text-sm font-black text-[#5ee69a] tabular-nums">
                                <CreditIcon className="h-3.5 w-3.5" />
                                <span>{formatCreditsLabel(totalCreditsWon)}</span>
                              </div>
                            </div>
                            <div className="rounded-xl bg-black/30 p-2.5">
                              <div className="text-[10px] text-[#bfe0cd]">Proporción victorias</div>
                              <div className="mt-0.5 text-sm font-black text-[#ffd166] tabular-nums">
                                {winRate}%
                              </div>
                            </div>
                            <div className="rounded-xl bg-black/30 p-2.5">
                              <div className="text-[10px] text-[#bfe0cd]">Partidas ganadas</div>
                              <div className="mt-0.5 text-sm font-black text-white tabular-nums">
                                🏆 {currentUser.wins}
                              </div>
                            </div>
                            <div className="rounded-xl bg-black/30 p-2.5">
                              <div className="text-[10px] text-[#bfe0cd]">Partidas jugadas</div>
                              <div className="mt-0.5 text-sm font-black text-white tabular-nums">
                                🎲 {currentUser.played}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Right Column: KYC, Limits, Admin & Logout */}
                      <div className="space-y-3">
                        <div className="rounded-[20px] border border-white/15 bg-white/[0.08] p-4 backdrop-blur-sm">
                          <div className="flex items-center justify-between text-xs">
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

                        <div className="rounded-[20px] border border-white/15 bg-white/[0.08] p-4 backdrop-blur-sm">
                          <div className="flex items-center justify-between gap-2">
                            <div className="text-xs">
                              <div className="font-bold text-white">Pausar apuestas</div>
                              <div className="text-[11px] text-[#bfe0cd]">
                                {currentUser.excludedUntil > Date.now()
                                  ? `Hasta ${new Date(currentUser.excludedUntil).toLocaleDateString('es-PE')}`
                                  : 'Límite recarga: 10,000 Cr/día'}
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
                  ) : (
                    /* Logros Tab */
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {achievements.map((ach) => {
                        const unlocked = ach.val >= ach.target;
                        const pct = Math.min(100, Math.round((ach.val / ach.target) * 100));
                        return (
                          <div
                            key={ach.id}
                            className={`flex items-center gap-3 rounded-2xl border p-3.5 ${
                              unlocked
                                ? 'border-[#ffd166]/70 bg-gradient-to-r from-[#244a1f]/90 to-[#0e3221]/90 shadow-lg'
                                : 'border-white/12 bg-black/35 opacity-80'
                            }`}
                          >
                            <span
                              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-2xl ${
                                unlocked ? 'bg-[#ffd166]/20 ring-1 ring-[#ffd166]' : 'bg-white/10 grayscale'
                              }`}
                            >
                              {ach.icon}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="truncate text-sm font-black text-white">{ach.title}</span>
                                <span className="text-[11px] font-extrabold text-[#ffd166] tabular-nums">
                                  {Math.min(ach.val, ach.target)}/{ach.target}
                                </span>
                              </div>
                              <div className="text-[11px] text-[#bfe0cd]">{ach.desc}</div>
                              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-black/50">
                                <div
                                  className={`h-full rounded-full ${
                                    unlocked ? 'bg-[#5ee69a]' : 'bg-[#ffd166]'
                                  }`}
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })()}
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
          playerName={effectiveUsername}
          hostPlayerId={currentUser.playerId}
          currentUid={fbUser?.uid}
          roomId={activeMatch.roomId}
          initialRoom={activeMatch.initialRoom}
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
          equippedMusic={currentUser.equippedMusic}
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

      {/* REAL-TIME WAITING ROOM MODAL */}
      {waitingRoom && !activeMatch && (
        <div className="fixed inset-0 z-[75] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-[410px] space-y-4 rounded-[26px] border-2 border-[#ffd166] bg-gradient-to-b from-[#134e32] to-[#082417] p-6 text-center shadow-2xl">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ffd166]/20 text-[#ffd166]">
              {waitingRoom.mode === 'friends' ? (
                <Users className="h-6 w-6" />
              ) : (
                <Globe className="h-6 w-6 animate-pulse" />
              )}
            </div>
            <div>
              <h2 className="text-xl font-black text-white">
                {waitingRoom.mode === 'friends' ? 'Sala Privada de Amigos' : 'Buscando Jugadores...'}
              </h2>
              <p className="mt-1 text-xs text-[#bfe0cd]">
                {waitingRoom.gameMode === 'timed_3'
                  ? 'Supervivencia 3m'
                  : waitingRoom.gameMode === 'timed_5'
                    ? 'Supervivencia 5m'
                    : 'Clásico'}{' '}
                · {waitingRoom.playerCount}P ·{' '}
                {waitingRoom.betKind === 'cash'
                  ? formatCreditsLabel(waitingRoom.stakeAmount)
                  : waitingRoom.betKind === 'coins'
                    ? `🪙 ${waitingRoom.stakeAmount}`
                    : 'Libre'}
              </p>
            </div>

            <div className="rounded-2xl border border-[#ffd166]/45 bg-black/40 p-3">
              <div className="text-[10px] font-bold tracking-wider text-[#bfe0cd] uppercase">
                Código de sala
              </div>
              <div className="mt-1 flex items-center justify-center gap-2">
                <span className="font-mono text-2xl font-black tracking-[0.2em] text-[#ffd166]">
                  {waitingRoom.roomCode}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopyText('Código de sala', waitingRoom.roomCode)}
                  className="inline-flex items-center gap-1 rounded-xl bg-[#ffd166] px-2.5 py-1 text-[11px] font-black text-[#2a1b00] cursor-pointer"
                >
                  <Copy className="h-3 w-3" />
                  <span>Copiar</span>
                </button>
              </div>
            </div>

            <div className="space-y-1.5 text-left">
              {Array.from({ length: waitingRoom.playerCount }).map((_, idx) => {
                const seat = waitingRoom.seats[idx];
                return (
                  <div
                    key={idx}
                    className={`flex items-center justify-between rounded-xl px-3 py-2 text-xs font-bold ${
                      seat ? 'bg-white/12 text-white' : 'border border-dashed border-white/20 bg-black/25 text-white/50'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span>{seat ? seat.avatar : '⏳'}</span>
                      <span>{seat ? seat.name : `Esperando jugador ${idx + 1}...`}</span>
                    </span>
                    {!seat && <Loader2 className="h-3.5 w-3.5 animate-spin text-[#ffd166]" />}
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleCancelWaitingRoom}
              className="flex min-h-[44px] w-full items-center justify-center rounded-2xl border border-white/20 bg-white/10 text-xs font-bold text-white hover:bg-white/15 cursor-pointer"
            >
              Cancelar y salir
            </button>
          </div>
        </div>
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
                  <b className="text-[#1f1409]">Clásico y Supervivencia 3m / 5m</b>
                  <p className="text-xs text-[#5c4328]">
                    Gana llegando con 4 fichas o sobrevive eliminando rivales 💀 antes que acabe el reloj.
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
                  <b className="text-[#1f1409]">Tienda Temática</b>
                  <p className="text-xs text-[#5c4328]">
                    Tableros, fichas y dados 3D: Mundiales, Banderas, Deportes, Anime y Pelis.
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
