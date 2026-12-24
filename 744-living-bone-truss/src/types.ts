export type ToolMode = 'osteoblast' | 'osteoclast';
export type EnvironmentMode = 'earth' | 'space';
export type GameScreen = 'title' | 'playing' | 'victory' | 'gameover';

export interface TrussNode {
  id: number;
  row: number;
  col: number;
  /** Normalized chamber coordinates [0..1] */
  nx: number;
  ny: number;
  cortical: boolean;
}

export interface TrussStrut {
  key: string;
  a: number;
  b: number;
  /** 1..3 reinforcement tier */
  level: number;
  /** 0..100 structural integrity */
  integrity: number;
  /** 0..1 dynamic mechanical stress */
  stress: number;
  /** True when on an active force-vector segment */
  aligned: boolean;
  /** Visual pulse timestamp */
  flashTimer: number;
}

export interface ForceSegment {
  key: string;
  a: number;
  b: number;
  /** Intensity multiplier 1.0..1.5 */
  loadWeight: number;
  /** Computed 0..1 support ratio (0 = unsupported gap, 1 = fully reinforced) */
  supportRatio: number;
}

export interface ForceVectorPath {
  id: string;
  nodes: number[];
  loadWeight: number;
}

export interface CycleConfig {
  index: number;
  title: string;
  environment: EnvironmentMode;
  gravityLabel: string;
  durationSec: number;
  paths: ForceVectorPath[];
  droughtStartSec: number | null;
  droughtDurationSec: number;
  meteorIntervalSec: number;
  baseDensityDecay: number;
  calciumTrickle: number;
  vitDTrickle: number;
}

export interface Micrometeorite {
  id: number;
  /** Normalized chamber/viewport position [0..1] */
  nx: number;
  ny: number;
  vx: number;
  vy: number;
  calciumReward: number;
  vitDReward: number;
  life: number;
  maxLife: number;
  rotSpeed: number;
}

export interface CooldownState {
  primary: number;
  primaryMax: number;
  secondary: number;
  secondaryMax: number;
  vitd: number;
  vitdMax: number;
}

export interface HudSnapshot {
  screen: GameScreen;
  density: number;
  peakDensity: number;
  calcium: number;
  vitD: number;
  score: number;
  highScore: number;
  cycleIndex: number;
  totalCycles: number;
  cycleTitle: string;
  cycleProgress: number;
  environment: EnvironmentMode;
  gravityLabel: string;
  tool: ToolMode;
  droughtActive: boolean;
  vitDBoostRemaining: number;
  resistStabilizeRemaining: number;
  strutCost: number;
  reinforceCost: number;
  cooldowns: CooldownState;
  alertText: string;
  alertKind: 'info' | 'drought' | 'crit';
  strutsBuilt: number;
  strutsDissolved: number;
  meteorsIntercepted: number;
}

export interface GameHandle {
  state: {
    screen: GameScreen;
    score: number;
    lives: number;
    density: number;
    calcium: number;
    vitD: number;
    cycle: number;
    environment: EnvironmentMode;
    tool: ToolMode;
    droughtActive: boolean;
    player: { x: number; y: number; tool: ToolMode };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  start(): void;
  restart(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
