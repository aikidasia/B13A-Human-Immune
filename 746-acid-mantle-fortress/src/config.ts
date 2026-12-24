import type { ActionId, BiomeConfig, BiomeId, UpgradeDef, UpgradeId, WeatherType } from './types';

export const BIOME_ORDER: BiomeId[] = ['forearm', 'palm', 'scalp'];

export const BIOME_CONFIGS: Record<BiomeId, BiomeConfig> = {
  forearm: {
    id: 'forearm',
    name: 'Forearm',
    subtitle: 'Dry Salty Desert',
    idealPhMin: 4.5,
    idealPhMax: 5.5,
    basePhDrift: 0.015,
    sebumDecayRate: 1.55,
    uvMultiplier: 1.45,
    humidityMultiplier: 0.85,
    washMultiplier: 1.0,
    maxSentinels: 6,
    energyMultiplier: 1.0,
    armorFactor: 1.0,
    palette: {
      farHill: 0xd99b52,
      midHill: 0xc87d3b,
      frontHill: 0xb5662a,
      crestStroke: 0xf4c77b,
      accent: 0xf0b24a,
      hexAccent: '#f0b24a',
    },
  },
  palm: {
    id: 'palm',
    name: 'Palm',
    subtitle: 'Thick Sweat Ridges',
    idealPhMin: 4.5,
    idealPhMax: 5.5,
    basePhDrift: 0.028,
    sebumDecayRate: 1.15,
    uvMultiplier: 0.9,
    humidityMultiplier: 1.45,
    washMultiplier: 1.35,
    maxSentinels: 6,
    energyMultiplier: 0.95,
    armorFactor: 1.25,
    palette: {
      farHill: 0xc97b54,
      midHill: 0xb25f3c,
      frontHill: 0x994a2c,
      crestStroke: 0xf0a986,
      accent: 0xe87b5a,
      hexAccent: '#e87b5a',
    },
  },
  scalp: {
    id: 'scalp',
    name: 'Scalp',
    subtitle: 'Rich Follicle Oasis',
    idealPhMin: 4.5,
    idealPhMax: 5.4,
    basePhDrift: 0.032,
    sebumDecayRate: 0.95,
    uvMultiplier: 1.05,
    humidityMultiplier: 1.35,
    washMultiplier: 1.15,
    maxSentinels: 7,
    energyMultiplier: 1.35,
    armorFactor: 0.9,
    palette: {
      farHill: 0xbd7a40,
      midHill: 0x9f5a29,
      frontHill: 0x80421b,
      crestStroke: 0xf2c16b,
      accent: 0xdba03b,
      hexAccent: '#dba03b',
    },
  },
};

export const BASE_ACTION_COSTS: Record<ActionId, number> = {
  sentinel: 20,
  lipid: 24,
  ph: 14,
  shield: 34,
};

export const WEATHER_META: Record<
  WeatherType,
  { label: string; hint: string; color: string; tint: number }
> = {
  clear: {
    label: 'Warm Acid-Mantle Calm',
    hint: 'Steady dermal balance — grow sentinels and reinforce lipids.',
    color: '#f2c16b',
    tint: 0xffe4b5,
  },
  uv_heat: {
    label: 'Intense UV Heat Wave',
    hint: 'Sebum moisture evaporates rapidly! Apply Lipid Barriers.',
    color: '#ff9642',
    tint: 0xffa040,
  },
  humidity_downpour: {
    label: 'Sweaty Humidity Downpour',
    hint: 'Sweat shifts pH alkaline & feeds fungi! Balance pH now.',
    color: '#5cc4b8',
    tint: 0x5cc4b8,
  },
  wash_tide: {
    label: 'Chemical Wash Tide',
    hint: 'Harsh scrubbing strips lipids! Raise Enzyme Shields or Lipid Barriers.',
    color: '#9ee7f5',
    tint: 0x9ee7f5,
  },
};

export interface RoundConfig {
  round: number;
  title: string;
  duration: number;
  spawnInterval: number;
  fungusWeight: number;
  invaderHpScale: number;
  invaderSpeedScale: number;
  weatherSchedule: Array<{ at: number; type: WeatherType; duration: number }>;
}

