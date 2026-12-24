import Phaser from 'phaser';
import { LabAudio } from './audio';
import { GameScene } from './scenes/GameScene';
import type { GameHandle, UpgradeLevels } from './types';
import { LabUI } from './ui';

async function bootstrap(): Promise<void> {
  // Wait briefly for offline @font-face fonts so canvas text uses ChakraPetch
  try {
    await Promise.race([
      document.fonts.ready,
      new Promise((resolve) => window.setTimeout(resolve, 1200)),
    ]);
  } catch {
    // Proceed with fallback fonts if needed
  }

  const audio = new LabAudio();
  void audio.init();

  const scene = new GameScene();

  const ui = new LabUI({
    onStart: () => scene.startNewRun(),
    onRetry: () => scene.startNewRun(),
    onNextBatch: () => scene.nextBatch(),
    onBuyUpgrade: (id: keyof UpgradeLevels) => {
      scene.buyUpgrade(id);
    },
    onTogglePause: () => scene.togglePause(),
    onToggleMute: () => audio.toggleMute(),
    onToggleSpeed: () => scene.toggleSpeed(),
  });

  scene.setDependencies(audio, ui);

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    backgroundColor: '#070b1a',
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
  game.events.once('ready', () => {
    const canvas = game.canvas;
    if (canvas) {
      canvas.addEventListener('webglcontextlost', (ev) => {
        ev.preventDefault();
        scene.setPaused(true);
      });
      canvas.addEventListener('webglcontextrestored', () => {
        scene.setPaused(false);
      });
    }
  });

  // Expose deterministic handle for automated playtesting
  const handle: GameHandle = {
    get state() {
      return scene.getSnapshot();
    },
    sim(seconds: number) {
      scene.sim(seconds);
    },
    pause() {
      scene.setPaused(true);
    },
    resume() {
      scene.setPaused(false);
    },
    startNewRun() {
      scene.startNewRun();
    },
    rotateTile(col: number, row: number) {
      scene.interactTile(col, row);
    },
    buyUpgrade(id: keyof UpgradeLevels) {
      return scene.buyUpgrade(id);
    },
    nextBatch() {
      scene.nextBatch();
    },
  };

  window.game = handle;
}

void bootstrap();
