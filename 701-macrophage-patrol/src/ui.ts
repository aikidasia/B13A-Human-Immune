import { FLARE_STAMINA_COST } from './config';
import type { GameStateSnapshot } from './types';

export interface HudCallbacks {
  onStart: () => void;
  onRestart: () => void;
  onPause: () => void;
  onResume: () => void;
  onFlare: () => void;
  onToggleMute: () => boolean;
}

export class HudUI {
  private readonly hudTop = document.getElementById('hud-top')!;
  private readonly hudBottom = document.getElementById('hud-bottom')!;
  private readonly pillVitals = document.getElementById('pill-vitals')!;
  private readonly healthVal = document.getElementById('hud-health-val')!;
  private readonly healthFill = document.getElementById('health-fill')!;
  private readonly staminaVal = document.getElementById('hud-stamina-val')!;
  private readonly staminaFill = document.getElementById('stamina-fill')!;
  private readonly waveEl = document.getElementById('hud-wave')!;
  private readonly bacteriaEl = document.getElementById('hud-bacteria')!;
  private readonly tempEl = document.getElementById('hud-temp')!;
  private readonly scoreEl = document.getElementById('hud-score')!;

  private readonly btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
  private readonly btnPause = document.getElementById('btn-pause') as HTMLButtonElement;
  private readonly btnFlare = document.getElementById('btn-flare') as HTMLButtonElement;
  private readonly flareSub = document.getElementById('flare-sub')!;
  private readonly statusBanner = document.getElementById('status-banner')!;

  private readonly overlayTitle = document.getElementById('overlay-title')!;
  private readonly overlayPause = document.getElementById('overlay-pause')!;
  private readonly overlayGameOver = document.getElementById('overlay-gameover')!;

  private readonly btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  private readonly btnResume = document.getElementById('btn-resume') as HTMLButtonElement;
  private readonly btnPauseRestart = document.getElementById('btn-pause-restart') as HTMLButtonElement;
  private readonly btnRestart = document.getElementById('btn-restart') as HTMLButtonElement;

  private readonly titleBest = document.getElementById('title-best')!;
  private readonly titleBestScore = document.getElementById('title-best-score')!;
  private readonly titleBestWave = document.getElementById('title-best-wave')!;

  private readonly overScore = document.getElementById('over-score')!;
  private readonly overWave = document.getElementById('over-wave')!;
  private readonly overEngulfed = document.getElementById('over-engulfed')!;
  private readonly overBestScore = document.getElementById('over-best-score')!;
  private readonly overBestWave = document.getElementById('over-best-wave')!;

  private readonly isCoarsePointer: boolean;
  private bannerTimeout: number | null = null;
  private ready = false;

  constructor(callbacks: HudCallbacks, initialMuted: boolean) {
    this.isCoarsePointer = window.matchMedia?.('(pointer: coarse)')?.matches ?? false;
    this.applyDeviceCopy();
    this.setMuteIcon(initialMuted);

    // Gate start button until scene is ready
    this.btnStart.disabled = true;

    this.btnStart.addEventListener('click', () => {
      if (!this.ready) return;
      callbacks.onStart();
    });

    this.btnResume.addEventListener('click', () => callbacks.onResume());
    this.btnPauseRestart.addEventListener('click', () => callbacks.onRestart());
    this.btnRestart.addEventListener('click', () => callbacks.onRestart());

    this.btnPause.addEventListener('click', () => callbacks.onPause());
    this.btnMute.addEventListener('click', () => {
      const muted = callbacks.onToggleMute();
      this.setMuteIcon(muted);
    });

    const triggerFlare = (ev: Event) => {
      ev.stopPropagation();
      callbacks.onFlare();
    };
    this.btnFlare.addEventListener('pointerdown', triggerFlare);
  }

  private applyDeviceCopy(): void {
    const moveDesc = document.getElementById('ctrl-move-desc');
    const flareDesc = document.getElementById('ctrl-flare-desc');
    if (this.isCoarsePointer) {
      if (moveDesc) moveDesc.textContent = 'Drag or tap anywhere on the tissue grid to steer your Macrophage.';
      if (flareDesc) flareDesc.textContent = 'Tap the golden FLARE button to summon fast bloodstream reinforcements.';
    }
  }

