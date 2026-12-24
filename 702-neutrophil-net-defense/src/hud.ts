import { audio, unlockAndStartBgm } from './audio';
import { GameStateSnapshot, TacticalMode } from './types';

export interface HudCallbacks {
  onStart: () => void;
  onPauseToggle: () => void;
  onRestart: () => void;
  onModeSelect: (mode: TacticalMode) => void;
  onOverclock: () => void;
}

export class HudController {
  private callbacks: HudCallbacks;
  private isCoarsePointer: boolean;

  private hudTop = document.getElementById('hud-top')!;
  private hudBottom = document.getElementById('hud-bottom')!;
  private modalTitle = document.getElementById('modal-title')!;
  private modalPause = document.getElementById('modal-pause')!;
  private modalEnd = document.getElementById('modal-end')!;

  private btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  private titleHighscore = document.getElementById('title-highscore')!;
  private btnResume = document.getElementById('btn-resume') as HTMLButtonElement;
  private btnPauseRestart = document.getElementById('btn-pause-restart') as HTMLButtonElement;
  private btnPlayAgain = document.getElementById('btn-play-again') as HTMLButtonElement;

  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
  private btnPause = document.getElementById('btn-pause') as HTMLButtonElement;
  private btnRestartTop = document.getElementById('btn-restart-top') as HTMLButtonElement;

  private btnDeploy = document.getElementById('btn-mode-deploy') as HTMLButtonElement;
  private btnNet = document.getElementById('btn-mode-net') as HTMLButtonElement;
  private btnMove = document.getElementById('btn-mode-move') as HTMLButtonElement;
  private btnOverclock = document.getElementById('btn-overclock') as HTMLButtonElement;
  private overclockSub = document.getElementById('overclock-sub')!;

  private elWave = document.getElementById('hud-wave')!;
  private elAtp = document.getElementById('hud-atp')!;
  private elUnits = document.getElementById('hud-units')!;
  private elScore = document.getElementById('hud-score')!;
  private elHealthPct = document.getElementById('hud-health-pct')!;
  private elInflamPct = document.getElementById('hud-inflam-pct')!;
  private barHealth = document.getElementById('bar-health')!;
  private barInflam = document.getElementById('bar-inflammation')!;
  private gaugesPanel = document.getElementById('gauges-panel')!;
  private eventBanner = document.getElementById('event-banner')!;
  private hintStrip = document.getElementById('hint-strip')!;

  private endKicker = document.getElementById('end-kicker')!;
  private endTitle = document.getElementById('end-title')!;
  private endReason = document.getElementById('end-reason')!;
  private endScore = document.getElementById('end-score')!;
  private endWave = document.getElementById('end-wave')!;
  private endHealth = document.getElementById('end-health')!;
  private endKills = document.getElementById('end-kills')!;

  private lastScreen = '';

  constructor(callbacks: HudCallbacks) {
    this.callbacks = callbacks;
    this.isCoarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    this.bindEvents();
    this.syncMuteButton();
  }

  public setReady(highScore: number): void {
    this.btnStart.disabled = false;
    this.btnStart.textContent = 'START DEFENSE';
    if (highScore > 0) {
      this.titleHighscore.textContent = `BEST SCORE: ${highScore}`;
      this.titleHighscore.classList.remove('hidden');
    }
  }

  private bindEvents(): void {
    this.btnStart.addEventListener('click', () => {
      if (this.btnStart.disabled) return;
      unlockAndStartBgm();
      this.callbacks.onStart();
    });

    this.btnResume.addEventListener('click', () => {
      this.callbacks.onPauseToggle();
    });

    this.btnPauseRestart.addEventListener('click', () => {
      unlockAndStartBgm();
      this.callbacks.onRestart();
    });

    this.btnPlayAgain.addEventListener('click', () => {
      unlockAndStartBgm();
      this.callbacks.onRestart();
    });

    this.btnPause.addEventListener('click', () => {
      this.callbacks.onPauseToggle();
    });

    this.btnRestartTop.addEventListener('click', () => {
      unlockAndStartBgm();
      this.callbacks.onRestart();
    });

    this.btnMute.addEventListener('click', () => {
      audio.unlock();
      audio.toggleMute();
      this.syncMuteButton();
    });

    this.btnDeploy.addEventListener('click', () => this.callbacks.onModeSelect('deploy'));
    this.btnNet.addEventListener('click', () => this.callbacks.onModeSelect('net'));
    this.btnMove.addEventListener('click', () => this.callbacks.onModeSelect('move'));
    this.btnOverclock.addEventListener('click', () => this.callbacks.onOverclock());
  }

  private syncMuteButton(): void {
    this.btnMute.textContent = audio.isMuted() ? 'MUTED' : 'SFX ON';
  }

