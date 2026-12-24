export type GameScreen = 'title' | 'playing' | 'gameover';
export type ToolMode = 'weave' | 'plasmin';
export type BreachSide = 'top' | 'bottom';
export type BreachState = 'open' | 'sealed' | 'healed';

export interface Breach {
  id: number;
  side: BreachSide;
  x: number;
  width: number;
  depth: number;
  sealCoverage: number;   // 0..1
  regenProgress: number;  // 0..1
  state: BreachState;
  triangleCount: number;
  leakRate: number;
  pulseGlow: number;
  dissolveFlash: number;
}

export interface Platelet {
  id: number;
  x: number;
  y: number;
  breachId: number;
  radius: number;
  pulsePhase: number;
  bornAt: number;
}

export interface FibrinStrand {
  id: number;
  aId: number;
  bId: number;
  breachId: number;
  health: number;
  maxHealth: number;
  tension: number;       // 0..1 visual stress
  triangulated: boolean;
  vibration: number;
  wbcNibbled: number;
}

export interface RedBloodCell {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  angle: number;
  spin: number;
  scale: number;
  leakingBreachId: number | null;
  escaped: boolean;
}

export interface RogueClot {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  lodged: boolean;
  angle: number;
  hitFlash: number;
}

export interface WhiteBloodCell {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  targetStrandId: number | null;
  shooedTimer: number;
  wobblePhase: number;
  hitFlash: number;
}

export interface SimParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: number;
}

export interface FloatingCallout {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface SimEvent {
  type:
    | 'platelet'
    | 'weave'
    | 'truss'
    | 'snap'
    | 'plasmin'
    | 'bonus'
    | 'shoo'
    | 'adrenaline'
    | 'pulse_warn'
    | 'breach_open'
    | 'shift_clear'
    | 'gameover';
  x?: number;
  y?: number;
  label?: string;
}

export interface HudSnapshot {
  screen: GameScreen;
  paused: boolean;
  tool: ToolMode;
  bloodVolume: number;     // 0..100
  pressure: number;        // 0..100
  ruptureTimer: number;    // 0..1
  energy: number;          // 0..100
  score: number;
  highScore: number;
  shift: number;
  bestShift: number;
  breachesHealedInShift: number;
  breachesTargetInShift: number;
  totalBreachesHealed: number;
  shiftsCleared: number;
  combo: number;
  adrenalineActive: boolean;
  hasHealedBreach: boolean;
  hasRogueClot: boolean;
  hasWbc: boolean;
  alertText: string;
  alertKind: 'normal' | 'teal' | 'danger';
  hintText: string;
  gameOverReason: string;
}

export interface GameHandle {
  state: {
    screen: GameScreen;
    score: number;
    lives: number;
    shift: number;
    bloodVolume: number;
    pressure: number;
    energy: number;
    tool: ToolMode;
    breaches: number;
    platelets: number;
    strands: number;
    rogueClots: number;
    wbcs: number;
    player: { x: number; y: number };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  restart(): void;
  setTool(tool: ToolMode): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
