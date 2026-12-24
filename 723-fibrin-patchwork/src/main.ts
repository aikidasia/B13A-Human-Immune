import Phaser from 'phaser';
import { VascularAudio } from './audio';
import { VascularScene } from './scenes/VascularScene';
import { HudController } from './ui/HudController';
import type { ToolMode } from './types';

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

function boot(): void {
  const audio = new VascularAudio();
  audio.init();

  const scene = new VascularScene();
  const hud = new HudController(scene);
  scene.configure(audio, (snapshot) => hud.render(snapshot));

  document.fonts?.ready?.then(() => {
    hud.render(scene.sim.getHudSnapshot(window.matchMedia?.('(pointer: coarse)').matches ?? false));
  });

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#1b050a',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
      roundPixels: false,
    },
    callbacks: {
      postBoot: enableTileSpriteHardwareRepeat,
    },
    scene: [scene],
  });

  // Handle WebGL context loss gracefully
  game.canvas?.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
  });

  // Expose deterministic window.game debug & playtest handle
  window.game = {
    get state() {
      const s = scene.sim;
      return {
        screen: s.screen,
        score: s.score,
        lives: Math.ceil(s.bloodVolume / 25),
        shift: s.shift,
        bloodVolume: Math.round(s.bloodVolume * 10) / 10,
        pressure: Math.round(s.pressure * 10) / 10,
        energy: Math.round(s.energy * 10) / 10,
        tool: s.tool,
        breaches: s.breaches.length,
        platelets: s.platelets.length,
        strands: s.strands.length,
        rogueClots: s.rogueClots.length,
        wbcs: s.wbcs.length,
        player: {
          x: Math.round(s.cursorWorld.x),
          y: Math.round(s.cursorWorld.y),
        },
      };
    },
    sim(seconds: number) {
      scene.stepDeterministic(seconds);
    },
    pause() {
      scene.setPaused(true);
    },
    resume() {
      scene.setPaused(false);
    },
    startGame() {
      scene.startNewGame();
    },
    restart() {
      scene.startNewGame();
    },
    setTool(tool: ToolMode) {
      scene.setTool(tool);
    },
  };
}

boot();
