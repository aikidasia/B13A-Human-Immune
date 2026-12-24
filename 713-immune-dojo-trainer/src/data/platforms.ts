import type { AntigenShape, VaccinePlatformConfig, VaccinePlatformId } from '../types';

export const VACCINE_PLATFORMS: VaccinePlatformConfig[] = [
  {
    id: 'mrna',
    name: 'mRNA Spike',
    shortName: 'mRNA Spike',
    routeLabel: 'Lipid Nanoparticle → Ribosome → Dendritic',
    description: 'Delivers genetic spike blueprint to Ribosomes to print harmless target posters.',
    spriteKey: 'payload_mrna',
    spritePath: 'assets/sprites/payload_mrna.png',
    requiresRibosome: true,
    speed: 310,
    speedRating: 94,
    stabilityRating: 72,
    badgeYield: 3,
    antigenShape: 'triangle',
    antigenLabel: 'Triangle Spike',
    baseNeutralizeHours: 4,
    accentHex: 0x22d3ee,
    accentCss: '#22d3ee',
  },
  {
    id: 'subunit',
    name: 'Protein Subunit',
    shortName: 'Protein Subunit',
    routeLabel: 'Direct Spike Poster → Dendritic Cell',
    description: 'Pure purified spike fragments ready for instant Dendritic Cell display.',
    spriteKey: 'payload_subunit',
    spritePath: 'assets/sprites/payload_subunit.png',
    requiresRibosome: false,
    speed: 275,
    speedRating: 80,
    stabilityRating: 92,
    badgeYield: 2,
    antigenShape: 'hexagon',
    antigenLabel: 'Hexagon Cap',
    baseNeutralizeHours: 6,
    accentHex: 0x38bdf8,
    accentCss: '#38bdf8',
  },
  {
    id: 'attenuated',
    name: 'Weakened (Attenuated)',
    shortName: 'Weakened',
    routeLabel: 'Harmless Sparring Partner → Dendritic',
    description: 'Gentle padded sparring microbe that triggers a super-rich memory response.',
    spriteKey: 'payload_attenuated',
    spritePath: 'assets/sprites/payload_attenuated.png',
    requiresRibosome: false,
    speed: 290,
    speedRating: 86,
    stabilityRating: 82,
    badgeYield: 3,
    antigenShape: 'star',
    antigenLabel: 'Star Crown',
    baseNeutralizeHours: 3,
    accentHex: 0x2dd4bf,
    accentCss: '#2dd4bf',
  },
  {
    id: 'inactivated',
    name: 'Inactivated (Dead)',
    shortName: 'Inactivated',
    routeLabel: 'Target Dummy → Dendritic Cell',
    description: 'Ultra-stable deactivated target dummy with maximum membrane resilience.',
    spriteKey: 'payload_inactivated',
    spritePath: 'assets/sprites/payload_inactivated.png',
    requiresRibosome: false,
    speed: 255,
    speedRating: 72,
    stabilityRating: 100,
    badgeYield: 2,
    antigenShape: 'hexagon',
    antigenLabel: 'Hexagon Cap',
    baseNeutralizeHours: 7,
    accentHex: 0x60a5fa,
    accentCss: '#60a5fa',
  },
];

export function getPlatformById(id: VaccinePlatformId): VaccinePlatformConfig {
  return VACCINE_PLATFORMS.find((p) => p.id === id) ?? VACCINE_PLATFORMS[0];
}

export const ANTIGEN_SHAPES: { shape: AntigenShape; label: string; color: string }[] = [
  { shape: 'triangle', label: 'Triangle Spike', color: '#22d3ee' },
  { shape: 'hexagon', label: 'Hexagon Cap', color: '#fde047' },
  { shape: 'star', label: 'Star Crown', color: '#2dd4bf' },
];

export function renderAntigenSvg(shape: AntigenShape, size = 44): string {
  const stroke = '#0b2545';
  if (shape === 'triangle') {
    return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true">
      <polygon points="32,6 58,54 6,54" fill="#22d3ee" stroke="${stroke}" stroke-width="3.5" stroke-linejoin="round"/>
      <polygon points="32,19 46,46 18,46" fill="#e0f2fe" opacity="0.85"/>
    </svg>`;
  }
  if (shape === 'hexagon') {
    return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true">
      <polygon points="32,5 56,19 56,45 32,59 8,45 8,19" fill="#fde047" stroke="${stroke}" stroke-width="3.5" stroke-linejoin="round"/>
      <polygon points="32,16 45,24 45,40 32,48 19,40 19,24" fill="#fef9c3" opacity="0.9"/>
    </svg>`;
  }
  return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true">
    <polygon points="32,4 40,22 60,24 45,38 49,58 32,48 15,58 19,38 4,24 24,22" fill="#2dd4bf" stroke="${stroke}" stroke-width="3.5" stroke-linejoin="round"/>
    <circle cx="32" cy="33" r="9" fill="#f0fdfa"/>
  </svg>`;
}
