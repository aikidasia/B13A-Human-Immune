export type ScreenState = 'title' | 'playing' | 'gameover' | 'victory';

export type NodeType = 'c3b' | 'mac' | 'snare';
export type ToolType = NodeType | 'flip';

export type PathogenType = 'coccus' | 'runner' | 'armored' | 'juggernaut' | 'leviathan';

export interface HexCoord {
  col: number;
  row: number;
}

export interface CircuitNode {
  id: number;
  col: number;
  row: number;
  x: number;
  y: number;
  type: NodeType;
  cooldown: number;
  maxCooldown: number;
  flipped: boolean; // Siphon/Feeder polarity for draining nearby bosses
  siphonTimer: number;
  links: number[]; // IDs of manually or auto-wired neighbor nodes
  manualLinks: number[]; // Player-wired high-gain conduits
  pulseGlow: number;
  sprite?: Phaser.GameObjects.Image;
}

export interface MacRingState {
  segments: number; // 0..6 snapping hexagonal protein segments
  progress: number; // 0..1 towards next segment
  snapFlash: number;
  targetPathogenId: number;
}

export interface Pathogen {
  id: number;
  type: PathogenType;
  isBoss: boolean;
  laneIndex: number;
  pathT: number; // Progress along lane waypoints (0..waypoints.length-1)
  x: number;
  y: number;
  angle: number;
  hp: number;
  maxHp: number;
  baseSpeed: number;
  radius: number;
  reward: number;
  scoreValue: number;
  damageToTissue: number;
  opsonizedTimer: number; // >0 means coated with C3b tags
  c3bStacks: number; // 0..3
  snaredTimer: number; // >0 means held by Adhesive Snare
  snaredByNodeId: number | null;
  macSegments: number; // 0..6 hexagonal ring assembly progress
  macSnapFlash: number;
  siphonFlash: number;
  hitFlash: number;
  wobblePhase: number;
  sprite?: Phaser.GameObjects.Image;
}

export interface BoltEffect {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: number;
  life: number;
  maxLife: number;
  width: number;
}

export interface PopBurst {
  x: number;
  y: number;
  color: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  isHex: boolean;
}

export interface FloatingCallout {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  obj?: Phaser.GameObjects.Text;
}

export interface SpawnEntry {
  delay: number;
  type: PathogenType;
  lane: number;
}

export interface WaveDefinition {
  wave: number;
  name: string;
  subtitle: string;
  spawns: SpawnEntry[];
}

export interface SaveData {
  schemaVersion: number;
  highScore: number;
  bestWave: number;
  totalPops: number;
}

export interface GameStateSnapshot {
  screen: ScreenState;
  score: number;
  lives: number;
  plasma: number;
  wave: number;
  totalWaves: number;
  overloadCharge: number;
  selectedTool: ToolType;
  nodeCount: number;
  pathogenCount: number;
  poppedCount: number;
  bossActive: boolean;
  paused: boolean;
  player: {
    x: number;
    y: number;
    nodes: number;
    flippedNodes: number;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  selectTool(tool: ToolType): void;
  triggerOverload(): boolean;
  placeNodeAt(col: number, row: number, type?: NodeType): boolean;
  flipNodesNearBoss(): number;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
