export type GameScreen = 'title' | 'playing' | 'paused' | 'gameover';

export type TreatmentId =
  | 'immunoglobulin'
  | 'vaccine'
  | 'precision'
  | 'suppress'
  | 'glial';

export interface AxonNode {
  id: number;
  label: string;
  /** Normalized 0..1 coordinates inside the playable neural canvas */
  nx: number;
  ny: number;
  /** Anatomical distance in mm from the CNS / Blood-Brain Barrier */
  distanceMm: number;
  kind: 'entry' | 'peripheral' | 'ganglion' | 'spinal' | 'cns';
}

export interface AxonSegment {
  id: number;
  name: string;
  from: number;
  to: number;
  /** Remaining seconds of local Immunoglobulin protection */
  igTimer: number;
  /** Remaining seconds of Cellular Debris traffic jam */
  debrisTimer: number;
  /** Remaining seconds of Inflammation Hotspot (0 = none) */
  hotspotTimer: number;
  /** Remaining seconds of Glial Coating protective wrap */
  glialTimer: number;
}

export interface VirusState {
  segmentId: number;
  /** 0..1 progress along current segment */
  t: number;
  /** Remaining distance to CNS in mm */
  distanceMm: number;
  /** Current effective transport speed in mm/day */
  currentSpeedMmPerDay: number;
  /** Whether the virus is currently exposed/slowed by Immunoglobulin */
  slowedByIg: boolean;
  /** Whether the virus is currently slowed by Cellular Debris */
  slowedByDebris: boolean;
  /** True once 100% adaptive immunity intercepts it */
  intercepted: boolean;
}

export interface SimEventNotice {
  text: string;
  tone: 'info' | 'warn' | 'danger' | 'good';
  id: number;
}

export interface FloatingCallout {
  id: number;
  segmentId: number;
  text: string;
  color: string;
}

export interface BestRecord {
  bestScore: number;
  wins: number;
  runs: number;
}

export interface GameStateSnapshot {
  screen: GameScreen;
  outcome: 'none' | 'win' | 'breach' | 'tissue';
  score: number;
  lives: number;
  day: number;
  distanceMm: number;
  maxDistanceMm: number;
  speedMmPerDay: number;
  adaptiveImmunity: number;
  immunityTarget: number;
  vaccineDoses: number;
  maxVaccineDoses: number;
  tissueHealth: number;
  suppressTimer: number;
  overactiveImmunity: boolean;
  activeHotspots: number;
  activeDebris: number;
  selectedTreatment: TreatmentId;
  cooldowns: Record<TreatmentId, number>;
  maxCooldowns: Record<TreatmentId, number>;
  notice: SimEventNotice;
  player: {
    x: number;
    y: number;
    selectedTreatment: TreatmentId;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  start(): void;
  deployTreatment(id: TreatmentId, segmentId?: number): boolean;
  selectTreatment(id: TreatmentId): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
