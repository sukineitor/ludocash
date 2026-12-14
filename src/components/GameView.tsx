import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Bot, History, Hourglass, MessageCircle, Music, Skull, Smile, Timer, Volume2, VolumeX, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BetKind,
  BoardThemeId,
  CaptureEvent,
  ChatMessage,
  DiceStyleId,
  FriendInviteTarget,
  GameLogEntry,
  GameMode,
  GoalEvent,
  LudoState,
  PieceStyleId,
  PlayerCount,
  PlayerSeatInfo,
  TableOpponentMode,
} from '../types';
import { calculateCoinReward } from '../utils/catalog';
import {
  COL_HEX,
  COLOR_NAMES,
  applyMove,
  applyRoll,
  botChoosePiece,
  buildSeats,
  createInitialGame,
  determineTimedWinner,
  getArenaConfig,
  getStepSequence,
  legalMoves,
  rollDieValue,
} from '../utils/ludoEngine';
import { APP_CFG, formatCreditsLabel } from '../utils/storage';
import { sound } from '../utils/sound';
import { ChatBubble } from './ChatBubble';
import { ConfettiCanvas } from './ConfettiCanvas';
import { CreditIcon } from './CreditIcon';
import { Dice3D } from './Dice3D';
import { LudoBoard } from './LudoBoard';

interface GameViewProps {
  playerName: string;
  hostPlayerId: string;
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
  const hasAlphaNum = /[a-zA-Z0-9¿?¡!.,]/.test(withoutSpaces);
  return !hasAlphaNum && [...withoutSpaces].length <= 3;
}

