import Phaser from 'phaser';
import EventEmitter from 'eventemitter3';
import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { FactoryScene } from './scenes/FactoryScene';
import { GameAudio } from './audio';
import { UIOverlay } from './ui';
import './types';

interface SavedProgress {
  bestScore: number;
}

const SAVE_KEY = 'interferon_lockdown_v1';

async function bootstrap(): Promise<void> {
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed even if font readiness rejects
    }
  }

  const bus = new EventEmitter();
  const audio = new GameAudio();
  void audio.preload();

  const saved = await loadState<SavedProgress>(SAVE_KEY, { bestScore: 0 });
  const factoryScene = new FactoryScene();
  factoryScene.configure(bus, audio, saved.bestScore ?? 0, (newBest) => {
    void saveState<SavedProgress>(SAVE_KEY, { bestScore: newBest });
  });

  new UIOverlay(bus, {
    onStart: () => factoryScene.startMission(),
    onNextSector: () => factoryScene.nextSector(),
    onRetrySector: () => factoryScene.retrySector(),
    onRestartCampaign: () => factoryScene.startMission(),
    onTogglePause: () => factoryScene.togglePause(),
    onToggleMute: () => factoryScene.toggleMute(),
    onTriggerAlarm: () => factoryScene.triggerOverdriveAlarm(),
  });

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-root',
    backgroundColor: '#060912',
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
    scene: [factoryScene],
  });

  // Handle WebGL context loss gracefully
  game.canvas?.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
  });

  window.game = {
    get state() {
      return factoryScene.getPublicState();
    },
    sim(seconds: number) {
      factoryScene.sim(seconds);
    },
    pause() {
      factoryScene.setPaused(true);
    },
    resume() {
      factoryScene.setPaused(false);
    },
    startMission() {
      factoryScene.startMission();
    },
    triggerAlarm() {
      factoryScene.triggerOverdriveAlarm();
    },
    selectSector(index: number) {
      factoryScene.selectSector(index);
    },
  };
}

void bootstrap();
