export type DriveType = 'crispr' | 'daisy';
export type ReleaseRatio = 'low' | 'medium' | 'high';
export type GameScreen = 'title' | 'playing' | 'gameover';
export type OutcomeType = 'none' | 'victory' | 'collapse' | 'resistance';

export interface HabitatConfig {
  id: string;
  name: string;
  biome: string;
  /** Normalized map position (0..1) inside the safe map canvas area */
  nx: number;
  ny: number;
  carryingCapacity: number;
  initialWild: number;
  initialPredators: number;
  /** How sensitive local birds & bats are to mosquito biomass drops (0.7..1.35) */
  predatorSensitivity: number;
}

export interface HabitatNode extends HabitatConfig {
  wild: number;
  /** Standard CRISPR 99% homing drive carriers */
  crisprDrive: number;
  /** Self-limiting Daisy-Chain drive carriers */
  daisyDrive: number;
  /** Remaining active daisy-chain generations (0..5) */
  daisyLinks: number;
  /** Drive-resistant malaria-carrying mosquitoes */
  resistant: number;
  /** Predator bird & bat stability index (0..100) */
  predators: number;
  quarantined: boolean;
  /** Visual pulse timestamp / intensity when a drive is deployed here */
  lastDeployPulse: number;
  lastDeployType: DriveType;
  /** Cumulative drive pressure that raises resistance mutation odds */
  selectionPressure: number;
}

export interface Corridor {
  id: string;
  from: string;
  to: string;
  /** Base dispersal rate per generation (0.04..0.12) */
  flux: number;
}

export interface InheritanceWave {
  id: number;
  fromId: string;
  toId: string;
  kind: 'crispr' | 'daisy' | 'resistant';
  /** Formatted glowing counter badge, e.g. "99%", "86%·4G", "RES" */
  label: string;
  progress: number; // 0..1
  speed: number; // progress per second
}

export interface SimAlert {
  id: number;
  text: string;
  tone: 'info' | 'warn' | 'good';
}

export interface SimMetrics {
  generation: number;
  malariaPrevalence: number; // 0..100 (%)
  initialMalariaPrevalence: number;
  predatorStability: number; // 0..100 (%)
  resistantShare: number; // 0..100 (%)
  driveCoverage: number; // 0..100 (%)
  credits: number;
  stabilityHoldGens: number;
  targetHoldGens: number;
  outcome: OutcomeType;
  outcomeReason: string;
}

export interface GameHandle {
  state: {
    screen: GameScreen;
    score: number;
    lives: number;
    player: {
      selectedNodeId: string;
      driveType: DriveType;
      releaseRatio: ReleaseRatio;
      credits: number;
    };
    generation: number;
    malariaPrevalence: number;
    predatorStability: number;
    resistantShare: number;
    stabilityHoldGens: number;
    outcome: OutcomeType;
    paused: boolean;
    speed: 1 | 2 | 4;
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  selectNode(nodeId: string): void;
  deploy(nodeId?: string, driveType?: DriveType, ratio?: ReleaseRatio): boolean;
  toggleQuarantine(nodeId?: string): boolean;
  startGame(): void;
  restart(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
