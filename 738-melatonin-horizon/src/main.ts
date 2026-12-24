import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { Soundscape } from './audio/soundscape';
import {
  DialRenderer,
  angleToHour,
  type DialGeometry,
  type PhotonParticle,
  type RipplePulse,
} from './render/dialRenderer';
import {
  evaluateDay,
  formatHour24,
  formatPhaseOffset,
  signedHourDiff,
  snapQuarterHour,
  wrapHour,
} from './sim/circadian';
import { SCENARIOS } from './sim/scenarios';
import type {
  DailySchedule,
  DayMetrics,
  GameScreen,
  SavedProgress,
  ScenarioConfig,
  TokenId,
} from './types';

const DEFAULT_PROGRESS: SavedProgress = {
  schemaVersion: 1,
  unlockedScenarioIndex: 0,
  bestScores: {},
  bestStars: {},
  totalScore: 0,
  muted: false,
};

const TOKEN_INFO: Record<TokenId, { name: string; hint: string; toggleable: boolean }> = {
  light: {
    name: 'Morning Light',
    hint: 'Blue-sky photons reset SCN & start the 14h melatonin countdown.',
    toggleable: false,
  },
  meal: {
    name: 'Last Meal',
    hint: 'Finish dinner 3h+ before sleep to avoid peripheral clock drift.',
    toggleable: false,
  },
  caffeine: {
    name: 'Caffeine',
    hint: '5.5h half-life. Clear before melatonin onset to protect deep sleep.',
    toggleable: true,
  },
  phone: {
    name: 'Night Phone',
    hint: 'Midnight blue glare tricks retinal cells & delays melatonin onset.',
    toggleable: true,
  },
};

class MelatoninHorizonGame {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private renderer = new DialRenderer();
  private sound = new Soundscape();

  private width = 1280;
  private height = 720;
  private dpr = 1;
  private geo: DialGeometry;

  private screen: GameScreen = 'title';
  private scenarioIndex = 0;
  private scenario: ScenarioConfig = SCENARIOS[0];
  private day = 1;
  private score = 0;
  private phaseOffset = SCENARIOS[0].initialPhaseOffset;
  private socialJetLag = SCENARIOS[0].initialSocialJetLag;
  private previousLightHour: number | null = null;
  private schedule: DailySchedule = { ...SCENARIOS[0].defaultSchedule };
  private metrics: DayMetrics;

  private selectedToken: TokenId = 'light';
  private draggingToken: TokenId | null = null;
  private hoveredToken: TokenId | null = null;
  private activePointerId: number | null = null;

  private simulating = false;
  private simHour = 5.0;
  private simElapsedHours = 0;
  private photonEventFired = false;
  private phoneEventFired = false;

  private paused = false;
  private timeSec = 0;
  private lastRafMs = 0;
  private rafId = 0;
  private gamepadCooldown = 0;

  private photons: PhotonParticle[] = [];
  private ripples: RipplePulse[] = [];

  private progress: SavedProgress = { ...DEFAULT_PROGRESS };
  private unsubAutoSave: (() => void) | null = null;

  // DOM elements
  private elTitleOverlay!: HTMLElement;
  private elHud!: HTMLElement;
  private elModalOverlay!: HTMLElement;
  private elModalTitle!: HTMLElement;
  private elModalSubtitle!: HTMLElement;
  private elModalStats!: HTMLElement;
  private elModalInsights!: HTMLElement;
  private elModalPrimaryBtn!: HTMLButtonElement;
  private elModalSecondaryBtn!: HTMLButtonElement;

  private elScenarioName!: HTMLElement;
  private elDayBadge!: HTMLElement;
  private elAlignmentVal!: HTMLElement;
  private elAlignmentBar!: HTMLElement;
  private elCognitiveVal!: HTMLElement;
  private elCognitiveBar!: HTMLElement;
  private elSleepVal!: HTMLElement;
  private elSleepBar!: HTMLElement;
  private elJetLagVal!: HTMLElement;
  private elJetLagBar!: HTMLElement;
  private elJetLagEffect!: HTMLElement;
  private elTokenTitle!: HTMLElement;
  private elTokenTime!: HTMLElement;
  private elTokenHint!: HTMLElement;
  private elTokenSlider!: HTMLInputElement;
  private elTokenToggleBtn!: HTMLButtonElement;
  private elRunDayBtn!: HTMLButtonElement;
  private elMuteBtn!: HTMLButtonElement;
  private elBriefingText!: HTMLElement;
  private elScenarioPills!: HTMLElement;
  private elTokenButtons!: NodeListOf<HTMLButtonElement>;

