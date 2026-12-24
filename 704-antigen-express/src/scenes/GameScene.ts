import Phaser from 'phaser';
import { GameAudio } from '../audio';
import {
  ANTIGEN_DEFS,
  HUBS,
  LYMPH_HUB,
  UPGRADE_CATALOG,
  VESSEL_SEGMENTS,
  WOUND_HUB,
  WORLD_H,
  WORLD_W,
  getUpgradeCost,
  getWaveConfig,
} from '../config';
import { constrainToNetwork, sampleFlowAt } from '../geometry';
import { DEFAULT_SAVE, DEFAULT_UPGRADES, bindAutoSave, loadProgress, saveProgress } from '../storage';
import type {
  AntigenShape,
  BranchId,
  GameStateSnapshot,
  SaveData,
  UpgradeId,
  VesselSegment,
} from '../types';
import { GameUI } from '../ui';

interface AntigenPickup {
  shape: AntigenShape;
  x: number;
  y: number;
  baseX: number;
  baseY: number;
  bobPhase: number;
  container: Phaser.GameObjects.Container;
  badgeGfx: Phaser.GameObjects.Graphics;
}

interface HelperTCellUnit {
  shape: AntigenShape;
  x: number;
  y: number;
  baseX: number;
  baseY: number;
  sprite: Phaser.GameObjects.Image;
  ringGfx: Phaser.GameObjects.Graphics;
  badgeGfx: Phaser.GameObjects.Graphics;
  label: Phaser.GameObjects.Text;
  cheerTimer: number;
}

interface SpectatorCell {
  x: number;
  y: number;
  baseY: number;
  sprite: Phaser.GameObjects.Image;
  phase: number;
  cheerTimer: number;
}

interface ViralDecoyUnit {
  segment: VesselSegment;
  t: number;
  dir: number;
  speed: number;
  lateralOffset: number;
  x: number;
  y: number;
  active: boolean;
  respawnTimer: number;
  sprite: Phaser.GameObjects.Image;
}

interface AntibodyUnit {
  segment: VesselSegment;
  t: number;
  dir: number;
  speed: number;
  x: number;
  y: number;
  sprite: Phaser.GameObjects.Image;
}

interface InflammationBlock {
  segment: VesselSegment;
  state: 'warning' | 'active';
  timer: number;
  duration: number;
}

interface FlowChevron {
  segment: VesselSegment;
  t: number;
  lateral: number;
}

interface FloatingBanner {
  text: Phaser.GameObjects.Text;
  vy: number;
  life: number;
  maxLife: number;
}

interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: number;
  radius: number;
  life: number;
  maxLife: number;
}

export class GameScene extends Phaser.Scene {
  private audio!: GameAudio;
  private ui!: GameUI;
  private saveData: SaveData = { ...DEFAULT_SAVE, upgrades: { ...DEFAULT_UPGRADES } };
  private unsubAutoSave: (() => void) | null = null;

  // Screen & run state
  private screen: GameStateSnapshot['screen'] = 'title';
  private wave = 1;
  private score = 0;
  private deliveries = 0;
  private deliveriesNeeded = 3;
  private timeLeft = 42;
  private maxTime = 42;
  private resets = 0;
  private waveClearedPending = false;
  private resetLockTimer = 0;
  private elapsed = 0;

  // Player state
  private playerX = WOUND_HUB.x;
  private playerY = WOUND_HUB.y;
  private playerVx = 0;
  private playerVy = 0;
  private playerAngle = 0;
  private carrying: AntigenShape | null = null;
  private dashEnergy = 1; // 0..1
  private dashActiveTimer = 0;
  private stunTimer = 0;
  private invulnTimer = 0;
  private mismatchCooldown = 0;
  private lastInSurge = false;

  // Dynamic world events
  private activeBlocks: InflammationBlock[] = [];
  private nextBlockTimer = 6.5;
  private surgeBranch: BranchId | null = null;
  private surgeTimer = 0;
  private nextSurgeTimer = 5.5;

  // Display objects
  private bgTile!: Phaser.GameObjects.TileSprite;
  private networkBaseGfx!: Phaser.GameObjects.Graphics;
  private networkDynGfx!: Phaser.GameObjects.Graphics;
  private woundSprite!: Phaser.GameObjects.Image;
  private lymphSprite!: Phaser.GameObjects.Image;
  private playerSprite!: Phaser.GameObjects.Image;
  private carriedBadgeGfx!: Phaser.GameObjects.Graphics;
  private fxGfx!: Phaser.GameObjects.Graphics;

  private pickups: AntigenPickup[] = [];
  private helperCells: HelperTCellUnit[] = [];
  private spectators: SpectatorCell[] = [];
  private decoys: ViralDecoyUnit[] = [];
  private antibodies: AntibodyUnit[] = [];
  private chevrons: FlowChevron[] = [];
  private floatingTexts: FloatingBanner[] = [];
  private sparks: SparkParticle[] = [];

  // Canvas HUD (scrollFactor 0)
  private hudContainer!: Phaser.GameObjects.Container;
  private hudPanelGfx!: Phaser.GameObjects.Graphics;
  private hudTimerText!: Phaser.GameObjects.Text;
  private hudWaveText!: Phaser.GameObjects.Text;
  private hudScoreText!: Phaser.GameObjects.Text;
  private hudIntelText!: Phaser.GameObjects.Text;
  private hudCarryLabel!: Phaser.GameObjects.Text;
  private hudCarrySub!: Phaser.GameObjects.Text;
  private hudEventText!: Phaser.GameObjects.Text;
  private hudDashLabel!: Phaser.GameObjects.Text;
  private hudBtnLab!: Phaser.GameObjects.Container;
  private hudBtnPause!: Phaser.GameObjects.Container;
  private hudBtnMute!: Phaser.GameObjects.Container;
  private hudMuteLabel!: Phaser.GameObjects.Text;
  private minimapGfx!: Phaser.GameObjects.Graphics;
  private navArrowGfx!: Phaser.GameObjects.Graphics;

  // Input keys
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private keyW!: Phaser.Input.Keyboard.Key;
  private keyA!: Phaser.Input.Keyboard.Key;
  private keyS!: Phaser.Input.Keyboard.Key;
  private keyD!: Phaser.Input.Keyboard.Key;
  private keySpace!: Phaser.Input.Keyboard.Key;
  private keyShift!: Phaser.Input.Keyboard.Key;
  private keyP!: Phaser.Input.Keyboard.Key;
  private keyEsc!: Phaser.Input.Keyboard.Key;
  private keyM!: Phaser.Input.Keyboard.Key;
  private keyU!: Phaser.Input.Keyboard.Key;
  private prevGamepadDash = false;

  // Layout bounds
  private viewW = 1280;
  private viewH = 720;

  constructor() {
    super('GameScene');
  }

  public preload(): void {
    this.load.image('tissue_bg', 'assets/backgrounds/tissue_bg.png');
    this.load.image('dendritic_cell', 'assets/sprites/dendritic_cell.png');
    this.load.image('viral_decoy', 'assets/sprites/viral_decoy.png');
    this.load.image('antibody_patrol', 'assets/sprites/antibody_patrol.png');
    this.load.image('helper_tcell', 'assets/sprites/helper_tcell.png');
    this.load.image('wound_site', 'assets/sprites/wound_site.png');
    this.load.image('lymph_node', 'assets/sprites/lymph_node.png');
  }

