import type { Direction, FactorType, OrganType, PipeShape, UpgradeDef } from './types';

export const GRID_COLS = 7;
export const GRID_ROWS = 5;

export const SOURCE_POS = { col: 3, row: 0 };

export const CHAMBER_POSITIONS: Record<OrganType, { col: number; row: number }> = {
  cardiac: { col: 1, row: 4 },
  neural: { col: 3, row: 4 },
  blood: { col: 5, row: 4 },
};

export const FACTOR_ORDER: OrganType[] = ['cardiac', 'neural', 'blood'];

export const FACTOR_COLORS: Record<
  FactorType,
  { hex: number; css: string; soft: string; label: string; short: string }
> = {
  pluripotent: {
    hex: 0x7df6ff,
    css: '#7df6ff',
    soft: 'rgba(125, 246, 255, 0.35)',
    label: 'Pluripotent',
    short: 'STEM',
  },
  cardiac: {
    hex: 0xff7ea8,
    css: '#ff7ea8',
    soft: 'rgba(255, 126, 168, 0.38)',
    label: 'Heart Muscle',
    short: 'HEART',
  },
  neural: {
    hex: 0xb88cff,
    css: '#b88cff',
    soft: 'rgba(184, 140, 255, 0.38)',
    label: 'Firing Neuron',
    short: 'NEURON',
  },
  blood: {
    hex: 0x5ef2c0,
    css: '#5ef2c0',
    soft: 'rgba(94, 242, 192, 0.38)',
    label: 'Blood Cell',
    short: 'BLOOD',
  },
  tumor: {
    hex: 0xff3b5c,
    css: '#ff3b5c',
    soft: 'rgba(255, 59, 92, 0.45)',
    label: 'Mutated',
    short: 'TUMOR',
  },
};

export const HAZARD_META = {
  radiation: {
    label: 'Radiation Flare',
    color: 0xffca63,
    frame: 0,
    hint: 'Mutates pulses into Tumor Risk!',
  },
  enzyme: {
    label: 'Enzyme Leak',
    color: 0x9bff6e,
    frame: 1,
    hint: 'Blocks conduit — reroute around!',
  },
  temp: {
    label: 'Temp Spike',
    color: 0xff6b9e,
    frame: 2,
    hint: 'Overheats conduit & speeds pulses!',
  },
} as const;

// Base open directions at rotation 0: 0=Up, 1=Right, 2=Down, 3=Left
export const PIPE_BASE_PORTS: Record<PipeShape, Direction[]> = {
  straight: [0, 2],       // vertical │
  elbow: [0, 1],          // Up + Right └
  tee: [1, 2, 3],         // Right + Down + Left ┬
  cross: [0, 1, 2, 3],    // all 4 ┼
};

export const UPGRADE_CATALOG: UpgradeDef[] = [
  {
    id: 'rapidValves',
    name: 'Rapid Valves',
    desc: 'Cuts growth-factor valve cooldown by 30% per level for instant fate switching.',
    baseCost: 35,
    costStep: 25,
    maxLevel: 3,
  },
  {
    id: 'shieldedConduits',
    name: 'Shielded Conduits',
    desc: 'Reduces hazard duration by 25% and lowers leak/mutation tumor penalty.',
    baseCost: 40,
    costStep: 30,
    maxLevel: 3,
  },
  {
    id: 'growthHormones',
    name: 'Growth Hormones',
    desc: '+25% tissue growth per matched pulse and +20 Max Chemical Reserves.',
    baseCost: 45,
    costStep: 30,
    maxLevel: 3,
  },
  {
    id: 'tumorSuppressor',
    name: 'Tumor Suppressor',
    desc: 'Immediate cleanse: -30% Tumor Risk and +30 Chemical Reserves right now.',
    baseCost: 30,
    costStep: 15,
    maxLevel: 99,
    isConsumable: true,
  },
];

export interface BatchConfig {
  batch: number;
  targets: Record<OrganType, number>;
  emitInterval: number; // seconds between pulses
  pulseSpeed: number;   // tiles per second
  hazardInterval: number; // seconds between hazards
  maxActiveHazards: number;
}

export function getBatchConfig(batch: number): BatchConfig {
  const b = Math.max(1, batch);
  const baseGoal = Math.min(8, 2 + Math.floor((b + 1) / 2));
  return {
    batch: b,
    targets: {
      cardiac: baseGoal + (b % 3 === 1 ? 1 : 0),
      neural: baseGoal + (b % 3 === 2 ? 1 : 0),
      blood: baseGoal + (b >= 2 && b % 3 === 0 ? 1 : 0),
    },
    emitInterval: Math.max(1.45, 2.75 - (b - 1) * 0.18),
    pulseSpeed: Math.min(1.65, 0.92 + (b - 1) * 0.09),
    hazardInterval: Math.max(5.5, 11.5 - (b - 1) * 1.1),
    maxActiveHazards: Math.min(3, 1 + Math.floor(b / 2)),
  };
}
