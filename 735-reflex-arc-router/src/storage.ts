import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import { SaveData } from './types';

const SAVE_KEY = 'reflex_arc_router_v1';

export const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  unlockedLevel: 0,
  completedLevels: [],
  bestScores: {},
  bestReflexMs: {},
};

let cachedSave: SaveData = structuredClone(DEFAULT_SAVE);

export async function hydrateSave(): Promise<SaveData> {
  try {
    const raw = await loadState<Partial<SaveData>>(SAVE_KEY, DEFAULT_SAVE);
    if (!raw || typeof raw !== 'object') {
      cachedSave = structuredClone(DEFAULT_SAVE);
      return cachedSave;
    }
    cachedSave = {
      schemaVersion: 1,
      unlockedLevel: Number.isFinite(raw.unlockedLevel) ? Math.max(0, Math.min(3, Number(raw.unlockedLevel))) : 0,
      completedLevels: Array.isArray(raw.completedLevels)
        ? raw.completedLevels.filter((n) => Number.isFinite(n))
        : [],
      bestScores: raw.bestScores && typeof raw.bestScores === 'object' ? { ...raw.bestScores } : {},
      bestReflexMs: raw.bestReflexMs && typeof raw.bestReflexMs === 'object' ? { ...raw.bestReflexMs } : {},
    };
  } catch {
    cachedSave = structuredClone(DEFAULT_SAVE);
  }
  return cachedSave;
}

export function getSave(): SaveData {
  return cachedSave;
}

export async function recordLevelComplete(levelIdx: number, score: number, peakReflexMs: number): Promise<void> {
  if (!cachedSave.completedLevels.includes(levelIdx)) {
    cachedSave.completedLevels.push(levelIdx);
  }
  cachedSave.unlockedLevel = Math.max(cachedSave.unlockedLevel, Math.min(3, levelIdx + 1));
  const prevScore = cachedSave.bestScores[levelIdx] ?? 0;
  if (score > prevScore) {
    cachedSave.bestScores[levelIdx] = score;
  }
  const prevMs = cachedSave.bestReflexMs[levelIdx];
  if (peakReflexMs > 0 && (!Number.isFinite(prevMs) || peakReflexMs < prevMs)) {
    cachedSave.bestReflexMs[levelIdx] = Math.round(peakReflexMs);
  }
  try {
    await saveState(SAVE_KEY, cachedSave);
  } catch {
    // Ignore storage quota / offline errors
  }
}

export function initAutoSave(): () => void {
  return registerAutoSave(() => cachedSave, { intervalMs: 15000, key: SAVE_KEY });
}
