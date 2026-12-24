import type { ArmorOrder, BondTier, GeometryType } from './types';

interface OrderTemplate {
  name: string;
  armorClass: ArmorOrder['armorClass'];
  geometry: GeometryType;
  bondTier: BondTier;
  baseKeratin: number;
  baseSulfur: number;
  timeBonus: number;
  scoreValue: number;
  isPlate: boolean;
}

const INTRO_ORDERS: OrderTemplate[] = [
  {
    name: 'STRAIGHT EYELASH',
    armorClass: 'eyelash',
    geometry: 'circle',
    bondTier: 1,
    baseKeratin: 5,
    baseSulfur: 2,
    timeBonus: 14,
    scoreValue: 150,
    isPlate: false,
  },
  {
    name: 'WAVY STRAND',
    armorClass: 'hair',
    geometry: 'oval',
    bondTier: 2,
    baseKeratin: 6,
    baseSulfur: 3,
    timeBonus: 15,
    scoreValue: 220,
    isPlate: false,
  },
  {
    name: 'TIGHT CURL HELIX',
    armorClass: 'curl',
    geometry: 'kidney',
    bondTier: 2,
    baseKeratin: 6,
    baseSulfur: 4,
    timeBonus: 16,
    scoreValue: 280,
    isPlate: false,
  },
  {
    name: 'FINGERNAIL PLATE',
    armorClass: 'nail',
    geometry: 'circle',
    bondTier: 3,
    baseKeratin: 7,
    baseSulfur: 5,
    timeBonus: 18,
    scoreValue: 360,
    isPlate: true,
  },
];

const ADVANCED_ORDERS: OrderTemplate[] = [
  {
    name: 'GUARD EYELASH',
    armorClass: 'eyelash',
    geometry: 'circle',
    bondTier: 2,
    baseKeratin: 6,
    baseSulfur: 3,
    timeBonus: 14,
    scoreValue: 260,
    isPlate: false,
  },
  {
    name: 'SILK WAVE BRAID',
    armorClass: 'hair',
    geometry: 'oval',
    bondTier: 1,
    baseKeratin: 7,
    baseSulfur: 3,
    timeBonus: 14,
    scoreValue: 260,
    isPlate: false,
  },
  {
    name: 'SPRING COIL LOCK',
    armorClass: 'curl',
    geometry: 'kidney',
    bondTier: 3,
    baseKeratin: 7,
    baseSulfur: 5,
    timeBonus: 17,
    scoreValue: 380,
    isPlate: false,
  },
  {
    name: 'LAMINATED NAIL',
    armorClass: 'nail',
    geometry: 'oval',
    bondTier: 3,
    baseKeratin: 8,
    baseSulfur: 6,
    timeBonus: 18,
    scoreValue: 420,
    isPlate: true,
  },
  {
    name: 'ARMORED FINGERNAIL',
    armorClass: 'nail',
    geometry: 'circle',
    bondTier: 3,
    baseKeratin: 9,
    baseSulfur: 6,
    timeBonus: 19,
    scoreValue: 480,
    isPlate: true,
  },
  {
    name: 'SPIRAL KERATIN COIL',
    armorClass: 'curl',
    geometry: 'kidney',
    bondTier: 2,
    baseKeratin: 8,
    baseSulfur: 5,
    timeBonus: 16,
    scoreValue: 350,
    isPlate: false,
  },
];

export function createOrderForIndex(orderIndex: number): ArmorOrder {
  let tpl: OrderTemplate;
  if (orderIndex < INTRO_ORDERS.length) {
    tpl = INTRO_ORDERS[orderIndex];
  } else {
    const idx = (orderIndex - INTRO_ORDERS.length) % ADVANCED_ORDERS.length;
    tpl = ADVANCED_ORDERS[idx];
  }

  const tierScale = Math.floor(orderIndex / 5);
  return {
    id: orderIndex + 1,
    name: tpl.name,
    armorClass: tpl.armorClass,
    geometry: tpl.geometry,
    bondTier: tpl.bondTier,
    requiredKeratin: tpl.baseKeratin + Math.min(tierScale, 4),
    requiredSulfur: tpl.baseSulfur + Math.min(tierScale, 3),
    timeBonus: Math.max(11, tpl.timeBonus - Math.floor(tierScale * 0.6)),
    scoreValue: tpl.scoreValue + tierScale * 60,
    isPlate: tpl.isPlate,
  };
}

export function geometryLabel(geo: GeometryType): string {
  switch (geo) {
    case 'circle':
      return 'CIRCLE';
    case 'oval':
      return 'OVAL';
    case 'kidney':
      return 'KIDNEY';
  }
}

export function bondTierLabel(tier: BondTier): string {
  switch (tier) {
    case 1:
      return 'LOW';
    case 2:
      return 'MED';
    case 3:
      return 'HIGH';
  }
}
