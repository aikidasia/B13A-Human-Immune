import Phaser from 'phaser';
import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { LabAudio } from './audio/LabAudio';
import { LabScene } from './scenes/LabScene';
import { TrialEngine } from './simulation/TrialEngine';
import type { GameHandle, SaveData } from './types';
import { LabUI } from './ui/LabUI';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  bestScore: 0,
  trialsCompleted: 0,
  placeboInsights: 0,
};

async function boot(): Promise<void> {
  // Wait for offline OFL fonts so Canvas/DOM typography renders crisply
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const savedRaw = await loadState<SaveData>('placebo_lab_save', DEFAULT_SAVE);
  const bestScore = Number.isFinite(savedRaw?.bestScore) ? savedRaw.bestScore : 0;

  const engine = new TrialEngine(bestScore);
  const audio = new LabAudio();
  void audio.preload();

  engine.on('sfx', (name) => {
    switch (name) {
      case 'click':
        audio.playClick();
        break;
      case 'vial':
        audio.playVial();
        break;
      case 'chime':
        audio.playChime();
        break;
      case 'breakthrough':
        audio.playBreakthrough();
        break;
      case 'alert':
        audio.playAlert();
        break;
      case 'success':
        audio.playSuccess();
        break;
      case 'error':
        audio.playError();
        break;
    }
  });

  // Persist high score on verdict / summary milestones
  engine.on('change', (snap) => {
    if (snap.phase === 'feedback' || snap.phase === 'summary') {
      void saveState<SaveData>('placebo_lab_save', {
        schemaVersion: 1,
        bestScore: snap.bestScore,
        trialsCompleted: snap.verdictsSubmitted,
        placeboInsights: snap.placeboInsights,
      });
    }
  });

  registerAutoSave(
    () => {
      const snap = engine.getSnapshot();
      return {
        placebo_lab_save: {
          schemaVersion: 1,
          bestScore: snap.bestScore,
          trialsCompleted: snap.verdictsSubmitted,
          placeboInsights: snap.placeboInsights,
        },
      };
    },
    { intervalMs: 12000 }
  );

  // Boot Phaser 4 live lab bench canvas
  const phaserGame = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    backgroundColor: '#0b1320',
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: window.innerWidth,
      height: window.innerHeight,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [new LabScene(engine)],
  });

  phaserGame.events.once(Phaser.Core.Events.READY, () => {
    const canvas = phaserGame.canvas;
    if (canvas) {
      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
      });
    }
  });

  // Mount DOM UI controller
  new LabUI(engine, audio);

  // Expose deterministic window.game handle
  const handle: GameHandle = {
    state: {
      screen: 'title',
      phase: 'title',
      score: 0,
      lives: 3,
      caseIndex: 0,
      isSealed: false,
      progress: 0,
      player: { x: 0, y: 0 },
    },
    sim(seconds: number) {
      engine.sim(seconds);
    },
    pause() {
      engine.pause();
    },
    resume() {
      engine.resume();
    },
    startCampaign() {
      engine.startCampaign();
    },
    sealAndRandomize() {
      engine.sealAndRandomize();
    },
    runTrial() {
      engine.runTrial();
    },
    resolveEvent() {
      engine.resolveEvent();
    },
    unblind() {
      engine.unblind();
    },
    submitVerdict(approve: boolean) {
      engine.submitVerdict(approve);
    },
    nextTrial() {
      engine.nextTrial();
    },
    rerunTrial() {
      engine.rerunTrial();
    },
  };

  const syncHandleState = () => {
    const snap = engine.getSnapshot();
    handle.state.screen = snap.screen;
    handle.state.phase = snap.phase;
    handle.state.score = snap.score;
    handle.state.caseIndex = snap.caseIndex;
    handle.state.isSealed = snap.isSealed;
    handle.state.progress = snap.progress;
  };
  syncHandleState();
  engine.on('change', syncHandleState);

  window.game = handle;
}

void boot();
