import Phaser from 'phaser';
import { ConsoleAudio } from './audio';
import { ConsoleHUD } from './hud';
import { ConsoleScene } from './scenes/ConsoleScene';
import { CytokineSimulation } from './simulation';
import { ControlInputs, GameHandle } from './types';

async function bootstrap(): Promise<void> {
  // Wait for offline @font-face typography before initializing canvas text
  if (document.fonts?.ready) {
    try {
      await Promise.race([
        document.fonts.ready,
        new Promise((resolve) => setTimeout(resolve, 800)),
      ]);
    } catch {
      // continue with fallback
    }
  }

  const audio = new ConsoleAudio();
  void audio.init();

  const sim = new CytokineSimulation();
  const scene = new ConsoleScene();
  scene.bindSimulation(sim);

  const hud = new ConsoleHUD(sim, audio);

  const parent = document.getElementById('game-root')!;

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#070d17',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
      roundPixels: false,
    },
    scene: [scene],
  });

  // Handle WebGL context loss gracefully
  game.events.once('ready', () => {
    const canvas = game.canvas;
    if (canvas) {
      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        sim.pause();
      });
    }
  });

  // Expose deterministic handle for automated verification & tuning
  const handle: GameHandle = {
    get state() {
      return sim.getSnapshot();
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        sim.step(dt);
      }
    },
    pause() {
      sim.pause();
    },
    resume() {
      sim.resume();
    },
    start() {
      audio.unlockAndStartBgm();
      sim.startNewRun();
    },
    restart() {
      audio.unlockAndStartBgm();
      sim.startNewRun();
    },
    triggerFlush() {
      return sim.triggerFlush();
    },
    setControls(inputs: Partial<ControlInputs>) {
      sim.setControls(inputs);
    },
  };

  window.game = handle;

  window.addEventListener('beforeunload', () => {
    hud.dispose();
    audio.dispose();
  });
}

void bootstrap();
