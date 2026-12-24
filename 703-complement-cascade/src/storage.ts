import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { SaveData } from './types';

const SAVE_KEY = 'complement_cascade_records';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  highScore: 0,
  bestWave: 1,
  totalPops: 0,
};

let cachedSave: SaveData = { ...DEFAULT_SAVE };

export async function hydrateSave(): Promise<SaveData> {
  const raw = await loadState<Partial<SaveData>>(SAVE_KEY, DEFAULT_SAVE);
  cachedSave = {
    schemaVersion: 1,
    highScore: Number.isFinite(raw?.highScore) ? Math.max(0, Number(raw.highScore)) : 0,
    bestWave: Number.isFinite(raw?.bestWave) ? Math.max(1, Number(raw.bestWave)) : 1,
    totalPops: Number.isFinite(raw?.totalPops) ? Math.max(0, Number(raw.totalPops)) : 0,
  };
  return cachedSave;
}

export function getSavedRecords(): SaveData {
  return cachedSave;
}

export async function recordRunStats(score: number, wave: number, pops: number): Promise<SaveData> {
  cachedSave = {
    schemaVersion: 1,
    highScore: Math.max(cachedSave.highScore, Math.floor(score)),
    bestWave: Math.max(cachedSave.bestWave, wave),
    totalPops: cachedSave.totalPops + pops,
  };
  await saveState(SAVE_KEY, cachedSave);
  return cachedSave;
}
