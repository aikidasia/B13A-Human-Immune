import type { HudSnapshot } from './types';

export interface UIActions {
  onStart: () => void;
  onRetry: () => void;
  onPause: () => void;
  onResume: () => void;
  onToggleMute: () => boolean;
  onFireSpecial: () => void;
}

export class UIController {
  private hudTop: HTMLElement;
  private hudBottom: HTMLElement;
  private hudWave: HTMLElement;
  private hudScore: HTMLElement;
  private hudComboPill: HTMLElement;
  private hudCombo: HTMLElement;
  private hudIntegrityVal: HTMLElement;
  private hudIntegrityFill: HTMLElement;
  private btnMute: HTMLButtonElement;
  private btnPause: HTMLButtonElement;
  private btnSpecial: HTMLButtonElement;
  private specialPips: HTMLElement;
  private specialKeyHint: HTMLElement;
  private controlHint: HTMLElement;
  private waveBanner: HTMLElement;
  private waveBannerTitle: HTMLElement;
  private waveBannerSub: HTMLElement;

  private overlayTitle: HTMLElement;
  private titleBestBadge: HTMLElement;
  private btnStart: HTMLButtonElement;

  private overlayPause: HTMLElement;
  private btnResume: HTMLButtonElement;
  private btnRestartPause: HTMLButtonElement;

  private overlayGameOver: HTMLElement;
  private gameoverRecordBadge: HTMLElement;
  private goScore: HTMLElement;
  private goBest: HTMLElement;
  private goWave: HTMLElement;
  private goShockwaves: HTMLElement;
  private btnRetry: HTMLButtonElement;

  private bannerTimer: number | null = null;
  private lastCombo = 1;
  private isTouch = false;

  constructor(actions: UIActions) {
    this.hudTop = document.getElementById('hud-top')!;
    this.hudBottom = document.getElementById('hud-bottom')!;
    this.hudWave = document.getElementById('hud-wave')!;
    this.hudScore = document.getElementById('hud-score')!;
    this.hudComboPill = document.getElementById('hud-combo-pill')!;
    this.hudCombo = document.getElementById('hud-combo')!;
    this.hudIntegrityVal = document.getElementById('hud-integrity-val')!;
    this.hudIntegrityFill = document.getElementById('hud-integrity-fill')!;
    this.btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
    this.btnPause = document.getElementById('btn-pause') as HTMLButtonElement;
    this.btnSpecial = document.getElementById('btn-special') as HTMLButtonElement;
    this.specialPips = document.getElementById('special-pips')!;
    this.specialKeyHint = document.getElementById('special-key-hint')!;
    this.controlHint = document.getElementById('control-hint')!;
    this.waveBanner = document.getElementById('wave-banner')!;
    this.waveBannerTitle = document.getElementById('wave-banner-title')!;
    this.waveBannerSub = document.getElementById('wave-banner-sub')!;

    this.overlayTitle = document.getElementById('overlay-title')!;
    this.titleBestBadge = document.getElementById('title-best-badge')!;
    this.btnStart = document.getElementById('btn-start') as HTMLButtonElement;

    this.overlayPause = document.getElementById('overlay-pause')!;
    this.btnResume = document.getElementById('btn-resume') as HTMLButtonElement;
    this.btnRestartPause = document.getElementById('btn-restart-pause') as HTMLButtonElement;

    this.overlayGameOver = document.getElementById('overlay-gameover')!;
    this.gameoverRecordBadge = document.getElementById('gameover-record-badge')!;
    this.goScore = document.getElementById('go-score')!;
    this.goBest = document.getElementById('go-best')!;
    this.goWave = document.getElementById('go-wave')!;
    this.goShockwaves = document.getElementById('go-shockwaves')!;
    this.btnRetry = document.getElementById('btn-retry') as HTMLButtonElement;

    this.isTouch = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    this.updateDeviceCopy();

    window.addEventListener('touchstart', () => {
      if (!this.isTouch) {
        this.isTouch = true;
        this.updateDeviceCopy();
      }
    }, { passive: true, once: true });

    this.btnStart.addEventListener('click', (e) => {
      e.stopPropagation();
      actions.onStart();
    });

    this.btnRetry.addEventListener('click', (e) => {
      e.stopPropagation();
      actions.onRetry();
    });

    this.btnPause.addEventListener('click', (e) => {
      e.stopPropagation();
      actions.onPause();
    });

    this.btnResume.addEventListener('click', (e) => {
      e.stopPropagation();
      actions.onResume();
    });

    this.btnRestartPause.addEventListener('click', (e) => {
      e.stopPropagation();
      actions.onRetry();
    });

    this.btnMute.addEventListener('click', (e) => {
      e.stopPropagation();
      const muted = actions.onToggleMute();
      this.setMutedState(muted);
    });

    this.btnSpecial.addEventListener('click', (e) => {
      e.stopPropagation();
      actions.onFireSpecial();
    });
  }

