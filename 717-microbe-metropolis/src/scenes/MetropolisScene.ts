import Phaser from 'phaser';
import {
  CORAL_PADS,
  DAY_DURATION_SEC,
  FIBER_CONFIG,
  HUB_CONFIG,
  LAGOON_CX,
  LAGOON_CY,
  MAX_DAYS,
  MUCUS_SURGE_COST,
  MUCUS_SURGE_DURATION,
  TRENCH_RX,
  TRENCH_RY,
  TRENCH_SEGMENTS,
  WORLD_H,
  WORLD_W,
} from '../config';
import { sound } from '../audio';
import { gameBus } from '../events';
import type { AlertKind, FiberKind, HubState, HudSnapshot, MicrobeKind, ScreenState } from '../types';

interface MicrobeEntity {
  id: number;
  kind: MicrobeKind;
  hubIndex: number;
  sprite: Phaser.GameObjects.Image;
  x: number;
  y: number;
  vx: number;
  vy: number;
  baseScale: number;
  phase: number;
  celebrateTimer: number;
  eatCooldown: number;
  targetFiberId: number | null;
}

interface ImmuneEntity {
  id: number;
  sprite: Phaser.GameObjects.Image;
  x: number;
  y: number;
  angle: number;
  orbitSpeed: number;
  attackCooldown: number;
}

interface PathogenEntity {
  id: number;
  sprite: Phaser.GameObjects.Image;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  targetSegment: number;
  speed: number;
  attackTimer: number;
  flashTimer: number;
}

interface FiberToken {
  id: number;
  kind: FiberKind;
  sprite: Phaser.GameObjects.Image;
  x: number;
  y: number;
  bitesLeft: number;
  age: number;
}

interface SugarToken {
  id: number;
  sprite: Phaser.GameObjects.Image;
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  maxAge: number;
}

interface SurgeOrb {
  angle: number;
  speed: number;
  sprite: Phaser.GameObjects.Arc;
  life: number;
}

interface SparkleParticle {
  sprite: Phaser.GameObjects.Image;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  startScale: number;
}

interface FloatingLabel {
  text: Phaser.GameObjects.Text;
  vy: number;
  life: number;
  maxLife: number;
}

interface HubVisual {
  padIndex: number;
  padRing: Phaser.GameObjects.Arc;
  plusText: Phaser.GameObjects.Text;
  sprite: Phaser.GameObjects.Image | null;
  levelText: Phaser.GameObjects.Text;
  aura: Phaser.GameObjects.Arc;
  hitZone: Phaser.GameObjects.Zone;
}

export class MetropolisScene extends Phaser.Scene {
  private screen: ScreenState = 'title';
  private paused = false;
  private speedMultiplier = 1;
  private selectedFiber: FiberKind = 'greens';

  // Core sim numbers
  private day = 1;
  private dayElapsed = 0;
  private scfa = 45;
  private totalScfa = 45;
  private energy = 70;
  private readonly maxEnergy = 100;
  private fiberSupply = 68;
  private sugarLoad = 8;
  private trenchSegments: number[] = [];
  private pathogensCleared = 0;
  private outcomeReason = '';

  // Dynamic event timers
  private mucusSurgeTimer = 0;
  private sugarCrashTimer = 0;
  private junkShiftTimer = 0;
  private junkShiftTriggeredForDay = 0;
  private sugarSpawnTimer = 2.5;
  private pathogenSpawnTimer = 4.5;
  private famineDecayTimer = 0;
  private simTime = 0;
  private hudEmitAccum = 0;
  private nextEntityId = 1;

  // Persistent lifetime records synced from main.ts
  public bestDay = 1;
  public bestScfa = 0;
  public onRecordUpdated?: (day: number, totalScfa: number) => void;

  // World graphics & entity collections
  private bgImage!: Phaser.GameObjects.Image;
  private currentGraphics!: Phaser.GameObjects.Graphics;
  private trenchGraphics!: Phaser.GameObjects.Graphics;
  private hazeOverlay!: Phaser.GameObjects.Rectangle;
  private hubStates: HubState[] = [];
  private hubVisuals: HubVisual[] = [];
  private microbes: MicrobeEntity[] = [];
  private immuneCells: ImmuneEntity[] = [];
  private pathogens: PathogenEntity[] = [];
  private fibers: FiberToken[] = [];
  private sugars: SugarToken[] = [];
  private surgeOrbs: SurgeOrb[] = [];
  private sparkles: SparkleParticle[] = [];
  private floatLabels: FloatingLabel[] = [];

  private resizeHandler?: (gameSize: Phaser.Structs.Size) => void;

  constructor() {
    super('MetropolisScene');
  }

  public preload(): void {
    this.load.image('gut_reef_bg', 'assets/backgrounds/gut_reef_bg.png');
    this.load.image('microbe_bifido', 'assets/sprites/microbe_bifido.png');
    this.load.image('microbe_lacto', 'assets/sprites/microbe_lacto.png');
    this.load.image('microbe_akker', 'assets/sprites/microbe_akker.png');
    this.load.image('immune_cell', 'assets/sprites/immune_cell.png');
    this.load.image('pathogen', 'assets/sprites/pathogen.png');
    this.load.image('hub_coral', 'assets/sprites/hub_coral.png');
    this.load.spritesheet('diet_items', 'assets/sprites/diet_items_4x1.png', {
      frameWidth: 512,
      frameHeight: 512,
    });
  }

