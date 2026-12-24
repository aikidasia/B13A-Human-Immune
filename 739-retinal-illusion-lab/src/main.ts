import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { LabAudio } from './audio';
import { CALIBRATION_CASES } from './cases';
import { LabRenderer } from './renderer';
import {
  createInitialState,
  getActiveCase,
  loadCase,
  setControlValues,
  stepSimulation,
  triggerStabilize,
} from './simulation';
import { OpticsControls, SimulationState } from './types';

const BEST_SCORE_KEY = 'retinal_illusion_lab_best_v1';

class RetinalLabApp {
  private state: SimulationState;
  private renderer: LabRenderer;
  private audio: LabAudio;
  private paused = false;
  private lastTs = 0;
  private rafId = 0;
  private keysHeld = new Set<string>();
  private lastGamepadStabilize = false;

  // DOM Elements
  private canvasWrap: HTMLElement;
  private canvas: HTMLCanvasElement;
  private titleOverlay: HTMLElement;
  private modalOverlay: HTMLElement;
  private consolePanel: HTMLElement;

  // HUD Elements
  private hudCaseBadge: HTMLElement;
  private hudCaseTitle: HTMLElement;
  private hudBriefText: HTMLElement;
  private hudScore: HTMLElement;
  private btnMute: HTMLButtonElement;

  // Control Inputs
  private slAperture: HTMLInputElement;
  private slCurvature: HTMLInputElement;
  private slConeR: HTMLInputElement;
  private slConeG: HTMLInputElement;
  private slConeB: HTMLInputElement;
  private valAperture: HTMLElement;
  private valCurvature: HTMLElement;
  private valConeR: HTMLElement;
  private valConeG: HTMLElement;
  private valConeB: HTMLElement;
  private btnStabilize: HTMLButtonElement;

  // Modal Elements
  private modalTag: HTMLElement;
  private modalTitle: HTMLElement;
  private modalInsight: HTMLElement;
  private modalStats: HTMLElement;
  private btnModalAction: HTMLButtonElement;

  constructor() {
    this.canvasWrap = document.getElementById('canvas-wrap')!;
    this.canvas = document.getElementById('lab-canvas') as HTMLCanvasElement;
    this.titleOverlay = document.getElementById('title-overlay')!;
    this.modalOverlay = document.getElementById('modal-overlay')!;
    this.consolePanel = document.getElementById('control-console')!;

    this.hudCaseBadge = document.getElementById('hud-case-badge')!;
    this.hudCaseTitle = document.getElementById('hud-case-title')!;
    this.hudBriefText = document.getElementById('hud-brief')!;
    this.hudScore = document.getElementById('hud-score')!;
    this.btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

    this.slAperture = document.getElementById('sl-aperture') as HTMLInputElement;
    this.slCurvature = document.getElementById('sl-curvature') as HTMLInputElement;
    this.slConeR = document.getElementById('sl-cone-r') as HTMLInputElement;
    this.slConeG = document.getElementById('sl-cone-g') as HTMLInputElement;
    this.slConeB = document.getElementById('sl-cone-b') as HTMLInputElement;

    this.valAperture = document.getElementById('val-aperture')!;
    this.valCurvature = document.getElementById('val-curvature')!;
    this.valConeR = document.getElementById('val-cone-r')!;
    this.valConeG = document.getElementById('val-cone-g')!;
    this.valConeB = document.getElementById('val-cone-b')!;
    this.btnStabilize = document.getElementById('btn-stabilize') as HTMLButtonElement;

    this.modalTag = document.getElementById('modal-tag')!;
    this.modalTitle = document.getElementById('modal-title')!;
    this.modalInsight = document.getElementById('modal-insight')!;
    this.modalStats = document.getElementById('modal-stats')!;
    this.btnModalAction = document.getElementById('btn-modal-action') as HTMLButtonElement;

    this.state = createInitialState(0);
    this.renderer = new LabRenderer(this.canvas);
    this.audio = new LabAudio();

    this.bindEvents();
    this.registerWindowHandle();
    this.handleResize();
    this.syncUiFromState();

    // Load persisted best score asynchronously
    void loadState<number>(BEST_SCORE_KEY, 0).then((saved) => {
      if (typeof saved === 'number' && saved > this.state.bestScore) {
        this.state.bestScore = saved;
      }
    });

    // Wait for OFL fonts then render cleanly
    void document.fonts.ready.then(() => {
      this.renderer.render(this.state);
    });

    this.lastTs = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);

