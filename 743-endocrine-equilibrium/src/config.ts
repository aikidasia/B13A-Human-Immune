import { EventType, LoopDefinition } from './types';

export const PALETTE = {
  creamBg: 0xfaf6ee,
  cardFill: 0xfffcf7,
  cardBorder: 0xd5cfc4,
  ink: 0x2c3847,
  inkHex: '#2c3847',
  inkSoftHex: '#5c6b7d',
  safeMint: 0x62ccaa,
  safeMintLight: 0xdbf4ea,
  cautionAmber: 0xf4c47a,
  cautionAmberLight: 0xfef2dc,
  dangerCoral: 0xe97b72,
  dangerCoralLight: 0xfce1de,
  vesselBg: 0xeee8df,
  vesselStroke: 0xc8bfb2,
  clampBrass: 0xd9a85b,
  clampActive: 0xe6846e,
  rhythmLavender: 0x9b8be0,
  rhythmMint: 0x5cc9a5,
  adrenalineRed: 0xe85f5c,
};

export const SAFE_MIN = 35;
export const SAFE_MAX = 65;
export const DANGER_MIN = 20;
export const DANGER_MAX = 80;

export const LOOP_DEFS: LoopDefinition[] = [
  {
    id: 'glucose',
    index: 0,
    title: 'Blood Glucose',
    unit: 'mg/dL',
    minDisplay: 40,
    maxDisplay: 180,
    glandTexture: 'gland_pancreas',
    accentHex: 0xef9f6b,
    accentCss: '#ef9f6b',
    softBgHex: 0xfff5ec,
    downHormone: {
      name: 'Insulin',
      shortName: 'INSULIN',
      colorHex: 0x5bc5be,
      keyHint: 'Q',
    },
    upHormone: {
      name: 'Glucagon',
      shortName: 'GLUCAGON',
      colorHex: 0xf2a063,
      keyHint: 'A',
    },
    clampKeyHint: '1',
  },
  {
    id: 'calcium',
    index: 1,
    title: 'Blood Calcium',
    unit: 'mg/dL',
    minDisplay: 7.0,
    maxDisplay: 12.0,
    glandTexture: 'gland_parathyroid',
    accentHex: 0x9b8be0,
    accentCss: '#9b8be0',
    softBgHex: 0xf6f3fe,
    downHormone: {
      name: 'Calcitonin',
      shortName: 'CALCITONIN',
      colorHex: 0x9f8be3,
      keyHint: 'W',
    },
    upHormone: {
      name: 'Parathyroid PTH',
      shortName: 'PTH',
      colorHex: 0x6b9ce8,
      keyHint: 'S',
    },
    clampKeyHint: '2',
  },
  {
    id: 'metabolism',
    index: 2,
    title: 'Metabolic Rate',
    unit: '% BMR',
    minDisplay: 60,
    maxDisplay: 140,
    glandTexture: 'gland_thyroid',
    accentHex: 0x5cc7a3,
    accentCss: '#5cc7a3',
    softBgHex: 0xf1fbf6,
    downHormone: {
      name: 'Inhibit / Rest',
      shortName: 'REST',
      colorHex: 0x61ba9e,
      keyHint: 'E',
    },
    upHormone: {
      name: 'Thyroid T3/T4',
      shortName: 'T3 / T4',
      colorHex: 0xeb7f7f,
      keyHint: 'D',
    },
    clampKeyHint: '3',
  },
];

export interface EventMeta {
  type: EventType;
  title: string;
  subtitle: string;
  duration: number;
  accentHex: number;
  accentCss: string;
}

export const EVENT_META: Record<EventType, EventMeta> = {
  post_feast: {
    type: 'post_feast',
    title: 'POST-FEAST SUGAR SURGE',
    subtitle: 'Glucose rising fast — send Insulin & watch Metabolic domino!',
    duration: 7.5,
    accentHex: 0xef9f6b,
    accentCss: '#e0844a',
  },
  marathon_drain: {
    type: 'marathon_drain',
    title: 'MARATHON DRAIN',
    subtitle: 'Glucose dropping & Metabolism climbing — Glucagon + Rest!',
    duration: 8.0,
    accentHex: 0x639ce6,
    accentCss: '#4a83cf',
  },
  calcium_dip: {
    type: 'calcium_dip',
    title: 'CALCIUM DIP',
    subtitle: 'Blood Calcium falling — pulse PTH & clamp to prevent overshoot!',
    duration: 7.0,
    accentHex: 0x9b8be0,
    accentCss: '#7c6ac7',
  },
  adrenaline_spike: {
    type: 'adrenaline_spike',
    title: 'ADRENALINE STRESS SPIKE!',
    subtitle: 'Surge now — prepare for sudden Energy Crash! Clamp & Sync!',
    duration: 9.0,
    accentHex: 0xe86560,
    accentCss: '#d44b46',
  },
};

export const SIM_CONFIG = {
  shiftDurationSeconds: 28,
  pulseCooldownSeconds: 0.28,
  capsuleTravelSpeed: 1.08, // ~0.92s travel time for crisp slow-mail feel
  capsuleDirectImpact: 7.5,
  capsuleVelocityImpulse: 10.5,
  clampSlowFactor: 0.36, // slows capsules to 36% speed when pinched
  clampVelocityDamp: 4.8,
  clampDrainRate: 0.28, // ~3.5s full clamp duration
  clampRechargeRate: 0.24,
  clampLockoutSeconds: 2.0,
  baseBeatPeriod: 1.48,
  adrenalineBeatPeriod: 1.08,
  rhythmPerfectWindow: 0.14,
  rhythmGoodWindow: 0.24,
  stabilityRecoveryRate: 2.4,
  stabilityCautionDrain: 1.6,
  stabilityDangerDrain: 7.2,
  naturalDamping: 1.35,
};
