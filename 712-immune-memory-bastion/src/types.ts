export type ScreenState = 'title' | 'playing' | 'gameover';

export type ToolId = 'vaccinate' | 'clinic' | 'quarantine' | 'antiviral' | 'research';

export type ShieldTier = 'vulnerable' | 'partial' | 'bastion';

export interface SectorState {
  id: number;
  col: number;
  row: number;
  name: string;
  coverage: number;       // 0..100 vaccination coverage %
  integrity: number;      // 0..100 Memory B/T-Cell vault integrity %
  secondaryRisk: number;  // 0..100 secondary-infection risk %
  measlesLoad: number;    // 0..100 active measles outbreak intensity
  clinicTimer: number;    // simulated months remaining for Mobile Clinic
  quarantineTimer: number;// simulated months remaining for Adaptive Quarantine
  amnesiaFlash: number;   // visual pulse timer (seconds)
  boosterFlash: number;   // visual pulse timer (seconds)
  shieldLockFlash: number;// visual pulse timer when hitting 95%+
}

export interface ResearchState {
  vaccineEfficacy: number; // 0..2
  clinicSpeed: number;     // 0..2
  memoryResilience: number;// 0..2
  totalLevel: number;      // 0..6
}

export interface FloatingEvent {
  id: number;
  sectorId: number;
  text: string;
  color: string;
  createdAt: number;
}

export interface SimulationStats {
  peakCoverage: number;
  outbreaksContained: number;
  secondarySurges: number;
  actionsTaken: number;
  victory: boolean;
  endReason: string;
}

export interface GameSnapshot {
  screen: ScreenState;
  monthFloat: number;
  monthDisplay: number;
  totalMonths: number;
  paused: boolean;
  speed: 1 | 2;
  rp: number;
  monthlyIncome: number;
  avgCoverage: number;
  avgIntegrity: number;
  avgSecondaryRisk: number;
  bastionCount: number;
  activeOutbreaks: number;
  selectedTool: ToolId;
  selectedSectorId: number;
  research: ResearchState;
  nextResearchCost: number;
  nextResearchLabel: string;
  sectors: SectorState[];
  stats: SimulationStats;
  bannerText: string;
  bannerKind: 'info' | 'danger' | 'success';
  bannerTimer: number;
}

export interface GameHandle {
  state: {
    screen: ScreenState;
    score: number;
    lives: number;
    month: number;
    rp: number;
    avgCoverage: number;
    avgIntegrity: number;
    avgSecondaryRisk: number;
    bastionCount: number;
    activeOutbreaks: number;
    paused: boolean;
    speed: 1 | 2;
    player: {
      selectedTool: ToolId;
      selectedSectorId: number;
      researchLevel: number;
    };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  restart(): void;
  applyTool(tool: ToolId, sectorId?: number): boolean;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
