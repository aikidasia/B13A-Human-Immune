export type VaccinePlatformId = 'mrna' | 'subunit' | 'attenuated' | 'inactivated';

export type AntigenShape = 'triangle' | 'hexagon' | 'star';

export type GamePhase =
  | 'title'
  | 'prep'
  | 'delivery'
  | 'sparring'
  | 'vault'
  | 'invasion'
  | 'summary';

export interface VaccinePlatformConfig {
  id: VaccinePlatformId;
  name: string;
  shortName: string;
  routeLabel: string;
  description: string;
  spriteKey: string;
  spritePath: string;
  requiresRibosome: boolean;
  speed: number;          // px/sec in world space
  speedRating: number;    // 0-100 for card bar
  stabilityRating: number;// 0-100 for card bar
  badgeYield: number;     // 2-3 memory badges awarded
  antigenShape: AntigenShape;
  antigenLabel: string;
  baseNeutralizeHours: number;
  accentHex: number;
  accentCss: string;
}

export interface GameStateSnapshot {
  screen: 'title' | 'playing' | 'gameover';
  phase: GamePhase;
  score: number;
  lives: number;
  memoryBadges: number;
  activationSpeed: number;
  platform: VaccinePlatformId;
  completedPlatforms: VaccinePlatformId[];
  ribosomeDelivered: boolean;
  dendriticDelivered: boolean;
  dummiesCleared: number;
  dummiesTotal: number;
  virusesNeutralized: number;
  virusesTotal: number;
  invasionHours: number;
  pathogenDamage: number;
  player: { x: number; y: number };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startDrill(): void;
  selectPlatform(id: VaccinePlatformId): void;
  launchPayload(): void;
  matchVault(shape: AntigenShape): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
