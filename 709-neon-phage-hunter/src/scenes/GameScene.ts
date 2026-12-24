import Phaser from 'phaser';
import EventEmitter from 'eventemitter3';
import { loadState, saveState } from '@pillowfort/web-kit/platform';
import {
  CurrentZone,
  GameScreen,
  HudSnapshot,
  LevelDef,
  RECEPTOR_ORDER,
  RECEPTORS,
  ReceptorType,
} from '../types';
import { LEVELS, WORLD_HEIGHT, WORLD_WIDTH } from '../levels';
import {
  MAX_LAUNCH_SPEED,
  MIN_LAUNCH_SPEED,
  simulateTrajectory,
  stepPhageKinematics,
} from '../physics';
import { gameAudio } from '../audio';

interface ActivePhage {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  receptor: ReceptorType;
  sprite: Phaser.GameObjects.Image;
  ring: Phaser.GameObjects.Graphics;
  trail: { x: number; y: number }[];
  bounces: number;
  age: number;
  state: 'flying' | 'docking' | 'done';
  dockTarget?: ActiveSuperbug;
  dockTimer: number;
  dockOffsetX: number;
  dockOffsetY: number;
  dockAngle: number;
}

interface ActiveSuperbug {
  id: number;
  baseX: number;
  baseY: number;
  x: number;
  y: number;
  radius: number;
  receptor: ReceptorType;
  adaptive: boolean;
  mismatchHits: number;
  evolved: boolean; // true = Phage-Resistant, Antibiotic-Vulnerable
  alive: boolean;
  infected: boolean;
  driftY: number;
  driftSpeed: number;
  phase: number;
  sprite: Phaser.GameObjects.Image;
  badgeContainer: Phaser.GameObjects.Container;
  badgeGraphics: Phaser.GameObjects.Graphics;
  badgeLabel: Phaser.GameObjects.Text;
  flashTimer: number;
}

interface ActiveHealthyCell {
  baseX: number;
  baseY: number;
  x: number;
  y: number;
  radius: number;
  driftY: number;
  phase: number;
  sprite: Phaser.GameObjects.Image;
  pulseTimer: number;
}

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: number;
  alpha: number;
  life: number;
  maxLife: number;
  rot: number;
  vrot: number;
  shape: 'tri' | 'sq' | 'hex' | 'dot';
}

interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: number;
  alpha: number;
  lineWidth: number;
  isAntibiotic?: boolean;
  hitBugIds?: Set<number>;
}

interface DepthParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: number;
  alpha: number;
}

export class GameScene extends Phaser.Scene {
  public readonly bus = new EventEmitter();

  public screen: GameScreen = 'title';
  public currentRoundIndex = 0;
  public score = 0;
  public highScore = 0;
  public lastSpeedBonus = 0;
  public isVictory = false;
  public selectedReceptor: ReceptorType = 'triangle';
  public antibioticCharge = 0;
  public floraTime = 45;
  public floraMaxTime = 45;

  public aimAngle = -0.32;
  public aimPower = 0.72; // 0..1

  private level!: LevelDef;
  private isDragging = false;
  private launchCooldown = 0;
  private nextEntityId = 1;
  private simTime = 0;
  private warningTimer = 0;
  private hudSyncTimer = 0;
  private isPaused = false;
  private padPrevFire = false;
  private padPrevLb = false;
  private padPrevRb = false;
  private padPrevAb = false;

  // Display layers
  private bgImage!: Phaser.GameObjects.Image;
  private depthGfx!: Phaser.GameObjects.Graphics;
  private currentGfx!: Phaser.GameObjects.Graphics;
  private aimGfx!: Phaser.GameObjects.Graphics;
  private trailGfx!: Phaser.GameObjects.Graphics;
  private fxGfx!: Phaser.GameObjects.Graphics;
  private launcherBase!: Phaser.GameObjects.Graphics;
  private launcherSprite!: Phaser.GameObjects.Image;
  private launcherBadge!: Phaser.GameObjects.Text;
  private roundBannerText!: Phaser.GameObjects.Text;

  // Active world entities
  private depthParticles: DepthParticle[] = [];
  private phages: ActivePhage[] = [];
  private superbugs: ActiveSuperbug[] = [];
  private healthyCells: ActiveHealthyCell[] = [];
  private particles: BurstParticle[] = [];
  private shockwaves: Shockwave[] = [];

  // Keyboard keys
  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
  private keys?: {
    w: Phaser.Input.Keyboard.Key;
    s: Phaser.Input.Keyboard.Key;
    a: Phaser.Input.Keyboard.Key;
    d: Phaser.Input.Keyboard.Key;
    q: Phaser.Input.Keyboard.Key;
    e: Phaser.Input.Keyboard.Key;
    f: Phaser.Input.Keyboard.Key;
    r: Phaser.Input.Keyboard.Key;
    one: Phaser.Input.Keyboard.Key;
    two: Phaser.Input.Keyboard.Key;
    three: Phaser.Input.Keyboard.Key;
    space: Phaser.Input.Keyboard.Key;
    enter: Phaser.Input.Keyboard.Key;
    shift: Phaser.Input.Keyboard.Key;
  };

  private resizeHandler = () => this.updateCameraLayout();

  constructor() {
    super({ key: 'GameScene' });
  }

  preload(): void {
    this.load.image('bg_micro', 'assets/backgrounds/micro_env.png');
    this.load.image('phage_base', 'assets/sprites/phage_base.png');
    this.load.image('bug_cyan', 'assets/sprites/bug_cyan.png');
    this.load.image('bug_magenta', 'assets/sprites/bug_magenta.png');
    this.load.image('bug_amber', 'assets/sprites/bug_amber.png');
    this.load.image('healthy_cell', 'assets/sprites/healthy_cell.png');
    this.load.image('launcher', 'assets/sprites/launcher.png');
  }

