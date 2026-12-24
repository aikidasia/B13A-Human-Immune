import Phaser from 'phaser';
import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { MetropolisScene } from './scenes/MetropolisScene';
import { initUI } from './ui';
import { gameBus } from './events';
import type { FiberKind, HudSnapshot, MicrobeKind, SaveRecord } from './types';

const DEFAULT_RECORD: SaveRecord = { bestDay: 1, bestScfa: 0 };

async function boot(): Promise<void> {
  // Wait for offline OFL fonts before rendering canvas labels
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Ignore font load rejections
    }
  }

  initUI();

  const saved = await loadState<SaveRecord>('microbe_metropolis_record', DEFAULT_RECORD);
  const bestDay = Number.isFinite(saved?.bestDay) ? saved.bestDay : 1;
  const bestScfa = Number.isFinite(saved?.bestScfa) ? saved.bestScfa : 0;

  const scene = new MetropolisScene();
  scene.bestDay = bestDay;
  scene.bestScfa = bestScfa;
  scene.onRecordUpdated = (day: number, totalScfa: number) => {
    void saveState('microbe_metropolis_record', { bestDay: day, bestScfa: totalScfa });
  };

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#23172b',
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
  game.events.once('ready', () => {
    const canvas = game.canvas;
    if (canvas) {
      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
      });
    }
  });

  // Keep window.game handle synced for deterministic playtesting
  const syncWindowHandle = (snap: HudSnapshot) => {
    window.game = {
      state: {
        screen: snap.screen,
        score: snap.totalScfa,
        lives: snap.mucusIntegrity,
        day: snap.day,
        scfa: snap.scfa,
        mucusIntegrity: snap.mucusIntegrity,
        fiberSupply: snap.fiberSupply,
        sugarLoad: snap.sugarLoad,
        diversityCount: snap.diversityCount,
        microbeCount: snap.microbeCount,
        pathogenCount: snap.pathogenCount,
        alert: snap.alert,
        player: { x: 640, y: 385 },
      },
      sim: (seconds: number) => scene.sim(seconds),
      pause: () => scene.setPaused(true),
      resume: () => scene.setPaused(false),
      start: () => scene.startGame(),
      restart: () => scene.restartGame(),
      deployFiber: (kind?: FiberKind, x?: number, y?: number) => scene.deployFiber(kind, x, y),
      triggerMucusSurge: () => scene.triggerMucusSurge(),
      buildOrUpgradeHub: (padIndex: number, kind?: MicrobeKind) => scene.buildOrUpgradeHub(padIndex, kind),
    };
  };

  gameBus.on('hudUpdate', syncWindowHandle);
}

void boot();
