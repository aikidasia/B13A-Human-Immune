import type { ThermalZone, WaveDefinition } from './types';

export const THERMAL = {
  MIN_TEMP: 36.5,
  BASE_TEMP: 37.0,
  OPTIMAL_MIN: 37.8,
  OPTIMAL_PEAK: 39.0,
  HIGH_FEVER: 39.5,
  HYPERTHERMIA: 40.5,
  EMERGENCY_BREAK: 41.35,
  MAX_TEMP: 41.5,
  HEAT_RATE: 1.55,      // °C/sec max climb speed
  COOL_RATE: 1.25,      // °C/sec passive cooling speed
  CRASH_RECOVERY_TEMP: 37.5,
  CRASH_RECOVERY_ENERGY: 24,
  FEVER_BREAK_MIN_TEMP: 38.0,
  FEVER_BREAK_STUN: 2.5,
  FEVER_BREAK_COOLDOWN: 9.0,
} as const;

export const TOTAL_CAMPAIGN_WAVES = 5;

export const WAVE_DEFS: WaveDefinition[] = [
  { wave: 1, coccusCount: 6, bacillusCount: 0, spawnInterval: 1.5, hpScale: 1.0, repRateScale: 0.9 },
  { wave: 2, coccusCount: 7, bacillusCount: 2, spawnInterval: 1.35, hpScale: 1.08, repRateScale: 1.0 },
  { wave: 3, coccusCount: 8, bacillusCount: 4, spawnInterval: 1.2, hpScale: 1.16, repRateScale: 1.08 },
  { wave: 4, coccusCount: 9, bacillusCount: 6, spawnInterval: 1.08, hpScale: 1.24, repRateScale: 1.15 },
  { wave: 5, coccusCount: 11, bacillusCount: 8, spawnInterval: 0.98, hpScale: 1.32, repRateScale: 1.22 },
];

export function getWaveDef(wave: number): WaveDefinition {
  if (wave <= WAVE_DEFS.length) {
    return WAVE_DEFS[wave - 1];
  }
  const extra = wave - WAVE_DEFS.length;
  return {
    wave,
    coccusCount: 11 + extra * 2,
    bacillusCount: 8 + extra * 2,
    spawnInterval: Math.max(0.65, 0.95 - extra * 0.06),
    hpScale: 1.32 + extra * 0.12,
    repRateScale: 1.22 + extra * 0.08,
  };
}

export function getThermalZone(temp: number): ThermalZone {
  if (temp >= THERMAL.HYPERTHERMIA) return 'hyperthermia';
  if (temp >= THERMAL.HIGH_FEVER) return 'high';
  if (temp >= THERMAL.OPTIMAL_MIN) return 'optimal';
  return 'baseline';
}

/**
 * Immune cell speed multiplier:
 * 37.0°C -> 1.0x
 * 39.0°C -> 2.35x (sweet spot!)
 * 40.5°C -> 2.75x (overdrive, but dangerous)
 */
export function getImmuneSpeedMult(temp: number): number {
  const delta = Math.max(0, temp - THERMAL.BASE_TEMP);
  if (delta <= 2.0) {
    return 1.0 + (delta / 2.0) * 1.35;
  }
  return 2.35 + Math.min(1.5, delta - 2.0) * 0.28;
}

/**
 * Bacterial replication speed multiplier:
 * 37.0°C -> 1.0x (fast division)
 * 39.0°C -> 0.28x (heavily suppressed)
 * 40.5°C -> 0.12x (near-halted)
 */
export function getBacteriaRepMult(temp: number): number {
  const delta = Math.max(0, temp - THERMAL.BASE_TEMP);
  return Math.max(0.1, 1.0 - delta * 0.36);
}

/**
 * Net metabolic energy delta per second (positive = regen, negative = drain).
 * <= 37.5°C regenerates calories steadily.
 * 39.0°C burns ~7.2 energy/s.
 * 40.5°C+ burns ~16+ energy/s.
 */
export function getMetabolicDelta(temp: number): number {
  if (temp <= 37.4) {
    return 9.5 + (37.4 - temp) * 4.0;
  }
  const above = temp - 37.4;
  return -(above * 3.1 + above * above * 1.15);
}

/**
 * Hydration/Tissue drain per second from heat stress.
 * Safe below 39.5°C (gentle recovery below 37.6°C).
 * High fever (39.5–40.5°C) causes mild dehydration.
 * Hyperthermia (>40.5°C) causes severe tissue damage!
 */
export function getHydrationDelta(temp: number): number {
  if (temp <= 37.6) {
    return 1.6;
  }
  if (temp < THERMAL.HIGH_FEVER) {
    return 0;
  }
  if (temp < THERMAL.HYPERTHERMIA) {
    return -((temp - THERMAL.HIGH_FEVER) * 1.9);
  }
  const over = temp - THERMAL.HYPERTHERMIA;
  return -(2.2 + over * 10.5);
}

export function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}
