export type GameScreen = 'title' | 'playing' | 'paused' | 'victory' | 'gameover';

export type NodeKind = 'social' | 'mastery' | 'ratpark' | 'routine' | 'spike';

export type HealthyNodeKind = Exclude<NodeKind, 'spike'>;

export interface NodeDefinition {
  kind: NodeKind;
  name: string;
  shortDesc: string;
  cost: number;
  color: string;
  hexColor: number;
  spriteKey: string;
  spriteUrl: string;
  baselinePerSec: number;
  energyPerSec: number;
  scorePerSec: number;
  isHealthy: boolean;
}

export interface SlotDefinition {
  id: number;
  ring: 'inner' | 'outer';
  /** Normalized board coordinates relative to board center (-1..1). */
  nx: number;
  ny: number;
  neighbors: number[];
}

export interface SlotState {
  id: number;
  kind: HealthyNodeKind | null;
  level: number;
  placedAt: number;
  pulseTimer: number;
  pulseReady: boolean;
  shielded: boolean;
  synergyLinks: number;
  /** Active storm lure on this slot (if any). */
  lure: StormLure | null;
}

export interface StormLure {
  id: number;
  slotId: number;
  timeLeft: number;
  maxTime: number;
}

export interface WaveSample {
  dopamine: number;
  baseline: number;
}

export interface StormState {
  phase: 'calm' | 'warning' | 'active';
  timer: number;
  count: number;
}

export interface SimEventPayload {
  slotId?: number;
  kind?: NodeKind;
  x?: number;
  y?: number;
  color?: number;
  text?: string;
  strength?: number;
  baselineDelta?: number;
  energyDelta?: number;
}

export interface GamePublicState {
  screen: GameScreen;
  score: number;
  lives: number;
  baseline: number;
  dopamine: number;
  energy: number;
  cycle: number;
  stabilityPct: number;
  stormPhase: StormState['phase'];
  nodesBuilt: number;
  stormsResisted: number;
  spikesTaken: number;
  selectedTool: NodeKind;
  player: { x: number; y: number };
}

export interface GameHandle {
  state: GamePublicState;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  start(): void;
  restart(): void;
  selectTool(kind: NodeKind): void;
  interactSlot(slotId: number): boolean;
  triggerQuickSpike(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
