export type SoluteType = 'water' | 'glucose' | 'salt' | 'toxin';

export type GateId = 'glucose' | 'water' | 'salt';

/** 0 = LOW (15%), 1 = NORM (60%), 2 = HIGH (95%) */
export type GateLevel = 0 | 1 | 2;

export type PhysioStateId =
  | 'BALANCED'
  | 'DESERT_HIKE'
  | 'HEAVY_WATER'
  | 'ELECTROLYTE_SPIKE';

export type GameScreen = 'title' | 'playing' | 'gameover';

export interface PhysioStateConfig {
  id: PhysioStateId;
  label: string;
  shortHint: string;
  accentColor: string;
  duration: number;
  /** Relative spawn weights for water, glucose, salt, toxin */
  spawnWeights: Record<SoluteType, number>;
  /** Hydration drift per second (negative = dehydration, positive = over-hydration intake) */
  hydrationDrift: number;
  /** Pressure multiplier during this state */
  pressureFactor: number;
  /** Extra toxin buildup rate */
  toxinDrift: number;
  /** pH drift bias */
  phDrift: number;
  /** Solute spawn rate multiplier */
  flowMultiplier: number;
}

export interface SoluteParticle {
  id: number;
  type: SoluteType;
  /** Normalized progress along nephron spline [0..1] */
  t: number;
  /** Lateral offset inside the tubule [-1..1] */
  lane: number;
  /** Speed variance */
  speedMul: number;
  /** Track which gates have already tested this particle */
  checkedGates: number;
  /** Whether particle is currently reabsorbing into capillary */
  reabsorbing: boolean;
  reabsorbProgress: number;
  reabsorbStartX: number;
  reabsorbStartY: number;
  reabsorbTargetX: number;
  reabsorbTargetY: number;
  /** Stuck in a blockage */
  trapped: boolean;
}

export interface ToxicBlockage {
  id: number;
  /** Position along spline (typically distal tubule 0.70..0.84) */
  t: number;
  /** Severity 0..1 */
  severity: number;
  pulsePhase: number;
}

export interface ReabsorbFlash {
  x: number;
  y: number;
  type: SoluteType;
  life: number;
  maxLife: number;
}

export interface SimEvent {
  type:
    | 'gate_change'
    | 'reabsorb'
    | 'flush'
    | 'bypass'
    | 'blockage_spawn'
    | 'blockage_clear'
    | 'state_change'
    | 'warning'
    | 'gameover';
  gate?: GateId;
  level?: GateLevel;
  solute?: SoluteType;
  stateId?: PhysioStateId;
}

export interface NephronTelemetry {
  screen: GameScreen;
  score: number;
  highScore: number;
  timeSurvived: number;
  litersFiltered: number;
  /** 7.00 .. 7.80 (target 7.30 .. 7.50, ideal 7.40) */
  bloodPH: number;
  /** 0 .. 100 (target 45 .. 85, ideal 65) */
  hydration: number;
  /** 0 .. 100 (target > 50, danger < 25) */
  toxinClearance: number;
  /** 0 .. 100 (homestasis integrity / health) */
  integrity: number;
  /** 0.15 .. 1.00 */
  filtrationPressure: number;
  /** 0 .. 100 (bypass triggers at 100) */
  tubularPressure: number;
  gates: Record<GateId, GateLevel>;
  /** 0 = ready, >0 = remaining cooldown seconds */
  flushCooldown: number;
  flushMaxCooldown: number;
  /** 0..1 active flush wave position, -1 when inactive */
  flushWaveT: number;
  /** >0 while emergency bypass surge animation is active */
  bypassFlash: number;
  physioState: PhysioStateId;
  physioLabel: string;
  physioHint: string;
  physioAccent: string;
  physioTimeLeft: number;
  nextPhysioLabel: string;
  waveNumber: number;
  comboMultiplier: number;
  activeBlockages: number;
  statusBanner: string;
  statusTone: 'ok' | 'warn' | 'danger';
  failReason: string;
}

export interface GameHandle {
  state: {
    screen: GameScreen;
    score: number;
    lives: number;
    player: {
      filtrationPressure: number;
      gates: Record<GateId, GateLevel>;
      flushReady: boolean;
    };
    telemetry: NephronTelemetry;
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  start(): void;
  restart(): void;
  setPressure(value: number): void;
  setGate(gate: GateId, level: GateLevel): void;
  cycleGate(gate: GateId): void;
  triggerFlush(): boolean;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
