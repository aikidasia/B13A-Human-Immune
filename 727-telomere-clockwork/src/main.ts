import Phaser from 'phaser';
import { AudioSystem } from './audio';
import { LabScene } from './scenes/LabScene';
import { TissueSimulation } from './simulation';
import type { GameHandle, ToolId } from './types';
import { HudController } from './ui';

async function boot(): Promise<void> {
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const audio = new AudioSystem();
  void audio.preload();

  const sim = new TissueSimulation();
  sim.on('sfx', (name) => audio.play(name));

  const hud = new HudController(sim, audio);

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    backgroundColor: '#061217',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
      width: window.innerWidth,
      height: window.innerHeight,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [LabScene],
  });

  // Pass simulation instance into LabScene cleanly once booted
  game.scene.start('LabScene', {
    sim,
    onReady: () => {
      hud.markSceneReady();
      sim.emitHud();
    },
  });

  // First-gesture audio unlock on canvas/document
  const unlockOnce = (): void => {
    audio.unlockAndStartBgm();
    window.removeEventListener('pointerdown', unlockOnce);
    window.removeEventListener('keydown', unlockOnce);
  };
  window.addEventListener('pointerdown', unlockOnce, { passive: true });
  window.addEventListener('keydown', unlockOnce, { passive: true });

  // Keyboard shortcuts
  window.addEventListener('keydown', (e: KeyboardEvent) => {
    if (e.repeat) return;
    if (e.key === '1') sim.selectTool('repair');
    else if (e.key === '2') sim.selectTool('autophagy');
    else if (e.key === '3') sim.selectTool('senolytic');
    else if (e.key === '4') sim.selectTool('burst');
    else if (e.code === 'Space') {
      if (sim.screen === 'playing') {
        e.preventDefault();
        sim.togglePause();
      }
    } else if (e.key === 'f' || e.key === 'F') {
      sim.toggleSpeed();
    } else if (e.key === 'm' || e.key === 'M') {
      audio.toggleMute();
    }
  });

  // Handle WebGL context loss gracefully
  game.canvas?.addEventListener('webglcontextlost', (ev) => {
    ev.preventDefault();
    sim.setPaused(true);
  });

  // Expose deterministic window.game debug & playtest handle
  const handle: GameHandle = {
    get state() {
      const snap = sim.getSnapshot();
      return {
        screen: snap.screen,
        score: snap.score,
        lives: snap.stability,
        decade: snap.decade,
        age: snap.age,
        energy: snap.energy,
        stability: snap.stability,
        healthyCount: snap.healthyCount,
        senescentCount: snap.senescentCount,
        rogueCount: snap.rogueCount,
        probeCount: snap.probeCount,
        selectedTool: snap.selectedTool,
        paused: snap.paused,
        player: { x: Math.round(window.innerWidth * 0.5), y: Math.round(window.innerHeight * 0.5) },
      };
    },
    sim(seconds: number): void {
      const stepSize = 1 / 60;
      const steps = Math.max(1, Math.round(seconds / stepSize));
      for (let i = 0; i < steps; i++) {
        sim.step(stepSize);
      }
      sim.emitHud();
    },
    pause(): void {
      sim.setPaused(true);
    },
    resume(): void {
      sim.setPaused(false);
    },
    start(): void {
      sim.startNewRun();
    },
    restart(): void {
      sim.startNewRun();
    },
    selectTool(tool: ToolId): void {
      sim.selectTool(tool);
    },
    useToolAtCell(cellId: number): boolean {
      return sim.useToolAtCell(cellId);
    },
    triggerDecadeEnd(): void {
      sim.completeDecade();
    },
  };

  window.game = handle;
}

void boot();
