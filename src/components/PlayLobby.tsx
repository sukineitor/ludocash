import React, { useEffect, useState } from 'react';
import {
  Bot,
  Check,
  Crown,
  Globe,
  Lock,
  Palette,
  Play,
  Skull,
  Smartphone,
  Trophy,
  UserPlus,
  Users,
} from 'lucide-react';
import classicEmblemImg from '../assets/images/classic_mode_emblem_1797248841653.jpg';
import survivalEmblemImg from '../assets/images/survival_mode_emblem_1797247874485.jpg';
import {
  BetKind,
  FriendInviteTarget,
  GameMode,
  PlayerCount,
  TableOpponentMode,
  UserAccount,
} from '../types';
import { BOARD_CATALOG, DICE_CATALOG, PIECE_CATALOG } from '../utils/catalog';
import { formatCredits, formatCreditsLabel } from '../utils/storage';
import { CreditIcon } from './CreditIcon';

interface PlayLobbyProps {
  user: UserAccount;
  allUsers: Record<string, UserAccount>;
  isCloudMode: boolean;
  roomBusy?: boolean;
  preselectedInvites: FriendInviteTarget[];
  initialGameMode?: GameMode;
  onGoFriends: () => void;
  onGoShop: () => void;
  onJoinRoomCode: (code: string) => void;
  onStartMatch: (opts: {
    gameMode: GameMode;
    betKind: BetKind;
    stakeAmount: number;
    playerCount: PlayerCount;
    opponentMode: TableOpponentMode;
    invitedFriends: FriendInviteTarget[];
  }) => void;
}

const MODE_OPTIONS: {
  id: GameMode;
  label: string;
  sub: string;
  tileCls: string;
  activeRing: string;
  icon: React.ReactNode;
}[] = [
  {
    id: 'classic',
    label: 'Clásico',
    sub: '4 ★',
    tileCls: 'from-[#22c55e] to-[#15803d] shadow-[0_6px_0_#0d4f25] text-white',
    activeRing: 'ring-3 ring-[#ffd166] scale-[1.02]',
    icon: (
      <div className="relative flex h-11 w-11 items-center justify-center overflow-hidden rounded-xl border border-[#ffd166]/80 bg-[#0d4f25] shadow-[0_0_12px_rgba(255,209,102,0.4)]">
        <Crown className="h-6 w-6 text-[#ffd166]" />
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
    ),
  },
  {
    id: 'timed_3',
    label: 'Supervivencia',
    sub: '3:00 · Rápido',
    tileCls:
      'border-t border-red-400/35 from-[#991b1b] via-[#5b0d0d] to-[#1a0407] shadow-[0_6px_0_#2b0509] text-white',
    activeRing: 'ring-3 ring-[#ef4444] scale-[1.02]',
    icon: (
      <div className="relative flex h-11 w-11 items-center justify-center overflow-hidden rounded-xl border border-red-400/70 bg-black/50 shadow-[0_0_12px_rgba(239,68,68,0.45)]">
        <Skull className="h-6 w-6 text-[#fca5a5]" />
        <img
          src={survivalEmblemImg}
          alt="Supervivencia 3m"
          referrerPolicy="no-referrer"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
          className="absolute inset-0 h-full w-full object-cover"
        />
      </div>
    ),
  },
  {
    id: 'timed_5',
    label: 'Supervivencia',
    sub: '5:00 · Extremo',
    tileCls:
      'border-t border-rose-400/35 from-[#7f1d1d] via-[#3b071e] to-[#12030b] shadow-[0_6px_0_#210410] text-white',
    activeRing: 'ring-3 ring-[#ffd166] scale-[1.02]',
    icon: (
      <div className="relative flex h-11 w-11 items-center justify-center overflow-hidden rounded-xl border border-rose-400/70 bg-black/50 shadow-[0_0_12px_rgba(225,29,72,0.45)]">
        <Skull className="h-6 w-6 text-[#fda4af]" />
        <img
          src={survivalEmblemImg}
          alt="Supervivencia 5m"
          referrerPolicy="no-referrer"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
          className="absolute inset-0 h-full w-full object-cover"
        />
      </div>
    ),
  },
];

