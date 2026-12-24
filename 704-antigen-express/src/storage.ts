import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import type { SaveData, UpgradeLevels } from './types';

const SAVE_KEY = 'antigen_express_save_v1';

export const DEFAULT_UPGRADES: UpgradeLevels = {
  speed: 0,
  dash: 0,
  surge: 0,
  shield: 0,
  timer: 0,
};

export const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  intel: 0,
  highScore: 0,
  bestWave: 1,
  totalDeliveries: 0,
  upgrades: { ...DEFAULT_UPGRADES },
};

function clampInt(val: unknown, fallback: number, min = 0, max = 999999): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(min, Math.min(max, Math.floor(val)));
}

export async function loadProgress(): Promise<SaveData> {
  try {
    const raw = await loadState<Partial<SaveData>>(SAVE_KEY, DEFAULT_SAVE);
    if (!raw || typeof raw !== 'object') {
      return { ...DEFAULT_SAVE, upgrades: { ...DEFAULT_UPGRADES } };
    }
    const u = (raw.upgrades && typeof raw.upgrades === 'object' ? raw.upgrades : {}) as Partial<UpgradeLevels>;
    return {
      schemaVersion: 1,
      intel: clampInt(raw.intel, 0, 0, 999999),
      highScore: clampInt(raw.highScore, 0, 0, 9999999),
      bestWave: clampInt(raw.bestWave, 1, 1, 999),
      totalDeliveries: clampInt(raw.totalDeliveries, 0, 0, 999999),
      upgrades: {
        speed: clampInt(u.speed, 0, 0, 5),
        dash: clampInt(u.dash, 0, 0, 5),
        surge: clampInt(u.surge, 0, 0, 4),
        shield: clampInt(u.shield, 0, 0, 4),
        timer: clampInt(u.timer, 0, 0, 4),
      },
    };
  } catch {
    return { ...DEFAULT_SAVE, upgrades: { ...DEFAULT_UPGRADES } };
  }
}

export async function saveProgress(data: SaveData): Promise<void> {
  try {
    await saveState(SAVE_KEY, data);
  } catch {
    // Non-fatal in sandboxed or offline preview
  }
}

export function bindAutoSave(getSnapshot: () => SaveData): () => void {
  return registerAutoSave(() => getSnapshot(), {
    intervalMs: 12000,
    key: SAVE_KEY,
  });
}
