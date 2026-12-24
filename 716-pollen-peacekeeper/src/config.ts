import type { ParticleDefinition, ParticleKind, PersistentRecord, WaveConfig } from './types';

export const DEFAULT_RECORD: PersistentRecord = {
  schemaVersion: 1,
  bestScore: 0,
  highestWave: 1,
  bestToleranceLevel: 1,
};

export const PARTICLE_DEFS: Record<ParticleKind, ParticleDefinition> = {
  pollen: {
    kind: 'pollen',
    name: 'Golden Pollen',
    shortLabel: 'POLLEN',
    textureKey: 'pollen',
    isThreat: false,
    displaySize: 68,
    sourceBodyWidth: 247,
    accentColor: 0xffd54f,
    points: 100,
  },
  peanut: {
    kind: 'peanut',
    name: 'Peanut Protein',
    shortLabel: 'PEANUT',
    textureKey: 'peanut',
    isThreat: false,
    displaySize: 70,
    sourceBodyWidth: 236,
    accentColor: 0xffb74d,
    points: 110,
  },
  dander: {
    kind: 'dander',
    name: 'Pet Dander',
    shortLabel: 'DANDER',
    textureKey: 'dander',
    isThreat: false,
    displaySize: 72,
    sourceBodyWidth: 247,
    accentColor: 0xb3e5fc,
    points: 115,
  },
  pathogen: {
    kind: 'pathogen',
    name: 'Spiky Pathogen',
    shortLabel: 'PATHOGEN',
    textureKey: 'pathogen',
    isThreat: true,
    displaySize: 78,
    sourceBodyWidth: 210,
    accentColor: 0xff3d71,
    points: 125,
  },
  helminth: {
    kind: 'helminth',
    name: 'Helminth Parasite',
    shortLabel: 'HELMINTH',
    textureKey: 'helminth',
    isThreat: true,
    displaySize: 84,
    sourceBodyWidth: 218,
    accentColor: 0xc542f5,
    points: 140,
  },
};

export const WAVES: WaveConfig[] = [
  {
    waveNumber: 1,
    title: 'Spring Breeze',
    subtitle: 'Golden Pollen & Spiky Pathogens',
    targetSorts: 12,
    baseSpeed: 165,
    spawnIntervalMs: 1850,
    sensitivityRisePerSec: 1.8,
    allowedKinds: ['pollen', 'pathogen'],
    threatRatio: 0.42,
  },
  {
    waveNumber: 2,
    title: 'Picnic Peril',
    subtitle: 'Peanut Proteins & Helminth Parasites',
    targetSorts: 16,
    baseSpeed: 195,
    spawnIntervalMs: 1580,
    sensitivityRisePerSec: 2.3,
    allowedKinds: ['pollen', 'peanut', 'pathogen', 'helminth'],
    threatRatio: 0.45,
  },
  {
    waveNumber: 3,
    title: 'Dander Drift',
    subtitle: 'Pet Dander & Mixed Bio-Threats',
    targetSorts: 20,
    baseSpeed: 222,
    spawnIntervalMs: 1360,
    sensitivityRisePerSec: 2.8,
    allowedKinds: ['pollen', 'peanut', 'dander', 'pathogen', 'helminth'],
    threatRatio: 0.47,
  },
  {
    waveNumber: 4,
    title: 'Peak Bloom Rush',
    subtitle: 'Rapid Spring Pollen Surge!',
    targetSorts: 24,
    baseSpeed: 248,
    spawnIntervalMs: 1160,
    sensitivityRisePerSec: 3.3,
    allowedKinds: ['pollen', 'peanut', 'dander', 'pathogen', 'helminth'],
    threatRatio: 0.48,
  },
];

export function getWaveConfig(waveNumber: number): WaveConfig {
  if (waveNumber <= WAVES.length) {
    return WAVES[waveNumber - 1];
  }
  const extra = waveNumber - WAVES.length;
  return {
    waveNumber,
    title: `Endless Bloom ${waveNumber}`,
    subtitle: 'Sustained Tolerance Mastery',
    targetSorts: 24 + extra * 4,
    baseSpeed: Math.min(340, 255 + extra * 16),
    spawnIntervalMs: Math.max(760, 1100 - extra * 65),
    sensitivityRisePerSec: Math.min(5.2, 3.4 + extra * 0.35),
    allowedKinds: ['pollen', 'peanut', 'dander', 'pathogen', 'helminth'],
    threatRatio: 0.48,
  };
}

/**
 * Mast Cell texture body pixel heights from asset generation metadata so
 * texture swaps stay at 1:1 visual scale.
 */
export const MAST_CELL_BODY_HEIGHTS: Record<string, number> = {
  mast_cell: 301,
  mast_cell_calm: 234,
  mast_cell_alarm: 289,
};
