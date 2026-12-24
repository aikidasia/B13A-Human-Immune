import type { ChallengeConfig, ChallengeId, FiberStats, SaveData, UpgradeLevels } from './types';

export const MAX_UPGRADE_LEVEL = 5;

export const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  bioPoints: 40,
  fastTwitchPct: 35,
  selectedChallenge: 'marathon',
  upgrades: {
    atpBooster: 0,
    capillaryNetwork: 0,
    calciumChannel: 0,
  },
  bestScores: {
    marathon: 0,
    sprint: 0,
    precision: 0,
  },
  completedChallenges: [],
};

export const CHALLENGES: Record<ChallengeId, ChallengeConfig> = {
  marathon: {
    id: 'marathon',
    name: 'Endurance Trek (42km)',
    shortLabel: '42km Trek',
    tag: 'ENDURANCE • SLOW-TWITCH',
    description: 'Pace a 42km marathon across sliding actin tracks. Clear lactic acid surges and stabilize sudden ATP drops.',
    recommendedMix: 'Best: 15%–40% Fast-Twitch',
    unitLabel: 'km',
    targetValue: 42.0,
    worldDistanceGoal: 8400,
    rhythmPeriodSec: 1.18,
    lactateSurgeInterval: 7.5,
    atpDropInterval: 10.5,
    baseTrackGap: 110,
    maxLives: 3,
  },
  sprint: {
    id: 'sprint',
    name: '100m Explosive Sprint',
    shortLabel: '100m Sprint',
    tag: 'POWER • FAST-TWITCH',
    description: 'Fire explosive myosin power-strokes across wide actin gaps. Huge propulsion, intense ATP burn.',
    recommendedMix: 'Best: 65%–95% Fast-Twitch',
    unitLabel: 'm',
    targetValue: 100,
    worldDistanceGoal: 5400,
    rhythmPeriodSec: 0.86,
    lactateSurgeInterval: 6.0,
    atpDropInterval: 8.5,
    baseTrackGap: 165,
    maxLives: 3,
  },
  precision: {
    id: 'precision',
    name: 'Precision Watchmaking',
    shortLabel: 'Watchmaking',
    tag: 'CONTROL • MICRO-RATCHET',
    description: 'Calibrate 10 delicate escapement gears with gentle Ca²⁺ pulls. Over-pulling or missing the sweet spot rattles the gear.',
    recommendedMix: 'Best: 10%–35% Fast-Twitch',
    unitLabel: 'gears',
    targetValue: 10,
    worldDistanceGoal: 3000,
    rhythmPeriodSec: 1.32,
    lactateSurgeInterval: 9.5,
    atpDropInterval: 13.0,
    baseTrackGap: 90,
    maxLives: 3,
  },
};

export interface UpgradeDef {
  key: keyof UpgradeLevels;
  name: string;
  description: string;
  baseCost: number;
  costStep: number;
}

export const UPGRADE_DEFS: UpgradeDef[] = [
  {
    key: 'atpBooster',
    name: 'ATP Boosters',
    description: 'Mitochondrial density upgrade: +22% ATP regeneration & stronger ATP orb recovery per level.',
    baseCost: 35,
    costStep: 30,
  },
  {
    key: 'capillaryNetwork',
    name: 'Capillary Networks',
    description: 'Vascular oxygenation upgrade: -14% lactic acid buildup & faster Capillary Flush cooldown.',
    baseCost: 40,
    costStep: 35,
  },
  {
    key: 'calciumChannel',
    name: 'Calcium Channels',
    description: 'Sarcoplasmic reticulum boost: wider Perfect Sync window & +10% ratchet propulsion efficiency.',
    baseCost: 45,
    costStep: 35,
  },
];

export function getUpgradeCost(def: UpgradeDef, currentLevel: number): number {
  return def.baseCost + currentLevel * def.costStep;
}

export function computeFiberStats(fastTwitchPct: number, upgrades: UpgradeLevels): FiberStats {
  const f = Math.max(0, Math.min(100, fastTwitchPct)) / 100; // 0 = pure slow, 1 = pure fast
  const s = 1 - f;

  const atpLvl = upgrades.atpBooster;
  const capLvl = upgrades.capillaryNetwork;
  const caLvl = upgrades.calciumChannel;

  // Biomechanical trade-off:
  // Fast-twitch = higher launch force, faster speed, higher ATP burn, higher lactate buildup, narrower precision
  // Slow-twitch = lower ATP burn, higher passive ATP regen, strong lactate resistance, wider precision window
  const launchForceX = (255 + f * 225) * (1 + caLvl * 0.08);
  const launchForceY = 395 + f * 125;

  const atpCostPerPull = (8.5 + f * 12.5) * (1 - caLvl * 0.04);
  const atpRegenPerSec = (11.5 + s * 10.5) * (1 + atpLvl * 0.22);

  const lactatePerPull = (3.8 + f * 8.2) * Math.max(0.35, 1 - capLvl * 0.14);
  const lactateDecayPerSec = (2.8 + s * 4.4) * (1 + capLvl * 0.16);

  const flushCooldownSec = Math.max(2.2, 5.2 - capLvl * 0.55);
  const syncWindowHalf = Math.min(0.27, 0.125 + s * 0.065 + caLvl * 0.016);

  return {
    fastTwitchPct: Math.round(f * 100),
    slowTwitchPct: Math.round(s * 100),
    powerRating: Math.min(100, Math.round(35 + f * 58 + caLvl * 4)),
    enduranceRating: Math.min(100, Math.round(28 + s * 62 + capLvl * 5)),
    atpRegenRating: Math.min(100, Math.round(30 + s * 45 + atpLvl * 9)),
    precisionRating: Math.min(100, Math.round(32 + s * 56 + caLvl * 5)),
    launchForceX,
    launchForceY,
    atpCostPerPull,
    atpRegenPerSec,
    lactatePerPull,
    lactateDecayPerSec,
    flushCooldownSec,
    syncWindowHalf,
  };
}
