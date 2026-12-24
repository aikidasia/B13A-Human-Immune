import Phaser from 'phaser';
import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import { FactoryAudio } from './audio';
import { FactoryScene } from './gameScene';
import { FactoryUI } from './ui';
import type { ToolType, UpgradeId } from './types';

async function bootstrap(): Promise<void> {
  // Wait briefly for offline OFL fonts so Canvas text uses ChakraPetch cleanly
  try {
    await Promise.race([
      document.fonts.ready,
      new Promise((resolve) => setTimeout(resolve, 600)),
    ]);
  } catch {
    // Continue even if document.fonts is unavailable
  }

  const savedBest = await loadState<number>('autophagy_best_score', 0);
  let bestScore = Number.isFinite(savedBest) ? Math.max(0, savedBest) : 0;

  const audio = new FactoryAudio();
  void audio.preload();

  const scene = new FactoryScene();

  const ui = new FactoryUI({
    onStart: () => scene.startNewShift(),
    onReplay: () => scene.startNewShift(),
    onSelectTool: (tool: ToolType) => scene.setTool(tool),
    onBuyUpgrade: (id: UpgradeId) => scene.buyUpgrade(id),
    onToggleMute: () => audio.toggleMute(),
  });

  ui.setMuteIcon(audio.isMuted());

  scene.configure(
    audio,
    {
      onHudUpdate: (snap) => {
        ui.update(snap);
      },
      onBestScore: (newBest) => {
        if (newBest > bestScore) {
          bestScore = newBest;
          void saveState('autophagy_best_score', bestScore);
        }
      },
    },
    bestScore,
  );

  registerAutoSave(() => ({ autophagy_best_score: bestScore }), {
    intervalMs: 12000,
  });

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-root',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#07222b',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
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

  // Deterministic window.game handle for playtesting & state inspection
  window.game = {
    get state() {
      return scene.getDebugState();
    },
    sim(seconds: number) {
      scene.stepSim(seconds);
    },
    pause() {
      scene.setPaused(true);
    },
    resume() {
      scene.setPaused(false);
    },
    setTool(tool: ToolType) {
      scene.setTool(tool);
    },
    startGame() {
      scene.startNewShift();
    },
  };
}

void bootstrap();