  public create(): void {
    this.ensureSparkleTexture();
    this.resetCollections();

    // Background coral-reef lagoon
    this.bgImage = this.add.image(LAGOON_CX, LAGOON_CY, 'gut_reef_bg').setDepth(0);
    this.bgImage.setDisplaySize(WORLD_W + 40, WORLD_H + 40);

    // Animated lumen currents layer
    this.currentGraphics = this.add.graphics().setDepth(2);

    // Outer mucus barrier trench layer
    this.trenchGraphics = this.add.graphics().setDepth(4);

    // Subtle atmosphere haze for Sugar Crash / Famine
    this.hazeOverlay = this.add
      .rectangle(LAGOON_CX, LAGOON_CY, WORLD_W + 80, WORLD_H + 80, 0x9b2226, 0)
      .setDepth(25);

    // Build 6 coral pad slots
    this.createCoralPads();

    // Initialize world for live title background
    this.initializeRunState('title');

    // Pointer input for deploying fibers or zapping sugar/pathogens
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.screen !== 'playing' || this.paused) return;
      sound.unlockAndStartBgm();
      const wx = pointer.worldX;
      const wy = pointer.worldY;
      this.handleLagoonTap(wx, wy);
    });

    // Subscribe to UI event bus
    this.bindBusEvents();

    // Responsive camera layout
    this.updateCameraLayout(this.scale.width, this.scale.height);
    this.resizeHandler = (gameSize: Phaser.Structs.Size) => {
      this.updateCameraLayout(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.resizeHandler);

    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
      }
      this.unbindBusEvents();
    });

    this.emitHudSnapshot();
  }

  private ensureSparkleTexture(): void {
    if (this.textures.exists('sparkle_dot')) return;
    const canvasTex = this.textures.createCanvas('sparkle_dot', 32, 32);
    if (!canvasTex) return;
    const ctx = canvasTex.getContext();
    ctx.clearRect(0, 0, 32, 32);
    // Soft glowing 4-point star sparkle
    const grad = ctx.createRadialGradient(16, 16, 1, 16, 16, 15);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.45, 'rgba(255,255,255,0.85)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(16, 16, 15, 0, Math.PI * 2);
    ctx.fill();
    canvasTex.refresh();
  }

  private resetCollections(): void {
    this.microbes = [];
    this.immuneCells = [];
    this.pathogens = [];
    this.fibers = [];
    this.sugars = [];
    this.surgeOrbs = [];
    this.sparkles = [];
    this.floatLabels = [];
    this.hubStates = [];
    this.hubVisuals = [];
  }

  private clearDynamicEntities(): void {
    for (const m of this.microbes) m.sprite.destroy();
    for (const ic of this.immuneCells) ic.sprite.destroy();
    for (const p of this.pathogens) p.sprite.destroy();
    for (const f of this.fibers) f.sprite.destroy();
    for (const s of this.sugars) s.sprite.destroy();
    for (const o of this.surgeOrbs) o.sprite.destroy();
    for (const sp of this.sparkles) sp.sprite.destroy();
    for (const fl of this.floatLabels) fl.text.destroy();

    this.microbes = [];
    this.immuneCells = [];
    this.pathogens = [];
    this.fibers = [];
    this.sugars = [];
    this.surgeOrbs = [];
    this.sparkles = [];
    this.floatLabels = [];
  }

  private createCoralPads(): void {
    CORAL_PADS.forEach((pad, idx) => {
      const aura = this.add
        .circle(pad.x, pad.y, 64, 0x4de4d0, 0.08)
        .setDepth(5);

      const padRing = this.add
        .circle(pad.x, pad.y, 46, 0x241531, 0.32)
        .setStrokeStyle(3, 0xffd1b3, 0.7)
        .setDepth(6);

      const plusText = this.add
        .text(pad.x, pad.y, '+', {
          fontFamily: '"Lilita One", sans-serif',
          fontSize: '30px',
          color: '#fff6ec',
        })
        .setOrigin(0.5)
        .setDepth(7);

      const levelText = this.add
        .text(pad.x, pad.y + 46, '', {
          fontFamily: '"Lilita One", sans-serif',
          fontSize: '15px',
          color: '#ffd166',
          stroke: '#241531',
          strokeThickness: 4,
        })
        .setOrigin(0.5)
        .setDepth(12);

      const hitZone = this.add
        .zone(pad.x, pad.y, 96, 96)
        .setInteractive({ useHandCursor: true })
        .setDepth(14);

      hitZone.on('pointerdown', (
        _pointer: Phaser.Input.Pointer,
        _lx: number,
        _ly: number,
        event: Phaser.Types.Input.EventData
      ) => {
        if (this.screen !== 'playing' || this.paused) return;
        event.stopPropagation();
        sound.unlockAndStartBgm();
        sound.playSfx('ui_click', { volume: 0.65 });
        gameBus.emit('padSelected', { ...this.hubStates[idx] }, Math.floor(this.scfa));
      });

      this.hubStates.push({
        padIndex: idx,
        kind: null,
        level: 0,
        x: pad.x,
        y: pad.y,
      });

      this.hubVisuals.push({
        padIndex: idx,
        padRing,
        plusText,
        sprite: null,
        levelText,
        aura,
        hitZone,
      });
    });
  }

  private initializeRunState(targetScreen: ScreenState): void {
    this.clearDynamicEntities();
    this.screen = targetScreen;
    this.paused = false;
    this.speedMultiplier = 1;
    this.selectedFiber = 'greens';

    this.day = 1;
    this.dayElapsed = 0;
    this.scfa = 45;
    this.totalScfa = 45;
    this.energy = 72;
    this.fiberSupply = 68;
    this.sugarLoad = 8;
    this.pathogensCleared = 0;
    this.outcomeReason = '';
    this.mucusSurgeTimer = 0;
    this.sugarCrashTimer = 0;
    this.junkShiftTimer = 0;
    this.junkShiftTriggeredForDay = 0;
    this.sugarSpawnTimer = 2.8;
    this.pathogenSpawnTimer = 4.5;
    this.famineDecayTimer = 0;

    this.trenchSegments = new Array(TRENCH_SEGMENTS).fill(88);

    // Reset pads
    for (let i = 0; i < this.hubStates.length; i++) {
      this.hubStates[i].kind = null;
      this.hubStates[i].level = 0;
      const vis = this.hubVisuals[i];
      if (vis.sprite) {
        vis.sprite.destroy();
        vis.sprite = null;
      }
      vis.plusText.setVisible(true);
      vis.levelText.setText('');
      vis.padRing.setStrokeStyle(3, 0xffd1b3, 0.7);
      vis.aura.setFillStyle(0x4de4d0, 0.08);
    }

    // Place 2 starter hubs so the city is immediately bustling!
    this.applyHubBuild(0, 'bifido', true);
    this.applyHubBuild(2, 'lacto', true);

    // Baseline 2 Immune Patrol cells
    this.syncImmuneCells();

    // Seed a couple of welcome fiber motes
    this.spawnFiberToken('greens', 520, 355);
    this.spawnFiberToken('roots', 760, 385);

    this.drawLumenCurrents();
    this.drawMucusTrench();
    this.emitHudSnapshot();
  }

  private bindBusEvents(): void {
    gameBus.on('requestStart', this.handleStart, this);
    gameBus.on('requestRestart', this.handleRestart, this);
    gameBus.on('requestSelectFiber', this.handleSelectFiber, this);
    gameBus.on('requestQuickDrop', this.handleQuickDrop, this);
    gameBus.on('requestMucusSurge', this.handleMucusSurge, this);
    gameBus.on('requestBuildHub', this.handleBuildHub, this);
    gameBus.on('requestUpgradeHub', this.handleUpgradeHub, this);
    gameBus.on('requestTogglePause', this.handleTogglePause, this);
    gameBus.on('requestToggleSpeed', this.handleToggleSpeed, this);
    gameBus.on('requestToggleMute', this.handleToggleMute, this);
  }

  private unbindBusEvents(): void {
    gameBus.off('requestStart', this.handleStart, this);
    gameBus.off('requestRestart', this.handleRestart, this);
    gameBus.off('requestSelectFiber', this.handleSelectFiber, this);
    gameBus.off('requestQuickDrop', this.handleQuickDrop, this);
    gameBus.off('requestMucusSurge', this.handleMucusSurge, this);
    gameBus.off('requestBuildHub', this.handleBuildHub, this);
    gameBus.off('requestUpgradeHub', this.handleUpgradeHub, this);
    gameBus.off('requestTogglePause', this.handleTogglePause, this);
    gameBus.off('requestToggleSpeed', this.handleToggleSpeed, this);
    gameBus.off('requestToggleMute', this.handleToggleMute, this);
  }

  public startGame(): void {
    this.handleStart();
  }

  public restartGame(): void {
    this.handleRestart();
  }

  public setPaused(val: boolean): void {
    this.paused = val;
    this.emitHudSnapshot();
  }

  private handleStart(): void {
    sound.unlockAndStartBgm();
    sound.playSfx('hub_build', { volume: 0.7 });
    this.initializeRunState('playing');
  }

  private handleRestart(): void {
    sound.unlockAndStartBgm();
    sound.playSfx('ui_click', { volume: 0.7 });
    gameBus.emit('closePadModal');
    this.initializeRunState('playing');
  }

  private handleSelectFiber(kind: FiberKind): void {
    this.selectedFiber = kind;
    sound.playSfx('ui_click', { volume: 0.55 });
    this.emitHudSnapshot();
  }

  private handleQuickDrop(kind: FiberKind): void {
    this.selectedFiber = kind;
    if (this.screen !== 'playing' || this.paused) return;
    // Drop near a matching hub if one exists, otherwise near lagoon center
    const matchingHub = this.hubStates.find((h) => h.kind === FIBER_CONFIG[kind].preferredBy);
    const baseX = matchingHub ? matchingHub.x : LAGOON_CX;
    const baseY = matchingHub ? matchingHub.y : LAGOON_CY;
    const angle = Math.random() * Math.PI * 2;
    const dist = 55 + Math.random() * 45;
    this.deployFiber(kind, baseX + Math.cos(angle) * dist, baseY + Math.sin(angle) * dist);
  }

  private handleMucusSurge(): void {
    this.triggerMucusSurge();
  }

  private handleBuildHub(padIndex: number, kind: MicrobeKind): void {
    this.buildOrUpgradeHub(padIndex, kind);
  }

  private handleUpgradeHub(padIndex: number): void {
    this.buildOrUpgradeHub(padIndex);
  }

  private handleTogglePause(): void {
    if (this.screen !== 'playing') return;
    this.paused = !this.paused;
    sound.playSfx('ui_click', { volume: 0.55 });
    this.emitHudSnapshot();
  }

  private handleToggleSpeed(): void {
    if (this.screen !== 'playing') return;
    this.speedMultiplier = this.speedMultiplier === 1 ? 2 : 1;
    sound.playSfx('ui_click', { volume: 0.55 });
    this.emitHudSnapshot();
  }

  private handleToggleMute(): void {
    sound.toggleMute();
    this.emitHudSnapshot();
  }

  private updateCameraLayout(viewW: number, viewH: number): void {
    const cam = this.cameras.main;
    if (!cam) return;
    cam.setViewport(0, 0, viewW, viewH);
    const zoomX = viewW / WORLD_W;
    const zoomY = viewH / WORLD_H;
    // Slight breathing room so the full coral-reef trench is never clipped
    const zoom = Math.max(0.32, Math.min(zoomX, zoomY) * 1.02);
    cam.setZoom(zoom);
    cam.centerOn(LAGOON_CX, LAGOON_CY);
  }

  // ===== PLAYER ACTIONS =====

  private handleLagoonTap(wx: number, wy: number): void {
    // 1. Check if player tapped a pathogen to zap it
    for (let i = this.pathogens.length - 1; i >= 0; i--) {
      const p = this.pathogens[i];
      if (Phaser.Math.Distance.Between(wx, wy, p.x, p.y) < 42) {
        this.damagePathogen(p, 24);
        sound.playSfx('zap_pop', { volume: 0.75 });
        this.spawnSparkleBurst(p.x, p.y, 0x63f7e2, 7);
        return;
      }
    }

    // 2. Check if player tapped an ultra-processed sugar cube to clear it!
    for (let i = this.sugars.length - 1; i >= 0; i--) {
      const s = this.sugars[i];
      if (Phaser.Math.Distance.Between(wx, wy, s.x, s.y) < 42) {
        this.spawnSparkleBurst(s.x, s.y, 0xff8fab, 9);
        this.spawnFloatingLabel(s.x, s.y - 10, 'Sugar Cleared! +3 SCFA', '#7ef9e8');
        s.sprite.destroy();
        this.sugars.splice(i, 1);
        this.scfa += 3;
        this.totalScfa += 3;
        this.sugarLoad = Math.max(0, this.sugarLoad - 5);
        sound.playSfx('zap_pop', { volume: 0.7 });
        this.emitHudSnapshot();
        return;
      }
    }

    // 3. Deploy currently selected fiber if inside the lagoon ellipse
    const nx = (wx - LAGOON_CX) / (TRENCH_RX - 25);
    const ny = (wy - LAGOON_CY) / (TRENCH_RY - 25);
    if (nx * nx + ny * ny <= 1.05) {
      this.deployFiber(this.selectedFiber, wx, wy);
    }
  }

  public deployFiber(kind: FiberKind = this.selectedFiber, x?: number, y?: number): boolean {
    if (this.screen !== 'playing') return false;
    const cfg = FIBER_CONFIG[kind];
    if (this.energy < cfg.cost) {
      this.spawnFloatingLabel(x ?? LAGOON_CX, y ?? LAGOON_CY, 'Low Energy!', '#ff8fab');
      return false;
    }

    const tx = Phaser.Math.Clamp(x ?? LAGOON_CX + (Math.random() - 0.5) * 260, LAGOON_CX - 390, LAGOON_CX + 390);
    const ty = Phaser.Math.Clamp(y ?? LAGOON_CY + (Math.random() - 0.5) * 160, LAGOON_CY - 190, LAGOON_CY + 190);

    this.energy = Math.max(0, this.energy - cfg.cost);
    this.fiberSupply = Math.min(100, this.fiberSupply + cfg.fiberValue * 0.55);
    this.sugarLoad = Math.max(0, this.sugarLoad - cfg.sugarBuffer * 0.65);

    this.spawnFiberToken(kind, tx, ty);
    this.spawnSparkleBurst(tx, ty, cfg.color, 6);
    sound.playSfx('fiber_drop', { volume: 0.78 });
    this.emitHudSnapshot();
    return true;
  }

  public triggerMucusSurge(): boolean {
    if (this.screen !== 'playing') return false;
    if (this.scfa < MUCUS_SURGE_COST) {
      this.spawnFloatingLabel(LAGOON_CX, LAGOON_CY - 40, 'Need 30 SCFA!', '#ffd166');
      return false;
    }

    this.scfa -= MUCUS_SURGE_COST;
    this.mucusSurgeTimer = MUCUS_SURGE_DURATION;
    this.sugarLoad = Math.max(0, this.sugarLoad - 14);
    sound.playSfx('mucus_surge', { volume: 0.9 });

    // Flood trench line with glowing protective coating orbs
    for (let i = 0; i < 20; i++) {
      const angle = (i / 20) * Math.PI * 2;
      const ox = LAGOON_CX + Math.cos(angle) * TRENCH_RX;
      const oy = LAGOON_CY + Math.sin(angle) * TRENCH_RY;
      const orb = this.add.circle(ox, oy, 11, 0x7ef9e8, 0.92).setDepth(13);
      this.surgeOrbs.push({
        angle,
        speed: 1.45,
        sprite: orb,
        life: MUCUS_SURGE_DURATION,
      });
    }

    // Immediate barrier boost & pathogen knockback
    for (let i = 0; i < this.trenchSegments.length; i++) {
      this.trenchSegments[i] = Math.min(100, this.trenchSegments[i] + 22);
    }
    for (let i = this.pathogens.length - 1; i >= 0; i--) {
      const p = this.pathogens[i];
      const ang = Math.atan2(p.y - LAGOON_CY, p.x - LAGOON_CX);
      p.x += Math.cos(ang) * 55;
      p.y += Math.sin(ang) * 40;
      this.damagePathogen(p, 18);
    }

    this.spawnFloatingLabel(LAGOON_CX, LAGOON_CY - 70, 'MUCUS SURGE!', '#63f7e2');
    this.emitHudSnapshot();
    return true;
  }

  public buildOrUpgradeHub(padIndex: number, kind?: MicrobeKind): boolean {
    if (this.screen !== 'playing') return false;
    const hub = this.hubStates[padIndex];
    if (!hub) return false;

    if (!hub.kind) {
      if (!kind) return false;
      const cost = HUB_CONFIG[kind].buildCost;
      if (this.scfa < cost) return false;
      this.scfa -= cost;
      this.applyHubBuild(padIndex, kind, false);
      gameBus.emit('closePadModal');
      this.emitHudSnapshot();
      return true;
    }

    if (hub.level >= 3) return false;
    const upCost = HUB_CONFIG[hub.kind].upgradeCosts[hub.level - 1];
    if (this.scfa < upCost) return false;
    this.scfa -= upCost;
    hub.level += 1;
    const vis = this.hubVisuals[padIndex];
    vis.levelText.setText('★'.repeat(hub.level));
    if (vis.sprite) {
      const targetScale = 0.40 + (hub.level - 1) * 0.05;
      this.tweens.add({
        targets: vis.sprite,
        scaleX: targetScale * 1.15,
        scaleY: targetScale * 1.15,
        duration: 140,
        yoyo: true,
        onComplete: () => vis.sprite?.setScale(targetScale),
      });
    }
    this.spawnMicrobesForHub(padIndex, 2);
    this.syncImmuneCells();
    this.spawnSparkleBurst(hub.x, hub.y, HUB_CONFIG[hub.kind].accentColor, 14);
    this.spawnFloatingLabel(hub.x, hub.y - 45, `Upgraded Lv.${hub.level}!`, '#ffd166');
    sound.playSfx('hub_build', { volume: 0.85 });
    gameBus.emit('closePadModal');
    this.emitHudSnapshot();
    return true;
  }

  private applyHubBuild(padIndex: number, kind: MicrobeKind, isStarter: boolean): void {
    const hub = this.hubStates[padIndex];
    const vis = this.hubVisuals[padIndex];
    const cfg = HUB_CONFIG[kind];

    hub.kind = kind;
    hub.level = 1;

    vis.plusText.setVisible(false);
    vis.padRing.setStrokeStyle(4, cfg.accentColor, 0.95);
    vis.aura.setFillStyle(cfg.accentColor, 0.16);
    vis.levelText.setText('★');

    if (vis.sprite) vis.sprite.destroy();
    const sprite = this.add.image(hub.x, hub.y, 'hub_coral').setDepth(8).setScale(0.40);
    vis.sprite = sprite;

    if (!isStarter) {
      sprite.setScale(0.15);
      this.tweens.add({
        targets: sprite,
        scaleX: 0.40,
        scaleY: 0.40,
        duration: 280,
        ease: 'Back.easeOut',
      });
      this.spawnSparkleBurst(hub.x, hub.y, cfg.accentColor, 14);
      this.spawnFloatingLabel(hub.x, hub.y - 45, `${cfg.name} Built!`, '#fff6ec');
      sound.playSfx('hub_build', { volume: 0.85 });
    }

    this.spawnMicrobesForHub(padIndex, 4);
    this.syncImmuneCells();
  }

  private spawnMicrobesForHub(padIndex: number, count: number): void {
    const hub = this.hubStates[padIndex];
    if (!hub.kind) return;
    const cfg = HUB_CONFIG[hub.kind];
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const dist = 34 + Math.random() * 44;
      const mx = hub.x + Math.cos(ang) * dist;
      const my = hub.y + Math.sin(ang) * dist;
      const sprite = this.add.image(mx, my, cfg.spriteKey).setDepth(11);
      // Uniform height-based scale so pill-shaped Lacto (128x256) matches Bifido/Akker (256x256)
      const baseScale = 44 / sprite.height;
      sprite.setScale(baseScale);

      this.microbes.push({
        id: this.nextEntityId++,
        kind: hub.kind,
        hubIndex: padIndex,
        sprite,
        x: mx,
        y: my,
        vx: (Math.random() - 0.5) * 35,
        vy: (Math.random() - 0.5) * 35,
        baseScale,
        phase: Math.random() * Math.PI * 2,
        celebrateTimer: 0,
        eatCooldown: 0,
        targetFiberId: null,
      });
    }
  }

  private syncImmuneCells(): void {
    let desired = 2;
    for (const h of this.hubStates) {
      if (h.kind === 'akker') {
        desired += HUB_CONFIG.akker.immuneBonus + (h.level - 1);
      }
    }
    while (this.immuneCells.length < desired) {
      const angle = (this.immuneCells.length / Math.max(1, desired)) * Math.PI * 2;
      const ix = LAGOON_CX + Math.cos(angle) * (TRENCH_RX - 52);
      const iy = LAGOON_CY + Math.sin(angle) * (TRENCH_RY - 44);
      const sprite = this.add.image(ix, iy, 'immune_cell').setDepth(12);
      sprite.setScale(48 / sprite.height);
      this.immuneCells.push({
        id: this.nextEntityId++,
        sprite,
        x: ix,
        y: iy,
        angle,
        orbitSpeed: 0.42 + (this.immuneCells.length % 2 === 0 ? 0.08 : -0.06),
        attackCooldown: 0,
      });
    }
  }

  private spawnFiberToken(kind: FiberKind, x: number, y: number): void {
    const cfg = FIBER_CONFIG[kind];
    const sprite = this.add.image(x, y, 'diet_items', cfg.frame).setDepth(9);
    const targetScale = 88 / sprite.height;
    sprite.setScale(targetScale * 0.25);
    this.tweens.add({
      targets: sprite,
      scaleX: targetScale,
      scaleY: targetScale,
      duration: 220,
      ease: 'Back.easeOut',
    });

    this.fibers.push({
      id: this.nextEntityId++,
      kind,
      sprite,
      x,
      y,
      bitesLeft: 3,
      age: 0,
    });
  }

  private spawnSugarCube(): void {
    const fromLeft = Math.random() < 0.5;
    const x = fromLeft ? LAGOON_CX - TRENCH_RX + 35 : LAGOON_CX + TRENCH_RX - 35;
    const y = LAGOON_CY + (Math.random() - 0.5) * 320;
    const sprite = this.add.image(x, y, 'diet_items', 3).setDepth(10);
    sprite.setScale(92 / sprite.height);

    this.sugars.push({
      id: this.nextEntityId++,
      sprite,
      x,
      y,
      vx: (fromLeft ? 1 : -1) * (34 + Math.random() * 20),
      vy: (Math.random() - 0.5) * 18,
      age: 0,
      maxAge: 9.5,
    });
  }

  private spawnPathogen(): void {
    const segIdx = Math.floor(Math.random() * TRENCH_SEGMENTS);
    const segAngle = ((segIdx + 0.5) / TRENCH_SEGMENTS) * Math.PI * 2;
    const startRx = TRENCH_RX + 75;
    const startRy = TRENCH_RY + 58;
    const x = LAGOON_CX + Math.cos(segAngle) * startRx;
    const y = LAGOON_CY + Math.sin(segAngle) * startRy;

    const sprite = this.add.image(x, y, 'pathogen').setDepth(12);
    sprite.setScale(48 / sprite.height);

    const hp = 26 + this.day * 4;
    this.pathogens.push({
      id: this.nextEntityId++,
      sprite,
      x,
      y,
      hp,
      maxHp: hp,
      targetSegment: segIdx,
      speed: 26 + this.day * 2.5 + (this.sugarCrashTimer > 0 ? 12 : 0),
      attackTimer: 0,
      flashTimer: 0,
    });
  }

  private damagePathogen(p: PathogenEntity, amount: number): void {
    p.hp -= amount;
    p.flashTimer = 0.14;
    p.sprite.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    if (p.hp <= 0) {
      const idx = this.pathogens.indexOf(p);
      if (idx !== -1) this.pathogens.splice(idx, 1);
      this.spawnSparkleBurst(p.x, p.y, 0xff6b8b, 10);
      this.spawnFloatingLabel(p.x, p.y - 12, '+4 SCFA', '#ffd166');
      p.sprite.destroy();
      this.pathogensCleared += 1;
      this.scfa += 4;
      this.totalScfa += 4;
    }
  }

  // ===== MAIN UPDATE & DETERMINISTIC SIM =====

  public update(_time: number, delta: number): void {
    const rawDt = Math.min(delta / 1000, 0.05);
    if (this.screen === 'title') {
      this.stepAmbientTitle(rawDt);
      return;
    }
    if (this.screen !== 'playing' || this.paused) {
      this.updateVisualParticles(rawDt);
      return;
    }

    const scaledDt = rawDt * this.speedMultiplier;
    this.stepSimulation(scaledDt);
  }

  public sim(seconds: number): void {
    const step = 1 / 60;
    let remaining = Math.max(0, seconds);
    while (remaining > 0.0001) {
      const dt = Math.min(step, remaining);
      if (this.screen === 'playing' && !this.paused) {
        this.stepSimulation(dt);
      } else {
        this.stepAmbientTitle(dt);
      }
      remaining -= dt;
    }
    this.emitHudSnapshot();
  }

  private stepAmbientTitle(dt: number): void {
    this.simTime += dt;
    this.updateMicrobes(dt, true);
    this.updateImmuneCells(dt);
    this.updateVisualParticles(dt);
    this.drawLumenCurrents();
    this.drawMucusTrench();
  }

  private stepSimulation(dt: number): void {
    this.simTime += dt;

    // 1. Day progression
    this.dayElapsed += dt;
    if (this.dayElapsed >= DAY_DURATION_SEC) {
      this.dayElapsed -= DAY_DURATION_SEC;
      if (this.day >= MAX_DAYS) {
        this.finishRun('victory', 'Your diverse gut metropolis thrived through all 7 days with a fortified mucus barrier!');
        return;
      }
      this.day += 1;
      this.energy = Math.min(this.maxEnergy, this.energy + 22);
      this.spawnFloatingLabel(LAGOON_CX, LAGOON_CY - 90, `DAY ${this.day} BEGINS!`, '#ffd166');
      sound.playSfx('hub_build', { volume: 0.7 });
      this.persistRecordIfHigher();
    }

    // 2. Junk Food Shift scheduled on Days 2, 4, 6 mid-day
    if (
      (this.day === 2 || this.day === 4 || this.day === 6) &&
      this.dayElapsed > 10 &&
      this.junkShiftTriggeredForDay < this.day
    ) {
      this.junkShiftTriggeredForDay = this.day;
      this.junkShiftTimer = 9.5;
      sound.playSfx('pathogen_alert', { volume: 0.85 });
      this.spawnFloatingLabel(LAGOON_CX, LAGOON_CY - 65, 'JUNK FOOD SHIFT!', '#ff6b8b');
      // Immediate wave of sugar + pathogens
      for (let i = 0; i < 3; i++) this.spawnSugarCube();
      this.spawnPathogen();
      this.spawnPathogen();
    }

    // 3. Timers & passive resources
    if (this.mucusSurgeTimer > 0) this.mucusSurgeTimer = Math.max(0, this.mucusSurgeTimer - dt);
    if (this.sugarCrashTimer > 0) this.sugarCrashTimer = Math.max(0, this.sugarCrashTimer - dt);
    if (this.junkShiftTimer > 0) this.junkShiftTimer = Math.max(0, this.junkShiftTimer - dt);

    const diversity = this.getDiversityCount();
    const energyRegen = 6.2 + diversity * 1.1;
    this.energy = Math.min(this.maxEnergy, this.energy + energyRegen * dt);

    // Passive fiber consumption & hub outputs
    const activeHubs = this.hubStates.filter((h) => h.kind !== null);
    const fiberDrain = (1.6 + activeHubs.length * 0.42) * dt;
    this.fiberSupply = Math.max(0, this.fiberSupply - fiberDrain);

    const isSugarCrash = this.sugarCrashTimer > 0;
    const isFamine = this.fiberSupply < 15;

    // Hub passive SCFA, Mucus Repair, and Sugar Neutralization
    let mucusRepairTotal = this.mucusSurgeTimer > 0 ? 5.5 : 0;
    let scfaGainRate = 0;
    let sugarCalmRate = 1.6;

    for (const h of activeHubs) {
      if (!h.kind) continue;
      const cfg = HUB_CONFIG[h.kind];
      const levelMult = 1 + (h.level - 1) * 0.55;
      const stateMult = isSugarCrash ? 0.35 : isFamine ? 0.45 : 1.0;
      mucusRepairTotal += cfg.mucusPerSec * levelMult * stateMult;
      scfaGainRate += cfg.scfaPerSec * levelMult * stateMult;
      if (h.kind === 'lacto') sugarCalmRate += 1.3 * levelMult;
    }

    // Diversity bonus!
    if (diversity === 3 && !isSugarCrash && !isFamine) {
      scfaGainRate *= 1.3;
    }

    const scfaDelta = scfaGainRate * dt;
    this.scfa += scfaDelta;
    this.totalScfa += scfaDelta;
    this.sugarLoad = Math.max(0, this.sugarLoad - sugarCalmRate * dt);

    // Apply mucus repair to weakest trench segments
    if (mucusRepairTotal > 0) {
      for (let i = 0; i < this.trenchSegments.length; i++) {
        this.trenchSegments[i] = Math.min(100, this.trenchSegments[i] + (mucusRepairTotal / TRENCH_SEGMENTS) * dt * 2.2);
      }
    }

    // Trigger Sugar Crash if Sugar Load >= 75%
    if (this.sugarLoad >= 75 && this.sugarCrashTimer <= 0) {
      this.sugarCrashTimer = 8.0;
      sound.playSfx('sugar_crash', { volume: 0.85 });
      this.spawnFloatingLabel(LAGOON_CX, LAGOON_CY - 65, 'SUGAR CRASH!', '#ff4d6d');
      this.spawnPathogen();
      this.spawnPathogen();
    }

    // Famine microbe population decay
    if (isFamine) {
      this.famineDecayTimer += dt;
      if (this.famineDecayTimer >= 3.2 && this.microbes.length > 0) {
        this.famineDecayTimer = 0;
        const lost = this.microbes.pop();
        if (lost) {
          this.spawnSparkleBurst(lost.x, lost.y, 0xbc6c25, 6);
          lost.sprite.destroy();
        }
      }
    } else {
      this.famineDecayTimer = 0;
      // Regrow missing microbes slowly if well-fed & not in Sugar Crash
      if (!isSugarCrash && this.fiberSupply > 35) {
        for (const h of activeHubs) {
          const cap = 4 + (h.level - 1) * 2;
          const current = this.microbes.filter((m) => m.hubIndex === h.padIndex).length;
          if (current < cap && Math.random() < dt * 0.25) {
            this.spawnMicrobesForHub(h.padIndex, 1);
          }
        }
      }
    }

    // 4. Spawn incoming ultra-processed sugar & pathogens
    const sugarInterval = this.junkShiftTimer > 0 ? 1.55 : Math.max(2.4, 5.2 - this.day * 0.35);
    this.sugarSpawnTimer -= dt;
    if (this.sugarSpawnTimer <= 0) {
      this.sugarSpawnTimer = sugarInterval;
      this.spawnSugarCube();
    }

    const pathogenInterval =
      isSugarCrash || this.junkShiftTimer > 0
        ? Math.max(1.8, 3.6 - this.day * 0.22)
        : Math.max(3.2, 6.8 - this.day * 0.45);
    this.pathogenSpawnTimer -= dt;
    if (this.pathogenSpawnTimer <= 0) {
      this.pathogenSpawnTimer = pathogenInterval;
      this.spawnPathogen();
    }

    // 5. Update entities
    this.updateFibers(dt);
    this.updateSugars(dt);
    this.updateMicrobes(dt, false);
    this.updateImmuneCells(dt);
    this.updatePathogens(dt);
    this.updateSurgeOrbs(dt);
    this.updateVisualParticles(dt);

    // 6. Visual layers
    this.drawLumenCurrents();
    this.drawMucusTrench();
    this.updateAtmosphereHaze();

    // 7. Check Loss Conditions
    const avgMucus = this.getAverageMucus();
    if (avgMucus <= 0.5) {
      this.finishRun('gameover', 'The outer mucus barrier was breached by opportunistic pathogens!');
      return;
    }
    if (this.microbes.length === 0) {
      this.finishRun('gameover', 'Famine depleted all friendly gut colonies! Feed diverse plant fibers earlier.');
      return;
    }

    // 8. Throttled HUD sync (~12 Hz)
    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.08) {
      this.hudEmitAccum = 0;
      this.emitHudSnapshot();
    }
  }

  private updateFibers(dt: number): void {
    for (let i = this.fibers.length - 1; i >= 0; i--) {
      const f = this.fibers[i];
      f.age += dt;
      f.sprite.y = f.y + Math.sin(this.simTime * 3.2 + f.id) * 3;
      if (f.age > 24 || f.bitesLeft <= 0) {
        f.sprite.destroy();
        this.fibers.splice(i, 1);
      }
    }
  }

  private updateSugars(dt: number): void {
    for (let i = this.sugars.length - 1; i >= 0; i--) {
      const s = this.sugars[i];
      s.age += dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt + Math.sin(this.simTime * 3 + s.id) * 14 * dt;
      s.sprite.setPosition(s.x, s.y);
      s.sprite.rotation = Math.sin(this.simTime * 2.5 + s.id) * 0.14;

      if (s.age >= s.maxAge) {
        // Sugar dissolves into lagoon, raising Sugar Load!
        this.sugarLoad = Math.min(100, this.sugarLoad + 14);
        this.spawnSparkleBurst(s.x, s.y, 0xff4d6d, 6);
        this.spawnFloatingLabel(s.x, s.y - 10, '+Sugar Spike!', '#ff8fab');
        s.sprite.destroy();
        this.sugars.splice(i, 1);
      }
    }
  }

  private updateMicrobes(dt: number, ambientOnly: boolean): void {
    const isSugarCrash = this.sugarCrashTimer > 0;
    const isFamine = this.fiberSupply < 15;
    const speedMult = isSugarCrash ? 0.45 : isFamine ? 0.55 : 1.0;

    for (const m of this.microbes) {
      m.phase += dt * 4.2;
      m.eatCooldown = Math.max(0, m.eatCooldown - dt);
      const hub = this.hubStates[m.hubIndex];

      // Find nearest fiber token to feast on
      let targetFiber: FiberToken | null = null;
      if (!ambientOnly && m.eatCooldown <= 0 && this.fibers.length > 0) {
        let bestScore = Infinity;
        for (const f of this.fibers) {
          if (f.bitesLeft <= 0) continue;
          const d = Phaser.Math.Distance.Between(m.x, m.y, f.x, f.y);
          const prefBonus = FIBER_CONFIG[f.kind].preferredBy === m.kind ? 0.55 : 1.0;
          const score = d * prefBonus;
          if (score < bestScore && d < 320) {
            bestScore = score;
            targetFiber = f;
          }
        }
      }

      if (targetFiber) {
        const ang = Math.atan2(targetFiber.y - m.y, targetFiber.x - m.x);
        const speed = 115 * speedMult;
        m.vx = Phaser.Math.Linear(m.vx, Math.cos(ang) * speed, Math.min(1, dt * 6));
        m.vy = Phaser.Math.Linear(m.vy, Math.sin(ang) * speed, Math.min(1, dt * 6));

        if (Phaser.Math.Distance.Between(m.x, m.y, targetFiber.x, targetFiber.y) < 30 && targetFiber.bitesLeft > 0) {
          this.onMicrobeEatFiber(m, targetFiber);
        }
      } else if (hub) {
        // Cozy orbit around home coral hub
        const orbitAngle = m.phase * 0.45 + m.id;
        const desiredX = hub.x + Math.cos(orbitAngle) * 58;
        const desiredY = hub.y + Math.sin(orbitAngle) * 48;
        m.vx = Phaser.Math.Linear(m.vx, (desiredX - m.x) * 1.8 * speedMult, Math.min(1, dt * 4));
        m.vy = Phaser.Math.Linear(m.vy, (desiredY - m.y) * 1.8 * speedMult, Math.min(1, dt * 4));
      }

      m.x += m.vx * dt;
      m.y += m.vy * dt;

      // Celebration happy bounce squash-and-stretch!
      let bounceOffsetY = 0;
      let sx = m.baseScale;
      let sy = m.baseScale;
      if (m.celebrateTimer > 0) {
        m.celebrateTimer = Math.max(0, m.celebrateTimer - dt);
        const t = 1 - m.celebrateTimer / 0.65;
        const jump = Math.abs(Math.sin(t * Math.PI * 2));
        bounceOffsetY = -jump * 18;
        sx = m.baseScale * (1 + (1 - jump) * 0.18 - jump * 0.08);
        sy = m.baseScale * (1 + jump * 0.2 - (1 - jump) * 0.12);
      } else {
        const bob = Math.sin(m.phase) * 0.05;
        sx = m.baseScale * (1 + bob);
        sy = m.baseScale * (1 - bob);
      }

      m.sprite.setPosition(m.x, m.y + bounceOffsetY);
      m.sprite.setScale(sx, sy);
      m.sprite.rotation = Math.sin(m.phase * 0.7) * 0.08;
    }
  }

  private onMicrobeEatFiber(m: MicrobeEntity, fiber: FiberToken): void {
    const cfg = FIBER_CONFIG[fiber.kind];
    const isFavorite = cfg.preferredBy === m.kind;
    const scfaBonus = Math.round(cfg.scfaYield * (isFavorite ? 1.45 : 0.85));

    m.eatCooldown = 0.75;
    fiber.bitesLeft -= 1;
    this.scfa += scfaBonus;
    this.totalScfa += scfaBonus;
    this.fiberSupply = Math.min(100, this.fiberSupply + (isFavorite ? 9 : 5));
    this.sugarLoad = Math.max(0, this.sugarLoad - (isFavorite ? cfg.sugarBuffer * 0.5 : 2));

    // Bifido feast gives direct mucus coat boost!
    if (m.kind === 'bifido') {
      const weakestIdx = this.getWeakestSegmentIndex();
      this.trenchSegments[weakestIdx] = Math.min(100, this.trenchSegments[weakestIdx] + 6);
    }

    // Celebrate with happy bounce + colorful sparkle burst!
    m.celebrateTimer = 0.65;
    this.spawnSparkleBurst(m.x, m.y, cfg.color, isFavorite ? 12 : 7);
    if (isFavorite) {
      this.spawnSparkleBurst(m.x, m.y, 0xffd166, 6);
    }
    this.spawnFloatingLabel(
      m.x,
      m.y - 24,
      isFavorite ? `+${scfaBonus} SCFA!` : `+${scfaBonus} SCFA`,
      isFavorite ? '#7ef9e8' : '#ffd166'
    );
    sound.playSfx('microbe_bounce', { volume: 0.72 });
  }

  private updateImmuneCells(dt: number): void {
    for (const ic of this.immuneCells) {
      ic.attackCooldown = Math.max(0, ic.attackCooldown - dt);

      // Chase nearest pathogen if any is close
      let nearest: PathogenEntity | null = null;
      let bestDist = 260;
      for (const p of this.pathogens) {
        const d = Phaser.Math.Distance.Between(ic.x, ic.y, p.x, p.y);
        if (d < bestDist) {
          bestDist = d;
          nearest = p;
        }
      }

      if (nearest) {
        const ang = Math.atan2(nearest.y - ic.y, nearest.x - ic.x);
        ic.x += Math.cos(ang) * 140 * dt;
        ic.y += Math.sin(ang) * 140 * dt;
        if (bestDist < 34 && ic.attackCooldown <= 0) {
          ic.attackCooldown = 0.65;
          this.damagePathogen(nearest, 16);
          this.spawnSparkleBurst(nearest.x, nearest.y, 0x63f7e2, 6);
          sound.playSfx('zap_pop', { volume: 0.45 });
        }
      } else {
        ic.angle += ic.orbitSpeed * dt;
        const targetX = LAGOON_CX + Math.cos(ic.angle) * (TRENCH_RX - 52);
        const targetY = LAGOON_CY + Math.sin(ic.angle) * (TRENCH_RY - 44);
        ic.x = Phaser.Math.Linear(ic.x, targetX, Math.min(1, dt * 4));
        ic.y = Phaser.Math.Linear(ic.y, targetY, Math.min(1, dt * 4));
      }

      ic.sprite.setPosition(ic.x, ic.y + Math.sin(this.simTime * 4 + ic.id) * 2.5);
    }
  }

  private updatePathogens(dt: number): void {
    for (const p of this.pathogens) {
      if (p.flashTimer > 0) {
        p.flashTimer -= dt;
        if (p.flashTimer <= 0) {
          p.sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
        }
      }

      const segAngle = ((p.targetSegment + 0.5) / TRENCH_SEGMENTS) * Math.PI * 2;
      const targetX = LAGOON_CX + Math.cos(segAngle) * (TRENCH_RX + 6);
      const targetY = LAGOON_CY + Math.sin(segAngle) * (TRENCH_RY + 6);
      const dist = Phaser.Math.Distance.Between(p.x, p.y, targetX, targetY);

      if (dist > 14) {
        const ang = Math.atan2(targetY - p.y, targetX - p.x);
        p.x += Math.cos(ang) * p.speed * dt;
        p.y += Math.sin(ang) * p.speed * dt;
      } else {
        // Gnaw at the outer mucus barrier segment!
        p.attackTimer += dt;
        if (p.attackTimer >= 0.85) {
          p.attackTimer = 0;
          const dmg = this.mucusSurgeTimer > 0 ? 1.8 : 4.5 + this.day * 0.45;
          this.trenchSegments[p.targetSegment] = Math.max(0, this.trenchSegments[p.targetSegment] - dmg);
          this.spawnSparkleBurst(targetX, targetY, 0xff4d6d, 4);
        }
      }

      p.sprite.setPosition(p.x, p.y);
      p.sprite.rotation = Math.sin(this.simTime * 7 + p.id) * 0.16;
    }
  }

  private updateSurgeOrbs(dt: number): void {
    for (let i = this.surgeOrbs.length - 1; i >= 0; i--) {
      const o = this.surgeOrbs[i];
      o.life -= dt;
      o.angle += o.speed * dt;
      const ox = LAGOON_CX + Math.cos(o.angle) * TRENCH_RX;
      const oy = LAGOON_CY + Math.sin(o.angle) * TRENCH_RY;
      o.sprite.setPosition(ox, oy);
      o.sprite.setAlpha(Math.min(0.95, o.life / 1.0));
      if (o.life <= 0) {
        o.sprite.destroy();
        this.surgeOrbs.splice(i, 1);
      }
    }
  }

  private updateVisualParticles(dt: number): void {
    for (let i = this.sparkles.length - 1; i >= 0; i--) {
      const sp = this.sparkles[i];
      sp.life -= dt;
      sp.sprite.x += sp.vx * dt;
      sp.sprite.y += sp.vy * dt;
      sp.vx *= 0.94;
      sp.vy *= 0.94;
      const ratio = Math.max(0, sp.life / sp.maxLife);
      sp.sprite.setAlpha(ratio);
      sp.sprite.setScale(sp.startScale * (0.4 + ratio * 0.8));
      if (sp.life <= 0) {
        sp.sprite.destroy();
        this.sparkles.splice(i, 1);
      }
    }

    for (let i = this.floatLabels.length - 1; i >= 0; i--) {
      const fl = this.floatLabels[i];
      fl.life -= dt;
      fl.text.y += fl.vy * dt;
      fl.text.setAlpha(Math.max(0, fl.life / fl.maxLife));
      if (fl.life <= 0) {
        fl.text.destroy();
        this.floatLabels.splice(i, 1);
      }
    }
  }

  // ===== GRAPHICS & VFX =====

  private drawLumenCurrents(): void {
    const g = this.currentGraphics;
    g.clear();
    g.lineStyle(5, 0xa8fff4, 0.18);

    for (let lane = -1; lane <= 1; lane++) {
      const baseY = LAGOON_CY + lane * 115;
      g.beginPath();
      for (let step = 0; step <= 24; step++) {
        const px = LAGOON_CX - 420 + step * 35;
        const py = baseY + Math.sin(step * 0.45 - this.simTime * 1.9 + lane * 1.4) * 16;
        if (step === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.strokePath();
    }
  }

  private drawMucusTrench(): void {
    const g = this.trenchGraphics;
    g.clear();

    const segArc = (Math.PI * 2) / TRENCH_SEGMENTS;
    const isSurging = this.mucusSurgeTimer > 0;

    for (let i = 0; i < TRENCH_SEGMENTS; i++) {
      const hp = this.trenchSegments[i];
      const startA = i * segArc + 0.04;
      const endA = (i + 1) * segArc - 0.04;
      const color = isSurging
        ? 0x7ef9e8
        : hp > 62
          ? 0x4de4d0
          : hp > 30
            ? 0xffd166
            : 0xff4d6d;
      const thickness = isSurging ? 18 : 7 + (hp / 100) * 10;
      const alpha = isSurging ? 0.92 : 0.32 + (hp / 100) * 0.58;

      // Soft outer glow stroke
      g.lineStyle(thickness + 8, color, alpha * 0.28);
      this.strokeEllipseArc(g, LAGOON_CX, LAGOON_CY, TRENCH_RX, TRENCH_RY, startA, endA);

      // Crisp inner mucus coat
      g.lineStyle(thickness, color, alpha);
      this.strokeEllipseArc(g, LAGOON_CX, LAGOON_CY, TRENCH_RX, TRENCH_RY, startA, endA);
    }
  }

  private strokeEllipseArc(
    g: Phaser.GameObjects.Graphics,
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    startA: number,
    endA: number
  ): void {
    const steps = 14;
    g.beginPath();
    for (let s = 0; s <= steps; s++) {
      const a = startA + ((endA - startA) * s) / steps;
      const x = cx + Math.cos(a) * rx;
      const y = cy + Math.sin(a) * ry;
      if (s === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.strokePath();
  }

  private updateAtmosphereHaze(): void {
    if (this.sugarCrashTimer > 0) {
      this.hazeOverlay.setFillStyle(0x9d174d, 0.14 + Math.sin(this.simTime * 5) * 0.04);
    } else if (this.fiberSupply < 15) {
      this.hazeOverlay.setFillStyle(0x9a3412, 0.12 + Math.sin(this.simTime * 4) * 0.04);
    } else if (this.mucusSurgeTimer > 0) {
      this.hazeOverlay.setFillStyle(0x2ec4b6, 0.08);
    } else {
      this.hazeOverlay.setFillStyle(0x000000, 0);
    }
  }

  private spawnSparkleBurst(x: number, y: number, color: number, count: number): void {
    // Cap active sparkles for smooth mobile performance
    if (this.sparkles.length > 90) return;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = 45 + Math.random() * 95;
      const sp = this.add.image(x, y, 'sparkle_dot').setDepth(20).setTint(color);
      const startScale = 0.45 + Math.random() * 0.45;
      sp.setScale(startScale);
      this.sparkles.push({
        sprite: sp,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7,
        startScale,
      });
    }
  }

  private spawnFloatingLabel(x: number, y: number, label: string, color: string): void {
    if (this.floatLabels.length > 18) return;
    const text = this.add
      .text(x, y, label, {
        fontFamily: '"Lilita One", sans-serif',
        fontSize: '18px',
        color,
        stroke: '#241531',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(24);
    this.floatLabels.push({
      text,
      vy: -36,
      life: 1.05,
      maxLife: 1.05,
    });
  }

  // ===== HELPERS & STATE SNAPSHOT =====

  private getAverageMucus(): number {
    if (this.trenchSegments.length === 0) return 100;
    const sum = this.trenchSegments.reduce((acc, v) => acc + v, 0);
    return sum / this.trenchSegments.length;
  }

  private getWeakestSegmentIndex(): number {
    let idx = 0;
    for (let i = 1; i < this.trenchSegments.length; i++) {
      if (this.trenchSegments[i] < this.trenchSegments[idx]) idx = i;
    }
    return idx;
  }

  private getSpeciesPresent(): Record<MicrobeKind, boolean> {
    const present: Record<MicrobeKind, boolean> = { bifido: false, lacto: false, akker: false };
    for (const m of this.microbes) present[m.kind] = true;
    return present;
  }

  private getDiversityCount(): number {
    const sp = this.getSpeciesPresent();
    return (sp.bifido ? 1 : 0) + (sp.lacto ? 1 : 0) + (sp.akker ? 1 : 0);
  }

  private getActiveAlert(): AlertKind {
    if (this.mucusSurgeTimer > 0) return 'mucus_surge';
    if (this.sugarCrashTimer > 0) return 'sugar_crash';
    if (this.fiberSupply < 15) return 'famine';
    if (this.junkShiftTimer > 0) return 'junk_shift';
    return 'none';
  }

  private persistRecordIfHigher(): void {
    const total = Math.round(this.totalScfa);
    if (this.day > this.bestDay || total > this.bestScfa) {
      this.bestDay = Math.max(this.bestDay, this.day);
      this.bestScfa = Math.max(this.bestScfa, total);
      this.onRecordUpdated?.(this.bestDay, this.bestScfa);
    }
  }

  private finishRun(outcome: 'victory' | 'gameover', reason: string): void {
    this.screen = outcome;
    this.outcomeReason = reason;
    this.persistRecordIfHigher();
    gameBus.emit('closePadModal');
    sound.playSfx(outcome === 'victory' ? 'mucus_surge' : 'sugar_crash', { volume: 0.85 });
    this.emitHudSnapshot();
  }

  public getSnapshot(): HudSnapshot {
    const speciesPresent = this.getSpeciesPresent();
    return {
      screen: this.screen,
      day: this.day,
      maxDays: MAX_DAYS,
      dayProgress: Phaser.Math.Clamp(this.dayElapsed / DAY_DURATION_SEC, 0, 1),
      scfa: Math.floor(this.scfa),
      totalScfa: Math.floor(this.totalScfa),
      energy: Math.floor(this.energy),
      maxEnergy: this.maxEnergy,
      mucusIntegrity: Math.round(this.getAverageMucus()),
      fiberSupply: Math.round(this.fiberSupply),
      sugarLoad: Math.round(this.sugarLoad),
      diversityCount: this.getDiversityCount(),
      speciesPresent,
      microbeCount: this.microbes.length,
      immuneCount: this.immuneCells.length,
      pathogenCount: this.pathogens.length,
      pathogensCleared: this.pathogensCleared,
      selectedFiber: this.selectedFiber,
      alert: this.getActiveAlert(),
      paused: this.paused,
      speedMultiplier: this.speedMultiplier,
      muted: sound.isMuted(),
      outcomeReason: this.outcomeReason,
      bestDay: this.bestDay,
      bestScfa: this.bestScfa,
    };
  }

  private emitHudSnapshot(): void {
    gameBus.emit('hudUpdate', this.getSnapshot());
  }
}
