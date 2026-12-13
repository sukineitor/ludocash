import React, { useState } from 'react';
import { Check, Coins, Dices, LayoutGrid, Palette, SlidersHorizontal } from 'lucide-react';
import {
  BoardThemeId,
  DiceStyleId,
  LudoState,
  PieceStyleId,
  UserAccount,
} from '../types';
import { BOARD_CATALOG, CatalogCategoryTag, DICE_CATALOG, PIECE_CATALOG } from '../utils/catalog';
import { COL_DARK, COL_HEX } from '../utils/ludoEngine';
import { sound } from '../utils/sound';
import { formatMoney } from '../utils/storage';
import { Dice3D } from './Dice3D';
import { LudoBoard, PieceGraphic } from './LudoBoard';

type ShopCategory = 'board' | 'piece' | 'dice';
type ShopFilter = 'all' | CatalogCategoryTag | 'owned';

interface ShopScreenProps {
  user: UserAccount;
  onBuyItem: (
    category: ShopCategory,
    itemId: string,
    currency: 'coins' | 'cash'
  ) => void;
  onEquipItem: (category: ShopCategory, itemId: string) => void;
}

const PREVIEW_STATE: LudoState = {
  colors: [0, 1, 2, 3],
  turn: 0,
  phase: 'roll',
  dice: null,
  consecutiveSixes: 0,
  pieces: [
    [-1, 2, -1, 14],
    [-1, 15, -1, 28],
    [-1, 30, -1, 41],
    [-1, 43, -1, 5],
  ],
  winner: null,
  passed: false,
};

