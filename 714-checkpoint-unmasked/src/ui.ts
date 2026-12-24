import type { GameStateSnapshot } from './types';

export interface UiCallbacks {
  onStart: () => void;
  onRestart: () => void;
  onToggleMute: () => boolean;
}

export class HudController {
  private readonly hudEl: HTMLElement;
  private readonly titleEl: HTMLElement;
  private readonly endEl: HTMLElement;
  private readonly endPanelEl: HTMLElement;
  private readonly btnStart: HTMLButtonElement;
  private readonly btnRestart: HTMLButtonElement;
  private readonly btnMute: HTMLButtonElement;
  private readonly bannerEl: HTMLElement;
  private readonly scramblePillEl: HTMLElement;
  private readonly scrambleTimerEl: HTMLElement;
  private readonly cardAngioEl: HTMLElement;

  private readonly valStability: HTMLElement;
  private readonly barStability: HTMLElement;
  private readonly valAngio: HTMLElement;
  private readonly barAngio: HTMLElement;
  private readonly labelWave: HTMLElement;
  private readonly valWave: HTMLElement;
  private readonly valPurged: HTMLElement;
  private readonly valScore: HTMLElement;

  private readonly endEyebrow: HTMLElement;
  private readonly endTitle: HTMLElement;
  private readonly endDesc: HTMLElement;
  private readonly endScore: HTMLElement;
  private readonly endPurged: HTMLElement;
  private readonly endStability: HTMLElement;

  private bannerTimer: number | null = null;
  private lastScreen: string = '';

  constructor(callbacks: UiCallbacks) {
    this.hudEl = document.getElementById('hud')!;
    this.titleEl = document.getElementById('overlay-title')!;
    this.endEl = document.getElementById('overlay-end')!;
    this.endPanelEl = document.getElementById('panel-end')!;
    this.btnStart = document.getElementById('btn-start') as HTMLButtonElement;
    this.btnRestart = document.getElementById('btn-restart') as HTMLButtonElement;
    this.btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
    this.bannerEl = document.getElementById('banner')!;
    this.scramblePillEl = document.getElementById('scramble-pill')!;
    this.scrambleTimerEl = document.getElementById('scramble-timer')!;
    this.cardAngioEl = document.getElementById('card-angio')!;

    this.valStability = document.getElementById('val-stability')!;
    this.barStability = document.getElementById('bar-stability')!;
    this.valAngio = document.getElementById('val-angio')!;
    this.barAngio = document.getElementById('bar-angio')!;
    this.labelWave = document.getElementById('label-wave')!;
    this.valWave = document.getElementById('val-wave')!;
    this.valPurged = document.getElementById('val-purged')!;
    this.valScore = document.getElementById('val-score')!;

    this.endEyebrow = document.getElementById('end-eyebrow')!;
    this.endTitle = document.getElementById('end-title')!;
    this.endDesc = document.getElementById('end-desc')!;
    this.endScore = document.getElementById('end-score')!;
    this.endPurged = document.getElementById('end-purged')!;
    this.endStability = document.getElementById('end-stability')!;

    // Device-aware control copy
    const hintEl = document.getElementById('control-hint-text');
    if (hintEl && window.matchMedia?.('(pointer: coarse)').matches) {
      hintEl.textContent = 'Tap masked tumor flags to apply immunotherapy blockades';
    }

    this.btnStart.addEventListener('click', () => {
      if (this.btnStart.disabled) return;
      callbacks.onStart();
    });

    this.btnRestart.addEventListener('click', () => {
      callbacks.onRestart();
    });

    this.btnMute.addEventListener('click', (e) => {
      e.stopPropagation();
      const muted = callbacks.onToggleMute();
      this.setMuteLabel(muted);
    });
  }

  setReady(): void {
    this.btnStart.disabled = false;
  }

  setMuteLabel(muted: boolean): void {
    this.btnMute.textContent = muted ? 'MUTED' : 'SFX ON';
  }

