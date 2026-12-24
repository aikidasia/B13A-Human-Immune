import { createAudio } from '@pillowfort/web-kit/audio';
import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { GRID_SIZE, TOOL_CONFIG } from './constants';
import { OrigamiRenderer } from './renderer';
import { OrigamiSimulation } from './simulation';
import type { AudioCue, ToolId } from './types';

const STORAGE_KEY = 'amyloid_origami_v1';

interface SavedProgress {
  bestScore: number;
}

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const landscapeCanvas = document.getElementById('landscape-canvas') as HTMLCanvasElement | null;
const hudEl = document.getElementById('hud') as HTMLDivElement;
const titleOverlay = document.getElementById('title-overlay') as HTMLDivElement;
const gameoverOverlay = document.getElementById('gameover-overlay') as HTMLDivElement;

const hudWave = document.getElementById('hud-wave') as HTMLSpanElement;
const hudStability = document.getElementById('hud-stability') as HTMLSpanElement;
const hudEnergy = document.getElementById('hud-energy') as HTMLSpanElement;
const hudScore = document.getElementById('hud-score') as HTMLSpanElement;
const hudCycleFill = document.getElementById('hud-cycle-fill') as HTMLDivElement;
const hudTip = document.getElementById('hud-tip') as HTMLDivElement;

const cdThermal = document.getElementById('cd-thermal') as HTMLSpanElement;
const chargesPurge = document.getElementById('charges-purge') as HTMLSpanElement;

const btnStart = document.getElementById('btn-start') as HTMLButtonElement;
const btnRetry = document.getElementById('btn-retry') as HTMLButtonElement;
const btnPause = document.getElementById('btn-pause') as HTMLButtonElement;
const btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
const btnRestart = document.getElementById('btn-restart') as HTMLButtonElement;
const titleHowLine = document.getElementById('title-how-line') as HTMLDivElement;

const goScore = document.getElementById('go-score') as HTMLDivElement;
const goWave = document.getElementById('go-wave') as HTMLDivElement;
const goRefolded = document.getElementById('go-refolded') as HTMLDivElement;
const goReason = document.getElementById('gameover-reason') as HTMLParagraphElement;

const toolButtons: Record<ToolId, HTMLButtonElement> = {
  chaperone: document.getElementById('tool-chaperone') as HTMLButtonElement,
  barrier: document.getElementById('tool-barrier') as HTMLButtonElement,
  thermal: document.getElementById('tool-thermal') as HTMLButtonElement,
  purge: document.getElementById('tool-purge') as HTMLButtonElement,
};

const isCoarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false;
if (isCoarsePointer && titleHowLine) {
  titleHowLine.textContent = 'Tap a tool below, then tap any protein tile to act';
}

// Audio setup via @pillowfort/web-kit/audio
const audio = createAudio({
  bgmVolume: 0.32,
  sfxVolume: 0.7,
  muteStorageKey: 'amyloid_origami_muted',
  defaultSfxMinGapMs: 40,
});

let audioLoaded = false;
let bgmStarted = false;

const AUDIO_TRACKS: Record<string, string> = {
  bgm: 'assets/audio/bgm_origami.mp3',
  paper_fold: 'assets/audio/sfx_paper_fold.wav',
  chaperone: 'assets/audio/sfx_chaperone.wav',
  barrier: 'assets/audio/sfx_barrier.wav',
  thermal: 'assets/audio/sfx_thermal.wav',
  clump: 'assets/audio/sfx_clump.wav',
  pressure: 'assets/audio/sfx_pressure.wav',
  purge: 'assets/audio/sfx_purge.wav',
  clear: 'assets/audio/sfx_clear.wav',
  gameover: 'assets/audio/sfx_gameover.wav',
  click: 'assets/audio/sfx_click.wav',
};

