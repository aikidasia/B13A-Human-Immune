import type { GateId, GateLevel, NephronTelemetry } from './types';
import { GATE_LEVEL_LABELS } from './simulation';

export interface HudActions {
  onStart: () => void;
  onRestart: () => void;
  onPressureChange: (val: number) => void;
  onGateSet: (gate: GateId, level: GateLevel) => void;
  onGateCycle: (gate: GateId) => void;
  onFlush: () => void;
  onToggleMute: () => void;
}

export class HudController {
  private actions: HudActions;

  // Overlays
  private titleOverlay = document.getElementById('title-overlay') as HTMLElement;
  private gameoverOverlay = document.getElementById('gameover-overlay') as HTMLElement;
  private hudRoot = document.getElementById('hud-root') as HTMLElement;

  // Top telemetry
  private phVal = document.getElementById('val-ph') as HTMLElement;
  private phBar = document.getElementById('bar-ph') as HTMLElement;
  private hydroVal = document.getElementById('val-hydro') as HTMLElement;
  private hydroBar = document.getElementById('bar-hydro') as HTMLElement;
  private toxinVal = document.getElementById('val-toxin') as HTMLElement;
  private toxinBar = document.getElementById('bar-toxin') as HTMLElement;
  private integVal = document.getElementById('val-integrity') as HTMLElement;
  private integBar = document.getElementById('bar-integrity') as HTMLElement;

  private stateBadge = document.getElementById('state-badge') as HTMLElement;
  private stateHint = document.getElementById('state-hint') as HTMLElement;
  private stateTimer = document.getElementById('state-timer') as HTMLElement;
  private statusPill = document.getElementById('status-pill') as HTMLElement;

  private scoreVal = document.getElementById('val-score') as HTMLElement;
  private timeVal = document.getElementById('val-time') as HTMLElement;
  private comboVal = document.getElementById('val-combo') as HTMLElement;

  // Bottom controls
  private pressureSlider = document.getElementById('pressure-slider') as HTMLInputElement;
  private pressurePct = document.getElementById('val-pressure-pct') as HTMLElement;
  private tubularGaugeFill = document.getElementById('tubular-gauge-fill') as HTMLElement;
  private tubularVal = document.getElementById('val-tubular') as HTMLElement;

  private gateButtons: Record<GateId, HTMLButtonElement> = {
    glucose: document.getElementById('btn-gate-glucose') as HTMLButtonElement,
    water: document.getElementById('btn-gate-water') as HTMLButtonElement,
    salt: document.getElementById('btn-gate-salt') as HTMLButtonElement,
  };
  private gateStateLabels: Record<GateId, HTMLElement> = {
    glucose: document.getElementById('lbl-gate-glucose') as HTMLElement,
    water: document.getElementById('lbl-gate-water') as HTMLElement,
    salt: document.getElementById('lbl-gate-salt') as HTMLElement,
  };

  private flushBtn = document.getElementById('btn-flush') as HTMLButtonElement;
  private flushSub = document.getElementById('lbl-flush-sub') as HTMLElement;
  private muteBtn = document.getElementById('btn-mute') as HTMLButtonElement;

  // Game Over summary fields
  private goReason = document.getElementById('go-reason') as HTMLElement;
  private goScore = document.getElementById('go-score') as HTMLElement;
  private goHighScore = document.getElementById('go-highscore') as HTMLElement;
  private goTime = document.getElementById('go-time') as HTMLElement;
  private goLiters = document.getElementById('go-liters') as HTMLElement;

  constructor(actions: HudActions) {
    this.actions = actions;
    this.bindControls();
    this.adaptTouchCopy();
  }

  private adaptTouchCopy(): void {
    const isCoarse = window.matchMedia?.('(pointer: coarse)').matches;
    const hintEl = document.getElementById('title-controls-hint');
    if (hintEl && isCoarse) {
      hintEl.textContent =
        'Drag the Pressure slider, tap Gate buttons (or tap gates on the nephron), and tap Flush to clear toxic clots.';
    }
  }

