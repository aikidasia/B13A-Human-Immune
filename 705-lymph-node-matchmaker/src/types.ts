export type ReceptorShape = 'triangle' | 'hexagon' | 'diamond' | 'crescent' | 'star';
export type ReceptorColor = 'cyan' | 'magenta' | 'lime' | 'amber';
export type CellKind = 'B-Cell' | 'T-Cell';
export type GameScreen = 'title' | 'playing' | 'gameover' | 'victory';

export interface ReceptorSpec {
  shape: ReceptorShape;
  color: ReceptorColor;
}

export interface AntigenBlueprint {
  id: number;
  receptor: ReceptorSpec;
  name: string;
  breachTime: number;
  maxBreachTime: number;
}

export interface ConveyorCell {
  id: number;
  lane: number;
  x: number;
  y: number;
  kind: CellKind;
  receptor: ReceptorSpec;
  clogged: boolean;
  pulsePhase: number;
  scale: number;
}

export interface ChamberSlot {
  cell: ConveyorCell;
  isMatch: boolean;
  dockProgress: number; // 0..1 animation progress for Helper T-Cell docking
  mismatchWarningTimer: number;
}

export interface ClonalWave {
  id: number;
  color: ReceptorColor;
  shape: ReceptorShape;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  elapsed: number;
  duration: number;
  clonesSpawned: number;
  particles: ClonalParticle[];
  resolved: boolean;
}

export interface ClonalParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  delay: number;
  generation: number; // 1, 2, 4, 8, 16
  progress: number;
  curveOffset: number;
  alive: boolean;
}

export interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: number;
  size: number;
}

export interface FloatingCallout {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

export interface ZapArc {
  points: Array<{ x: number; y: number }>;
  life: number;
  maxLife: number;
  color: number;
}

export interface WaveConfig {
  wave: number;
  title: string;
  targetClears: number;
  conveyorSpeed: number; // fraction of lane width per second
  spawnInterval: number; // seconds
  breachSeconds: number;
  shapes: ReceptorShape[];
  colors: ReceptorColor[];
  matchBias: number; // probability a spawned cell matches active blueprint
}

export interface SaveRecord {
  schemaVersion: number;
  bestScore: number;
  bestWave: number;
  totalClones: number;
}

export interface GameStateSnapshot {
  screen: GameScreen;
  score: number;
  bestScore: number;
  lives: number;
  integrity: number;
  wave: number;
  maxWaves: number;
  waveClears: number;
  waveTarget: number;
  energy: number;
  combo: number;
  clonesLaunched: number;
  paused: boolean;
  muted: boolean;
  chamberLocked: boolean;
  chamberMatch: boolean;
  selectedLane: number;
  activeBlueprint: { shape: ReceptorShape; color: ReceptorColor; name: string } | null;
  player: { x: number; y: number; lane: number };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  restartGame(): void;
  triggerZap(): boolean;
  selectMatchingCell(): boolean;
  confirmCoStimulation(): boolean;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
