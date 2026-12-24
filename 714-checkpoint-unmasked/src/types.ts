export type ScreenState = 'title' | 'playing' | 'gameover';

export type CellStatus =
  | 'healthy'
  | 'dna_alert'
  | 'rogue_unmasked'
  | 'rogue_masked';

export interface CheckpointFlag {
  angle: number;
  blocked: boolean;
  blockAnim: number; // 0..1 pop-in
  antibodySprite?: Phaser.GameObjects.Image;
}

export interface TissueCell {
  id: number;
  normX: number; // normalized playfield coords (-1..1)
  normY: number;
  x: number;
  y: number;
  radius: number;
  status: CellStatus;
  phase: number;
  alertTimer: number;
  alertDuration: number;
  willSelfDestruct: boolean;
  maskCooldown: number;
  rearmTimer: number;
  maxFlags: number;
  flags: CheckpointFlag[];
  hp: number;
  maxHp: number;
  pulse: number;
  sprite: Phaser.GameObjects.Image;
}

export type ImmuneKind = 'tcell' | 'nk';

export interface ImmuneUnit {
  id: number;
  kind: ImmuneKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  speed: number;
  silenced: boolean;
  silencePulse: number;
  targetCellId: number | null;
  attackCooldown: number;
  patrolX: number;
  patrolY: number;
  sprite: Phaser.GameObjects.Image;
}

export interface AntibodyFlight {
  startX: number;
  startY: number;
  targetCellId: number;
  flagIndex: number;
  progress: number;
  sprite: Phaser.GameObjects.Image;
}

export interface VectorBurst {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: number;
  alpha: number;
  lineWidth: number;
}

export interface ParticleDot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: number;
}

export interface FloatingTag {
  text: Phaser.GameObjects.Text;
  vy: number;
  life: number;
  maxLife: number;
}

export interface GameStateSnapshot {
  screen: ScreenState;
  won: boolean;
  scrambleActive: boolean;
  scrambleTimeLeft: number;
  stability: number;
  angiogenesis: number;
  day: number;
  maxDays: number;
  score: number;
  purged: number;
  unmaskedCount: number;
  activeTumors: number;
  maskedTumors: number;
  silencedTCells: number;
  lives: number;
  player: { x: number; y: number };
}

export interface GameHandle {
  state: GameStateSnapshot;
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
