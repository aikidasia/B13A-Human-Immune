import type { AntigenDef, AntigenShape, HubCircle, UpgradeDef, VesselSegment } from './types';

export const WORLD_W = 2360;
export const WORLD_H = 1280;

export const WOUND_HUB: HubCircle = {
  id: 'wound',
  x: 250,
  y: 640,
  radius: 175,
};

export const LYMPH_HUB: HubCircle = {
  id: 'lymph',
  x: 2070,
  y: 640,
  radius: 215,
};

export const HUBS: HubCircle[] = [WOUND_HUB, LYMPH_HUB];

// Branching emerald lymphatic highway network connecting Wound Site -> Lymph Node HQ
export const VESSEL_SEGMENTS: VesselSegment[] = [
  // Upper Highway (Top Branch) - brisk tailwind
  { id: 'top_1', ax: 250, ay: 640, bx: 680, by: 250, width: 112, flowSpeed: 72, branch: 'top' },
  { id: 'top_2', ax: 680, ay: 250, bx: 1180, by: 210, width: 110, flowSpeed: 84, branch: 'top', canBlock: true },
  { id: 'top_3', ax: 1180, ay: 210, bx: 1650, by: 265, width: 110, flowSpeed: 78, branch: 'top', canBlock: true },
  { id: 'top_4', ax: 1650, ay: 265, bx: 2070, by: 640, width: 112, flowSpeed: 74, branch: 'top' },

  // Central Express (Mid Branch) - direct, high-speed pulsing conduit
  { id: 'mid_1', ax: 250, ay: 640, bx: 840, by: 640, width: 118, flowSpeed: 64, branch: 'mid' },
  { id: 'mid_2', ax: 840, ay: 640, bx: 1470, by: 640, width: 116, flowSpeed: 90, branch: 'mid', canBlock: true },
  { id: 'mid_3', ax: 1470, ay: 640, bx: 2070, by: 640, width: 118, flowSpeed: 70, branch: 'mid' },

  // Lower Capillary (Bot Branch) - wider scenic route with reverse-eddy challenge on one segment
  { id: 'bot_1', ax: 250, ay: 640, bx: 690, by: 1020, width: 116, flowSpeed: 58, branch: 'bot' },
  { id: 'bot_2', ax: 690, ay: 1020, bx: 1190, by: 1065, width: 116, flowSpeed: 68, branch: 'bot', canBlock: true },
  { id: 'bot_3', ax: 1190, ay: 1065, bx: 1660, by: 1010, width: 116, flowSpeed: 72, branch: 'bot', canBlock: true },
  { id: 'bot_4', ax: 1660, ay: 1010, bx: 2070, by: 640, width: 116, flowSpeed: 64, branch: 'bot' },

  // Cross-Connector Bypasses (allow agile rerouting around inflammation roadblocks)
  { id: 'cross_1', ax: 680, ay: 250, bx: 840, by: 640, width: 96, flowSpeed: 32, branch: 'cross' },
  { id: 'cross_2', ax: 840, ay: 640, bx: 690, by: 1020, width: 96, flowSpeed: -28, branch: 'cross' },
  { id: 'cross_3', ax: 1650, ay: 265, bx: 1470, by: 640, width: 96, flowSpeed: -30, branch: 'cross' },
  { id: 'cross_4', ax: 1470, ay: 640, bx: 1660, by: 1010, width: 96, flowSpeed: 34, branch: 'cross' },
  { id: 'cross_5', ax: 1180, ay: 210, bx: 1190, by: 640, width: 92, flowSpeed: 24, branch: 'cross' },
  { id: 'cross_6', ax: 1190, ay: 640, bx: 1190, by: 1065, width: 92, flowSpeed: -24, branch: 'cross' },
];

export const ANTIGEN_DEFS: Record<AntigenShape, AntigenDef> = {
  triangle: {
    shape: 'triangle',
    label: 'TRIANGLE',
    code: 'Spike-Alpha',
    colorHex: '#22e5ff',
    colorNum: 0x22e5ff,
    glowNum: 0x7ef3ff,
  },
  hexagon: {
    shape: 'hexagon',
    label: 'HEXAGON',
    code: 'Capsid-Beta',
    colorHex: '#ffbe2e',
    colorNum: 0xffbe2e,
    glowNum: 0xffe084,
  },
  diamond: {
    shape: 'diamond',
    label: 'DIAMOND',
    code: 'RNA-Gamma',
    colorHex: '#ff4fd8',
    colorNum: 0xff4fd8,
    glowNum: 0xff9eeb,
  },
  star: {
    shape: 'star',
    label: 'STAR',
    code: 'Envelope-Delta',
    colorHex: '#6bff4f',
    colorNum: 0x6bff4f,
    glowNum: 0xb7ffa8,
  },
};

export const UPGRADE_CATALOG: UpgradeDef[] = [
  {
    id: 'speed',
    name: 'Flagella Thrusters',
    description: '+12% base courier cruising speed through all vessels.',
    maxLevel: 5,
    baseCost: 40,
    costStep: 35,
  },
  {
    id: 'dash',
    name: 'Cytokine Dash',
    description: 'Longer boost burst & 15% faster dash recharge.',
    maxLevel: 5,
    baseCost: 45,
    costStep: 40,
  },
  {
    id: 'surge',
    name: 'Pathway Surge',
    description: 'Stronger emerald fluid surges & higher surge top speed.',
    maxLevel: 4,
    baseCost: 55,
    costStep: 45,
  },
  {
    id: 'shield',
    name: 'Membrane Shield',
    description: 'Reduces viral decoy stun & knockback by 20% per level.',
    maxLevel: 4,
    baseCost: 50,
    costStep: 45,
  },
  {
    id: 'timer',
    name: 'Lymph Efficiency',
    description: '+4 seconds extra infection timer on every wave.',
    maxLevel: 4,
    baseCost: 60,
    costStep: 50,
  },
];

export function getUpgradeCost(def: UpgradeDef, currentLevel: number): number {
  return def.baseCost + currentLevel * def.costStep;
}

export interface WaveConfig {
  wave: number;
  deliveriesNeeded: number;
  baseTime: number;
  decoyCount: number;
  antibodyCount: number;
  shapes: AntigenShape[];
  blockInterval: number;
  surgeInterval: number;
}

export function getWaveConfig(wave: number): WaveConfig {
  const shapes: AntigenShape[] =
    wave >= 3 ? ['triangle', 'hexagon', 'diamond', 'star'] : ['triangle', 'hexagon', 'diamond'];
  return {
    wave,
    deliveriesNeeded: Math.min(2 + Math.floor((wave + 1) / 2), 6),
    baseTime: Math.max(28, 42 - (wave - 1) * 1.5),
    decoyCount: Math.min(6 + wave * 2, 16),
    antibodyCount: Math.min(2 + Math.floor(wave / 2), 5),
    shapes,
    blockInterval: Math.max(5.5, 9.5 - wave * 0.45),
    surgeInterval: Math.max(5.0, 8.5 - wave * 0.35),
  };
}
