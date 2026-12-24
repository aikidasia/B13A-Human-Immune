import { Corridor, DriveType, HabitatConfig, ReleaseRatio } from '../types';

export const SIM_CONSTANTS = {
  /** Base duration of 1 generation at 1x speed (seconds) */
  GENERATION_DURATION_SEC: 2.2,
  INITIAL_CREDITS: 100,
  CREDITS_PER_GEN: 14,
  MAX_CREDITS: 260,
  QUARANTINE_ACTIVATION_COST: 10,
  QUARANTINE_UPKEEP_PER_GEN: 6,
  /** Win condition thresholds */
  WIN_MALARIA_MAX_PCT: 5.0,
  WIN_PREDATOR_MIN_PCT: 55.0,
  WIN_HOLD_GENS: 6,
  /** Loss condition thresholds */
  LOSS_PREDATOR_COLLAPSE_PCT: 30.0,
  LOSS_RESISTANT_SHARE_PCT: 45.0,
  /** Daisy-chain initial link count */
  DAISY_MAX_LINKS: 5,
};

export const RELEASE_CONFIG: Record<
  ReleaseRatio,
  { label: string; fraction: number; cost: number }
> = {
  low: { label: 'Low', fraction: 0.16, cost: 15 },
  medium: { label: 'Med', fraction: 0.34, cost: 30 },
  high: { label: 'High', fraction: 0.58, cost: 50 },
};

export const DRIVE_CONFIG: Record<
  DriveType,
  {
    name: string;
    homingRate: number;
    biomassSuppression: number;
    resistancePressure: number;
  }
> = {
  crispr: {
    name: 'CRISPR 99%',
    homingRate: 0.99,
    biomassSuppression: 0.34,
    resistancePressure: 1.0,
  },
  daisy: {
    name: 'Daisy-Chain',
    homingRate: 0.88,
    biomassSuppression: 0.08,
    resistancePressure: 0.12,
  },
};

export const HABITAT_CONFIGS: HabitatConfig[] = [
  {
    id: 'highland_canopy',
    name: 'Highland Canopy',
    biome: 'Bat Sanctuary',
    nx: 0.29,
    ny: 0.25,
    carryingCapacity: 85,
    initialWild: 56,
    initialPredators: 88,
    predatorSensitivity: 1.25,
  },
  {
    id: 'forest_edge',
    name: 'Forest Edge',
    biome: 'Songbird Woods',
    nx: 0.56,
    ny: 0.27,
    carryingCapacity: 100,
    initialWild: 68,
    initialPredators: 86,
    predatorSensitivity: 1.15,
  },
  {
    id: 'village_marsh',
    name: 'Village Marsh',
    biome: 'Malaria Hotspot',
    nx: 0.18,
    ny: 0.56,
    carryingCapacity: 130,
    initialWild: 112,
    initialPredators: 76,
    predatorSensitivity: 0.88,
  },
  {
    id: 'river_valley',
    name: 'River Valley',
    biome: 'Central Hub',
    nx: 0.44,
    ny: 0.53,
    carryingCapacity: 120,
    initialWild: 96,
    initialPredators: 84,
    predatorSensitivity: 1.0,
  },
  {
    id: 'irrigated_basin',
    name: 'Irrigated Basin',
    biome: 'Canal Reservoir',
    nx: 0.80,
    ny: 0.39,
    carryingCapacity: 115,
    initialWild: 94,
    initialPredators: 78,
    predatorSensitivity: 0.92,
  },
  {
    id: 'wetlands',
    name: 'Wetlands',
    biome: 'Breeding Basin',
    nx: 0.33,
    ny: 0.77,
    carryingCapacity: 135,
    initialWild: 116,
    initialPredators: 85,
    predatorSensitivity: 1.05,
  },
  {
    id: 'estuary_delta',
    name: 'Estuary Delta',
    biome: 'Migratory Marsh',
    nx: 0.69,
    ny: 0.73,
    carryingCapacity: 125,
    initialWild: 102,
    initialPredators: 87,
    predatorSensitivity: 1.1,
  },
];

export const CORRIDOR_CONFIGS: Corridor[] = [
  { id: 'c1', from: 'highland_canopy', to: 'forest_edge', flux: 0.08 },
  { id: 'c2', from: 'highland_canopy', to: 'village_marsh', flux: 0.07 },
  { id: 'c3', from: 'highland_canopy', to: 'river_valley', flux: 0.09 },
  { id: 'c4', from: 'forest_edge', to: 'river_valley', flux: 0.1 },
  { id: 'c5', from: 'forest_edge', to: 'irrigated_basin', flux: 0.09 },
  { id: 'c6', from: 'village_marsh', to: 'river_valley', flux: 0.11 },
  { id: 'c7', from: 'village_marsh', to: 'wetlands', flux: 0.11 },
  { id: 'c8', from: 'river_valley', to: 'wetlands', flux: 0.1 },
  { id: 'c9', from: 'river_valley', to: 'estuary_delta', flux: 0.1 },
  { id: 'c10', from: 'river_valley', to: 'irrigated_basin', flux: 0.09 },
  { id: 'c11', from: 'wetlands', to: 'estuary_delta', flux: 0.08 },
  { id: 'c12', from: 'estuary_delta', to: 'irrigated_basin', flux: 0.09 },
];
