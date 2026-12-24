import { GameStats, HazardState, ScreenState, ToolId } from './types';

export interface HudCallbacks {
  onStart: () => void;
  onRestart: () => void;
  onSelectTool: (tool: ToolId) => void;
  onShield: () => void;
  onVent: () => void;
  onToggleMute: () => boolean;
}

export class HudController {
  private hudOverlay: HTMLElement;
  private titleOverlay: HTMLElement;
  private gameoverOverlay: HTMLElement;

  private integrityVal: HTMLElement;
  private integrityBar: HTMLElement;
  private cycleLabel: HTMLElement;
  private mitosisTimer: HTMLElement;
  private mitosisBar: HTMLElement;
  private scoreVal: HTMLElement;
  private streakVal: HTMLElement;
  private muteBtn: HTMLButtonElement;

  private alertBanner: HTMLElement;
  private toolDock: HTMLElement;
  private toolButtons: HTMLButtonElement[];
  private shieldBtn: HTMLButtonElement;
  private shieldStatus: HTMLElement;
  private ventBtn: HTMLButtonElement;
  private heatBarFill: HTMLElement;

  private startBtn: HTMLButtonElement;
  private restartBtn: HTMLButtonElement;
  private titleBest: HTMLElement;
  private titleHint: HTMLElement;

  private goScore: HTMLElement;
  private goBest: HTMLElement;
  private goRepaired: HTMLElement;
  private goCycles: HTMLElement;

  private healPulseTimeout: number | null = null;
  private alertTimeout: number | null = null;
  private lastIntegrity = 100;

  constructor(private callbacks: HudCallbacks) {
    this.hudOverlay = document.getElementById('hud-overlay')!;
    this.titleOverlay = document.getElementById('title-overlay')!;
    this.gameoverOverlay = document.getElementById('gameover-overlay')!;

    this.integrityVal = document.getElementById('hud-integrity-val')!;
    this.integrityBar = document.getElementById('hud-integrity-bar')!;
    this.cycleLabel = document.getElementById('hud-cycle-label')!;
    this.mitosisTimer = document.getElementById('hud-mitosis-timer')!;
    this.mitosisBar = document.getElementById('hud-mitosis-bar')!;
    this.scoreVal = document.getElementById('hud-score-val')!;
    this.streakVal = document.getElementById('hud-streak-val')!;
    this.muteBtn = document.getElementById('btn-mute') as HTMLButtonElement;

    this.alertBanner = document.getElementById('alert-banner')!;
    this.toolDock = document.getElementById('tool-dock')!;
    this.toolButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('.tool-btn'));
    this.shieldBtn = document.getElementById('btn-shield') as HTMLButtonElement;
    this.shieldStatus = document.getElementById('shield-status')!;
    this.ventBtn = document.getElementById('btn-vent') as HTMLButtonElement;
    this.heatBarFill = document.getElementById('heat-bar-fill')!;

    this.startBtn = document.getElementById('btn-start') as HTMLButtonElement;
    this.restartBtn = document.getElementById('btn-restart') as HTMLButtonElement;
    this.titleBest = document.getElementById('title-best')!;
    this.titleHint = document.getElementById('title-control-hint')!;

    this.goScore = document.getElementById('go-score')!;
    this.goBest = document.getElementById('go-best')!;
    this.goRepaired = document.getElementById('go-repaired')!;
    this.goCycles = document.getElementById('go-cycles')!;

