import { UPGRADE_CATALOG, getUpgradeCost } from './config';
import type { SaveData, UpgradeId } from './types';

export interface TouchInputState {
  moveX: number;
  moveY: number;
  dashPressed: boolean;
}

export interface UIHandlers {
  onStart: () => void;
  onBuyUpgrade: (id: UpgradeId) => void;
  onContinueFromLab: () => void;
  onResume: () => void;
  onOpenLabFromPause: () => void;
  onRestartWave: () => void;
  onToggleMute: () => boolean;
}

export class GameUI {
  private titleOverlay: HTMLElement;
  private upgradeOverlay: HTMLElement;
  private pauseOverlay: HTMLElement;
  private resetFlash: HTMLElement;
  private touchControls: HTMLElement;
  private stickZone: HTMLElement;
  private stickBase: HTMLElement;
  private stickKnob: HTMLElement;
  private dashBtn: HTMLElement;

  private btnStart: HTMLButtonElement;
  private btnLabContinue: HTMLButtonElement;
  private btnResume: HTMLButtonElement;
  private btnPauseLab: HTMLButtonElement;
  private btnPauseRestart: HTMLButtonElement;
  private btnPauseMute: HTMLButtonElement;
  private titleControls: HTMLElement;

  private labTitle: HTMLElement;
  private labSubtitle: HTMLElement;
  private labIntel: HTMLElement;
  private labStats: HTMLElement;
  private upgradeGrid: HTMLElement;

  public touch: TouchInputState = { moveX: 0, moveY: 0, dashPressed: false };
  private isCoarsePointer: boolean;
  private activeTouchId: number | null = null;
  private stickOriginX = 0;
  private stickOriginY = 0;
  private resetTimer: number | null = null;

  constructor(private handlers: UIHandlers) {
    this.titleOverlay = document.getElementById('title-overlay')!;
    this.upgradeOverlay = document.getElementById('upgrade-overlay')!;
    this.pauseOverlay = document.getElementById('pause-overlay')!;
    this.resetFlash = document.getElementById('reset-flash')!;
    this.touchControls = document.getElementById('touch-controls')!;
    this.stickZone = document.getElementById('touch-stick-zone')!;
    this.stickBase = document.getElementById('stick-base')!;
    this.stickKnob = document.getElementById('stick-knob')!;
    this.dashBtn = document.getElementById('touch-dash-btn')!;

    this.btnStart = document.getElementById('btn-start') as HTMLButtonElement;
    this.btnLabContinue = document.getElementById('btn-lab-continue') as HTMLButtonElement;
    this.btnResume = document.getElementById('btn-resume') as HTMLButtonElement;
    this.btnPauseLab = document.getElementById('btn-pause-lab') as HTMLButtonElement;
    this.btnPauseRestart = document.getElementById('btn-pause-restart') as HTMLButtonElement;
    this.btnPauseMute = document.getElementById('btn-pause-mute') as HTMLButtonElement;
    this.titleControls = document.getElementById('title-controls')!;

    this.labTitle = document.getElementById('lab-title')!;
    this.labSubtitle = document.getElementById('lab-subtitle')!;
    this.labIntel = document.getElementById('lab-intel')!;
    this.labStats = document.getElementById('lab-stats')!;
    this.upgradeGrid = document.getElementById('upgrade-grid')!;

    this.isCoarsePointer =
      window.matchMedia?.('(pointer: coarse)')?.matches || 'ontouchstart' in window;

    if (this.isCoarsePointer) {
      this.titleControls.textContent = 'Drag Left Side to Steer • Tap DASH Button to Boost';
    }

    // Gate start button until scene signals ready
    this.btnStart.disabled = true;

    this.btnStart.addEventListener('click', () => this.handlers.onStart());
    this.btnLabContinue.addEventListener('click', () => this.handlers.onContinueFromLab());
    this.btnResume.addEventListener('click', () => this.handlers.onResume());
    this.btnPauseLab.addEventListener('click', () => this.handlers.onOpenLabFromPause());
    this.btnPauseRestart.addEventListener('click', () => this.handlers.onRestartWave());
    this.btnPauseMute.addEventListener('click', () => {
      const muted = this.handlers.onToggleMute();
      this.updateMuteLabel(muted);
    });

    this.setupTouchControls();
  }

  public setReady(): void {
    this.btnStart.disabled = false;
  }

  public updateMuteLabel(muted: boolean): void {
    this.btnPauseMute.textContent = muted ? 'SOUND: OFF' : 'SOUND: ON';
  }

  public showTitle(): void {
    this.titleOverlay.classList.remove('ui-hidden');
    this.upgradeOverlay.classList.add('ui-hidden');
    this.pauseOverlay.classList.add('ui-hidden');
    this.setTouchVisible(false);
  }

  public showPlaying(): void {
    this.titleOverlay.classList.add('ui-hidden');
    this.upgradeOverlay.classList.add('ui-hidden');
    this.pauseOverlay.classList.add('ui-hidden');
    this.setTouchVisible(this.isCoarsePointer);
  }

  public showPause(muted: boolean): void {
    this.updateMuteLabel(muted);
    this.pauseOverlay.classList.remove('ui-hidden');
    this.upgradeOverlay.classList.add('ui-hidden');
    this.setTouchVisible(false);
  }

