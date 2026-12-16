import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Coins, Disc3, Sparkles, Wallet } from 'lucide-react';
import { UserAccount } from '../types';
import {
  CloudLiveBetDoc,
  subscribeCloudLiveBets,
} from '../services/firestoreService';
import {
  LiveTableBetEntry,
  generateWheelBotBets,
} from '../utils/liveTableFeed';
import { sound } from '../utils/sound';
import { formatCoins, formatCredits, formatCreditsLabel } from '../utils/storage';
import { CreditIcon } from './CreditIcon';
import { LiveBetsPanel } from './LiveBetsPanel';
import { WinCelebration, WinCelebrationData } from './WinCelebration';

interface WheelBetViewProps {
  user: UserAccount;
  username: string;
  communityNames: string[];
  isCloudMode: boolean;
  onGoBack: () => void;
  onGoWallet: () => void;
  onStartRound: (params: {
    betKind: 'coins' | 'cash';
    stakeAmount: number;
    summary: string;
  }) => Promise<string | null>;
  onSettleRound: (params: {
    roundId: string;
    betKind: 'coins' | 'cash';
    stakeAmount: number;
    outcome: 'won' | 'lost';
    multiplierBps: number;
    payoutAmount: number;
    summary: string;
  }) => Promise<void>;
  onToast: (msg: string) => void;
}

type WheelSectorKey = 'emerald' | 'sapphire' | 'ruby' | 'crown';

interface SectorOption {
  key: WheelSectorKey;
  label: string;
  mult: number;
  count: number;
  color: string;
  textColor: string;
  badgeBg: string;
}

const WHEEL_SECTORS: SectorOption[] = [
  {
    key: 'emerald',
    label: 'Esmeralda',
    mult: 2,
    count: 7,
    color: '#10b981',
    textColor: '#ffffff',
    badgeBg: 'from-[#34d399] to-[#059669]',
  },
  {
    key: 'sapphire',
    label: 'Zafiro',
    mult: 3,
    count: 5,
    color: '#3b82f6',
    textColor: '#ffffff',
    badgeBg: 'from-[#60a5fa] to-[#1d4ed8]',
  },
  {
    key: 'ruby',
    label: 'Rubí',
    mult: 5,
    count: 3,
    color: '#f43f5e',
    textColor: '#ffffff',
    badgeBg: 'from-[#fb7185] to-[#be123c]',
  },
  {
    key: 'crown',
    label: 'Corona Oro',
    mult: 12,
    count: 1,
    color: '#ffd166',
    textColor: '#2a1b00',
    badgeBg: 'from-[#fde68a] to-[#d97706]',
  },
];

// 16 evenly distributed wheel slots (22.5 deg each)
const WHEEL_SLOTS: WheelSectorKey[] = [
  'crown',
  'emerald',
  'sapphire',
  'emerald',
  'ruby',
  'sapphire',
  'emerald',
  'sapphire',
  'emerald',
  'ruby',
  'emerald',
  'sapphire',
  'emerald',
  'ruby',
  'sapphire',
  'emerald',
];

const COIN_STAKES = [20, 50, 100, 200, 500];
const CASH_STAKES = [10, 20, 50, 100, 200]; // 1, 2, 5, 10, 20 Cr

