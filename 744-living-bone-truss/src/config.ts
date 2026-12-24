import type { CycleConfig, TrussNode } from './types';

export const PALETTE = {
  ivory: 0xf5f0e6,
  ivoryWarm: 0xede4d3,
  ivoryMuted: 0x9aa49e,
  tealDeep: 0x0d3b46,
  tealMid: 0x145a66,
  cyan: 0x22e5f2,
  amber: 0xff9f1c,
  red: 0xff5a5f,
  emerald: 0x6ce5a4,
};

export const ECONOMY = {
  criticalDensity: 25,
  startDensity: 80,
  startCalcium: 54,
  startVitD: 26,
  maxCalcium: 140,
  maxVitD: 100,
  baseStrutCost: 12,
  baseReinforceCost: 10,
  vitDDiscountFactor: 0.75,
  reclaimRatio: 0.7,
  vitDBoostCost: 15,
  vitDBoostDuration: 10,
  secondaryCostVitD: 6,
  primaryCooldownEarth: 6,
  primaryCooldownSpace: 7,
  secondaryCooldown: 11,
  vitDCooldown: 14,
  resistStabilizeSec: 4.5,
};

/**
 * Generates an organic arched 4-row × 5-column trabecular bone node lattice (20 nodes).
 * Row 0 = Top Cortical Load Plate
 * Row 1 = Upper Trabecular Arch
 * Row 2 = Lower Trabecular Arch
 * Row 3 = Bottom Cortical Anchor Plate
 */
export function buildTrussNodes(): TrussNode[] {
  const nodes: TrussNode[] = [];
  const cols = 5;
  const rows = 4;
  let id = 0;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const t = c / (cols - 1); // 0..1
      const arch = Math.sin(t * Math.PI); // 0 at edges, 1 at center
      const stagger = r === 1 || r === 2 ? (r === 1 ? 0.025 : -0.025) : 0;
      const nx = 0.1 + t * 0.8 + stagger * (c > 0 && c < cols - 1 ? 1 : 0);

      let ny: number;
      if (r === 0) {
        ny = 0.14 - arch * 0.04;
      } else if (r === 1) {
        ny = 0.38 - arch * 0.03;
      } else if (r === 2) {
        ny = 0.62 + arch * 0.03;
      } else {
        ny = 0.86 + arch * 0.04;
      }

      nodes.push({
        id,
        row: r,
        col: c,
        nx,
        ny,
        cortical: r === 0 || r === rows - 1,
      });
      id++;
    }
  }
  return nodes;
}

export function edgeKey(a: number, b: number): string {
  return a < b ? `${a}-${b}` : `${b}-${a}`;
}

/**
 * Valid structural neighbors for building trabecular struts.
 * Allows horizontal links within a row, vertical links between adjacent rows,
 * and diagonal triangulation links between adjacent rows & adjacent columns.
 */
export function buildValidEdges(nodes: TrussNode[]): Array<[number, number]> {
  const edges: Array<[number, number]> = [];
  const seen = new Set<string>();

  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const a = nodes[i];
      const b = nodes[j];
      const dr = Math.abs(a.row - b.row);
      const dc = Math.abs(a.col - b.col);
      const valid =
        (dr === 0 && dc === 1) ||
        (dr === 1 && dc === 0) ||
        (dr === 1 && dc === 1);
      if (valid) {
        const k = edgeKey(a.id, b.id);
        if (!seen.has(k)) {
          seen.add(k);
          edges.push([a.id, b.id]);
        }
      }
    }
  }
  return edges;
}

/**
 * Starter scaffold struts so the player begins with a living bone cross-section
 * that already has partial structure and clear glowing gaps to reinforce.
 */
export const STARTER_STRUTS: Array<[number, number]> = [
  [1, 6],
  [6, 11],
  [3, 8],
  [8, 13],
  [6, 7],
  [7, 8],
  [11, 12],
];

