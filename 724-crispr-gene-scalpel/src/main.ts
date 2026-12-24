import Phaser from 'phaser';
import { HelixScene } from './scenes/HelixScene';
import { GameUi } from './ui';
import { sound } from './audio';
import { DEFAULT_SAVE, loadRecords, recordRunOutcome, savePreferredGear } from './storage';
import type { GearId, SaveData } from './types';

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
  // Ensure offline ChakraPetch font is loaded before Phaser draws canvas text
  try {
    await document.fonts.ready;
  } catch {
    // Ignore if FontFaceSet is unavailable
  }

  let records: SaveData = { ...DEFAULT_SAVE };
  let selectedGear: GearId = records.preferredGear;
  let sceneRef!: HelixScene;

  const ui = new GameUi({
    onSelectGear: (gear) => {
      selectedGear = gear;
      sceneRef?.setGear(gear);
      void savePreferredGear(records, gear).then((next) => {
        records = next;
      });
    },
    onStartRun: () => {
      sceneRef?.startRun(selectedGear);
    },
    onInputBase: (base) => {
      sceneRef?.inputBase(base);
    },
    onCutOrSplice: () => {
      sceneRef?.triggerCutOrSplice();
    },
    onPulseClear: () => {
      sceneRef?.triggerPulseClear();
    },
    onTogglePause: () => {
      const phase = sceneRef?.getDebugState().phase;
      sceneRef?.setPaused(phase !== 'paused');
    },
    onReturnToGearLab: () => {
      sceneRef?.returnToTitle();
    },
  });

  // Load persistent records asynchronously
  void loadRecords().then((loaded) => {
    records = loaded;
    selectedGear = loaded.preferredGear;
    ui.setSelectedGear(selectedGear);
    ui.updateRecords(records);
    sceneRef?.setGear(selectedGear);
  });

  // Preload audio buffers in background
  void sound.preload();

  sceneRef = new HelixScene({
    onReady: () => {
      sceneRef.setGear(selectedGear);
      ui.setReady();
    },
    onHudUpdate: (snap) => {
      ui.updateHud(snap);
    },
    onGameOver: (stats) => {
      ui.showGameOver(stats);
      void recordRunOutcome(
        records,
        stats.score,
        stats.purity,
        stats.rank,
        stats.genesRepaired,
        stats.victory,
      ).then((next) => {
        records = next;
        ui.updateRecords(records);
      });
    },
    onPauseChanged: (paused) => {
      ui.setPaused(paused);
    },
  });

  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    parent: 'game-container',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#041019',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    callbacks: {
      postBoot: (game) => {
        enableTileSpriteHardwareRepeat(game);
        const canvas = game.canvas;
        if (canvas) {
          canvas.addEventListener('webglcontextlost', (ev) => {
            ev.preventDefault();
          });
        }
      },
    },
    scene: [sceneRef],
  };

  new Phaser.Game(config);

  // Register deterministic window.game debug & playtest handle
  window.game = {
    get state() {
      return sceneRef.getDebugState();
    },
    sim(seconds: number) {
      const step = 1 / 60;
      let remaining = Math.max(0, seconds);
      while (remaining > 0) {
        const dt = Math.min(step, remaining);
        sceneRef.stepSimulation(dt);
        remaining -= dt;
      }
    },
    pause() {
      sceneRef.setPaused(true);
    },
    resume() {
      sceneRef.setPaused(false);
    },
    startRun(gear?: GearId) {
      if (gear) {
        selectedGear = gear;
        ui.setSelectedGear(gear);
      }
      sceneRef.startRun(selectedGear);
    },
    inputBase(base) {
      sceneRef.inputBase(base);
    },
    triggerCutOrSplice() {
      sceneRef.triggerCutOrSplice();
    },
    triggerPulseClear() {
      sceneRef.triggerPulseClear();
    },
  };
}

void boot();
