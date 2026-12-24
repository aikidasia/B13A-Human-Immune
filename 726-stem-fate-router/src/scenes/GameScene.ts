import Phaser from 'phaser';
import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { LabAudio } from '../audio';
import {
  CHAMBER_POSITIONS,
  FACTOR_COLORS,
  FACTOR_ORDER,
  GRID_COLS,
  GRID_ROWS,
  HAZARD_META,
  SOURCE_POS,
  UPGRADE_CATALOG,
  getBatchConfig,
} from '../constants';
import {
  createBatchGrid,
  dirDelta,
  getOpenDirs,
  isTileBlockedByHazard,
  isValidCoord,
  oppositeDir,
  tileHasPort,
} from '../grid';
import type {
  Direction,
  FactorType,
  GameStateSnapshot,
  HazardType,
  OrganChamberState,
  OrganType,
  PulseEntity,
  SaveData,
  ScreenState,
  TileData,
  UpgradeLevels,
} from '../types';
import { LabUI } from '../ui';

interface FloatingTextItem {
  x: number;
  y: number;
  vy: number;
  life: number;
  maxLife: number;
  text: Phaser.GameObjects.Text;
}

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: number;
  life: number;
  maxLife: number;
}

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  highScore: 0,
  bestBatch: 1,
  totalOrgans: 0,
};

export class GameScene extends Phaser.Scene {
  private audio!: LabAudio;
  private ui!: LabUI;

  // Layout metrics
  private boardX = 0;
  private boardY = 0;
  private tileSize = 96;

  // Phaser layers
  private bgImage!: Phaser.GameObjects.Image;
  private boardGfx!: Phaser.GameObjects.Graphics;
  private pulseGfx!: Phaser.GameObjects.Graphics;
  private fxGfx!: Phaser.GameObjects.Graphics;

  private sourceSprite!: Phaser.GameObjects.Image;
  private chamberSprites: Record<OrganType, Phaser.GameObjects.Image> = {} as Record<
    OrganType,
    Phaser.GameObjects.Image
  >;
  private chamberLabels: Record<OrganType, Phaser.GameObjects.Text> = {} as Record<
    OrganType,
    Phaser.GameObjects.Text
  >;
  private valveLabels: Map<string, Phaser.GameObjects.Text> = new Map();
  private hazardSprites: Map<string, Phaser.GameObjects.Sprite> = new Map();
  private floatingTexts: FloatingTextItem[] = [];
  private particles: BurstParticle[] = [];

  // Simulation state
  private screen: ScreenState = 'title';
  private grid: TileData[][] = [];
  private pulses: PulseEntity[] = [];
  private nextPulseId = 1;
  private organs: OrganChamberState[] = [];

  private batch = 1;
  private score = 0;
  private highScore = 0;
  private bestBatch = 1;
  private credits = 0;
  private reserves = 100;
  private maxReserves = 100;
  private tumorRisk = 0;
  private organsCompletedTotal = 0;
  private paused = false;
  private fastMode = false;
  private gameOverReason = '';

  private upgrades: UpgradeLevels = {
    rapidValves: 0,
    shieldedConduits: 0,
    growthHormones: 0,
    tumorSuppressor: 0,
  };

  private emitTimer = 0;
  private hazardTimer = 4.5;
  private animTime = 0;
  private hoverCol = -1;
  private hoverRow = -1;
  private cursorCol = 3;
  private cursorRow = 1;
  private gamepadCooldown = 0;
  private lastGamepadA = false;

  private unsubscribeAutoSave: (() => void) | null = null;
  private onResizeBound!: () => void;

  constructor() {
    super({ key: 'GameScene' });
  }

  setDependencies(audio: LabAudio, ui: LabUI): void {
    this.audio = audio;
    this.ui = ui;
  }

  preload(): void {
    this.load.image('lab_backdrop', 'assets/backgrounds/lab_backdrop.png');
    this.load.image('stem_cell_source', 'assets/sprites/stem_cell_source.png');
    this.load.image('organ_heart', 'assets/sprites/organ_heart.png');
    this.load.image('organ_neuron', 'assets/sprites/organ_neuron.png');
    this.load.image('organ_blood', 'assets/sprites/organ_blood.png');
    this.load.spritesheet('hazards', 'assets/sprites/hazards_sheet_4x1.png', {
      frameWidth: 256,
      frameHeight: 256,
    });
  }

