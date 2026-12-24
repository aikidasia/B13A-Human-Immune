import Phaser from 'phaser';
import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { LabAudio } from './audio';
import { LabScene } from './scenes/LabScene';
import { LabUI } from './ui/LabUI';
import { SaveData } from './types';

const SAVE_KEY = 'edge_of_life_lab_v1';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  round: 1,
  rp: 0,
  score: 0,
  totalSorted: 0,
  discoveredIds: [],
  ownedPipettes: [],
};

async function hydrateSave(): Promise<SaveData> {
  try {
    const raw = await loadState<Partial<SaveData>>(SAVE_KEY, DEFAULT_SAVE);
    return {
      ...DEFAULT_SAVE,
      ...raw,
      round: Number.isFinite(raw?.round) && (raw?.round ?? 0) >= 1 ? Math.floor(raw!.round!) : 1,
      rp: Number.isFinite(raw?.rp) && (raw?.rp ?? 0) >= 0 ? Math.floor(raw!.rp!) : 0,
      score: Number.isFinite(raw?.score) && (raw?.score ?? 0) >= 0 ? Math.floor(raw!.score!) : 0,
      totalSorted:
        Number.isFinite(raw?.totalSorted) && (raw?.totalSorted ?? 0) >= 0
          ? Math.floor(raw!.totalSorted!)
          : 0,
      discoveredIds: Array.isArray(raw?.discoveredIds) ? raw.discoveredIds : [],
      ownedPipettes: Array.isArray(raw?.ownedPipettes) ? raw.ownedPipettes : [],
    };
  } catch {
    return { ...DEFAULT_SAVE };
  }
}

async function boot(): Promise<void> {
  if (document.fonts?.ready) {
    await document.fonts.ready.catch(() => undefined);
  }

  const initialSave = await hydrateSave();
  const audio = new LabAudio();
  const scene = new LabScene();

  const ui = new LabUI({
    onStart: () => scene.startLab(),
    onRunTest: (trait) => scene.runDiagnosticTest(trait, false),
    onSortTray: (tray) => scene.sortIntoTray(tray),
    onDecontaminate: () => scene.decontaminateTray(),
    onBuyPipette: (trait) => scene.buyPipette(trait),
    onNextRound: () => scene.startNextRound(),
    onToggleMute: () => audio.toggleMute(),
  });

  ui.setMuteLabel(audio.isMuted());

  scene.configure(audio, ui, initialSave, (data) => {
    void saveState(SAVE_KEY, data);
  });

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    backgroundColor: '#e9f5f0',
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: window.innerWidth,
      height: window.innerHeight,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [scene],
  });

  // Handle WebGL context loss gracefully
  game.canvas?.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
  });

  // Periodic & tab-close auto-save
  registerAutoSave(() => ({ [SAVE_KEY]: scene.buildSaveData() }), { intervalMs: 12000 });

  // Expose deterministic window.game handle for playtesting
  window.game = {
    get state() {
      return scene.getStateSnapshot();
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        scene.stepSim(dt);
      }
    },
    pause() {
      game.scene.pause('LabScene');
    },
    resume() {
      game.scene.resume('LabScene');
    },
    startLab() {
      scene.startLab();
    },
    runTest(trait) {
      scene.runDiagnosticTest(trait, false);
    },
    sortIntoTray(tray) {
      scene.sortIntoTray(tray);
    },
    decontaminateTray() {
      scene.decontaminateTray();
    },
  };
}

void boot();
