// Direction bitmasks: North=1, East=2, South=4, West=8
export const DIR_N = 1;
export const DIR_E = 2;
export const DIR_S = 4;
export const DIR_W = 8;

export const ALL_DIRS = [DIR_N, DIR_E, DIR_S, DIR_W] as const;

export const DIR_DELTA: Record<number, { dc: number; dr: number; opp: number }> = {
  [DIR_N]: { dc: 0, dr: -1, opp: DIR_S },
  [DIR_E]: { dc: 1, dr: 0, opp: DIR_W },
  [DIR_S]: { dc: 0, dr: 1, opp: DIR_N },
  [DIR_W]: { dc: -1, dr: 0, opp: DIR_E },
};

export type CellKind = 'empty' | 'cue' | 'anchor' | 'conduit' | 'relay' | 'barrier';

export type ConduitShape = 'straight' | 'elbow' | 'tee' | 'cross';

export type ToolMode = 'auto' | 'straight' | 'elbow' | 'tee' | 'cross' | 'prune';

export type GameScreen = 'title' | 'playing' | 'level_clear' | 'victory' | 'gameover';

export interface CellState {
  col: number;
  row: number;
  kind: CellKind;
  shape?: ConduitShape;
  rotation: number; // 0..3 (90 deg clockwise steps)
  visualAngle: number; // Smoothly interpolated radians for crisp rotation animation
  fixedMask: number; // Used for cue, anchor, relay
  strength: number; // 0..1 for conduits (decays over time if unmyelinated)
  myelinated: boolean; // True once linked to a consolidated anchor
  locked: boolean; // Pre-placed fixed node (cue/anchor/relay/barrier)
  lastPulseTime: number; // Sim time of last pulse passing through
  // Anchor-specific state
  consolidation: number; // 0..1
  consolidated: boolean;
  recallCooldown: number; // Seconds since last pulse hit this anchor (spaced recall window)
  // Cue-specific state
  cuePulseFlash: number; // 0..1 visual flash
  // Connectivity cache (updated whenever grid changes)
  powered: boolean;
}

export interface DreamEcho {
  id: number;
  col: number;
  row: number;
  shape: ConduitShape;
  rotation: number;
  ttl: number; // Remaining seconds
  maxTtl: number;
}

export interface PulsePacket {
  id: number;
  path: Array<{ col: number; row: number }>;
  segmentIndex: number;
  segmentT: number; // 0..1 along current segment
  speed: number; // cells per second
  potency: number; // 1.0 base, boosted by relays
  hue: 'gold' | 'cyan';
  targetAnchor: boolean;
}

export interface SensorySpark {
  id: number;
  // Normalized grid-space coordinates (0..cols, 0..rows)
  gx: number;
  gy: number;
  vx: number;
  vy: number;
  phase: number;
  energyValue: number;
  ttl: number;
  maxTtl: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
}

export interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface LevelCellDef {
  col: number;
  row: number;
  kind: CellKind;
  shape?: ConduitShape;
  rotation?: number;
  mask?: number; // For cue / anchor / relay
}

export interface LevelDef {
  id: number;
  name: string;
  subtitle: string;
  cols: number;
  rows: number;
  startEnergy: number;
  driftRate: number; // Strength lost per second on unmyelinated conduits
  sparkInterval: number; // Seconds between drifting sensory spark spawns
  cells: LevelCellDef[];
}

export interface SaveData {
  highScore: number;
  unlockedLevel: number;
  muted: boolean;
}

export interface GameHandle {
  state: {
    screen: GameScreen;
    score: number;
    lives: number;
    level: number;
    levelName: string;
    energy: number;
    integrity: number;
    consolidatedAnchors: number;
    totalAnchors: number;
    activePulses: number;
    dreamEchoes: number;
    sensorySparks: number;
    player: { x: number; y: number };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  firePulse(): void;
  loadLevel(index: number): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