  public create(): void {
    // Reset per-run flags cleanly
    this.screen = 'title';
    this.wave = 1;
    this.score = 0;
    this.deliveries = 0;
    this.resets = 0;
    this.carrying = null;
    this.waveClearedPending = false;
    this.resetLockTimer = 0;
    this.elapsed = 0;
    this.activeBlocks = [];
    this.surgeBranch = null;
    this.surgeTimer = 0;
    this.pickups = [];
    this.helperCells = [];
    this.spectators = [];
    this.decoys = [];
    this.antibodies = [];
    this.chevrons = [];
    this.floatingTexts = [];
    this.sparks = [];

    this.audio = new GameAudio();
    this.ui = new GameUI({
      onStart: () => this.startGame(),
      onBuyUpgrade: (id) => this.buyUpgrade(id),
      onContinueFromLab: () => this.continueFromLab(),
      onResume: () => this.resumeGame(),
      onOpenLabFromPause: () => this.openLab(false),
      onRestartWave: () => {
        this.audio.playSfx('click');
        this.startWave(this.wave);
        this.screen = 'playing';
        this.ui.showPlaying();
      },
      onToggleMute: () => this.toggleMute(),
    });

    // Hydrate saved progression asynchronously
    loadProgress().then((loaded) => {
      this.saveData = loaded;
      this.unsubAutoSave = bindAutoSave(() => this.saveData);
    });

    // World bounds & tiled dark-teal cellular background
    this.cameras.main.setBounds(0, 0, WORLD_W, WORLD_H);
    this.bgTile = this.add
      .tileSprite(WORLD_W * 0.5, WORLD_H * 0.5, WORLD_W, WORLD_H, 'tissue_bg')
      .setDepth(0)
      .setTint(0x88c4be);

    // Static emerald highway geometry
    this.networkBaseGfx = this.add.graphics().setDepth(2);
    this.drawStaticNetwork();

    // Dynamic flow chevrons, surges, and inflammation roadblocks
    this.networkDynGfx = this.add.graphics().setDepth(4);
    this.initFlowChevrons();

    // Wound Site & Lymph Node headquarters sprites
    this.woundSprite = this.add
      .image(WOUND_HUB.x, WOUND_HUB.y, 'wound_site')
      .setDisplaySize(230, 230)
      .setDepth(5)
      .setAlpha(0.92);

    this.lymphSprite = this.add
      .image(LYMPH_HUB.x, LYMPH_HUB.y, 'lymph_node')
      .setDisplaySize(270, 270)
      .setDepth(5)
      .setAlpha(0.9);

    // World labels for landmarks
    this.add
      .text(WOUND_HUB.x, WOUND_HUB.y - 148, 'WOUND SITE', {
        fontFamily: 'ChakraPetch',
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#ff9b85',
        stroke: '#04141a',
        strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setDepth(6);

    this.add
      .text(LYMPH_HUB.x, LYMPH_HUB.y - 188, 'LYMPH NODE HQ', {
        fontFamily: 'ChakraPetch',
        fontSize: '22px',
        fontStyle: 'bold',
        color: '#6effcb',
        stroke: '#04141a',
        strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setDepth(6);

    // Spectator immune cells around Lymph Node that light up and cheer on delivery
    this.createSpectators();

    // Player Dendritic Cell courier
    this.playerSprite = this.add
      .image(this.playerX, this.playerY, 'dendritic_cell')
      .setDisplaySize(76, 76)
      .setDepth(15);

    this.carriedBadgeGfx = this.add.graphics().setDepth(16);
    this.fxGfx = this.add.graphics().setDepth(18);

    // Build initial wave entities so the title screen sits over a vibrant live world
    this.startWave(1);

    // Center camera over the branching emerald network on the title screen
    this.cameras.main.centerOn(980, 640);

    // Build Canvas HUD
    this.createHud();

    // Bind keyboard inputs
    const kb = this.input.keyboard!;
    this.cursors = kb.createCursorKeys();
    this.keyW = kb.addKey(Phaser.Input.Keyboard.KeyCodes.W);
    this.keyA = kb.addKey(Phaser.Input.Keyboard.KeyCodes.A);
    this.keyS = kb.addKey(Phaser.Input.Keyboard.KeyCodes.S);
    this.keyD = kb.addKey(Phaser.Input.Keyboard.KeyCodes.D);
    this.keySpace = kb.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    this.keyShift = kb.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT);
    this.keyP = kb.addKey(Phaser.Input.Keyboard.KeyCodes.P);
    this.keyEsc = kb.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
    this.keyM = kb.addKey(Phaser.Input.Keyboard.KeyCodes.M);
    this.keyU = kb.addKey(Phaser.Input.Keyboard.KeyCodes.U);

    kb.on('keydown-P', () => this.togglePause());
    kb.on('keydown-ESC', () => this.togglePause());
    kb.on('keydown-M', () => this.toggleMute());
    kb.on('keydown-U', () => {
      if (this.screen === 'playing') this.openLab(false);
    });

    // Responsive layout
    this.handleResize(this.scale.width, this.scale.height);
    const onResize = (gameSize: Phaser.Structs.Size) => {
      this.handleResize(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', onResize);

    // Clean up listeners on shutdown
    this.events.once('shutdown', () => {
      this.scale.off('resize', onResize);
      if (this.unsubAutoSave) {
        this.unsubAutoSave();
        this.unsubAutoSave = null;
      }
      this.audio.dispose();
    });

    // Expose window.game debug & deterministic simulation handle
    this.registerWindowGame();

    // Unlock start button & show title over live world
    this.ui.setReady();
    this.ui.showTitle();
  }

  private registerWindowGame(): void {
    const self = this;
    window.game = {
      get state(): GameStateSnapshot {
        return {
          screen: self.screen,
          score: self.score,
          intel: self.saveData.intel,
          wave: self.wave,
          deliveries: self.deliveries,
          deliveriesNeeded: self.deliveriesNeeded,
          timeLeft: Math.round(self.timeLeft * 100) / 100,
          maxTime: self.maxTime,
          carrying: self.carrying,
          lives: 1,
          resets: self.resets,
          player: {
            x: Math.round(self.playerX * 10) / 10,
            y: Math.round(self.playerY * 10) / 10,
            vx: Math.round(self.playerVx * 10) / 10,
            vy: Math.round(self.playerVy * 10) / 10,
            dashing: self.dashActiveTimer > 0,
            stunned: self.stunTimer > 0,
          },
        };
      },
      sim(seconds: number) {
        const dt = 1 / 60;
        const steps = Math.max(1, Math.round(seconds / dt));
        for (let i = 0; i < steps; i++) {
          self.stepSimulation(dt);
        }
        self.renderDynamicVisuals();
      },
      pause() {
        self.pauseGame();
      },
      resume() {
        self.resumeGame();
      },
      startGame() {
        self.startGame();
      },
      openLab() {
        self.openLab(false);
      },
      nextWave() {
        self.continueFromLab();
      },
    };
  }

  public startGame(): void {
    this.audio.unlockAndStartBgm();
    this.audio.playSfx('click');
    this.score = 0;
    this.wave = 1;
    this.resets = 0;
    this.startWave(1);
    this.cameras.main.startFollow(this.playerSprite, true, 0.12, 0.12);
    this.screen = 'playing';
    this.ui.showPlaying();
  }

  public pauseGame(): void {
    if (this.screen !== 'playing') return;
    this.screen = 'paused';
    this.ui.showPause(this.audio.isMuted());
  }

  public resumeGame(): void {
    if (this.screen !== 'paused') return;
    this.audio.playSfx('click');
    this.screen = 'playing';
    this.ui.showPlaying();
  }

  private togglePause(): void {
    if (this.screen === 'playing') this.pauseGame();
    else if (this.screen === 'paused') this.resumeGame();
  }

  private toggleMute(): boolean {
    const muted = this.audio.toggleMute();
    if (this.hudMuteLabel) {
      this.hudMuteLabel.setText(muted ? 'MUTE' : 'SFX');
    }
    return muted;
  }

  public openLab(waveCleared: boolean): void {
    this.waveClearedPending = waveCleared;
    this.screen = 'upgrade';
    this.ui.showUpgradeLab(this.saveData, {
      waveCleared,
      wave: this.wave,
      score: this.score,
    });
  }

  private buyUpgrade(id: UpgradeId): void {
    const def = UPGRADE_CATALOG.find((u) => u.id === id);
    if (!def) return;
    const lvl = this.saveData.upgrades[id];
    if (lvl >= def.maxLevel) return;
    const cost = getUpgradeCost(def, lvl);
    if (this.saveData.intel < cost) return;

    this.saveData.intel -= cost;
    this.saveData.upgrades[id] = lvl + 1;
    this.audio.playSfx('upgrade');
    saveProgress(this.saveData);
    this.ui.renderUpgrades(this.saveData);
  }

  private continueFromLab(): void {
    this.audio.playSfx('click');
    if (this.waveClearedPending) {
      this.waveClearedPending = false;
      this.wave += 1;
      if (this.wave > this.saveData.bestWave) {
        this.saveData.bestWave = this.wave;
        saveProgress(this.saveData);
      }
      this.startWave(this.wave);
    }
    this.screen = 'playing';
    this.ui.showPlaying();
  }

  private startWave(waveNum: number): void {
    const cfg = getWaveConfig(waveNum);
    this.wave = waveNum;
    this.deliveries = 0;
    this.deliveriesNeeded = cfg.deliveriesNeeded;
    this.maxTime = cfg.baseTime + this.saveData.upgrades.timer * 4;
    this.timeLeft = this.maxTime;
    this.carrying = null;
    this.dashEnergy = 1;
    this.dashActiveTimer = 0;
    this.stunTimer = 0;
    this.invulnTimer = 0.6;
    this.resetLockTimer = 0;

    this.playerX = WOUND_HUB.x;
    this.playerY = WOUND_HUB.y;
    this.playerVx = 0;
    this.playerVy = 0;
    this.playerAngle = 0;
    this.playerSprite.setPosition(this.playerX, this.playerY);

    this.activeBlocks = [];
    this.nextBlockTimer = cfg.blockInterval * 0.7;
    this.surgeBranch = null;
    this.surgeTimer = 0;
    this.nextSurgeTimer = cfg.surgeInterval * 0.6;

    this.rebuildHelperTCells(cfg.shapes);
    this.spawnWoundPickups(cfg.shapes);
    this.rebuildDecoys(cfg.decoyCount);
    this.rebuildAntibodies(cfg.antibodyCount);
  }

  private drawStaticNetwork(): void {
    const g = this.networkBaseGfx;
    g.clear();

    // Outer bioluminescent emerald glow
    for (const seg of VESSEL_SEGMENTS) {
      g.lineStyle(seg.width + 26, 0x0af0a4, 0.14);
      g.beginPath();
      g.moveTo(seg.ax, seg.ay);
      g.lineTo(seg.bx, seg.by);
      g.strokePath();
    }
    for (const hub of HUBS) {
      const glowColor = hub.id === 'wound' ? 0xff5a4e : 0x1affaa;
      g.fillStyle(glowColor, 0.14);
      g.fillCircle(hub.x, hub.y, hub.radius + 22);
    }

    // Crisp dark-emerald vessel walls
    for (const seg of VESSEL_SEGMENTS) {
      g.lineStyle(seg.width + 8, 0x1cf7b0, 0.78);
      g.beginPath();
      g.moveTo(seg.ax, seg.ay);
      g.lineTo(seg.bx, seg.by);
      g.strokePath();
      g.fillStyle(0x1cf7b0, 0.78);
      g.fillCircle(seg.ax, seg.ay, (seg.width + 8) * 0.5);
      g.fillCircle(seg.bx, seg.by, (seg.width + 8) * 0.5);
    }
    for (const hub of HUBS) {
      const borderColor = hub.id === 'wound' ? 0xff705c : 0x26f7b0;
      g.fillStyle(borderColor, 0.72);
      g.fillCircle(hub.x, hub.y, hub.radius + 5);
    }

    // Deep luminous emerald interior lumen
    for (const seg of VESSEL_SEGMENTS) {
      g.lineStyle(seg.width - 4, 0x083b36, 1);
      g.beginPath();
      g.moveTo(seg.ax, seg.ay);
      g.lineTo(seg.bx, seg.by);
      g.strokePath();
      g.fillStyle(0x083b36, 1);
      g.fillCircle(seg.ax, seg.ay, (seg.width - 4) * 0.5);
      g.fillCircle(seg.bx, seg.by, (seg.width - 4) * 0.5);
    }
    for (const hub of HUBS) {
      const fillColor = hub.id === 'wound' ? 0x26121b : 0x073b34;
      g.fillStyle(fillColor, 1);
      g.fillCircle(hub.x, hub.y, hub.radius - 2);
    }

    // Subtle inner highlight rails
    for (const seg of VESSEL_SEGMENTS) {
      g.lineStyle(seg.width - 28, 0x0e594c, 0.42);
      g.beginPath();
      g.moveTo(seg.ax, seg.ay);
      g.lineTo(seg.bx, seg.by);
      g.strokePath();
    }
  }

  private initFlowChevrons(): void {
    this.chevrons = [];
    for (const seg of VESSEL_SEGMENTS) {
      const len = Math.hypot(seg.bx - seg.ax, seg.by - seg.ay);
      const count = Math.max(3, Math.floor(len / 95));
      for (let i = 0; i < count; i++) {
        this.chevrons.push({
          segment: seg,
          t: i / count,
          lateral: ((i % 2) * 2 - 1) * 14,
        });
      }
    }
  }

  private createSpectators(): void {
    const offsets = [
      { dx: -150, dy: -130 },
      { dx: 155, dy: -120 },
      { dx: -155, dy: 135 },
      { dx: 150, dy: 130 },
      { dx: 0, dy: 185 },
    ];
    for (let i = 0; i < offsets.length; i++) {
      const sx = LYMPH_HUB.x + offsets[i].dx;
      const sy = LYMPH_HUB.y + offsets[i].dy;
      const sprite = this.add
        .image(sx, sy, 'helper_tcell')
        .setDisplaySize(44, 44)
        .setTint(0x7af5d4)
        .setAlpha(0.75)
        .setDepth(6);
      this.spectators.push({
        x: sx,
        y: sy,
        baseY: sy,
        sprite,
        phase: i * 1.1,
        cheerTimer: 0,
      });
    }
  }

  private rebuildHelperTCells(shapes: AntigenShape[]): void {
    for (const h of this.helperCells) {
      h.sprite.destroy();
      h.ringGfx.destroy();
      h.badgeGfx.destroy();
      h.label.destroy();
    }
    this.helperCells = [];

    const ringRadius = 116;
    const count = shapes.length;
    for (let i = 0; i < count; i++) {
      const shape = shapes[i];
      const def = ANTIGEN_DEFS[shape];
      // Arrange clearly on right/top/bottom arcs inside Lymph Node HQ
      const angle =
        count === 3
          ? -Math.PI * 0.45 + i * (Math.PI * 0.45)
          : -Math.PI * 0.55 + i * ((Math.PI * 1.1) / (count - 1));
      const hx = LYMPH_HUB.x + Math.cos(angle) * ringRadius;
      const hy = LYMPH_HUB.y + Math.sin(angle) * ringRadius;

      const ringGfx = this.add.graphics().setDepth(7);
      const sprite = this.add
        .image(hx, hy, 'helper_tcell')
        .setDisplaySize(78, 78)
        .setDepth(8);
      const badgeGfx = this.add.graphics().setDepth(9);
      this.drawAntigenShape(badgeGfx, hx, hy + 5, shape, 16, def.colorNum);

      const label = this.add
        .text(hx, hy + 48, def.label, {
          fontFamily: 'ChakraPetch',
          fontSize: '13px',
          fontStyle: 'bold',
          color: def.colorHex,
          stroke: '#031218',
          strokeThickness: 4,
        })
        .setOrigin(0.5)
        .setDepth(10);

      this.helperCells.push({
        shape,
        x: hx,
        y: hy,
        baseX: hx,
        baseY: hy,
        sprite,
        ringGfx,
        badgeGfx,
        label,
        cheerTimer: 0,
      });
    }
  }

  private spawnWoundPickups(shapes: AntigenShape[]): void {
    for (const p of this.pickups) {
      p.container.destroy();
    }
    this.pickups = [];

    // Spawn 2 antigen badges at the Wound Site so player has immediate clear pickup targets
    const count = Math.min(2, shapes.length);
    for (let i = 0; i < count; i++) {
      const shape = shapes[(this.deliveries + i) % shapes.length];
      const angle = i === 0 ? -0.55 : 0.55;
      const dist = 76;
      const px = WOUND_HUB.x + Math.cos(angle) * dist;
      const py = WOUND_HUB.y + Math.sin(angle) * dist;
      this.createPickup(shape, px, py);
    }
  }

  private createPickup(shape: AntigenShape, x: number, y: number): void {
    const def = ANTIGEN_DEFS[shape];
    const container = this.add.container(x, y).setDepth(11);
    const badgeGfx = this.add.graphics();
    // Crisp glowing geometric badge medallion
    badgeGfx.fillStyle(0x061f26, 0.92);
    badgeGfx.lineStyle(3, def.colorNum, 1);
    badgeGfx.fillCircle(0, 0, 26);
    badgeGfx.strokeCircle(0, 0, 26);
    this.drawAntigenShape(badgeGfx, 0, 0, shape, 15, def.colorNum);

    const tag = this.add
      .text(0, 34, def.label, {
        fontFamily: 'ChakraPetch',
        fontSize: '12px',
        fontStyle: 'bold',
        color: def.colorHex,
        stroke: '#041218',
        strokeThickness: 4,
      })
      .setOrigin(0.5);

    container.add([badgeGfx, tag]);
    this.pickups.push({
      shape,
      x,
      y,
      baseX: x,
      baseY: y,
      bobPhase: Math.random() * Math.PI * 2,
      container,
      badgeGfx,
    });
  }

  private rebuildDecoys(count: number): void {
    for (const d of this.decoys) d.sprite.destroy();
    this.decoys = [];

    const patrolSegments = VESSEL_SEGMENTS.filter((s) => s.branch !== 'hub');
    for (let i = 0; i < count; i++) {
      const seg = patrolSegments[(i * 3 + 1) % patrolSegments.length];
      const t = 0.25 + ((i * 0.23) % 0.55);
      const x = Phaser.Math.Linear(seg.ax, seg.bx, t);
      const y = Phaser.Math.Linear(seg.ay, seg.by, t);
      const sprite = this.add
        .image(x, y, 'viral_decoy')
        .setDisplaySize(54, 54)
        .setDepth(12);

      this.decoys.push({
        segment: seg,
        t,
        dir: i % 2 === 0 ? 1 : -1,
        speed: 0.2 + (i % 4) * 0.045 + this.wave * 0.015,
        lateralOffset: ((i % 3) - 1) * 18,
        x,
        y,
        active: true,
        respawnTimer: 0,
        sprite,
      });
    }
  }

  private rebuildAntibodies(count: number): void {
    for (const a of this.antibodies) a.sprite.destroy();
    this.antibodies = [];

    const highwaySegments = VESSEL_SEGMENTS.filter(
      (s) => s.branch === 'top' || s.branch === 'mid' || s.branch === 'bot'
    );
    for (let i = 0; i < count; i++) {
      const seg = highwaySegments[(i * 3) % highwaySegments.length];
      const t = 0.15 + ((i * 0.29) % 0.7);
      const x = Phaser.Math.Linear(seg.ax, seg.bx, t);
      const y = Phaser.Math.Linear(seg.ay, seg.by, t);
      const sprite = this.add
        .image(x, y, 'antibody_patrol')
        .setDisplaySize(56, 56)
        .setDepth(13);

      this.antibodies.push({
        segment: seg,
        t,
        dir: 1,
        speed: 0.26 + (i % 3) * 0.05,
        x,
        y,
        sprite,
      });
    }
  }

  private drawAntigenShape(
    g: Phaser.GameObjects.Graphics,
    cx: number,
    cy: number,
    shape: AntigenShape,
    r: number,
    color: number
  ): void {
    g.fillStyle(color, 1);
    g.lineStyle(2.5, 0xffffff, 0.95);
    g.beginPath();

    if (shape === 'triangle') {
      for (let i = 0; i < 3; i++) {
        const a = -Math.PI / 2 + (i * Math.PI * 2) / 3;
        const px = cx + Math.cos(a) * r;
        const py = cy + Math.sin(a) * r;
        if (i === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
    } else if (shape === 'hexagon') {
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI * 2) / 6;
        const px = cx + Math.cos(a) * r;
        const py = cy + Math.sin(a) * r;
        if (i === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
    } else if (shape === 'diamond') {
      g.moveTo(cx, cy - r * 1.1);
      g.lineTo(cx + r * 0.88, cy);
      g.lineTo(cx, cy + r * 1.1);
      g.lineTo(cx - r * 0.88, cy);
    } else {
      // 5-point star
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const rad = i % 2 === 0 ? r * 1.1 : r * 0.48;
        const px = cx + Math.cos(a) * rad;
        const py = cy + Math.sin(a) * rad;
        if (i === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
    }

    g.closePath();
    g.fillPath();
    g.strokePath();
  }

  private createHud(): void {
    this.hudContainer = this.add.container(0, 0).setDepth(50);
    this.hudPanelGfx = this.add.graphics();
    this.minimapGfx = this.add.graphics();
    this.navArrowGfx = this.add.graphics();

    this.hudTimerText = this.add
      .text(0, 0, '42.0s', {
        fontFamily: 'ChakraPetch',
        fontSize: '26px',
        fontStyle: 'bold',
        color: '#6effcb',
        stroke: '#03141a',
        strokeThickness: 5,
      })
      .setOrigin(0.5, 0);

    this.hudWaveText = this.add
      .text(0, 0, 'WAVE 1 • 0/3', {
        fontFamily: 'ChakraPetch',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#c7fff0',
      })
      .setOrigin(0.5, 0);

    this.hudScoreText = this.add
      .text(0, 0, 'SCORE 0', {
        fontFamily: 'ChakraPetch',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#e8fff9',
      })
      .setOrigin(0, 0);

    this.hudIntelText = this.add
      .text(0, 0, 'INTEL 0', {
        fontFamily: 'ChakraPetch',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#ffda6b',
      })
      .setOrigin(0, 0);

    this.hudCarryLabel = this.add
      .text(0, 0, 'NO ANTIGEN', {
        fontFamily: 'ChakraPetch',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0, 0.5);

    this.hudCarrySub = this.add
      .text(0, 0, 'Scoop at Wound Site', {
        fontFamily: 'ChakraPetch',
        fontSize: '12px',
        color: '#9ce6d7',
      })
      .setOrigin(0, 0.5);

    this.hudEventText = this.add
      .text(0, 0, '', {
        fontFamily: 'ChakraPetch',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#ffe375',
        stroke: '#031218',
        strokeThickness: 4,
      })
      .setOrigin(0.5, 0);

    this.hudDashLabel = this.add
      .text(0, 0, 'DASH', {
        fontFamily: 'ChakraPetch',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#7efad0',
        stroke: '#031218',
        strokeThickness: 4,
      })
      .setOrigin(0.5, 1);

    this.hudBtnLab = this.createHudButton('LAB', 0xffbe2e, () => {
      if (this.screen === 'playing') this.openLab(false);
    });
    this.hudBtnPause = this.createHudButton('PAUSE', 0x3dffb8, () => {
      if (this.screen === 'playing') this.pauseGame();
    });
    const muteWrap = this.createHudButton('SFX', 0x67d8ff, () => {
      this.toggleMute();
    });
    this.hudBtnMute = muteWrap;
    this.hudMuteLabel = muteWrap.getAt(1) as Phaser.GameObjects.Text;

    this.hudContainer.add([
      this.hudPanelGfx,
      this.minimapGfx,
      this.navArrowGfx,
      this.hudTimerText,
      this.hudWaveText,
      this.hudScoreText,
      this.hudIntelText,
      this.hudCarryLabel,
      this.hudCarrySub,
      this.hudEventText,
      this.hudDashLabel,
      this.hudBtnLab,
      this.hudBtnPause,
      this.hudBtnMute,
    ]);
    this.hudContainer.setScrollFactor(0, 0, true);
  }

  private createHudButton(
    label: string,
    accent: number,
    onClick: () => void
  ): Phaser.GameObjects.Container {
    const c = this.add.container(0, 0);
    const bg = this.add.graphics();
    bg.fillStyle(0x06242e, 0.88);
    bg.lineStyle(1.5, accent, 0.85);
    bg.fillRoundedRect(-30, -16, 60, 32, 8);
    bg.strokeRoundedRect(-30, -16, 60, 32, 8);

    const txt = this.add
      .text(0, 0, label, {
        fontFamily: 'ChakraPetch',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#eafff8',
      })
      .setOrigin(0.5);

    c.add([bg, txt]);
    c.setSize(60, 32);
    c.setInteractive({ useHandCursor: true });
    c.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      pointer.event?.stopPropagation?.();
      onClick();
    });
    c.setScrollFactor(0, 0, true);
    return c;
  }

  private handleResize(width: number, height: number): void {
    this.viewW = Math.max(320, width);
    this.viewH = Math.max(240, height);
    const cam = this.cameras.main;
    if (cam) {
      const zoom = this.viewW < 640 ? 0.72 : this.viewW < 960 ? 0.86 : 1.0;
      cam.setZoom(zoom);
    }
    this.layoutHud();
  }

  private layoutHud(): void {
    const w = this.viewW;
    const h = this.viewH;
    const compact = w < 720;
    const leftSafe = compact ? 64 : 18; // clear top-left host Play menu on phones

    // Top-center timer + wave
    this.hudTimerText.setPosition(w * 0.5, 14);
    this.hudWaveText.setPosition(w * 0.5, 50);
    this.hudEventText.setPosition(w * 0.5, 76);

    // Top-left carried antigen & score/intel
    this.hudCarryLabel.setPosition(leftSafe + 44, 30);
    this.hudCarrySub.setPosition(leftSafe + 44, 48);
    this.hudScoreText.setPosition(leftSafe + 8, 72);
    this.hudIntelText.setPosition(leftSafe + 118, 72);

    // Top-right buttons
    const rightMargin = 18;
    this.hudBtnPause.setPosition(w - rightMargin - 30, 30);
    this.hudBtnMute.setPosition(w - rightMargin - 96, 30);
    this.hudBtnLab.setPosition(w - rightMargin - 162, 30);

    // Bottom-center dash label
    this.hudDashLabel.setPosition(w * 0.5, h - 33);

    // Hide minimap on very tiny vertical screens to prevent overlap
    this.minimapGfx.setVisible(h >= 340);
  }

  public update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    this.stepSimulation(dt);
    this.renderDynamicVisuals();
  }

  private stepSimulation(dt: number): void {
    this.elapsed += dt;

    // Gentle idle animations even on title screen
    this.woundSprite.rotation += dt * 0.16;
    this.lymphSprite.rotation -= dt * 0.12;
    this.updateChevrons(dt);
    this.updatePickups(dt);
    this.updateSpectators(dt);
    this.updateParticles(dt);
    this.updateFloatingTexts(dt);

    if (this.screen !== 'playing') {
      // Animate patrols gently in background on title screen
      if (this.screen === 'title') {
        this.updateDecoys(dt * 0.6);
        this.updateAntibodies(dt * 0.6);
      }
      return;
    }

    if (this.resetLockTimer > 0) {
      this.resetLockTimer -= dt;
      return;
    }

    // Countdown infection timer
    this.timeLeft -= dt;
    if (this.timeLeft <= 0) {
      this.timeLeft = 0;
      this.triggerQuickReset();
      return;
    }

    // Update dynamic events (inflammation roadblocks & fluid surges)
    this.updateRoadblocks(dt);
    this.updateFluidSurges(dt);

    // Update player movement & dash
    this.updatePlayer(dt);

    // Update patrols & interactions
    this.updateDecoys(dt);
    this.updateAntibodies(dt);
    this.checkPickups();
    this.checkHelperTCells(dt);
  }

  private triggerQuickReset(): void {
    this.resets += 1;
    this.audio.playSfx('reset');
    this.ui.flashReset(500);
    this.resetLockTimer = 0.5;
    this.cameras.main.shake(220, 0.008);

    // Immediately drop player back at Wound Site with refreshed timer
    this.carrying = null;
    this.timeLeft = this.maxTime;
    this.playerX = WOUND_HUB.x;
    this.playerY = WOUND_HUB.y;
    this.playerVx = 0;
    this.playerVy = 0;
    this.dashEnergy = 1;
    this.dashActiveTimer = 0;
    this.stunTimer = 0;
    this.invulnTimer = 0.8;
    this.activeBlocks = [];
    this.playerSprite.setPosition(this.playerX, this.playerY);

    const cfg = getWaveConfig(this.wave);
    this.spawnWoundPickups(cfg.shapes);
  }

  private readMovementInput(): { ix: number; iy: number; wantDash: boolean } {
    let ix = 0;
    let iy = 0;
    let wantDash = false;

    if (this.cursors.left.isDown || this.keyA.isDown) ix -= 1;
    if (this.cursors.right.isDown || this.keyD.isDown) ix += 1;
    if (this.cursors.up.isDown || this.keyW.isDown) iy -= 1;
    if (this.cursors.down.isDown || this.keyS.isDown) iy += 1;

    if (Phaser.Input.Keyboard.JustDown(this.keySpace) || Phaser.Input.Keyboard.JustDown(this.keyShift)) {
      wantDash = true;
    }

    // Touch input
    if (Math.hypot(this.ui.touch.moveX, this.ui.touch.moveY) > 0.08) {
      ix = this.ui.touch.moveX;
      iy = this.ui.touch.moveY;
    }
    if (this.ui.consumeTouchDash()) {
      wantDash = true;
    }

    // Hardware gamepad support
    const pads = navigator.getGamepads?.();
    if (pads) {
      for (const pad of pads) {
        if (!pad) continue;
        const ax = pad.axes[0] ?? 0;
        const ay = pad.axes[1] ?? 0;
        if (Math.hypot(ax, ay) > 0.18) {
          ix = ax;
          iy = ay;
        }
        const padDash = Boolean(pad.buttons[0]?.pressed || pad.buttons[1]?.pressed || pad.buttons[7]?.pressed);
        if (padDash && !this.prevGamepadDash) {
          wantDash = true;
        }
        this.prevGamepadDash = padDash;
        break;
      }
    }

    const mag = Math.hypot(ix, iy);
    if (mag > 1) {
      ix /= mag;
      iy /= mag;
    }

    return { ix, iy, wantDash };
  }

  private updatePlayer(dt: number): void {
    const { ix, iy, wantDash } = this.readMovementInput();

    if (this.invulnTimer > 0) this.invulnTimer -= dt;
    if (this.mismatchCooldown > 0) this.mismatchCooldown -= dt;
    if (this.stunTimer > 0) this.stunTimer -= dt;

    // Dash energy recharge & activation
    const dashRechargeRate = 0.42 * (1 + this.saveData.upgrades.dash * 0.15);
    const dashDuration = 0.24 + this.saveData.upgrades.dash * 0.045;
    if (this.dashActiveTimer > 0) {
      this.dashActiveTimer -= dt;
    } else {
      this.dashEnergy = Math.min(1, this.dashEnergy + dashRechargeRate * dt);
    }

    if (wantDash && this.dashEnergy >= 0.45 && this.dashActiveTimer <= 0 && this.stunTimer <= 0) {
      this.dashEnergy = Math.max(0, this.dashEnergy - 0.55);
      this.dashActiveTimer = dashDuration;
      this.audio.playSfx('dash', { volume: 0.7 });
      if (navigator.vibrate) navigator.vibrate(12);
      const boostDirX = Math.hypot(ix, iy) > 0.1 ? ix : Math.cos(this.playerAngle);
      const boostDirY = Math.hypot(ix, iy) > 0.1 ? iy : Math.sin(this.playerAngle);
      const burstSpeed = 610 + this.saveData.upgrades.speed * 35;
      this.playerVx = boostDirX * burstSpeed;
      this.playerVy = boostDirY * burstSpeed;
      this.emitSparks(this.playerX, this.playerY, 0x4effc6, 10);
    }

    // Sample lymph current & fluid surge
    const surgeMult = 2.2 + this.saveData.upgrades.surge * 0.45;
    const flow = sampleFlowAt(this.playerX, this.playerY, this.surgeBranch, surgeMult);
    if (flow.inSurge && !this.lastInSurge) {
      this.audio.playSfx('surge', { volume: 0.55 });
      this.spawnFloatingText(this.playerX, this.playerY - 38, 'FLUID SURGE!', '#ffe375');
    }
    this.lastInSurge = flow.inSurge;

    // Target velocity from player input + vessel current
    const baseSpeed = 310 * (1 + this.saveData.upgrades.speed * 0.12);
    const speedMult =
      (this.dashActiveTimer > 0 ? 1.75 : 1.0) *
      (flow.inSurge ? 1.28 + this.saveData.upgrades.surge * 0.08 : 1.0) *
      (this.stunTimer > 0 ? 0.35 : 1.0);

    const targetVx = ix * baseSpeed * speedMult + flow.fx;
    const targetVy = iy * baseSpeed * speedMult + flow.fy;

    const accel = this.stunTimer > 0 ? 3.2 : this.dashActiveTimer > 0 ? 12 : 9.5;
    const blend = Math.min(1, accel * dt);
    this.playerVx += (targetVx - this.playerVx) * blend;
    this.playerVy += (targetVy - this.playerVy) * blend;

    const nextX = this.playerX + this.playerVx * dt;
    const nextY = this.playerY + this.playerVy * dt;

    // Constrain to branching lymphatic highway network & active inflammation roadblocks
    const blockedIds = new Set(
      this.activeBlocks.filter((b) => b.state === 'active').map((b) => b.segment.id)
    );
    const res = constrainToNetwork(nextX, nextY, 24, blockedIds);
    this.playerX = res.x;
    this.playerY = res.y;
    if (res.hitBlock) {
      this.playerVx *= -0.35;
      this.playerVy *= -0.35;
    }

    // Smooth orientation toward velocity
    const speed = Math.hypot(this.playerVx, this.playerVy);
    if (speed > 25) {
      const targetAngle = Math.atan2(this.playerVy, this.playerVx);
      this.playerAngle = Phaser.Math.Angle.RotateTo(this.playerAngle, targetAngle, dt * 11);
    }

    // Dash / surge particle trail
    if ((this.dashActiveTimer > 0 || flow.inSurge) && Math.random() < 0.55) {
      this.sparks.push({
        x: this.playerX - Math.cos(this.playerAngle) * 20 + (Math.random() - 0.5) * 14,
        y: this.playerY - Math.sin(this.playerAngle) * 20 + (Math.random() - 0.5) * 14,
        vx: -this.playerVx * 0.15,
        vy: -this.playerVy * 0.15,
        color: flow.inSurge ? 0xffe066 : 0x3dffb8,
        radius: 4 + Math.random() * 3,
        life: 0.28,
        maxLife: 0.28,
      });
    }

    this.playerSprite.setPosition(this.playerX, this.playerY);
    this.playerSprite.setRotation(this.playerAngle);

    // Visual feedback for stun / invulnerability
    if (this.stunTimer > 0) {
      this.playerSprite.setTint(0xff5277).setTintMode(Phaser.TintModes.FILL);
    } else {
      this.playerSprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
    }
  }

  private updateRoadblocks(dt: number): void {
    const cfg = getWaveConfig(this.wave);

    for (let i = this.activeBlocks.length - 1; i >= 0; i--) {
      const b = this.activeBlocks[i];
      b.timer -= dt;
      if (b.timer <= 0) {
        if (b.state === 'warning') {
          b.state = 'active';
          b.duration = 5.8;
          b.timer = b.duration;
        } else {
          this.activeBlocks.splice(i, 1);
        }
      }
    }

    this.nextBlockTimer -= dt;
    if (this.nextBlockTimer <= 0 && this.activeBlocks.length < 1) {
      const candidates = VESSEL_SEGMENTS.filter((s) => s.canBlock);
      const chosen = candidates[Math.floor(Math.random() * candidates.length)];
      if (chosen) {
        this.activeBlocks.push({
          segment: chosen,
          state: 'warning',
          timer: 2.2,
          duration: 2.2,
        });
        const midX = (chosen.ax + chosen.bx) * 0.5;
        const midY = (chosen.ay + chosen.by) * 0.5;
        this.spawnFloatingText(midX, midY - 26, 'INFLAMMATION!', '#ff8b52');
      }
      this.nextBlockTimer = cfg.blockInterval;
    }
  }

  private updateFluidSurges(dt: number): void {
    const cfg = getWaveConfig(this.wave);
    if (this.surgeBranch) {
      this.surgeTimer -= dt;
      if (this.surgeTimer <= 0) {
        this.surgeBranch = null;
      }
    } else {
      this.nextSurgeTimer -= dt;
      if (this.nextSurgeTimer <= 0) {
        const branches: BranchId[] = ['top', 'mid', 'bot'];
        this.surgeBranch = branches[Math.floor(Math.random() * branches.length)];
        this.surgeTimer = 5.5 + this.saveData.upgrades.surge * 0.8;
        this.nextSurgeTimer = cfg.surgeInterval;
      }
    }
  }

  private updateDecoys(dt: number): void {
    for (const d of this.decoys) {
      if (!d.active) {
        d.respawnTimer -= dt;
        if (d.respawnTimer <= 0) {
          d.active = true;
          d.sprite.setVisible(true);
        }
        continue;
      }

      d.t += d.dir * d.speed * dt;
      if (d.t > 0.88) {
        d.t = 0.88;
        d.dir = -1;
      } else if (d.t < 0.12) {
        d.t = 0.12;
        d.dir = 1;
      }

      const seg = d.segment;
      const vx = seg.bx - seg.ax;
      const vy = seg.by - seg.ay;
      const len = Math.hypot(vx, vy) || 1;
      const nx = -vy / len;
      const ny = vx / len;

      d.x = seg.ax + vx * d.t + nx * d.lateralOffset;
      d.y = seg.ay + vy * d.t + ny * d.lateralOffset;
      d.sprite.setPosition(d.x, d.y);
      d.sprite.rotation += dt * 2.4 * d.dir;

      // Player collision check
      if (this.screen === 'playing' && this.invulnTimer <= 0) {
        const dist = Math.hypot(this.playerX - d.x, this.playerY - d.y);
        if (dist < 40) {
          const shieldFactor = Math.max(0.2, 1 - this.saveData.upgrades.shield * 0.2);
          this.stunTimer = 0.55 * shieldFactor;
          this.invulnTimer = 1.1;
          const kb = 360 * shieldFactor;
          const ang = Math.atan2(this.playerY - d.y, this.playerX - d.x);
          this.playerVx = Math.cos(ang) * kb;
          this.playerVy = Math.sin(ang) * kb;
          this.audio.playSfx('decoy_hit', { volume: 0.8 });
          if (navigator.vibrate) navigator.vibrate(25);
          this.cameras.main.shake(150, 0.006);
          this.emitSparks(d.x, d.y, 0xff3b7f, 12);
          this.spawnFloatingText(this.playerX, this.playerY - 34, 'VIRAL DECOY!', '#ff5c8d');
        }
      }
    }
  }

  private updateAntibodies(dt: number): void {
    for (const a of this.antibodies) {
      a.t += a.dir * a.speed * dt;
      if (a.t > 0.92) {
        a.t = 0.92;
        a.dir = -1;
      } else if (a.t < 0.08) {
        a.t = 0.08;
        a.dir = 1;
      }

      const seg = a.segment;
      a.x = Phaser.Math.Linear(seg.ax, seg.bx, a.t);
      a.y = Phaser.Math.Linear(seg.ay, seg.by, a.t);
      a.sprite.setPosition(a.x, a.y);
      const ang = Math.atan2((seg.by - seg.ay) * a.dir, (seg.bx - seg.ax) * a.dir);
      a.sprite.setRotation(ang);

      // Friendly antibody patrols neutralize viral decoys ahead!
      for (const d of this.decoys) {
        if (!d.active) continue;
        if (Math.hypot(a.x - d.x, a.y - d.y) < 52) {
          d.active = false;
          d.respawnTimer = 6.5;
          d.sprite.setVisible(false);
          this.emitSparks(d.x, d.y, 0x56d8ff, 14);
          if (this.screen === 'playing') {
            this.audio.playSfx('clear', { volume: 0.48 });
            this.spawnFloatingText(d.x, d.y - 22, 'ANTIBODY CLEAR!', '#7de5ff');
          }
        }
      }
    }
  }

  private updatePickups(dt: number): void {
    for (const p of this.pickups) {
      p.bobPhase += dt * 3.2;
      p.y = p.baseY + Math.sin(p.bobPhase) * 6;
      p.container.setPosition(p.x, p.y);
      p.container.setScale(1 + Math.sin(p.bobPhase * 1.4) * 0.05);
    }
  }

  private checkPickups(): void {
    if (this.carrying !== null) return;
    for (let i = 0; i < this.pickups.length; i++) {
      const p = this.pickups[i];
      if (Math.hypot(this.playerX - p.x, this.playerY - p.y) < 48) {
        this.carrying = p.shape;
        const def = ANTIGEN_DEFS[p.shape];
        this.audio.playSfx('pickup', { volume: 0.8 });
        if (navigator.vibrate) navigator.vibrate(14);
        this.emitSparks(p.x, p.y, def.colorNum, 16);
        this.spawnFloatingText(p.x, p.y - 36, `SCOOPED ${def.label}!`, def.colorHex);
        p.container.destroy();
        this.pickups.splice(i, 1);
        return;
      }
    }
  }

  private checkHelperTCells(dt: number): void {
    for (const h of this.helperCells) {
      if (h.cheerTimer > 0) {
        h.cheerTimer -= dt;
        const bounce = Math.abs(Math.sin(h.cheerTimer * 16)) * 12;
        h.sprite.setPosition(h.baseX, h.baseY - bounce);
        h.sprite.setScale(0.305 + Math.sin(h.cheerTimer * 18) * 0.035);
      } else {
        h.sprite.setPosition(h.baseX, h.baseY);
        h.sprite.setDisplaySize(78, 78);
      }

      if (this.carrying === null) continue;
      const dist = Math.hypot(this.playerX - h.baseX, this.playerY - h.baseY);
      if (dist < 62) {
        if (this.carrying === h.shape) {
          this.handleSuccessfulDelivery(h);
        } else if (this.mismatchCooldown <= 0) {
          this.mismatchCooldown = 0.9;
          this.audio.playSfx('mismatch', { volume: 0.7 });
          this.spawnFloatingText(h.baseX, h.baseY - 46, 'MATCH THE SHAPE!', '#ff9b70');
        }
      }
    }
  }

  private handleSuccessfulDelivery(cell: HelperTCellUnit): void {
    const def = ANTIGEN_DEFS[cell.shape];
    this.carrying = null;
    this.deliveries += 1;
    this.saveData.totalDeliveries += 1;

    const timeBonus = Math.round(this.timeLeft * 6);
    const earnedScore = 250 + timeBonus + this.wave * 50;
    const earnedIntel = 22 + Math.round(this.timeLeft * 0.6) + this.wave * 4;
    this.score += earnedScore;
    this.saveData.intel += earnedIntel;
    if (this.score > this.saveData.highScore) {
      this.saveData.highScore = this.score;
    }
    saveProgress(this.saveData);

    // Celebratory immune activation!
    this.audio.playSfx('delivery', { volume: 0.85 });
    if (navigator.vibrate) navigator.vibrate([18, 30, 24]);
    cell.cheerTimer = 1.6;
    for (const s of this.spectators) {
      s.cheerTimer = 1.8;
    }
    this.emitSparks(cell.baseX, cell.baseY, def.colorNum, 28);
    this.emitSparks(LYMPH_HUB.x, LYMPH_HUB.y, 0x4effc6, 22);
    this.spawnFloatingText(cell.baseX, cell.baseY - 52, `MATCH! +${earnedIntel} INTEL`, def.colorHex);
    this.spawnFloatingText(LYMPH_HUB.x, LYMPH_HUB.y - 120, 'IMMUNE RESPONSE ACTIVATED!', '#6effcb');

    // Bonus time on mid-wave delivery
    this.timeLeft = Math.min(this.maxTime, this.timeLeft + 10);

    if (this.deliveries >= this.deliveriesNeeded) {
      // Short celebratory beat then open Upgrade Lab
      this.time.delayedCall(950, () => {
        if (this.screen === 'playing') {
          this.openLab(true);
        }
      });
    } else {
      const cfg = getWaveConfig(this.wave);
      this.spawnWoundPickups(cfg.shapes);
    }
  }

  private updateSpectators(dt: number): void {
    for (const s of this.spectators) {
      s.phase += dt * 3;
      if (s.cheerTimer > 0) {
        s.cheerTimer -= dt;
        const hop = Math.abs(Math.sin(s.cheerTimer * 14 + s.phase)) * 16;
        s.sprite.setPosition(s.x, s.baseY - hop);
        s.sprite.setTint(0xfff07a);
        s.sprite.setAlpha(1);
      } else {
        s.sprite.setPosition(s.x, s.baseY + Math.sin(s.phase) * 3);
        s.sprite.setTint(0x7af5d4);
        s.sprite.setAlpha(0.75);
      }
    }
  }

  private updateChevrons(dt: number): void {
    for (const c of this.chevrons) {
      const inSurge = this.surgeBranch !== null && c.segment.branch === this.surgeBranch;
      const spd = (inSurge ? Math.abs(c.segment.flowSpeed) * 2.6 : c.segment.flowSpeed) / 360;
      c.t += spd * dt;
      if (c.t > 1) c.t -= 1;
      if (c.t < 0) c.t += 1;
    }
  }

  private emitSparks(x: number, y: number, color: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * 190;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        color,
        radius: 3.5 + Math.random() * 4.5,
        life: 0.45 + Math.random() * 0.3,
        maxLife: 0.75,
      });
    }
  }

  private updateParticles(dt: number): void {
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const p = this.sparks[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.sparks.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
    }
  }

  private spawnFloatingText(x: number, y: number, msg: string, color: string): void {
    const txt = this.add
      .text(x, y, msg, {
        fontFamily: 'ChakraPetch',
        fontSize: '18px',
        fontStyle: 'bold',
        color,
        stroke: '#031218',
        strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setDepth(30);
    this.floatingTexts.push({ text: txt, vy: -44, life: 1.15, maxLife: 1.15 });
  }

  private updateFloatingTexts(dt: number): void {
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      if (ft.life <= 0) {
        ft.text.destroy();
        this.floatingTexts.splice(i, 1);
        continue;
      }
      ft.text.y += ft.vy * dt;
      ft.text.setAlpha(Math.min(1, (ft.life / ft.maxLife) * 1.4));
    }
  }

  private renderDynamicVisuals(): void {
    // 1. Dynamic network overlays: Fluid Surge rails, Flow Chevrons, Inflammation Roadblocks
    const ng = this.networkDynGfx;
    ng.clear();

    // Fluid Surge highlight
    if (this.surgeBranch) {
      const pulse = 0.45 + Math.sin(this.elapsed * 14) * 0.2;
      for (const seg of VESSEL_SEGMENTS) {
        if (seg.branch !== this.surgeBranch) continue;
        ng.lineStyle(seg.width - 14, 0xffe066, pulse * 0.42);
        ng.beginPath();
        ng.moveTo(seg.ax, seg.ay);
        ng.lineTo(seg.bx, seg.by);
        ng.strokePath();
      }
    }

    // Animated directional flow chevrons
    for (const c of this.chevrons) {
      const seg = c.segment;
      const vx = seg.bx - seg.ax;
      const vy = seg.by - seg.ay;
      const len = Math.hypot(vx, vy) || 1;
      const dx = vx / len;
      const dy = vy / len;
      const nx = -dy;
      const ny = dx;

      const inSurge = this.surgeBranch !== null && seg.branch === this.surgeBranch;
      const sign = inSurge ? 1 : Math.sign(seg.flowSpeed) || 1;
      const cx = seg.ax + vx * c.t + nx * c.lateral;
      const cy = seg.ay + vy * c.t + ny * c.lateral;

      const fx = dx * sign;
      const fy = dy * sign;
      const size = inSurge ? 11 : 8;
      ng.lineStyle(inSurge ? 3 : 2, inSurge ? 0xfff085 : 0x2dffba, inSurge ? 0.9 : 0.48);
      ng.beginPath();
      ng.moveTo(cx - fx * size + nx * size * 0.65, cy - fy * size + ny * size * 0.65);
      ng.lineTo(cx + fx * size * 0.6, cy + fy * size * 0.6);
      ng.lineTo(cx - fx * size - nx * size * 0.65, cy - fy * size - ny * size * 0.65);
      ng.strokePath();
    }

    // Inflammation Roadblocks
    for (const b of this.activeBlocks) {
      const seg = b.segment;
      const mx = (seg.ax + seg.bx) * 0.5;
      const my = (seg.ay + seg.by) * 0.5;
      const r = seg.width * 0.54;
      const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * 16);

      if (b.state === 'warning') {
        ng.lineStyle(4, 0xffaa33, 0.5 + pulse * 0.45);
        ng.strokeCircle(mx, my, r * (0.75 + pulse * 0.2));
        ng.fillStyle(0xff8822, 0.22);
        ng.fillCircle(mx, my, r * 0.72);
      } else {
        // Active swollen barrier
        ng.fillStyle(0xff384c, 0.78);
        ng.lineStyle(4, 0xffb36b, 0.95);
        ng.fillCircle(mx, my, r);
        ng.strokeCircle(mx, my, r);

        // Countdown arc
        const pct = Math.max(0, b.timer / b.duration);
        ng.lineStyle(4, 0xfff2a6, 1);
        ng.beginPath();
        ng.arc(mx, my, r + 8, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
        ng.strokePath();
      }
    }

    // Helper T-Cell highlight rings (pulse strongly on the matching cell when carrying!)
    for (const h of this.helperCells) {
      const def = ANTIGEN_DEFS[h.shape];
      const isMatch = this.carrying === h.shape;
      const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * 10);
      h.ringGfx.clear();
      h.ringGfx.lineStyle(isMatch ? 5 : 2.5, def.colorNum, isMatch ? 0.65 + pulse * 0.35 : 0.45);
      h.ringGfx.strokeCircle(h.baseX, h.baseY, isMatch ? 46 + pulse * 7 : 44);
    }

    // Carried Antigen Badge tethered to player Dendritic Cell
    this.carriedBadgeGfx.clear();
    if (this.carrying) {
      const def = ANTIGEN_DEFS[this.carrying];
      const bx = this.playerX;
      const by = this.playerY - 46 + Math.sin(this.elapsed * 7) * 3;
      this.carriedBadgeGfx.fillStyle(0x041d24, 0.92);
      this.carriedBadgeGfx.lineStyle(2.5, def.colorNum, 1);
      this.carriedBadgeGfx.fillCircle(bx, by, 18);
      this.carriedBadgeGfx.strokeCircle(bx, by, 18);
      this.drawAntigenShape(this.carriedBadgeGfx, bx, by, this.carrying, 10, def.colorNum);
    }

    // Particles
    const fg = this.fxGfx;
    fg.clear();
    for (const p of this.sparks) {
      const alpha = Math.max(0, p.life / p.maxLife);
      fg.fillStyle(p.color, alpha);
      fg.fillCircle(p.x, p.y, p.radius * alpha);
    }

    // Canvas HUD plates, timer bar, dash bar, minimap, directional arrow
    this.renderHud();
  }

  private renderHud(): void {
    const w = this.viewW;
    const h = this.viewH;
    const compact = w < 720;
    const leftSafe = compact ? 64 : 18;
    const g = this.hudPanelGfx;
    g.clear();

    // Hide HUD elements while on Title screen so title stays clean
    const showHud = this.screen !== 'title';
    this.hudContainer.setVisible(showHud);
    if (!showHud) return;

    // 1. Top-center Infection Timer plate
    const timerW = compact ? 180 : 230;
    const tx = w * 0.5 - timerW * 0.5;
    const pct = Phaser.Math.Clamp(this.timeLeft / Math.max(1, this.maxTime), 0, 1);
    const urgent = this.timeLeft < 10;
    const barColor = urgent ? 0xff4668 : this.timeLeft < 18 ? 0xffbe2e : 0x29f5ae;

    g.fillStyle(0x041a22, 0.86);
    g.lineStyle(1.5, urgent ? 0xff5277 : 0x26e8a8, 0.8);
    g.fillRoundedRect(tx, 10, timerW, 60, 12);
    g.strokeRoundedRect(tx, 10, timerW, 60, 12);

    // Infection progress bar inside timer card
    g.fillStyle(0x0d2d36, 1);
    g.fillRoundedRect(tx + 12, 42, timerW - 24, 6, 3);
    g.fillStyle(barColor, 1);
    g.fillRoundedRect(tx + 12, 42, Math.max(4, (timerW - 24) * pct), 6, 3);

    this.hudTimerText.setText(`${this.timeLeft.toFixed(1)}s`);
    this.hudTimerText.setColor(urgent ? '#ff708d' : '#6effcb');
    this.hudWaveText.setText(`WAVE ${this.wave} • ${this.deliveries}/${this.deliveriesNeeded} DELIVERED`);

    // Contextual event banner (Surge / Inflammation)
    if (this.surgeBranch) {
      const branchName =
        this.surgeBranch === 'top' ? 'UPPER' : this.surgeBranch === 'mid' ? 'CENTRAL' : 'LOWER';
      this.hudEventText.setText(`FLUID SURGE: ${branchName} HIGHWAY!`);
      this.hudEventText.setColor('#ffe375');
    } else if (this.activeBlocks.length > 0) {
      this.hudEventText.setText('INFLAMMATION ROADBLOCK — REROUTE!');
      this.hudEventText.setColor('#ff9666');
    } else {
      this.hudEventText.setText('');
    }

    // 2. Top-left Carried Antigen Badge + Score/Intel plate
    const carryW = compact ? 185 : 212;
    g.fillStyle(0x041a22, 0.86);
    const carryAccent = this.carrying ? ANTIGEN_DEFS[this.carrying].colorNum : 0x3a7a78;
    g.lineStyle(1.5, carryAccent, 0.85);
    g.fillRoundedRect(leftSafe, 10, carryW, 84, 12);
    g.strokeRoundedRect(leftSafe, 10, carryW, 84, 12);

    // Badge icon circle on left of card
    g.fillStyle(0x082730, 1);
    g.lineStyle(2, carryAccent, 0.9);
    g.fillCircle(leftSafe + 22, 38, 15);
    g.strokeCircle(leftSafe + 22, 38, 15);

    if (this.carrying) {
      const def = ANTIGEN_DEFS[this.carrying];
      this.drawAntigenShape(g, leftSafe + 22, 38, this.carrying, 9, def.colorNum);
      this.hudCarryLabel.setText(def.label);
      this.hudCarryLabel.setColor(def.colorHex);
      this.hudCarrySub.setText('Deliver to matching T-Cell');
    } else {
      this.hudCarryLabel.setText('NO ANTIGEN');
      this.hudCarryLabel.setColor('#d0f2ea');
      this.hudCarrySub.setText('Scoop at Wound Site');
    }

    this.hudScoreText.setText(`SCORE ${this.score}`);
    this.hudIntelText.setText(`INTEL ${this.saveData.intel}`);

    // 3. Bottom-center Dash Energy Bar
    const dashW = 154;
    const dx = w * 0.5 - dashW * 0.5;
    const dy = h - 30;
    g.fillStyle(0x041a22, 0.84);
    g.lineStyle(1.5, 0x26e8a8, 0.7);
    g.fillRoundedRect(dx, dy, dashW, 14, 7);
    g.strokeRoundedRect(dx, dy, dashW, 14, 7);
    const dashReady = this.dashEnergy >= 0.45;
    g.fillStyle(dashReady ? 0x3dffb8 : 0x5c8c88, 1);
    g.fillRoundedRect(dx + 3, dy + 3, Math.max(4, (dashW - 6) * this.dashEnergy), 8, 4);

    // 4. Minimap (top-right under buttons)
    this.renderMinimap(w, compact);

    // 5. Directional Objective Arrow near player pointing to Lymph Node (if carrying) or Wound Site
    this.renderDirectionalArrow(w, h);
  }

  private renderMinimap(w: number, compact: boolean): void {
    const mg = this.minimapGfx;
    mg.clear();
    if (!mg.visible) return;

    const mapW = compact ? 132 : 168;
    const mapH = Math.round((mapW * WORLD_H) / WORLD_W);
    const mx = w - mapW - 18;
    const my = 54;
    const sx = mapW / WORLD_W;
    const sy = mapH / WORLD_H;

    mg.fillStyle(0x041820, 0.86);
    mg.lineStyle(1.5, 0x25d9a0, 0.65);
    mg.fillRoundedRect(mx, my, mapW, mapH, 10);
    mg.strokeRoundedRect(mx, my, mapW, mapH, 10);

    // Draw vessels
    for (const seg of VESSEL_SEGMENTS) {
      const isSurge = this.surgeBranch !== null && seg.branch === this.surgeBranch;
      mg.lineStyle(isSurge ? 3 : 2, isSurge ? 0xffe066 : 0x16a87d, isSurge ? 1 : 0.72);
      mg.beginPath();
      mg.moveTo(mx + seg.ax * sx, my + seg.ay * sy);
      mg.lineTo(mx + seg.bx * sx, my + seg.by * sy);
      mg.strokePath();
    }

    // Active roadblocks on minimap
    for (const b of this.activeBlocks) {
      const bx = mx + ((b.segment.ax + b.segment.bx) * 0.5) * sx;
      const by = my + ((b.segment.ay + b.segment.by) * 0.5) * sy;
      mg.fillStyle(b.state === 'active' ? 0xff3b5c : 0xffaa33, 1);
      mg.fillCircle(bx, by, 4.5);
    }

    // Hubs
    mg.fillStyle(0xff6b57, 1);
    mg.fillCircle(mx + WOUND_HUB.x * sx, my + WOUND_HUB.y * sy, 5);
    mg.fillStyle(0x3dffb8, 1);
    mg.fillCircle(mx + LYMPH_HUB.x * sx, my + LYMPH_HUB.y * sy, 6);

    // Player dot
    mg.fillStyle(0xffffff, 1);
    mg.fillCircle(mx + this.playerX * sx, my + this.playerY * sy, 4);
  }

  private renderDirectionalArrow(w: number, h: number): void {
    const ag = this.navArrowGfx;
    ag.clear();

    let targetX = WOUND_HUB.x;
    let targetY = WOUND_HUB.y;
    let arrowColor = 0xff7b66;

    if (this.carrying) {
      const match = this.helperCells.find((c) => c.shape === this.carrying);
      targetX = match ? match.baseX : LYMPH_HUB.x;
      targetY = match ? match.baseY : LYMPH_HUB.y;
      arrowColor = ANTIGEN_DEFS[this.carrying].colorNum;
    }

    const dx = targetX - this.playerX;
    const dy = targetY - this.playerY;
    const dist = Math.hypot(dx, dy);
    if (dist < 220) return;

    const ang = Math.atan2(dy, dx);
    const orbitR = Math.min(w, h) * 0.24;
    const ax = w * 0.5 + Math.cos(ang) * orbitR;
    const ay = h * 0.5 + Math.sin(ang) * orbitR;

    const tipX = ax + Math.cos(ang) * 14;
    const tipY = ay + Math.sin(ang) * 14;
    const leftX = ax + Math.cos(ang + 2.4) * 11;
    const leftY = ay + Math.sin(ang + 2.4) * 11;
    const rightX = ax + Math.cos(ang - 2.4) * 11;
    const rightY = ay + Math.sin(ang - 2.4) * 11;

    ag.fillStyle(arrowColor, 0.92);
    ag.lineStyle(2, 0xffffff, 0.9);
    ag.beginPath();
    ag.moveTo(tipX, tipY);
    ag.lineTo(leftX, leftY);
    ag.lineTo(rightX, rightY);
    ag.closePath();
    ag.fillPath();
    ag.strokePath();
  }
}
