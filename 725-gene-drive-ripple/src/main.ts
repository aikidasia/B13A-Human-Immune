import Phaser from 'phaser';
import { EcoSimEngine } from './sim/EcoSimEngine';
import { MapScene } from './scenes/MapScene';
import { SoundController } from './audio/SoundController';
import { HudController } from './ui/HudController';
import { DriveType, GameScreen, ReleaseRatio } from './types';

async function bootstrap(): Promise<void> {
  // Wait for offline OFL fonts before rendering Phaser canvas labels
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with fallback fonts if needed
    }
  }

  let screen: GameScreen = 'title';
  const sim = new EcoSimEngine();
  const sound = new SoundController();
  void sound.preload();

  const mapScene = new MapScene();
  mapScene.bindContext(
    sim,
    (nodeId: string) => {
      sound.unlockAndStartBgm();
      sound.playSelect();
      sim.selectNode(nodeId);
    },
    () => screen === 'playing'
  );

  const startGame = (): void => {
    if (screen === 'playing') return;
    screen = 'playing';
    sim.setPaused(false);
    hud.setScreen('playing');
    syncWindowGame();
  };

  const restartGame = (): void => {
    sim.reset();
    screen = 'playing';
    hud.setScreen('playing');
    syncWindowGame();
  };

  const hud = new HudController(sim, sound, startGame, restartGame);
  hud.setScreen('title');

  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    parent: 'game-container',
    backgroundColor: '#070d14',
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: window.innerWidth,
      height: window.innerHeight,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [mapScene],
  };

  const phaserGame = new Phaser.Game(config);

  // Handle WebGL context loss gracefully
  phaserGame.events.once('ready', () => {
    const canvas = phaserGame.canvas;
    if (canvas) {
      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
      });
    }
  });

  // Keyboard shortcuts for desktop players
  window.addEventListener('keydown', (e) => {
    if (screen === 'title' && (e.code === 'Space' || e.code === 'Enter')) {
      e.preventDefault();
      sound.unlockAndStartBgm();
      startGame();
      return;
    }
    if (screen === 'gameover' && (e.code === 'KeyR' || e.code === 'Enter')) {
      e.preventDefault();
      restartGame();
      return;
    }
    if (screen !== 'playing') return;

    if (e.code === 'Space') {
      e.preventDefault();
      sim.togglePause();
    } else if (e.code === 'Digit1') {
      sim.setSpeed(1);
    } else if (e.code === 'Digit2') {
      sim.setSpeed(2);
    } else if (e.code === 'Digit3') {
      sim.setSpeed(4);
    } else if (e.code === 'KeyQ') {
      sim.toggleQuarantine();
    } else if (e.code === 'KeyD') {
      sim.deployDrive();
    } else if (e.code === 'KeyM') {
      sound.toggleMute();
      hud.syncMuteLabel();
    }
  });

  const syncWindowGame = (): void => {
    const m = sim.getMetrics();
    if (m.outcome !== 'none' && screen === 'playing') {
      screen = 'gameover';
    }
    const score = Math.max(
      0,
      Math.round((m.initialMalariaPrevalence - m.malariaPrevalence) * 10 + m.predatorStability * 5)
    );
    window.game = {
      state: {
        screen,
        score,
        lives: Math.max(0, Math.round(m.predatorStability)),
        player: {
          selectedNodeId: sim.selectedNodeId,
          driveType: sim.driveType,
          releaseRatio: sim.releaseRatio,
          credits: m.credits,
        },
        generation: m.generation,
        malariaPrevalence: Number(m.malariaPrevalence.toFixed(2)),
        predatorStability: Number(m.predatorStability.toFixed(2)),
        resistantShare: Number(m.resistantShare.toFixed(2)),
        stabilityHoldGens: m.stabilityHoldGens,
        outcome: m.outcome,
        paused: sim.paused,
        speed: sim.speed,
      },
      sim(seconds: number) {
        const steps = Math.max(1, Math.ceil(seconds / 0.1));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          sim.update(dt, screen === 'playing');
        }
        syncWindowGame();
      },
      pause() {
        sim.setPaused(true);
        syncWindowGame();
      },
      resume() {
        sim.setPaused(false);
        syncWindowGame();
      },
      selectNode(nodeId: string) {
        sim.selectNode(nodeId);
        syncWindowGame();
      },
      deploy(nodeId?: string, driveType?: DriveType, ratio?: ReleaseRatio) {
        const ok = sim.deployDrive(nodeId, driveType, ratio);
        syncWindowGame();
        return ok;
      },
      toggleQuarantine(nodeId?: string) {
        const ok = sim.toggleQuarantine(nodeId);
        syncWindowGame();
        return ok;
      },
      startGame,
      restart: restartGame,
    };
  };

  sim.on('state', syncWindowGame);
  sim.on('outcome', () => {
    screen = 'gameover';
    syncWindowGame();
  });
  syncWindowGame();
}

void bootstrap();
