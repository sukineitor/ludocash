import React, { useEffect, useState } from 'react';
import { Bot, Check, Coins, Crown, Play, Skull, Smartphone, Timer, UserPlus, Users } from 'lucide-react';
import {
  BetKind,
  FriendInviteTarget,
  GameMode,
  PlayerCount,
  TableOpponentMode,
  UserAccount,
} from '../types';
import { APP_CFG, formatMoney } from '../utils/storage';

interface PlayLobbyProps {
  user: UserAccount;
  allUsers: Record<string, UserAccount>;
  preselectedInvites: FriendInviteTarget[];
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
  badge: string;
  renderArt: (active: boolean) => React.ReactNode;
}[] = [
  {
    id: 'classic',
    label: 'Clásico',
    badge: '4 ★',
    renderArt: (active) => (
      <div
        className={`mx-auto flex h-10 w-10 items-center justify-center rounded-xl border ${
          active
            ? 'border-[#ffd166] bg-[#ffd166]/20 text-[#ffd166]'
            : 'border-white/15 bg-black/30 text-[#ffd166]/85'
        }`}
      >
        <Crown className="h-5 w-5" />
      </div>
    ),
  },
  {
    id: 'timed_3',
    label: 'Matar 3m',
    badge: '3:00',
    renderArt: (active) => (
      <div
        className={`mx-auto flex h-10 w-10 items-center justify-center rounded-xl border ${
          active
            ? 'border-[#ff6b6b] bg-[#c8102e]/30 text-[#ffd166]'
            : 'border-white/15 bg-black/30 text-[#ff8a8a]'
        }`}
      >
        <Skull className="h-5 w-5" />
      </div>
    ),
  },
  {
    id: 'timed_5',
    label: 'Matar 5m',
    badge: '5:00',
    renderArt: (active) => (
      <div
        className={`mx-auto flex h-10 w-10 items-center justify-center rounded-xl border ${
          active
            ? 'border-[#ff6b6b] bg-[#c8102e]/30 text-[#ffd166]'
            : 'border-white/15 bg-black/30 text-[#ffd166]/85'
        }`}
      >
        <Timer className="h-5 w-5" />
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
const CASH_STAKES = [100, 500, 1000, 2000];

export const PlayLobby: React.FC<PlayLobbyProps> = ({
  user,
  allUsers,
  preselectedInvites,
  onGoFriends,
  onStartMatch,
}) => {
  const [gameMode, setGameMode] = useState<GameMode>('classic');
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

  const cashPot = cashStake * playerCount;
  const cashPrize = cashPot - Math.floor((cashPot * APP_CFG.houseFeePct) / 100);
  const coinPrize = coinStake * playerCount;

  const handleLaunch = () => {
    setPlayErr('');
    if (betKind === 'cash') {
      if (isExcluded) {
        setPlayErr('Apuestas pausadas. Usa 🪙 o Libre.');
        return;
      }
      if (user.balance < cashStake) {
        setPlayErr('Saldo S/ insuficiente.');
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
    <div className="space-y-3">
      {/* Mode Visual Cards */}
      <div className="rounded-[20px] border border-white/15 bg-white/[0.07] p-3 shadow-lg backdrop-blur-sm space-y-3">
        <div className="grid grid-cols-3 gap-2">
          {MODE_OPTIONS.map((m) => {
            const active = gameMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setGameMode(m.id)}
                className={`flex flex-col items-center justify-center gap-1.5 rounded-2xl border-2 px-2 py-2.5 text-center transition-all cursor-pointer ${
                  active
                    ? 'border-[#ffd166] bg-[#ffd166]/15 text-white shadow'
                    : 'border-white/15 bg-black/25 text-[#bfe0cd] hover:border-white/30'
                }`}
              >
                {m.renderArt(active)}
                <div className="text-[11px] font-extrabold leading-none sm:text-xs">
                  {m.label}
                </div>
                <span className="rounded-md bg-black/35 px-1.5 py-0.5 text-[9px] font-bold text-[#ffd166]">
                  {m.badge}
                </span>
              </button>
            );
          })}
        </div>

        {/* Visual Players + Opponents + Invite Launcher Row */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Player Count Visual Pawn Chips */}
          <div className="flex flex-1 items-center gap-1.5 rounded-xl border border-white/10 bg-black/25 p-1">
            {PLAYER_OPTIONS.map((opt) => {
              const active = playerCount === opt.count;
              return (
                <button
                  key={opt.count}
                  type="button"
                  onClick={() => setPlayerCount(opt.count)}
                  className={`flex flex-1 items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-extrabold transition-all cursor-pointer ${
                    active
                      ? 'bg-[#ffd166] text-[#3a2600] shadow'
                      : 'text-[#bfe0cd] hover:bg-white/10'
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

          {/* Bots vs Local Icon Buttons */}
          <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-black/25 p-1">
            <button
              type="button"
              onClick={() => setOpponentMode('bots')}
              aria-label="Contra Bots IA"
              title="Bots IA"
              className={`flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-extrabold transition-all cursor-pointer ${
                opponentMode === 'bots'
                  ? 'bg-[#ffd166] text-[#3a2600] shadow'
                  : 'text-[#bfe0cd] hover:bg-white/10'
              }`}
            >
              <Bot className="h-3.5 w-3.5" />
              <span>IA</span>
            </button>
            <button
              type="button"
              onClick={() => setOpponentMode('local')}
              aria-label="Modo Local"
              title="Local"
              className={`flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-extrabold transition-all cursor-pointer ${
                opponentMode === 'local'
                  ? 'bg-[#ffd166] text-[#3a2600] shadow'
                  : 'text-[#bfe0cd] hover:bg-white/10'
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" />
              <span>Local</span>
            </button>
          </div>

          {/* Compact Invite Toggle Button (expands friend chips on click) */}
          <button
            type="button"
            onClick={() => setShowInvitePanel((v) => !v)}
            aria-label="Invitar amigos"
            className={`flex items-center gap-1 rounded-xl border px-2.5 py-2 text-[11px] font-extrabold transition-all cursor-pointer ${
              showInvitePanel || trimmedInvites.length > 0
                ? 'border-[#ffd166] bg-[#ffd166]/20 text-[#ffd166]'
                : 'border-white/15 bg-black/25 text-[#bfe0cd] hover:border-white/30'
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            <span>
              {trimmedInvites.length > 0 ? `${trimmedInvites.length}/${maxInvites}` : '+'}
            </span>
          </button>
        </div>

        {/* Progressive Friend Chips (revealed only when Invite button tapped) */}
        {showInvitePanel && (
          <div className="rounded-xl border border-white/10 bg-black/25 p-2.5">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[11px] font-bold text-[#ffd166]">
                Invitar ({trimmedInvites.length}/{maxInvites})
              </span>
              <button
                type="button"
                onClick={onGoFriends}
                className="inline-flex items-center gap-1 rounded-lg bg-[#ffd166]/15 px-2 py-0.5 text-[11px] font-bold text-[#ffd166] hover:bg-[#ffd166]/25 cursor-pointer"
              >
                <UserPlus className="h-3 w-3" />
                <span>+ ID</span>
              </button>
            </div>
            {friendTargets.length === 0 ? (
              <button
                type="button"
                onClick={onGoFriends}
                className="w-full rounded-lg border border-dashed border-white/20 py-2 text-[11px] font-semibold text-[#bfe0cd] hover:border-[#ffd166]/60 cursor-pointer"
              >
                + Agregar amigos por ID
              </button>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {friendTargets.map((f) => {
                  const selected = trimmedInvites.some((x) => x.username === f.username);
                  return (
                    <button
                      key={f.username}
                      type="button"
                      onClick={() => toggleInvite(f)}
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold transition-all cursor-pointer ${
                        selected
                          ? 'border-[#ffd166] bg-[#ffd166] text-[#3a2600]'
                          : 'border-white/15 bg-white/5 text-white hover:border-white/35'
                      }`}
                    >
                      {selected && <Check className="h-3 w-3" />}
                      <span>{f.username}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bet Selector Card (Stake buttons reveal cleanly after choosing Coins / Cash) */}
      <div className="rounded-[20px] border-2 border-[#ffd166]/50 bg-gradient-to-br from-[#2a1d04]/75 via-[#0b3b26]/90 to-[#062216]/95 p-3 shadow-xl space-y-2.5">
        <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-black/35 p-1">
          {(
            [
              { id: 'free', icon: '🎲', label: 'Libre' },
              { id: 'coins', icon: '🪙', label: `${coinStake}` },
              { id: 'cash', icon: '💵', label: formatMoney(cashStake) },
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
                className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-extrabold transition-all cursor-pointer ${
                  active
                    ? 'bg-gradient-to-b from-[#ffe08a] to-[#d99b1e] text-[#3a2600] shadow'
                    : 'text-[#bfe0cd] hover:text-white'
                }`}
              >
                <span className="text-sm leading-none">{b.icon}</span>
                <span>{b.label}</span>
              </button>
            );
          })}
        </div>

        {/* Progressive Stake Picker (shows after selecting 🪙 or 💵) */}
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
                  className={`rounded-xl border py-1.5 text-xs font-extrabold cursor-pointer ${
                    selected
                      ? 'border-[#ffd166] bg-[#ffd166] text-[#3a2600]'
                      : 'border-white/15 bg-black/30 text-white hover:bg-white/15'
                  }`}
                >
                  {betKind === 'coins' ? `🪙 ${v}` : formatMoney(v)}
                </button>
              );
            })}
          </div>
        )}

        {/* Compact Prize Strip */}
        <div className="flex items-center justify-between rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-xs">
          {betKind === 'free' ? (
            <>
              <span className="text-[#bfe0cd]">Sin apuesta</span>
              <span className="font-extrabold text-[#ffd166]">+🪙 al ganar</span>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setShowStakeMenu((v) => !v)}
                className="font-semibold text-[#bfe0cd] underline decoration-dotted cursor-pointer"
              >
                {showStakeMenu ? 'Ocultar montos' : `Cambiar (${playerCount}×)`}
              </button>
              <span className="flex items-center gap-1 text-sm font-extrabold text-[#ffd166] tabular-nums">
                <Coins className="h-3.5 w-3.5" />
                {betKind === 'coins' ? `🪙 ${coinPrize}` : formatMoney(cashPrize)}
              </span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={handleLaunch}
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-[#ffe89e] via-[#ffd166] to-[#b8760b] px-6 text-base font-extrabold tracking-wide text-[#2a1b00] shadow-[0_4px_0_#7a4c04] active:translate-y-0.5 cursor-pointer"
        >
          <Play className="h-5 w-5 fill-current" />
          <span>
            JUGAR {playerCount}P{gameMode === 'timed_3' ? ' · 3m' : gameMode === 'timed_5' ? ' · 5m' : ''}
          </span>
        </button>

        {playErr && <p className="text-center text-xs font-bold text-[#ff8a8a]">{playErr}</p>}
      </div>
    </div>
  );
};
