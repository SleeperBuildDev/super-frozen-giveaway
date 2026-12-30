/**
 * Super FROZEN TEAM — Cryo-Breach Audio Engine
 * - Looping low-volume BGM track (`assets/bgm-dixie-phonk.mp3`, 0.16 calm -> 0.22 clashes,
 *   auto-unlocks on first tap, pauses on document.hidden, synced with Header Mute toggle).
 * - Pure Web Audio API Ice-Crystal Shatter & Cyber-Bass SFX (NO synthetic drone pad so zero clash!).
 */

import type { CountdownStage } from '../types/giveaway';

const BGM_ELEMENT_ID = 'super-frozen-bgm-audio';

const STAGE_BGM_VOLUME: Record<CountdownStage, number> = {
  calm: 0.16,
  ignition: 0.17,
  hyperdrive: 0.22,
  final10: 0.22,
  roulette: 0.22,
  crowned: 0.15,
};

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private bgmAudio: HTMLAudioElement | null = null;

  private enabled = false;
  private userMuted = false;
  private currentStage: CountdownStage = 'calm';

  private volumeRampRaf: number | null = null;
  private duckRestoreTimer: number | null = null;
  private listeners = new Set<(enabled: boolean) => void>();

  private unlockCleanup: (() => void) | null = null;
  private visibilityCleanup: (() => void) | null = null;
  private initializedRefCount = 0;

  public isEnabled(): boolean {
    return this.enabled;
  }

  public subscribe(listener: (enabled: boolean) => void): () => void {
    this.listeners.add(listener);
    listener(this.enabled);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(): void {
    for (const listener of this.listeners) {
      listener(this.enabled);
    }
  }

  private getBgmUrl(): string {
    const base = import.meta.env.BASE_URL || '/';
    const normalized = base.endsWith('/') ? base : `${base}/`;
    return `${normalized}assets/bgm-dixie-phonk.mp3`;
  }

  private ensureBgmAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof document === 'undefined') return null;

    if (this.bgmAudio && document.contains(this.bgmAudio)) {
      return this.bgmAudio;
    }

    const existing = document.getElementById(BGM_ELEMENT_ID) as HTMLAudioElement | null;
    if (existing) {
      this.bgmAudio = existing;
      this.bgmAudio.loop = true;
      this.bgmAudio.preload = 'auto';
      return this.bgmAudio;
    }

    const audio = document.createElement('audio');
    audio.id = BGM_ELEMENT_ID;
    audio.setAttribute('data-role', 'super-frozen-bgm');
    audio.src = this.getBgmUrl();
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = STAGE_BGM_VOLUME[this.currentStage];
    audio.muted = false;
    audio.setAttribute('playsinline', '');
    audio.style.display = 'none';
    document.body.appendChild(audio);

    this.bgmAudio = audio;
    return audio;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.0001, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  private cancelVolumeRamp(): void {
    if (this.volumeRampRaf !== null) {
      window.cancelAnimationFrame(this.volumeRampRaf);
      this.volumeRampRaf = null;
    }
  }

  private rampBgmVolume(targetVol: number, durationMs = 420): void {
    const audio = this.bgmAudio;
    if (!audio || typeof window === 'undefined') return;
    this.cancelVolumeRamp();

    const clampedTarget = Math.max(0, Math.min(0.25, targetVol));
    const startVol = audio.volume;
    if (durationMs <= 16 || Math.abs(clampedTarget - startVol) < 0.003) {
      audio.volume = clampedTarget;
      return;
    }

    const startTime = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      audio.volume = Math.max(0, Math.min(0.25, startVol + (clampedTarget - startVol) * eased));
      if (t < 1) {
        this.volumeRampRaf = window.requestAnimationFrame(tick);
      } else {
        this.volumeRampRaf = null;
      }
    };
    this.volumeRampRaf = window.requestAnimationFrame(tick);
  }

  private duckBgmForImpact(isFinal: boolean): void {
    if (!this.bgmAudio || !this.enabled) return;
    if (this.duckRestoreTimer !== null) {
      window.clearTimeout(this.duckRestoreTimer);
      this.duckRestoreTimer = null;
    }

    const duckVol = isFinal ? 0.055 : 0.085;
    this.rampBgmVolume(duckVol, 50);

    this.duckRestoreTimer = window.setTimeout(() => {
      this.duckRestoreTimer = null;
      if (this.enabled && !this.userMuted) {
        this.rampBgmVolume(STAGE_BGM_VOLUME[this.currentStage], 520);
      }
    }, isFinal ? 580 : 320);
  }

  private clearUnlockListeners(): void {
    if (this.unlockCleanup) {
      this.unlockCleanup();
      this.unlockCleanup = null;
    }
  }

  private attachUnlockListeners(): void {
    if (typeof window === 'undefined' || this.unlockCleanup || this.userMuted || this.enabled) {
      return;
    }

    const onFirstPointerDown = (ev: PointerEvent) => {
      if (this.userMuted || this.enabled) {
        this.clearUnlockListeners();
        return;
      }
      const target = ev.target as Element | null;
      if (target?.closest?.('[data-sound-toggle="true"]')) {
        return;
      }
      this.clearUnlockListeners();
      void this.startAudioEngine(false);
    };

    const onFirstKeyDown = () => {
      if (this.userMuted || this.enabled) {
        this.clearUnlockListeners();
        return;
      }
      this.clearUnlockListeners();
      void this.startAudioEngine(false);
    };

    window.addEventListener('pointerdown', onFirstPointerDown, { capture: true, passive: true });
    window.addEventListener('keydown', onFirstKeyDown, { capture: true, passive: true });

    this.unlockCleanup = () => {
      window.removeEventListener('pointerdown', onFirstPointerDown, { capture: true });
      window.removeEventListener('keydown', onFirstKeyDown, { capture: true });
    };
  }

  private attachVisibilityHandler(): void {
    if (typeof document === 'undefined' || this.visibilityCleanup) return;

    const onVisibilityChange = () => {
      const audio = this.bgmAudio;
      if (!audio) return;
      if (document.hidden) {
        if (!audio.paused) audio.pause();
      } else if (this.enabled && !this.userMuted) {
        audio.muted = false;
        audio.volume = STAGE_BGM_VOLUME[this.currentStage];
        void audio.play().catch(() => {});
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    this.visibilityCleanup = () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }

  public initAutoplay(): () => void {
    this.initializedRefCount += 1;
    this.ensureBgmAudio();
    this.attachVisibilityHandler();

    if (!this.userMuted && !this.enabled) {
      void this.tryAutoplayOnMount();
    }

    return () => {
      this.initializedRefCount = Math.max(0, this.initializedRefCount - 1);
      if (this.initializedRefCount === 0) {
        this.clearUnlockListeners();
        if (this.visibilityCleanup) {
          this.visibilityCleanup();
          this.visibilityCleanup = null;
        }
        if (this.duckRestoreTimer !== null) {
          window.clearTimeout(this.duckRestoreTimer);
          this.duckRestoreTimer = null;
        }
        this.cancelVolumeRamp();
        if (this.bgmAudio && !this.bgmAudio.paused) {
          this.bgmAudio.pause();
        }
      }
    };
  }

  private async tryAutoplayOnMount(): Promise<void> {
    if (this.userMuted || this.enabled || typeof document === 'undefined' || document.hidden) {
      if (!this.userMuted && !this.enabled) {
        this.attachUnlockListeners();
      }
      return;
    }

    const audio = this.ensureBgmAudio();
    if (!audio) return;

    this.attachUnlockListeners();

    audio.muted = false;
    audio.loop = true;
    audio.volume = STAGE_BGM_VOLUME[this.currentStage];

    try {
      await audio.play();
      if (this.userMuted) {
        audio.pause();
        return;
      }
      const ctx = this.ensureContext();
      if (ctx && this.masterGain) {
        if (ctx.state === 'suspended') {
          await ctx.resume().catch(() => {});
        }
        const now = ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setTargetAtTime(0.65, now, 0.08);
      }
      this.enabled = true;
      this.clearUnlockListeners();
      this.emit();
    } catch {
      if (!this.enabled && !this.userMuted && audio.paused) {
        this.enabled = false;
        this.emit();
        this.attachUnlockListeners();
      }
    }
  }

  private async startAudioEngine(playConfirmTone: boolean): Promise<boolean> {
    this.userMuted = false;
    this.clearUnlockListeners();

    const audio = this.ensureBgmAudio();
    const ctx = this.ensureContext();

    if (ctx && this.masterGain) {
      try {
        if (ctx.state === 'suspended') await ctx.resume();
        const now = ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setTargetAtTime(0.65, now, 0.08);
      } catch {
        // continue with HTMLAudio BGM
      }
    }

    let bgmStarted = false;
    if (audio) {
      audio.loop = true;
      audio.muted = false;
      audio.volume = STAGE_BGM_VOLUME[this.currentStage];
      try {
        await audio.play();
        bgmStarted = true;
      } catch {
        bgmStarted = false;
      }
    }

    if (bgmStarted || (ctx && ctx.state === 'running')) {
      this.enabled = true;
      if (playConfirmTone) this.playCryoChime();
      this.emit();
      return true;
    }

    this.enabled = false;
    this.emit();
    this.attachUnlockListeners();
    return false;
  }

  public async setEnabled(next: boolean): Promise<boolean> {
    if (next) return this.startAudioEngine(true);

    this.userMuted = true;
    this.enabled = false;
    this.clearUnlockListeners();

    if (this.duckRestoreTimer !== null) {
      window.clearTimeout(this.duckRestoreTimer);
      this.duckRestoreTimer = null;
    }
    this.cancelVolumeRamp();

    if (this.bgmAudio) {
      this.bgmAudio.muted = true;
      if (!this.bgmAudio.paused) this.bgmAudio.pause();
    }

    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.0001, now, 0.06);
    }

    this.emit();
    return false;
  }

  public async toggle(): Promise<boolean> {
    return this.setEnabled(!this.enabled);
  }

  public setStageEnergy(stage: CountdownStage): void {
    this.currentStage = stage;
    if (!this.bgmAudio || !this.enabled || this.userMuted) return;
    if (this.duckRestoreTimer !== null) return;
    this.rampBgmVolume(STAGE_BGM_VOLUME[stage], 650);
  }

  /** Crystalline frost ping for UI confirm / target lock */
  public playCryoChime(): void {
    if (!this.ctx || !this.masterGain || !this.enabled) return;
    const now = this.ctx.currentTime;
    const notes = [1046.5, 1567.98];
    notes.forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + i * 0.055;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.09, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  /** Crisp tactical UI tap */
  public playUiTap(): void {
    if (!this.ctx || !this.masterGain || !this.enabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(920, now);
    osc.frequency.exponentialRampToValueAtTime(460, now + 0.032);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.055, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.038);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.042);
  }

  /** Radar-like cryo pulse tick during final 60s hyperdrive */
  public playHyperdriveTick(urgent = false): void {
    if (!this.ctx || !this.masterGain || !this.enabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(urgent ? 1760 : 1240, now);
    osc.frequency.exponentialRampToValueAtTime(urgent ? 620 : 480, now + 0.05);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(urgent ? 0.14 : 0.08, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  /** Deep cryo sub-bass pulse + high frost sonar ping on 10..1 */
  public playFinalCountdownHit(second: number): void {
    if (!this.ctx || !this.masterGain || !this.enabled) return;
    const now = this.ctx.currentTime;
    const step = 10 - Math.max(1, Math.min(10, second));

    const sub = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(125 + step * 5, now);
    sub.frequency.exponentialRampToValueAtTime(34, now + 0.35);
    subGain.gain.setValueAtTime(0.0001, now);
    subGain.gain.linearRampToValueAtTime(0.36, now + 0.01);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
    sub.connect(subGain);
    subGain.connect(this.masterGain);
    sub.start(now);
    sub.stop(now + 0.45);

    const sonar = this.ctx.createOscillator();
    const sGain = this.ctx.createGain();
    sonar.type = 'triangle';
    sonar.frequency.setValueAtTime(587.33 + step * 68, now);
    sGain.gain.setValueAtTime(0.0001, now);
    sGain.gain.linearRampToValueAtTime(0.18, now + 0.008);
    sGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
    sonar.connect(sGain);
    sGain.connect(this.masterGain);
    sonar.start(now);
    sonar.stop(now + 0.36);
  }

  /** Glacial cryo-lock sweep as all 25 profile-photo balls form the Battle Arc */
  public playAlignSweep(): void {
    if (!this.ctx || !this.masterGain || !this.enabled) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.9);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(420, now);
    filter.frequency.exponentialRampToValueAtTime(3400, now + 0.9);
    filter.Q.setValueAtTime(3.0, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.3);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.15);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 1.2);

    // High ice-crystal chime arpeggio
    [1046.5, 1318.5, 1567.98, 2093.0].forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + 0.72 + idx * 0.045;
      const c = this.ctx.createOscillator();
      const cg = this.ctx.createGain();
      c.type = 'sine';
      c.frequency.setValueAtTime(freq, t);
      cg.gain.setValueAtTime(0.0001, t);
      cg.gain.linearRampToValueAtTime(0.08, t + 0.01);
      cg.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
      c.connect(cg);
      cg.connect(this.masterGain);
      c.start(t);
      c.stop(t + 0.42);
    });
  }

  /** Crisp swoosh as incoming teammate drops into the 1v1 cryo duel pad */
  public playBattleStep(): void {
    if (!this.ctx || !this.masterGain || !this.enabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.085);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.06, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  /** Ice-Crystal Shatter + Cyber-Bass Impact on 1v1 Cryo Clash (ducks BGM briefly!) */
  public playBallCrash(isFinal = false): void {
    if (!this.enabled) return;
    this.duckBgmForImpact(isFinal);

    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const boost = isFinal ? 1.42 : 1.0;

    // 1. Cyber sub-bass shockwave punch
    const sub = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(isFinal ? 190 : 155, now);
    sub.frequency.exponentialRampToValueAtTime(isFinal ? 26 : 38, now + (isFinal ? 0.56 : 0.24));
    subGain.gain.setValueAtTime(0.0001, now);
    subGain.gain.linearRampToValueAtTime(Math.min(0.56, 0.35 * boost), now + 0.008);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + (isFinal ? 0.66 : 0.28));
    sub.connect(subGain);
    subGain.connect(this.masterGain);
    sub.start(now);
    sub.stop(now + (isFinal ? 0.7 : 0.3));

    // 2. High crystalline ice-shard pings (bright frosty harmonic shatter)
    const iceFreqs = isFinal ? [1680, 2340, 3120, 4180] : [1820, 2640, 3580];
    iceFreqs.forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const delay = idx * 0.018;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + delay);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.78, now + delay + (isFinal ? 0.38 : 0.17));
      gain.gain.setValueAtTime(0.0001, now + delay);
      gain.gain.linearRampToValueAtTime((0.095 / (idx * 0.55 + 1)) * boost, now + delay + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + (isFinal ? 0.42 : 0.19));
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now + delay);
      osc.stop(now + delay + (isFinal ? 0.45 : 0.21));
    });

    // 3. Sharp glacial ice-glass shatter crackle burst
    const shatterDur = isFinal ? 0.56 : 0.28;
    const bufferLen = Math.floor(this.ctx.sampleRate * shatterDur);
    const noiseBuffer = this.ctx.createBuffer(1, bufferLen, this.ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferLen; i++) {
      const p = i / bufferLen;
      const env = Math.pow(1 - p, 1.65);
      const crystalSpike = Math.random() > 0.64 ? 1.0 : 0.2;
      data[i] = (Math.random() * 2 - 1) * env * crystalSpike;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = noiseBuffer;

    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(isFinal ? 2800 : 3400, now);
    hp.Q.setValueAtTime(1.8, now);

    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, now);
    nGain.gain.linearRampToValueAtTime(Math.min(0.34, 0.22 * boost), now + 0.008);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + shatterDur);

    noise.connect(hp);
    hp.connect(nGain);
    nGain.connect(this.masterGain);
    noise.start(now);
  }

  /** Cryo-Crimson Supernova Fanfare Chord on Winner Coronation */
  public playWinnerFanfare(): void {
    if (!this.enabled) return;
    this.duckBgmForImpact(true);

    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    // Deep supernova drop
    const boom = this.ctx.createOscillator();
    const boomGain = this.ctx.createGain();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(160, now);
    boom.frequency.exponentialRampToValueAtTime(30, now + 0.72);
    boomGain.gain.setValueAtTime(0.0001, now);
    boomGain.gain.linearRampToValueAtTime(0.42, now + 0.015);
    boomGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.88);
    boom.connect(boomGain);
    boomGain.connect(this.masterGain);
    boom.start(now);
    boom.stop(now + 0.92);

    // Radiant crystalline E-major/add9 cyber-triumph chord
    const chord = [329.63, 415.3, 493.88, 659.25, 739.99, 987.77];
    chord.forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + i * 0.06;
      const osc = this.ctx.createOscillator();
      const shimmer = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);
      shimmer.type = 'triangle';
      shimmer.frequency.setValueAtTime(freq * 2, t);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(3800, t);
      filter.frequency.exponentialRampToValueAtTime(1350, t + 2.3);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.08, t + 0.045);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 2.4);

      osc.connect(filter);
      shimmer.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);

      osc.start(t);
      shimmer.start(t);
      osc.stop(t + 2.5);
      shimmer.stop(t + 2.5);
    });
  }
}

export const soundEngine = new SoundEngine();
