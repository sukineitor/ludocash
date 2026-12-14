import React, { useEffect, useState } from 'react';
import { Bot, Check, Crown, Play, Skull, Smartphone, Timer, Trophy, UserPlus, Users } from 'lucide-react';
import {
  BetKind,
  FriendInviteTarget,
  GameMode,
  PlayerCount,
  TableOpponentMode,
  UserAccount,
} from '../types';
import { formatCredits, formatCreditsLabel } from '../utils/storage';
import { CreditIcon } from './CreditIcon';

interface PlayLobbyProps {
  user: UserAccount;
  allUsers: Record<string, UserAccount>;
  preselectedInvites: FriendInviteTarget[];
  initialGameMode?: GameMode;
  onGoFriends: () => void;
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
    tileCls: 'from-[#22c55e] to-[#15803d] shadow-[0_5px_0_#0d4f25] text-white',
    activeRing: 'ring-3 ring-[#ffd166] scale-[1.02]',
    icon: <Crown className="h-7 w-7 drop-shadow" />,
  },
  {
    id: 'timed_3',
    label: 'Matar 3m',
    sub: '3:00',
    tileCls: 'from-[#f97316] to-[#dc2626] shadow-[0_5px_0_#7f1d1d] text-white',
    activeRing: 'ring-3 ring-[#ffd166] scale-[1.02]',
    icon: <Skull className="h-7 w-7 drop-shadow" />,
  },
  {
    id: 'timed_5',
    label: 'Matar 5m',
    sub: '5:00',
    tileCls: 'from-[#38bdf8] to-[#1d4ed8] shadow-[0_5px_0_#1e3a8a] text-white',
    activeRing: 'ring-3 ring-[#ffd166] scale-[1.02]',
    icon: <Timer className="h-7 w-7 drop-shadow" />,
  },
];

const PLAYER_OPTIONS: { count: PlayerCount; dots: number[] }[] = [
  { count: 2, dots: [0, 2] },
  { count: 3, dots: [0, 1, 2] },
  { count: 4, dots: [0, 1, 2, 3] },
];

const PAWN_COLORS = ['#DC0B2B', '#009E49', '#F59E0B', '#0B5FFF'];
const COIN_STAKES = [50, 100, 250, 500];
const CASH_STAKES = [100, 500, 1000, 2000];

