import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { bioAudio } from './audio';
import { COLORS, UNIT_CONFIG } from './config';
import { classifyGesture } from './gesture';
import { BioDashboardRenderer } from './renderer';
import { ImmuneSimulation } from './simulation';
import { GesturePoint, UnitType } from './types';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const canvasWrap = document.getElementById('canvas-wrap') as HTMLDivElement;
const ctx = canvas.getContext('2d')!;

// HUD Elements
const elWave = document.getElementById('hud-wave')!;
const elClear = document.getElementById('hud-clear')!;
const elIntegrityVal = document.getElementById('hud-integrity-val')!;
const elIntegrityFill = document.getElementById('hud-integrity-fill') as HTMLDivElement;
const elFeverVal = document.getElementById('hud-fever-val')!;
const elFeverFill = document.getElementById('hud-fever-fill') as HTMLDivElement;
const elScore = document.getElementById('hud-score')!;
const elAtp = document.getElementById('hud-atp')!;
const elMute = document.getElementById('btn-mute') as HTMLButtonElement;
const elBanner = document.getElementById('wave-banner') as HTMLDivElement;

// Overlays
const elTitleOverlay = document.getElementById('title-overlay') as HTMLDivElement;
const elEndOverlay = document.getElementById('end-overlay') as HTMLDivElement;
const elEndEyebrow = document.getElementById('end-eyebrow')!;
const elEndTitle = document.getElementById('end-title')!;
const elEndDesc = document.getElementById('end-desc')!;
const elEndScore = document.getElementById('end-score')!;
const elEndWave = document.getElementById('end-wave')!;
const elEndBest = document.getElementById('end-best')!;
const btnStart = document.getElementById('btn-start') as HTMLButtonElement;
const btnRestart = document.getElementById('btn-restart') as HTMLButtonElement;
const btnEndless = document.getElementById('btn-endless') as HTMLButtonElement;
const titleHint = document.getElementById('title-hint')!;
const unitButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('.unit-btn'));

let bannerTimeout: number | null = null;
function showBanner(text: string, alert = false): void {
  elBanner.textContent = text;
  elBanner.classList.toggle('alert', alert);
  elBanner.classList.add('visible');
  if (bannerTimeout !== null) window.clearTimeout(bannerTimeout);
  bannerTimeout = window.setTimeout(() => {
    elBanner.classList.remove('visible');
  }, 2600);
}

const renderer = new BioDashboardRenderer();
const sim = new ImmuneSimulation({
  onBanner: (text, alert) => showBanner(text, alert),
  onWaveClear: () => {
    void saveState('high_score', Math.max(sim.bestScore, sim.score));
  },
  onVictory: () => {
    void saveState('high_score', Math.max(sim.bestScore, sim.score));
    openEndModal(true);
  },
  onGameOver: () => {
    void saveState('high_score', Math.max(sim.bestScore, sim.score));
    openEndModal(false);
  },
});

// Hydrate persistent high score
loadState<number>('high_score', 0)
  .then((best) => {
    if (Number.isFinite(best) && best > 0) {
      sim.bestScore = best;
    }
  })
  .catch(() => {});

// Device-aware control hint
if (window.matchMedia('(pointer: coarse)').matches) {
  titleHint.textContent = 'Draw gestures on any panel, or tap a unit below & tap to deploy';
}

function openEndModal(victory: boolean): void {
  elEndOverlay.classList.remove('hidden');
  elEndScore.textContent = String(sim.score);
  elEndWave.textContent = String(sim.wave);
  elEndBest.textContent = String(Math.max(sim.bestScore, sim.score));

  if (victory) {
    elEndEyebrow.textContent = 'Outbreak Neutralized';
    elEndTitle.textContent = 'HOST SURVIVED';
    elEndTitle.classList.remove('defeat');
    elEndDesc.textContent =
      'All five co-infection waves have been cleared with systemic homeostasis restored. Continue into Endless Surge or start a fresh defense.';
    btnEndless.classList.remove('hidden');
  } else {
    elEndEyebrow.textContent = 'Systemic Collapse';
    elEndTitle.textContent = 'IMMUNE FAILURE';
    elEndTitle.classList.add('defeat');
    elEndDesc.textContent =
      'Tissue necrosis overwhelmed the host defenses. Balance Macrophages, Neutrophil NETs, Lymph Node antibodies, and Regulatory T-Cells to survive.';
    btnEndless.classList.add('hidden');
  }
}

