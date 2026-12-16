import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, Coins, Hand, Sparkles, Wallet } from 'lucide-react';
import { UserAccount } from '../types';
import {
  CloudLiveBetDoc,
  subscribeCloudLiveBets,
} from '../services/firestoreService';
import {
  LiveTableBetEntry,
  generateClawBotEntry,
} from '../utils/liveTableFeed';
import { sound } from '../utils/sound';
import { formatCoins, formatCredits, formatCreditsLabel } from '../utils/storage';
import { CreditIcon } from './CreditIcon';
import { LiveBetsPanel } from './LiveBetsPanel';
import { WinCelebration, WinCelebrationData } from './WinCelebration';

interface ClawMachineViewProps {
  user: UserAccount;
  username: string;
  communityNames: string[];
  isCloudMode: boolean;
  onGoBack: () => void;
  onGoWallet: () => void;
  onStartRound: (params: {
    betKind: 'cash';
    stakeAmount: number;
    summary: string;
  }) => Promise<string | null>;
  onSettleRound: (params: {
    roundId: string;
    betKind: 'cash';
    stakeAmount: number;
    outcome: 'won' | 'lost';
    multiplierBps: number;
    payoutAmount: number;
    coinReward?: number;
    summary: string;
  }) => Promise<void>;
  onToast: (msg: string) => void;
}

interface ClawPrizeItem {
  id: string;
  name: string;
  emoji: string;
  rewardKind: 'cash' | 'coins';
  multOrCoinFactor: number; // for cash: integer multiplier (2, 3, 5); for coins: coins per 1 Cr
  xPct: number; // 20..88 horizontal position inside pit
  yOffset: number; // visual layering
  bg: string;
  border: string;
}

const CLAW_PRIZES: ClawPrizeItem[] = [
  {
    id: 'gold_bear',
    name: 'Osito Oro',
    emoji: '🧸',
    rewardKind: 'coins',
    multOrCoinFactor: 50,
    xPct: 24,
    yOffset: 4,
    bg: 'from-[#fde68a] to-[#d97706]',
    border: 'border-[#fef08a]',
  },
  {
    id: 'credit_star',
    name: 'Estrella 2× Cr',
    emoji: '💎',
    rewardKind: 'cash',
    multOrCoinFactor: 2,
    xPct: 37,
    yOffset: -4,
    bg: 'from-[#93c5fd] to-[#1d4ed8]',
    border: 'border-[#bfdbfe]',
  },
  {
    id: 'gold_chest',
    name: 'Cofre Oro',
    emoji: '🪙',
    rewardKind: 'coins',
    multOrCoinFactor: 80,
    xPct: 50,
    yOffset: 2,
    bg: 'from-[#fcd34d] to-[#b45309]',
    border: 'border-[#fef3c7]',
  },
  {
    id: 'credit_crown',
    name: 'Corona 3× Cr',
    emoji: '👑',
    rewardKind: 'cash',
    multOrCoinFactor: 3,
    xPct: 63,
    yOffset: -2,
    bg: 'from-[#60a5fa] to-[#1e40af]',
    border: 'border-[#dbeafe]',
  },
  {
    id: 'gold_dragon',
    name: 'Dragón Oro',
    emoji: '🐉',
    rewardKind: 'coins',
    multOrCoinFactor: 120,
    xPct: 75,
    yOffset: 5,
    bg: 'from-[#fbbf24] to-[#92400e]',
    border: 'border-[#fde68a]',
  },
  {
    id: 'credit_jackpot',
    name: 'Cápsula 5× Cr',
    emoji: '💠',
    rewardKind: 'cash',
    multOrCoinFactor: 5,
    xPct: 86,
    yOffset: 0,
    bg: 'from-[#38bdf8] to-[#0369a1]',
    border: 'border-[#e0f2fe]',
  },
];

// Integer Credit stakes ONLY (10 cents = 1 Cr -> 1, 2, 5, 10, 20, 50 Cr)
const CLAW_CASH_STAKES = [10, 20, 50, 100, 200, 500];
const CYCLE_STORAGE_KEY = 'luckCash.clawCycle.v1';

