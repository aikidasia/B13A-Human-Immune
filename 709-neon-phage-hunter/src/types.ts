export type ReceptorType = 'triangle' | 'square' | 'hexagon';

export type GameScreen = 'title' | 'playing' | 'roundclear' | 'gameover';

export interface ReceptorMeta {
  type: ReceptorType;
  label: string;
  symbol: string;
  colorHex: string;
  colorNum: number;
  spriteKey: string;
}

export const RECEPTORS: Record<ReceptorType, ReceptorMeta> = {
  triangle: {
    type: 'triangle',
    label: 'Tri',
    symbol: '▲',
    colorHex: '#22f2ff',
    colorNum: 0x22f2ff,
    spriteKey: 'bug_cyan',
  },
  square: {
    type: 'square',
    label: 'Sqr',
    symbol: '■',
    colorHex: '#ff3df0',
    colorNum: 0xff3df0,
    spriteKey: 'bug_magenta',
  },
  hexagon: {
    type: 'hexagon',
    label: 'Hex',
    symbol: '⬢',
    colorHex: '#ffb82e',
    colorNum: 0xffb82e,
    spriteKey: 'bug_amber',
  },
};

export const RECEPTOR_ORDER: ReceptorType[] = ['triangle', 'square', 'hexagon'];

export interface StreamCurrent {
  kind: 'stream';
  x: number;
  y: number;
  width: number;
  height: number;
  /** Acceleration vector in px/s^2 */
  ax: number;
  ay: number;
}

export interface VortexCurrent {
  kind: 'vortex';
  x: number;
  y: number;
  radius: number;
  /** Tangential acceleration in px/s^2 (positive = clockwise, negative = counter-clockwise) */
  swirl: number;
  /** Gentle inward radial pull in px/s^2 */
  pull: number;
}

export type CurrentZone = StreamCurrent | VortexCurrent;

export interface SuperbugSpec {
  x: number;
  y: number;
  receptor: ReceptorType;
  /** If true, first mismatched hit immediately triggers phage-resistant (antibiotic-vulnerable) evolution */
  adaptive?: boolean;
  /** Optional subtle patrol drift amplitude */
  driftY?: number;
  driftSpeed?: number;
}

export interface HealthyCellSpec {
  x: number;
  y: number;
  radius: number;
  driftY?: number;
}

export interface LevelDef {
  id: number;
  name: string;
  subtitle: string;
  floraTime: number;
  launcherX: number;
  launcherY: number;
  startingAntibioticCharge: number;
  currents: CurrentZone[];
  superbugs: SuperbugSpec[];
  healthyCells: HealthyCellSpec[];
}

export interface HudSnapshot {
  screen: GameScreen;
  round: number;
  totalRounds: number;
  roundName: string;
  bugsRemaining: number;
  vulnerableBugs: number;
  floraTime: number;
  floraMaxTime: number;
  score: number;
  highScore: number;
  selectedReceptor: ReceptorType;
  antibioticCharge: number;
  lastSpeedBonus: number;
  isVictory: boolean;
  muted: boolean;
}

export interface GameHandle {
  state: {
    screen: GameScreen;
    score: number;
    lives: number;
    round: number;
    bugsRemaining: number;
    floraTime: number;
    selectedReceptor: ReceptorType;
    antibioticCharge: number;
    player: { x: number; y: number; aimAngle: number; aimPower: number };
    [key: string]: unknown;
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  selectReceptor(type: ReceptorType): void;
  triggerAntibiotic(): void;
  launchAt(angleRad: number, powerRatio?: number): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
