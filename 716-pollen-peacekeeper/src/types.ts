export type ScreenState = 'title' | 'playing' | 'victory' | 'gameover';

export type LaneChoice = 'tolerance' | 'quarantine';

export type ParticleKind = 'pollen' | 'peanut' | 'dander' | 'pathogen' | 'helminth';

export interface ParticleDefinition {
  kind: ParticleKind;
  name: string;
  shortLabel: string;
  textureKey: string;
  isThreat: boolean;
  /** Target rendered diameter in base reference pixels (scaled by viewport scale) */
  displaySize: number;
  /** Tight body width in source texture pixels for accurate sizing */
  sourceBodyWidth: number;
  /** Accent tint for sparkle/ring cues */
  accentColor: number;
  points: number;
}

export interface WaveConfig {
  waveNumber: number;
  title: string;
  subtitle: string;
  targetSorts: number;
  baseSpeed: number;
  spawnIntervalMs: number;
  sensitivityRisePerSec: number;
  allowedKinds: ParticleKind[];
  threatRatio: number;
}

export interface PersistentRecord {
  schemaVersion: number;
  bestScore: number;
  highestWave: number;
  bestToleranceLevel: number;
}

export interface GameStateSnapshot {
  screen: ScreenState;
  score: number;
  bestScore: number;
  lives: number;
  patience: number;
  maxPatience: number;
  wave: number;
  waveTitle: string;
  waveProgress: number;
  waveTarget: number;
  streak: number;
  calmBonusActive: boolean;
  desensitization: number;
  toleranceLevel: number;
  mastSensitivity: number;
  gateLane: LaneChoice;
  sortedCorrect: number;
  sortedWrong: number;
  activeParticles: number;
  player: {
    gateLane: LaneChoice;
    toleranceLevel: number;
    calmBonusActive: boolean;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  setGate(lane: LaneChoice): void;
  triggerCalmPulse(): boolean;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
