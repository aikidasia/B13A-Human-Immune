import Phaser from 'phaser';
import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { GameAudio } from './audioManager';
import { GameScene } from './scenes/GameScene';
import type { GameScreen, GameStateSnapshot, GateRoute } from './types';

interface SavedProgress {
  bestScore: number;
}

const SAVE_KEY = 'transfusion_vault_save_v1';

async function bootstrap(): Promise<void> {
  // Wait for curated offline OFL fonts before rendering Phaser canvas text
  if (document.fonts?.ready) {
    try {
      await Promise.race([
        document.fonts.ready,
        new Promise((resolve) => setTimeout(resolve, 1200)),
      ]);
    } catch {
      // Proceed even if font readiness rejects
    }
  }

  const audio = new GameAudio();
  void audio.init();

  const saved = await loadState<SavedProgress>(SAVE_KEY, { bestScore: 0 });
  const initialBest = typeof saved?.bestScore === 'number' ? saved.bestScore : 0;

  // DOM overlay handles
  const titleOverlay = document.getElementById('title-overlay') as HTMLDivElement;
  const rulesOverlay = document.getElementById('rules-overlay') as HTMLDivElement;
  const gameoverOverlay = document.getElementById('gameover-overlay') as HTMLDivElement;
  const miniLegend = document.getElementById('mini-legend') as HTMLDivElement;
  const btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  const btnRetry = document.getElementById('btn-retry') as HTMLButtonElement;
  const btnLegend = document.getElementById('btn-legend') as HTMLButtonElement;
  const btnCloseRules = document.getElementById('btn-close-rules') as HTMLButtonElement;
  const btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
  const titleControlsHint = document.getElementById('title-controls-hint') as HTMLDivElement;

  const statScore = document.getElementById('stat-score') as HTMLDivElement;
  const statBest = document.getElementById('stat-best') as HTMLDivElement;
  const statPatients = document.getElementById('stat-patients') as HTMLDivElement;
  const statCombo = document.getElementById('stat-combo') as HTMLDivElement;

  // Device-aware control hint copy
  const isCoarse = window.matchMedia?.('(pointer: coarse)').matches;
  if (isCoarse && titleControlsHint) {
    titleControlsHint.innerHTML =
      'Touch Controls: Tap <strong>TRANSFUSE</strong> (top pad) for compatible bags or <strong>DIVERT</strong> (bottom pad) for incompatible bags.';
  }

  const syncMuteLabel = () => {
    btnMute.textContent = audio.isMuted() ? 'SFX OFF' : 'SFX ON';
  };
  syncMuteLabel();

  const scene = new GameScene();
  let sceneReady = false;
  let rulesOpen = false;

  const applyScreenUI = (screen: GameScreen, snap: GameStateSnapshot) => {
    titleOverlay.classList.toggle('open', screen === 'title');
    gameoverOverlay.classList.toggle('open', screen === 'gameover');
    miniLegend.classList.toggle('visible', screen === 'playing');

    if (screen === 'gameover') {
      statScore.textContent = String(snap.score);
      statBest.textContent = String(snap.bestScore);
      statPatients.textContent = String(snap.patientsStabilized);
      statCombo.textContent = `${snap.bestCombo}x`;
    }
  };

  scene.configure(
    audio,
    {
      onReady: () => {
        sceneReady = true;
        btnStart.disabled = false;
        btnStart.textContent = 'START SHIFT';
      },
      onScreenChange: (screen, snap) => {
        applyScreenUI(screen, snap);
      },
      onScoreMilestone: (best) => {
        void saveState<SavedProgress>(SAVE_KEY, { bestScore: best });
      },
    },
    initialBest,
  );

  const container = document.getElementById('game-container') as HTMLDivElement;

  const phaserGame = new Phaser.Game({
    type: Phaser.AUTO,
    parent: container,
    width: container.clientWidth || window.innerWidth,
    height: container.clientHeight || window.innerHeight,
    backgroundColor: '#0d1721',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [scene],
  });

  // Handle WebGL context loss gracefully
  phaserGame.canvas?.addEventListener('webglcontextlost', (ev) => {
    ev.preventDefault();
  });

  const startShift = () => {
    if (!sceneReady) return;
    rulesOpen = false;
    rulesOverlay.classList.remove('open');
    scene.startNewShift();
  };

  btnStart.addEventListener('click', startShift);
  btnRetry.addEventListener('click', startShift);

  const toggleRules = () => {
    rulesOpen = !rulesOpen;
    rulesOverlay.classList.toggle('open', rulesOpen);
    scene.setPaused(rulesOpen);
  };

  btnLegend.addEventListener('click', () => {
    audio.unlockAndStartBgm();
    toggleRules();
  });

  btnCloseRules.addEventListener('click', () => {
    rulesOpen = false;
    rulesOverlay.classList.remove('open');
    scene.setPaused(false);
  });

  btnMute.addEventListener('click', () => {
    audio.toggleMute();
    syncMuteLabel();
  });

  // Keyboard shortcuts for Start/Retry and Rules modal
  window.addEventListener('keydown', (e) => {
    if (e.key === 'h' || e.key === 'H' || e.key === '?') {
      if (scene.getStateSnapshot().screen === 'playing') {
        toggleRules();
      }
      return;
    }
    if (e.key === 'Escape' && rulesOpen) {
      rulesOpen = false;
      rulesOverlay.classList.remove('open');
      scene.setPaused(false);
      return;
    }
    if ((e.key === 'Enter' || e.key === ' ') && sceneReady) {
      const current = scene.getStateSnapshot().screen;
      if (current === 'title' || current === 'gameover') {
        e.preventDefault();
        startShift();
      }
    }
  });

  // Expose deterministic window.game handle for playtesting and inspection
  window.game = {
    get state(): GameStateSnapshot {
      return scene.getStateSnapshot();
    },
    sim(seconds: number): void {
      const step = 1 / 60;
      let remaining = Math.max(0, seconds);
      while (remaining > 1e-6) {
        const dt = Math.min(step, remaining);
        scene.stepSimulation(dt);
        remaining -= dt;
      }
    },
    pause(): void {
      scene.setPaused(true);
    },
    resume(): void {
      scene.setPaused(false);
    },
    startGame(): void {
      startShift();
    },
    routeAction(route: GateRoute): void {
      scene.routeAction(route);
    },
  };
}

void bootstrap();
