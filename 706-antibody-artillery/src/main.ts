import Phaser from 'phaser';
import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import { GameAudio } from './audio';
import { BattleScene } from './scenes/BattleScene';
import { UIController } from './ui';
import type { HudSnapshot, PersistedRecords } from './types';

const DEFAULT_RECORDS: PersistedRecords = {
  highScore: 0,
  bestWave: 1,
};

async function bootstrap(): Promise<void> {
  // Wait briefly for offline @font-face fonts to be ready before rendering canvas text
  if (document.fonts?.ready) {
    await Promise.race([
      document.fonts.ready,
      new Promise<void>((resolve) => window.setTimeout(resolve, 1200)),
    ]);
  }

  const audio = new GameAudio();
  void audio.preload();

  const saved = await loadState<PersistedRecords>('records_v1', DEFAULT_RECORDS);
  let records: PersistedRecords = {
    highScore: Number.isFinite(saved?.highScore) ? saved.highScore : 0,
    bestWave: Number.isFinite(saved?.bestWave) ? saved.bestWave : 1,
  };

  const scene = new BattleScene();
  scene.configure(audio, records.highScore);

  const ui = new UIController({
    onStart: () => scene.startNewGame(),
    onRetry: () => scene.startNewGame(),
    onPause: () => scene.pauseGame(),
    onResume: () => scene.resumeGame(),
    onToggleMute: () => audio.toggleMute(),
    onFireSpecial: () => scene.fireSpecial(),
  });
  ui.setMutedState(audio.isMuted());

  scene.bus.on('hud', (snapshot: HudSnapshot) => {
    ui.update(snapshot);
  });

  scene.bus.on('waveBanner', (title: string, subtitle: string) => {
    ui.showWaveBanner(title, subtitle);
  });

  scene.bus.on('hideWaveBanner', () => {
    ui.hideWaveBanner();
  });

  scene.bus.on('fadeHint', () => {
    ui.fadeControlHint();
  });

  scene.bus.on('newBest', (highScore: number, wave: number) => {
    records = {
      highScore: Math.max(records.highScore, highScore),
      bestWave: Math.max(records.bestWave, wave),
    };
    void saveState('records_v1', records);
  });

  scene.bus.on('gameover', (score: number, wave: number) => {
    if (score > records.highScore || wave > records.bestWave) {
      records = {
        highScore: Math.max(records.highScore, score),
        bestWave: Math.max(records.bestWave, wave),
      };
      void saveState('records_v1', records);
    }
  });

  registerAutoSave(() => ({ records_v1: records }), { intervalMs: 15000 });

  // Keyboard shortcuts on Title / GameOver screens
  window.addEventListener('keydown', (e) => {
    const state = scene.getDebugState();
    if (state.screen === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
      e.preventDefault();
      scene.startNewGame();
    } else if (state.screen === 'gameover' && (e.code === 'Enter' || e.code === 'Space')) {
      e.preventDefault();
      scene.startNewGame();
    } else if (state.screen === 'paused' && (e.code === 'Escape' || e.code === 'KeyP')) {
      e.preventDefault();
      scene.resumeGame();
    }
  });

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    backgroundColor: '#07192c',
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: window.innerWidth,
      height: window.innerHeight,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [scene],
  });

  // Handle WebGL context loss gracefully
  game.canvas?.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
  });

  // Expose deterministic debug & playtest handle
  window.game = {
    get state() {
      return scene.getDebugState();
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        scene.stepSimulation(dt);
      }
    },
    start() {
      scene.startNewGame();
    },
    fire(angleRad?: number, power?: number) {
      scene.fireStandard(angleRad, power);
    },
    fireSpecial(angleRad?: number) {
      scene.fireSpecial(angleRad);
    },
    pause() {
      scene.pauseGame();
    },
    resume() {
      scene.resumeGame();
    },
  };
}

void bootstrap();
