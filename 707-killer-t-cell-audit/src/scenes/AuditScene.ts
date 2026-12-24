import Phaser from 'phaser';
import { drawCellMhcWindow, drawScannerBeam } from '../peptideRenderer';
import type { AuditAudio } from '../audio';
import type {
  BannerPayload,
  CellType,
  GameScreen,
  GameStateSnapshot,
  HealthyShape,
  UIStatePayload,
  VerdictAction,
  ViralShape,
} from '../types';

interface DeskSlot {
  x: number;
  y: number;
  occupiedById: number | null;
}

interface CellEntity {
  id: number;
  slotIndex: number;
  sprite: Phaser.GameObjects.Image;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  radius: number;
  type: CellType;
  healthyShape: HealthyShape;
  viralShape: ViralShape;
  showingViral: boolean;
  mutateTimer: number;
  mutateInterval: number;
  mutationFlash: number;
  scanProgress: number;
  patienceLeft: number;
  patienceMax: number;
  resolving: boolean;
}

interface WasteEntity {
  id: number;
  sprite: Phaser.GameObjects.Image;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  rotSpeed: number;
}

interface AmbientMote {
  x: number;
  y: number;
  r: number;
  vy: number;
  alpha: number;
}

const SHIFT_DURATION_SEC = 90;
const MAX_INTEGRITY = 5;
const LOCKDOWN_DURATION_SEC = 2.6;
const HEALTHY_SHAPES: HealthyShape[] = ['hex', 'circle', 'diamond'];
const VIRAL_SHAPES: ViralShape[] = ['spike', 'fork', 'zigzag'];

export interface SceneCallbacks {
  audio: AuditAudio;
  onUIState: (state: UIStatePayload) => void;
  onBanner: (banner: BannerPayload) => void;
  onHighScoreChanged: (highScore: number) => void;
  onReady: () => void;
}

export class AuditScene extends Phaser.Scene {
  private callbacks!: SceneCallbacks;

  // Visual layers
  private bgImage!: Phaser.GameObjects.Image;
  private ambientGraphics!: Phaser.GameObjects.Graphics;
  private beamGraphics!: Phaser.GameObjects.Graphics;
  private overlayGraphics!: Phaser.GameObjects.Graphics;
  private lockdownOverlayGraphics!: Phaser.GameObjects.Graphics;

  // Viewport layout
  private viewW = 1280;
  private viewH = 720;
  private emitterX = 640;
  private emitterY = 610;
  private cellRadius = 64;
  private slots: DeskSlot[] = [];

  // Game state
  private screen: GameScreen = 'title';
  private paused = false;
  private score = 0;
  private highScore = 0;
  private streak = 0;
  private bestStreak = 0;
  private lives = MAX_INTEGRITY;
  private timeLeft = SHIFT_DURATION_SEC;
  private lockdownLeft = 0;
  private cellsAudited = 0;
  private mistakes = 0;
  private victory = false;
  private elapsedSec = 0;

  // Entities
  private nextEntityId = 1;
  private cells: CellEntity[] = [];
  private wastes: WasteEntity[] = [];
  private ambientMotes: AmbientMote[] = [];
  private focusedCellId: number | null = null;
  private beamBlocked = false;
  private beamHitX = 0;
  private beamHitY = 0;

  // Spawners
  private cellSpawnTimer = 0;
  private wasteSpawnTimer = 4;
  private titleDemoTimer = 0;

  // Input & gamepad state
  private prevGamepadButtons: boolean[] = [];
  private boundResizeHandler?: (gameSize: Phaser.Structs.Size) => void;
  private boundKeyHandler?: (event: KeyboardEvent) => void;

  constructor() {
    super({ key: 'AuditScene' });
  }

  public configure(callbacks: SceneCallbacks, initialHighScore: number): void {
    this.callbacks = callbacks;
    this.highScore = initialHighScore;
  }

  public preload(): void {
    this.load.image('bg_desk', 'assets/backgrounds/microscope_desk.png');
    this.load.image('cell_base', 'assets/sprites/cell_base.png');
    this.load.image('nk_cell', 'assets/sprites/nk_cell.png');
    this.load.image('waste_particle', 'assets/sprites/waste_particle.png');
  }

