export type ScreenState = 'title' | 'playing' | 'gameover';

export type ToolId = 'excision' | 'plasma' | 'ligase';

export type DamageKind = 'dimer' | 'break';

export interface ToolConfig {
  id: ToolId;
  name: string;
  keyLabel: string;
  spriteKey: string;
  color: number;
  hexColor: string;
  dimerDuration: number; // seconds, <= 0 means incompatible
  breakDuration: number; // seconds, <= 0 means incompatible
  heatCost: number;      // 0..100 scale
  healBonus: number;     // extra integrity restored on repair
}

export interface DamageNode {
  id: number;
  kind: DamageKind;
  x: number;
  yOffset: number;       // vertical offset along helix wave
  phaseOffset: number;
  assignedBotId: number | null;
  progress: number;      // 0..1
  duration: number;      // seconds needed by assigned bot
  repaired: boolean;
  missed: boolean;
  pulseTimer: number;
  warningFlash: number;
}

export interface RepairBotEntity {
  id: number;
  tool: ToolId;
  targetDamageId: number;
  x: number;
  y: number;
  startX: number;
  startY: number;
  state: 'flying' | 'working' | 'returning';
  flightT: number;
  workTimer: number;
  sprite: Phaser.GameObjects.Sprite;
  trail: Array<{ x: number; y: number }>;
}

export interface RayStrike {
  kind: DamageKind;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  life: number;
  maxLife: number;
}

export interface EnergyPulse {
  x: number;
  strand: 0 | 1;
  speed: number;
  color: number;
}

export interface HazardState {
  alarmTimer: number;         // > 0 means Cellular Alarm active (tools scrambled)
  alarmCooldown: number;
  flarePhase: 'none' | 'warning' | 'active';
  flareTimer: number;
  flareIntensity: number;     // 0..1 blinding white-gold light
  shieldActive: boolean;
  shieldTimer: number;
  heat: number;               // 0..100
  overheated: boolean;
  ventCooldown: number;
  nextHazardCooldown: number;
}

export interface GameStats {
  score: number;
  highScore: number;
  integrity: number;          // 0..100
  displayIntegrity: number;   // smoothly lerped for gauge fill
  cycle: number;
  cycleTimeLeft: number;
  cycleDuration: number;
  repairedCount: number;
  mutationsCount: number;
  streak: number;
  bestStreak: number;
}

export interface SaveData {
  schemaVersion: number;
  highScore: number;
  bestCycle: number;
  totalRepairs: number;
}

export interface GameStateSnapshot {
  screen: ScreenState;
  score: number;
  highScore: number;
  lives: number;
  integrity: number;
  cycle: number;
  cycleTimeLeft: number;
  activeTool: ToolId;
  repairedCount: number;
  mutationsCount: number;
  heat: number;
  overheated: boolean;
  flarePhase: HazardState['flarePhase'];
  alarmActive: boolean;
  activeDamageCount: number;
  player: { x: number; y: number; activeTool: ToolId };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  selectTool(tool: ToolId): void;
  triggerShield(): void;
  tapThermalVent(): void;
  triggerHazardForTest?(kind: 'alarm' | 'flare' | 'heat'): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
