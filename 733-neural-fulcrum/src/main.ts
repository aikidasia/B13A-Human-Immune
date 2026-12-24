import Phaser from 'phaser';
import { NeuralAudio } from './audio';
import { HudController } from './hud';
import { NeuralScene } from './scenes/NeuralScene';
import { NeuralSimulation } from './simulation';
import type { GameHandle, RecoveryActionId } from './types';

async function bootstrap(): Promise<void> {
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed even if font readiness rejects
    }
  }

  const sim = new NeuralSimulation();
  sim.reset(false);

  const audio = new NeuralAudio();
  let sceneRef: NeuralScene | null = null;

  const startGame = () => {
    audio.unlockAndStart();
    sim.reset(true);
    hud.sync(sim);
  };

  const hud = new HudController({
    onStart: startGame,
    onRestart: startGame,
    onTriggerAction: (action: RecoveryActionId) => {
      audio.unlockAndStart();
      sim.triggerAction(action);
    },
    onBreathDown: () => {
      audio.unlockAndStart();
      sim.breathHeld = true;
      sim.triggerBreathTap();
    },
    onBreathUp: () => {
      sim.breathHeld = false;
    },
    onDismissNotif: (id: number) => {
      audio.unlockAndStart();
      sim.dismissNotification(id);
    },
    onToggleMute: () => {
      audio.unlockAndStart();
      return audio.toggleMute();
    },
  });

  hud.setMuteIcon(audio.isMuted());

  const neuralScene = new NeuralScene();
  sceneRef = neuralScene;

  const container = document.getElementById('game-container')!;
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: container,
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#09111d',
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    scene: [],
  });

  game.scene.add('NeuralScene', neuralScene, true, { sim, audio, hud });

  // Handle WebGL context loss gracefully
  game.canvas?.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
  });

  // Expose deterministic window.game handle for playtesting & debugging
  const handle: GameHandle = {
    get state() {
      return sim.getSnapshot();
    },
    sim(seconds: number) {
      sceneRef?.stepSimulation(seconds);
    },
    pause() {
      sceneRef?.setPaused(true);
    },
    resume() {
      sceneRef?.setPaused(false);
    },
    start() {
      startGame();
    },
    restart() {
      startGame();
    },
    triggerAction(action: RecoveryActionId) {
      return sim.triggerAction(action);
    },
    dismissNotification(id?: number) {
      return sim.dismissNotification(id);
    },
    setBreathHeld(held: boolean) {
      sim.breathHeld = held;
      if (held) sim.triggerBreathTap();
    },
  };

  window.game = handle;
}

bootstrap();
