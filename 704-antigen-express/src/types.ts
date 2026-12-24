export type AntigenShape = 'triangle' | 'hexagon' | 'diamond' | 'star';

export interface AntigenDef {
  shape: AntigenShape;
  label: string;
  code: string;
  colorHex: string;
  colorNum: number;
  glowNum: number;
}

export type UpgradeId = 'speed' | 'dash' | 'surge' | 'shield' | 'timer';

export interface UpgradeLevels {
  speed: number;
  dash: number;
  surge: number;
  shield: number;
  timer: number;
}

export interface UpgradeDef {
  id: UpgradeId;
  name: string;
  description: string;
  maxLevel: number;
  baseCost: number;
  costStep: number;
}

export interface SaveData {
  schemaVersion: number;
  intel: number;
  highScore: number;
  bestWave: number;
  totalDeliveries: number;
  upgrades: UpgradeLevels;
}

export type BranchId = 'top' | 'mid' | 'bot' | 'cross' | 'hub';

export interface VesselSegment {
  id: string;
  ax: number;
  ay: number;
  bx: number;
  by: number;
  width: number;
  flowSpeed: number; // positive flows a -> b, negative flows b -> a
  branch: BranchId;
  canBlock?: boolean;
}

export interface HubCircle {
  id: 'wound' | 'lymph';
  x: number;
  y: number;
  radius: number;
}

export interface GameStateSnapshot {
  screen: 'title' | 'playing' | 'upgrade' | 'paused' | 'gameover';
  score: number;
  intel: number;
  wave: number;
  deliveries: number;
  deliveriesNeeded: number;
  timeLeft: number;
  maxTime: number;
  carrying: AntigenShape | null;
  lives: number;
  resets: number;
  player: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    dashing: boolean;
    stunned: boolean;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  openLab(): void;
  nextWave(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
