import Phaser from 'phaser';
import { FortressScene } from './scenes/FortressScene';
import { HudController } from './hud';
import type { ActionId, BiomeId, UpgradeId } from './types';

function enableTileSpriteHardwareRepeat(game: Phaser.Game): void {
  const nodes = (game.renderer as any)?.renderNodes;
  const submitter = nodes?.getNode?.('SubmitterTileSprite');
  const texturer = nodes?.getNode?.('TexturerTileSprite');
  if (!submitter || !texturer || texturer._hwRepeatPatched) return;
  texturer._hwRepeatPatched = true;
  const origRun = texturer.run;
  texturer.run = function (this: any, ctx: any, go: any, el: any) {
    origRun.call(this, ctx, go, el);
    const f = this.frame;
    const glTex = f?.source?.glTexture;
    const hwRepeat =
      !go.isCropped &&
      glTex?.wrapS === Phaser.Textures.WrapMode.REPEAT &&
      glTex?.wrapT === Phaser.Textures.WrapMode.REPEAT &&
      f.u0 === 0 &&
      f.v0 === 1 &&
      f.u1 === 1 &&
      f.v1 === 0;
    submitter._renderOptions.wrapFrame = !hwRepeat;
    if (hwRepeat) {
      const q = this.uvMatrix.quad;
      q[1] = 1 - q[1];
      q[3] = 1 - q[3];
      q[5] = 1 - q[5];
      q[7] = 1 - q[7];
    }
  };
}

async function boot(): Promise<void> {
  if (document.fonts?.ready) {
    await document.fonts.ready;
  }

  // Initialize DOM HUD controller
  new HudController();

  const scene = new FortressScene();

  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    parent: 'game-root',
    width: window.innerWidth || 1280,
    height: window.innerHeight || 720,
    backgroundColor: '#3a1c0f',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    callbacks: {
      postBoot: (game: Phaser.Game) => {
        enableTileSpriteHardwareRepeat(game);
        const canvas = game.canvas;
        if (canvas) {
          canvas.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
          });
        }
      },
    },
    scene: [scene],
  };

  new Phaser.Game(config);

  // Register deterministic window.game handle
  window.game = {
    state: scene.getSnapshot(),
    sim(seconds: number) {
      scene.sim(seconds);
    },
    pause() {
      scene.pause();
    },
    resume() {
      scene.resume();
    },
    startGame() {
      scene.startGame();
    },
    restartGame() {
      scene.restartGame();
    },
    selectBiome(id: BiomeId) {
      scene.selectBiome(id);
    },
    performAction(action: ActionId, biomeId?: BiomeId) {
      return scene.performAction(action, biomeId);
    },
    chooseUpgrade(id: UpgradeId) {
      scene.chooseUpgrade(id);
    },
    continueEndless() {
      scene.continueEndless();
    },
  };
}

void boot();
