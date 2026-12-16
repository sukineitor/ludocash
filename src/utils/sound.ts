import type { MusicTrackId } from '../types';

export type { MusicTrackId };

const MUTE_KEY = 'ludoNavidad.muted.v1';
const MUSIC_MUTE_KEY = 'ludoNavidad.musicMuted.v1';
const MUSIC_VOLUME_KEY = 'ludoNavidad.musicVolume.v1';
const DEFAULT_MUSIC_VOLUME = 0.28;

const BGM_PLAYLIST: readonly { src: string; title: string }[] = [
  { src: '/assets/aistudio/Level_Up__f6a58b2f.mp3', title: 'Level Up!' },
  { src: '/assets/aistudio/Pixel_Power_Up_e30a3600.mp3', title: 'Pixel Power Up' },
  { src: '/assets/aistudio/Midnight_Spin__1__a325cbb6.mp3', title: 'Midnight Spin II' },
  { src: '/assets/aistudio/Midnight_Spin_fc3f17ce.mp3', title: 'Midnight Spin' },
];

type MatchSuspenseId =
  | 'suspense_tactico'
  | 'suspense_sombra'
  | 'suspense_pulso'
  | 'suspense_duelo';

type AnyTrackId = MusicTrackId | MatchSuspenseId;

interface TrackDef {
  tempoMs: number;
  leadType: OscillatorType;
  bassType: OscillatorType;
  leadGain: number;
  bassGain: number;
  padGain?: number;
  percussion?: boolean;
  softTick?: boolean;
  melody: number[]; // Hz, 0 = rest
  bass: number[]; // Hz, 0 = rest
}

const MATCH_SUSPENSE_POOL: MatchSuspenseId[] = [
  'suspense_tactico',
  'suspense_sombra',
  'suspense_pulso',
  'suspense_duelo',
];

const SURVIVAL_SUSPENSE_POOL: AnyTrackId[] = [
  'suspense_sombra',
  'suspense_pulso',
  'suspense_tactico',
  'suspense_duelo',
  'noche_terror',
];

