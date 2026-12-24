import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import { FLASKS, FLAVOR_ORDERS, GEAR_ITEMS } from '../data/chemistry';
import { FlaskId, GearId, SaveData } from '../types';

const SAVE_KEY = 'tbi_save_v1';

export const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  orderIndex: 0,
  completedOrders: [],
  researchPoints: 0,
  totalStars: 0,
  unlockedFlasks: ['beaker'],
  equippedFlask: 'beaker',
  unlockedGear: [],
  equippedGear: [],
};

const VALID_FLASKS = new Set<FlaskId>(FLASKS.map((f) => f.id));
const VALID_GEAR = new Set<GearId>(GEAR_ITEMS.map((g) => g.id));

export async function loadLabSave(): Promise<SaveData> {
  const raw = await loadState<Partial<SaveData>>(SAVE_KEY, DEFAULT_SAVE);
  if (!raw || typeof raw !== 'object') {
    return structuredClone(DEFAULT_SAVE);
  }

  const unlockedFlasks: FlaskId[] = Array.isArray(raw.unlockedFlasks)
    ? raw.unlockedFlasks.filter((id): id is FlaskId => VALID_FLASKS.has(id as FlaskId))
    : ['beaker'];
  if (!unlockedFlasks.includes('beaker')) unlockedFlasks.unshift('beaker');

  const equippedFlask: FlaskId =
    raw.equippedFlask && unlockedFlasks.includes(raw.equippedFlask)
      ? raw.equippedFlask
      : 'beaker';

  const unlockedGear = Array.isArray(raw.unlockedGear)
    ? raw.unlockedGear.filter((id): id is GearId => VALID_GEAR.has(id as GearId))
    : [];

  const equippedGear = Array.isArray(raw.equippedGear)
    ? raw.equippedGear.filter(
        (id): id is GearId => VALID_GEAR.has(id as GearId) && unlockedGear.includes(id as GearId)
      )
    : [];

  const orderIndex =
    typeof raw.orderIndex === 'number' && Number.isFinite(raw.orderIndex)
      ? Math.max(0, Math.min(FLAVOR_ORDERS.length - 1, Math.floor(raw.orderIndex)))
      : 0;

  return {
    schemaVersion: 1,
    orderIndex,
    completedOrders: Array.isArray(raw.completedOrders)
      ? raw.completedOrders.filter((x): x is string => typeof x === 'string')
      : [],
    researchPoints:
      typeof raw.researchPoints === 'number' && Number.isFinite(raw.researchPoints)
        ? Math.max(0, Math.floor(raw.researchPoints))
        : 0,
    totalStars:
      typeof raw.totalStars === 'number' && Number.isFinite(raw.totalStars)
        ? Math.max(0, Math.floor(raw.totalStars))
        : 0,
    unlockedFlasks,
    equippedFlask,
    unlockedGear,
    equippedGear,
  };
}

export async function persistLabSave(data: SaveData): Promise<void> {
  await saveState(SAVE_KEY, data);
}

export function attachAutoSave(getSnapshot: () => SaveData): () => void {
  return registerAutoSave(() => ({ [SAVE_KEY]: getSnapshot() }), { intervalMs: 12000 });
}