  constructor() {
    const canvas = document.getElementById('game-canvas') as HTMLCanvasElement | null;
    if (!canvas) throw new Error('Missing #game-canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Unable to acquire 2D context');

    this.canvas = canvas;
    this.ctx = ctx;

    this.metrics = evaluateDay(
      this.scenario,
      this.schedule,
      this.phaseOffset,
      this.socialJetLag,
      this.previousLightHour,
    );
    this.geo = this.renderer.computeGeometry(1280, 720, 640, 360, 260);

    this.bindDom();
    this.bindEvents();
    this.registerWindowHandle();
    this.handleResize();
    this.updateUI();
    this.hydrateSave();

    document.fonts?.ready?.then(() => {
      this.renderFrame();
    });

    this.lastRafMs = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  private bindDom(): void {
    const q = <T extends HTMLElement>(id: string): T => {
      const el = document.getElementById(id) as T | null;
      if (!el) throw new Error(`Missing DOM element #${id}`);
      return el;
    };

    this.elTitleOverlay = q('title-overlay');
    this.elHud = q('hud-layer');
    this.elModalOverlay = q('modal-overlay');
    this.elModalTitle = q('modal-title');
    this.elModalSubtitle = q('modal-subtitle');
    this.elModalStats = q('modal-stats');
    this.elModalInsights = q('modal-insights');
    this.elModalPrimaryBtn = q('modal-primary-btn');
    this.elModalSecondaryBtn = q('modal-secondary-btn');

    this.elScenarioName = q('hud-scenario-name');
    this.elDayBadge = q('hud-day-badge');
    this.elAlignmentVal = q('metric-alignment-val');
    this.elAlignmentBar = q('metric-alignment-bar');
    this.elCognitiveVal = q('metric-cognitive-val');
    this.elCognitiveBar = q('metric-cognitive-bar');
    this.elSleepVal = q('metric-sleep-val');
    this.elSleepBar = q('metric-sleep-bar');
    this.elJetLagVal = q('metric-jetlag-val');
    this.elJetLagBar = q('metric-jetlag-bar');
    this.elJetLagEffect = q('metric-jetlag-effect');

    this.elTokenTitle = q('token-ctrl-title');
    this.elTokenTime = q('token-ctrl-time');
    this.elTokenHint = q('token-ctrl-hint');
    this.elTokenSlider = q('token-slider');
    this.elTokenToggleBtn = q('token-toggle-btn');
    this.elRunDayBtn = q('run-day-btn');
    this.elMuteBtn = q('mute-btn');
    this.elBriefingText = q('hud-briefing');
    this.elScenarioPills = q('title-scenarios');
    this.elTokenButtons = document.querySelectorAll<HTMLButtonElement>('[data-token-select]');
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);

    // Start CTA on Title screen
    const startBtn = document.getElementById('start-btn');
    startBtn?.addEventListener('click', () => {
      this.sound.unlock();
      this.startScenario(this.scenarioIndex);
    });

    // Scenario selector pills on Title screen
    this.renderScenarioPills();

    // Pointer interaction directly on the 24h dial canvas
    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    window.addEventListener('pointercancel', this.handlePointerUp);

    // Token selector buttons
    this.elTokenButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        this.sound.unlock();
        const id = btn.dataset.tokenSelect as TokenId | undefined;
        if (id) {
          this.selectedToken = id;
          this.sound.playDialTick(0.3);
          this.updateUI();
        }
      });
    });

    // Fine-tune step buttons & slider
    document.getElementById('step-minus-btn')?.addEventListener('click', () => {
      this.sound.unlock();
      this.nudgeSelectedToken(-0.25);
    });
    document.getElementById('step-plus-btn')?.addEventListener('click', () => {
      this.sound.unlock();
      this.nudgeSelectedToken(0.25);
    });
    this.elTokenSlider.addEventListener('input', () => {
      this.sound.unlock();
      const val = parseFloat(this.elTokenSlider.value);
      this.setTokenHour(this.selectedToken, val);
    });

    this.elTokenToggleBtn.addEventListener('click', () => {
      this.sound.unlock();
      if (this.selectedToken === 'caffeine' || this.selectedToken === 'phone') {
        this.toggleToken(this.selectedToken);
      }
    });

    this.elRunDayBtn.addEventListener('click', () => {
      this.sound.unlock();
      if (this.simulating) {
        this.finishDaySimulationImmediately();
      } else {
        this.runDay();
      }
    });

    this.elMuteBtn.addEventListener('click', () => {
      const muted = this.sound.toggleMute();
      this.progress.muted = muted;
      this.updateMuteLabel();
    });

    document.getElementById('menu-btn')?.addEventListener('click', () => {
      this.sound.unlock();
      this.screen = 'title';
      this.simulating = false;
      this.renderScenarioPills();
      this.updateUI();
    });

    this.elModalPrimaryBtn.addEventListener('click', () => {
      this.sound.unlock();
      if (this.screen === 'summary') {
        this.nextDay();
      } else if (this.screen === 'victory') {
        const nextIdx = (this.scenarioIndex + 1) % SCENARIOS.length;
        this.startScenario(nextIdx);
      } else if (this.screen === 'gameover') {
        this.startScenario(this.scenarioIndex);
      }
    });

    this.elModalSecondaryBtn.addEventListener('click', () => {
      this.sound.unlock();
      if (this.screen === 'summary') {
        this.startScenario(this.scenarioIndex);
      } else {
        this.screen = 'title';
        this.renderScenarioPills();
        this.updateUI();
      }
    });
  }

  private async hydrateSave(): Promise<void> {
    try {
      const saved = await loadState<Partial<SavedProgress>>('melatonin_horizon_save', DEFAULT_PROGRESS);
      if (saved && typeof saved === 'object') {
        this.progress = {
          ...DEFAULT_PROGRESS,
          ...saved,
          unlockedScenarioIndex: Number.isFinite(saved.unlockedScenarioIndex)
            ? Math.max(0, Math.min(SCENARIOS.length - 1, saved.unlockedScenarioIndex!))
            : 0,
          totalScore: Number.isFinite(saved.totalScore) ? saved.totalScore! : 0,
          bestScores: saved.bestScores && typeof saved.bestScores === 'object' ? { ...saved.bestScores } : {},
          bestStars: saved.bestStars && typeof saved.bestStars === 'object' ? { ...saved.bestStars } : {},
        };
        this.renderScenarioPills();
      }
    } catch {
      // Safe fallback to default progress
    }

    this.unsubAutoSave = registerAutoSave(() => ({ melatonin_horizon_save: this.progress }), {
      intervalMs: 12000,
    });
    window.addEventListener('beforeunload', () => {
      this.unsubAutoSave?.();
    });
  }

  private persistProgress(): void {
    saveState('melatonin_horizon_save', this.progress).catch(() => {});
  }

  private renderScenarioPills(): void {
    this.elScenarioPills.innerHTML = '';
    SCENARIOS.forEach((sc, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `scenario-pill${idx === this.scenarioIndex ? ' active' : ''}`;
      const best = this.progress.bestScores[sc.id];
      btn.innerHTML = `
        <span class="pill-title">${sc.index + 1}. ${sc.title}</span>
        <span class="pill-meta">${best ? `Best ${best}` : `${formatPhaseOffset(sc.initialPhaseOffset)} offset`}</span>
      `;
      btn.addEventListener('click', () => {
        this.sound.unlock();
        this.scenarioIndex = idx;
        this.scenario = SCENARIOS[idx];
        this.schedule = { ...this.scenario.defaultSchedule };
        this.phaseOffset = this.scenario.initialPhaseOffset;
        this.socialJetLag = this.scenario.initialSocialJetLag;
        this.recomputeMetrics();
        this.renderScenarioPills();
        this.sound.playDialTick(0.2);
      });
      this.elScenarioPills.appendChild(btn);
    });
  }

  private handleResize = (): void => {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;

    // Place the circular dial intelligently based on desktop vs compact/portrait viewport
    const isPortrait = this.height > this.width * 1.05;
    const isCompactLandscape = !isPortrait && this.height < 460;

    if (isPortrait) {
      // Portrait phone: dial sits comfortably in the upper-middle region above the bottom controls
      const topSafe = 112;
      const bottomPanel = 230;
      const availH = Math.max(180, this.height - topSafe - bottomPanel);
      const maxR = Math.min(this.width * 0.42, availH * 0.46);
      this.geo = this.renderer.computeGeometry(
        this.width,
        this.height,
        this.width * 0.5,
        topSafe + availH * 0.5,
        maxR,
      );
    } else if (isCompactLandscape) {
      // Landscape phone (e.g. 844x390): dial centered in the middle-left, compact side panel on right
      const leftPad = 175;
      const rightPad = 248;
      const availW = Math.max(180, this.width - leftPad - rightPad);
      const maxR = Math.min(availW * 0.44, (this.height - 62) * 0.45);
      this.geo = this.renderer.computeGeometry(
        this.width,
        this.height,
        leftPad + availW * 0.5,
        this.height * 0.52,
        maxR,
      );
    } else {
      // Desktop & editor pane: left metrics panel (~245px) and right control panel (~265px)
      const leftPanel = this.width < 940 ? 200 : 255;
      const rightPanel = this.width < 940 ? 225 : 275;
      const availW = Math.max(240, this.width - leftPanel - rightPanel);
      const availH = Math.max(240, this.height - 96);
      const maxR = Math.min(availW * 0.43, availH * 0.44, 270);
      this.geo = this.renderer.computeGeometry(
        this.width,
        this.height,
        leftPanel + availW * 0.5,
        this.height * 0.52,
        maxR,
      );
    }
  };

  private handlePointerDown = (e: PointerEvent): void => {
    this.sound.unlock();
    if (this.screen !== 'playing' || this.simulating) return;

    const rect = this.canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    const hitRadius = e.pointerType === 'touch' ? 40 : 30;
    const hit = this.renderer.hitTestToken(this.geo, this.schedule, px, py, hitRadius);
    if (hit) {
      this.selectedToken = hit;
      this.draggingToken = hit;
      this.activePointerId = e.pointerId;
      this.canvas.setPointerCapture?.(e.pointerId);
      this.sound.playDialTick(0.4);
      this.updateUI();
      return;
    }

    // If user clicks/taps directly on the 24h ring track, move the currently selected token there
    const distFromCenter = Math.hypot(px - this.geo.cx, py - this.geo.cy);
    if (Math.abs(distFromCenter - this.geo.tokenR) < 38) {
      const hour = snapQuarterHour(angleToHour(Math.atan2(py - this.geo.cy, px - this.geo.cx)));
      this.setTokenHour(this.selectedToken, hour);
      this.draggingToken = this.selectedToken;
      this.activePointerId = e.pointerId;
      this.canvas.setPointerCapture?.(e.pointerId);
    }
  };

  private handlePointerMove = (e: PointerEvent): void => {
    const rect = this.canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    if (this.draggingToken && this.activePointerId === e.pointerId) {
      const angle = Math.atan2(py - this.geo.cy, px - this.geo.cx);
      const snapped = snapQuarterHour(angleToHour(angle));
      this.setTokenHour(this.draggingToken, snapped);
      return;
    }

    if (this.screen === 'playing' && !this.simulating) {
      const hit = this.renderer.hitTestToken(this.geo, this.schedule, px, py, 28);
      this.hoveredToken = hit;
      this.canvas.style.cursor = hit ? 'grab' : 'default';
    } else {
      this.hoveredToken = null;
      this.canvas.style.cursor = 'default';
    }
  };

  private handlePointerUp = (e: PointerEvent): void => {
    if (this.activePointerId !== null && e.pointerId === this.activePointerId) {
      this.draggingToken = null;
      this.activePointerId = null;
      this.canvas.style.cursor = 'default';
    }
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (e.key === 'm' || e.key === 'M') {
      const muted = this.sound.toggleMute();
      this.progress.muted = muted;
      this.updateMuteLabel();
      return;
    }

    if (this.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      this.sound.unlock();
      this.startScenario(this.scenarioIndex);
      return;
    }

    if (this.screen === 'summary' && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      this.nextDay();
      return;
    }

    if (this.screen !== 'playing') return;

    const order: TokenId[] = ['light', 'meal', 'caffeine', 'phone'];
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
      e.preventDefault();
      this.nudgeSelectedToken(-0.25);
    } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
      e.preventDefault();
      this.nudgeSelectedToken(0.25);
    } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
      e.preventDefault();
      const idx = (order.indexOf(this.selectedToken) + order.length - 1) % order.length;
      this.selectedToken = order[idx];
      this.sound.playDialTick(0.25);
      this.updateUI();
    } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
      e.preventDefault();
      const idx = (order.indexOf(this.selectedToken) + 1) % order.length;
      this.selectedToken = order[idx];
      this.sound.playDialTick(0.25);
      this.updateUI();
    } else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      if (this.simulating) this.finishDaySimulationImmediately();
      else this.runDay();
    }
  };

  private pollGamepad(dt: number): void {
    if (this.gamepadCooldown > 0) {
      this.gamepadCooldown -= dt;
      return;
    }
    const pads = navigator.getGamepads?.();
    if (!pads) return;
    for (const pad of pads) {
      if (!pad) continue;
      const ax = pad.axes[0] || 0;
      const ay = pad.axes[1] || 0;
      if (this.screen === 'playing' && !this.simulating) {
        if (Math.abs(ax) > 0.5) {
          this.nudgeSelectedToken(ax > 0 ? 0.25 : -0.25);
          this.gamepadCooldown = 0.14;
          return;
        }
        if (Math.abs(ay) > 0.6) {
          const order: TokenId[] = ['light', 'meal', 'caffeine', 'phone'];
          const idx = (order.indexOf(this.selectedToken) + (ay > 0 ? 1 : -1) + order.length) % order.length;
          this.selectedToken = order[idx];
          this.sound.playDialTick(0.2);
          this.updateUI();
          this.gamepadCooldown = 0.22;
          return;
        }
        if (pad.buttons[0]?.pressed) {
          this.runDay();
          this.gamepadCooldown = 0.4;
          return;
        }
      } else if (this.screen === 'summary' && pad.buttons[0]?.pressed) {
        this.nextDay();
        this.gamepadCooldown = 0.4;
        return;
      }
    }
  }

  startScenario(index = 0): void {
    this.scenarioIndex = Math.max(0, Math.min(SCENARIOS.length - 1, index));
    this.scenario = SCENARIOS[this.scenarioIndex];
    this.day = 1;
    this.score = 0;
    this.phaseOffset = this.scenario.initialPhaseOffset;
    this.socialJetLag = this.scenario.initialSocialJetLag;
    this.previousLightHour = null;
    this.schedule = { ...this.scenario.defaultSchedule };
    this.selectedToken = 'light';
    this.simulating = false;
    this.simHour = 5.0;
    this.photons = [];
    this.ripples = [];
    this.screen = 'playing';

    this.recomputeMetrics();
    this.sound.setMood(this.metrics.alignmentPct, this.socialJetLag);
    this.updateUI();
  }

  setTokenHour(token: TokenId, hour: number): void {
    if (this.simulating) return;
    const snapped = snapQuarterHour(hour);
    const prev = this.renderer.getHourForToken(this.schedule, token);
    if (Math.abs(prev - snapped) < 0.01) return;

    if (token === 'light') this.schedule.lightHour = snapped;
    else if (token === 'meal') this.schedule.mealHour = snapped;
    else if (token === 'caffeine') {
      this.schedule.caffeineHour = snapped;
      this.schedule.caffeineEnabled = true;
    } else if (token === 'phone') {
      this.schedule.phoneHour = snapped;
      this.schedule.phoneEnabled = true;
    }

    this.recomputeMetrics();
    this.sound.playDialTick((snapped / 24) * 0.6);
    if (token === 'light') {
      this.spawnPhotonsFromToken('light', '#7DD3FC', 4);
    }
    this.updateUI();
  }

  toggleToken(token: 'caffeine' | 'phone'): void {
    if (this.simulating) return;
    if (token === 'caffeine') {
      this.schedule.caffeineEnabled = !this.schedule.caffeineEnabled;
      this.sound.playToggle(this.schedule.caffeineEnabled);
    } else {
      this.schedule.phoneEnabled = !this.schedule.phoneEnabled;
      this.sound.playToggle(this.schedule.phoneEnabled);
    }
    this.recomputeMetrics();
    this.updateUI();
  }

  private nudgeSelectedToken(deltaHours: number): void {
    const cur = this.renderer.getHourForToken(this.schedule, this.selectedToken);
    this.setTokenHour(this.selectedToken, wrapHour(cur + deltaHours));
  }

  private recomputeMetrics(): void {
    this.metrics = evaluateDay(
      this.scenario,
      this.schedule,
      this.phaseOffset,
      this.socialJetLag,
      this.previousLightHour,
    );
    this.sound.setMood(this.metrics.alignmentPct, this.metrics.nextSocialJetLag);
  }

  runDay(): void {
    if (this.screen !== 'playing' || this.simulating) return;
    this.recomputeMetrics();
    this.simulating = true;
    this.simHour = 4.0;
    this.simElapsedHours = 0;
    this.photonEventFired = false;
    this.phoneEventFired = false;
    this.sound.playDialTick(0.6);
    this.updateUI();
  }

  private finishDaySimulationImmediately(): void {
    if (!this.simulating) return;
    this.completeDaySimulation();
  }

  private completeDaySimulation(): void {
    this.simulating = false;
    this.previousLightHour = this.schedule.lightHour;
    this.phaseOffset = this.metrics.nextPhaseOffset;
    this.socialJetLag = this.metrics.nextSocialJetLag;
    this.score += this.metrics.dayScore;
    this.sound.setMood(this.metrics.alignmentPct, this.socialJetLag);

    const goalsMet =
      this.metrics.alignmentPct >= this.scenario.goalAlignment &&
      this.metrics.sleepQualityPct >= this.scenario.goalSleepQuality &&
      this.metrics.cognitivePct >= this.scenario.goalCognitive;

    if (this.socialJetLag >= 100) {
      this.screen = 'gameover';
      this.sound.playDayComplete(false);
    } else if (goalsMet && this.day >= Math.min(2, this.scenario.maxDays)) {
      // Scenario mastered!
      this.screen = 'victory';
      this.sound.playDayComplete(true);
      this.recordScenarioVictory();
    } else if (this.day >= this.scenario.maxDays) {
      if (goalsMet) {
        this.screen = 'victory';
        this.sound.playDayComplete(true);
        this.recordScenarioVictory();
      } else {
        this.screen = 'gameover';
        this.sound.playDayComplete(false);
      }
    } else {
      this.screen = 'summary';
      this.sound.playDayComplete(this.metrics.dayScore >= 72);
    }

    this.updateUI();
  }

  private recordScenarioVictory(): void {
    const avgScore = Math.round(this.score / Math.max(1, this.day));
    const prevBest = this.progress.bestScores[this.scenario.id] || 0;
    if (avgScore > prevBest) {
      this.progress.bestScores[this.scenario.id] = avgScore;
    }
    const stars = avgScore >= 90 ? 3 : avgScore >= 82 ? 2 : 1;
    this.progress.bestStars[this.scenario.id] = Math.max(
      this.progress.bestStars[this.scenario.id] || 0,
      stars,
    );
    this.progress.unlockedScenarioIndex = Math.max(
      this.progress.unlockedScenarioIndex,
      Math.min(SCENARIOS.length - 1, this.scenarioIndex + 1),
    );
    this.progress.totalScore = Object.values(this.progress.bestScores).reduce((a, b) => a + b, 0);
    this.persistProgress();
  }

  nextDay(): void {
    if (this.screen !== 'summary') return;
    this.day++;
    this.screen = 'playing';
    this.recomputeMetrics();
    this.sound.playDialTick(0.45);
    this.updateUI();
  }

  private spawnPhotonsFromToken(token: TokenId, color: string, count: number): void {
    const pos = this.renderer.getTokenPosition(this.geo, this.renderer.getHourForToken(this.schedule, token));
    for (let i = 0; i < count; i++) {
      const jitterX = (Math.random() - 0.5) * 18;
      const jitterY = (Math.random() - 0.5) * 18;
      this.photons.push({
        x: pos.x + jitterX,
        y: pos.y + jitterY,
        tx: this.geo.cx,
        ty: this.geo.cy,
        progress: -i * 0.08,
        speed: 1.55 + Math.random() * 0.45,
        color,
        size: 2.6 + Math.random() * 2.2,
      });
    }
  }

  private spawnRipple(color: string): void {
    this.ripples.push({
      radius: this.geo.coreR * 0.65,
      maxRadius: this.geo.outerR * 0.92,
      alpha: 0.72,
      color,
    });
  }

  /** Advance simulation deterministically by `dt` seconds */
  step(dt: number): void {
    const clampedDt = Math.min(dt, 0.1);
    this.timeSec += clampedDt;
    this.pollGamepad(clampedDt);

    if (this.screen === 'title') {
      // Gentle living orbit on title screen
      this.simHour = wrapHour(this.simHour + clampedDt * 1.45);
    } else if (this.simulating) {
      // Sweep full 24-hour day in ~4.2 seconds (5.7 hours/sec)
      const stepHours = clampedDt * 5.7;
      this.simHour = wrapHour(this.simHour + stepHours);
      this.simElapsedHours += stepHours;

      // Fire retinal photon burst when cursor passes morning light exposure
      if (!this.photonEventFired && Math.abs(signedHourDiff(this.simHour, this.schedule.lightHour)) < 0.45) {
        this.photonEventFired = true;
        this.spawnPhotonsFromToken('light', '#7DD3FC', 14);
        this.spawnRipple('#FFD166');
        this.sound.playPhotonChime();
      }

      // Fire electric-blue warning glare when cursor passes active midnight phone
      if (
        !this.phoneEventFired &&
        this.schedule.phoneEnabled &&
        Math.abs(signedHourDiff(this.simHour, this.schedule.phoneHour)) < 0.45
      ) {
        this.phoneEventFired = true;
        this.spawnPhotonsFromToken('phone', '#38BDF8', 12);
        this.spawnRipple('#38BDF8');
        if (Math.abs(signedHourDiff(this.schedule.phoneHour, 0)) <= 4.0) {
          this.sound.playPhoneGlareWarning();
        }
      }

      if (this.simElapsedHours >= 24.0) {
        this.completeDaySimulation();
      }
    }

    // Update photon particles
    for (let i = this.photons.length - 1; i >= 0; i--) {
      const p = this.photons[i];
      p.progress += clampedDt * p.speed;
      if (p.progress >= 1.0) {
        this.photons.splice(i, 1);
      }
    }

    // Update SCN ripples
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const r = this.ripples[i];
      r.radius += clampedDt * this.geo.outerR * 0.9;
      r.alpha -= clampedDt * 0.82;
      if (r.alpha <= 0 || r.radius >= r.maxRadius) {
        this.ripples.splice(i, 1);
      }
    }
  }

  private renderFrame(): void {
    this.ctx.save();
    this.ctx.scale(this.dpr, this.dpr);
    this.renderer.render(this.ctx, this.width, this.height, this.geo, {
      scenario: this.scenario,
      schedule: this.schedule,
      metrics: this.metrics,
      phaseOffset: this.phaseOffset,
      socialJetLag: this.socialJetLag,
      selectedToken: this.selectedToken,
      draggingToken: this.draggingToken,
      hoveredToken: this.hoveredToken,
      simulating: this.simulating,
      simHour: this.simHour,
      timeSec: this.timeSec,
      isTitle: this.screen === 'title',
      photons: this.photons,
      ripples: this.ripples,
    });
    this.ctx.restore();
  }

  private loop = (nowMs: number): void => {
    const dt = Math.max(0, (nowMs - this.lastRafMs) / 1000);
    this.lastRafMs = nowMs;

    if (!this.paused) {
      this.step(dt);
    }
    this.renderFrame();
    this.rafId = requestAnimationFrame(this.loop);
  };

  private updateMuteLabel(): void {
    this.elMuteBtn.textContent = this.sound.isMuted() ? 'Audio: Off' : 'Audio: On';
  }

  private updateUI(): void {
    this.elTitleOverlay.classList.toggle('hidden', this.screen !== 'title');
    this.elHud.classList.toggle('hidden', this.screen !== 'playing');

    const showModal =
      this.screen === 'summary' || this.screen === 'victory' || this.screen === 'gameover';
    this.elModalOverlay.classList.toggle('hidden', !showModal);

    // Header
    this.elScenarioName.textContent = this.scenario.title;
    this.elDayBadge.textContent = `Day ${this.day} / ${this.scenario.maxDays}`;
    this.elBriefingText.textContent = `Goal: Align ≥${this.scenario.goalAlignment}% · Peak ≥${this.scenario.goalCognitive}% · Sleep ≥${this.scenario.goalSleepQuality}%`;

    // Live Metric Bars
    this.elAlignmentVal.textContent = `${this.metrics.alignmentPct}%`;
    this.elAlignmentBar.style.width = `${this.metrics.alignmentPct}%`;
    this.elAlignmentBar.dataset.state =
      this.metrics.alignmentPct >= this.scenario.goalAlignment ? 'good' : 'warn';

    this.elCognitiveVal.textContent = `${this.metrics.cognitivePct}%`;
    this.elCognitiveBar.style.width = `${this.metrics.cognitivePct}%`;
    this.elCognitiveBar.dataset.state =
      this.metrics.cognitivePct >= this.scenario.goalCognitive ? 'good' : 'warn';

    this.elSleepVal.textContent = `${this.metrics.sleepQualityPct}%`;
    this.elSleepBar.style.width = `${this.metrics.sleepQualityPct}%`;
    this.elSleepBar.dataset.state =
      this.metrics.sleepQualityPct >= this.scenario.goalSleepQuality ? 'good' : 'warn';

    this.elJetLagVal.textContent = `${this.metrics.nextSocialJetLag}%`;
    this.elJetLagBar.style.width = `${this.metrics.nextSocialJetLag}%`;
    const effPct = Math.round(this.metrics.scheduleEffectiveness * 100);
    this.elJetLagEffect.textContent =
      this.metrics.nextSocialJetLag >= 45
        ? `Groggy · ${effPct}% shift power`
        : this.metrics.nextSocialJetLag >= 20
          ? `Mild drift · ${effPct}% power`
          : `Steady · ${effPct}% power`;

    // Selected Token Controls
    const tInfo = TOKEN_INFO[this.selectedToken];
    const hour = this.renderer.getHourForToken(this.schedule, this.selectedToken);
    const enabled =
      this.selectedToken === 'caffeine'
        ? this.schedule.caffeineEnabled
        : this.selectedToken === 'phone'
          ? this.schedule.phoneEnabled
          : true;

    this.elTokenTitle.textContent = tInfo.name;
    this.elTokenTime.textContent = enabled ? formatHour24(hour) : 'OFF';
    this.elTokenHint.textContent = tInfo.hint;
    this.elTokenSlider.value = String(hour);
    this.elTokenSlider.disabled = this.simulating;

    this.elTokenToggleBtn.classList.toggle('hidden', !tInfo.toggleable);
    if (tInfo.toggleable) {
      this.elTokenToggleBtn.textContent = enabled ? 'Turn Off' : 'Turn On';
      this.elTokenToggleBtn.classList.toggle('is-off', !enabled);
    }

    this.elTokenButtons.forEach((btn) => {
      const id = btn.dataset.tokenSelect as TokenId;
      btn.classList.toggle('active', id === this.selectedToken);
      const isOff =
        (id === 'caffeine' && !this.schedule.caffeineEnabled) ||
        (id === 'phone' && !this.schedule.phoneEnabled);
      btn.classList.toggle('muted-token', isOff);
    });

    this.elRunDayBtn.textContent = this.simulating ? 'Skip to Summary' : `Simulate Day ${this.day}`;
    this.updateMuteLabel();

    if (showModal) {
      this.renderModal();
    }
  }

  private renderModal(): void {
    const m = this.metrics;
    if (this.screen === 'summary') {
      this.elModalTitle.textContent = `Day ${this.day} Complete`;
      this.elModalSubtitle.textContent = `SCN Phase: ${formatPhaseOffset(this.phaseOffset)} · Melatonin Horizon: ${formatHour24(m.melatoninOnsetHour)}`;
      this.elModalPrimaryBtn.textContent = `Continue to Day ${this.day + 1}`;
      this.elModalSecondaryBtn.textContent = 'Restart Scenario';
    } else if (this.screen === 'victory') {
      const avg = Math.round(this.score / Math.max(1, this.day));
      this.elModalTitle.textContent = 'Horizon Aligned';
      this.elModalSubtitle.textContent = `${this.scenario.title} mastered in ${this.day} days · Score ${avg}`;
      this.elModalPrimaryBtn.textContent =
        this.scenarioIndex < SCENARIOS.length - 1 ? 'Next Scenario' : 'Play Again';
      this.elModalSecondaryBtn.textContent = 'All Scenarios';
    } else {
      this.elModalTitle.textContent =
        this.socialJetLag >= 100 ? 'Circadian Burnout' : 'Clock Still Drifting';
      this.elModalSubtitle.textContent = `Final Alignment ${m.alignmentPct}% (Goal ${this.scenario.goalAlignment}%) · Sleep ${m.sleepQualityPct}%`;
      this.elModalPrimaryBtn.textContent = 'Retry Scenario';
      this.elModalSecondaryBtn.textContent = 'All Scenarios';
    }

    this.elModalStats.innerHTML = `
      <div class="stat-chip"><span>Alignment</span><strong>${m.alignmentPct}%</strong></div>
      <div class="stat-chip"><span>Peak Focus</span><strong>${m.cognitivePct}%</strong></div>
      <div class="stat-chip"><span>Sleep Quality</span><strong>${m.sleepQualityPct}%</strong></div>
      <div class="stat-chip"><span>Social Jet Lag</span><strong>${this.socialJetLag}%</strong></div>
    `;

    this.elModalInsights.innerHTML = m.insights
      .map((ins) => `<li class="insight-${ins.tone}">${ins.text}</li>`)
      .join('');
  }

  private registerWindowHandle(): void {
    const self = this;
    window.game = {
      get state() {
        return {
          screen: self.screen,
          score: self.score,
          lives: Math.max(0, self.scenario.maxDays - self.day + 1),
          scenarioId: self.scenario.id,
          scenarioIndex: self.scenarioIndex,
          day: self.day,
          maxDays: self.scenario.maxDays,
          phaseOffset: Number(self.phaseOffset.toFixed(2)),
          socialJetLag: self.socialJetLag,
          alignmentPct: self.metrics.alignmentPct,
          cognitivePct: self.metrics.cognitivePct,
          sleepQualityPct: self.metrics.sleepQualityPct,
          simulating: self.simulating,
          simHour: Number(self.simHour.toFixed(2)),
          selectedToken: self.selectedToken,
          schedule: { ...self.schedule },
          player: {
            x: Math.round(self.geo.cx),
            y: Math.round(self.geo.cy),
            phaseOffset: Number(self.phaseOffset.toFixed(2)),
            socialJetLag: self.socialJetLag,
          },
        };
      },
      sim(seconds: number) {
        const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          self.step(dt);
        }
        self.renderFrame();
      },
      pause() {
        self.paused = true;
      },
      resume() {
        self.paused = false;
        self.lastRafMs = performance.now();
      },
      startScenario(index?: number) {
        self.startScenario(index ?? self.scenarioIndex);
      },
      runDay() {
        self.runDay();
      },
      nextDay() {
        self.nextDay();
      },
      setTokenHour(token: TokenId, hour: number) {
        self.setTokenHour(token, hour);
      },
      toggleToken(token: 'caffeine' | 'phone') {
        self.toggleToken(token);
      },
    };
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new MelatoninHorizonGame();
});