const MUSIC_TRACKS: Record<AnyTrackId, TrackDef> = {
  // Jingle Bells festive uplifting melody for Menu / Lobby
  christmas_menu: {
    tempoMs: 215,
    leadType: 'triangle',
    bassType: 'sine',
    leadGain: 0.125,
    bassGain: 0.095,
    padGain: 0.032,
    melody: [
      659.25, 659.25, 659.25, 0,
      659.25, 659.25, 659.25, 0,
      659.25, 783.99, 523.25, 587.33,
      659.25, 0, 0, 0,
      698.46, 698.46, 698.46, 698.46,
      698.46, 659.25, 659.25, 659.25,
      659.25, 587.33, 587.33, 659.25,
      587.33, 0, 783.99, 0,
    ],
    bass: [
      130.81, 0, 196.0, 0,
      130.81, 0, 196.0, 0,
      130.81, 0, 164.81, 0,
      196.0, 0, 130.81, 0,
      174.61, 0, 220.0, 0,
      130.81, 0, 196.0, 0,
      146.83, 0, 196.0, 0,
      196.0, 0, 146.83, 0,
    ],
  },
  // Deck the Halls / inspiring holiday shop groove
  christmas_shop: {
    tempoMs: 205,
    leadType: 'sine',
    bassType: 'triangle',
    leadGain: 0.13,
    bassGain: 0.09,
    padGain: 0.03,
    melody: [
      783.99, 0, 698.46, 659.25,
      587.33, 523.25, 587.33, 659.25,
      523.25, 587.33, 659.25, 698.46,
      659.25, 0, 587.33, 0,
      523.25, 587.33, 659.25, 523.25,
      659.25, 698.46, 783.99, 659.25,
      880.0, 783.99, 698.46, 659.25,
      587.33, 0, 523.25, 0,
    ],
    bass: [
      130.81, 0, 196.0, 0,
      146.83, 0, 196.0, 0,
      130.81, 0, 174.61, 0,
      196.0, 0, 146.83, 0,
      130.81, 0, 164.81, 0,
      174.61, 0, 196.0, 0,
      220.0, 0, 174.61, 0,
      196.0, 0, 130.81, 0,
    ],
  },
  // Gentle In-Match Suspense #1: Tensión Táctica (A-minor arpeggio & deep pulse)
  suspense_tactico: {
    tempoMs: 255,
    leadType: 'sine',
    bassType: 'triangle',
    leadGain: 0.105,
    bassGain: 0.095,
    padGain: 0.035,
    softTick: true,
    melody: [
      440.0, 0, 523.25, 659.25, 523.25, 0, 493.88, 0,
      440.0, 0, 523.25, 587.33, 523.25, 0, 392.0, 0,
      349.23, 0, 440.0, 523.25, 440.0, 0, 392.0, 0,
      329.63, 0, 440.0, 493.88, 440.0, 0, 0, 0,
    ],
    bass: [
      110.0, 0, 0, 110.0, 164.81, 0, 110.0, 0,
      110.0, 0, 0, 110.0, 146.83, 0, 130.81, 0,
      87.31, 0, 0, 87.31, 130.81, 0, 98.0, 0,
      82.41, 0, 123.47, 0, 110.0, 0, 0, 0,
    ],
  },
  // Gentle In-Match Suspense #2: Sombra de Arena (D-Dorian mysterious intrigue)
  suspense_sombra: {
    tempoMs: 265,
    leadType: 'triangle',
    bassType: 'sine',
    leadGain: 0.1,
    bassGain: 0.1,
    padGain: 0.032,
    softTick: true,
    melody: [
      293.66, 349.23, 440.0, 0, 523.25, 493.88, 440.0, 0,
      349.23, 392.0, 440.0, 0, 329.63, 293.66, 0, 0,
      293.66, 349.23, 440.0, 523.25, 587.33, 523.25, 493.88, 0,
      440.0, 392.0, 349.23, 329.63, 293.66, 0, 0, 0,
    ],
    bass: [
      73.42, 0, 110.0, 0, 73.42, 0, 110.0, 0,
      87.31, 0, 130.81, 0, 82.41, 0, 73.42, 0,
      73.42, 0, 110.0, 0, 98.0, 0, 123.47, 0,
      110.0, 0, 82.41, 0, 73.42, 0, 0, 0,
    ],
  },
  // Gentle In-Match Suspense #3: Pulso de Reloj (E-minor strategic ticking)
  suspense_pulso: {
    tempoMs: 235,
    leadType: 'sine',
    bassType: 'triangle',
    leadGain: 0.105,
    bassGain: 0.09,
    padGain: 0.03,
    softTick: true,
    melody: [
      329.63, 392.0, 493.88, 0, 523.25, 493.88, 392.0, 0,
      329.63, 392.0, 440.0, 0, 493.88, 440.0, 369.99, 0,
      329.63, 392.0, 493.88, 587.33, 659.25, 587.33, 493.88, 0,
      440.0, 392.0, 369.99, 329.63, 329.63, 0, 0, 0,
    ],
    bass: [
      82.41, 0, 82.41, 0, 123.47, 0, 82.41, 0,
      82.41, 0, 110.0, 0, 123.47, 0, 92.5, 0,
      82.41, 0, 123.47, 0, 130.81, 0, 123.47, 0,
      110.0, 0, 92.5, 0, 82.41, 0, 0, 0,
    ],
  },
  // Gentle In-Match Suspense #4: Duelo Dorado (C-minor dramatic tension)
  suspense_duelo: {
    tempoMs: 250,
    leadType: 'triangle',
    bassType: 'sine',
    leadGain: 0.105,
    bassGain: 0.095,
    padGain: 0.034,
    softTick: true,
    melody: [
      523.25, 0, 622.25, 587.33, 523.25, 0, 392.0, 0,
      415.3, 0, 523.25, 587.33, 493.88, 0, 392.0, 0,
      523.25, 587.33, 622.25, 0, 698.46, 622.25, 587.33, 0,
      523.25, 493.88, 392.0, 493.88, 523.25, 0, 0, 0,
    ],
    bass: [
      130.81, 0, 0, 130.81, 155.56, 0, 98.0, 0,
      103.83, 0, 0, 103.83, 123.47, 0, 98.0, 0,
      130.81, 0, 155.56, 0, 174.61, 0, 146.83, 0,
      130.81, 0, 98.0, 0, 130.81, 0, 0, 0,
    ],
  },
  battle_arena: {
    tempoMs: 175,
    leadType: 'sawtooth',
    bassType: 'triangle',
    leadGain: 0.1,
    bassGain: 0.105,
    percussion: true,
    melody: [
      440, 0, 523.25, 587.33, 659.25, 0, 587.33, 523.25,
      440, 0, 392, 440, 523.25, 587.33, 523.25, 0,
    ],
    bass: [
      110, 110, 0, 110, 146.83, 0, 130.81, 0,
      110, 110, 98, 0, 130.81, 0, 146.83, 0,
    ],
  },
  gold_casino: {
    tempoMs: 210,
    leadType: 'sine',
    bassType: 'triangle',
    leadGain: 0.115,
    bassGain: 0.095,
    padGain: 0.028,
    melody: [
      523.25, 659.25, 783.99, 0, 659.25, 587.33, 523.25, 0,
      587.33, 698.46, 880, 0, 783.99, 659.25, 587.33, 0,
    ],
    bass: [
      130.81, 0, 196, 0, 130.81, 0, 164.81, 0,
      146.83, 0, 220, 0, 196, 0, 146.83, 0,
    ],
  },
  festive_chimes: {
    tempoMs: 225,
    leadType: 'triangle',
    bassType: 'sine',
    leadGain: 0.12,
    bassGain: 0.09,
    padGain: 0.028,
    melody: [
      659.25, 783.99, 1046.5, 0, 880, 783.99, 659.25, 0,
      587.33, 659.25, 783.99, 0, 659.25, 587.33, 523.25, 0,
    ],
    bass: [
      130.81, 0, 164.81, 0, 196, 0, 164.81, 0,
      146.83, 0, 130.81, 0, 196, 0, 130.81, 0,
    ],
  },
  tropical_bounce: {
    tempoMs: 190,
    leadType: 'sine',
    bassType: 'sine',
    leadGain: 0.12,
    bassGain: 0.095,
    percussion: true,
    melody: [
      392, 493.88, 587.33, 0, 659.25, 587.33, 493.88, 0,
      440, 523.25, 659.25, 0, 587.33, 493.88, 392, 0,
    ],
    bass: [
      98, 0, 146.83, 0, 164.81, 0, 146.83, 0,
      110, 0, 130.81, 0, 146.83, 0, 98, 0,
    ],
  },
  arcade_8bit: {
    tempoMs: 155,
    leadType: 'square',
    bassType: 'triangle',
    leadGain: 0.08,
    bassGain: 0.1,
    percussion: true,
    melody: [
      523.25, 659.25, 783.99, 1046.5, 783.99, 659.25, 523.25, 0,
      587.33, 698.46, 880, 1174.66, 880, 783.99, 659.25, 0,
    ],
    bass: [
      130.81, 0, 196, 0, 130.81, 0, 196, 0,
      146.83, 0, 220, 0, 196, 0, 146.83, 0,
    ],
  },
  estadio_hinchada: {
    tempoMs: 165,
    leadType: 'sawtooth',
    bassType: 'triangle',
    leadGain: 0.095,
    bassGain: 0.11,
    percussion: true,
    melody: [
      523.25, 523.25, 659.25, 0, 783.99, 659.25, 523.25, 0,
      587.33, 587.33, 698.46, 0, 783.99, 880, 783.99, 0,
    ],
    bass: [
      130.81, 130.81, 0, 196, 130.81, 0, 196, 0,
      146.83, 146.83, 0, 220, 196, 0, 130.81, 0,
    ],
  },
  samurai_zen: {
    tempoMs: 235,
    leadType: 'triangle',
    bassType: 'sine',
    leadGain: 0.125,
    bassGain: 0.09,
    padGain: 0.03,
    // Japanese pentatonic Hirajoshi scale feel
    melody: [
      440, 493.88, 523.25, 0, 659.25, 698.46, 659.25, 0,
      523.25, 493.88, 440, 0, 329.63, 440, 493.88, 0,
    ],
    bass: [
      110, 0, 0, 164.81, 110, 0, 0, 174.61,
      130.81, 0, 110, 0, 82.41, 0, 110, 0,
    ],
  },
  galaxia_synth: {
    tempoMs: 180,
    leadType: 'sawtooth',
    bassType: 'sawtooth',
    leadGain: 0.085,
    bassGain: 0.075,
    percussion: true,
    melody: [
      659.25, 0, 783.99, 880, 987.77, 0, 880, 783.99,
      659.25, 587.33, 523.25, 0, 587.33, 659.25, 783.99, 0,
    ],
    bass: [
      130.81, 130.81, 130.81, 0, 146.83, 146.83, 146.83, 0,
      164.81, 164.81, 164.81, 0, 146.83, 130.81, 110, 0,
    ],
  },
  noche_terror: {
    tempoMs: 240,
    leadType: 'triangle',
    bassType: 'sawtooth',
    leadGain: 0.105,
    bassGain: 0.075,
    padGain: 0.028,
    softTick: true,
    melody: [
      440, 466.16, 440, 0, 523.25, 493.88, 440, 0,
      349.23, 392, 440, 0, 329.63, 311.13, 329.63, 0,
    ],
    bass: [
      110, 0, 116.54, 0, 110, 0, 98, 0,
      87.31, 0, 98, 0, 82.41, 0, 73.42, 0,
    ],
  },
  fiesta_latina: {
    tempoMs: 170,
    leadType: 'triangle',
    bassType: 'sine',
    leadGain: 0.13,
    bassGain: 0.105,
    percussion: true,
    melody: [
      523.25, 659.25, 783.99, 659.25, 880, 0, 783.99, 659.25,
      587.33, 698.46, 880, 783.99, 659.25, 587.33, 523.25, 0,
    ],
    bass: [
      130.81, 0, 196, 130.81, 174.61, 0, 196, 0,
      146.83, 0, 196, 146.83, 130.81, 0, 196, 0,
    ],
  },
};

