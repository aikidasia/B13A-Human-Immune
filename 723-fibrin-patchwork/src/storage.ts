import { loadState, saveState } from '@pillowfort/web-kit/platform';

export interface LifetimeRecords {
  highScore: number;
  bestShift: number;
  totalHealed: number;
}

const DEFAULT_RECORDS: LifetimeRecords = {
  highScore: 0,
  bestShift: 1,
  totalHealed: 0,
};

export async function loadRecords(): Promise<LifetimeRecords> {
  const raw = await loadState<Partial<LifetimeRecords>>('fibrin_records', DEFAULT_RECORDS);
  return {
    highScore: Number.isFinite(raw?.highScore) ? Math.max(0, raw.highScore!) : 0,
    bestShift: Number.isFinite(raw?.bestShift) ? Math.max(1, raw.bestShift!) : 1,
    totalHealed: Number.isFinite(raw?.totalHealed) ? Math.max(0, raw.totalHealed!) : 0,
  };
}

export async function saveRecords(records: LifetimeRecords): Promise<void> {
  await saveState('fibrin_records', {
    highScore: Math.floor(records.highScore),
    bestShift: Math.floor(records.bestShift),
    totalHealed: Math.floor(records.totalHealed),
  });
}
