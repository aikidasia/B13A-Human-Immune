import Phaser from 'phaser';
import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { CardiacAudio } from './audio';
import { HudController } from './hud';
import { PacemakerScene } from './scenes/PacemakerScene';
import { CardiacSim } from './simulation';

interface SavedRecord {
  highScore: number;
  bestStreak: number;
}

async function boot(): Promise<void> {
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Continue with fallback fonts if browser font API rejects
    }
  }

  const sim = new CardiacSim();
  const audio = new CardiacAudio();
  audio.preload().catch(() => {});

  // Hydrate persistent high score safely
  try {
    const saved = await loadState<SavedRecord>('dual_loop_pacemaker_best', {
      highScore: 0,
      bestStreak: 0,
    });
    if (saved && Number.isFinite(saved.highScore)) {
      sim.highScore = Math.max(0, saved.highScore);
    }
    if (saved && Number.isFinite(saved.bestStreak)) {
      sim.bestStreak = Math.max(0, saved.bestStreak);
    }
  } catch {
    // Non-fatal storage fallback
  }

  const startOrRestart = () => {
    audio.unlockAndStartBgm();
    sim.resetRun();
    hud.sync(sim);
  };

  const hud = new HudController({
    onPlay: startOrRestart,
    onRestart: startOrRestart,
    onSA: () => {
      audio.unlockAndStartBgm();
      sim.triggerSA();
    },
    onAV: () => {
      audio.unlockAndStartBgm();
      sim.triggerAV();
    },
    onFib: () => {
      audio.unlockAndStartBgm();
      sim.clearFibrillation();
    },
    onToggleMute: () => audio.toggleMute(),
  });

  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    parent: 'game-root',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#060b14',
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: '100%',
      height: '100%',
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [PacemakerScene],
    callbacks: {
      preBoot: (game) => {
        game.registry.set('sim', sim);
        game.registry.set('audio', audio);
        game.registry.set('hud', hud);
      },
    },
  };

  const game = new Phaser.Game(config);

  // Handle WebGL context loss gracefully
  game.events.once('ready', () => {
    const canvas = game.canvas;
    if (canvas) {
      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
      });
    }
  });

  // Expose typed window.game handle for deterministic testing & debugging
  window.game = {
    get state() {
      return sim.getPublicState();
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        sim.step(dt);
      }
      hud.sync(sim);
    },
    pause() {
      game.scene.pause('PacemakerScene');
    },
    resume() {
      game.scene.resume('PacemakerScene');
    },
    triggerSA() {
      sim.triggerSA();
      hud.sync(sim);
    },
    triggerAV() {
      sim.triggerAV();
      hud.sync(sim);
    },
    triggerFib() {
      const ok = sim.clearFibrillation();
      hud.sync(sim);
      return ok;
    },
    startGame() {
      startOrRestart();
    },
    restartGame() {
      startOrRestart();
    },
  };

  // Persist high score on tab hide
  window.addEventListener('pagehide', () => {
    if (sim.highScore > 0) {
      saveState('dual_loop_pacemaker_best', {
        highScore: sim.highScore,
        bestStreak: sim.bestStreak,
      }).catch(() => {});
    }
  });
}

boot();
