export type GameScreen = 'title' | 'playing' | 'paused' | 'gameover';

export interface ArenaBounds {
  left: number;
  right: number;
  top: number;
  bottom: number;
  width: number;
  height: number;
  cannonX: number;
  cannonY: number;
}

export interface WaveDefinition {
  wave: number;
  title: string;
  subtitle: string;
  viruses: number;
  mutantViruses: number;
  bacteria: number;
  wasteCount: number;
  spawnInterval: number;
  virusSpeed: number;
}

export interface HudSnapshot {
  screen: GameScreen;
  score: number;
  bestScore: number;
  wave: number;
  combo: number;
  hostIntegrity: number;
  maxIntegrity: number;
  specialAmmo: number;
  maxSpecialAmmo: number;
  virusesNeutralized: number;
  shockwavesTriggered: number;
  isNewRecord: boolean;
}

export interface PersistedRecords {
  highScore: number;
  bestWave: number;
}

export interface GameHandle {
  state: {
    screen: GameScreen;
    score: number;
    bestScore: number;
    wave: number;
    combo: number;
    lives: number;
    hostIntegrity: number;
    specialAmmo: number;
    virusesActive: number;
    bacteriaActive: number;
    clumpsActive: number;
    shockwavesTriggered: number;
    player: { x: number; y: number; aimAngle: number };
  };
  sim(seconds: number): void;
  start(): void;
  fire(angleRad?: number, power?: number): void;
  fireSpecial(angleRad?: number): void;
  pause(): void;
  resume(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
