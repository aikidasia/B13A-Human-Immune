import Phaser from 'phaser';
import { GameScene } from './scenes/GameScene';
import { bindHudAndOverlays } from './ui';
import { gameAudio } from './audio';
import { ReceptorType } from './types';

async function boot(): Promise<void> {
  // Wait for custom Chakra Petch fonts to be ready before canvas text draws
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Fallback safely
    }
  }

  // Kick off audio preload in background
  void gameAudio.init();

  const gameScene = new GameScene();
  bindHudAndOverlays(gameScene);

  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    parent: 'game-container',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#06091a',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [gameScene],
  };

  const game = new Phaser.Game(config);

  // Handle WebGL context loss gracefully
  game.events.once('ready', () => {
    const canvas = game.canvas;
    if (canvas) {
      canvas.addEventListener('webglcontextlost', (ev) => {
        ev.preventDefault();
        gameScene.pauseGame();
      });
      canvas.addEventListener('webglcontextrestored', () => {
        gameScene.resumeGame();
      });
    }
  });

  // Expose deterministic window.game debug/playtest handle
  window.game = {
    get state() {
      const snap = gameScene.getHudSnapshot();
      return {
        screen: snap.screen,
        score: snap.score,
        lives: snap.floraTime > 0 ? 1 : 0,
        round: snap.round,
        bugsRemaining: snap.bugsRemaining,
        floraTime: Math.round(snap.floraTime * 10) / 10,
        selectedReceptor: snap.selectedReceptor,
        antibioticCharge: Math.round(snap.antibioticCharge),
        player: {
          x: 135,
          y: 430,
          aimAngle: Math.round(gameScene.aimAngle * 100) / 100,
          aimPower: Math.round(gameScene.aimPower * 100) / 100,
        },
      };
    },
    sim(seconds: number) {
      gameScene.sim(seconds);
    },
    pause() {
      gameScene.pauseGame();
    },
    resume() {
      gameScene.resumeGame();
    },
    startGame() {
      gameScene.startNewGame();
    },
    selectReceptor(type: ReceptorType) {
      gameScene.selectReceptor(type);
    },
    triggerAntibiotic() {
      gameScene.triggerAntibiotic();
    },
    launchAt(angleRad: number, powerRatio?: number) {
      gameScene.launchAt(angleRad, powerRatio);
    },
  };
}

void boot();