  private bindControls(): void {
    const startBtn = document.getElementById('btn-start');
    startBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.actions.onStart();
    });

    const restartBtn = document.getElementById('btn-restart');
    restartBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.actions.onRestart();
    });

    this.pressureSlider?.addEventListener('input', () => {
      const val = Number(this.pressureSlider.value) / 100;
      this.actions.onPressureChange(val);
    });

    (['glucose', 'water', 'salt'] as GateId[]).forEach((gate) => {
      this.gateButtons[gate]?.addEventListener('click', () => {
        this.actions.onGateCycle(gate);
      });
    });

    this.flushBtn?.addEventListener('click', () => {
      this.actions.onFlush();
    });

    this.muteBtn?.addEventListener('click', () => {
      this.actions.onToggleMute();
    });
  }

  public setMutedVisual(muted: boolean): void {
    if (!this.muteBtn) return;
    this.muteBtn.textContent = muted ? 'AUDIO: OFF' : 'AUDIO: ON';
    this.muteBtn.classList.toggle('is-muted', muted);
  }

  public sync(t: NephronTelemetry): void {
    // Screen visibility
    const showTitle = t.screen === 'title';
    const showHud = t.screen === 'playing';
    const showOver = t.screen === 'gameover';

    this.titleOverlay.classList.toggle('hidden', !showTitle);
    this.hudRoot.classList.toggle('hidden', !showHud);
    this.gameoverOverlay.classList.toggle('hidden', !showOver);

    if (showOver) {
      this.goReason.textContent = t.failReason;
      this.goScore.textContent = String(t.score);
      this.goHighScore.textContent = String(t.highScore);
      this.goTime.textContent = this.formatTime(t.timeSurvived);
      this.goLiters.textContent = `${t.litersFiltered.toFixed(1)} L`;
      return;
    }

    if (!showHud) return;

    // 1. Blood pH (7.00 .. 7.80 -> marker 0..100%)
    this.phVal.textContent = t.bloodPH.toFixed(2);
    const phNorm = Math.max(0, Math.min(100, ((t.bloodPH - 7.0) / 0.8) * 100));
    this.phBar.style.width = `${phNorm}%`;
    const phStatus =
      t.bloodPH < 7.22 || t.bloodPH > 7.58
        ? 'danger'
        : t.bloodPH < 7.30 || t.bloodPH > 7.50
          ? 'warn'
          : 'ok';
    this.setMeterTone(this.phBar, this.phVal, phStatus);

    // 2. Hydration (0 .. 100%)
    this.hydroVal.textContent = `${Math.round(t.hydration)}%`;
    this.hydroBar.style.width = `${t.hydration}%`;
    const hydroStatus =
      t.hydration < 26 || t.hydration > 94
        ? 'danger'
        : t.hydration < 44 || t.hydration > 84
          ? 'warn'
          : 'ok';
    this.setMeterTone(this.hydroBar, this.hydroVal, hydroStatus);

    // 3. Toxin Clearance (0 .. 100%)
    this.toxinVal.textContent = `${Math.round(t.toxinClearance)}%`;
    this.toxinBar.style.width = `${t.toxinClearance}%`;
    const toxinStatus =
      t.toxinClearance < 24 ? 'danger' : t.toxinClearance < 46 ? 'warn' : 'ok';
    this.setMeterTone(this.toxinBar, this.toxinVal, toxinStatus);

    // 4. Homeostasis Integrity
    this.integVal.textContent = `${Math.round(t.integrity)}%`;
    this.integBar.style.width = `${t.integrity}%`;
    const integStatus =
      t.integrity < 30 ? 'danger' : t.integrity < 60 ? 'warn' : 'ok';
    this.setMeterTone(this.integBar, this.integVal, integStatus);

    // 5. Physiological State Banner
    this.stateBadge.textContent = t.physioLabel;
    this.stateBadge.style.borderColor = t.physioAccent;
    this.stateBadge.style.color = t.physioAccent;
    this.stateHint.textContent = t.physioHint;
    this.stateTimer.textContent = `${Math.ceil(t.physioTimeLeft)}s`;

    this.statusPill.textContent = t.statusBanner;
    this.statusPill.dataset.tone = t.statusTone;

    // 6. Score, Time, Combo
    this.scoreVal.textContent = String(t.score);
    this.timeVal.textContent = this.formatTime(t.timeSurvived);
    this.comboVal.textContent = `×${t.comboMultiplier}`;

    // 7. Filtration Pressure & Tubular Pressure Gauge
    const sliderTarget = String(Math.round(t.filtrationPressure * 100));
    if (document.activeElement !== this.pressureSlider) {
      this.pressureSlider.value = sliderTarget;
    }
    this.pressurePct.textContent = `${sliderTarget}%`;

    const tubPct = Math.round(Math.min(100, t.tubularPressure));
    this.tubularVal.textContent = `${tubPct} mmHg`;
    this.tubularGaugeFill.style.width = `${tubPct}%`;
    this.tubularGaugeFill.dataset.tone =
      tubPct > 84 ? 'danger' : tubPct > 65 ? 'warn' : 'ok';

    // 8. Selective Reabsorption Gate Buttons
    (['glucose', 'water', 'salt'] as GateId[]).forEach((gate) => {
      const level = t.gates[gate];
      this.gateStateLabels[gate].textContent = GATE_LEVEL_LABELS[level];
      this.gateButtons[gate].dataset.level = String(level);
    });

    // 9. High-Flow Chemical Flush Button
    const ready = t.flushCooldown <= 0;
    this.flushBtn.disabled = !ready;
    this.flushBtn.classList.toggle('is-ready', ready);
    this.flushBtn.classList.toggle('is-urgent', ready && t.activeBlockages > 0);
    this.flushSub.textContent = ready
      ? t.activeBlockages > 0
        ? 'CLOT DETECTED!'
        : 'READY [SPACE]'
      : `${Math.ceil(t.flushCooldown)}s CD`;
  }

  private setMeterTone(bar: HTMLElement, val: HTMLElement, tone: 'ok' | 'warn' | 'danger'): void {
    bar.dataset.tone = tone;
    val.dataset.tone = tone;
  }

  private formatTime(sec: number): string {
    const total = Math.floor(sec);
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  }
}
