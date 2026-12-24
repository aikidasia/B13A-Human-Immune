export type ChallengeId = 'marathon' | 'sprint' | 'precision';

export type GameScreen = 'title' | 'playing' | 'gameover';

export interface UpgradeLevels {
  atpBooster: number;
  capillaryNetwork: number;
  calciumChannel: number;
}

export interface SaveData {
  schemaVersion: number;
  bioPoints: number;
  fastTwitchPct: number;
  selectedChallenge: ChallengeId;
  upgrades: UpgradeLevels;
  bestScores: Record<ChallengeId, number>;
  completedChallenges: ChallengeId[];
}

export interface FiberStats {
  fastTwitchPct: number;
  slowTwitchPct: number;
  powerRating: number;       // 0..100 for UI display
  enduranceRating: number;   // 0..100 for UI display
  atpRegenRating: number;    // 0..100 for UI display
  precisionRating: number;   // 0..100 for UI display
  launchForceX: number;      // horizontal impulse px/s
  launchForceY: number;      // upward hop velocity px/s
  atpCostPerPull: number;    // ATP consumed per contraction
  atpRegenPerSec: number;    // passive ATP regeneration / sec
  lactatePerPull: number;    // lactic acid added per contraction
  lactateDecayPerSec: number;// passive lactate clearance / sec
  flushCooldownSec: number;  // capillary flush cooldown
  syncWindowHalf: number;    // half-width of perfect sync phase (0..0.5)
}

export interface ChallengeConfig {
  id: ChallengeId;
  name: string;
  shortLabel: string;
  tag: string;
  description: string;
  recommendedMix: string;
  unitLabel: string;
  targetValue: number;       // 42 (km), 100 (m), or 10 (gears)
  worldDistanceGoal: number; // world px needed (for marathon/sprint)
  rhythmPeriodSec: number;   // time per calcium pulse cycle
  lactateSurgeInterval: number;
  atpDropInterval: number;
  baseTrackGap: number;
  maxLives: number;
}

export interface RunSummary {
  challengeId: ChallengeId;
  victory: boolean;
  reason: string;
  progressText: string;
  progressPct: number;
  perfectSyncs: number;
  peakLactate: number;
  earnedBioPoints: number;
  score: number;
}

export interface HudSnapshot {
  atp: number;
  lactate: number;
  progressPct: number;
  progressText: string;
  progressLabel: string;
  fastTwitchPct: number;
  combo: number;
  score: number;
  flushCooldownPct: number; // 0 = ready, 1 = full cooldown
  atpDropActive: boolean;
  lactateSurgeActive: boolean;
  lives: number;
}

export interface GameHandle {
  state: {
    screen: GameScreen;
    challenge: ChallengeId;
    score: number;
    lives: number;
    atp: number;
    lactate: number;
    progressPct: number;
    fastTwitchPct: number;
    bioPoints: number;
    player: { x: number; y: number; vx: number; vy: number; grounded: boolean };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startTrial(challenge?: ChallengeId): void;
  triggerPull(): void;
  triggerFlush(): void;
  triggerStabilize(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
