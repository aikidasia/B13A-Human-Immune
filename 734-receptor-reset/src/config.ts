import { NodeDefinition, NodeKind, SlotDefinition } from './types';

export const SIM_CONFIG = {
  INITIAL_BASELINE: 38,
  INITIAL_DOPAMINE: 42,
  INITIAL_ENERGY: 6,
  MAX_ENERGY: 12,
  PASSIVE_ENERGY_PER_SEC: 0.32,
  TARGET_BASELINE: 80,
  STABILITY_GOAL_SECONDS: 12,
  CYCLE_DURATION_SECONDS: 18,
  STORM_CALM_DURATION: 20,
  STORM_WARNING_DURATION: 4,
  STORM_ACTIVE_DURATION: 11,
  LURE_FUSE_SECONDS: 7.5,
  RESIST_COST: 1,
  RESIST_BASELINE_BONUS: 5,
  RESIST_SCORE_BONUS: 160,
  SPIKE_ENERGY_GAIN: 4,
  SPIKE_DOPAMINE_BOOST: 44,
  SPIKE_BASELINE_DROP: 11,
  SPIKE_TOLERANCE_DEBT: 18,
  PULSE_INTERVAL_SECONDS: 9,
  WAVE_HISTORY_MAX: 120,
  WAVE_SAMPLE_INTERVAL: 0.16,
};

export const NODE_DEFS: Record<NodeKind, NodeDefinition> = {
  social: {
    kind: 'social',
    name: 'Social',
    shortDesc: '+Base • +Links',
    cost: 2,
    color: '#E47864',
    hexColor: 0xe47864,
    spriteKey: 'node_social',
    spriteUrl: 'assets/sprites/node_social.png',
    baselinePerSec: 0.85,
    energyPerSec: 0.08,
    scorePerSec: 6,
    isHealthy: true,
  },
  mastery: {
    kind: 'mastery',
    name: 'Mastery',
    shortDesc: '++Base • +Score',
    cost: 3,
    color: '#4FA881',
    hexColor: 0x4fa881,
    spriteKey: 'node_mastery',
    spriteUrl: 'assets/sprites/node_mastery.png',
    baselinePerSec: 1.15,
    energyPerSec: 0.05,
    scorePerSec: 12,
    isHealthy: true,
  },
  ratpark: {
    kind: 'ratpark',
    name: 'Rat Park',
    shortDesc: 'Shield • +40% Adj',
    cost: 3,
    color: '#558CD1',
    hexColor: 0x558cd1,
    spriteKey: 'node_ratpark',
    spriteUrl: 'assets/sprites/node_ratpark.png',
    baselinePerSec: 0.55,
    energyPerSec: 0.06,
    scorePerSec: 8,
    isHealthy: true,
  },
  routine: {
    kind: 'routine',
    name: 'Routine',
    shortDesc: '+Energy • Calms',
    cost: 2,
    color: '#D49B38',
    hexColor: 0xd49b38,
    spriteKey: 'node_routine',
    spriteUrl: 'assets/sprites/node_routine.png',
    baselinePerSec: 0.45,
    energyPerSec: 0.34,
    scorePerSec: 5,
    isHealthy: true,
  },
  spike: {
    kind: 'spike',
    name: 'Quick Spike',
    shortDesc: '+4⚡ / -11% Base',
    cost: 0,
    color: '#D93E87',
    hexColor: 0xd93e87,
    spriteKey: 'node_spike',
    spriteUrl: 'assets/sprites/node_spike.png',
    baselinePerSec: 0,
    energyPerSec: 0,
    scorePerSec: 0,
    isHealthy: false,
  },
};

export const TOOL_ORDER: NodeKind[] = ['social', 'mastery', 'ratpark', 'routine', 'spike'];

/**
 * 12 top-down geometric park slots arranged in 2 harmonious concentric rings
 * (6 inner ring + 6 outer ring, offset slightly for an organic architectural feel).
 */
export function buildBoardSlots(): SlotDefinition[] {
  const slots: SlotDefinition[] = [];
  const innerRadius = 0.46;
  const outerRadius = 0.88;

  // Inner ring: IDs 0..5
  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI) / 3 - Math.PI / 2;
    slots.push({
      id: i,
      ring: 'inner',
      nx: Math.cos(angle) * innerRadius,
      ny: Math.sin(angle) * innerRadius,
      neighbors: [
        (i + 5) % 6,
        (i + 1) % 6,
        6 + i,
        6 + ((i + 5) % 6),
      ],
    });
  }

  // Outer ring: IDs 6..11 (rotated by 30 deg for clean triangulation)
  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI) / 3 - Math.PI / 2 + Math.PI / 6;
    slots.push({
      id: 6 + i,
      ring: 'outer',
      nx: Math.cos(angle) * outerRadius,
      ny: Math.sin(angle) * outerRadius,
      neighbors: [
        i,
        (i + 1) % 6,
        6 + ((i + 5) % 6),
        6 + ((i + 1) % 6),
      ],
    });
  }

  return slots;
}

export const BOARD_SLOTS: SlotDefinition[] = buildBoardSlots();
