import Phaser from 'phaser';
import { GAME_RULES, PALETTE, WAVE_CONFIGS, buildCellMatrixCoords, type WaveConfig } from '../config';
import type { LabAudio } from '../audio';
import type { HudController } from '../ui';
import type {
  AntibodyFlight,
  FloatingTag,
  GameStateSnapshot,
  ImmuneUnit,
  ParticleDot,
  ScreenState,
  TissueCell,
  VectorBurst,
} from '../types';

interface VesselRoot {
  edge: 'top' | 'bottom' | 'left' | 'right';
  t: number; // 0..1 along edge
  seed: number;
}

export class LabScene extends Phaser.Scene {
  private audio!: LabAudio;
  private hud!: HudController;

  // World display objects
  private bgTile!: Phaser.GameObjects.TileSprite;
  private vesselGfx!: Phaser.GameObjects.Graphics;
  private fieldGfx!: Phaser.GameObjects.Graphics;
  private overlayGfx!: Phaser.GameObjects.Graphics;
  private reticleGfx!: Phaser.GameObjects.Graphics;

  // Layout bounds
  private viewW = 1280;
  private viewH = 720;
  private fieldCenterX = 640;
  private fieldCenterY = 380;
  private fieldHalfW = 500;
  private fieldHalfH = 260;
  private baseCellRadius = 34;

  // Simulation state
  private screen: ScreenState = 'title';
  private paused = false;
  private won = false;
  private scrambleActive = false;
  private scrambleTimeLeft = GAME_RULES.scrambleDurationSec;
  private stability = 100;
  private angiogenesis = 0;
  private dayIndex = 0;
  private dayElapsed = 0;
  private spawnTimer = 0;
  private score = 0;
  private purged = 0;
  private unmaskedCount = 0;
  private totalTime = 0;
  private hitstopTimer = 0;
  private shakeTimer = 0;
  private shakeIntensity = 0;
  private lastPointerX = 640;
  private lastPointerY = 360;
  private focusedCellId: number | null = null;
  private gamepadCooldown = 0;

  // Entities
  private cells: TissueCell[] = [];
  private immuneUnits: ImmuneUnit[] = [];
  private flights: AntibodyFlight[] = [];
  private bursts: VectorBurst[] = [];
  private particles: ParticleDot[] = [];
  private floatingTags: FloatingTag[] = [];
  private vesselRoots: VesselRoot[] = [];

  private resizeHandler?: (gameSize: Phaser.Structs.Size) => void;
  private keySpace?: Phaser.Input.Keyboard.Key;
  private keyEnter?: Phaser.Input.Keyboard.Key;
  private keyMute?: Phaser.Input.Keyboard.Key;
  private keyRestart?: Phaser.Input.Keyboard.Key;
  private keyTab?: Phaser.Input.Keyboard.Key;

  constructor() {
    super('LabScene');
  }

  initServices(audio: LabAudio, hud: HudController): void {
    this.audio = audio;
    this.hud = hud;
  }

  preload(): void {
    this.load.image('bg_lab', 'assets/backgrounds/lab_matrix.png');
    this.load.image('cell_normal', 'assets/sprites/cell_normal.png');
    this.load.image('cell_tumor', 'assets/sprites/cell_tumor.png');
    this.load.image('cell_tcell', 'assets/sprites/cell_tcell.png');
    this.load.image('cell_nk', 'assets/sprites/cell_nk.png');
    this.load.image('blockade', 'assets/sprites/blockade_antibody.png');
  }