export const PlayLobby: React.FC<PlayLobbyProps> = ({
  user,
  allUsers,
  preselectedInvites,
  initialGameMode = 'classic',
  onGoFriends,
  onStartMatch,
}) => {
  const [gameMode, setGameMode] = useState<GameMode>(initialGameMode);
  const [playerCount, setPlayerCount] = useState<PlayerCount>(4);
  const [opponentMode, setOpponentMode] = useState<TableOpponentMode>('bots');
  const [betKind, setBetKind] = useState<BetKind>('coins');
  const [coinStake, setCoinStake] = useState<number>(100);
  const [cashStake, setCashStake] = useState<number>(500);
  const [invited, setInvited] = useState<FriendInviteTarget[]>(preselectedInvites);
  const [showInvitePanel, setShowInvitePanel] = useState<boolean>(
    preselectedInvites.length > 0
  );
  const [showStakeMenu, setShowStakeMenu] = useState<boolean>(false);
  const [playErr, setPlayErr] = useState('');

  useEffect(() => {
    setGameMode(initialGameMode);
  }, [initialGameMode]);

  useEffect(() => {
    if (preselectedInvites.length > 0) {
      setInvited(preselectedInvites.slice(0, playerCount - 1));
      setShowInvitePanel(true);
    }
  }, [preselectedInvites, playerCount]);

  const maxInvites = playerCount - 1;
  const trimmedInvites = invited.slice(0, maxInvites);
  const isExcluded = user.excludedUntil > Date.now();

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

  const handleLaunch = () => {
    setPlayErr('');
    if (betKind === 'cash') {
      if (isExcluded) {
        setPlayErr('Usa 🪙 o Libre.');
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

  const friendTargets: FriendInviteTarget[] = user.friends
    .map((fname) => {
      const acc = allUsers[fname];
      return acc ? { username: fname, playerId: acc.playerId } : null;
    })
    .filter((x): x is FriendInviteTarget => x !== null);

  return (
    <div className="mx-auto max-w-[620px] space-y-4">
      {/* Glossy 3D Arcade Mode Tiles */}
      <div className="grid grid-cols-3 gap-2.5">
        {MODE_OPTIONS.map((m) => {
          const active = gameMode === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => setGameMode(m.id)}
              className={`relative flex flex-col items-center justify-center gap-1.5 rounded-[22px] bg-gradient-to-b px-2 py-3.5 text-center transition-all cursor-pointer ${m.tileCls} ${
                active ? m.activeRing : 'opacity-80 hover:opacity-100'
              }`}
            >
              {m.icon}
              <div className="text-xs font-black tracking-tight sm:text-sm">{m.label}</div>
              <span className="rounded-full bg-black/25 px-2 py-0.5 text-[10px] font-bold">
                {m.sub}
              </span>
            </button>
          );
        })}
      </div>

      {/* Compact Controls Row: Players + Mode + Friends */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-1 items-center gap-1 rounded-2xl bg-black/30 p-1">
          {PLAYER_OPTIONS.map((opt) => {
            const active = playerCount === opt.count;
            return (
              <button
                key={opt.count}
                type="button"
                onClick={() => setPlayerCount(opt.count)}
                className={`flex flex-1 items-center justify-center gap-1 rounded-xl py-2 text-xs font-extrabold transition-all cursor-pointer ${
                  active ? 'bg-[#ffd166] text-[#3a2600] shadow' : 'text-[#bfe0cd] hover:bg-white/10'
                }`}
              >
                <span className="flex -space-x-1">
                  {opt.dots.map((cIdx) => (
                    <span
                      key={cIdx}
                      className="h-2.5 w-2.5 rounded-full ring-1 ring-black/60"
                      style={{ background: PAWN_COLORS[cIdx] }}
                    />
                  ))}
                </span>
                <span>{opt.count}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1 rounded-2xl bg-black/30 p-1">
          <button
            type="button"
            onClick={() => setOpponentMode('bots')}
            aria-label="Bots IA"
            className={`flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-extrabold transition-all cursor-pointer ${
              opponentMode === 'bots' ? 'bg-[#ffd166] text-[#3a2600] shadow' : 'text-[#bfe0cd]'
            }`}
          >
            <Bot className="h-3.5 w-3.5" />
            <span>IA</span>
          </button>
          <button
            type="button"
            onClick={() => setOpponentMode('local')}
            aria-label="Local"
            className={`flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-extrabold transition-all cursor-pointer ${
              opponentMode === 'local' ? 'bg-[#ffd166] text-[#3a2600] shadow' : 'text-[#bfe0cd]'
            }`}
          >
            <Smartphone className="h-3.5 w-3.5" />
            <span>Local</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => setShowInvitePanel((v) => !v)}
          aria-label="Invitar amigos"
          className={`flex items-center gap-1 rounded-2xl px-3 py-2.5 text-xs font-extrabold transition-all cursor-pointer ${
            showInvitePanel || trimmedInvites.length > 0
              ? 'bg-[#ffd166] text-[#3a2600]'
              : 'bg-black/30 text-[#bfe0cd] hover:text-white'
          }`}
        >
          <Users className="h-4 w-4" />
          <span>{trimmedInvites.length > 0 ? `${trimmedInvites.length}/${maxInvites}` : '+'}</span>
        </button>
      </div>

      {/* Friend Chips Drawer */}
      {showInvitePanel && (
        <div className="rounded-2xl bg-black/30 p-3">
          {friendTargets.length === 0 ? (
            <button
              type="button"
              onClick={onGoFriends}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-white/25 py-2 text-xs font-bold text-[#ffd166] cursor-pointer"
            >
              <UserPlus className="h-3.5 w-3.5" />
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
                className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-xs font-bold text-[#ffd166] cursor-pointer"
              >
                <UserPlus className="h-3 w-3" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Stake Bar + Play Action */}
      <div className="space-y-3 pt-1">
        <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-black/35 p-1.5">
          {(
            [
              { id: 'free', icon: <span className="text-sm leading-none">🎲</span>, label: 'Libre' },
              { id: 'coins', icon: <span className="text-sm leading-none">🪙</span>, label: `${coinStake}` },
              {
                id: 'cash',
                icon: <CreditIcon className="h-4 w-4" />,
                label: formatCreditsLabel(cashStake),
              },
            ] as const
          ).map((b) => {
            const active = betKind === b.id;
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => {
                  if (b.id === 'free') {
                    setBetKind('free');
                    setShowStakeMenu(false);
                  } else if (betKind === b.id) {
                    setShowStakeMenu((v) => !v);
                  } else {
                    setBetKind(b.id);
                    setShowStakeMenu(true);
                  }
                  setPlayErr('');
                }}
                className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-extrabold transition-all cursor-pointer ${
                  active
                    ? 'bg-gradient-to-b from-[#ffe08a] to-[#d99b1e] text-[#3a2600] shadow'
                    : 'text-[#bfe0cd] hover:text-white'
                }`}
              >
                {b.icon}
                <span>{b.label}</span>
              </button>
            );
          })}
        </div>

        {betKind !== 'free' && showStakeMenu && (
          <div className="grid grid-cols-4 gap-1.5">
            {(betKind === 'coins' ? COIN_STAKES : CASH_STAKES).map((v) => {
              const selected = betKind === 'coins' ? coinStake === v : cashStake === v;
              return (
                <button
                  key={v}
                  type="button"
                  onClick={() => {
                    if (betKind === 'coins') setCoinStake(v);
                    else setCashStake(v);
                    setShowStakeMenu(false);
                    setPlayErr('');
                  }}
                  className={`flex items-center justify-center gap-1 rounded-xl py-2 text-xs font-extrabold cursor-pointer ${
                    selected
                      ? 'bg-[#ffd166] text-[#3a2600]'
                      : 'bg-black/35 text-white hover:bg-white/15'
                  }`}
                >
                  {betKind === 'coins' ? (
                    `🪙 ${v}`
                  ) : (
                    <>
                      <CreditIcon className="h-3.5 w-3.5" />
                      <span>{formatCredits(v)}</span>
                    </>
                  )}
                </button>
              );
            })}
          </div>
        )}

        <button
          type="button"
          onClick={handleLaunch}
          className="flex min-h-[54px] w-full items-center justify-center gap-2.5 rounded-[22px] bg-gradient-to-b from-[#ffe89e] via-[#ffd166] to-[#d99b1e] px-6 text-base font-black tracking-wide text-[#2a1b00] shadow-[0_6px_0_#7a4c04] active:translate-y-0.5 cursor-pointer"
        >
          <Play className="h-5 w-5 fill-current" />
          <span>JUGAR · {playerCount}P</span>
          {betKind !== 'free' && (
            <span className="inline-flex items-center gap-1 rounded-full bg-black/15 px-2.5 py-0.5 text-xs font-black tabular-nums">
              {betKind === 'coins' ? (
                <>
                  <Trophy className="h-3.5 w-3.5" />
                  <span>🪙 {coinPrize}</span>
                </>
              ) : (
                <>
                  <CreditIcon className="h-3.5 w-3.5" />
                  <span>{formatCreditsLabel(cashStake)}</span>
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
