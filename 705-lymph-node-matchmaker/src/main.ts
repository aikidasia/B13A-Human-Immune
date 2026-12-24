import Phaser from 'phaser';
import { GameScene } from './scenes/GameScene';

async function boot(): Promise<void> {
  // Wait for local ChakraPetch @font-face before rendering canvas typography
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed even if font readiness rejects
    }
  }

  const container = document.getElementById('game-container') ?? document.body;

  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    parent: container,
    backgroundColor: '#040d16',
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: window.innerWidth,
      height: window.innerHeight,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [GameScene],
  };

  const game = new Phaser.Game(config);

  // Guard WebGL context loss gracefully
  game.canvas?.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
  });
}

void boot();