export const WheelBetView: React.FC<WheelBetViewProps> = ({
  user,
  username,
  communityNames,
  isCloudMode,
  onGoBack,
  onGoWallet,
  onStartRound,
  onSettleRound,
  onToast,
}) => {
  const [betKind, setBetKind] = useState<'coins' | 'cash'>('coins');
  const [coinStake, setCoinStake] = useState<number>(50);
  const [cashStake, setCashStake] = useState<number>(20); // 2 Cr
  const [selectedSector, setSelectedSector] =
    useState<WheelSectorKey>('emerald');

  const [spinning, setSpinning] = useState<boolean>(false);
  const [wheelAngle, setWheelAngle] = useState<number>(0);
  const [recentHistory, setRecentHistory] = useState<
    Array<{ id: number; key: WheelSectorKey; mult: number }>
  >([
    { id: 1, key: 'emerald', mult: 2 },
    { id: 2, key: 'sapphire', mult: 3 },
    { id: 3, key: 'ruby', mult: 5 },
    { id: 4, key: 'emerald', mult: 2 },
    { id: 5, key: 'sapphire', mult: 3 },
    { id: 6, key: 'crown', mult: 12 },
  ]);
  const [statusMsg, setStatusMsg] = useState<string>(
    'Elige un color multiplicador y gira la Rueda Imperial'
  );
  const [winPopup, setWinPopup] = useState<WinCelebrationData | null>(null);
  const [userLiveEntry, setUserLiveEntry] = useState<LiveTableBetEntry | null>(
    null
  );
  const roundSeqRef = useRef<number>(1);
  const [botFeed, setBotFeed] = useState<LiveTableBetEntry[]>(() =>
    generateWheelBotBets(1, communityNames, username).map((b, i) => {
      if (i >= 4) return b;
      const mult = b.pickKind === 'x12' ? 12 : b.pickKind === 'x5' ? 5 : b.pickKind === 'x3' ? 3 : 2;
      const won = Math.random() < (mult === 12 ? 0.14 : mult === 5 ? 0.25 : 0.4);
      return {
        ...b,
        status: won ? ('won' as const) : ('lost' as const),
        multiplierBps: won ? mult * 100 : 0,
        payoutAmount: won ? b.stakeAmount * mult : 0,
      };
    })
  );
  const [cloudFeed, setCloudFeed] = useState<CloudLiveBetDoc[]>([]);
  const mountedRef = useRef(true);
  const tickTimerRef = useRef<number | null>(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (tickTimerRef.current !== null) {
        window.clearInterval(tickTimerRef.current);
      }
    };
  }, []);

  // Continuous live bets stream (bots always keep rolling even when solo)
  useEffect(() => {
    const interval = window.setInterval(() => {
      roundSeqRef.current += 1;
      const fresh = generateWheelBotBets(
        roundSeqRef.current,
        communityNames,
        username
      ).slice(0, 3).map((b) => {
        const mult = b.pickKind === 'x12' ? 12 : b.pickKind === 'x5' ? 5 : b.pickKind === 'x3' ? 3 : 2;
        const won = Math.random() < (mult === 12 ? 0.12 : mult === 5 ? 0.24 : mult === 3 ? 0.34 : 0.45);
        return {
          ...b,
          status: won ? ('won' as const) : ('lost' as const),
          multiplierBps: won ? mult * 100 : 0,
          payoutAmount: won ? b.stakeAmount * mult : 0,
          updatedAt: Date.now(),
        };
      });
      setBotFeed((prev) => [...fresh, ...prev].slice(0, 12));
    }, 3600);
    return () => window.clearInterval(interval);
  }, [communityNames, username]);

  useEffect(() => {
    if (!isCloudMode) {
      setCloudFeed([]);
      return;
    }
    return subscribeCloudLiveBets('wheel', (items) => {
      setCloudFeed(items);
    });
  }, [isCloudMode]);

  const activeStake = betKind === 'coins' ? coinStake : cashStake;
  const activeOption =
    WHEEL_SECTORS.find((s) => s.key === selectedSector) || WHEEL_SECTORS[0];
  const canAfford =
    betKind === 'coins'
      ? Math.floor(user.coins) >= activeStake
      : Math.floor(user.balance) >= activeStake;

  const mergedFeed = useMemo<LiveTableBetEntry[]>(() => {
    const mappedCloud: LiveTableBetEntry[] = cloudFeed
      .filter((c) => c.uid !== user.uid)
      .map((c) => ({
        id: c.id,
        username: c.username,
        betKind: c.betKind,
        stakeAmount: Math.round(c.stakeAmount),
        status: c.status,
        multiplierBps: c.multiplierBps,
        payoutAmount: Math.round(c.payoutAmount),
        detail: c.detail,
        updatedAt: c.updatedAt,
        isUser: false,
      }));
    const list: LiveTableBetEntry[] = [];
    if (userLiveEntry) list.push(userLiveEntry);
    list.push(...mappedCloud, ...botFeed);
    return list.slice(0, 14);
  }, [botFeed, cloudFeed, user.uid, userLiveEntry]);

  // SVG sector geometry
  const sectorPaths = useMemo(() => {
    const count = WHEEL_SLOTS.length;
    const stepDeg = 360 / count;
    const r = 135;
    const cx = 150;
    const cy = 150;

    return WHEEL_SLOTS.map((key, idx) => {
      const def = WHEEL_SECTORS.find((s) => s.key === key)!;
      // Start slot 0 centered at -90deg (top) when wheelAngle == 0
      const startDeg = -90 - stepDeg / 2 + idx * stepDeg;
      const endDeg = startDeg + stepDeg;
      const midDeg = startDeg + stepDeg / 2;
      const rad1 = (startDeg * Math.PI) / 180;
      const rad2 = (endDeg * Math.PI) / 180;
      const x1 = cx + r * Math.cos(rad1);
      const y1 = cy + r * Math.sin(rad1);
      const x2 = cx + r * Math.cos(rad2);
      const y2 = cy + r * Math.sin(rad2);
      const d = `M ${cx} ${cy} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`;

      const labelR = 98;
      const lx = cx + labelR * Math.cos((midDeg * Math.PI) / 180);
      const ly = cy + labelR * Math.sin((midDeg * Math.PI) / 180);

      return { idx, key, def, d, lx, ly, midDeg };
    });
  }, []);

  const handleSpin = async () => {
    if (spinning) return;
    if (!canAfford) {
      onToast(
        betKind === 'coins'
          ? 'No tienes suficientes monedas.'
          : 'No tienes suficientes créditos. Recarga en Caja.'
      );
      return;
    }

    const opt = activeOption;
    const roundId = await onStartRound({
      betKind,
      stakeAmount: activeStake,
      summary: `Rueda Imperial · ${opt.label} (${opt.mult}×)`,
    });
    if (!roundId || !mountedRef.current) return;

    setSpinning(true);
    setWinPopup(null);
    setStatusMsg(`Girando por ${opt.label} (${opt.mult}×)...`);

    setUserLiveEntry({
      id: `user_${roundId}`,
      username,
      betKind,
      stakeAmount: activeStake,
      status: 'playing',
      multiplierBps: opt.mult * 100,
      payoutAmount: 0,
      detail: opt.label,
      updatedAt: Date.now(),
      isUser: true,
    });

    // Pick random winning slot
    const targetIdx = Math.floor(Math.random() * WHEEL_SLOTS.length);
    const landedKey = WHEEL_SLOTS[targetIdx];
    const landedDef = WHEEL_SECTORS.find((s) => s.key === landedKey)!;

    // Align targetIdx to top pointer (0 deg) after 5 full rotations
    const stepDeg = 360 / WHEEL_SLOTS.length;
    const desiredMod = (360 - targetIdx * stepDeg) % 360;
    const currentMod = ((wheelAngle % 360) + 360) % 360;
    const deltaMod = (desiredMod - currentMod + 360) % 360;
    const jitter = (Math.random() - 0.5) * (stepDeg * 0.45);
    const nextAngle = wheelAngle + 5 * 360 + deltaMod + jitter;
    setWheelAngle(nextAngle);

    // Ticking SFX while wheel spins
    let ticks = 0;
    if (tickTimerRef.current !== null) {
      window.clearInterval(tickTimerRef.current);
    }
    tickTimerRef.current = window.setInterval(() => {
      ticks += 1;
      sound.playRouletteTick();
      if (ticks >= 22 && tickTimerRef.current !== null) {
        window.clearInterval(tickTimerRef.current);
        tickTimerRef.current = null;
      }
    }, 170);

    window.setTimeout(() => {
      if (!mountedRef.current) return;
      if (tickTimerRef.current !== null) {
        window.clearInterval(tickTimerRef.current);
        tickTimerRef.current = null;
      }
      const won = landedKey === opt.key;
      const payout = won ? activeStake * opt.mult : 0;
      const multBps = won ? opt.mult * 100 : 0;

      setSpinning(false);
      setRecentHistory((prev) =>
        [{ id: Date.now(), key: landedKey, mult: landedDef.mult }, ...prev].slice(
          0,
          10
        )
      );

      setUserLiveEntry({
        id: `user_${roundId}`,
        username,
        betKind,
        stakeAmount: activeStake,
        status: won ? 'won' : 'lost',
        multiplierBps: multBps,
        payoutAmount: payout,
        detail: `${landedDef.label} ${landedDef.mult}×`,
        updatedAt: Date.now(),
        isUser: true,
      });

      if (won) {
        sound.playWin();
        setStatusMsg(
          `¡Cayó en ${landedDef.label} (${landedDef.mult}×)! Ganaste ${
            betKind === 'coins'
              ? `${formatCoins(payout)} 🪙`
              : formatCreditsLabel(payout)
          }`
        );
        setWinPopup({
          id: Date.now(),
          amountLabel:
            betKind === 'coins'
              ? formatCoins(payout)
              : formatCreditsLabel(payout),
          currency: betKind,
          multiplierLabel: `${opt.mult}×`,
          subtitle: `${landedDef.label}`,
        });
      } else {
        sound.playClawSlip();
        setStatusMsg(
          `Cayó en ${landedDef.label} (${landedDef.mult}×). Sigue girando.`
        );
      }

      void onSettleRound({
        roundId,
        betKind,
        stakeAmount: activeStake,
        outcome: won ? 'won' : 'lost',
        multiplierBps: multBps,
        payoutAmount: payout,
        summary: won
          ? `Rueda Imperial · ${landedDef.label} (${opt.mult}×)`
          : `Rueda Imperial · Cayó ${landedDef.label}`,
      });
    }, 4250);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <WinCelebration win={winPopup} onDismiss={() => setWinPopup(null)} />

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#ffd166]/25 bg-[#071f14]/90 px-4 py-3 shadow-lg">
        <button
          type="button"
          onClick={onGoBack}
          className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 text-xs font-extrabold text-white transition hover:bg-white/20 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Juegos</span>
        </button>

        <div className="flex items-center gap-2">
          <Disc3 className="h-5 w-5 text-[#ffd166]" />
          <h2 className="font-display text-lg font-black tracking-wide text-[#ffd166] sm:text-xl">
            RUEDA IMPERIAL
          </h2>
        </div>

        <button
          type="button"
          onClick={onGoWallet}
          className="inline-flex items-center gap-3 rounded-xl border border-white/15 bg-black/40 px-3 py-1.5 text-xs font-black tabular-nums cursor-pointer"
        >
          <span className="inline-flex items-center gap-1 text-[#ffd166]">
            🪙 {formatCoins(user.coins)}
          </span>
          <span className="inline-flex items-center gap-1 text-[#5ee69a]">
            <CreditIcon className="h-4 w-4" />
            {formatCreditsLabel(user.balance)}
          </span>
          <Wallet className="h-3.5 w-3.5 text-white/60" />
        </button>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="space-y-4 rounded-[28px] border-2 border-[#ffd166]/35 bg-gradient-to-b from-[#0b2f1e] via-[#061f13] to-[#04140c] p-4 shadow-2xl lg:col-span-7 sm:p-5">
          {/* Wheel Stage */}
          <div className="relative flex flex-col items-center justify-center rounded-3xl border border-[#ffd166]/25 bg-black/45 px-4 py-5">
            <div className="mb-2 flex items-center gap-1.5 text-[11px] font-black tracking-widest text-[#ffe89e]/80 uppercase">
              <Sparkles className="h-3.5 w-3.5 text-[#ffd166]" />
              <span>16 Sectores · Pagos Enteros hasta 12×</span>
            </div>

            {/* Top Pointer */}
            <div className="relative flex items-center justify-center">
              <div
                aria-hidden="true"
                className="absolute -top-2.5 z-20 h-0 w-0 border-x-[12px] border-t-[22px] border-x-transparent border-t-[#ffd166] drop-shadow-[0_4px_8px_rgba(0,0,0,0.8)]"
              />
              <div
                className="transition-transform duration-[4200ms] ease-[cubic-bezier(0.12,0.8,0.16,1)]"
                style={{ transform: `rotate(${wheelAngle}deg)` }}
              >
                <svg viewBox="0 0 300 300" className="h-60 w-60 sm:h-72 sm:w-72">
                  <circle
                    cx="150"
                    cy="150"
                    r="145"
                    fill="#1a1204"
                    stroke="#ffd166"
                    strokeWidth="6"
                  />
                  {sectorPaths.map((s) => (
                    <g key={s.idx}>
                      <path
                        d={s.d}
                        fill={s.def.color}
                        stroke="#051b10"
                        strokeWidth="2.5"
                      />
                      <text
                        x={s.lx}
                        y={s.ly}
                        fill={s.def.textColor}
                        fontSize="14"
                        fontWeight="900"
                        textAnchor="middle"
                        dominantBaseline="middle"
                        transform={`rotate(${s.midDeg + 90}, ${s.lx}, ${s.ly})`}
                      >
                        {s.def.mult}×
                      </text>
                    </g>
                  ))}
                  {/* Hub */}
                  <circle
                    cx="150"
                    cy="150"
                    r="30"
                    fill="#071f14"
                    stroke="#ffd166"
                    strokeWidth="4"
                  />
                  <text
                    x="150"
                    y="153"
                    fill="#ffd166"
                    fontSize="15"
                    fontWeight="900"
                    textAnchor="middle"
                    dominantBaseline="middle"
                  >
                    LC
                  </text>
                </svg>
              </div>
            </div>

            <p className="mt-3 text-center text-xs font-extrabold text-[#d9f2e4]">
              {statusMsg}
            </p>

            {/* Recent Sector Chips */}
            <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
              {recentHistory.map((h) => {
                const sec = WHEEL_SECTORS.find((s) => s.key === h.key)!;
                return (
                  <span
                    key={h.id}
                    className="rounded-md px-2 py-0.5 font-mono text-[11px] font-black shadow"
                    style={{ background: sec.color, color: sec.textColor }}
                  >
                    {h.mult}×
                  </span>
                );
              })}
            </div>
          </div>

          {/* Sector Buttons */}
          <div>
            <p className="mb-2 text-[11px] font-black tracking-wider text-[#bfe0cd] uppercase">
              1. Elige sector ganador
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {WHEEL_SECTORS.map((sec) => {
                const active = selectedSector === sec.key;
                return (
                  <button
                    key={sec.key}
                    type="button"
                    disabled={spinning}
                    onClick={() => setSelectedSector(sec.key)}
                    className={`flex flex-col items-center justify-center rounded-2xl border px-2 py-2.5 transition-all cursor-pointer disabled:opacity-60 ${
                      active
                        ? 'border-[#ffd166] bg-white/15 ring-2 ring-[#ffd166]/45'
                        : 'border-white/15 bg-black/35 hover:border-white/35'
                    }`}
                  >
                    <span
                      className={`rounded-lg bg-gradient-to-b ${sec.badgeBg} px-2.5 py-0.5 font-mono text-sm font-black shadow`}
                      style={{ color: sec.textColor }}
                    >
                      {sec.mult}×
                    </span>
                    <span className="mt-1 text-xs font-black text-white">
                      {sec.label}
                    </span>
                    <span className="text-[10px] font-semibold text-white/60">
                      {sec.count}/16 casillas
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Stake Controls (Integer Only) */}
          <div className="space-y-2.5 rounded-2xl border border-white/10 bg-black/35 p-3">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={spinning}
                onClick={() => setBetKind('coins')}
                className={`flex min-h-[42px] items-center justify-center gap-2 rounded-xl text-xs font-black transition cursor-pointer ${
                  betKind === 'coins'
                    ? 'bg-[#ffd166] text-[#2a1b00] shadow'
                    : 'bg-white/5 text-[#bfe0cd] hover:bg-white/10'
                }`}
              >
                <Coins className="h-4 w-4" />
                <span>Oro ({formatCoins(user.coins)} 🪙)</span>
              </button>
              <button
                type="button"
                disabled={spinning}
                onClick={() => setBetKind('cash')}
                className={`flex min-h-[42px] items-center justify-center gap-2 rounded-xl text-xs font-black transition cursor-pointer ${
                  betKind === 'cash'
                    ? 'bg-[#5ee69a] text-[#052414] shadow'
                    : 'bg-white/5 text-[#bfe0cd] hover:bg-white/10'
                }`}
              >
                <CreditIcon className="h-4 w-4" />
                <span>Créditos ({formatCreditsLabel(user.balance)})</span>
              </button>
            </div>

            <div className="grid grid-cols-5 gap-1.5">
              {(betKind === 'coins' ? COIN_STAKES : CASH_STAKES).map((v) => {
                const selected = activeStake === v;
                return (
                  <button
                    key={v}
                    type="button"
                    disabled={spinning}
                    onClick={() =>
                      betKind === 'coins' ? setCoinStake(v) : setCashStake(v)
                    }
                    className={`flex min-h-[40px] items-center justify-center gap-1 rounded-xl font-mono text-xs font-black transition cursor-pointer ${
                      selected
                        ? 'bg-[#ffd166] text-[#2a1b00] shadow'
                        : 'bg-black/45 text-white hover:bg-white/15'
                    }`}
                  >
                    {betKind === 'coins' ? (
                      <span>🪙 {v}</span>
                    ) : (
                      <span>{formatCredits(v)} Cr</span>
                    )}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              disabled={spinning || !canAfford}
              onClick={handleSpin}
              className="flex min-h-[54px] w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-b from-[#ffe89e] via-[#ffd166] to-[#d99b1e] px-5 text-base font-black text-[#2a1b00] shadow-[0_5px_0_#7a4c04] active:translate-y-0.5 disabled:opacity-50 cursor-pointer"
            >
              <Disc3 className={`h-5 w-5 ${spinning ? 'animate-spin' : ''}`} />
              <span>
                {spinning
                  ? 'GIRANDO RUEDA...'
                  : `GIRAR POR ${activeOption.mult}× (${
                      betKind === 'coins'
                        ? `${formatCoins(activeStake * activeOption.mult)} 🪙`
                        : formatCreditsLabel(activeStake * activeOption.mult)
                    })`}
              </span>
            </button>
          </div>
        </div>

        {/* Live Players Panel */}
        <div className="lg:col-span-5">
          <LiveBetsPanel
            title="Jugadores en Rueda"
            roundStatusLabel={spinning ? 'Girando…' : 'En vivo'}
            entries={mergedFeed}
          />
        </div>
      </div>
    </div>
  );
};
