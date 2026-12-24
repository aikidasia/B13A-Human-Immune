export type ScreenState = 'title' | 'playing' | 'paused' | 'upgrade' | 'gameover';

export type AntibioticId = 'amber' | 'magenta' | 'violet';

export type EnvState = 'normal' | 'nutrient_surge' | 'temp_drop';

export type BacteriumShape = 'bacillus' | 'coccus' | 'diplococcus';

export type UpgradeId =
  | 'targeted_catalyst'
  | 'shielded_agar'
  | 'deep_scan'
  | 'phage_cocktail'
  | 'bio_stabilizer'
  | 'flush_nozzle';

export interface UpgradeDef {
  id: UpgradeId;
  tag: string;
  title: string;
  description: string;
}

export interface Bacterium {
  id: number;
  x: number; // Normalized dish coordinates (-1..1)
  y: number;
  vx: number;
  vy: number;
  angle: number;
  spin: number;
  radius: number;
  shape: BacteriumShape;
  hp: number;
  maxHp: number;
  resistances: Record<AntibioticId, boolean>;
  divideTimer: number;
  plasmidCooldown: number;
  flashTimer: number;
  damageFlash: number;
  age: number;
  sectorIndex: number;
  stunTimer: number;
}

export interface Phage {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  targetId: number | null;
  life: number;
  maxLife: number;
}

export interface PlasmidRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  antibiotic: AntibioticId;
  alpha: number;
  targetX?: number;
  targetY?: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface ShockwaveArc {
  sectorIndex: number;
  radius: number;
  maxRadius: number;
  color: string;
  life: number;
  maxLife: number;
  width: number;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface FlushWave {
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
}

export interface AntibioticCourse {
  id: AntibioticId;
  active: boolean;
  progress: number; // 0..1
  duration: number;
  cooldown: number;
  maxCooldown: number;
  cost: number;
  suppressionTimer: number;
}

export interface Sector {
  index: number;
  startAngle: number;
  endAngle: number;
  bufferTimer: number;
  bufferMax: number;
  flareTelegraph: number;
  flareTelegraphMax: number;
  flareActive: boolean;
  flareProgress: number; // 0..1 sweeps from rim inward
  flareBlocked: boolean;
  hoverAmount: number;
}

export interface AlertState {
  text: string;
  tone: 'danger' | 'synergy' | 'info';
  timer: number;
}

export interface SaveData {
  schemaVersion: number;
  highScore: number;
  bestRound: number;
}

export const ANTIBIOTIC_IDS: AntibioticId[] = ['amber', 'magenta', 'violet'];

export const ANTIBIOTIC_COLORS: Record<AntibioticId, string> = {
  amber: '#ffb020',
  magenta: '#ff2e93',
  violet: '#a855f7',
};

export const ANTIBIOTIC_NAMES: Record<AntibioticId, string> = {
  amber: 'Amber',
  magenta: 'Magenta',
  violet: 'Violet',
};

export const UPGRADE_CATALOG: UpgradeDef[] = [
  {
    id: 'targeted_catalyst',
    tag: 'Pharmacology',
    title: 'Targeted Catalysts',
    description: 'Antibiotic courses finish 25% faster and deal +35% Combination Therapy synergy damage.',
  },
  {
    id: 'shielded_agar',
    tag: 'Containment',
    title: 'Shielded Agar',
    description: 'Sector Buffers last +50% longer, cost 30% less Bio-Cr, and shockwaves stun nearby superbugs.',
  },
  {
    id: 'deep_scan',
    tag: 'Diagnostics',
    title: 'Deep Scans',
    description: 'Reveals Immune Flares 2s earlier, highlights imminent plasmid swaps, and slows transfer rate by 30%.',
  },
  {
    id: 'phage_cocktail',
    tag: 'Virology',
    title: 'Phage Pairing+',
    description: 'Each Phage dose releases +4 faster bacteriophages with extended hunting lifespan.',
  },
  {
    id: 'bio_stabilizer',
    tag: 'Patient Care',
    title: 'Bio-Stabilizer',
    description: 'Immediately restores +24% Patient Health and slows superbug decline rate by 25%.',
  },
  {
    id: 'flush_nozzle',
    tag: 'Sterilization',
    title: 'Pressurized Flush',
    description: 'Emergency Flush clears +35% more surface bacteria and recharges 30% faster.',
  },
];

export interface GameHandle {
  state: {
    screen: ScreenState;
    score: number;
    lives: number;
    health: number;
    resistancePct: number;
    round: number;
    credits: number;
    bacteriaCount: number;
    resistantCount: number;
    envState: EnvState;
    activeCourses: AntibioticId[];
    player: { x: number; y: number };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  start(): void;
  restart(): void;
  toggleAntibiotic(id: AntibioticId): void;
  deployPhages(): void;
  deployFlush(): void;
  bufferSector(sectorIndex: number): void;
  triggerFlare(sectorIndex?: number): void;
  chooseUpgrade(id: UpgradeId): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
