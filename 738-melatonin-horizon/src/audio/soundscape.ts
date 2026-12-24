import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

/**
 * Adaptive procedural Web Audio soundscape & tactile SFX for Melatonin Horizon.
 * Connected directly to `@pillowfort/web-kit/audio`'s context, bgmGain, and sfxGain
 * so gesture unlock, mute persistence, and volume routing work reliably everywhere.
 *
 * Ambient music shifts dynamically with alignment & fatigue:
 * - High fatigue / misalignment -> sluggish (~50 BPM), warm-dark low-pass, slightly detuned groggy pulse
 * - Aligned / clear -> bright (~88 BPM), crystalline pentatonic harmonic pulse
 */
export class Soundscape {
  readonly manager: AudioManager;
  private pulseTimer: number | null = null;
  private stepIndex = 0;
  private running = false;

  // Live musical parameters (0..1)
  private alignmentFactor = 0.65;
  private fatigueFactor = 0.25;
  private lastTickTime = 0;

  // Warm Lydian/Major9 intervals for sunrise-to-starlight mood
  private readonly alignedNotes = [261.63, 329.63, 392.0, 493.88, 587.33, 493.88, 392.0, 329.63];
  private readonly groggyNotes = [220.0, 261.63, 293.66, 329.63, 261.63, 220.0, 196.0, 220.0];

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.42,
      sfxVolume: 0.65,
      muteStorageKey: 'melatonin_horizon_muted',
    });
  }

  unlock(): void {
    this.manager.unlock();
    if (!this.running) {
      this.startAmbientLoop();
    }
  }

  isMuted(): boolean {
    return this.manager.isMuted();
  }

  toggleMute(): boolean {
    this.manager.unlock();
    const muted = this.manager.toggleMute();
    if (!muted && !this.running) {
      this.startAmbientLoop();
    }
    return muted;
  }

  /** Update ambient tempo/warmth smoothly from current circadian alignment & social jet lag */
  setMood(alignmentPct: number, socialJetLag: number): void {
    this.alignmentFactor = Math.max(0, Math.min(1, alignmentPct / 100));
    this.fatigueFactor = Math.max(0, Math.min(1, socialJetLag / 100));
  }

  private startAmbientLoop(): void {
    if (this.running) return;
    this.running = true;
    this.scheduleNextPulse();
  }

  private scheduleNextPulse(): void {
    if (!this.running) return;
    // Tempo drops into sluggish groggy cadence (~50 BPM) under fatigue/misalignment,
    // and brightens into an alert harmonic pulse (~88 BPM) when aligned.
    const clarity = Math.max(0, Math.min(1, this.alignmentFactor * 0.7 + (1 - this.fatigueFactor) * 0.3));
    const bpm = 48 + clarity * 42;
    const stepMs = (60 / bpm) * 1000 * 0.5; // eighth-note pulse

    this.playAmbientPulse(clarity);
    this.pulseTimer = window.setTimeout(() => {
      this.scheduleNextPulse();
    }, stepMs);
  }

  private playAmbientPulse(clarity: number): void {
    const ctx = this.manager.context;
    const bgmGain = this.manager.bgmGain;
    if (!ctx || !bgmGain || ctx.state !== 'running' || this.manager.isMuted()) return;

    const now = ctx.currentTime;
    const idx = this.stepIndex % 8;
    this.stepIndex++;

    const notes = clarity < 0.42 ? this.groggyNotes : this.alignedNotes;
    const baseFreq = notes[idx];

    // Subtle groggy pitch droop when fatigued
    const detuneCents = (1 - clarity) * -18 * (idx % 2 === 0 ? 1 : -0.6);

    // 1. Soft harmonic bell / plucked pulse
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = clarity > 0.55 ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.detune.setValueAtTime(detuneCents, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(340 + clarity * 1650, now);
    filter.Q.setValueAtTime(1.2, now);

    const amp = 0.09 + clarity * 0.05;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(amp, now + 0.04 + (1 - clarity) * 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.85 + (1 - clarity) * 0.45);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(bgmGain);

    osc.start(now);
    osc.stop(now + 1.4);

    // 2. Warm sub-pad chord on every 4th step
    if (idx % 4 === 0) {
      const padFreq = idx === 0 ? (clarity < 0.42 ? 110 : 130.81) : (clarity < 0.42 ? 98 : 146.83);
      const padOsc = ctx.createOscillator();
      const padFilter = ctx.createBiquadFilter();
      const padGain = ctx.createGain();

      padOsc.type = 'sine';
      padOsc.frequency.setValueAtTime(padFreq, now);
      padOsc.detune.setValueAtTime(detuneCents * 0.5, now);

      padFilter.type = 'lowpass';
      padFilter.frequency.setValueAtTime(240 + clarity * 380, now);

      padGain.gain.setValueAtTime(0.0001, now);
      padGain.gain.linearRampToValueAtTime(0.11, now + 0.35);
      padGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);

      padOsc.connect(padFilter);
      padFilter.connect(padGain);
      padGain.connect(bgmGain);

      padOsc.start(now);
      padOsc.stop(now + 2.5);
    }
  }

  /** Crisp horological wooden/glass tick when dragging or stepping a dial token */
  playDialTick(pitchBoost = 0): void {
    const ctx = this.manager.context;
    const sfxGain = this.manager.sfxGain;
    if (!ctx || !sfxGain || ctx.state !== 'running' || this.manager.isMuted()) return;

    const now = ctx.currentTime;
    if (now - this.lastTickTime < 0.045) return;
    this.lastTickTime = now;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const f = 680 + pitchBoost * 180;
    osc.frequency.setValueAtTime(f, now);
    osc.frequency.exponentialRampToValueAtTime(f * 0.55, now + 0.032);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.038);

    osc.connect(gain);
    gain.connect(sfxGain);
    osc.start(now);
    osc.stop(now + 0.042);
  }

  /** Toggle click for enabling/disabling caffeine or night phone */
  playToggle(active: boolean): void {
    const ctx = this.manager.context;
    const sfxGain = this.manager.sfxGain;
    if (!ctx || !sfxGain || ctx.state !== 'running' || this.manager.isMuted()) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(active ? 440 : 520, now);
    osc.frequency.exponentialRampToValueAtTime(active ? 660 : 340, now + 0.09);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.2, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);

    osc.connect(gain);
    gain.connect(sfxGain);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  /** Luminous shimmering photon chime when morning blue-sky light hits the retina */
  playPhotonChime(): void {
    const ctx = this.manager.context;
    const sfxGain = this.manager.sfxGain;
    if (!ctx || !sfxGain || ctx.state !== 'running' || this.manager.isMuted()) return;

    const now = ctx.currentTime;
    const freqs = [587.33, 880.0, 1174.66];
    freqs.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.055;
      osc.frequency.setValueAtTime(f, t);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.16 - i * 0.03, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.72);

      osc.connect(gain);
      gain.connect(sfxGain);
      osc.start(t);
      osc.stop(t + 0.76);
    });
  }

  /** Sharp electric-blue interference pulse when midnight phone tricks the retina */
  playPhoneGlareWarning(): void {
    const ctx = this.manager.context;
    const sfxGain = this.manager.sfxGain;
    if (!ctx || !sfxGain || ctx.state !== 'running' || this.manager.isMuted()) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(310, now);
    osc.frequency.linearRampToValueAtTime(220, now + 0.24);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(920, now);
    filter.Q.setValueAtTime(3.2, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(sfxGain);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  /** Warm resolving chord when a day finishes or a scenario is won */
  playDayComplete(good: boolean): void {
    const ctx = this.manager.context;
    const sfxGain = this.manager.sfxGain;
    if (!ctx || !sfxGain || ctx.state !== 'running' || this.manager.isMuted()) return;

    const now = ctx.currentTime;
    const chord = good ? [392.0, 493.88, 587.33, 783.99] : [329.63, 311.13, 261.63];
    chord.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.065;
      osc.frequency.setValueAtTime(f, t);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.14, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.85);

      osc.connect(gain);
      gain.connect(sfxGain);
      osc.start(t);
      osc.stop(t + 0.9);
    });
  }

  dispose(): void {
    this.running = false;
    if (this.pulseTimer !== null) {
      window.clearTimeout(this.pulseTimer);
      this.pulseTimer = null;
    }
    this.manager.dispose();
  }
}