  public create(): void {
    // Reset per-run state safely
    this.cells = [];
    this.wastes = [];
    this.focusedCellId = null;
    this.screen = 'title';
    this.paused = false;
    this.elapsedSec = 0;
    this.lockdownLeft = 0;
    this.beamBlocked = false;
    this.prevGamepadButtons = [];

    // Create layered graphics & background
    this.bgImage = this.add.image(0, 0, 'bg_desk').setOrigin(0.5, 0.5).setDepth(0);
    this.ambientGraphics = this.add.graphics().setDepth(1);
    this.beamGraphics = this.add.graphics().setDepth(5);
    this.overlayGraphics = this.add.graphics().setDepth(20);
    this.lockdownOverlayGraphics = this.add.graphics().setDepth(40);

    // Initialize ambient floating motes
    this.ambientMotes = [];
    for (let i = 0; i < 24; i++) {
      this.ambientMotes.push({
        x: Math.random(),
        y: Math.random(),
        r: 1.5 + Math.random() * 2.5,
        vy: 0.012 + Math.random() * 0.022,
        alpha: 0.14 + Math.random() * 0.28,
      });
    }

    // Initial responsive layout
    this.layoutViewport(this.scale.width, this.scale.height);

    // Subscribe to resize with proper shutdown cleanup
    this.boundResizeHandler = (gameSize: Phaser.Structs.Size) => {
      this.layoutViewport(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.boundResizeHandler);

    // Pointer interaction for clicking cells & clicking/swiping waste
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.screen !== 'playing' || this.paused) return;
      this.callbacks.audio.unlockAndStartBgm();
      this.handleDeskPointer(pointer.x, pointer.y, true);
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (!pointer.isDown || this.screen !== 'playing' || this.paused) return;
      // Allow swiping across waste particles to clear them effortlessly
      this.tryClearWasteAt(pointer.x, pointer.y);
    });

    // Keyboard shortcuts
    this.boundKeyHandler = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const key = e.key.toLowerCase();

      if (this.screen === 'title' && (key === 'enter' || key === ' ')) {
        e.preventDefault();
        this.startShift();
        return;
      }
      if (this.screen === 'gameover' && (key === 'enter' || key === ' ')) {
        e.preventDefault();
        this.startShift();
        return;
      }
      if (this.screen !== 'playing' || this.paused) return;

      if (key === '1' || key === 'q') {
        this.issueVerdict('spare');
      } else if (key === '2' || key === 'w') {
        this.issueVerdict('apoptosis');
      } else if (key === '3' || key === 'e') {
        this.issueVerdict('nk');
      } else if (key === 'tab' || key === 'arrowright' || key === 'd') {
        e.preventDefault();
        this.cycleFocusedCell(1);
      } else if (key === 'arrowleft' || key === 'a') {
        e.preventDefault();
        this.cycleFocusedCell(-1);
      } else if (key === ' ') {
        e.preventDefault();
        this.clearNearestBlockingWaste();
      }
    };
    window.addEventListener('keydown', this.boundKeyHandler);

    this.events.once('shutdown', () => {
      if (this.boundResizeHandler) {
        this.scale.off('resize', this.boundResizeHandler);
      }
      if (this.boundKeyHandler) {
        window.removeEventListener('keydown', this.boundKeyHandler);
      }
    });

    // Populate a calm live background scene on the title screen
    this.spawnTitleShowcaseCells();
    this.emitUIState();
    this.callbacks.onReady();
  }

  private layoutViewport(width: number, height: number): void {
    this.viewW = Math.max(320, width);
    this.viewH = Math.max(240, height);

    // Cover-scale background image cleanly
    if (this.bgImage) {
      this.bgImage.setPosition(this.viewW / 2, this.viewH / 2);
      const texW = this.bgImage.width || 2048;
      const texH = this.bgImage.height || 1024;
      const scale = Math.max(this.viewW / texW, this.viewH / texH);
      this.bgImage.setScale(scale);
    }

    const isCompactHeight = this.viewH < 480;
    const isPortrait = this.viewW < this.viewH * 0.92;

    // Safe vertical play zone between top HUD and bottom verdict dock
    const topMargin = isCompactHeight ? 54 : 84;
    const bottomMargin = isCompactHeight ? 96 : 138;
    const usableH = Math.max(140, this.viewH - topMargin - bottomMargin);
    const centerY = topMargin + usableH * 0.48;

    // Emitter hub sits cleanly above bottom status bar
    this.emitterX = this.viewW / 2;
    this.emitterY = this.viewH - bottomMargin - (isCompactHeight ? 2 : 8);

    // Compute ergonomic cell radius
    this.cellRadius = Phaser.Math.Clamp(
      Math.min(this.viewW / (isPortrait ? 4.4 : 8.5), usableH / (isPortrait ? 4.4 : 2.9)),
      36,
      72,
    );

    // 4 inspection desk slots arranged in a clean arc or 2x2 grid
    const newCoords: Array<{ x: number; y: number }> = isPortrait
      ? [
          { x: this.viewW * 0.28, y: topMargin + usableH * 0.27 },
          { x: this.viewW * 0.72, y: topMargin + usableH * 0.27 },
          { x: this.viewW * 0.28, y: topMargin + usableH * 0.68 },
          { x: this.viewW * 0.72, y: topMargin + usableH * 0.68 },
        ]
      : [
          { x: this.viewW * 0.19, y: centerY + usableH * 0.06 },
          { x: this.viewW * 0.39, y: centerY - usableH * 0.11 },
          { x: this.viewW * 0.61, y: centerY - usableH * 0.11 },
          { x: this.viewW * 0.81, y: centerY + usableH * 0.06 },
        ];

    if (this.slots.length === 0) {
      this.slots = newCoords.map((c) => ({ x: c.x, y: c.y, occupiedById: null }));
    } else {
      for (let i = 0; i < this.slots.length; i++) {
        this.slots[i].x = newCoords[i].x;
        this.slots[i].y = newCoords[i].y;
      }
    }

    // Update live cell target positions and uniform scale
    const targetDisplayDiameter = this.cellRadius * 2;
    for (const cell of this.cells) {
      const slot = this.slots[cell.slotIndex];
      if (slot && !cell.resolving) {
        cell.targetX = slot.x;
        cell.targetY = slot.y;
      }
      cell.radius = this.cellRadius;
      const scale = targetDisplayDiameter / 248; // cell_base opaque body is 248x248
      cell.sprite.setScale(scale);
    }
  }

  public startShift(): void {
    this.callbacks.audio.unlockAndStartBgm();
    this.callbacks.audio.playSfx('click');

    this.clearAllEntities();

    this.screen = 'playing';
    this.paused = false;
    this.score = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.lives = MAX_INTEGRITY;
    this.timeLeft = SHIFT_DURATION_SEC;
    this.lockdownLeft = 0;
    this.cellsAudited = 0;
    this.mistakes = 0;
    this.victory = false;
    this.beamBlocked = false;
    this.focusedCellId = null;

    this.cellSpawnTimer = 0.6;
    this.wasteSpawnTimer = 8.0;

    // Immediately populate 2 starter cells so desk is active on frame 1
    this.spawnCell('healthy');
    this.spawnCell('infected');
    this.autoSelectFocusCell();

    this.callbacks.onBanner({
      text: 'SHIFT STARTED — AUDIT MHC-I WINDOWS',
      tone: 'info',
      durationMs: 1800,
    });
    this.emitUIState();
  }

  public setPaused(p: boolean): void {
    this.paused = p;
  }

  public setHighScore(val: number): void {
    if (val > this.highScore) {
      this.highScore = val;
      this.emitUIState();
    }
  }

  public getMultiplier(): number {
    if (this.streak >= 15) return 5;
    if (this.streak >= 10) return 4;
    if (this.streak >= 6) return 3;
    if (this.streak >= 3) return 2;
    return 1;
  }

  public getScanSpeedMultiplier(): number {
    return 1 + (this.getMultiplier() - 1) * 0.35;
  }

  private clearAllEntities(): void {
    for (const c of this.cells) {
      c.sprite.destroy();
    }
    this.cells = [];
    for (const w of this.wastes) {
      w.sprite.destroy();
    }
    this.wastes = [];
    for (const s of this.slots) {
      s.occupiedById = null;
    }
    this.focusedCellId = null;
  }

  private spawnTitleShowcaseCells(): void {
    this.clearAllEntities();
    const demoTypes: CellType[] = ['healthy', 'infected', 'hidden', 'mutated'];
    for (let i = 0; i < Math.min(4, this.slots.length); i++) {
      this.spawnCell(demoTypes[i], i, true);
    }
    if (this.cells.length > 0) {
      this.focusedCellId = this.cells[1].id;
      this.cells[1].scanProgress = 1;
    }
  }

  public update(_time: number, deltaMs: number): void {
    if (this.paused) return;
    const dt = Math.min(deltaMs / 1000, 0.05);
    this.stepSimulation(dt);
  }

  public stepSimulation(dt: number): void {
    this.elapsedSec += dt;

    // Update ambient background motes
    for (const m of this.ambientMotes) {
      m.y -= m.vy * dt;
      if (m.y < -0.05) {
        m.y = 1.05;
        m.x = Math.random();
      }
    }

    if (this.screen === 'title') {
      this.updateTitleDemo(dt);
      this.renderDynamicLayers();
      return;
    }

    if (this.screen !== 'playing') {
      this.renderDynamicLayers();
      return;
    }

    this.pollGamepad();

    // Shift countdown
    this.timeLeft -= dt;
    if (this.timeLeft <= 0) {
      this.timeLeft = 0;
      this.finishShift(true);
      this.renderDynamicLayers();
      return;
    }

    // Scanner lockdown timer
    if (this.lockdownLeft > 0) {
      this.lockdownLeft = Math.max(0, this.lockdownLeft - dt);
    }

    // Determine current wave phase based on elapsed shift time
    const shiftElapsed = SHIFT_DURATION_SEC - this.timeLeft;
    const maxConcurrentCells = shiftElapsed < 18 ? 2 : shiftElapsed < 48 ? 3 : 4;
    const spawnInterval = shiftElapsed < 18 ? 3.2 : shiftElapsed < 48 ? 2.4 : 1.75;

    // Spawn cells into free slots
    this.cellSpawnTimer -= dt;
    const activeCount = this.cells.filter((c) => !c.resolving).length;
    if (this.cellSpawnTimer <= 0 && activeCount < maxConcurrentCells) {
      this.spawnCell(this.pickCellTypeForPhase(shiftElapsed));
      this.cellSpawnTimer = spawnInterval;
    } else if (activeCount === 0) {
      this.spawnCell(this.pickCellTypeForPhase(shiftElapsed));
      this.cellSpawnTimer = spawnInterval;
    }

    // Spawn floating waste particles starting around 14s
    if (shiftElapsed >= 14) {
      this.wasteSpawnTimer -= dt;
      if (this.wasteSpawnTimer <= 0 && this.wastes.length < 4) {
        this.spawnWasteParticle();
        this.wasteSpawnTimer = shiftElapsed < 48 ? 6.2 : 4.2;
      }
    }

    // Ensure a valid cell is focused
    this.autoSelectFocusCell();

    // Update waste particles
    for (let i = this.wastes.length - 1; i >= 0; i--) {
      const w = this.wastes[i];
      w.x += w.vx * dt;
      w.y += w.vy * dt;
      w.sprite.setPosition(w.x, w.y);
      w.sprite.rotation += w.rotSpeed * dt;

      if (w.x < -100 || w.x > this.viewW + 100 || w.y < -100 || w.y > this.viewH + 100) {
        w.sprite.destroy();
        this.wastes.splice(i, 1);
      }
    }

    // Check if focused cell's scanner beam is blocked by any waste particle
    const focused = this.getFocusedCell();
    this.beamBlocked = false;
    if (focused && this.lockdownLeft <= 0) {
      this.beamHitX = focused.x;
      this.beamHitY = focused.y;
      const blocker = this.findBeamBlockingWaste(focused);
      if (blocker) {
        this.beamBlocked = true;
        this.beamHitX = blocker.x;
        this.beamHitY = blocker.y;
      }
    }

    // Update active cells
    const scanRate = 1.9 * this.getScanSpeedMultiplier();
    for (let i = this.cells.length - 1; i >= 0; i--) {
      const c = this.cells[i];
      if (c.resolving) continue;

      // Smooth glide into inspection slot
      const lerp = 1 - Math.exp(-7.5 * dt);
      c.x += (c.targetX - c.x) * lerp;
      c.y += (c.targetY - c.y) * lerp;
      const bobY = Math.sin(this.elapsedSec * 2.2 + c.id) * 2.5;
      c.sprite.setPosition(c.x, c.y + bobY);

      // Mutated virus rapid peptide cycling
      if (c.type === 'mutated') {
        c.mutateTimer -= dt;
        if (c.mutateTimer <= 0) {
          c.showingViral = !c.showingViral;
          c.mutateTimer = c.mutateInterval;
          c.mutationFlash = 1.0;
        }
        if (c.mutationFlash > 0) {
          c.mutationFlash = Math.max(0, c.mutationFlash - dt * 2.8);
        }
      }

      // Scan progress on focused cell
      if (c.id === this.focusedCellId && this.lockdownLeft <= 0 && !this.beamBlocked) {
        c.scanProgress = Math.min(1, c.scanProgress + scanRate * dt);
      }

      // Patience countdown
      c.patienceLeft -= dt;
      if (c.patienceLeft <= 0) {
        this.handleCellTimeout(c);
      }
    }

    this.renderDynamicLayers();
    this.emitUIState();
  }

  private updateTitleDemo(dt: number): void {
    this.titleDemoTimer += dt;
    for (const c of this.cells) {
      const lerp = 1 - Math.exp(-5 * dt);
      c.x += (c.targetX - c.x) * lerp;
      c.y += (c.targetY - c.y) * lerp;
      c.sprite.setPosition(c.x, c.y + Math.sin(this.elapsedSec * 2 + c.id) * 3);
      c.scanProgress = 1;
      if (c.type === 'mutated') {
        c.mutateTimer -= dt;
        if (c.mutateTimer <= 0) {
          c.showingViral = !c.showingViral;
          c.mutateTimer = 0.85;
          c.mutationFlash = 1;
        }
        if (c.mutationFlash > 0) c.mutationFlash = Math.max(0, c.mutationFlash - dt * 2.5);
      }
    }
    if (this.titleDemoTimer > 2.4 && this.cells.length > 0) {
      this.titleDemoTimer = 0;
      const idx = this.cells.findIndex((c) => c.id === this.focusedCellId);
      const next = this.cells[(idx + 1) % this.cells.length];
      this.focusedCellId = next.id;
    }
  }

  private pickCellTypeForPhase(shiftElapsed: number): CellType {
    const r = Math.random();
    if (shiftElapsed < 18) {
      // Phase 1: Healthy & Infected
      return r < 0.5 ? 'healthy' : 'infected';
    }
    if (shiftElapsed < 42) {
      // Phase 2: Introduce Hidden MHC-I
      if (r < 0.36) return 'healthy';
      if (r < 0.7) return 'infected';
      return 'hidden';
    }
    // Phase 3: Full roster including Mutated Viruses
    if (r < 0.28) return 'healthy';
    if (r < 0.54) return 'infected';
    if (r < 0.78) return 'hidden';
    return 'mutated';
  }

  private spawnCell(type: CellType, forcedSlot?: number, isDemo = false): void {
    let slotIdx = forcedSlot ?? -1;
    if (slotIdx < 0) {
      const freeIndices: number[] = [];
      for (let i = 0; i < this.slots.length; i++) {
        if (this.slots[i].occupiedById === null) freeIndices.push(i);
      }
      if (freeIndices.length === 0) return;
      slotIdx = freeIndices[Math.floor(Math.random() * freeIndices.length)];
    }

    const slot = this.slots[slotIdx];
    const id = this.nextEntityId++;
    slot.occupiedById = id;

    // Enter smoothly from top/side
    const startX = slot.x + (slot.x < this.viewW / 2 ? -140 : 140);
    const startY = Math.max(40, slot.y - 90);

    const sprite = this.add.image(isDemo ? slot.x : startX, isDemo ? slot.y : startY, 'cell_base');
    sprite.setScale((this.cellRadius * 2) / 248);
    sprite.setDepth(10);

    // Subtle tint distinction for subtle visual polish without giving away hidden/viral prematurely
    if (type === 'hidden') {
      sprite.setTint(0xd8c8ff);
    }

    const patienceMax = type === 'mutated' ? 14.5 : type === 'hidden' ? 12.5 : 13.0;
    const healthyShape = HEALTHY_SHAPES[Math.floor(Math.random() * HEALTHY_SHAPES.length)];
    const viralShape = VIRAL_SHAPES[Math.floor(Math.random() * VIRAL_SHAPES.length)];

    const entity: CellEntity = {
      id,
      slotIndex: slotIdx,
      sprite,
      x: isDemo ? slot.x : startX,
      y: isDemo ? slot.y : startY,
      targetX: slot.x,
      targetY: slot.y,
      radius: this.cellRadius,
      type,
      healthyShape,
      viralShape,
      showingViral: type === 'infected' ? true : type === 'mutated' ? Math.random() < 0.5 : false,
      mutateTimer: 0.75 + Math.random() * 0.25,
      mutateInterval: 0.72 + Math.random() * 0.22,
      mutationFlash: 0,
      scanProgress: isDemo ? 1 : 0,
      patienceLeft: patienceMax,
      patienceMax,
      resolving: false,
    };

    this.cells.push(entity);
  }

  private spawnWasteParticle(): void {
    const fromLeft = Math.random() < 0.5;
    // Aim across the middle inspection desk zone so it can genuinely cross the scanner beam
    const targetSlot = this.slots[Math.floor(Math.random() * this.slots.length)];
    const yBase = targetSlot ? targetSlot.y + (Math.random() - 0.3) * 90 : this.viewH * 0.5;
    const x = fromLeft ? -45 : this.viewW + 45;
    const speed = 58 + Math.random() * 44;
    const vx = fromLeft ? speed : -speed;
    const vy = (Math.random() - 0.5) * 18;

    const radius = Phaser.Math.Clamp(this.cellRadius * 0.52, 24, 38);
    const sprite = this.add.image(x, yBase, 'waste_particle');
    sprite.setScale((radius * 2) / 240);
    sprite.setDepth(28);

    this.wastes.push({
      id: this.nextEntityId++,
      sprite,
      x,
      y: yBase,
      vx,
      vy,
      radius,
      rotSpeed: (Math.random() < 0.5 ? -1 : 1) * (0.4 + Math.random() * 0.7),
    });
  }

  private findBeamBlockingWaste(cell: CellEntity): WasteEntity | null {
    const x1 = this.emitterX;
    const y1 = this.emitterY;
    const x2 = cell.x;
    const y2 = cell.y;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq < 1) return null;

    let closest: WasteEntity | null = null;
    let bestT = Infinity;

    for (const w of this.wastes) {
      const t = Phaser.Math.Clamp(((w.x - x1) * dx + (w.y - y1) * dy) / lenSq, 0, 1);
      const px = x1 + t * dx;
      const py = y1 + t * dy;
      const dist = Math.hypot(w.x - px, w.y - py);
      if (dist <= w.radius + 14 && t < bestT) {
        bestT = t;
        closest = w;
      }
    }
    return closest;
  }

  private handleDeskPointer(px: number, py: number, allowSelectCell: boolean): void {
    // 1. Prioritize clearing waste particles on tap/click
    if (this.tryClearWasteAt(px, py)) {
      return;
    }

    if (!allowSelectCell) return;

    // 2. Check if player clicked a cell to focus scanner
    for (const c of this.cells) {
      if (c.resolving) continue;
      const dist = Math.hypot(px - c.x, py - c.y);
      if (dist <= c.radius + 16) {
        if (this.focusedCellId !== c.id) {
          this.focusedCellId = c.id;
          this.callbacks.audio.playSfx('scan', { jitter: 0.06 });
          this.emitUIState();
        }
        return;
      }
    }
  }

  private tryClearWasteAt(px: number, py: number): boolean {
    for (let i = this.wastes.length - 1; i >= 0; i--) {
      const w = this.wastes[i];
      if (Math.hypot(px - w.x, py - w.y) <= w.radius + 20) {
        this.popWasteAtIndex(i);
        return true;
      }
    }
    return false;
  }

  private clearNearestBlockingWaste(): void {
    const focused = this.getFocusedCell();
    if (focused) {
      const blocker = this.findBeamBlockingWaste(focused);
      if (blocker) {
        const idx = this.wastes.indexOf(blocker);
        if (idx >= 0) {
          this.popWasteAtIndex(idx);
          return;
        }
      }
    }
    if (this.wastes.length > 0) {
      this.popWasteAtIndex(0);
    }
  }

  public clearAllWaste(): number {
    const count = this.wastes.length;
    while (this.wastes.length > 0) {
      this.popWasteAtIndex(this.wastes.length - 1);
    }
    return count;
  }

  private popWasteAtIndex(index: number): void {
    const w = this.wastes[index];
    if (!w) return;
    const { x, y } = w;
    w.sprite.destroy();
    this.wastes.splice(index, 1);

    this.score += 15 * this.getMultiplier();
    this.callbacks.audio.playSfx('waste_pop', { jitter: 0.12 });
    this.spawnBurstParticles(x, y, 0xfbbf24, 8);
    this.spawnFloatingText(x, y - 10, `+${15 * this.getMultiplier()}`, '#fbbf24');
    this.emitUIState();
  }

  private cycleFocusedCell(dir: number): void {
    const active = this.cells.filter((c) => !c.resolving);
    if (active.length === 0) return;
    const idx = active.findIndex((c) => c.id === this.focusedCellId);
    const nextIdx = idx < 0 ? 0 : (idx + dir + active.length) % active.length;
    this.focusedCellId = active[nextIdx].id;
    this.callbacks.audio.playSfx('scan', { jitter: 0.05 });
    this.emitUIState();
  }

  private autoSelectFocusCell(): void {
    const current = this.getFocusedCell();
    if (current && !current.resolving) return;
    const active = this.cells.filter((c) => !c.resolving);
    if (active.length === 0) {
      this.focusedCellId = null;
      return;
    }
    // Focus the most urgent cell
    active.sort((a, b) => a.patienceLeft - b.patienceLeft);
    this.focusedCellId = active[0].id;
  }

  private getFocusedCell(): CellEntity | null {
    if (this.focusedCellId === null) return null;
    return this.cells.find((c) => c.id === this.focusedCellId && !c.resolving) ?? null;
  }

  public issueVerdict(action: VerdictAction): void {
    if (this.screen !== 'playing' || this.paused) return;
    this.callbacks.audio.unlockAndStartBgm();

    if (this.lockdownLeft > 0) {
      this.callbacks.audio.playSfx('lockdown', { volume: 0.45 });
      return;
    }

    const cell = this.getFocusedCell();
    if (!cell) return;

    const correctAction: VerdictAction =
      cell.type === 'healthy'
        ? 'spare'
        : cell.type === 'hidden'
          ? 'nk'
          : 'apoptosis';

    const isCorrect = action === correctAction;

    // Release slot immediately
    this.releaseCellSlot(cell);
    cell.resolving = true;

    if (isCorrect) {
      const prevMult = this.getMultiplier();
      this.streak += 1;
      this.bestStreak = Math.max(this.bestStreak, this.streak);
      this.cellsAudited += 1;

      const mult = this.getMultiplier();
      const basePoints =
        cell.type === 'mutated' ? 150 : cell.type === 'hidden' ? 130 : 100;
      const scanBonus = cell.scanProgress >= 0.98 ? 20 : 0;
      const gained = (basePoints + scanBonus) * mult;
      this.score += gained;

      if (this.score > this.highScore) {
        this.highScore = this.score;
        this.callbacks.onHighScoreChanged(this.highScore);
      }

      if (mult > prevMult) {
        this.callbacks.audio.playSfx('streak');
        this.callbacks.onBanner({
          text: `STREAK ${mult}x — SCAN SPEED BOOSTED!`,
          tone: 'success',
          durationMs: 1400,
        });
      }

      if (action === 'spare') {
        this.callbacks.audio.playSfx('spare');
        this.animateSpareCell(cell, gained);
      } else if (action === 'apoptosis') {
        this.callbacks.audio.playSfx('apoptosis');
        this.animateApoptosisCell(cell, gained);
      } else {
        this.callbacks.audio.playSfx('nk_call');
        this.animateNkStrikeCell(cell, gained);
      }
    } else {
      // Mistake -> Scanner Lockdown!
      this.mistakes += 1;
      this.streak = 0;
      this.lives = Math.max(0, this.lives - 1);
      this.lockdownLeft = LOCKDOWN_DURATION_SEC;

      this.callbacks.audio.playSfx('lockdown');
      this.cameras.main.shake(220, 0.008);

      const reason = this.describeMistake(cell.type, action);
      this.callbacks.onBanner({
        text: `${reason} — SCANNER LOCKDOWN!`,
        tone: 'danger',
        durationMs: 2200,
      });

      this.animateMistakeCell(cell);

      if (this.lives <= 0) {
        this.finishShift(false);
      }
    }

    this.autoSelectFocusCell();
    this.emitUIState();
  }

  private describeMistake(cellType: CellType, action: VerdictAction): string {
    if (cellType === 'healthy' && action === 'apoptosis') {
      return 'HEALTHY CELL DESTROYED';
    }
    if (cellType === 'healthy' && action === 'nk') {
      return 'HEALTHY CELL TARGETED BY NK';
    }
    if (cellType === 'hidden') {
      return 'HIDDEN MHC-I REQUIRED NK CELL';
    }
    if (action === 'spare') {
      return cellType === 'mutated' ? 'MUTATED VIRUS SPARED' : 'VIRUS SPARED';
    }
    return 'MHC-I VISIBLE — USE APOPTOSIS';
  }

  private handleCellTimeout(cell: CellEntity): void {
    this.releaseCellSlot(cell);
    cell.resolving = true;

    if (cell.type !== 'healthy') {
      // Infected / Mutated / Hidden virus escaped!
      this.streak = 0;
      this.mistakes += 1;
      this.lives = Math.max(0, this.lives - 1);
      this.callbacks.audio.playSfx('lockdown');
      this.cameras.main.shake(180, 0.006);
      this.callbacks.onBanner({
        text: 'INFECTED CELL ESCAPED! -1 INTEGRITY',
        tone: 'danger',
        durationMs: 1800,
      });
      this.spawnFloatingText(cell.x, cell.y, 'ESCAPED!', '#ff3b7f');

      if (this.lives <= 0) {
        this.removeCellEntity(cell);
        this.finishShift(false);
        return;
      }
    }

    this.tweens.add({
      targets: cell.sprite,
      alpha: 0,
      y: cell.y - 60,
      duration: 320,
      onComplete: () => this.removeCellEntity(cell),
    });
    this.autoSelectFocusCell();
  }

  private releaseCellSlot(cell: CellEntity): void {
    const slot = this.slots[cell.slotIndex];
    if (slot && slot.occupiedById === cell.id) {
      slot.occupiedById = null;
    }
    if (this.focusedCellId === cell.id) {
      this.focusedCellId = null;
    }
  }

  private removeCellEntity(cell: CellEntity): void {
    cell.sprite.destroy();
    const idx = this.cells.indexOf(cell);
    if (idx >= 0) this.cells.splice(idx, 1);
  }

  private animateSpareCell(cell: CellEntity, points: number): void {
    this.spawnFloatingText(cell.x, cell.y - 14, `CLEARED +${points}`, '#34d399');
    this.spawnBurstParticles(cell.x, cell.y, 0x34d399, 8);
    cell.sprite.setTint(0x6ee7b7);
    this.tweens.add({
      targets: cell.sprite,
      y: cell.y - 90,
      alpha: 0,
      scale: cell.sprite.scale * 0.85,
      duration: 420,
      ease: 'Cubic.easeOut',
      onComplete: () => this.removeCellEntity(cell),
    });
  }

  private animateApoptosisCell(cell: CellEntity, points: number): void {
    this.spawnFloatingText(cell.x, cell.y - 14, `APOPTOSIS +${points}`, '#ff85ae');

    // Clean, peaceful geometric self-destruction into 6 neat apoptotic bodies
    const cx = cell.x;
    const cy = cell.y;
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI * 2 * i) / 6;
      const body = this.add.graphics().setDepth(25);
      body.fillStyle(i % 2 === 0 ? 0x00f0ff : 0xff3b7f, 0.85);
      body.lineStyle(2, 0xffffff, 0.9);
      body.fillCircle(0, 0, 8);
      body.strokeCircle(0, 0, 8);
      body.setPosition(cx, cy);

      this.tweens.add({
        targets: body,
        x: cx + Math.cos(a) * (this.cellRadius * 0.95),
        y: cy + Math.sin(a) * (this.cellRadius * 0.95),
        scale: 0.15,
        alpha: 0,
        duration: 520,
        ease: 'Quad.easeOut',
        onComplete: () => body.destroy(),
      });
    }

    // Smooth implosion of parent cell
    this.tweens.add({
      targets: cell.sprite,
      scale: 0.08,
      alpha: 0,
      duration: 360,
      ease: 'Back.easeIn',
      onComplete: () => this.removeCellEntity(cell),
    });
  }

  private animateNkStrikeCell(cell: CellEntity, points: number): void {
    this.spawnFloatingText(cell.x, cell.y - 14, `NK STRIKE +${points}`, '#d8b4fe');

    // Summon Natural Killer cell sentinel streaking across the desk!
    const fromLeft = cell.x >= this.viewW / 2;
    const startX = fromLeft ? -70 : this.viewW + 70;
    const endX = fromLeft ? this.viewW + 90 : -90;
    const nk = this.add.image(startX, cell.y, 'nk_cell').setDepth(32);
    nk.setScale((this.cellRadius * 1.55) / 200);
    if (!fromLeft) {
      nk.setFlipX(true);
    }

    // Violet shockwave ring at target
    const ring = this.add.graphics().setDepth(26);
    ring.setPosition(cell.x, cell.y);
    ring.lineStyle(4, 0xc084fc, 0.95);
    ring.strokeCircle(0, 0, 14);

    this.tweens.add({
      targets: nk,
      x: cell.x,
      duration: 190,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        this.spawnBurstParticles(cell.x, cell.y, 0xc084fc, 12);
        this.tweens.add({
          targets: ring,
          scale: 4.5,
          alpha: 0,
          duration: 340,
          ease: 'Quad.easeOut',
          onComplete: () => ring.destroy(),
        });
        this.tweens.add({
          targets: cell.sprite,
          scale: 0.1,
          alpha: 0,
          duration: 240,
          onComplete: () => this.removeCellEntity(cell),
        });
        this.tweens.add({
          targets: nk,
          x: endX,
          y: cell.y - 35,
          alpha: 0.2,
          duration: 280,
          ease: 'Cubic.easeIn',
          onComplete: () => nk.destroy(),
        });
      },
    });
  }

  private animateMistakeCell(cell: CellEntity): void {
    this.spawnFloatingText(cell.x, cell.y - 14, 'WRONG VERDICT!', '#ff3358');
    cell.sprite.setTint(0xff3358).setTintMode(Phaser.TintModes.FILL);
    this.tweens.add({
      targets: cell.sprite,
      alpha: 0,
      scale: cell.sprite.scale * 1.25,
      duration: 320,
      onComplete: () => this.removeCellEntity(cell),
    });
  }

  private spawnBurstParticles(x: number, y: number, color: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const dist = 28 + Math.random() * 34;
      const dot = this.add.graphics().setDepth(30);
      dot.fillStyle(color, 0.95);
      dot.fillCircle(0, 0, 3.5);
      dot.setPosition(x, y);
      this.tweens.add({
        targets: dot,
        x: x + Math.cos(a) * dist,
        y: y + Math.sin(a) * dist,
        alpha: 0,
        scale: 0.2,
        duration: 320 + Math.random() * 140,
        ease: 'Quad.easeOut',
        onComplete: () => dot.destroy(),
      });
    }
  }

  private spawnFloatingText(x: number, y: number, text: string, color: string): void {
    const label = this.add
      .text(x, y, text, {
        fontFamily: 'Chakra Petch, sans-serif',
        fontSize: '18px',
        fontStyle: 'bold',
        color,
        stroke: '#040b14',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(35);

    this.tweens.add({
      targets: label,
      y: y - 42,
      alpha: 0,
      duration: 750,
      ease: 'Cubic.easeOut',
      onComplete: () => label.destroy(),
    });
  }

  private renderDynamicLayers(): void {
    // 1. Ambient floating microscopic motes & desk slot pads
    this.ambientGraphics.clear();
    for (const m of this.ambientMotes) {
      this.ambientGraphics.fillStyle(0x00f0ff, m.alpha);
      this.ambientGraphics.fillCircle(m.x * this.viewW, m.y * this.viewH, m.r);
    }

    // Draw subtle geometric docking pads for each desk slot
    for (const s of this.slots) {
      const occupied = s.occupiedById !== null;
      this.ambientGraphics.lineStyle(1.5, 0x00f0ff, occupied ? 0.24 : 0.12);
      this.ambientGraphics.strokeCircle(s.x, s.y, this.cellRadius + 14);
    }

    // 2. Scanner Beam from Emitter to Focused Cell
    this.beamGraphics.clear();
    const focused = this.getFocusedCell();
    if (this.screen === 'playing' || this.screen === 'title') {
      if (focused) {
        const tx = this.beamBlocked ? this.beamHitX : focused.x;
        const ty = this.beamBlocked ? this.beamHitY : focused.y;
        drawScannerBeam(
          this.beamGraphics,
          this.emitterX,
          this.emitterY,
          tx,
          ty,
          this.beamBlocked,
          this.lockdownLeft > 0,
          this.elapsedSec,
        );
      } else {
        drawScannerBeam(
          this.beamGraphics,
          this.emitterX,
          this.emitterY,
          this.emitterX,
          this.emitterY - 60,
          false,
          this.lockdownLeft > 0,
          this.elapsedSec,
        );
      }
    }

    // 3. Draw MHC-I windows & peptides on all active cells
    this.overlayGraphics.clear();
    for (const c of this.cells) {
      if (c.resolving) continue;
      const bobY = Math.sin(this.elapsedSec * 2.2 + c.id) * 2.5;
      drawCellMhcWindow({
        g: this.overlayGraphics,
        x: c.x,
        y: c.y + bobY,
        radius: c.radius,
        cellType: c.type,
        healthyShape: c.healthyShape,
        viralShape: c.viralShape,
        showingViral: c.showingViral,
        mutationFlash: c.mutationFlash,
        scanProgress: c.scanProgress,
        focused: c.id === this.focusedCellId,
        beamBlocked: c.id === this.focusedCellId && this.beamBlocked,
        patienceRatio: c.patienceLeft / c.patienceMax,
        timeSec: this.elapsedSec,
      });
    }

    // 4. Crimson edge pulse during Scanner Lockdown
    this.lockdownOverlayGraphics.clear();
    if (this.lockdownLeft > 0 && this.screen === 'playing') {
      const pulse = 0.22 + 0.14 * Math.sin(this.elapsedSec * 16);
      this.lockdownOverlayGraphics.lineStyle(10, 0xff3358, pulse);
      this.lockdownOverlayGraphics.strokeRect(5, 5, this.viewW - 10, this.viewH - 10);
    }
  }

  private pollGamepad(): void {
    if (typeof navigator === 'undefined' || !navigator.getGamepads) return;
    const pads = navigator.getGamepads();
    const pad = pads?.[0];
    if (!pad) return;

    const pressed = (idx: number): boolean => {
      const now = Boolean(pad.buttons[idx]?.pressed);
      const prev = Boolean(this.prevGamepadButtons[idx]);
      this.prevGamepadButtons[idx] = now;
      return now && !prev;
    };

    if (pressed(0)) this.issueVerdict('spare'); // A / Cross
    if (pressed(1)) this.issueVerdict('apoptosis'); // B / Circle
    if (pressed(2)) this.issueVerdict('nk'); // X / Square
    if (pressed(3)) this.clearNearestBlockingWaste(); // Y / Triangle
    if (pressed(4)) this.cycleFocusedCell(-1); // LB
    if (pressed(5)) this.cycleFocusedCell(1); // RB
  }

  private finishShift(victory: boolean): void {
    this.screen = 'gameover';
    this.victory = victory;
    this.lockdownLeft = 0;

    if (this.score > this.highScore) {
      this.highScore = this.score;
      this.callbacks.onHighScoreChanged(this.highScore);
    }

    this.callbacks.audio.playSfx(victory ? 'streak' : 'lockdown');
    this.emitUIState();
  }

  private emitUIState(): void {
    const focused = this.getFocusedCell();
    this.callbacks.onUIState({
      screen: this.screen,
      score: this.score,
      highScore: this.highScore,
      streak: this.streak,
      multiplier: this.getMultiplier(),
      lives: this.lives,
      maxLives: MAX_INTEGRITY,
      timeLeft: this.timeLeft,
      lockdownLeft: this.lockdownLeft,
      lockdownDuration: LOCKDOWN_DURATION_SEC,
      beamBlocked: this.beamBlocked,
      hasFocusedCell: Boolean(focused),
      focusedScanProgress: focused ? focused.scanProgress : 0,
      cellsAudited: this.cellsAudited,
      mistakes: this.mistakes,
      bestStreak: this.bestStreak,
      victory: this.victory,
    });
  }

  public getStateSnapshot(): GameStateSnapshot {
    const focused = this.getFocusedCell();
    return {
      screen: this.screen,
      score: this.score,
      highScore: this.highScore,
      lives: this.lives,
      maxLives: MAX_INTEGRITY,
      streak: this.streak,
      multiplier: this.getMultiplier(),
      timeLeft: Math.round(this.timeLeft * 100) / 100,
      lockdownLeft: Math.round(this.lockdownLeft * 100) / 100,
      beamBlocked: this.beamBlocked,
      cellsAudited: this.cellsAudited,
      mistakes: this.mistakes,
      bestStreak: this.bestStreak,
      activeCells: this.cells.filter((c) => !c.resolving).length,
      activeWaste: this.wastes.length,
      focusedCellType: focused ? focused.type : null,
      player: {
        x: Math.round(this.emitterX),
        y: Math.round(this.emitterY),
        scanning: Boolean(focused) && this.lockdownLeft <= 0 && !this.beamBlocked,
        lockedDown: this.lockdownLeft > 0,
      },
    };
  }
}
