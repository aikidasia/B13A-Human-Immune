import type { EfficiencyGrade, ShiftConfig } from './types';

const SHIFT_PRESETS: ShiftConfig[] = [
  {
    shift: 1,
    name: 'RESTING TONE',
    duration: 36,
    baseDemand: 24,
    spikeHeight: 16,
    spikeInterval: 15,
    hazardRate: 0.45,
    pressureSpikeChance: 0.35,
    heatSurgeChance: 0.3,
    sparkChance: 0.35,
  },
  {
    shift: 2,
    name: 'BRISK STRIDE',
    duration: 40,
    baseDemand: 32,
    spikeHeight: 24,
    spikeInterval: 13.5,
    hazardRate: 0.65,
    pressureSpikeChance: 0.35,
    heatSurgeChance: 0.35,
    sparkChance: 0.3,
  },
  {
    shift: 3,
    name: 'SPRINT BURST',
    duration: 44,
    baseDemand: 40,
    spikeHeight: 32,
    spikeInterval: 12,
    hazardRate: 0.85,
    pressureSpikeChance: 0.34,
    heatSurgeChance: 0.33,
    sparkChance: 0.33,
  },
  {
    shift: 4,
    name: 'HEAVY LIFT',
    duration: 46,
    baseDemand: 47,
    spikeHeight: 38,
    spikeInterval: 11,
    hazardRate: 1.05,
    pressureSpikeChance: 0.34,
    heatSurgeChance: 0.33,
    sparkChance: 0.33,
  },
  {
    shift: 5,
    name: 'HIIT OVERLOAD',
    duration: 50,
    baseDemand: 54,
    spikeHeight: 44,
    spikeInterval: 10,
    hazardRate: 1.25,
    pressureSpikeChance: 0.33,
    heatSurgeChance: 0.34,
    sparkChance: 0.33,
  },
];

export function getShiftConfig(shiftNumber: number): ShiftConfig {
  if (shiftNumber <= SHIFT_PRESETS.length) {
    return SHIFT_PRESETS[Math.max(0, shiftNumber - 1)];
  }
  const extra = shiftNumber - SHIFT_PRESETS.length;
  return {
    shift: shiftNumber,
    name: `PEAK SURGE ${shiftNumber}`,
    duration: 52,
    baseDemand: Math.min(82, 54 + extra * 5),
    spikeHeight: Math.min(58, 44 + extra * 3.5),
    spikeInterval: Math.max(7.2, 10 - extra * 0.45),
    hazardRate: Math.min(2.2, 1.25 + extra * 0.18),
    pressureSpikeChance: 0.33,
    heatSurgeChance: 0.34,
    sparkChance: 0.33,
  };
}

export function computeEfficiencyGrade(efficiency: number): EfficiencyGrade {
  if (efficiency >= 92) return 'S';
  if (efficiency >= 80) return 'A';
  if (efficiency >= 66) return 'B';
  if (efficiency >= 50) return 'C';
  return 'D';
}
