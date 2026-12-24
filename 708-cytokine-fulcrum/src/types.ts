export type GameScreen = 'title' | 'playing' | 'paused' | 'victory' | 'gameover';

export type FailureCause = 'none' | 'cytokine_storm' | 'viral_rebound' | 'combined';

export interface WaveConfig {
  id: number;
  name: string;
  subtitle: string;
  durationSec: number;
  viralGrowthRate: number;
  cytokineAmplification: number;
  fluidAccumulationRate: number;
  surgePulseInterval: number;
  surgePulseStrength: number;
}

export interface ControlInputs {
  tregHold: boolean;
  boostHold: boolean;
}

export interface SimSnapshot {
  screen: GameScreen;
  score: number;
  lives: number;
  waveIndex: number;
  totalWaves: number;
  waveName: string;
  waveProgress: number;
  elapsedSec: number;
  oxygen: number;
  viralLoad: number;
  inflammation: number;
  alveolarFluid: number;
  tregReserve: number;
  tregMaxReserve: number;
  homeostasisMeter: number;
  homeostasisBonusReserve: number;
  homeostasisMultiplier: number;
  inHomeostasis: boolean;
  fulcrumAngle: number; // -1 (viral rebound) to +1 (cytokine storm)
  flushCooldown: number;
  flushMaxCooldown: number;
  o2AlertLevel: 0 | 1 | 2; // 0 = safe, 1 = caution (<70), 2 = critical (<42)
  failureCause: FailureCause;
  player: {
    x: number;
    y: number;
    tregActive: boolean;
    boostActive: boolean;
  };
}

export interface SaveRecord {
  highScore: number;
  bestWave: number;
  victories: number;
}

export interface GameHandle {
  state: SimSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  start(): void;
  restart(): void;
  triggerFlush(): boolean;
  setControls(inputs: Partial<ControlInputs>): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
