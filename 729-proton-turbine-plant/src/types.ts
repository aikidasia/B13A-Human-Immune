export type GameScreen = 'title' | 'playing' | 'paused' | 'gameover';

export type EfficiencyGrade = 'S' | 'A' | 'B' | 'C' | 'D';

export interface TurbineState {
  id: number;
  label: string;
  hotkey: string;
  enabled: boolean;
  rpm: number; // 0..1 normalized angular speed
  angle: number; // radians
  overdriveTimer: number; // seconds remaining
  atpOutput: number;
  nx: number; // normalized logical X in 1280x720
  ny: number; // normalized logical Y in 1280x720
}

export interface RadicalSpark {
  id: number;
  nx: number;
  ny: number;
  age: number;
  intensity: number;
}

export interface ShiftConfig {
  shift: number;
  name: string;
  duration: number;
  baseDemand: number;
  spikeHeight: number;
  spikeInterval: number;
  hazardRate: number;
  pressureSpikeChance: number;
  heatSurgeChance: number;
  sparkChance: number;
}

export interface PlantEvent {
  type:
    | 'fuel_glucose'
    | 'fuel_oxygen'
    | 'turbine_boost'
    | 'turbine_toggle'
    | 'storage_burst'
    | 'steam_vent'
    | 'coolant_cycle'
    | 'antioxidant_quench'
    | 'spark_spawn'
    | 'pressure_spike'
    | 'heat_surge'
    | 'muscle_spike_warn'
    | 'muscle_spike_hit'
    | 'shift_clear'
    | 'gameover';
  nx?: number;
  ny?: number;
  text?: string;
  color?: string;
}

export interface PlantSnapshot {
  screen: GameScreen;
  score: number;
  bestScore: number;
  lives: number;
  shift: number;
  shiftName: string;
  shiftProgress: number; // 0..1
  efficiency: number; // 0..100
  grade: EfficiencyGrade;
  integrity: number; // 0..100
  pressure: number; // 0..100
  temperature: number; // 0..100
  glucose: number; // 0..100
  oxygen: number; // 0..100
  protonGradient: number; // 0..100
  atpOutput: number;
  demand: number;
  storageAtp: number; // 0..100
  divertStorage: boolean;
  burstTimer: number;
  coolantTimer: number;
  steamCooldown: number;
  coolantCooldown: number;
  antioxidantCooldown: number;
  spikeWarningTimer: number;
  spikeActiveTimer: number;
  sparksCount: number;
  avgRpm: number;
  alertText: string;
  alertKind: 'none' | 'danger' | 'spike' | 'info';
  gameoverReason: string;
  player: { x: number; y: number };
}

export interface SaveData {
  schemaVersion: number;
  bestScore: number;
  bestShift: number;
  muted: boolean;
}

export interface GameHandle {
  state: PlantSnapshot;
  sim(seconds: number): void;
  start(): void;
  restart(): void;
  pause(): void;
  resume(): void;
  triggerAction(action: string): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