interface ClawCycleState {
  playsInCycle: number;
  targetTurn: number;
}

function loadClawCycle(): ClawCycleState {
  try {
    const raw = localStorage.getItem(CYCLE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ClawCycleState;
      if (
        typeof parsed.playsInCycle === 'number' &&
        typeof parsed.targetTurn === 'number' &&
        parsed.targetTurn >= 3 &&
        parsed.targetTurn <= 5
      ) {
        return parsed;
      }
    }
  } catch {
    // ignore
  }
  return {
    playsInCycle: 0,
    targetTurn: 3 + Math.floor(Math.random() * 3), // 3, 4, or 5
  };
}

function saveClawCycle(state: ClawCycleState): void {
  try {
    localStorage.setItem(CYCLE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

type ClawPhase = 'idle' | 'descending' | 'grabbing' | 'lifting' | 'slipping' | 'delivering' | 'result';

export const ClawMachineView: React.FC<ClawMachineViewProps> = ({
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
  const [stakeCents, setStakeCents] = useState<number>(20); // 2 Cr default
  const [clawX, setClawX] = useState<number>(50); // 18..88
  const [phase, setPhase] = useState<ClawPhase>('idle');
  const [grabbedPrize, setGrabbedPrize] = useState<ClawPrizeItem | null>(null);
  const [clawClosed, setClawClosed] = useState(false);
  const [resultBanner, setResultBanner] = useState<{
    won: boolean;
    text: string;
    sub: string;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [winCelebration, setWinCelebration] = useState<WinCelebrationData | null>(null);

  // Live bets feed (bots + cloud)
  const [botFeed, setBotFeed] = useState<LiveTableBetEntry[]>(() =>
    Array.from({ length: 6 }, (_, i) => generateClawBotEntry(i + 1, communityNames, username))
  );
  const [cloudFeed, setCloudFeed] = useState<LiveTableBetEntry[]>([]);
  const [userEntries, setUserEntries] = useState<LiveTableBetEntry[]>([]);
  const botSeqRef = useRef(10);
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  // Continuous live bots feed even when idle
  useEffect(() => {
    const id = window.setInterval(() => {
      botSeqRef.current += 1;
      const entry = generateClawBotEntry(botSeqRef.current, communityNames, username);
      setBotFeed((prev) => [entry, ...prev].slice(0, 10));
    }, 3400);
    return () => window.clearInterval(id);
  }, [communityNames, username]);

  // Real cloud feed
  useEffect(() => {
    if (!isCloudMode) {
      setCloudFeed([]);
      return;
    }
    const unsub = subscribeCloudLiveBets('claw', (docs: CloudLiveBetDoc[]) => {
      const mapped: LiveTableBetEntry[] = docs
        .filter((d) => d.uid !== user.uid)
        .map((d) => ({
          id: `cloud-${d.id}`,
          username: d.username,
          betKind: d.betKind,
          stakeAmount: d.stakeAmount,
          status: d.status,
          detail: d.detail,
          multiplierBps: d.multiplierBps,
          payoutAmount: d.payoutAmount,
          updatedAt: d.updatedAt,
        }));
      setCloudFeed(mapped);
    });
    return unsub;
  }, [isCloudMode, user.uid]);

  const combinedLiveEntries = useMemo(() => {
    return [...userEntries, ...cloudFeed, ...botFeed]
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .slice(0, 14);
  }, [userEntries, cloudFeed, botFeed]);

  const nearestPrize = useMemo(() => {
    let best = CLAW_PRIZES[0];
    let bestDist = Infinity;
    for (const p of CLAW_PRIZES) {
      const d = Math.abs(p.xPct - clawX);
      if (d < bestDist) {
        bestDist = d;
        best = p;
      }
    }
    return { prize: best, distance: bestDist };
  }, [clawX]);

  const moveClaw = useCallback(
    (delta: number) => {
      if (phase !== 'idle' && phase !== 'result') return;
      setResultBanner(null);
      setGrabbedPrize(null);
      setPhase('idle');
      setClawX((prev) => Math.max(18, Math.min(88, prev + delta)));
      sound.playRouletteTick(delta > 0 ? 80 : -80);
    },
    [phase]
  );

  // Keyboard arrow / space support
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        moveClaw(-6);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        moveClaw(6);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [moveClaw]);

  const handleDropClaw = async () => {
    if (busy || (phase !== 'idle' && phase !== 'result')) return;
    if (user.excludedUntil > Date.now()) {
      onToast('Tus apuestas en Créditos están pausadas.');
      return;
    }
    if (user.balance < stakeCents) {
      onToast('Créditos insuficientes. Recarga en Caja para jugar Garra Gold.');
      return;
    }

    setBusy(true);
    setResultBanner(null);
    setGrabbedPrize(null);
    setClawClosed(false);

    const target = nearestPrize.prize;
    const aligned = nearestPrize.distance <= 11;

    let roundId: string | null = null;
    try {
      roundId = await onStartRound({
        betKind: 'cash',
        stakeAmount: stakeCents,
        summary: `Garra · ${target.name}`,
      });
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'No se pudo iniciar la jugada.');
      setBusy(false);
      return;
    }

    if (!roundId) {
      setBusy(false);
      return;
    }

    // Programmed realistic claw machine cycle:
    // Guaranteed strong grip on targetTurn (turn 3..5), small 14% chance earlier, else drops/slips
    const cycle = loadClawCycle();
    const nextPlayCount = cycle.playsInCycle + 1;
    const hitProgrammedTurn = nextPlayCount >= cycle.targetTurn;
    const luckyEarlyGrip = Math.random() < 0.14;
    const willWin = aligned && (hitProgrammedTurn || luckyEarlyGrip);

    if (willWin) {
      saveClawCycle({
        playsInCycle: 0,
        targetTurn: 3 + Math.floor(Math.random() * 3),
      });
    } else {
      saveClawCycle({
        playsInCycle: nextPlayCount >= 5 ? 0 : nextPlayCount,
        targetTurn: cycle.targetTurn,
      });
    }

    const stakeCr = Math.round(stakeCents / 10);
    const wonCredits = willWin && target.rewardKind === 'cash';
    const wonCoins = willWin && target.rewardKind === 'coins';
    const finalMultiplierBps = wonCredits ? target.multOrCoinFactor * 100 : willWin ? 100 : 0;
    const finalPayoutCents = wonCredits ? stakeCents * target.multOrCoinFactor : 0;
    const finalCoinReward = wonCoins ? stakeCr * target.multOrCoinFactor : 0;

    // Add live user row
    const userRowId = `usr-claw-${Date.now()}`;
    setUserEntries((prev) =>
      [
        {
          id: userRowId,
          username,
          isUser: true,
          betKind: 'cash' as const,
          stakeAmount: stakeCents,
          status: 'playing' as const,
          detail: target.name,
          payoutAmount: 0,
          updatedAt: Date.now(),
        },
        ...prev,
      ].slice(0, 6)
    );

    // Phase 1: Drop down
    setPhase('descending');
    sound.playClawDrop();

    const t1 = window.setTimeout(() => {
      // Phase 2: Grab item
      setPhase('grabbing');
      setClawClosed(true);
      if (aligned) {
        setGrabbedPrize(target);
      }
      sound.playChatPop();

      const t2 = window.setTimeout(() => {
        // Phase 3: Lift up
        setPhase('lifting');

        const t3 = window.setTimeout(() => {
          if (!willWin) {
            // Realistic arcade slip halfway up!
            setPhase('slipping');
            setClawClosed(false);
            setGrabbedPrize(null);
            sound.playClawSlip();

            const t4 = window.setTimeout(() => {
              setPhase('result');
              setResultBanner({
                won: false,
                text: aligned ? '¡La garra perdió fuerza y lo soltó!' : 'La garra no alcanzó la cápsula',
                sub: 'Sigue intentando · el próximo turno puede venir con agarre firme',
              });
              setUserEntries((prev) =>
                prev.map((e) =>
                  e.id === userRowId
                    ? { ...e, status: 'lost', detail: 'La garra soltó el premio', updatedAt: Date.now() }
                    : e
                )
              );
              void onSettleRound({
                roundId: roundId!,
                betKind: 'cash',
                stakeAmount: stakeCents,
                outcome: 'lost',
                multiplierBps: 0,
                payoutAmount: 0,
                coinReward: 0,
                summary: `Garra · soltó ${target.name}`,
              }).finally(() => setBusy(false));
            }, 720);
            timersRef.current.push(t4);
          } else {
            // Phase 4: Deliver cleanly to the Prize Chute (left)
            setPhase('delivering');
            setClawX(12);

            const t4 = window.setTimeout(() => {
              setClawClosed(false);
              setGrabbedPrize(null);
              setPhase('result');
              sound.playWin();

              if (wonCredits) {
                setResultBanner({
                  won: true,
                  text: `¡ATRAPADO! +${formatCreditsLabel(finalPayoutCents)}`,
                  sub: `${target.name} (${target.multOrCoinFactor}× Créditos)`,
                });
                setWinCelebration({
                  id: Date.now(),
                  amountLabel: formatCreditsLabel(finalPayoutCents),
                  currency: 'cash',
                  multiplierLabel: `${target.multOrCoinFactor}×`,
                  subtitle: target.name,
                });
              } else {
                setResultBanner({
                  won: true,
                  text: `¡ATRAPADO! +${formatCoins(finalCoinReward)} 🪙`,
                  sub: `${target.name} · Oro ganado`,
                });
                setWinCelebration({
                  id: Date.now(),
                  amountLabel: formatCoins(finalCoinReward),
                  currency: 'coins',
                  multiplierLabel: 'ORO',
                  subtitle: target.name,
                });
              }

              setUserEntries((prev) =>
                prev.map((e) =>
                  e.id === userRowId
                    ? {
                        ...e,
                        status: 'won',
                        detail: wonCredits
                          ? `${target.name} (${target.multOrCoinFactor}×)`
                          : `${target.name} (+${formatCoins(finalCoinReward)} 🪙)`,
                        multiplierBps: finalMultiplierBps,
                        payoutAmount: finalPayoutCents,
                        coinReward: finalCoinReward,
                        updatedAt: Date.now(),
                      }
                    : e
                )
              );

              void onSettleRound({
                roundId: roundId!,
                betKind: 'cash',
                stakeAmount: stakeCents,
                outcome: 'won',
                multiplierBps: finalMultiplierBps,
                payoutAmount: finalPayoutCents,
                coinReward: finalCoinReward,
                summary: wonCredits
                  ? `Garra · ${target.name} ${target.multOrCoinFactor}×`
                  : `Garra · ${target.name} +${finalCoinReward} Oro`,
              }).finally(() => setBusy(false));
            }, 880);
            timersRef.current.push(t4);
          }
        }, 720);
        timersRef.current.push(t3);
      }, 480);
      timersRef.current.push(t2);
    }, 680);
    timersRef.current.push(t1);
  };

  // Compute crane cable height & horizontal offset
  const cableDropPx =
    phase === 'descending' || phase === 'grabbing'
      ? 152
      : phase === 'lifting' || phase === 'slipping'
        ? 44
        : 22;

  const isPlaying = phase !== 'idle' && phase !== 'result';

  return (
    <div className="mx-auto max-w-[980px] space-y-4">
      <WinCelebration win={winCelebration} onDismiss={() => setWinCelebration(null)} />

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#60a5fa]/35 bg-[#061830]/95 px-4 py-3 shadow-lg">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onGoBack}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white hover:bg-white/20 cursor-pointer"
            aria-label="Volver"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-display text-lg font-black tracking-wide text-[#ffd166]">
                GARRA GOLD
              </h1>
              <span className="rounded bg-[#38bdf8]/20 px-1.5 py-0.5 text-[10px] font-black text-[#7dd3fc]">
                SOLO CRÉDITOS
              </span>
            </div>
            <p className="text-[11px] font-semibold text-[#bfdbfe]">
              Atrapa cápsulas de Oro 🪙 o Créditos enteros · Sujeta bien la garra
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onGoWallet}
          className="inline-flex items-center gap-2 rounded-xl border border-[#ffd166]/45 bg-black/40 px-3 py-1.5 text-xs font-extrabold text-[#ffd166] hover:bg-black/60 cursor-pointer tabular-nums"
        >
          <CreditIcon className="h-4 w-4" />
          <span>{formatCredits(user.balance)} Cr</span>
          <span className="text-white/40">|</span>
          <span>🪙 {formatCoins(user.coins)}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left: Arcade Claw Machine Cabinet */}
        <div className="space-y-3 lg:col-span-7">
          <div className="relative overflow-hidden rounded-[28px] border-4 border-[#38bdf8]/80 bg-gradient-to-b from-[#0a234e] via-[#071633] to-[#040d1f] p-3.5 shadow-[0_20px_55px_rgba(0,0,0,0.65)]">
            {/* Marquee Header */}
            <div className="mb-3 flex items-center justify-between rounded-2xl border border-[#ffd166]/60 bg-gradient-to-r from-[#be185d] via-[#7c3aed] to-[#1d4ed8] px-4 py-2 shadow-inner">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#fde047]" />
                <span className="font-display text-sm font-black tracking-widest text-white uppercase">
                  PRIZE CRANE · LUCK CASH
                </span>
              </div>
              <span className="rounded-md bg-black/45 px-2 py-0.5 font-mono text-[11px] font-black text-[#fde047] tabular-nums">
                1 JUGADA = {formatCreditsLabel(stakeCents)}
              </span>
            </div>

            {/* Glass Playfield */}
            <div className="relative h-[285px] w-full overflow-hidden rounded-[20px] border-2 border-[#7dd3fc]/50 bg-gradient-to-b from-[#0b1f44] via-[#0e2a5c] to-[#06132b] shadow-inner">
              {/* LED Strip Side Lights */}
              <div className="pointer-events-none absolute inset-y-2 left-1.5 w-1.5 rounded-full bg-gradient-to-b from-[#f472b6] via-[#fde047] to-[#38bdf8] opacity-80" />
              <div className="pointer-events-none absolute inset-y-2 right-1.5 w-1.5 rounded-full bg-gradient-to-b from-[#38bdf8] via-[#fde047] to-[#f472b6] opacity-80" />

              {/* Overhead Gantry Rail */}
              <div className="absolute inset-x-4 top-3 h-2.5 rounded-full bg-gradient-to-r from-slate-600 via-slate-300 to-slate-600 shadow" />

              {/* Target indicator column */}
              {phase === 'idle' && (
                <div
                  className="pointer-events-none absolute bottom-12 top-6 w-px border-l border-dashed border-[#fde047]/40 transition-all duration-150"
                  style={{ left: `${clawX}%` }}
                />
              )}

              {/* Moving Claw Trolley + Cable + 3-Prong Crane */}
              <div
                className="absolute top-2 z-20 -translate-x-1/2 transition-all duration-300 ease-out"
                style={{ left: `${clawX}%` }}
              >
                {/* Carriage */}
                <div className="mx-auto h-4 w-10 rounded-md border border-white/40 bg-gradient-to-b from-slate-200 to-slate-500 shadow" />
                {/* Steel Cable */}
                <div
                  className="mx-auto w-1 bg-gradient-to-r from-slate-400 via-white to-slate-400 transition-all duration-500"
                  style={{ height: `${cableDropPx}px` }}
                />
                {/* Claw Head & Arms */}
                <div className="relative mx-auto flex w-14 flex-col items-center">
                  <div className="h-3.5 w-6 rounded-t-lg border border-amber-200 bg-gradient-to-b from-[#ffd166] to-[#b45309]" />
                  <svg
                    viewBox="0 0 64 42"
                    className={`h-11 w-14 overflow-visible transition-transform duration-300 ${
                      phase === 'slipping' ? 'rotate-6' : ''
                    }`}
                  >
                    <path
                      d={
                        clawClosed
                          ? 'M26 2 L14 18 L24 34'
                          : 'M26 2 L8 18 L14 34'
                      }
                      fill="none"
                      stroke="#e2e8f0"
                      strokeWidth="4.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d={
                        clawClosed
                          ? 'M38 2 L50 18 L40 34'
                          : 'M38 2 L56 18 L50 34'
                      }
                      fill="none"
                      stroke="#e2e8f0"
                      strokeWidth="4.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <circle cx="32" cy="4" r="4" fill="#ffd166" />
                  </svg>

                  {/* Held Prize inside Claw */}
                  {grabbedPrize && (phase === 'grabbing' || phase === 'lifting' || phase === 'delivering') && (
                    <div
                      className={`-mt-4 flex h-12 w-12 items-center justify-center rounded-full border-2 bg-gradient-to-b shadow-lg ${grabbedPrize.bg} ${grabbedPrize.border}`}
                    >
                      <span className="text-2xl leading-none">{grabbedPrize.emoji}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Left PRIZE OUT Chute */}
              <div className="absolute bottom-0 left-3 z-10 flex h-20 w-16 flex-col items-center justify-end rounded-t-xl border-2 border-[#f472b6]/80 bg-[#050b18]/95 pb-2 shadow-inner">
                <div className="mb-1 h-8 w-11 rounded-lg border border-white/15 bg-black/80" />
                <span className="text-[8px] font-black tracking-wider text-[#f9a8d4]">
                  PRIZE OUT
                </span>
              </div>

              {/* Plushies & Prize Capsules Pit */}
              <div className="absolute inset-x-0 bottom-0 h-20 border-t-2 border-[#38bdf8]/40 bg-gradient-to-t from-[#040d1e] to-[#0b234d]/80">
                {CLAW_PRIZES.map((p) => {
                  const isTargeted = nearestPrize.prize.id === p.id && nearestPrize.distance <= 11;
                  const hiddenWhileCarried =
                    grabbedPrize?.id === p.id &&
                    (phase === 'lifting' || phase === 'delivering' || phase === 'grabbing');
                  return (
                    <button
                      key={p.id}
                      type="button"
                      disabled={isPlaying}
                      onClick={() => setClawX(p.xPct)}
                      style={{
                        left: `${p.xPct}%`,
                        bottom: `${14 + p.yOffset}px`,
                      }}
                      className={`absolute -translate-x-1/2 flex flex-col items-center transition-all cursor-pointer ${
                        hiddenWhileCarried ? 'opacity-20 scale-75' : 'opacity-100'
                      } ${isTargeted && !isPlaying ? 'scale-110' : 'hover:scale-105'}`}
                    >
                      <div
                        className={`flex h-12 w-12 items-center justify-center rounded-full border-2 bg-gradient-to-b shadow-lg ${p.bg} ${p.border} ${
                          isTargeted && !isPlaying ? 'ring-2 ring-[#fde047]' : ''
                        }`}
                      >
                        <span className="text-2xl leading-none">{p.emoji}</span>
                      </div>
                      <span className="mt-0.5 rounded bg-black/75 px-1.5 py-0.2 text-[9px] font-black text-white whitespace-nowrap">
                        {p.rewardKind === 'cash'
                          ? `${p.multOrCoinFactor}× Cr`
                          : `+${formatCoins(Math.round(stakeCents / 10) * p.multOrCoinFactor)} 🪙`}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Result Feedback Pill Inside Cabinet */}
              {resultBanner && (
                <div className="pointer-events-none absolute inset-x-4 top-12 z-30 flex justify-center">
                  <div
                    className={`rounded-2xl border-2 px-4 py-2 text-center shadow-xl backdrop-blur-md ${
                      resultBanner.won
                        ? 'border-[#5ee69a] bg-[#06361f]/95 text-[#bbf7d0]'
                        : 'border-rose-400/70 bg-[#2d0a12]/95 text-rose-100'
                    }`}
                  >
                    <div className="text-sm font-black">{resultBanner.text}</div>
                    <div className="text-[11px] opacity-85">{resultBanner.sub}</div>
                  </div>
                </div>
              )}
            </div>

            {/* Arcade Control Deck (Joystick Arrows + Drop Button) */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/15 bg-black/45 p-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isPlaying}
                  onClick={() => moveClaw(-7)}
                  aria-label="Mover garra a la izquierda"
                  className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/20 bg-white/10 text-white hover:bg-white/20 active:scale-95 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="h-6 w-6" />
                </button>
                <div className="min-w-[115px] text-center">
                  <div className="text-[10px] font-bold text-[#93c5fd] uppercase">Objetivo</div>
                  <div className="truncate text-xs font-black text-white">
                    {nearestPrize.distance <= 11
                      ? `${nearestPrize.prize.emoji} ${nearestPrize.prize.name}`
                      : 'Alinea sobre premio'}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isPlaying}
                  onClick={() => moveClaw(7)}
                  aria-label="Mover garra a la derecha"
                  className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/20 bg-white/10 text-white hover:bg-white/20 active:scale-95 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronRight className="h-6 w-6" />
                </button>
              </div>

              <button
                type="button"
                disabled={isPlaying || busy || user.balance < stakeCents}
                onClick={() => void handleDropClaw()}
                className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#f43f5e] to-[#be123c] px-5 text-sm font-black text-white shadow-[0_4px_0_#881337] transition active:translate-y-0.5 disabled:opacity-50 cursor-pointer sm:min-w-[180px]"
              >
                <Hand className="h-4 w-4" />
                <span>
                  {isPlaying
                    ? 'ATRAPANDO…'
                    : user.balance < stakeCents
                      ? 'CRÉDITOS INSUFICIENTES'
                      : `SOLTAR GARRA (${formatCreditsLabel(stakeCents)})`}
                </span>
              </button>
            </div>
          </div>

          {/* Stake Selector (Credits Only, Strictly Integer) */}
          <div className="rounded-[22px] border border-white/15 bg-black/40 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CreditIcon className="h-4 w-4" />
                <span className="text-xs font-black tracking-wide text-[#ffd166] uppercase">
                  Ficha por jugada (Solo Créditos enteros)
                </span>
              </div>
              {user.balance < stakeCents && (
                <button
                  type="button"
                  onClick={onGoWallet}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#ffd166] px-2.5 py-1 text-[11px] font-black text-[#2a1b00] cursor-pointer"
                >
                  <Wallet className="h-3 w-3" />
                  <span>Recargar</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {CLAW_CASH_STAKES.map((cents) => {
                const active = stakeCents === cents;
                return (
                  <button
                    key={cents}
                    type="button"
                    disabled={isPlaying}
                    onClick={() => setStakeCents(cents)}
                    className={`rounded-xl border py-2 text-xs font-black tabular-nums transition cursor-pointer disabled:opacity-50 ${
                      active
                        ? 'border-[#ffd166] bg-[#ffd166] text-[#2a1b00] shadow'
                        : 'border-white/15 bg-white/8 text-white hover:bg-white/15'
                    }`}
                  >
                    {formatCredits(cents)} Cr
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#bfdbfe]">
              <span className="inline-flex items-center gap-1">
                <Coins className="h-3.5 w-3.5 text-[#ffd166]" />
                <span>Peluches amarillos dan Oro 🪙 · Cápsulas azules dan 2×, 3× o 5× Créditos</span>
              </span>
            </div>
          </div>
        </div>

        {/* Right: Live Bets Panel */}
        <div className="lg:col-span-5">
          <LiveBetsPanel
            title="Jugadores en Garra Gold"
            entries={combinedLiveEntries}
            roundStatusLabel={isPlaying ? 'Garra en movimiento' : 'Máquina lista'}
          />
        </div>
      </div>
    </div>
  );
};
