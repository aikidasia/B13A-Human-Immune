import Phaser from 'phaser';
import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { AudioController } from './audio';
import { HudController } from './hud';
import { NeuralScene } from './scenes/NeuralScene';
import { AxonSimulation } from './simulation';
import { BestRecord, TreatmentId } from './types';

const RECORD_KEY = 'axon_intercept_record_v1';
const DEFAULT_RECORD: BestRecord = { bestScore: 0, wins: 0, runs: 0 };

async function bootstrap(): Promise<void> {
  if (document.fonts?.ready) {
    await document.fonts.ready;
  }

  const audio = new AudioController();
  void audio.preload();

  let bestRecord: BestRecord = { ...DEFAULT_RECORD };
  try {
    const saved = await loadState<BestRecord>(RECORD_KEY, DEFAULT_RECORD);
    bestRecord = {
      bestScore: Number.isFinite(saved?.bestScore) ? saved.bestScore : 0,
      wins: Number.isFinite(saved?.wins) ? saved.wins : 0,
      runs: Number.isFinite(saved?.runs) ? saved.runs : 0,
    };
  } catch {
    bestRecord = { ...DEFAULT_RECORD };
  }

  const scene = new NeuralScene();

  const sim = new AxonSimulation({
    onSfx: (key) => audio.play(key),
    onCallout: (callout) => scene.spawnCallout(callout),
    onOutcome: (outcome, score) => {
      if (outcome === 'win') {
        scene.triggerInterceptSwarm();
      }
      bestRecord = {
        bestScore: Math.max(bestRecord.bestScore, score),
        wins: bestRecord.wins + (outcome === 'win' ? 1 : 0),
        runs: bestRecord.runs + 1,
      };
      hud.setBestRecord(bestRecord);
      void saveState(RECORD_KEY, bestRecord);
    },
  });

  const syncHudAndHandle = (): void => {
    const snap = sim.getSnapshot();
    hud.render(snap);
    if (window.game) {
      window.game.state = snap;
    }
  };

  const startProtocol = (): void => {
    audio.unlockAndStartBgm();
    audio.play('click');
    scene.clearInterceptSwarm();
    sim.startNewRun();
    syncHudAndHandle();
  };

  const hud = new HudController({
    onStart: startProtocol,
    onRestart: startProtocol,
    onPauseToggle: () => {
      audio.unlockAndStartBgm();
      audio.play('click');
      if (sim.screen === 'playing') sim.pause();
      else if (sim.screen === 'paused') sim.resume();
      syncHudAndHandle();
    },
    onMuteToggle: () => {
      audio.unlockAndStartBgm();
      return audio.toggleMute();
    },
    onTreatmentPress: (id: TreatmentId) => {
      audio.unlockAndStartBgm();
      if (sim.screen !== 'playing') return;
      if (sim.isGlobalTreatment(id)) {
        sim.deployTreatment(id);
      } else {
        sim.selectTreatment(id);
      }
      syncHudAndHandle();
    },
  });

  hud.setBestRecord(bestRecord);
  hud.syncMuteButton(audio.isMuted());

  scene.bindSimulation(sim, syncHudAndHandle);

  const phaserGame = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    backgroundColor: '#070a18',
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: window.innerWidth,
      height: window.innerHeight,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
      powerPreference: 'high-performance',
    },
    scene: [scene],
  });

  // Handle WebGL context loss gracefully
  phaserGame.canvas?.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
  });

  // Expose deterministic window.game handle for playtesting & inspection
  window.game = {
    state: sim.getSnapshot(),
    sim: (seconds: number) => {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        sim.step(dt);
      }
      syncHudAndHandle();
    },
    pause: () => {
      sim.pause();
      syncHudAndHandle();
    },
    resume: () => {
      sim.resume();
      syncHudAndHandle();
    },
    start: () => {
      startProtocol();
    },
    deployTreatment: (id: TreatmentId, segmentId?: number) => {
      const ok = sim.deployTreatment(id, segmentId);
      syncHudAndHandle();
      return ok;
    },
    selectTreatment: (id: TreatmentId) => {
      sim.selectTreatment(id);
      syncHudAndHandle();
    },
  };

  syncHudAndHandle();
}

void bootstrap();
