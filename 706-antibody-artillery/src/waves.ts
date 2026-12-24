import type { WaveDefinition } from './types';

const PRESET_WAVES: WaveDefinition[] = [
  {
    wave: 1,
    title: 'WAVE 1 — FIRST RESPONSE',
    subtitle: 'Coat viral spikes & glue 3+ bacteria for a Macrophage Shockwave!',
    viruses: 6,
    mutantViruses: 0,
    bacteria: 6,
    wasteCount: 1,
    spawnInterval: 1.55,
    virusSpeed: 42,
  },
  {
    wave: 2,
    title: 'WAVE 2 — MUTATED SPIKES',
    subtitle: 'Golden shields deflect front shots — bank off walls or arc over top!',
    viruses: 7,
    mutantViruses: 2,
    bacteria: 7,
    wasteCount: 2,
    spawnInterval: 1.4,
    virusSpeed: 48,
  },
  {
    wave: 3,
    title: 'WAVE 3 — BACTERIAL SWARM',
    subtitle: 'Chain giant bacterial clumps to unleash Shockwaves & refill Plasma Wave!',
    viruses: 8,
    mutantViruses: 3,
    bacteria: 9,
    wasteCount: 2,
    spawnInterval: 1.3,
    virusSpeed: 53,
  },
  {
    wave: 4,
    title: 'WAVE 4 — CELLULAR DEBRIS',
    subtitle: 'Floating waste blocks direct fire — use ricochets & Plasma Waves!',
    viruses: 9,
    mutantViruses: 4,
    bacteria: 9,
    wasteCount: 3,
    spawnInterval: 1.2,
    virusSpeed: 58,
  },
  {
    wave: 5,
    title: 'WAVE 5 — CYTOKINE SURGE',
    subtitle: 'Heavy viral incursion! Keep Macrophages feeding on clumps!',
    viruses: 11,
    mutantViruses: 5,
    bacteria: 11,
    wasteCount: 3,
    spawnInterval: 1.1,
    virusSpeed: 64,
  },
];

export function getWaveDefinition(waveNumber: number): WaveDefinition {
  if (waveNumber <= PRESET_WAVES.length) {
    return PRESET_WAVES[waveNumber - 1];
  }
  const extra = waveNumber - PRESET_WAVES.length;
  return {
    wave: waveNumber,
    title: `WAVE ${waveNumber} — HYPER INFECTION`,
    subtitle: 'Escalating viral mutation — chain shockwaves to survive!',
    viruses: 11 + extra * 2,
    mutantViruses: 5 + Math.floor(extra * 1.5),
    bacteria: 11 + extra * 2,
    wasteCount: Math.min(4, 3 + Math.floor(extra / 2)),
    spawnInterval: Math.max(0.72, 1.05 - extra * 0.06),
    virusSpeed: Math.min(92, 66 + extra * 5),
  };
}
