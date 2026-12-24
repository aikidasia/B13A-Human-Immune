import { loadState, saveState } from '@pillowfort/web-kit/platform';
import type { GearId, PurityRank, SaveData } from './types';

const SAVE_KEY = 'crispr_gene_scalpel_records_v1';

const RANK_ORDER: Record<PurityRank, number> = {
  C: 1,
  B: 2,
  A: 3,
  S: 4,
};

export const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  bestScore: 0,
  bestPurity: 0,
  bestRank: null,
  totalGenesRepaired: 0,
  preferredGear: 'booster',
};

export async function loadRecords(): Promise<SaveData> {
  const raw = await loadState<Partial<SaveData>>(SAVE_KEY, DEFAULT_SAVE);
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_SAVE };
  }
  const gear: GearId = raw.preferredGear === 'shield' ? 'shield' : 'booster';
  const validRank: PurityRank | null =
    raw.bestRank === 'S' || raw.bestRank === 'A' || raw.bestRank === 'B' || raw.bestRank === 'C'
      ? raw.bestRank
      : null;

  return {
    schemaVersion: 1,
    bestScore: Number.isFinite(raw.bestScore) ? Math.max(0, Number(raw.bestScore)) : 0,
    bestPurity: Number.isFinite(raw.bestPurity) ? Math.max(0, Math.min(100, Number(raw.bestPurity))) : 0,
    bestRank: validRank,
    totalGenesRepaired: Number.isFinite(raw.totalGenesRepaired) ? Math.max(0, Number(raw.totalGenesRepaired)) : 0,
    preferredGear: gear,
  };
}

export async function savePreferredGear(current: SaveData, gear: GearId): Promise<SaveData> {
  const next: SaveData = { ...current, preferredGear: gear };
  await saveState(SAVE_KEY, next);
  return next;
}

export async function recordRunOutcome(
  current: SaveData,
  score: number,
  purity: number,
  rank: PurityRank,
  genesRepaired: number,
  victory: boolean,
): Promise<SaveData> {
  let nextRank = current.bestRank;
  if (victory) {
    if (!nextRank || RANK_ORDER[rank] > RANK_ORDER[nextRank]) {
      nextRank = rank;
    }
  }
  const next: SaveData = {
    ...current,
    bestScore: Math.max(current.bestScore, Math.round(score)),
    bestPurity: victory ? Math.max(current.bestPurity, Math.round(purity)) : current.bestPurity,
    bestRank: nextRank,
    totalGenesRepaired: current.totalGenesRepaired + genesRepaired,
  };
  await saveState(SAVE_KEY, next);
  return next;
}
