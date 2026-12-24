import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import { LEVELS } from './levels';
import { SoundEngine } from './audio';
import { SynapseSimulation } from './simulation';
import { NeuralRenderer } from './renderer';
import { SaveData, ToolMode } from './types';

const DEFAULT_SAVE: SaveData = {
  highScore: 0,
  unlockedLevel: 0,
  muted: false,
};

async function bootstrap(): Promise<void> {
  // Wait for local OFL fonts to load before first canvas text draw
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready.catch(() => {});
  }

  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
  const ctx = canvas.getContext('2d')!;

  // DOM elements
  const hudEl = document.getElementById('hud')!;
  const titleOverlay = document.getElementById('title-overlay')!;
  const resultOverlay = document.getElementById('result-overlay')!;

  const hudLevelName = document.getElementById('hud-level-name')!;
  const hudLevelNum = document.getElementById('hud-level-num')!;
  const hudEnergy = document.getElementById('hud-energy')!;
  const hudEngrams = document.getElementById('hud-engrams')!;
  const hudIntegrityBar = document.getElementById('hud-integrity-bar')!;
  const hudIntegrityVal = document.getElementById('hud-integrity-val')!;
  const hudScore = document.getElementById('hud-score')!;
  const hintBar = document.getElementById('hint-bar')!;

  const btnStart = document.getElementById('btn-start')!;
  const btnMute = document.getElementById('btn-mute')!;
  const btnRestart = document.getElementById('btn-restart')!;
  const btnFirePulse = document.getElementById('btn-fire-pulse')!;
  const toolButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('.tool-btn'));

  const resultEyebrow = document.getElementById('result-eyebrow')!;
  const resultTitle = document.getElementById('result-title')!;
  const resultDesc = document.getElementById('result-desc')!;
  const resultScore = document.getElementById('result-score')!;
  const resultBest = document.getElementById('result-best')!;
  const resultStability = document.getElementById('result-stability')!;
  const btnResultAction = document.getElementById('btn-result-action')!;

  // Device-aware control prompt
  const isCoarse = window.matchMedia('(pointer: coarse)').matches;
  if (isCoarse) {
    hintBar.textContent = 'Tap nodes to rotate or weave · Tap Cue or Fire Pulse to reinforce';
  }

  // Hydrate persistent save data
  const loadedSave = await loadState<SaveData>('synapse_weaver_save', DEFAULT_SAVE);
  const saveData: SaveData = {
    highScore: Number.isFinite(loadedSave?.highScore) ? loadedSave.highScore : 0,
    unlockedLevel: Number.isFinite(loadedSave?.unlockedLevel) ? loadedSave.unlockedLevel : 0,
    muted: Boolean(loadedSave?.muted),
  };

  const sound = new SoundEngine(saveData.muted);
  const renderer = new NeuralRenderer();

  let sim: SynapseSimulation;

  const updateMuteLabel = (): void => {
    btnMute.textContent = sound.isMuted() ? 'SFX OFF' : 'SFX ON';
  };

  const syncHudAndOverlays = (): void => {
    if (!sim) return;
    const anchors = sim.getAnchorCounts();
    hudLevelName.textContent = sim.level.name;
    hudLevelNum.textContent = `${sim.levelIndex + 1} / ${LEVELS.length}`;
    hudEnergy.textContent = String(Math.floor(sim.energy));
    hudEngrams.textContent = `${anchors.consolidated} / ${anchors.total}`;
    const integ = Math.round(sim.integrity);
    hudIntegrityVal.textContent = `${integ}%`;
    hudIntegrityBar.style.width = `${integ}%`;
    hudIntegrityBar.classList.toggle('integrity-low', integ < 35);
    hudIntegrityVal.classList.toggle('danger-text', integ < 35);
    hudScore.textContent = String(sim.score);

    const isTitle = sim.screen === 'title';
    const isPlaying = sim.screen === 'playing';
    hudEl.classList.toggle('hidden', isTitle);
    titleOverlay.classList.toggle('hidden', !isTitle);
    resultOverlay.classList.toggle('hidden', isTitle || isPlaying);

    if (sim.screen === 'level_clear') {
      resultEyebrow.textContent = `Circuit ${sim.levelIndex + 1} Consolidated`;
      resultTitle.textContent = 'ENGRAM LOCKED';
      resultDesc.textContent = `You stabilized "${sim.level.name}" into long-term cortical memory.`;
      btnResultAction.textContent = 'Next Circuit';
    } else if (sim.screen === 'victory') {
      resultEyebrow.textContent = 'Memory Palace Complete';
      resultTitle.textContent = 'MIND ARCHITECT';
      resultDesc.textContent = 'Every neural engram across all five circuits is permanently myelinated.';
      btnResultAction.textContent = 'Play Again';
    } else if (sim.screen === 'gameover') {
      resultEyebrow.textContent = 'Synaptic Drift Overwhelmed';
      resultTitle.textContent = 'MEMORY FADED';
      resultDesc.textContent = 'Pathways decayed before consolidation. Fire spaced recall pulses to keep engrams alive.';
      btnResultAction.textContent = 'Retry Circuit';
    }

    resultScore.textContent = String(sim.score);
    resultBest.textContent = String(sim.bestScore);
    resultStability.textContent = `${integ}%`;

    // Sync window.game state snapshot
    if (window.game) {
      window.game.state.screen = sim.screen;
      window.game.state.score = sim.score;
      window.game.state.lives = Math.max(0, Math.ceil(sim.integrity / 34));
      window.game.state.level = sim.levelIndex + 1;
      window.game.state.levelName = sim.level.name;
      window.game.state.energy = Math.floor(sim.energy);
      window.game.state.integrity = Math.round(sim.integrity);
      window.game.state.consolidatedAnchors = anchors.consolidated;
      window.game.state.totalAnchors = anchors.total;
      window.game.state.activePulses = sim.pulses.length;
      window.game.state.dreamEchoes = sim.dreamEchoes.length;
      window.game.state.sensorySparks = sim.sparks.length;
    }
  };

  const persistProgress = (): void => {
    saveData.highScore = Math.max(saveData.highScore, sim.bestScore);
    saveData.unlockedLevel = Math.max(saveData.unlockedLevel, sim.levelIndex);
    saveData.muted = sound.isMuted();
    void saveState('synapse_weaver_save', saveData);
  };

  sim = new SynapseSimulation(sound, {
    onStateChange: syncHudAndOverlays,
    onLevelClear: () => {
      persistProgress();
      syncHudAndOverlays();
    },
    onVictory: () => {
      persistProgress();
      syncHudAndOverlays();
    },
    onGameOver: () => {
      persistProgress();
      syncHudAndOverlays();
    },
  });
  sim.bestScore = saveData.highScore;

  // Periodic & tab-close autosave
  registerAutoSave(
    () => ({
      synapse_weaver_save: {
        highScore: Math.max(saveData.highScore, sim.bestScore),
        unlockedLevel: Math.max(saveData.unlockedLevel, sim.levelIndex),
        muted: sound.isMuted(),
      },
    }),
    { intervalMs: 12000 },
  );

  // Canvas responsive sizing
  let viewW = window.innerWidth;
  let viewH = window.innerHeight;

  const handleResize = (): void => {
    viewW = window.innerWidth;
    viewH = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(viewW * dpr);
    canvas.height = Math.floor(viewH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  handleResize();
  window.addEventListener('resize', handleResize);

  // First-gesture audio unlock
  const unlockAudio = (): void => {
    void sound.initAndUnlock();
  };

  // Tool selection
  const setTool = (tool: ToolMode): void => {
    sim.tool = tool;
    for (const btn of toolButtons) {
      btn.classList.toggle('active', btn.dataset.tool === tool);
    }
    sound.playClick();
  };

  for (const btn of toolButtons) {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      unlockAudio();
      const t = btn.dataset.tool as ToolMode | undefined;
      if (t) setTool(t);
    });
  }

  btnStart.addEventListener('click', () => {
    unlockAudio();
    sim.startGame();
  });

  btnMute.addEventListener('click', () => {
    unlockAudio();
    sound.toggleMute();
    updateMuteLabel();
    persistProgress();
  });

  btnRestart.addEventListener('click', () => {
    unlockAudio();
    sim.restartLevel();
  });

  btnFirePulse.addEventListener('click', () => {
    unlockAudio();
    sim.fireRetrievalPulse();
  });

  btnResultAction.addEventListener('click', () => {
    unlockAudio();
    if (sim.screen === 'level_clear' || sim.screen === 'victory') {
      sim.nextLevel();
    } else {
      sim.restartLevel();
    }
  });

  // Canvas pointer interaction
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  canvas.addEventListener('pointermove', (e) => {
    const rect = canvas.getBoundingClientRect();
    const pos = renderer.screenToGrid(e.clientX - rect.left, e.clientY - rect.top);
    if (
      pos.col >= 0 &&
      pos.col < sim.level.cols &&
      pos.row >= 0 &&
      pos.row < sim.level.rows
    ) {
      sim.hoverCell = { col: pos.col, row: pos.row };
    } else {
      sim.hoverCell = null;
    }
  });

  canvas.addEventListener('pointerleave', () => {
    sim.hoverCell = null;
  });

  canvas.addEventListener('pointerdown', (e) => {
    unlockAudio();
    if (sim.screen !== 'playing') return;

    const rect = canvas.getBoundingClientRect();
    const pos = renderer.screenToGrid(e.clientX - rect.left, e.clientY - rect.top);

    // Check drifting sensory sparks first (generous tap radius!)
    if (e.button === 0 && sim.tryCollectSparkAt(pos.gx, pos.gy)) {
      return;
    }

    if (
      pos.col >= 0 &&
      pos.col < sim.level.cols &&
      pos.row >= 0 &&
      pos.row < sim.level.rows
    ) {
      sim.interactCell(pos.col, pos.row, e.button === 2);
    }
  });

  // Keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    unlockAudio();
    if (e.code === 'Space' || e.code === 'Enter') {
      if (sim.screen === 'title') {
        e.preventDefault();
        sim.startGame();
      } else if (sim.screen === 'playing') {
        e.preventDefault();
        sim.fireRetrievalPulse();
      } else {
        e.preventDefault();
        if (sim.screen === 'level_clear' || sim.screen === 'victory') {
          sim.nextLevel();
        } else {
          sim.restartLevel();
        }
      }
      return;
    }

    if (sim.screen !== 'playing') return;

    if (e.key === '1') setTool('auto');
    else if (e.key === '2') setTool('straight');
    else if (e.key === '3') setTool('elbow');
    else if (e.key === '4') setTool('tee');
    else if (e.key === '5') setTool('cross');
    else if (e.key === '6') setTool('prune');
    else if (e.key === 'r' || e.key === 'R') sim.restartLevel();
    else if (e.key === 'm' || e.key === 'M') {
      sound.toggleMute();
      updateMuteLabel();
      persistProgress();
    }
  });

  // Expose deterministic window.game handle
  window.game = {
    state: {
      screen: sim.screen,
      score: sim.score,
      lives: 3,
      level: sim.levelIndex + 1,
      levelName: sim.level.name,
      energy: sim.energy,
      integrity: sim.integrity,
      consolidatedAnchors: 0,
      totalAnchors: 1,
      activePulses: 0,
      dreamEchoes: 0,
      sensorySparks: sim.sparks.length,
      player: { x: 0, y: 0 },
    },
    sim(seconds: number): void {
      const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        sim.step(dt);
      }
      syncHudAndOverlays();
      renderer.render(ctx, viewW, viewH, sim);
    },
    pause(): void {
      sim.paused = true;
    },
    resume(): void {
      sim.paused = false;
    },
    startGame(): void {
      sim.startGame();
    },
    firePulse(): void {
      sim.fireRetrievalPulse();
    },
    loadLevel(index: number): void {
      sim.loadLevel(index, true);
    },
  };

  updateMuteLabel();
  syncHudAndOverlays();

  // Main animation loop
  let lastTime = performance.now();
  const loop = (now: number): void => {
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;

    sim.step(dt);
    // Keep HUD integrity/energy bar smoothly updated
    if (sim.screen === 'playing') {
      const integ = Math.round(sim.integrity);
      hudIntegrityVal.textContent = `${integ}%`;
      hudIntegrityBar.style.width = `${integ}%`;
      hudIntegrityBar.classList.toggle('integrity-low', integ < 35);
      hudIntegrityVal.classList.toggle('danger-text', integ < 35);
      if (window.game) {
        window.game.state.integrity = integ;
        window.game.state.energy = Math.floor(sim.energy);
        window.game.state.activePulses = sim.pulses.length;
        window.game.state.dreamEchoes = sim.dreamEchoes.length;
        window.game.state.sensorySparks = sim.sparks.length;
      }
    }

    renderer.render(ctx, viewW, viewH, sim);
    requestAnimationFrame(loop);
  };

  requestAnimationFrame(loop);
}

void bootstrap();
