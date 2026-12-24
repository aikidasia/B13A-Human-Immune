import {
  AromaId,
  AromaMeta,
  FlaskId,
  FlaskMeta,
  FlavorOrder,
  GearId,
  GearMeta,
  PerceptionResult,
  TasteKey,
  TasteMeta,
  TasteProfile,
} from '../types';

export const TASTES: TasteMeta[] = [
  { key: 'sweet', label: 'Sweet', color: '#FF6B9D', hex: 0xff6b9d, chemHint: 'Sugars' },
  { key: 'salty', label: 'Salty', color: '#38BDF8', hex: 0x38bdf8, chemHint: 'Sodium' },
  { key: 'sour', label: 'Sour', color: '#A3E635', hex: 0xa3e635, chemHint: 'Acids' },
  { key: 'bitter', label: 'Bitter', color: '#A855F7', hex: 0xa855f7, chemHint: 'Alkaloids' },
  { key: 'umami', label: 'Umami', color: '#F59E0B', hex: 0xf59e0b, chemHint: 'Glutamate' },
];

export const AROMAS: AromaMeta[] = [
  {
    id: 'ester_berry',
    name: 'Ester-Berry',
    shortName: 'Berry',
    color: '#FF4D6D',
    hex: 0xff4d6d,
    shape: 'pentagon',
    note: 'Juicy strawberry & red fruit',
  },
  {
    id: 'cinnamaldehyde',
    name: 'Cinnamaldehyde',
    shortName: 'Cinnamon',
    color: '#EA580C',
    hex: 0xea580c,
    shape: 'hexagon',
    note: 'Warm spice & cinnamon bark',
  },
  {
    id: 'vanillin',
    name: 'Vanillin',
    shortName: 'Vanilla',
    color: '#FACC15',
    hex: 0xfacc15,
    shape: 'diamond',
    note: 'Creamy vanilla bean',
  },
  {
    id: 'pyrazine',
    name: 'Pyrazine',
    shortName: 'Roast',
    color: '#8B5CF6',
    hex: 0x8b5cf6,
    shape: 'octagon',
    note: 'Roasted cocoa & espresso',
  },
  {
    id: 'citral',
    name: 'Citral',
    shortName: 'Citrus',
    color: '#84CC16',
    hex: 0x84cc16,
    shape: 'triangle',
    note: 'Zesty lemon & orchard peel',
  },
  {
    id: 'menthol',
    name: 'Menthol',
    shortName: 'Mint',
    color: '#2DD4BF',
    hex: 0x2dd4bf,
    shape: 'star',
    note: 'Cool peppermint breeze',
  },
  {
    id: 'truffle',
    name: 'Sulfur-Truffle',
    shortName: 'Truffle',
    color: '#D97706',
    hex: 0xd97706,
    shape: 'shield',
    note: 'Earthy truffle & garlic',
  },
  {
    id: 'lactone',
    name: 'Lactone-Peach',
    shortName: 'Peach',
    color: '#FB7185',
    hex: 0xfb7185,
    shape: 'ring',
    note: 'Velvety peach & cream',
  },
];

export const AROMA_BY_ID: Record<AromaId, AromaMeta> = Object.fromEntries(
  AROMAS.map((a) => [a.id, a])
) as Record<AromaId, AromaMeta>;

export const FLASKS: FlaskMeta[] = [
  {
    id: 'beaker',
    name: 'Classic Beaker',
    frameIndex: 0,
    cost: 0,
    perk: 'Reliable starter glass vessel.',
    rpBonus: 1.0,
    toleranceBonus: 0,
  },
  {
    id: 'erlenmeyer',
    name: 'Erlenmeyer Flask',
    frameIndex: 1,
    cost: 120,
    perk: 'Conical neck concentrates aroma: +15% Research Points.',
    rpBonus: 1.15,
    toleranceBonus: 2,
  },
  {
    id: 'condenser',
    name: 'Spiral Condenser',
    frameIndex: 2,
    cost: 240,
    perk: 'Coiled vapor path: +8% Taste Match grace & +20% RP.',
    rpBonus: 1.2,
    toleranceBonus: 8,
  },
  {
    id: 'decanter',
    name: 'Crystal Decanter',
    frameIndex: 3,
    cost: 380,
    perk: 'Master alchemy vessel: +30% RP & Prismatic sparkles!',
    rpBonus: 1.3,
    toleranceBonus: 10,
  },
];