  private updateDeviceCopy(): void {
    if (this.isTouch) {
      this.controlHint.textContent = 'Drag to Aim & Release to Fire • Tap Plasma Wave';
      this.specialKeyHint.textContent = 'TAP';
    } else {
      this.controlHint.textContent = 'Aim & Click to Fire • Space / Right-Click: Plasma Wave';
      this.specialKeyHint.textContent = 'SPACE';
    }
  }

  setMutedState(muted: boolean): void {
    this.btnMute.textContent = muted ? 'SFX OFF' : 'SFX ON';
  }

  fadeControlHint(): void {
    this.controlHint.classList.add('faded');
  }

  showWaveBanner(title: string, subtitle: string): void {
    this.waveBannerTitle.textContent = title;
    this.waveBannerSub.textContent = subtitle;
    this.waveBanner.classList.add('show');
    if (this.bannerTimer !== null) {
      window.clearTimeout(this.bannerTimer);
      this.bannerTimer = null;
    }
  }

  hideWaveBanner(): void {
    this.waveBanner.classList.remove('show');
    if (this.bannerTimer !== null) {
      window.clearTimeout(this.bannerTimer);
      this.bannerTimer = null;
    }
  }

  update(snapshot: HudSnapshot): void {
    const isPlaying = snapshot.screen === 'playing';
    const isPaused = snapshot.screen === 'paused';
    const isTitle = snapshot.screen === 'title';
    const isGameOver = snapshot.screen === 'gameover';

    this.overlayTitle.classList.toggle('visible', isTitle);
    this.overlayPause.classList.toggle('visible', isPaused);
    this.overlayGameOver.classList.toggle('visible', isGameOver);
    this.hudTop.classList.toggle('visible', isPlaying || isPaused);
    this.hudBottom.classList.toggle('visible', isPlaying || isPaused);

    if (snapshot.bestScore > 0) {
      this.titleBestBadge.textContent = `BEST SCORE: ${snapshot.bestScore.toLocaleString()}`;
      this.titleBestBadge.classList.remove('hidden');
    } else {
      this.titleBestBadge.classList.add('hidden');
    }

    this.hudWave.textContent = String(snapshot.wave);
    this.hudScore.textContent = snapshot.score.toLocaleString();

    if (snapshot.combo > 1) {
      this.hudComboPill.classList.remove('hidden');
      this.hudCombo.textContent = `x${snapshot.combo}`;
      if (snapshot.combo !== this.lastCombo) {
        this.hudComboPill.classList.add('pop');
        window.setTimeout(() => this.hudComboPill.classList.remove('pop'), 150);
      }
    } else {
      this.hudComboPill.classList.add('hidden');
    }
    this.lastCombo = snapshot.combo;

    const pct = Math.max(0, Math.min(100, Math.round((snapshot.hostIntegrity / snapshot.maxIntegrity) * 100)));
    this.hudIntegrityVal.textContent = `${pct}%`;
    this.hudIntegrityFill.style.width = `${pct}%`;
    this.hudIntegrityFill.classList.toggle('low', pct <= 40);

    // Special ammo pips
    const pips = this.specialPips.children;
    for (let i = 0; i < pips.length; i++) {
      pips[i].classList.toggle('filled', i < snapshot.specialAmmo);
    }
    const hasSpecial = snapshot.specialAmmo > 0;
    this.btnSpecial.disabled = !hasSpecial;
    this.btnSpecial.classList.toggle('ready', hasSpecial);

    if (isGameOver) {
      this.goScore.textContent = snapshot.score.toLocaleString();
      this.goBest.textContent = snapshot.bestScore.toLocaleString();
      this.goWave.textContent = String(snapshot.wave);
      this.goShockwaves.textContent = String(snapshot.shockwavesTriggered);
      this.gameoverRecordBadge.classList.toggle('hidden', !snapshot.isNewRecord);
    }
  }
}
