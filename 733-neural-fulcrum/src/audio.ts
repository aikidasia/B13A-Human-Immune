import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

const SFX_TRACKS: Record<string, string> = {
  bgm: 'assets/audio/bgm_neural.mp3',
  recovery: 'assets/audio/sfx_recovery.wav',
  deflect: 'assets/audio/sfx_deflect.wav',
  stress_hit: 'assets/audio/sfx_stress_hit.wav',
  notify: 'assets/audio/sfx_notify.wav',
  dismiss: 'assets/audio/sfx_dismiss.wav',
  caffeine: 'assets/audio/sfx_caffeine.wav',
  freeze: 'assets/audio/sfx_freeze.wav',
  breath: 'assets/audio/sfx_breath.wav',
  win: 'assets/audio/sfx_win.wav',
  gameover: 'assets/audio/sfx_gameover.wav',
};

export class NeuralAudio {
  private manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;
  private tensionOsc1: OscillatorNode | null = null;
  private tensionOsc2: OscillatorNode | null = null;
  private tensionGain: GainNode | null = null;
  private tensionFilter: BiquadFilterNode | null = null;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.42,
      sfxVolume: 0.68,
      muteStorageKey: 'neural_fulcrum_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  async unlockAndStart(): Promise<void> {
    this.manager.unlock();
    if (!this.loaded) {
      this.loaded = true;
      await this.manager.load(SFX_TRACKS);
    }
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.45, fadeMs: 600 });
      this.initTensionLayer();
    }
  }

  private initTensionLayer(): void {
    const ctx = this.manager.context;
    const bgmBus = this.manager.bgmGain;
    if (!ctx || !bgmBus || this.tensionGain) return;

    try {
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 240;
      filter.Q.value = 2.5;

      const gain = ctx.createGain();
      gain.gain.value = 0.0001;

      const osc1 = ctx.createOscillator();
      osc1.type = 'sawtooth';
      osc1.frequency.value = 73.42; // D2

      const osc2 = ctx.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.value = 110.0; // A2 subtle fifth tension

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(bgmBus);

      osc1.start();
      osc2.start();

      this.tensionOsc1 = osc1;
      this.tensionOsc2 = osc2;
      this.tensionFilter = filter;
      this.tensionGain = gain;
    } catch {
      // Ignore WebAudio context limitations in headless environments
    }
  }

  /** Smoothly layers subtle harmonic tension as stress rises above 45% */
  setStressTension(stress01: number, brainFreeze: boolean): void {
    const ctx = this.manager.context;
    if (!ctx || !this.tensionGain || !this.tensionFilter) return;
    const now = ctx.currentTime;
    const intensity = Math.max(0, (stress01 - 0.42) / 0.58);
    const targetGain = brainFreeze ? 0.14 : intensity * 0.095;
    const targetCutoff = brainFreeze ? 620 : 180 + intensity * 380;
    this.tensionGain.gain.setTargetAtTime(Math.max(0.0001, targetGain), now, 0.18);
    this.tensionFilter.frequency.setTargetAtTime(targetCutoff, now, 0.18);
  }

  play(key: keyof typeof SFX_TRACKS, opts?: { volume?: number; rate?: number; jitter?: number }): void {
    if (!this.loaded) return;
    this.manager.playSfx(key, opts);
  }

  toggleMute(): boolean {
    return this.manager.toggleMute();
  }

  isMuted(): boolean {
    return this.manager.isMuted();
  }

  dispose(): void {
    try {
      this.tensionOsc1?.stop();
      this.tensionOsc2?.stop();
    } catch {
      // noop
    }
    this.tensionOsc1 = null;
    this.tensionOsc2 = null;
    this.tensionGain = null;
    this.tensionFilter = null;
    this.manager.dispose();
  }
}
