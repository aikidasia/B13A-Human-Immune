export type CellType = 'empty' | 'root' | 'bronchiole' | 'alveoli' | 'strut' | 'compressed';

export type ToolId = 'bronchiole' | 'alveoli' | 'strut' | 'prune';

export type UpgradeId = 'elastic' | 'enzyme' | 'scaffolding';

export type GameScreen = 'title' | 'playing' | 'win' | 'gameover';

export interface GridCell {
  gx: number;
  gy: number;
  type: CellType;
  ventilated: boolean;
  fractured: boolean;
  shielded: boolean;
  surfaceArea: number;
  openNeighbors: number;
  pulsePhase: number;
  repairProgress: number;
}

export interface NitrogenBubble {
  id: number;
  x: number; // grid-space float (0..cols)
  y: number; // grid-space float (0..rows)
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  radius: number; // in grid cells
  warningPlayed: boolean;
}

export interface LevelConfig {
  id: number;
  name: string;
  shortName: string;
  subtitle: string;
  ambientO2: number; // 1.0 = sea level, 0.58 = high altitude, 0.78 = deep sea
  metabolicDemand: number; // denominator controlling required surface area
  targetO2: number; // percentage 0..100
  sustainSeconds: number;
  startingAtp: number;
  baseInset: number; // initial outer ring compression (0 = full 11x9, 1 = 9x7)
  pressurePulse: boolean; // whether hydrostatic pressure periodically constricts corners
  pressureInterval: number;
  bubbleSpawnInterval: number; // 0 = disabled
  maxBubbles: number;
}

export interface UpgradesState {
  elastic: number; // 0..3
  enzyme: number; // 0..3
  scaffolding: number; // 0..3
}

export interface SaveProgress {
  schemaVersion: number;
  unlockedLevel: number; // highest unlocked level index (0..2)
  bestRatioByLevel: Record<number, number>;
  bestSaByLevel: Record<number, number>;
}

export interface SimSnapshot {
  screen: GameScreen;
  levelIndex: number;
  levelName: string;
  score: number;
  lives: number;
  oxygenation: number;
  targetO2: number;
  sustainTimer: number;
  sustainGoal: number;
  surfaceArea: number;
  volumeUsed: number;
  volumeAvailable: number;
  saToVRatio: number;
  atp: number;
  selectedTool: ToolId;
  upgrades: UpgradesState;
  bubbleCount: number;
  fracturedCount: number;
  pressurePhase: number;
  player: { x: number; y: number };
}

export interface GameHandle {
  state: SimSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  selectLevel(idx: number): void;
  selectTool(tool: ToolId): void;
  placeAt(gx: number, gy: number): boolean;
  buyUpgrade(id: UpgradeId): boolean;
  startGame(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