function startRun(): void {
  bioAudio.unlockAndStartBgm();
  bioAudio.playUiClick();
  elTitleOverlay.classList.add('hidden');
  elEndOverlay.classList.add('hidden');
  sim.startNewGame();
  syncHud();
}

btnStart.addEventListener('click', startRun);
btnRestart.addEventListener('click', startRun);
btnEndless.addEventListener('click', () => {
  bioAudio.unlockAndStartBgm();
  bioAudio.playUiClick();
  elEndOverlay.classList.add('hidden');
  sim.startEndless();
  syncHud();
});

// Mute toggle
function updateMuteButton(): void {
  const muted = bioAudio.isMuted();
  elMute.textContent = muted ? '🔇' : '🔊';
  elMute.classList.toggle('muted', muted);
}
elMute.addEventListener('click', () => {
  bioAudio.toggleMute();
  updateMuteButton();
});
updateMuteButton();

// Unit toolbar selection
function selectUnit(unit: UnitType): void {
  sim.selectedUnit = unit;
  bioAudio.playUiClick();
  syncUnitButtons();
}

function syncUnitButtons(): void {
  for (const btn of unitButtons) {
    const unit = btn.dataset.unit as UnitType;
    btn.classList.toggle('active', sim.selectedUnit === unit);
    btn.classList.toggle('on-cooldown', sim.unitCooldowns[unit] > 0 || sim.atp < UNIT_CONFIG[unit].cost);
  }
}

for (const btn of unitButtons) {
  btn.addEventListener('click', () => {
    bioAudio.unlockAndStartBgm();
    const unit = btn.dataset.unit as UnitType;
    selectUnit(unit);
  });
}

// Keyboard hotkeys: 1-4 select unit, Q/W/E match lymph node antibody armor, M mute
window.addEventListener('keydown', (e) => {
  if (e.key === '1') selectUnit('macrophage');
  else if (e.key === '2') selectUnit('neutrophil');
  else if (e.key === '3') selectUnit('antibody');
  else if (e.key === '4') selectUnit('treg');
  else if (e.key.toLowerCase() === 'q' && sim.screen === 'playing') sim.selectArmorAndDispatch('triangle');
  else if (e.key.toLowerCase() === 'w' && sim.screen === 'playing') sim.selectArmorAndDispatch('circle');
  else if (e.key.toLowerCase() === 'e' && sim.screen === 'playing') sim.selectArmorAndDispatch('diamond');
  else if (e.key.toLowerCase() === 'm') {
    bioAudio.toggleMute();
    updateMuteButton();
  } else if ((e.key === 'Enter' || e.key === ' ') && sim.screen === 'title') {
    e.preventDefault();
    startRun();
  }
});

// --- GESTURE DRAWING & POINTER INPUT ---
let drawing = false;
let activePointerId: number | null = null;
let strokePoints: GesturePoint[] = [];

function getCanvasPos(e: PointerEvent): { x: number; y: number } {
  const rect = canvas.getBoundingClientRect();
  return {
    x: e.clientX - rect.left,
    y: e.clientY - rect.top,
  };
}

canvas.addEventListener('pointerdown', (e) => {
  bioAudio.unlockAndStartBgm();
  if (sim.screen !== 'playing') return;
  if (activePointerId !== null) return;
  activePointerId = e.pointerId;
  canvas.setPointerCapture(e.pointerId);
  drawing = true;
  const pos = getCanvasPos(e);
  strokePoints = [{ x: pos.x, y: pos.y, t: performance.now() }];
});

canvas.addEventListener('pointermove', (e) => {
  if (!drawing || e.pointerId !== activePointerId) return;
  const pos = getCanvasPos(e);
  const last = strokePoints[strokePoints.length - 1];
  const dist = Math.hypot(pos.x - last.x, pos.y - last.y);
  if (dist >= 4) {
    strokePoints.push({ x: pos.x, y: pos.y, t: performance.now() });
    bioAudio.playGestureHum(dist / 24);
  }
});