export const GEAR_ITEMS: GearMeta[] = [
  {
    id: 'pipette',
    name: 'Golden Pipette',
    frameIndex: 0,
    cost: 100,
    perk: 'Precision drops: +6% flavor match bonus & golden sparks.',
  },
  {
    id: 'stirrer',
    name: 'Plasma Stirrer',
    frameIndex: 1,
    cost: 170,
    perk: 'Adds a glowing cyan vortex & +15% RP per order.',
  },
  {
    id: 'cryo',
    name: 'Cryo Infuser',
    frameIndex: 2,
    cost: 250,
    perk: 'Instant cool-mint airway clearing & +10% aroma potency.',
  },
  {
    id: 'prism',
    name: 'Aroma Prism',
    frameIndex: 3,
    cost: 340,
    perk: 'Reveals exact slider target ticks & +20% RP!',
  },
];

export const FLAVOR_ORDERS: FlavorOrder[] = [
  {
    id: 'phantom_strawberry',
    name: 'Phantom Strawberry',
    clue: 'High sweetness + gentle tang + juicy berry ester. Zero real fruit needed!',
    targetTastes: { sweet: 75, salty: 5, sour: 35, bitter: 5, umami: 5 },
    targetAromas: ['ester_berry'],
    stuffyChallenge: false,
    rewardRp: 120,
    scienceFact:
      'Without berry esters drifting up your retronasal airway, a strawberry tastes mostly like plain sweet-and-sour water!',
  },
  {
    id: 'spiced_cider',
    name: 'Spiced Orchard Cider',
    clue: 'Warm sweet-tart apple balance lifted by cinnamon bark and bright citrus peel.',
    targetTastes: { sweet: 65, salty: 5, sour: 45, bitter: 10, umami: 5 },
    targetAromas: ['cinnamaldehyde', 'citral'],
    stuffyChallenge: false,
    rewardRp: 140,
    scienceFact:
      'Cinnamaldehyde triggers both olfactory receptors and mild trigeminal warmth—making spiced cider feel cozy even at room temperature.',
  },
  {
    id: 'midnight_chocolate',
    name: 'Midnight Dark Chocolate',
    clue: 'Stuffy Nose Alert! Rich bitter-sweet base + roasted pyrazine & vanilla. Clear the airway to taste the magic!',
    targetTastes: { sweet: 45, salty: 10, sour: 5, bitter: 70, umami: 10 },
    targetAromas: ['pyrazine', 'vanillin'],
    stuffyChallenge: true,
    rewardRp: 170,
    scienceFact:
      'Pinch your nose while chewing dark chocolate and it tastes flat and bitter—release your nose and roasted cocoa floods in instantly!',
  },
  {
    id: 'umami_truffle',
    name: 'Umami Truffle Broth',
    clue: 'Deep savory umami + sea saltiness elevated by earthy forest truffle volatiles.',
    targetTastes: { sweet: 5, salty: 55, sour: 5, bitter: 10, umami: 85 },
    targetAromas: ['truffle'],
    stuffyChallenge: false,
    rewardRp: 160,
    scienceFact:
      'Umami receptors detect glutamate on your tongue, while volatile sulfur compounds supply the unmistakable aroma of black truffles.',
  },
  {
    id: 'peppermint_frost',
    name: 'Peppermint Cream Pop',
    clue: 'Sweet creamy base with cooling menthol and silky vanilla bean aroma.',
    targetTastes: { sweet: 75, salty: 5, sour: 10, bitter: 5, umami: 5 },
    targetAromas: ['menthol', 'vanillin'],
    stuffyChallenge: false,
    rewardRp: 175,
    scienceFact:
      'Menthol tricks cold-sensing TRPM8 receptors in your mouth and nose into firing—creating a frosty illusion with zero ice!',
  },
  {
    id: 'garlic_pretzel',
    name: 'Roasted Garlic Pretzel',
    clue: 'Stuffy Nose Alert! Salty-savory crust with toasty pyrazine & garlicky truffle notes.',
    targetTastes: { sweet: 10, salty: 75, sour: 5, bitter: 15, umami: 60 },
    targetAromas: ['pyrazine', 'truffle'],
    stuffyChallenge: true,
    rewardRp: 195,
    scienceFact:
      'The Maillard browning reaction creates hundreds of pyrazine aroma molecules that give toasted bread and pretzels their irresistible smell.',
  },
  {
    id: 'peach_cream_soda',
    name: 'Velvet Peach Berry Fizz',
    clue: 'Bright sweet-tangy soda layered with velvety peach lactone, berry ester, and vanilla.',
    targetTastes: { sweet: 80, salty: 5, sour: 30, bitter: 5, umami: 5 },
    targetAromas: ['lactone', 'ester_berry', 'vanillin'],
    stuffyChallenge: false,
    rewardRp: 220,
    scienceFact:
      'Lactones give peaches and coconut their creamy mouthfeel illusion—even in clear sparkling water!',
  },
  {
    id: 'espresso_tart',
    name: 'Grand Espresso Citrus Tart',
    clue: 'Stuffy Nose Finale! Bold bitter-sweet espresso balance with roast, cinnamon, and lemon zest.',
    targetTastes: { sweet: 55, salty: 15, sour: 25, bitter: 65, umami: 10 },
    targetAromas: ['pyrazine', 'cinnamaldehyde', 'citral'],
    stuffyChallenge: true,
    rewardRp: 260,
    scienceFact:
      'Your brain fuses 5 tongue tastes with ~400 types of olfactory receptors to construct thousands of vivid flavor illusions!',
  },
];