const PLAYER_OPTIONS: { count: PlayerCount; dots: number[] }[] = [
  { count: 2, dots: [0, 2] },
  { count: 3, dots: [0, 1, 2] },
  { count: 4, dots: [0, 1, 2, 3] },
];

const PAWN_COLORS = ['#DC0B2B', '#009E49', '#F59E0B', '#0B5FFF'];
const COIN_STAKES = [50, 100, 250, 500];
// Cents: 50 = 5 Cr (S/ 0.50), 100 = 10 Cr (S/ 1), 500 = 50 Cr (S/ 5), 1000 = 100 Cr (S/ 10)
const CASH_STAKES = [50, 100, 500, 1000];

export const PlayLobby: React.FC<PlayLobbyProps> = ({
  user,
  allUsers,
  isCloudMode,
  roomBusy = false,
  preselectedInvites,
  initialGameMode = 'classic',
  onGoFriends,
  onGoShop,
  onJoinRoomCode,
  onStartMatch,
}) => {
  const [gameMode, setGameMode] = useState<GameMode>(initialGameMode);
  const [playerCount, setPlayerCount] = useState<PlayerCount>(4);
  const [opponentMode, setOpponentMode] = useState<TableOpponentMode>(
    preselectedInvites.length > 0 ? 'friends' : 'online'
  );
  const [betKind, setBetKind] = useState<BetKind>(isCloudMode ? 'coins' : 'coins');
  const [coinStake, setCoinStake] = useState<number>(100);
  const [cashStake, setCashStake] = useState<number>(100);
  const [invited, setInvited] = useState<FriendInviteTarget[]>(preselectedInvites);
  const [roomCodeInput, setRoomCodeInput] = useState('');
  const [playErr, setPlayErr] = useState('');

  useEffect(() => {
    setGameMode(initialGameMode);
  }, [initialGameMode]);

  useEffect(() => {
    if (preselectedInvites.length > 0) {
      setInvited(preselectedInvites.slice(0, playerCount - 1));
      setOpponentMode('friends');
    }
  }, [preselectedInvites, playerCount]);

  // Never keep 'cash' selected when opponent is IA bots or Local
  useEffect(() => {
    if ((opponentMode === 'bots' || opponentMode === 'local') && betKind === 'cash') {
      setBetKind('coins');
    }
  }, [opponentMode, betKind]);

  const maxInvites = playerCount - 1;
  const trimmedInvites = invited.slice(0, maxInvites);
  const isExcluded = user.excludedUntil > Date.now();
  const creditsAllowed = opponentMode === 'online' || opponentMode === 'friends';

  const toggleInvite = (target: FriendInviteTarget) => {
    setInvited((prev) => {
      const exists = prev.some((x) => x.username === target.username);
      if (exists) return prev.filter((x) => x.username !== target.username);
      if (prev.length >= maxInvites) {
        return [...prev.slice(1), target];
      }
      return [...prev, target];
    });
  };

  const coinPrize = coinStake * playerCount;
  const cashPrize = cashStake * playerCount;

  const equippedBoardName =
    BOARD_CATALOG.find((b) => b.id === user.equippedBoard)?.name || 'Tablero';
  const equippedPieceName =
    PIECE_CATALOG.find((p) => p.id === user.equippedPiece)?.name || 'Ficha';
  const equippedDiceName =
    DICE_CATALOG.find((d) => d.id === user.equippedDice)?.name || 'Dado';

  const isLocalMode = opponentMode === 'local';
  const isRemoteMode = opponentMode === 'online' || opponentMode === 'friends';

  const handleLaunch = () => {
    setPlayErr('');
    if (isLocalMode) {
      onStartMatch({
        gameMode,
        betKind: 'free',
        stakeAmount: 0,
        playerCount,
        opponentMode,
        invitedFriends: [],
      });
      return;
    }

    if (isRemoteMode && !isCloudMode) {
      setPlayErr('Inicia sesión con Google para jugar En línea o con Amigos.');
      return;
    }

    if (betKind === 'cash') {
      if (!creditsAllowed) {
        setPlayErr('Créditos solo disponibles en En línea o Amigos.');
        return;
      }
      if (isExcluded) {
        setPlayErr('Tus apuestas están pausadas. Usa 🪙 o Libre.');
        return;
      }
      if (user.balance < cashStake) {
        setPlayErr('Créditos insuficientes.');
        return;
      }
    } else if (betKind === 'coins') {
      if (user.coins < coinStake) {
        setPlayErr('Monedas insuficientes.');
        return;
      }
    }

    onStartMatch({
      gameMode,
      betKind,
      stakeAmount: betKind === 'cash' ? cashStake : betKind === 'coins' ? coinStake : 0,
      playerCount,
      opponentMode,
      invitedFriends: trimmedInvites,
    });
  };

  const handleJoinByCode = () => {
    setPlayErr('');
    if (!isCloudMode) {
      setPlayErr('Inicia sesión con Google para unirte a una sala.');
      return;
    }
    const clean = roomCodeInput.trim().toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(clean)) {
      setPlayErr('Ingresa un código válido de 6 caracteres.');
      return;
    }
    onJoinRoomCode(clean);
  };

  const friendTargets: FriendInviteTarget[] = user.friends
    .map((fname) => {
      const acc = allUsers[fname];
      return acc ? { username: fname, playerId: acc.playerId } : null;
    })
    .filter((x): x is FriendInviteTarget => x !== null);

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-150px)] max-w-[640px] flex-col justify-between gap-4 pb-2 lg:min-h-0 lg:justify-start lg:gap-5">
      {/* 1. Large 3D Glossy Arcade Mode Tiles */}
      <div className="grid grid-cols-3 gap-3">
        {MODE_OPTIONS.map((m) => {
          const active = gameMode === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => setGameMode(m.id)}
              className={`relative flex min-h-[120px] flex-col items-center justify-center gap-2 rounded-[26px] bg-gradient-to-b px-2 py-4 text-center transition-all sm:min-h-[134px] sm:py-5 cursor-pointer ${m.tileCls} ${
                active ? m.activeRing : 'opacity-80 hover:opacity-100'
              }`}
            >
              {m.icon}
              <div className="text-sm font-black tracking-tight sm:text-base">{m.label}</div>
              <span className="rounded-full bg-black/25 px-2.5 py-0.5 text-[11px] font-bold">
                {m.sub}
              </span>
            </button>
          );
        })}
      </div>

      {/* 2. Players & Opponent Mode Controls */}
      <div className="space-y-3">
        <div className="grid grid-cols-3 gap-2 rounded-[22px] bg-black/30 p-1.5">
          {PLAYER_OPTIONS.map((opt) => {
            const active = playerCount === opt.count;
            return (
              <button
                key={opt.count}
                type="button"
                onClick={() => setPlayerCount(opt.count)}
                className={`flex min-h-[48px] items-center justify-center gap-1.5 rounded-2xl py-2 text-sm font-black transition-all cursor-pointer ${
                  active
                    ? 'bg-[#ffd166] text-[#3a2600] shadow-md'
                    : 'text-[#bfe0cd] hover:bg-white/10'
                }`}
              >
                <span className="flex -space-x-1">
                  {opt.dots.map((cIdx) => (
                    <span
                      key={cIdx}
                      className="h-3.5 w-3.5 rounded-full ring-1 ring-black/60"
                      style={{ background: PAWN_COLORS[cIdx] }}
                    />
                  ))}
                </span>
                <span>{opt.count}P</span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-4 gap-2">
          {(
            [
              { id: 'online', label: 'En línea', icon: <Globe className="h-4 w-4" /> },
              { id: 'friends', label: 'Amigos', icon: <Users className="h-4 w-4" /> },
              { id: 'bots', label: 'IA', icon: <Bot className="h-4 w-4" /> },
              { id: 'local', label: 'Local', icon: <Smartphone className="h-4 w-4" /> },
            ] as const
          ).map((op) => {
            const active = opponentMode === op.id;
            return (
              <button
                key={op.id}
                type="button"
                onClick={() => {
                  setOpponentMode(op.id);
                  setPlayErr('');
                }}
                className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-2xl px-1.5 py-2 text-[11px] font-extrabold transition-all sm:flex-row sm:gap-1.5 sm:text-xs cursor-pointer ${
                  active
                    ? 'bg-[#ffd166] text-[#3a2600] shadow-md'
                    : 'bg-black/30 text-[#bfe0cd] hover:text-white'
                }`}
              >
                {op.icon}
                <span>{op.label}</span>
              </button>
            );
          })}
        </div>

        {/* Friends Private Room Panel: Join by Code + Quick Friend Tags */}
        {opponentMode === 'friends' && (
          <div className="space-y-2.5 rounded-2xl border border-white/12 bg-black/35 p-3">
            <div className="flex items-center gap-2">
              <input
                type="text"
                maxLength={6}
                value={roomCodeInput}
                onChange={(e) => {
                  setRoomCodeInput(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''));
                  setPlayErr('');
                }}
                placeholder="Código de sala (ej. A7K9P2)"
                className="min-h-[40px] flex-1 rounded-xl border border-white/15 bg-black/40 px-3 font-mono text-xs font-bold tracking-widest text-white uppercase placeholder:normal-case placeholder:tracking-normal placeholder:text-white/40 outline-none focus:border-[#ffd166]"
              />
              <button
                type="button"
                disabled={roomBusy || roomCodeInput.trim().length < 6}
                onClick={handleJoinByCode}
                className="min-h-[40px] shrink-0 rounded-xl bg-gradient-to-b from-[#34d399] to-[#15803d] px-4 text-xs font-black text-white shadow disabled:opacity-45 cursor-pointer"
              >
                Unirse
              </button>
            </div>

            {friendTargets.length === 0 ? (
              <button
                type="button"
                onClick={onGoFriends}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-white/25 py-2 text-xs font-bold text-[#ffd166] cursor-pointer"
              >
                <UserPlus className="h-4 w-4" />
                <span>+ Agregar amigos</span>
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-1.5">
                {friendTargets.map((f) => {
                  const selected = trimmedInvites.some((x) => x.username === f.username);
                  return (
                    <button
                      key={f.username}
                      type="button"
                      onClick={() => toggleInvite(f)}
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold transition-all cursor-pointer ${
                        selected
                          ? 'bg-[#ffd166] text-[#3a2600]'
                          : 'bg-white/10 text-white hover:bg-white/20'
                      }`}
                    >
                      {selected && <Check className="h-3 w-3" />}
                      <span>{f.username}</span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={onGoFriends}
                  aria-label="Ir a amigos"
                  className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-[#ffd166] cursor-pointer"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        )}

        {opponentMode === 'online' && !isCloudMode && (
          <div className="rounded-xl border border-[#ffd166]/35 bg-[#ffd166]/10 px-3 py-2 text-center text-[11px] font-bold text-[#ffd166]">
            Inicia sesión con Google para emparejamiento real En línea
          </div>
        )}
      </div>

      {/* 3. Stake Bar & Presets */}
      {isLocalMode ? (
        <div className="flex min-h-[56px] items-center justify-center gap-2 rounded-[22px] border border-white/15 bg-black/30 px-4 py-3 text-center text-xs font-extrabold text-[#bfe0cd]">
          <span>📱 Partida Local · Sin monedas ni créditos</span>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-2 rounded-[22px] bg-black/35 p-1.5">
            {(
              [
                { id: 'free', icon: <span className="text-base leading-none">🎲</span>, label: 'Libre' },
                {
                  id: 'coins',
                  icon: <span className="text-base leading-none">🪙</span>,
                  label: `${coinStake}`,
                },
                {
                  id: 'cash',
                  icon: creditsAllowed ? (
                    <CreditIcon className="h-5 w-5" />
                  ) : (
                    <Lock className="h-4 w-4 text-white/60" />
                  ),
                  label: creditsAllowed ? formatCreditsLabel(cashStake) : 'Solo Real',
                },
              ] as const
            ).map((b) => {
              const active = betKind === b.id;
              const lockedCash = b.id === 'cash' && !creditsAllowed;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => {
                    if (lockedCash) {
                      setPlayErr('Créditos solo en En línea o Amigos (personas reales).');
                      return;
                    }
                    setBetKind(b.id);
                    setPlayErr('');
                  }}
                  className={`flex min-h-[52px] items-center justify-center gap-1.5 rounded-2xl py-3 text-xs font-black transition-all sm:text-sm ${
                    lockedCash
                      ? 'bg-black/25 text-white/40 cursor-not-allowed'
                      : active
                        ? 'bg-gradient-to-b from-[#ffe08a] to-[#d99b1e] text-[#3a2600] shadow-md cursor-pointer'
                        : 'text-[#bfe0cd] hover:text-white cursor-pointer'
                  }`}
                >
                  {b.icon}
                  <span>{b.label}</span>
                </button>
              );
            })}
          </div>

          {opponentMode === 'bots' && (
            <p className="text-center text-[11px] font-semibold text-[#bfe0cd]/80">
              🤖 Contra IA: juega Gratis o apuesta Monedas 🪙 (Créditos solo contra jugadores reales)
            </p>
          )}

          {betKind !== 'free' ? (
            <div className="grid grid-cols-4 gap-2">
              {(betKind === 'coins' ? COIN_STAKES : CASH_STAKES).map((v) => {
                const selected = betKind === 'coins' ? coinStake === v : cashStake === v;
                return (
                  <button
                    key={v}
                    type="button"
                    onClick={() => {
                      if (betKind === 'coins') setCoinStake(v);
                      else setCashStake(v);
                      setPlayErr('');
                    }}
                    className={`flex min-h-[46px] items-center justify-center gap-1.5 rounded-2xl text-xs font-extrabold transition-all sm:text-sm cursor-pointer ${
                      selected
                        ? 'bg-[#ffd166] text-[#3a2600] shadow'
                        : 'bg-black/35 text-white hover:bg-white/15'
                    }`}
                  >
                    {betKind === 'coins' ? (
                      `🪙 ${v}`
                    ) : (
                      <>
                        <CreditIcon className="h-4 w-4" />
                        <span>{formatCredits(v)}</span>
                      </>
                    )}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="flex min-h-[46px] items-center justify-center rounded-2xl border border-white/10 bg-black/25 text-xs font-bold text-[#bfe0cd]">
              🎲 Partida amistosa · gana 🪙 gratis al jugar
            </div>
          )}
        </div>
      )}

      {/* 4. Equipped Loadout Bar + Giant Tactile Play Action */}
      <div className="space-y-3">
        <button
          type="button"
          onClick={onGoShop}
          className="flex min-h-[48px] w-full items-center justify-between gap-2 rounded-2xl border border-white/15 bg-black/30 px-4 py-2.5 text-left transition hover:bg-black/40 cursor-pointer"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#ffd166]/20 text-[#ffd166]">
              <Palette className="h-4 w-4" />
            </span>
            <div className="min-w-0 truncate text-xs font-bold text-white">
              {equippedBoardName} · {equippedPieceName} · {equippedDiceName}
            </div>
          </div>
          <span className="shrink-0 rounded-full bg-[#ffd166]/20 px-2.5 py-1 text-[11px] font-extrabold text-[#ffd166]">
            Tienda
          </span>
        </button>

        <button
          type="button"
          disabled={roomBusy}
          onClick={handleLaunch}
          className="flex min-h-[66px] w-full items-center justify-center gap-3 rounded-[26px] bg-gradient-to-b from-[#ffe89e] via-[#ffd166] to-[#d99b1e] px-6 text-lg font-black tracking-wide text-[#2a1b00] shadow-[0_7px_0_#7a4c04] active:translate-y-0.5 disabled:opacity-60 cursor-pointer"
        >
          <Play className="h-6 w-6 fill-current" />
          <span>
            {roomBusy
              ? 'CONECTANDO...'
              : opponentMode === 'friends'
                ? `CREAR SALA · ${playerCount}P`
                : opponentMode === 'online'
                  ? `BUSCAR PARTIDA · ${playerCount}P`
                  : `JUGAR · ${playerCount}P`}
          </span>
          {!isLocalMode && betKind !== 'free' && (
            <span className="inline-flex items-center gap-1 rounded-full bg-black/15 px-3 py-1 text-sm font-black tabular-nums">
              {betKind === 'coins' ? (
                <>
                  <Trophy className="h-4 w-4" />
                  <span>🪙 {coinPrize}</span>
                </>
              ) : (
                <>
                  <CreditIcon className="h-4 w-4" />
                  <span>{formatCreditsLabel(cashPrize)}</span>
                </>
              )}
            </span>
          )}
        </button>

        {playErr && <p className="text-center text-xs font-bold text-[#ff8a8a]">{playErr}</p>}
      </div>
    </div>
  );
};
