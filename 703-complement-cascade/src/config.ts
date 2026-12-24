import { NodeType, PathogenType, WaveDefinition } from './types';

export const GRID_COLS = 11;
export const GRID_ROWS = 7;

export const STARTING_PLASMA = 115;
export const PASSIVE_TRICKLE_PER_SEC = 5.5;
export const STARTING_LIVES = 10;

export const OVERLOAD_MAX_CHARGE = 100;
export const OVERLOAD_PASSIVE_PER_SEC = 3.2;
export const OVERLOAD_POP_CHARGE = 5.5;
export const OVERLOAD_SIPHON_CHARGE = 4.0;

export const BOSS_SIPHON_RANGE_HEX = 2.6;
export const WIRE_MAX_HEX_DIST = 2;

export interface NodeConfig {
  type: NodeType;
  label: string;
  cost: number;
  rangeHex: number;
  cooldown: number;
  color: number;
  hexColor: string;
  texture: string;
}

export const NODE_CONFIGS: Record<NodeType, NodeConfig> = {
  c3b: {
    type: 'c3b',
    label: 'C3b Tag',
    cost: 25,
    rangeHex: 2.35,
    cooldown: 0.95,
    color: 0x4ef2ff,
    hexColor: '#4ef2ff',
    texture: 'node_c3b',
  },
  mac: {
    type: 'mac',
    label: 'MAC Ring',
    cost: 40,
    rangeHex: 2.55,
    cooldown: 0.62,
    color: 0xffbf47,
    hexColor: '#ffbf47',
    texture: 'node_mac',
  },
  snare: {
    type: 'snare',
    label: 'Snare',
    cost: 30,
    rangeHex: 2.15,
    cooldown: 0.45,
    color: 0x42f59b,
    hexColor: '#42f59b',
    texture: 'node_snare',
  },
};

export interface PathogenConfig {
  type: PathogenType;
  label: string;
  isBoss: boolean;
  hp: number;
  speed: number; // waypoints per second
  radiusScale: number; // relative to hexSize
  reward: number;
  score: number;
  tissueDamage: number;
  texture: string;
  displayScale: number;
}

export const PATHOGEN_CONFIGS: Record<PathogenType, PathogenConfig> = {
  coccus: {
    type: 'coccus',
    label: 'Slippery Coccus',
    isBoss: false,
    hp: 42,
    speed: 0.72,
    radiusScale: 0.42,
    reward: 11,
    score: 100,
    tissueDamage: 1,
    texture: 'bacterium_coccus',
    displayScale: 0.23,
  },
  runner: {
    type: 'runner',
    label: 'Flagellated Runner',
    isBoss: false,
    hp: 30,
    speed: 1.32,
    radiusScale: 0.38,
    reward: 13,
    score: 140,
    tissueDamage: 1,
    texture: 'bacterium_runner',
    displayScale: 0.28,
  },
  armored: {
    type: 'armored',
    label: 'Armored Spore',
    isBoss: false,
    hp: 115,
    speed: 0.48,
    radiusScale: 0.50,
    reward: 20,
    score: 220,
    tissueDamage: 2,
    texture: 'bacterium_armored',
    displayScale: 0.28,
  },
  juggernaut: {
    type: 'juggernaut',
    label: 'Capsule Juggernaut',
    isBoss: true,
    hp: 520,
    speed: 0.25,
    radiusScale: 0.78,
    reward: 75,
    score: 1000,
    tissueDamage: 4,
    texture: 'boss_leviathan',
    displayScale: 0.34,
  },
  leviathan: {
    type: 'leviathan',
    label: 'Apex Biofilm Leviathan',
    isBoss: true,
    hp: 960,
    speed: 0.22,
    radiusScale: 0.92,
    reward: 150,
    score: 2500,
    tissueDamage: 6,
    texture: 'boss_leviathan',
    displayScale: 0.42,
  },
};

