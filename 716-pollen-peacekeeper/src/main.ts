import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { GameScene } from './scenes/GameScene';
import type { GameStateSnapshot, LaneChoice } from './types';

const DEFAULT_SNAPSHOT: GameStateSnapshot = {
  screen: 'title',
  score: 0,
  bestScore: 0,
  lives: 5,
  patience: 100,
  maxPatience: 100,
  wave: 1,
  waveTitle: 'Spring Breeze',
  waveProgress: 0,
  waveTarget: 12,
  streak: 0,
  calmBonusActive: false,
  desensitization: 0,
  toleranceLevel: 1,
  mastSensitivity: 52,
  gateLane: 'tolerance',
  sortedCorrect: 0,
  sortedWrong: 0,
  activeParticles: 0,
  player: {
    gateLane: 'tolerance',
    toleranceLevel: 1,
    calmBonusActive: false,
  },
};

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game-root',
  width: window.innerWidth || 1280,
  height: window.innerHeight || 720,
  backgroundColor: '#2c141c',
  scale: {
    mode: Phaser.Scale.RESIZE,
    autoCenter: Phaser.Scale.NO_CENTER,
  },
  render: {
    antialias: true,
    mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
  },
  scene: [BootScene, GameScene],
};

const game = new Phaser.Game(config);

// Handle WebGL context loss gracefully
game.events.once('ready', () => {
  const canvas = game.canvas;
  if (canvas) {
    canvas.addEventListener('webglcontextlost', (ev) => {
      ev.preventDefault();
    });
  }
});

function getGameScene(): GameScene | null {
  const scene = game.scene?.getScene('GameScene') as GameScene | undefined;
  return scene && scene.scene.isActive() ? scene : null;
}

window.game = {
  get state(): GameStateSnapshot {
    const scene = getGameScene();
    return scene ? scene.getSnapshot() : DEFAULT_SNAPSHOT;
  },
  sim(seconds: number): void {
    const scene = getGameScene();
    if (!scene) return;
    const steps = Math.max(1, Math.round(seconds * 60));
    const dt = seconds / steps;
    for (let i = 0; i < steps; i++) {
      scene.stepSimulation(dt);
    }
  },
  pause(): void {
    getGameScene()?.setPaused(true);
  },
  resume(): void {
    getGameScene()?.setPaused(false);
  },
  startGame(): void {
    getGameScene()?.startNewRun();
  },
  setGate(lane: LaneChoice): void {
    getGameScene()?.setGate(lane);
  },
  triggerCalmPulse(): boolean {
    return getGameScene()?.triggerCalmPulse() ?? false;
  },
};
