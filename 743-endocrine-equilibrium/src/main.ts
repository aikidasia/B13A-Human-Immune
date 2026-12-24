import Phaser from 'phaser';
import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import { LabAudio } from './audio';
import { BoardScene } from './scenes/BoardScene';
import { EndocrineSimulation } from './simulation';
import { EventType, GameHandle } from './types';

interface SavedRecords {
  bestScore: number;
  bestShift: number;
}

const DEFAULT_RECORDS: SavedRecords = {
  bestScore: 0,
  bestShift: 1,
};

async function bootstrap(): Promise<void> {
  // Wait for local OFL fonts so Canvas/Phaser text uses VarelaRound & SpaceMono immediately
  try {
    await document.fonts.ready;
  } catch {
    // Fallback if fonts API unavailable
  }

  const audio = new LabAudio();
  void audio.preload();

  const sim = new EndocrineSimulation();

  // Hydrate persistent best score & best shift via Pillowfort storage
  const saved = await loadState<SavedRecords>('endocrine_records_v1', DEFAULT_RECORDS);
  const bestScore = Number.isFinite(saved?.bestScore) ? saved.bestScore : 0;
  const bestShift = Number.isFinite(saved?.bestShift) ? saved.bestShift : 1;
  sim.setRecords(bestScore, bestShift);

  const titleOverlay = document.getElementById('title-overlay') as HTMLElement;
  const gameoverOverlay = document.getElementById('gameover-overlay') as HTMLElement;
  const startBtn = document.getElementById('start-btn') as HTMLButtonElement;
  const restartBtn = document.getElementById('restart-btn') as HTMLButtonElement;
  const titleBest = document.getElementById('title-best') as HTMLElement;
  const causeEl = document.getElementById('gameover-cause') as HTMLElement;
  const statScore = document.getElementById('stat-score') as HTMLElement;
  const statBest = document.getElementById('stat-best') as HTMLElement;
  const statShift = document.getElementById('stat-shift') as HTMLElement;
  const statSyncs = document.getElementById('stat-syncs') as HTMLElement;
  const statPulses = document.getElementById('stat-pulses') as HTMLElement;

  const updateBestLabel = () => {
    titleBest.textContent = `BEST SCORE: ${sim.bestScore}  |  BEST SHIFT: ${sim.bestShift}`;
  };
  updateBestLabel();

  const persistRecords = () => {
    void saveState('endocrine_records_v1', {
      bestScore: Math.floor(sim.bestScore),
      bestShift: sim.bestShift,
    });
  };

  registerAutoSave(
    () => ({
      endocrine_records_v1: {
        bestScore: Math.floor(sim.bestScore),
        bestShift: sim.bestShift,
      },
    }),
    { intervalMs: 12000 }
  );

  const startGameplay = () => {
    audio.unlockAndStartBgm();
    audio.playClick();
    sim.reset('playing');
    titleOverlay.classList.add('hidden');
    gameoverOverlay.classList.add('hidden');
  };

  const showGameOver = (cause: string) => {
    persistRecords();
    updateBestLabel();
    causeEl.textContent = cause || 'Homeostasis stability depleted';
    statScore.textContent = String(Math.floor(sim.score));
    statBest.textContent = String(Math.floor(sim.bestScore));
    statShift.textContent = String(sim.shift);
    statSyncs.textContent = String(sim.rhythmSyncs);
    statPulses.textContent = `Hormone Letters Delivered: ${sim.pulsesDelivered}`;
    gameoverOverlay.classList.remove('hidden');
  };

  const boardScene = new BoardScene();
  boardScene.sim = sim;
  boardScene.audio = audio;
  boardScene.onReady = () => {
    startBtn.disabled = false;
  };
  boardScene.onGameOverUI = showGameOver;
  boardScene.onRecordUpdate = () => {
    persistRecords();
    updateBestLabel();
  };

  startBtn.addEventListener('click', startGameplay);
  restartBtn.addEventListener('click', startGameplay);

  // Also allow Enter / Space on Title or Game Over overlay to start quickly
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !startBtn.disabled) {
      if (sim.screen === 'title' || sim.screen === 'gameover') {
        startGameplay();
      }
    }
  });

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-root',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#faf6ee',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [boardScene],
  });

  // Handle WebGL context loss gracefully
  game.canvas?.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    sim.paused = true;
  });
  game.canvas?.addEventListener('webglcontextrestored', () => {
    sim.paused = false;
  });

  // Expose deterministic window.game handle for playtesting & inspection
  const handle: GameHandle = {
    get state() {
      return sim.getSnapshot();
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        sim.step(dt);
      }
    },
    pause() {
      sim.paused = true;
    },
    resume() {
      sim.paused = false;
    },
    start() {
      startGameplay();
    },
    restart() {
      startGameplay();
    },
    emitPulse(loopIndex: number, direction: -1 | 1) {
      return sim.emitPulse(loopIndex, direction);
    },
    toggleClamp(loopIndex: number) {
      return sim.toggleClamp(loopIndex);
    },
    tapRhythm() {
      return sim.tapRhythm();
    },
    triggerEvent(type: EventType) {
      sim.triggerEvent(type);
    },
  };

  window.game = handle;
}

void bootstrap();
