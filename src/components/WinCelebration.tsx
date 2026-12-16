import React, { useEffect, useRef } from 'react';
import { Sparkles, Trophy } from 'lucide-react';
import { CreditIcon } from './CreditIcon';

export interface WinCelebrationData {
  id: number;
  amountLabel: string;
  currency: 'coins' | 'cash';
  multiplierLabel?: string;
  subtitle?: string;
}

interface WinCelebrationProps {
  win: WinCelebrationData | null;
  onDismiss: () => void;
}

export const WinCelebration: React.FC<WinCelebrationProps> = ({ win, onDismiss }) => {
  const onDismissRef = useRef(onDismiss);

  useEffect(() => {
    onDismissRef.current = onDismiss;
  }, [onDismiss]);

  // Auto-dismiss strictly after 1.75s regardless of parent animation re-renders
  useEffect(() => {
    if (!win) return;
    const timer = window.setTimeout(() => {
      onDismissRef.current();
    }, 1750);
    return () => window.clearTimeout(timer);
  }, [win?.id]);

  if (!win) return null;

  const isCash = win.currency === 'cash';
  // Strip any coin emoji so it never renders inside bg-clip-text text-transparent
  const cleanAmountLabel = win.amountLabel.replace(/🪙/g, '').trim();

  return (
    <div
      className="pointer-events-none fixed inset-x-0 top-1/2 z-50 flex -translate-y-1/2 justify-center px-4"
      role="status"
      aria-live="polite"
    >
      <button
        type="button"
        onClick={() => onDismissRef.current()}
        className={`win-celebration-card pointer-events-auto relative w-full max-w-[380px] overflow-hidden rounded-[28px] border-2 px-6 py-5 text-center shadow-[0_24px_70px_rgba(0,0,0,0.75)] backdrop-blur-md cursor-pointer ${
          isCash
            ? 'border-[#5ee69a] bg-gradient-to-b from-[#0a3d24]/95 via-[#062717]/95 to-[#04180e]/95 shadow-[0_0_55px_rgba(94,230,154,0.45)]'
            : 'border-[#ffd166] bg-gradient-to-b from-[#3b2504]/95 via-[#221504]/95 to-[#120b02]/95 shadow-[0_0_55px_rgba(255,209,102,0.48)]'
        }`}
      >
        {/* Shimmer sweep beam */}
        <span
          aria-hidden="true"
          className="win-shine-beam pointer-events-none absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-transparent via-white/35 to-transparent"
        />

        {/* Top badge row */}
        <div className="relative flex items-center justify-center gap-2">
          <Trophy
            className={`h-5 w-5 ${isCash ? 'text-[#5ee69a]' : 'text-[#ffd166]'}`}
          />
          <span
            className={`text-xs font-black tracking-[0.22em] uppercase ${
              isCash ? 'text-[#86efac]' : 'text-[#ffe89e]'
            }`}
          >
            ¡GANASTE!
          </span>
          <Sparkles
            className={`h-5 w-5 ${isCash ? 'text-[#ffd166]' : 'text-[#ffe89e]'}`}
          />
        </div>

        {/* Giant glowing won amount (icons kept outside bg-clip-text so emojis & SVGs render sharply) */}
        <div className="relative mt-2 flex items-center justify-center gap-2.5 font-mono text-4xl font-black tracking-tight tabular-nums sm:text-5xl">
          {isCash && (
            <CreditIcon className="h-9 w-9 shrink-0 drop-shadow-[0_0_12px_rgba(94,230,154,0.85)]" />
          )}
          <span
            className={
              isCash
                ? 'win-amount-glow-cash bg-gradient-to-b from-white via-[#bbf7d0] to-[#34d399] bg-clip-text text-transparent'
                : 'win-amount-glow-coins bg-gradient-to-b from-white via-[#fff3c4] to-[#ffd166] bg-clip-text text-transparent'
            }
          >
            +{cleanAmountLabel}
          </span>
          {!isCash && (
            <span
              aria-hidden="true"
              className="text-3xl leading-none drop-shadow-[0_0_12px_rgba(255,209,102,0.85)] sm:text-4xl"
            >
              🪙
            </span>
          )}
        </div>

        {/* Multiplier & subtitle */}
        {(win.multiplierLabel || win.subtitle) && (
          <div className="relative mt-2.5 flex items-center justify-center gap-2 text-xs font-extrabold">
            {win.multiplierLabel && (
              <span className="rounded-lg border border-[#ffd166]/60 bg-black/45 px-2.5 py-0.5 font-mono text-[#ffd166] tabular-nums">
                {win.multiplierLabel}
              </span>
            )}
            {win.subtitle && (
              <span className="text-[#d9f2e4]">{win.subtitle}</span>
            )}
          </div>
        )}
      </button>
    </div>
  );
};
