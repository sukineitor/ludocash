import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  Check,
  ClipboardList,
  Copy,
  Crown,
  Dices,
  Disc3,
  Edit3,
  ExternalLink,
  Globe,
  Hand,
  Home,
  Loader2,
  MessageCircle,
  Music,
  PauseCircle,
  ShieldCheck,
  SkipForward,
  Sparkles,
  Target,
  Trophy,
  User,
  Users,
  Volume2,
  VolumeX,
  Wallet,
  X,
} from 'lucide-react';
import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import ludoCoverImg from './assets/images/ludo_gold_cover_1797350140789.jpg';
import { AdminConsole } from './components/AdminConsole';
import { ClawMachineView } from './components/ClawMachineView';
import { CreditIcon } from './components/CreditIcon';
import { DiceBetGameView } from './components/DiceBetGameView';
import { FriendsScreen } from './components/FriendsScreen';
import { GameView } from './components/GameView';
import { LoadingSplash } from './components/LoadingSplash';
import { PlayLobby } from './components/PlayLobby';
import { PromoterChatBubble } from './components/PromoterChatBubble';
import { ShopScreen } from './components/ShopScreen';
import { Snowfall } from './components/Snowfall';
import { TaiwanBingoView } from './components/TaiwanBingoView';
import { WheelBetView } from './components/WheelBetView';
import { ADMIN_EMAIL, auth, googleProvider } from './firebase';
import {
  addCloudMovement,
  cancelWaitingMatchRoom,
  claimCancelledRoomRefund,
  claimCloudMissionReward,
  createMatchRoom,
  DEFAULT_PROMOTER_CONFIG,
  ensureFirebaseUserAccount,
  fetchPromoterConfig,
  fetchPublicProfiles,
  findOrCreateOnlineMatchRoom,
  finishCloudMatchAndClaim,
  joinMatchRoomTransaction,
  peekMatchRoom,
  publishCloudLiveBet,
  recordCloudHouseCommission,
  settleCloudArcadeRound,
  startCloudArcadeRound,
  subscribeMatchRoom,
  subscribeUserAccount,
  subscribeUserMovements,
  updateCloudLiveBet,
  updateCloudUserFields,
} from './services/firestoreService';
import {
  AppScreen,
  ArcadeGameType,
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
  formatCoins,
  formatCredits,
  formatCreditsLabel,
  formatDateShort,
  hydrateUserAccount,
  loadDB,
  loadLocalHouseFeePct,
  loadSession,
  recordLocalHouseCommission,
  roundCurrency,
  saveDB,
  saveSession,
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
  const [walletTab, setWalletTab] = useState<'deposit' | 'withdraw'>('deposit');
  const [showPauseMenu, setShowPauseMenu] = useState(false);
  const [loadingGame, setLoadingGame] = useState<'ludo' | ArcadeGameType | null>(null);

  const handleOpenLudo = (mode: GameMode) => {
    setLoadingGame('ludo');
    window.setTimeout(() => {
      setLoadingGame(null);
      setSelectedPlayMode(mode);
      setScreen('play');
    }, 550);
  };

  const handleOpenClaw = () => {
    setLoadingGame('claw');
    window.setTimeout(() => {
      setLoadingGame(null);
      setScreen('garra');
    }, 550);
  };

  const handleOpenTaiwanBingo = () => {
    setLoadingGame('taiwan_bingo');
    window.setTimeout(() => {
      setLoadingGame(null);
      setScreen('bingo');
    }, 550);
  };

  const handleOpenDice = () => {
    setLoadingGame('dice');
    window.setTimeout(() => {
      setLoadingGame(null);
      setScreen('dados');
    }, 550);
  };

  const handleOpenWheel = () => {
    setLoadingGame('wheel');
    window.setTimeout(() => {
      setLoadingGame(null);
      setScreen('rueda');
    }, 550);
  };

  // Active Match, Waiting Room & Profile Tabs
  const [selectedPlayMode, setSelectedPlayMode] = useState<GameMode>('classic');
  const [activeMatch, setActiveMatch] = useState<ActiveMatch | null>(null);
  const [waitingRoom, setWaitingRoom] = useState<MatchRoom | null>(null);
  const [roomBusy, setRoomBusy] = useState(false);
  const [preselectedInvites, setPreselectedInvites] = useState<FriendInviteTarget[]>([]);
  const [sfxMuted, setSfxMuted] = useState(() => sound.isMuted());
  const [menuMusicMuted, setMenuMusicMuted] = useState(() => sound.isMusicMuted());
  const [musicVolume, setMusicVolume] = useState(() => sound.getMusicVolume());
  const [audioMenuOpen, setAudioMenuOpen] = useState(false);
  const [accountTab, setAccountTab] = useState<'perfil' | 'logros'>('perfil');
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  const [nameSaving, setNameSaving] = useState(false);

  // Subscribe to Firebase Auth readiness & standalone redirect fallback result
  useEffect(() => {
    getRedirectResult(auth).catch((err) => {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/unauthorized-domain') {
        const host = typeof window !== 'undefined' ? window.location.hostname : '';
        setAuthErr(`El dominio "${host}" aún no está autorizado en Firebase Authentication.`);
      }
    });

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
        setSessionUser(null);
        saveSession(null);
        setShowAdminConsole(false);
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

  useEffect(() => {
    if (!isGoogleAdmin && showAdminConsole) {
      setShowAdminConsole(false);
    }
  }, [isGoogleAdmin, showAdminConsole]);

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

  // Global first-gesture audio unlock & start randomized MP3 soundtrack immediately from splash
  useEffect(() => {
    sound.startBackgroundMusic();
    const unlock = () => sound.unlockAudio();
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('touchstart', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('touchstart', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  // Re-sync mute/volume toggles after returning from a match
  useEffect(() => {
    if (!activeMatch) {
      setSfxMuted(sound.isMuted());
      setMenuMusicMuted(sound.isMusicMuted());
      setMusicVolume(sound.getMusicVolume());
    }
  }, [activeMatch]);

  // Keep randomized MP3 soundtrack active across screens (pauses automatically on tab hide / screen off)
  useEffect(() => {
    if (showAdminConsole) {
      sound.stopMusic();
    } else {
      sound.startBackgroundMusic();
    }
  }, [showAdminConsole]);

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
    if (!next) {
      if (musicVolume <= 0) {
        sound.setMusicVolume(0.28);
        setMusicVolume(0.28);
      }
      sound.unlockAudio();
    }
  };

  const handleMusicVolumeChange = (nextVol: number) => {
    const clamped = Math.max(0, Math.min(1, nextVol));
    sound.setMusicVolume(clamped);
    setMusicVolume(clamped);
    if (clamped > 0 && menuMusicMuted) {
      sound.setMusicMuted(false);
      setMenuMusicMuted(false);
    }
    if (clamped > 0 && sfxMuted) {
      sound.setMuted(false);
      setSfxMuted(false);
    }
    sound.unlockAudio();
  };

  const handleNextMusicTrack = () => {
    if (menuMusicMuted) {
      sound.setMusicMuted(false);
      setMenuMusicMuted(false);
    }
    if (musicVolume <= 0) {
      sound.setMusicVolume(0.28);
      setMusicVolume(0.28);
    }
    sound.unlockAudio();
    const title = sound.skipBackgroundTrack();
    showToast(`🎵 ${title}`);
  };

  // Auth actions (Google Sign-In primary + standalone mobile redirect fallback)
  const handleGoogleSignIn = async () => {
    setAuthErr('');
    setAuthBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
      setScreen('home');
      showToast('👑 ¡Bienvenido a LUCK CASH!');
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      const msg = err instanceof Error ? err.message : '';

      if (code === 'auth/popup-closed-by-user' || msg.includes('popup-closed-by-user')) {
        return;
      }

      const isStandaloneWindow = typeof window !== 'undefined' && window.self === window.top;
      if (
        isStandaloneWindow &&
        (code === 'auth/popup-blocked' ||
          code === 'auth/operation-not-supported-in-this-environment' ||
          msg.includes('popup-blocked'))
      ) {
        try {
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch (redirErr) {
          const rCode = (redirErr as { code?: string })?.code || '';
          if (rCode === 'auth/unauthorized-domain') {
            setAuthErr(
              `El dominio "${window.location.hostname}" no está autorizado en Firebase Auth.`
            );
            return;
          }
        }
      }

      if (code === 'auth/unauthorized-domain' || msg.includes('unauthorized-domain')) {
        const host = typeof window !== 'undefined' ? window.location.hostname : 'este dominio';
        setAuthErr(
          `El dominio "${host}" no está autorizado en Firebase Auth (agrégalo en Authorized domains).`
        );
      } else if (code === 'auth/popup-blocked' || msg.includes('popup-blocked')) {
        setAuthErr('Tu navegador bloqueó la ventana de Google. Permite ventanas emergentes e intenta de nuevo.');
      } else if (code === 'auth/network-request-failed') {
        setAuthErr('Sin conexión con Google. Revisa tu internet e intenta de nuevo.');
      } else {
        setAuthErr('No se pudo conectar con Google. Intenta de nuevo.');
      }
    } finally {
      setAuthBusy(false);
    }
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

  const handleStartArcadeRound = useCallback(
    async (
      gameType: ArcadeGameType,
      params: { betKind: 'coins' | 'cash'; stakeAmount: number; summary: string }
    ): Promise<string | null> => {
      if (!currentUser) return null;
      const stake = Math.round(params.stakeAmount);
      if (isCloudMode && fbUser) {
        const gameId = await startCloudArcadeRound({
          uid: fbUser.uid,
          gameType,
          betKind: params.betKind,
          stakeAmount: stake,
          summary: params.summary,
        });
        void publishCloudLiveBet({
          betId: gameId,
          uid: fbUser.uid,
          username: effectiveUsername,
          gameType,
          betKind: params.betKind,
          stakeAmount: stake,
          detail: params.summary,
        });
        return gameId;
      }
      if (!sessionUser) return null;
      if (params.betKind === 'cash') {
        if (currentUser.excludedUntil > Date.now()) {
          throw new Error('Tus apuestas en Créditos están pausadas.');
        }
        if (Math.floor(currentUser.balance) < stake) {
          throw new Error('Créditos insuficientes.');
        }
      } else if (Math.floor(currentUser.coins) < stake) {
        throw new Error('Monedas insuficientes.');
      }
      updateDB((draft) => {
        const u = draft.users[sessionUser];
        if (!u) return;
        if (params.betKind === 'cash') {
          u.balance = Math.max(0, Math.floor(u.balance) - stake);
        } else {
          u.coins = Math.max(0, Math.floor(u.coins) - stake);
        }
      });
      return `LARC-${Date.now()}`;
    },
    [currentUser, isCloudMode, fbUser, effectiveUsername, sessionUser, updateDB]
  );

  const handleSettleArcadeRound = useCallback(
    async (
      gameType: ArcadeGameType,
      params: {
        roundId: string;
        betKind: 'coins' | 'cash';
        stakeAmount: number;
        outcome: 'won' | 'lost';
        multiplierBps: number;
        payoutAmount: number;
        coinReward?: number;
        summary: string;
      }
    ): Promise<void> => {
      if (!currentUser) return;
      const stake = Math.round(params.stakeAmount);
      const label =
        gameType === 'claw'
          ? 'Garra Gold'
          : gameType === 'taiwan_bingo'
            ? 'Bingo Taiwanés'
            : gameType === 'dice'
              ? 'Dados de Oro'
              : 'Rueda Imperial';

      if (isCloudMode && fbUser) {
        const res = await settleCloudArcadeRound({
          gameId: params.roundId,
          uid: fbUser.uid,
          playerId: currentUser.playerId,
          outcome: params.outcome,
          multiplierBps: params.multiplierBps,
          payoutAmount: params.payoutAmount,
          coinReward: params.coinReward,
          summary: params.summary,
        });
        const actualPayout = Math.round(res.payoutAmount);
        const actualCoinReward = Math.round(res.coinReward || 0);
        const wonAny = actualPayout > 0 || actualCoinReward > 0;
        const multInt = Math.max(1, Math.round(res.multiplierBps / 100));
        const multTxt = `${multInt}×`;

        void updateCloudLiveBet({
          betId: params.roundId,
          status: wonAny ? 'won' : 'lost',
          multiplierBps: wonAny ? res.multiplierBps : 0,
          payoutAmount: actualPayout > 0 ? actualPayout : actualCoinReward,
          detail: params.summary,
        });

        if (params.betKind === 'cash') {
          if (actualCoinReward > 0) {
            void addCloudMovement(fbUser.uid, {
              kind: 'partida',
              title: `${label} (+${formatCoins(actualCoinReward)} 🪙)`,
              detail: `${params.summary} · jugada ${formatCreditsLabel(stake)}`,
              amount: -stake,
              amount0: 0,
              result: 'ganada',
              status: 'paid',
              coinsEarned: actualCoinReward,
              coinDelta: actualCoinReward,
            });
          } else {
            void addCloudMovement(fbUser.uid, {
              kind: 'partida',
              title: wonAny ? `${label} (${multTxt})` : label,
              detail: params.summary,
              amount: wonAny ? actualPayout - stake : -stake,
              amount0: 0,
              result: wonAny ? 'ganada' : 'perdida',
              status: 'paid',
            });
          }
          void recordCloudHouseCommission({
            uid: fbUser.uid,
            playerId: currentUser.playerId,
            username: effectiveUsername,
            entryType: gameType,
            mode: gameType,
            playerCount: 1,
            stakeCents: stake,
            potCents: stake,
            prizeCents: actualPayout,
            feeCents: Math.round((stake * 3) / 100),
            feePct: 3,
            won: wonAny,
          });
        } else {
          const deltaCoins = (wonAny ? actualPayout : 0) - stake;
          void addCloudMovement(fbUser.uid, {
            kind: 'partida',
            title: wonAny ? `${label} (${multTxt})` : label,
            detail: `${params.summary} · apuesta 🪙 ${formatCoins(stake)}`,
            amount: 0,
            amount0: 0,
            result: wonAny ? 'ganada' : 'perdida',
            status: 'paid',
            coinsEarned: wonAny ? actualPayout : 0,
            coinDelta: deltaCoins,
          });
        }
        return;
      }

      if (!sessionUser) return;
      const cleanPayout = params.outcome === 'won' ? Math.round(params.payoutAmount) : 0;
      const cleanCoinReward =
        gameType === 'claw' && params.outcome === 'won'
          ? Math.round(params.coinReward || 0)
          : 0;
      const wonAny = cleanPayout > 0 || cleanCoinReward > 0;
      const multInt = Math.max(1, Math.round(params.multiplierBps / 100));
      const multTxt = `${multInt}×`;

      updateDB((draft) => {
        const u = draft.users[sessionUser];
        if (!u) return;
        u.played += 1;
        if (wonAny) u.wins += 1;
        if (gameType === 'claw') u.clawPlayed = (u.clawPlayed || 0) + 1;
        else if (gameType === 'taiwan_bingo') u.bingoPlayed = (u.bingoPlayed || 0) + 1;
        else u.arcadePlayed = (u.arcadePlayed || 0) + 1;

        if (params.betKind === 'cash') {
          if (cleanPayout > 0) u.balance = Math.floor(u.balance) + cleanPayout;
          if (cleanCoinReward > 0) u.coins = Math.floor(u.coins || 0) + cleanCoinReward;

          addMovement(u, {
            kind: 'partida',
            title:
              cleanCoinReward > 0
                ? `${label} (+${formatCoins(cleanCoinReward)} 🪙)`
                : wonAny
                  ? `${label} (${multTxt})`
                  : label,
            detail: params.summary,
            amount: cleanPayout > 0 ? cleanPayout - stake : -stake,
            amount0: 0,
            result: wonAny ? 'ganada' : 'perdida',
            status: 'paid',
            ...(cleanCoinReward > 0
              ? { coinsEarned: cleanCoinReward, coinDelta: cleanCoinReward }
              : {}),
          });
          recordLocalHouseCommission({
            uid: sessionUser,
            playerId: u.playerId,
            username: effectiveUsername,
            entryType: gameType,
            mode: gameType,
            playerCount: 1,
            stakeCents: stake,
            potCents: stake,
            prizeCents: cleanPayout,
            feeCents: Math.round((stake * 3) / 100),
            feePct: 3,
            won: wonAny,
          });
        } else {
          if (cleanPayout > 0) u.coins = Math.floor(u.coins || 0) + cleanPayout;
          const deltaCoins = cleanPayout - stake;
          addMovement(u, {
            kind: 'partida',
            title: wonAny ? `${label} (${multTxt})` : label,
            detail: `${params.summary} · apuesta 🪙 ${formatCoins(stake)}`,
            amount: 0,
            amount0: 0,
            result: wonAny ? 'ganada' : 'perdida',
            status: 'paid',
            coinsEarned: cleanPayout,
            coinDelta: deltaCoins,
          });
        }
      });
    },
    [currentUser, isCloudMode, fbUser, effectiveUsername, sessionUser, updateDB]
  );

  const handleClaimMission = useCallback(
    async (missionId: string, rewardCoins: number, title: string) => {
      if (!currentUser) return;
      const already = (currentUser.claimedMissions || []).includes(missionId);
      if (already) return;
      const reward = Math.max(1, Math.min(500, Math.round(rewardCoins)));

      if (isCloudMode && fbUser) {
        const applied = await claimCloudMissionReward({
          uid: fbUser.uid,
          missionId,
          rewardCoins: reward,
        });
        if (applied) {
          void addCloudMovement(fbUser.uid, {
            kind: 'mision',
            title: `Misión: ${title}`,
            detail: 'Recompensa completada',
            amount: 0,
            amount0: 0,
            status: 'paid',
            coinsEarned: reward,
            coinDelta: reward,
          });
          sound.playWin();
          showToast(`🎁 ¡Reclamaste +${formatCoins(reward)} 🪙!`);
        }
        return;
      }

      if (!sessionUser) return;
      updateDB((draft) => {
        const u = draft.users[sessionUser];
        if (!u) return;
        const prev = u.claimedMissions || [];
        if (prev.includes(missionId)) return;
        u.claimedMissions = [...prev, missionId];
        u.coins = Math.floor(u.coins || 0) + reward;
        addMovement(u, {
          kind: 'mision',
          title: `Misión: ${title}`,
          detail: 'Recompensa completada',
          amount: 0,
          amount0: 0,
          status: 'paid',
          coinsEarned: reward,
          coinDelta: reward,
        });
      });
      sound.playWin();
      showToast(`🎁 ¡Reclamaste +${formatCoins(reward)} 🪙!`);
    },
    [currentUser, isCloudMode, fbUser, sessionUser, updateDB, showToast]
  );

  const sidebarGamesNav: { id: AppScreen; label: string; icon: React.ReactNode }[] = [
    { id: 'home', label: 'Inicio', icon: <Home className="h-4.5 w-4.5" /> },
    { id: 'garra', label: 'Garra Gold', icon: <Hand className="h-4.5 w-4.5" /> },
    { id: 'bingo', label: 'Bingo Taiwanés', icon: <Target className="h-4.5 w-4.5" /> },
    { id: 'dados', label: 'Dados de Oro', icon: <Dices className="h-4.5 w-4.5" /> },
    { id: 'rueda', label: 'Rueda Imperial', icon: <Disc3 className="h-4.5 w-4.5" /> },
    { id: 'play', label: 'Ludo Gold', icon: <Crown className="h-4.5 w-4.5" /> },
  ];

  const sidebarClubNav: { id: AppScreen; label: string; icon: React.ReactNode }[] = [
    { id: 'wallet', label: 'Billetera', icon: <Wallet className="h-4.5 w-4.5" /> },
    { id: 'friends', label: 'Amigos', icon: <Users className="h-4.5 w-4.5" /> },
    { id: 'rank', label: 'Ranking', icon: <Trophy className="h-4.5 w-4.5" /> },
    { id: 'movements', label: 'Movimientos', icon: <ClipboardList className="h-4.5 w-4.5" /> },
    { id: 'account', label: 'Cuenta', icon: <User className="h-4.5 w-4.5" /> },
  ];

  const mobileBottomNav: { id: AppScreen; label: string; icon: React.ReactNode }[] = [
    { id: 'home', label: 'Inicio', icon: <Home className="h-5 w-5" /> },
    { id: 'wallet', label: 'Caja', icon: <Wallet className="h-5 w-5" /> },
    { id: 'rank', label: 'Top', icon: <Trophy className="h-5 w-5" /> },
    { id: 'account', label: 'Cuenta', icon: <User className="h-5 w-5" /> },
  ];

  const rankedUsers = useMemo(() => {
    return Object.entries(directoryUsers).sort(
      (a, b) => b[1].wins - a[1].wins || a[1].played - b[1].played
    );
  }, [directoryUsers]);

  const communityNames = useMemo(() => {
    return Object.keys(directoryUsers);
  }, [directoryUsers]);

  const loadingGameMeta = useMemo(() => {
    switch (loadingGame) {
      case 'claw':
        return { title: 'CARGANDO GARRA GOLD…', emoji: '🪝', img: null, alt: 'Garra Gold' };
      case 'taiwan_bingo':
        return {
          title: 'CARGANDO BINGO TAIWANÉS…',
          emoji: '🍒',
          img: null,
          alt: 'Bingo Taiwanés',
        };
      case 'dice':
        return { title: 'CARGANDO DADOS DE ORO…', emoji: '🎲', img: null, alt: 'Dados de Oro' };
      case 'wheel':
        return {
          title: 'CARGANDO RUEDA IMPERIAL…',
          emoji: '🎡',
          img: null,
          alt: 'Rueda Imperial',
        };
      case 'ludo':
      default:
        return {
          title: 'CARGANDO LUDO GOLD…',
          emoji: '👑',
          img: ludoCoverImg,
          alt: 'Ludo Gold',
        };
    }
  }, [loadingGame]);

  return (
    <div className="relative min-h-screen">
      {showSplash && <LoadingSplash onFinish={handleSplashFinish} />}
      {loadingGame && (
        <div className="fixed inset-0 z-[150] flex flex-col items-center justify-center bg-[#020b22]/95 px-4 text-center backdrop-blur-md">
          <div className="relative mb-4 flex h-36 w-36 items-center justify-center overflow-hidden rounded-3xl border-2 border-[#ffd166] bg-gradient-to-b from-[#0d3b27] to-[#051a11] shadow-2xl animate-pulse">
            {loadingGameMeta.img ? (
              <img
                src={loadingGameMeta.img}
                alt={loadingGameMeta.alt}
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="text-6xl drop-shadow-[0_4px_12px_rgba(255,209,102,0.5)]">
                {loadingGameMeta.emoji}
              </span>
            )}
          </div>
          <div className="text-2xl font-black tracking-wide text-[#ffd166]">
            {loadingGameMeta.title}
          </div>
          <p className="mt-2 text-xs text-[#bfe0cd]">Preparando mesa en tiempo real…</p>
          <div className="mt-5 h-3 w-60 overflow-hidden rounded-full border border-[#ffd166]/40 bg-black/50 p-0.5">
            <div className="h-full w-4/5 rounded-full bg-gradient-to-r from-[#d99b1e] via-[#ffd166] to-[#fff1b8] animate-pulse" />
          </div>
        </div>
      )}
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
                LUCK CASH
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
            </div>
            {authErr && <p className="mt-3 text-xs font-medium text-[#ff8a8a]">{authErr}</p>}
          </div>
        </div>
      ) : !activeMatch ? (
        /* APP SHELL */
        <div className="relative z-10 min-h-screen pb-24 pt-5 lg:pb-10 lg:pl-[248px]">
          {/* Desktop Sidebar (Clean Two-Section Organization) */}
          <aside className="fixed bottom-4 left-4 top-5 z-20 hidden w-[216px] flex-col rounded-[24px] border-2 border-[#ffd166]/80 bg-[#041e13]/95 p-3.5 backdrop-blur-md lg:flex">
            <div className="mb-3 flex items-center gap-2.5 border-b border-white/15 px-1.5 pb-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-b from-[#ffe89e] to-[#b8760b] text-[#2a1b00] shadow">
                <Crown className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <div className="font-display text-base font-black tracking-wide text-[#ffd166] leading-tight">
                  LUCK CASH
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

            <div className="flex-1 space-y-3 overflow-y-auto pr-0.5">
              <div>
                <div className="px-2 pb-1 text-[10px] font-black tracking-wider text-[#ffd166]/80 uppercase">
                  Juegos
                </div>
                <nav className="space-y-1">
                  {sidebarGamesNav.map((item) => {
                    const active = screen === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setScreen(item.id)}
                        className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-extrabold transition-colors cursor-pointer ${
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
              </div>

              <div className="border-t border-white/10 pt-2">
                <div className="px-2 pb-1 text-[10px] font-black tracking-wider text-[#bfe0cd]/75 uppercase">
                  Club y Billetera
                </div>
                <nav className="space-y-1">
                  {sidebarClubNav.map((item) => {
                    const active = screen === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setScreen(item.id)}
                        className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-extrabold transition-colors cursor-pointer ${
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
              </div>
            </div>

            <div className="mt-3 space-y-2 rounded-xl border border-[#ffd166]/30 bg-black/30 p-3 text-xs text-[#bfe0cd]">
              <div className="flex items-center justify-between">
                <span>Créditos</span>
                <span className="flex items-center gap-1 text-sm font-extrabold text-[#ffd166] tabular-nums">
                  <CreditIcon className="h-4 w-4" />
                  <span>{formatCredits(currentUser.balance)}</span>
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-white/10 pt-2">
                <span>Monedas</span>
                <span className="font-extrabold text-[#ffd166] tabular-nums">
                  🪙 {formatCoins(currentUser.coins)}
                </span>
              </div>
              <div className="space-y-2 border-t border-white/10 pt-2">
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={toggleAppMusicMute}
                    className={`flex items-center justify-center gap-1 rounded-lg border py-1 text-[11px] font-bold cursor-pointer ${
                      menuMusicMuted || sfxMuted || musicVolume <= 0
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

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[10px] font-bold text-[#bfe0cd]">
                    <span>Vol. música</span>
                    <div className="flex items-center gap-1.5">
                      <span className="tabular-nums text-[#ffd166]">
                        {menuMusicMuted || sfxMuted ? '0%' : `${Math.round(musicVolume * 100)}%`}
                      </span>
                      <button
                        type="button"
                        onClick={handleNextMusicTrack}
                        title="Cambiar canción aleatoria"
                        className="flex h-5 w-5 items-center justify-center rounded bg-white/10 text-[#ffd166] hover:bg-white/20 cursor-pointer"
                      >
                        <SkipForward className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={2}
                    value={menuMusicMuted || sfxMuted ? 0 : Math.round(musicVolume * 100)}
                    onChange={(e) => handleMusicVolumeChange(Number(e.target.value) / 100)}
                    aria-label="Volumen de la música"
                    className="h-1.5 w-full cursor-pointer accent-[#ffd166]"
                  />
                </div>
              </div>
            </div>
          </aside>

          {/* Main Content Container */}
          <div className="mx-auto max-w-[1060px] px-4">
            {/* Mobile Top Header (Clean Single-Row Wallet & Brand) */}
            <header className="relative mb-4 flex items-center justify-between gap-2 lg:hidden">
              <div className="flex min-w-0 items-center gap-2">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-b from-[#ffe89e] to-[#b8760b] text-[#2a1b00] shadow">
                  <Crown className="h-4.5 w-4.5" />
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-1 font-display text-sm font-black tracking-wide text-[#ffd166] leading-none">
                    <span className="truncate">LUCK CASH</span>
                    <span className="shrink-0 rounded bg-[#ffd166] px-1 py-0.5 text-[8px] font-black text-[#2a1b00]">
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
                  onClick={() => setAudioMenuOpen((v) => !v)}
                  aria-label="Control de música y volumen"
                  className={`flex h-8 w-8 items-center justify-center rounded-full border cursor-pointer ${
                    menuMusicMuted || sfxMuted || musicVolume <= 0
                      ? 'border-white/15 bg-white/10 text-white/45'
                      : 'border-[#ffd166]/60 bg-[#0b3b27] text-[#ffd166]'
                  }`}
                >
                  <Music className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setScreen('wallet')}
                  className="whitespace-nowrap rounded-full border border-[#ffd166]/60 bg-[#0b3b27] px-2.5 py-1 text-[11px] font-extrabold text-[#ffd166] tabular-nums cursor-pointer"
                >
                  🪙 {formatCoins(currentUser.coins)}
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

              {audioMenuOpen && (
                <div className="absolute right-0 top-11 z-40 w-64 rounded-2xl border border-[#ffd166]/45 bg-[#062216]/95 p-3 shadow-2xl backdrop-blur-md space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-[#ffd166]">Música y Volumen</span>
                    <button
                      type="button"
                      onClick={() => setAudioMenuOpen(false)}
                      className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/10 text-white/75 cursor-pointer"
                      aria-label="Cerrar panel de audio"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-bold text-[#bfe0cd]">
                      <span>Volumen música</span>
                      <span className="tabular-nums text-[#ffd166]">
                        {menuMusicMuted || sfxMuted ? '0%' : `${Math.round(musicVolume * 100)}%`}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={2}
                      value={menuMusicMuted || sfxMuted ? 0 : Math.round(musicVolume * 100)}
                      onChange={(e) => handleMusicVolumeChange(Number(e.target.value) / 100)}
                      aria-label="Volumen de la música"
                      className="h-2 w-full cursor-pointer accent-[#ffd166]"
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={toggleAppMusicMute}
                      className={`flex items-center justify-center gap-1 rounded-xl border py-1.5 text-[11px] font-bold cursor-pointer ${
                        menuMusicMuted || sfxMuted || musicVolume <= 0
                          ? 'border-white/15 bg-white/5 text-white/55'
                          : 'border-[#ffd166]/45 bg-[#ffd166]/15 text-[#ffd166]'
                      }`}
                    >
                      <Music className="h-3.5 w-3.5" />
                      <span>{menuMusicMuted ? 'Off' : 'On'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={toggleAppSfxMute}
                      className={`flex items-center justify-center gap-1 rounded-xl border py-1.5 text-[11px] font-bold cursor-pointer ${
                        sfxMuted
                          ? 'border-white/15 bg-white/5 text-[#ff8a8a]'
                          : 'border-[#5ee69a]/40 bg-[#5ee69a]/15 text-[#5ee69a]'
                      }`}
                    >
                      {sfxMuted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                      <span>SFX</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleNextMusicTrack}
                      className="flex items-center justify-center gap-1 rounded-xl border border-white/15 bg-white/10 py-1.5 text-[11px] font-bold text-[#ffd166] hover:bg-white/20 cursor-pointer"
                    >
                      <SkipForward className="h-3.5 w-3.5" />
                      <span>Otra</span>
                    </button>
                  </div>
                </div>
              )}
            </header>

            {/* HOME (Clean Ordered Visual 4-Game Gallery, Minimal Buttons) */}
            {screen === 'home' && (
              <div className="mx-auto max-w-[920px] space-y-5">
                {/* Compact Player Greeting Strip */}
                <div className="flex items-center justify-between gap-3 rounded-[22px] border border-[#ffd166]/35 bg-gradient-to-r from-[#0d3b27]/95 via-[#072618]/95 to-[#051a11]/95 px-4 py-3 shadow-lg">
                  <div className="flex min-w-0 items-center gap-3">
                    {currentUser.photoURL ? (
                      <img
                        src={currentUser.photoURL}
                        alt={effectiveUsername}
                        referrerPolicy="no-referrer"
                        className="h-10 w-10 shrink-0 rounded-2xl border-2 border-[#ffd166] object-cover"
                      />
                    ) : (
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-b from-[#ffe89e] to-[#b8760b] text-[#2a1b00] shadow">
                        <Crown className="h-5 w-5" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="truncate text-sm font-black text-white">
                        Hola, {effectiveUsername}
                      </div>
                      <div className="flex items-center gap-2 text-[11px] font-bold text-[#bfe0cd] tabular-nums">
                        <span className="text-[#ffd166]">🏆 {currentUser.wins} victorias</span>
                        <span>·</span>
                        <span>{currentUser.played} jugadas</span>
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowNotebook(true)}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-white/15 bg-black/35 px-3 py-1.5 text-xs font-bold text-[#bfe0cd] hover:bg-black/55 hover:text-white cursor-pointer"
                  >
                    <BookOpen className="h-3.5 w-3.5 text-[#ffd166]" />
                    <span>Guía</span>
                  </button>
                </div>

                {/* Ordered 5-Game Visual Showcase (Zero Decimals, Integer-Only) */}
                <section className="space-y-3">
                  <div className="flex items-center justify-between px-1">
                    <h2 className="font-display text-sm font-black tracking-wide text-[#ffd166] uppercase">
                      Salas de Juego
                    </h2>
                    <span className="text-[11px] font-bold text-[#bfe0cd]">
                      Toca una portada para entrar
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    {/* 1. Garra Gold */}
                    <button
                      type="button"
                      onClick={handleOpenClaw}
                      className="group relative aspect-[4/3] w-full overflow-hidden rounded-[24px] border-2 border-[#38bdf8]/55 bg-gradient-to-b from-[#072b4d] via-[#04172b] to-[#020d1a] text-left shadow-[0_14px_32px_rgba(0,0,0,0.45)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#ffd166] cursor-pointer"
                    >
                      <div className="flex h-full w-full flex-col items-center justify-center pb-14">
                        <div className="relative flex h-28 w-44 flex-col items-center justify-between rounded-2xl border-2 border-[#60a5fa]/60 bg-black/35 p-2.5 shadow-inner">
                          <div className="h-1.5 w-full rounded-full bg-[#38bdf8]/40" />
                          <div className="-mt-1 text-3xl transition-transform duration-300 group-hover:translate-y-1">
                            🪝
                          </div>
                          <div className="flex items-center gap-2 text-2xl">
                            <span>🧸</span>
                            <span>🪙</span>
                            <span>💎</span>
                            <span>🐉</span>
                          </div>
                        </div>
                      </div>
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#020e1c]/95 via-[#020e1c]/20 to-transparent" />
                      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-4">
                        <div className="min-w-0">
                          <div className="font-display text-lg font-black tracking-wide text-white drop-shadow sm:text-xl">
                            GARRA GOLD
                          </div>
                          <div className="mt-0.5 text-xs font-bold text-[#93c5fd]">
                            Solo Créditos · Peluches de Oro y 5× Cr
                          </div>
                        </div>
                        <span className="shrink-0 rounded-xl bg-[#ffd166] px-3 py-1.5 text-xs font-black text-[#2a1b00] shadow-md transition-transform group-hover:scale-105">
                          Jugar
                        </span>
                      </div>
                    </button>

                    {/* 2. Bingo Taiwanés — Perla del Oriente */}
                    <button
                      type="button"
                      onClick={handleOpenTaiwanBingo}
                      className="group relative aspect-[4/3] w-full overflow-hidden rounded-[24px] border-2 border-[#f43f5e]/55 bg-gradient-to-b from-[#6d0b1d] via-[#340611] to-[#1a0309] text-left shadow-[0_14px_32px_rgba(0,0,0,0.45)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#ffd166] cursor-pointer"
                    >
                      <div className="flex h-full w-full flex-col items-center justify-center pb-14">
                        <div className="relative flex h-28 w-44 flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-[#ffd166]/65 bg-black/40 p-2.5 shadow-inner">
                          <div className="flex items-center gap-1.5 text-2xl">
                            <span>🍒</span>
                            <span>🍉</span>
                            <span>🔔</span>
                            <span>⭐</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="h-3 w-3 rounded-full bg-[#ffd166] shadow-[0_0_8px_#ffd166]" />
                            <span className="h-3 w-3 rounded-full bg-[#5ee69a] shadow-[0_0_8px_#5ee69a]" />
                            <span className="h-3 w-3 rounded-full bg-[#38bdf8] shadow-[0_0_8px_#38bdf8]" />
                            <span className="h-3 w-3 rounded-full bg-[#f43f5e] shadow-[0_0_8px_#f43f5e]" />
                          </div>
                          <div className="rounded-md bg-[#ffd166]/20 px-2 py-0.5 font-mono text-[10px] font-black text-[#ffd166]">
                            AUMENTA HASTA 3× · PAGA 10×
                          </div>
                        </div>
                      </div>
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1f040a]/95 via-[#1f040a]/20 to-transparent" />
                      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-4">
                        <div className="min-w-0">
                          <div className="font-display text-lg font-black tracking-wide text-white drop-shadow sm:text-xl">
                            BINGO TAIWANÉS
                          </div>
                          <div className="mt-0.5 text-xs font-bold text-[#ffe89e]">
                            Perla del Oriente · 4 Bolitas y Frutas
                          </div>
                        </div>
                        <span className="shrink-0 rounded-xl bg-[#ffd166] px-3 py-1.5 text-xs font-black text-[#2a1b00] shadow-md transition-transform group-hover:scale-105">
                          Jugar
                        </span>
                      </div>
                    </button>

                    {/* 3. Dados de Oro */}
                    <button
                      type="button"
                      onClick={handleOpenDice}
                      className="group relative aspect-[4/3] w-full overflow-hidden rounded-[24px] border-2 border-[#ffd166]/55 bg-gradient-to-b from-[#134e32] via-[#072618] to-[#04140d] text-left shadow-[0_14px_32px_rgba(0,0,0,0.45)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#ffd166] cursor-pointer"
                    >
                      <div className="flex h-full w-full flex-col items-center justify-center pb-14">
                        <div className="flex items-center gap-4">
                          <div className="flex h-16 w-16 -rotate-6 items-center justify-center rounded-2xl border-2 border-[#fef08a] bg-gradient-to-br from-[#fff7d1] via-[#ffd166] to-[#b45309] text-3xl font-black text-[#2c1800] shadow-xl transition-transform group-hover:rotate-0">
                            ⚄
                          </div>
                          <div className="flex h-16 w-16 rotate-6 items-center justify-center rounded-2xl border-2 border-[#fde68a] bg-gradient-to-br from-white via-[#f3e8d2] to-[#d6c29f] text-3xl font-black text-[#7f1d1d] shadow-xl transition-transform group-hover:rotate-0">
                            ⚃
                          </div>
                        </div>
                      </div>
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#03130c]/95 via-[#03130c]/20 to-transparent" />
                      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-4">
                        <div className="min-w-0">
                          <div className="font-display text-lg font-black tracking-wide text-white drop-shadow sm:text-xl">
                            DADOS DE ORO
                          </div>
                          <div className="mt-0.5 text-xs font-bold text-[#ffe89e]">
                            Mayor, Menor, Par, 7 o Dobles · 5×
                          </div>
                        </div>
                        <span className="shrink-0 rounded-xl bg-[#ffd166] px-3 py-1.5 text-xs font-black text-[#2a1b00] shadow-md transition-transform group-hover:scale-105">
                          Jugar
                        </span>
                      </div>
                    </button>

                    {/* 4. Rueda Imperial */}
                    <button
                      type="button"
                      onClick={handleOpenWheel}
                      className="group relative aspect-[4/3] w-full overflow-hidden rounded-[24px] border-2 border-[#10b981]/50 bg-gradient-to-b from-[#064e3b] via-[#042f2e] to-[#021917] text-left shadow-[0_14px_32px_rgba(0,0,0,0.45)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#ffd166] cursor-pointer"
                    >
                      <div className="flex h-full w-full flex-col items-center justify-center pb-14">
                        <svg
                          viewBox="0 0 120 120"
                          className="h-28 w-28 drop-shadow-[0_10px_22px_rgba(0,0,0,0.6)] transition-transform duration-500 group-hover:rotate-45"
                        >
                          <circle cx="60" cy="60" r="54" fill="#062216" stroke="#ffd166" strokeWidth="5" />
                          <path d="M60 60 L60 8 A52 52 0 0 1 105 34 Z" fill="#10b981" />
                          <path d="M60 60 L105 34 A52 52 0 0 1 105 86 Z" fill="#3b82f6" />
                          <path d="M60 60 L105 86 A52 52 0 0 1 60 112 Z" fill="#f43f5e" />
                          <path d="M60 60 L60 112 A52 52 0 0 1 15 86 Z" fill="#10b981" />
                          <path d="M60 60 L15 86 A52 52 0 0 1 15 34 Z" fill="#3b82f6" />
                          <path d="M60 60 L15 34 A52 52 0 0 1 60 8 Z" fill="#ffd166" />
                          <circle cx="60" cy="60" r="14" fill="#071f14" stroke="#ffd166" strokeWidth="3" />
                        </svg>
                      </div>
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#021917]/95 via-[#021917]/20 to-transparent" />
                      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-4">
                        <div className="min-w-0">
                          <div className="font-display text-lg font-black tracking-wide text-white drop-shadow sm:text-xl">
                            RUEDA IMPERIAL
                          </div>
                          <div className="mt-0.5 text-xs font-bold text-[#5ee69a]">
                            Sectores en vivo · Hasta 12×
                          </div>
                        </div>
                        <span className="shrink-0 rounded-xl bg-[#ffd166] px-3 py-1.5 text-xs font-black text-[#2a1b00] shadow-md transition-transform group-hover:scale-105">
                          Jugar
                        </span>
                      </div>
                    </button>

                    {/* 5. Ludo Gold */}
                    <button
                      type="button"
                      onClick={() => handleOpenLudo('classic')}
                      className="group relative aspect-[4/3] w-full overflow-hidden rounded-[24px] border-2 border-[#34d399]/50 bg-[#041810] text-left shadow-[0_14px_32px_rgba(0,0,0,0.45)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#ffd166] sm:col-span-2 sm:aspect-[21/9] cursor-pointer"
                    >
                      <img
                        src={ludoCoverImg}
                        alt="LUDO GOLD"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#03130c]/95 via-[#03130c]/30 to-transparent" />
                      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-4">
                        <div className="min-w-0">
                          <div className="font-display text-lg font-black tracking-wide text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)] sm:text-xl">
                            LUDO GOLD
                          </div>
                          <div className="mt-0.5 text-xs font-bold text-[#ffe89e] drop-shadow">
                            Mesas 2–4 jugadores · Tienda incluida
                          </div>
                        </div>
                        <span className="shrink-0 rounded-xl bg-[#ffd166] px-3 py-1.5 text-xs font-black text-[#2a1b00] shadow-md transition-transform group-hover:scale-105">
                          Jugar
                        </span>
                      </div>
                    </button>
                  </div>
                </section>

                {/* Minimal Utility Strip (No Cluttered Extra Buttons) */}
                <div className="grid grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setScreen('wallet')}
                    className="flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-[#ffd166]/40 bg-black/35 px-3 text-xs font-extrabold text-[#ffd166] hover:bg-black/55 cursor-pointer"
                  >
                    <Wallet className="h-4 w-4" />
                    <span>Caja</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setScreen('friends')}
                    className="flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-white/15 bg-black/35 px-3 text-xs font-extrabold text-white hover:bg-black/55 cursor-pointer"
                  >
                    <Users className="h-4 w-4 text-[#bfe0cd]" />
                    <span>Amigos</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setScreen('rank')}
                    className="flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-white/15 bg-black/35 px-3 text-xs font-extrabold text-white hover:bg-black/55 cursor-pointer"
                  >
                    <Trophy className="h-4 w-4 text-[#ffd166]" />
                    <span>Ranking</span>
                  </button>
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

            {/* GARRA GOLD */}
            {screen === 'garra' && (
              <ClawMachineView
                user={currentUser}
                username={effectiveUsername}
                communityNames={communityNames}
                isCloudMode={isCloudMode}
                onGoBack={() => setScreen('home')}
                onGoWallet={() => setScreen('wallet')}
                onStartRound={(p) => handleStartArcadeRound('claw', p)}
                onSettleRound={(p) => handleSettleArcadeRound('claw', p)}
                onToast={showToast}
              />
            )}

            {/* BINGO TAIWANÉS — PERLA DEL ORIENTE */}
            {screen === 'bingo' && (
              <TaiwanBingoView
                user={currentUser}
                username={effectiveUsername}
                communityNames={communityNames}
                isCloudMode={isCloudMode}
                onGoBack={() => setScreen('home')}
                onGoWallet={() => setScreen('wallet')}
                onStartRound={(p) => handleStartArcadeRound('taiwan_bingo', p)}
                onSettleRound={(p) => handleSettleArcadeRound('taiwan_bingo', p)}
                onToast={showToast}
              />
            )}

            {/* DADOS DE ORO */}
            {screen === 'dados' && (
              <DiceBetGameView
                user={currentUser}
                username={effectiveUsername}
                communityNames={communityNames}
                isCloudMode={isCloudMode}
                onGoBack={() => setScreen('home')}
                onGoWallet={() => setScreen('wallet')}
                onStartRound={(p) => handleStartArcadeRound('dice', p)}
                onSettleRound={(p) => handleSettleArcadeRound('dice', p)}
                onToast={showToast}
              />
            )}

            {/* RUEDA IMPERIAL */}
            {screen === 'rueda' && (
              <WheelBetView
                user={currentUser}
                username={effectiveUsername}
                communityNames={communityNames}
                isCloudMode={isCloudMode}
                onGoBack={() => setScreen('home')}
                onGoWallet={() => setScreen('wallet')}
                onStartRound={(p) => handleStartArcadeRound('wheel', p)}
                onSettleRound={(p) => handleSettleArcadeRound('wheel', p)}
                onToast={showToast}
              />
            )}

            {/* SHOP (Ludo-only Shop) */}
            {screen === 'shop' && (
              <ShopScreen
                user={currentUser}
                onGoBack={() => setScreen('play')}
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
                        `Hola ${promoterConfig.promoterName}, soy ${effectiveUsername} (ID: ${currentUser.playerId}). Te envío la captura de mi Yape para recargar Créditos en LUCK CASH.`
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
                      { id: 'mision', label: 'Misiones' },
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
                            : m.kind === 'mision'
                              ? '🎯'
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
                                  {m.coinDelta > 0 ? `+${formatCoins(m.coinDelta)}` : `-${formatCoins(Math.abs(m.coinDelta))}`} 🪙
                                </span>
                              ) : m.coinsEarned && m.coinsEarned > 0 ? (
                                <span className="text-[11px] font-bold text-[#ffd166] tabular-nums">
                                  +{formatCoins(m.coinsEarned)} 🪙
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
                currentUser.unlockedDice.length;
              const usedNames = currentUser.nameChangesUsed ?? 0;
              const freeNamesLeft = Math.max(0, APP_CFG.freeNameChanges - usedNames);

              const claimedMissions = currentUser.claimedMissions || [];
              const missions = [
                {
                  id: 'm_first_win',
                  icon: '🏆',
                  title: 'Primera Victoria',
                  desc: 'Gana tu primera partida en cualquier sala',
                  val: currentUser.wins,
                  target: 1,
                  rewardCoins: 100,
                },
                {
                  id: 'm_claw_3',
                  icon: '🪝',
                  title: 'Maestro de la Garra',
                  desc: 'Juega 3 turnos en Garra Gold',
                  val: currentUser.clawPlayed || 0,
                  target: 3,
                  rewardCoins: 120,
                },
                {
                  id: 'm_bingo_3',
                  icon: '🍒',
                  title: 'Perla del Oriente',
                  desc: 'Lanza 3 rondas en Bingo Taiwanés',
                  val: currentUser.bingoPlayed || 0,
                  target: 3,
                  rewardCoins: 150,
                },
                {
                  id: 'm_arcade_5',
                  icon: '🎲',
                  title: 'Rey del Azar',
                  desc: 'Completa 5 rondas en Dados o Rueda',
                  val: currentUser.arcadePlayed || 0,
                  target: 5,
                  rewardCoins: 150,
                },
                {
                  id: 'm_veteran_15',
                  icon: '🔥',
                  title: 'Veterano Dorado',
                  desc: 'Juega 15 partidas totales',
                  val: currentUser.played,
                  target: 15,
                  rewardCoins: 250,
                },
                {
                  id: 'm_social_2',
                  icon: '🤝',
                  title: 'Mesa con Amigos',
                  desc: 'Agrega 2 amigos en LUCK CASH',
                  val: currentUser.friends.length,
                  target: 2,
                  rewardCoins: 120,
                },
              ];

              const claimableCount = missions.filter(
                (m) => m.val >= m.target && !claimedMissions.includes(m.id)
              ).length;

              return (
                <div className="mx-auto max-w-[740px] space-y-3">
                  {/* Profile | Misiones Segmented Bar */}
                  <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-white/15 bg-black/35 p-1">
                    {(
                      [
                        { id: 'perfil', label: 'Perfil', icon: <User className="h-4 w-4" />, badge: 0 },
                        {
                          id: 'logros',
                          label: 'Misiones',
                          icon: <Award className="h-4 w-4" />,
                          badge: claimableCount,
                        },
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
                          {t.badge > 0 && (
                            <span className="rounded-full bg-[#e0263f] px-1.5 py-0.2 text-[10px] font-black text-white">
                              {t.badge}
                            </span>
                          )}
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

                        {isGoogleAdmin && (
                          <button
                            type="button"
                            onClick={() => setShowAdminConsole(true)}
                            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl border border-white/20 bg-black/45 text-xs font-bold text-[#ffd166] hover:bg-black/65 cursor-pointer"
                          >
                            <ShieldCheck className="h-4 w-4" />
                            <span>Panel Admin (Promotor)</span>
                          </button>
                        )}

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
                    /* Misiones Tab (Claimable Integer Coin Rewards) */
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {missions.map((m) => {
                        const unlocked = m.val >= m.target;
                        const claimed = claimedMissions.includes(m.id);
                        const pct = Math.min(100, Math.round((m.val / m.target) * 100));
                        return (
                          <div
                            key={m.id}
                            className={`flex flex-col justify-between gap-2.5 rounded-2xl border p-3.5 ${
                              claimed
                                ? 'border-[#5ee69a]/50 bg-[#0b2e1f]/80'
                                : unlocked
                                  ? 'border-[#ffd166] bg-gradient-to-r from-[#244a1f]/95 to-[#0e3221]/95 shadow-lg'
                                  : 'border-white/12 bg-black/35 opacity-85'
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <span
                                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-2xl ${
                                  unlocked ? 'bg-[#ffd166]/20 ring-1 ring-[#ffd166]' : 'bg-white/10'
                                }`}
                              >
                                {m.icon}
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="truncate text-sm font-black text-white">
                                    {m.title}
                                  </span>
                                  <span className="text-[11px] font-extrabold text-[#ffd166] tabular-nums">
                                    {Math.min(m.val, m.target)}/{m.target}
                                  </span>
                                </div>
                                <div className="text-[11px] text-[#bfe0cd]">{m.desc}</div>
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

                            <div className="flex items-center justify-between border-t border-white/10 pt-2">
                              <span className="font-mono text-xs font-black text-[#ffd166]">
                                Recompensa: +{m.rewardCoins} 🪙
                              </span>
                              {claimed ? (
                                <span className="inline-flex items-center gap-1 rounded-xl bg-[#5ee69a]/15 px-2.5 py-1 text-[11px] font-black text-[#5ee69a]">
                                  <Check className="h-3.5 w-3.5" />
                                  Reclamada
                                </span>
                              ) : unlocked ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleClaimMission(m.id, m.rewardCoins, m.title)
                                  }
                                  className="rounded-xl bg-gradient-to-b from-[#ffe89e] to-[#d99b1e] px-3 py-1.5 text-xs font-black text-[#2a1b00] shadow cursor-pointer"
                                >
                                  Reclamar +{m.rewardCoins} 🪙
                                </button>
                              ) : (
                                <span className="text-[11px] font-bold text-white/45">
                                  En progreso
                                </span>
                              )}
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

          {/* Mobile Bottom Navigation (Compact 5-tab bar) */}
          <nav className="fixed bottom-0 left-0 right-0 z-20 flex h-14 items-center justify-around border-t border-[#ffd166]/60 bg-[#041e13]/95 backdrop-blur-md lg:hidden">
            {mobileBottomNav.map((item) => {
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
                  <span>{item.label}</span>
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
                  <b className="text-[#1f1409]">Garra Gold y Bingo Taiwanés</b>
                  <p className="text-xs text-[#5c4328]">
                    Atrapa peluches de oro o cápsulas con Créditos en la Garra Gold y lanza 4 bolitas en Perla del Oriente (Bingo Taiwanés).
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 py-2.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0f5132] text-xs font-extrabold text-white">
                  2
                </span>
                <div>
                  <b className="text-[#1f1409]">Dados de Oro, Rueda Imperial y Ludo Gold</b>
                  <p className="text-xs text-[#5c4328]">
                    Apuestas enteras sin decimales, mesas en vivo y partidas de Ludo 2–4 jugadores.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 py-2.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#d97706] text-xs font-extrabold text-white">
                  3
                </span>
                <div>
                  <b className="text-[#1f1409]">Misiones y Recompensas</b>
                  <p className="text-xs text-[#5c4328]">
                    Completa misiones en tu Cuenta para reclamar monedas gratis cada vez que juegas.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 py-2.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#7c3aed] text-xs font-extrabold text-white">
                  4
                </span>
                <div>
                  <b className="text-[#1f1409]">Tienda Temática de Ludo</b>
                  <p className="text-xs text-[#5c4328]">
                    Personaliza tableros, fichas y dados 3D dentro de la sala de Ludo Gold.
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

      {/* Floating Promoter Chat Bubble (Hidden inside active games so buttons never overlap) */}
      {currentUser &&
        !activeMatch &&
        !showAdminConsole &&
        screen !== 'garra' &&
        screen !== 'bingo' &&
        screen !== 'dados' &&
        screen !== 'rueda' && (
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

      {/* iOS-Style Admin Console (Black / White / Cream RGBA — Authorized Google Admin Only) */}
      {showAdminConsole && isGoogleAdmin && (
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
