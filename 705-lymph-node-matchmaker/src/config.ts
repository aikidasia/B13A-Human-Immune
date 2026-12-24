import type { ReceptorColor, ReceptorShape, SaveRecord, WaveConfig } from './types';

export const PALETTE = {
  bgDeep: 0x040d16,
  panelBg: 0x081a28,
  panelBorder: 0x164a66,
  laneBg: 0x071724,
  laneBorder: 0x133d57,
  laneClog: 0xff9d00,
  danger: 0xff3b5c,
  dangerCss: '#ff3b5c',
  success: 0x4cff88,
  successCss: '#4cff88',
  textPrimary: '#e6fbff',
  textMuted: '#7eb7cc',
  gold: 0xffd147,
  goldCss: '#ffd147',
  helperT: 0x62f4ff,
} as const;

export const RECEPTOR_COLORS: Record<
  ReceptorColor,
  { hex: number; css: string; darkHex: number; label: string }
> = {
  cyan: { hex: 0x00f5ff, css: '#00f5ff', darkHex: 0x004957, label: 'CYAN' },
  magenta: { hex: 0xff38d4, css: '#ff38d4', darkHex: 0x570a47, label: 'MAGENTA' },
  lime: { hex: 0x64ff47, css: '#64ff47', darkHex: 0x195210, label: 'LIME' },
  amber: { hex: 0xffb800, css: '#ffb800', darkHex: 0x5c3e00, label: 'AMBER' },
};

export const RECEPTOR_SHAPES: Record<ReceptorShape, { label: string; code: string }> = {
  triangle: { label: 'DELTA', code: 'TRI' },
  hexagon: { label: 'HEX', code: 'HEX' },
  diamond: { label: 'RHOMBUS', code: 'DIA' },
  crescent: { label: 'CRESCENT', code: 'ARC' },
  star: { label: 'SPIKE', code: 'STR' },
};

export const PATHOGEN_PREFIXES = [
  'V-CAPSID',
  'BAC-SPIKE',
  'EXO-TOXIN',
  'RHINO-RNA',
  'MYCO-COAT',
  'HELIX-B7',
  'CYTO-RIFT',
];

export const WAVE_CONFIGS: WaveConfig[] = [
  {
    wave: 1,
    title: 'INITIAL INFILTRATION',
    targetClears: 3,
    conveyorSpeed: 0.145,
    spawnInterval: 1.45,
    breachSeconds: 26,
    shapes: ['triangle', 'hexagon', 'diamond'],
    colors: ['cyan', 'magenta'],
    matchBias: 0.42,
  },
  {
    wave: 2,
    title: 'VARIANT MUTATION',
    targetClears: 4,
    conveyorSpeed: 0.175,
    spawnInterval: 1.25,
    breachSeconds: 23,
    shapes: ['triangle', 'hexagon', 'diamond', 'crescent'],
    colors: ['cyan', 'magenta', 'lime'],
    matchBias: 0.36,
  },
  {
    wave: 3,
    title: 'LYMPHATIC SURGE',
    targetClears: 5,
    conveyorSpeed: 0.205,
    spawnInterval: 1.08,
    breachSeconds: 21,
    shapes: ['triangle', 'hexagon', 'diamond', 'crescent'],
    colors: ['cyan', 'magenta', 'lime', 'amber'],
    matchBias: 0.33,
  },
  {
    wave: 4,
    title: 'ANTIGEN STORM',
    targetClears: 6,
    conveyorSpeed: 0.235,
    spawnInterval: 0.94,
    breachSeconds: 19,
    shapes: ['triangle', 'hexagon', 'diamond', 'crescent', 'star'],
    colors: ['cyan', 'magenta', 'lime', 'amber'],
    matchBias: 0.31,
  },
  {
    wave: 5,
    title: 'APEX OUTBREAK',
    targetClears: 7,
    conveyorSpeed: 0.265,
    spawnInterval: 0.84,
    breachSeconds: 17.5,
    shapes: ['triangle', 'hexagon', 'diamond', 'crescent', 'star'],
    colors: ['cyan', 'magenta', 'lime', 'amber'],
    matchBias: 0.30,
  },
];

export const GAME_CONSTANTS = {
  LANE_COUNT: 3,
  MAX_INTEGRITY: 100,
  AUTOIMMUNE_PENALTY: 20,
  BREACH_PENALTY: 20,
  ZAP_COST: 50,
  MAX_ENERGY: 100,
  MATCH_ENERGY_GAIN: 25,
  DIVERT_ENERGY_GAIN: 6,
  MAX_CLOG_PER_LANE: 3,
  CELL_SPACING_NORM: 0.17,
} as const;

export const DEFAULT_SAVE: SaveRecord = {
  schemaVersion: 1,
  bestScore: 0,
  bestWave: 1,
  totalClones: 0,
};
