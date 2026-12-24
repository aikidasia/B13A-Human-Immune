import Phaser from 'phaser';
import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { PlantAudio } from './audio';
import { PlantHud } from './hud';
import { PlantScene } from './scenes/PlantScene';
import { PlantSimulation } from './simulation';
import type { SaveData } from './types';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  bestScore: 0,
  bestShift: 1,
  muted: false,
};

async function bootstrap(): Promise<void> {
  // Wait for local OFL fonts so Canvas/Phaser typography renders crisply
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // ignore
    }
  }

  const rawSave = await loadState<Partial<SaveData>>('proton_turbine_records', DEFAULT_SAVE);
  const bestScore = Number.isFinite(rawSave?.bestScore) ? Number(rawSave.bestScore) : 0;
  const muted = Boolean(rawSave?.muted);

  const sim = new PlantSimulation(bestScore);
  const audio = new PlantAudio(muted);
  void audio.preload();

  let lastSavedBest = bestScore;
  let sceneRef: PlantScene | null = null;

  const hud = new PlantHud({
    onStart: () => {
      audio.unlockAndStartBgm();
      audio.play('click');
      sim.resetRun('playing');
      syncAll();
    },
    onRestart: () => {
      audio.unlockAndStartBgm();
      audio.play('click');
      sim.resetRun('playing');
      syncAll();
    },
    onTogglePause: () => {
      sceneRef?.handleAction('pause');
    },
    onToggleMute: () => {
      const isMuted = audio.toggleMute();
      hud.setMuted(isMuted);
      void saveState('proton_turbine_records', {
        schemaVersion: 1,
        bestScore: Math.floor(sim.bestScore),
        bestShift: sim.shift,
        muted: isMuted,
      });
    },
  });
  hud.setMuted(audio.isMuted());

  const syncAll = () => {
    const snap = sim.getSnapshot();
    hud.sync(snap, sim.demandHistory, sim.atpHistory);
    if (window.game) {
      window.game.state = snap;
    }
    if (snap.bestScore > lastSavedBest) {
      lastSavedBest = snap.bestScore;
      void saveState('proton_turbine_records', {
        schemaVersion: 1,
        bestScore: lastSavedBest,
        bestShift: sim.shift,
        muted: audio.isMuted(),
      });
    }
  };

  registerAutoSave(
    () => ({
      proton_turbine_records: {
        schemaVersion: 1,
        bestScore: Math.floor(sim.bestScore),
        bestShift: sim.shift,
        muted: audio.isMuted(),
      },
    }),
    { intervalMs: 12000 }
  );

  const plantScene = new PlantScene();
  sceneRef = plantScene;
  plantScene.configure(
    sim,
    audio,
    () => {
      hud.setReady();
      syncAll();
    },
    syncAll
  );

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    backgroundColor: '#09061a',
    width: window.innerWidth,
    height: window.innerHeight,
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [plantScene],
  });

  // Handle WebGL context loss gracefully
  game.canvas?.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
  });

  // Expose deterministic handle for automated playtesting & debugging
  window.game = {
    state: sim.getSnapshot(),
    sim(seconds: number) {
      const stepSize = 1 / 60;
      const steps = Math.max(1, Math.round(seconds / stepSize));
      for (let i = 0; i < steps; i++) {
        sim.step(stepSize);
      }
      syncAll();
    },
    start() {
      sim.resetRun('playing');
      syncAll();
    },
    restart() {
      sim.resetRun('playing');
      syncAll();
    },
    pause() {
      if (sim.screen === 'playing') {
        sim.screen = 'paused';
        syncAll();
      }
    },
    resume() {
      if (sim.screen === 'paused') {
        sim.screen = 'playing';
        syncAll();
      }
    },
    triggerAction(action: string) {
      sceneRef?.handleAction(action);
    },
  };

  syncAll();
}

void bootstrap();