    // Start CTA button
    const btnStart = document.getElementById('btn-start') as HTMLButtonElement;
    btnStart.addEventListener('click', () => {
      void this.audio.unlockAndStart();
      this.audio.playUiClick();
      this.startGame();
    });

    // Modal action button (Next Case / Replay Lab)
    this.btnModalAction.addEventListener('click', () => {
      void this.audio.unlockAndStart();
      this.audio.playUiClick();
      if (this.state.screen === 'case_complete') {
        loadCase(this.state, this.state.caseIndex + 1);
        this.state.screen = 'playing';
        this.syncUiFromState();
      } else if (this.state.screen === 'gameover') {
        this.startGame();
      }
    });

    // Mute toggle
    this.btnMute.addEventListener('click', () => {
      void this.audio.unlockAndStart();
      const muted = this.audio.toggleMute();
      this.btnMute.textContent = muted ? 'AUDIO OFF' : 'AUDIO ON';
      this.btnMute.classList.toggle('muted', muted);
    });

    // Sliders
    const bindSlider = (
      input: HTMLInputElement,
      key: keyof OpticsControls
    ): void => {
      input.addEventListener('input', () => {
        if (this.state.screen !== 'playing') return;
        void this.audio.unlockAndStart();
        const val = Number(input.value) / 100;
        setControlValues(this.state, { [key]: val });
        this.audio.playDialTick(val);
        this.syncReadouts();
      });
    };

    bindSlider(this.slAperture, 'aperture');
    bindSlider(this.slCurvature, 'curvature');
    bindSlider(this.slConeR, 'coneR');
    bindSlider(this.slConeG, 'coneG');
    bindSlider(this.slConeB, 'coneB');

    // Stabilize button
    this.btnStabilize.addEventListener('click', () => {
      if (this.state.screen !== 'playing') return;
      void this.audio.unlockAndStart();
      if (triggerStabilize(this.state)) {
        this.audio.playStabilize();
        navigator.vibrate?.(15);
        this.syncReadouts();
      }
    });