    this.applyDeviceCopy();
    this.bindEvents();
  }

  private applyDeviceCopy(): void {
    const isCoarse = window.matchMedia?.('(pointer: coarse)').matches;
    if (isCoarse) {
      this.titleHint.textContent =
        'Tap damage sites to dispatch bots • Tap tools below • Tap Core Shield on flares • Tap Thermal Vent to cool';
    }
  }

  private bindEvents(): void {
    this.startBtn.addEventListener('click', () => {
      if (this.startBtn.disabled) return;
      this.callbacks.onStart();
    });

    this.restartBtn.addEventListener('click', () => {
      this.callbacks.onRestart();
    });

    for (const btn of this.toolButtons) {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const tool = btn.dataset.tool as ToolId | undefined;
        if (tool) this.callbacks.onSelectTool(tool);
      });
    }

    this.shieldBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.callbacks.onShield();
    });

    this.ventBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.callbacks.onVent();
    });

    this.muteBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const muted = this.callbacks.onToggleMute();
      this.setMuted(muted);
    });
  }

  setReady(highScore: number): void {
    this.startBtn.disabled = false;
    this.startBtn.textContent = 'LAUNCH CREW';
    this.titleBest.textContent = highScore > 0 ? `BEST SCORE: ${highScore.toLocaleString()}` : '';
  }

  setMuted(muted: boolean): void {
    this.muteBtn.textContent = muted ? 'MUTED' : 'SFX ON';
  }

  setScreen(screen: ScreenState, stats?: GameStats): void {
    this.titleOverlay.classList.toggle('hidden', screen !== 'title');
    this.hudOverlay.classList.toggle('hidden', screen !== 'playing');
    this.gameoverOverlay.classList.toggle('hidden', screen !== 'gameover');

    if (screen === 'gameover' && stats) {
      this.goScore.textContent = Math.floor(stats.score).toLocaleString();
      this.goBest.textContent = Math.floor(stats.highScore).toLocaleString();
      this.goRepaired.textContent = String(stats.repairedCount);
      this.goCycles.textContent = `${stats.cycle} / ${stats.mutationsCount}`;
    }

    if (screen === 'title' && stats && stats.highScore > 0) {
      this.titleBest.textContent = `BEST SCORE: ${Math.floor(stats.highScore).toLocaleString()}`;
    }
  }

  showAlert(message: string, kind: 'alarm' | 'flare' | 'heat' | 'success', durationMs = 2400): void {
    this.alertBanner.textContent = message;
    this.alertBanner.className = `visible ${kind}`;
    if (this.alertTimeout !== null) {
      window.clearTimeout(this.alertTimeout);
      this.alertTimeout = null;
    }
    if (durationMs > 0) {
      this.alertTimeout = window.setTimeout(() => {
        this.alertBanner.classList.remove('visible');
        this.alertTimeout = null;
      }, durationMs);
    }
  }

  hideAlert(): void {
    this.alertBanner.classList.remove('visible');
  }

  pulseIntegrityHeal(): void {
    this.integrityBar.classList.add('pulse-heal');
    if (this.healPulseTimeout !== null) {
      window.clearTimeout(this.healPulseTimeout);
    }
    this.healPulseTimeout = window.setTimeout(() => {
      this.integrityBar.classList.remove('pulse-heal');
      this.healPulseTimeout = null;
    }, 260);
  }

  updateHud(stats: GameStats, activeTool: ToolId, hazards: HazardState): void {
    const pct = Math.max(0, Math.min(100, stats.displayIntegrity));
    this.integrityVal.textContent = `${Math.round(pct)}%`;
    this.integrityBar.style.width = `${pct.toFixed(1)}%`;

    if (pct > this.lastIntegrity + 0.4) {
      this.pulseIntegrityHeal();
    }
    this.lastIntegrity = pct;

    if (pct > 60) {
      this.integrityBar.style.background = 'linear-gradient(90deg, #18c8ff, #2eff9c)';
    } else if (pct > 30) {
      this.integrityBar.style.background = 'linear-gradient(90deg, #ff9900, #ffe047)';
    } else {
      this.integrityBar.style.background = 'linear-gradient(90deg, #ff2442, #ff6b35)';
    }

    // Mitosis countdown
    const secs = Math.max(0, Math.ceil(stats.cycleTimeLeft));
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    this.cycleLabel.textContent = `CYCLE ${stats.cycle}`;
    this.mitosisTimer.textContent = `${m}:${s < 10 ? '0' : ''}${s}`;
    const cyclePct = Math.max(0, Math.min(100, (1 - stats.cycleTimeLeft / Math.max(1, stats.cycleDuration)) * 100));
    this.mitosisBar.style.width = `${cyclePct.toFixed(1)}%`;

    // Score & Streak
    this.scoreVal.textContent = Math.floor(stats.score).toLocaleString();
    if (stats.streak >= 2) {
      this.streakVal.textContent = `x${Math.min(5, 1 + Math.floor(stats.streak / 3))} STREAK (${stats.streak})`;
    } else {
      this.streakVal.textContent = `${stats.repairedCount} PATCHED`;
    }

    // Tools & Cellular Alarm scramble state
    this.toolDock.classList.toggle('scrambled', hazards.alarmTimer > 0);
    for (const btn of this.toolButtons) {
      btn.classList.toggle('active', btn.dataset.tool === activeTool);
    }

    // Core Shield button state
    const flareUrgent = hazards.flarePhase === 'warning' || hazards.flarePhase === 'active';
    this.shieldBtn.classList.toggle('shield-urgent', flareUrgent && !hazards.shieldActive);
    this.shieldBtn.classList.toggle('shield-active', hazards.shieldActive);
    if (hazards.shieldActive) {
      this.shieldStatus.textContent = 'SHIELD ACTIVE';
    } else if (flareUrgent) {
      this.shieldStatus.textContent = 'ACTIVATE NOW!';
    } else {
      this.shieldStatus.textContent = 'Blocks Solar Flares';
    }

    // Thermal Vent button state
    const heatPct = Math.max(0, Math.min(100, hazards.heat));
    this.heatBarFill.style.width = `${heatPct.toFixed(1)}%`;
    this.ventBtn.classList.toggle('vent-urgent', hazards.overheated || heatPct >= 70);
  }
}