export function emptyTastes(): TasteProfile {
  return { sweet: 0, salty: 0, sour: 0, bitter: 0, umami: 0 };
}

export function blendLiquidColor(tastes: TasteProfile, aromas: AromaId[]): number {
  let r = 215;
  let g = 240;
  let b = 236;
  let totalWeight = 22;

  for (const t of TASTES) {
    const w = tastes[t.key];
    if (w > 0) {
      const tr = (t.hex >> 16) & 0xff;
      const tg = (t.hex >> 8) & 0xff;
      const tb = t.hex & 0xff;
      r += tr * w * 0.9;
      g += tg * w * 0.9;
      b += tb * w * 0.9;
      totalWeight += w * 0.9;
    }
  }

  for (const id of aromas) {
    const meta = AROMA_BY_ID[id];
    const w = 68;
    const ar = (meta.hex >> 16) & 0xff;
    const ag = (meta.hex >> 8) & 0xff;
    const ab = meta.hex & 0xff;
    r += ar * w;
    g += ag * w;
    b += ab * w;
    totalWeight += w;
  }

  const fr = Math.min(255, Math.round(r / totalWeight));
  const fg = Math.min(255, Math.round(g / totalWeight));
  const fb = Math.min(255, Math.round(b / totalWeight));
  return (fr << 16) | (fg << 8) | fb;
}

export function describeTongue(tastes: TasteProfile): string {
  const active = TASTES.map((t) => ({ label: t.label, val: tastes[t.key] }))
    .filter((x) => x.val >= 15)
    .sort((a, b) => b.val - a.val);

  if (active.length === 0) return 'Plain Neutral Water';
  if (active.length === 1) {
    const intensity = active[0].val >= 65 ? 'Strong ' : active[0].val >= 35 ? '' : 'Mild ';
    return `${intensity}${active[0].label} Solution`;
  }
  const topTwo = active.slice(0, 2).map((x) => x.label);
  if (active.length >= 3 && active[2].val >= 30) {
    return `${topTwo[0]}, ${topTwo[1]} & ${active[2].label}`;
  }
  return `${topTwo[0]} & ${topTwo[1]} Mix`;
}

