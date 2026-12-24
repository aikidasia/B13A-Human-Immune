export type GameScreen = 'title' | 'playing' | 'victory' | 'gameover';

export type ThermalZone = 'baseline' | 'optimal' | 'high' | 'hyperthermia';

export type BacteriaKind = 'coccus' | 'bacillus';

export interface WaveDefinition {
  wave: number;
  coccusCount: number;
  bacillusCount: number;
  spawnInterval: number;
  hpScale: number;
  repRateScale: number;
}

export interface HudSnapshot {
  screen: GameScreen;
  wave: number;
  totalWaves: number;
  endless: boolean;
  score: number;
  kills: number;
  pathogensRemaining: number;
  coreTemp: number;
  targetTemp: number;
  peakTemp: number;
  zone: ThermalZone;
  energy: number;
  hydration: number;
  metabolicCrash: boolean;
  feverBreakActive: boolean;
  feverBreakCooldown: number;
  feverBreakReady: boolean;
  siphoningCount: number;
  alertText: string;
  alertTone: 'normal' | 'danger' | 'cool';
  endReason: string;
}

export interface GameHandle {
  state: {
    screen: GameScreen;
    score: number;
    lives: number;
    wave: number;
    coreTemp: number;
    targetTemp: number;
    energy: number;
    hydration: number;
    metabolicCrash: boolean;
    feverBreakActive: boolean;
    pathogens: number;
    sweatBeads: number;
    player: { x: number; y: number };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  setTargetTemp(temp: number): void;
  triggerFeverBreak(): boolean;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