  create(): void {
    this.resetInternalState();

    this.viewW = this.scale.width || window.innerWidth || 1280;
    this.viewH = this.scale.height || window.innerHeight || 720;

    // Seamless tiled lab background
    this.bgTile = this.add.tileSprite(0, 0, this.viewW, this.viewH, 'bg_lab').setOrigin(0, 0).setDepth(0);

    // Layered vector graphics for biology overlays
    this.vesselGfx = this.add.graphics().setDepth(2);
    this.fieldGfx = this.add.graphics().setDepth(4);
    this.overlayGfx = this.add.graphics().setDepth(16);
    this.reticleGfx = this.add.graphics().setDepth(22);

    // Generate angiogenesis vessel anchor points around all 4 borders
    this.vesselRoots = [];
    const edges: Array<'top' | 'bottom' | 'left' | 'right'> = ['top', 'bottom', 'left', 'right'];
    for (let e = 0; e < edges.length; e++) {
      for (let i = 0; i < 4; i++) {
        this.vesselRoots.push({
          edge: edges[e],
          t: 0.14 + i * 0.24 + ((e * 17 + i * 31) % 7) * 0.008,
          seed: e * 100 + i * 29 + 7,
        });
      }
    }

    this.computeLayout();
    this.spawnTissueMatrix();
    this.spawnImmunePatrol();
    this.setupTitleDemo();

    // Pointer input
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      this.lastPointerX = pointer.x;
      this.lastPointerY = pointer.y;
      if (this.screen === 'playing' && !this.paused) {
        this.audio?.unlockAndStartBgm();
        this.handlePlayfieldClick(pointer.x, pointer.y);
      }
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      this.lastPointerX = pointer.x;
      this.lastPointerY = pointer.y;
    });

    // Keyboard shortcuts
    if (this.input.keyboard) {
      this.keySpace = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
      this.keyEnter = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);
      this.keyMute = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.M);
      this.keyRestart = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.R);
      this.keyTab = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.TAB);
    }

    // Responsive layout resize subscription
    this.resizeHandler = (gameSize: Phaser.Structs.Size) => {
      this.viewW = Math.max(320, gameSize.width);
      this.viewH = Math.max(240, gameSize.height);
      this.applyResize();
    };
    this.scale.on('resize', this.resizeHandler);

    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
        this.resizeHandler = undefined;
      }
    });

    this.hud?.setReady();
    this.hud?.sync(this.getSnapshot());
  }

  private resetInternalState(): void {
    this.screen = 'title';
    this.paused = false;
    this.won = false;
    this.scrambleActive = false;
    this.scrambleTimeLeft = GAME_RULES.scrambleDurationSec;
    this.stability = 100;
    this.angiogenesis = 0;
    this.dayIndex = 0;
    this.dayElapsed = 0;
    this.spawnTimer = 0;
    this.score = 0;
    this.purged = 0;
    this.unmaskedCount = 0;
    this.totalTime = 0;
    this.hitstopTimer = 0;
    this.shakeTimer = 0;
    this.shakeIntensity = 0;
    this.focusedCellId = null;
    this.cells = [];
    this.immuneUnits = [];
    this.flights = [];
    this.bursts = [];
    this.particles = [];
    this.floatingTags = [];
  }

  private computeLayout(): void {
    const topSafe = this.viewW < 760 ? 74 : 84;
    const bottomSafe = 44;
    const sideSafe = Math.max(28, this.viewW * 0.05);

    const usableW = Math.max(260, this.viewW - sideSafe * 2);
    const usableH = Math.max(180, this.viewH - topSafe - bottomSafe);

    this.fieldCenterX = this.viewW * 0.5;
    this.fieldCenterY = topSafe + usableH * 0.5;
    this.fieldHalfW = usableW * 0.48;
    this.fieldHalfH = usableH * 0.47;

    const minCellGap = Math.min(usableW / 5.4, usableH / 4.4);
    this.baseCellRadius = Phaser.Math.Clamp(minCellGap * 0.34, 21, 38);
  }

  private applyResize(): void {
    this.computeLayout();
    if (this.bgTile) {
      this.bgTile.setSize(this.viewW, this.viewH);
    }

    for (const cell of this.cells) {
      cell.x = this.fieldCenterX + cell.normX * this.fieldHalfW;
      cell.y = this.fieldCenterY + cell.normY * this.fieldHalfH;
      cell.radius = this.baseCellRadius;
      cell.sprite.setPosition(cell.x, cell.y);
      this.updateCellSpriteScale(cell);
      this.positionFlagAntibodies(cell);
    }

    for (const unit of this.immuneUnits) {
      unit.x = Phaser.Math.Clamp(unit.x, 24, this.viewW - 24);
      unit.y = Phaser.Math.Clamp(unit.y, 70, this.viewH - 24);
      unit.patrolX = Phaser.Math.Clamp(unit.patrolX, 40, this.viewW - 40);
      unit.patrolY = Phaser.Math.Clamp(unit.patrolY, 80, this.viewH - 40);
      this.updateImmuneSpriteScale(unit);
    }
  }

  private spawnTissueMatrix(): void {
    const coords = buildCellMatrixCoords();
    this.cells = coords.map((pt, idx) => {
      const x = this.fieldCenterX + pt.normX * this.fieldHalfW;
      const y = this.fieldCenterY + pt.normY * this.fieldHalfH;
      const sprite = this.add.image(x, y, 'cell_normal').setDepth(6);
      const cell: TissueCell = {
        id: idx,
        normX: pt.normX,
        normY: pt.normY,
        x,
        y,
        radius: this.baseCellRadius,
        status: 'healthy',
        phase: idx * 0.73,
        alertTimer: 0,
        alertDuration: 1.4,
        willSelfDestruct: false,
        maskCooldown: 0,
        rearmTimer: 0,
        maxFlags: 1,
        flags: [],
        hp: 100,
        maxHp: 100,
        pulse: 0,
        sprite,
      };
      this.updateCellSpriteScale(cell);
      return cell;
    });
  }

  private spawnImmunePatrol(): void {
    this.immuneUnits = [];
    let id = 0;
    const total = GAME_RULES.tCellCount + GAME_RULES.nkCellCount;
    for (let i = 0; i < total; i++) {
      const kind = i < GAME_RULES.tCellCount ? 'tcell' : 'nk';
      const angle = (i / total) * Math.PI * 2;
      const rx = this.fieldHalfW * 0.68;
      const ry = this.fieldHalfH * 0.68;
      const x = this.fieldCenterX + Math.cos(angle) * rx;
      const y = this.fieldCenterY + Math.sin(angle) * ry;
      const sprite = this.add
        .image(x, y, kind === 'tcell' ? 'cell_tcell' : 'cell_nk')
        .setDepth(kind === 'tcell' ? 12 : 11);

      const unit: ImmuneUnit = {
        id: id++,
        kind,
        x,
        y,
        vx: Math.cos(angle + Math.PI / 2) * 60,
        vy: Math.sin(angle + Math.PI / 2) * 60,
        angle: angle + Math.PI / 2,
        speed: kind === 'tcell' ? 132 : 155,
        silenced: false,
        silencePulse: i * 1.1,
        targetCellId: null,
        attackCooldown: 0,
        patrolX: this.fieldCenterX + Math.cos(angle + 1.2) * rx * 0.85,
        patrolY: this.fieldCenterY + Math.sin(angle + 1.2) * ry * 0.85,
        sprite,
      };
      this.updateImmuneSpriteScale(unit);
      this.immuneUnits.push(unit);
    }
  }

  private setupTitleDemo(): void {
    // Keep the live world interesting behind the title overlay
    if (this.cells.length > 9) {
      const demo = this.cells[6];
      this.mutateToTumor(demo, 1, true);
    }
  }

  private updateCellSpriteScale(cell: TissueCell): void {
    const targetDiameter = cell.radius * (cell.status === 'healthy' ? 2.05 : 2.38);
    const baseScale = targetDiameter / 256;
    const breath = 1 + Math.sin(this.totalTime * 2.2 + cell.phase) * 0.032 + cell.pulse * 0.14;
    cell.sprite.setScale(baseScale * breath);
  }

  private updateImmuneSpriteScale(unit: ImmuneUnit): void {
    const targetSize = this.baseCellRadius * (unit.kind === 'tcell' ? 1.28 : 1.14);
    unit.sprite.setScale(targetSize / 256);
  }

  // Public API invoked by UI & window.game
  startGame(): void {
    this.audio?.unlockAndStartBgm();
    this.audio?.playUi();
    this.beginNewRun();
  }

  restartGame(): void {
    this.audio?.unlockAndStartBgm();
    this.audio?.playUi();
    this.beginNewRun();
  }

  setPaused(p: boolean): void {
    this.paused = p;
  }

  private beginNewRun(): void {
    this.screen = 'playing';
    this.paused = false;
    this.won = false;
    this.scrambleActive = false;
    this.scrambleTimeLeft = GAME_RULES.scrambleDurationSec;
    this.stability = 100;
    this.angiogenesis = 0;
    this.dayIndex = 0;
    this.dayElapsed = 0;
    this.spawnTimer = 2.6;
    this.score = 0;
    this.purged = 0;
    this.unmaskedCount = 0;
    this.hitstopTimer = 0;
    this.shakeTimer = 0;
    this.focusedCellId = null;

    // Clean active flights & floating tags
    for (const f of this.flights) f.sprite.destroy();
    this.flights = [];
    for (const tag of this.floatingTags) tag.text.destroy();
    this.floatingTags = [];
    this.bursts = [];
    this.particles = [];

    // Reset all tissue cells to healthy
    for (const cell of this.cells) {
      this.clearCellFlags(cell);
      cell.status = 'healthy';
      cell.alertTimer = 0;
      cell.maskCooldown = 0;
      cell.rearmTimer = 0;
      cell.hp = 100;
      cell.pulse = 0;
      cell.sprite.setTexture('cell_normal');
      cell.sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
      cell.sprite.setAlpha(0.92);
      this.updateCellSpriteScale(cell);
    }

    // Wake up all immune units
    for (const unit of this.immuneUnits) {
      unit.silenced = false;
      unit.targetCellId = null;
      unit.attackCooldown = 0;
      unit.sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
      unit.sprite.setAlpha(1);
    }

    // Trigger immediate Day 1 DNA Error Wave so gameplay starts briskly
    this.hud?.showBanner('DAY 1 — DNA ERROR WAVE DETECTED', 'amber', 2200);
    this.audio?.playAlert();
    this.triggerDnaWave(2, true);
    this.hud?.sync(this.getSnapshot());
  }

  private currentWave(): WaveConfig {
    return WAVE_CONFIGS[Math.min(this.dayIndex, WAVE_CONFIGS.length - 1)];
  }

  private clearCellFlags(cell: TissueCell): void {
    for (const flag of cell.flags) {
      flag.antibodySprite?.destroy();
    }
    cell.flags = [];
  }

  private triggerDnaAlert(cell: TissueCell, forceRogue = false): void {
    if (cell.status !== 'healthy') return;
    cell.status = 'dna_alert';
    cell.alertDuration = forceRogue ? 1.15 : 1.5;
    cell.alertTimer = cell.alertDuration;
    // ~24% of random DNA copying errors self-destruct via apoptosis unless forced
    cell.willSelfDestruct = !forceRogue && Math.random() < 0.24;
    cell.pulse = 0.7;
    this.spawnBurst(cell.x, cell.y, cell.radius * 1.9, PALETTE.amber, 2.5);
  }

  private mutateToTumor(cell: TissueCell, flagCount: number, immediateMask = false): void {
    this.clearCellFlags(cell);
    cell.status = immediateMask ? 'rogue_masked' : 'rogue_unmasked';
    cell.maxFlags = flagCount;
    cell.hp = 85 + flagCount * 20;
    cell.maxHp = cell.hp;
    cell.maskCooldown = immediateMask ? 0 : this.currentWave().maskDelaySec;
    cell.rearmTimer = 0;
    cell.pulse = 1.0;
    cell.sprite.setTexture('cell_tumor');
    cell.sprite.setAlpha(1);
    this.updateCellSpriteScale(cell);

    if (immediateMask) {
      this.deployCheckpointFlags(cell, flagCount);
    }
  }

  private deployCheckpointFlags(cell: TissueCell, count: number): void {
    this.clearCellFlags(cell);
    cell.status = 'rogue_masked';
    const baseAngle = Math.random() * Math.PI * 2;
    for (let i = 0; i < count; i++) {
      cell.flags.push({
        angle: baseAngle + (i / count) * Math.PI * 2,
        blocked: false,
        blockAnim: 0,
      });
    }
    this.spawnBurst(cell.x, cell.y, cell.radius * 2.2, PALETTE.coral, 3);
    if (this.screen === 'playing') {
      this.audio?.playMask();
    }
  }

  private triggerDnaWave(count: number, forceAtLeastOneMasked = false): void {
    const healthy = this.cells.filter((c) => c.status === 'healthy');
    Phaser.Utils.Array.Shuffle(healthy);
    const wave = this.currentWave();
    const spawnNum = Math.min(count, healthy.length);

    for (let i = 0; i < spawnNum; i++) {
      const cell = healthy[i];
      if (i === 0 && forceAtLeastOneMasked) {
        this.mutateToTumor(cell, wave.maxFlags, true);
      } else {
        this.triggerDnaAlert(cell, i < 2);
      }
    }
  }

  private handlePlayfieldClick(px: number, py: number): void {
    // 1. Check masked tumor cells or their checkpoint flags first (generous >= 44px tap radius)
    let bestCell: TissueCell | null = null;
    let bestDist = Infinity;

    for (const cell of this.cells) {
      if (cell.status !== 'rogue_masked') continue;
      const hitR = Math.max(cell.radius * 1.75, 48);
      const d = Phaser.Math.Distance.Between(px, py, cell.x, cell.y);
      if (d <= hitR && d < bestDist) {
        bestDist = d;
        bestCell = cell;
      }
    }

    if (bestCell) {
      this.applyImmunotherapyBlockade(bestCell, px, py);
      return;
    }

    // 2. If player clicks an unmasked rogue cell, rally nearest active T-Cell to prioritize it
    for (const cell of this.cells) {
      if (cell.status !== 'rogue_unmasked') continue;
      const hitR = Math.max(cell.radius * 1.5, 44);
      if (Phaser.Math.Distance.Between(px, py, cell.x, cell.y) <= hitR) {
        this.rallyImmuneTo(cell);
        this.spawnBurst(cell.x, cell.y, cell.radius * 1.8, PALETTE.cyan, 2);
        this.audio?.playUi();
        return;
      }
    }

    // 3. Subtle scanner ripple on empty matrix click
    this.spawnBurst(px, py, 30, PALETTE.cyan, 1.5);
  }

  private applyImmunotherapyBlockade(cell: TissueCell, originX?: number, originY?: number): void {
    const flagIndex = cell.flags.findIndex((f) => !f.blocked);
    if (flagIndex === -1) return;

    const flag = cell.flags[flagIndex];
    flag.blocked = true;
    flag.blockAnim = 0.01;

    const startX = originX ?? this.fieldCenterX;
    const startY = originY ?? this.viewH - 20;

    // Visual antibody docking sprite
    const abSprite = this.add.image(startX, startY, 'blockade').setDepth(15);
    const abScale = (this.baseCellRadius * 0.92) / 256;
    abSprite.setScale(abScale);
    flag.antibodySprite = abSprite;

    this.flights.push({
      startX,
      startY,
      targetCellId: cell.id,
      flagIndex,
      progress: 0,
      sprite: abSprite,
    });

    // Tactile feedback: crisp mechanical click + brief 48ms camera micro-pause + vector burst
    const blockedCount = cell.flags.filter((f) => f.blocked).length;
    const allBlocked = blockedCount >= cell.flags.length;

    this.audio?.playClick(allBlocked ? 1.12 : 0.96 + blockedCount * 0.08);
    this.hitstopTimer = GAME_RULES.hitstopSec;
    this.shakeTimer = allBlocked ? 0.14 : 0.08;
    this.shakeIntensity = allBlocked ? 4.2 : 2.2;
    cell.pulse = 1.0;

    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(allBlocked ? 22 : 12);
    }

    const flagPos = this.getFlagWorldPos(cell, flag);
    this.spawnBurst(flagPos.x, flagPos.y, cell.radius * 1.9, PALETTE.mint, 3);
    this.spawnParticles(flagPos.x, flagPos.y, PALETTE.mint, allBlocked ? 14 : 7);

    if (allBlocked) {
      cell.status = 'rogue_unmasked';
      cell.rearmTimer = this.dayIndex >= 3 ? 7.5 : 10.5;
      this.unmaskedCount++;
      this.score += 50 * cell.flags.length;
      this.spawnBurst(cell.x, cell.y, cell.radius * 3.1, PALETTE.cyan, 3.5);
      this.spawnFloatingTag(cell.x, cell.y - cell.radius * 1.1, 'UNMASKED!', '#2CEAA3');
      this.wakeNearbyTCells(cell);
      this.rallyImmuneTo(cell);
    } else {
      this.score += 20;
      const left = cell.flags.length - blockedCount;
      this.spawnFloatingTag(flagPos.x, flagPos.y - 14, `BLOCKED (${left} LEFT)`, '#38BDF8');
    }
  }

  private wakeNearbyTCells(cell: TissueCell): void {
    const wakeRadius = this.baseCellRadius * 4.5;
    for (const unit of this.immuneUnits) {
      if (unit.kind !== 'tcell') continue;
      if (Phaser.Math.Distance.Between(unit.x, unit.y, cell.x, cell.y) <= wakeRadius) {
        unit.silenced = false;
        unit.targetCellId = cell.id;
        unit.sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
        unit.sprite.setAlpha(1);
        this.spawnBurst(unit.x, unit.y, 28, PALETTE.mint, 2);
      }
    }
  }

  private rallyImmuneTo(cell: TissueCell): void {
    let assigned = 0;
    const sorted = [...this.immuneUnits]
      .filter((u) => !u.silenced)
      .sort(
        (a, b) =>
          Phaser.Math.Distance.Between(a.x, a.y, cell.x, cell.y) -
          Phaser.Math.Distance.Between(b.x, b.y, cell.x, cell.y),
      );
    for (const u of sorted) {
      u.targetCellId = cell.id;
      assigned++;
      if (assigned >= 2) break;
    }
  }

  private purgeCell(cell: TissueCell, byApoptosis = false): void {
    this.clearCellFlags(cell);
    cell.status = 'healthy';
    cell.hp = 100;
    cell.alertTimer = 0;
    cell.pulse = 0.9;
    cell.sprite.setTexture('cell_normal');
    cell.sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
    cell.sprite.setAlpha(0.92);
    this.updateCellSpriteScale(cell);

    this.spawnBurst(cell.x, cell.y, cell.radius * 2.5, PALETTE.mint, 3);
    this.spawnParticles(cell.x, cell.y, byApoptosis ? PALETTE.cyan : PALETTE.coralSoft, 14);

    if (byApoptosis) {
      this.spawnFloatingTag(cell.x, cell.y - cell.radius, 'DNA REPAIRED', '#38BDF8');
      return;
    }

    this.audio?.playPurge();
    this.purged++;
    const pts = 120 + this.dayIndex * 25;
    this.score += pts;
    this.stability = Math.min(100, this.stability + GAME_RULES.stabilityRecoveryOnPurge);
    if (!this.scrambleActive) {
      this.angiogenesis = Math.max(0, this.angiogenesis - GAME_RULES.angioReliefOnPurge);
    }
    this.spawnFloatingTag(cell.x, cell.y - cell.radius, `+${pts} PURGED`, '#2CEAA3');

    // Clear target references
    for (const u of this.immuneUnits) {
      if (u.targetCellId === cell.id) {
        u.targetCellId = null;
      }
    }
  }

  private enterScramble(): void {
    if (this.scrambleActive) return;
    this.scrambleActive = true;
    this.angiogenesis = 100;
    this.scrambleTimeLeft = GAME_RULES.scrambleDurationSec;
    this.audio?.playScramble();
    this.shakeTimer = 0.3;
    this.shakeIntensity = 6;
    this.hud?.showBanner('ANGIOGENESIS BREACH — PURGE ALL ROGUE CLUSTERS!', 'danger', 3400);

    // Ensure at least 2 masked tumors exist for a tense scramble finale
    const activeTumors = this.cells.filter(
      (c) => c.status === 'rogue_masked' || c.status === 'rogue_unmasked',
    );
    if (activeTumors.length < 2) {
      const healthy = this.cells.filter((c) => c.status === 'healthy');
      Phaser.Utils.Array.Shuffle(healthy);
      const needed = Math.min(2 - activeTumors.length, healthy.length);
      for (let i = 0; i < needed; i++) {
        this.mutateToTumor(healthy[i], Math.min(3, this.currentWave().maxFlags), true);
      }
    }
  }

  private finishGame(won: boolean): void {
    if (this.screen === 'gameover') return;
    this.screen = 'gameover';
    this.won = won;
    if (won) {
      this.score += Math.round(this.stability * 5);
      this.audio?.playVictory();
    } else {
      this.audio?.playDefeat();
    }
    this.hud?.sync(this.getSnapshot());
  }

  private spawnBurst(x: number, y: number, maxRadius: number, color: number, lineWidth = 2.5): void {
    this.bursts.push({
      x,
      y,
      radius: 8,
      maxRadius,
      color,
      alpha: 0.95,
      lineWidth,
    });
  }

  private spawnParticles(x: number, y: number, color: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
      const spd = 45 + Math.random() * 115;
      const maxLife = 0.35 + Math.random() * 0.3;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: maxLife,
        maxLife,
        size: 2.5 + Math.random() * 3,
        color,
      });
    }
  }

  private spawnFloatingTag(x: number, y: number, label: string, color: string): void {
    const text = this.add
      .text(x, y, label, {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color,
        stroke: '#0A1128',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(24);

    this.floatingTags.push({
      text,
      vy: -36,
      life: 0.85,
      maxLife: 0.85,
    });
  }

  private getFlagWorldPos(cell: TissueCell, flag: { angle: number }): { x: number; y: number } {
    const orbitR = cell.radius * 1.18;
    return {
      x: cell.x + Math.cos(flag.angle) * orbitR,
      y: cell.y + Math.sin(flag.angle) * orbitR,
    };
  }

  private positionFlagAntibodies(cell: TissueCell): void {
    for (const flag of cell.flags) {
      if (flag.antibodySprite && flag.blockAnim >= 1) {
        const pos = this.getFlagWorldPos(cell, flag);
        flag.antibodySprite.setPosition(pos.x, pos.y);
        flag.antibodySprite.setRotation(flag.angle + Math.PI * 0.5);
      }
    }
  }

  // Deterministic simulation step (called from update() and window.game.sim())
  stepSimulation(dt: number): void {
    if (this.paused) return;
    const clampedDt = Math.min(Math.max(dt, 0), 0.05);

    this.pollKeyboardAndGamepad(clampedDt);

    // Subtle background drift even during hitstop
    if (this.bgTile) {
      this.bgTile.tilePositionX += clampedDt * 8;
      this.bgTile.tilePositionY += clampedDt * 4;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - clampedDt);
      this.renderVectorLayers();
      return;
    }

    this.totalTime += clampedDt;

    // Camera micro-shake
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - clampedDt);
      const sx = (Math.random() - 0.5) * 2 * this.shakeIntensity;
      const sy = (Math.random() - 0.5) * 2 * this.shakeIntensity;
      this.cameras.main.setScroll(sx, sy);
    } else if (this.cameras.main.scrollX !== 0 || this.cameras.main.scrollY !== 0) {
      this.cameras.main.setScroll(0, 0);
    }

    this.updateAntibodyFlights(clampedDt);
    this.updateEffects(clampedDt);

    if (this.screen === 'playing') {
      this.updateGameplay(clampedDt);
    } else {
      // Gentle ambient animation on title / end screen
      for (const cell of this.cells) {
        cell.pulse = Math.max(0, cell.pulse - clampedDt * 2.5);
        for (const f of cell.flags) {
          f.angle += clampedDt * 0.55;
        }
        this.updateCellSpriteScale(cell);
        this.positionFlagAntibodies(cell);
      }
      this.updateImmuneUnits(clampedDt, true);
    }

    this.renderVectorLayers();
    this.hud?.sync(this.getSnapshot());
  }

  private pollKeyboardAndGamepad(dt: number): void {
    this.gamepadCooldown = Math.max(0, this.gamepadCooldown - dt);

    if (this.keyMute && Phaser.Input.Keyboard.JustDown(this.keyMute)) {
      const muted = this.audio?.toggleMute() ?? false;
      this.hud?.setMuteLabel(muted);
    }

    if (this.screen === 'title') {
      if (
        (this.keySpace && Phaser.Input.Keyboard.JustDown(this.keySpace)) ||
        (this.keyEnter && Phaser.Input.Keyboard.JustDown(this.keyEnter))
      ) {
        this.startGame();
      }
      return;
    }

    if (this.screen === 'gameover') {
      if (
        (this.keyRestart && Phaser.Input.Keyboard.JustDown(this.keyRestart)) ||
        (this.keySpace && Phaser.Input.Keyboard.JustDown(this.keySpace)) ||
        (this.keyEnter && Phaser.Input.Keyboard.JustDown(this.keyEnter))
      ) {
        this.restartGame();
      }
      return;
    }

    // Playing state keyboard & gamepad targeting
    const maskedCells = this.cells.filter((c) => c.status === 'rogue_masked');
    if (this.focusedCellId !== null && !maskedCells.some((c) => c.id === this.focusedCellId)) {
      this.focusedCellId = maskedCells[0]?.id ?? null;
    }

    if (this.keyTab && Phaser.Input.Keyboard.JustDown(this.keyTab) && maskedCells.length > 0) {
      const idx = maskedCells.findIndex((c) => c.id === this.focusedCellId);
      this.focusedCellId = maskedCells[(idx + 1) % maskedCells.length].id;
    }

    const fireKey =
      (this.keySpace && Phaser.Input.Keyboard.JustDown(this.keySpace)) ||
      (this.keyEnter && Phaser.Input.Keyboard.JustDown(this.keyEnter));

    let padFire = false;
    let padNext = false;
    if (typeof navigator !== 'undefined' && navigator.getGamepads && this.gamepadCooldown <= 0) {
      const pads = navigator.getGamepads();
      for (const pad of pads) {
        if (!pad) continue;
        if (pad.buttons[0]?.pressed) padFire = true;
        if (pad.buttons[14]?.pressed || pad.buttons[15]?.pressed || Math.abs(pad.axes[0] ?? 0) > 0.6) {
          padNext = true;
        }
      }
      if (padFire || padNext) this.gamepadCooldown = 0.22;
    }

    if (padNext && maskedCells.length > 0) {
      const idx = maskedCells.findIndex((c) => c.id === this.focusedCellId);
      this.focusedCellId = maskedCells[(idx + 1) % maskedCells.length].id;
    }

    if ((fireKey || padFire) && maskedCells.length > 0) {
      const target =
        maskedCells.find((c) => c.id === this.focusedCellId) ?? maskedCells[0];
      this.focusedCellId = target.id;
      this.applyImmunotherapyBlockade(target, this.fieldCenterX, this.viewH - 24);
    }
  }

  private updateGameplay(dt: number): void {
    const wave = this.currentWave();

    // Update cells
    let maskedCount = 0;
    let unmaskedCount = 0;
    let alertCount = 0;

    for (const cell of this.cells) {
      cell.pulse = Math.max(0, cell.pulse - dt * 2.5);

      if (cell.status === 'dna_alert') {
        alertCount++;
        cell.alertTimer -= dt;
        if (cell.alertTimer <= 0) {
          if (cell.willSelfDestruct) {
            this.purgeCell(cell, true);
          } else {
            const flagCount = Math.random() < 0.65 ? wave.maxFlags : Math.max(1, wave.maxFlags - 1);
            this.mutateToTumor(cell, flagCount, false);
          }
        }
      } else if (cell.status === 'rogue_unmasked') {
        unmaskedCount++;
        if (cell.flags.length === 0) {
          // Newly mutated tumor waiting to raise its checkpoint flag
          cell.maskCooldown -= dt;
          if (cell.maskCooldown <= 0) {
            this.deployCheckpointFlags(cell, cell.maxFlags);
          }
        } else if (cell.rearmTimer > 0) {
          // Evolved tumors in later days can shed antibodies if left unpurged too long
          cell.rearmTimer -= dt;
          if (cell.rearmTimer <= 0) {
            this.deployCheckpointFlags(cell, Math.max(1, cell.maxFlags - 1));
          }
        }
      } else if (cell.status === 'rogue_masked') {
        maskedCount++;
        for (const f of cell.flags) {
          f.angle += dt * (0.65 + this.dayIndex * 0.08);
        }
      }

      this.updateCellSpriteScale(cell);
      this.positionFlagAntibodies(cell);
    }

    // Update patrolling immune cells
    this.updateImmuneUnits(dt, false);

    // Stability & Angiogenesis updates
    const stabilityDrain =
      maskedCount * GAME_RULES.stabilityDrainPerMaskedPerSec +
      unmaskedCount * GAME_RULES.stabilityDrainPerUnmaskedPerSec;
    this.stability = Math.max(0, this.stability - stabilityDrain * dt);

    if (this.stability <= 0) {
      this.finishGame(false);
      return;
    }

    if (this.scrambleActive) {
      this.scrambleTimeLeft -= dt;
      const remainingRogues = maskedCount + unmaskedCount + alertCount;
      if (remainingRogues === 0) {
        this.finishGame(true);
        return;
      }
      if (this.scrambleTimeLeft <= 0) {
        this.finishGame(false);
        return;
      }
    } else {
      if (maskedCount > 0) {
        this.angiogenesis = Math.min(
          100,
          this.angiogenesis + maskedCount * wave.angioRatePerMasked * dt,
        );
      } else if (unmaskedCount === 0) {
        this.angiogenesis = Math.max(
          0,
          this.angiogenesis - GAME_RULES.angioDecayWhenClearPerSec * dt,
        );
      }

      if (this.angiogenesis >= 100) {
        this.enterScramble();
        return;
      }

      // Day progression & DNA Error Waves
      this.dayElapsed += dt;
      this.spawnTimer -= dt;

      if (this.spawnTimer <= 0) {
        this.spawnTimer = wave.spawnIntervalSec;
        const activeCount = maskedCount + unmaskedCount + alertCount;
        if (activeCount < 6) {
          this.triggerDnaWave(1, false);
        }
      }

      if (this.dayElapsed >= wave.durationSec) {
        if (this.dayIndex < WAVE_CONFIGS.length - 1) {
          this.dayIndex++;
          this.dayElapsed = 0;
          const nextWave = this.currentWave();
          this.spawnTimer = nextWave.spawnIntervalSec;
          this.audio?.playAlert();
          this.hud?.showBanner(
            `DAY ${nextWave.day} — DNA ERROR WAVE (${nextWave.maxFlags}-FLAG STRAIN)`,
            'amber',
            2600,
          );
          this.triggerDnaWave(nextWave.waveBurstCount, true);
        } else {
          // Final day timer elapsed: win as soon as all remaining rogue cells are cleared!
          const remaining = maskedCount + unmaskedCount + alertCount;
          if (remaining === 0) {
            this.finishGame(true);
            return;
          }
        }
      }
    }
  }

  private updateImmuneUnits(dt: number, ambientOnly: boolean): void {
    const wave = this.currentWave();
    const lullRadius = this.baseCellRadius * wave.lullRadiusMul;
    const maskedCells = this.cells.filter((c) => c.status === 'rogue_masked');
    const targetableCells = this.cells.filter(
      (c) =>
        c.status === 'rogue_unmasked' ||
        (c.status === 'dna_alert' && c.alertTimer < c.alertDuration * 0.7),
    );

    for (const unit of this.immuneUnits) {
      unit.attackCooldown = Math.max(0, unit.attackCooldown - dt);
      unit.silencePulse += dt * 2.4;

      // Check if T-Cell is lulled to sleep by a nearby masked tumor's checkpoint flag
      let isLulled = false;
      if (unit.kind === 'tcell') {
        for (const m of maskedCells) {
          if (Phaser.Math.Distance.Between(unit.x, unit.y, m.x, m.y) <= lullRadius) {
            isLulled = true;
            break;
          }
        }
      }

      unit.silenced = isLulled;

      if (isLulled) {
        // Dim & gently drift/pause
        unit.sprite.setTint(PALETTE.silenced);
        unit.sprite.setAlpha(0.52);
        unit.vx *= Math.pow(0.25, dt);
        unit.vy *= Math.pow(0.25, dt);
        unit.x += (unit.vx + Math.sin(unit.silencePulse) * 8) * dt;
        unit.y += (unit.vy + Math.cos(unit.silencePulse * 0.8) * 8) * dt;
        unit.sprite.setPosition(unit.x, unit.y);
        continue;
      }

      if (unit.sprite.isTinted) {
        unit.sprite.clearTint();
      }
      unit.sprite.setAlpha(1);

      // Acquire target (NK cells prioritize DNA alerts & unmasked rogues; T-Cells swarm unmasked rogues)
      let targetCell: TissueCell | undefined;
      if (!ambientOnly) {
        if (unit.targetCellId !== null) {
          targetCell = targetableCells.find((c) => c.id === unit.targetCellId);
          if (!targetCell) unit.targetCellId = null;
        }
        if (!targetCell && targetableCells.length > 0) {
          let bestScore = Infinity;
          for (const cand of targetableCells) {
            if (unit.kind === 'tcell' && cand.status === 'dna_alert') continue;
            const d = Phaser.Math.Distance.Between(unit.x, unit.y, cand.x, cand.y);
            const bias = cand.status === 'dna_alert' && unit.kind === 'nk' ? 0.65 : 1.0;
            if (d * bias < bestScore) {
              bestScore = d * bias;
              targetCell = cand;
            }
          }
          if (targetCell) unit.targetCellId = targetCell.id;
        }
      }

      let destX = unit.patrolX;
      let destY = unit.patrolY;
      let desiredSpeed = unit.speed * 0.62;

      if (targetCell) {
        destX = targetCell.x;
        destY = targetCell.y;
        desiredSpeed = unit.speed * (unit.kind === 'tcell' ? 1.48 : 1.25);
      } else {
        const distToPatrol = Phaser.Math.Distance.Between(unit.x, unit.y, destX, destY);
        if (distToPatrol < 36) {
          unit.patrolX = this.fieldCenterX + (Math.random() - 0.5) * this.fieldHalfW * 1.75;
          unit.patrolY = this.fieldCenterY + (Math.random() - 0.5) * this.fieldHalfH * 1.65;
        }
      }

      const dx = destX - unit.x;
      const dy = destY - unit.y;
      const dist = Math.hypot(dx, dy) || 1;
      const steerX = (dx / dist) * desiredSpeed;
      const steerY = (dy / dist) * desiredSpeed;

      const lerp = Math.min(1, dt * 5.2);
      unit.vx = Phaser.Math.Linear(unit.vx, steerX, lerp);
      unit.vy = Phaser.Math.Linear(unit.vy, steerY, lerp);
      unit.x += unit.vx * dt;
      unit.y += unit.vy * dt;

      // Soft keep inside viewport
      unit.x = Phaser.Math.Clamp(unit.x, 22, this.viewW - 22);
      unit.y = Phaser.Math.Clamp(unit.y, 72, this.viewH - 22);

      if (Math.hypot(unit.vx, unit.vy) > 6) {
        unit.angle = Math.atan2(unit.vy, unit.vx);
      }

      unit.sprite.setPosition(unit.x, unit.y);
      unit.sprite.setRotation(unit.angle);

      // Cytotoxic attack when reaching unmasked tumor or DNA alert
      if (targetCell && dist <= targetCell.radius * 1.15 && unit.attackCooldown <= 0) {
        unit.attackCooldown = 0.28;
        if (targetCell.status === 'dna_alert') {
          this.purgeCell(targetCell, true);
        } else {
          const dmg = unit.kind === 'tcell' ? 42 : 28;
          targetCell.hp -= dmg;
          targetCell.pulse = 0.75;
          this.spawnParticles(targetCell.x, targetCell.y, PALETTE.cyan, 5);
          if (targetCell.hp <= 0) {
            this.purgeCell(targetCell, false);
          }
        }
      }
    }
  }

  private updateAntibodyFlights(dt: number): void {
    for (let i = this.flights.length - 1; i >= 0; i--) {
      const f = this.flights[i];
      f.progress = Math.min(1, f.progress + dt * 7.5);
      const cell = this.cells.find((c) => c.id === f.targetCellId);
      const flag = cell?.flags[f.flagIndex];
      if (!cell || !flag) {
        f.sprite.destroy();
        this.flights.splice(i, 1);
        continue;
      }
      const dest = this.getFlagWorldPos(cell, flag);
      const ease = 1 - Math.pow(1 - f.progress, 3);
      f.sprite.setPosition(
        Phaser.Math.Linear(f.startX, dest.x, ease),
        Phaser.Math.Linear(f.startY, dest.y, ease),
      );
      f.sprite.setRotation(flag.angle + Math.PI * 0.5);
      flag.blockAnim = f.progress;

      if (f.progress >= 1) {
        this.flights.splice(i, 1);
      }
    }
  }

  private updateEffects(dt: number): void {
    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const b = this.bursts[i];
      b.radius = Phaser.Math.Linear(b.radius, b.maxRadius, Math.min(1, dt * 11));
      b.alpha -= dt * 2.4;
      if (b.alpha <= 0.02) {
        this.bursts.splice(i, 1);
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.pow(0.15, dt);
      p.vy *= Math.pow(0.15, dt);
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }

    for (let i = this.floatingTags.length - 1; i >= 0; i--) {
      const tag = this.floatingTags[i];
      tag.life -= dt;
      tag.text.y += tag.vy * dt;
      tag.text.setAlpha(Math.max(0, tag.life / tag.maxLife));
      if (tag.life <= 0) {
        tag.text.destroy();
        this.floatingTags.splice(i, 1);
      }
    }
  }

  private renderVectorLayers(): void {
    this.vesselGfx.clear();
    this.fieldGfx.clear();
    this.overlayGfx.clear();
    this.reticleGfx.clear();

    // 1. Subtle microscope lab frame ring
    this.fieldGfx.lineStyle(1, PALETTE.cyan, 0.09);
    this.fieldGfx.strokeEllipse(
      this.fieldCenterX,
      this.fieldCenterY,
      this.fieldHalfW * 2.04,
      this.fieldHalfH * 2.04,
    );

    // 2. Angiogenesis blood vessels creeping from viewport edges toward tumor clusters
    const angioRatio = this.angiogenesis / 100;
    if (angioRatio > 0.01) {
      const tumorCells = this.cells.filter(
        (c) => c.status === 'rogue_masked' || c.status === 'rogue_unmasked',
      );
      const pulse = 0.72 + Math.sin(this.totalTime * (this.scrambleActive ? 9 : 4)) * 0.28;

      for (const root of this.vesselRoots) {
        const start = this.getEdgePoint(root.edge, root.t);
        let targetX = this.fieldCenterX;
        let targetY = this.fieldCenterY;
        if (tumorCells.length > 0) {
          let nearest = tumorCells[0];
          let minD = Infinity;
          for (const t of tumorCells) {
            const d = Phaser.Math.Distance.Between(start.x, start.y, t.x, t.y);
            if (d < minD) {
              minD = d;
              nearest = t;
            }
          }
          targetX = nearest.x;
          targetY = nearest.y;
        }
        this.drawAngiogenesisBranch(
          start.x,
          start.y,
          targetX,
          targetY,
          angioRatio,
          root.seed,
          pulse,
        );
      }

      if (this.scrambleActive) {
        this.overlayGfx.lineStyle(6, PALETTE.coral, 0.35 + pulse * 0.35);
        this.overlayGfx.strokeRect(3, 3, this.viewW - 6, this.viewH - 6);
      }
    }

    // 3. Cell-specific overlays: DNA alerts, lull fields, checkpoint switches, HP arcs
    const lullRadius = this.baseCellRadius * this.currentWave().lullRadiusMul;

    for (const cell of this.cells) {
      if (cell.status === 'dna_alert') {
        const pct = 1 - cell.alertTimer / cell.alertDuration;
        const ringR = cell.radius * (1.22 + Math.sin(this.totalTime * 14) * 0.08);
        this.overlayGfx.lineStyle(2.5, PALETTE.amber, 0.85);
        this.overlayGfx.strokeCircle(cell.x, cell.y, ringR);
        this.overlayGfx.lineStyle(4, PALETTE.coral, 0.9);
        this.overlayGfx.beginPath();
        this.overlayGfx.arc(
          cell.x,
          cell.y,
          cell.radius * 1.04,
          -Math.PI / 2,
          -Math.PI / 2 + pct * Math.PI * 2,
          false,
        );
        this.overlayGfx.strokePath();
      } else if (cell.status === 'rogue_masked') {
        // Lull field halo (silences T-Cells)
        const haloPulse = 0.09 + Math.sin(this.totalTime * 3.5 + cell.phase) * 0.035;
        this.fieldGfx.fillStyle(PALETTE.coral, haloPulse);
        this.fieldGfx.fillCircle(cell.x, cell.y, lullRadius);
        this.fieldGfx.lineStyle(1.5, PALETTE.coralSoft, 0.34);
        this.fieldGfx.strokeCircle(cell.x, cell.y, lullRadius);

        // Glowing "Don't Eat Me" Checkpoint Switches
        for (const flag of cell.flags) {
          const pos = this.getFlagWorldPos(cell, flag);
          if (!flag.blocked) {
            // Tether line from tumor membrane to switch
            this.overlayGfx.lineStyle(2, PALETTE.amber, 0.75);
            this.overlayGfx.lineBetween(cell.x, cell.y, pos.x, pos.y);

            // Outer glowing coral-amber switch beacon
            const beaconR = 10 + Math.sin(this.totalTime * 9 + flag.angle) * 2.2;
            this.overlayGfx.fillStyle(PALETTE.coral, 0.32);
            this.overlayGfx.fillCircle(pos.x, pos.y, beaconR + 5);
            this.overlayGfx.fillStyle(PALETTE.amber, 0.95);
            this.overlayGfx.fillCircle(pos.x, pos.y, beaconR * 0.72);
            this.overlayGfx.lineStyle(2, PALETTE.white, 0.95);
            this.overlayGfx.strokeCircle(pos.x, pos.y, beaconR * 0.72);
          } else {
            this.overlayGfx.lineStyle(2, PALETTE.mint, 0.6);
            this.overlayGfx.lineBetween(cell.x, cell.y, pos.x, pos.y);
          }
        }

        // Keyboard/gamepad focus highlight ring if active
        if (this.focusedCellId === cell.id && this.screen === 'playing') {
          this.reticleGfx.lineStyle(2, PALETTE.mint, 0.85);
          this.reticleGfx.strokeCircle(cell.x, cell.y, cell.radius * 1.55);
        }
      } else if (cell.status === 'rogue_unmasked') {
        // Vulnerable cyan target lock + HP ring
        const hpRatio = Phaser.Math.Clamp(cell.hp / cell.maxHp, 0, 1);
        this.overlayGfx.lineStyle(2.5, PALETTE.mint, 0.85);
        this.overlayGfx.strokeCircle(cell.x, cell.y, cell.radius * 1.24);
        this.overlayGfx.lineStyle(4, PALETTE.coralSoft, 0.9);
        this.overlayGfx.beginPath();
        this.overlayGfx.arc(
          cell.x,
          cell.y,
          cell.radius * 1.38,
          -Math.PI / 2,
          -Math.PI / 2 + hpRatio * Math.PI * 2,
          false,
        );
        this.overlayGfx.strokePath();
      }
    }

    // 4. Silenced T-Cell sleep ring indicators
    for (const unit of this.immuneUnits) {
      if (unit.silenced) {
        const r = 13 + Math.sin(unit.silencePulse * 1.6) * 2.5;
        this.overlayGfx.lineStyle(1.5, PALETTE.silenced, 0.7);
        this.overlayGfx.strokeCircle(unit.x, unit.y, r);
      }
    }

    // 5. Vector bursts & particles
    for (const b of this.bursts) {
      this.overlayGfx.lineStyle(b.lineWidth, b.color, b.alpha);
      this.overlayGfx.strokeCircle(b.x, b.y, b.radius);
    }

    for (const p of this.particles) {
      const a = Math.max(0, p.life / p.maxLife);
      this.overlayGfx.fillStyle(p.color, a);
      this.overlayGfx.fillCircle(p.x, p.y, p.size * a);
    }
  }

  private getEdgePoint(edge: 'top' | 'bottom' | 'left' | 'right', t: number): { x: number; y: number } {
    switch (edge) {
      case 'top':
        return { x: this.viewW * t, y: 0 };
      case 'bottom':
        return { x: this.viewW * t, y: this.viewH };
      case 'left':
        return { x: 0, y: this.viewH * t };
      case 'right':
        return { x: this.viewW, y: this.viewH * t };
    }
  }

  private drawAngiogenesisBranch(
    sx: number,
    sy: number,
    tx: number,
    ty: number,
    growth: number,
    seed: number,
    pulse: number,
  ): void {
    const segments = 6;
    const reached = growth * 0.88;
    let px = sx;
    let py = sy;

    const dx = tx - sx;
    const dy = ty - sy;
    const len = Math.hypot(dx, dy) || 1;
    const perpX = -dy / len;
    const perpY = dx / len;

    for (let i = 1; i <= segments; i++) {
      const f = i / segments;
      if (f > reached + 0.14) break;
      const segProgress = Phaser.Math.Clamp((reached - (i - 1) / segments) * segments, 0, 1);
      const wobble = Math.sin(seed + i * 2.1 + this.totalTime * 0.8) * 18 * (1 - f * 0.4);
      const nx = sx + dx * f + perpX * wobble;
      const ny = sy + dy * f + perpY * wobble;
      const ex = Phaser.Math.Linear(px, nx, segProgress);
      const ey = Phaser.Math.Linear(py, ny, segProgress);

      const width = Math.max(1.2, (1 - f * 0.65) * 4.5);
      this.vesselGfx.lineStyle(width + 2.5, PALETTE.crimson, 0.22 * pulse);
      this.vesselGfx.lineBetween(px, py, ex, ey);
      this.vesselGfx.lineStyle(width, PALETTE.coral, 0.68 * pulse);
      this.vesselGfx.lineBetween(px, py, ex, ey);

      // Tiny capillary fork
      if (i % 2 === 0 && segProgress > 0.65) {
        const side = i % 4 === 0 ? 1 : -1;
        const fx = ex + (dx / len) * 16 + perpX * side * 22;
        const fy = ey + (dy / len) * 16 + perpY * side * 22;
        this.vesselGfx.lineStyle(1.4, PALETTE.coralSoft, 0.48 * pulse);
        this.vesselGfx.lineBetween(ex, ey, fx, fy);
      }

      px = ex;
      py = ey;
    }
  }

  update(_time: number, delta: number): void {
    this.stepSimulation(delta / 1000);
  }

  getSnapshot(): GameStateSnapshot {
    let activeTumors = 0;
    let maskedTumors = 0;
    for (const c of this.cells) {
      if (c.status === 'rogue_masked') {
        activeTumors++;
        maskedTumors++;
      } else if (c.status === 'rogue_unmasked') {
        activeTumors++;
      }
    }
    const silencedTCells = this.immuneUnits.filter((u) => u.silenced).length;

    return {
      screen: this.screen,
      won: this.won,
      scrambleActive: this.scrambleActive,
      scrambleTimeLeft: Number(this.scrambleTimeLeft.toFixed(2)),
      stability: Number(this.stability.toFixed(1)),
      angiogenesis: Number(this.angiogenesis.toFixed(1)),
      day: this.dayIndex + 1,
      maxDays: GAME_RULES.maxDays,
      score: this.score,
      purged: this.purged,
      unmaskedCount: this.unmaskedCount,
      activeTumors,
      maskedTumors,
      silencedTCells,
      lives: Math.ceil(this.stability / 25),
      player: { x: Math.round(this.lastPointerX), y: Math.round(this.lastPointerY) },
    };
  }
}
