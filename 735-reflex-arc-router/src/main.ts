import Phaser from 'phaser';
import { CircuitScene } from './scenes/CircuitScene';
import { UIController } from './ui';
import { gameAudio } from './audio';
import { hydrateSave, initAutoSave } from './storage';
import { ConduitKind, ConduitShape, ToolMode } from './types';

async function bootstrap(): Promise<void> {
  // Wait for local offline fonts to finish loading before Phaser renders text
  try {
    await document.fonts.ready;
  } catch {
    // Proceed even if fonts API is unavailable
  }

  await hydrateSave();
  void gameAudio.init();
  const stopAutoSave = initAutoSave();

  const circuitScene = new CircuitScene();
  let ui: UIController | null = null;

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    backgroundColor: '#080e1a',
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: window.innerWidth,
      height: window.innerHeight,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [circuitScene],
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

  ui = new UIController(circuitScene);
  circuitScene.setCallbacks({
    onHudUpdate: () => ui?.syncHud(),
    onSimComplete: (victory, failReason) => {
      ui?.syncHud();
      ui?.showResult(victory, failReason);
    },
  });

  // Expose deterministic window.game handle for pf-playtest & pf-inspect
  window.game = {
    get state() {
      const sim = circuitScene.sim;
      const screen: 'title' | 'playing' | 'gameover' = circuitScene.isTitleMode
        ? 'title'
        : sim?.finished && !sim?.victory
          ? 'gameover'
          : 'playing';
      return {
        screen,
        levelIndex: circuitScene.currentLevelIndex,
        levelName: sim?.level.name ?? '',
        score: sim?.score ?? 0,
        lives: sim ? Math.ceil(sim.tissueIntegrity / 25) : 4,
        tissueIntegrity: sim?.tissueIntegrity ?? 100,
        running: sim?.running ?? false,
        tool: circuitScene.activeTool,
        budgetLeft: sim ? { ...sim.budgetLeft } : { myelin: 0, axon: 0, junction: 0 },
        player: { x: 0, y: 0 },
      };
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        circuitScene.stepSimulation(dt);
      }
      ui?.syncHud();
    },
    pause() {
      circuitScene.isPaused = true;
    },
    resume() {
      circuitScene.isPaused = false;
    },
    loadLevel(index: number) {
      ui?.enterGame(index);
    },
    runSimulation() {
      circuitScene.startSimulation();
    },
    stopSimulation() {
      circuitScene.stopSimulation();
    },
    selectTool(tool: ToolMode) {
      circuitScene.setTool(tool);
    },
    placeConduit(col: number, row: number, kind: ConduitKind, shape: ConduitShape, rot: number) {
      return circuitScene.placeExplicit(col, row, kind, shape, rot);
    },
  };

  window.addEventListener('beforeunload', () => {
    stopAutoSave();
  });
}

void bootstrap();
