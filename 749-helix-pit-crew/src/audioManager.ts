import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class AudioController {
  private audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.62,
      muteStorageKey: 'helix_pit_crew_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.audio.load({
      bgm: 'assets/audio/bgm_helix.mp3',
      select: 'assets/audio/sfx_select.wav',
      dispatch: 'assets/audio/sfx_dispatch.wav',
      repair: 'assets/audio/sfx_repair.wav',
      wrong: 'assets/audio/sfx_wrong_tool.wav',
      mutation: 'assets/audio/sfx_mutation.wav',
      alarm: 'assets/audio/sfx_alarm.wav',
      flare: 'assets/audio/sfx_flare.wav',
      shield: 'assets/audio/sfx_shield.wav',
      vent: 'assets/audio/sfx_vent.wav',
      cycle: 'assets/audio/sfx_cycle_complete.wav',
    });
  }

  unlockAndStartBgm(): void {
    this.audio.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  }

  toggleMute(): boolean {
    this.audio.unlock();
    return this.audio.toggleMute();
  }

  isMuted(): boolean {
    return this.audio.isMuted();
  }

  playSelect(): void {
    this.audio.playSfx('select', { volume: 0.5, rate: 1.0, jitter: 0.04 });
  }

  playDispatch(toolIndex: number): void {
    const rate = 0.94 + toolIndex * 0.1;
    this.audio.playSfx('dispatch', { volume: 0.52, rate, jitter: 0.03 });
  }

  /**
   * Upward-pitch chime synchronized with the smooth genome integrity bar fill.
   */
  playRepairComplete(streak: number, integrityRatio: number): void {
    const streakBoost = Math.min(streak, 10) * 0.045;
    const integrityBoost = integrityRatio * 0.14;
    const rate = Math.min(1.62, 0.94 + streakBoost + integrityBoost);
    this.audio.playSfx('repair', { volume: 0.72, rate, minGapMs: 60 });
  }

  playWrongTool(): void {
    this.audio.playSfx('wrong', { volume: 0.58, rate: 1.0 });
  }

  playMutation(): void {
    this.audio.playSfx('mutation', { volume: 0.75, rate: 1.0 });
  }

  playAlarm(): void {
    this.audio.playSfx('alarm', { volume: 0.65, rate: 1.0 });
  }

  playFlare(): void {
    this.audio.playSfx('flare', { volume: 0.62, rate: 1.0 });
  }

  playShield(): void {
    this.audio.playSfx('shield', { volume: 0.72, rate: 1.0 });
  }

  playVent(heatRatio: number): void {
    const rate = 0.9 + (1 - heatRatio) * 0.35;
    this.audio.playSfx('vent', { volume: 0.68, rate, minGapMs: 40 });
  }

  playCycleComplete(): void {
    this.audio.playSfx('cycle', { volume: 0.76, rate: 1.0 });
  }

  dispose(): void {
    this.audio.dispose();
  }
}
