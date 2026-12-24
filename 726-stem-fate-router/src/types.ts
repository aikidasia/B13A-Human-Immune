export type Direction = 0 | 1 | 2 | 3; // 0: Up, 1: Right, 2: Down, 3: Left

export type FactorType = 'pluripotent' | 'cardiac' | 'neural' | 'blood' | 'tumor';

export type OrganType = 'cardiac' | 'neural' | 'blood';

export type PipeShape = 'straight' | 'elbow' | 'tee' | 'cross';

export type TileKind = 'empty' | 'source' | 'pipe' | 'valve' | 'chamber';

export type HazardType = 'radiation' | 'enzyme' | 'temp';

export interface ActiveHazard {
  type: HazardType;
  warningTime: number; // > 0 while telegraphing before active
  duration: number;    // remaining active seconds
  maxDuration: number;
}

export interface TileData {
  col: number;
  row: number;
  kind: TileKind;
  shape: PipeShape;
  rotation: number; // 0..3 (x90 deg clockwise)
  visualAngle: number; // smooth interpolated angle in degrees
  factor?: OrganType; // for 'valve' or 'chamber'
  valveCooldown: number;
  valveMaxCooldown: number;
  teeToggle: number; // alternates split direction on tee/cross
  hazard: ActiveHazard | null;
  pulseFlash: number; // 0..1 glow feedback
  locked?: boolean;
}

export interface PulseEntity {
  id: number;
  col: number;
  row: number;
  entryDir: Direction; // direction FROM which the pulse entered this tile
  exitDir: Direction | null; // chosen exit direction once past center
  progress: number; // 0..1 across current tile (0.5 = center)
  factor: FactorType;
  speedMul: number;
  crossedCenter: boolean;
  trail: Array<{ x: number; y: number }>;
  age: number;
}

export interface OrganChamberState {
  type: OrganType;
  col: number;
  row: number;
  current: number;
  target: number;
  completed: boolean;
  pulseAnim: number; // 0..1 pop animation on hit
}

export interface UpgradeLevels {
  rapidValves: number;
  shieldedConduits: number;
  growthHormones: number;
  tumorSuppressor: number;
}

export interface UpgradeDef {
  id: keyof UpgradeLevels;
  name: string;
  desc: string;
  baseCost: number;
  costStep: number;
  maxLevel: number;
  isConsumable?: boolean;
}

export type ScreenState = 'title' | 'playing' | 'shop' | 'gameover';

export interface GameStateSnapshot {
  screen: ScreenState;
  score: number;
  highScore: number;
  credits: number;
  batch: number;
  lives: number; // mapped from remaining tumor safety (100 - tumorRisk)
  reserves: number;
  maxReserves: number;
  tumorRisk: number;
  organsCompletedTotal: number;
  paused: boolean;
  fastMode: boolean;
  gameOverReason: string;
  organs: OrganChamberState[];
  upgrades: UpgradeLevels;
  player: {
    cursorCol: number;
    cursorRow: number;
    activePulses: number;
  };
}

export interface SaveData {
  schemaVersion: number;
  highScore: number;
  bestBatch: number;
  totalOrgans: number;
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startNewRun(): void;
  rotateTile(col: number, row: number): void;
  buyUpgrade(id: keyof UpgradeLevels): boolean;
  nextBatch(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
