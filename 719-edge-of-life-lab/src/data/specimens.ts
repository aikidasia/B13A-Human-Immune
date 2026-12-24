import {
  DiagnosticTestDef,
  PipetteUpgradeDef,
  SpecimenDef,
  TraitId,
  TrayDef,
  TrayId,
} from '../types';

export const DIAGNOSTIC_TESTS: DiagnosticTestDef[] = [
  {
    id: 'metabolism',
    name: 'Metabolism Test',
    shortName: 'Metabolism',
    subtitle: 'Checks for ATP energy',
    keyHint: '1',
    colorHex: '#e69d2c',
    colorNum: 0xe69d2c,
    symbol: 'ATP',
  },
  {
    id: 'ribosomes',
    name: 'Ribosome Stain',
    shortName: 'Ribosomes',
    subtitle: 'Protein-making factories',
    keyHint: '2',
    colorHex: '#2aa376',
    colorNum: 0x2aa376,
    symbol: 'RIB',
  },
  {
    id: 'shell',
    name: 'DNA/RNA Shell Scan',
    shortName: 'Shell & Genes',
    subtitle: 'Capsid & genetic core',
    keyHint: '3',
    colorHex: '#7c5cbf',
    colorNum: 0x7c5cbf,
    symbol: 'DNA',
  },
  {
    id: 'host',
    name: 'Host Assay',
    shortName: 'Host Assay',
    subtitle: 'Alone vs. host-bound',
    keyHint: '4',
    colorHex: '#e56b6f',
    colorNum: 0xe56b6f,
    symbol: 'HST',
  },
];

export const SPECTRUM_TRAYS: TrayDef[] = [
  {
    id: 'chemistry',
    title: 'Pure Chemistry / Viroid',
    shortDesc: 'No capsid shell · bare RNA or protein',
    colorHex: '#e56b6f',
    colorNum: 0xe56b6f,
    keyHint: 'Q',
  },
  {
    id: 'virus',
    title: 'Classic Virus / Virophage',
    shortDesc: 'Compact capsid · no ribosomes · host-bound',
    colorHex: '#4b86d4',
    colorNum: 0x4b86d4,
    keyHint: 'W',
  },
  {
    id: 'giant',
    title: 'Giant / Edge-of-Life',
    shortDesc: 'Huge DNA + translation genes · no ribosomes',
    colorHex: '#7c5cbf',
    colorNum: 0x7c5cbf,
    keyHint: 'E',
  },
  {
    id: 'living',
    title: 'Cellular / Living',
    shortDesc: 'Active ATP · ribosomes · independent cell',
    colorHex: '#2aa376',
    colorNum: 0x2aa376,
    keyHint: 'R',
  },
];

export const PIPETTE_UPGRADES: PipetteUpgradeDef[] = [
  {
    id: 'metabolism',
    name: 'Auto-Metabolism Pipette',
    description: 'Automatically drops ATP reagent onto each new specimen.',
    cost: 30,
    colorHex: '#e69d2c',
    colorNum: 0xe69d2c,
    mountAngle: -Math.PI * 0.78,
  },
  {
    id: 'ribosomes',
    name: 'Auto-Ribosome Scanner',
    description: 'Automatically stains every arriving sample for ribosomes.',
    cost: 40,
    colorHex: '#2aa376',
    colorNum: 0x2aa376,
    mountAngle: -Math.PI * 0.22,
  },
  {
    id: 'shell',
    name: 'Auto-Shell Spectrograph',
    description: 'Automatically scans DNA/RNA & protein capsids on arrival.',
    cost: 50,
    colorHex: '#7c5cbf',
    colorNum: 0x7c5cbf,
    mountAngle: Math.PI * 0.22,
  },
  {
    id: 'host',
    name: 'Auto-Host Assay Bot',
    description: 'Automatically checks independent vs. host-dependent growth.',
    cost: 60,
    colorHex: '#e56b6f',
    colorNum: 0xe56b6f,
    mountAngle: Math.PI * 0.78,
  },
];