function finishStroke(e: PointerEvent): void {
  if (!drawing || e.pointerId !== activePointerId) return;
  drawing = false;
  activePointerId = null;

  const result = classifyGesture(strokePoints);
  const hit = renderer.hitTestPanel(result.centerX, result.centerY);
  if (hit) {
    if (result.kind === 'tap' || !result.unit) {
      sim.handleTap(hit.panel.id, hit.nx, hit.ny);
    } else {
      sim.handleGesture(hit.panel.id, result.unit, hit.nx, hit.ny, result.label ?? result.unit);
      syncUnitButtons();
    }
  }
  strokePoints = [];
}

canvas.addEventListener('pointerup', finishStroke);
canvas.addEventListener('pointercancel', () => {
  drawing = false;
  activePointerId = null;
  strokePoints = [];
});

// --- RESPONSIVE RESIZING ---
let dpr = 1;
function handleResize(): void {
  const w = canvasWrap.clientWidth || window.innerWidth;
  const h = canvasWrap.clientHeight || Math.max(240, window.innerHeight - 120);
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(w * dpr);
  canvas.height = Math.floor(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  renderer.computeLayout(w, h);
}

window.addEventListener('resize', handleResize);
handleResize();

// --- HUD SYNC ---
function syncHud(): void {
  elWave.textContent = sim.endless ? `${sim.wave} ∞` : `${sim.wave} / 5`;
  elClear.textContent = `${sim.getClearancePercent()}%`;
  elScore.textContent = String(sim.score);
  elAtp.textContent = String(Math.floor(sim.atp));

  const integrityPct = Math.round(sim.integrity);
  elIntegrityVal.textContent = `${integrityPct}%`;
  elIntegrityFill.style.width = `${integrityPct}%`;
  const intColor =
    integrityPct < 30 ? COLORS.coral : integrityPct < 60 ? COLORS.amber : COLORS.lime;
  elIntegrityFill.style.backgroundColor = intColor;
  elIntegrityFill.style.color = intColor;
  elIntegrityVal.style.color = intColor;

  const feverPct = Math.round(sim.fever);
  elFeverVal.textContent = `${sim.getFeverCelsius().toFixed(1)}°C`;
  elFeverFill.style.width = `${feverPct}%`;
  const feverColor =
    feverPct > 75 ? COLORS.coral : feverPct > 48 ? COLORS.amber : COLORS.lime;
  elFeverFill.style.backgroundColor = feverColor;
  elFeverFill.style.color = feverColor;
  elFeverVal.style.color = feverColor;

  syncUnitButtons();
}

// --- MAIN LOOP & DETERMINISTIC WINDOW.GAME HANDLE ---
let paused = false;
let lastTs = performance.now();

function frame(now: number): void {
  const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
  lastTs = now;

  if (!paused) {
    sim.step(dt);
    syncHud();
  }

  const trailColor = UNIT_CONFIG[sim.selectedUnit].color;
  renderer.render(ctx, sim, strokePoints, trailColor);
  requestAnimationFrame(frame);
}

// Expose window.game for automated playtesting & deterministic simulation stepping
window.game = {
  get state() {
    return {
      screen: sim.screen,
      score: sim.score,
      lives: Math.max(0, 4 - sim.getNecrosisPanels().length),
      wave: sim.wave,
      integrity: Math.round(sim.integrity),
      fever: Math.round(sim.fever),
      atp: Math.round(sim.atp),
      clearance: sim.getClearancePercent(),
      selectedUnit: sim.selectedUnit,
      selectedArmor: sim.selectedArmor,
      necrosisPanels: sim.getNecrosisPanels(),
      player: { x: 0.5, y: 0.5 },
    };
  },
  sim(seconds: number) {
    const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
    const dt = seconds / steps;
    for (let i = 0; i < steps; i++) {
      sim.step(dt);
    }
    syncHud();
    renderer.render(ctx, sim, strokePoints, UNIT_CONFIG[sim.selectedUnit].color);
  },
  pause() {
    paused = true;
  },
  resume() {
    paused = false;
    lastTs = performance.now();
  },
  startGame() {
    startRun();
  },
};

// Wait for custom OFL fonts before first canvas render
document.fonts.ready.finally(() => {
  handleResize();
  syncHud();
  requestAnimationFrame(frame);
});
