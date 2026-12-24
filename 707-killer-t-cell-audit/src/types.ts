export type GameScreen = 'title' | 'playing' | 'gameover';

export type CellType = 'healthy' | 'infected' | 'mutated' | 'hidden';

export type VerdictAction = 'spare' | 'apoptosis' | 'nk';

export type HealthyShape = 'hex' | 'circle' | 'diamond';
export type ViralShape = 'spike' | 'fork' | 'zigzag';

export interface UIStatePayload {
  screen: GameScreen;
  score: number;
  highScore: number;
  streak: number;
  multiplier: number;
  lives: number;
  maxLives: number;
  timeLeft: number;
  lockdownLeft: number;
  lockdownDuration: number;
  beamBlocked: boolean;
  hasFocusedCell: boolean;
  focusedScanProgress: number;
  cellsAudited: number;
  mistakes: number;
  bestStreak: number;
  victory: boolean;
}

export interface BannerPayload {
  text: string;
  tone: 'info' | 'success' | 'danger' | 'violet';
  durationMs?: number;
}

export interface GameStateSnapshot {
  screen: GameScreen;
  score: number;
  highScore: number;
  lives: number;
  maxLives: number;
  streak: number;
  multiplier: number;
  timeLeft: number;
  lockdownLeft: number;
  beamBlocked: boolean;
  cellsAudited: number;
  mistakes: number;
  bestStreak: number;
  activeCells: number;
  activeWaste: number;
  focusedCellType: CellType | null;
  player: {
    x: number;
    y: number;
    scanning: boolean;
    lockedDown: boolean;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  start(): void;
  restart(): void;
  pause(): void;
  resume(): void;
  issueVerdict(action: VerdictAction): void;
  clearAllWaste(): number;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
