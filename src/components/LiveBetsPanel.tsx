import React from 'react';
import { Users } from 'lucide-react';
import { LiveTableBetEntry } from '../utils/liveTableFeed';
import { formatCoins, formatCreditsLabel } from '../utils/storage';

interface LiveBetsPanelProps {
  title?: string;
  entries: LiveTableBetEntry[];
  roundStatusLabel?: string;
  emptyText?: string;
}

function formatStakeOrPayout(amount: number, betKind: 'coins' | 'cash'): string {
  return betKind === 'coins' ? `${formatCoins(amount)} 🪙` : formatCreditsLabel(amount);
}

export const LiveBetsPanel: React.FC<LiveBetsPanelProps> = ({
  title = 'Apuestas en mesa',
  entries,
  roundStatusLabel,
  emptyText = 'Esperando jugadas…',
}) => {
  const activeCount = entries.length;

  return (
    <div className="rounded-[22px] border border-white/12 bg-black/35 p-3.5 backdrop-blur-sm">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-[#ffd166]" />
          <span className="text-xs font-black tracking-wide text-[#ffd166] uppercase">
            {title}
          </span>
          <span className="rounded-md bg-white/10 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#bfe0cd] tabular-nums">
            {activeCount}
          </span>
        </div>
        {roundStatusLabel && (
          <span className="text-[11px] font-bold text-[#bfe0cd] tabular-nums">
            {roundStatusLabel}
          </span>
        )}
      </div>

      {entries.length === 0 ? (
        <div className="py-4 text-center text-xs text-[#bfe0cd]/70">{emptyText}</div>
      ) : (
        <div className="max-h-[250px] space-y-1.5 overflow-y-auto pr-0.5">
          {entries.map((entry) => {
            const isWon = entry.status === 'won';
            const isLost = entry.status === 'lost';
            const multNum =
              entry.multiplierBps && entry.multiplierBps >= 100
                ? Math.round(entry.multiplierBps / 100)
                : 0;
            const multText = multNum >= 2 ? `${multNum}×` : null;

            return (
              <div
                key={entry.id}
                className={`flex items-center justify-between gap-2 rounded-xl border px-2.5 py-1.5 text-xs transition-colors tabular-nums ${
                  entry.isUser
                    ? isWon
                      ? 'border-[#5ee69a]/70 bg-[#5ee69a]/15'
                      : 'border-[#ffd166]/65 bg-[#ffd166]/12'
                    : isWon
                      ? 'border-[#5ee69a]/35 bg-[#5ee69a]/10'
                      : isLost
                        ? 'border-red-400/20 bg-red-950/25 opacity-75'
                        : 'border-white/8 bg-white/[0.04]'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`truncate font-bold ${
                        entry.isUser ? 'text-[#ffd166]' : 'text-white'
                      }`}
                    >
                      {entry.username}
                    </span>
                    {entry.isUser && (
                      <span className="shrink-0 rounded bg-[#ffd166] px-1 py-0.2 text-[9px] font-black text-[#2a1b00]">
                        TÚ
                      </span>
                    )}
                    {entry.detail && (
                      <span className="truncate text-[10px] font-semibold text-[#bfe0cd]/85">
                        · {entry.detail}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <span className="font-mono text-[11px] font-bold text-[#bfe0cd]">
                    {formatStakeOrPayout(entry.stakeAmount, entry.betKind)}
                  </span>

                  {isWon ? (
                    <span className="rounded-lg bg-[#5ee69a]/20 px-2 py-0.5 font-mono text-[11px] font-black text-[#5ee69a]">
                      {entry.coinReward && entry.coinReward > 0
                        ? `+${formatCoins(entry.coinReward)} 🪙`
                        : `${multText ? `${multText} · ` : ''}+${formatStakeOrPayout(entry.payoutAmount, entry.betKind)}`}
                    </span>
                  ) : isLost ? (
                    <span className="rounded-lg bg-red-500/15 px-2 py-0.5 font-mono text-[11px] font-bold text-[#fca5a5]">
                      Sin premio
                    </span>
                  ) : (
                    <span className="rounded-lg bg-white/8 px-2 py-0.5 text-[10px] font-bold text-[#ffd166]">
                      En juego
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
};
