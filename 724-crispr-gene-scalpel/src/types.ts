export type DnaBase = 'A' | 'T' | 'C' | 'G';
export type RnaBase = 'A' | 'U' | 'C' | 'G';
export type GearId = 'booster' | 'shield';
export type GamePhase = 'title' | 'playing' | 'splicing' | 'stage_clear' | 'paused' | 'gameover';
export type PurityRank = 'S' | 'A' | 'B' | 'C';

export interface GearConfig {
  id: GearId;
  name: string;
  tag: string;
  perk: string;
  lockAnimSpeed: number;
  pamWindowBonusPx: number;
  blockerHitsToClear: number;
  startingShields: number;
}

export interface GeneStageConfig {
  id: number;
  code: string;
  name: string;
  description: string;
  /** 20-nucleotide DNA target sequence (5'->3') */
  sequence20: DnaBase[];
  /** Indices inside sequence20 that are mutated and must be matched by the player */
  mutatedIndices: number[];
  /** 3-nt PAM landing tag immediately downstream of the 20-nt sequence (e.g., AGG, TGG, CGG, GGG) */
  pamTag: [DnaBase, DnaBase, DnaBase];
  /** Horizontal scroll speed in px/sec */
  scrollSpeed: number;
  /** Interval between viral blocker spawn attempts (seconds), 0 = none */
  blockerInterval: number;
  /** Max simultaneous viral blockers */
  maxBlockers: number;
}

export interface StrandSlot {
  /** Index along the repeating strand window */
  slotIndex: number;
  /** World X coordinate (relative to strand origin) */
  localX: number;
  dnaBase: DnaBase;
  /** Role of this base on the strand */
  kind: 'flank' | 'scaffold' | 'mutated' | 'pam';
  /** Index inside the 20-nt guide-RNA (0..19) if scaffold or mutated, else -1 */
  grnaIndex: number;
  /** Whether the player has locked in the complementary guide-RNA base */
  matched: boolean;
  /** Lock-in flash timer (0..1) */
  lockFlash: number;
  /** Whether this slot has been repaired/spliced */
  repaired: boolean;
}

export interface ViralBlockerEntity {
  id: number;
  /** Offset along the strand (attached near target/PAM) */
  localX: number;
  /** Current world position */
  x: number;
  y: number;
  /** Spawn animation progress 0..1 */
  latchProgress: number;
  /** Hits remaining to shatter */
  hp: number;
  maxHp: number;
  /** Pulse hit flash */
  hitFlash: number;
  /** Sprite reference managed by scene */
  alive: boolean;
}

export interface RunStats {
  score: number;
  purity: number;
  combo: number;
  maxCombo: number;
  stageIndex: number;
  totalStages: number;
  genesRepaired: number;
  offTargetCuts: number;
  blockersCleared: number;
  shieldsRemaining: number;
  gear: GearId;
  victory: boolean;
  rank: PurityRank;
}

export interface SaveData {
  schemaVersion: number;
  bestScore: number;
  bestPurity: number;
  bestRank: PurityRank | null;
  totalGenesRepaired: number;
  preferredGear: GearId;
}

export interface HudSnapshot {
  phase: GamePhase;
  stageIndex: number;
  totalStages: number;
  geneCode: string;
  geneName: string;
  purity: number;
  score: number;
  combo: number;
  shields: number;
  gear: GearId;
  grnaCells: Array<{
    base: DnaBase;
    kind: 'scaffold' | 'mutated';
    matched: boolean;
    active: boolean;
  }>;
  pamTag: string;
  matchedCount: number;
  requiredCount: number;
  nextExpectedRna: RnaBase | null;
  pamAligned: boolean;
  allMatched: boolean;
  hasActiveBlocker: boolean;
  statusText: string;
  statusTone: 'normal' | 'pam-ready' | 'splice-ready' | 'alert';
}

export interface GameHandle {
  state: {
    screen: 'title' | 'playing' | 'gameover';
    phase: GamePhase;
    score: number;
    lives: number;
    purity: number;
    combo: number;
    stage: number;
    pamAligned: boolean;
    allMatched: boolean;
    nextExpectedRna: RnaBase | null;
    activeBlockers: number;
    gear: GearId;
    player: { x: number; y: number };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startRun(gear?: GearId): void;
  inputBase(base: RnaBase): void;
  triggerCutOrSplice(): void;
  triggerPulseClear(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