export const SPECIMENS: SpecimenDef[] = [
  {
    id: 'viroid',
    name: 'Bare RNA Viroid',
    subtitle: 'Naked circular RNA loop',
    textureKey: 'spec_viroid',
    assetPath: 'assets/sprites/spec_viroid.png',
    tray: 'chemistry',
    rare: false,
    rewardRp: 15,
    displaySize: 132,
    bodyHeightPx: 245,
    traits: {
      metabolism: { badge: 'NONE', tone: 'neg', note: 'No energy metabolism.' },
      ribosomes: { badge: 'ABSENT', tone: 'neg', note: 'No ribosomes at all.' },
      shell: { badge: 'BARE RNA', tone: 'neg', note: 'Naked RNA loop — no protein shell!' },
      host: { badge: 'HOST-BOUND', tone: 'neg', note: 'Borrows plant enzymes to copy.' },
    },
    cheerTitle: 'Bare RNA Sorted!',
    cheerQuote: 'Just a tiny naked loop of RNA—not even a protein coat!',
    fact: 'Viroids are smaller than any virus and have zero protein shell.',
  },
  {
    id: 'phage',
    name: 'T4 Bacteriophage',
    subtitle: 'Classic geometric virus',
    textureKey: 'spec_phage',
    assetPath: 'assets/sprites/spec_phage.png',
    tray: 'virus',
    rare: false,
    rewardRp: 15,
    displaySize: 148,
    bodyHeightPx: 216,
    traits: {
      metabolism: { badge: 'NONE', tone: 'neg', note: 'Inert outside a cell.' },
      ribosomes: { badge: 'ABSENT', tone: 'neg', note: 'No ribosomes inside.' },
      shell: { badge: 'DNA + CAPSID', tone: 'mid', note: 'Compact crystal head & tail.' },
      host: { badge: 'HOST-BOUND', tone: 'neg', note: 'Injects DNA into bacteria.' },
    },
    cheerTitle: 'Classic Phage!',
    cheerQuote: 'A jewel-like crystal injector—classic textbook virus!',
    fact: 'Bacteriophages are the most abundant biological entities on Earth.',
  },
  {
    id: 'virophage',
    name: 'Sputnik Virophage',
    subtitle: 'Virus that infects giant viruses',
    textureKey: 'spec_virophage',
    assetPath: 'assets/sprites/spec_virophage.png',
    tray: 'virus',
    rare: false,
    rewardRp: 18,
    displaySize: 122,
    bodyHeightPx: 207,
    traits: {
      metabolism: { badge: 'NONE', tone: 'neg', note: 'No ATP engine.' },
      ribosomes: { badge: 'ABSENT', tone: 'neg', note: 'No protein factories.' },
      shell: { badge: 'TINY CAPSID', tone: 'mid', note: 'Compact icosahedral DNA shell.' },
      host: { badge: 'VIRUS-PARASITE', tone: 'mid', note: 'Infects OTHER giant viruses!' },
    },
    cheerTitle: 'Virophage Caught!',
    cheerQuote: 'A tiny virus that hijacks giant viruses—wild!',
    fact: 'Virophages cannot replicate alone; they parasitize giant virus factories.',
  },
  {
    id: 'mimivirus',
    name: 'Mimivirus',
    subtitle: 'Giant virus bigger than bacteria',
    textureKey: 'spec_mimivirus',
    assetPath: 'assets/sprites/spec_mimivirus.png',
    tray: 'giant',
    rare: false,
    rewardRp: 20,
    displaySize: 164,
    bodyHeightPx: 263,
    traits: {
      metabolism: { badge: 'NONE', tone: 'neg', note: 'No self-powered ATP cycle.' },
      ribosomes: { badge: 'ABSENT', tone: 'neg', note: 'No ribosomes—yet has translation genes!' },
      shell: { badge: 'GIANT DNA', tone: 'mid', note: 'Massive 1.2M bp DNA in fuzzy capsid.' },
      host: { badge: 'HOST-BOUND', tone: 'neg', note: 'Requires amoeba host to replicate.' },
    },
    cheerTitle: 'Giant Mimivirus!',
    cheerQuote: 'Bigger than bacteria, yet right on the edge of life!',
    fact: 'Mimivirus was first mistaken for a bacterium because of its huge size.',
  },
  {
    id: 'bacterium',
    name: 'Classic Rod Bacterium',
    subtitle: 'Independent cellular microbe',
    textureKey: 'spec_bacterium',
    assetPath: 'assets/sprites/spec_bacterium.png',
    tray: 'living',
    rare: false,
    rewardRp: 15,
    displaySize: 148,
    bodyHeightPx: 250,
    traits: {
      metabolism: { badge: 'ACTIVE ATP', tone: 'pos', note: 'Generates its own energy.' },
      ribosomes: { badge: 'PRESENT', tone: 'pos', note: 'Packed with 70S ribosomes.' },
      shell: { badge: 'CELL + DNA', tone: 'pos', note: 'Living membrane & circular DNA.' },
      host: { badge: 'INDEPENDENT', tone: 'pos', note: 'Divides freely on its own.' },
    },
    cheerTitle: 'Living Cell!',
    cheerQuote: 'Full metabolism, ribosomes, and self-replication—alive!',
    fact: 'Bacteria are true living cells with full protein-making ribosomes.',
  },
  {
    id: 'pandoravirus',
    name: 'Pandoravirus',
    subtitle: 'Amphora-shaped mystery giant',
    textureKey: 'spec_pandoravirus',
    assetPath: 'assets/sprites/spec_pandoravirus.png',
    tray: 'giant',
    rare: true,
    rewardRp: 35,
    displaySize: 168,
    bodyHeightPx: 320,
    traits: {
      metabolism: { badge: 'NONE', tone: 'neg', note: 'Dormant until inside amoeba.' },
      ribosomes: { badge: 'ABSENT', tone: 'neg', note: 'No ribosomes; 90% mystery genes!' },
      shell: { badge: 'GIANT AMPHORA', tone: 'mid', note: '2.5M bp DNA in vase-like shell.' },
      host: { badge: 'HOST-BOUND', tone: 'neg', note: 'Reprograms amoeba host.' },
    },
    cheerTitle: 'RARE: Pandoravirus!',
    cheerQuote: 'Eureka! Over 90% of its giant genome is unknown to science!',
    fact: 'Pandoravirus carries more DNA than some microscopic eukaryotic parasites.',
  },
  {
    id: 'prion',
    name: 'Misfolded Prion',
    subtitle: 'Self-propagating protein knot',
    textureKey: 'spec_prion',
    assetPath: 'assets/sprites/spec_prion.png',
    tray: 'chemistry',
    rare: true,
    rewardRp: 35,
    displaySize: 132,
    bodyHeightPx: 248,
    traits: {
      metabolism: { badge: 'NONE', tone: 'neg', note: 'Purely chemical folding.' },
      ribosomes: { badge: 'ABSENT', tone: 'neg', note: 'No ribosomes.' },
      shell: { badge: 'PROTEIN ONLY', tone: 'neg', note: 'Zero DNA, zero RNA, no shell!' },
      host: { badge: 'TEMPLATE', tone: 'neg', note: 'Refolds host proteins on contact.' },
    },
    cheerTitle: 'RARE: Misfolded Prion!',
    cheerQuote: 'No DNA or RNA at all—just origami protein chemistry!',
    fact: 'Prions replicate their shape purely by refolding matching proteins.',
  },
  {
    id: 'magneto',
    name: 'Magnetotactic Bacterium',
    subtitle: 'Compass-bearing living spiral',
    textureKey: 'spec_magneto',
    assetPath: 'assets/sprites/spec_magneto.png',
    tray: 'living',
    rare: true,
    rewardRp: 35,
    displaySize: 158,
    bodyHeightPx: 297,
    traits: {
      metabolism: { badge: 'ACTIVE ATP', tone: 'pos', note: 'Self-powered respiration.' },
      ribosomes: { badge: 'PRESENT', tone: 'pos', note: 'Builds proteins & compasses.' },
      shell: { badge: 'CELL + MAGNETS', tone: 'pos', note: 'Living cell with iron crystal chain.' },
      host: { badge: 'INDEPENDENT', tone: 'pos', note: 'Navigates magnetic fields solo!' },
    },
    cheerTitle: 'RARE: Compass Microbe!',
    cheerQuote: 'A living bacterium with its own built-in magnetic compass!',
    fact: 'Magnetotactic bacteria synthesize tiny magnetic crystals to orient along Earth’s field.',
  },
];

