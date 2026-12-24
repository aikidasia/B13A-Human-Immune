export type AboGroup = 'O' | 'A' | 'B' | 'AB';
export type RhFactor = '+' | '-';
export type BloodType = 'O-' | 'O+' | 'A-' | 'A+' | 'B-' | 'B+' | 'AB-' | 'AB+';

export type GateRoute = 'transfuse' | 'divert';
export type GameScreen = 'title' | 'playing' | 'gameover';

export interface BloodProfile {
  type: BloodType;
  abo: AboGroup;
  rh: RhFactor;
  hasA: boolean;
  hasB: boolean;
  hasRh: boolean;
  accentColor: number;
  accentHex: string;
}

export interface PatientOrder {
  id: number;
  bloodType: BloodType;
  unitsNeeded: number;
  unitsDelivered: number;
  maxTimer: number;
  timer: number;
  inOvertime: boolean;
  codeName: string;
}

export interface GameStateSnapshot {
  screen: GameScreen;
  score: number;
  bestScore: number;
  lives: number;
  stability: number;
  combo: number;
  bestCombo: number;
  wave: number;
  patientsStabilized: number;
  gateRoute: GateRoute;
  beltSpeedMultiplier: number;
  clogRemaining: number;
  activePatient: {
    bloodType: BloodType;
    unitsDelivered: number;
    unitsNeeded: number;
    timer: number;
    inOvertime: boolean;
  } | null;
  activeBag: {
    bloodType: BloodType;
    compatible: boolean;
  } | null;
  player: {
    gateRoute: GateRoute;
    stability: number;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  routeAction(route: GateRoute): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