    // Keyboard controls
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space' && this.state.screen === 'playing') {
        e.preventDefault();
        void this.audio.unlockAndStart();
        if (triggerStabilize(this.state)) {
          this.audio.playStabilize();
          this.syncReadouts();
        }
        return;
      }
      if (e.code === 'Enter') {
        if (this.state.screen === 'title') {
          void this.audio.unlockAndStart();
          this.audio.playUiClick();
          this.startGame();
        } else if (this.state.screen === 'case_complete') {
          void this.audio.unlockAndStart();
          this.audio.playUiClick();
          loadCase(this.state, this.state.caseIndex + 1);
          this.state.screen = 'playing';
          this.syncUiFromState();
        } else if (this.state.screen === 'gameover') {
          void this.audio.unlockAndStart();
          this.audio.playUiClick();
          this.startGame();
        }
        return;
      }
      if (e.code === 'KeyM') {
        const muted = this.audio.toggleMute();
        this.btnMute.textContent = muted ? 'AUDIO OFF' : 'AUDIO ON';
        this.btnMute.classList.toggle('muted', muted);
        return;
      }
      this.keysHeld.add(e.code);
    });

    window.addEventListener('keyup', (e) => {
      this.keysHeld.delete(e.code);
    });
  }

  private handleResize = (): void => {
    const rect = this.canvasWrap.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      this.renderer.resize(rect.width, rect.height);
      this.renderer.render(this.state);
    }
  };

  public startGame(): void {
    this.state.score = 0;
    this.state.completedCases = 0;
    this.state.lives = 3;
    loadCase(this.state, 0);
    this.state.screen = 'playing';
    this.syncUiFromState();
    requestAnimationFrame(() => this.handleResize());
  }

  private pollContinuousInput(dt: number): void {
    if (this.state.screen !== 'playing') return;

    let dCurv = 0;
    let dAper = 0;
    const speed = 0.55;

    if (this.keysHeld.has('ArrowRight') || this.keysHeld.has('KeyD')) dCurv += speed * dt;
    if (this.keysHeld.has('ArrowLeft') || this.keysHeld.has('KeyA')) dCurv -= speed * dt;
    if (this.keysHeld.has('ArrowUp') || this.keysHeld.has('KeyW')) dAper += speed * dt;
    if (this.keysHeld.has('ArrowDown') || this.keysHeld.has('KeyS')) dAper -= speed * dt;

    // Hardware gamepad support
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = pads[0];
    if (pad) {
      if (Math.abs(pad.axes[0] ?? 0) > 0.18) dCurv += pad.axes[0] * speed * dt;
      if (Math.abs(pad.axes[1] ?? 0) > 0.18) dAper -= pad.axes[1] * speed * dt;
      const stabPressed = Boolean(pad.buttons[0]?.pressed || pad.buttons[2]?.pressed);
      if (stabPressed && !this.lastGamepadStabilize) {
        if (triggerStabilize(this.state)) {
          this.audio.playStabilize();
        }
      }
      this.lastGamepadStabilize = stabPressed;
    }

    if (dCurv !== 0 || dAper !== 0) {
      setControlValues(this.state, {
        curvature: this.state.controls.curvature + dCurv,
        aperture: this.state.controls.aperture + dAper,
      });
      this.syncSliders();
      this.syncReadouts();
    }
  }

  private simEvents = {
    onFlashWarn: () => {
      this.audio.playFlashWarn();
    },
    onFlashSpike: () => {
      this.audio.playFlashSpike();
      navigator.vibrate?.([30, 40, 30]);
    },
    onFocusLockTick: () => {
      this.audio.playFocusLock();
    },
    onCaseComplete: (_caseIndex: number, _bonus: number) => {
      this.audio.playCaseComplete();
      navigator.vibrate?.([20, 30, 40]);
      void saveState(BEST_SCORE_KEY, this.state.bestScore);
      this.syncUiFromState();
    },
  };

  private loop = (ts: number): void => {
    const dt = Math.min(0.05, Math.max(0, (ts - this.lastTs) / 1000));
    this.lastTs = ts;

    if (!this.paused) {
      this.pollContinuousInput(dt);
      stepSimulation(this.state, dt, this.simEvents);
      this.updateLiveHud();
      this.renderer.render(this.state);
    }

    this.rafId = requestAnimationFrame(this.loop);
  };

  private syncUiFromState(): void {
    const screen = this.state.screen;
    const cfg = getActiveCase(this.state);

    this.titleOverlay.classList.toggle('hidden', screen !== 'title');
    this.modalOverlay.classList.toggle(
      'hidden',
      screen !== 'case_complete' && screen !== 'gameover'
    );
    this.consolePanel.classList.toggle('disabled', screen !== 'playing');

    this.hudCaseBadge.textContent = `${cfg.code} / 0${CALIBRATION_CASES.length}`;
    this.hudCaseTitle.textContent = cfg.title;
    this.hudBriefText.textContent = cfg.brief;
    this.hudScore.textContent = `SCORE ${this.state.score}`;

    this.syncSliders();
    this.syncReadouts();

    if (screen === 'case_complete') {
      this.modalTag.textContent = `${cfg.code} CALIBRATED`;
      this.modalTitle.textContent = cfg.title;
      this.modalInsight.textContent = cfg.insight;
      this.modalStats.textContent = `CASE BONUS +${this.state.lastCaseBonus}  ·  TOTAL ${this.state.score}`;
      this.btnModalAction.textContent = 'NEXT CASE →';
    } else if (screen === 'gameover') {
      const grade =
        this.state.score >= 3800 ? 'S' : this.state.score >= 3100 ? 'A' : 'B';
      this.modalTag.textContent = 'ALL 5 OPTICS CALIBRATED';
      this.modalTitle.textContent = `LAB COMPLETE · GRADE ${grade}`;
      this.modalInsight.textContent =
        'You successfully calibrated myopia, hyperopia, scotopic night vision, chromatic color constancy, and full blind-spot predictive cortex sync.';
      this.modalStats.textContent = `FINAL SCORE ${this.state.score}  ·  BEST ${this.state.bestScore}`;
      this.btnModalAction.textContent = 'REPLAY LAB';
    }
  }

  private syncSliders(): void {
    this.slAperture.value = String(Math.round(this.state.controls.aperture * 100));
    this.slCurvature.value = String(Math.round(this.state.controls.curvature * 100));
    this.slConeR.value = String(Math.round(this.state.controls.coneR * 100));
    this.slConeG.value = String(Math.round(this.state.controls.coneG * 100));
    this.slConeB.value = String(Math.round(this.state.controls.coneB * 100));
  }

  private syncReadouts(): void {
    const c = this.state.controls;
    const fStop = (16 - c.aperture * 14.6).toFixed(1);
    const diopter = ((c.curvature - 0.5) * 12).toFixed(1);
    this.valAperture.textContent = `f/${fStop}`;
    this.valCurvature.textContent = `${Number(diopter) >= 0 ? '+' : ''}${diopter} D`;
    this.valConeR.textContent = `${Math.round(c.coneR * 100)}%`;
    this.valConeG.textContent = `${Math.round(c.coneG * 100)}%`;
    this.valConeB.textContent = `${Math.round(c.coneB * 100)}%`;
  }

  private updateLiveHud(): void {
    this.hudScore.textContent = `SCORE ${this.state.score}`;
    const cd = this.state.hazards.stabilizeCooldown;
    if (cd > 0.05) {
      this.btnStabilize.textContent = `COOLING ${cd.toFixed(1)}s`;
      this.btnStabilize.classList.add('cooling');
    } else {
      const urgent =
        Math.abs(this.state.hazards.driftOffset) > 0.05 ||
        this.state.hazards.strain > 0.45 ||
        this.state.hazards.flashBlindness > 0.15;
      this.btnStabilize.textContent = urgent ? 'STABILIZE !' : 'STABILIZE';
      this.btnStabilize.classList.remove('cooling');
      this.btnStabilize.classList.toggle('urgent', urgent);
    }
  }

  private registerWindowHandle(): void {
    const app = this;
    window.game = {
      get state() {
        const s = app.state;
        return {
          screen: s.screen,
          score: s.score,
          lives: s.lives,
          caseIndex: s.caseIndex,
          syncPercent: s.metrics.syncPercent,
          player: {
            aperture: s.controls.aperture,
            curvature: s.controls.curvature,
            coneR: s.controls.coneR,
            coneG: s.controls.coneG,
            coneB: s.controls.coneB,
            strain: s.hazards.strain,
            driftOffset: s.hazards.driftOffset,
          },
        };
      },
      sim(seconds: number) {
        const step = 1 / 60;
        let rem = Math.max(0, seconds);
        while (rem > 0) {
          const dt = Math.min(step, rem);
          stepSimulation(app.state, dt, app.simEvents);
          rem -= dt;
        }
        app.syncUiFromState();
        app.renderer.render(app.state);
      },
      pause() {
        app.paused = true;
      },
      resume() {
        app.paused = false;
        app.lastTs = performance.now();
      },
      startGame() {
        app.startGame();
      },
      selectCase(index: number) {
        loadCase(app.state, index);
        app.state.screen = 'playing';
        app.syncUiFromState();
        app.renderer.render(app.state);
      },
      setControls(partial: Partial<OpticsControls>) {
        setControlValues(app.state, partial);
        app.syncSliders();
        app.syncReadouts();
        app.renderer.render(app.state);
      },
      stabilize() {
        triggerStabilize(app.state);
        app.syncReadouts();
        app.renderer.render(app.state);
      },
    };
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new RetinalLabApp();
});
