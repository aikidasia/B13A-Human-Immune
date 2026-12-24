import { loadState, saveState } from '@pillowfort/web-kit/platform';

const HIGH_SCORE_KEY = 'neutrophil_high_score';

export async function loadHighScore(): Promise<number> {
  const val = await loadState<number>(HIGH_SCORE_KEY, 0);
  return Number.isFinite(val) && val > 0 ? Math.floor(val) : 0;
}

export async function saveHighScore(score: number): Promise<number> {
  const current = await loadHighScore();
  const next = Math.max(current, Math.floor(score));
  if (next > current) {
    await saveState(HIGH_SCORE_KEY, next);
  }
  return next;
}
