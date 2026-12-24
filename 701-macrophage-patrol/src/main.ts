import Phaser from 'phaser';
import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { SoundController } from './audio';
import { GameScene } from './scenes/GameScene';
import { HudUI } from './ui';
import type { PersistentRecords } from './types';

const DEFAULT_RECORDS: PersistentRecords = {
  highScore: 0,
  bestWave: 1,
};

async function bootstrap(): Promise<void> {
  // Ensure offline OFL fonts are ready before rendering Canvas/Phaser text
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed gracefully if fonts API rejects
    }
  }

  const savedRaw = await loadState<Partial<PersistentRecords>>('macrophage_records', DEFAULT_RECORDS);
  const records: PersistentRecords = {
    highScore: Number.isFinite(savedRaw?.highScore) ? Math.max(0, Number(savedRaw.highScore)) : 0,
    bestWave: Number.isFinite(savedRaw?.bestWave) ? Math.max(1, Number(savedRaw.bestWave)) : 1,
  };

  const sound = new SoundController();
  const scene = new GameScene();

  const ui = new HudUI(
    {
      onStart: () => scene.startGame(),
      onRestart: () => scene.restartGame(),
      onPause: () => scene.pauseGame(),
      onResume: () => scene.resumeGame(),
      onFlare: () => {
        scene.triggerFlare();
      },
      onToggleMute: () => sound.toggleMute(),
    },
    sound.isMuted()
  );

  scene.setServices({
    sound,
    ui,
    records,
    onSaveRecords: (next) => {
      void saveState('macrophage_records', next);
    },
    onReady: () => {
      ui.markReady();
    },
  });

  // Periodic & tab-close autosave of lifetime records
  registerAutoSave(() => ({ macrophage_records: records }), { intervalMs: 12000 });

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-root',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#080d1a',
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: '100%',
      height: '100%',
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [scene],
  });

  // Handle WebGL context loss gracefully
  game.events.once(Phaser.Core.Events.READY, () => {
    const canvas = game.canvas;
    if (canvas) {
      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
      });
    }
  });

  // Expose deterministic window.game handle for playtesting & inspection
  window.game = {
    get state() {
      return scene.getSnapshot();
    },
    sim(seconds: number) {
      scene.sim(seconds);
    },
    pause() {
      scene.pauseGame();
    },
    resume() {
      scene.resumeGame();
    },
    start() {
      scene.startGame();
    },
    restart() {
      scene.restartGame();
    },
    triggerFlare() {
      return scene.triggerFlare();
    },
  };
}

void bootstrap();
