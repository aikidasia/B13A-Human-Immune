import Phaser from 'phaser';
import { MAX_UPGRADE_LEVEL, UPGRADE_DEFS, getUpgradeCost } from './config';
import { gameAudio } from './audio';
import { bindAutoSave, loadPlayerSave, persistPlayerSave } from './storage';
import { GameUI } from './ui';
import { SarcomereScene } from './scenes/SarcomereScene';
import type { ChallengeId, SaveData, UpgradeLevels } from './types';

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
      f.u0 === 0 && f.v0 === 1 && f.u1 === 1 && f.v1 === 0;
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

  const save: SaveData = await loadPlayerSave();
  void gameAudio.preload();

  const scene = new SarcomereScene();
  let paused = false;

  const ui = new GameUI(save, {
    onStartTrial: () => {
      gameAudio.unlockAndStartBgm();
      gameAudio.playUi();
      ui.showPlaying(save.selectedChallenge);
      scene.startTrial(save.selectedChallenge, save.fastTwitchPct, save.upgrades);
    },
    onSelectChallenge: (id: ChallengeId) => {
      gameAudio.playUi();
      save.selectedChallenge = id;
      ui.updateSave(save);
      void persistPlayerSave(save);
    },
    onChangeFiberMix: (fastPct: number) => {
      save.fastTwitchPct = fastPct;
      ui.updateSave(save);
    },
    onBuyUpgrade: (key: keyof UpgradeLevels) => {
      const def = UPGRADE_DEFS.find((d) => d.key === key);
      if (!def) return;
      const lvl = save.upgrades[key];
      if (lvl >= MAX_UPGRADE_LEVEL) return;
      const cost = getUpgradeCost(def, lvl);
      if (save.bioPoints < cost) return;

      save.bioPoints -= cost;
      save.upgrades[key] = lvl + 1;
      gameAudio.unlockAndStartBgm();
      gameAudio.playAtp();
      ui.updateSave(save);
      void persistPlayerSave(save);
    },
    onReturnToSetup: () => {
      gameAudio.playUi();
      scene.stopToTitle();
      ui.showTitle();
    },
    onRetryTrial: () => {
      gameAudio.unlockAndStartBgm();
      gameAudio.playUi();
      ui.showPlaying(save.selectedChallenge);
      scene.startTrial(save.selectedChallenge, save.fastTwitchPct, save.upgrades);
    },
    onToggleMute: () => {
      return gameAudio.toggleMute();
    },
    onPull: () => scene.triggerCalciumPull(),
    onFlush: () => scene.triggerCapillaryFlush(),
    onStabilize: () => scene.triggerAtpStabilize(),
  });

  ui.setMuteLabel(gameAudio.isMuted());

  scene.setCallbacks({
    onHudUpdate: (snap) => ui.updateHud(snap),
    onAlert: (text, kind, durationMs) => ui.showAlert(text, kind, durationMs),
    onTrialComplete: (summary) => {
      save.bioPoints += summary.earnedBioPoints;
      if (summary.score > (save.bestScores[summary.challengeId] || 0)) {
        save.bestScores[summary.challengeId] = summary.score;
      }
      if (summary.victory && !save.completedChallenges.includes(summary.challengeId)) {
        save.completedChallenges.push(summary.challengeId);
      }
      void persistPlayerSave(save);
      ui.updateSave(save);
      ui.showSummary(summary);
    },
    onReady: () => {
      ui.showTitle();
    },
  });

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-root',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#0c0d1f',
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
        g.canvas?.addEventListener('webglcontextlost', (e) => {
          e.preventDefault();
        });
      },
    },
    scene: [scene],
  });

  bindAutoSave(() => save);

  // Expose deterministic window.game debug & playtest handle
  window.game = {
    get state() {
      return {
        screen: scene.screen,
        challenge: scene.challengeId,
        score: Math.round(scene.score),
        lives: scene.lives,
        atp: Math.round(scene.atp),
        lactate: Math.round(scene.lactate),
        progressPct: Math.round(scene.getProgressPct()),
        fastTwitchPct: save.fastTwitchPct,
        bioPoints: save.bioPoints,
        player: {
          x: Math.round(scene.playerX),
          y: Math.round(scene.playerY),
          vx: Math.round(scene.playerVx),
          vy: Math.round(scene.playerVy),
          grounded: scene.grounded,
        },
      };
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        scene.stepSim(dt);
      }
    },
    pause() {
      if (!paused) {
        paused = true;
        game.scene.pause('SarcomereScene');
      }
    },
    resume() {
      if (paused) {
        paused = false;
        game.scene.resume('SarcomereScene');
      }
    },
    startTrial(challenge?: ChallengeId) {
      if (challenge) save.selectedChallenge = challenge;
      ui.showPlaying(save.selectedChallenge);
      scene.startTrial(save.selectedChallenge, save.fastTwitchPct, save.upgrades);
    },
    triggerPull() {
      scene.triggerCalciumPull();
    },
    triggerFlush() {
      scene.triggerCapillaryFlush();
    },
    triggerStabilize() {
      scene.triggerAtpStabilize();
    },
  };
}

void boot();
