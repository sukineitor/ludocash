import React, { useEffect, useRef, useState } from 'react';
import { MessageCircle, Send, Smile, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { ChatMessage, PlayerSeatInfo } from '../types';
import { maskProfanity } from '../utils/chatFilter';
import { COL_HEX } from '../utils/ludoEngine';

interface ChatBubbleProps {
  messages: ChatMessage[];
  seats: PlayerSeatInfo[];
  isOpen: boolean;
  activeTab: 'chat' | 'emotes';
  unreadCount: number;
  previewMsg: ChatMessage | null;
  isLocalMode?: boolean;
  activeSenderSeatIdx?: number;
  onSelectSenderSeat?: (seatIdx: number) => void;
  onSetOpen: (open: boolean) => void;
  onSetTab: (tab: 'chat' | 'emotes') => void;
  onSendMessage: (text: string, isBigEmoji?: boolean, senderSeatIdx?: number) => void;
}

export const BIG_EMOTES: { emoji: string; label: string }[] = [
  { emoji: '😂', label: 'Jaja' },
  { emoji: '🔥', label: 'Fuego' },
  { emoji: '💀', label: 'Tómala' },
  { emoji: '🎉', label: 'Fiesta' },
  { emoji: '😭', label: 'Nooo' },
  { emoji: '😡', label: 'Grr' },
  { emoji: '🥳', label: 'Crack' },
  { emoji: '🍀', label: 'Suerte' },
  { emoji: '🎄', label: 'Navidad' },
  { emoji: '🎅', label: 'HoHo' },
  { emoji: '👏', label: 'Bravo' },
  { emoji: '🏆', label: 'Rey' },
];

const QUICK_EMOJIS = ['😂', '👏', '🔥', '💀', '😭', '😡', '🎉', '🍀'];

const QUICK_PHRASES = [
  '¡Buena jugada!',
  '¡Suerte! 🍀',
  '¡Nooo! 😭',
  '¡Vamos! 🔥',
];

function isPureEmoji(str: string): boolean {
  const trimmed = str.trim();
  if (!trimmed) return false;
  const withoutSpaces = trimmed.replace(/\s+/g, '');
  const hasAlphaNum = /[a-zA-Z0-9¿?¡!.,*]/.test(withoutSpaces);
  return !hasAlphaNum && [...withoutSpaces].length <= 3;
}

export const ChatBubble: React.FC<ChatBubbleProps> = ({
  messages,
  seats,
  isOpen,
  activeTab,
  unreadCount,
  previewMsg,
  isLocalMode = false,
  activeSenderSeatIdx = 0,
  onSelectSenderSeat,
  onSetOpen,
  onSetTab,
  onSendMessage,
}) => {
  const [input, setInput] = useState('');
  const listEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isOpen && activeTab === 'chat') {
      setTimeout(() => {
        listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 50);
    }
  }, [messages, isOpen, activeTab]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const safe = maskProfanity(input);
    if (!safe) return;
    onSendMessage(safe, isPureEmoji(safe), activeSenderSeatIdx);
    setInput('');
  };

  return (
    <>
      {/* Popover Window: top-right below bar on mobile, bottom-right on desktop */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 10 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="fixed right-2.5 top-14 z-50 flex w-[min(calc(100vw-20px),332px)] flex-col overflow-hidden rounded-2xl border border-[#ffd166]/55 bg-[#06281a]/96 shadow-[0_18px_48px_rgba(0,0,0,0.65)] backdrop-blur-md lg:bottom-22 lg:right-5 lg:top-auto"
            style={{ height: 'min(58vh, 420px)' }}
          >
            {/* Header + Tabs (Chat | Emotes) */}
            <div className="flex items-center justify-between gap-2 border-b border-white/10 bg-[#0b3b27] px-3 py-2">
              <div className="flex items-center gap-1 rounded-xl bg-black/25 p-1">
                <button
                  type="button"
                  onClick={() => onSetTab('chat')}
                  className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold transition-colors cursor-pointer ${
                    activeTab === 'chat'
                      ? 'bg-[#c8102e] text-white'
                      : 'text-[#bfe0cd] hover:text-white'
                  }`}
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>Chat</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSetTab('emotes')}
                  className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold transition-colors cursor-pointer ${
                    activeTab === 'emotes'
                      ? 'bg-[#ffd166] text-[#3a2600]'
                      : 'text-[#bfe0cd] hover:text-white'
                  }`}
                >
                  <Smile className="h-3.5 w-3.5" />
                  <span>Emotes</span>
                </button>
              </div>

              <span className="hidden text-[11px] text-[#bfe0cd] sm:inline">
                {seats.length} en sala
              </span>

              <button
                type="button"
                onClick={() => onSetOpen(false)}
                aria-label="Cerrar chat"
                className="flex h-7 w-7 items-center justify-center rounded-lg text-[#bfe0cd] hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Seat Selector in Local Mode */}
            {isLocalMode && onSelectSenderSeat && (
              <div className="flex items-center gap-1 border-b border-white/10 bg-black/30 px-2.5 py-1.5 overflow-x-auto no-scrollbar">
                <span className="shrink-0 text-[10px] font-bold text-[#bfe0cd]">Envía:</span>
                {seats.map((seat) => {
                  const selected = seat.seatIndex === activeSenderSeatIdx;
                  return (
                    <button
                      key={seat.seatIndex}
                      type="button"
                      onClick={() => onSelectSenderSeat(seat.seatIndex)}
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#ffd166] text-[#2a1b00]'
                          : 'bg-white/10 text-white hover:bg-white/20'
                      }`}
                    >
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ background: COL_HEX[seat.colorIndex] }}
                      />
                      <span className="max-w-[70px] truncate">{seat.name}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {activeTab === 'emotes' ? (
              /* BIG EMOTES TAB (Animated Square Cards) */
              <div className="flex flex-1 flex-col justify-between overflow-y-auto p-3">
                <div>
                  <div className="mb-2 text-xs font-semibold text-[#ffd166]">
                    Mazo de emojis · toca para sonar en la mesa
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {BIG_EMOTES.map((item, idx) => (
                      <motion.button
                        key={item.emoji}
                        type="button"
                        initial={{ opacity: 0, scale: 0.85 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: idx * 0.02, duration: 0.18 }}
                        whileHover={{ scale: 1.07, y: -2 }}
                        whileTap={{ scale: 0.88 }}
                        onClick={() => {
                          onSendMessage(item.emoji, true, activeSenderSeatIdx);
                          onSetOpen(false);
                        }}
                        className="flex aspect-square flex-col items-center justify-center rounded-2xl border-2 border-[#ffd166]/35 bg-gradient-to-b from-white/14 to-white/[0.04] p-1 shadow-md hover:border-[#ffd166] hover:bg-[#ffd166]/15 cursor-pointer"
                      >
                        <motion.span
                          animate={{ rotate: [0, -6, 6, 0], scale: [1, 1.08, 1] }}
                          transition={{
                            repeat: Infinity,
                            repeatDelay: 2.2 + (idx % 4) * 0.45,
                            duration: 0.7,
                          }}
                          className="text-3xl leading-none"
                        >
                          {item.emoji}
                        </motion.span>
                        <span className="mt-1 text-[9.5px] font-extrabold text-[#bfe0cd]">
                          {item.label}
                        </span>
                      </motion.button>
                    ))}
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5 border-t border-white/10 pt-2.5">
                  {QUICK_PHRASES.map((phrase) => (
                    <button
                      key={phrase}
                      type="button"
                      onClick={() => {
                        onSendMessage(phrase, false, activeSenderSeatIdx);
                        onSetOpen(false);
                      }}
                      className="rounded-xl bg-white/10 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#ffd166] hover:text-[#3a2600] transition-colors cursor-pointer"
                    >
                      {phrase}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              /* CHAT MESSAGES TAB */
              <>
                <div className="flex-1 space-y-2.5 overflow-y-auto px-3 py-3">
                  {messages.length === 0 ? (
                    <div className="py-8 text-center text-xs text-[#bfe0cd]">
                      Envía un mensaje o un emoji; saldrá sobre la mesa 👋
                    </div>
                  ) : (
                    messages.map((msg) => (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${msg.isMe ? 'items-end' : 'items-start'}`}
                      >
                        {!msg.isMe && (
                          <div className="mb-0.5 flex items-center gap-1.5 px-1 text-[11px] font-semibold text-[#bfe0cd]">
                            {msg.senderColor !== null && (
                              <span
                                className="inline-block h-2 w-2 rounded-full"
                                style={{ background: COL_HEX[msg.senderColor] }}
                              />
                            )}
                            <span>{msg.senderName}</span>
                          </div>
                        )}
                        <div
                          className={`max-w-[84%] rounded-2xl px-3 py-1.5 leading-snug ${
                            msg.isBigEmoji
                              ? 'bg-transparent px-1 py-0.5 text-5xl leading-none drop-shadow-md'
                              : msg.isMe
                                ? 'rounded-br-sm bg-[#c8102e] text-[13px] text-white shadow-sm'
                                : 'rounded-bl-sm bg-white/12 text-[13px] text-[#f5fff8]'
                          }`}
                        >
                          {msg.text}
                        </div>
                      </div>
                    ))
                  )}
                  <div ref={listEndRef} />
                </div>

                {/* Quick 1-Tap Large Emote Bar */}
                <div className="flex items-center justify-between gap-1 border-t border-white/10 bg-black/25 px-2.5 py-1.5">
                  {QUICK_EMOJIS.map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => onSendMessage(em, true, activeSenderSeatIdx)}
                      title={`Enviar emote ${em}`}
                      className="flex h-8 w-8 items-center justify-center rounded-full text-xl hover:bg-white/15 active:scale-90 transition-transform cursor-pointer"
                    >
                      {em}
                    </button>
                  ))}
                </div>

                {/* Input Form */}
                <form
                  onSubmit={handleSubmit}
                  className="flex items-center gap-1.5 border-t border-white/10 bg-[#041d13] p-2"
                >
                  <button
                    type="button"
                    onClick={() => onSetTab('emotes')}
                    aria-label="Ver emotes grandes"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#ffd166] hover:bg-white/20 cursor-pointer"
                  >
                    <Smile className="h-4 w-4" />
                  </button>
                  <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Escribe un mensaje…"
                    maxLength={140}
                    className="h-9 min-w-0 flex-1 rounded-xl border border-white/15 bg-black/30 px-3 text-[13px] text-white placeholder-[#bfe0cd]/60 outline-none focus:border-[#ffd166]"
                  />
                  <button
                    type="submit"
                    aria-label="Enviar mensaje"
                    disabled={!input.trim()}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#ffd166] text-[#2a1b00] disabled:opacity-40 hover:bg-[#ffe08a] transition-colors cursor-pointer"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </form>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Desktop Floating Messenger Bubble Launcher */}
      <div className="fixed bottom-5 right-5 z-50 hidden items-center gap-2.5 lg:flex">
        <AnimatePresence>
          {!isOpen && previewMsg && (
            <motion.button
              type="button"
              initial={{ opacity: 0, x: 14, scale: 0.92 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 10, scale: 0.92 }}
              onClick={() => {
                onSetTab('chat');
                onSetOpen(true);
              }}
              className="flex max-w-[210px] items-center gap-1.5 truncate rounded-2xl rounded-br-sm border border-[#ffd166]/45 bg-[#072b1c]/95 px-3 py-1.5 text-left text-xs text-white shadow-xl backdrop-blur-md cursor-pointer"
            >
              <span className="font-bold text-[#ffd166]">{previewMsg.senderName}:</span>
              <span className={previewMsg.isBigEmoji ? 'text-2xl leading-none' : 'truncate'}>
                {previewMsg.text}
              </span>
            </motion.button>
          )}
        </AnimatePresence>

        <button
          type="button"
          onClick={() => {
            if (isOpen && activeTab === 'emotes') {
              onSetOpen(false);
            } else {
              onSetTab('emotes');
              onSetOpen(true);
            }
          }}
          aria-label="Abrir emotes"
          className="flex h-12 w-12 items-center justify-center rounded-full border border-[#ffd166]/60 bg-[#0b3b27] text-2xl shadow-lg hover:scale-105 active:scale-95 transition-transform cursor-pointer"
        >
          😄
        </button>

        <button
          type="button"
          onClick={() => {
            if (isOpen && activeTab === 'chat') {
              onSetOpen(false);
            } else {
              onSetTab('chat');
              onSetOpen(true);
            }
          }}
          aria-label={isOpen ? 'Cerrar chat' : 'Abrir chat de la partida'}
          className="relative flex h-13 w-13 items-center justify-center rounded-full bg-gradient-to-br from-[#e0263f] to-[#8e0c20] text-white shadow-[0_8px_24px_rgba(0,0,0,0.5)] ring-2 ring-[#ffd166] transition-transform hover:scale-105 active:scale-95 cursor-pointer"
        >
          {isOpen ? <X className="h-6 w-6" /> : <MessageCircle className="h-6 w-6" />}
          {!isOpen && unreadCount > 0 && (
            <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#ffd166] px-1 text-[11px] font-extrabold text-[#2a1b00] shadow">
              {unreadCount}
            </span>
          )}
        </button>
      </div>
    </>
  );
};
