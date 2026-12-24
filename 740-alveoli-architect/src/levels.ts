import type { LevelConfig, ToolId, UpgradeId } from './types';

export const GRID_COLS = 11;
export const GRID_ROWS = 9;
export const ROOT_GX = 5;
export const ROOT_GY = 4;

export const TOOL_COSTS: Record<ToolId, number> = {
  bronchiole: 10,
  alveoli: 25,
  strut: 30,
  prune: 0,
};

export const UPGRADE_META: Record<
  UpgradeId,
  { name: string; baseCost: number; costStep: number; maxLevel: number; desc: string }
> = {
  elastic: {
    name: 'Elastic Tissue',
    baseCost: 60,
    costStep: 50,
    maxLevel: 3,
    desc: '+22% Alveoli surface yield & pulse amplitude',
  },
  enzyme: {
    name: 'Enzyme Boost',
    baseCost: 75,
    costStep: 55,
    maxLevel: 3,
    desc: '+30% O2/CO2 exchange rate & ATP generation',
  },
  scaffolding: {
    name: 'Scaffolding',
    baseCost: 80,
    costStep: 60,
    maxLevel: 3,
    desc: 'Resists bubble fractures & auto-repairs walls',
  },
};

export const LEVELS: LevelConfig[] = [
  {
    id: 0,
    name: 'Zone 1: Sea Level',
    shortName: '1. Sea Level',
    subtitle: 'Baseline 21% ambient O2 • Full thoracic volume',
    ambientO2: 1.0,
    metabolicDemand: 145,
    targetO2: 85,
    sustainSeconds: 5.0,
    startingAtp: 150,
    baseInset: 0,
    pressurePulse: false,
    pressureInterval: 0,
    bubbleSpawnInterval: 0,
    maxBubbles: 0,
  },
  {
    id: 1,
    name: 'Zone 2: High-Altitude Peak',
    shortName: '2. High-Altitude',
    subtitle: 'Thin 8,000m air (58% O2) • Optimize fractal SA:V ratio',
    ambientO2: 0.58,
    metabolicDemand: 170,
    targetO2: 90,
    sustainSeconds: 6.0,
    startingAtp: 190,
    baseInset: 0,
    pressurePulse: false,
    pressureInterval: 0,
    bubbleSpawnInterval: 0,
    maxBubbles: 0,
  },
  {
    id: 2,
    name: 'Zone 3: Deep-Sea Dive',
    shortName: '3. Deep-Sea Dive',
    subtitle: 'Hydrostatic compression & erratic Nitrogen Bubbles',
    ambientO2: 0.8,
    metabolicDemand: 155,
    targetO2: 92,
    sustainSeconds: 7.5,
    startingAtp: 240,
    baseInset: 1,
    pressurePulse: true,
    pressureInterval: 11.0,
    bubbleSpawnInterval: 4.8,
    maxBubbles: 3,
  },
];
