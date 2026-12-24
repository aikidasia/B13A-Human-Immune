import type { FiberKind, MicrobeKind } from './types';

export const WORLD_W = 1280;
export const WORLD_H = 760;
export const LAGOON_CX = 640;
export const LAGOON_CY = 385;
export const TRENCH_RX = 515;
export const TRENCH_RY = 258;
export const TRENCH_SEGMENTS = 8;

export const MAX_DAYS = 7;
export const DAY_DURATION_SEC = 28;

export const MUCUS_SURGE_COST = 30;
export const MUCUS_SURGE_DURATION = 5.5;

export const FIBER_CONFIG: Record<
  FiberKind,
  {
    label: string;
    cost: number;
    frame: number;
    preferredBy: MicrobeKind;
    fiberValue: number;
    scfaYield: number;
    sugarBuffer: number;
    color: number;
  }
> = {
  greens: {
    label: 'Leafy Greens',
    cost: 12,
    frame: 0,
    preferredBy: 'bifido',
    fiberValue: 20,
    scfaYield: 10,
    sugarBuffer: 4,
    color: 0x4de4d0,
  },
  roots: {
    label: 'Root Prebiotics',
    cost: 14,
    frame: 1,
    preferredBy: 'lacto',
    fiberValue: 22,
    scfaYield: 13,
    sugarBuffer: 14,
    color: 0xffd166,
  },
  berries: {
    label: 'Berry Polyphenols',
    cost: 16,
    frame: 2,
    preferredBy: 'akker',
    fiberValue: 18,
    scfaYield: 12,
    sugarBuffer: 8,
    color: 0xc77dff,
  },
};

export const HUB_CONFIG: Record<
  MicrobeKind,
  {
    name: string;
    shortDesc: string;
    buildCost: number;
    upgradeCosts: [number, number];
    spriteKey: string;
    accentColor: number;
    preferredFiber: FiberKind;
    mucusPerSec: number;
    scfaPerSec: number;
    immuneBonus: number;
  }
> = {
  bifido: {
    name: 'Bifido Bloom',
    shortDesc: 'Repairs mucus trench fast · Loves Leafy Greens',
    buildCost: 30,
    upgradeCosts: [45, 75],
    spriteKey: 'microbe_bifido',
    accentColor: 0x4de4d0,
    preferredFiber: 'greens',
    mucusPerSec: 1.5,
    scfaPerSec: 0.7,
    immuneBonus: 0,
  },
  lacto: {
    name: 'Lacto Spire',
    shortDesc: 'High SCFA mood & calms sugar · Loves Roots',
    buildCost: 35,
    upgradeCosts: [50, 80],
    spriteKey: 'microbe_lacto',
    accentColor: 0xffd166,
    preferredFiber: 'roots',
    mucusPerSec: 0.5,
    scfaPerSec: 1.5,
    immuneBonus: 0,
  },
  akker: {
    name: 'Akkermansia Reef',
    shortDesc: 'Trains Immune Patrols · Loves Berry Polyphenols',
    buildCost: 40,
    upgradeCosts: [55, 85],
    spriteKey: 'microbe_akker',
    accentColor: 0xc77dff,
    preferredFiber: 'berries',
    mucusPerSec: 0.9,
    scfaPerSec: 0.9,
    immuneBonus: 2,
  },
};

// 6 harmonious reef pads arranged inside the central lagoon
export const CORAL_PADS: Array<{ x: number; y: number }> = [
  { x: 430, y: 270 },
  { x: 640, y: 230 },
  { x: 850, y: 270 },
  { x: 430, y: 500 },
  { x: 640, y: 540 },
  { x: 850, y: 500 },
];
