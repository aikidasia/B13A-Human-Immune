import { ArmorShape, PanelId, UnitType, WaveConfig } from './types';

export const COLORS = {
  bgDeep: '#061322',
  bgPanel: '#0a1d34',
  bgPanelAlt: '#0c223d',
  gridLine: 'rgba(66, 186, 224, 0.09)',
  cyan: '#22e3f6',
  coral: '#ff5e78',
  amber: '#ffb830',
  magenta: '#f056d8',
  lime: '#47f096',
  indigo: '#5c7cfa',
  white: '#eef7ff',
  muted: '#8fb4d4',
  necrosis: '#ff2e55',
} as const;

export const UNIT_CONFIG: Record<
  UnitType,
  {
    name: string;
    cost: number;
    color: string;
    cooldown: number;
    life: number;
    feverDelta: number;
    gestureLabel: string;
  }
> = {
  macrophage: {
    name: 'Macrophage',
    cost: 18,
    color: COLORS.cyan,
    cooldown: 0.45,
    life: 16,
    feverDelta: 0,
    gestureLabel: 'Circle ○',
  },
  neutrophil: {
    name: 'Neutrophil',
    cost: 22,
    color: COLORS.amber,
    cooldown: 0.65,
    life: 8.5,
    feverDelta: 8.5,
    gestureLabel: 'Zigzag ⚡',
  },
  antibody: {
    name: 'B-Cell / Ab',
    cost: 20,
    color: COLORS.magenta,
    cooldown: 0.5,
    life: 11,
    feverDelta: 1.5,
    gestureLabel: 'Triangle △',
  },
  treg: {
    name: 'Reg T-Cell',
    cost: 16,
    color: COLORS.lime,
    cooldown: 0.45,
    life: 13,
    feverDelta: -14,
    gestureLabel: 'Wave ∿',
  },
};

export const ARMOR_SHAPES: ArmorShape[] = ['triangle', 'circle', 'diamond'];

export const ARMOR_COLORS: Record<ArmorShape, string> = {
  triangle: '#f056d8',
  circle: '#22e3f6',
  diamond: '#ffb830',
};

export const PANEL_META: Record<
  PanelId,
  { title: string; subtitle: string; accent: string }
> = {
  skin: {
    title: '1 · SKIN & COMPLEMENT',
    subtitle: 'Tap breaches to seal & tag',
    accent: COLORS.cyan,
  },
  frontline: {
    title: '2 · FRONTLINE TACTICS',
    subtitle: 'Macrophages ○ & NETs ⚡',
    accent: COLORS.amber,
  },
  lymph: {
    title: '3 · LYMPH NODE HUB',
    subtitle: 'Match armor △ ○ ◇ & fire',
    accent: COLORS.magenta,
  },
  treg: {
    title: '4 · TREG STORM CONTROL',
    subtitle: 'Draw ∿ to cool cytokines',
    accent: COLORS.lime,
  },
};

export const WAVES: WaveConfig[] = [
  {
    wave: 1,
    name: 'Initial Breach',
    totalSpawns: 12,
    spawnInterval: 2.0,
    virusRatio: 0.15,
    armorChance: 0.15,
    maxBreaches: 2,
    cytokineRate: 0.25,
  },
  {
    wave: 2,
    name: 'Bacterial Surge',
    totalSpawns: 17,
    spawnInterval: 1.65,
    virusRatio: 0.3,
    armorChance: 0.32,
    maxBreaches: 3,
    cytokineRate: 0.45,
  },
  {
    wave: 3,
    name: 'Viral Co-Infection',
    totalSpawns: 22,
    spawnInterval: 1.45,
    virusRatio: 0.48,
    armorChance: 0.48,
    maxBreaches: 3,
    cytokineRate: 0.65,
  },
  {
    wave: 4,
    name: 'Antigenic Drift',
    totalSpawns: 27,
    spawnInterval: 1.25,
    virusRatio: 0.55,
    armorChance: 0.62,
    maxBreaches: 4,
    cytokineRate: 0.85,
  },
  {
    wave: 5,
    name: 'Cytokine Capstone',
    totalSpawns: 34,
    spawnInterval: 1.08,
    virusRatio: 0.6,
    armorChance: 0.72,
    maxBreaches: 4,
    cytokineRate: 1.05,
  },
];

export function getWaveConfig(waveNum: number): WaveConfig {
  if (waveNum <= WAVES.length) {
    return WAVES[waveNum - 1];
  }
  const extra = waveNum - WAVES.length;
  return {
    wave: waveNum,
    name: `Endless Mutation ${extra}`,
    totalSpawns: 34 + extra * 7,
    spawnInterval: Math.max(0.68, 1.08 - extra * 0.07),
    virusRatio: 0.6,
    armorChance: Math.min(0.85, 0.72 + extra * 0.04),
    maxBreaches: 4,
    cytokineRate: 1.05 + extra * 0.18,
  };
}
