export type GameScreen = 'title' | 'playing' | 'gameover';

export type ExertionPhaseId =
  | 'resting'
  | 'ramp_walk'
  | 'walk'
  | 'ramp_sprint'
  | 'sprint'
  | 'cooldown';

export interface ExertionPhaseConfig {
  id: ExertionPhaseId;
  label: string;
  startBpm: number;
  endBpm: number;
  durationSec: number;
  strokeBaseMl: number;
  isRamp: boolean;
  hasFibrillation: boolean;
}

export interface ValveState {
  id: 'tricuspid' | 'pulmonary' | 'mitral' | 'aortic';
  /** 0 = closed, 1 = wide open forward, -0.55 = buckled backward (backflow) */
  open: number;
  targetOpen: number;
  backflowFlash: number;
}

export interface FibrillationSpark {
  id: number;
  /** Normalized offset relative to heart center (-0.42..0.42) */
  nx: number;
  ny: number;
  age: number;
  maxAge: number;
  pulsePhase: number;
}

export interface PulseRing {
  kind: 'sa' | 'av' | 'fib' | 'backflow';
  /** Normalized offset relative to heart center */
  nx: number;
  ny: number;
  age: number;
  maxAge: number;
  maxRadius: number;
}

export interface FloatingCue {
  id: number;
  text: string;
  color: string;
  nx: number;
  ny: number;
  age: number;
  maxAge: number;
}

export interface BloodParticle {
  loop: 'pulmonary' | 'systemic';
  /** Progress along loop [0, 1) */
  t: number;
  /** Subtle radial offset from pipe centerline */
  laneOffset: number;
  size: number;
  speedMul: number;
}

export interface SimEvent {
  type:
    | 'sa_perfect'
    | 'sa_good'
    | 'av_perfect'
    | 'av_good'
    | 'backflow'
    | 'miss'
    | 'fib_spawn'
    | 'fib_clear'
    | 'fib_expire'
    | 'phase_change'
    | 'gameover';
  label?: string;
  detail?: string;
}

export interface GamePublicState {
  screen: GameScreen;
  score: number;
  highScore: number;
  lives: number;
  stamina: number;
  streak: number;
  bestStreak: number;
  actualBpm: number;
  targetBpm: number;
  strokeVolume: number;
  phase: ExertionPhaseId;
  phaseLabel: string;
  cycleNumber: number;
  backflowActive: boolean;
  fibrillationCount: number;
  player: { x: number; y: number; streak: number; stamina: number };
}

export interface GameHandle {
  state: GamePublicState;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  triggerSA(): void;
  triggerAV(): void;
  triggerFib(): boolean;
  startGame(): void;
  restartGame(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