  create(): void {
    // Reset singleton scene state cleanly
    this.screen = 'title';
    this.currentRoundIndex = 0;
    this.score = 0;
    this.lastSpeedBonus = 0;
    this.isVictory = false;
    this.selectedReceptor = 'triangle';
    this.antibioticCharge = 0;
    this.isDragging = false;
    this.launchCooldown = 0;
    this.simTime = 0;
    this.warningTimer = 0;
    this.isPaused = false;

    this.cameras.main.setBackgroundColor('#06091a');

    // Background image scaled to cover virtual 1280x720 with slight bleed
    this.bgImage = this.add.image(WORLD_WIDTH * 0.5, WORLD_HEIGHT * 0.5, 'bg_micro');
    this.bgImage.setDisplaySize(WORLD_WIDTH + 160, WORLD_HEIGHT + 90);
    this.bgImage.setDepth(0);

    // Layered graphics objects
    this.depthGfx = this.add.graphics().setDepth(2);
    this.currentGfx = this.add.graphics().setDepth(4);
    this.trailGfx = this.add.graphics().setDepth(14);
    this.aimGfx = this.add.graphics().setDepth(15);
    this.launcherBase = this.add.graphics().setDepth(16);
    this.fxGfx = this.add.graphics().setDepth(30);

    // Launcher turret
    this.launcherSprite = this.add.image(135, 430, 'launcher').setDepth(18);
    this.launcherSprite.setScale(0.36);
    this.launcherSprite.setOrigin(0.42, 0.58);

    this.launcherBadge = this.add
      .text(135, 488, '▲ TRI', {
        fontFamily: 'Chakra Petch, sans-serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#22f2ff',
        stroke: '#06091a',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(20);

    // Floating round intro banner inside canvas
    this.roundBannerText = this.add
      .text(WORLD_WIDTH * 0.5, 118, '', {
        fontFamily: 'Chakra Petch, sans-serif',
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#eef4ff',
        stroke: '#06091a',
        strokeThickness: 5,
        align: 'center',
      })
      .setOrigin(0.5)
      .setDepth(35)
      .setAlpha(0);

    // Ambient bioluminescent particles
    this.initDepthParticles();

    // Load round 1 immediately behind the title screen so the world is alive on load
    this.loadRound(0, false);

    // Load persistent high score
    void loadState<number>('neon_phage_high_score', 0).then((val) => {
      if (Number.isFinite(val) && val > this.highScore) {
        this.highScore = val;
        this.emitHud();
      }
    });

    // Input & camera setup
    this.setupInput();
    this.updateCameraLayout();
    this.scale.on('resize', this.resizeHandler);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.resizeHandler);
    });

