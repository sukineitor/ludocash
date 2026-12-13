const MUTE_KEY = 'ludoNavidad.muted.v1';
const MUSIC_MUTE_KEY = 'ludoNavidad.musicMuted.v1';

export type MusicTrackId = 'battle_arena' | 'gold_casino' | 'festive_chimes' | 'tropical_bounce';

interface TrackDef {
  tempoMs: number;
  leadType: OscillatorType;
  bassType: OscillatorType;
  melody: number[]; // Hz, 0 = rest
  bass: number[]; // Hz, 0 = rest
}

const MUSIC_TRACKS: Record<MusicTrackId, TrackDef> = {
  battle_arena: {
    tempoMs: 195,
    leadType: 'triangle',
    bassType: 'sine',
    melody: [440, 0, 523.25, 587.33, 659.25, 0, 587.33, 523.25, 440, 0, 392, 440, 523.25, 587.33, 523.25, 0],
    bass: [110, 0, 110, 0, 146.83, 0, 130.81, 0, 110, 0, 98, 0, 130.81, 0, 146.83, 0],
  },
  gold_casino: {
    tempoMs: 220,
    leadType: 'sine',
    bassType: 'triangle',
    melody: [523.25, 659.25, 783.99, 0, 659.25, 587.33, 523.25, 0, 587.33, 698.46, 880, 0, 783.99, 659.25, 587.33, 0],
    bass: [130.81, 0, 196, 0, 130.81, 0, 164.81, 0, 146.83, 0, 220, 0, 196, 0, 146.83, 0],
  },
  festive_chimes: {
    tempoMs: 235,
    leadType: 'triangle',
    bassType: 'sine',
    melody: [659.25, 659.25, 659.25, 0, 659.25, 659.25, 659.25, 0, 659.25, 783.99, 523.25, 587.33, 659.25, 0, 0, 0],
    bass: [130.81, 0, 164.81, 0, 196, 0, 164.81, 0, 146.83, 0, 130.81, 0, 196, 0, 130.81, 0],
  },
  tropical_bounce: {
    tempoMs: 205,
    leadType: 'sine',
    bassType: 'sine',
    melody: [392, 493.88, 587.33, 0, 659.25, 587.33, 493.88, 0, 440, 523.25, 659.25, 0, 587.33, 493.88, 392, 0],
    bass: [98, 0, 146.83, 0, 164.81, 0, 146.83, 0, 110, 0, 130.81, 0, 146.83, 0, 98, 0],
  },
};

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;
  private musicMuted: boolean = false;
  private musicTimer: number | null = null;
  private currentTrack: MusicTrackId | null = null;
  private musicStep: number = 0;

  constructor() {
    try {
      this.muted = localStorage.getItem(MUTE_KEY) === 'true';
      this.musicMuted = localStorage.getItem(MUSIC_MUTE_KEY) === 'true';
    } catch {
      this.muted = false;
      this.musicMuted = false;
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
    } else if (!this.musicMuted && this.currentTrack) {
      this.runMusicLoop(this.currentTrack);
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
    } else if (!this.muted && this.currentTrack) {
      this.ensureCtx(true);
      this.runMusicLoop(this.currentTrack);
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
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlockAudio(): void {
    if (this.muted) return;
    const ctx = this.ensureCtx();
    if (ctx && !this.musicMuted && this.currentTrack && this.musicTimer === null) {
      this.runMusicLoop(this.currentTrack);
    }
  }

  private pauseMusicLoop(): void {
    if (this.musicTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private runMusicLoop(trackId: MusicTrackId): void {
    this.pauseMusicLoop();
    if (typeof window === 'undefined' || this.muted || this.musicMuted) return;
    const track = MUSIC_TRACKS[trackId];
    this.musicStep = 0;

    this.musicTimer = window.setInterval(() => {
      if (this.muted || this.musicMuted) {
        this.pauseMusicLoop();
        return;
      }
      const ctx = this.ensureCtx();
      if (!ctx || ctx.state !== 'running') return;

      const idx = this.musicStep % track.melody.length;
      this.musicStep += 1;
      const now = ctx.currentTime;

      const leadFreq = track.melody[idx];
      if (leadFreq > 0) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = track.leadType;
        osc.frequency.setValueAtTime(leadFreq, now);
        gain.gain.setValueAtTime(0.022, now);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + (track.tempoMs / 1000) * 0.85);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + (track.tempoMs / 1000) * 0.9);
      }

      const bassFreq = track.bass[idx];
      if (bassFreq > 0) {
        const bOsc = ctx.createOscillator();
        const bGain = ctx.createGain();
        bOsc.type = track.bassType;
        bOsc.frequency.setValueAtTime(bassFreq, now);
        bGain.gain.setValueAtTime(0.03, now);
        bGain.gain.exponentialRampToValueAtTime(0.001, now + (track.tempoMs / 1000) * 1.1);
        bOsc.connect(bGain);
        bGain.connect(ctx.destination);
        bOsc.start(now);
        bOsc.stop(now + (track.tempoMs / 1000) * 1.15);
      }
    }, track.tempoMs);
  }

  public startRandomMusic(preferAction = false): MusicTrackId {
    const pool: MusicTrackId[] = preferAction
      ? ['battle_arena', 'battle_arena', 'gold_casino', 'tropical_bounce', 'festive_chimes']
      : ['gold_casino', 'festive_chimes', 'tropical_bounce', 'battle_arena'];
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    this.currentTrack = chosen;
    if (!this.muted && !this.musicMuted) {
      this.ensureCtx();
      this.runMusicLoop(chosen);
    }
    return chosen;
  }

  public stopMusic(): void {
    this.currentTrack = null;
    this.pauseMusicLoop();
  }

  public playDiceRoll(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const ticks = [0, 0.055, 0.12, 0.195, 0.285, 0.39, 0.51];
    const pitchBase = 210 + Math.random() * 80;
    ticks.forEach((offset, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === ticks.length - 1 ? 'sine' : 'triangle';
      const freq = idx === ticks.length - 1 ? 155 : pitchBase + idx * 32 + Math.random() * 55;
      osc.frequency.setValueAtTime(freq, now + offset);
      osc.frequency.exponentialRampToValueAtTime(95, now + offset + 0.048);
      gain.gain.setValueAtTime(idx === ticks.length - 1 ? 0.11 : 0.075, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.055);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.06);
    });
  }

  public playHop(stepIndex: number): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const baseFreq = 410 + stepIndex * 42 + Math.random() * 24;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.38, now + 0.068);
    gain.gain.setValueAtTime(0.095, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.088);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.095);
  }

  public playCapture(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Aggressive strike + victory snap
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(310, now);
    osc.frequency.exponentialRampToValueAtTime(62, now + 0.24);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.28);

    const ping = ctx.createOscillator();
    const pGain = ctx.createGain();
    ping.type = 'triangle';
    ping.frequency.setValueAtTime(660, now + 0.08);
    ping.frequency.exponentialRampToValueAtTime(990, now + 0.2);
    pGain.gain.setValueAtTime(0.1, now + 0.08);
    pGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    ping.connect(pGain);
    pGain.connect(ctx.destination);
    ping.start(now + 0.08);
    ping.stop(now + 0.24);
  }

  public playDeath(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [330, 261.63, 196, 120];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now + i * 0.075);
      osc.frequency.exponentialRampToValueAtTime(Math.max(55, freq * 0.72), now + i * 0.075 + 0.09);
      gain.gain.setValueAtTime(0.11, now + i * 0.075);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.075 + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.075);
      osc.stop(now + i * 0.075 + 0.15);
    });
  }

  public playGoal(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.07);
      gain.gain.setValueAtTime(0.11, now + i * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.3);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.07);
      osc.stop(now + i * 0.07 + 0.32);
    });
  }

  public playWin(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const melody = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5];
    const times = [0, 0.11, 0.22, 0.34, 0.5, 0.64];
    melody.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + times[i]);
      gain.gain.setValueAtTime(0.13, now + times[i]);
      gain.gain.exponentialRampToValueAtTime(0.001, now + times[i] + 0.38);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + times[i]);
      osc.stop(now + times[i] + 0.4);
    });
  }

  public playChatPop(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(680, now);
    osc.frequency.exponentialRampToValueAtTime(920, now + 0.06);
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  public playEmote(emoji: string): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (emoji.includes('🔥')) {
      [280, 420, 620].forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f, now + i * 0.045);
        osc.frequency.exponentialRampToValueAtTime(f * 1.45, now + i * 0.045 + 0.07);
        gain.gain.setValueAtTime(0.06, now + i * 0.045);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.045 + 0.09);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.045);
        osc.stop(now + i * 0.045 + 0.1);
      });
      return;
    }

    if (emoji.includes('💀')) {
      [240, 175].forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f, now + i * 0.09);
        osc.frequency.exponentialRampToValueAtTime(85, now + i * 0.09 + 0.12);
        gain.gain.setValueAtTime(0.085, now + i * 0.09);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.14);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.09);
        osc.stop(now + i * 0.09 + 0.15);
      });
      return;
    }

    if (emoji.includes('😭') || emoji.includes('😡')) {
      [420, 340, 260].forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, now + i * 0.08);
        gain.gain.setValueAtTime(0.07, now + i * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.11);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.08);
        osc.stop(now + i * 0.08 + 0.12);
      });
      return;
    }

    if (emoji.includes('🎉') || emoji.includes('🏆') || emoji.includes('🥳')) {
      [587.33, 739.99, 880, 1174.66].forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, now + i * 0.05);
        gain.gain.setValueAtTime(0.075, now + i * 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.05 + 0.14);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.05);
        osc.stop(now + i * 0.05 + 0.15);
      });
      return;
    }

    if (emoji.includes('😂') || emoji.includes('👏')) {
      [560, 740, 620, 840].forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now + i * 0.055);
        gain.gain.setValueAtTime(0.065, now + i * 0.055);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.07);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.055);
        osc.stop(now + i * 0.055 + 0.08);
      });
      return;
    }

    // Sparkle chime for 🍀🎄🎅 and other emotes
    [659.25, 880, 1046.5].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + i * 0.05);
      gain.gain.setValueAtTime(0.06, now + i * 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.05 + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.05);
      osc.stop(now + i * 0.05 + 0.15);
    });
  }

  public playCountdownTick(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(980, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.035);
    gain.gain.setValueAtTime(0.065, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.05);
  }
}

export const sound = new SoundEngine();