export const ROUNDS: RoundConfig[] = [
  {
    round: 1,
    title: 'Dawn on the Epidermis',
    duration: 36,
    spawnInterval: 4.3,
    fungusWeight: 0.45,
    invaderHpScale: 1.0,
    invaderSpeedScale: 1.0,
    weatherSchedule: [{ at: 14, type: 'uv_heat', duration: 12 }],
  },
  {
    round: 2,
    title: 'Humid Afternoon',
    duration: 40,
    spawnInterval: 3.6,
    fungusWeight: 0.58,
    invaderHpScale: 1.15,
    invaderSpeedScale: 1.08,
    weatherSchedule: [
      { at: 10, type: 'humidity_downpour', duration: 13 },
      { at: 27, type: 'uv_heat', duration: 9 },
    ],
  },
  {
    round: 3,
    title: 'The Harsh Scrubbing',
    duration: 42,
    spawnInterval: 3.1,
    fungusWeight: 0.48,
    invaderHpScale: 1.28,
    invaderSpeedScale: 1.14,
    weatherSchedule: [
      { at: 9, type: 'wash_tide', duration: 11 },
      { at: 25, type: 'humidity_downpour', duration: 12 },
    ],
  },
  {
    round: 4,
    title: 'Fungal Monsoon',
    duration: 45,
    spawnInterval: 2.65,
    fungusWeight: 0.55,
    invaderHpScale: 1.42,
    invaderSpeedScale: 1.2,
    weatherSchedule: [
      { at: 7, type: 'uv_heat', duration: 11 },
      { at: 21, type: 'wash_tide', duration: 11 },
      { at: 34, type: 'humidity_downpour', duration: 10 },
    ],
  },
  {
    round: 5,
    title: 'Tempest of the Acid Mantle',
    duration: 48,
    spawnInterval: 2.25,
    fungusWeight: 0.5,
    invaderHpScale: 1.6,
    invaderSpeedScale: 1.28,
    weatherSchedule: [
      { at: 6, type: 'humidity_downpour', duration: 11 },
      { at: 19, type: 'wash_tide', duration: 11 },
      { at: 33, type: 'uv_heat', duration: 12 },
    ],
  },
];

export const UPGRADES: Record<UpgradeId, UpgradeDef> = {
  lipid_formulas: {
    id: 'lipid_formulas',
    name: 'Specialized Lipid Formulas',
    badge: 'BARRIER +',
    description:
      'Lipid patches restore +35% more Sebum & Barrier, resist Chemical Wash Tides, and slow UV drying.',
    maxLevel: 3,
    accentColor: '#f5b841',
  },
  sentinel_flagella: {
    id: 'sentinel_flagella',
    name: 'Sentinel Flagella',
    badge: 'FLORA +',
    description:
      'S. epidermidis patrol 30% faster, deal +30% crowd-out damage, and gain strong knockback resistance.',
    maxLevel: 3,
    accentColor: '#f08c4b',
  },
  enzyme_shields: {
    id: 'enzyme_shields',
    name: 'Temporary Enzyme Shields',
    badge: 'SHIELD +',
    description:
      'Enzyme Shields last +2.5s longer, cost less Bio-Energy, and actively zap invaders inside the dome.',
    maxLevel: 3,
    accentColor: '#56c7b8',
  },
  peptide_surge: {
    id: 'peptide_surge',
    name: 'Acidic Peptide Surge',
    badge: 'pH +',
    description:
      'Balance pH stabilizes biomes longer and radiates an acidic pulse that weakens nearby pathogens.',
    maxLevel: 3,
    accentColor: '#e26a5a',
  },
  follicle_nursery: {
    id: 'follicle_nursery',
    name: 'Follicle Nursery',
    badge: 'BIO +',
    description:
      '+1 max sentinel capacity per biome and +22% passive Bio-Energy harvest from healthy flora.',
    maxLevel: 3,
    accentColor: '#d4a648',
  },
};

export function getRoundConfig(round: number): RoundConfig {
  if (round <= ROUNDS.length) {
    return ROUNDS[round - 1];
  }
  const extra = round - ROUNDS.length;
  return {
    round,
    title: `Endless Storm ${round}`,
    duration: 48 + Math.min(12, extra * 3),
    spawnInterval: Math.max(1.4, 2.25 - extra * 0.14),
    fungusWeight: 0.5,
    invaderHpScale: 1.6 + extra * 0.22,
    invaderSpeedScale: 1.28 + extra * 0.05,
    weatherSchedule: [
      { at: 6, type: 'wash_tide', duration: 11 },
      { at: 20, type: 'humidity_downpour', duration: 12 },
      { at: 35, type: 'uv_heat', duration: 11 },
    ],
  };
}
