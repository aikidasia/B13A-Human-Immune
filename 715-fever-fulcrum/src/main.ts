import Phaser from 'phaser';
import { SoundController } from './audio';
import { ArenaScene } from './scenes/ArenaScene';
import { HudController } from './ui';
import type { GameHandle } from './types';

async function bootstrap(): Promise<void> {
  // Ensure offline OFL fonts are loaded before drawing canvas/HUD text
  try {
    await document.fonts.ready;
  } catch {
    // Fallback gracefully if fonts API unavailable
  }

  const sound = new SoundController();
  void sound.init();

  const arenaScene = new ArenaScene();

  const hud = new HudController({
    onStart: () => arenaScene.startNewGame(),
    onRestart: () => arenaScene.startNewGame(),
    onContinueEndless: () => arenaScene.continueEndless(),
    onSetTargetTemp: (t) => arenaScene.setTargetTemp(t, true),
    onFeverBreak: () => arenaScene.triggerFeverBreak(false),
    onToggleMute: () => sound.toggleMute(),
  });
  hud.setMutedLabel(sound.isMuted());

  arenaScene.configure(
    sound,
    (snap) => hud.render(snap),
    () => hud.setSceneReady()
  );

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#16060b',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [arenaScene],
  });

  // Mouse wheel thermostat dialing
  window.addEventListener(
    'wheel',
    (e) => {
      if (arenaScene.screen !== 'playing') return;
      e.preventDefault();
      const step = e.deltaY < 0 ? 0.2 : -0.2;
      arenaScene.nudgeTargetTemp(step);
    },
    { passive: false }
  );

  // Quick mute shortcut (M)
  window.addEventListener('keydown', (e) => {
    if (e.key === 'm' || e.key === 'M') {
      const muted = sound.toggleMute();
      hud.setMutedLabel(muted);
    }
  });

  // Handle WebGL context loss safely
  game.canvas?.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    arenaScene.paused = true;
  });
  game.canvas?.addEventListener('webglcontextrestored', () => {
    arenaScene.paused = false;
  });

  // Deterministic window.game handle for pf-inspect and pf-playtest
  const handle: GameHandle = {
    get state() {
      return arenaScene.getDebugState();
    },
    sim(seconds: number) {
      const dt = 1 / 60;
      const steps = Math.max(1, Math.round(seconds / dt));
      for (let i = 0; i < steps; i++) {
        arenaScene.stepSimulation(dt);
      }
    },
    pause() {
      arenaScene.paused = true;
    },
    resume() {
      arenaScene.paused = false;
    },
    setTargetTemp(temp: number) {
      arenaScene.setTargetTemp(temp, false);
    },
    triggerFeverBreak() {
      return arenaScene.triggerFeverBreak(false);
    },
  };

  window.game = handle;
}

void bootstrap();