  showBanner(text: string, variant: 'amber' | 'danger' | 'mint' = 'amber', durationMs = 2400): void {
    this.bannerEl.textContent = text;
    this.bannerEl.classList.remove('danger', 'mint', 'show');
    if (variant === 'danger') this.bannerEl.classList.add('danger');
    if (variant === 'mint') this.bannerEl.classList.add('mint');
    // Force reflow for crisp re-trigger
    void this.bannerEl.offsetWidth;
    this.bannerEl.classList.add('show');

    if (this.bannerTimer !== null) {
      window.clearTimeout(this.bannerTimer);
    }
    this.bannerTimer = window.setTimeout(() => {
      this.bannerEl.classList.remove('show');
      this.bannerTimer = null;
    }, durationMs);
  }

  sync(state: GameStateSnapshot): void {
    if (state.screen !== this.lastScreen) {
      this.lastScreen = state.screen;
      if (state.screen === 'title') {
        this.titleEl.classList.remove('hidden');
        this.endEl.classList.add('hidden');
        this.hudEl.classList.remove('visible');
      } else if (state.screen === 'playing') {
        this.titleEl.classList.add('hidden');
        this.endEl.classList.add('hidden');
        this.hudEl.classList.add('visible');
      } else {
        this.titleEl.classList.add('hidden');
        this.endEl.classList.remove('hidden');
        this.hudEl.classList.remove('visible');
        this.renderEndScreen(state);
      }
    }

    const stabPct = Math.max(0, Math.min(100, Math.round(state.stability)));
    this.valStability.textContent = `${stabPct}%`;
    this.barStability.style.width = `${stabPct}%`;
    this.barStability.classList.toggle('low', stabPct < 35);
    this.valStability.className = stabPct < 35 ? 'hud-val coral' : 'hud-val mint';

    const angioPct = Math.max(0, Math.min(100, Math.round(state.angiogenesis)));
    this.valAngio.textContent = state.scrambleActive ? 'BREACH' : `${angioPct}%`;
    this.barAngio.style.width = `${angioPct}%`;
    this.valAngio.className = state.scrambleActive || angioPct >= 70 ? 'hud-val coral' : 'hud-val amber';
    this.cardAngioEl.classList.toggle('scramble-active', state.scrambleActive);

    if (state.scrambleActive) {
      this.labelWave.textContent = 'Rogue Left';
      this.valWave.textContent = `${state.activeTumors}`;
      this.valWave.className = 'stat-num coral';
      this.scramblePillEl.classList.add('active');
      this.scrambleTimerEl.textContent = `${Math.max(0, state.scrambleTimeLeft).toFixed(1)}s`;
    } else {
      this.labelWave.textContent = 'Day';
      this.valWave.textContent = `${state.day} / ${state.maxDays}`;
      this.valWave.className = 'stat-num cyan';
      this.scramblePillEl.classList.remove('active');
    }

    this.valPurged.textContent = `${state.purged}`;
    this.valScore.textContent = `${state.score}`;
  }

  private renderEndScreen(state: GameStateSnapshot): void {
    this.endPanelEl.classList.remove('win', 'loss');
    this.endPanelEl.classList.add(state.won ? 'win' : 'loss');

    if (state.won) {
      this.endEyebrow.textContent = state.scrambleActive ? 'Clutch Remission' : 'Protocol Complete';
      this.endEyebrow.className = 'eyebrow';
      this.endTitle.innerHTML = 'REMISSION <span>ACHIEVED</span>';
      this.endDesc.textContent = state.scrambleActive
        ? 'You unmasked and purged every vascularized rogue cluster before the angiogenesis timer expired!'
        : 'All checkpoint disguises were unmasked and T-Cell recognition restored across all 5 days.';
    } else {
      this.endEyebrow.textContent = 'Immune Evasion';
      this.endEyebrow.className = 'eyebrow coral';
      this.endTitle.innerHTML = 'TUMOR <span>ESCAPED</span>';
      this.endDesc.textContent =
        state.stability <= 0
          ? 'Cellular stability collapsed under unchecked tumor proliferation.'
          : 'Angiogenesis fed the remaining rogue clusters before your T-Cells could finish the purge.';
    }

    this.endScore.textContent = `${state.score}`;
    this.endPurged.textContent = `${state.purged}`;
    this.endStability.textContent = `${Math.max(0, Math.round(state.stability))}%`;
  }
}