  create(): void {
    // Reset singleton scene state cleanly
    this.pulses = [];
    this.nextPulseId = 1;
    this.reserves = 100;
    this.maxReserves = 100;
    this.tumorRisk = 0;
    this.score = 0;
    this.credits = 0;
    this.batch = 1;
    this.organsCompletedTotal = 0;
    this.paused = false;
    this.fastMode = false;
    this.hoverCol = -1;
    this.hoverRow = -1;
    this.cursorCol = 3;
    this.cursorRow = 1;
    this.floatingTexts = [];
    this.particles = [];
    this.valveLabels.clear();
    this.hazardSprites.clear();

    // Backdrop
    this.bgImage = this.add.image(0, 0, 'lab_backdrop').setOrigin(0.5, 0.5).setDepth(0);

    // Graphics layers
    this.boardGfx = this.add.graphics().setDepth(2);
    this.pulseGfx = this.add.graphics().setDepth(5);
    this.fxGfx = this.add.graphics().setDepth(8);

    // Source & Organ Chamber Sprites
    this.sourceSprite = this.add.image(0, 0, 'stem_cell_source').setDepth(4);
    const organKeys: Record<OrganType, string> = {
      cardiac: 'organ_heart',
      neural: 'organ_neuron',
      blood: 'organ_blood',
    };
    (['cardiac', 'neural', 'blood'] as OrganType[]).forEach((org) => {
      this.chamberSprites[org] = this.add.image(0, 0, organKeys[org]).setDepth(4);
      this.chamberLabels[org] = this.add
        .text(0, 0, '', {
          fontFamily: 'ChakraPetch, sans-serif',
          fontSize: '13px',
          fontStyle: 'bold',
          color: '#eef6ff',
          backgroundColor: 'rgba(8, 13, 30, 0.82)',
          padding: { x: 6, y: 2 },
        })
        .setOrigin(0.5, 0)
        .setDepth(7);
    });

    // Initialize preview board behind Title
    this.initBatchBoard(1);
    this.screen = 'title';

    // Layout & resize listener
    this.layoutBoard();
    this.onResizeBound = () => this.layoutBoard();
    this.scale.on('resize', this.onResizeBound);

    // Pointer input
    this.input.on('pointermove', (ptr: Phaser.Input.Pointer) => {
      const cell = this.pixelToCell(ptr.x, ptr.y);
      if (cell) {
        this.hoverCol = cell.col;
        this.hoverRow = cell.row;
      } else {
        this.hoverCol = -1;
        this.hoverRow = -1;
      }
    });

    this.input.on('pointerdown', (ptr: Phaser.Input.Pointer) => {
      this.audio.unlockAndStartBgm();
      if (this.screen !== 'playing' || this.paused) return;
      const cell = this.pixelToCell(ptr.x, ptr.y);
      if (cell) {
        this.cursorCol = cell.col;
        this.cursorRow = cell.row;
        this.interactTile(cell.col, cell.row);
      }
    });

    // Keyboard controls
    this.input.keyboard?.on('keydown', (ev: KeyboardEvent) => {
      if (this.screen === 'title' && (ev.code === 'Space' || ev.code === 'Enter')) {
        this.startNewRun();
        return;
      }
      if (ev.code === 'KeyM') {
        const muted = this.audio.toggleMute();
        this.ui.updateMuteButton(muted);
        return;
      }
      if (ev.code === 'KeyP' && this.screen === 'playing') {
        this.togglePause();
        return;
      }
      if (this.screen !== 'playing' || this.paused) return;

      if (ev.code === 'ArrowUp' || ev.code === 'KeyW') {
        this.cursorRow = Math.max(0, this.cursorRow - 1);
      } else if (ev.code === 'ArrowDown' || ev.code === 'KeyS') {
        this.cursorRow = Math.min(GRID_ROWS - 1, this.cursorRow + 1);
      } else if (ev.code === 'ArrowLeft' || ev.code === 'KeyA') {
        this.cursorCol = Math.max(0, this.cursorCol - 1);
      } else if (ev.code === 'ArrowRight' || ev.code === 'KeyD') {
        this.cursorCol = Math.min(GRID_COLS - 1, this.cursorCol + 1);
      } else if (ev.code === 'Space' || ev.code === 'Enter') {
        this.audio.unlockAndStartBgm();
        this.interactTile(this.cursorCol, this.cursorRow);
      } else if (ev.code === 'Digit1') {
        this.interactTile(2, 1);
      } else if (ev.code === 'Digit2') {
        this.interactTile(3, 2);
      } else if (ev.code === 'Digit3') {
        this.interactTile(4, 1);
      }
    });

    // Cleanup on shutdown
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.onResizeBound);
      if (this.unsubscribeAutoSave) {
        this.unsubscribeAutoSave();
        this.unsubscribeAutoSave = null;
      }
    });

    // Hydrate saved records
    this.hydrateSave();
    this.ui.sync(this.getSnapshot());
  }

  private async hydrateSave(): Promise<void> {
    try {
      const saved = await loadState<SaveData>('stem_fate_save_v1', DEFAULT_SAVE);
      this.highScore = Number.isFinite(saved?.highScore) ? saved.highScore : 0;
      this.bestBatch = Number.isFinite(saved?.bestBatch) ? Math.max(1, saved.bestBatch) : 1;
    } catch {
      this.highScore = 0;
      this.bestBatch = 1;
    }

    this.ui.setReady(this.highScore, this.bestBatch);
    this.ui.updateMuteButton(this.audio.isMuted());

    this.unsubscribeAutoSave = registerAutoSave(
      () => ({
        stem_fate_save_v1: {
          schemaVersion: 1,
          highScore: Math.max(this.highScore, Math.floor(this.score)),
          bestBatch: Math.max(this.bestBatch, this.batch),
          totalOrgans: this.organsCompletedTotal,
        },
      }),
      { intervalMs: 12000 },
    );
  }

  private persistRecords(): void {
    const newHigh = Math.max(this.highScore, Math.floor(this.score));
    const newBestBatch = Math.max(this.bestBatch, this.batch);
    this.highScore = newHigh;
    this.bestBatch = newBestBatch;
    void saveState<SaveData>('stem_fate_save_v1', {
      schemaVersion: 1,
      highScore: newHigh,
      bestBatch: newBestBatch,
      totalOrgans: this.organsCompletedTotal,
    });
  }

  // --- Public API for UI and window.game ---

  startNewRun(): void {
    this.audio.unlockAndStartBgm();
    this.batch = 1;
    this.score = 0;
    this.credits = 0;
    this.maxReserves = 100;
    this.reserves = 100;
    this.tumorRisk = 0;
    this.organsCompletedTotal = 0;
    this.paused = false;
    this.fastMode = false;
    this.gameOverReason = '';
    this.upgrades = {
      rapidValves: 0,
      shieldedConduits: 0,
      growthHormones: 0,
      tumorSuppressor: 0,
    };

    this.initBatchBoard(1);
    this.screen = 'playing';
    this.ui.showToast('Batch 1 Started — Route pulses to target organs!', 'info');
    this.ui.sync(this.getSnapshot());
  }

  nextBatch(): void {
    this.audio.unlockAndStartBgm();
    this.batch += 1;
    this.bestBatch = Math.max(this.bestBatch, this.batch);
    this.reserves = Math.min(this.maxReserves, this.reserves + 35);
    this.initBatchBoard(this.batch);
    this.screen = 'playing';
    this.paused = false;
    this.persistRecords();
    this.ui.showToast(`Batch ${this.batch} — Watch for lab hazards!`, 'info');
    this.ui.sync(this.getSnapshot());
  }

  buyUpgrade(id: keyof UpgradeLevels): boolean {
    const def = UPGRADE_CATALOG.find((u) => u.id === id);
    if (!def) return false;
    const lvl = this.upgrades[id];
    const cost = def.baseCost + lvl * def.costStep;
    if ((!def.isConsumable && lvl >= def.maxLevel) || this.credits < cost) {
      return false;
    }

    this.credits -= cost;
    this.upgrades[id] += 1;

    if (id === 'growthHormones') {
      this.maxReserves += 20;
      this.reserves = Math.min(this.maxReserves, this.reserves + 20);
    } else if (id === 'tumorSuppressor') {
      this.tumorRisk = Math.max(0, this.tumorRisk - 30);
      this.reserves = Math.min(this.maxReserves, this.reserves + 30);
    }

    this.audio.playUpgrade();
    this.ui.showToast(`Installed: ${def.name}`, 'good');
    this.ui.sync(this.getSnapshot());
    return true;
  }

  togglePause(): void {
    if (this.screen !== 'playing') return;
    this.paused = !this.paused;
    this.ui.sync(this.getSnapshot());
  }

  setPaused(p: boolean): void {
    this.paused = p;
    this.ui.sync(this.getSnapshot());
  }

  toggleSpeed(): void {
    this.fastMode = !this.fastMode;
    this.ui.sync(this.getSnapshot());
  }

  interactTile(col: number, row: number): void {
    if (!isValidCoord(col, row)) return;
    const tile = this.grid[row][col];

    if (tile.kind === 'pipe') {
      // Blocked enzyme pipe still rotates so players can prep, but feedback shows
      tile.rotation = (tile.rotation + 1) % 4;
      tile.pulseFlash = 0.7;
      this.audio.playRotate();
      navigator.vibrate?.(10);
    } else if (tile.kind === 'valve') {
      if (tile.valveCooldown > 0) return;
      const curIdx = FACTOR_ORDER.indexOf(tile.factor ?? 'cardiac');
      tile.factor = FACTOR_ORDER[(curIdx + 1) % FACTOR_ORDER.length];
      const baseCd = 0.75 * Math.pow(0.7, this.upgrades.rapidValves);
      tile.valveMaxCooldown = Math.max(0.15, baseCd);
      tile.valveCooldown = tile.valveMaxCooldown;
      tile.pulseFlash = 1.0;
      this.audio.playValve();
      navigator.vibrate?.(14);
      const pos = this.cellToPixel(col, row);
      this.spawnBurst(pos.x, pos.y, FACTOR_COLORS[tile.factor].hex, 10);
    }
  }

  getSnapshot(): GameStateSnapshot {
    return {
      screen: this.screen,
      score: Math.floor(this.score),
      highScore: Math.floor(this.highScore),
      credits: this.credits,
      batch: this.batch,
      lives: Math.max(0, Math.round(100 - this.tumorRisk)),
      reserves: Math.round(this.reserves),
      maxReserves: Math.round(this.maxReserves),
      tumorRisk: Math.round(this.tumorRisk),
      organsCompletedTotal: this.organsCompletedTotal,
      paused: this.paused,
      fastMode: this.fastMode,
      gameOverReason: this.gameOverReason,
      organs: this.organs.map((o) => ({ ...o })),
      upgrades: { ...this.upgrades },
      player: {
        cursorCol: this.cursorCol,
        cursorRow: this.cursorRow,
        activePulses: this.pulses.length,
      },
    };
  }

  // Deterministic simulation step for playtest harness
  sim(seconds: number): void {
    const step = 1 / 60;
    let remaining = Math.max(0, seconds);
    while (remaining > 0) {
      const dt = Math.min(step, remaining);
      this.stepSimulation(dt);
      remaining -= dt;
    }
    this.renderScene();
    this.ui.sync(this.getSnapshot());
  }

  // --- Board Setup & Layout ---

  private initBatchBoard(batchNum: number): void {
    this.grid = createBatchGrid(batchNum);
    this.pulses = [];
    this.emitTimer = 1.0; // emit first pulse quickly so board comes alive right away
    const cfg = getBatchConfig(batchNum);
    this.hazardTimer = batchNum === 1 ? 8.5 : Math.max(4.5, cfg.hazardInterval * 0.7);

    this.organs = (['cardiac', 'neural', 'blood'] as OrganType[]).map((type) => ({
      type,
      col: CHAMBER_POSITIONS[type].col,
      row: CHAMBER_POSITIONS[type].row,
      current: 0,
      target: cfg.targets[type],
      completed: false,
      pulseAnim: 0,
    }));

    // Clear old valve labels & hazard sprites
    this.valveLabels.forEach((lbl) => lbl.destroy());
    this.valveLabels.clear();
    this.hazardSprites.forEach((spr) => spr.destroy());
    this.hazardSprites.clear();

    // Create valve labels for each valve tile
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const tile = this.grid[r][c];
        if (tile.kind === 'valve') {
          const lbl = this.add
            .text(0, 0, '', {
              fontFamily: 'ChakraPetch, sans-serif',
              fontSize: '11px',
              fontStyle: 'bold',
              color: '#ffffff',
              stroke: '#060a18',
              strokeThickness: 3,
            })
            .setOrigin(0.5, 0.5)
            .setDepth(7);
          this.valveLabels.set(`${c},${r}`, lbl);
        }
      }
    }

    this.layoutBoard();
  }

  private layoutBoard(): void {
    const w = this.scale.width;
    const h = this.scale.height;

    // Cover background
    if (this.bgImage) {
      const scaleX = w / this.bgImage.width;
      const scaleY = h / this.bgImage.height;
      const bgScale = Math.max(scaleX, scaleY);
      this.bgImage.setPosition(w / 2, h / 2).setScale(bgScale);
    }

    // Reserve safe margins for top HUD and bottom legend
    const isShort = h < 460;
    const topSafe = isShort ? 58 : 82;
    const bottomSafe = isShort ? 22 : 58;
    const sideSafe = 24;

    const availW = Math.max(240, w - sideSafe * 2);
    const availH = Math.max(180, h - topSafe - bottomSafe);

    this.tileSize = Math.floor(Math.min(availW / GRID_COLS, availH / GRID_ROWS, 118));
    const boardW = this.tileSize * GRID_COLS;
    const boardH = this.tileSize * GRID_ROWS;

    this.boardX = Math.floor((w - boardW) / 2);
    this.boardY = Math.floor(topSafe + (availH - boardH) / 2);

    // Position source sprite
    const srcPx = this.cellToPixel(SOURCE_POS.col, SOURCE_POS.row);
    const chamberScale = (this.tileSize * 0.92) / 256;
    this.sourceSprite?.setPosition(srcPx.x, srcPx.y).setScale(chamberScale);

    // Position organ chamber sprites & labels
    (['cardiac', 'neural', 'blood'] as OrganType[]).forEach((org) => {
      const pos = CHAMBER_POSITIONS[org];
      const px = this.cellToPixel(pos.col, pos.row);
      this.chamberSprites[org]?.setPosition(px.x, px.y).setScale(chamberScale);
      const lbl = this.chamberLabels[org];
      if (lbl) {
        const fontSize = Math.max(11, Math.round(this.tileSize * 0.14));
        lbl.setFontSize(`${fontSize}px`);
        lbl.setPosition(px.x, px.y + this.tileSize * 0.44);
      }
    });

    // Position valve labels
    this.valveLabels.forEach((lbl, key) => {
      const [cs, rs] = key.split(',');
      const px = this.cellToPixel(Number(cs), Number(rs));
      const fontSize = Math.max(10, Math.round(this.tileSize * 0.13));
      lbl.setFontSize(`${fontSize}px`);
      lbl.setPosition(px.x, px.y);
    });

    // Reposition active hazard sprites
    this.hazardSprites.forEach((spr, key) => {
      const [cs, rs] = key.split(',');
      const px = this.cellToPixel(Number(cs), Number(rs));
      spr.setPosition(px.x, px.y).setScale((this.tileSize * 0.62) / 256);
    });
  }

  private cellToPixel(col: number, row: number): { x: number; y: number } {
    return {
      x: this.boardX + (col + 0.5) * this.tileSize,
      y: this.boardY + (row + 0.5) * this.tileSize,
    };
  }

  private pixelToCell(x: number, y: number): { col: number; row: number } | null {
    const col = Math.floor((x - this.boardX) / this.tileSize);
    const row = Math.floor((y - this.boardY) / this.tileSize);
    if (!isValidCoord(col, row)) return null;
    return { col, row };
  }

  // --- Main Loop ---

  update(_time: number, delta: number): void {
    const dt = Math.min(0.05, delta / 1000);
    this.pollGamepad(dt);
    this.stepSimulation(dt);
    this.renderScene();
    this.ui.sync(this.getSnapshot());
  }

  private pollGamepad(dt: number): void {
    if (this.gamepadCooldown > 0) this.gamepadCooldown -= dt;
    const pads = navigator.getGamepads?.();
    if (!pads) return;
    const pad = pads[0];
    if (!pad) return;

    const aPressed = Boolean(pad.buttons[0]?.pressed);
    if (aPressed && !this.lastGamepadA) {
      if (this.screen === 'title') {
        this.startNewRun();
      } else if (this.screen === 'playing' && !this.paused) {
        this.interactTile(this.cursorCol, this.cursorRow);
      } else if (this.screen === 'gameover') {
        this.startNewRun();
      }
    }
    this.lastGamepadA = aPressed;

    if (this.screen !== 'playing' || this.paused || this.gamepadCooldown > 0) return;
    const ax = pad.axes[0] ?? 0;
    const ay = pad.axes[1] ?? 0;
    let moved = false;
    if (ax < -0.5 || pad.buttons[14]?.pressed) {
      this.cursorCol = Math.max(0, this.cursorCol - 1);
      moved = true;
    } else if (ax > 0.5 || pad.buttons[15]?.pressed) {
      this.cursorCol = Math.min(GRID_COLS - 1, this.cursorCol + 1);
      moved = true;
    } else if (ay < -0.5 || pad.buttons[12]?.pressed) {
      this.cursorRow = Math.max(0, this.cursorRow - 1);
      moved = true;
    } else if (ay > 0.5 || pad.buttons[13]?.pressed) {
      this.cursorRow = Math.min(GRID_ROWS - 1, this.cursorRow + 1);
      moved = true;
    }
    if (moved) this.gamepadCooldown = 0.18;
  }

  private stepSimulation(rawDt: number): void {
    this.animTime += rawDt;

    // Smooth tile angle & flash updates even on title screen
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const tile = this.grid[r][c];
        const targetAngle = tile.rotation * 90;
        // Shortest angular interpolation clockwise
        let diff = targetAngle - tile.visualAngle;
        while (diff < -180) diff += 360;
        while (diff > 180) diff -= 360;
        tile.visualAngle += diff * Math.min(1, rawDt * 18);
        if (Math.abs(diff) < 0.3) tile.visualAngle = targetAngle;

        if (tile.pulseFlash > 0) {
          tile.pulseFlash = Math.max(0, tile.pulseFlash - rawDt * 2.4);
        }
      }
    }

    // Update particles & floating texts
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= rawDt;
      p.x += p.vx * rawDt;
      p.y += p.vy * rawDt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= rawDt;
      ft.y += ft.vy * rawDt;
      ft.text.setPosition(ft.x, ft.y);
      ft.text.setAlpha(Math.max(0, Math.min(1, ft.life / (ft.maxLife * 0.45))));
      if (ft.life <= 0) {
        ft.text.destroy();
        this.floatingTexts.splice(i, 1);
      }
    }

    // Subtle breathing animation on source & chambers
    const chamberBaseScale = (this.tileSize * 0.92) / 256;
    const breath = 1 + Math.sin(this.animTime * 2.4) * 0.035;
    this.sourceSprite?.setScale(chamberBaseScale * breath);
    this.sourceSprite?.setRotation(this.animTime * 0.14);

    for (const org of this.organs) {
      if (org.pulseAnim > 0) {
        org.pulseAnim = Math.max(0, org.pulseAnim - rawDt * 3.0);
      }
      const pop = 1 + Math.sin(org.pulseAnim * Math.PI) * 0.16;
      const idle = 1 + Math.sin(this.animTime * 2.8 + org.col) * 0.025;
      this.chamberSprites[org.type]?.setScale(chamberBaseScale * pop * idle);
    }

    if (this.screen !== 'playing' || this.paused) {
      return;
    }

    const dt = rawDt * (this.fastMode ? 1.6 : 1.0);
    const cfg = getBatchConfig(this.batch);

    // Update valve cooldowns & active hazards
    let activeHazardCount = 0;
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const tile = this.grid[r][c];
        if (tile.valveCooldown > 0) {
          tile.valveCooldown = Math.max(0, tile.valveCooldown - dt);
        }
        if (tile.hazard) {
          activeHazardCount++;
          if (tile.hazard.warningTime > 0) {
            tile.hazard.warningTime -= dt;
            if (tile.hazard.warningTime <= 0) {
              tile.hazard.warningTime = 0;
              this.spawnHazardSprite(c, r, tile.hazard.type);
            }
          } else {
            tile.hazard.duration -= dt;
            if (tile.hazard.duration <= 0) {
              tile.hazard = null;
              this.removeHazardSprite(c, r);
            }
          }
        }
      }
    }

    // Spawn dynamic lab hazards periodically
    this.hazardTimer -= dt;
    if (this.hazardTimer <= 0 && activeHazardCount < cfg.maxActiveHazards) {
      this.spawnRandomHazard();
      this.hazardTimer = cfg.hazardInterval;
    }

    // Emit pulses from Pluripotent Stem Cell Source
    this.emitTimer -= dt;
    if (this.emitTimer <= 0) {
      this.emitPulse();
      this.emitTimer = cfg.emitInterval;
    }

    // Move pulses along branching tree
    this.updatePulses(dt, cfg.pulseSpeed);

    // Check failure conditions
    if (this.tumorRisk >= 100) {
      this.triggerGameOver('Uncontrolled tumor mutations reached 100% instability.');
    } else if (this.reserves <= 0) {
      this.triggerGameOver('Chemical growth-factor reserves were completely exhausted.');
    }
  }

  private emitPulse(): void {
    // Emit down from (3,0) into (3,1)
    const nextCol = SOURCE_POS.col;
    const nextRow = SOURCE_POS.row + 1;
    const targetTile = this.grid[nextRow][nextCol];

    this.reserves = Math.max(0, this.reserves - 3);
    const srcPx = this.cellToPixel(SOURCE_POS.col, SOURCE_POS.row);

    if (!tileHasPort(targetTile, 0) || isTileBlockedByHazard(targetTile)) {
      // Source outlet blocked!
      this.handlePulseLeak(srcPx.x, srcPx.y + this.tileSize * 0.45, 'OUTLET BLOCKED');
      return;
    }

    this.pulses.push({
      id: this.nextPulseId++,
      col: nextCol,
      row: nextRow,
      entryDir: 0, // entered from top
      exitDir: null,
      progress: 0,
      factor: 'pluripotent',
      speedMul: 1,
      crossedCenter: false,
      trail: [{ x: srcPx.x, y: srcPx.y + this.tileSize * 0.4 }],
      age: 0,
    });
    this.spawnBurst(srcPx.x, srcPx.y + this.tileSize * 0.35, FACTOR_COLORS.pluripotent.hex, 6);
  }

  private updatePulses(dt: number, baseSpeed: number): void {
    for (let i = this.pulses.length - 1; i >= 0; i--) {
      const p = this.pulses[i];
      p.age += dt;
      const tile = this.grid[p.row][p.col];

      // Check enzyme block mid-tile
      if (isTileBlockedByHazard(tile)) {
        const pos = this.getPulsePixelPos(p);
        this.handlePulseLeak(pos.x, pos.y, 'ENZYME BLOCK');
        this.pulses.splice(i, 1);
        continue;
      }

      const prevProgress = p.progress;
      p.progress += baseSpeed * p.speedMul * dt;

      // Crossing center of tile (0.5)
      if (!p.crossedCenter && p.progress >= 0.5 && prevProgress < 0.5) {
        p.crossedCenter = true;
        tile.pulseFlash = Math.max(tile.pulseFlash, 0.85);

        // Apply active tile hazard effects
        if (tile.hazard && tile.hazard.warningTime <= 0) {
          if (tile.hazard.type === 'radiation') {
            p.factor = 'tumor';
            const pos = this.cellToPixel(p.col, p.row);
            this.spawnFloatingText(pos.x, pos.y - 10, 'IRRADIATED!', '#ffca63');
            this.audio.playTumorWarn();
          } else if (tile.hazard.type === 'temp') {
            p.speedMul = 1.85;
            const pos = this.cellToPixel(p.col, p.row);
            this.spawnFloatingText(pos.x, pos.y - 10, 'THERMAL SURGE!', '#ff6b9e');
          }
        }

        // Apply Growth-Factor Valve differentiation
        if (tile.kind === 'valve' && tile.factor && p.factor !== 'tumor') {
          p.factor = tile.factor;
          const pos = this.cellToPixel(p.col, p.row);
          this.spawnBurst(pos.x, pos.y, FACTOR_COLORS[tile.factor].hex, 8);
        }

        // If arrived at Target Tissue Chamber
        if (tile.kind === 'chamber') {
          this.handleChamberArrival(p, tile);
          this.pulses.splice(i, 1);
          continue;
        }

        // Choose exit direction from open ports (excluding entryDir)
        const openDirs = getOpenDirs(tile).filter((d) => d !== p.entryDir);
        if (openDirs.length === 0) {
          const pos = this.cellToPixel(p.col, p.row);
          this.handlePulseLeak(pos.x, pos.y, 'DEAD END');
          this.pulses.splice(i, 1);
          continue;
        }

        // Prefer ports that connect cleanly to a valid neighboring tile
        const connectedDirs = openDirs.filter((d) => {
          const { dc, dr } = dirDelta(d);
          const nc = p.col + dc;
          const nr = p.row + dr;
          if (!isValidCoord(nc, nr)) return false;
          const nTile = this.grid[nr][nc];
          if (nTile.kind === 'empty' || nTile.kind === 'source') return false;
          if (isTileBlockedByHazard(nTile)) return false;
          return tileHasPort(nTile, oppositeDir(d));
        });

        const candidates = connectedDirs.length > 0 ? connectedDirs : openDirs;
        if (candidates.length === 1) {
          p.exitDir = candidates[0];
        } else {
          // Alternate cleanly across branching splits!
          const idx = tile.teeToggle % candidates.length;
          tile.teeToggle = (tile.teeToggle + 1) % candidates.length;
          p.exitDir = candidates[idx];
        }
      }

      // Record luminous comet trail
      const pxPos = this.getPulsePixelPos(p);
      p.trail.push(pxPos);
      if (p.trail.length > 14) p.trail.shift();

      // Transition to next tile when progress >= 1
      if (p.progress >= 1.0) {
        if (p.exitDir === null) {
          this.pulses.splice(i, 1);
          continue;
        }
        const { dc, dr } = dirDelta(p.exitDir);
        const nc = p.col + dc;
        const nr = p.row + dr;
        if (!isValidCoord(nc, nr)) {
          this.handlePulseLeak(pxPos.x, pxPos.y, 'SPILL');
          this.pulses.splice(i, 1);
          continue;
        }
        const nextTile = this.grid[nr][nc];
        const nextEntry = oppositeDir(p.exitDir);
        if (
          nextTile.kind === 'empty' ||
          nextTile.kind === 'source' ||
          isTileBlockedByHazard(nextTile) ||
          !tileHasPort(nextTile, nextEntry)
        ) {
          this.handlePulseLeak(pxPos.x, pxPos.y, 'LEAK');
          this.pulses.splice(i, 1);
          continue;
        }

        p.col = nc;
        p.row = nr;
        p.entryDir = nextEntry;
        p.exitDir = null;
        p.progress -= 1.0;
        p.crossedCenter = false;
      }
    }
  }

  private handleChamberArrival(pulse: PulseEntity, tile: TileData): void {
    const organ = this.organs.find((o) => o.type === tile.factor);
    const pos = this.cellToPixel(tile.col, tile.row);
    if (!organ) return;

    organ.pulseAnim = 1.0;

    if (pulse.factor === organ.type) {
      // Matched differentiation!
      const growthAmount = 1 + this.upgrades.growthHormones * 0.25;
      this.reserves = Math.min(this.maxReserves, this.reserves + 6);
      this.score += 100;
      this.credits += 8;

      if (!organ.completed) {
        organ.current = Math.min(organ.target, organ.current + growthAmount);
        this.spawnBurst(pos.x, pos.y, FACTOR_COLORS[organ.type].hex, 16);
        this.spawnFloatingText(
          pos.x,
          pos.y - 16,
          `${FACTOR_COLORS[organ.type].short} +${growthAmount.toFixed(growthAmount % 1 ? 2 : 0)}`,
          FACTOR_COLORS[organ.type].css,
        );
        this.audio.playPulseHit();

        if (organ.current >= organ.target) {
          organ.completed = true;
          organ.current = organ.target;
          this.organsCompletedTotal += 1;
          this.score += 300;
          this.credits += 25;
          this.tumorRisk = Math.max(0, this.tumorRisk - 12);
          this.reserves = Math.min(this.maxReserves, this.reserves + 15);
          this.spawnBurst(pos.x, pos.y, FACTOR_COLORS[organ.type].hex, 28);
          this.spawnFloatingText(pos.x, pos.y - 28, 'ORGAN GROWN!', '#5ef2c0');
          this.audio.playOrganComplete();
          this.ui.showToast(`${FACTOR_COLORS[organ.type].label} tissue complete! (-12% Tumor Risk)`, 'good');
          this.checkBatchComplete();
        }
      } else {
        // Surplus matched pulse into already-grown chamber still gives small bonus
        this.score += 40;
        this.credits += 4;
        this.spawnBurst(pos.x, pos.y, FACTOR_COLORS[organ.type].hex, 10);
        this.spawnFloatingText(pos.x, pos.y - 16, 'STABILIZED +40', '#67f3ff');
        this.audio.playPulseHit();
      }
    } else {
      // Wrong factor, untagged pluripotent, or irradiated tumor pulse!
      const shieldFactor = Math.pow(0.8, this.upgrades.shieldedConduits);
      const tumorAdd = Math.round((pulse.factor === 'tumor' ? 18 : 13) * shieldFactor);
      const reserveLoss = Math.round(9 * shieldFactor);
      this.tumorRisk = Math.min(100, this.tumorRisk + tumorAdd);
      this.reserves = Math.max(0, this.reserves - reserveLoss);
      this.spawnBurst(pos.x, pos.y, FACTOR_COLORS.tumor.hex, 18);
      const msg =
        pulse.factor === 'tumor'
          ? `TUMOR +${tumorAdd}%`
          : pulse.factor === 'pluripotent'
            ? `UNTAGGED! +${tumorAdd}%`
            : `WRONG FACTOR! +${tumorAdd}%`;
      this.spawnFloatingText(pos.x, pos.y - 18, msg, '#ff4f79');
      this.audio.playTumorWarn();
      navigator.vibrate?.(25);
    }
  }

  private handlePulseLeak(x: number, y: number, label: string): void {
    const shieldFactor = Math.pow(0.8, this.upgrades.shieldedConduits);
    const tumorAdd = Math.round(9 * shieldFactor);
    const reserveLoss = Math.round(8 * shieldFactor);
    this.tumorRisk = Math.min(100, this.tumorRisk + tumorAdd);
    this.reserves = Math.max(0, this.reserves - reserveLoss);
    this.spawnBurst(x, y, 0xff5a7e, 12);
    this.spawnFloatingText(x, y - 10, `${label} +${tumorAdd}%`, '#ff7ea8');
    this.audio.playTumorWarn();
  }

  private checkBatchComplete(): void {
    if (this.organs.every((o) => o.completed)) {
      // Bonus credits for keeping tumor risk low
      const safetyBonus = Math.max(10, Math.round((100 - this.tumorRisk) * 0.35));
      this.credits += safetyBonus;
      this.score += safetyBonus * 10;
      this.pulses = [];
      this.screen = 'shop';
      this.persistRecords();
      this.ui.showToast(`Batch ${this.batch} Complete! +${safetyBonus} Safety Bonus Credits`, 'good');
      this.ui.sync(this.getSnapshot());
    }
  }

  private triggerGameOver(reason: string): void {
    if (this.screen === 'gameover') return;
    this.screen = 'gameover';
    this.gameOverReason = reason;
    this.pulses = [];
    this.persistRecords();
    this.audio.playGameOver();
    this.ui.sync(this.getSnapshot());
  }

  // --- Dynamic Hazards ---

  private spawnRandomHazard(): void {
    const candidates: TileData[] = [];
    for (let r = 1; r <= 3; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        // Avoid locking the single stem-cell entry at (3,1)
        if (c === 3 && r === 1) continue;
        const tile = this.grid[r][c];
        if (tile.kind === 'pipe' && !tile.hazard) {
          candidates.push(tile);
        }
      }
    }
    if (candidates.length === 0) return;

    const chosen = candidates[Math.floor(Math.random() * candidates.length)];
    const types: HazardType[] = ['radiation', 'enzyme', 'temp'];
    const type = types[Math.floor(Math.random() * types.length)];
    const baseDur = (7.5 + Math.min(4, this.batch * 0.6)) * Math.pow(0.75, this.upgrades.shieldedConduits);

    chosen.hazard = {
      type,
      warningTime: 1.9,
      duration: baseDur,
      maxDuration: baseDur,
    };

    this.audio.playHazard();
    this.ui.showToast(`${HAZARD_META[type].label}: ${HAZARD_META[type].hint}`, 'warn');
  }

  private spawnHazardSprite(col: number, row: number, type: HazardType): void {
    const key = `${col},${row}`;
    this.removeHazardSprite(col, row);
    const px = this.cellToPixel(col, row);
    const spr = this.add
      .sprite(px.x, px.y, 'hazards', HAZARD_META[type].frame)
      .setScale((this.tileSize * 0.62) / 256)
      .setDepth(6);
    this.hazardSprites.set(key, spr);
  }

  private removeHazardSprite(col: number, row: number): void {
    const key = `${col},${row}`;
    const spr = this.hazardSprites.get(key);
    if (spr) {
      spr.destroy();
      this.hazardSprites.delete(key);
    }
  }

  // --- Rendering ---

  private getPulsePixelPos(p: PulseEntity): { x: number; y: number } {
    const center = this.cellToPixel(p.col, p.row);
    const half = this.tileSize * 0.5;
    if (p.progress <= 0.5) {
      const t = p.progress / 0.5; // 0 at entry edge, 1 at center
      const d = dirDelta(p.entryDir);
      const startX = center.x + d.dc * half;
      const startY = center.y + d.dr * half;
      return {
        x: Phaser.Math.Linear(startX, center.x, t),
        y: Phaser.Math.Linear(startY, center.y, t),
      };
    } else {
      const t = (p.progress - 0.5) / 0.5; // 0 at center, 1 at exit edge
      const exitDir = p.exitDir ?? oppositeDir(p.entryDir);
      const d = dirDelta(exitDir);
      const endX = center.x + d.dc * half;
      const endY = center.y + d.dr * half;
      return {
        x: Phaser.Math.Linear(center.x, endX, t),
        y: Phaser.Math.Linear(center.y, endY, t),
      };
    }
  }

  private renderScene(): void {
    this.boardGfx.clear();
    this.pulseGfx.clear();
    this.fxGfx.clear();

    const s = this.tileSize;
    const half = s * 0.5;

    // 1. Subtle glass board backing plate (extra bottom space for chamber progress badges)
    this.boardGfx.fillStyle(0x070d22, 0.58);
    this.boardGfx.fillRoundedRect(
      this.boardX - 12,
      this.boardY - 12,
      GRID_COLS * s + 24,
      GRID_ROWS * s + 34,
      18,
    );
    this.boardGfx.lineStyle(1.5, 0x67f3ff, 0.22);
    this.boardGfx.strokeRoundedRect(
      this.boardX - 12,
      this.boardY - 12,
      GRID_COLS * s + 24,
      GRID_ROWS * s + 34,
      18,
    );

    // 2. Render tiles (pipes, valves, source ring, chamber rings, hazards)
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const tile = this.grid[r][c];
        const px = this.cellToPixel(c, r);

        if (tile.kind === 'empty') continue;

        // Subtle interactive socket for pipes & valves
        if (tile.kind === 'pipe' || tile.kind === 'valve') {
          const isHovered =
            this.screen === 'playing' &&
            ((c === this.hoverCol && r === this.hoverRow) ||
              (c === this.cursorCol && r === this.cursorRow));

          this.boardGfx.fillStyle(0x0e1938, isHovered ? 0.85 : 0.55);
          this.boardGfx.fillRoundedRect(px.x - half + 4, px.y - half + 4, s - 8, s - 8, 12);

          if (isHovered) {
            this.boardGfx.lineStyle(2, 0x67f3ff, 0.85);
            this.boardGfx.strokeRoundedRect(px.x - half + 4, px.y - half + 4, s - 8, s - 8, 12);
          } else {
            this.boardGfx.lineStyle(1, 0x7ab8ff, 0.14);
            this.boardGfx.strokeRoundedRect(px.x - half + 4, px.y - half + 4, s - 8, s - 8, 12);
          }

          this.drawPipeConduit(tile, px.x, px.y, s);
        }

        // Source emission charge arc
        if (tile.kind === 'source') {
          const cfg = getBatchConfig(this.batch);
          const charge =
            this.screen === 'playing'
              ? Math.max(0, Math.min(1, 1 - this.emitTimer / cfg.emitInterval))
              : (Math.sin(this.animTime * 2) + 1) * 0.5;
          // Outlet stem down
          this.boardGfx.lineStyle(Math.max(8, s * 0.16), 0x16274f, 1);
          this.boardGfx.lineBetween(px.x, px.y + half * 0.55, px.x, px.y + half);
          this.boardGfx.lineStyle(Math.max(4, s * 0.08), 0x7df6ff, 0.85);
          this.boardGfx.lineBetween(px.x, px.y + half * 0.55, px.x, px.y + half);

          // Charge arc
          this.fxGfx.lineStyle(3.5, 0x7df6ff, 0.9);
          this.fxGfx.beginPath();
          this.fxGfx.arc(
            px.x,
            px.y,
            s * 0.48,
            -Math.PI / 2,
            -Math.PI / 2 + Math.PI * 2 * charge,
            false,
          );
          this.fxGfx.strokePath();
        }

        // Chamber progress rings & labels
        if (tile.kind === 'chamber' && tile.factor) {
          const organ = this.organs.find((o) => o.type === tile.factor);
          if (organ) {
            const colInfo = FACTOR_COLORS[organ.type];
            const frac = Math.min(1, organ.current / Math.max(1, organ.target));

            // Top intake stub
            this.boardGfx.lineStyle(Math.max(8, s * 0.16), 0x16274f, 1);
            this.boardGfx.lineBetween(px.x, px.y - half, px.x, px.y - half * 0.55);
            this.boardGfx.lineStyle(Math.max(4, s * 0.08), colInfo.hex, 0.85);
            this.boardGfx.lineBetween(px.x, px.y - half, px.x, px.y - half * 0.55);

            // Progress ring
            this.fxGfx.lineStyle(3, colInfo.hex, 0.22);
            this.fxGfx.strokeCircle(px.x, px.y, s * 0.48);
            if (frac > 0) {
              this.fxGfx.lineStyle(4, colInfo.hex, 0.95);
              this.fxGfx.beginPath();
              this.fxGfx.arc(
                px.x,
                px.y,
                s * 0.48,
                -Math.PI / 2,
                -Math.PI / 2 + Math.PI * 2 * frac,
                false,
              );
              this.fxGfx.strokePath();
            }

            const lbl = this.chamberLabels[organ.type];
            if (lbl) {
              const curDisp = Number.isInteger(organ.current)
                ? `${organ.current}`
                : organ.current.toFixed(1);
              lbl.setText(
                organ.completed
                  ? `✓ ${colInfo.short}`
                  : `${colInfo.short} ${curDisp}/${organ.target}`,
              );
              lbl.setColor(organ.completed ? '#5ef2c0' : colInfo.css);
            }
          }
        }

        // Hazard telegraph or active ring
        if (tile.hazard) {
          const meta = HAZARD_META[tile.hazard.type];
          if (tile.hazard.warningTime > 0) {
            const blink = 0.45 + 0.55 * Math.abs(Math.sin(this.animTime * 11));
            this.fxGfx.lineStyle(3, meta.color, blink);
            this.fxGfx.strokeCircle(px.x, px.y, s * 0.36);
            this.fxGfx.fillStyle(meta.color, 0.16 * blink);
            this.fxGfx.fillCircle(px.x, px.y, s * 0.36);
          } else {
            const frac = Math.max(0, tile.hazard.duration / tile.hazard.maxDuration);
            this.fxGfx.lineStyle(3, meta.color, 0.85);
            this.fxGfx.beginPath();
            this.fxGfx.arc(
              px.x,
              px.y,
              s * 0.42,
              -Math.PI / 2,
              -Math.PI / 2 + Math.PI * 2 * frac,
              false,
            );
            this.fxGfx.strokePath();
            const spr = this.hazardSprites.get(`${c},${r}`);
            if (spr) {
              spr.setRotation(
                tile.hazard.type === 'radiation'
                  ? this.animTime * 1.4
                  : Math.sin(this.animTime * 4) * 0.12,
              );
            }
          }
        }
      }
    }

    // 3. Render glowing signaling-molecule pulses & trails
    for (const p of this.pulses) {
      this.drawPulse(p);
    }

    // 4. Render burst particles
    for (const pt of this.particles) {
      const alpha = Math.max(0, pt.life / pt.maxLife);
      this.fxGfx.fillStyle(pt.color, alpha);
      this.fxGfx.fillCircle(pt.x, pt.y, pt.radius * (0.5 + 0.5 * alpha));
    }
  }

  private drawPipeConduit(tile: TileData, cx: number, cy: number, s: number): void {
    const rad = Phaser.Math.DegToRad(tile.visualAngle);
    const half = s * 0.5;
    const outerW = Math.max(12, s * 0.24);
    const innerW = Math.max(5, s * 0.1);

    // Base port vectors for shape
    const baseDirs: Direction[] =
      tile.shape === 'straight'
        ? [0, 2]
        : tile.shape === 'elbow'
          ? [0, 1]
          : tile.shape === 'tee'
            ? [1, 2, 3]
            : [0, 1, 2, 3];

    const dirToVec = (d: Direction) => {
      const a = (d - 1) * (Math.PI / 2) + rad; // 0=Up (-PI/2), 1=Right (0), 2=Down (PI/2), 3=Left (PI)
      return { x: Math.cos(a), y: Math.sin(a) };
    };

    const isValve = tile.kind === 'valve';
    const glowColor = isValve && tile.factor ? FACTOR_COLORS[tile.factor].hex : 0x67f3ff;
    const glowAlpha = 0.45 + tile.pulseFlash * 0.5;

    // Outer glass pipe casing
    this.boardGfx.lineStyle(outerW, 0x182b57, 0.95);
    for (const d of baseDirs) {
      const v = dirToVec(d);
      this.boardGfx.lineBetween(cx, cy, cx + v.x * half, cy + v.y * half);
    }
    this.boardGfx.fillStyle(0x182b57, 1);
    this.boardGfx.fillCircle(cx, cy, outerW * 0.55);

    // Inner luminous core channel
    this.boardGfx.lineStyle(innerW, glowColor, glowAlpha);
    for (const d of baseDirs) {
      const v = dirToVec(d);
      this.boardGfx.lineBetween(cx, cy, cx + v.x * half, cy + v.y * half);
    }
    this.boardGfx.fillStyle(glowColor, Math.min(1, glowAlpha + 0.15));
    this.boardGfx.fillCircle(cx, cy, innerW * 0.65);

    // Valve collar & cooldown ring
    if (isValve && tile.factor) {
      const colHex = FACTOR_COLORS[tile.factor].hex;
      const rOuter = s * 0.31;
      this.boardGfx.fillStyle(0x0b1430, 0.96);
      this.boardGfx.fillCircle(cx, cy, rOuter);
      this.boardGfx.lineStyle(3, colHex, 0.95);
      this.boardGfx.strokeCircle(cx, cy, rOuter);

      if (tile.valveCooldown > 0) {
        const cdFrac = tile.valveCooldown / Math.max(0.01, tile.valveMaxCooldown);
        this.fxGfx.lineStyle(3, 0xffffff, 0.75);
        this.fxGfx.beginPath();
        this.fxGfx.arc(
          cx,
          cy,
          rOuter + 4,
          -Math.PI / 2,
          -Math.PI / 2 + Math.PI * 2 * cdFrac,
          false,
        );
        this.fxGfx.strokePath();
      }

      const lbl = this.valveLabels.get(`${tile.col},${tile.row}`);
      if (lbl) {
        lbl.setText(FACTOR_COLORS[tile.factor].short);
        lbl.setColor(FACTOR_COLORS[tile.factor].css);
      }
    }
  }

  private drawPulse(p: PulseEntity): void {
    const colHex = FACTOR_COLORS[p.factor].hex;
    const pos = this.getPulsePixelPos(p);
    const r = Math.max(7, this.tileSize * 0.115);

    // Luminous pastel comet trail
    for (let i = 1; i < p.trail.length; i++) {
      const t = i / p.trail.length;
      this.pulseGfx.lineStyle(r * 1.3 * t, colHex, t * 0.42);
      this.pulseGfx.lineBetween(
        p.trail[i - 1].x,
        p.trail[i - 1].y,
        p.trail[i].x,
        p.trail[i].y,
      );
    }

    // Outer halo
    this.pulseGfx.fillStyle(colHex, 0.28);
    this.pulseGfx.fillCircle(pos.x, pos.y, r * 1.85);

    // Morphing geometric cell silhouette by differentiation factor
    this.pulseGfx.fillStyle(colHex, 1);
    if (p.factor === 'cardiac') {
      // Pulsing diamond
      const pulseR = r * (1 + Math.sin(this.animTime * 14) * 0.16);
      this.pulseGfx.fillPoints(
        [
          new Phaser.Math.Vector2(pos.x, pos.y - pulseR * 1.25),
          new Phaser.Math.Vector2(pos.x + pulseR * 1.15, pos.y),
          new Phaser.Math.Vector2(pos.x, pos.y + pulseR * 1.25),
          new Phaser.Math.Vector2(pos.x - pulseR * 1.15, pos.y),
        ],
        true,
      );
    } else if (p.factor === 'neural') {
      // Rotating 4-point star
      const pts: Phaser.Math.Vector2[] = [];
      const spin = this.animTime * 4;
      for (let k = 0; k < 8; k++) {
        const ang = spin + (k * Math.PI) / 4;
        const rad = k % 2 === 0 ? r * 1.45 : r * 0.55;
        pts.push(new Phaser.Math.Vector2(pos.x + Math.cos(ang) * rad, pos.y + Math.sin(ang) * rad));
      }
      this.pulseGfx.fillPoints(pts, true);
    } else if (p.factor === 'blood') {
      // Biconcave ring disc
      this.pulseGfx.fillCircle(pos.x, pos.y, r * 1.15);
      this.pulseGfx.fillStyle(0x0b1633, 0.85);
      this.pulseGfx.fillCircle(pos.x, pos.y, r * 0.45);
    } else if (p.factor === 'tumor') {
      // Jagged unstable spike
      const pts: Phaser.Math.Vector2[] = [];
      const spin = this.animTime * 8;
      for (let k = 0; k < 10; k++) {
        const ang = spin + (k * Math.PI) / 5;
        const rad = k % 2 === 0 ? r * 1.45 : r * 0.65;
        pts.push(new Phaser.Math.Vector2(pos.x + Math.cos(ang) * rad, pos.y + Math.sin(ang) * rad));
      }
      this.pulseGfx.fillPoints(pts, true);
    } else {
      // Pluripotent luminous hexagon
      const pts: Phaser.Math.Vector2[] = [];
      const spin = this.animTime * 2.2;
      for (let k = 0; k < 6; k++) {
        const ang = spin + (k * Math.PI) / 3;
        pts.push(new Phaser.Math.Vector2(pos.x + Math.cos(ang) * r * 1.15, pos.y + Math.sin(ang) * r * 1.15));
      }
      this.pulseGfx.fillPoints(pts, true);
    }

    // Bright white crystalline nucleus core
    this.pulseGfx.fillStyle(0xffffff, 0.9);
    this.pulseGfx.fillCircle(pos.x, pos.y, r * 0.35);
  }

  private spawnBurst(x: number, y: number, color: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = 45 + Math.random() * 95;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        radius: 2.5 + Math.random() * 3,
        color,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7,
      });
    }
  }

  private spawnFloatingText(x: number, y: number, message: string, colorCss: string): void {
    const txt = this.add
      .text(x, y, message, {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color: colorCss,
        stroke: '#060a18',
        strokeThickness: 4,
      })
      .setOrigin(0.5, 0.5)
      .setDepth(9);

    this.floatingTexts.push({
      x,
      y,
      vy: -36,
      life: 0.95,
      maxLife: 0.95,
      text: txt,
    });
  }
}
