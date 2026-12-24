export type GameScreen = 'title' | 'playing' | 'gameover';

export type PulseKind =
  | 'sabertooth'
  | 'alarm'
  | 'caffeine'
  | 'sleep'
  | 'move'
  | 'social';

export type RecoveryActionId = 'sleep' | 'move' | 'social';

export interface SynapticPulse {
  id: number;
  kind: PulseKind;
  isThreat: boolean;
  /** Normalized horizontal coordinate: -1 (far left) to +1 (far right) */
  x: number;
  /** Normalized vertical coordinate: 0 (top spawn) to 1 (scale pan impact) */
  y: number;
  vx: number;
  vy: number;
  radius: number;
  age: number;
  phaseOffset: number;
}

export interface PhoneNotification {
  id: number;
  title: string;
  subtitle: string;
  age: number;
  maxAge: number;
}

export interface SimEvent {
  type:
    | 'deflect'
    | 'stress_hit'
    | 'recovery_catch'
    | 'recovery_action'
    | 'caffeine_start'
    | 'notify_spawn'
    | 'notify_dismiss'
    | 'brain_freeze'
    | 'breath_release'
    | 'phase_up'
    | 'win'
    | 'loss';
  x?: number;
  y?: number;
  label?: string;
  color?: 'teal' | 'amber' | 'crimson';
}

export interface GameStateSnapshot {
  screen: GameScreen;
  outcome: 'none' | 'win' | 'loss';
  score: number;
  lives: number;
  stress: number;
  calm: number;
  chronicLoad: number;
  loopProgress: number;
  resilience: number;
  phase: number;
  beamAngle: number;
  brainFreeze: boolean;
  controlsInverted: boolean;
  breathHold: number;
  caffeineTimer: number;
  socialShieldTimer: number;
  tunnelVision: number;
  activeNotifications: number;
  stats: {
    deflected: number;
    recoveries: number;
    notifsDismissed: number;
    breaths: number;
    elapsed: number;
  };
  player: {
    x: number;
    y: number;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  start(): void;
  restart(): void;
  triggerAction(action: RecoveryActionId): boolean;
  dismissNotification(id?: number): boolean;
  setBreathHeld(held: boolean): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
