export type CellKind = 'healthy' | 'senescent' | 'rogue' | 'regenerating';

export type ToolId = 'repair' | 'autophagy' | 'senolytic' | 'burst';

export type GameScreen = 'title' | 'playing' | 'upgrade' | 'gameover';

export interface CellNode {
  id: number;
  q: number;
  r: number;
  neighbors: number[];
  kind: CellKind;
  /** 0..100, represents telomere cap length for healthy cells */
  telomere: number;
  /** 0..100, local inflammatory goo buildup */
  inflammation: number;
  /** 0..1, progress toward regenerating from cleared slot */
  regenProgress: number;
  /** Remaining stasis freeze duration in seconds */
  stasisTimer: number;
  /** Cooldown before autophagy can be used on this cell again */
  autophagyCooldown: number;
  /** Rogue spread accumulator */
  spreadTimer: number;
  /** Hit points for stubborn senescent / rogue cells (1..2) */
  hp: number;
  /** Visual pulse phase offset */
  phase: number;
  /** Glitch timer for rogue visual distortion */
  glitchSeed: number;
}

export interface MicroProbe {
  id: number;
  angle: number;
  orbitRadiusFactor: number;
  speed: number;
  fireCooldown: number;
  x: number;
  y: number;
  targetCellId: number | null;
  beamTimer: number;
  beamTargetX: number;
  beamTargetY: number;
}

export interface UpgradeOption {
  id: string;
  tag: string;
  title: string;
  description: string;
  cta: string;
  apply: () => void;
}

export interface VfxEvent {
  type: 'repair' | 'autophagy' | 'senolytic' | 'burst' | 'probeZap' | 'rogueSpawn' | 'divisionWave' | 'floatingText';
  cellId?: number;
  x?: number;
  y?: number;
  fromX?: number;
  fromY?: number;
  text?: string;
  color?: string;
  radiusCells?: number;
}

export interface HudSnapshot {
  screen: GameScreen;
  decade: number;
  age: number;
  decadeProgress: number;
  energy: number;
  maxEnergy: number;
  stability: number;
  healthyCount: number;
  senescentCount: number;
  rogueCount: number;
  probeCount: number;
  purgedCount: number;
  score: number;
  selectedTool: ToolId;
  burstCooldown: number;
  burstMaxCooldown: number;
  repairCost: number;
  senolyticCost: number;
  autophagyGain: number;
  paused: boolean;
  speed: 1 | 2;
  alertMessage: string | null;
}

export interface GameHandle {
  state: {
    screen: GameScreen;
    score: number;
    lives: number;
    decade: number;
    age: number;
    energy: number;
    stability: number;
    healthyCount: number;
    senescentCount: number;
    rogueCount: number;
    probeCount: number;
    selectedTool: ToolId;
    paused: boolean;
    player: { x: number; y: number };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  start(): void;
  restart(): void;
  selectTool(tool: ToolId): void;
  useToolAtCell(cellId: number): boolean;
  triggerDecadeEnd(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
