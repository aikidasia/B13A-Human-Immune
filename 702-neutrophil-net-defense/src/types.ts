export type ScreenState = 'title' | 'playing' | 'paused' | 'gameover' | 'victory';
export type TacticalMode = 'deploy' | 'net' | 'move';
export type PathogenKind = 'standard' | 'spore' | 'mini_spore' | 'necrotic';
export type StageEventKind = 'capillary_burst' | 'oxygen_drop' | 'nutrient_flush';

export interface ActiveStageEvent {
  kind: StageEventKind;
  label: string;
  description: string;
  remaining: number;
  duration: number;
}

export interface GameStateSnapshot {
  screen: ScreenState;
  score: number;
  highScore: number;
  lives: number;
  wave: number;
  totalWaves: number;
  hostHealth: number;
  inflammation: number;
  atp: number;
  maxAtp: number;
  neutrophils: number;
  maxNeutrophils: number;
  bacteria: number;
  nets: number;
  kills: number;
  mode: TacticalMode;
  overclockRemaining: number;
  overclockCooldown: number;
  activeEvent: ActiveStageEvent | null;
  selectedUnitId: number | null;
  player: { x: number; y: number };
  endReason?: string;
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  restartGame(): void;
  setMode(mode: TacticalMode): void;
  triggerOverclock(): boolean;
  detonateSelected(): boolean;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
