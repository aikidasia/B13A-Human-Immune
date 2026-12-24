import Phaser from 'phaser';
import { HepaticAudio } from './audio';
import { HepaticScene } from './scenes/HepaticScene';
import { ToolType } from './types';
import { HudController } from './ui';

async function boot(): Promise<void> {
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed if fonts fail
    }
  }

  const audio = new HepaticAudio();
  void audio.preload();

  const scene = new HepaticScene();

  const hud = new HudController({
    onStartSector: (sectorIndex: number) => {
      scene.startSector(sectorIndex);
    },
    onSelectTool: (tool: ToolType) => {
      scene.selectTool(tool);
    },
    onStepCycle: () => {
      scene.triggerStepCycle();
    },
    onRestart: () => {
      scene.startSector(scene.sim.sectorIndex);
    },
    onToggleMute: () => audio.toggleMute(),
  });

  hud.setReady(false);
  hud.setMuteLabel(audio.isMuted());

  scene.bindExternal(audio, hud, () => {
    hud.setReady(true);
  });

  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    parent: 'game-container',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#120c16',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
      powerPreference: 'high-performance',
    },
    scene: [scene],
  };

  const game = new Phaser.Game(config);

  const canvas = game.canvas;
  if (canvas) {
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      scene.setPaused(true);
    });
    canvas.addEventListener('webglcontextrestored', () => {
      scene.setPaused(false);
    });
  }

  window.game = {
    get state() {
      return scene.sim.getSnapshot();
    },
    sim(seconds: number) {
      scene.advanceDeterministic(seconds);
    },
    pause() {
      scene.setPaused(true);
    },
    resume() {
      scene.setPaused(false);
    },
    startSector(index = 0) {
      scene.startSector(index);
    },
    selectTool(tool: ToolType) {
      scene.selectTool(tool);
    },
    placeAt(row: number, col: number) {
      return scene.tryPlace(row, col);
    },
    stepCycle() {
      scene.triggerStepCycle();
    },
  };
}

void boot();
