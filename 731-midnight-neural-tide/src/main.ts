import Phaser from 'phaser';
import { CircadianSim } from './simulation';
import { NeuralAudio } from './audio';
import { MiniGameController } from './minigames';
import { UIManager } from './ui';
import { CortexScene } from './scenes/CortexScene';
import { type CircadianMode, type MiniGameType } from './types';

async function boot(): Promise<void> {
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Continue even if font readiness rejects
    }
  }

  const sim = new CircadianSim();
  const audio = new NeuralAudio();
  const miniGames = new MiniGameController(audio);
  const ui = new UIManager(sim, audio, miniGames);
  const cortexScene = new CortexScene();

  const processEvents = (dt: number) => {
    const events = sim.update(dt);
    for (const ev of events) {
      if (ev.type === 'overload_trigger' && ev.miniGame) {
        ui.launchMiniGame(ev.miniGame);
      } else if (ev.type === 'day_change' && ev.message) {
        audio.playRemChime();
        ui.showBanner(ev.message, false, 3.6);
      } else if (ev.type === 'caffeine_rebound' && ev.message) {
        audio.playWarningPulse();
        ui.showBanner(ev.message, true, 3.5);
      } else if (ev.type === 'game_end') {
        ui.showEndgame();
      }
    }
    ui.render(dt);
  };

  cortexScene.bindSystems(sim, audio, processEvents, (msg) => {
    ui.showBanner(msg, false, 1.8);
    ui.render(0);
  });

  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    parent: 'game-container',
    backgroundColor: '#050c1d',
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: window.innerWidth,
      height: window.innerHeight,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [cortexScene],
  };

  const phaserGame = new Phaser.Game(config);

  // Handle WebGL context loss gracefully
  phaserGame.canvas?.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
  });

  // Expose deterministic window.game handle for playtesting & inspection
  window.game = {
    get state() {
      const s = sim.state;
      return {
        screen: s.screen,
        score: s.score,
        lives: s.outcome === 'collapse' ? 0 : 1,
        player: {
          mode: s.mode,
          hours: Number(s.hours.toFixed(2)),
          focus: Number(s.focus.toFixed(1)),
          waste: Number(s.waste.toFixed(1)),
          stm: Number(s.stm.toFixed(1)),
          ltm: Number(s.ltm.toFixed(1)),
          fatigue: Number(s.fatigue.toFixed(1)),
          miniGameActive: s.miniGameActive,
        },
      };
    },
    sim(seconds: number) {
      const step = 0.05;
      let rem = Math.max(0, seconds);
      while (rem > 0) {
        const dt = Math.min(step, rem);
        processEvents(dt);
        cortexScene.renderVisuals(dt);
        rem -= dt;
      }
    },
    pause() {
      sim.setSpeed(0);
      ui.render(0);
    },
    resume() {
      if (sim.state.speed === 0) sim.setSpeed(1);
      ui.render(0);
    },
    start() {
      ui.startGame();
    },
    setMode(mode: CircadianMode) {
      ui.selectMode(mode);
    },
    useCaffeine() {
      const ok = sim.useCaffeine();
      ui.render(0);
      return ok;
    },
    useAnchor() {
      const ok = sim.useAnchor();
      ui.render(0);
      return ok;
    },
    triggerMiniGame(type?: MiniGameType) {
      ui.launchMiniGame(type ?? sim.nextMiniGameType());
    },
  };

  ui.render(0);
}

void boot();