/**
 * 5 structured biomechanical cycles balancing Earth 1G workouts,
 * acute nutrient droughts, and Space Station 0G microgravity bone loss.
 */
export const CYCLES: CycleConfig[] = [
  {
    index: 0,
    title: 'Walking Gait',
    environment: 'earth',
    gravityLabel: 'EARTH 1G',
    durationSec: 28,
    paths: [
      { id: 'walk-left', nodes: [1, 6, 11, 16], loadWeight: 1.0 },
      { id: 'walk-right', nodes: [3, 8, 13, 18], loadWeight: 1.0 },
      { id: 'walk-arch', nodes: [6, 7, 8], loadWeight: 0.85 },
    ],
    droughtStartSec: null,
    droughtDurationSec: 0,
    meteorIntervalSec: 0,
    baseDensityDecay: 0.35,
    calciumTrickle: 2.8,
    vitDTrickle: 1.8,
  },
  {
    index: 1,
    title: 'Plyometric Jump',
    environment: 'earth',
    gravityLabel: 'EARTH 1G',
    durationSec: 30,
    paths: [
      { id: 'jump-diag-l', nodes: [0, 6, 12, 18], loadWeight: 1.15 },
      { id: 'jump-diag-r', nodes: [4, 8, 12, 16], loadWeight: 1.15 },
      { id: 'jump-core', nodes: [2, 7, 12, 17], loadWeight: 1.0 },
    ],
    droughtStartSec: 12,
    droughtDurationSec: 12,
    meteorIntervalSec: 0,
    baseDensityDecay: 0.55,
    calciumTrickle: 2.5,
    vitDTrickle: 1.6,
  },
  {
    index: 2,
    title: 'Orbital Microgravity',
    environment: 'space',
    gravityLabel: 'ORBITAL 0G',
    durationSec: 32,
    paths: [
      { id: 'orb-left', nodes: [1, 7, 11, 17], loadWeight: 1.1 },
      { id: 'orb-right', nodes: [3, 7, 13, 17], loadWeight: 1.1 },
      { id: 'orb-brace', nodes: [10, 11, 12, 13, 14], loadWeight: 0.9 },
    ],
    droughtStartSec: null,
    droughtDurationSec: 0,
    meteorIntervalSec: 4.8,
    baseDensityDecay: 1.65,
    calciumTrickle: 1.2,
    vitDTrickle: 0.9,
  },
  {
    index: 3,
    title: 'Deep Space Drought',
    environment: 'space',
    gravityLabel: 'ORBITAL 0G',
    durationSec: 32,
    paths: [
      { id: 'deep-l', nodes: [0, 5, 11, 16], loadWeight: 1.25 },
      { id: 'deep-r', nodes: [4, 9, 13, 18], loadWeight: 1.25 },
      { id: 'deep-cross', nodes: [5, 6, 7, 8, 9], loadWeight: 1.05 },
    ],
    droughtStartSec: 10,
    droughtDurationSec: 14,
    meteorIntervalSec: 3.9,
    baseDensityDecay: 1.9,
    calciumTrickle: 1.0,
    vitDTrickle: 0.8,
  },
  {
    index: 4,
    title: 'Re-Entry Landing',
    environment: 'earth',
    gravityLabel: 'EARTH 1G',
    durationSec: 34,
    paths: [
      { id: 'land-l', nodes: [0, 6, 12, 16], loadWeight: 1.35 },
      { id: 'land-c', nodes: [2, 7, 12, 17], loadWeight: 1.35 },
      { id: 'land-r', nodes: [4, 8, 12, 18], loadWeight: 1.35 },
      { id: 'land-tie', nodes: [6, 7, 8], loadWeight: 1.0 },
    ],
    droughtStartSec: 15,
    droughtDurationSec: 10,
    meteorIntervalSec: 0,
    baseDensityDecay: 0.85,
    calciumTrickle: 2.6,
    vitDTrickle: 1.7,
  },
];
