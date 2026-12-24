export const WORLD_W = 1280;
export const WORLD_H = 720;

// Arena zones
export const BREACH_X = 96;          // Left skin cut breach boundary
export const BLOODSTREAM_X = 1158;   // Right bloodstream channel boundary
export const PLAY_TOP = 64;
export const PLAY_BOTTOM = WORLD_H - 54;

// Player Macrophage tuning
export const PLAYER_SPEED = 325;
export const PLAYER_EXHAUSTED_SPEED = 185;
export const PLAYER_RADIUS = 32;
export const PLAYER_DISPLAY_SIZE = 74;

// Stamina & Phagocytosis
export const MAX_STAMINA = 100;
export const STAMINA_REGEN_PER_SEC = 18;
export const STAMINA_REGEN_TOXIC_DRAIN = 22;
export const ENGULF_STAMINA_COST = 9;
export const EXHAUST_THRESHOLD = 6;
export const EXHAUST_RECOVER = 24;

// Cytokine Distress Flare
export const FLARE_STAMINA_COST = 34;
export const FLARE_COOLDOWN_SEC = 4.2;
export const FLARE_RADIUS = 290;
export const FLARE_SLOW_DURATION = 2.8;
export const FLARE_REINFORCEMENT_COUNT = 3;

// Bloodstream & Fever Surge
export const MAX_HEALTH = 100;
export const BREACH_DAMAGE = 15;
export const FEVER_DURATION_SEC = 7.0;
export const FEVER_REINFORCEMENT_COUNT = 4;

// Tissue Healing / Platelets
export const HEAL_PHASE_DURATION = 3.6;
export const PLATELET_HEAL_HP = 10;
export const PLATELET_STAMINA_RESTORE = 24;

// Color palette (Kurzgesagt flat-vector inspired)
export const PALETTE = {
  bgDeep: 0x080d1a,
  tealGlow: 0x16d3c8,
  cyanBright: 0x38f2e6,
  breachCoral: 0xff7b54,
  breachAmber: 0xffb26b,
  bloodDark: 0x8f1135,
  bloodBright: 0xff3b6b,
  bloodLight: 0xff85a1,
  flareGold: 0xffd166,
  flareOrange: 0xf97316,
  crimson: 0xff2a5f,
  magenta: 0xe11d74,
  toxicPurple: 0x7e22ce,
  toxicLime: 0xa3e635,
  healMint: 0x34d399,
};

export interface WaveConfig {
  wave: number;
  totalSpawns: number;
  spawnInterval: number;
  baseSpeed: number;
  divideTime: number;
  fastChance: number;
  bruteChance: number;
  necroticPockets: number;
}

export function getWaveConfig(wave: number): WaveConfig {
  const w = Math.max(1, wave);
  return {
    wave: w,
    totalSpawns: Math.min(28, 6 + w * 3),
    spawnInterval: Math.max(0.55, 1.55 - w * 0.1),
    baseSpeed: Math.min(138, 64 + w * 8),
    divideTime: Math.max(5.2, 9.6 - w * 0.45),
    fastChance: w >= 2 ? Math.min(0.42, 0.14 + (w - 2) * 0.06) : 0,
    bruteChance: w >= 3 ? Math.min(0.26, 0.08 + (w - 3) * 0.045) : 0,
    necroticPockets: Math.min(5, Math.floor((w + 1) / 2)),
  };
}
