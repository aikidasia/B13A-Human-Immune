export type TraitId = 'metabolism' | 'ribosomes' | 'shell' | 'host';

export type TrayId = 'chemistry' | 'virus' | 'giant' | 'living';

export type ScreenState = 'title' | 'playing' | 'round_summary' | 'gameover';

export interface TraitResult {
  badge: string;
  tone: 'pos' | 'mid' | 'neg';
  note: string;
}

export interface SpecimenDef {
  id: string;
  name: string;
  subtitle: string;
  textureKey: string;
  assetPath: string;
  tray: TrayId;
  rare: boolean;
  rewardRp: number;
  /** Target display diameter in pixels on the microscope stage */
  displaySize: number;
  /** Tight body pixel height from generated sprite metadata for uniform scaling */
  bodyHeightPx: number;
  traits: Record<TraitId, TraitResult>;
  cheerTitle: string;
  cheerQuote: string;
  fact: string;
}

export interface DiagnosticTestDef {
  id: TraitId;
  name: string;
  shortName: string;
  subtitle: string;
  keyHint: string;
  colorHex: string;
  colorNum: number;
  symbol: string;
}

export interface TrayDef {
  id: TrayId;
  title: string;
  shortDesc: string;
  colorHex: string;
  colorNum: number;
  keyHint: string;
}

export interface PipetteUpgradeDef {
  id: TraitId;
  name: string;
  description: string;
  cost: number;
  colorHex: string;
  colorNum: number;
  /** Mount angle in radians around the microscope reticle */
  mountAngle: number;
}

export interface SaveData {
  schemaVersion: number;
  round: number;
  rp: number;
  score: number;
  totalSorted: number;
  discoveredIds: string[];
  ownedPipettes: TraitId[];
}

export interface GameStateSnapshot {
  screen: ScreenState;
  score: number;
  lives: number;
  round: number;
  rp: number;
  specimenIndex: number;
  roundTotal: number;
  activeSpecimenId: string | null;
  revealedTraits: TraitId[];
  disruptedTray: TrayId | null;
  ownedPipettes: TraitId[];
  discoveredCount: number;
  player: { x: number; y: number };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startLab(): void;
  runTest(trait: TraitId): void;
  sortIntoTray(tray: TrayId): void;
  decontaminateTray(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