  public showUpgradeLab(
    save: SaveData,
    opts: { waveCleared: boolean; wave: number; score: number }
  ): void {
    this.titleOverlay.classList.add('ui-hidden');
    this.pauseOverlay.classList.add('ui-hidden');
    this.upgradeOverlay.classList.remove('ui-hidden');
    this.setTouchVisible(false);

    this.labTitle.textContent = opts.waveCleared
      ? `WAVE ${opts.wave} CLEARED — UPGRADE LAB`
      : 'LYMPH NODE UPGRADE LAB';
    this.labSubtitle.textContent = opts.waveCleared
      ? 'Adaptive immunity activated! Upgrade your Dendritic Cell for the next outbreak.'
      : 'Spend Intel Points on pathway surges and courier efficiency upgrades.';
    this.labStats.textContent = `Score: ${opts.score.toLocaleString()} • Best Wave: ${save.bestWave}`;
    this.btnLabContinue.textContent = opts.waveCleared ? `START WAVE ${opts.wave + 1}` : 'RESUME RUN';
    this.renderUpgrades(save);
  }

  public renderUpgrades(save: SaveData): void {
    this.labIntel.textContent = String(save.intel);
    this.upgradeGrid.innerHTML = '';

    for (const def of UPGRADE_CATALOG) {
      const lvl = save.upgrades[def.id];
      const maxed = lvl >= def.maxLevel;
      const cost = getUpgradeCost(def, lvl);
      const canAfford = !maxed && save.intel >= cost;

      const card = document.createElement('div');
      card.className = 'upgrade-card';

      const top = document.createElement('div');
      top.className = 'upgrade-card-top';
      const nameEl = document.createElement('div');
      nameEl.className = 'upgrade-name';
      nameEl.textContent = def.name;
      const lvlEl = document.createElement('div');
      lvlEl.className = 'upgrade-lvl';
      lvlEl.textContent = maxed ? 'MAX' : `LV ${lvl}/${def.maxLevel}`;
      top.append(nameEl, lvlEl);

      const descEl = document.createElement('div');
      descEl.className = 'upgrade-desc';
      descEl.textContent = def.description;

      const pips = document.createElement('div');
      pips.className = 'upgrade-pips';
      for (let i = 0; i < def.maxLevel; i++) {
        const pip = document.createElement('div');
        pip.className = i < lvl ? 'pip filled' : 'pip';
        pips.appendChild(pip);
      }

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn-buy';
      btn.disabled = !canAfford;
      btn.textContent = maxed ? 'MAXED OUT' : `UPGRADE (${cost} INTEL)`;
      btn.addEventListener('click', () => this.handlers.onBuyUpgrade(def.id));

      card.append(top, descEl, pips, btn);
      this.upgradeGrid.appendChild(card);
    }
  }

  public flashReset(durationMs = 500): void {
    this.resetFlash.classList.add('active');
    if (this.resetTimer !== null) {
      window.clearTimeout(this.resetTimer);
    }
    this.resetTimer = window.setTimeout(() => {
      this.resetFlash.classList.remove('active');
      this.resetTimer = null;
    }, durationMs);
  }

  public setTouchVisible(visible: boolean): void {
    if (visible) {
      this.touchControls.classList.remove('ui-hidden');
    } else {
      this.touchControls.classList.add('ui-hidden');
      this.resetStick();
    }
  }

  public consumeTouchDash(): boolean {
    if (this.touch.dashPressed) {
      this.touch.dashPressed = false;
      return true;
    }
    return false;
  }

  private resetStick(): void {
    this.activeTouchId = null;
    this.touch.moveX = 0;
    this.touch.moveY = 0;
    this.stickBase.style.display = 'none';
    this.stickKnob.style.left = '50%';
    this.stickKnob.style.top = '50%';
  }

  private setupTouchControls(): void {
    const maxRadius = 42;

    this.stickZone.addEventListener(
      'pointerdown',
      (e) => {
        this.isCoarsePointer = true;
        if (this.activeTouchId !== null) return;
        this.activeTouchId = e.pointerId;
        this.stickZone.setPointerCapture(e.pointerId);
        this.stickOriginX = e.clientX;
        this.stickOriginY = e.clientY;
        this.stickBase.style.left = `${e.clientX}px`;
        this.stickBase.style.top = `${e.clientY}px`;
        this.stickBase.style.display = 'block';
        this.stickKnob.style.left = '50%';
        this.stickKnob.style.top = '50%';
      },
      { passive: true }
    );

    this.stickZone.addEventListener(
      'pointermove',
      (e) => {
        if (e.pointerId !== this.activeTouchId) return;
        const dx = e.clientX - this.stickOriginX;
        const dy = e.clientY - this.stickOriginY;
        const dist = Math.hypot(dx, dy);
        const clamped = Math.min(dist, maxRadius);
        const angle = Math.atan2(dy, dx);
        const ox = dist > 0.001 ? Math.cos(angle) * clamped : 0;
        const oy = dist > 0.001 ? Math.sin(angle) * clamped : 0;
        this.touch.moveX = ox / maxRadius;
        this.touch.moveY = oy / maxRadius;
        this.stickKnob.style.left = `${54 + ox}px`;
        this.stickKnob.style.top = `${54 + oy}px`;
      },
      { passive: true }
    );

    const endStick = (e: PointerEvent) => {
      if (e.pointerId !== this.activeTouchId) return;
      this.resetStick();
    };
    this.stickZone.addEventListener('pointerup', endStick);
    this.stickZone.addEventListener('pointercancel', endStick);

    this.dashBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.touch.dashPressed = true;
    });
  }
}
