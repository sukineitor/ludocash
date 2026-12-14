import React, { useEffect, useState } from 'react';
import { Check, Dices, LayoutGrid, Music, Palette, Play, Square } from 'lucide-react';
import {
  BoardThemeId,
  DiceStyleId,
  LudoState,
  MusicTrackId,
  PieceStyleId,
  UserAccount,
} from '../types';
import {
  BOARD_CATALOG,
  CatalogCategoryTag,
  DICE_CATALOG,
  MUSIC_CATALOG,
  PIECE_CATALOG,
} from '../utils/catalog';
import { COL_DARK, COL_HEX } from '../utils/ludoEngine';
import { sound } from '../utils/sound';
import { formatCreditsLabel } from '../utils/storage';
import { CreditIcon } from './CreditIcon';
import { Dice3D } from './Dice3D';
import { LudoBoard, PieceGraphic } from './LudoBoard';

type ShopCategory = 'board' | 'piece' | 'dice' | 'music';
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
  const [previewingId, setPreviewingId] = useState<MusicTrackId | null>(null);
  const [dicePreview, setDicePreview] = useState<
    Record<string, { value: number; rollCount: number; rolling: boolean }>
  >({});

  useEffect(() => {
    return () => {
      sound.stopPreview(true);
    };
  }, []);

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
  const filteredMusic = MUSIC_CATALOG.filter((item) =>
    matchesFilter(item.tag, user.unlockedMusic.includes(item.id))
  );

  const toggleMusicPreview = (id: MusicTrackId) => {
    sound.unlockAudio();
    if (previewingId === id) {
      sound.stopPreview(true);
      setPreviewingId(null);
      return;
    }
    setPreviewingId(id);
    sound.previewTrack(id, () => {
      setPreviewingId((curr) => (curr === id ? null : curr));
    });
  };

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
      {/* Main Category Tabs */}
      <div className="grid grid-cols-4 gap-1 rounded-2xl border border-white/15 bg-black/30 p-1">
        {(
          [
            { id: 'board', label: 'Tableros', icon: <LayoutGrid className="h-3.5 w-3.5 shrink-0" /> },
            { id: 'piece', label: 'Fichas', icon: <Palette className="h-3.5 w-3.5 shrink-0" /> },
            { id: 'dice', label: 'Dados', icon: <Dices className="h-3.5 w-3.5 shrink-0" /> },
            { id: 'music', label: 'Sonidos', icon: <Music className="h-3.5 w-3.5 shrink-0" /> },
          ] as const
        ).map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                if (t.id !== 'music' && previewingId) {
                  sound.stopPreview(true);
                  setPreviewingId(null);
                }
                setTab(t.id);
              }}
              className={`flex items-center justify-center gap-1 whitespace-nowrap rounded-xl px-1.5 py-2.5 text-[11px] font-extrabold transition-colors sm:text-xs cursor-pointer ${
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

      {/* Compact Horizontal Theme Filter Bar */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
        {(
          [
            { id: 'all', label: 'Todos' },
            { id: 'mundial', label: '🏆 Mundial' },
            { id: 'deportes', label: '⚽ Deportes' },
            { id: 'anime_pelis', label: '🎬 Anime/Pelis' },
            { id: 'festivo', label: '🎄 Festivos' },
            { id: 'clasico', label: '✨ Clásicos' },
            { id: 'owned', label: 'Míos' },
          ] as const
        ).map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={`shrink-0 rounded-xl border px-3 py-1.5 text-[11px] font-bold transition-colors cursor-pointer ${
              filter === f.id
                ? 'border-[#ffd166] bg-[#ffd166] text-[#3a2600] shadow'
                : 'border-white/10 bg-black/30 text-[#bfe0cd] hover:text-white'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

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
                        <span>🪙 {item.coinPrice.toLocaleString('es-PE')}</span>
                      </button>
                      <button
                        type="button"
                        disabled={!canCash}
                        onClick={() => onBuyItem('board', item.id, 'cash')}
                        className="flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-white/20 bg-white/10 px-2 text-xs font-bold text-white hover:bg-white/15 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                      >
                        <CreditIcon className="h-4 w-4" />
                        <span>{formatCreditsLabel(item.cashPriceCents)}</span>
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
                        <span>🪙 {item.coinPrice.toLocaleString('es-PE')}</span>
                      </button>
                      <button
                        type="button"
                        disabled={!canCash}
                        onClick={() => onBuyItem('piece', item.id, 'cash')}
                        className="flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-white/20 bg-white/10 px-2 text-xs font-bold text-white hover:bg-white/15 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                      >
                        <CreditIcon className="h-4 w-4" />
                        <span>{formatCreditsLabel(item.cashPriceCents)}</span>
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
                  <div className="flex h-28 flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#052316]/85 p-3">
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
                        <span>🪙 {item.coinPrice.toLocaleString('es-PE')}</span>
                      </button>
                      <button
                        type="button"
                        disabled={!canCash}
                        onClick={() => onBuyItem('dice', item.id, 'cash')}
                        className="flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-white/20 bg-white/10 px-2 text-xs font-bold text-white hover:bg-white/15 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                      >
                        <CreditIcon className="h-4 w-4" />
                        <span>{formatCreditsLabel(item.cashPriceCents)}</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* MUSIC & SOUND PACKS GRID */}
      {tab === 'music' && (
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredMusic.map((item) => {
            const unlocked = user.unlockedMusic.includes(item.id);
            const equipped = user.equippedMusic === item.id;
            const previewing = previewingId === item.id;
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
                  <div
                    className="relative flex h-24 items-center justify-between overflow-hidden rounded-2xl border border-white/15 bg-[#052316]/90 px-4"
                    style={{
                      boxShadow: previewing
                        ? `inset 0 0 28px ${item.accentColor}55`
                        : `inset 0 0 18px ${item.accentColor}28`,
                    }}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className="flex h-12 w-12 items-center justify-center rounded-2xl text-2xl shadow-md ring-2 ring-white/25"
                        style={{ backgroundColor: `${item.accentColor}cc` }}
                      >
                        {item.emoji}
                      </span>
                      <div className="flex items-end gap-1 h-8" aria-hidden="true">
                        {[0.55, 0.95, 0.7, 1, 0.6].map((h, idx) => (
                          <span
                            key={idx}
                            className={`w-1.5 rounded-full transition-all ${
                              previewing ? 'animate-pulse' : ''
                            }`}
                            style={{
                              height: previewing
                                ? `${Math.round(h * 30)}px`
                                : `${Math.round(h * 14)}px`,
                              backgroundColor: previewing ? '#ffd166' : item.accentColor,
                              animationDelay: `${idx * 110}ms`,
                            }}
                          />
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleMusicPreview(item.id)}
                      className={`inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-xs font-extrabold shadow transition-transform active:scale-95 cursor-pointer ${
                        previewing
                          ? 'bg-[#ffd166] text-[#2a1b00]'
                          : 'border border-white/20 bg-white/12 text-white hover:bg-white/20'
                      }`}
                    >
                      {previewing ? (
                        <>
                          <Square className="h-3.5 w-3.5 fill-current" />
                          <span>Parar</span>
                        </>
                      ) : (
                        <>
                          <Play className="h-3.5 w-3.5 fill-current" />
                          <span>Escuchar</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="mt-2.5 flex items-center justify-between gap-2">
                    <h3 className="truncate text-xs font-bold text-white sm:text-sm">{item.name}</h3>
                    {equipped && (
                      <span className="inline-flex shrink-0 items-center justify-center rounded-full bg-[#ffd166] p-1 text-[#3a2600]">
                        <Check className="h-3 w-3" />
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-[#bfe0cd]">
                    {item.description}
                  </p>
                </div>

                <div className="mt-3 pt-1">
                  {unlocked ? (
                    <button
                      type="button"
                      disabled={equipped}
                      onClick={() => {
                        sound.stopPreview(false);
                        setPreviewingId(null);
                        onEquipItem('music', item.id);
                      }}
                      className={`flex min-h-[38px] w-full items-center justify-center gap-1 rounded-xl text-xs font-bold transition-all ${
                        equipped
                          ? 'bg-[#5ee69a]/20 text-[#5ee69a] border border-[#5ee69a]/40 cursor-default'
                          : 'bg-gradient-to-b from-[#1d7a4a] to-[#0f5132] text-white shadow-[0_3px_0_#0a3a23] active:translate-y-0.5 cursor-pointer'
                      }`}
                    >
                      {equipped ? '✓ En uso' : 'Equipar música'}
                    </button>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={!canCoins}
                        onClick={() => {
                          sound.stopPreview(false);
                          setPreviewingId(null);
                          onBuyItem('music', item.id, 'coins');
                        }}
                        className="flex min-h-[44px] items-center justify-center gap-1 rounded-xl bg-gradient-to-b from-[#ffe08a] to-[#d99b1e] px-2 text-xs font-extrabold text-[#3a2600] shadow-[0_3px_0_#9a6b10] active:translate-y-0.5 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                      >
                        <span>🪙 {item.coinPrice.toLocaleString('es-PE')}</span>
                      </button>
                      <button
                        type="button"
                        disabled={!canCash}
                        onClick={() => {
                          sound.stopPreview(false);
                          setPreviewingId(null);
                          onBuyItem('music', item.id, 'cash');
                        }}
                        className="flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-white/20 bg-white/10 px-2 text-xs font-bold text-white hover:bg-white/15 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                      >
                        <CreditIcon className="h-4 w-4" />
                        <span>{formatCreditsLabel(item.cashPriceCents)}</span>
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
