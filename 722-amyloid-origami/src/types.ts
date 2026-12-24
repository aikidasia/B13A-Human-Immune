export type ScreenState = 'title' | 'playing' | 'gameover';

export type TileKind =
  | 'normal'
  | 'stressed'
  | 'prion'
  | 'amyloid'
  | 'chaperone'
  | 'barrier';

export type ToolId = 'chaperone' | 'barrier' | 'thermal' | 'purge';

export interface Tile {
  row: number;
  col: number;
  kind: TileKind;
  /** Animation phase offset for ribbon breathing */
  phase: number;
  /** 0 -> 1 fold transition progress when tile state changes */
  foldAnim: number;
  /** Ticks spent in stressed state before snapping to prion */
  stressTicks: number;
  /** Ticks a prion is stunned by Thermal Pulse (cannot spread) */
  stunTicks: number;
  /** Ticks a prion has been adjacent to chaperone(s) */
  healProgress: number;
  /** Ticks a prion has lived (contributes to locking into amyloid) */
  prionAge: number;
  /** Remaining protective charges for chaperone tiles */
  charges: number;
  /** 0..1 hit/pulse flash */
  flash: number;
  /** Orientation seed (0..3) for subtle origami polygon variation */
  variant: number;
}

export interface TelegraphEdge {
  fromRow: number;
  fromCol: number;
  toRow: number;
  toCol: number;
  blockedByChaperone: boolean;
}

export interface RippleVfx {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  alpha: number;
  lineWidth: number;
  sides: number;
}

export interface ShardParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  angle: number;
  spin: number;
  life: number;
  maxLife: number;
  color: string;
}

export interface FloatingLabel {
  row: number;
  col: number;
  text: string;
  color: string;
  age: number;
  duration: number;
}

export type AudioCue =
  | 'paper_fold'
  | 'chaperone'
  | 'barrier'
  | 'thermal'
  | 'clump'
  | 'pressure'
  | 'purge'
  | 'clear'
  | 'gameover'
  | 'click';

export interface GameStateSnapshot {
  screen: ScreenState;
  score: number;
  bestScore: number;
  wave: number;
  stability: number;
  energy: number;
  maxEnergy: number;
  prions: number;
  amyloids: number;
  chaperones: number;
  barriers: number;
  refoldedCount: number;
  purgeCharges: number;
  thermalCooldown: number;
  selectedTool: ToolId;
  paused: boolean;
  lives: number;
  player: { row: number; col: number; tool: ToolId };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  start(): void;
  restart(): void;
  selectTool(tool: ToolId): void;
  actAt(row: number, col: number): boolean;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
