export type NodeId = 'highland' | 'riverbed' | 'marshland' | 'mangrove' | 'coastal';

export type ResourceType = 'antimalarials' | 'bednets' | 'vector';

export type ProposalKind = 'dispatch' | 'denial';

export type ScreenState = 'title' | 'playing' | 'gameover' | 'victory';

export type MedalTier = 'Gold' | 'Silver' | 'Bronze' | 'None';

export interface NodeConfig {
  id: NodeId;
  name: string;
  shortName: string;
  nx: number;
  ny: number;
  vulnerable: boolean;
  initialInfection: number;
  initialVector: number;
  humanCycleDuration: number;
  vectorCycleDuration: number;
  initialHumanPhase: number;
  initialVectorPhase: number;
}

export interface TropicalNode {
  id: NodeId;
  name: string;
  shortName: string;
  nx: number;
  ny: number;
  vulnerable: boolean;
  infection: number;       // 0..100
  vectorLoad: number;      // 0..100
  humanPhase: number;      // 0..1 (0-0.55 Liver, 0.55-0.85 RBC, 0.85-1.0 Fever Spike)
  vectorPhase: number;     // 0..1 (0-0.55 Breeding, 0.55-1.0 Transmission)
  humanCycleDuration: number;
  vectorCycleDuration: number;
  antimalarialTimer: number;
  bednetTimer: number;
  vectorControlTimer: number;
  feverPulse: number;      // 0..1 visual shockwave decay
  shieldPulse: number;     // 0..1 visual protection pulse
  stabilized: boolean;
}

export interface RouteEdge {
  id: string;
  from: NodeId;
  to: NodeId;
  label: string;
  logjammed: boolean;
  logjamTimer: number;
}

export interface AIProposal {
  id: string;
  kind: ProposalKind;
  targetNodeId: NodeId;
  resource: ResourceType;
  corrupted: boolean;
  audited: boolean;
  headline: string;
  rationale: string;
  batchCode: string;
  flagText: string;
  timeLeft: number;
  maxTime: number;
}

export interface SupplyPacket {
  id: string;
  from: NodeId;
  to: NodeId;
  resource: ResourceType;
  progress: number; // 0..1
  corrupted: boolean;
}

export interface FloatingText {
  id: string;
  nx: number;
  ny: number;
  text: string;
  color: string;
  age: number;
  duration: number;
}

export interface RunMedals {
  speed: MedalTier;
  equity: MedalTier;
  zeroDenials: MedalTier;
}

export interface SavedRecords {
  bestScore: number;
  bestTimeSec: number | null;
  victories: number;
  goldMedalsTotal: number;
}

export interface SimulationState {
  screen: ScreenState;
  paused: boolean;
  elapsed: number;
  timeRemaining: number;
  score: number;
  equity: number;           // 0..100
  outbreakRisk: number;     // 0..100
  globalTransmission: number; // 0..100
  automatedDenials: number;
  denialsOverridden: number;
  corruptedCaught: number;
  corruptedDeployed: number;
  logjamsCleared: number;
  feverSpikesCount: number;
  selectedNodeId: NodeId;
  stocks: Record<ResourceType, number>;
  shipmentProgress: number; // 0..1
  shipmentInterval: number;
  shipmentPaused: boolean;
  nodes: TropicalNode[];
  routes: RouteEdge[];
  proposals: AIProposal[];
  packets: SupplyPacket[];
  floatingTexts: FloatingText[];
  toastMessage: string;
  toastTone: 'info' | 'warn' | 'alert';
  toastTimer: number;
  medals: RunMedals;
  endReason: string;
}

export interface GameHandle {
  state: {
    screen: string;
    score: number;
    lives: number;
    player: { x: number; y: number; selectedNode: NodeId };
    transmission: number;
    equity: number;
    denials: number;
    outbreakRisk: number;
    timeRemaining: number;
    proposalsCount: number;
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  start(): void;
  restart(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
