import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bot,
  MessageCircle,
  Music,
  Skull,
  Smile,
  Timer,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  pushMatchRoomChatUpdate,
  pushMatchRoomTurnUpdate,
  subscribeMatchRoom,
} from '../services/firestoreService';
import {
  BetKind,
  BoardThemeId,
  CaptureEvent,
  ChatMessage,
  DiceStyleId,
  FriendInviteTarget,
  GameMode,
  GoalEvent,
  LudoState,
  MatchRoom,
  MusicTrackId,
  PieceStyleId,
  PlayerCount,
  PlayerSeatInfo,
  TableOpponentMode,
} from '../types';
import { calculateCoinReward } from '../utils/catalog';
import { formatTableBubbleText, maskProfanity } from '../utils/chatFilter';
import {
  COL_HEX,
  applyMove,
  applyRoll,
  botChoosePiece,
  buildSeats,
  cellForPiece,
  createInitialGame,
  determineTimedWinner,
  getArenaConfig,
  getStepSequence,
  hasTimedKillTieOrZero,
  legalMoves,
  rollDieValue,
} from '../utils/ludoEngine';
import { APP_CFG, formatCreditsLabel } from '../utils/storage';
import { sound } from '../utils/sound';
import { BIG_EMOTES, ChatBubble } from './ChatBubble';
import { ConfettiCanvas } from './ConfettiCanvas';
import { CreditIcon } from './CreditIcon';
import { Dice3D } from './Dice3D';
import { LudoBoard } from './LudoBoard';
import { Snowfall } from './Snowfall';

interface GameViewProps {
  playerName: string;
  hostPlayerId: string;
  currentUid?: string;
  roomId?: string;
  initialRoom?: MatchRoom;
  playerCount: PlayerCount;
  opponentMode: TableOpponentMode;
  gameMode: GameMode;
  betKind: BetKind;
  stakeAmount: number;
  houseFeePct?: number;
  invitedFriends: FriendInviteTarget[];
  boardTheme: BoardThemeId;
  pieceStyle: PieceStyleId;
  diceStyle: DiceStyleId;
  equippedMusic?: MusicTrackId;
  onFinishGame: (won: boolean, winnerName: string, reason: string, quitting: boolean) => void;
  onPlayAgain: () => void;
  onGoHome: () => void;
}

const BOT_CHAT_REACTIONS = {
  rolledSix: ['¡Un 6! 🔥', '🔥', '🎲🎄'],
  capturedHuman: ['💀😂', '¡Para casita! 💀', '🔥💀'],
  gotCaptured: ['😭', '😡', '¡Nooo! 😭'],
  reachedGoal: ['🎉', '🎁✨', '🏆'],
  replyPositive: ['🎄', '🔥', '😂'],
};

function pickRandom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function isPureEmoji(str: string): boolean {
  const trimmed = str.trim();
  if (!trimmed) return false;
  const withoutSpaces = trimmed.replace(/\s+/g, '');
  const hasAlphaNum = /[a-zA-Z0-9¿?¡!.,*]/.test(withoutSpaces);
  return !hasAlphaNum && [...withoutSpaces].length <= 3;
}

function roomToLudoState(room: MatchRoom): LudoState {
  const allPieces = [room.pieces0, room.pieces1, room.pieces2, room.pieces3].slice(
    0,
    room.playerCount
  );
  const colors = room.seats.map((s) => s.colorIndex);
  return {
    colors,
    turn: Math.min(Math.max(0, room.stateTurn), Math.max(0, room.playerCount - 1)),
    phase: room.statePhase,
    dice: room.stateDice,
    consecutiveSixes: room.stateConsecutiveSixes,
    pieces: allPieces.map((p) => [...p]),
    winner: room.stateWinner,
    passed: room.statePassed,
    allowAnyStart: room.stateAllowAnyStart,
    arena: room.stateArena,
  };
}

function ludoPiecesToSlots(pieces: number[][], isKill: boolean) {
  const fallback = isKill ? [0, 0, 0, 0] : [-1, -1, -1, -1];
  return {
    pieces0: pieces[0] ? [...pieces[0]] : [...fallback],
    pieces1: pieces[1] ? [...pieces[1]] : [...fallback],
    pieces2: pieces[2] ? [...pieces[2]] : [...fallback],
    pieces3: pieces[3] ? [...pieces[3]] : [...fallback],
  };
}

