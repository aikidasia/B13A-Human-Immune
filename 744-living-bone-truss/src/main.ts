import Phaser from 'phaser';
import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { BoneAudio } from './audio';
import { HudController } from './hud';
import { TrussScene } from './scenes/TrussScene';
import { BoneTrussSim } from './simulation';
import type { GameHandle } from './types';

const SAVE_KEY = 'living_bone_truss_save_v1';

interface SaveData {
  highScore: number;
}

async function bootstrap(): Promise<void> {
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed even if font readiness rejects
    }
  }

  const audio = new BoneAudio();
  const sim = new BoneTrussSim();

  const saved = await loadState<SaveData>(SAVE_KEY, { highScore: 0 });
  sim.setHighScore(saved.highScore || 0);

  let hud: HudController;
  const persistHighScore = (): void => {
    if (sim.highScore > (saved.highScore || 0)) {
      saved.highScore = sim.highScore;
      void saveState(SAVE_KEY, saved);
    }
  };

  sim.on('screen-changed', (screen) => {
    if (screen === 'gameover' || screen === 'victory') {
      persistHighScore();
    }
    hud.render(sim.getHudSnapshot());
  });

  const startGame = (): void => {
    sim.startGame();
    hud.render(sim.getHudSnapshot());
  };

  const restartGame = (): void => {
    sim.startGame();
    hud.render(sim.getHudSnapshot());
  };

  hud = new HudController(sim, audio, startGame, restartGame);

  const scene = new TrussScene();
  scene.configure(
    sim,
    audio,
    () => {
      hud.markReady();
      hud.render(sim.getHudSnapshot());
    },
    () => {
      hud.render(sim.getHudSnapshot());
    }
  );

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    width: window.innerWidth || 1280,
    height: window.innerHeight || 720,
    backgroundColor: '#08262E',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
      pixelArt: false,
    },
    scene: [scene],
  });

  // WebGL context loss resilience
  game.events.once('ready', () => {
    const canvas = game.canvas;
    if (canvas) {
      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        sim.paused = true;
      });
      canvas.addEventListener('webglcontextrestored', () => {
        sim.paused = false;
      });
    }
  });

  // Desktop keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const key = e.key.toLowerCase();

    if (sim.screen === 'title' && (key === 'enter' || key === ' ')) {
      e.preventDefault();
      void audio.initAndUnlock();
      startGame();
      return;
    }

    if ((sim.screen === 'gameover' || sim.screen === 'victory') && (key === 'enter' || key === 'r')) {
      e.preventDefault();
      void audio.initAndUnlock();
      restartGame();
      return;
    }

    if (sim.screen !== 'playing') return;

    if (key === '1') {
      sim.setTool('osteoblast');
      audio.playClick();
    } else if (key === '2') {
      sim.setTool('osteoclast');
      audio.playClick();
    } else if (key === 'q') {
      if (!sim.triggerPrimaryWorkout()) audio.playError();
    } else if (key === 'w') {
      if (!sim.triggerSecondaryWorkout()) audio.playError();
    } else if (key === 'e') {
      if (!sim.triggerVitDBoost()) audio.playError();
    } else if (key === 'm') {
      audio.toggleMute();
    }
    hud.render(sim.getHudSnapshot());
  });

  // Expose typed window.game handle for deterministic playtesting
  const handle: GameHandle = {
    get state() {
      return {
        screen: sim.screen,
        score: Math.floor(sim.score),
        lives: sim.density >= 25 ? 1 : 0,
        density: Math.round(sim.density),
        calcium: Math.floor(sim.calcium),
        vitD: Math.floor(sim.vitD),
        cycle: sim.cycleIndex + 1,
        environment: sim.currentCycle.environment,
        tool: sim.tool,
        droughtActive: sim.droughtActive,
        player: { x: 0.5, y: 0.5, tool: sim.tool },
      };
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.ceil(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        sim.step(dt);
      }
      hud.render(sim.getHudSnapshot());
    },
    pause() {
      sim.paused = true;
    },
    resume() {
      sim.paused = false;
    },
    start() {
      startGame();
    },
    restart() {
      restartGame();
    },
  };

  window.game = handle;
}

void bootstrap();