function synthesizeSandboxFlavor(tastes: TasteProfile, aromas: AromaId[]): string {
  if (aromas.length === 0) return describeTongue(tastes);

  const has = (id: AromaId) => aromas.includes(id);
  const sweet = tastes.sweet >= 40;
  const sour = tastes.sour >= 25;
  const bitter = tastes.bitter >= 40;
  const salty = tastes.salty >= 35;
  const umami = tastes.umami >= 40;

  if (has('ester_berry') && sweet && sour && aromas.length === 1) return 'Phantom Strawberry!';
  if (has('cinnamaldehyde') && has('citral') && sweet && sour) return 'Spiced Orchard Cider!';
  if (has('pyrazine') && has('vanillin') && bitter) return 'Midnight Dark Chocolate!';
  if (has('truffle') && umami && salty && aromas.length === 1) return 'Umami Truffle Broth!';
  if (has('menthol') && has('vanillin') && sweet) return 'Peppermint Cream Pop!';
  if (has('pyrazine') && has('truffle') && salty) return 'Roasted Garlic Pretzel!';
  if (has('lactone') && has('ester_berry') && has('vanillin') && sweet)
    return 'Velvet Peach Berry Fizz!';
  if (has('pyrazine') && has('cinnamaldehyde') && has('citral') && bitter)
    return 'Espresso Citrus Tart!';

  // Dynamic playful combo names for any experimental blend!
  const aromaWords = aromas.map((id) => AROMA_BY_ID[id].shortName).join('-');
  if (sweet && sour) return `Tangy ${aromaWords} Candy`;
  if (sweet && bitter) return `Velvet ${aromaWords} Mocha`;
  if (sweet) return `Sweet ${aromaWords} Nectar`;
  if (salty && umami) return `Savory ${aromaWords} Broth`;
  if (sour) return `Zesty ${aromaWords} Tonic`;
  if (bitter) return `Bold ${aromaWords} Elixir`;
  if (salty) return `Salted ${aromaWords} Brine`;
  if (umami) return `Rich ${aromaWords} Essence`;
  return `Pure ${aromaWords} Mist`;
}

export function evaluateMix(
  tastes: TasteProfile,
  aromas: AromaId[],
  order: FlavorOrder | null,
  stuffyNose: boolean,
  equippedFlask: FlaskId,
  equippedGear: GearId[]
): PerceptionResult {
  const tongueText = describeTongue(tastes);
  const liquidColorHex = blendLiquidColor(tastes, aromas);
  const isCollapsed = stuffyNose && aromas.length > 0;

  const flaskMeta = FLASKS.find((f) => f.id === equippedFlask) ?? FLASKS[0];
  const hasPipette = equippedGear.includes('pipette');
  const hasCryo = equippedGear.includes('cryo');

  let tasteAccuracy = 0;
  let aromaAccuracy = 0;
  let matchPercent = 0;

  if (order) {
    // Taste accuracy across all 5 sliders (weighted so primary target tastes matter most)
    let weightedError = 0;
    let totalWeight = 0;
    for (const t of TASTES) {
      const target = order.targetTastes[t.key];
      const current = tastes[t.key];
      const w = target >= 25 ? 2.0 : 0.85;
      const diff = Math.abs(current - target);
      const grace = 6 + flaskMeta.toleranceBonus * 0.5 + (hasPipette ? 3 : 0);
      const effectiveDiff = Math.max(0, diff - grace);
      weightedError += (effectiveDiff / 75) * w;
      totalWeight += w;
    }
    tasteAccuracy = Math.max(0, Math.min(100, Math.round((1 - weightedError / totalWeight) * 100)));

    // Aroma accuracy (exact matches minus extra wrong molecules)
    const targetSet = new Set(order.targetAromas);
    let hits = 0;
    let extras = 0;
    for (const a of aromas) {
      if (targetSet.has(a)) hits++;
      else extras++;
    }
    const baseAroma = (hits / Math.max(1, order.targetAromas.length)) * 100 - extras * 26;
    aromaAccuracy = Math.max(0, Math.min(100, Math.round(baseAroma)));

    if (stuffyNose) {
      // Retronasal smell blocked! Perception collapses to only ~25% of full flavor!
      matchPercent = Math.round(tasteAccuracy * 0.28);
    } else {
      const rawMatch = tasteAccuracy * 0.38 + aromaAccuracy * 0.62;
      const gearBonus = (hasPipette ? 4 : 0) + (hasCryo && aromas.length > 0 ? 3 : 0);
      matchPercent = Math.max(0, Math.min(100, Math.round(rawMatch + gearBonus)));
    }
  }

  let brainText: string;
  if (stuffyNose) {
    brainText =
      aromas.length > 0
        ? `${tongueText} (Aromas Blocked!)`
        : `${tongueText} (Nose Blocked)`;
  } else if (order && matchPercent >= 88) {
    brainText = `${order.name}! ✨`;
  } else {
    brainText = synthesizeSandboxFlavor(tastes, aromas);
  }

  const starsEarned = matchPercent >= 94 ? 3 : matchPercent >= 85 ? 2 : matchPercent >= 75 ? 1 : 0;

  return {
    tongueText,
    brainText,
    matchPercent,
    tasteAccuracy,
    aromaAccuracy,
    isCollapsed,
    liquidColorHex,
    starsEarned,
  };
}
