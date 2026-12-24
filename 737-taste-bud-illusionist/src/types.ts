export type TasteKey = 'sweet' | 'salty' | 'sour' | 'bitter' | 'umami';

export type AromaId =
  | 'ester_berry'
  | 'cinnamaldehyde'
  | 'vanillin'
  | 'pyrazine'
  | 'citral'
  | 'menthol'
  | 'truffle'
  | 'lactone';

export type AromaShape =
  | 'pentagon'
  | 'hexagon'
  | 'diamond'
  | 'octagon'
  | 'triangle'
  | 'star'
  | 'shield'
  | 'ring';

export type FlaskId = 'beaker' | 'erlenmeyer' | 'condenser' | 'decanter';
export type GearId = 'pipette' | 'stirrer' | 'cryo' | 'prism';

export type TasteProfile = Record<TasteKey, number>;

export interface TasteMeta {
  key: TasteKey;
  label: string;
  color: string;
  hex: number;
  chemHint: string;
}

export interface AromaMeta {
  id: AromaId;
  name: string;
  shortName: string;
  color: string;
  hex: number;
  shape: AromaShape;
  note: string;
}

export interface FlavorOrder {
  id: string;
  name: string;
  clue: string;
  targetTastes: TasteProfile;
  targetAromas: AromaId[];
  stuffyChallenge: boolean;
  rewardRp: number;
  scienceFact: string;
}

export interface FlaskMeta {
  id: FlaskId;
  name: string;
  frameIndex: number;
  cost: number;
  perk: string;
  rpBonus: number;
  toleranceBonus: number;
}

export interface GearMeta {
  id: GearId;
  name: string;
  frameIndex: number;
  cost: number;
  perk: string;
}

export interface PerceptionResult {
  tongueText: string;
  brainText: string;
  matchPercent: number;
  tasteAccuracy: number;
  aromaAccuracy: number;
  isCollapsed: boolean;
  liquidColorHex: number;
  starsEarned: number;
}

export interface SaveData {
  schemaVersion: number;
  orderIndex: number;
  completedOrders: string[];
  researchPoints: number;
  totalStars: number;
  unlockedFlasks: FlaskId[];
  equippedFlask: FlaskId;
  unlockedGear: GearId[];
  equippedGear: GearId[];
}

export interface GameStateSnapshot {
  screen: 'title' | 'playing' | 'gameover';
  mode: 'orders' | 'sandbox';
  score: number;
  lives: number;
  orderIndex: number;
  orderName: string;
  researchPoints: number;
  totalStars: number;
  stuffyNose: boolean;
  tastes: TasteProfile;
  aromas: AromaId[];
  matchPercent: number;
  equippedFlask: FlaskId;
  equippedGear: GearId[];
  player: { x: number; y: number };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  setTaste(key: TasteKey, value: number): void;
  toggleAroma(id: AromaId): void;
  setStuffyNose(blocked: boolean): void;
  serveOrder(): boolean;
  nextOrder(): void;
  buyOrEquipFlask(id: FlaskId): boolean;
  buyOrEquipGear(id: GearId): boolean;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
