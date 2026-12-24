export type Direction = 'N' | 'E' | 'S' | 'W';

export const ALL_DIRS: Direction[] = ['N', 'E', 'S', 'W'];

export const OPPOSITE_DIR: Record<Direction, Direction> = {
  N: 'S',
  E: 'W',
  S: 'N',
  W: 'E',
};

export const DIR_DELTA: Record<Direction, { dx: number; dy: number }> = {
  N: { dx: 0, dy: -1 },
  E: { dx: 1, dy: 0 },
  S: { dx: 0, dy: 1 },
  W: { dx: -1, dy: 0 },
};

export type ToolMode = 'myelin' | 'axon' | 'junction' | 'rotate' | 'erase';

export type NodeKind = 'hazard' | 'telemetry' | 'motor' | 'cortex' | 'interference';

export type ConduitKind = 'myelin' | 'axon' | 'junction';

/**
 * Shape of a placed nerve conduit:
 * - straight: rot 0 => E-W, rot 1 => N-S
 * - corner: rot 0 => N-E, rot 1 => E-S, rot 2 => S-W, rot 3 => W-N
 * - tee: rot 0 => N-E-W, rot 1 => N-E-S, rot 2 => E-S-W, rot 3 => S-W-N
 * - bridge: insulated crossover (N<->S independent of E<->W)
 */
export type ConduitShape = 'straight' | 'corner' | 'tee' | 'bridge';

export interface FixedNodeDef {
  id: string;
  kind: NodeKind;
  col: number;
  row: number;
  label: string;
  ports: Direction[];
  /** Delay in seconds before first burst (for emitters) */
  startDelay?: number;
  /** Interval in seconds between bursts (for emitters) */
  interval?: number;
  /** Number of pulses to emit in the simulation test */
  burstCount?: number;
}

export interface LevelDef {
  id: number;
  code: string;
  name: string;
  hint: string;
  cols: number;
  rows: number;
  maxReflexMs: number;
  maxCortexMs: number;
  budget: Record<ConduitKind, number>;
  nodes: FixedNodeDef[];
  /** Optional pre-placed starter conduits for level 1 onboarding */
  presetConduits?: Array<{
    col: number;
    row: number;
    kind: ConduitKind;
    shape: ConduitShape;
    rot: number;
  }>;
}

export interface GridCell {
  col: number;
  row: number;
  fixedNode: FixedNodeDef | null;
  conduit: {
    kind: ConduitKind;
    shape: ConduitShape;
    rot: number; // 0..3
  } | null;
  /** Runtime interference state (true if an active interference node is here or adjacent) */
  interferenceCleared: boolean;
  /** Runtime pulse congestion tracking */
  activePulses: number;
  refractoryTimer: number;
  bottleneckFlash: number;
  lastSignalKind: 'hazard' | 'telemetry' | null;
}

export interface PulsePacket {
  id: number;
  kind: 'hazard' | 'telemetry';
  sourceId: string;
  col: number;
  row: number;
  fromDir: Direction | null;
  toDir: Direction;
  progress: number; // 0..1 across current tile
  speedTilesPerSec: number;
  elapsedMs: number;
  bottlenecked: boolean;
  queued: boolean;
  queueTimer: number;
  done: boolean;
  trail: Array<{ col: number; row: number; progress: number; fromDir: Direction | null; toDir: Direction }>;
}

export interface SimEvent {
  type:
    | 'emit'
    | 'reflex_snap'
    | 'reflex_late'
    | 'tissue_burn'
    | 'cortex_lock'
    | 'cortex_delayed'
    | 'interference_cleared'
    | 'bottleneck'
    | 'complete'
    | 'fail';
  col: number;
  row: number;
  text?: string;
  valueMs?: number;
  reason?: string;
}

export interface SimSnapshot {
  running: boolean;
  finished: boolean;
  victory: boolean;
  failReason: string;
  tissueIntegrity: number;
  peakReflexMs: number;
  reflexDelivered: number;
  reflexExpected: number;
  cortexDelivered: number;
  cortexExpected: number;
  bottleneckCount: number;
  fineMotorUnlocked: boolean;
  score: number;
}

export interface SaveData {
  schemaVersion: number;
  unlockedLevel: number;
  completedLevels: number[];
  bestScores: Record<number, number>;
  bestReflexMs: Record<number, number>;
}

export interface GameHandle {
  state: {
    screen: 'title' | 'playing' | 'gameover';
    levelIndex: number;
    levelName: string;
    score: number;
    lives: number;
    tissueIntegrity: number;
    running: boolean;
    tool: ToolMode;
    budgetLeft: Record<ConduitKind, number>;
    player: { x: number; y: number };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  loadLevel(index: number): void;
  runSimulation(): void;
  stopSimulation(): void;
  selectTool(tool: ToolMode): void;
  placeConduit(col: number, row: number, kind: ConduitKind, shape: ConduitShape, rot: number): boolean;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
