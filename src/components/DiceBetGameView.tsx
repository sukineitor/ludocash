import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Coins, Dices, Sparkles, Wallet } from 'lucide-react';
import { UserAccount } from '../types';
import {
  CloudLiveBetDoc,
  subscribeCloudLiveBets,
} from '../services/firestoreService';
import {
  LiveTableBetEntry,
  generateDiceBotBets,
} from '../utils/liveTableFeed';
import { sound } from '../utils/sound';
import { formatCoins, formatCredits, formatCreditsLabel } from '../utils/storage';
import { CreditIcon } from './CreditIcon';
import { LiveBetsPanel } from './LiveBetsPanel';
import { WinCelebration, WinCelebrationData } from './WinCelebration';

interface DiceBetGameViewProps {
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

type DiceBetId = 'low' | 'high' | 'even' | 'odd' | 'seven' | 'double';

interface DiceOption {
  id: DiceBetId;
  label: string;
  hint: string;
  mult: number;
}

const DICE_OPTIONS: DiceOption[] = [
  { id: 'low', label: 'Menor (2–6)', hint: 'Suma menor a 7', mult: 2 },
  { id: 'high', label: 'Mayor (8–12)', hint: 'Suma mayor a 7', mult: 2 },
  { id: 'even', label: 'Suma Par', hint: '2, 4, 6, 8, 10, 12', mult: 2 },
  { id: 'odd', label: 'Suma Impar', hint: '3, 5, 7, 9, 11', mult: 2 },
  { id: 'seven', label: 'Siete Oro (7)', hint: 'Suma exacta 7', mult: 5 },
  { id: 'double', label: 'Dobles', hint: 'Ambos dados iguales', mult: 5 },
];

const COIN_STAKES = [20, 50, 100, 200, 500];
const CASH_STAKES = [10, 20, 50, 100, 200]; // 1, 2, 5, 10, 20 Cr

const PIP_POSITIONS: Record<number, Array<[number, number]>> = {
  1: [[50, 50]],
  2: [
    [28, 28],
    [72, 72],
  ],
  3: [
    [28, 28],
    [50, 50],
    [72, 72],
  ],
  4: [
    [28, 28],
    [72, 28],
    [28, 72],
    [72, 72],
  ],
  5: [
    [28, 28],
    [72, 28],
    [50, 50],
    [28, 72],
    [72, 72],
  ],
  6: [
    [28, 25],
    [72, 25],
    [28, 50],
    [72, 50],
    [28, 75],
    [72, 75],
  ],
};

function evaluateDiceBet(bet: DiceBetId, d1: number, d2: number): boolean {
  const sum = d1 + d2;
  switch (bet) {
    case 'low':
      return sum >= 2 && sum <= 6;
    case 'high':
      return sum >= 8 && sum <= 12;
    case 'even':
      return sum % 2 === 0;
    case 'odd':
      return sum % 2 === 1;
    case 'seven':
      return sum === 7;
    case 'double':
      return d1 === d2;
  }
}

const DiceFaceSvg: React.FC<{ value: number; rolling: boolean; accent?: 'gold' | 'ruby' }> = ({
  value,
  rolling,
  accent = 'gold',
}) => {
  const pips = PIP_POSITIONS[value] || PIP_POSITIONS[1];
  const fillGrad =
    accent === 'gold' ? 'url(#diceGoldGrad)' : 'url(#diceIvoryGrad)';
  const pipFill = accent === 'gold' ? '#2c1800' : '#7f1d1d';

  return (
    <svg
      viewBox="0 0 100 100"
      className={`h-24 w-24 drop-shadow-[0_12px_20px_rgba(0,0,0,0.65)] transition-transform duration-150 sm:h-28 sm:w-28 ${
        rolling ? 'animate-bounce scale-105' : ''
      }`}
    >
      <defs>
        <linearGradient id="diceGoldGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fff7d1" />
          <stop offset="50%" stopColor="#ffd166" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
        <linearGradient id="diceIvoryGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="65%" stopColor="#f3e8d2" />
          <stop offset="100%" stopColor="#d6c29f" />
        </linearGradient>
      </defs>
      <rect
        x="6"
        y="6"
        width="88"
        height="88"
        rx="20"
        fill={fillGrad}
        stroke={accent === 'gold' ? '#fef08a' : '#fde68a'}
        strokeWidth="3.5"
      />
      <rect
        x="11"
        y="11"
        width="78"
        height="78"
        rx="16"
        fill="none"
        stroke="rgba(255,255,255,0.45)"
        strokeWidth="1.5"
      />
      {pips.map(([cx, cy], idx) => (
        <circle key={idx} cx={cx} cy={cy} r="9" fill={pipFill} />
      ))}
    </svg>
  );
};

export const DiceBetGameView: React.FC<DiceBetGameViewProps> = ({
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
  const [selectedBet, setSelectedBet] = useState<DiceBetId>('high');

  const [die1, setDie1] = useState<number>(5);
  const [die2, setDie2] = useState<number>(4);
  const [rolling, setRolling] = useState<boolean>(false);
  const [recentRolls, setRecentRolls] = useState<
    Array<{ id: number; d1: number; d2: number; sum: number }>
  >([
    { id: 1, d1: 4, d2: 5, sum: 9 },
    { id: 2, d1: 2, d2: 3, sum: 5 },
    { id: 3, d1: 6, d2: 1, sum: 7 },
    { id: 4, d1: 3, d2: 3, sum: 6 },
    { id: 5, d1: 5, d2: 6, sum: 11 },
  ]);
  const [lastResultText, setLastResultText] = useState<string>(
    'Elige tu jugada y lanza los Dados de Oro'
  );
  const [winPopup, setWinPopup] = useState<WinCelebrationData | null>(null);
  const [userLiveEntry, setUserLiveEntry] = useState<LiveTableBetEntry | null>(
    null
  );
  const roundSeqRef = useRef<number>(1);
  const [botFeed, setBotFeed] = useState<LiveTableBetEntry[]>(() =>
    generateDiceBotBets(1, communityNames, username).map((b, i) =>
      i < 4
        ? {
            ...b,
            status: Math.random() < 0.45 ? 'won' : 'lost',
            multiplierBps: b.pickKind === 'seven' || b.pickKind === 'double' ? 500 : 200,
            payoutAmount:
              Math.random() < 0.45
                ? b.stakeAmount * (b.pickKind === 'seven' || b.pickKind === 'double' ? 5 : 2)
                : 0,
          }
        : b
    )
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

  // Continuous live bets stream (bots always active even when solo)
  useEffect(() => {
    const interval = window.setInterval(() => {
      roundSeqRef.current += 1;
      const fresh = generateDiceBotBets(
        roundSeqRef.current,
        communityNames,
        username
      ).slice(0, 3).map((b) => {
        const rollWon = Math.random() < (b.pickKind === 'seven' || b.pickKind === 'double' ? 0.22 : 0.44);
        const mult = b.pickKind === 'seven' || b.pickKind === 'double' ? 5 : 2;
        return {
          ...b,
          status: rollWon ? ('won' as const) : ('lost' as const),
          multiplierBps: rollWon ? mult * 100 : 0,
          payoutAmount: rollWon ? b.stakeAmount * mult : 0,
          updatedAt: Date.now(),
        };
      });
      setBotFeed((prev) => [...fresh, ...prev].slice(0, 12));
    }, 3400);
    return () => window.clearInterval(interval);
  }, [communityNames, username]);

  useEffect(() => {
    if (!isCloudMode) {
      setCloudFeed([]);
      return;
    }
    return subscribeCloudLiveBets('dice', (items) => {
      setCloudFeed(items);
    });
  }, [isCloudMode]);

  const activeStake = betKind === 'coins' ? coinStake : cashStake;
  const activeOpt =
    DICE_OPTIONS.find((o) => o.id === selectedBet) || DICE_OPTIONS[0];
  const wholeBalanceCoins = Math.floor(user.coins);
  const wholeBalanceCash = Math.floor(user.balance);
  const canAfford =
    betKind === 'coins'
      ? wholeBalanceCoins >= activeStake
      : wholeBalanceCash >= activeStake;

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

  const handleRoll = async () => {
    if (rolling) return;
    if (!canAfford) {
      onToast(
        betKind === 'coins'
          ? 'No tienes suficientes monedas.'
          : 'No tienes suficientes créditos. Recarga en Caja.'
      );
      return;
    }

    const opt = activeOpt;
    const roundId = await onStartRound({
      betKind,
      stakeAmount: activeStake,
      summary: `Dados de Oro · ${opt.label} (${opt.mult}×)`,
    });
    if (!roundId || !mountedRef.current) return;

    setRolling(true);
    setWinPopup(null);
    setLastResultText(`Lanzando dados por ${opt.label} (${opt.mult}×)...`);
    sound.playDiceRoll();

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

    let frames = 0;
    if (tickTimerRef.current !== null) {
      window.clearInterval(tickTimerRef.current);
    }
    tickTimerRef.current = window.setInterval(() => {
      if (!mountedRef.current) return;
      frames += 1;
      setDie1(1 + Math.floor(Math.random() * 6));
      setDie2(1 + Math.floor(Math.random() * 6));
      if (frames >= 12) {
        if (tickTimerRef.current !== null) {
          window.clearInterval(tickTimerRef.current);
          tickTimerRef.current = null;
        }
        const finalD1 = 1 + Math.floor(Math.random() * 6);
        const finalD2 = 1 + Math.floor(Math.random() * 6);
        const finalSum = finalD1 + finalD2;
        const won = evaluateDiceBet(opt.id, finalD1, finalD2);
        const payout = won ? activeStake * opt.mult : 0;
        const multBps = won ? opt.mult * 100 : 0;

        setDie1(finalD1);
        setDie2(finalD2);
        setRolling(false);
        setRecentRolls((prev) =>
          [
            { id: Date.now(), d1: finalD1, d2: finalD2, sum: finalSum },
            ...prev,
          ].slice(0, 10)
        );

        setUserLiveEntry({
          id: `user_${roundId}`,
          username,
          betKind,
          stakeAmount: activeStake,
          status: won ? 'won' : 'lost',
          multiplierBps: multBps,
          payoutAmount: payout,
          detail: `${finalD1} + ${finalD2} = ${finalSum}`,
          updatedAt: Date.now(),
          isUser: true,
        });

        if (won) {
          sound.playWin();
          setLastResultText(
            `¡Salió ${finalD1} + ${finalD2} = ${finalSum}! Ganaste ${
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
            subtitle: `${opt.label} · ${finalD1} + ${finalD2} = ${finalSum}`,
          });
        } else {
          sound.playClawSlip();
          setLastResultText(
            `Salió ${finalD1} + ${finalD2} = ${finalSum}. No coincidió con ${opt.label}.`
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
            ? `Dados de Oro · ${opt.label} (${finalD1}+${finalD2}=${finalSum})`
            : `Dados de Oro · Sin acierto (${finalD1}+${finalD2}=${finalSum})`,
        });
      }
    }, 95);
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

        <div className="flex items-center gap-2 text-center">
          <Dices className="h-5 w-5 text-[#ffd166]" />
          <h2 className="font-display text-lg font-black tracking-wide text-[#ffd166] sm:text-xl">
            DADOS DE ORO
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

      {/* Main Arena + Live Panel */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Dice Table */}
        <div className="space-y-4 rounded-[28px] border-2 border-[#ffd166]/35 bg-gradient-to-b from-[#0b2f1e] via-[#061f13] to-[#04140c] p-4 shadow-2xl lg:col-span-7 sm:p-5">
          {/* Felt Roll Stage */}
          <div className="relative overflow-hidden rounded-3xl border border-[#ffd166]/30 bg-[radial-gradient(circle_at_50%_40%,#145333_0%,#051b10_78%)] px-4 py-6 text-center shadow-inner">
            <div className="mb-3 flex items-center justify-center gap-1.5 text-[11px] font-black tracking-widest text-[#ffe89e]/80 uppercase">
              <Sparkles className="h-3.5 w-3.5 text-[#ffd166]" />
              <span>Mesa de Apuestas · Multiplicadores Enteros</span>
            </div>

            <div className="flex items-center justify-center gap-6 py-2">
              <DiceFaceSvg value={die1} rolling={rolling} accent="gold" />
              <div className="flex flex-col items-center">
                <span className="text-[10px] font-black tracking-widest text-white/60 uppercase">
                  Suma
                </span>
                <span className="font-mono text-4xl font-black text-white tabular-nums drop-shadow-[0_2px_12px_rgba(255,209,102,0.45)]">
                  {die1 + die2}
                </span>
              </div>
              <DiceFaceSvg value={die2} rolling={rolling} accent="ruby" />
            </div>

            <p className="mt-3 text-xs font-extrabold text-[#d9f2e4]">
              {lastResultText}
            </p>

            {/* Recent Roll Strip */}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5">
              {recentRolls.map((r, i) => (
                <span
                  key={r.id}
                  className={`rounded-lg border px-2 py-0.5 font-mono text-[11px] font-black tabular-nums ${
                    i === 0
                      ? 'border-[#ffd166] bg-[#ffd166]/20 text-[#ffe89e]'
                      : 'border-white/15 bg-black/35 text-white/75'
                  }`}
                >
                  {r.sum}
                </span>
              ))}
            </div>
          </div>

          {/* Bet Predictions */}
          <div>
            <p className="mb-2 text-[11px] font-black tracking-wider text-[#bfe0cd] uppercase">
              1. Elige tu jugada
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {DICE_OPTIONS.map((opt) => {
                const active = selectedBet === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={rolling}
                    onClick={() => setSelectedBet(opt.id)}
                    className={`flex flex-col items-start justify-between rounded-2xl border px-3 py-2.5 text-left transition-all cursor-pointer disabled:opacity-60 ${
                      active
                        ? 'border-[#ffd166] bg-gradient-to-b from-[#ffe89e]/20 to-[#d99b1e]/20 shadow-[0_0_16px_rgba(255,209,102,0.25)]'
                        : 'border-white/12 bg-black/35 hover:border-white/30'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-1">
                      <span className="text-xs font-black text-white">
                        {opt.label}
                      </span>
                      <span className="rounded-md bg-[#ffd166] px-1.5 py-0.5 font-mono text-[11px] font-black text-[#2a1b00]">
                        {opt.mult}×
                      </span>
                    </div>
                    <span className="mt-0.5 text-[10px] font-semibold text-[#bfe0cd]/75">
                      {opt.hint}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Currency & Stake Controls (Strict Integer Only) */}
          <div className="space-y-2.5 rounded-2xl border border-white/10 bg-black/35 p-3">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={rolling}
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
                disabled={rolling}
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
                    disabled={rolling}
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
              disabled={rolling || !canAfford}
              onClick={handleRoll}
              className="flex min-h-[54px] w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-b from-[#ffe89e] via-[#ffd166] to-[#d99b1e] px-5 text-base font-black text-[#2a1b00] shadow-[0_5px_0_#7a4c04] active:translate-y-0.5 disabled:opacity-50 cursor-pointer"
            >
              <Dices className="h-5 w-5" />
              <span>
                {rolling
                  ? 'LANZANDO DADOS...'
                  : `LANZAR POR ${activeOpt.mult}× (${
                      betKind === 'coins'
                        ? `${formatCoins(activeStake * activeOpt.mult)} 🪙`
                        : formatCreditsLabel(activeStake * activeOpt.mult)
                    })`}
              </span>
            </button>
          </div>
        </div>

        {/* Live Players Feed */}
        <div className="lg:col-span-5">
          <LiveBetsPanel
            title="Jugadores en Mesa"
            roundStatusLabel={rolling ? 'Lanzando…' : 'En vivo'}
            entries={mergedFeed}
          />
        </div>
      </div>
    </div>
  );
};
