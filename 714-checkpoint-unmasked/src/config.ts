export const PALETTE = {
  navyDeep: 0x0a1128,
  navyMid: 0x0f172a,
  coral: 0xff5e5b,
  coralSoft: 0xff7a70,
  crimson: 0xdc2626,
  amber: 0xfbbf24,
  mint: 0x2ceaa3,
  cyan: 0x38bdf8,
  silenced: 0x64748b,
  white: 0xf8fafc,
} as const;

export interface WaveConfig {
  day: number;
  durationSec: number;
  spawnIntervalSec: number;
  waveBurstCount: number;
  maxFlags: number;
  maskDelaySec: number;
  lullRadiusMul: number;
  angioRatePerMasked: number;
}

export const WAVE_CONFIGS: WaveConfig[] = [
  {
    day: 1,
    durationSec: 20,
    spawnIntervalSec: 4.4,
    waveBurstCount: 2,
    maxFlags: 1,
    maskDelaySec: 1.4,
    lullRadiusMul: 2.3,
    angioRatePerMasked: 1.55,
  },
  {
    day: 2,
    durationSec: 21,
    spawnIntervalSec: 3.9,
    waveBurstCount: 2,
    maxFlags: 2,
    maskDelaySec: 1.15,
    lullRadiusMul: 2.45,
    angioRatePerMasked: 1.75,
  },
  {
    day: 3,
    durationSec: 22,
    spawnIntervalSec: 3.4,
    waveBurstCount: 3,
    maxFlags: 2,
    maskDelaySec: 0.95,
    lullRadiusMul: 2.6,
    angioRatePerMasked: 1.95,
  },
  {
    day: 4,
    durationSec: 23,
    spawnIntervalSec: 3.1,
    waveBurstCount: 3,
    maxFlags: 3,
    maskDelaySec: 0.85,
    lullRadiusMul: 2.75,
    angioRatePerMasked: 2.15,
  },
  {
    day: 5,
    durationSec: 24,
    spawnIntervalSec: 2.8,
    waveBurstCount: 4,
    maxFlags: 3,
    maskDelaySec: 0.75,
    lullRadiusMul: 2.85,
    angioRatePerMasked: 2.35,
  },
];

export const GAME_RULES = {
  maxDays: WAVE_CONFIGS.length,
  scrambleDurationSec: 18,
  hitstopSec: 0.048,
  stabilityDrainPerMaskedPerSec: 1.45,
  stabilityDrainPerUnmaskedPerSec: 0.35,
  stabilityRecoveryOnPurge: 2.5,
  angioDecayWhenClearPerSec: 2.8,
  angioReliefOnPurge: 2.2,
  tCellCount: 7,
  nkCellCount: 3,
};

/**
 * Generates an organic hex-staggered matrix of 18 normalized cell coordinates
 * within [-0.82, 0.82] x [-0.68, 0.72] so cells stay nicely clear of HUD & borders.
 */
export function buildCellMatrixCoords(): Array<{ normX: number; normY: number }> {
  const coords: Array<{ normX: number; normY: number }> = [];
  const rows = [
    { count: 5, y: -0.58 },
    { count: 6, y: -0.18 },
    { count: 6, y: 0.24 },
    { count: 5, y: 0.64 },
  ];

  // Use 18 well-spaced cells (4, 5, 5, 4) for generous tap targets on phone & desktop
  const layout = [
    { count: 4, y: -0.54 },
    { count: 5, y: -0.16 },
    { count: 5, y: 0.22 },
    { count: 4, y: 0.60 },
  ];
  void rows;

  for (let r = 0; r < layout.length; r++) {
    const row = layout[r];
    const span = row.count === 5 ? 0.76 : 0.60;
    for (let c = 0; c < row.count; c++) {
      const t = row.count > 1 ? c / (row.count - 1) : 0.5;
      const nx = -span + t * span * 2;
      const jitterX = Math.sin(r * 7 + c * 13) * 0.025;
      const jitterY = Math.cos(r * 11 + c * 5) * 0.025;
      coords.push({ normX: nx + jitterX, normY: row.y + jitterY });
    }
  }
  return coords;
}
