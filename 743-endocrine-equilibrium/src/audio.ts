import { createAudio, AudioManager } from '@pillowfort/web-kit/audio';

const TRACKS: Record<string, string> = {
  bgm: 'assets/audio/lab_bgm.mp3',
  pulse_down: 'assets/audio/pulse_down.wav',
  pulse_up: 'assets/audio/pulse_up.wav',
  deliver: 'assets/audio/deliver.wav',
  clamp_on: 'assets/audio/clamp_on.wav',
  clamp_off: 'assets/audio/clamp_off.wav',
  rhythm_perfect: 'assets/audio/rhythm_perfect.wav',
  rhythm_miss: 'assets/audio/rhythm_miss.wav',
  event_alert: 'assets/audio/event_alert.wav',
  stress_spike: 'assets/audio/stress_spike.wav',
  warning_tick: 'assets/audio/warning_tick.wav',
  ui_click: 'assets/audio/ui_click.wav',
};

export class LabAudio {
  private readonly manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.65,
      muteStorageKey: 'endocrine_equilibrium_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    try {
      await this.manager.load(TRACKS);
    } catch {
      // Non-fatal in headless or restricted environments
    }
  }

  public unlockAndStartBgm(): void {
    this.manager.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  }

  public isMuted(): boolean {
    return this.manager.isMuted();
  }

  public toggleMute(): boolean {
    this.manager.unlock();
    this.manager.toggleMute();
    if (!this.manager.isMuted() && !this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 400 });
    }
    return this.manager.isMuted();
  }

  public playPulse(direction: -1 | 1): void {
    this.manager.playSfx(direction < 0 ? 'pulse_down' : 'pulse_up', {
      volume: 0.65,
      jitter: 0.06,
      minGapMs: 45,
    });
  }

  public playDeliver(): void {
    this.manager.playSfx('deliver', { volume: 0.45, jitter: 0.08, minGapMs: 55 });
  }

  public playClamp(active: boolean): void {
    this.manager.playSfx(active ? 'clamp_on' : 'clamp_off', {
      volume: 0.72,
      jitter: 0.04,
      minGapMs: 50,
    });
  }

  public playRhythm(perfect: boolean): void {
    this.manager.playSfx(perfect ? 'rhythm_perfect' : 'rhythm_miss', {
      volume: perfect ? 0.75 : 0.5,
      rate: perfect ? 1.0 : 0.96,
      minGapMs: 70,
    });
  }

  public playEventAlert(isStress: boolean): void {
    this.manager.playSfx(isStress ? 'stress_spike' : 'event_alert', {
      volume: isStress ? 0.82 : 0.68,
      minGapMs: 120,
    });
  }

  public playWarningTick(): void {
    this.manager.playSfx('warning_tick', { volume: 0.45, minGapMs: 650 });
  }

  public playClick(): void {
    this.manager.playSfx('ui_click', { volume: 0.55, minGapMs: 40 });
  }

  public dispose(): void {
    this.manager.dispose();
  }
}