  public render(state: GameStateSnapshot): void {
    // Toggle screens cleanly
    if (state.screen !== this.lastScreen) {
      this.lastScreen = state.screen;
      this.modalTitle.classList.toggle('hidden', state.screen !== 'title');
      this.modalPause.classList.toggle('hidden', state.screen !== 'paused');
      const isEnd = state.screen === 'gameover' || state.screen === 'victory';
      this.modalEnd.classList.toggle('hidden', !isEnd);
      const showHud = state.screen === 'playing' || state.screen === 'paused';
      this.hudTop.classList.toggle('hidden', !showHud);
      this.hudBottom.classList.toggle('hidden', !showHud);

      if (isEnd) {
        const won = state.screen === 'victory';
        this.endKicker.textContent = won ? 'HOST ORGAN PRESERVED' : 'ORGAN FAILURE';
        this.endKicker.style.color = won ? '#2dd4bf' : '#ff3b5c';
        this.endTitle.textContent = won ? 'DEFENSE SUCCESSFUL' : 'TISSUE COLLAPSE';
        this.endReason.textContent =
          state.endReason ||
          (won
            ? 'All 6 bacterial waves neutralized with host organ intact.'
            : 'Pathogens or runaway Collateral Inflammation overwhelmed the tissue bed.');
        this.endScore.textContent = `${state.score}`;
        this.endWave.textContent = `${state.wave} / ${state.totalWaves}`;
        this.endHealth.textContent = `${Math.round(state.hostHealth)}%`;
        this.endKills.textContent = `${state.kills}`;
      }
      if (state.screen === 'title' && state.highScore > 0) {
        this.titleHighscore.textContent = `BEST SCORE: ${state.highScore}`;
        this.titleHighscore.classList.remove('hidden');
      }
    }

    if (state.screen !== 'playing' && state.screen !== 'paused') {
      return;
    }

    this.elWave.textContent = `${state.wave} / ${state.totalWaves}`;
    this.elAtp.textContent = `${Math.floor(state.atp)}`;
    this.elUnits.textContent = `${state.neutrophils} / ${state.maxNeutrophils}`;
    this.elScore.textContent = `${state.score}`;

    const healthPct = Math.max(0, Math.min(100, Math.round(state.hostHealth)));
    const inflamPct = Math.max(0, Math.min(100, Math.round(state.inflammation)));
    this.elHealthPct.textContent = `${healthPct}%`;
    this.elInflamPct.textContent = `${inflamPct}%`;
    this.barHealth.style.width = `${healthPct}%`;
    this.barInflam.style.width = `${inflamPct}%`;
    this.gaugesPanel.classList.toggle('inflammation-critical', inflamPct >= 65);

    // Stage event banner
    if (state.activeEvent) {
      this.eventBanner.classList.remove('hidden', 'event-capillary', 'event-oxygen', 'event-nutrient');
      if (state.activeEvent.kind === 'capillary_burst') {
        this.eventBanner.classList.add('event-capillary');
      } else if (state.activeEvent.kind === 'oxygen_drop') {
        this.eventBanner.classList.add('event-oxygen');
      } else {
        this.eventBanner.classList.add('event-nutrient');
      }
      this.eventBanner.textContent = `${state.activeEvent.label} (${Math.ceil(state.activeEvent.remaining)}s) — ${state.activeEvent.description}`;
    } else {
      this.eventBanner.classList.add('hidden');
    }

    // Mode active state
    this.btnDeploy.classList.toggle('active', state.mode === 'deploy');
    this.btnNet.classList.toggle('active', state.mode === 'net');
    this.btnMove.classList.toggle('active', state.mode === 'move');

    // Overclock button state
    if (state.overclockRemaining > 0) {
      this.btnOverclock.classList.add('active');
      this.btnOverclock.classList.remove('ready');
      this.btnOverclock.disabled = true;
      this.overclockSub.textContent = `ACTIVE ${state.overclockRemaining.toFixed(1)}s`;
    } else if (state.overclockCooldown > 0) {
      this.btnOverclock.classList.remove('active', 'ready');
      this.btnOverclock.disabled = true;
      this.overclockSub.textContent = `CD ${Math.ceil(state.overclockCooldown)}s`;
    } else {
      const canAfford = state.atp >= 30 && state.neutrophils > 0;
      this.btnOverclock.classList.remove('active');
      this.btnOverclock.classList.toggle('ready', canAfford);
      this.btnOverclock.disabled = !canAfford;
      this.overclockSub.textContent = '30 ATP';
    }

    // Dynamic contextual hint (touch vs desktop)
    if (this.isCoarsePointer) {
      if (state.mode === 'deploy') {
        this.hintStrip.textContent = 'Tap open space to deploy Neutrophil (35 ATP) • Tap a unit to select it';
      } else if (state.mode === 'net') {
        this.hintStrip.textContent = 'Tap any Neutrophil to detonate a neon-gold DNA NET trap (avoid scorching teal tissue!)';
      } else {
        this.hintStrip.textContent = 'Tap a Neutrophil, then tap destination or mint Resting Depot to cool inflammation';
      }
    } else {
      if (state.mode === 'deploy') {
        this.hintStrip.textContent =
          'Click to deploy Neutrophil (35 ATP) • Right-click unit or [Q] to detonate DNA NET • Park in mint Depots to cool';
      } else if (state.mode === 'net') {
        this.hintStrip.textContent =
          'NET TRAP MODE: Click any Neutrophil to detonate sticky gold DNA web (red ring = tissue scorch risk)';
      } else {
        this.hintStrip.textContent =
          'MOVE / REST MODE: Click a Neutrophil, then click target spot or mint Resting Depot to vent inflammation';
      }
    }
  }
}
