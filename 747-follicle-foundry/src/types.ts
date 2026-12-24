export type ScreenMode = 'title' | 'playing' | 'gameover';

export type GeometryType = 'circle' | 'oval' | 'kidney';

export type BondTier = 1 | 2 | 3;

export type FolliclePhase = 'growth' | 'transition' | 'rest';

export type GateMode = 'feed' | 'vent';

export type PacketKind = 'keratin' | 'sulfur' | 'clump';

export type ArmorClass = 'eyelash' | 'hair' | 'curl' | 'nail';

export interface ConveyorPacket {
  id: number;
  lane: 0 | 1 | 2;
  kind: PacketKind;
  /** 0 = left spawn edge, 1 = gate junction, >1 = routed into chamber or vent chute */
  progress: number;
  routed: 'none' | 'feed' | 'vent';
  ventOffset: number;
  rotation: number;
  speed: number;
  alive: boolean;
}

export interface ArmorOrder {
  id: number;
  name: string;
  armorClass: ArmorClass;
  geometry: GeometryType;
  bondTier: BondTier;
  requiredKeratin: number;
  requiredSulfur: number;
  timeBonus: number;
  scoreValue: number;
  isPlate: boolean;
}

export interface BondMark {
  /** Normalized position 0..1 along the woven strand */
  t: number;
  tier: BondTier;
  /** 1 -> 0 flash animation when freshly locked */
  flash: number;
}

export interface GlowPulseWave {
  /** Travels 0..1 along the braided keratin strand */
  pos: number;
  color: string;
  strength: number;
}

export interface MatrixParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  vRot: number;
  life: number;
  maxLife: number;
  color: string;
  shape: 'diamond' | 'triangle' | 'hex' | 'ring';
}

export interface FloatingToast {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface LayoutMetrics {
  width: number;
  height: number;
  topSafe: number;
  bottomSafe: number;
  playTop: number;
  playBottom: number;
  playHeight: number;
  conveyorStartX: number;
  gateX: number;
  chamberX: number;
  chamberY: number;
  chamberR: number;
  strandStartX: number;
  strandEndX: number;
  laneYs: [number, number, number];
  gateHitRadius: number;
}

export interface ExposedGameState {
  screen: ScreenMode;
  score: number;
  highScore: number;
  ordersCompleted: number;
  lives: number;
  fossilClock: number;
  pressure: number;
  blowoutActive: boolean;
  fatigue: number;
  phase: FolliclePhase;
  geometry: GeometryType;
  bondTier: BondTier;
  gates: [GateMode, GateMode, GateMode];
  orderName: string;
  keratinProgress: number;
  sulfurProgress: number;
  player: {
    geometry: GeometryType;
    bondTier: BondTier;
    phase: FolliclePhase;
  };
}

export interface GameHandle {
  state: ExposedGameState;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  toggleGate(lane: 0 | 1 | 2): void;
  setGeometry(geo: GeometryType): void;
  setBondTier(tier: BondTier): void;
  toggleRest(): void;
  flushPressure(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