function unlockAndStartAudio(): void {
  audio.unlock();
  if (!audioLoaded) {
    audioLoaded = true;
    audio.load(AUDIO_TRACKS).then(() => {
      if (!bgmStarted && !audio.isMuted()) {
        bgmStarted = true;
        audio.playBgm('bgm', { loop: true, fadeMs: 700 });
      }
    }).catch(() => {
      // Ignore audio load errors in headless environments
    });
  } else if (!bgmStarted && !audio.isMuted()) {
    bgmStarted = true;
    audio.playBgm('bgm', { loop: true, fadeMs: 400 });
  }
}

function playCue(cue: AudioCue): void {
  if (!audioLoaded || audio.isMuted()) return;
  audio.playSfx(cue, { jitter: 0.04 });
}

function updateMuteButton(): void {
  btnMute.textContent = audio.isMuted() ? 'SFX OFF' : 'SFX ON';
}

const renderer = new OrigamiRenderer(canvas, landscapeCanvas);
const sim = new OrigamiSimulation(playCue, () => {
  syncHud();
  if (sim.screen === 'gameover') {
    saveState<SavedProgress>(STORAGE_KEY, { bestScore: sim.bestScore }).catch(() => {});
  }
});

// Hydrate saved best score
loadState<SavedProgress>(STORAGE_KEY, { bestScore: 0 })
  .then((saved) => {
    if (saved && typeof saved.bestScore === 'number') {
      sim.bestScore = Math.max(sim.bestScore, saved.bestScore);
    }
  })
  .catch(() => {});

function syncHud(): void {
  const snap = sim.getSnapshot();
  window.game!.state = snap;

  if (snap.screen === 'title') {
    titleOverlay.classList.remove('hidden');
    gameoverOverlay.classList.add('hidden');
    hudEl.classList.add('hidden');
  } else if (snap.screen === 'playing') {
    titleOverlay.classList.add('hidden');
    gameoverOverlay.classList.add('hidden');
    hudEl.classList.remove('hidden');
  } else {
    titleOverlay.classList.add('hidden');
    gameoverOverlay.classList.remove('hidden');
    hudEl.classList.remove('hidden');
    goScore.textContent = String(snap.score);
    goWave.textContent = String(snap.wave);
    goRefolded.textContent = String(snap.refoldedCount);
    goReason.textContent = sim.gameOverReason;
  }

  hudWave.textContent = String(snap.wave).padStart(2, '0');
  hudStability.textContent = `${snap.stability}%`;
  hudStability.className =
    'stat-value ' + (snap.stability >= 55 ? 'teal' : snap.stability >= 35 ? 'amber' : 'crimson');
  hudEnergy.textContent = String(snap.energy);
  hudScore.textContent = String(snap.score);

  const cyclePct = Math.min(100, Math.max(0, (sim.tickTimer / sim.tickDuration) * 100));
  hudCycleFill.style.width = `${cyclePct.toFixed(1)}%`;

  btnPause.textContent = sim.paused ? 'RESUME' : 'PAUSE';

  // Tool states
  const tools: ToolId[] = ['chaperone', 'barrier', 'thermal', 'purge'];
  for (const id of tools) {
    const btn = toolButtons[id];
    const cost = TOOL_CONFIG[id].cost;
    btn.classList.toggle('active', snap.selectedTool === id);
    const unavailable =
      snap.energy < cost ||
      (id === 'thermal' && sim.thermalCooldown > 0) ||
      (id === 'purge' && sim.purgeCharges <= 0);
    btn.classList.toggle('disabled', unavailable);
  }

  cdThermal.textContent =
    sim.thermalCooldown > 0 ? `${Math.ceil(sim.thermalCooldown)}s` : 'READY';
  chargesPurge.textContent = `x${sim.purgeCharges}`;

  const cfg = TOOL_CONFIG[snap.selectedTool];
  hudTip.textContent = isCoarsePointer ? cfg.tipTouch : cfg.tipDesktop;
}