export const SPECIMEN_BY_ID: Record<string, SpecimenDef> = Object.fromEntries(
  SPECIMENS.map((s) => [s.id, s]),
);

/** Curated round queues introducing bizarre edge cases smoothly */
export function buildRoundQueue(round: number): SpecimenDef[] {
  const byId = (id: string) => SPECIMEN_BY_ID[id];
  if (round === 1) {
    return [
      byId('bacterium'),
      byId('phage'),
      byId('viroid'),
      byId('mimivirus'),
      byId('pandoravirus'),
    ];
  }
  if (round === 2) {
    return [
      byId('virophage'),
      byId('prion'),
      byId('mimivirus'),
      byId('bacterium'),
      byId('magneto'),
    ];
  }
  if (round === 3) {
    return [
      byId('viroid'),
      byId('pandoravirus'),
      byId('virophage'),
      byId('prion'),
      byId('magneto'),
      byId('phage'),
    ];
  }
  // Round 4+: calm randomized assortment with guaranteed rare mystery specimen
  const commons = SPECIMENS.filter((s) => !s.rare);
  const rares = SPECIMENS.filter((s) => s.rare);
  const pool: SpecimenDef[] = [];
  const count = 6;
  for (let i = 0; i < count - 2; i++) {
    pool.push(commons[(round * 3 + i * 2) % commons.length]);
  }
  pool.push(rares[round % rares.length]);
  pool.push(rares[(round + 1) % rares.length]);
  // Deterministic shuffle per round
  for (let i = pool.length - 1; i > 0; i--) {
    const j = (round * 7 + i * 5) % (i + 1);
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }
  return pool;
}

export function getMutationHint(specimen: SpecimenDef, wrongTray: TrayId): string {
  if (specimen.tray === 'chemistry') {
    return `Sample mutated! ${specimen.name} has NO protein shell (${specimen.traits.shell.badge}) — check Pure Chemistry / Viroid!`;
  }
  if (specimen.tray === 'giant') {
    if (wrongTray === 'living') {
      return `Sample mutated! ${specimen.name} is huge, but has NO ribosomes or ATP — try Giant / Edge-of-Life!`;
    }
    return `Sample mutated! ${specimen.name} has a massive genome & translation genes — try Giant / Edge-of-Life!`;
  }
  if (specimen.tray === 'virus') {
    return `Sample mutated! ${specimen.name} has a compact capsid and no ribosomes — try Classic Virus / Virophage!`;
  }
  return `Sample mutated! ${specimen.name} has active ATP metabolism & ribosomes — try Cellular / Living!`;
}

export function getAdjacentTray(tray: TrayId): TrayId {
  const order: TrayId[] = ['chemistry', 'virus', 'giant', 'living'];
  const idx = order.indexOf(tray);
  if (idx <= 0) return order[1];
  if (idx >= order.length - 1) return order[order.length - 2];
  return order[idx + 1];
}