  public markReady(): void {
    this.ready = true;
    this.btnStart.disabled = false;
  }

  public setMuteIcon(muted: boolean): void {
    const onIcon = document.getElementById('icon-sound-on');
    const offIcon = document.getElementById('icon-sound-off');
    if (onIcon && offIcon) {
      onIcon.classList.toggle('hidden', muted);
      offIcon.classList.toggle('hidden', !muted);
    }
  }

  public showBanner(text: string, variant: 'wave' | 'fever' | 'heal', durationMs = 2400): void {
    if (this.bannerTimeout !== null) {
      window.clearTimeout(this.bannerTimeout);
      this.bannerTimeout = null;
    }
    this.statusBanner.textContent = text;
    this.statusBanner.className = `${variant} visible`;
    this.bannerTimeout = window.setTimeout(() => {
      this.statusBanner.classList.remove('visible');
      this.bannerTimeout = null;
    }, durationMs);
  }

  public hideBanner(): void {
    if (this.bannerTimeout !== null) {
      window.clearTimeout(this.bannerTimeout);
      this.bannerTimeout = null;
    }
    this.statusBanner.classList.remove('visible');
  }

  public sync(state: GameStateSnapshot): void {
    const isTitle = state.screen === 'title';
    const isPaused = state.screen === 'paused';
    const isGameOver = state.screen === 'gameover';
    const showHud = state.screen === 'playing' || isPaused;

    this.overlayTitle.classList.toggle('hidden', !isTitle);
    this.overlayPause.classList.toggle('hidden', !isPaused);
    this.overlayGameOver.classList.toggle('hidden', !isGameOver);
    this.hudTop.classList.toggle('hidden', !showHud);
    this.hudBottom.classList.toggle('hidden', !showHud);

    if (state.highScore > 0) {
      this.titleBest.classList.remove('hidden');
      this.titleBestScore.textContent = String(state.highScore);
      this.titleBestWave.textContent = String(state.bestWave);
    }

    if (isGameOver) {
      this.overScore.textContent = String(state.score);
      this.overWave.textContent = String(state.wave);
      this.overEngulfed.textContent = String(state.engulfedTotal);
      this.overBestScore.textContent = String(state.highScore);
      this.overBestWave.textContent = String(state.bestWave);
    }

    if (!showHud) return;

    const hpPct = Math.max(0, Math.min(100, Math.round((state.health / state.maxHealth) * 100)));
    const stamPct = Math.max(0, Math.min(100, Math.round((state.stamina / state.maxStamina) * 100)));

    this.healthVal.textContent = `${hpPct}%`;
    this.healthFill.style.width = `${hpPct}%`;

    this.staminaVal.textContent = state.player.exhausted ? 'LOW!' : `${Math.round(state.stamina)}`;
    this.staminaFill.style.width = `${stamPct}%`;
    this.staminaFill.classList.toggle('exhausted', state.player.exhausted || state.player.inToxic);

    this.pillVitals.classList.toggle('fever-alert', state.feverActive);

    this.waveEl.textContent = String(state.wave);
    this.bacteriaEl.textContent = String(state.bacteriaCount);
    this.tempEl.textContent = `${state.temperature.toFixed(1)}°C`;
    this.tempEl.style.color = state.feverActive ? '#ff6b6b' : '#ffffff';
    this.scoreEl.textContent = String(state.score);

    // Flare button status
    const canFlare = state.flareReady && state.screen === 'playing';
    this.btnFlare.disabled = !canFlare;
    if (state.flareCooldown > 0.05) {
      this.flareSub.textContent = `RECHARGE ${state.flareCooldown.toFixed(1)}s`;
    } else if (state.stamina < FLARE_STAMINA_COST) {
      this.flareSub.textContent = `NEED ${FLARE_STAMINA_COST} STAMINA`;
    } else {
      this.flareSub.textContent = this.isCoarsePointer
        ? `TAP • ${FLARE_STAMINA_COST} STAMINA`
        : `SPACE • ${FLARE_STAMINA_COST} STAMINA`;
    }
  }
}
