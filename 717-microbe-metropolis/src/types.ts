export type ScreenState = 'title' | 'playing' | 'gameover' | 'victory';
export type MicrobeKind = 'bifido' | 'lacto' | 'akker';
export type FiberKind = 'greens' | 'roots' | 'berries';
export type AlertKind = 'none' | 'sugar_crash' | 'famine' | 'junk_shift' | 'mucus_surge';

export interface HubState {
  padIndex: number;
  kind: MicrobeKind | null;
  level: number;
  x: number;
  y: number;
}

export interface HudSnapshot {
  screen: ScreenState;
  day: number;
  maxDays: number;
  dayProgress: number; // 0..1
  scfa: number;
  totalScfa: number;
  energy: number;
  maxEnergy: number;
  mucusIntegrity: number; // 0..100
  fiberSupply: number; // 0..100
  sugarLoad: number; // 0..100
  diversityCount: number; // 0..3
  speciesPresent: Record<MicrobeKind, boolean>;
  microbeCount: number;
  immuneCount: number;
  pathogenCount: number;
  pathogensCleared: number;
  selectedFiber: FiberKind;
  alert: AlertKind;
  paused: boolean;
  speedMultiplier: number;
  muted: boolean;
  outcomeReason: string;
  bestDay: number;
  bestScfa: number;
}

export interface SaveRecord {
  bestDay: number;
  bestScfa: number;
}

export interface GameHandle {
  state: {
    screen: ScreenState;
    score: number;
    lives: number;
    day: number;
    scfa: number;
    mucusIntegrity: number;
    fiberSupply: number;
    sugarLoad: number;
    diversityCount: number;
    microbeCount: number;
    pathogenCount: number;
    alert: AlertKind;
    player: { x: number; y: number };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  start(): void;
  restart(): void;
  deployFiber(kind?: FiberKind, x?: number, y?: number): boolean;
  triggerMucusSurge(): boolean;
  buildOrUpgradeHub(padIndex: number, kind?: MicrobeKind): boolean;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
