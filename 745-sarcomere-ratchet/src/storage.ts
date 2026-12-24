import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import { DEFAULT_SAVE, MAX_UPGRADE_LEVEL } from './config';
import type { ChallengeId, SaveData } from './types';

const SAVE_KEY = 'sarcomere_save_v1';

function clampInt(val: unknown, min: number, max: number, fallback: number): number {
  const n = typeof val === 'number' && Number.isFinite(val) ? Math.round(val) : fallback;
  return Math.max(min, Math.min(max, n));
}

export async function loadPlayerSave(): Promise<SaveData> {
  const raw = await loadState<Partial<SaveData> | null>(SAVE_KEY, null);
  if (!raw || typeof raw !== 'object') {
    return structuredClone(DEFAULT_SAVE);
  }
  const u = (raw.upgrades && typeof raw.upgrades === 'object' ? raw.upgrades : {}) as Partial<SaveData['upgrades']>;
  const best = (raw.bestScores && typeof raw.bestScores === 'object' ? raw.bestScores : {}) as Partial<SaveData['bestScores']>;
  const validChallenge: ChallengeId =
    raw.selectedChallenge === 'sprint' || raw.selectedChallenge === 'precision'
      ? raw.selectedChallenge
      : 'marathon';

  return {
    schemaVersion: 1,
    bioPoints: clampInt(raw.bioPoints, 0, 999999, DEFAULT_SAVE.bioPoints),
    fastTwitchPct: clampInt(raw.fastTwitchPct, 0, 100, DEFAULT_SAVE.fastTwitchPct),
    selectedChallenge: validChallenge,
    upgrades: {
      atpBooster: clampInt(u.atpBooster, 0, MAX_UPGRADE_LEVEL, 0),
      capillaryNetwork: clampInt(u.capillaryNetwork, 0, MAX_UPGRADE_LEVEL, 0),
      calciumChannel: clampInt(u.calciumChannel, 0, MAX_UPGRADE_LEVEL, 0),
    },
    bestScores: {
      marathon: clampInt(best.marathon, 0, 999999, 0),
      sprint: clampInt(best.sprint, 0, 999999, 0),
      precision: clampInt(best.precision, 0, 999999, 0),
    },
    completedChallenges: Array.isArray(raw.completedChallenges)
      ? raw.completedChallenges.filter((c): c is ChallengeId => c === 'marathon' || c === 'sprint' || c === 'precision')
      : [],
  };
}

export async function persistPlayerSave(data: SaveData): Promise<void> {
  await saveState(SAVE_KEY, data);
}

export function bindAutoSave(getSnapshot: () => SaveData): () => void {
  return registerAutoSave(() => ({ [SAVE_KEY]: getSnapshot() }), { intervalMs: 12000 });
}
