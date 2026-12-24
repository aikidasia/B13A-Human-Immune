import Phaser from 'phaser';
import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { NephronAudio } from './audioSystem';
import { GameScene } from './GameScene';
import { HudController } from './hudController';
import { NephronSimulation } from './simulation';
import type { GateId, GateLevel, GameHandle } from './types';

interface SavedStats {
  highScore: number;
}

async function boot(): Promise<void> {
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed even if font readiness rejects
    }
  }

  const sim = new NephronSimulation();
  const audio = new NephronAudio();
  void audio.preload();

  // Hydrate persistent high score
  loadState<SavedStats>('nephron_gatekeeper_stats', { highScore: 0 })
    .then((saved) => {
      if (saved && typeof saved.highScore === 'number' && saved.highScore > sim.highScore) {
        sim.highScore = saved.highScore;
      }
    })
    .catch(() => {
      // ignore storage errors
    });

  let sceneRef: GameScene | null = null;
  let hud!: HudController;

  const persistHighScore = (): void => {
    const best = Math.max(sim.highScore, Math.floor(sim.score));
    sim.highScore = best;
    void saveState<SavedStats>('nephron_gatekeeper_stats', { highScore: best });
  };

  const handleSimEvents = (): void => {
    const events = sim.drainEvents();
    for (const ev of events) {
      switch (ev.type) {
        case 'gate_change':
          if (ev.level !== undefined) audio.playGateToggle(ev.level);
          break;
        case 'reabsorb':
          audio.playReabsorbTick(ev.solute === 'glucose' ? 1 : ev.solute === 'salt' ? 2 : 0);
          break;
        case 'flush':
          audio.playFlushWhoosh();
          break;
        case 'bypass':
          audio.playBypassAlarm();
          sceneRef?.triggerBypassCameraShake();
          break;
        case 'state_change':
          audio.playStateChange();
          break;
        case 'warning':
          audio.playWarningPing();
          break;
        case 'gameover':
          audio.playGameOver();
          persistHighScore();
          break;
        default:
          break;
      }
    }
    audio.updatePressureHum(
      sim.screen === 'playing' && !sim.paused,
      sim.filtrationPressure,
      sim.tubularPressure
    );
  };

  const syncAll = (): void => {
    const telemetry = sim.getTelemetry();
    hud.sync(telemetry);
    if (window.game) {
      window.game.state.screen = telemetry.screen;
      window.game.state.score = telemetry.score;
      window.game.state.lives = Math.ceil(telemetry.integrity / 34);
      window.game.state.player.filtrationPressure = telemetry.filtrationPressure;
      window.game.state.player.gates = { ...telemetry.gates };
      window.game.state.player.flushReady = telemetry.flushCooldown <= 0;
      window.game.state.telemetry = telemetry;
    }
  };

  const startShift = (): void => {
    audio.unlockAndStartBgm();
    sim.start();
    syncAll();
  };

  const restartShift = (): void => {
    audio.unlockAndStartBgm();
    sim.start();
    syncAll();
  };

  hud = new HudController({
    onStart: startShift,
    onRestart: restartShift,
    onPressureChange: (val: number) => {
      audio.unlockAndStartBgm();
      sim.setPressure(val);
      syncAll();
    },
    onGateSet: (gate: GateId, level: GateLevel) => {
      audio.unlockAndStartBgm();
      sim.setGate(gate, level);
      handleSimEvents();
      syncAll();
    },
    onGateCycle: (gate: GateId) => {
      audio.unlockAndStartBgm();
      sim.cycleGate(gate);
      handleSimEvents();
      syncAll();
    },
    onFlush: () => {
      audio.unlockAndStartBgm();
      if (sim.triggerFlush()) {
        handleSimEvents();
        syncAll();
      }
    },
    onToggleMute: () => {
      const muted = audio.toggleMute();
      hud.setMutedVisual(muted);
    },
  });
  hud.setMutedVisual(audio.isMuted());

  const gameScene = new GameScene();
  gameScene.bindExternal(sim, {
    onSimEvents: handleSimEvents,
    onHudSync: syncAll,
    onGateClicked: (gate: GateId) => {
      audio.unlockAndStartBgm();
      sim.cycleGate(gate);
      handleSimEvents();
      syncAll();
    },
  });
  sceneRef = gameScene;

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    backgroundColor: '#06101a',
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: window.innerWidth,
      height: window.innerHeight,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [gameScene],
  });

  // Handle WebGL context loss gracefully
  game.events.once('ready', () => {
    const canvas = game.canvas;
    if (canvas) {
      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        sim.paused = true;
      });
      canvas.addEventListener('webglcontextrestored', () => {
        sim.paused = false;
      });
    }
  });

  // Keyboard controls
  window.addEventListener('keydown', (e: KeyboardEvent) => {
    if (e.repeat && (e.code === 'Digit1' || e.code === 'Digit2' || e.code === 'Digit3' || e.code === 'Space')) {
      return;
    }

    if (sim.screen === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
      e.preventDefault();
      startShift();
      return;
    }
    if (sim.screen === 'gameover' && (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyR')) {
      e.preventDefault();
      restartShift();
      return;
    }
    if (sim.screen !== 'playing') return;

    switch (e.code) {
      case 'ArrowUp':
      case 'KeyW':
      case 'KeyQ':
        e.preventDefault();
        audio.unlockAndStartBgm();
        sim.nudgePressure(0.06);
        syncAll();
        break;
      case 'ArrowDown':
      case 'KeyS':
      case 'KeyA':
        e.preventDefault();
        audio.unlockAndStartBgm();
        sim.nudgePressure(-0.06);
        syncAll();
        break;
      case 'Digit1':
        audio.unlockAndStartBgm();
        sim.cycleGate('glucose');
        handleSimEvents();
        syncAll();
        break;
      case 'Digit2':
        audio.unlockAndStartBgm();
        sim.cycleGate('water');
        handleSimEvents();
        syncAll();
        break;
      case 'Digit3':
        audio.unlockAndStartBgm();
        sim.cycleGate('salt');
        handleSimEvents();
        syncAll();
        break;
      case 'Space':
      case 'KeyF':
        e.preventDefault();
        audio.unlockAndStartBgm();
        if (sim.triggerFlush()) {
          handleSimEvents();
          syncAll();
        }
        break;
      case 'KeyM': {
        const muted = audio.toggleMute();
        hud.setMutedVisual(muted);
        break;
      }
      default:
        break;
    }
  });

  // Hardware Gamepad support (polling on rAF)
  const prevPadButtons: boolean[] = [];
  const pollGamepad = (): void => {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = pads?.[0];
    if (pad) {
      const pressed = (idx: number): boolean => Boolean(pad.buttons[idx]?.pressed);
      const justPressed = (idx: number): boolean => pressed(idx) && !prevPadButtons[idx];

      if (sim.screen === 'title' && (justPressed(0) || justPressed(9))) {
        startShift();
      } else if (sim.screen === 'gameover' && (justPressed(0) || justPressed(9))) {
        restartShift();
      } else if (sim.screen === 'playing') {
        const axisY = pad.axes[1] ?? 0;
        if (Math.abs(axisY) > 0.25) {
          sim.nudgePressure(-axisY * 0.015);
        }
        if (pressed(12)) sim.nudgePressure(0.014); // D-pad up
        if (pressed(13)) sim.nudgePressure(-0.014); // D-pad down
        if (justPressed(0)) {
          sim.cycleGate('glucose');
          handleSimEvents();
        }
        if (justPressed(1)) {
          sim.cycleGate('water');
          handleSimEvents();
        }
        if (justPressed(2)) {
          sim.cycleGate('salt');
          handleSimEvents();
        }
        if (justPressed(3) || justPressed(5)) {
          if (sim.triggerFlush()) handleSimEvents();
        }
      }

      for (let i = 0; i < pad.buttons.length; i++) {
        prevPadButtons[i] = Boolean(pad.buttons[i]?.pressed);
      }
    }
    requestAnimationFrame(pollGamepad);
  };
  requestAnimationFrame(pollGamepad);

  // Register deterministic window.game handle for playtesting & debugging
  const initialTel = sim.getTelemetry();
  const handle: GameHandle = {
    state: {
      screen: initialTel.screen,
      score: initialTel.score,
      lives: 3,
      player: {
        filtrationPressure: initialTel.filtrationPressure,
        gates: { ...initialTel.gates },
        flushReady: true,
      },
      telemetry: initialTel,
    },
    sim(seconds: number): void {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        sim.step(dt);
      }
      handleSimEvents();
      syncAll();
    },
    pause(): void {
      sim.paused = true;
    },
    resume(): void {
      sim.paused = false;
    },
    start: startShift,
    restart: restartShift,
    setPressure(val: number): void {
      sim.setPressure(val);
      syncAll();
    },
    setGate(gate: GateId, level: GateLevel): void {
      sim.setGate(gate, level);
      handleSimEvents();
      syncAll();
    },
    cycleGate(gate: GateId): void {
      sim.cycleGate(gate);
      handleSimEvents();
      syncAll();
    },
    triggerFlush(): boolean {
      const ok = sim.triggerFlush();
      if (ok) {
        handleSimEvents();
        syncAll();
      }
      return ok;
    },
  };

  window.game = handle;
  syncAll();
}

void boot();
