import { SaveData, ToolConfig, ToolId } from './types';

export const TOOL_ORDER: ToolId[] = ['excision', 'plasma', 'ligase'];

export const TOOLS: Record<ToolId, ToolConfig> = {
  excision: {
    id: 'excision',
    name: 'EXCISION',
    keyLabel: '1',
    spriteKey: 'bot_excision',
    color: 0x38e2ff,
    hexColor: '#38e2ff',
    dimerDuration: 1.35,
    breakDuration: 2.35,
    heatCost: 6,
    healBonus: 4,
  },
  plasma: {
    id: 'plasma',
    name: 'PLASMA 2x',
    keyLabel: '2',
    spriteKey: 'bot_plasma',
    color: 0xff3db8,
    hexColor: '#ff3db8',
    dimerDuration: 0.62, // Twice as fast on stubborn thymine dimers
    breakDuration: 0,    // Cannot weld double-strand breaks
    heatCost: 16,
    healBonus: 5,
  },
  ligase: {
    id: 'ligase',
    name: 'LIGASE',
    keyLabel: '3',
    spriteKey: 'bot_ligase',
    color: 0x2eff9c,
    hexColor: '#2eff9c',
    dimerDuration: 1.95,
    breakDuration: 0.85, // Rapidly seals double-strand breaks
    heatCost: 9,
    healBonus: 7,
  },
};

export const GAME_CONFIG = {
  initialIntegrity: 100,
  cycleDurationBase: 42,
  baseScrollSpeed: 108,        // px/sec on reference 1280px width
  maxScrollSpeed: 215,
  dimerMutationPenalty: 13,
  breakMutationPenalty: 21,
  dimerScore: 120,
  breakScore: 180,
  flareBlockScore: 150,
  coolantBonusScore: 100,
  cycleBonusScore: 300,
  heatPassiveCoolRate: 4.5,    // per second when not overheated
  ventTapCoolAmount: 24,       // heat bled per tap
  overheatThreshold: 76,
  overheatRecoverThreshold: 38,
  alarmDuration: 4.5,
  flareWarningDuration: 2.2,
  shieldDuration: 2.6,
};

export const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  highScore: 0,
  bestCycle: 1,
  totalRepairs: 0,
};
