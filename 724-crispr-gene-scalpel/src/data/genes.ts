import type { DnaBase, GearConfig, GearId, GeneStageConfig, PurityRank, RnaBase } from '../types';

export const GEAR_CONFIGS: Record<GearId, GearConfig> = {
  booster: {
    id: 'booster',
    name: 'Catalytic Booster',
    tag: 'SPEED',
    perk: 'Faster base locks, wider PAM cut window, 1-pulse blocker shatter.',
    lockAnimSpeed: 1.45,
    pamWindowBonusPx: 28,
    blockerHitsToClear: 1,
    startingShields: 0,
  },
  shield: {
    id: 'shield',
    name: 'Shielded Probe',
    tag: 'GUARD',
    perk: '3 Bio-Shield charges block off-target penalties & auto-clear viral blockers.',
    lockAnimSpeed: 1.0,
    pamWindowBonusPx: 0,
    blockerHitsToClear: 2,
    startingShields: 3,
  },
};

export const GENE_STAGES: GeneStageConfig[] = [
  {
    id: 1,
    code: 'HBB-β',
    name: 'HBB-β POINT MUTATION',
    description: 'Hemoglobin beta-chain single-base defect',
    sequence20: ['G', 'A', 'C', 'T', 'C', 'C', 'T', 'G', 'A', 'G', 'G', 'A', 'G', 'A', 'A', 'G', 'T', 'C', 'T', 'G'],
    mutatedIndices: [4, 7, 10, 14, 17],
    pamTag: ['A', 'G', 'G'],
    scrollSpeed: 74,
    blockerInterval: 9.5,
    maxBlockers: 1,
  },
  {
    id: 2,
    code: 'CFTR-Δ',
    name: 'CFTR CHANNEL DEFECT',
    description: 'Chloride ion transporter deletion locus',
    sequence20: ['A', 'T', 'C', 'A', 'T', 'C', 'T', 'T', 'T', 'G', 'G', 'T', 'G', 'T', 'T', 'T', 'C', 'C', 'T', 'A'],
    mutatedIndices: [2, 5, 8, 11, 14, 18],
    pamTag: ['T', 'G', 'G'],
    scrollSpeed: 88,
    blockerInterval: 6.8,
    maxBlockers: 1,
  },
  {
    id: 3,
    code: 'RHO-23',
    name: 'RHODOPSIN SHIFT',
    description: 'Retinal photoreceptor misfolding codon',
    sequence20: ['C', 'G', 'T', 'A', 'C', 'G', 'A', 'T', 'C', 'G', 'A', 'T', 'G', 'C', 'T', 'A', 'C', 'G', 'A', 'T'],
    mutatedIndices: [1, 4, 7, 10, 12, 15, 18],
    pamTag: ['C', 'G', 'G'],
    scrollSpeed: 100,
    blockerInterval: 5.5,
    maxBlockers: 2,
  },
  {
    id: 4,
    code: 'DMD-51',
    name: 'DYSTROPHIN FRAME FAULT',
    description: 'Exon-51 reading frame restoration site',
    sequence20: ['T', 'G', 'A', 'C', 'G', 'T', 'A', 'C', 'T', 'G', 'G', 'A', 'C', 'T', 'A', 'G', 'C', 'T', 'A', 'C'],
    mutatedIndices: [1, 3, 6, 9, 11, 14, 16, 19],
    pamTag: ['G', 'G', 'G'],
    scrollSpeed: 112,
    blockerInterval: 4.8,
    maxBlockers: 2,
  },
  {
    id: 5,
    code: 'BRCA-1',
    name: 'BRCA1 REPAIR BREAK',
    description: 'High-precision double-strand checkpoint repair',
    sequence20: ['A', 'G', 'C', 'T', 'G', 'A', 'C', 'T', 'A', 'C', 'G', 'T', 'C', 'A', 'G', 'T', 'G', 'A', 'C', 'A'],
    mutatedIndices: [0, 2, 4, 7, 9, 11, 13, 15, 17, 19],
    pamTag: ['T', 'G', 'G'],
    scrollSpeed: 124,
    blockerInterval: 4.2,
    maxBlockers: 2,
  },
];

export function dnaToRnaComplement(dna: DnaBase): RnaBase {
  switch (dna) {
    case 'A': return 'U';
    case 'T': return 'A';
    case 'C': return 'G';
    case 'G': return 'C';
  }
}

export function rnaMatchesDna(rna: RnaBase, dna: DnaBase): boolean {
  return dnaToRnaComplement(dna) === rna;
}

export function getDnaBaseColor(base: DnaBase): number {
  switch (base) {
    case 'A': return 0x00f0ff;
    case 'T': return 0xff2a9d;
    case 'C': return 0x00ffa6;
    case 'G': return 0xffb020;
  }
}

export function computePurityRank(purity: number, offTargetCuts: number, victory: boolean): {
  rank: PurityRank;
  title: string;
  summary: string;
} {
  if (!victory) {
    return {
      rank: 'C',
      title: 'MUTATION CASCADE',
      summary: 'Genetic purity collapsed. Equip Shielded Probe or time your PAM cuts carefully.',
    };
  }
  if (purity >= 95 && offTargetCuts === 0) {
    return {
      rank: 'S',
      title: 'MASTER GENETICIST',
      summary: 'Zero off-target cuts! Flawless CRISPR precision — cellular applause!',
    };
  }
  if (purity >= 85) {
    return {
      rank: 'A',
      title: 'PRECISION SURGEON',
      summary: 'Clean molecular splices with high genetic purity across the genome.',
    };
  }
  if (purity >= 70) {
    return {
      rank: 'B',
      title: 'LAB SPECIALIST',
      summary: 'Hereditary mutations patched. Tighten PAM timing to push for S-Rank.',
    };
  }
  return {
    rank: 'C',
    title: 'FIELD TRAINEE',
    summary: 'Mutations repaired with notable off-target collateral. Try another run!',
  };
}
