import Phaser from 'phaser';
import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { AuditAudio } from './audio';
import { AuditScene } from './scenes/AuditScene';
import { AuditUI } from './ui';
import type { VerdictAction } from './types';

async function bootstrap(): Promise<void> {
  // Wait for offline @font-face fonts to be ready before rendering canvas text
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed even if font ready rejects in headless environments
    }
  }

  const audio = new AuditAudio();
  let highScore = await loadState<number>('high_score', 0);
  if (!Number.isFinite(highScore) || highScore < 0) {
    highScore = 0;
  }

  const scene = new AuditScene();

  const ui = new AuditUI({
    onStart: () => scene.startShift(),
    onRestart: () => scene.startShift(),
    onVerdict: (action: VerdictAction) => scene.issueVerdict(action),
    onToggleMute: () => audio.toggleMute(),
  });

  scene.configure(
    {
      audio,
      onUIState: (state) => ui.syncState(state),
      onBanner: (banner) => ui.showBanner(banner),
      onHighScoreChanged: (nextHigh) => {
        highScore = Math.max(highScore, nextHigh);
        void saveState('high_score', highScore);
      },
      onReady: () => {
        ui.markReady(audio.isMuted());
      },
    },
    highScore,
  );

  // Auto-save high score on tab close / periodic intervals
  registerAutoSave(() => ({ high_score: highScore }), { intervalMs: 15000 });

  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    parent: 'game-container',
    backgroundColor: '#060d17',
    width: window.innerWidth || 1280,
    height: window.innerHeight || 720,
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [scene],
  };

  const game = new Phaser.Game(config);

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

  // Expose typed window.game handle for deterministic testing & debugging
  window.game = {
    get state() {
      return scene.getStateSnapshot();
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        scene.stepSimulation(dt);
      }
    },
    start() {
      scene.startShift();
    },
    restart() {
      scene.startShift();
    },
    pause() {
      scene.setPaused(true);
    },
    resume() {
      scene.setPaused(false);
    },
    issueVerdict(action: VerdictAction) {
      scene.issueVerdict(action);
    },
    clearAllWaste() {
      return scene.clearAllWaste();
    },
  };
}

void bootstrap();