class SoundEngine {
  private ctx: AudioContext | null = null;
  private outNode: AudioNode | null = null;
  private muted: boolean = false;
  private musicMuted: boolean = false;
  private musicVolume: number = DEFAULT_MUSIC_VOLUME;
  private musicTimer: number | null = null;
  private previewStopTimer: number | null = null;
  private currentTrack: AnyTrackId | null = null;
  private previewingTrack: MusicTrackId | null = null;
  private musicStep: number = 0;
  private autoRotateMatch: boolean = false;
  private preferSurvivalSuspense: boolean = false;

  // HTML5 Audio randomized MP3 background soundtrack
  private bgmAudio: HTMLAudioElement | null = null;
  private currentBgmIndex: number = -1;
  private bgmWanted: boolean = false;
  private bgmPendingUnlock: boolean = false;
  private bgmErrorStreak: number = 0;
  private pageSuspended: boolean = false;
  private lifecycleBound: boolean = false;

  constructor() {
    try {
      this.muted = localStorage.getItem(MUTE_KEY) === 'true';
      this.musicMuted = localStorage.getItem(MUSIC_MUTE_KEY) === 'true';
      const savedVol = localStorage.getItem(MUSIC_VOLUME_KEY);
      if (savedVol !== null) {
        const parsed = Number(savedVol);
        if (Number.isFinite(parsed)) {
          this.musicVolume = Math.max(0, Math.min(1, parsed));
        }
      }
    } catch {
      this.muted = false;
      this.musicMuted = false;
      this.musicVolume = DEFAULT_MUSIC_VOLUME;
    }
    this.bindLifecycleEvents();
  }

