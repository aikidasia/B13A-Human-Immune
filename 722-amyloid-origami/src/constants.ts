import type { ToolId } from './types';

export const GRID_SIZE = 8;

export const INITIAL_ENERGY = 85;
export const MAX_ENERGY = 140;
export const INITIAL_PURGE_CHARGES = 2;

export const STABILITY_FAIL_THRESHOLD = 25; // % below which grid locks up

export const TOOL_CONFIG: Record<
  ToolId,
  {
    name: string;
    cost: number;
    tipDesktop: string;
    tipTouch: string;
    color: string;
  }
> = {
  chaperone: {
    name: 'Chaperone',
    cost: 25,
    tipDesktop: 'Chaperone (25 ATP): Shields 4 orthogonal neighbors, heals stressed folds & refolds adjacent prions.',
    tipTouch: 'Tap a normal or stressed tile to place a Chaperone shield (+ heals adjacent folds).',
    color: '#34d399',
  },
  barrier: {
    name: 'Barrier',
    cost: 15,
    tipDesktop: 'Barrier (15 ATP): Rigid origami wall that blocks prion contagion and radial pressure waves.',
    tipTouch: 'Tap a normal or stressed tile to lock a quarantine Barrier.',
    color: '#cbd5e1',
  },
  thermal: {
    name: 'Thermal Pulse',
    cost: 35,
    tipDesktop: 'Thermal Pulse (35 ATP, Space): Scatters ribbons in radius 2.5, resets stressed tiles & stuns prions.',
    tipTouch: 'Tap anywhere on the grid to trigger a Thermal Pulse (stuns prions & calms stressed tiles).',
    color: '#f6ad55',
  },
  purge: {
    name: 'Grid Purge',
    cost: 60,
    tipDesktop: 'Emergency Grid Purge (60 ATP + 1 Charge): Vaporizes all amyloid clumps & prions in a 3×3 zone.',
    tipTouch: 'Tap a cluster to unleash a 3×3 Emergency Grid Purge (clears indestructible amyloid).',
    color: '#f43f5e',
  },
};

export const THERMAL_COOLDOWN_SECONDS = 7.5;
export const THERMAL_RADIUS_TILES = 2.55;
export const CHAPERONE_MAX_CHARGES = 4;

export const PALETTE = {
  bgTop: '#0b1118',
  bgBottom: '#121d29',
  gridBg: 'rgba(13, 23, 34, 0.88)',
  gridBorder: 'rgba(116, 178, 200, 0.28)',
  cellStroke: 'rgba(116, 178, 200, 0.12)',

  normalLight: '#e6f3f7',
  normalMid: '#56c2c6',
  normalDark: '#266d85',

  stressedLight: '#fde68a',
  stressedMid: '#f59e0b',
  stressedDark: '#9a4a12',

  prionLight: '#fda4af',
  prionMid: '#f43f5e',
  prionDark: '#881337',
  prionAmber: '#fb923c',

  amyloidLight: '#6b182d',
  amyloidMid: '#360d19',
  amyloidDark: '#1c070e',
  amyloidEdge: '#ff4d6d',

  chaperoneLight: '#d1fae5',
  chaperoneMid: '#34d399',
  chaperoneDark: '#065f46',

  barrierLight: '#e2e8f0',
  barrierMid: '#94a3b8',
  barrierDark: '#475569',
};