export const ShopScreen: React.FC<ShopScreenProps> = ({
  user,
  onBuyItem,
  onEquipItem,
}) => {
  const [tab, setTab] = useState<ShopCategory>('board');
  const [filter, setFilter] = useState<ShopFilter>('all');
  const [showFilters, setShowFilters] = useState<boolean>(false);
  const [dicePreview, setDicePreview] = useState<
    Record<string, { value: number; rollCount: number; rolling: boolean }>
  >({});

  const matchesFilter = (tag: CatalogCategoryTag, owned: boolean) => {
    if (filter === 'all') return true;
    if (filter === 'owned') return owned;
    return tag === filter;
  };

  const filteredBoards = BOARD_CATALOG.filter((item) =>
    matchesFilter(item.tag, user.unlockedBoards.includes(item.id))
  );
  const filteredPieces = PIECE_CATALOG.filter((item) =>
    matchesFilter(item.tag, user.unlockedPieces.includes(item.id))
  );
  const filteredDice = DICE_CATALOG.filter((item) =>
    matchesFilter(item.tag, user.unlockedDice.includes(item.id))
  );

  const triggerPreviewRoll = (id: DiceStyleId) => {
    const nextVal = Math.floor(Math.random() * 6) + 1;
    sound.playDiceRoll();
    setDicePreview((prev) => ({
      ...prev,
      [id]: {
        value: nextVal,
        rollCount: (prev[id]?.rollCount ?? 0) + 1,
        rolling: true,
      },
    }));
    window.setTimeout(() => {
      setDicePreview((prev) => ({
        ...prev,
        [id]: {
          value: prev[id]?.value ?? nextVal,
          rollCount: prev[id]?.rollCount ?? 1,
          rolling: false,
        },
      }));
    }, 620);
  };

  return (
    <div className="space-y-3">
      {/* Compact Visual Category Tabs + Collapsible Filter Button */}
      <div className="flex items-center justify-between gap-2">
        <div className="grid flex-1 grid-cols-3 gap-1.5 rounded-2xl border border-white/15 bg-black/30 p-1">
          {(
            [
              { id: 'board', label: 'Tableros', icon: <LayoutGrid className="h-4 w-4" /> },
              { id: 'piece', label: 'Fichas', icon: <Palette className="h-4 w-4" /> },
              { id: 'dice', label: 'Dados', icon: <Dices className="h-4 w-4" /> },
            ] as const
          ).map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-extrabold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#ffd166] text-[#3a2600] shadow'
                    : 'text-[#bfe0cd] hover:text-white'
                }`}
              >
                {t.icon}
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setShowFilters((v) => !v)}
          aria-label="Filtrar tienda"
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors cursor-pointer ${
            showFilters || filter !== 'all'
              ? 'border-[#ffd166] bg-[#ffd166]/20 text-[#ffd166]'
              : 'border-white/15 bg-black/30 text-[#bfe0cd]'
          }`}
        >
          <SlidersHorizontal className="h-4 w-4" />
        </button>
      </div>

      {/* Filter Pills (revealed after tapping filter icon) */}
      {showFilters && (
        <div className="flex flex-wrap gap-1.5 rounded-2xl border border-white/10 bg-black/25 p-1.5">
          {(
            [
              { id: 'all', label: 'Todos' },
              { id: 'festivo', label: 'Festivos' },
              { id: 'clasico', label: 'Clásicos' },
              { id: 'owned', label: 'Míos' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => {
                setFilter(f.id);
                setShowFilters(false);
              }}
              className={`rounded-xl px-3 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                filter === f.id
                  ? 'bg-[#ffd166] text-[#3a2600]'
                  : 'text-[#bfe0cd] hover:text-white'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      )}

      {/* BOARDS GRID */}
      {tab === 'board' && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredBoards.map((item) => {
            const unlocked = user.unlockedBoards.includes(item.id);
            const equipped = user.equippedBoard === item.id;
            const canCoins = user.coins >= item.coinPrice;
            const canCash = user.balance >= item.cashPriceCents;

            return (
              <div
                key={item.id}
                className={`flex flex-col justify-between rounded-[22px] border p-4 shadow-lg backdrop-blur-sm transition-all ${
                  equipped
                    ? 'border-[#ffd166] bg-[#0d462d]/90 ring-1 ring-[#ffd166]/40'
                    : 'border-white/15 bg-white/[0.08]'
                }`}
              >
                <div>
                  <div className="pointer-events-none mx-auto max-w-[230px]">
                    <LudoBoard
                      state={PREVIEW_STATE}
                      canInteract={false}
                      hoppingPieceKey={null}
                      hopPulseTick={0}
                      captureEvents={[]}
                      goalEvents={[]}
                      goalConfettiKey={0}
                      boardTheme={item.id as BoardThemeId}
                      pieceStyle={user.equippedPiece}
                      previewMode
                      onSelectPiece={() => {}}
                    />
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <h3 className="truncate text-xs font-bold text-white sm:text-sm">{item.name}</h3>
                    {equipped && (
                      <span className="inline-flex shrink-0 items-center justify-center rounded-full bg-[#ffd166] p-1 text-[#3a2600]">
                        <Check className="h-3 w-3" />
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-3 pt-1">
                  {unlocked ? (
                    <button
                      type="button"
                      disabled={equipped}
                      onClick={() => onEquipItem('board', item.id)}
                      className={`flex min-h-[38px] w-full items-center justify-center gap-1 rounded-xl text-xs font-bold transition-all ${
                        equipped
                          ? 'bg-[#5ee69a]/20 text-[#5ee69a] border border-[#5ee69a]/40 cursor-default'
                          : 'bg-gradient-to-b from-[#1d7a4a] to-[#0f5132] text-white shadow-[0_3px_0_#0a3a23] active:translate-y-0.5 cursor-pointer'
                      }`}
                    >
                      {equipped ? '✓ En uso' : 'Equipar'}
                    </button>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={!canCoins}
                        onClick={() => onBuyItem('board', item.id, 'coins')}
                        className="flex min-h-[44px] items-center justify-center gap-1 rounded-xl bg-gradient-to-b from-[#ffe08a] to-[#d99b1e] px-2 text-xs font-extrabold text-[#3a2600] shadow-[0_3px_0_#9a6b10] active:translate-y-0.5 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                      >
                        <span>🪙 {item.coinPrice}</span>
                      </button>
                      <button
                        type="button"
                        disabled={!canCash}
                        onClick={() => onBuyItem('board', item.id, 'cash')}
                        className="flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-white/20 bg-white/10 px-2 text-xs font-bold text-white hover:bg-white/15 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                      >
                        <Coins className="h-3.5 w-3.5 text-[#ffd166]" />
                        <span>{formatMoney(item.cashPriceCents)}</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* PIECES GRID */}
      {tab === 'piece' && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredPieces.map((item) => {
            const unlocked = user.unlockedPieces.includes(item.id);
            const equipped = user.equippedPiece === item.id;
            const canCoins = user.coins >= item.coinPrice;
            const canCash = user.balance >= item.cashPriceCents;

            return (
              <div
                key={item.id}
                className={`flex flex-col justify-between rounded-[22px] border p-4 shadow-lg backdrop-blur-sm transition-all ${
                  equipped
                    ? 'border-[#ffd166] bg-[#0d462d]/90 ring-1 ring-[#ffd166]/40'
                    : 'border-white/15 bg-white/[0.08]'
                }`}
              >
                <div>
                  <div className="flex h-28 items-center justify-center rounded-2xl border border-white/10 bg-[#052316]/85 p-3">
                    <svg viewBox="0 0 220 56" className="h-full w-full max-w-[220px]">
                      <defs>
                        {COL_HEX.map((hex, c) => (
                          <radialGradient
                            key={c}
                            id={`pieceGrad-${c}`}
                            cx="34%"
                            cy="28%"
                            r="74%"
                          >
                            <stop offset="0%" stopColor={hex} />
                            <stop offset="62%" stopColor={hex} />
                            <stop offset="100%" stopColor={COL_DARK[c]} />
                          </radialGradient>
                        ))}
                        <filter id="pieceShadow" x="-40%" y="-40%" width="180%" height="180%">
                          <feDropShadow
                            dx="0"
                            dy="2"
                            stdDeviation="1.8"
                            floodColor="#000"
                            floodOpacity="0.45"
                          />
                        </filter>
                      </defs>
                      {[0, 1, 2, 3].map((colorIdx, idx) => (
                        <g
                          key={colorIdx}
                          transform={`translate(${32 + idx * 52}, 30)`}
                        >
                          <PieceGraphic
                            colorIndex={colorIdx}
                            pieceStyle={item.id as PieceStyleId}
                            scale={1.1}
                          />
                        </g>
                      ))}
                    </svg>
                  </div>

                  <div className="mt-2 flex items-center justify-between gap-2">
                    <h3 className="truncate text-xs font-bold text-white sm:text-sm">{item.name}</h3>
                    {equipped && (
                      <span className="inline-flex shrink-0 items-center justify-center rounded-full bg-[#ffd166] p-1 text-[#3a2600]">
                        <Check className="h-3 w-3" />
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-3 pt-1">
                  {unlocked ? (
                    <button
                      type="button"
                      disabled={equipped}
                      onClick={() => onEquipItem('piece', item.id)}
                      className={`flex min-h-[38px] w-full items-center justify-center gap-1 rounded-xl text-xs font-bold transition-all ${
                        equipped
                          ? 'bg-[#5ee69a]/20 text-[#5ee69a] border border-[#5ee69a]/40 cursor-default'
                          : 'bg-gradient-to-b from-[#1d7a4a] to-[#0f5132] text-white shadow-[0_3px_0_#0a3a23] active:translate-y-0.5 cursor-pointer'
                      }`}
                    >
                      {equipped ? '✓ En uso' : 'Equipar'}
                    </button>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={!canCoins}
                        onClick={() => onBuyItem('piece', item.id, 'coins')}
                        className="flex min-h-[44px] items-center justify-center gap-1 rounded-xl bg-gradient-to-b from-[#ffe08a] to-[#d99b1e] px-2 text-xs font-extrabold text-[#3a2600] shadow-[0_3px_0_#9a6b10] active:translate-y-0.5 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                      >
                        <span>🪙 {item.coinPrice}</span>
                      </button>
                      <button
                        type="button"
                        disabled={!canCash}
                        onClick={() => onBuyItem('piece', item.id, 'cash')}
                        className="flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-white/20 bg-white/10 px-2 text-xs font-bold text-white hover:bg-white/15 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                      >
                        <Coins className="h-3.5 w-3.5 text-[#ffd166]" />
                        <span>{formatMoney(item.cashPriceCents)}</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* DICE GRID */}
      {tab === 'dice' && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredDice.map((item) => {
            const unlocked = user.unlockedDice.includes(item.id);
            const equipped = user.equippedDice === item.id;
            const canCoins = user.coins >= item.coinPrice;
            const canCash = user.balance >= item.cashPriceCents;
            const pState = dicePreview[item.id];

            return (
              <div
                key={item.id}
                className={`flex flex-col justify-between rounded-[22px] border p-4 shadow-lg backdrop-blur-sm transition-all ${
                  equipped
                    ? 'border-[#ffd166] bg-[#0d462d]/90 ring-1 ring-[#ffd166]/40'
                    : 'border-white/15 bg-white/[0.08]'
                }`}
              >
                <div>
                  <div className="flex h-28 flex-col items-center justify-center gap-1 rounded-2xl border border-white/10 bg-[#052316]/85 p-3">
                    <Dice3D
                      value={pState?.value ?? 6}
                      rollCount={pState?.rollCount ?? 0}
                      rolling={!!pState?.rolling}
                      canRoll={false}
                      previewOnly
                      diceStyle={item.id as DiceStyleId}
                      accentColor="#ffd166"
                      onRoll={() => triggerPreviewRoll(item.id)}
                    />
                    <span className="text-[10px] font-medium text-[#bfe0cd]">
                      Toca para girar
                    </span>
                  </div>

                  <div className="mt-2 flex items-center justify-between gap-2">
                    <h3 className="truncate text-xs font-bold text-white sm:text-sm">{item.name}</h3>
                    {equipped && (
                      <span className="inline-flex shrink-0 items-center justify-center rounded-full bg-[#ffd166] p-1 text-[#3a2600]">
                        <Check className="h-3 w-3" />
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-3 pt-1">
                  {unlocked ? (
                    <button
                      type="button"
                      disabled={equipped}
                      onClick={() => onEquipItem('dice', item.id)}
                      className={`flex min-h-[38px] w-full items-center justify-center gap-1 rounded-xl text-xs font-bold transition-all ${
                        equipped
                          ? 'bg-[#5ee69a]/20 text-[#5ee69a] border border-[#5ee69a]/40 cursor-default'
                          : 'bg-gradient-to-b from-[#1d7a4a] to-[#0f5132] text-white shadow-[0_3px_0_#0a3a23] active:translate-y-0.5 cursor-pointer'
                      }`}
                    >
                      {equipped ? '✓ En uso' : 'Equipar'}
                    </button>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={!canCoins}
                        onClick={() => onBuyItem('dice', item.id, 'coins')}
                        className="flex min-h-[44px] items-center justify-center gap-1 rounded-xl bg-gradient-to-b from-[#ffe08a] to-[#d99b1e] px-2 text-xs font-extrabold text-[#3a2600] shadow-[0_3px_0_#9a6b10] active:translate-y-0.5 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                      >
                        <span>🪙 {item.coinPrice}</span>
                      </button>
                      <button
                        type="button"
                        disabled={!canCash}
                        onClick={() => onBuyItem('dice', item.id, 'cash')}
                        className="flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-white/20 bg-white/10 px-2 text-xs font-bold text-white hover:bg-white/15 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                      >
                        <Coins className="h-3.5 w-3.5 text-[#ffd166]" />
                        <span>{formatMoney(item.cashPriceCents)}</span>
                      </button>
                    </div>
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
