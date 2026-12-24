import Phaser from 'phaser';
import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { AudioController } from './audioManager';
import { DEFAULT_SAVE } from './config';
import { HelixScene } from './scenes/HelixScene';
import { SaveData } from './types';
import { HudController } from './ui';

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

async function bootstrap(): Promise<void> {
  // Wait briefly for offline @font-face fonts to be ready
  if (document.fonts?.ready) {
    await Promise.race([
      document.fonts.ready,
      new Promise((resolve) => setTimeout(resolve, 600)),
    ]);
  }

  // Hydrate persistent save data safely
  const rawSave = await loadState<Partial<SaveData>>('helix_pit_crew_records', DEFAULT_SAVE);
  const saveRecord: SaveData = {
    schemaVersion: 1,
    highScore: Number.isFinite(rawSave?.highScore) ? Math.max(0, Number(rawSave.highScore)) : 0,
    bestCycle: Number.isFinite(rawSave?.bestCycle) ? Math.max(1, Number(rawSave.bestCycle)) : 1,
    totalRepairs: Number.isFinite(rawSave?.totalRepairs) ? Math.max(0, Number(rawSave.totalRepairs)) : 0,
  };

  const audio = new AudioController();
  void audio.preload();

  const scene = new HelixScene();

  const hud = new HudController({
    onStart: () => scene.startGame(),
    onRestart: () => scene.startGame(),
    onSelectTool: (tool) => scene.selectTool(tool),
    onShield: () => scene.triggerShield(),
    onVent: () => scene.tapThermalVent(),
    onToggleMute: () => audio.toggleMute(),
  });
  hud.setMuted(audio.isMuted());

  const persistRecord = (score: number, cycle: number, repairs: number) => {
    saveRecord.highScore = Math.max(saveRecord.highScore, Math.floor(score));
    saveRecord.bestCycle = Math.max(saveRecord.bestCycle, cycle);
    saveRecord.totalRepairs = Math.max(saveRecord.totalRepairs, repairs);
    void saveState('helix_pit_crew_records', saveRecord);
  };

  scene.configure(audio, hud, saveRecord.highScore, persistRecord);

  registerAutoSave(
    () => {
      const snap = scene.getStateSnapshot();
      saveRecord.highScore = Math.max(saveRecord.highScore, snap.highScore);
      saveRecord.bestCycle = Math.max(saveRecord.bestCycle, snap.cycle);
      return { helix_pit_crew_records: saveRecord };
    },
    { intervalMs: 12000 },
  );

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#040814',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    callbacks: {
      postBoot: (g) => {
        enableTileSpriteHardwareRepeat(g);
        const canvas = g.canvas;
        if (canvas) {
          canvas.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
            scene.pause();
          });
          canvas.addEventListener('webglcontextrestored', () => {
            scene.resume();
          });
        }
      },
    },
    scene: [scene],
  });

  // Expose typed window.game handle for deterministic inspection & playtesting
  window.game = {
    get state() {
      return scene.getStateSnapshot();
    },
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
    selectTool(tool) {
      scene.selectTool(tool);
    },
    triggerShield() {
      scene.triggerShield();
    },
    tapThermalVent() {
      scene.tapThermalVent();
    },
    triggerHazardForTest(kind) {
      scene.triggerHazardForTest(kind);
    },
  };

  // Prevent unused variable warning while keeping reference alive
  void game;
}

void bootstrap();
