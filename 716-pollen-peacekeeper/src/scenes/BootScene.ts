import Phaser from 'phaser';
import { gameAudio } from '../audio';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  preload(): void {
    this.load.image('vascular_bg', 'assets/backgrounds/vascular_bg.png');
    this.load.image('mast_cell', 'assets/sprites/mast_cell.png');
    this.load.image('mast_cell_calm', 'assets/sprites/mast_cell_calm.png');
    this.load.image('mast_cell_alarm', 'assets/sprites/mast_cell_alarm.png');
    this.load.image('pollen', 'assets/sprites/pollen.png');
    this.load.image('peanut', 'assets/sprites/peanut.png');
    this.load.image('dander', 'assets/sprites/dander.png');
    this.load.image('pathogen', 'assets/sprites/pathogen.png');
    this.load.image('helminth', 'assets/sprites/helminth.png');
  }

  create(): void {
    // Generate small procedural particle textures once across restarts
    if (!this.textures.exists('soft_dot')) {
      const canvasTex = this.textures.createCanvas('soft_dot', 32, 32);
      if (canvasTex) {
        const ctx = canvasTex.getContext();
        const grad = ctx.createRadialGradient(16, 16, 1, 16, 16, 15);
        grad.addColorStop(0, 'rgba(255,255,255,1)');
        grad.addColorStop(0.45, 'rgba(255,255,255,0.7)');
        grad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 32, 32);
        canvasTex.refresh();
      }
    }

    if (!this.textures.exists('sparkle_star')) {
      const canvasTex = this.textures.createCanvas('sparkle_star', 32, 32);
      if (canvasTex) {
        const ctx = canvasTex.getContext();
        ctx.translate(16, 16);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const r = i % 2 === 0 ? 14 : 4;
          const a = (i * Math.PI) / 4;
          const x = Math.cos(a) * r;
          const y = Math.sin(a) * r;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fill();
        canvasTex.refresh();
      }
    }

    // Kick off audio loading in the background
    void gameAudio.init();

    // Explicitly load OFL fonts so Canvas text uses them from the very first frame
    const fontsReady = document.fonts
      ? Promise.all([
          document.fonts.load('400 36px "LilitaOne"'),
          document.fonts.load('400 16px "VarelaRound"'),
          document.fonts.ready,
        ]).catch(() => undefined)
      : Promise.resolve();
    fontsReady.then(() => {
      this.scene.start('GameScene');
    });
  }
}