// Viewport resize handling
let viewW = window.innerWidth;
let viewH = window.innerHeight;

function handleResize(): void {
  viewW = window.innerWidth;
  viewH = window.innerHeight;
  renderer.resize(viewW, viewH);
}
window.addEventListener('resize', handleResize);
handleResize();

// Pointer input on canvas
canvas.addEventListener('pointermove', (e) => {
  const cell = renderer.screenToCell(e.clientX, e.clientY);
  if (cell) {
    sim.hoverRow = cell.row;
    sim.hoverCol = cell.col;
    sim.pointerOnGrid = true;
  } else {
    sim.pointerOnGrid = false;
  }
});

canvas.addEventListener('pointerleave', () => {
  sim.pointerOnGrid = false;
});

canvas.addEventListener('pointerdown', (e) => {
  unlockAndStartAudio();
  if (sim.screen !== 'playing') return;
  const cell = renderer.screenToCell(e.clientX, e.clientY);
  if (cell) {
    sim.hoverRow = cell.row;
    sim.hoverCol = cell.col;
    sim.pointerOnGrid = true;
    sim.actAt(cell.row, cell.col);
    if (isCoarsePointer && navigator.vibrate) {
      navigator.vibrate(12);
    }
  }
});

// Tool dock buttons
(Object.keys(toolButtons) as ToolId[]).forEach((id) => {
  toolButtons[id].addEventListener('click', () => {
    unlockAndStartAudio();
    sim.selectTool(id);
  });
});

btnStart.addEventListener('click', () => {
  unlockAndStartAudio();
  sim.startNewGame();
});

btnRetry.addEventListener('click', () => {
  unlockAndStartAudio();
  sim.startNewGame();
});

btnPause.addEventListener('click', () => {
  unlockAndStartAudio();
  if (sim.screen === 'playing') {
    sim.paused = !sim.paused;
    playCue('click');
    syncHud();
  }
});

btnMute.addEventListener('click', () => {
  unlockAndStartAudio();
  audio.toggleMute();
  if (!audio.isMuted() && !bgmStarted && audioLoaded) {
    bgmStarted = true;
    audio.playBgm('bgm', { loop: true, fadeMs: 300 });
  }
  updateMuteButton();
});

btnRestart.addEventListener('click', () => {
  unlockAndStartAudio();
  sim.startNewGame();
});

// Keyboard shortcuts
window.addEventListener('keydown', (e) => {
  unlockAndStartAudio();
  if (sim.screen === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
    e.preventDefault();
    sim.startNewGame();
    return;
  }
  if (sim.screen === 'gameover' && (e.code === 'Enter' || e.code === 'KeyR')) {
    e.preventDefault();
    sim.startNewGame();
    return;
  }
  if (sim.screen !== 'playing') return;

  if (e.code === 'Digit1') sim.selectTool('chaperone');
  else if (e.code === 'Digit2') sim.selectTool('barrier');
  else if (e.code === 'Digit3') sim.selectTool('thermal');
  else if (e.code === 'Digit4') sim.selectTool('purge');
  else if (e.code === 'Space') {
    e.preventDefault();
    sim.triggerThermalAtBestTarget();
  } else if (e.code === 'KeyR') {
    e.preventDefault();
    sim.startNewGame();
  } else if (e.code === 'KeyP') {
    sim.paused = !sim.paused;
    syncHud();
  } else if (e.code === 'KeyM') {
    audio.toggleMute();
    updateMuteButton();
  } else if (e.code === 'ArrowUp' || e.code === 'KeyW') {
    sim.pointerOnGrid = true;
    sim.hoverRow = (sim.hoverRow - 1 + GRID_SIZE) % GRID_SIZE;
  } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
    sim.pointerOnGrid = true;
    sim.hoverRow = (sim.hoverRow + 1) % GRID_SIZE;
  } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
    sim.pointerOnGrid = true;
    sim.hoverCol = (sim.hoverCol - 1 + GRID_SIZE) % GRID_SIZE;
  } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
    sim.pointerOnGrid = true;
    sim.hoverCol = (sim.hoverCol + 1) % GRID_SIZE;
  } else if (e.code === 'Enter') {
    sim.pointerOnGrid = true;
    sim.actAt(sim.hoverRow, sim.hoverCol);
  }
});

