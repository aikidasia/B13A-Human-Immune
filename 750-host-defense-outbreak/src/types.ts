export type ScreenState = 'title' | 'playing' | 'victory' | 'gameover';

export type PanelId = 'skin' | 'frontline' | 'lymph' | 'treg';

export type UnitType = 'macrophage' | 'neutrophil' | 'antibody' | 'treg';

export type ArmorShape = 'triangle' | 'circle' | 'diamond';

export type PathogenKind = 'bacteria' | 'virus';

export interface Vec2 {
  x: number;
  y: number;
}

export interface PanelRect {
  id: PanelId;
  title: string;
  subtitle: string;
  accent: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface SkinBreach {
  id: number;
  nx: number; // normalized 0..1 along panel width
  ny: number; // normalized along barrier line
  severity: number; // 0..1
  sealProgress: number; // 0..1
  pulsePhase: number;
}

export interface ComplementRing {
  id: number;
  nx: number;
  ny: number;
  radius: number;
  maxRadius: number;
  alpha: number;
}

export interface Pathogen {
  id: number;
  panel: PanelId;
  kind: PathogenKind;
  nx: number;
  ny: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  radius: number;
  tagged: boolean;
  armor: ArmorShape | null;
  armorHp: number;
  wobblePhase: number;
  hitFlash: number;
  mutatedRecently: number;
}

export interface ImmuneUnit {
  id: number;
  panel: PanelId;
  type: UnitType;
  nx: number;
  ny: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  radius: number;
  actionCooldown: number;
  armorMatch?: ArmorShape;
  pulsePhase: number;
  engulfCount: number;
}

export interface CytokineWave {
  id: number;
  nx: number;
  ny: number;
  vx: number;
  vy: number;
  intensity: number; // 0.5..1.5
  radius: number;
  phase: number;
}

export interface Particle {
  panel: PanelId;
  nx: number;
  ny: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  life: number;
  maxLife: number;
  ring?: boolean;
}

export interface FloatingText {
  panel: PanelId;
  nx: number;
  ny: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface PanelStatus {
  necrosis: boolean;
  necrosisTimer: number;
  stabilizeProgress: number; // 0..1
  biolumPulse: number; // 0..1 neon bioluminescent pulse on armor pierce
  biolumColor: string;
  flashDanger: number;
}

export interface GesturePoint {
  x: number;
  y: number;
  t: number;
}

export interface WaveConfig {
  wave: number;
  name: string;
  totalSpawns: number;
  spawnInterval: number;
  virusRatio: number;
  armorChance: number;
  maxBreaches: number;
  cytokineRate: number;
}

export interface GameHandle {
  state: {
    screen: ScreenState;
    score: number;
    lives: number;
    wave: number;
    integrity: number;
    fever: number;
    atp: number;
    clearance: number;
    selectedUnit: UnitType;
    selectedArmor: ArmorShape;
    necrosisPanels: PanelId[];
    player: { x: number; y: number };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
