import { ShieldTier, ToolId } from './types';

export const GRID_COLS = 4;
export const GRID_ROWS = 3;
export const TOTAL_MONTHS = 24;
export const MONTH_DURATION_SEC = 4.5; // 24 months = 108s at 1x, 54s at 2x
export const WIN_INTEGRITY_THRESHOLD = 50;

export const STARTING_RP = 85;
export const MAX_RP = 260;

export const TOOL_COSTS: Record<Exclude<ToolId, 'research'>, number> = {
  vaccinate: 20,
  clinic: 25,
  quarantine: 15,
  antiviral: 22,
};

export const RESEARCH_STEPS: Array<{
  track: 'vaccineEfficacy' | 'clinicSpeed' | 'memoryResilience';
  cost: number;
  label: string;
  banner: string;
}> = [
  { track: 'vaccineEfficacy', cost: 35, label: 'Vax Efficacy I', banner: 'Research: Vaccination Drives now grant +15% coverage!' },
  { track: 'clinicSpeed', cost: 40, label: 'Rapid Clinics I', banner: 'Research: Mobile Clinics last 5.0 months & clear measles faster!' },
  { track: 'memoryResilience', cost: 45, label: 'Vault Shield I', banner: 'Research: Memory B/T-Cell vaults resist 25% more Immune Amnesia!' },
  { track: 'vaccineEfficacy', cost: 55, label: 'Vax Efficacy II', banner: 'Research: Vaccination Drives now grant +18% coverage!' },
  { track: 'clinicSpeed', cost: 60, label: 'Rapid Clinics II', banner: 'Research: Mobile Clinics last 6.5 months with maximum suppression!' },
  { track: 'memoryResilience', cost: 65, label: 'Vault Shield II', banner: 'Research: Memory vaults resist 45% more Amnesia & Antivirals restore +24%!' },
];

export interface SectorTemplate {
  name: string;
  initialCoverage: number;
  initialRisk: number;
}

export const SECTOR_TEMPLATES: SectorTemplate[] = [
  { name: 'Northgate',     initialCoverage: 64, initialRisk: 10 },
  { name: 'Harbor Ward',   initialCoverage: 72, initialRisk: 7 },
  { name: 'Midtown Core',  initialCoverage: 75, initialRisk: 6 },
  { name: 'East Archive',  initialCoverage: 67, initialRisk: 9 },
  { name: 'West Commons',  initialCoverage: 71, initialRisk: 8 },
  { name: 'Civic Hub',     initialCoverage: 65, initialRisk: 10 },
  { name: 'Foundry Row',   initialCoverage: 74, initialRisk: 7 },
  { name: 'Lakeside',      initialCoverage: 69, initialRisk: 9 },
  { name: 'South Pier',    initialCoverage: 63, initialRisk: 11 },
  { name: 'Oakridge',      initialCoverage: 76, initialRisk: 6 },
  { name: 'Central Vault', initialCoverage: 73, initialRisk: 7 },
  { name: 'Bayview',       initialCoverage: 66, initialRisk: 9 },
];

export interface WaveEventDef {
  month: number;
  count: number;
  intensity: number;
  label: string;
}

export const OUTBREAK_WAVES: WaveEventDef[] = [
  { month: 0.25, count: 1, intensity: 36, label: 'Initial Measles Outbreak detected! Raise coverage to 95% to block spread.' },
  { month: 4.5,  count: 2, intensity: 40, label: 'Month 5: Regional Measles Cluster — 70% shields will not stop chain jumps!' },
  { month: 9.5,  count: 2, intensity: 45, label: 'Month 10: Winter Outbreak Surge — protect Memory B/T-Cell vaults!' },
  { month: 14.5, count: 2, intensity: 48, label: 'Year 2 Outbreak Wave — watch Secondary Infection Risk on damaged vaults!' },
  { month: 19.5, count: 3, intensity: 52, label: 'Month 20: Final Measles Surge — hold the Bastion to Month 24!' },
];

export const COLORS = {
  bg: 0x070d19,
  vulnerable: 0xf43f5e,
  vulnerableAmber: 0xf59e0b,
  partial: 0xeab308,
  partialCyan: 0x38bdf8,
  bastion: 0x10b981,
  bastionGlow: 0x2dd4bf,
  quarantine: 0xf97316,
  antiviral: 0xa78bfa,
  corridorSafe: 0x1e3a5f,
  corridorDanger: 0xf43f5e,
  corridorBastion: 0x10b981,
};

export function getShieldTier(coverage: number): ShieldTier {
  if (coverage >= 95) return 'bastion';
  if (coverage >= 70) return 'partial';
  return 'vulnerable';
}

export function getNeighbors(sectorId: number): number[] {
  const col = sectorId % GRID_COLS;
  const row = Math.floor(sectorId / GRID_COLS);
  const res: number[] = [];
  if (col > 0) res.push(sectorId - 1);
  if (col < GRID_COLS - 1) res.push(sectorId + 1);
  if (row > 0) res.push(sectorId - GRID_COLS);
  if (row < GRID_ROWS - 1) res.push(sectorId + GRID_COLS);
  return res;
}
