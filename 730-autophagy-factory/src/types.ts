export type ScreenState = 'title' | 'playing' | 'gameover';

export type ToolType = 'tag' | 'shield' | 'pulse';

export type ComponentKind =
  | 'damaged_protein'
  | 'worn_organelle'
  | 'healthy_enzyme'
  | 'healthy_ribosome'
  | 'toxic_clump'
  | 'viral_intruder';

export type UpgradeId = 'arms' | 'acid' | 'scanner' | 'repair';

export interface UpgradeState {
  arms: number;    // 0..3
  acid: number;    // 0..2
  scanner: number; // 0..2
}

export interface HudSnapshot {
  screen: ScreenState;
  score: number;
  bestScore: number;
  efficiency: number;
  aminoAcids: number;
  wave: number;
  activeTool: ToolType;
  fastingActive: boolean;
  fastingRemaining: number;
  recycledCount: number;
  virusesNeutralized: number;
  upgrades: UpgradeState;
}

export interface GameHandle {
  state: {
    screen: ScreenState;
    score: number;
    lives: number;
    efficiency: number;
    aminoAcids: number;
    wave: number;
    activeTool: ToolType;
    fastingActive: boolean;
    player: { x: number; y: number; tool: ToolType };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  setTool(tool: ToolType): void;
  startGame(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
