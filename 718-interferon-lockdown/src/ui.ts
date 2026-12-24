import EventEmitter from 'eventemitter3';
import { HudSnapshot } from './types';

export interface UiCallbacks {
  onStart: () => void;
  onNextSector: () => void;
  onRetrySector: () => void;
  onRestartCampaign: () => void;
  onTogglePause: () => void;
  onToggleMute: () => void;
  onTriggerAlarm: () => void;
}

export class UIOverlay {
  private hudTop = document.getElementById('hud-top')!;
  private hudBottom = document.getElementById('hud-bottom')!;
  private hudSector = document.getElementById('hud-sector')!;
  private hudBreaches = document.getElementById('hud-breaches')!;
  private hudIfnVal = document.getElementById('hud-ifn-val')!;
  private hudIfnBar = document.getElementById('hud-ifn-bar')!;
  private hudViralVal = document.getElementById('hud-viral-val')!;
  private hudViralBar = document.getElementById('hud-viral-bar')!;
  private hudIntegrity = document.getElementById('hud-integrity')!;
  private hudScore = document.getElementById('hud-score')!;
  private hudHint = document.getElementById('hud-hint')!;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
  private btnPause = document.getElementById('btn-pause') as HTMLButtonElement;
  private btnAlarm = document.getElementById('btn-alarm') as HTMLButtonElement;

  private overlayTitle = document.getElementById('overlay-title')!;
  private overlayPause = document.getElementById('overlay-pause')!;
  private overlayClear = document.getElementById('overlay-clear')!;
  private overlayEnd = document.getElementById('overlay-end')!;

  private clearTitle = document.getElementById('clear-title')!;
  private clearSubtitle = document.getElementById('clear-subtitle')!;
  private clearScore = document.getElementById('clear-score')!;
  private clearIntact = document.getElementById('clear-intact')!;
  private clearBest = document.getElementById('clear-best')!;

  private endCard = document.getElementById('end-card')!;
  private endEyebrow = document.getElementById('end-eyebrow')!;
  private endTitle = document.getElementById('end-title')!;
  private endSubtitle = document.getElementById('end-subtitle')!;
  private endScore = document.getElementById('end-score')!;
  private endBest = document.getElementById('end-best')!;
  private endSector = document.getElementById('end-sector')!;
  private btnRetry = document.getElementById('btn-retry') as HTMLButtonElement;

  private amberFlashEl = document.getElementById('amber-flash')!;
  private eventBannerEl = document.getElementById('event-banner')!;

  private bannerTimer: number | null = null;
  private flashTimer: number | null = null;

  constructor(private bus: EventEmitter, private callbacks: UiCallbacks) {
    this.bindButtons();
    this.updateDeviceHint();

    this.bus.on('hud', (snap: HudSnapshot) => this.render(snap));
    this.bus.on('banner', (payload: { text: string; tone?: 'amber' | 'danger' | 'lime' }) => {
      this.showBanner(payload.text, payload.tone ?? 'amber');
    });
    this.bus.on('amberFlash', (mode: 'throb' | 'secured' | 'off') => {
      this.triggerAmberFlash(mode);
    });
  }

  private bindButtons(): void {
    const startBtn = document.getElementById('btn-start')!;
    startBtn.addEventListener('click', () => this.callbacks.onStart());

    document.getElementById('btn-next-sector')!.addEventListener('click', () => {
      this.callbacks.onNextSector();
    });

    this.btnRetry.addEventListener('click', () => this.callbacks.onRetrySector());

    document.getElementById('btn-restart-all')!.addEventListener('click', () => {
      this.callbacks.onRestartCampaign();
    });

    document.getElementById('btn-resume')!.addEventListener('click', () => {
      this.callbacks.onTogglePause();
    });

    document.getElementById('btn-pause-retry')!.addEventListener('click', () => {
      this.callbacks.onRetrySector();
    });

    this.btnPause.addEventListener('click', () => this.callbacks.onTogglePause());
    this.btnMute.addEventListener('click', () => this.callbacks.onToggleMute());
    this.btnAlarm.addEventListener('click', () => this.callbacks.onTriggerAlarm());
  }

  private updateDeviceHint(): void {
    const isCoarse = window.matchMedia?.('(pointer: coarse)').matches;
    const verb = isCoarse ? 'TAP' : 'CLICK';
    this.hudHint.innerHTML =
      `<strong>${verb} CELL</strong> Lockdown (20 IFN) &bull; ` +
      `<strong>${verb} RECEPTOR</strong> Seal Breach (15 IFN) &bull; ` +
      `<strong>${verb} ENZYME</strong> Purge Glitch`;
  }

  public showBanner(text: string, tone: 'amber' | 'danger' | 'lime' = 'amber'): void {
    if (this.bannerTimer !== null) {
      window.clearTimeout(this.bannerTimer);
    }
    this.eventBannerEl.textContent = text;
    this.eventBannerEl.className = 'visible' + (tone === 'amber' ? '' : ` ${tone}`);
    this.bannerTimer = window.setTimeout(() => {
      this.eventBannerEl.classList.remove('visible');
      this.bannerTimer = null;
    }, 2100);
  }

