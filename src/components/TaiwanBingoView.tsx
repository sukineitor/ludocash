import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Coins, PlusCircle, Play, Sparkles } from 'lucide-react';
import { UserAccount } from '../types';
import {
  CloudLiveBetDoc,
  subscribeCloudLiveBets,
} from '../services/firestoreService';
import {
  LiveTableBetEntry,
  generateTaiwanBingoBotEntry,
} from '../utils/liveTableFeed';
import { sound } from '../utils/sound';
import { formatCoins, formatCredits, formatCreditsLabel } from '../utils/storage';
import { CreditIcon } from './CreditIcon';
import { LiveBetsPanel } from './LiveBetsPanel';
import { WinCelebration, WinCelebrationData } from './WinCelebration';

interface TaiwanBingoViewProps {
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

interface FruitDef {
  id: 'cherry' | 'orange' | 'watermelon' | 'bell' | 'star' | 'seven';
  label: string;
  icon: string;
  mult: number;
  color: string;
}

const FRUITS: FruitDef[] = [
  { id: 'cherry', label: 'Cereza', icon: '🍒', mult: 2, color: '#ef4444' },
  { id: 'orange', label: 'Naranja', icon: '🍊', mult: 2, color: '#f97316' },
  { id: 'watermelon', label: 'Sandía', icon: '🍉', mult: 3, color: '#22c55e' },
  { id: 'bell', label: 'Campana', icon: '🔔', mult: 4, color: '#eab308' },
  { id: 'star', label: 'Estrella', icon: '⭐', mult: 6, color: '#38bdf8' },
  { id: 'seven', label: '77 Oro', icon: '77', mult: 10, color: '#f43f5e' },
];

// 18 pinball holes arranged in 4 staggered rows on the lower deck
interface HoleDef {
  idx: number;
  xPct: number;
  yPct: number;
  fruitId: FruitDef['id'];
}

const PINBALL_HOLES: HoleDef[] = [
  // Row 1 (4 holes)
  { idx: 0, xPct: 26, yPct: 22, fruitId: 'cherry' },
  { idx: 1, xPct: 42, yPct: 20, fruitId: 'orange' },
  { idx: 2, xPct: 58, yPct: 20, fruitId: 'watermelon' },
  { idx: 3, xPct: 74, yPct: 22, fruitId: 'bell' },
  // Row 2 (5 holes)
  { idx: 4, xPct: 20, yPct: 41, fruitId: 'orange' },
  { idx: 5, xPct: 35, yPct: 40, fruitId: 'star' },
  { idx: 6, xPct: 50, yPct: 39, fruitId: 'seven' },
  { idx: 7, xPct: 65, yPct: 40, fruitId: 'cherry' },
  { idx: 8, xPct: 80, yPct: 41, fruitId: 'watermelon' },
  // Row 3 (5 holes)
  { idx: 9, xPct: 22, yPct: 60, fruitId: 'bell' },
  { idx: 10, xPct: 36, yPct: 59, fruitId: 'cherry' },
  { idx: 11, xPct: 50, yPct: 58, fruitId: 'orange' },
  { idx: 12, xPct: 64, yPct: 59, fruitId: 'star' },
  { idx: 13, xPct: 78, yPct: 60, fruitId: 'cherry' },
  // Row 4 (4 holes)
  { idx: 14, xPct: 29, yPct: 79, fruitId: 'watermelon' },
  { idx: 15, xPct: 43, yPct: 80, fruitId: 'orange' },
  { idx: 16, xPct: 57, yPct: 80, fruitId: 'bell' },
  { idx: 17, xPct: 71, yPct: 79, fruitId: 'seven' },
];

const COIN_STAKES = [20, 50, 100, 200, 500];
const CASH_STAKES = [10, 20, 50, 100, 200]; // 1, 2, 5, 10, 20 Cr (integer)

function generateInitialSlots(): Record<FruitDef['id'], number> {
  const base: Record<FruitDef['id'], number> = {
    cherry: 0,
    orange: 0,
    watermelon: 0,
    bell: 0,
    star: 0,
    seven: 0,
  };
  // Pre-light 1 or 2 slots on 2–3 random fruits (never 3, so 4 balls remain genuinely challenging)
  const shuffled = [...FRUITS].sort(() => Math.random() - 0.5);
  base[shuffled[0].id] = Math.random() < 0.45 ? 2 : 1;
  base[shuffled[1].id] = 1;
  if (Math.random() < 0.6) {
    base[shuffled[2].id] = 1;
  }
  return base;
}

export const TaiwanBingoView: React.FC<TaiwanBingoViewProps> = ({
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
  const [baseStake, setBaseStake] = useState<number>(50);
  const [boostFactor, setBoostFactor] = useState<1 | 2 | 3>(1); // Aumentar apuesta ×1, ×2, ×3
  const [slots, setSlots] = useState<Record<FruitDef['id'], number>>(() => generateInitialSlots());
  const [litHoles, setLitHoles] = useState<number[]>([]);
  const [activeBallPos, setActiveBallPos] = useState<{ x: number; y: number } | null>(null);
  const [ringStep, setRingStep] = useState<number>(0);
  const [ballsLeft, setBallsLeft] = useState<number>(4);
  const [launching, setLaunching] = useState<boolean>(false);
  const [roundResult, setRoundResult] = useState<{
    won: boolean;
    title: string;
    detail: string;
  } | null>(null);
  const [winCelebration, setWinCelebration] = useState<WinCelebrationData | null>(null);

  // Live bets feed (bots + cloud)
  const [botFeed, setBotFeed] = useState<LiveTableBetEntry[]>(() =>
    Array.from({ length: 6 }, (_, i) => generateTaiwanBingoBotEntry(i + 1, communityNames, username))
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

  // Continuous live bots feed
  useEffect(() => {
    const id = window.setInterval(() => {
      botSeqRef.current += 1;
      const entry = generateTaiwanBingoBotEntry(botSeqRef.current, communityNames, username);
      setBotFeed((prev) => [entry, ...prev].slice(0, 10));
    }, 3600);
    return () => window.clearInterval(id);
  }, [communityNames, username]);

  // Real cloud feed
  useEffect(() => {
    if (!isCloudMode) {
      setCloudFeed([]);
      return;
    }
    const unsub = subscribeCloudLiveBets('taiwan_bingo', (docs: CloudLiveBetDoc[]) => {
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

  // Chase LED ring animation during ball drop
  useEffect(() => {
    if (!launching) return;
    const id = window.setInterval(() => {
      setRingStep((s) => (s + 1) % 24);
    }, 110);
    return () => window.clearInterval(id);
  }, [launching]);

  const totalStake = baseStake * boostFactor;
  const availableBalance = betKind === 'cash' ? user.balance : user.coins;

  const handleSelectBetKind = (kind: 'coins' | 'cash') => {
    if (launching) return;
    setBetKind(kind);
    setBaseStake(kind === 'cash' ? 20 : 50); // 2 Cr or 50 Coins
    setBoostFactor(1);
    setRoundResult(null);
  };

  const handleCycleBoost = () => {
    if (launching) return;
    setBoostFactor((prev) => (prev === 1 ? 2 : prev === 2 ? 3 : 1));
    sound.playChatPop();
  };

  const handleLaunchFourBalls = async () => {
    if (launching) return;
    if (betKind === 'cash' && user.excludedUntil > Date.now()) {
      onToast('Tus apuestas en Créditos están pausadas.');
      return;
    }
    if (availableBalance < totalStake) {
      onToast(
        betKind === 'cash'
          ? 'Créditos insuficientes. Recarga en Caja.'
          : 'Monedas insuficientes.'
      );
      return;
    }

    const startBoard = generateInitialSlots();
    setSlots(startBoard);
    setLitHoles([]);
    setBallsLeft(4);
    setRoundResult(null);
    setLaunching(true);

    let roundId: string | null = null;
    try {
      roundId = await onStartRound({
        betKind,
        stakeAmount: totalStake,
        summary: `Bingo Taiwanés (${boostFactor}× apuesta)`,
      });
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'No se pudo iniciar la jugada.');
      setLaunching(false);
      return;
    }
    if (!roundId) {
      setLaunching(false);
      return;
    }

    const userRowId = `usr-tb-${Date.now()}`;
    setUserEntries((prev) =>
      [
        {
          id: userRowId,
          username,
          isUser: true,
          betKind,
          stakeAmount: totalStake,
          status: 'playing' as const,
          detail: `${boostFactor}× apuesta · 4 bolitas`,
          payoutAmount: 0,
          updatedAt: Date.now(),
        },
        ...prev,
      ].slice(0, 6)
    );

    // Pre-compute 4 distinct pinball holes so every ball finds an open hole cleanly
    const availableHoles = [...PINBALL_HOLES].sort(() => Math.random() - 0.5);
    const chosenHoles = availableHoles.slice(0, 4);

    // Sequential 4-ball drop animation
    const currentSlots: Record<FruitDef['id'], number> = { ...startBoard };
    const settledHoles: number[] = [];

    const runBall = (ballIndex: number) => {
      if (ballIndex >= 4) {
        // Evaluate completed 4-of-a-kind fruit rows
        const completedFruits = FRUITS.filter((f) => currentSlots[f.id] >= 4);
        // Pay highest completed fruit (or sum if double line, strictly integer!)
        const totalMult =
          completedFruits.length > 0
            ? completedFruits.reduce((sum, f) => sum + f.mult, 0)
            : 0;
        const won = totalMult > 0;
        const payoutAmount = won ? totalStake * totalMult : 0;
        const multiplierBps = won ? totalMult * 100 : 0;
        const wonNames = completedFruits.map((f) => `${f.icon} ${f.label}`).join(' + ');

        setActiveBallPos(null);
        setLaunching(false);

        if (won) {
          sound.playWin();
          setRoundResult({
            won: true,
            title: `¡BINGO ${totalMult}×! +${
              betKind === 'cash' ? formatCreditsLabel(payoutAmount) : `${formatCoins(payoutAmount)} 🪙`
            }`,
            detail: `Completaste 4 de ${wonNames}`,
          });
          setWinCelebration({
            id: Date.now(),
            amountLabel:
              betKind === 'cash' ? formatCreditsLabel(payoutAmount) : formatCoins(payoutAmount),
            currency: betKind,
            multiplierLabel: `${totalMult}×`,
            subtitle: `Perla del Oriente · ${wonNames}`,
          });
        } else {
          sound.playClawSlip();
          setRoundResult({
            won: false,
            title: 'Sin línea de 4 objetos',
            detail: 'Ninguna fruta completó sus 4 casillas. ¡Inténtalo otra vez!',
          });
        }

        setUserEntries((prev) =>
          prev.map((e) =>
            e.id === userRowId
              ? {
                  ...e,
                  status: won ? 'won' : 'lost',
                  detail: won ? `4× ${wonNames}` : 'Sin línea de 4',
                  multiplierBps,
                  payoutAmount,
                  updatedAt: Date.now(),
                }
              : e
          )
        );

        void onSettleRound({
          roundId: roundId!,
          betKind,
          stakeAmount: totalStake,
          outcome: won ? 'won' : 'lost',
          multiplierBps,
          payoutAmount,
          summary: won ? `Bingo ${wonNames} (${totalMult}×)` : 'Bingo sin completar 4',
        });
        return;
      }

      const hole = chosenHoles[ballIndex];
      setBallsLeft(4 - ballIndex - 1);
      sound.playPinballLaunch();

      // Bounce trajectory keyframes
      setActiveBallPos({ x: 86, y: 8 });
      const t1 = window.setTimeout(() => {
        sound.playPinballPeg();
        setActiveBallPos({
          x: Math.max(18, Math.min(82, hole.xPct + (Math.random() < 0.5 ? -12 : 12))),
          y: Math.max(12, hole.yPct - 18),
        });
      }, 170);

      const t2 = window.setTimeout(() => {
        sound.playPinballPeg();
        setActiveBallPos({ x: hole.xPct, y: Math.max(14, hole.yPct - 7) });
      }, 330);

      const t3 = window.setTimeout(() => {
        setActiveBallPos({ x: hole.xPct, y: hole.yPct });
        sound.playPinballHole();
        settledHoles.push(hole.idx);
        setLitHoles([...settledHoles]);

        currentSlots[hole.fruitId] = Math.min(4, currentSlots[hole.fruitId] + 1);
        setSlots({ ...currentSlots });

        const tNext = window.setTimeout(() => runBall(ballIndex + 1), 240);
        timersRef.current.push(tNext);
      }, 480);

      timersRef.current.push(t1, t2, t3);
    };

    runBall(0);
  };

  return (
    <div className="mx-auto max-w-[980px] space-y-4">
      <WinCelebration win={winCelebration} onDismiss={() => setWinCelebration(null)} />

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#f87171]/45 bg-[#2a080d]/95 px-4 py-3 shadow-lg">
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
                PERLA DEL ORIENTE
              </h1>
              <span className="rounded bg-[#ef4444]/25 px-1.5 py-0.5 text-[10px] font-black text-[#fecaca]">
                BINGO TAIWANÉS
              </span>
            </div>
            <p className="text-[11px] font-semibold text-[#fecdd3]">
              Inserta 4 bolitas · Completa los 4 objetos iguales para multiplicar tu apuesta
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
        {/* Left: Authentic Perla del Oriente Cabinet */}
        <div className="space-y-3 lg:col-span-7">
          <div className="relative overflow-hidden rounded-[28px] border-4 border-[#dc2626] bg-gradient-to-b from-[#7f1d1d] via-[#450a0a] to-[#1a0505] p-3.5 shadow-[0_22px_55px_rgba(0,0,0,0.7)]">
            {/* Upper Digital LED Scoreboard */}
            <div className="mb-3 grid grid-cols-3 gap-2 rounded-2xl border-2 border-[#facc15]/60 bg-[#0b090c] p-2.5 text-center shadow-inner">
              <div>
                <div className="text-[9px] font-bold tracking-wider text-rose-300 uppercase">
                  APUESTA TOTAL
                </div>
                <div className="font-mono text-base font-black text-[#ef4444] tabular-nums">
                  {betKind === 'cash' ? formatCreditsLabel(totalStake) : `${formatCoins(totalStake)} 🪙`}
                </div>
              </div>
              <div>
                <div className="text-[9px] font-bold tracking-wider text-amber-200 uppercase">
                  BOLITAS
                </div>
                <div className="font-mono text-base font-black text-[#fde047] tabular-nums">
                  {ballsLeft} / 4
                </div>
              </div>
              <div>
                <div className="text-[9px] font-bold tracking-wider text-emerald-300 uppercase">
                  AUMENTO
                </div>
                <div className="font-mono text-base font-black text-[#5ee69a] tabular-nums">
                  {boostFactor}×
                </div>
              </div>
            </div>

            {/* Upper Matrix: Circular LED Ring + 6 Fruit Rows × 4 Boxes */}
            <div className="relative mb-3 rounded-[22px] border-2 border-[#fbbf24]/70 bg-gradient-to-b from-[#082f49] via-[#0c4a6e] to-[#082f49] p-3 shadow-inner">
              {/* Top chasing LED dots */}
              <div className="mb-2 flex justify-between px-1">
                {Array.from({ length: 12 }).map((_, i) => {
                  const lit = launching ? i === ringStep % 12 : i % 2 === 0;
                  return (
                    <span
                      key={i}
                      className={`h-2 w-2 rounded-full transition-colors ${
                        lit ? 'bg-[#fde047] shadow-[0_0_8px_#fde047]' : 'bg-white/20'
                      }`}
                    />
                  );
                })}
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {FRUITS.map((fruit) => {
                  const filled = slots[fruit.id];
                  const completed = filled >= 4;
                  return (
                    <div
                      key={fruit.id}
                      className={`flex items-center justify-between gap-2 rounded-xl border px-2.5 py-1.5 transition-all ${
                        completed
                          ? 'border-[#fde047] bg-[#14532d]/90 shadow-[0_0_16px_rgba(253,224,71,0.45)]'
                          : 'border-white/15 bg-black/35'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/10 text-sm font-black text-white">
                          {fruit.icon}
                        </span>
                        <div className="min-w-0">
                          <div className="truncate text-[11px] font-black text-white">
                            {fruit.label}
                          </div>
                          <div className="text-[10px] font-extrabold text-[#fde047]">
                            Paga {fruit.mult}×
                          </div>
                        </div>
                      </div>

                      {/* 4-Box Progress Indicator */}
                      <div className="flex shrink-0 items-center gap-1">
                        {[0, 1, 2, 3].map((boxIdx) => {
                          const isOn = boxIdx < filled;
                          return (
                            <span
                              key={boxIdx}
                              className={`flex h-6 w-6 items-center justify-center rounded-md border text-[11px] font-black transition-all ${
                                isOn
                                  ? 'border-[#fde047] bg-gradient-to-b from-[#fde047] to-[#f59e0b] text-[#2a1b00] shadow-[0_0_8px_rgba(250,204,21,0.75)]'
                                  : 'border-white/20 bg-black/50 text-white/25'
                              }`}
                            >
                              {isOn ? fruit.icon : '•'}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Bottom chasing LED dots */}
              <div className="mt-2 flex justify-between px-1">
                {Array.from({ length: 12 }).map((_, i) => {
                  const lit = launching ? 11 - i === ringStep % 12 : i % 2 === 1;
                  return (
                    <span
                      key={i}
                      className={`h-2 w-2 rounded-full transition-colors ${
                        lit ? 'bg-[#f43f5e] shadow-[0_0_8px_#f43f5e]' : 'bg-white/20'
                      }`}
                    />
                  );
                })}
              </div>
            </div>

            {/* Lower Pinball Hole Deck (Perla del Oriente Board) */}
            <div className="relative h-[230px] w-full overflow-hidden rounded-[20px] border-2 border-[#fde047]/65 bg-gradient-to-b from-[#0ea5e9]/35 via-[#0369a1]/45 to-[#082f49]/95 shadow-inner">
              {/* Left & Right Yellow/Red Triangular Bumpers (from cabinet photos) */}
              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 h-full w-full"
              >
                <polygon
                  points="2,38 15,88 2,92"
                  fill="#facc15"
                  stroke="#dc2626"
                  strokeWidth="2"
                />
                <polygon
                  points="98,38 85,88 98,92"
                  fill="#facc15"
                  stroke="#dc2626"
                  strokeWidth="2"
                />
              </svg>

              {/* 18 Glowing Pinball Holes */}
              {PINBALL_HOLES.map((hole) => {
                const fruit = FRUITS.find((f) => f.id === hole.fruitId)!;
                const isLit = litHoles.includes(hole.idx);
                return (
                  <div
                    key={hole.idx}
                    style={{ left: `${hole.xPct}%`, top: `${hole.yPct}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 flex h-9 w-9 flex-col items-center justify-center rounded-full border-2 transition-all ${
                      isLit
                        ? 'scale-110 border-[#fde047] bg-[#fde047] text-[#1a0f00] shadow-[0_0_16px_#fde047]'
                        : 'border-white/50 bg-[#04182b]/90 text-white shadow-inner'
                    }`}
                  >
                    <span className="text-xs leading-none">{fruit.icon}</span>
                    {isLit && (
                      <span className="mt-0.5 h-2 w-2 rounded-full bg-slate-200 ring-1 ring-slate-600" />
                    )}
                  </div>
                );
              })}

              {/* Moving Steel Ball */}
              {activeBallPos && (
                <div
                  style={{ left: `${activeBallPos.x}%`, top: `${activeBallPos.y}%` }}
                  className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-1/2 h-5 w-5 rounded-full border border-white bg-gradient-to-br from-white via-slate-300 to-slate-600 shadow-[0_0_14px_rgba(255,255,255,0.9)] transition-all duration-150"
                />
              )}

              {/* Result Overlay */}
              {roundResult && (
                <div className="pointer-events-none absolute inset-x-4 bottom-3 z-30 flex justify-center">
                  <div
                    className={`rounded-2xl border-2 px-4 py-2 text-center shadow-xl backdrop-blur-md ${
                      roundResult.won
                        ? 'border-[#5ee69a] bg-[#06361f]/95 text-[#bbf7d0]'
                        : 'border-rose-400/70 bg-[#2d0a12]/95 text-rose-100'
                    }`}
                  >
                    <div className="text-sm font-black">{roundResult.title}</div>
                    <div className="text-[11px] opacity-85">{roundResult.detail}</div>
                  </div>
                </div>
              )}
            </div>

            {/* Cabinet Action Buttons: AUMENTAR APUESTA + INICIO */}
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-12">
              <button
                type="button"
                disabled={launching}
                onClick={handleCycleBoost}
                className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border-2 border-[#fde047] bg-gradient-to-b from-[#facc15] to-[#ca8a04] px-4 text-xs font-black text-[#2a1b00] shadow-[0_4px_0_#854d0e] active:translate-y-0.5 disabled:opacity-50 cursor-pointer sm:col-span-5"
              >
                <PlusCircle className="h-4 w-4" />
                <span>AUMENTAR APUESTA ({boostFactor}×)</span>
              </button>

              <button
                type="button"
                disabled={launching || availableBalance < totalStake}
                onClick={() => void handleLaunchFourBalls()}
                className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border-2 border-[#86efac] bg-gradient-to-b from-[#22c55e] to-[#15803d] px-5 text-sm font-black text-white shadow-[0_4px_0_#0d4f25] active:translate-y-0.5 disabled:opacity-50 cursor-pointer sm:col-span-7"
              >
                <Play className="h-4 w-4" />
                <span>
                  {launching
                    ? 'LANZANDO 4 BOLITAS…'
                    : `INICIAR (${
                        betKind === 'cash'
                          ? formatCreditsLabel(totalStake)
                          : `${formatCoins(totalStake)} 🪙`
                      })`}
                </span>
              </button>
            </div>
          </div>

          {/* Bet Currency & Base Stake Panel */}
          <div className="rounded-[22px] border border-white/15 bg-black/40 p-4 space-y-3">
            <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-black/45 p-1">
              <button
                type="button"
                disabled={launching}
                onClick={() => handleSelectBetKind('coins')}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-black transition cursor-pointer ${
                  betKind === 'coins'
                    ? 'bg-[#ffd166] text-[#2a1b00]'
                    : 'text-[#bfe0cd] hover:text-white'
                }`}
              >
                <Coins className="h-3.5 w-3.5" />
                <span>Monedas (🪙)</span>
              </button>
              <button
                type="button"
                disabled={launching}
                onClick={() => handleSelectBetKind('cash')}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-black transition cursor-pointer ${
                  betKind === 'cash'
                    ? 'bg-[#22c55e] text-white'
                    : 'text-[#bfe0cd] hover:text-white'
                }`}
              >
                <CreditIcon className="h-3.5 w-3.5" />
                <span>Créditos (Cr)</span>
              </button>
            </div>

            <div className="grid grid-cols-5 gap-2">
              {(betKind === 'cash' ? CASH_STAKES : COIN_STAKES).map((amt) => {
                const active = baseStake === amt;
                return (
                  <button
                    key={amt}
                    type="button"
                    disabled={launching}
                    onClick={() => setBaseStake(amt)}
                    className={`rounded-xl border py-2 text-xs font-black tabular-nums transition cursor-pointer disabled:opacity-50 ${
                      active
                        ? 'border-[#ffd166] bg-[#ffd166] text-[#2a1b00] shadow'
                        : 'border-white/15 bg-white/8 text-white hover:bg-white/15'
                    }`}
                  >
                    {betKind === 'cash' ? `${formatCredits(amt)} Cr` : `${amt} 🪙`}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between text-[11px] text-[#fecdd3]">
              <span className="inline-flex items-center gap-1">
                <Sparkles className="h-3.5 w-3.5 text-[#ffd166]" />
                <span>Aumentar apuesta multiplica tu premio hasta el triple</span>
              </span>
              {availableBalance < totalStake && (
                <button
                  type="button"
                  onClick={onGoWallet}
                  className="font-black text-[#ffd166] underline cursor-pointer"
                >
                  Ir a Caja
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Right: Live Bets Panel */}
        <div className="lg:col-span-5">
          <LiveBetsPanel
            title="Mesas Perla del Oriente"
            entries={combinedLiveEntries}
            roundStatusLabel={launching ? `Lanzando (${ballsLeft} rest.)` : 'Listo'}
          />
        </div>
      </div>
    </div>
  );
};
