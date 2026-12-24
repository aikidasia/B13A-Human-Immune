export type CircadianMode = 'study' | 'deep' | 'rem';
export type GameScreen = 'title' | 'playing' | 'gameover';
export type MiniGameType = 'axon' | 'plaque' | 'recall';

export interface BrainNodeState {
  id: string;
  name: string;
  role: 'study' | 'memory' | 'flush' | 'relay';
  /** Normalized coordinates (0..1) inside the safe central cortex area */
  nx: number;
  ny: number;
  waste: number; // 0..100
  engrams: number; // local STM visual charge 0..100
  boostTimer: number; // seconds of player-tapped boost remaining
  pulsePhase: number;
}

export interface SimEvent {
  type:
    | 'node_boost'
    | 'overload_trigger'
    | 'day_change'
    | 'caffeine_rebound'
    | 'tool_used'
    | 'game_end';
  nodeId?: string;
  miniGame?: MiniGameType;
  message?: string;
  value?: number;
}

export interface SimulationState {
  screen: GameScreen;
  outcome: 'none' | 'win' | 'collapse';
  collapseReason: string;
  mode: CircadianMode;
  speed: 0 | 1 | 2 | 3;
  hours: number; // 0..72
  focus: number; // 0..100
  waste: number; // 0..100
  stm: number; // 0..100 (short-term memory buffer)
  ltm: number; // consolidated long-term memories (permanent)
  fatigue: number; // 0..100
  cellShrink: number; // 0 (normal) -> 1 (shrunk during deep sleep for CSF flush)
  caffeineCharges: number;
  caffeineRemainingH: number; // game hours remaining
  caffeinePendingRebound: boolean;
  anchorCharges: number;
  anchorRemainingH: number; // game hours remaining
  overloadCooldownH: number;
  criticalWasteH: number; // hours spent at >= 99% waste
  miniGameActive: boolean;
  miniGamesCleared: number;
  peakWaste: number;
  score: number;
  grade: 'S' | 'A' | 'B' | 'C' | 'F';
  nodes: BrainNodeState[];
  lastDayIndex: number;
}

export interface GameHandle {
  state: {
    screen: GameScreen;
    score: number;
    lives: number;
    player: {
      mode: CircadianMode;
      hours: number;
      focus: number;
      waste: number;
      stm: number;
      ltm: number;
      fatigue: number;
      miniGameActive: boolean;
    };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  start(): void;
  setMode(mode: CircadianMode): void;
  useCaffeine(): boolean;
  useAnchor(): boolean;
  triggerMiniGame(type?: MiniGameType): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