  public triggerAmberFlash(mode: 'throb' | 'secured' | 'off'): void {
    if (this.flashTimer !== null) {
      window.clearTimeout(this.flashTimer);
      this.flashTimer = null;
    }
    this.amberFlashEl.classList.remove('throbbing', 'secured-glow');
    // Force reflow so re-triggering the CSS animation works reliably
    void this.amberFlashEl.offsetWidth;

    if (mode === 'throb') {
      this.amberFlashEl.classList.add('throbbing');
      this.flashTimer = window.setTimeout(() => {
        this.amberFlashEl.classList.remove('throbbing');
        this.flashTimer = null;
      }, 2000);
    } else if (mode === 'secured') {
      this.amberFlashEl.classList.add('secured-glow');
    }
  }

  public render(snap: HudSnapshot): void {
    const inGame = snap.screen === 'playing' || snap.screen === 'paused';
    this.hudTop.classList.toggle('hidden', !inGame);
    this.hudBottom.classList.toggle('hidden', !inGame);

    this.overlayTitle.classList.toggle('hidden', snap.screen !== 'title');
    this.overlayPause.classList.toggle('hidden', snap.screen !== 'paused');
    this.overlayClear.classList.toggle('hidden', snap.screen !== 'sector_clear');
    this.overlayEnd.classList.toggle(
      'hidden',
      snap.screen !== 'gameover' && snap.screen !== 'victory',
    );

    const sectorNum = String(snap.sectorIndex + 1).padStart(2, '0');
    const totalNum = String(snap.totalSectors).padStart(2, '0');
    this.hudSector.textContent = `${sectorNum} / ${totalNum}`;
    this.hudBreaches.textContent = String(snap.breachesRemaining);

    const ifnInt = Math.floor(snap.ifnEnergy);
    this.hudIfnVal.textContent = String(ifnInt);
    this.hudIfnBar.style.width = `${Math.min(100, (snap.ifnEnergy / snap.maxIfnEnergy) * 100)}%`;

    const viralPct = Math.round(snap.peakViralLoad);
    this.hudViralVal.textContent = `${viralPct}%`;
    this.hudViralBar.style.width = `${Math.min(100, viralPct)}%`;

    const remainingIntegrity = Math.max(0, snap.maxLysisAllowed - snap.lysedCount);
    this.hudIntegrity.textContent = `${remainingIntegrity} / ${snap.maxLysisAllowed}`;
    this.hudIntegrity.className =
      'hud-value ' + (remainingIntegrity <= 1 ? 'magenta' : 'cyan');

    this.hudScore.textContent = String(snap.score);
    this.btnMute.textContent = snap.muted ? 'MUTE' : 'SFX';
    this.btnPause.textContent = snap.screen === 'paused' ? '▶' : 'II';

    if (snap.alarmActiveSec > 0) {
      this.btnAlarm.disabled = true;
      this.btnAlarm.textContent = `ALARM ${snap.alarmActiveSec.toFixed(1)}s`;
    } else {
      this.btnAlarm.disabled = !snap.alarmReady;
      this.btnAlarm.textContent = 'IFN ALARM (55)';
    }

    if (snap.screen === 'sector_clear') {
      this.clearTitle.textContent = `Sector ${sectorNum} Secured`;
      this.clearSubtitle.textContent = `${snap.sectorName}: Viral assembly line starved. Ribosome printers locked down in time.`;
      this.clearScore.textContent = String(snap.score);
      this.clearIntact.textContent = `${snap.intactCells} / ${snap.totalCells}`;
      this.clearBest.textContent = String(snap.bestScore);
    } else if (snap.screen === 'gameover') {
      this.endCard.className = 'modal-card magenta-theme';
      this.endEyebrow.className = 'eyebrow magenta';
      this.endEyebrow.textContent = 'Critical Lysis Breach';
      this.endTitle.textContent = 'Tissue Lysis Failure';
      this.endSubtitle.textContent = `${snap.sectorName} ruptured under runaway viral replication. Containment lost.`;
      this.endScore.textContent = String(snap.score);
      this.endBest.textContent = String(snap.bestScore);
      this.endSector.textContent = `${sectorNum} / ${totalNum}`;
      this.btnRetry.style.display = 'inline-flex';
      this.btnRetry.textContent = 'Retry Sector';
    } else if (snap.screen === 'victory') {
      this.endCard.className = 'modal-card amber-theme';
      this.endEyebrow.className = 'eyebrow amber';
      this.endEyebrow.textContent = 'Warning Flash • All Sectors Secured';
      this.endTitle.textContent = 'Tissue Firewall Complete';
      this.endSubtitle.textContent =
        'All 5 cellular factory sectors locked down and purged of viral RNA. Outstanding defense, Security Chief.';
      this.endScore.textContent = String(snap.score);
      this.endBest.textContent = String(snap.bestScore);
      this.endSector.textContent = `${totalNum} / ${totalNum}`;
      this.btnRetry.style.display = 'none';
    }
  }
}