export const GameView: React.FC<GameViewProps> = ({
  playerName,
  hostPlayerId,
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
  onFinishGame,
  onPlayAgain,
  onGoHome,
}) => {
  const isTimedMode = gameMode !== 'classic';
  const matchDurationMs = gameMode === 'timed_3' ? 180000 : gameMode === 'timed_5' ? 300000 : 0;

  const [seats] = useState<PlayerSeatInfo[]>(() =>
    buildSeats(playerName, playerCount, opponentMode, invitedFriends, hostPlayerId)
  );
  const [gameState, setGameState] = useState<LudoState>(() =>
    createInitialGame(playerCount, isTimedMode)
  );
  const [visualPieces, setVisualPieces] = useState<number[][]>(() =>
    createInitialGame(playerCount, isTimedMode).pieces
  );
  const [diceDisplay, setDiceDisplay] = useState<number | null>(null);
  const [rollCount, setRollCount] = useState(0);
  const [diceRolling, setDiceRolling] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const [hoppingPieceKey, setHoppingPieceKey] = useState<string | null>(null);
  const [hopPulseTick, setHopPulseTick] = useState(0);
  const [captureEvents, setCaptureEvents] = useState<CaptureEvent[]>([]);
  const [goalEvents, setGoalEvents] = useState<GoalEvent[]>([]);
  const [goalConfettiKey, setGoalConfettiKey] = useState(0);
  const [victoryConfettiKey, setVictoryConfettiKey] = useState(0);
  const [autoBotSeats, setAutoBotSeats] = useState<boolean[]>(() => Array(playerCount).fill(false));
  const [kills, setKills] = useState<number[]>(() => Array(playerCount).fill(0));
  const [timeLeftMs, setTimeLeftMs] = useState(APP_CFG.turnMs);
  const [matchTimeLeftMs, setMatchTimeLeftMs] = useState(matchDurationMs);
  const [muted, setMuted] = useState(() => sound.isMuted());
  const [musicMuted, setMusicMuted] = useState(() => sound.isMusicMuted());
  const [showMobileLog, setShowMobileLog] = useState(false);
  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);

  // Chat & Emote Bubble states
  const [chatOpen, setChatOpen] = useState(false);
  const [chatTab, setChatTab] = useState<'chat' | 'emotes'>('chat');
  const [unreadCount, setUnreadCount] = useState(0);
  const [previewMsg, setPreviewMsg] = useState<ChatMessage | null>(null);
  const [seatEmotes, setSeatEmotes] = useState<Record<number, { id: string; text: string }>>({});

  const [logs, setLogs] = useState<GameLogEntry[]>([
    {
      id: 'init',
      text: isTimedMode
        ? `Modo Matar (${gameMode === 'timed_3' ? '3m' : '5m'}): 4 fichas fuera y salen con cualquier número.`
        : `Mesa de ${playerCount} jugadores lista. 🎲`,
    },
  ]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(() => {
    const bots = buildSeats(playerName, playerCount, opponentMode, invitedFriends, hostPlayerId).filter(
      (s) => s.isBot
    );
    if (bots.length === 0) return [];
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
  const killsRef = useRef<number[]>(Array(playerCount).fill(0));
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

  useEffect(() => {
    mountedRef.current = true;
    sound.startRandomMusic(isTimedMode);
    return () => {
      mountedRef.current = false;
      sound.stopMusic();
      if (previewTimerRef.current) window.clearTimeout(previewTimerRef.current);
    };
  }, [isTimedMode]);

  useEffect(() => {
    if (chatOpen) {
      setUnreadCount(0);
      setPreviewMsg(null);
    }
  }, [chatOpen]);

  const showFloatingSeatEmote = useCallback((seatIdx: number, text: string) => {
    const id = `em-${Date.now()}-${Math.random()}`;
    setSeatEmotes((prev) => ({ ...prev, [seatIdx]: { id, text } }));
    window.setTimeout(() => {
      if (!mountedRef.current) return;
      setSeatEmotes((prev) => {
        if (prev[seatIdx]?.id !== id) return prev;
        const next = { ...prev };
        delete next[seatIdx];
        return next;
      });
    }, 2400);
  }, []);

  const appendLog = useCallback((text: string, tone: GameLogEntry['tone'] = 'normal') => {
    setLogs((prev) => [{ id: `${Date.now()}-${Math.random()}`, text, tone }, ...prev].slice(0, 30));
  }, []);

  const pushBotChat = useCallback(
    (botSeat: PlayerSeatInfo | undefined, text: string, force = false) => {
      if (!botSeat || !botSeat.isBot) return;
      const now = Date.now();
      if (!force && now - lastBotChatRef.current < 3600) return;
      lastBotChatRef.current = now;
      const big = isPureEmoji(text);
      const msg: ChatMessage = {
        id: `bot-${now}-${Math.random()}`,
        senderName: botSeat.name,
        senderColor: botSeat.colorIndex,
        isMe: false,
        text,
        isBigEmoji: big,
        timestamp: now,
      };
      setChatMessages((prev) => [...prev.slice(-40), msg]);
      if (big) {
        sound.playEmote(text);
        showFloatingSeatEmote(botSeat.seatIndex, text);
      } else {
        sound.playChatPop();
      }

      if (!chatOpenRef.current) {
        setUnreadCount((c) => Math.min(99, c + 1));
        setPreviewMsg(msg);
        if (previewTimerRef.current) window.clearTimeout(previewTimerRef.current);
        previewTimerRef.current = window.setTimeout(() => setPreviewMsg(null), 3000);
      }
    },
    [showFloatingSeatEmote]
  );

  const finalizeMatch = useCallback(
    (winnerSeatIdx: number, reason: string, quitting = false) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      sound.stopMusic();
      const winnerSeat = seats[winnerSeatIdx];
      const won = winnerSeatIdx === 0;
      onFinishGame(won, winnerSeat.name, reason, quitting);

      const cashStake = betKind === 'cash' ? stakeAmount : 0;
      const pot = cashStake * playerCount;
      const fee = Math.floor((pot * houseFeePct) / 100);
      const netPrize = pot - fee;
      const coinPrize = betKind === 'coins' ? stakeAmount * playerCount : 0;
      const bonusCoins = calculateCoinReward(won, playerCount, cashStake, quitting);
      const coinsEarned = (won ? coinPrize : 0) + bonusCoins;

      if (won) {
        sound.playWin();
        setVictoryConfettiKey((k) => k + 1);
      }

      const title = won
        ? '¡Ganaste!'
        : quitting
          ? 'Saliste de la mesa'
          : `Ganó ${winnerSeat.name}`;

      let body = reason;
      if (betKind === 'cash') {
        body = won
          ? `Premio: +${formatCreditsLabel(netPrize)}\n${reason}`
          : `Perdiste ${formatCreditsLabel(stakeAmount)}\n${reason}`;
      } else if (betKind === 'coins') {
        body = won
          ? `Premio: 🪙 ${coinPrize} monedas\n${reason}`
          : `Perdiste 🪙 ${stakeAmount} monedas\n${reason}`;
      }

      setResultModal({ won, title, body, coinsEarned });
    },
    [seats, onFinishGame, betKind, stakeAmount, playerCount, houseFeePct]
  );

  const executeMove = useCallback(
    async (pieceId: number) => {
      if (finishedRef.current || animatingRef.current) return;
      const current = stateRef.current;
      if (current.phase !== 'move') return;

      const seatIdx = current.turn;
      const seat = seats[seatIdx];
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

      for (let i = 0; i < steps.length; i++) {
        if (!mountedRef.current || finishedRef.current) return;
        const stepPos = steps[i];
        setHoppingPieceKey(pieceKey);
        setHopPulseTick((t) => t + 1);
        setVisualPieces((prev) => {
          const next = prev.map((row) => [...row]);
          next[seatIdx][pieceId] = stepPos;
          return next;
        });
        sound.playHop(i);
        await new Promise((r) => setTimeout(r, 140));
      }

      if (!mountedRef.current || finishedRef.current) return;
      setHoppingPieceKey(null);

      const res = applyMove(current, pieceId);
      setGameState(res.nextState);
      stateRef.current = res.nextState;
      setVisualPieces(res.nextState.pieces.map((row) => [...row]));

      if (res.capturedTargets.length > 0) {
        const humanWasKilled = res.capturedTargets.some((c) => c.seat === 0);
        if (humanWasKilled) {
          sound.playDeath();
        } else {
          sound.playCapture();
        }
        killsRef.current[seatIdx] = (killsRef.current[seatIdx] || 0) + res.capturedTargets.length;
        setKills([...killsRef.current]);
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
          appendLog(`💀 ${seat.name} eliminó a ${victimSeat.name}`, 'capture');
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

      if (res.reachedGoal) {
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
        appendLog(`🎉 ¡${seat.name} metió una ficha a la meta! (${finishedCount}/4)`, 'goal');
        setTimeout(() => {
          if (mountedRef.current) {
            setGoalEvents((prev) => prev.filter((x) => x.id !== gId));
          }
        }, 1500);

        if (seat.isBot && finishedCount < 4) {
          pushBotChat(seat, pickRandom(BOT_CHAT_REACTIONS.reachedGoal));
        }
      }

      if (res.bonusTurn && res.nextState.phase !== 'finished') {
        if (res.capturedTargets.length > 0 || res.reachedGoal) {
          appendLog(`✨ ${seat.name} gana tiro extra.`, 'normal');
        }
      }

      setIsAnimating(false);
      animatingRef.current = false;
      deadlineRef.current = Date.now() + APP_CFG.turnMs;
      setTimeLeftMs(APP_CFG.turnMs);

      if (res.nextState.phase === 'finished' && res.nextState.winner !== null) {
        const w = res.nextState.winner;
        setTimeout(() => {
          if (mountedRef.current) finalizeMatch(w, 'Completó las 4 fichas en la meta');
        }, 650);
      }
    },
    [seats, appendLog, pushBotChat, finalizeMatch]
  );

  const executeRoll = useCallback(async () => {
    if (finishedRef.current || animatingRef.current) return;
    const current = stateRef.current;
    if (current.phase !== 'roll') return;

    const seatIdx = current.turn;
    const seat = seats[seatIdx];
    const rolled = rollDieValue();

    sound.unlockAudio();
    setDiceRolling(true);
    animatingRef.current = true;
    setDiceDisplay(rolled);
    setRollCount((c) => c + 1);
    sound.playDiceRoll();

    await new Promise((r) => setTimeout(r, 660));
    if (!mountedRef.current || finishedRef.current) return;

    const next = applyRoll(current, rolled);
    setDiceRolling(false);
    animatingRef.current = false;
    setGameState(next);
    stateRef.current = next;

    if (next.passed) {
      if (rolled === 6 && current.consecutiveSixes >= 2) {
        appendLog(`⚠️ ${seat.name} sacó tres 6 seguidos y pierde el turno.`, 'warn');
      } else {
        appendLog(`${seat.name} sacó ${rolled}: sin jugada, pasa el turno.`);
      }
    } else {
      appendLog(`${seat.name} sacó ${rolled}.`);
      if (rolled === 6 && seat.isBot && Math.random() < 0.45) {
        pushBotChat(seat, pickRandom(BOT_CHAT_REACTIONS.rolledSix));
      }
    }

    deadlineRef.current = Date.now() + APP_CFG.turnMs;
    setTimeLeftMs(APP_CFG.turnMs);
  }, [seats, appendLog, pushBotChat]);

  const activateAutoBot = useCallback(
    (seatIdx: number, reasonText: string) => {
      if (autoBotSeatsRef.current[seatIdx]) return;
      const next = [...autoBotSeatsRef.current];
      next[seatIdx] = true;
      autoBotSeatsRef.current = next;
      setAutoBotSeats(next);
      appendLog(`🤖 ${seats[seatIdx].name}: ${reasonText}. Bot automático activado.`, 'warn');
    },
    [seats, appendLog]
  );

  const reclaimControl = useCallback(
    (seatIdx: number) => {
      if (!autoBotSeatsRef.current[seatIdx]) return;
      const next = [...autoBotSeatsRef.current];
      next[seatIdx] = false;
      autoBotSeatsRef.current = next;
      setAutoBotSeats(next);
      deadlineRef.current = Date.now() + APP_CFG.turnMs;
      setTimeLeftMs(APP_CFG.turnMs);
      appendLog(`👋 ${seats[seatIdx].name} retomó el control.`, 'normal');
    },
    [seats, appendLog]
  );

  useEffect(() => {
    const onOffline = () => {
      if (offlineSinceRef.current === null) {
        offlineSinceRef.current = Date.now();
        appendLog('📡 Sin conexión… Bot automático tras 30s.', 'warn');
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
  }, [appendLog]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      if (finishedRef.current) return;

      if (isTimedMode) {
        const matchLeft = Math.max(0, matchDeadlineRef.current - Date.now());
        setMatchTimeLeftMs(matchLeft);
        if (matchLeft > 0) {
          const secs = Math.ceil(matchLeft / 1000);
          if (secs <= 10 && secs !== lastCountdownSecRef.current) {
            lastCountdownSecRef.current = secs;
            sound.playCountdownTick();
          }
        }
        if (matchLeft <= 0) {
          const { winnerSeat, reason } = determineTimedWinner(stateRef.current, killsRef.current);
          finalizeMatch(winnerSeat, reason);
          return;
        }
      }

      if (
        offlineSinceRef.current !== null &&
        Date.now() - offlineSinceRef.current >= APP_CFG.turnMs &&
        !autoBotSeatsRef.current[0]
      ) {
        activateAutoBot(0, 'desconexión >30s');
      }

      if (animatingRef.current) return;
      const cur = stateRef.current;
      const activeSeat = seats[cur.turn];
      if (!activeSeat || activeSeat.isBot || autoBotSeatsRef.current[cur.turn] || cur.phase === 'finished') {
        setTimeLeftMs(APP_CFG.turnMs);
        return;
      }

      const left = Math.max(0, deadlineRef.current - Date.now());
      setTimeLeftMs(left);

      if (left <= 0) {
        activateAutoBot(cur.turn, 'sin actividad >30s');
        deadlineRef.current = Date.now() + APP_CFG.turnMs;
      }
    }, 200);

    return () => window.clearInterval(interval);
  }, [seats, isTimedMode, activateAutoBot, finalizeMatch]);

  // Auto-move when a human player only has ONE legal piece that can move
  useEffect(() => {
    if (finishedRef.current || isAnimating || diceRolling) return;
    if (gameState.phase !== 'move') return;
    const activeSeat = seats[gameState.turn];
    if (!activeSeat || activeSeat.isBot || autoBotSeats[activeSeat.seatIndex]) return;

    const ids = legalMoves(gameState);
    if (ids.length === 1) {
      const timer = window.setTimeout(() => {
        if (!mountedRef.current || finishedRef.current || animatingRef.current) return;
        if (stateRef.current.phase === 'move') {
          executeMove(ids[0]);
        }
      }, 240);
      return () => window.clearTimeout(timer);
    }
  }, [gameState, isAnimating, diceRolling, seats, autoBotSeats, executeMove]);

  // Bot & Auto-Bot turn execution
  useEffect(() => {
    if (finishedRef.current || isAnimating || diceRolling) return;
    if (gameState.phase === 'finished') return;
    const activeSeat = seats[gameState.turn];
    if (!activeSeat || (!activeSeat.isBot && !autoBotSeats[activeSeat.seatIndex])) return;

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
  }, [gameState, isAnimating, diceRolling, seats, autoBotSeats, isTimedMode, executeRoll, executeMove]);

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
  }, [seats, executeRoll]);

  const handleSendChat = (text: string, isBigEmoji = false) => {
    const now = Date.now();
    const big = isBigEmoji || isPureEmoji(text);
    setChatMessages((prev) => [
      ...prev.slice(-40),
      {
        id: `me-${now}`,
        senderName: playerName,
        senderColor: seats[0].colorIndex,
        isMe: true,
        text,
        isBigEmoji: big,
        timestamp: now,
      },
    ]);
    sound.unlockAudio();
    if (big) {
      sound.playEmote(text);
      showFloatingSeatEmote(0, text);
    } else {
      sound.playChatPop();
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

  const hasStake = betKind !== 'free' && stakeAmount > 0;

  const confirmLeaveAction = () => {
    setShowLeaveConfirm(false);
    if (hasStake) {
      finalizeMatch(1, 'Abandonaste la mesa', true);
    } else {
      finishedRef.current = true;
      onGoHome();
    }
  };

  const currentSeat = seats[gameState.turn];
  const isSeatBot = currentSeat && (currentSeat.isBot || autoBotSeats[currentSeat.seatIndex]);
  const isHumanTurn = currentSeat && !isSeatBot && gameState.phase !== 'finished';
  const canRoll = isHumanTurn && gameState.phase === 'roll' && !isAnimating && !diceRolling;
  const canMove = isHumanTurn && gameState.phase === 'move' && !isAnimating && !diceRolling;
  const activeAutoBotSeatIdx = autoBotSeats.findIndex(Boolean);
  const timerPct = Math.min(100, Math.max(0, (timeLeftMs / APP_CFG.turnMs) * 100));
  const secondsLeft = Math.ceil(timeLeftMs / 1000);
  const isLowTime = isHumanTurn && timerPct < 30;

  const ringCircumference = 100.53;
  const ringOffset = ringCircumference * (1 - (isHumanTurn ? timerPct / 100 : 1));

  const coinPrize = betKind === 'coins' ? stakeAmount * playerCount : 0;

  const matchSecsTotal = Math.ceil(matchTimeLeftMs / 1000);
  const matchMM = String(Math.floor(matchSecsTotal / 60)).padStart(2, '0');
  const matchSS = String(matchSecsTotal % 60).padStart(2, '0');
  const isLowMatchTime = isTimedMode && matchSecsTotal <= 20;

  return (
    <div className="fixed inset-0 z-40 flex h-[100dvh] flex-col overflow-hidden bg-[radial-gradient(900px_500px_at_15%_-10%,#15714a_0%,transparent_60%),radial-gradient(800px_450px_at_100%_0%,#7a0f1f_0%,transparent_55%),linear-gradient(180deg,#06301f,#02150d_90%)] px-2.5 pb-2 pt-3.5 lg:block lg:h-auto lg:min-h-screen lg:overflow-y-auto lg:px-5 lg:pb-12 lg:pt-6">
      {/* Victory Confetti */}
      <ConfettiCanvas triggerKey={victoryConfettiKey} mode="victory" />

      <div className="mx-auto flex h-full w-full max-w-[1140px] flex-col justify-center gap-2 lg:block">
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
            {betKind === 'cash' ? (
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
            {/* Mobile Emote Launcher */}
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
              className={`flex h-8 w-8 items-center justify-center rounded-full border transition-transform active:scale-90 lg:hidden cursor-pointer ${
                chatOpen && chatTab === 'emotes'
                  ? 'border-[#ffd166] bg-[#ffd166] text-[#3a2600]'
                  : 'border-[#ffd166]/60 bg-[#0b3b27] text-white'
              }`}
            >
              <Smile className="h-4 w-4" />
            </button>

            {/* Mobile Messenger Chat Bubble Launcher */}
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
              onClick={() => setShowMobileLog(true)}
              aria-label="Historial"
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white lg:hidden cursor-pointer"
            >
              <History className="h-4 w-4 text-[#ffd166]" />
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

        {/* Main Responsive Layout */}
        <div className="flex flex-col gap-2 lg:mt-3 lg:grid lg:grid-cols-[minmax(0,1.22fr)_minmax(0,0.88fr)] lg:items-start lg:gap-5">
          {/* Players + Board */}
          <div className="flex flex-col gap-2">
            {/* Compact Player Strip with Live Floating Big Emotes */}
            <div
              className={`relative z-30 grid shrink-0 gap-1.5 sm:gap-2 ${
                playerCount === 2
                  ? 'grid-cols-2'
                  : playerCount === 3
                    ? 'grid-cols-3'
                    : 'grid-cols-4'
              }`}
            >
              {seats.map((seat) => {
                const isActive = gameState.turn === seat.seatIndex && gameState.phase !== 'finished';
                const finishPos = getArenaConfig(gameState).finishPos;
                const finishedCount = gameState.pieces[seat.seatIndex].filter(
                  (p) => p === finishPos
                ).length;
                const liveEmote = seatEmotes[seat.seatIndex];
                return (
                  <div
                    key={seat.seatIndex}
                    className={`relative flex items-center rounded-xl border px-2 py-1 transition-all sm:py-1.5 ${
                      isActive
                        ? 'border-[#ffd166] bg-[#0f4a2f] shadow-[0_0_14px_rgba(255,209,102,0.28)]'
                        : 'border-white/10 bg-[#072b1c]/85'
                    }`}
                  >
                    <div
                      className={`flex w-full min-w-0 items-center gap-1.5 sm:gap-2 ${
                        isActive ? 'opacity-100' : 'opacity-65'
                      }`}
                    >
                      <span
                        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs shadow-inner ring-2 ring-white/80 sm:h-7 sm:w-7 sm:text-sm"
                        style={{ background: COL_HEX[seat.colorIndex] }}
                      >
                        {seat.avatar}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1 truncate text-[10.5px] font-bold text-white leading-tight sm:text-xs">
                          <span className="truncate">{seat.name}</span>
                          {autoBotSeats[seat.seatIndex] && (
                            <span className="shrink-0 rounded bg-[#ffd166] px-1 text-[8px] font-black text-[#2a1b00]">
                              AUTO
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 text-[10px] font-bold text-[#ffd166] tabular-nums leading-tight">
                          {isTimedMode ? (
                            <span className="inline-flex items-center gap-0.5 text-[#ff9aa2]">
                              <Skull className="h-2.5 w-2.5" />
                              {kills[seat.seatIndex] || 0}
                            </span>
                          ) : null}
                          <span>{finishedCount}/4 ★</span>
                        </div>
                      </div>
                    </div>

                    {/* Floating Large Emote Popover (always above board) */}
                    <AnimatePresence>
                      {liveEmote && (
                        <motion.div
                          key={liveEmote.id}
                          initial={{ opacity: 0, scale: 0.4, y: 6 }}
                          animate={{ opacity: 1, scale: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.7, y: -8 }}
                          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                          className="pointer-events-none absolute -bottom-11 left-1/2 z-50 -translate-x-1/2 rounded-2xl border-2 border-[#ffd166] bg-[#06281a]/95 px-2.5 py-1 text-4xl leading-none shadow-2xl"
                        >
                          {liveEmote.text}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>

            {/* Responsive Square Board: Tightly sized so mobile has zero scroll & zero dead gaps */}
            <div className="relative z-10 mx-auto w-full max-w-[min(calc(100vw-20px),calc(100dvh-202px))] lg:max-w-[575px]">
              <LudoBoard
                state={{ ...gameState, pieces: visualPieces }}
                canInteract={canMove}
                hoppingPieceKey={hoppingPieceKey}
                hopPulseTick={hopPulseTick}
                captureEvents={captureEvents}
                goalEvents={goalEvents}
                goalConfettiKey={goalConfettiKey}
                boardTheme={boardTheme}
                pieceStyle={pieceStyle}
                onSelectPiece={(id) => executeMove(id)}
              />
            </div>
          </div>

          {/* Right/Bottom Compact Turn + Hourglass Chronometer + Pressable 3D Dice Dock */}
          <div className="shrink-0 space-y-3">
            <div className="rounded-[18px] border border-[#ffd166]/45 bg-gradient-to-r from-[#0a3823]/95 via-[#0b3c26]/95 to-[#2b0b12]/95 px-3 py-2 shadow-xl backdrop-blur-md sm:p-4">
              <div className="flex items-center justify-between gap-2.5">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#ffd166] sm:text-xs">
                    <span
                      className="inline-block h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-white"
                      style={{ background: COL_HEX[currentSeat.colorIndex] }}
                    />
                    <span className="truncate">
                      {currentSeat.name} · {COLOR_NAMES[currentSeat.colorIndex]}
                    </span>
                  </div>
                  <div className="mt-0.5 truncate font-display text-base font-bold text-white leading-tight sm:text-xl">
                    {isHumanTurn
                      ? gameState.phase === 'roll'
                        ? opponentMode === 'local'
                          ? `Turno: ${currentSeat.name}`
                          : 'Tira el dado'
                        : 'Mueve una ficha'
                      : autoBotSeats[currentSeat.seatIndex]
                        ? `🤖 Bot: ${currentSeat.name}`
                        : `Turno: ${currentSeat.name}`}
                  </div>
                  <div className="mt-0.5 truncate text-[11px] text-[#bfe0cd] sm:text-xs">
                    {diceRolling
                      ? 'Girando…'
                      : isAnimating
                        ? 'Moviendo…'
                        : isHumanTurn
                          ? gameState.phase === 'roll'
                            ? 'Toca el dado 3D'
                            : `Sacaste ${gameState.dice} · elige ficha`
                          : autoBotSeats[currentSeat.seatIndex]
                            ? 'Bot automático activo…'
                            : 'Esperando…'}
                  </div>
                </div>

                {/* Compact Hourglass Chronometer + 3D Dice */}
                <div className="flex shrink-0 items-center gap-2">
                  <div
                    className={`flex flex-col items-center justify-center rounded-xl border px-1.5 py-1 ${
                      isLowTime
                        ? 'border-[#ff6b6b]/60 bg-[#5c121b]/70'
                        : 'border-white/15 bg-black/30'
                    }`}
                    title="Tiempo restante para mover"
                  >
                    <div className="relative flex h-8 w-8 items-center justify-center sm:h-9 sm:w-9">
                      <svg className="h-full w-full -rotate-90" viewBox="0 0 40 40">
                        <circle
                          cx="20"
                          cy="20"
                          r="16"
                          fill="none"
                          stroke="rgba(255,255,255,0.14)"
                          strokeWidth="3.5"
                        />
                        <circle
                          cx="20"
                          cy="20"
                          r="16"
                          fill="none"
                          stroke={isLowTime ? '#ff6b6b' : isHumanTurn ? '#5ee69a' : '#ffd166'}
                          strokeWidth="3.5"
                          strokeLinecap="round"
                          strokeDasharray={ringCircumference}
                          strokeDashoffset={ringOffset}
                          className="transition-all duration-200"
                        />
                      </svg>
                      <Hourglass
                        className={`absolute h-3.5 w-3.5 ${
                          isHumanTurn ? 'hourglass-tick' : ''
                        } ${isLowTime ? 'text-[#ff8a8a]' : 'text-[#ffd166]'}`}
                      />
                    </div>
                    <span
                      className={`mt-0.5 text-[10px] font-extrabold tabular-nums leading-none ${
                        isLowTime ? 'text-[#ff8a8a]' : 'text-[#e8f8ef]'
                      }`}
                    >
                      {isHumanTurn ? `${secondsLeft}s` : 'IA'}
                    </span>
                  </div>

                  <Dice3D
                    value={diceDisplay}
                    rollCount={rollCount}
                    rolling={diceRolling}
                    canRoll={canRoll}
                    diceStyle={diceStyle}
                    accentColor={COL_HEX[currentSeat.colorIndex]}
                    onRoll={executeRoll}
                  />
                </div>
              </div>

              {activeAutoBotSeatIdx >= 0 && (
                <div className="mt-2 flex items-center justify-between gap-2 rounded-xl border border-[#ffd166]/45 bg-[#ffd166]/15 px-2.5 py-1.5 text-xs">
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

            {/* Desktop Event Log */}
            <div className="hidden rounded-[20px] border border-white/15 bg-white/[0.08] p-4 shadow-xl backdrop-blur-md lg:block">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-white">🎄 Crónica de la mesa</h3>
                <span className="text-xs text-[#bfe0cd]">Casillas ★ seguras</span>
              </div>
              <div className="mt-2.5 max-h-[250px] space-y-1.5 overflow-y-auto pr-1 text-sm">
                {logs.map((item) => (
                  <div
                    key={item.id}
                    className={`rounded-lg px-2.5 py-1.5 ${
                      item.tone === 'capture'
                        ? 'bg-[#c8102e]/25 text-[#ffd5da] font-semibold'
                        : item.tone === 'goal'
                          ? 'bg-[#ffd166]/20 text-[#ffe8a3] font-semibold'
                          : item.tone === 'warn'
                            ? 'bg-amber-500/20 text-amber-200'
                            : 'bg-black/20 text-[#d8f3e3]'
                    }`}
                  >
                    {item.text}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Messenger-style Chat & Big Emotes Popover + Desktop Bubble */}
      <ChatBubble
        messages={chatMessages}
        seats={seats}
        isOpen={chatOpen}
        activeTab={chatTab}
        unreadCount={unreadCount}
        previewMsg={previewMsg}
        onSetOpen={setChatOpen}
        onSetTab={setChatTab}
        onSendMessage={handleSendChat}
      />

      {/* Mobile Log Drawer Modal */}
      {showMobileLog && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-3 backdrop-blur-sm lg:hidden">
          <div className="w-full max-w-[440px] rounded-[22px] border border-[#ffd166]/50 bg-[#072b1c] p-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
              <h3 className="text-base font-bold text-white">🎄 Crónica de la mesa</h3>
              <button
                type="button"
                onClick={() => setShowMobileLog(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-3 max-h-[45vh] space-y-1.5 overflow-y-auto text-xs">
              {logs.map((item) => (
                <div
                  key={item.id}
                  className={`rounded-lg px-2.5 py-1.5 ${
                    item.tone === 'capture'
                      ? 'bg-[#c8102e]/25 text-[#ffd5da] font-semibold'
                      : item.tone === 'goal'
                        ? 'bg-[#ffd166]/20 text-[#ffe8a3] font-semibold'
                        : item.tone === 'warn'
                          ? 'bg-amber-500/20 text-amber-200'
                          : 'bg-black/20 text-[#d8f3e3]'
                  }`}
                >
                  {item.text}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Leave Confirmation Modal */}
      {showLeaveConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
          <div className="w-full max-w-[380px] rounded-[24px] border-2 border-[#ffd166] bg-gradient-to-b from-[#14603c] to-[#0a3a25] p-6 text-center shadow-2xl">
            <div className="text-4xl">{hasStake ? '⚠️' : '🎲'}</div>
            <h2 className="mt-2 text-xl font-bold text-white">¿Salir de la mesa?</h2>
            <p className="mt-2 text-sm text-[#e4f7ea]">
              {betKind === 'cash'
                ? `Perderás tu apuesta de ${formatCreditsLabel(stakeAmount)}.`
                : betKind === 'coins'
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
          <div className="w-full max-w-[420px] rounded-[24px] border-2 border-[#ffd166] bg-gradient-to-b from-[#14603c] to-[#0a3a25] p-6 text-center shadow-2xl">
            <div className="text-5xl">{resultModal.won ? '🏆' : '🎲'}</div>
            <h2 className="mt-2 text-2xl font-bold text-white">{resultModal.title}</h2>
            <p className="mt-2 whitespace-pre-line text-sm text-[#e4f7ea]">
              {resultModal.body}
            </p>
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
