import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class PlantAudio {
  private readonly audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;
  private humOsc: OscillatorNode | null = null;
  private humGain: GainNode | null = null;

  constructor(initialMuted = false) {
    this.audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.65,
      muted: initialMuted,
      muteStorageKey: 'proton_turbine_plant_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.audio.load({
      bgm: 'assets/audio/bgm_plant.mp3',
      fuel: 'assets/audio/sfx_fuel.wav',
      turbine_boost: 'assets/audio/sfx_turbine_boost.wav',
      steam: 'assets/audio/sfx_steam.wav',
      coolant: 'assets/audio/sfx_coolant.wav',
      antioxidant: 'assets/audio/sfx_antioxidant.wav',
      spark: 'assets/audio/sfx_spark.wav',
      atp_burst: 'assets/audio/sfx_atp_burst.wav',
      warning: 'assets/audio/sfx_warning.wav',
      shift_clear: 'assets/audio/sfx_shift_clear.wav',
      gameover: 'assets/audio/sfx_gameover.wav',
      click: 'assets/audio/sfx_click.wav',
    });
  }

  unlockAndStartBgm(): void {
    this.audio.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 500 });
    }
    this.ensureTurbineHum();
  }

  private ensureTurbineHum(): void {
    if (this.humOsc || !this.audio.context || !this.audio.sfxGain) return;
    try {
      const ctx = this.audio.context;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = 88;
      filter.type = 'lowpass';
      filter.frequency.value = 260;
      gain.gain.value = 0.0;
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.audio.sfxGain);
      osc.start();
      this.humOsc = osc;
      this.humGain = gain;
    } catch {
      // Ignore if audio context is suspended or unavailable in headless mode
    }
  }

  updateTurbineHum(avgRpm: number, active: boolean): void {
    if (!this.humOsc || !this.humGain || !this.audio.context) return;
    const now = this.audio.context.currentTime;
    const targetFreq = 72 + avgRpm * 145;
    const targetVol = active && !this.audio.isMuted() ? Math.min(0.09, 0.015 + avgRpm * 0.075) : 0;
    this.humOsc.frequency.setTargetAtTime(targetFreq, now, 0.08);
    this.humGain.gain.setTargetAtTime(targetVol, now, 0.1);
  }

  play(key: string, opts?: { volume?: number; rate?: number; jitter?: number }): void {
    this.audio.playSfx(key, opts);
  }

  toggleMute(): boolean {
    this.audio.toggleMute();
    return this.audio.isMuted();
  }

  isMuted(): boolean {
    return this.audio.isMuted();
  }

  dispose(): void {
    try {
      this.humOsc?.stop();
    } catch {
      // noop
    }
    this.humOsc = null;
    this.humGain = null;
    this.audio.dispose();
  }
}
