export type GameScreen = 'title' | 'playing' | 'paused' | 'gameover';

export type BacteriumKind = 'crimson' | 'fast' | 'brute';

export interface PlayerSnapshot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  stamina: number;
  maxStamina: number;
  exhausted: boolean;
  inToxic: boolean;
}

export interface GameStateSnapshot {
  screen: GameScreen;
  score: number;
  lives: number;
  health: number;
  maxHealth: number;
  stamina: number;
  maxStamina: number;
  wave: number;
  bacteriaCount: number;
  reinforcementCount: number;
  plateletCount: number;
  necroticCount: number;
  engulfedTotal: number;
  feverActive: boolean;
  feverTimer: number;
  temperature: number;
  healingActive: boolean;
  flareCooldown: number;
  flareReady: boolean;
  highScore: number;
  bestWave: number;
  player: PlayerSnapshot;
}

export interface PersistentRecords {
  highScore: number;
  bestWave: number;
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  start(): void;
  restart(): void;
  triggerFlare(): boolean;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
