export type GameScreen = 'title' | 'playing' | 'case_complete' | 'gameover';

export type TargetSceneId =
  | 'myopia_rings'
  | 'hyperopia_vernier'
  | 'night_moth'
  | 'color_mondrian'
  | 'cortex_mandala';

export interface RgbTriplet {
  r: number;
  g: number;
  b: number;
}

export interface CaseConfig {
  id: number;
  code: string;
  title: string;
  subtitle: string;
  brief: string;
  insight: string;
  scene: TargetSceneId;
  /** Axial eye elongation: >0 means myopic (long eye, needs flatter lens), <0 means hyperopic (short eye, needs steeper lens) */
  eyeAnatomyOffset: number;
  /** Scene ambient light level 0.1 (very dark) to 1.0 (bright lab) */
  ambientLight: number;
  /** Ambient color cast hitting the retina before cone filtering */
  ambientTint: RgbTriplet;
  /** Target optimal slider values (0..1) */
  target: {
    aperture: number;
    curvature: number;
    coneR: number;
    coneG: number;
    coneB: number;
  };
  /** Starting patient/instrument slider values (0..1) */
  initial: {
    aperture: number;
    curvature: number;
    coneR: number;
    coneG: number;
    coneB: number;
  };
  /** Relative importance weights for Cortex Sync calculation */
  weights: {
    focus: number;
    exposure: number;
    color: number;
  };
  /** Hazard parameters */
  hazards: {
    /** Rate at which lens focus drifts per second */
    driftRate: number;
    /** Strain buildup multiplier */
    strainRate: number;
    /** Whether sudden pupil dilation flash spikes occur */
    flashEnabled: boolean;
    /** Seconds between flashes */
    flashInterval: number;
  };
}

export interface OpticsControls {
  aperture: number; // 0..1 (0 = pinhole f/16, 1 = wide f/1.4)
  curvature: number; // 0..1 (0 = flat -6D, 1 = steep +6D)
  coneR: number; // 0..1
  coneG: number; // 0..1
  coneB: number; // 0..1
}

export interface OpticsMetrics {
  /** Signed focal error: negative = in front of retina (myopic), positive = behind retina (hyperopic), 0 = exact focus */
  focalError: number;
  /** Effective defocus blur magnitude (0 = razor sharp, 1 = heavy blur) */
  blurAmount: number;
  /** Effective retinal illumination (0 = pitch black, 1 = ideal, >1.3 = overexposed) */
  retinalExposure: number;
  /** Sub-scores 0..1 */
  focusScore: number;
  exposureScore: number;
  colorScore: number;
  /** Overall Cortex Sync 0..100 */
  syncPercent: number;
  /** Perceived white-balanced RGB after ambientTint * cone gains */
  perceivedRgb: RgbTriplet;
  /** Scotopic rod activation 0..1 (active in low light with balanced blue-green gain) */
  rodBoost: number;
  /** Blind spot predictive fill completeness 0..1 */
  blindSpotFill: number;
}

export interface HazardState {
  /** Current accumulated lens drift (-0.35 .. +0.35) */
  driftOffset: number;
  /** Direction of drift (+1 or -1) */
  driftDir: number;
  /** Optical strain 0..1 (causes Cone Flicker above 0.45) */
  strain: number;
  /** Active flicker intensity 0..1 */
  flickerIntensity: number;
  /** Countdown to next Pupil Dilation Spike */
  flashTimer: number;
  /** Flash warning countdown (>0 means warning active) */
  flashWarning: number;
  /** Blinding flash intensity 0..1 */
  flashBlindness: number;
  /** Cooldown for Stabilize button in seconds */
  stabilizeCooldown: number;
  /** Visual pulse when stabilize is triggered (0..1) */
  stabilizePulse: number;
}

export interface SimulationState {
  screen: GameScreen;
  caseIndex: number;
  score: number;
  bestScore: number;
  caseElapsed: number;
  time: number;
  controls: OpticsControls;
  metrics: OpticsMetrics;
  hazards: HazardState;
  /** Progress 0..1 toward locking current case (fills while sync >= 90%) */
  lockProgress: number;
  /** Whether case is currently locked */
  isLocked: boolean;
  /** Last case score earned */
  lastCaseBonus: number;
  /** Number of cases completed in this run */
  completedCases: number;
  /** Lives / integrity kept for standard contract (3 optical integrity cells, doesn't end early unless drained, or stays 3) */
  lives: number;
}

export interface GameHandle {
  state: {
    screen: GameScreen;
    score: number;
    lives: number;
    caseIndex: number;
    syncPercent: number;
    player: {
      aperture: number;
      curvature: number;
      coneR: number;
      coneG: number;
      coneB: number;
      strain: number;
      driftOffset: number;
    };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  selectCase(index: number): void;
  setControls(partial: Partial<OpticsControls>): void;
  stabilize(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
