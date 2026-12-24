import { PathogenKind } from './types';

export const ARENA_W = 1280;
export const ARENA_H = 720;

export const DEPLOY_COST = 35;
export const MAX_NEUTROPHILS = 8;
export const MAX_ATP = 160;
export const STARTING_ATP = 100;
export const BASE_ATP_REGEN = 7.5; // per second

export const OVERCLOCK_COST = 30;
export const OVERCLOCK_DURATION = 6.0;
export const OVERCLOCK_COOLDOWN = 14.0;
export const OVERCLOCK_INFLAMMATION_PER_SEC = 2.0;

export const NEUTROPHIL_RANGE = 245;
export const NEUTROPHIL_FIRE_COOLDOWN = 0.56;
export const NEUTROPHIL_SPEED = 145;
export const NEUTROPHIL_ACID_DMG = 22;
export const NEUTROPHIL_ACID_SPEED = 460;
export const NEUTROPHIL_SCORCH_DIST = 72;

export const NET_RADIUS = 118;
export const NET_SCORCH_RADIUS = 148;
export const NET_DURATION = 13.5;
export const NET_DPS = 30;
export const NET_SLOW_FACTOR = 0.22; // 78% slow
export const NET_BASE_INFLAMMATION = 7;
export const NET_TISSUE_SCORCH_DMG = 18;
export const NET_TISSUE_SCORCH_INFLAM = 8.5;

export const DEPOT_RADIUS = 64;
export const DEPOT_POSITIONS = [
  { x: 170, y: 225 },
  { x: 170, y: 495 },
];

// 12 healthy living tissue cells arranged in a crisp organic hexagonal bed
export const TISSUE_LAYOUT = [
  // Inner core ring
  { x: 390, y: 280 },
  { x: 390, y: 440 },
  { x: 495, y: 215 },
  { x: 495, y: 360 },
  { x: 495, y: 505 },
  // Mid-front ring
  { x: 605, y: 280 },
  { x: 605, y: 440 },
  { x: 715, y: 215 },
  { x: 715, y: 360 },
  { x: 715, y: 505 },
  // Rear safeguard cells
  { x: 285, y: 360 },
  { x: 825, y: 360 },
];

export interface PathogenConfig {
  hp: number;
  speed: number;
  radius: number;
  tissueDps: number;
  score: number;
  atpReward: number;
  scale: number;
  texture: string;
}

export const PATHOGEN_CONFIGS: Record<PathogenKind, PathogenConfig> = {
  standard: {
    hp: 46,
    speed: 78,
    radius: 20,
    tissueDps: 11,
    score: 25,
    atpReward: 6,
    scale: 0.25,
    texture: 'bacterium_standard',
  },
  spore: {
    hp: 86,
    speed: 56,
    radius: 24,
    tissueDps: 14,
    score: 50,
    atpReward: 10,
    scale: 0.24,
    texture: 'bacterium_spore',
  },
  mini_spore: {
    hp: 20,
    speed: 112,
    radius: 12,
    tissueDps: 7,
    score: 12,
    atpReward: 2,
    scale: 0.13,
    texture: 'bacterium_spore',
  },
  necrotic: {
    hp: 115,
    speed: 48,
    radius: 26,
    tissueDps: 18,
    score: 65,
    atpReward: 12,
    scale: 0.25,
    texture: 'bacterium_necrotic',
  },
};

export interface WaveDefinition {
  wave: number;
  title: string;
  spawns: Array<{ kind: PathogenKind; count: number; interval: number; delay: number }>;
}

export const WAVES: WaveDefinition[] = [
  {
    wave: 1,
    title: 'Initial Breach',
    spawns: [
      { kind: 'standard', count: 10, interval: 1.55, delay: 0.6 },
    ],
  },
  {
    wave: 2,
    title: 'Spore Infiltration',
    spawns: [
      { kind: 'standard', count: 10, interval: 1.35, delay: 0.5 },
      { kind: 'spore', count: 4, interval: 3.1, delay: 3.0 },
    ],
  },
  {
    wave: 3,
    title: 'Necrotic Advance',
    spawns: [
      { kind: 'standard', count: 12, interval: 1.25, delay: 0.4 },
      { kind: 'spore', count: 5, interval: 2.8, delay: 2.5 },
      { kind: 'necrotic', count: 3, interval: 4.5, delay: 5.0 },
    ],
  },
  {
    wave: 4,
    title: 'Biofilm Surge',
    spawns: [
      { kind: 'standard', count: 16, interval: 1.0, delay: 0.4 },
      { kind: 'spore', count: 7, interval: 2.4, delay: 2.0 },
      { kind: 'necrotic', count: 4, interval: 3.8, delay: 4.0 },
    ],
  },
  {
    wave: 5,
    title: 'Septic Tide',
    spawns: [
      { kind: 'standard', count: 18, interval: 0.88, delay: 0.3 },
      { kind: 'spore', count: 9, interval: 2.0, delay: 1.8 },
      { kind: 'necrotic', count: 6, interval: 3.2, delay: 3.5 },
    ],
  },
  {
    wave: 6,
    title: 'Critical Outbreak',
    spawns: [
      { kind: 'standard', count: 22, interval: 0.78, delay: 0.3 },
      { kind: 'spore', count: 10, interval: 1.8, delay: 1.4 },
      { kind: 'necrotic', count: 8, interval: 2.8, delay: 2.5 },
    ],
  },
];