export const GameView: React.FC<GameViewProps> = ({
  playerName,
  hostPlayerId,
  currentUid,
  roomId,
  initialRoom,
  playerCount,
  opponentMode,
  gameMode,
  betKind,
  stakeAmount,
  houseFeePct = APP_CFG.houseFeePct,
  invitedFriends,
  boardTheme,
  pieceStyle,
  diceStyle,
  equippedMusic,
  onFinishGame,
  onPlayAgain,
  onGoHome,
}) => {
  const isRemoteMatch = Boolean(roomId && currentUid && initialRoom);
  const isLocalMode = opponentMode === 'local';
  const isTimedMode = gameMode !== 'classic';
  const matchDurationMs = gameMode === 'timed_3' ? 180000 : gameMode === 'timed_5' ? 300000 : 0;

  const [seats] = useState<PlayerSeatInfo[]>(() => {
    if (initialRoom && initialRoom.seats.length > 0) {
      return initialRoom.seats.map((rs) => ({
        seatIndex: rs.seatIndex,
        colorIndex: rs.colorIndex,
        name: rs.name,
        uid: rs.uid,
        playerId: rs.playerId,
        isBot: false,
        avatar: rs.avatar || '🎲',
        diceStyle: rs.diceStyle || 'marfil',
        boardTheme: rs.boardTheme || 'navidad',
      }));
    }
    return buildSeats(playerName, playerCount, opponentMode, invitedFriends, hostPlayerId, diceStyle);
  });

  const mySeatIndex = isRemoteMatch
    ? Math.max(0, seats.findIndex((s) => s.uid === currentUid))
    : 0;

  const [gameState, setGameState] = useState<LudoState>(() =>
    initialRoom ? roomToLudoState(initialRoom) : createInitialGame(playerCount, isTimedMode)
  );
  const [visualPieces, setVisualPieces] = useState<number[][]>(() =>
    initialRoom
      ? roomToLudoState(initialRoom).pieces
      : createInitialGame(playerCount, isTimedMode).pieces
  );
  const [diceRolling, setDiceRolling] = useState(false);
  const [seatDice, setSeatDice] = useState<
    Record<number, { value: number | null; rollCount: number; rolling: boolean }>
  >({});
  const [isAnimating, setIsAnimating] = useState(false);
  const [hoppingPieceKey, setHoppingPieceKey] = useState<string | null>(null);
  const [hopPulseTick, setHopPulseTick] = useState(0);
  const [captureEvents, setCaptureEvents] = useState<CaptureEvent[]>([]);
  const [goalEvents, setGoalEvents] = useState<GoalEvent[]>([]);
  const [goalConfettiKey, setGoalConfettiKey] = useState(0);
  const [victoryConfettiKey, setVictoryConfettiKey] = useState(0);
  const [autoBotSeats, setAutoBotSeats] = useState<boolean[]>(() => Array(playerCount).fill(false));
  const [kills, setKills] = useState<number[]>(() =>
    initialRoom ? [...initialRoom.kills].slice(0, playerCount) : Array(playerCount).fill(0)
  );
  const [timeLeftMs, setTimeLeftMs] = useState(APP_CFG.turnMs);
  const [matchTimeLeftMs, setMatchTimeLeftMs] = useState(matchDurationMs);
  const [overtimeBanner, setOvertimeBanner] = useState(false);
  const [muted, setMuted] = useState(() => sound.isMuted());
  const [musicMuted, setMusicMuted] = useState(() => sound.isMusicMuted());
  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);

  // Chat & Emote Bubble states
  const [chatOpen, setChatOpen] = useState(false);
  const [chatTab, setChatTab] = useState<'chat' | 'emotes'>('chat');
  const [chatSenderSeatIdx, setChatSenderSeatIdx] = useState(mySeatIndex);
  const [openEmojiSeatIdx, setOpenEmojiSeatIdx] = useState<number | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [previewMsg, setPreviewMsg] = useState<ChatMessage | null>(null);
  const [seatBubbles, setSeatBubbles] = useState<
    Record<number, { id: string; text: string; isEmoji: boolean }>
  >({});

  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(() => {
    const bots = buildSeats(
      playerName,
      playerCount,
      opponentMode,
      invitedFriends,
      hostPlayerId,
      diceStyle
    ).filter((s) => s.isBot);
    if (isRemoteMatch || bots.length === 0) return [];
    return [
      {
        id: 'welcome-bot',
        senderName: bots[0].name,
        senderColor: bots[0].colorIndex,
        isMe: false,
        text: '¡Que gane el mejor! 🎲🔥',
        timestamp: Date.now(),
      },
    ];
  });
  const [resultModal, setResultModal] = useState<{
    won: boolean;
    title: string;
    body: string;
    coinsEarned: number;
  } | null>(null);

  const stateRef = useRef(gameState);
  stateRef.current = gameState;
  const animatingRef = useRef(false);
  animatingRef.current = isAnimating || diceRolling;
  const finishedRef = useRef(false);
  const killsRef = useRef<number[]>(
    initialRoom ? [...initialRoom.kills].slice(0, playerCount) : Array(playerCount).fill(0)
  );
  const autoBotSeatsRef = useRef<boolean[]>(autoBotSeats);
  autoBotSeatsRef.current = autoBotSeats;
  const offlineSinceRef = useRef<number | null>(
    typeof navigator !== 'undefined' && navigator.onLine === false ? Date.now() : null
  );
  const deadlineRef = useRef<number>(Date.now() + APP_CFG.turnMs);
  const matchDeadlineRef = useRef<number>(Date.now() + matchDurationMs);
  const mountedRef = useRef(true);
  const lastBotChatRef = useRef<number>(0);
  const chatOpenRef = useRef(chatOpen);
  chatOpenRef.current = chatOpen;
  const previewTimerRef = useRef<number | null>(null);
  const lastCountdownSecRef = useRef<number | null>(null);
  const remoteRollRef = useRef<number>(initialRoom?.rollCount ?? 0);
  const lastRemoteChatRef = useRef<string>(initialRoom?.lastChatId ?? '');
  const lastRemoteProcessedRef = useRef<{
    state: LudoState;
    rollCount: number;
    kills: number[];
  }>({
    state: initialRoom
      ? roomToLudoState(initialRoom)
      : createInitialGame(playerCount, isTimedMode),
    rollCount: initialRoom?.rollCount ?? 0,
    kills: initialRoom ? [...initialRoom.kills].slice(0, playerCount) : Array(playerCount).fill(0),
  });
  const remoteAnimChainRef = useRef<Promise<void>>(Promise.resolve());
  const remotePlayingRef = useRef(false);
  const lastTurnHudSecRef = useRef<number>(Math.ceil(APP_CFG.turnMs / 1000));
  const lastMatchHudSecRef = useRef<number>(Math.ceil(matchDurationMs / 1000));

  useEffect(() => {
    mountedRef.current = true;
    sound.startBackgroundMusic();
    return () => {
      mountedRef.current = false;
      if (previewTimerRef.current) window.clearTimeout(previewTimerRef.current);
    };
  }, [equippedMusic, isTimedMode]);

  useEffect(() => {
    if (chatOpen) {
      setUnreadCount(0);
      setPreviewMsg(null);
      setOpenEmojiSeatIdx(null);
    }
  }, [chatOpen]);

  const showFloatingSeatBubble = useCallback(
    (seatIdx: number, text: string, isEmoji: boolean) => {
      const id = `em-${Date.now()}-${Math.random()}`;
      setSeatBubbles((prev) => ({ ...prev, [seatIdx]: { id, text, isEmoji } }));
      window.setTimeout(() => {
        if (!mountedRef.current) return;
        setSeatBubbles((prev) => {
          if (prev[seatIdx]?.id !== id) return prev;
          const next = { ...prev };
          delete next[seatIdx];
          return next;
        });
      }, 2800);
    },
    []
  );

  const finalizeMatch = useCallback(
    (winnerSeatIdx: number, reason: string, quitting = false) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      const winnerSeat = seats[winnerSeatIdx] || seats[0];
      const won = isRemoteMatch ? winnerSeat.uid === currentUid : winnerSeatIdx === 0;
      onFinishGame(won, winnerSeat.name, reason, quitting);

      const safeBet: BetKind =
        isLocalMode || opponentMode === 'bots'
          ? betKind === 'cash'
            ? 'coins'
            : betKind
          : betKind;
      const effectiveBet = isLocalMode ? 'free' : safeBet;
      const effectiveStake = isLocalMode ? 0 : stakeAmount;
      const cashStake = effectiveBet === 'cash' ? effectiveStake : 0;
      const pot = cashStake * playerCount;
      const fee = Math.floor((pot * houseFeePct) / 100);
      const netPrize = pot - fee;
      const coinPrize = effectiveBet === 'coins' ? effectiveStake * playerCount : 0;
      const bonusCoins = isLocalMode
        ? 0
        : calculateCoinReward(won, playerCount, cashStake, quitting);
      const coinsEarned = isLocalMode ? 0 : (won ? coinPrize : 0) + bonusCoins;

      if (won || isLocalMode) {
        sound.playWin();
        setVictoryConfettiKey((k) => k + 1);
      }

      const title = isLocalMode
        ? quitting
          ? 'Saliste de la mesa'
          : `🏆 ¡Ganó ${winnerSeat.name}!`
        : won
          ? '¡Ganaste!'
          : quitting
            ? 'Saliste de la mesa'
            : `Ganó ${winnerSeat.name}`;

      let body = reason;
      if (!isLocalMode) {
        if (effectiveBet === 'cash') {
          body = won
            ? `Premio: +${formatCreditsLabel(netPrize)}\n${reason}`
            : `Perdiste ${formatCreditsLabel(effectiveStake)}\n${reason}`;
        } else if (effectiveBet === 'coins') {
          body = won
            ? `Premio: 🪙 ${coinPrize} monedas\n${reason}`
            : `Perdiste 🪙 ${effectiveStake} monedas\n${reason}`;
        }
      }

      setResultModal({ won: isLocalMode ? !quitting : won, title, body, coinsEarned });
    },
    [
      seats,
      isRemoteMatch,
      currentUid,
      onFinishGame,
      isLocalMode,
      opponentMode,
      betKind,
      stakeAmount,
      playerCount,
      houseFeePct,
    ]
  );

  // Real-time Firestore MatchRoom subscription for Online / Friends matches
  useEffect(() => {
    if (!isRemoteMatch || !roomId) return;
    const unsub = subscribeMatchRoom(roomId, (room) => {
      if (!room || !mountedRef.current) return;

      // Sync incoming remote chat / emote
      if (room.lastChatId && room.lastChatId !== lastRemoteChatRef.current) {
        lastRemoteChatRef.current = room.lastChatId;
        const senderSeat = seats[room.lastChatSenderIdx];
        if (senderSeat && senderSeat.uid !== currentUid) {
          const safeText = maskProfanity(room.lastChatText);
          if (safeText) {
            const msg: ChatMessage = {
              id: room.lastChatId,
              senderName: room.lastChatSenderName || senderSeat.name,
              senderColor: senderSeat.colorIndex,
              isMe: false,
              text: safeText,
              isBigEmoji: room.lastChatIsEmoji,
              timestamp: Date.now(),
            };
            setChatMessages((prev) => [...prev.slice(-40), msg]);
            if (room.lastChatIsEmoji) {
              sound.playEmote(safeText);
              showFloatingSeatBubble(senderSeat.seatIndex, safeText, true);
            } else {
              sound.playChatPop();
              showFloatingSeatBubble(
                senderSeat.seatIndex,
                formatTableBubbleText(safeText, 4, 24),
                false
              );
            }
          }
        }
      }

      // Sequential playback queue for remote opponent dice + piece hops (no teleportation)
      remoteAnimChainRef.current = remoteAnimChainRef.current
        .then(async () => {
          if (!mountedRef.current || finishedRef.current) return;
          const prev = lastRemoteProcessedRef.current;
          const remoteState = roomToLudoState(room);
          const nextKills = room.kills.slice(0, playerCount);

          const samePieces = prev.state.pieces.every((row, s) =>
            row.every((p, idx) => p === remoteState.pieces[s]?.[idx])
          );
          const isNoOp =
            room.rollCount === prev.rollCount &&
            prev.state.turn === remoteState.turn &&
            prev.state.phase === remoteState.phase &&
            prev.state.dice === remoteState.dice &&
            prev.state.winner === remoteState.winner &&
            samePieces &&
            room.status !== 'finished';
          if (isNoOp) return;

          const actorSeat = prev.state.turn;
          const isOpponentAction = seats[actorSeat]?.uid !== currentUid;

          if (room.rollCount > prev.rollCount) {
            remoteRollRef.current = Math.max(remoteRollRef.current, room.rollCount);
            if (isOpponentAction && room.stateDice !== null) {
              remotePlayingRef.current = true;
              setIsAnimating(true);
              animatingRef.current = true;
              sound.playDiceRoll();
              setSeatDice((sd) => ({
                ...sd,
                [actorSeat]: {
                  value: room.stateDice,
                  rollCount: (sd[actorSeat]?.rollCount || 0) + 1,
                  rolling: true,
                },
              }));
              await new Promise((r) => setTimeout(r, 340));
              if (!mountedRef.current || finishedRef.current) return;
              setSeatDice((sd) => ({
                ...sd,
                [actorSeat]: {
                  value: room.stateDice,
                  rollCount: sd[actorSeat]?.rollCount || 1,
                  rolling: false,
                },
              }));
            }
          }

          let triggeredGoalCelebration = false;
          const finishPos = getArenaConfig(remoteState).finishPos;

          if (isOpponentAction) {
            const oldRow = prev.state.pieces[actorSeat] || [];
            const newRow = remoteState.pieces[actorSeat] || [];
            const movedPieceId = oldRow.findIndex((pos, idx) => pos !== newRow[idx]);
            if (movedPieceId >= 0) {
              remotePlayingRef.current = true;
              setIsAnimating(true);
              animatingRef.current = true;
              const fromPos = oldRow[movedPieceId];
              const toPos = newRow[movedPieceId];
              const diceUsed = room.stateDice ?? 0;
              let steps = getStepSequence(
                fromPos,
                diceUsed,
                Boolean(remoteState.allowAnyStart),
                remoteState.arena
              );
              if (steps.length === 0 || steps[steps.length - 1] !== toPos) {
                steps = [toPos];
              }
              const pieceKey = `${actorSeat}-${movedPieceId}`;
              for (let i = 0; i < steps.length; i++) {
                if (!mountedRef.current || finishedRef.current) break;
                const stepPos = steps[i];
                setHoppingPieceKey(pieceKey);
                setHopPulseTick((t) => t + 1);
                setVisualPieces((vp) =>
                  vp.map((r, rIdx) => {
                    if (rIdx !== actorSeat) return r;
                    const copy = [...r];
                    copy[movedPieceId] = stepPos;
                    return copy;
                  })
                );
                sound.playHop(i);
                await new Promise((r) => setTimeout(r, 75));
              }
              if (!mountedRef.current || finishedRef.current) return;
              setHoppingPieceKey(null);

              const capturedList: { seat: number; color: number; x: number; y: number }[] = [];
              const landingColor = remoteState.colors[actorSeat];
              const [gx, gy] = cellForPiece(landingColor, toPos, movedPieceId, remoteState.arena);
              prev.state.pieces.forEach((otherRow, sIdx) => {
                if (sIdx === actorSeat) return;
                otherRow.forEach((pPos, kIdx) => {
                  const afterPos = remoteState.pieces[sIdx]?.[kIdx];
                  if (pPos !== afterPos) {
                    capturedList.push({
                      seat: sIdx,
                      color: remoteState.colors[sIdx],
                      x: gx,
                      y: gy,
                    });
                  }
                });
              });

              if (capturedList.length > 0) {
                const humanWasKilled = capturedList.some((c) => c.seat === mySeatIndex);
                if (humanWasKilled) sound.playDeath();
                else sound.playCapture();
                capturedList.forEach((cap) => {
                  const victimSeat = seats[cap.seat];
                  const evId = `rcap-${Date.now()}-${Math.random()}`;
                  setCaptureEvents((ce) => [
                    ...ce,
                    {
                      id: evId,
                      x: cap.x,
                      y: cap.y,
                      attackerName: seats[actorSeat]?.name || 'Rival',
                      victimName: victimSeat?.name || 'Jugador',
                      victimColor: cap.color,
                    },
                  ]);
                  setTimeout(() => {
                    if (mountedRef.current) {
                      setCaptureEvents((ce) => ce.filter((x) => x.id !== evId));
                    }
                  }, 1300);
                });
              }

              if (!isTimedMode && toPos === finishPos && fromPos !== toPos) {
                triggeredGoalCelebration = true;
                sound.playGoal();
                setGoalConfettiKey((k) => k + 1);
                const finishedCount = newRow.filter((p) => p === finishPos).length;
                const gId = `rgoal-${Date.now()}-${Math.random()}`;
                setGoalEvents((ge) => [
                  ...ge,
                  {
                    id: gId,
                    playerName: seats[actorSeat]?.name || 'Rival',
                    colorIndex: remoteState.colors[actorSeat],
                    finishedCount,
                  },
                ]);
                setTimeout(() => {
                  if (mountedRef.current) {
                    setGoalEvents((ge) => ge.filter((x) => x.id !== gId));
                  }
                }, 1500);
              }
            } else if (!isTimedMode) {
              // Fallback: detect any opponent goal arrival even if two rapid turns coalesced
              for (let sIdx = 0; sIdx < remoteState.pieces.length; sIdx++) {
                if (seats[sIdx]?.uid === currentUid) continue;
                const beforeFinished = (prev.state.pieces[sIdx] || []).filter((p) => p === finishPos).length;
                const afterFinished = (remoteState.pieces[sIdx] || []).filter((p) => p === finishPos).length;
                if (afterFinished > beforeFinished) {
                  triggeredGoalCelebration = true;
                  sound.playGoal();
                  setGoalConfettiKey((k) => k + 1);
                  const gId = `rgoal-fb-${Date.now()}-${Math.random()}`;
                  setGoalEvents((ge) => [
                    ...ge,
                    {
                      id: gId,
                      playerName: seats[sIdx]?.name || 'Rival',
                      colorIndex: remoteState.colors[sIdx],
                      finishedCount: afterFinished,
                    },
                  ]);
                  setTimeout(() => {
                    if (mountedRef.current) {
                      setGoalEvents((ge) => ge.filter((x) => x.id !== gId));
                    }
                  }, 1500);
                  break;
                }
              }
            }
          }

          if (remotePlayingRef.current) {
            remotePlayingRef.current = false;
            setIsAnimating(false);
            animatingRef.current = false;
          }

          lastRemoteProcessedRef.current = {
            state: remoteState,
            rollCount: room.rollCount,
            kills: nextKills,
          };

          if (isOpponentAction) {
            if (
              remoteState.turn !== stateRef.current.turn ||
              remoteState.phase !== stateRef.current.phase
            ) {
              deadlineRef.current = Date.now() + APP_CFG.turnMs;
              lastTurnHudSecRef.current = Math.ceil(APP_CFG.turnMs / 1000);
              setTimeLeftMs(APP_CFG.turnMs);
            }
            setGameState(remoteState);
            stateRef.current = remoteState;
            setVisualPieces(remoteState.pieces.map((row) => [...row]));
            killsRef.current = nextKills;
            setKills(nextKills);
          }

          if (room.status === 'finished' && !finishedRef.current) {
            const wIdx =
              room.stateWinner !== null
                ? room.stateWinner
                : Math.max(
                    0,
                    seats.findIndex((s) => s.uid === room.winnerUid)
                  );
            const reason =
              room.winnerUid && room.stateWinner === null
                ? 'El oponente abandonó la mesa'
                : isTimedMode
                  ? 'Tiempo finalizado'
                  : 'Completó las 4 fichas en la meta';
            if (triggeredGoalCelebration) {
              await new Promise((r) => setTimeout(r, 650));
              if (!mountedRef.current || finishedRef.current) return;
            }
            finalizeMatch(wIdx, reason, false);
          }
        })
        .catch(() => {
          remotePlayingRef.current = false;
          setIsAnimating(false);
          animatingRef.current = false;
        });
    });
    return unsub;
  }, [
    isRemoteMatch,
    roomId,
    seats,
    currentUid,
    mySeatIndex,
    playerCount,
    isTimedMode,
    showFloatingSeatBubble,
    finalizeMatch,
  ]);

  const handleSeatEmote = useCallback(
    (seatIdx: number, emoji: string) => {
      sound.unlockAudio();
      sound.playEmote(emoji);
      showFloatingSeatBubble(seatIdx, emoji, true);
      setOpenEmojiSeatIdx(null);
      if (isRemoteMatch && roomId) {
        const s = seats[seatIdx] || seats[mySeatIndex];
        void pushMatchRoomChatUpdate(roomId, {
          lastChatId: `em-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          lastChatSenderIdx: seatIdx,
          lastChatSenderName: s.name,
          lastChatText: emoji,
          lastChatIsEmoji: true,
        });
      }
    },
    [showFloatingSeatBubble, isRemoteMatch, roomId, seats, mySeatIndex]
  );

  const pushBotChat = useCallback(
    (botSeat: PlayerSeatInfo | undefined, text: string, force = false) => {
      if (!botSeat || !botSeat.isBot) return;
      const now = Date.now();
      if (!force && now - lastBotChatRef.current < 3600) return;
      lastBotChatRef.current = now;
      const safeText = maskProfanity(text);
      if (!safeText) return;
      const big = isPureEmoji(safeText);
      const msg: ChatMessage = {
        id: `bot-${now}-${Math.random()}`,
        senderName: botSeat.name,
        senderColor: botSeat.colorIndex,
        isMe: false,
        text: safeText,
        isBigEmoji: big,
        timestamp: now,
      };
      setChatMessages((prev) => [...prev.slice(-40), msg]);
      if (big) {
        sound.playEmote(safeText);
        showFloatingSeatBubble(botSeat.seatIndex, safeText, true);
      } else {
        sound.playChatPop();
        showFloatingSeatBubble(
          botSeat.seatIndex,
          formatTableBubbleText(safeText, 4, 24),
          false
        );
      }

      if (!chatOpenRef.current) {
        setUnreadCount((c) => Math.min(99, c + 1));
        setPreviewMsg(msg);
        if (previewTimerRef.current) window.clearTimeout(previewTimerRef.current);
        previewTimerRef.current = window.setTimeout(() => setPreviewMsg(null), 3000);
      }
    },
    [showFloatingSeatBubble]
  );

  const syncRemoteTurn = useCallback(
    async (
      nextState: LudoState,
      nextKills: number[],
      nextRollCount: number,
      finishedWinnerUid?: string
    ): Promise<void> => {
      if (!isRemoteMatch || !roomId) return;
      const slots = ludoPiecesToSlots(nextState.pieces, isTimedMode);
      const winnerIdx = nextState.winner;
      const wUid =
        finishedWinnerUid ??
        (winnerIdx !== null ? seats[winnerIdx]?.uid || '' : '');
      try {
        await pushMatchRoomTurnUpdate(roomId, {
          stateTurn: nextState.turn,
          statePhase: nextState.phase,
          stateDice: nextState.dice,
          stateConsecutiveSixes: nextState.consecutiveSixes,
          stateWinner: nextState.winner,
          statePassed: nextState.passed,
          ...slots,
          kills: [...nextKills, 0, 0, 0, 0].slice(0, 4),
          rollCount: nextRollCount,
          status: nextState.phase === 'finished' || finishedWinnerUid ? 'finished' : 'playing',
          winnerUid: wUid,
        });
      } catch {
        // Handled cleanly by transaction retry or snapshot sync
      }
    },
    [isRemoteMatch, roomId, isTimedMode, seats]
  );

  const executeMove = useCallback(
    async (pieceId: number) => {
      if (finishedRef.current || animatingRef.current) return;
      const current = stateRef.current;
      if (current.phase !== 'move') return;

      const seatIdx = current.turn;
      const seat = seats[seatIdx];
      if (isRemoteMatch && seat?.uid !== currentUid) return;

      const fromPos = current.pieces[seatIdx][pieceId];
      const steps = getStepSequence(
        fromPos,
        current.dice ?? 0,
        Boolean(current.allowAnyStart),
        current.arena
      );
      if (steps.length === 0) return;

      sound.unlockAudio();
      setIsAnimating(true);
      animatingRef.current = true;
      const pieceKey = `${seatIdx}-${pieceId}`;

      // Precompute outcome and broadcast concurrently at t=0 so rival stays in real-time sync
      const res = applyMove(current, pieceId);
      const nextKillsSnapshot = [...killsRef.current];
      if (res.capturedTargets.length > 0) {
        nextKillsSnapshot[seatIdx] = (nextKillsSnapshot[seatIdx] || 0) + res.capturedTargets.length;
      }
      const syncPromise = isRemoteMatch
        ? syncRemoteTurn(res.nextState, nextKillsSnapshot, remoteRollRef.current)
        : Promise.resolve();

      for (let i = 0; i < steps.length; i++) {
        if (!mountedRef.current || finishedRef.current) return;
        const stepPos = steps[i];
        setHoppingPieceKey(pieceKey);
        setHopPulseTick((t) => t + 1);
        setVisualPieces((prev) =>
          prev.map((row, rIdx) => {
            if (rIdx !== seatIdx) return row;
            const copy = [...row];
            copy[pieceId] = stepPos;
            return copy;
          })
        );
        sound.playHop(i);
        await new Promise((r) => setTimeout(r, 75));
      }

      if (!mountedRef.current || finishedRef.current) return;
      setHoppingPieceKey(null);

      setGameState(res.nextState);
      stateRef.current = res.nextState;
      setVisualPieces(res.nextState.pieces.map((row) => [...row]));

      if (res.capturedTargets.length > 0) {
        const humanWasKilled = res.capturedTargets.some((c) => c.seat === mySeatIndex);
        if (humanWasKilled) {
          sound.playDeath();
        } else {
          sound.playCapture();
        }
        killsRef.current = nextKillsSnapshot;
        setKills(nextKillsSnapshot);
        res.capturedTargets.forEach((cap) => {
          const victimSeat = seats[cap.seat];
          const evId = `cap-${Date.now()}-${Math.random()}`;
          setCaptureEvents((prev) => [
            ...prev,
            {
              id: evId,
              x: cap.x,
              y: cap.y,
              attackerName: seat.name,
              victimName: victimSeat.name,
              victimColor: cap.color,
            },
          ]);
          setTimeout(() => {
            if (mountedRef.current) {
              setCaptureEvents((prev) => prev.filter((x) => x.id !== evId));
            }
          }, 1300);

          if (seat.isBot && cap.seat === 0) {
            pushBotChat(seat, pickRandom(BOT_CHAT_REACTIONS.capturedHuman));
          } else if (!seat.isBot && victimSeat.isBot) {
            pushBotChat(victimSeat, pickRandom(BOT_CHAT_REACTIONS.gotCaptured));
          }
        });
      }

      if (res.reachedGoal && !isTimedMode) {
        sound.playGoal();
        setGoalConfettiKey((k) => k + 1);
        const finishPos = getArenaConfig(res.nextState).finishPos;
        const finishedCount = res.nextState.pieces[seatIdx].filter((p) => p === finishPos).length;
        const gId = `goal-${Date.now()}-${Math.random()}`;
        setGoalEvents((prev) => [
          ...prev,
          {
            id: gId,
            playerName: seat.name,
            colorIndex: seat.colorIndex,
            finishedCount,
          },
        ]);
        setTimeout(() => {
          if (mountedRef.current) {
            setGoalEvents((prev) => prev.filter((x) => x.id !== gId));
          }
        }, 1500);

        if (seat.isBot && finishedCount < 4) {
          pushBotChat(seat, pickRandom(BOT_CHAT_REACTIONS.reachedGoal));
        }
      }

      if (isRemoteMatch) {
        await syncPromise;
      }

      setIsAnimating(false);
      animatingRef.current = false;
      deadlineRef.current = Date.now() + APP_CFG.turnMs;
      setTimeLeftMs(APP_CFG.turnMs);

      if (!isTimedMode && res.nextState.phase === 'finished' && res.nextState.winner !== null) {
        const w = res.nextState.winner;
        setTimeout(() => {
          if (mountedRef.current) finalizeMatch(w, 'Completó las 4 fichas en la meta');
        }, 650);
      }
    },
    [
      seats,
      isRemoteMatch,
      currentUid,
      mySeatIndex,
      isTimedMode,
      pushBotChat,
      syncRemoteTurn,
      finalizeMatch,
    ]
  );

  const executeRoll = useCallback(async () => {
    if (finishedRef.current || animatingRef.current) return;
    const current = stateRef.current;
    if (current.phase !== 'roll') return;

    const seatIdx = current.turn;
    const seat = seats[seatIdx];
    if (isRemoteMatch && seat?.uid !== currentUid) return;

    const rolled = rollDieValue();
    const next = applyRoll(current, rolled);

    sound.unlockAudio();
    setDiceRolling(true);
    animatingRef.current = true;
    const nextRollCount = remoteRollRef.current + 1;
    remoteRollRef.current = nextRollCount;
    setSeatDice((prev) => ({
      ...prev,
      [seatIdx]: {
        value: rolled,
        rollCount: (prev[seatIdx]?.rollCount || 0) + 1,
        rolling: true,
      },
    }));
    sound.playDiceRoll();

    // Broadcast roll immediately at t=0 so rival's dice starts rolling almost simultaneously
    if (isRemoteMatch) {
      void syncRemoteTurn(next, killsRef.current, nextRollCount);
    }

    await new Promise((r) => setTimeout(r, 340));
    if (!mountedRef.current || finishedRef.current) return;

    setDiceRolling(false);
    setSeatDice((prev) => ({
      ...prev,
      [seatIdx]: {
        value: rolled,
        rollCount: prev[seatIdx]?.rollCount || 1,
        rolling: false,
      },
    }));
    animatingRef.current = false;
    setGameState(next);
    stateRef.current = next;

    if (!next.passed && rolled === 6 && seat.isBot && Math.random() < 0.45) {
      pushBotChat(seat, pickRandom(BOT_CHAT_REACTIONS.rolledSix));
    }

    deadlineRef.current = Date.now() + APP_CFG.turnMs;
    setTimeLeftMs(APP_CFG.turnMs);
  }, [seats, isRemoteMatch, currentUid, syncRemoteTurn, pushBotChat]);

  const activateAutoBot = useCallback((seatIdx: number) => {
    if (autoBotSeatsRef.current[seatIdx]) return;
    const next = [...autoBotSeatsRef.current];
    next[seatIdx] = true;
    autoBotSeatsRef.current = next;
    setAutoBotSeats(next);
  }, []);

  const reclaimControl = useCallback((seatIdx: number) => {
    if (!autoBotSeatsRef.current[seatIdx]) return;
    const next = [...autoBotSeatsRef.current];
    next[seatIdx] = false;
    autoBotSeatsRef.current = next;
    setAutoBotSeats(next);
    deadlineRef.current = Date.now() + APP_CFG.turnMs;
    setTimeLeftMs(APP_CFG.turnMs);
  }, []);

  useEffect(() => {
    const onOffline = () => {
      if (offlineSinceRef.current === null) {
        offlineSinceRef.current = Date.now();
      }
    };
    const onOnline = () => {
      offlineSinceRef.current = null;
    };
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    return () => {
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
    };
  }, []);

  useEffect(() => {
    const interval = window.setInterval(() => {
      if (finishedRef.current) return;

      if (isTimedMode) {
        const matchLeft = Math.max(0, matchDeadlineRef.current - Date.now());
        const matchSec = Math.ceil(matchLeft / 1000);
        if (matchSec !== lastMatchHudSecRef.current) {
          lastMatchHudSecRef.current = matchSec;
          setMatchTimeLeftMs(matchLeft);
        }
        if (matchLeft > 0) {
          if (matchSec <= 10 && matchSec !== lastCountdownSecRef.current) {
            lastCountdownSecRef.current = matchSec;
            sound.playCountdownTick();
          }
        }
        if (matchLeft <= 0) {
          if (hasTimedKillTieOrZero(stateRef.current, killsRef.current)) {
            matchDeadlineRef.current = Date.now() + 30000;
            lastCountdownSecRef.current = null;
            lastMatchHudSecRef.current = 30;
            setMatchTimeLeftMs(30000);
            setOvertimeBanner(true);
            sound.playGoal();
            window.setTimeout(() => {
              if (mountedRef.current) setOvertimeBanner(false);
            }, 3200);
            return;
          }
          const { winnerSeat, reason } = determineTimedWinner(stateRef.current, killsRef.current);
          if (isRemoteMatch) {
            const finishedState: LudoState = {
              ...stateRef.current,
              phase: 'finished',
              winner: winnerSeat,
            };
            void syncRemoteTurn(finishedState, killsRef.current, remoteRollRef.current).then(() => {
              if (mountedRef.current) finalizeMatch(winnerSeat, reason);
            });
          } else {
            finalizeMatch(winnerSeat, reason);
          }
          return;
        }
      }

      if (
        !isLocalMode &&
        offlineSinceRef.current !== null &&
        Date.now() - offlineSinceRef.current >= APP_CFG.turnMs &&
        !autoBotSeatsRef.current[mySeatIndex]
      ) {
        activateAutoBot(mySeatIndex);
      }

      if (animatingRef.current) return;
      const cur = stateRef.current;
      const activeSeat = seats[cur.turn];
      if (!activeSeat || activeSeat.isBot || autoBotSeatsRef.current[cur.turn] || cur.phase === 'finished') {
        const fullSec = Math.ceil(APP_CFG.turnMs / 1000);
        if (lastTurnHudSecRef.current !== fullSec) {
          lastTurnHudSecRef.current = fullSec;
          setTimeLeftMs(APP_CFG.turnMs);
        }
        return;
      }

      const left = Math.max(0, deadlineRef.current - Date.now());
      const leftSec = Math.ceil(left / 1000);
      if (leftSec !== lastTurnHudSecRef.current) {
        lastTurnHudSecRef.current = leftSec;
        setTimeLeftMs(left);
      }

      if (left <= 0) {
        if (!isRemoteMatch || activeSeat.uid === currentUid) {
          activateAutoBot(cur.turn);
        }
        deadlineRef.current = Date.now() + APP_CFG.turnMs;
        lastTurnHudSecRef.current = Math.ceil(APP_CFG.turnMs / 1000);
        setTimeLeftMs(APP_CFG.turnMs);
      }
    }, 250);

    return () => window.clearInterval(interval);
  }, [
    seats,
    isTimedMode,
    isLocalMode,
    isRemoteMatch,
    currentUid,
    mySeatIndex,
    activateAutoBot,
    syncRemoteTurn,
    finalizeMatch,
  ]);

  // Auto-move when the local controlling human player only has ONE legal piece that can move
  useEffect(() => {
    if (finishedRef.current || isAnimating || diceRolling) return;
    if (gameState.phase !== 'move') return;
    const activeSeat = seats[gameState.turn];
    if (!activeSeat || activeSeat.isBot || autoBotSeats[activeSeat.seatIndex]) return;
    if (isRemoteMatch && activeSeat.uid !== currentUid) return;

    const ids = legalMoves(gameState);
    if (ids.length === 1) {
      const timer = window.setTimeout(() => {
        if (!mountedRef.current || finishedRef.current || animatingRef.current) return;
        if (stateRef.current.phase === 'move') {
          executeMove(ids[0]);
        }
      }, 120);
      return () => window.clearTimeout(timer);
    }
  }, [gameState, isAnimating, diceRolling, seats, autoBotSeats, isRemoteMatch, currentUid, executeMove]);

  // Bot & Auto-Bot turn execution
  useEffect(() => {
    if (finishedRef.current || isAnimating || diceRolling) return;
    if (gameState.phase === 'finished') return;
    const activeSeat = seats[gameState.turn];
    if (!activeSeat || (!activeSeat.isBot && !autoBotSeats[activeSeat.seatIndex])) return;
    if (isRemoteMatch && activeSeat.uid !== currentUid) return;

    const timer = window.setTimeout(() => {
      if (!mountedRef.current || finishedRef.current || animatingRef.current) return;
      if (stateRef.current.phase === 'roll') {
        executeRoll();
      } else if (stateRef.current.phase === 'move') {
        const chosen = botChoosePiece(stateRef.current, isTimedMode);
        executeMove(chosen);
      }
    }, APP_CFG.botDelay);

    return () => window.clearTimeout(timer);
  }, [
    gameState,
    isAnimating,
    diceRolling,
    seats,
    autoBotSeats,
    isRemoteMatch,
    currentUid,
    isTimedMode,
    executeRoll,
    executeMove,
  ]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;
        const cur = stateRef.current;
        const activeSeat = seats[cur.turn];
        if (
          activeSeat &&
          !activeSeat.isBot &&
          !autoBotSeatsRef.current[activeSeat.seatIndex] &&
          (!isRemoteMatch || activeSeat.uid === currentUid) &&
          cur.phase === 'roll' &&
          !animatingRef.current
        ) {
          e.preventDefault();
          executeRoll();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [seats, isRemoteMatch, currentUid, executeRoll]);

  const handleSendChat = (text: string, isBigEmoji = false, senderSeatIdx = mySeatIndex) => {
    const safeText = maskProfanity(text);
    if (!safeText) return;
    const senderSeat = seats[senderSeatIdx] || seats[mySeatIndex];
    const now = Date.now();
    const big = isBigEmoji || isPureEmoji(safeText);
    const chatId = `me-${now}-${Math.random().toString(36).slice(2, 6)}`;

    setChatMessages((prev) => [
      ...prev.slice(-40),
      {
        id: chatId,
        senderName: senderSeat.name,
        senderColor: senderSeat.colorIndex,
        isMe: senderSeat.seatIndex === mySeatIndex,
        text: safeText,
        isBigEmoji: big,
        timestamp: now,
      },
    ]);
    sound.unlockAudio();
    if (big) {
      sound.playEmote(safeText);
      showFloatingSeatBubble(senderSeat.seatIndex, safeText, true);
    } else {
      sound.playChatPop();
      showFloatingSeatBubble(
        senderSeat.seatIndex,
        formatTableBubbleText(safeText, 4, 24),
        false
      );
    }

    if (isRemoteMatch && roomId) {
      void pushMatchRoomChatUpdate(roomId, {
        lastChatId: chatId,
        lastChatSenderIdx: senderSeat.seatIndex,
        lastChatSenderName: senderSeat.name,
        lastChatText: big ? safeText : formatTableBubbleText(safeText, 4, 24),
        lastChatIsEmoji: big,
      });
    }

    const bots = seats.filter((s) => s.isBot);
    if (bots.length > 0 && Math.random() < 0.65) {
      const responder = pickRandom(bots);
      window.setTimeout(() => {
        if (mountedRef.current && !finishedRef.current) {
          pushBotChat(responder, pickRandom(BOT_CHAT_REACTIONS.replyPositive), true);
        }
      }, 950);
    }
  };

  const toggleMute = () => {
    const next = !muted;
    sound.setMuted(next);
    setMuted(next);
    if (!next) sound.unlockAudio();
  };

  const toggleMusic = () => {
    const next = !musicMuted;
    sound.setMusicMuted(next);
    setMusicMuted(next);
    if (!next) sound.unlockAudio();
  };

  const handleLeave = () => {
    if (finishedRef.current) {
      onGoHome();
      return;
    }
    setShowLeaveConfirm(true);
  };

  const hasStake = !isLocalMode && betKind !== 'free' && stakeAmount > 0;

  const confirmLeaveAction = async () => {
    setShowLeaveConfirm(false);
    if (isRemoteMatch && roomId) {
      const otherSeat = seats.find((s) => s.uid !== currentUid) || seats[0];
      if (otherSeat && otherSeat.uid !== currentUid) {
        const finishedState: LudoState = {
          ...stateRef.current,
          phase: 'finished',
          winner: otherSeat.seatIndex,
        };
        await syncRemoteTurn(finishedState, killsRef.current, remoteRollRef.current, otherSeat.uid);
        finalizeMatch(otherSeat.seatIndex, 'Abandonaste la mesa', true);
        return;
      }
    }
    if (hasStake) {
      const loserFallbackWinner = mySeatIndex === 0 ? 1 : 0;
      finalizeMatch(loserFallbackWinner, 'Abandonaste la mesa', true);
    } else {
      finishedRef.current = true;
      onGoHome();
    }
  };

  const currentSeat = seats[gameState.turn] || seats[0];
  const isSeatBot = currentSeat && (currentSeat.isBot || autoBotSeats[currentSeat.seatIndex]);
  const isMyControlTurn =
    currentSeat &&
    !isSeatBot &&
    gameState.phase !== 'finished' &&
    (!isRemoteMatch || currentSeat.uid === currentUid);
  const canRoll = isMyControlTurn && gameState.phase === 'roll' && !isAnimating && !diceRolling;
  const canMove = isMyControlTurn && gameState.phase === 'move' && !isAnimating && !diceRolling;
  const activeAutoBotSeatIdx = autoBotSeats.findIndex(Boolean);
  const timerPct = Math.min(100, Math.max(0, (timeLeftMs / APP_CFG.turnMs) * 100));
  const secondsLeft = Math.ceil(timeLeftMs / 1000);
  const isLowTime = isMyControlTurn && timerPct < 30;

  const avatarRingCirc = 94.25; // 2 * pi * 15
  const avatarRingOffset = avatarRingCirc * (1 - (isMyControlTurn ? timerPct / 100 : 1));

  const coinPrize = !isLocalMode && betKind === 'coins' ? stakeAmount * playerCount : 0;
  const matchSecsTotal = Math.ceil(matchTimeLeftMs / 1000);
  const matchMM = String(Math.floor(matchSecsTotal / 60)).padStart(2, '0');
  const matchSS = String(matchSecsTotal % 60).padStart(2, '0');
  const isLowMatchTime = isTimedMode && matchSecsTotal <= 20;
  const boardState = useMemo(
    () => ({ ...gameState, pieces: visualPieces }),
    [gameState, visualPieces]
  );

  // Unified Ludo Club-style Corner Pod strictly OUTSIDE the board corners
  const renderCornerPod = (colorIdx: number, isTopRow: boolean, side: 'left' | 'right') => {
    const seat = seats.find((s) => s.colorIndex === colorIdx);
    if (!seat) return <div aria-hidden="true" className="min-h-[58px]" />;

    const isTurn = gameState.turn === seat.seatIndex && gameState.phase !== 'finished';
    const seatCanRoll = isTurn && canRoll;
    const seatRollState = seatDice[seat.seatIndex] || {
      value: isTurn ? gameState.dice : null,
      rollCount: 0,
      rolling: false,
    };
    const finishPos = getArenaConfig(gameState).finishPos;
    const finishedCount = gameState.pieces[seat.seatIndex].filter((p) => p === finishPos).length;
    const liveBubble = seatBubbles[seat.seatIndex];
    const emojiPickerOpen = openEmojiSeatIdx === seat.seatIndex;
    const isControllable = isLocalMode || seat.seatIndex === mySeatIndex;
    const seatDiceSkin = seat.diceStyle || (seat.seatIndex === mySeatIndex ? diceStyle : 'marfil');
    const teamColor = COL_HEX[seat.colorIndex];

    const diceNode = (
      <div
        className={`shrink-0 transition-opacity duration-200 ${
          isTurn ? 'opacity-100' : 'opacity-80 scale-95'
        }`}
      >
        <Dice3D
          compact
          value={seatRollState.value}
          rollCount={seatRollState.rollCount}
          rolling={seatRollState.rolling}
          canRoll={seatCanRoll}
          diceStyle={seatDiceSkin}
          accentColor={teamColor}
          onRoll={() => {
            if (seatCanRoll) executeRoll();
          }}
        />
      </div>
    );

    const playerInfoNode = (
      <div
        className={`flex min-w-0 flex-1 items-center gap-1.5 ${
          side === 'right' ? 'flex-row-reverse text-right' : ''
        }`}
      >
        {/* Avatar with Turn Countdown Ring */}
        <div className="relative flex h-9 w-9 shrink-0 items-center justify-center">
          <svg className="absolute inset-0 h-full w-full -rotate-90" viewBox="0 0 36 36">
            <circle
              cx="18"
              cy="18"
              r="15"
              fill="none"
              stroke="rgba(255,255,255,0.16)"
              strokeWidth="2.6"
            />
            {isTurn && (
              <circle
                cx="18"
                cy="18"
                r="15"
                fill="none"
                stroke={isLowTime ? '#ff6b6b' : '#ffd166'}
                strokeWidth="3"
                strokeLinecap="round"
                strokeDasharray={avatarRingCirc}
                strokeDashoffset={isMyControlTurn ? avatarRingOffset : 0}
                className="transition-[stroke-dashoffset] duration-700 ease-linear"
              />
            )}
          </svg>
          <span
            className="flex h-7 w-7 items-center justify-center rounded-full text-xs shadow-inner ring-2 ring-white/90"
            style={{ background: teamColor }}
          >
            {seat.avatar}
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <div
            className={`flex items-center gap-1 text-[11px] font-extrabold text-white leading-tight ${
              side === 'right' ? 'justify-end' : ''
            }`}
          >
            <span className="truncate">{seat.name}</span>
            {autoBotSeats[seat.seatIndex] && (
              <span className="shrink-0 rounded bg-[#ffd166] px-1 text-[8px] font-black text-[#2a1b00]">
                AUTO
              </span>
            )}
          </div>
          <div
            className={`mt-1 flex items-center gap-1.5 text-[10px] font-bold tabular-nums leading-none ${
              side === 'right' ? 'justify-end' : ''
            }`}
          >
            {isTimedMode ? (
              <span className="inline-flex items-center gap-0.5 text-[#ff9aa2]">
                <Skull className="h-2.5 w-2.5" />
                {kills[seat.seatIndex] || 0}
              </span>
            ) : (
              <span className="text-[#ffd166]">{finishedCount}/4 ★</span>
            )}
            {isTurn && (
              <span
                className="rounded px-1.5 py-0.5 text-[8.5px] font-black uppercase text-white"
                style={{ background: teamColor }}
              >
                {gameState.phase === 'roll'
                  ? isMyControlTurn
                    ? `${secondsLeft}s`
                    : 'Turno'
                  : `#${gameState.dice}`}
              </span>
            )}
          </div>
        </div>
      </div>
    );

    const emojiTriggerBar = isControllable ? (
      <div
        className={`flex items-center ${side === 'right' ? 'justify-end' : 'justify-start'} ${
          isTopRow ? 'mb-1' : 'mt-1.5'
        }`}
      >
        <button
          type="button"
          onClick={() =>
            setOpenEmojiSeatIdx((prev) =>
              prev === seat.seatIndex ? null : seat.seatIndex
            )
          }
          aria-label={`Emojis de ${seat.name}`}
          className={`inline-flex h-8 items-center gap-1 rounded-xl border-2 px-2.5 text-base leading-none shadow-sm transition-transform active:scale-90 cursor-pointer ${
            emojiPickerOpen
              ? 'border-[#ffd166] bg-[#ffd166] text-[#2a1b00]'
              : 'border-[#ffd166]/65 bg-[#0a3822] text-white hover:bg-[#145938]'
          }`}
        >
          <span>😄</span>
          <span className="text-[10px] font-extrabold uppercase tracking-wide">Reacciones</span>
        </button>
      </div>
    ) : null;

    return (
      <div
        className={`relative flex ${isTopRow ? 'flex-col-reverse' : 'flex-col'} ${
          emojiPickerOpen ? 'z-50' : 'z-30'
        }`}
      >
        <div
          className={`relative flex min-h-[58px] items-center justify-between gap-2.5 rounded-2xl border-2 px-2.5 py-1.5 transition-all ${
            isTurn
              ? 'bg-[#0f4a2f]/95 ring-2 ring-[#ffd166]/80 shadow-lg'
              : 'border-white/12 bg-[#072b1c]/85 opacity-88'
          }`}
          style={{
            borderColor: isTurn ? '#ffd166' : `${teamColor}66`,
            boxShadow: isTurn ? `0 0 20px ${teamColor}66` : undefined,
          }}
        >
          {side === 'left' ? (
            <>
              {playerInfoNode}
              {diceNode}
            </>
          ) : (
            <>
              {diceNode}
              {playerInfoNode}
            </>
          )}

          {/* Floating Emoji OR Speech Bubble Popover directly above/below corner */}
          <AnimatePresence>
            {liveBubble && (
              <motion.div
                key={liveBubble.id}
                initial={{ opacity: 0, scale: 0.4, y: isTopRow ? 6 : -6 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.7 }}
                transition={{ duration: 0.2 }}
                className={`pointer-events-none absolute left-1/2 z-50 -translate-x-1/2 shadow-2xl ${
                  isTopRow ? '-bottom-10' : '-top-10'
                } ${
                  liveBubble.isEmoji
                    ? 'rounded-2xl border-2 border-[#ffd166] bg-[#06281a]/95 px-2.5 py-0.5 text-3xl leading-none'
                    : 'max-w-[168px] truncate whitespace-nowrap rounded-2xl border-2 bg-white px-2.5 py-1 text-[11px] font-extrabold text-[#0f291e]'
                }`}
                style={liveBubble.isEmoji ? undefined : { borderColor: teamColor }}
              >
                {liveBubble.text}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {emojiTriggerBar}

        {/* Collapsible Square Animated Emoji Deck */}
        <AnimatePresence>
          {emojiPickerOpen && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: isTopRow ? -6 : 6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: isTopRow ? -6 : 6 }}
              transition={{ duration: 0.14 }}
              className={`absolute z-50 w-[212px] rounded-2xl border border-[#ffd166]/65 bg-[#06281a]/98 p-2 shadow-[0_14px_34px_rgba(0,0,0,0.8)] ${
                isTopRow ? 'top-full mt-1.5' : 'bottom-full mb-1.5'
              } ${side === 'right' ? 'right-0' : 'left-0'}`}
            >
              <div className="grid grid-cols-4 gap-1.5">
                {BIG_EMOTES.map((item, idx) => (
                  <motion.button
                    key={item.emoji}
                    type="button"
                    whileHover={{ scale: 1.08, rotate: [-4, 4, 0] }}
                    whileTap={{ scale: 0.86 }}
                    onClick={() => handleSeatEmote(seat.seatIndex, item.emoji)}
                    aria-label={item.label}
                    className="flex aspect-square items-center justify-center rounded-xl border-2 border-[#ffd166]/30 bg-gradient-to-b from-white/14 to-white/[0.04] text-2xl shadow hover:border-[#ffd166] hover:bg-[#ffd166]/20 cursor-pointer"
                  >
                    <motion.span
                      animate={{ scale: [1, 1.1, 1] }}
                      transition={{
                        repeat: Infinity,
                        repeatDelay: 1.8 + (idx % 3) * 0.4,
                        duration: 0.5,
                      }}
                    >
                      {item.emoji}
                    </motion.span>
                  </motion.button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-40 flex h-[100dvh] flex-col overflow-hidden bg-[radial-gradient(900px_500px_at_15%_-10%,#15714a_0%,transparent_60%),radial-gradient(800px_450px_at_100%_0%,#7a0f1f_0%,transparent_55%),linear-gradient(180deg,#06301f,#02150d_90%)] px-2 pb-2 pt-3 lg:overflow-y-auto lg:px-5 lg:pb-8 lg:pt-5">
      <Snowfall zClass="z-[1]" lightweight />
      <ConfettiCanvas triggerKey={victoryConfettiKey} mode="victory" />

      <div className="relative z-10 mx-auto flex h-full w-full max-w-[600px] flex-col justify-between gap-1.5">
        {/* Top Bar */}
        <div className="flex shrink-0 items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleLeave}
            className="inline-flex h-8 items-center gap-1 rounded-xl border border-white/15 bg-white/10 px-2.5 text-xs font-semibold text-white hover:bg-white/15 transition-colors cursor-pointer sm:h-9 sm:text-sm"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Salir</span>
          </button>

          <div className="flex items-center gap-1.5 truncate text-[11px] font-bold text-[#ffd166] sm:text-sm">
            {isTimedMode && (
              <span
                className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 font-mono text-xs font-extrabold tabular-nums ${
                  isLowMatchTime
                    ? 'animate-pulse border-[#ff6b6b] bg-[#8e0c20] text-white'
                    : 'border-[#ffd166]/60 bg-black/35 text-[#ffd166]'
                }`}
              >
                <Timer className="h-3 w-3" />
                {matchMM}:{matchSS}
              </span>
            )}
            {isLocalMode ? (
              <span className="truncate">📱 Local</span>
            ) : betKind === 'cash' ? (
              <span className="inline-flex items-center gap-1 truncate">
                <CreditIcon className="h-4 w-4" />
                <span>{formatCreditsLabel(stakeAmount)}</span>
              </span>
            ) : (
              <span className="truncate">
                {betKind === 'coins' ? `🪙 ${coinPrize}` : 'Gratis'}
              </span>
            )}
            <span className="font-normal text-[#bfe0cd]">· {playerCount}P</span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                if (chatOpen && chatTab === 'emotes') {
                  setChatOpen(false);
                } else {
                  setChatTab('emotes');
                  setChatOpen(true);
                }
              }}
              aria-label="Enviar emotes"
              className={`flex h-9 w-9 items-center justify-center rounded-full border transition-transform active:scale-90 lg:hidden cursor-pointer ${
                chatOpen && chatTab === 'emotes'
                  ? 'border-[#ffd166] bg-[#ffd166] text-[#3a2600]'
                  : 'border-[#ffd166]/60 bg-[#0b3b27] text-white'
              }`}
            >
              <Smile className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={() => {
                if (chatOpen && chatTab === 'chat') {
                  setChatOpen(false);
                } else {
                  setChatTab('chat');
                  setChatOpen(true);
                }
              }}
              aria-label="Abrir chat"
              className="relative flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#e0263f] to-[#8e0c20] text-white ring-1 ring-[#ffd166] active:scale-90 lg:hidden cursor-pointer"
            >
              <MessageCircle className="h-4 w-4" />
              {unreadCount > 0 && !(chatOpen && chatTab === 'chat') && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#ffd166] px-1 text-[9px] font-extrabold text-[#2a1b00]">
                  {unreadCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={toggleMusic}
              aria-label={musicMuted ? 'Activar música' : 'Silenciar música'}
              title={musicMuted ? 'Activar música' : 'Silenciar música'}
              className={`flex h-8 w-8 items-center justify-center rounded-xl border sm:h-9 sm:w-9 cursor-pointer ${
                musicMuted || muted
                  ? 'border-white/15 bg-white/10 text-white/45'
                  : 'border-[#ffd166]/45 bg-[#ffd166]/15 text-[#ffd166]'
              }`}
            >
              <Music className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? 'Activar sonido' : 'Silenciar'}
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white sm:h-9 sm:w-9 cursor-pointer"
            >
              {muted ? (
                <VolumeX className="h-4 w-4 text-[#ff8a8a]" />
              ) : (
                <Volume2 className="h-4 w-4 text-[#5ee69a]" />
              )}
            </button>
          </div>
        </div>

        {/* +30s Overtime Alert Banner */}
        <AnimatePresence>
          {overtimeBanner && (
            <motion.div
              initial={{ opacity: 0, y: -12, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12 }}
              className="mx-auto rounded-full border-2 border-[#ffd166] bg-[#8e0c20]/95 px-4 py-1 text-center text-xs font-black text-white shadow-xl"
            >
              ⚔️ ¡Tiempo extra +30s! ¡A matar!
            </motion.div>
          )}
        </AnimatePresence>

        {/* Unified Ludo Club-Style Table: Top Corners -> Unobstructed Board -> Bottom Corners */}
        <div className="flex flex-1 flex-col justify-center gap-2">
          {/* Top Row (strictly ABOVE board): Verde (1) left, Amarillo (2) right */}
          <div className="grid grid-cols-2 gap-2">
            {renderCornerPod(1, true, 'left')}
            {renderCornerPod(2, true, 'right')}
          </div>

          {/* Unobstructed Center Square Board */}
          <div
            className="relative z-10 mx-auto w-full max-w-[min(calc(100vw-16px),calc(100dvh-268px))] sm:max-w-[520px]"
            style={{ contain: 'layout paint' }}
          >
            <LudoBoard
              state={boardState}
              canInteract={canMove}
              hoppingPieceKey={hoppingPieceKey}
              hopPulseTick={hopPulseTick}
              captureEvents={captureEvents}
              goalEvents={goalEvents}
              goalConfettiKey={goalConfettiKey}
              boardTheme={boardTheme}
              pieceStyle={pieceStyle}
              onSelectPiece={executeMove}
            />
          </div>

          {/* Bottom Row (strictly BELOW board): Rojo (0) left, Azul (3) right */}
          <div className="grid grid-cols-2 gap-2">
            {renderCornerPod(0, false, 'left')}
            {renderCornerPod(3, false, 'right')}
          </div>

          {activeAutoBotSeatIdx >= 0 && (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-[#ffd166]/45 bg-[#ffd166]/15 px-3 py-1.5 text-xs">
              <span className="flex items-center gap-1.5 font-bold text-[#ffd166]">
                <Bot className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">
                  Bot automático ({seats[activeAutoBotSeatIdx].name})
                </span>
              </span>
              <button
                type="button"
                onClick={() => reclaimControl(activeAutoBotSeatIdx)}
                className="shrink-0 rounded-lg bg-[#ffd166] px-2.5 py-1 text-[11px] font-extrabold text-[#2a1b00] shadow active:scale-95 cursor-pointer"
              >
                Retomar control
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Messenger-style Chat & Animated Square Emotes Popover + Desktop Bubble */}
      <ChatBubble
        messages={chatMessages}
        seats={seats}
        isOpen={chatOpen}
        activeTab={chatTab}
        unreadCount={unreadCount}
        previewMsg={previewMsg}
        isLocalMode={isLocalMode}
        activeSenderSeatIdx={chatSenderSeatIdx}
        onSelectSenderSeat={setChatSenderSeatIdx}
        onSetOpen={setChatOpen}
        onSetTab={setChatTab}
        onSendMessage={handleSendChat}
      />

      {/* Leave Confirmation Modal */}
      {showLeaveConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-[380px] rounded-[24px] border-2 border-[#ffd166] bg-gradient-to-b from-[#14603c] to-[#0a3a25] p-6 text-center shadow-2xl">
            <div className="text-4xl">{hasStake ? '⚠️' : '🎲'}</div>
            <h2 className="mt-2 text-xl font-bold text-white">¿Salir de la mesa?</h2>
            <p className="mt-2 text-sm text-[#e4f7ea]">
              {hasStake && betKind === 'cash'
                ? `Perderás tu apuesta de ${formatCreditsLabel(stakeAmount)}.`
                : hasStake && betKind === 'coins'
                  ? `Perderás ${stakeAmount} 🪙.`
                  : 'Volverás al inicio.'}
            </p>
            <div className="mt-5 space-y-2.5">
              <button
                type="button"
                onClick={confirmLeaveAction}
                className="flex min-h-[46px] w-full items-center justify-center rounded-2xl bg-gradient-to-b from-[#e0263f] to-[#c8102e] font-bold text-white shadow-[0_4px_0_#8e0c20] active:translate-y-0.5 cursor-pointer"
              >
                {hasStake ? 'Abandonar' : 'Sí, salir'}
              </button>
              <button
                type="button"
                onClick={() => setShowLeaveConfirm(false)}
                className="flex min-h-[44px] w-full items-center justify-center rounded-2xl border border-white/20 bg-white/10 font-bold text-white hover:bg-white/15 cursor-pointer"
              >
                Seguir jugando
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Match Result Modal */}
      {resultModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-[420px] rounded-[24px] border-2 border-[#ffd166] bg-gradient-to-b from-[#14603c] to-[#0a3a25] p-6 text-center shadow-2xl">
            <div className="text-5xl">{resultModal.won ? '🏆' : '🎲'}</div>
            <h2 className="mt-2 text-2xl font-bold text-white">{resultModal.title}</h2>
            <p className="mt-2 whitespace-pre-line text-sm text-[#e4f7ea]">{resultModal.body}</p>
            {resultModal.coinsEarned > 0 && (
              <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#ffd166]/60 bg-[#ffd166]/20 px-4 py-1.5 text-sm font-extrabold text-[#ffd166]">
                <span>🪙 +{resultModal.coinsEarned} Monedas</span>
              </div>
            )}
            <div className="mt-5 space-y-2.5">
              <button
                type="button"
                onClick={onPlayAgain}
                className="flex min-h-[48px] w-full items-center justify-center rounded-2xl bg-gradient-to-b from-[#ffe08a] to-[#d99b1e] font-extrabold text-[#3a2600] shadow-[0_5px_0_#9a6b10] active:translate-y-1 cursor-pointer"
              >
                Jugar otra vez
              </button>
              <button
                type="button"
                onClick={onGoHome}
                className="flex min-h-[46px] w-full items-center justify-center rounded-2xl border border-white/20 bg-white/10 font-bold text-white hover:bg-white/15 cursor-pointer"
              >
                Volver al inicio
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