  private bindLifecycleEvents(): void {
    if (this.lifecycleBound || typeof window === 'undefined' || typeof document === 'undefined') {
      return;
    }
    this.lifecycleBound = true;
    this.pageSuspended = document.hidden;

    const handleVisibility = () => {
      if (document.hidden) {
        this.suspendForBackground();
      } else {
        this.resumeFromBackground();
      }
    };

    const handleSuspend = () => {
      this.suspendForBackground();
    };

    const handleResume = () => {
      if (!document.hidden) {
        this.resumeFromBackground();
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', handleSuspend);
    window.addEventListener('beforeunload', handleSuspend);
    window.addEventListener('blur', handleSuspend);
    document.addEventListener('freeze', handleSuspend);
    window.addEventListener('pageshow', handleResume);
    window.addEventListener('focus', handleResume);
  }

  private suspendForBackground(): void {
    this.pageSuspended = true;
    this.pauseMusicLoop();
    if (this.bgmAudio && !this.bgmAudio.paused) {
      this.bgmAudio.pause();
    }
    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    }
  }

  private resumeFromBackground(): void {
    if (typeof document !== 'undefined' && document.hidden) return;
    this.pageSuspended = false;
    if (!this.muted && this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.bgmWanted && !this.muted && !this.musicMuted && this.musicVolume > 0) {
      this.tryPlayBgm();
    }
  }

  private ensureBgmAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.bgmAudio) {
      const audio = new Audio();
      audio.preload = 'auto';
      audio.loop = false;
      audio.volume = this.musicVolume;
      audio.addEventListener('ended', () => {
        this.bgmErrorStreak = 0;
        if (this.bgmWanted && !this.pageSuspended && !this.muted && !this.musicMuted && this.musicVolume > 0) {
          this.pickAndPlayRandomBgm();
        }
      });
      audio.addEventListener('error', () => {
        this.bgmErrorStreak += 1;
        if (this.bgmErrorStreak < BGM_PLAYLIST.length && this.bgmWanted && !this.pageSuspended) {
          this.pickAndPlayRandomBgm();
        }
      });
      this.bgmAudio = audio;
    }
    this.bgmAudio.volume = this.musicVolume;
    return this.bgmAudio;
  }

  private pickRandomIndex(): number {
    const count = BGM_PLAYLIST.length;
    if (count <= 1) return 0;
    let next = Math.floor(Math.random() * count);
    if (next === this.currentBgmIndex) {
      next = (next + 1 + Math.floor(Math.random() * (count - 1))) % count;
    }
    return next;
  }

  private tryPlayBgm(): void {
    if (this.pageSuspended || this.muted || this.musicMuted || this.musicVolume <= 0) return;
    if (typeof document !== 'undefined' && document.hidden) {
      this.pageSuspended = true;
      return;
    }
    const audio = this.ensureBgmAudio();
    if (!audio) return;
    if (this.currentBgmIndex < 0 || !audio.src) {
      this.currentBgmIndex = this.pickRandomIndex();
      audio.src = BGM_PLAYLIST[this.currentBgmIndex].src;
    }
    audio.volume = this.musicVolume;
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          this.bgmPendingUnlock = false;
          this.bgmErrorStreak = 0;
        })
        .catch(() => {
          this.bgmPendingUnlock = true;
        });
    }
  }

  private pickAndPlayRandomBgm(): string {
    const audio = this.ensureBgmAudio();
    this.currentBgmIndex = this.pickRandomIndex();
    const chosen = BGM_PLAYLIST[this.currentBgmIndex];
    if (audio) {
      audio.src = chosen.src;
      audio.currentTime = 0;
      audio.volume = this.musicVolume;
      this.tryPlayBgm();
    }
    return chosen.title;
  }

  public startBackgroundMusic(): void {
    this.pauseMusicLoop();
    this.bgmWanted = true;
    const audio = this.ensureBgmAudio();
    if (!audio) return;
    if (this.currentBgmIndex < 0 || !audio.src) {
      this.currentBgmIndex = this.pickRandomIndex();
      audio.src = BGM_PLAYLIST[this.currentBgmIndex].src;
    }
    if (!this.pageSuspended && !this.muted && !this.musicMuted && this.musicVolume > 0) {
      if (audio.paused) {
        this.tryPlayBgm();
      }
    }
  }

  public skipBackgroundTrack(): string {
    this.bgmWanted = true;
    this.bgmErrorStreak = 0;
    return this.pickAndPlayRandomBgm();
  }

  public getCurrentBgmTitle(): string {
    if (this.currentBgmIndex >= 0 && this.currentBgmIndex < BGM_PLAYLIST.length) {
      return BGM_PLAYLIST[this.currentBgmIndex].title;
    }
    return 'Música aleatoria';
  }

  public getMusicVolume(): number {
    return this.musicVolume;
  }

  public setMusicVolume(val: number): void {
    const clamped = Math.max(0, Math.min(1, Number.isFinite(val) ? val : DEFAULT_MUSIC_VOLUME));
    this.musicVolume = Math.round(clamped * 100) / 100;
    try {
      localStorage.setItem(MUSIC_VOLUME_KEY, String(this.musicVolume));
    } catch {
      // ignore storage failure
    }
    if (this.bgmAudio) {
      this.bgmAudio.volume = this.musicVolume;
    }
    if (this.musicVolume <= 0) {
      if (this.bgmAudio && !this.bgmAudio.paused) {
        this.bgmAudio.pause();
      }
    } else if (this.bgmWanted && !this.muted && !this.musicMuted && !this.pageSuspended) {
      if (!this.bgmAudio || this.bgmAudio.paused) {
        this.tryPlayBgm();
      }
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(val: boolean): void {
    this.muted = val;
    try {
      localStorage.setItem(MUTE_KEY, String(val));
    } catch {
      // ignore storage failure
    }
    if (val) {
      this.pauseMusicLoop();
      if (this.bgmAudio && !this.bgmAudio.paused) {
        this.bgmAudio.pause();
      }
    } else {
      this.ensureCtx(true);
      if (this.bgmWanted && !this.musicMuted && this.musicVolume > 0 && !this.pageSuspended) {
        this.tryPlayBgm();
      }
    }
  }

  public isMusicMuted(): boolean {
    return this.musicMuted;
  }

  public setMusicMuted(val: boolean): void {
    this.musicMuted = val;
    try {
      localStorage.setItem(MUSIC_MUTE_KEY, String(val));
    } catch {
      // ignore storage failure
    }
    if (val) {
      this.pauseMusicLoop();
      if (this.bgmAudio && !this.bgmAudio.paused) {
        this.bgmAudio.pause();
      }
    } else if (!this.muted && this.musicVolume > 0 && !this.pageSuspended) {
      this.bgmWanted = true;
      this.tryPlayBgm();
    }
  }

  private ensureCtx(allowWhenMuted = false): AudioContext | null {
    if (!allowWhenMuted && this.muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      try {
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.setValueAtTime(-14, this.ctx.currentTime);
        comp.knee.setValueAtTime(12, this.ctx.currentTime);
        comp.ratio.setValueAtTime(4, this.ctx.currentTime);
        comp.attack.setValueAtTime(0.003, this.ctx.currentTime);
        comp.release.setValueAtTime(0.16, this.ctx.currentTime);
        const master = this.ctx.createGain();
        master.gain.setValueAtTime(1.18, this.ctx.currentTime);
        comp.connect(master);
        master.connect(this.ctx.destination);
        this.outNode = comp;
      } catch {
        this.outNode = this.ctx.destination;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private getOut(ctx: AudioContext): AudioNode {
    return this.outNode ?? ctx.destination;
  }

  private playNoiseBurst(
    ctx: AudioContext,
    out: AudioNode,
    startTime: number,
    duration: number,
    filterFreq: number,
    gainPeak: number,
    filterType: BiquadFilterType = 'bandpass'
  ): void {
    const sampleCount = Math.max(256, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, startTime);
    filter.Q.setValueAtTime(1.4, startTime);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainPeak, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    src.start(startTime);
    src.stop(startTime + duration + 0.01);
  }

  public unlockAudio(): void {
    if (this.muted) return;
    this.ensureCtx();
    if (
      this.bgmWanted &&
      !this.musicMuted &&
      this.musicVolume > 0 &&
      !this.pageSuspended &&
      (this.bgmPendingUnlock || !this.bgmAudio || this.bgmAudio.paused)
    ) {
      this.tryPlayBgm();
    }
  }

  private pauseMusicLoop(): void {
    if (this.musicTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private runMusicLoop(trackId: AnyTrackId): void {
    this.pauseMusicLoop();
    if (typeof window === 'undefined' || this.muted || this.musicMuted) return;
    const track = MUSIC_TRACKS[trackId] || MUSIC_TRACKS.christmas_menu;
    this.musicStep = 0;

    this.musicTimer = window.setInterval(() => {
      if (this.muted || this.musicMuted) {
        this.pauseMusicLoop();
        return;
      }
      const ctx = this.ensureCtx();
      if (!ctx || ctx.state !== 'running') return;

      const step = this.musicStep;
      // Smoothly transition to another random suspense melody every 2 full loops during matches
      if (
        this.autoRotateMatch &&
        !this.previewingTrack &&
        step > 0 &&
        step % (track.melody.length * 2) === 0
      ) {
        this.startRandomMusic(this.preferSurvivalSuspense);
        return;
      }

      const out = this.getOut(ctx);
      const idx = step % track.melody.length;
      this.musicStep += 1;
      const now = ctx.currentTime;
      const durSec = track.tempoMs / 1000;

      const leadFreq = track.melody[idx];
      if (leadFreq > 0) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = track.leadType;
        osc.frequency.setValueAtTime(leadFreq, now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(track.leadGain, now + 0.016);
        gain.gain.exponentialRampToValueAtTime(0.001, now + durSec * 0.92);
        osc.connect(gain);
        gain.connect(out);
        osc.start(now);
        osc.stop(now + durSec * 0.96);
      }

      const bassFreq = track.bass[idx];
      if (bassFreq > 0) {
        const bOsc = ctx.createOscillator();
        const bGain = ctx.createGain();
        bOsc.type = track.bassType;
        bOsc.frequency.setValueAtTime(bassFreq, now);
        bGain.gain.setValueAtTime(0.001, now);
        bGain.gain.linearRampToValueAtTime(track.bassGain, now + 0.02);
        bGain.gain.exponentialRampToValueAtTime(0.001, now + durSec * 1.25);
        bOsc.connect(bGain);
        bGain.connect(out);
        bOsc.start(now);
        bOsc.stop(now + durSec * 1.3);

        // Warm soft harmonic fifth pad on downbeats for inspiring / atmospheric depth
        if (track.padGain && idx % 4 === 0) {
          const pOsc = ctx.createOscillator();
          const pGain = ctx.createGain();
          pOsc.type = 'sine';
          pOsc.frequency.setValueAtTime(bassFreq * 1.5, now);
          pGain.gain.setValueAtTime(0.001, now);
          pGain.gain.linearRampToValueAtTime(track.padGain, now + 0.06);
          pGain.gain.exponentialRampToValueAtTime(0.001, now + durSec * 3.4);
          pOsc.connect(pGain);
          pGain.connect(out);
          pOsc.start(now);
          pOsc.stop(now + durSec * 3.5);
        }
      }

      if (track.percussion && step % 2 === 1) {
        this.playNoiseBurst(ctx, out, now, 0.035, 5500, 0.04, 'highpass');
      } else if (track.softTick && step % 2 === 0) {
        this.playNoiseBurst(ctx, out, now, 0.022, 3200, 0.016, 'bandpass');
      }
    }, track.tempoMs);
  }

  public startMenuMusic(_inShop: boolean, _equippedMusic?: MusicTrackId): void {
    if (this.previewingTrack) return;
    this.startBackgroundMusic();
  }

  private customMatchTrack: MusicTrackId | null = null;

  public startMatchMusic(_equippedMusic?: MusicTrackId, _preferAction = false): AnyTrackId {
    this.stopPreview(false);
    this.startBackgroundMusic();
    return 'christmas_menu';
  }

  public startRandomMusic(_preferAction = false): AnyTrackId {
    this.skipBackgroundTrack();
    return 'christmas_menu';
  }

  public previewTrack(trackId: MusicTrackId, onDone?: () => void): void {
    this.stopPreview(false);
    this.previewingTrack = trackId;
    if (this.bgmAudio && !this.bgmAudio.paused) {
      this.bgmAudio.pause();
    }
    const ctx = this.ensureCtx(true);
    if (ctx && !this.muted && !this.musicMuted) {
      this.runMusicLoop(trackId);
    }
    if (typeof window !== 'undefined') {
      this.previewStopTimer = window.setTimeout(() => {
        this.stopPreview(true);
        onDone?.();
      }, 7500);
    }
  }

  public stopPreview(resumeMenu = true): void {
    if (this.previewStopTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.previewStopTimer);
      this.previewStopTimer = null;
    }
    if (!this.previewingTrack) return;
    this.previewingTrack = null;
    this.pauseMusicLoop();
    if (resumeMenu && this.bgmWanted && !this.muted && !this.musicMuted && this.musicVolume > 0 && !this.pageSuspended) {
      this.tryPlayBgm();
    }
  }

  public stopMusic(): void {
    this.autoRotateMatch = false;
    this.preferSurvivalSuspense = false;
    this.bgmWanted = false;
    this.stopPreview(false);
    this.currentTrack = null;
    this.pauseMusicLoop();
    if (this.bgmAudio && !this.bgmAudio.paused) {
      this.bgmAudio.pause();
    }
  }

  public playDiceRoll(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const out = this.getOut(ctx);
    const now = ctx.currentTime;
    const ticks = [0, 0.055, 0.12, 0.195, 0.285, 0.39, 0.51];
    const pitchBase = 230 + Math.random() * 85;
    ticks.forEach((offset, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === ticks.length - 1 ? 'sine' : 'triangle';
      const freq = idx === ticks.length - 1 ? 170 : pitchBase + idx * 36 + Math.random() * 55;
      osc.frequency.setValueAtTime(freq, now + offset);
      osc.frequency.exponentialRampToValueAtTime(98, now + offset + 0.052);
      gain.gain.setValueAtTime(idx === ticks.length - 1 ? 0.36 : 0.26, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.058);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now + offset);
      osc.stop(now + offset + 0.065);
    });
  }

  public playHop(stepIndex: number): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const out = this.getOut(ctx);
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const baseFreq = 420 + stepIndex * 45 + Math.random() * 24;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.42, now + 0.072);
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public playCapture(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const out = this.getOut(ctx);
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(64, now + 0.26);
    gain.gain.setValueAtTime(0.42, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.3);

    const ping = ctx.createOscillator();
    const pGain = ctx.createGain();
    ping.type = 'triangle';
    ping.frequency.setValueAtTime(680, now + 0.07);
    ping.frequency.exponentialRampToValueAtTime(1040, now + 0.22);
    pGain.gain.setValueAtTime(0.28, now + 0.07);
    pGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    ping.connect(pGain);
    pGain.connect(out);
    ping.start(now + 0.07);
    ping.stop(now + 0.26);
  }

  public playDeath(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const out = this.getOut(ctx);
    const now = ctx.currentTime;
    const notes = [350, 270, 200, 125];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now + i * 0.075);
      osc.frequency.exponentialRampToValueAtTime(Math.max(58, freq * 0.7), now + i * 0.075 + 0.095);
      gain.gain.setValueAtTime(0.32, now + i * 0.075);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.075 + 0.145);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now + i * 0.075);
      osc.stop(now + i * 0.075 + 0.16);
    });
  }

  public playGoal(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const out = this.getOut(ctx);
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.07);
      gain.gain.setValueAtTime(0.3, now + i * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.32);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now + i * 0.07);
      osc.stop(now + i * 0.07 + 0.34);
    });
  }

  public playWin(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const out = this.getOut(ctx);
    const now = ctx.currentTime;
    const melody = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5];
    const times = [0, 0.11, 0.22, 0.34, 0.5, 0.64];
    melody.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + times[i]);
      gain.gain.setValueAtTime(0.35, now + times[i]);
      gain.gain.exponentialRampToValueAtTime(0.001, now + times[i] + 0.4);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now + times[i]);
      osc.stop(now + times[i] + 0.42);
    });
  }

  public playChatPop(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const out = this.getOut(ctx);
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(720, now);
    osc.frequency.exponentialRampToValueAtTime(1020, now + 0.065);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  public playEmote(emoji: string): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const out = this.getOut(ctx);
    const now = ctx.currentTime;

    // 😂 Laughing cadence ("Ha-ha-ha-ha!")
    if (emoji.includes('😂')) {
      const syllables = [
        { t: 0, startF: 480, endF: 690 },
        { t: 0.09, startF: 520, endF: 740 },
        { t: 0.18, startF: 560, endF: 780 },
        { t: 0.27, startF: 490, endF: 620 },
      ];
      syllables.forEach((s) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(s.startF, now + s.t);
        osc.frequency.exponentialRampToValueAtTime(s.endF, now + s.t + 0.045);
        osc.frequency.exponentialRampToValueAtTime(s.startF * 0.9, now + s.t + 0.075);
        gain.gain.setValueAtTime(0.28, now + s.t);
        gain.gain.exponentialRampToValueAtTime(0.001, now + s.t + 0.082);
        osc.connect(gain);
        gain.connect(out);
        osc.start(now + s.t);
        osc.stop(now + s.t + 0.09);
      });
      return;
    }

    // 👏 Crisp hand claps
    if (emoji.includes('👏')) {
      [0, 0.1, 0.2, 0.31].forEach((offset, i) => {
        this.playNoiseBurst(ctx, out, now + offset, 0.075, 1600 + i * 180, 0.36, 'bandpass');
      });
      return;
    }

    // 🔥 Fire whoosh + sizzle
    if (emoji.includes('🔥')) {
      this.playNoiseBurst(ctx, out, now, 0.28, 950, 0.24, 'bandpass');
      [260, 420, 680].forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f, now + i * 0.05);
        osc.frequency.exponentialRampToValueAtTime(f * 1.55, now + i * 0.05 + 0.085);
        gain.gain.setValueAtTime(0.2, now + i * 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.05 + 0.1);
        osc.connect(gain);
        gain.connect(out);
        osc.start(now + i * 0.05);
        osc.stop(now + i * 0.05 + 0.11);
      });
      return;
    }

    // 💀 Skull doom chord + rattle
    if (emoji.includes('💀')) {
      [220, 185, 130].forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f, now + i * 0.085);
        osc.frequency.exponentialRampToValueAtTime(Math.max(62, f * 0.65), now + i * 0.085 + 0.13);
        gain.gain.setValueAtTime(0.27, now + i * 0.085);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.085 + 0.15);
        osc.connect(gain);
        gain.connect(out);
        osc.start(now + i * 0.085);
        osc.stop(now + i * 0.085 + 0.16);
      });
      this.playNoiseBurst(ctx, out, now + 0.03, 0.04, 2400, 0.18, 'bandpass');
      return;
    }

    // 😭 Comic crying sob ("wah-wah-waaah")
    if (emoji.includes('😭')) {
      const sobs = [
        { t: 0, f1: 520, f2: 390, dur: 0.12 },
        { t: 0.13, f1: 460, f2: 330, dur: 0.12 },
        { t: 0.26, f1: 390, f2: 240, dur: 0.22 },
      ];
      sobs.forEach((s) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(s.f1, now + s.t);
        osc.frequency.exponentialRampToValueAtTime(s.f2, now + s.t + s.dur);
        gain.gain.setValueAtTime(0.27, now + s.t);
        gain.gain.exponentialRampToValueAtTime(0.001, now + s.t + s.dur + 0.02);
        osc.connect(gain);
        gain.connect(out);
        osc.start(now + s.t);
        osc.stop(now + s.t + s.dur + 0.03);
      });
      return;
    }

    // 😡 Angry grumble ("grrr!")
    if (emoji.includes('😡')) {
      [0, 0.11].forEach((offset) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(145, now + offset);
        osc.frequency.exponentialRampToValueAtTime(88, now + offset + 0.11);
        gain.gain.setValueAtTime(0.3, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.13);
        osc.connect(gain);
        gain.connect(out);
        osc.start(now + offset);
        osc.stop(now + offset + 0.14);
      });
      return;
    }

    // 🎉 Party popper + sparkle
    if (emoji.includes('🎉')) {
      this.playNoiseBurst(ctx, out, now, 0.09, 2800, 0.3, 'highpass');
      [587.33, 739.99, 880, 1174.66].forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, now + 0.04 + i * 0.045);
        gain.gain.setValueAtTime(0.24, now + 0.04 + i * 0.045);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04 + i * 0.045 + 0.16);
        osc.connect(gain);
        gain.connect(out);
        osc.start(now + 0.04 + i * 0.045);
        osc.stop(now + 0.04 + i * 0.045 + 0.17);
      });
      return;
    }

    // 🥳 Party kazoo whistle up + chord
    if (emoji.includes('🥳')) {
      const slide = ctx.createOscillator();
      const sGain = ctx.createGain();
      slide.type = 'sawtooth';
      slide.frequency.setValueAtTime(360, now);
      slide.frequency.exponentialRampToValueAtTime(980, now + 0.17);
      sGain.gain.setValueAtTime(0.18, now);
      sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      slide.connect(sGain);
      sGain.connect(out);
      slide.start(now);
      slide.stop(now + 0.21);

      [783.99, 987.77, 1174.66].forEach((f) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now + 0.15);
        gain.gain.setValueAtTime(0.18, now + 0.15);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
        osc.connect(gain);
        gain.connect(out);
        osc.start(now + 0.15);
        osc.stop(now + 0.39);
      });
      return;
    }

    // 🏆 Royal trophy fanfare
    if (emoji.includes('🏆')) {
      const fanfare = [
        { f: 523.25, t: 0, d: 0.09 },
        { f: 659.25, t: 0.09, d: 0.09 },
        { f: 783.99, t: 0.18, d: 0.09 },
        { f: 1046.5, t: 0.28, d: 0.28 },
      ];
      fanfare.forEach((n) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(n.f, now + n.t);
        gain.gain.setValueAtTime(0.28, now + n.t);
        gain.gain.exponentialRampToValueAtTime(0.001, now + n.t + n.d);
        osc.connect(gain);
        gain.connect(out);
        osc.start(now + n.t);
        osc.stop(now + n.t + n.d + 0.02);
      });
      return;
    }

    // 🎄 Christmas sleigh bells jingle
    if (emoji.includes('🎄')) {
      [1318.5, 1567.98, 2093.0, 1567.98].forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now + i * 0.06);
        gain.gain.setValueAtTime(0.22, now + i * 0.06);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.18);
        osc.connect(gain);
        gain.connect(out);
        osc.start(now + i * 0.06);
        osc.stop(now + i * 0.06 + 0.19);
      });
      this.playNoiseBurst(ctx, out, now, 0.18, 6500, 0.14, 'highpass');
      return;
    }

    // 🎅 Jolly Santa "Ho-Ho-Ho!"
    if (emoji.includes('🎅')) {
      [
        { t: 0, f: 196 },
        { t: 0.13, f: 220 },
        { t: 0.26, f: 174.61 },
      ].forEach((s) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(s.f, now + s.t);
        osc.frequency.exponentialRampToValueAtTime(s.f * 1.16, now + s.t + 0.09);
        gain.gain.setValueAtTime(0.32, now + s.t);
        gain.gain.exponentialRampToValueAtTime(0.001, now + s.t + 0.12);
        osc.connect(gain);
        gain.connect(out);
        osc.start(now + s.t);
        osc.stop(now + s.t + 0.13);
      });
      return;
    }

    // 🍀 Lucky sparkle glissando (and default)
    [523.25, 587.33, 659.25, 783.99, 880, 1046.5].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + i * 0.042);
      gain.gain.setValueAtTime(0.2, now + i * 0.042);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.042 + 0.16);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now + i * 0.042);
      osc.stop(now + i * 0.042 + 0.17);
    });
  }

  public playCountdownTick(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const out = this.getOut(ctx);
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(980, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.04);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  public playMineSafe(step: number): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const out = this.getOut(ctx);
    const now = ctx.currentTime;
    const base = 460 + Math.min(step, 20) * 38;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.45, now + 0.09);
    gain.gain.setValueAtTime(0.26, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.15);

    const sparkle = ctx.createOscillator();
    const sGain = ctx.createGain();
    sparkle.type = 'sine';
    sparkle.frequency.setValueAtTime(base * 1.5, now + 0.035);
    sGain.gain.setValueAtTime(0.16, now + 0.035);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    sparkle.connect(sGain);
    sGain.connect(out);
    sparkle.start(now + 0.035);
    sparkle.stop(now + 0.17);
  }

  public playMineExplosion(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const out = this.getOut(ctx);
    const now = ctx.currentTime;
    this.playNoiseBurst(ctx, out, now, 0.38, 420, 0.45, 'lowpass');
    const boom = ctx.createOscillator();
    const bGain = ctx.createGain();
    boom.type = 'sawtooth';
    boom.frequency.setValueAtTime(160, now);
    boom.frequency.exponentialRampToValueAtTime(42, now + 0.36);
    bGain.gain.setValueAtTime(0.42, now);
    bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    boom.connect(bGain);
    bGain.connect(out);
    boom.start(now);
    boom.stop(now + 0.4);
  }

  public playMineCashout(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const out = this.getOut(ctx);
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + idx * 0.055);
      gain.gain.setValueAtTime(0.28, now + idx * 0.055);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.055 + 0.25);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now + idx * 0.055);
      osc.stop(now + idx * 0.055 + 0.26);
    });
  }

  public playRouletteTick(pitchOffset = 0): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const out = this.getOut(ctx);
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const f = 680 + Math.max(-180, Math.min(260, pitchOffset));
    osc.frequency.setValueAtTime(f, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.028);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.032);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.036);
  }

  public playRocketLaunch(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const out = this.getOut(ctx);
    const now = ctx.currentTime;
    this.playNoiseBurst(ctx, out, now, 0.28, 520, 0.24, 'bandpass');
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.26);
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  public playRocketCrash(): void {
    this.playMineExplosion();
  }

  public playClawDrop(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const out = this.getOut(ctx);
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(380, now);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.24);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  public playClawSlip(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const out = this.getOut(ctx);
    const now = ctx.currentTime;
    const notes = [440, 330, 220];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now + idx * 0.08);
      osc.frequency.exponentialRampToValueAtTime(f * 0.72, now + idx * 0.08 + 0.09);
      gain.gain.setValueAtTime(0.22, now + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.11);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.12);
    });
  }

  public playPinballLaunch(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const out = this.getOut(ctx);
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.14);
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  public playPinballPeg(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const out = this.getOut(ctx);
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const f = 780 + Math.random() * 240;
    osc.frequency.setValueAtTime(f, now);
    osc.frequency.exponentialRampToValueAtTime(f * 0.65, now + 0.035);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.045);
  }

  public playPinballHole(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const out = this.getOut(ctx);
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(587.33, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.11);
    gain.gain.setValueAtTime(0.26, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.16);
  }
}

export const sound = new SoundEngine();