export const WAVES: WaveDefinition[] = [
  {
    wave: 1,
    name: 'First Contact',
    subtitle: 'Tag slippery cocci with C3b, then pop them with MAC rings',
    spawns: [
      { delay: 1.0, type: 'coccus', lane: 1 },
      { delay: 2.8, type: 'coccus', lane: 1 },
      { delay: 4.5, type: 'coccus', lane: 0 },
      { delay: 6.2, type: 'coccus', lane: 2 },
      { delay: 8.0, type: 'coccus', lane: 1 },
      { delay: 9.4, type: 'coccus', lane: 0 },
      { delay: 10.6, type: 'coccus', lane: 2 },
      { delay: 12.2, type: 'coccus', lane: 1 },
      { delay: 13.4, type: 'coccus', lane: 1 },
    ],
  },
  {
    wave: 2,
    name: 'Rapid Runners',
    subtitle: 'Deploy Adhesive Snares to hold fast flagellated runners',
    spawns: [
      { delay: 0.8, type: 'runner', lane: 0 },
      { delay: 2.0, type: 'coccus', lane: 1 },
      { delay: 3.1, type: 'runner', lane: 2 },
      { delay: 4.4, type: 'coccus', lane: 0 },
      { delay: 5.5, type: 'runner', lane: 1 },
      { delay: 6.6, type: 'runner', lane: 1 },
      { delay: 8.0, type: 'armored', lane: 1 },
      { delay: 9.2, type: 'coccus', lane: 0 },
      { delay: 10.2, type: 'coccus', lane: 2 },
      { delay: 11.4, type: 'runner', lane: 0 },
      { delay: 12.2, type: 'runner', lane: 2 },
      { delay: 13.5, type: 'coccus', lane: 1 },
    ],
  },
  {
    wave: 3,
    name: 'Capsule Juggernaut',
    subtitle: 'Invasive Boss! Flip nearby nodes to siphon C3 plasma from it',
    spawns: [
      { delay: 0.8, type: 'coccus', lane: 0 },
      { delay: 1.5, type: 'coccus', lane: 2 },
      { delay: 2.5, type: 'juggernaut', lane: 1 },
      { delay: 5.0, type: 'runner', lane: 0 },
      { delay: 6.2, type: 'runner', lane: 2 },
      { delay: 8.0, type: 'coccus', lane: 1 },
      { delay: 9.0, type: 'coccus', lane: 0 },
      { delay: 10.0, type: 'coccus', lane: 2 },
      { delay: 12.0, type: 'armored', lane: 0 },
      { delay: 13.4, type: 'runner', lane: 2 },
      { delay: 14.8, type: 'coccus', lane: 1 },
    ],
  },
  {
    wave: 4,
    name: 'Biofilm Surge',
    subtitle: 'Dense clusters incoming — unleash Overload Pulse when charged!',
    spawns: [
      { delay: 0.6, type: 'armored', lane: 0 },
      { delay: 1.2, type: 'coccus', lane: 0 },
      { delay: 1.8, type: 'coccus', lane: 1 },
      { delay: 2.4, type: 'coccus', lane: 2 },
      { delay: 3.2, type: 'runner', lane: 1 },
      { delay: 4.0, type: 'runner', lane: 0 },
      { delay: 4.8, type: 'armored', lane: 2 },
      { delay: 6.0, type: 'coccus', lane: 1 },
      { delay: 6.6, type: 'coccus', lane: 1 },
      { delay: 7.4, type: 'runner', lane: 2 },
      { delay: 8.4, type: 'armored', lane: 1 },
      { delay: 9.6, type: 'runner', lane: 0 },
      { delay: 10.4, type: 'runner', lane: 2 },
      { delay: 11.4, type: 'coccus', lane: 0 },
      { delay: 12.0, type: 'coccus', lane: 1 },
      { delay: 12.6, type: 'coccus', lane: 2 },
      { delay: 14.0, type: 'armored', lane: 0 },
      { delay: 14.8, type: 'armored', lane: 2 },
    ],
  },
  {
    wave: 5,
    name: 'Apex Biofilm Leviathan',
    subtitle: 'Final Boss! Siphon its membrane, wire MAC cascades, and pop it!',
    spawns: [
      { delay: 0.6, type: 'runner', lane: 0 },
      { delay: 1.0, type: 'runner', lane: 2 },
      { delay: 2.2, type: 'leviathan', lane: 1 },
      { delay: 4.2, type: 'armored', lane: 0 },
      { delay: 5.0, type: 'armored', lane: 2 },
      { delay: 6.5, type: 'coccus', lane: 1 },
      { delay: 7.2, type: 'coccus', lane: 0 },
      { delay: 7.9, type: 'coccus', lane: 2 },
      { delay: 9.5, type: 'runner', lane: 0 },
      { delay: 10.1, type: 'runner', lane: 1 },
      { delay: 10.7, type: 'runner', lane: 2 },
      { delay: 12.5, type: 'armored', lane: 1 },
      { delay: 13.8, type: 'coccus', lane: 0 },
      { delay: 14.4, type: 'coccus', lane: 2 },
      { delay: 15.8, type: 'runner', lane: 0 },
      { delay: 16.4, type: 'runner', lane: 2 },
    ],
  },
];