    this.bus.emit('ready');
    this.emitHud();
  }

  private initDepthParticles(): void {
    this.depthParticles = [];
    const palette = [0x22f2ff, 0xa855f7, 0x34f5b5, 0xff3df0];
    for (let i = 0; i < 42; i++) {
      this.depthParticles.push({
        x: Math.random() * WORLD_WIDTH,
        y: Math.random() * WORLD_HEIGHT,
        vx: 8 + Math.random() * 18,
        vy: (Math.random() - 0.5) * 14,
        r: 1.5 + Math.random() * 3.2,
        color: palette[i % palette.length],
        alpha: 0.16 + Math.random() * 0.34,
      });
    }
  }

  private setupInput(): void {
    if (this.input.keyboard) {
      this.cursors = this.input.keyboard.createCursorKeys();
      this.keys = {
        w: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
        s: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
        a: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
        d: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
        q: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.Q),
        e: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E),
        f: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.F),
        r: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.R),
        one: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ONE),
        two: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.TWO),
        three: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.THREE),
        space: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
        enter: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER),
        shift: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT),
      };

      this.keys.one.on('down', () => this.selectReceptor('triangle'));
      this.keys.two.on('down', () => this.selectReceptor('square'));
      this.keys.three.on('down', () => this.selectReceptor('hexagon'));
      this.keys.q.on('down', () => this.cycleReceptor(-1));
      this.keys.e.on('down', () => this.cycleReceptor(1));
      this.keys.f.on('down', () => this.triggerAntibiotic());
      this.keys.shift.on('down', () => this.triggerAntibiotic());
      this.keys.space.on('down', () => {
        if (this.screen === 'playing') this.launchCurrentPhage();
      });
      this.keys.enter.on('down', () => {
        if (this.screen === 'playing') this.launchCurrentPhage();
      });
      this.keys.r.on('down', () => {
        if (this.screen === 'playing') this.restartCurrentRound();
      });
    }

    // Mouse wheel cycles receptor
    this.input.on('wheel', (_pointer: Phaser.Input.Pointer, _gos: unknown, _dx: number, dy: number) => {
      if (this.screen !== 'playing') return;
      this.cycleReceptor(dy > 0 ? 1 : -1);
    });

    // Pointer drag-to-aim & release-to-launch
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      gameAudio.unlockAndStartBgm();
      if (this.screen !== 'playing' || this.isPaused) return;
      // Ignore clicks on HTML buttons
      const target = pointer.event?.target as HTMLElement | null;
      if (target && target !== this.game.canvas) return;
      this.isDragging = true;
      this.updateAimFromPointer(pointer);
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (!this.isDragging || this.screen !== 'playing' || this.isPaused) return;
      this.updateAimFromPointer(pointer);
    });

    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      if (!this.isDragging) return;
      this.isDragging = false;
      if (this.screen !== 'playing' || this.isPaused) return;
      this.updateAimFromPointer(pointer);
      this.launchCurrentPhage();
    });
  }

  private updateAimFromPointer(pointer: Phaser.Input.Pointer): void {
    const worldPt = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    const dx = worldPt.x - this.level.launcherX;
    const dy = worldPt.y - this.level.launcherY;
    const dist = Math.hypot(dx, dy);

    if (dist > 14) {
      let angle = Math.atan2(dy, dx);
      // Clamp firing arc to forward hemisphere (-80 deg to +80 deg)
      const maxArc = Phaser.Math.DegToRad(80);
      angle = Phaser.Math.Clamp(angle, -maxArc, maxArc);
      this.aimAngle = angle;
      this.aimPower = Phaser.Math.Clamp((dist - 40) / 420, 0.18, 1.0);
    }
  }

  public updateCameraLayout(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    if (!w || !h || !this.cameras?.main) return;

    const zoomX = w / WORLD_WIDTH;
    const zoomY = h / WORLD_HEIGHT;
    const zoom = Math.min(zoomX, zoomY);
    this.cameras.main.setZoom(zoom);
    this.cameras.main.centerOn(WORLD_WIDTH * 0.5, WORLD_HEIGHT * 0.5);
  }

  public startNewGame(): void {
    gameAudio.unlockAndStartBgm();
    this.score = 0;
    this.isVictory = false;
    this.currentRoundIndex = 0;
    this.screen = 'playing';
    this.loadRound(0, true);
    this.emitHud();
  }

  public startNextRound(): void {
    gameAudio.unlockAndStartBgm();
    if (this.isVictory || this.currentRoundIndex >= LEVELS.length - 1) {
      this.startNewGame();
      return;
    }
    this.currentRoundIndex += 1;
    this.screen = 'playing';
    this.loadRound(this.currentRoundIndex, true);
    this.emitHud();
  }

  public restartCurrentRound(): void {
    gameAudio.unlockAndStartBgm();
    this.screen = 'playing';
    this.loadRound(this.currentRoundIndex, true);
    this.emitHud();
  }

  public returnToTitle(): void {
    this.screen = 'title';
    this.loadRound(0, false);
    this.emitHud();
  }

  public selectReceptor(type: ReceptorType): void {
    if (this.selectedReceptor === type) return;
    this.selectedReceptor = type;
    if (this.screen === 'playing') {
      gameAudio.play('select', { volume: 0.55 });
    }
    this.updateLauncherBadge();
    this.emitHud();
  }

  public cycleReceptor(dir: 1 | -1): void {
    const idx = RECEPTOR_ORDER.indexOf(this.selectedReceptor);
    const next = (idx + dir + RECEPTOR_ORDER.length) % RECEPTOR_ORDER.length;
    this.selectReceptor(RECEPTOR_ORDER[next]);
  }

  private clearEntities(): void {
    for (const p of this.phages) {
      p.sprite.destroy();
      p.ring.destroy();
    }
    this.phages = [];

    for (const b of this.superbugs) {
      b.sprite.destroy();
      b.badgeContainer.destroy();
    }
    this.superbugs = [];

    for (const c of this.healthyCells) {
      c.sprite.destroy();
    }
    this.healthyCells = [];

    this.particles = [];
    this.shockwaves = [];
  }

  private loadRound(index: number, showBanner: boolean): void {
    this.clearEntities();
    this.level = LEVELS[Phaser.Math.Clamp(index, 0, LEVELS.length - 1)];
    this.floraMaxTime = this.level.floraTime;
    this.floraTime = this.level.floraTime;
    this.antibioticCharge = this.level.startingAntibioticCharge;
    this.launchCooldown = 0;
    this.warningTimer = 0;
    this.isDragging = false;

    // Position launcher
    this.launcherSprite.setPosition(this.level.launcherX, this.level.launcherY);
    this.launcherBadge.setPosition(this.level.launcherX, this.level.launcherY + 62);
    this.aimAngle = -0.42;
    this.aimPower = 0.72;

    // Default selected receptor to first superbug's receptor for instant clarity
    if (this.level.superbugs.length > 0) {
      this.selectedReceptor = this.level.superbugs[0].receptor;
    }
    this.updateLauncherBadge();

    // Spawn healthy flora cells
    for (const spec of this.level.healthyCells) {
      const sprite = this.add.image(spec.x, spec.y, 'healthy_cell').setDepth(10);
      const displaySize = spec.radius * 2.15;
      sprite.setDisplaySize(displaySize, displaySize);
      sprite.setAlpha(0.92);
      this.healthyCells.push({
        baseX: spec.x,
        baseY: spec.y,
        x: spec.x,
        y: spec.y,
        radius: spec.radius,
        driftY: spec.driftY ?? 10,
        phase: Math.random() * Math.PI * 2,
        sprite,
        pulseTimer: 0,
      });
    }

    // Spawn superbugs
    for (const spec of this.level.superbugs) {
      const meta = RECEPTORS[spec.receptor];
      const sprite = this.add.image(spec.x, spec.y, meta.spriteKey).setDepth(12);
      if (spec.receptor === 'triangle') {
        // bug_cyan is 256x128 (2:1 rod)
        sprite.setDisplaySize(108, 54);
      } else {
        sprite.setDisplaySize(86, 86);
      }

      const badgeGfx = this.add.graphics();
      const badgeLabel = this.add
        .text(0, 0, meta.symbol, {
          fontFamily: 'Chakra Petch, sans-serif',
          fontSize: '15px',
          fontStyle: 'bold',
          color: meta.colorHex,
          stroke: '#06091a',
          strokeThickness: 3,
        })
        .setOrigin(0.5);

      const badgeContainer = this.add.container(spec.x, spec.y - 54, [badgeGfx, badgeLabel]).setDepth(22);

      const bug: ActiveSuperbug = {
        id: this.nextEntityId++,
        baseX: spec.x,
        baseY: spec.y,
        x: spec.x,
        y: spec.y,
        radius: spec.receptor === 'triangle' ? 42 : 40,
        receptor: spec.receptor,
        adaptive: Boolean(spec.adaptive),
        mismatchHits: 0,
        evolved: false,
        alive: true,
        infected: false,
        driftY: spec.driftY ?? 14,
        driftSpeed: spec.driftSpeed ?? 1.4,
        phase: Math.random() * Math.PI * 2,
        sprite,
        badgeContainer,
        badgeGraphics: badgeGfx,
        badgeLabel,
        flashTimer: 0,
      };
      this.redrawBugBadge(bug);
      this.superbugs.push(bug);
    }

    if (showBanner) {
      this.showRoundBanner(`ROUND ${this.level.id}: ${this.level.name.toUpperCase()}\n${this.level.subtitle}`);
    } else {
      this.roundBannerText.setAlpha(0);
    }
  }

  private showRoundBanner(msg: string): void {
    this.tweens.killTweensOf(this.roundBannerText);
    this.roundBannerText.setText(msg);
    this.roundBannerText.setAlpha(1);
    this.roundBannerText.setY(156);
    this.tweens.add({
      targets: this.roundBannerText,
      alpha: 0,
      y: 142,
      delay: 2600,
      duration: 600,
      ease: 'Cubic.easeOut',
    });
  }

  private redrawBugBadge(bug: ActiveSuperbug): void {
    const g = bug.badgeGraphics;
    g.clear();
    if (bug.evolved) {
      g.fillStyle(0x221406, 0.92);
      g.lineStyle(2.5, 0xffb82e, 1);
      g.fillRoundedRect(-54, -14, 108, 28, 8);
      g.strokeRoundedRect(-54, -14, 108, 28, 8);
      bug.badgeLabel.setText('⚡ VULNERABLE');
      bug.badgeLabel.setColor('#ffd466');
      bug.badgeLabel.setFontSize('12px');
    } else {
      const meta = RECEPTORS[bug.receptor];
      g.fillStyle(0x090e26, 0.9);
      g.lineStyle(2, meta.colorNum, 0.95);
      const w = bug.adaptive ? 76 : 42;
      g.fillRoundedRect(-w * 0.5, -13, w, 26, 8);
      g.strokeRoundedRect(-w * 0.5, -13, w, 26, 8);
      bug.badgeLabel.setText(bug.adaptive ? `${meta.symbol} ADAPT` : meta.symbol);
      bug.badgeLabel.setColor(meta.colorHex);
      bug.badgeLabel.setFontSize(bug.adaptive ? '12px' : '15px');
    }
  }

  private updateLauncherBadge(): void {
    const meta = RECEPTORS[this.selectedReceptor];
    this.launcherBadge.setText(`${meta.symbol} ${meta.label.toUpperCase()}`);
    this.launcherBadge.setColor(meta.colorHex);
  }

  public launchAt(angleRad: number, powerRatio = 0.78): void {
    this.aimAngle = Phaser.Math.Clamp(angleRad, -Phaser.Math.DegToRad(80), Phaser.Math.DegToRad(80));
    this.aimPower = Phaser.Math.Clamp(powerRatio, 0.18, 1.0);
    this.launchCurrentPhage();
  }

  public launchCurrentPhage(): void {
    if (this.screen !== 'playing' || this.isPaused) return;
    if (this.launchCooldown > 0) return;

    // Limit active flying phages to 5 so screen stays clean
    const activeCount = this.phages.filter((p) => p.state === 'flying').length;
    if (activeCount >= 5) return;

    const speed = Phaser.Math.Linear(MIN_LAUNCH_SPEED, MAX_LAUNCH_SPEED, this.aimPower);
    const nozzleDist = 48;
    const startX = this.level.launcherX + Math.cos(this.aimAngle) * nozzleDist;
    const startY = this.level.launcherY + Math.sin(this.aimAngle) * nozzleDist;
    const vx = Math.cos(this.aimAngle) * speed;
    const vy = Math.sin(this.aimAngle) * speed;

    const sprite = this.add.image(startX, startY, 'phage_base').setDepth(17);
    sprite.setDisplaySize(54, 54);
    sprite.setRotation(this.aimAngle + Math.PI * 0.5);

    const ring = this.add.graphics().setDepth(16);

    this.phages.push({
      id: this.nextEntityId++,
      x: startX,
      y: startY,
      vx,
      vy,
      receptor: this.selectedReceptor,
      sprite,
      ring,
      trail: [{ x: startX, y: startY }],
      bounces: 0,
      age: 0,
      state: 'flying',
      dockTimer: 0,
      dockOffsetX: 0,
      dockOffsetY: 0,
      dockAngle: 0,
    });

    this.launchCooldown = 0.32;
    gameAudio.play('launch', { volume: 0.72 });

    // Launcher recoil kick
    this.tweens.killTweensOf(this.launcherSprite);
    this.launcherSprite.setPosition(
      this.level.launcherX - Math.cos(this.aimAngle) * 9,
      this.level.launcherY - Math.sin(this.aimAngle) * 9,
    );
    this.tweens.add({
      targets: this.launcherSprite,
      x: this.level.launcherX,
      y: this.level.launcherY,
      duration: 180,
      ease: 'Back.easeOut',
    });

    // Muzzle burst particles
    this.spawnBurst(startX, startY, RECEPTORS[this.selectedReceptor].colorNum, 7, 150);
  }

  public triggerAntibiotic(): void {
    if (this.screen !== 'playing' || this.isPaused) return;
    if (this.antibioticCharge < 100) return;

    this.antibioticCharge = 0;
    gameAudio.play('antibiotic', { volume: 0.85 });
    this.cameras.main.shake(220, 0.006);

    this.shockwaves.push({
      x: this.level.launcherX,
      y: this.level.launcherY,
      radius: 24,
      maxRadius: 1380,
      color: 0xffc83d,
      alpha: 0.95,
      lineWidth: 10,
      isAntibiotic: true,
      hitBugIds: new Set<number>(),
    });

    this.spawnFloatingText(this.level.launcherX + 90, this.level.launcherY - 56, '⚡ ANTIBIOTIC PULSE!', '#ffd466');
    this.emitHud();
  }

  public pauseGame(): void {
    this.isPaused = true;
  }

  public resumeGame(): void {
    this.isPaused = false;
  }

  public sim(seconds: number): void {
    const clamped = Phaser.Math.Clamp(seconds, 0, 15);
    const step = 1 / 60;
    let remaining = clamped;
    while (remaining > 0.0001) {
      const dt = Math.min(step, remaining);
      this.stepSimulation(dt);
      remaining -= dt;
    }
    this.renderDynamicLayers();
    this.emitHud();
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    if (!this.isPaused) {
      this.stepSimulation(dt);
    }
    this.renderDynamicLayers();
  }

  private pollKeyboardAndGamepad(dt: number): void {
    if (this.screen !== 'playing') return;

    // Keyboard aim adjustments
    const rotSpeed = 1.65;
    const pwrSpeed = 0.7;
    if (this.cursors?.up.isDown || this.keys?.w.isDown) {
      this.aimAngle = Math.max(-Phaser.Math.DegToRad(80), this.aimAngle - rotSpeed * dt);
    }
    if (this.cursors?.down.isDown || this.keys?.s.isDown) {
      this.aimAngle = Math.min(Phaser.Math.DegToRad(80), this.aimAngle + rotSpeed * dt);
    }
    if (this.cursors?.right.isDown || this.keys?.d.isDown) {
      this.aimPower = Math.min(1.0, this.aimPower + pwrSpeed * dt);
    }
    if (this.cursors?.left.isDown || this.keys?.a.isDown) {
      this.aimPower = Math.max(0.18, this.aimPower - pwrSpeed * dt);
    }

    // Hardware gamepad support
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = pads && pads[0];
    if (pad) {
      const ax = pad.axes[0] ?? 0;
      const ay = pad.axes[1] ?? 0;
      if (Math.abs(ay) > 0.2) {
        this.aimAngle = Phaser.Math.Clamp(
          this.aimAngle + ay * rotSpeed * dt,
          -Phaser.Math.DegToRad(80),
          Phaser.Math.DegToRad(80),
        );
      }
      if (Math.abs(ax) > 0.2) {
        this.aimPower = Phaser.Math.Clamp(this.aimPower + ax * pwrSpeed * dt, 0.18, 1.0);
      }
      const fireDown = Boolean(pad.buttons[0]?.pressed || pad.buttons[7]?.pressed);
      if (fireDown && !this.padPrevFire) this.launchCurrentPhage();
      this.padPrevFire = fireDown;

      const lbDown = Boolean(pad.buttons[4]?.pressed);
      if (lbDown && !this.padPrevLb) this.cycleReceptor(-1);
      this.padPrevLb = lbDown;

      const rbDown = Boolean(pad.buttons[5]?.pressed);
      if (rbDown && !this.padPrevRb) this.cycleReceptor(1);
      this.padPrevRb = rbDown;

      const abDown = Boolean(pad.buttons[2]?.pressed || pad.buttons[3]?.pressed);
      if (abDown && !this.padPrevAb) this.triggerAntibiotic();
      this.padPrevAb = abDown;
    }
  }

  private stepSimulation(dt: number): void {
    this.simTime += dt;
    if (this.launchCooldown > 0) this.launchCooldown = Math.max(0, this.launchCooldown - dt);

    this.pollKeyboardAndGamepad(dt);

    // Ambient depth particles
    for (const dp of this.depthParticles) {
      dp.x += dp.vx * dt;
      dp.y += dp.vy * dt + Math.sin(this.simTime * 0.8 + dp.x * 0.01) * 4 * dt;
      if (dp.x > WORLD_WIDTH + 10) dp.x = -10;
      if (dp.y < -10) dp.y = WORLD_HEIGHT + 10;
      if (dp.y > WORLD_HEIGHT + 10) dp.y = -10;
    }

    // Update healthy flora cells (gentle floating)
    for (const cell of this.healthyCells) {
      cell.y = cell.baseY + Math.sin(this.simTime * 1.1 + cell.phase) * cell.driftY;
      cell.sprite.setPosition(cell.x, cell.y);
      if (cell.pulseTimer > 0) {
        cell.pulseTimer = Math.max(0, cell.pulseTimer - dt);
        const s = 1 + Math.sin(cell.pulseTimer * Math.PI * 4) * 0.08;
        cell.sprite.setDisplaySize(cell.radius * 2.15 * s, cell.radius * 2.15 * s);
      }
    }

    // Update superbugs
    for (const bug of this.superbugs) {
      if (!bug.alive) continue;
      bug.y = bug.baseY + Math.sin(this.simTime * bug.driftSpeed + bug.phase) * bug.driftY;
      bug.sprite.setPosition(bug.x, bug.y);
      bug.badgeContainer.setPosition(bug.x, bug.y - (bug.receptor === 'triangle' ? 44 : 55));

      if (bug.flashTimer > 0) {
        bug.flashTimer = Math.max(0, bug.flashTimer - dt);
        if (bug.flashTimer <= 0) {
          if (bug.evolved) {
            bug.sprite.setTint(0xffc94d).setTintMode(Phaser.TintModes.MULTIPLY);
          } else {
            bug.sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
          }
        }
      }
    }

    // Launcher rotation
    this.launcherSprite.setRotation(this.aimAngle);

    // Update phages
    for (let i = this.phages.length - 1; i >= 0; i--) {
      const p = this.phages[i];
      p.age += dt;

      if (p.state === 'flying') {
        const pos = { x: p.x, y: p.y };
        const vel = { x: p.vx, y: p.vy };
        const wallBounce = stepPhageKinematics(pos, vel, dt, this.level.currents);
        p.x = pos.x;
        p.y = pos.y;
        p.vx = vel.x;
        p.vy = vel.y;

        if (wallBounce) {
          p.bounces += 1;
          gameAudio.play('bounce', { volume: 0.35, rate: 1.15 });
          this.spawnBurst(p.x, p.y, 0x8b5cf6, 5, 110);
        }

        p.sprite.setPosition(p.x, p.y);
        const heading = Math.atan2(p.vy, p.vx);
        p.sprite.setRotation(heading + Math.PI * 0.5);

        p.trail.push({ x: p.x, y: p.y });
        if (p.trail.length > 22) p.trail.shift();

        // Check collision with healthy flora cells (harmless elastic bounce!)
        for (const cell of this.healthyCells) {
          const dx = p.x - cell.x;
          const dy = p.y - cell.y;
          const minDist = cell.radius + 20;
          const distSq = dx * dx + dy * dy;
          if (distSq < minDist * minDist && distSq > 0.01) {
            const dist = Math.sqrt(distSq);
            const nx = dx / dist;
            const ny = dy / dist;
            p.x = cell.x + nx * (minDist + 2);
            p.y = cell.y + ny * (minDist + 2);
            const dot = p.vx * nx + p.vy * ny;
            if (dot < 0) {
              p.vx = (p.vx - 2 * dot * nx) * 0.92;
              p.vy = (p.vy - 2 * dot * ny) * 0.92;
            }
            cell.pulseTimer = 0.35;
            p.bounces += 1;
            gameAudio.play('bounce', { volume: 0.45, rate: 1.3 });
            this.shockwaves.push({
              x: cell.x,
              y: cell.y,
              radius: cell.radius * 0.9,
              maxRadius: cell.radius + 32,
              color: 0x34f5b5,
              alpha: 0.75,
              lineWidth: 3,
            });
            this.spawnFloatingText(cell.x, cell.y - cell.radius - 12, 'FLORA SAFE', '#34f5b5', 12);
          }
        }

        // Check collision with superbugs
        for (const bug of this.superbugs) {
          if (!bug.alive) continue;
          const dx = p.x - bug.x;
          const dy = p.y - bug.y;
          const hitDist = bug.radius + 20;
          if (dx * dx + dy * dy <= hitDist * hitDist) {
            this.handlePhageHitBug(p, bug);
            break;
          }
        }

        // Expire old or over-bounced phages
        if (p.age > 5.2 || p.bounces > 4) {
          this.spawnBurst(p.x, p.y, 0xa855f7, 6, 90);
          p.state = 'done';
        }
      } else if (p.state === 'docking' && p.dockTarget) {
        p.dockTimer += dt;
        const bug = p.dockTarget;
        if (!bug.alive) {
          p.state = 'done';
        } else {
          // Stay locked onto superbug surface while injecting DNA
          p.x = bug.x + p.dockOffsetX;
          p.y = bug.y + p.dockOffsetY;
          p.sprite.setPosition(p.x, p.y);
          p.sprite.setRotation(p.dockAngle);
          // Slight contractile pulse
          const pulse = 1 + Math.sin(p.dockTimer * 36) * 0.08;
          p.sprite.setDisplaySize(54 * pulse, 54 * (2 - pulse));

          if (p.dockTimer >= 0.46) {
            this.lyseSuperbug(bug, 'phage');
            p.state = 'done';
          }
        }
      }

      if (p.state === 'done') {
        p.sprite.destroy();
        p.ring.destroy();
        this.phages.splice(i, 1);
      }
    }

    // Update shockwaves (including Antibiotic Pulse wave)
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      const speed = sw.isAntibiotic ? 1450 : 280;
      sw.radius += speed * dt;
      const t = sw.radius / sw.maxRadius;
      sw.alpha = Math.max(0, 1 - t);

      if (sw.isAntibiotic && sw.hitBugIds) {
        for (const bug of this.superbugs) {
          if (!bug.alive || !bug.evolved || sw.hitBugIds.has(bug.id)) continue;
          const dist = Math.hypot(bug.x - sw.x, bug.y - sw.y);
          if (dist <= sw.radius + bug.radius * 0.5) {
            sw.hitBugIds.add(bug.id);
            this.lyseSuperbug(bug, 'antibiotic');
          }
        }
      }

      if (sw.radius >= sw.maxRadius) {
        this.shockwaves.splice(i, 1);
      }
    }

    // Update burst particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life += dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.96;
      pt.vy *= 0.96;
      pt.rot += pt.vrot * dt;
      pt.alpha = Math.max(0, 1 - pt.life / pt.maxLife);
      if (pt.life >= pt.maxLife) {
        this.particles.splice(i, 1);
      }
    }

    // Gameplay timer & passive antibiotic trickle (prevents softlock if all remaining bugs evolved)
    if (this.screen === 'playing') {
      this.floraTime = Math.max(0, this.floraTime - dt);

      // Gentle passive antibiotic charge trickle, boosted when vulnerable bugs exist
      const hasVulnerable = this.superbugs.some((b) => b.alive && b.evolved);
      const trickleRate = hasVulnerable ? 14 : 3.5;
      if (this.antibioticCharge < 100) {
        this.antibioticCharge = Math.min(100, this.antibioticCharge + trickleRate * dt);
      }

      if (this.floraTime <= 10 && this.floraTime > 0) {
        this.warningTimer -= dt;
        if (this.warningTimer <= 0) {
          this.warningTimer = 1.0;
          gameAudio.play('warning', { volume: 0.4 });
        }
      }

      if (this.floraTime <= 0) {
        this.triggerGameOver();
      } else {
        const aliveCount = this.superbugs.filter((b) => b.alive).length;
        if (aliveCount === 0) {
          this.triggerRoundClear();
        }
      }

      this.hudSyncTimer += dt;
      if (this.hudSyncTimer >= 0.08) {
        this.hudSyncTimer = 0;
        this.emitHud();
      }
    }
  }

  private handlePhageHitBug(p: ActivePhage, bug: ActiveSuperbug): void {
    // Already infected or evolved (phage-resistant)
    if (bug.evolved) {
      // Bounce off evolved bug and remind player to use Antibiotic Pulse
      this.deflectPhageOffBug(p, bug);
      gameAudio.play('bounce', { volume: 0.55, rate: 0.85 });
      this.spawnFloatingText(bug.x, bug.y - 36, 'RESISTANT! USE ⚡ PULSE', '#ffd466', 13);
      return;
    }

    if (!bug.infected && p.receptor === bug.receptor) {
      // MATCH! Dock tail fibers and initiate DNA injection
      bug.infected = true;
      p.state = 'docking';
      p.dockTarget = bug;
      p.dockTimer = 0;
      const angle = Math.atan2(p.y - bug.y, p.x - bug.x);
      const dockDist = bug.radius + 14;
      p.dockOffsetX = Math.cos(angle) * dockDist;
      p.dockOffsetY = Math.sin(angle) * dockDist;
      p.dockAngle = angle - Math.PI * 0.5;
      p.vx = 0;
      p.vy = 0;

      bug.flashTimer = 0.14;
      bug.sprite.setTint(0xd8b4fe).setTintMode(Phaser.TintModes.FILL);

      gameAudio.play('lock', { volume: 0.72 });
      gameAudio.play('inject', { volume: 0.65 });
      this.spawnFloatingText(bug.x, bug.y - 38, 'DNA INJECTING...', '#d8b4fe', 13);
      return;
    }

    // MISMATCH! Bounce off and possibly trigger Evolutionary Trade-Off
    this.deflectPhageOffBug(p, bug);
    bug.mismatchHits += 1;
    bug.flashTimer = 0.12;
    bug.sprite.setTint(0xff6b81).setTintMode(Phaser.TintModes.FILL);

    const shouldEvolve = bug.adaptive || bug.mismatchHits >= 2;
    if (shouldEvolve && !bug.evolved && !bug.infected) {
      bug.evolved = true;
      this.redrawBugBadge(bug);
      bug.sprite.setTint(0xffc94d).setTintMode(Phaser.TintModes.MULTIPLY);
      gameAudio.play('evolve', { volume: 0.78 });
      this.shockwaves.push({
        x: bug.x,
        y: bug.y,
        radius: 16,
        maxRadius: 95,
        color: 0xffb82e,
        alpha: 0.9,
        lineWidth: 4,
      });
      this.spawnFloatingText(bug.x, bug.y - 44, 'EVOLVED! ⚡ VULNERABLE', '#ffd466', 14);
      // Grant a burst of antibiotic charge so players can capitalize on the trade-off
      this.antibioticCharge = Math.min(100, this.antibioticCharge + 30);
      this.emitHud();
    } else {
      gameAudio.play('bounce', { volume: 0.52, rate: 0.95 });
      const needSym = RECEPTORS[bug.receptor].symbol;
      this.spawnFloatingText(bug.x, bug.y - 36, `MISMATCH · NEED ${needSym}`, '#ff8da1', 13);
    }
  }

  private deflectPhageOffBug(p: ActivePhage, bug: ActiveSuperbug): void {
    const dx = p.x - bug.x;
    const dy = p.y - bug.y;
    const dist = Math.max(1, Math.hypot(dx, dy));
    const nx = dx / dist;
    const ny = dy / dist;
    p.x = bug.x + nx * (bug.radius + 24);
    p.y = bug.y + ny * (bug.radius + 24);
    const dot = p.vx * nx + p.vy * ny;
    if (dot < 0) {
      p.vx = (p.vx - 2 * dot * nx) * 0.84;
      p.vy = (p.vy - 2 * dot * ny) * 0.84;
    }
    p.bounces += 1;
    this.spawnBurst(p.x, p.y, 0xff6b81, 6, 130);
  }

  private lyseSuperbug(bug: ActiveSuperbug, source: 'phage' | 'antibiotic'): void {
    if (!bug.alive) return;
    bug.alive = false;
    bug.sprite.setVisible(false);
    bug.badgeContainer.setVisible(false);

    const pts = source === 'antibiotic' ? 250 : 150;
    this.score += pts;
    if (this.score > this.highScore) {
      this.highScore = this.score;
      void saveState('neon_phage_high_score', this.highScore);
    }

    if (source === 'phage') {
      this.antibioticCharge = Math.min(100, this.antibioticCharge + 35);
    }

    const burstColor = source === 'antibiotic' ? 0xffc83d : RECEPTORS[bug.receptor].colorNum;
    this.spawnBurst(bug.x, bug.y, burstColor, 20, 260);
    this.spawnBurst(bug.x, bug.y, 0xd8b4fe, 10, 180);
    this.shockwaves.push({
      x: bug.x,
      y: bug.y,
      radius: 14,
      maxRadius: 120,
      color: burstColor,
      alpha: 0.95,
      lineWidth: 5,
    });

    gameAudio.play('burst', { volume: 0.78 });
    this.cameras.main.shake(120, 0.0045);

    const label = source === 'antibiotic' ? `TRADE-OFF +${pts}` : `LYSIS +${pts}`;
    this.spawnFloatingText(bug.x, bug.y - 12, label, source === 'antibiotic' ? '#ffd466' : '#22f2ff', 17);

    this.emitHud();
  }

  private spawnBurst(x: number, y: number, color: number, count: number, maxSpeed: number): void {
    const shapes: BurstParticle['shape'][] = ['tri', 'sq', 'hex', 'dot'];
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * maxSpeed;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 3.5 + Math.random() * 6,
        color,
        alpha: 1,
        life: 0,
        maxLife: 0.36 + Math.random() * 0.34,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 10,
        shape: shapes[i % shapes.length],
      });
    }
  }

  private spawnFloatingText(x: number, y: number, text: string, color: string, size = 15): void {
    const t = this.add
      .text(x, y, text, {
        fontFamily: 'Chakra Petch, sans-serif',
        fontSize: `${size}px`,
        fontStyle: 'bold',
        color,
        stroke: '#06091a',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(34);

    this.tweens.add({
      targets: t,
      y: y - 42,
      alpha: 0,
      duration: 900,
      ease: 'Cubic.easeOut',
      onComplete: () => t.destroy(),
    });
  }

  private triggerRoundClear(): void {
    if (this.screen !== 'playing') return;
    this.screen = 'roundclear';
    this.isDragging = false;
    this.lastSpeedBonus = Math.round(this.floraTime * 15);
    this.score += this.lastSpeedBonus;
    if (this.score > this.highScore) {
      this.highScore = this.score;
      void saveState('neon_phage_high_score', this.highScore);
    }
    this.isVictory = this.currentRoundIndex >= LEVELS.length - 1;
    gameAudio.play('round_clear', { volume: 0.85 });
    this.emitHud();
  }

  private triggerGameOver(): void {
    if (this.screen !== 'playing') return;
    this.screen = 'gameover';
    this.isDragging = false;
    if (this.score > this.highScore) {
      this.highScore = this.score;
      void saveState('neon_phage_high_score', this.highScore);
    }
    gameAudio.play('gameover', { volume: 0.8 });
    this.emitHud();
  }

  private renderDynamicLayers(): void {
    // 1. Depth particles
    this.depthGfx.clear();
    for (const dp of this.depthParticles) {
      this.depthGfx.fillStyle(dp.color, dp.alpha);
      this.depthGfx.fillCircle(dp.x, dp.y, dp.r);
    }

    // 2. Bloodstream Flow Currents
    this.currentGfx.clear();
    for (const c of this.level.currents) {
      this.drawCurrentZone(this.currentGfx, c);
    }

    // 3. Launcher mount & power ring
    this.launcherBase.clear();
    const lx = this.level.launcherX;
    const ly = this.level.launcherY;
    const recColor = RECEPTORS[this.selectedReceptor].colorNum;
    this.launcherBase.fillStyle(0x0b1230, 0.82);
    this.launcherBase.lineStyle(2, recColor, 0.75);
    this.launcherBase.fillCircle(lx, ly, 42);
    this.launcherBase.strokeCircle(lx, ly, 42);

    // Power arc around launcher
    this.launcherBase.lineStyle(4, recColor, 0.9);
    this.launcherBase.beginPath();
    this.launcherBase.arc(lx, ly, 50, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * this.aimPower);
    this.launcherBase.strokePath();

    // 4. Trajectory preview arc (visible during playing)
    this.aimGfx.clear();
    if (this.screen === 'playing') {
      const speed = Phaser.Math.Linear(MIN_LAUNCH_SPEED, MAX_LAUNCH_SPEED, this.aimPower);
      const startX = lx + Math.cos(this.aimAngle) * 48;
      const startY = ly + Math.sin(this.aimAngle) * 48;
      const pts = simulateTrajectory(
        startX,
        startY,
        Math.cos(this.aimAngle) * speed,
        Math.sin(this.aimAngle) * speed,
        this.level.currents,
        this.healthyCells,
        36,
        0.035,
      );
      for (let i = 0; i < pts.length; i++) {
        const frac = 1 - i / pts.length;
        const r = 2.4 + frac * 3.2;
        const alpha = (this.isDragging ? 0.92 : 0.52) * frac;
        this.aimGfx.fillStyle(recColor, alpha);
        this.aimGfx.fillCircle(pts[i].x, pts[i].y, r);
      }
    }

    // 5. Phage trails, receptor rings & DNA injection beams
    this.trailGfx.clear();
    for (const p of this.phages) {
      const col = RECEPTORS[p.receptor].colorNum;
      // Trail
      if (p.trail.length > 1) {
        for (let i = 1; i < p.trail.length; i++) {
          const frac = i / p.trail.length;
          this.trailGfx.lineStyle(1.5 + frac * 3.5, col, frac * 0.55);
          this.trailGfx.lineBetween(p.trail[i - 1].x, p.trail[i - 1].y, p.trail[i].x, p.trail[i].y);
        }
      }

      // Phage receptor halo
      p.ring.clear();
      p.ring.lineStyle(2.5, col, 0.9);
      p.ring.strokeCircle(p.x, p.y, 24);

      // DNA injection helix beam while docking
      if (p.state === 'docking' && p.dockTarget && p.dockTarget.alive) {
        const bx = p.dockTarget.x;
        const by = p.dockTarget.y;
        this.trailGfx.lineStyle(4, 0xd8b4fe, 0.95);
        this.trailGfx.lineBetween(p.x, p.y, bx, by);
        this.trailGfx.lineStyle(2, 0x22f2ff, 0.9);
        const segs = 7;
        for (let s = 0; s < segs; s++) {
          const t0 = s / segs;
          const t1 = (s + 1) / segs;
          const mx = Phaser.Math.Linear(p.x, bx, t0);
          const my = Phaser.Math.Linear(p.y, by, t0);
          const nx = Phaser.Math.Linear(p.x, bx, t1);
          const ny = Phaser.Math.Linear(p.y, by, t1);
          const wave = Math.sin(this.simTime * 35 + s * 1.6) * 7;
          this.trailGfx.lineBetween(mx, my + wave, nx, ny - wave);
        }
      }
    }

    // 6. Superbug special rings (adaptive / evolved) + shockwaves + burst particles
    this.fxGfx.clear();
    for (const bug of this.superbugs) {
      if (!bug.alive) continue;
      if (bug.evolved) {
        const pulse = 0.65 + 0.35 * Math.sin(this.simTime * 8);
        this.fxGfx.lineStyle(3, 0xffc83d, pulse);
        this.fxGfx.strokeCircle(bug.x, bug.y, bug.radius + 9);
        // Crosshair ticks
        const r1 = bug.radius + 4;
        const r2 = bug.radius + 16;
        for (let k = 0; k < 4; k++) {
          const a = (k * Math.PI) / 2 + this.simTime * 1.4;
          this.fxGfx.lineBetween(
            bug.x + Math.cos(a) * r1,
            bug.y + Math.sin(a) * r1,
            bug.x + Math.cos(a) * r2,
            bug.y + Math.sin(a) * r2,
          );
        }
      } else if (bug.adaptive) {
        this.fxGfx.lineStyle(2, 0xffb82e, 0.45);
        this.fxGfx.strokeCircle(bug.x, bug.y, bug.radius + 7);
      }
    }

    for (const sw of this.shockwaves) {
      this.fxGfx.lineStyle(sw.lineWidth, sw.color, sw.alpha);
      this.fxGfx.strokeCircle(sw.x, sw.y, sw.radius);
      if (sw.isAntibiotic) {
        this.fxGfx.lineStyle(3, 0x22f2ff, sw.alpha * 0.75);
        this.fxGfx.strokeCircle(sw.x, sw.y, Math.max(4, sw.radius - 18));
      }
    }

    for (const pt of this.particles) {
      this.fxGfx.fillStyle(pt.color, pt.alpha);
      if (pt.shape === 'dot') {
        this.fxGfx.fillCircle(pt.x, pt.y, pt.size * 0.7);
      } else if (pt.shape === 'sq') {
        this.fxGfx.fillRect(pt.x - pt.size * 0.5, pt.y - pt.size * 0.5, pt.size, pt.size);
      } else {
        const sides = pt.shape === 'tri' ? 3 : 6;
        this.fxGfx.beginPath();
        for (let s = 0; s < sides; s++) {
          const a = pt.rot + (s * Math.PI * 2) / sides;
          const px = pt.x + Math.cos(a) * pt.size;
          const py = pt.y + Math.sin(a) * pt.size;
          if (s === 0) this.fxGfx.moveTo(px, py);
          else this.fxGfx.lineTo(px, py);
        }
        this.fxGfx.closePath();
        this.fxGfx.fillPath();
      }
    }
  }

  private drawCurrentZone(g: Phaser.GameObjects.Graphics, c: CurrentZone): void {
    if (c.kind === 'stream') {
      const left = c.x - c.width * 0.5;
      const top = c.y - c.height * 0.5;
      g.fillStyle(0x164e7a, 0.22);
      g.lineStyle(1.5, 0x22f2ff, 0.32);
      g.fillRoundedRect(left, top, c.width, c.height, 20);
      g.strokeRoundedRect(left, top, c.width, c.height, 20);

      // Animated directional chevrons along flow vector
      const mag = Math.max(1, Math.hypot(c.ax, c.ay));
      const ux = c.ax / mag;
      const uy = c.ay / mag;
      const px = -uy;
      const py = ux;

      const cols = Math.max(2, Math.floor(c.width / 75));
      const rows = Math.max(2, Math.floor(c.height / 75));
      const flowShift = (this.simTime * 72) % 64;

      g.lineStyle(2, 0x22f2ff, 0.55);
      for (let ix = 0; ix < cols; ix++) {
        for (let iy = 0; iy < rows; iy++) {
          const bx = left + ((ix + 0.5) / cols) * c.width;
          const by = top + ((iy + 0.5) / rows) * c.height;
          const offset = ((flowShift + (ix + iy) * 19) % 64) - 32;
          const cx = bx + ux * offset;
          const cy = by + uy * offset;
          if (cx < left + 12 || cx > left + c.width - 12 || cy < top + 12 || cy > top + c.height - 12) continue;

          // Draw chevron
          const tipX = cx + ux * 8;
          const tipY = cy + uy * 8;
          const w1X = cx - ux * 5 + px * 7;
          const w1Y = cy - uy * 5 + py * 7;
          const w2X = cx - ux * 5 - px * 7;
          const w2Y = cy - uy * 5 - py * 7;
          g.lineBetween(w1X, w1Y, tipX, tipY);
          g.lineBetween(w2X, w2Y, tipX, tipY);
        }
      }
    } else {
      // Vortex swirl zone
      g.fillStyle(0x2e1065, 0.22);
      g.lineStyle(1.5, 0xa855f7, 0.36);
      g.fillCircle(c.x, c.y, c.radius);
      g.strokeCircle(c.x, c.y, c.radius);

      const dir = c.swirl >= 0 ? 1 : -1;
      const baseRot = this.simTime * 1.7 * dir;
      for (let ring = 1; ring <= 3; ring++) {
        const rr = (c.radius * ring) / 3.4;
        const alpha = 0.25 + (ring / 3) * 0.35;
        g.lineStyle(2, ring % 2 === 0 ? 0x22f2ff : 0xc084fc, alpha);
        for (let arm = 0; arm < 3; arm++) {
          const startA = baseRot + arm * ((Math.PI * 2) / 3) + ring * 0.5;
          const endA = startA + 0.9 * dir;
          g.beginPath();
          g.arc(c.x, c.y, rr, Math.min(startA, endA), Math.max(startA, endA));
          g.strokePath();
        }
      }
    }
  }

  public getHudSnapshot(): HudSnapshot {
    const aliveBugs = this.superbugs.filter((b) => b.alive);
    return {
      screen: this.screen,
      round: this.currentRoundIndex + 1,
      totalRounds: LEVELS.length,
      roundName: this.level?.name ?? 'Vascular Entry',
      bugsRemaining: aliveBugs.length,
      vulnerableBugs: aliveBugs.filter((b) => b.evolved).length,
      floraTime: this.floraTime,
      floraMaxTime: this.floraMaxTime,
      score: this.score,
      highScore: this.highScore,
      selectedReceptor: this.selectedReceptor,
      antibioticCharge: this.antibioticCharge,
      lastSpeedBonus: this.lastSpeedBonus,
      isVictory: this.isVictory,
      muted: gameAudio.isMuted(),
    };
  }

  private emitHud(): void {
    this.bus.emit('hud', this.getHudSnapshot());
  }
}
