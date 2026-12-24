import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import { SoundController } from './audio';
import { DishRenderer } from './renderer';
import { Simulation } from './simulation';
import { UIController } from './ui';
import type { AntibioticId, GameHandle, SaveData, UpgradeId } from './types';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  highScore: 0,
  bestRound: 1,
};

async function bootstrap(): Promise<void> {
  // Wait for local OFL fonts to load before canvas text rendering
  if (document.fonts?.ready) {
    await document.fonts.ready;
  }

  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
  const sound = new SoundController();
  void sound.preload();

  const renderer = new DishRenderer(canvas);

  const persistRecords = () => {
    void saveState<SaveData>('plasmid_panic_records', {
      schemaVersion: 1,
      highScore: Math.max(sim.highScore, Math.round(sim.score)),
      bestRound: Math.max(sim.bestRound, sim.round),
    });
  };

  let ui: UIController;

  const sim = new Simulation(sound, {
    onStateChanged: () => ui?.sync(sim),
    onSaveMilestone: persistRecords,
  });

  // Load persisted high score safely
  const saved = await loadState<SaveData>('plasmid_panic_records', DEFAULT_SAVE);
  if (saved && typeof saved === 'object') {
    sim.highScore = Number.isFinite(saved.highScore) ? saved.highScore : 0;
    sim.bestRound = Number.isFinite(saved.bestRound) ? saved.bestRound : 1;
  }

  registerAutoSave(
    () => ({
      plasmid_panic_records: {
        schemaVersion: 1,
        highScore: Math.max(sim.highScore, Math.round(sim.score)),
        bestRound: Math.max(sim.bestRound, sim.round),
      },
    }),
    { intervalMs: 15000 }
  );

  const startOrResume = () => {
    sound.unlockAndStartBgm();
    sound.playUiClick();
    if (sim.screen === 'paused') {
      sim.screen = 'playing';
      ui.sync(sim);
    } else {
      sim.startNewGame();
    }
  };

  ui = new UIController({
    onStart: () => {
      sound.unlockAndStartBgm();
      sound.playUiClick();
      sim.startNewGame();
    },
    onRestart: startOrResume,
    onToggleAntibiotic: (id: AntibioticId) => {
      sound.unlockAndStartBgm();
      sim.toggleAntibiotic(id);
    },
    onDeployPhages: () => {
      sound.unlockAndStartBgm();
      sim.deployPhages();
    },
    onDeployFlush: () => {
      sound.unlockAndStartBgm();
      sim.deployFlush();
    },
    onToggleMute: () => {
      sound.unlockAndStartBgm();
      return sound.toggleMute();
    },
    onTogglePause: () => {
      sound.unlockAndStartBgm();
      sound.playUiClick();
      if (sim.screen === 'playing') {
        sim.screen = 'paused';
        ui.sync(sim);
      } else if (sim.screen === 'paused') {
        sim.screen = 'playing';
        ui.sync(sim);
      }
    },
    onChooseUpgrade: (id: UpgradeId) => {
      sound.unlockAndStartBgm();
      sim.chooseUpgrade(id);
    },
  });

  ui.updateMuteIcon(sound.isMuted());
  ui.sync(sim);

  // Pointer interaction on Petri Dish (Hover & Click/Tap Sector to Buffer)
  canvas.addEventListener('pointermove', (e: PointerEvent) => {
    const pt = renderer.screenToDish(e.clientX, e.clientY);
    if (pt.dist <= 1.05) {
      sim.hoveredSector = sim.pointToSector(pt.x, pt.y);
    } else {
      sim.hoveredSector = -1;
    }
  });

  canvas.addEventListener('pointerleave', () => {
    sim.hoveredSector = -1;
  });

  canvas.addEventListener('pointerdown', (e: PointerEvent) => {
    sound.unlockAndStartBgm();
    if (sim.screen !== 'playing') return;
    const pt = renderer.screenToDish(e.clientX, e.clientY);
    if (pt.dist <= 1.08) {
      const sector = sim.pointToSector(pt.x, pt.y);
      sim.bufferSector(sector);
    }
  });

  // Keyboard shortcuts
  window.addEventListener('keydown', (e: KeyboardEvent) => {
    if (e.repeat) return;
    const key = e.key.toLowerCase();

    if (sim.screen === 'title' && (key === 'enter' || key === ' ')) {
      e.preventDefault();
      sound.unlockAndStartBgm();
      sim.startNewGame();
      return;
    }

    if (key === 'p' || key === 'escape') {
      if (sim.screen === 'playing') {
        e.preventDefault();
        sim.screen = 'paused';
        ui.sync(sim);
      } else if (sim.screen === 'paused') {
        e.preventDefault();
        sim.screen = 'playing';
        ui.sync(sim);
      }
      return;
    }

    if (sim.screen !== 'playing') return;

    if (key === ' ') {
      e.preventDefault();
      const flaring = sim.sectors.find((s) => (s.flareTelegraph > 0 || s.flareActive) && s.bufferTimer <= 0);
      sim.bufferSector(flaring ? flaring.index : sim.hoveredSector >= 0 ? sim.hoveredSector : sim.selectedSector);
    } else if (key === 'q') sim.toggleAntibiotic('amber');
    else if (key === 'w') sim.toggleAntibiotic('magenta');
    else if (key === 'e') sim.toggleAntibiotic('violet');
    else if (key === 'r') sim.deployPhages();
    else if (key === 'f') sim.deployFlush();
    else if (key >= '1' && key <= '6') {
      sim.bufferSector(parseInt(key, 10) - 1);
    }
  });

  // Hardware Gamepad polling
  let prevButtons: boolean[] = [];
  const pollGamepad = () => {
    const pads = navigator.getGamepads?.();
    if (!pads) return;
    const pad = pads[0];
    if (!pad) return;

    const pressed = (idx: number) => Boolean(pad.buttons[idx]?.pressed && !prevButtons[idx]);

    if (sim.screen === 'title' && (pressed(0) || pressed(9))) {
      sound.unlockAndStartBgm();
      sim.startNewGame();
    } else if (sim.screen === 'playing') {
      const ax = pad.axes[0] || 0;
      const ay = pad.axes[1] || 0;
      if (Math.hypot(ax, ay) > 0.45) {
        sim.hoveredSector = sim.pointToSector(ax, ay);
        sim.selectedSector = sim.hoveredSector;
      }
      if (pressed(0)) sim.bufferSector(sim.selectedSector); // A -> Buffer selected sector
      if (pressed(2)) sim.toggleAntibiotic('amber'); // X -> Amber
      if (pressed(3)) sim.toggleAntibiotic('magenta'); // Y -> Magenta
      if (pressed(1)) sim.toggleAntibiotic('violet'); // B -> Violet
      if (pressed(4)) sim.deployPhages(); // LB -> Phages
      if (pressed(5)) sim.deployFlush(); // RB -> Flush
    } else if (sim.screen === 'gameover' && (pressed(0) || pressed(9))) {
      sim.startNewGame();
    }

    prevButtons = pad.buttons.map((b) => Boolean(b?.pressed));
  };

  // Resize handler
  const onResize = () => renderer.resize();
  window.addEventListener('resize', onResize);

  // Expose typed window.game handle for deterministic inspection & playtesting
  const gameHandle: GameHandle = {
    get state() {
      return {
        screen: sim.screen,
        score: Math.floor(sim.score),
        lives: Math.ceil(sim.health / 34),
        health: Math.round(sim.health),
        resistancePct: sim.getResistancePct(),
        round: sim.round,
        credits: Math.floor(sim.credits),
        bacteriaCount: sim.bacteria.length,
        resistantCount: sim.getResistantCount(),
        envState: sim.envState,
        activeCourses: sim.getActiveCourses(),
        player: { x: renderer.layout.cx, y: renderer.layout.cy },
      };
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        sim.step(dt);
      }
      renderer.render(sim);
      ui.sync(sim);
    },
    pause() {
      if (sim.screen === 'playing') {
        sim.screen = 'paused';
        ui.sync(sim);
      }
    },
    resume() {
      if (sim.screen === 'paused') {
        sim.screen = 'playing';
        ui.sync(sim);
      }
    },
    start() {
      sim.startNewGame();
      renderer.render(sim);
      ui.sync(sim);
    },
    restart() {
      sim.startNewGame();
      renderer.render(sim);
      ui.sync(sim);
    },
    toggleAntibiotic(id: AntibioticId) {
      sim.toggleAntibiotic(id);
      renderer.render(sim);
      ui.sync(sim);
    },
    deployPhages() {
      sim.deployPhages();
      renderer.render(sim);
      ui.sync(sim);
    },
    deployFlush() {
      sim.deployFlush();
      renderer.render(sim);
      ui.sync(sim);
    },
    bufferSector(sectorIndex: number) {
      sim.bufferSector(sectorIndex);
      renderer.render(sim);
      ui.sync(sim);
    },
    triggerFlare(sectorIndex?: number) {
      sim.triggerFlare(sectorIndex);
      renderer.render(sim);
      ui.sync(sim);
    },
    chooseUpgrade(id: UpgradeId) {
      sim.chooseUpgrade(id);
      renderer.render(sim);
      ui.sync(sim);
    },
  };
  window.game = gameHandle;

  // Main animation loop
  let lastTs = performance.now();
  let hudAccum = 0;

  const loop = (ts: number) => {
    const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
    lastTs = ts;

    pollGamepad();
    sim.step(dt);
    renderer.render(sim);

    hudAccum += dt;
    if (hudAccum >= 0.08) {
      hudAccum = 0;
      ui.sync(sim);
    }

    requestAnimationFrame(loop);
  };

  renderer.render(sim);
  requestAnimationFrame(loop);
}

void bootstrap();