// Hardware gamepad polling (optional navigation & action)
let gpCooldown = 0;
function pollGamepad(dt: number): void {
  if (gpCooldown > 0) {
    gpCooldown -= dt;
    return;
  }
  const pads = navigator.getGamepads?.();
  if (!pads) return;
  const gp = pads[0];
  if (!gp) return;

  const ax = gp.axes[0] ?? 0;
  const ay = gp.axes[1] ?? 0;
  if (Math.abs(ax) > 0.55 || Math.abs(ay) > 0.55) {
    sim.pointerOnGrid = true;
    if (ax > 0.55) sim.hoverCol = (sim.hoverCol + 1) % GRID_SIZE;
    else if (ax < -0.55) sim.hoverCol = (sim.hoverCol - 1 + GRID_SIZE) % GRID_SIZE;
    if (ay > 0.55) sim.hoverRow = (sim.hoverRow + 1) % GRID_SIZE;
    else if (ay < -0.55) sim.hoverRow = (sim.hoverRow - 1 + GRID_SIZE) % GRID_SIZE;
    gpCooldown = 0.16;
  }
  if (gp.buttons[0]?.pressed) {
    if (sim.screen === 'title' || sim.screen === 'gameover') sim.startNewGame();
    else sim.actAt(sim.hoverRow, sim.hoverCol);
    gpCooldown = 0.24;
  } else if (gp.buttons[1]?.pressed && sim.screen === 'playing') {
    const order: ToolId[] = ['chaperone', 'barrier', 'thermal', 'purge'];
    const next = order[(order.indexOf(sim.selectedTool) + 1) % order.length];
    sim.selectTool(next);
    gpCooldown = 0.24;
  } else if (gp.buttons[2]?.pressed && sim.screen === 'playing') {
    sim.triggerThermalAtBestTarget();
    gpCooldown = 0.3;
  }
}

// Expose deterministic window.game handle
window.game = {
  state: sim.getSnapshot(),
  sim(seconds: number): void {
    const steps = Math.max(1, Math.round(seconds * 60));
    const dt = seconds / steps;
    for (let i = 0; i < steps; i++) {
      sim.update(dt);
    }
    syncHud();
    renderer.render(sim, viewW, viewH);
  },
  pause(): void {
    sim.paused = true;
    syncHud();
  },
  resume(): void {
    sim.paused = false;
    syncHud();
  },
  start(): void {
    sim.startNewGame();
    renderer.render(sim, viewW, viewH);
  },
  restart(): void {
    sim.startNewGame();
    renderer.render(sim, viewW, viewH);
  },
  selectTool(tool: ToolId): void {
    sim.selectTool(tool);
  },
  actAt(row: number, col: number): boolean {
    const ok = sim.actAt(row, col);
    renderer.render(sim, viewW, viewH);
    return ok;
  },
};

updateMuteButton();
syncHud();

// Main RAF loop
let lastTs = performance.now();
let hudAccum = 0;

function frame(now: number): void {
  const dt = Math.min(0.05, Math.max(0, (now - lastTs) / 1000));
  lastTs = now;

  pollGamepad(dt);
  sim.update(dt);
  renderer.render(sim, viewW, viewH);

  hudAccum += dt;
  if (hudAccum >= 0.08) {
    hudAccum = 0;
    syncHud();
  }

  requestAnimationFrame(frame);
}

// Ensure custom fonts are ready before initial crisp canvas text render
if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(() => {
    renderer.render(sim, viewW, viewH);
  }).catch(() => {});
}

requestAnimationFrame(frame);
