export type NodeKind = 'cell' | 'security' | 'receptor';

export type CellState = 'healthy' | 'hijacked' | 'locked' | 'lysed';

export type GameScreen = 'title' | 'playing' | 'paused' | 'sector_clear' | 'gameover' | 'victory';

export interface NodeConfig {
  id: string;
  kind: NodeKind;
  /** Normalized X coordinate inside playable area (0.0 .. 1.0) */
  nx: number;
  /** Normalized Y coordinate inside playable area (0.0 .. 1.0) */
  ny: number;
  /** Optional initial hijacked state for immediate tension */
  startHijacked?: boolean;
  initialViralLoad?: number;
}

export interface EdgeConfig {
  from: string;
  to: string;
}

export interface SectorConfig {
  index: number;
  name: string;
  subtitle: string;
  nodes: NodeConfig[];
  edges: EdgeConfig[];
  totalBreaches: number;
  breachIntervalSec: number;
  viralGrowRate: number;
  viralSpreadCooldown: number;
  rnaSpeed: number;
  enzymeIntervalSec: number;
  enzymeSpeed: number;
  maxLysisAllowed: number;
  startIfn: number;
}

export interface RuntimeNode {
  id: string;
  kind: NodeKind;
  nx: number;
  ny: number;
  x: number;
  y: number;
  state: CellState;
  viralLoad: number; // 0 .. 100
  lockTimer: number; // seconds remaining for lockdown
  lockDuration: number;
  spreadTimer: number; // countdown until hijacked cell emits RNA
  jammed: boolean; // for security nodes jammed by rogue enzyme
  sealTimer: number; // for receptors temporarily sealed by tracing
  sealDuration: number;
  pulsePhase: number;
  alarmGlow: number;
}

export interface RnaPacket {
  id: number;
  fromId: string;
  toId: string;
  progress: number; // 0 .. 1
  speed: number; // progress per second
  alive: boolean;
}

export interface RogueEnzyme {
  id: number;
  fromId: string;
  toId: string;
  targetNodeId: string;
  progress: number; // 0 .. 1
  speed: number;
  alive: boolean;
  wobblePhase: number;
}

export interface BeamEffect {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: number;
  life: number;
  maxLife: number;
}

export interface HudSnapshot {
  screen: GameScreen;
  sectorIndex: number;
  totalSectors: number;
  sectorName: string;
  score: number;
  bestScore: number;
  ifnEnergy: number;
  maxIfnEnergy: number;
  peakViralLoad: number;
  hijackedCount: number;
  lockedCount: number;
  lysedCount: number;
  maxLysisAllowed: number;
  intactCells: number;
  totalCells: number;
  breachesRemaining: number;
  activeThreats: number;
  alarmReady: boolean;
  alarmActiveSec: number;
  muted: boolean;
}

export interface GameHandle {
  state: {
    screen: GameScreen;
    score: number;
    lives: number;
    sector: number;
    ifnEnergy: number;
    hijackedCount: number;
    lockedCount: number;
    lysedCount: number;
    breachesRemaining: number;
    player: { x: number; y: number };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startMission(): void;
  triggerAlarm(): void;
  selectSector(index: number): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
