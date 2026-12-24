import Phaser from 'phaser';
import { TOOL_ORDER } from './config';
import { ReceptorSimulation } from './simulation';
import { AudioController } from './audio';
import { HudController } from './hud';
import { ParkScene } from './scenes/ParkScene';

async function boot(): Promise<void> {
  // Ensure offline OFL fonts are ready before rendering Canvas/WebGL typography
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // ignore
    }
  }

  const sim = new ReceptorSimulation();
  const audio = new AudioController();
  void audio.preload();

  const hud = new HudController(sim, audio);
  const parkScene = new ParkScene();
  parkScene.bindContext(sim, audio, () => {
    hud.setSceneReady();
    hud.sync();
  });

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    backgroundColor: '#F7F3EC',
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: window.innerWidth,
      height: window.innerHeight,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [parkScene],
  });

  // Handle WebGL context loss gracefully
  game.events.once('ready', () => {
    const canvas = game.canvas;
    if (canvas) {
      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
      });
    }
  });

  // Main simulation & HUD sync loop tied to Phaser's step
  game.events.on('step', (_time: number, delta: number) => {
    sim.step(delta / 1000);
    hud.sync();
  });

  // Keyboard shortcuts (1-5 tools, P/Escape pause, M mute, Enter/Space start)
  window.addEventListener('keydown', (e) => {
    if (e.key >= '1' && e.key <= '5') {
      const idx = Number(e.key) - 1;
      const kind = TOOL_ORDER[idx];
      if (kind) {
        audio.unlockAndStartBgm();
        if (kind === 'spike') sim.triggerQuickSpike();
        else sim.selectTool(kind);
      }
    } else if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
      if (sim.screen === 'playing') sim.pause();
      else if (sim.screen === 'paused') sim.resume();
    } else if (e.key === 'm' || e.key === 'M') {
      audio.toggleMute();
    } else if ((e.key === 'Enter' || e.key === ' ') && sim.screen === 'title') {
      audio.unlockAndStartBgm();
      sim.start();
    }
  });

  // Expose deterministic window.game handle for playtesting & inspection
  window.game = {
    get state() {
      return sim.getPublicState();
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.ceil(seconds / 0.05));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        sim.step(dt);
      }
      hud.sync();
    },
    pause() {
      sim.pause();
    },
    resume() {
      sim.resume();
    },
    start() {
      sim.start();
    },
    restart() {
      sim.reset(false);
    },
    selectTool(kind) {
      sim.selectTool(kind);
    },
    interactSlot(slotId: number) {
      const res = sim.interactSlot(slotId);
      hud.sync();
      return res;
    },
    triggerQuickSpike() {
      sim.triggerQuickSpike();
      hud.sync();
    },
  };
}

void boot();
