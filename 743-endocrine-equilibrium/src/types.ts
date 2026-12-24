export type LoopId = 'glucose' | 'calcium' | 'metabolism';

export type GameScreen = 'title' | 'playing' | 'gameover';

export type EventType =
  | 'post_feast'
  | 'marathon_drain'
  | 'calcium_dip'
  | 'adrenaline_spike';

export type RhythmFeedback = 'none' | 'perfect' | 'good' | 'miss';

export interface LoopDefinition {
  id: LoopId;
  index: number;
  title: string;
  unit: string;
  minDisplay: number;
  maxDisplay: number;
  glandTexture: string;
  accentHex: number;
  accentCss: string;
  softBgHex: number;
  downHormone: {
    name: string;
    shortName: string;
    colorHex: number;
    keyHint: string;
  };
  upHormone: {
    name: string;
    shortName: string;
    colorHex: number;
    keyHint: string;
  };
  clampKeyHint: string;
}

export interface HormoneCapsule {
  id: number;
  loopIndex: number;
  /** -1 = lowers metric (left vessel), +1 = raises metric (right vessel), 0 = external disturbance (center) */
  direction: -1 | 1 | 0;
  /** Delta applied to metric velocity/value on arrival */
  impact: number;
  /** Progress along vessel from 0 to 1 */
  progress: number;
  /** Base travel speed in progress units per second */
  speed: number;
  colorHex: number;
  isDisturbance: boolean;
}

export interface HormoneLoopState {
  id: LoopId;
  /** 0 to 100; 50 is ideal equilibrium; 35..65 is safe rail; <20 or >80 is critical danger */
  value: number;
  /** Rate of change in units per second */
  velocity: number;
  /** Whether the vessel pinch-clamp is currently engaged */
  clampActive: boolean;
  /** 0 to 1 remaining clamp charge */
  clampEnergy: number;
  /** Brief lockout if clamp overheated to 0 */
  clampLockout: number;
  /** Pulse button cooldowns (seconds) */
  cooldownDown: number;
  cooldownUp: number;
  /** Visual ripple intensity when a capsule arrives (0..1) */
  arrivalFlash: number;
  arrivalColor: number;
  /** Domino influence currently pushing this loop (-1, 0, +1) */
  dominoPush: number;
  /** Zone classification */
  zone: 'safe' | 'caution' | 'danger';
}

export interface ActivePhysiologicalEvent {
  type: EventType;
  title: string;
  subtitle: string;
  elapsed: number;
  duration: number;
  phase: 'active' | 'crash';
  accentHex: number;
  accentCss: string;
  pulseTimer: number;
}

export interface SimEventCallbacks {
  onPulseSent?: (loopIndex: number, direction: -1 | 1) => void;
  onCapsuleDelivered?: (loopIndex: number, capsule: HormoneCapsule) => void;
  onClampToggle?: (loopIndex: number, active: boolean) => void;
  onRhythmTap?: (quality: RhythmFeedback, streak: number) => void;
  onEventStart?: (event: ActivePhysiologicalEvent) => void;
  onEventPhaseChange?: (event: ActivePhysiologicalEvent) => void;
  onShiftUp?: (shift: number) => void;
  onDangerWarning?: () => void;
  onGameOver?: (cause: string) => void;
}

export interface GameStateSnapshot {
  screen: GameScreen;
  score: number;
  bestScore: number;
  shift: number;
  bestShift: number;
  elapsed: number;
  stability: number;
  lives: number;
  rhythmStreak: number;
  rhythmSyncs: number;
  pulsesDelivered: number;
  activeEvent: string | null;
  activeEventPhase: string | null;
  player: {
    glucose: number;
    calcium: number;
    metabolism: number;
    clamps: [boolean, boolean, boolean];
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  start(): void;
  restart(): void;
  emitPulse(loopIndex: number, direction: -1 | 1): boolean;
  toggleClamp(loopIndex: number): boolean;
  tapRhythm(): RhythmFeedback;
  triggerEvent(type: EventType): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
