import Phaser from 'phaser';
import {
  THERMAL,
  TOTAL_CAMPAIGN_WAVES,
  clamp,
  getBacteriaRepMult,
  getHydrationDelta,
  getImmuneSpeedMult,
  getMetabolicDelta,
  getThermalZone,
  getWaveDef,
} from '../config';
import type { SoundController } from '../audio';
import type { BacteriaKind, GameScreen, HudSnapshot } from '../types';

interface ImmuneEntity {
  sprite: Phaser.GameObjects.Image;
  x: number;
  y: number;
  vx: number;
  vy: number;
  orbitAngle: number;
  attackCooldown: number;
  dashTimer: number;
}

interface BacteriaEntity {
  id: number;
  kind: BacteriaKind;
  sprite: Phaser.GameObjects.Image;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  radius: number;
  repProgress: number;
  repDuration: number;
  wobblePhase: number;
  flashTimer: number;
  siphoned: boolean;
}

interface SweatBeadEntity {
  id: number;
  sprite: Phaser.GameObjects.Image;
  x: number;
  y: number;
  age: number;
  maxAge: number;
  pulsePhase: number;
}

interface ParticleMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: number;
  alpha: number;
}

interface FloatingLabel {
  text: Phaser.GameObjects.Text;
  vy: number;
  life: number;
  maxLife: number;
}

interface ShockwaveRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: number;
  life: number;
  maxLife: number;
}

export class ArenaScene extends Phaser.Scene {
  private sfx!: SoundController;
  private onHudUpdate!: (snap: HudSnapshot) => void;
  private onReady!: () => void;

  // Layout metrics
  private viewW = 1280;
  private viewH = 720;
  private cx = 600;
  private cy = 360;
  private arenaScale = 1;
  private coreRadius = 48;

  // Visual layers
  private bgImage!: Phaser.GameObjects.Image;
  private coreSprite!: Phaser.GameObjects.Image;
  private fxBackGfx!: Phaser.GameObjects.Graphics;
  private fxFrontGfx!: Phaser.GameObjects.Graphics;
  private vignetteGfx!: Phaser.GameObjects.Graphics;

  // Game state
  public screen: GameScreen = 'title';
  public score = 0;
  public kills = 0;
  public wave = 1;
  public endless = false;
  public coreTemp: number = THERMAL.BASE_TEMP;
  public targetTemp: number = THERMAL.BASE_TEMP;
  public peakTemp: number = THERMAL.BASE_TEMP;
  public energy = 100;
  public hydration = 100;
  public metabolicCrash = false;
  public feverBreakTimer = 0;
  public feverBreakCooldown = 0;
  public endReason = '';
  public paused = false;

  // Wave spawner state
  private spawnQueue: BacteriaKind[] = [];
  private spawnTimer = 0;
  private waveClearDelay = 0;
  private nextEntityId = 1;

  // Entities
  private immuneCells: ImmuneEntity[] = [];
  private bacteria: BacteriaEntity[] = [];
  private sweatBeads: SweatBeadEntity[] = [];
  private motes: ParticleMote[] = [];
  private ambientDust: { x: number; y: number; vx: number; vy: number; r: number; a: number }[] = [];
  private floatingLabels: FloatingLabel[] = [];
  private shockwaves: ShockwaveRing[] = [];

  // Input & Siphon state
  private pointerDown = false;
  private pointerX = 0;
  private pointerY = 0;
  private siphoningCount = 0;
  private siphonSfxTimer = 0;
  private alarmSfxTimer = 0;
  private sweatSpawnTimer = 2.0;
  private elapsedTime = 0;
  private hudEmitAccum = 0;
  private bannerOverrideText = '';
  private bannerOverrideTone: 'normal' | 'danger' | 'cool' = 'normal';
  private bannerOverrideTimer = 0;

  // Keyboard state
  private keys?: {
    up: Phaser.Input.Keyboard.Key;
    down: Phaser.Input.Keyboard.Key;
    w: Phaser.Input.Keyboard.Key;
    s: Phaser.Input.Keyboard.Key;
    a: Phaser.Input.Keyboard.Key;
    d: Phaser.Input.Keyboard.Key;
    left: Phaser.Input.Keyboard.Key;
    right: Phaser.Input.Keyboard.Key;
    space: Phaser.Input.Keyboard.Key;
    e: Phaser.Input.Keyboard.Key;
  };
  private keyDialAccum = 0;
  private gamepadBreakLatch = false;

  constructor() {
    super({ key: 'ArenaScene' });
  }

  configure(sfx: SoundController, onHudUpdate: (snap: HudSnapshot) => void, onReady: () => void): void {
    this.sfx = sfx;
    this.onHudUpdate = onHudUpdate;
    this.onReady = onReady;
  }

  preload(): void {
    this.load.image('tissue_arena', 'assets/backgrounds/tissue_arena.png');
    this.load.image('hypothalamus_node', 'assets/sprites/hypothalamus_node.png');
    this.load.image('immune_cell', 'assets/sprites/immune_cell.png');
    this.load.image('bacteria_coccus', 'assets/sprites/bacteria_coccus.png');
    this.load.image('bacteria_bacillus', 'assets/sprites/bacteria_bacillus.png');
    this.load.image('sweat_bead', 'assets/sprites/sweat_bead.png');
  }

  create(): void {
    // Reset per-scene arrays cleanly
    this.immuneCells = [];
    this.bacteria = [];
    this.sweatBeads = [];
    this.motes = [];
    this.floatingLabels = [];
    this.shockwaves = [];
    this.ambientDust = [];

    this.bgImage = this.add.image(0, 0, 'tissue_arena').setOrigin(0.5, 0.5).setDepth(0);
    this.fxBackGfx = this.add.graphics().setDepth(2);

    this.coreSprite = this.add.image(0, 0, 'hypothalamus_node').setOrigin(0.5, 0.5).setDepth(4);
    this.fxFrontGfx = this.add.graphics().setDepth(18);
    this.vignetteGfx = this.add.graphics().setDepth(22);

    this.updateLayout(this.scale.width, this.scale.height);

    // Seed ambient bloodstream motes
    for (let i = 0; i < 32; i++) {
      this.ambientDust.push({
        x: Math.random() * this.viewW,
        y: Math.random() * this.viewH,
        vx: (Math.random() - 0.5) * 18,
        vy: (Math.random() - 0.5) * 18,
        r: 1.5 + Math.random() * 2.5,
        a: 0.14 + Math.random() * 0.24,
      });
    }

    // Spawn initial orbiting immune cells for live title background
    this.spawnImmuneCells(5);

    // Input listeners
    this.input.on('pointerdown', this.handlePointerDown, this);
    this.input.on('pointermove', this.handlePointerMove, this);
    this.input.on('pointerup', this.handlePointerUp, this);
    this.input.on('pointerupoutside', this.handlePointerUp, this);

    if (this.input.keyboard) {
      this.keys = {
        up: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.UP),
        down: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.DOWN),
        w: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
        s: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
        a: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
        d: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
        left: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT),
        right: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT),
        space: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
        e: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E),
      };
      this.keys.space.on('down', () => {
        if (this.screen === 'playing') this.triggerFeverBreak();
      });
      this.keys.e.on('down', () => {
        if (this.screen === 'playing') this.triggerFeverBreak();
      });
    }

    this.scale.on('resize', this.handleResize, this);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.handleResize, this);
      this.input.off('pointerdown', this.handlePointerDown, this);
      this.input.off('pointermove', this.handlePointerMove, this);
      this.input.off('pointerup', this.handlePointerUp, this);
      this.input.off('pointerupoutside', this.handlePointerUp, this);
    });

    this.emitHud();
    this.onReady();
  }

  private handleResize(gameSize: Phaser.Structs.Size): void {
    this.updateLayout(gameSize.width, gameSize.height);
  }

  private updateLayout(width: number, height: number): void {
    this.viewW = Math.max(320, width);
    this.viewH = Math.max(240, height);
    // Offset arena center slightly left during play to give the thermostat dock clean breathing room
    const rightOffset = this.screen === 'playing' ? Math.min(46, this.viewW * 0.045) : 0;
    this.cx = this.viewW * 0.5 - rightOffset;
    this.cy = this.viewH * 0.5 + 8;

    const minDim = Math.min(this.viewW, this.viewH);
    this.arenaScale = clamp(minDim / 720, 0.54, 1.15);
    this.coreRadius = 46 * this.arenaScale;

    if (this.bgImage) {
      this.bgImage.setPosition(this.viewW * 0.5, this.viewH * 0.5);
      const scaleX = this.viewW / 2048;
      const scaleY = this.viewH / 1024;
      this.bgImage.setScale(Math.max(scaleX, scaleY) * 1.04);
    }

    if (this.coreSprite) {
      this.coreSprite.setPosition(this.cx, this.cy);
      this.coreSprite.setScale(0.42 * this.arenaScale);
    }

    for (const ic of this.immuneCells) {
      ic.sprite.setScale(0.2 * this.arenaScale);
    }
    for (const b of this.bacteria) {
      const baseScale = b.kind === 'coccus' ? 0.21 : 0.25;
      b.sprite.setScale(baseScale * this.arenaScale);
      b.radius = (b.kind === 'coccus' ? 23 : 22) * this.arenaScale;
    }
    for (const sb of this.sweatBeads) {
      sb.sprite.setScale(0.2 * this.arenaScale);
    }
  }

  startNewGame(): void {
    this.sfx.unlockAndStartBgm();
    this.clearDynamicEntities();

    this.screen = 'playing';
    this.score = 0;
    this.kills = 0;
    this.wave = 1;
    this.endless = false;
    this.coreTemp = THERMAL.BASE_TEMP;
    this.targetTemp = THERMAL.BASE_TEMP;
    this.peakTemp = THERMAL.BASE_TEMP;
    this.energy = 100;
    this.hydration = 100;
    this.metabolicCrash = false;
    this.feverBreakTimer = 0;
    this.feverBreakCooldown = 0;
    this.waveClearDelay = 0;
    this.sweatSpawnTimer = 2.0;
    this.pointerDown = false;
    this.siphoningCount = 0;
    this.endReason = '';
    this.paused = false;

    this.updateLayout(this.viewW, this.viewH);
    this.spawnImmuneCells(5);
    this.beginWave(1);
    this.showBanner('WAVE 1 — DIAL 38–39°C TO BOOST IMMUNITY', 'normal', 3.0);
    this.emitHud();
  }

  continueEndless(): void {
    this.sfx.unlockAndStartBgm();
    this.screen = 'playing';
    this.endless = true;
    this.wave += 1;
    this.hydration = Math.min(100, this.hydration + 25);
    this.energy = Math.min(100, this.energy + 30);
    this.beginWave(this.wave);
    this.showBanner(`ENDLESS WAVE ${this.wave} INCOMING`, 'normal', 2.6);
    this.emitHud();
  }

  setTargetTemp(temp: number, playClick = true): void {
    const clamped = clamp(Math.round(temp * 10) / 10, THERMAL.MIN_TEMP, THERMAL.MAX_TEMP);
    if (Math.abs(clamped - this.targetTemp) >= 0.05) {
      this.targetTemp = clamped;
      if (playClick && this.screen === 'playing') {
        const pitch = 0.85 + ((clamped - THERMAL.MIN_TEMP) / (THERMAL.MAX_TEMP - THERMAL.MIN_TEMP)) * 0.45;
        this.sfx.play('dial_click', { volume: 0.35, rate: pitch, minGapMs: 45 });
      }
      this.emitHud();
    }
  }

  nudgeTargetTemp(delta: number): void {
    if (this.screen !== 'playing') return;
    this.setTargetTemp(this.targetTemp + delta, true);
  }

  triggerFeverBreak(isEmergency = false): boolean {
    if (this.screen !== 'playing') return false;
    if (!isEmergency) {
      if (this.feverBreakTimer > 0 || this.feverBreakCooldown > 0) return false;
      if (this.coreTemp < THERMAL.FEVER_BREAK_MIN_TEMP) return false;
    }

    this.targetTemp = THERMAL.BASE_TEMP;
    this.coreTemp = Math.max(THERMAL.BASE_TEMP, this.coreTemp - 2.6);
    this.feverBreakTimer = THERMAL.FEVER_BREAK_STUN;
    this.feverBreakCooldown = THERMAL.FEVER_BREAK_COOLDOWN;
    this.metabolicCrash = false;
    this.hydration = Math.min(100, this.hydration + 10);

    // Push bacteria outward in a cooling shockwave
    const pushDist = 105 * this.arenaScale;
    for (const b of this.bacteria) {
      const dx = b.x - this.cx;
      const dy = b.y - this.cy;
      const dist = Math.hypot(dx, dy) || 1;
      b.x += (dx / dist) * pushDist;
      b.y += (dy / dist) * pushDist;
      b.repProgress = Math.max(0, b.repProgress - 0.25);
    }

    this.shockwaves.push({
      x: this.cx,
      y: this.cy,
      radius: this.coreRadius * 0.8,
      maxRadius: Math.min(this.viewW, this.viewH) * 0.56,
      color: 0x4ce8d8,
      life: 0.7,
      maxLife: 0.7,
    });

    this.cameras.main.shake(220, 0.008);
    this.sfx.play('fever_break', { volume: 0.75 });
    this.spawnFloatingText(this.cx, this.cy - 45 * this.arenaScale, 'FEVER BREAK!', '#7cf5ea', 20);
    this.showBanner(
      isEmergency
        ? 'EMERGENCY FEVER BREAK — IMMUNE CELLS STUNNED!'
        : 'FEVER BREAK — TEMP PLUMMETING, IMMUNITY STUNNED',
      'cool',
      2.6
    );
    this.emitHud();
    return true;
  }

  private clearDynamicEntities(): void {
    for (const ic of this.immuneCells) ic.sprite.destroy();
    for (const b of this.bacteria) b.sprite.destroy();
    for (const sb of this.sweatBeads) sb.sprite.destroy();
    for (const fl of this.floatingLabels) fl.text.destroy();
    this.immuneCells = [];
    this.bacteria = [];
    this.sweatBeads = [];
    this.motes = [];
    this.floatingLabels = [];
    this.shockwaves = [];
  }

  private spawnImmuneCells(count: number): void {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * (this.immuneCells.length + i)) / Math.max(5, this.immuneCells.length + count);
      const r = (90 + (i % 2) * 32) * this.arenaScale;
      const x = this.cx + Math.cos(angle) * r;
      const y = this.cy + Math.sin(angle) * r;
      const sprite = this.add.image(x, y, 'immune_cell').setOrigin(0.5, 0.5).setDepth(10);
      sprite.setScale(0.2 * this.arenaScale);
      this.immuneCells.push({
        sprite,
        x,
        y,
        vx: 0,
        vy: 0,
        orbitAngle: angle,
        attackCooldown: 0,
        dashTimer: 0,
      });
    }
  }

  private beginWave(waveNum: number): void {
    const def = getWaveDef(waveNum);
    this.spawnQueue = [];
    for (let i = 0; i < def.coccusCount; i++) this.spawnQueue.push('coccus');
    for (let i = 0; i < def.bacillusCount; i++) this.spawnQueue.push('bacillus');
    // Interleave coccus and bacillus deterministically
    for (let i = this.spawnQueue.length - 1; i > 0; i--) {
      const j = (i * 7 + waveNum * 3) % (i + 1);
      const tmp = this.spawnQueue[i];
      this.spawnQueue[i] = this.spawnQueue[j];
      this.spawnQueue[j] = tmp;
    }
    this.spawnTimer = 0.55;
  }

  private spawnBacterium(kind: BacteriaKind, x?: number, y?: number): void {
    const def = getWaveDef(this.wave);
    let sx = x;
    let sy = y;
    if (sx === undefined || sy === undefined) {
      const angle = Math.random() * Math.PI * 2;
      const rx = (this.viewW * 0.48 - 44);
      const ry = (this.viewH * 0.47 - 24);
      sx = clamp(this.cx + Math.cos(angle) * rx, 36, this.viewW - 120);
      sy = clamp(this.cy + Math.sin(angle) * ry, 76, this.viewH - 46);
    }

    const key = kind === 'coccus' ? 'bacteria_coccus' : 'bacteria_bacillus';
    const sprite = this.add.image(sx, sy, key).setOrigin(0.5, 0.5).setDepth(8);
    const baseScale = kind === 'coccus' ? 0.21 : 0.25;
    sprite.setScale(baseScale * this.arenaScale);

    const baseHp = kind === 'coccus' ? 46 : 64;
    const maxHp = Math.round(baseHp * def.hpScale);

    this.bacteria.push({
      id: this.nextEntityId++,
      kind,
      sprite,
      x: sx,
      y: sy,
      vx: 0,
      vy: 0,
      hp: maxHp,
      maxHp,
      radius: (kind === 'coccus' ? 23 : 22) * this.arenaScale,
      repProgress: Math.random() * 0.22,
      repDuration: kind === 'coccus' ? 11.5 : 14.5,
      wobblePhase: Math.random() * Math.PI * 2,
      flashTimer: 0,
      siphoned: false,
    });
  }

  private spawnSweatBead(): void {
    if (this.sweatBeads.length >= 6) return;
    // Place along outer edges, avoiding the right thermostat dock and top-left host menu
    const edge = Math.floor(Math.random() * 4);
    let x = 0;
    let y = 0;
    const padX = 52;
    const padRight = 132;
    const padTop = 94;
    const padBottom = 86;

    if (edge === 0) {
      // Top edge
      x = padX + Math.random() * Math.max(80, this.viewW - padX - padRight);
      y = padTop + Math.random() * 24;
    } else if (edge === 1) {
      // Bottom edge
      x = padX + Math.random() * Math.max(80, this.viewW - padX - padRight);
      y = this.viewH - padBottom - Math.random() * 24;
    } else if (edge === 2) {
      // Left edge
      x = padX + Math.random() * 26;
      y = padTop + Math.random() * Math.max(80, this.viewH - padTop - padBottom);
    } else {
      // Inner-right edge (just left of thermostat dock)
      x = this.viewW - padRight - Math.random() * 24;
      y = padTop + Math.random() * Math.max(80, this.viewH - padTop - padBottom);
    }

    const sprite = this.add.image(x, y, 'sweat_bead').setOrigin(0.5, 0.5).setDepth(15);
    sprite.setScale(0.2 * this.arenaScale);
    this.sweatBeads.push({
      id: this.nextEntityId++,
      sprite,
      x,
      y,
      age: 0,
      maxAge: 8.5,
      pulsePhase: Math.random() * Math.PI * 2,
    });
  }

  private tryPopSweatBead(x: number, y: number): boolean {
    const hitRadius = Math.max(38, 44 * this.arenaScale);
    for (let i = this.sweatBeads.length - 1; i >= 0; i--) {
      const sb = this.sweatBeads[i];
      if (Math.hypot(sb.x - x, sb.y - y) <= hitRadius) {
        sb.sprite.destroy();
        this.sweatBeads.splice(i, 1);

        this.coreTemp = Math.max(THERMAL.MIN_TEMP, this.coreTemp - 0.38);
        if (this.targetTemp > 39.4) {
          this.targetTemp = Math.max(39.0, Math.round((this.targetTemp - 0.2) * 10) / 10);
        }
        this.hydration = Math.min(100, this.hydration + 5.5);
        this.energy = Math.min(100, this.energy + 5);
        this.score += 25;

        this.sfx.play('sweat_pop', { volume: 0.65, jitter: 0.08 });
        this.spawnBurst(sb.x, sb.y, 0x4ce8d8, 8);
        this.spawnBurst(sb.x, sb.y, 0xffb347, 5);
        this.spawnFloatingText(sb.x, sb.y - 12, '-0.4°C  +5 HYD', '#7cf5ea', 14);
        this.shockwaves.push({
          x: sb.x,
          y: sb.y,
          radius: 10,
          maxRadius: 52 * this.arenaScale,
          color: 0xffb347,
          life: 0.35,
          maxLife: 0.35,
        });
        return true;
      }
    }
    return false;
  }

  private handlePointerDown(pointer: Phaser.Input.Pointer): void {
    if (this.screen !== 'playing') return;
    this.sfx.unlockAndStartBgm();
    this.pointerX = pointer.x;
    this.pointerY = pointer.y;

    // First check if tapping an orange Thermal Sweat Bead
    if (this.tryPopSweatBead(pointer.x, pointer.y)) {
      return;
    }

    // Otherwise start Parasitic Siphon at pointer
    this.pointerDown = true;
  }

  private handlePointerMove(pointer: Phaser.Input.Pointer): void {
    this.pointerX = pointer.x;
    this.pointerY = pointer.y;
  }

  private handlePointerUp(): void {
    this.pointerDown = false;
  }

  private showBanner(text: string, tone: 'normal' | 'danger' | 'cool', duration: number): void {
    this.bannerOverrideText = text;
    this.bannerOverrideTone = tone;
    this.bannerOverrideTimer = duration;
  }

  private spawnBurst(x: number, y: number, color: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 120;
      this.motes.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7,
        size: 2.5 + Math.random() * 3.5,
        color,
        alpha: 0.95,
      });
    }
  }

  private spawnFloatingText(x: number, y: number, label: string, color: string, size = 14): void {
    const text = this.add
      .text(x, y, label, {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: `${size}px`,
        fontStyle: 'bold',
        color,
        stroke: '#16060b',
        strokeThickness: 4,
      })
      .setOrigin(0.5, 0.5)
      .setDepth(24);

    this.floatingLabels.push({
      text,
      vy: -38,
      life: 0.9,
      maxLife: 0.9,
    });
  }

  update(_time: number, delta: number): void {
    if (this.paused) return;
    const dt = Math.min(delta / 1000, 0.05);
    this.stepSimulation(dt);
  }

  public stepSimulation(dt: number): void {
    this.elapsedTime += dt;

    // Ambient floating dust (runs on all screens)
    for (const d of this.ambientDust) {
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      if (d.x < 0) d.x += this.viewW;
      if (d.x > this.viewW) d.x -= this.viewW;
      if (d.y < 0) d.y += this.viewH;
      if (d.y > this.viewH) d.y -= this.viewH;
    }

    // Core pulse animation
    const corePulse = 1 + Math.sin(this.elapsedTime * (2.6 + Math.max(0, this.coreTemp - 37) * 1.4)) * 0.055;
    this.coreSprite.setScale(0.42 * this.arenaScale * corePulse);
    this.coreSprite.rotation += dt * (0.22 + Math.max(0, this.coreTemp - 37) * 0.25);

    if (this.screen !== 'playing') {
      // Gentle living title/end animation for immune cells
      for (const ic of this.immuneCells) {
        ic.orbitAngle += dt * 0.55;
        const r = 128 * this.arenaScale;
        ic.x = this.cx + Math.cos(ic.orbitAngle) * r;
        ic.y = this.cy + Math.sin(ic.orbitAngle) * r;
        ic.sprite.setPosition(ic.x, ic.y);
      }
      this.renderWorldFx();
      return;
    }

    // Keyboard & Gamepad input polling
    this.pollContinuousControls(dt);

    // Cooldowns & timers
    if (this.feverBreakCooldown > 0) this.feverBreakCooldown = Math.max(0, this.feverBreakCooldown - dt);
    if (this.feverBreakTimer > 0) this.feverBreakTimer = Math.max(0, this.feverBreakTimer - dt);
    if (this.bannerOverrideTimer > 0) this.bannerOverrideTimer = Math.max(0, this.bannerOverrideTimer - dt);
    if (this.siphonSfxTimer > 0) this.siphonSfxTimer = Math.max(0, this.siphonSfxTimer - dt);
    if (this.alarmSfxTimer > 0) this.alarmSfxTimer = Math.max(0, this.alarmSfxTimer - dt);

    // 1. Thermal dynamics
    this.updateThermals(dt);

    // 2. Wave spawning & wave progression
    this.updateWaveSpawner(dt);

    // 3. Parasitic Siphon
    this.updateSiphon(dt);

    // 4. Immune cells AI & combat
    this.updateImmuneCells(dt);

    // 5. Bacteria movement, replication & tissue attack
    this.updateBacteria(dt);

    // 6. Thermal Sweat Beads
    this.updateSweatBeads(dt);

    // 7. Particles, shockwaves & floating labels
    this.updateEffects(dt);

    // 8. Check loss condition
    if (this.hydration <= 0) {
      this.hydration = 0;
      this.screen = 'gameover';
      this.endReason =
        this.coreTemp >= THERMAL.HYPERTHERMIA
          ? 'Critical hyperthermia and dehydration overwhelmed tissue homeostasis.'
          : 'Invading bacterial colonies overwhelmed the hypothalamic core.';
      this.sfx.play('crash', { volume: 0.7 });
      this.emitHud();
    }

    // 9. Render procedural FX overlays (aura, replication rings, siphon beams, thermal vignette)
    this.renderWorldFx();

    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.05) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }
  }

  private pollContinuousControls(dt: number): void {
    let dir = 0;
    if (this.keys) {
      if (this.keys.up.isDown || this.keys.w.isDown || this.keys.d.isDown || this.keys.right.isDown) dir += 1;
      if (this.keys.down.isDown || this.keys.s.isDown || this.keys.a.isDown || this.keys.left.isDown) dir -= 1;
    }

    // Hardware gamepad support
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = pads[0];
    if (pad) {
      const axisY = pad.axes[1] ?? 0;
      if (Math.abs(axisY) > 0.25) dir -= Math.sign(axisY);
      if (pad.buttons[12]?.pressed) dir += 1;
      if (pad.buttons[13]?.pressed) dir -= 1;
      const breakPressed = Boolean(pad.buttons[0]?.pressed);
      if (breakPressed && !this.gamepadBreakLatch) {
        this.triggerFeverBreak();
      }
      this.gamepadBreakLatch = breakPressed;
    }

    if (dir !== 0) {
      this.keyDialAccum += dir * dt * 2.2;
      if (Math.abs(this.keyDialAccum) >= 0.1) {
        const step = Math.trunc(this.keyDialAccum * 10) / 10;
        this.keyDialAccum -= step;
        this.setTargetTemp(this.targetTemp + step, true);
      }
    } else {
      this.keyDialAccum = 0;
    }
  }

  private updateThermals(dt: number): void {
    // Move actual coreTemp toward targetTemp
    const effectiveTarget = this.feverBreakTimer > 0 ? THERMAL.BASE_TEMP : this.targetTemp;
    const diff = effectiveTarget - this.coreTemp;
    if (Math.abs(diff) > 0.005) {
      const rate = diff > 0 ? (this.metabolicCrash ? THERMAL.HEAT_RATE * 0.25 : THERMAL.HEAT_RATE) : THERMAL.COOL_RATE;
      const maxStep = rate * dt;
      this.coreTemp += clamp(diff, -maxStep, maxStep);
    }

    if (this.coreTemp > this.peakTemp) {
      this.peakTemp = this.coreTemp;
    }

    // Metabolic energy dynamics
    let energyDelta = getMetabolicDelta(this.coreTemp);
    if (this.metabolicCrash && this.coreTemp > THERMAL.CRASH_RECOVERY_TEMP) {
      // Rapid metabolic crash drain until player cools down!
      energyDelta -= 9.5;
    }
    this.energy = clamp(this.energy + energyDelta * dt, 0, 100);

    // Trigger Metabolic Crash
    if (!this.metabolicCrash && this.energy <= 0.5 && this.coreTemp > THERMAL.CRASH_RECOVERY_TEMP) {
      this.metabolicCrash = true;
      this.sfx.play('crash', { volume: 0.7 });
      this.cameras.main.shake(180, 0.006);
      this.spawnFloatingText(this.cx, this.cy - 40 * this.arenaScale, 'METABOLIC CRASH!', '#ff5978', 18);
    }

    // Recover from Metabolic Crash
    if (
      this.metabolicCrash &&
      ((this.coreTemp <= THERMAL.CRASH_RECOVERY_TEMP && this.energy >= THERMAL.CRASH_RECOVERY_ENERGY) ||
        this.energy >= 30)
    ) {
      this.metabolicCrash = false;
      this.spawnFloatingText(this.cx, this.cy - 40 * this.arenaScale, 'METABOLISM RECOVERED', '#ffd97d', 15);
    }

    // Hydration & Hyperthermia stress
    const hydDelta = getHydrationDelta(this.coreTemp);
    this.hydration = clamp(this.hydration + hydDelta * dt, 0, 100);

    if (this.coreTemp >= THERMAL.HYPERTHERMIA) {
      if (this.alarmSfxTimer <= 0) {
        this.alarmSfxTimer = 0.85;
        this.sfx.play('alarm', { volume: 0.45 });
      }
      if (this.coreTemp >= THERMAL.EMERGENCY_BREAK) {
        this.triggerFeverBreak(true);
      }
    }
  }

  private updateWaveSpawner(dt: number): void {
    if (this.spawnQueue.length > 0) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        const kind = this.spawnQueue.shift()!;
        this.spawnBacterium(kind);
        this.spawnTimer = getWaveDef(this.wave).spawnInterval;
      }
      return;
    }

    // All spawned — check if all bacteria are cleared
    if (this.bacteria.length === 0) {
      if (this.waveClearDelay <= 0) {
        // Wave just cleared!
        this.sfx.play('wave_clear', { volume: 0.65 });
        this.score += 150 * this.wave;

        if (!this.endless && this.wave >= TOTAL_CAMPAIGN_WAVES) {
          this.screen = 'victory';
          this.endReason = `All ${TOTAL_CAMPAIGN_WAVES} infection waves neutralized while preserving tissue homeostasis.`;
          this.emitHud();
          return;
        }

        this.waveClearDelay = 2.6;
        this.hydration = Math.min(100, this.hydration + 14);
        this.energy = Math.min(100, this.energy + 22);
        if (this.immuneCells.length < 8) {
          this.spawnImmuneCells(1);
          this.showBanner(`WAVE ${this.wave} CLEARED — +1 IMMUNE CELL RECRUITED`, 'cool', 2.5);
        } else {
          this.showBanner(`WAVE ${this.wave} CLEARED — RECOVERY WINDOW`, 'cool', 2.5);
        }
      } else {
        this.waveClearDelay -= dt;
        if (this.waveClearDelay <= 0) {
          this.wave += 1;
          this.beginWave(this.wave);
          this.showBanner(`WAVE ${this.wave} INCOMING`, 'normal', 2.0);
        }
      }
    }
  }

  private updateSiphon(dt: number): void {
    for (const b of this.bacteria) b.siphoned = false;
    this.siphoningCount = 0;

    if (!this.pointerDown) return;

    const siphonRadius = 135 * this.arenaScale;
    const candidates = this.bacteria
      .map((b) => ({ b, dist: Math.hypot(b.x - this.pointerX, b.y - this.pointerY) }))
      .filter((item) => item.dist <= siphonRadius)
      .sort((a, b) => a.dist - b.dist)
      .slice(0, 3);

    if (candidates.length === 0) return;

    this.siphoningCount = candidates.length;
    if (this.siphonSfxTimer <= 0) {
      this.siphonSfxTimer = 0.28;
      this.sfx.play('siphon_tick', { volume: 0.36, rate: 0.95 + candidates.length * 0.08 });
    }

    for (const { b } of candidates) {
      b.siphoned = true;
      // Drain metabolic energy from bacteria back to the player
      this.energy = Math.min(100, this.energy + 17.5 * dt);
      b.hp -= 10.5 * dt;

      // Spawn golden energy motes drifting toward the core
      if (Math.random() < dt * 11) {
        const dx = this.cx - b.x;
        const dy = this.cy - b.y;
        const d = Math.hypot(dx, dy) || 1;
        this.motes.push({
          x: b.x + (Math.random() - 0.5) * 14,
          y: b.y + (Math.random() - 0.5) * 14,
          vx: (dx / d) * 210,
          vy: (dy / d) * 210,
          life: 0.45,
          maxLife: 0.45,
          size: 3.5,
          color: 0xffd97d,
          alpha: 0.95,
        });
      }
    }
  }

  private updateImmuneCells(dt: number): void {
    const feverFrozen = this.feverBreakTimer > 0;
    const baseSpeedMult = getImmuneSpeedMult(this.coreTemp);
    const speedMult = feverFrozen ? 0 : this.metabolicCrash ? baseSpeedMult * 0.4 : baseSpeedMult;
    const moveSpeed = 108 * this.arenaScale * speedMult;
    const attackDmg = (16 + Math.max(0, this.coreTemp - THERMAL.BASE_TEMP) * 9.5) * (this.metabolicCrash ? 0.65 : 1);

    for (let i = 0; i < this.immuneCells.length; i++) {
      const ic = this.immuneCells[i];
      if (ic.attackCooldown > 0) ic.attackCooldown -= dt;
      if (ic.dashTimer > 0) ic.dashTimer -= dt;

      if (feverFrozen) {
        // Immune speed drops to zero during Fever Break!
        ic.vx = 0;
        ic.vy = 0;
        ic.sprite.setTint(0x6de8ff);
        continue;
      }

      if (this.metabolicCrash) {
        ic.sprite.setTint(0x9a7a88);
      } else if (this.coreTemp >= THERMAL.OPTIMAL_MIN) {
        ic.sprite.clearTint();
      } else {
        ic.sprite.setTint(0xd4eef5);
      }

      // Pick nearest bacterium (weighted slightly toward those closest to core)
      let target: BacteriaEntity | null = null;
      let bestScore = Infinity;
      for (const b of this.bacteria) {
        const dCell = Math.hypot(b.x - ic.x, b.y - ic.y);
        const dCore = Math.hypot(b.x - this.cx, b.y - this.cy);
        const score = dCell + dCore * 0.45;
        if (score < bestScore) {
          bestScore = score;
          target = b;
        }
      }

      if (target) {
        const dx = target.x - ic.x;
        const dy = target.y - ic.y;
        const dist = Math.hypot(dx, dy) || 1;
        const dashBoost = ic.dashTimer > 0 ? 1.55 : 1.0;

        ic.vx = Phaser.Math.Linear(ic.vx, (dx / dist) * moveSpeed * dashBoost, clamp(dt * 7, 0, 1));
        ic.vy = Phaser.Math.Linear(ic.vy, (dy / dist) * moveSpeed * dashBoost, clamp(dt * 7, 0, 1));

        // Attack on contact
        const contactDist = target.radius + 22 * this.arenaScale;
        if (dist <= contactDist && ic.attackCooldown <= 0) {
          target.hp -= attackDmg;
          target.flashTimer = 0.11;
          // Knock bacterium slightly outward
          const outDx = target.x - this.cx;
          const outDy = target.y - this.cy;
          const outD = Math.hypot(outDx, outDy) || 1;
          target.x += (outDx / outD) * 14 * this.arenaScale;
          target.y += (outDy / outD) * 14 * this.arenaScale;

          ic.attackCooldown = clamp(0.68 / Math.max(0.75, speedMult * 0.72), 0.24, 0.85);
          ic.dashTimer = 0.16;
          this.sfx.play('immune_dash', { volume: 0.34, rate: 0.9 + speedMult * 0.14, minGapMs: 80 });
          this.spawnBurst(target.x, target.y, 0xffd97d, 5);
        }
      } else {
        // Patrol smoothly around the hypothalamic core
        ic.orbitAngle += dt * (0.65 * Math.max(0.6, speedMult * 0.6));
        const orbitR = (108 + (i % 2) * 34) * this.arenaScale;
        const gx = this.cx + Math.cos(ic.orbitAngle) * orbitR;
        const gy = this.cy + Math.sin(ic.orbitAngle) * orbitR;
        ic.vx = Phaser.Math.Linear(ic.vx, (gx - ic.x) * 3.2, clamp(dt * 5, 0, 1));
        ic.vy = Phaser.Math.Linear(ic.vy, (gy - ic.y) * 3.2, clamp(dt * 5, 0, 1));
      }

      // Soft separation between immune cells
      for (let j = 0; j < this.immuneCells.length; j++) {
        if (i === j) continue;
        const other = this.immuneCells[j];
        const sx = ic.x - other.x;
        const sy = ic.y - other.y;
        const sd = Math.hypot(sx, sy);
        const minSep = 40 * this.arenaScale;
        if (sd > 0.1 && sd < minSep) {
          const push = ((minSep - sd) / minSep) * 120 * dt;
          ic.vx += (sx / sd) * push;
          ic.vy += (sy / sd) * push;
        }
      }

      ic.x = clamp(ic.x + ic.vx * dt, 30, this.viewW - 110);
      ic.y = clamp(ic.y + ic.vy * dt, 66, this.viewH - 36);
      ic.sprite.setPosition(ic.x, ic.y);

      const pulse = 1 + (ic.dashTimer > 0 ? 0.16 : Math.sin(this.elapsedTime * 5 + i) * 0.04);
      ic.sprite.setScale(0.2 * this.arenaScale * pulse);
    }
  }

  private updateBacteria(dt: number): void {
    const repMult = getBacteriaRepMult(this.coreTemp) * getWaveDef(this.wave).repRateScale;
    const newlyDivided: { kind: BacteriaKind; x: number; y: number }[] = [];

    for (let i = this.bacteria.length - 1; i >= 0; i--) {
      const b = this.bacteria[i];

      // Death check
      if (b.hp <= 0) {
        this.kills += 1;
        this.score += b.kind === 'bacillus' ? 75 : 50;
        this.sfx.play('bacteria_pop', { volume: 0.55, jitter: 0.1 });
        this.spawnBurst(b.x, b.y, 0xa6ff4d, 10);
        this.spawnBurst(b.x, b.y, 0xffd97d, 5);
        b.sprite.destroy();
        this.bacteria.splice(i, 1);
        continue;
      }

      // Hit flash using Phaser 4 TintModes.FILL
      if (b.flashTimer > 0) {
        b.flashTimer -= dt;
        b.sprite.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
      } else {
        b.sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
      }

      // Steer toward Hypothalamic Core with organic wobble
      b.wobblePhase += dt * 3.1;
      const dx = this.cx - b.x;
      const dy = this.cy - b.y;
      const dist = Math.hypot(dx, dy) || 1;
      const baseSpeed = (b.kind === 'bacillus' ? 48 : 34) * this.arenaScale;
      const slowMult = b.siphoned ? 0.52 : 1.0;

      const coreContact = this.coreRadius + b.radius * 0.72;
      if (dist > coreContact) {
        const perpX = -dy / dist;
        const perpY = dx / dist;
        const wobble = Math.sin(b.wobblePhase) * 18 * this.arenaScale;
        b.vx = ((dx / dist) * baseSpeed + perpX * wobble) * slowMult;
        b.vy = ((dy / dist) * baseSpeed + perpY * wobble) * slowMult;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
      } else {
        // Latched onto Hypothalamic Core — drain tissue health/hydration!
        const dps = b.kind === 'bacillus' ? 5.2 : 3.6;
        this.hydration = Math.max(0, this.hydration - dps * dt);
        if (Math.random() < dt * 2.2) {
          this.sfx.play('damage', { volume: 0.35, minGapMs: 320 });
          this.spawnBurst(b.x, b.y, 0xff2e55, 3);
        }
      }

      // Soft separation between bacteria
      for (let j = 0; j < this.bacteria.length; j++) {
        if (i === j) continue;
        const other = this.bacteria[j];
        const sx = b.x - other.x;
        const sy = b.y - other.y;
        const sd = Math.hypot(sx, sy);
        const minSep = (b.radius + other.radius) * 0.95;
        if (sd > 0.1 && sd < minSep) {
          const push = ((minSep - sd) / minSep) * 48 * dt;
          b.x += (sx / sd) * push;
          b.y += (sy / sd) * push;
        }
      }

      b.x = clamp(b.x, 28, this.viewW - 110);
      b.y = clamp(b.y, 68, this.viewH - 36);
      b.sprite.setPosition(b.x, b.y);

      if (b.kind === 'bacillus') {
        b.sprite.rotation = Math.atan2(dy, dx);
      } else {
        b.sprite.rotation += dt * 0.55;
      }

      // Bacterial replication progress (dramatically slowed by fever!)
      b.repProgress += (dt / b.repDuration) * repMult * (b.siphoned ? 0.35 : 1.0);
      if (b.repProgress >= 1 && this.bacteria.length + newlyDivided.length < 34) {
        b.repProgress = 0;
        const angle = Math.random() * Math.PI * 2;
        newlyDivided.push({
          kind: b.kind,
          x: clamp(b.x + Math.cos(angle) * 28 * this.arenaScale, 36, this.viewW - 120),
          y: clamp(b.y + Math.sin(angle) * 28 * this.arenaScale, 76, this.viewH - 46),
        });
        this.spawnFloatingText(b.x, b.y - 22, 'DIVIDED!', '#a6ff4d', 12);
      }
    }

    for (const child of newlyDivided) {
      this.spawnBacterium(child.kind, child.x, child.y);
    }
  }

  private updateSweatBeads(dt: number): void {
    // Spawn glowing orange thermal sweat beads around screen edges as heat stress rises
    if (this.coreTemp >= 38.2) {
      const heatFactor = clamp((this.coreTemp - 38.0) / 2.6, 0.25, 1.5);
      this.sweatSpawnTimer -= dt * heatFactor;
      if (this.sweatSpawnTimer <= 0) {
        this.spawnSweatBead();
        this.sweatSpawnTimer = 2.45;
      }
    }

    for (let i = this.sweatBeads.length - 1; i >= 0; i--) {
      const sb = this.sweatBeads[i];
      sb.age += dt;
      sb.pulsePhase += dt * 4.8;
      const scale = 0.2 * this.arenaScale * (1 + Math.sin(sb.pulsePhase) * 0.1);
      sb.sprite.setScale(scale);

      const remain = sb.maxAge - sb.age;
      if (remain < 1.5) {
        sb.sprite.setAlpha(clamp(remain / 1.5, 0.2, 1));
      }

      if (sb.age >= sb.maxAge) {
        // Evaporated unpopped
        if (this.coreTemp >= 39.8) {
          this.hydration = Math.max(0, this.hydration - 1.8);
        }
        sb.sprite.destroy();
        this.sweatBeads.splice(i, 1);
      }
    }
  }

  private updateEffects(dt: number): void {
    for (let i = this.motes.length - 1; i >= 0; i--) {
      const m = this.motes[i];
      m.life -= dt;
      if (m.life <= 0) {
        this.motes.splice(i, 1);
        continue;
      }
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      m.vx *= 0.96;
      m.vy *= 0.96;
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.life -= dt;
      if (sw.life <= 0) {
        this.shockwaves.splice(i, 1);
        continue;
      }
      const p = 1 - sw.life / sw.maxLife;
      sw.radius = Phaser.Math.Linear(this.coreRadius * 0.5, sw.maxRadius, p);
    }

    for (let i = this.floatingLabels.length - 1; i >= 0; i--) {
      const fl = this.floatingLabels[i];
      fl.life -= dt;
      if (fl.life <= 0) {
        fl.text.destroy();
        this.floatingLabels.splice(i, 1);
        continue;
      }
      fl.text.y += fl.vy * dt;
      fl.text.setAlpha(clamp(fl.life / fl.maxLife, 0, 1));
    }
  }

  private renderWorldFx(): void {
    const back = this.fxBackGfx;
    const front = this.fxFrontGfx;
    const vig = this.vignetteGfx;
    back.clear();
    front.clear();
    vig.clear();

    // Ambient bloodstream motes
    for (const d of this.ambientDust) {
      back.fillStyle(0xffc98b, d.a);
      back.fillCircle(d.x, d.y, d.r);
    }

    // Thermal aura rings around the Hypothalamic Core
    const zone = getThermalZone(this.coreTemp);
    const auraColor =
      zone === 'hyperthermia'
        ? 0xff2e55
        : zone === 'high'
          ? 0xff6b35
          : zone === 'optimal'
            ? 0xffb347
            : 0x4ce8d8;

    const heatNorm = clamp((this.coreTemp - THERMAL.MIN_TEMP) / (THERMAL.MAX_TEMP - THERMAL.MIN_TEMP), 0, 1);
    const auraRadius = (66 + heatNorm * 58) * this.arenaScale;
    back.fillStyle(auraColor, 0.1 + heatNorm * 0.12);
    back.fillCircle(this.cx, this.cy, auraRadius);
    back.lineStyle(2, auraColor, 0.42 + Math.sin(this.elapsedTime * 4) * 0.16);
    back.strokeCircle(this.cx, this.cy, this.coreRadius * 1.18);
    back.lineStyle(1.5, auraColor, 0.2);
    back.strokeCircle(this.cx, this.cy, auraRadius);

    // Replication progress arcs & HP pips on bacteria
    for (const b of this.bacteria) {
      const r = b.radius + 5 * this.arenaScale;
      // Replication ring (chartreuse green)
      if (b.repProgress > 0.04) {
        front.lineStyle(2.5, 0xa6ff4d, 0.72);
        front.beginPath();
        front.arc(b.x, b.y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clamp(b.repProgress, 0, 1), false);
        front.strokePath();
      }
      // Subtle HP bar when damaged
      if (b.hp < b.maxHp) {
        const bw = 34 * this.arenaScale;
        const bh = 4;
        const bx = b.x - bw * 0.5;
        const by = b.y + b.radius + 8;
        front.fillStyle(0x16060b, 0.75);
        front.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
        front.fillStyle(0xff5978, 0.92);
        front.fillRect(bx, by, bw * clamp(b.hp / b.maxHp, 0, 1), bh);
      }
    }

    // Glowing halo rings around Thermal Sweat Beads
    for (const sb of this.sweatBeads) {
      const ripple = (26 + Math.sin(sb.pulsePhase) * 6) * this.arenaScale;
      front.lineStyle(2, 0xffa63d, 0.55);
      front.strokeCircle(sb.x, sb.y, ripple);
    }

    // Frozen icy rings on immune cells during Fever Break
    if (this.feverBreakTimer > 0) {
      for (const ic of this.immuneCells) {
        front.lineStyle(2.5, 0x6de8ff, 0.85);
        front.strokeCircle(ic.x, ic.y, 26 * this.arenaScale);
      }
    }

    // Parasitic Siphon field & tether beams
    if (this.pointerDown && this.screen === 'playing') {
      const siphonRadius = 135 * this.arenaScale;
      front.fillStyle(0xffd97d, 0.06);
      front.fillCircle(this.pointerX, this.pointerY, siphonRadius);
      front.lineStyle(1.8, 0xffd97d, 0.45);
      front.strokeCircle(this.pointerX, this.pointerY, siphonRadius);
      front.lineStyle(2, 0x4ce8d8, 0.8);
      front.strokeCircle(this.pointerX, this.pointerY, 16 * this.arenaScale);

      for (const b of this.bacteria) {
        if (!b.siphoned) continue;
        // Crackling energy tether from bacterium -> pointer -> core
        front.lineStyle(4, 0xffb347, 0.32);
        front.lineBetween(b.x, b.y, this.pointerX, this.pointerY);
        front.lineStyle(2, 0xfff5c0, 0.92);
        front.lineBetween(b.x, b.y, this.pointerX, this.pointerY);

        front.lineStyle(3, 0x4ce8d8, 0.35);
        front.lineBetween(this.pointerX, this.pointerY, this.cx, this.cy);
      }
    }

    // Shockwave rings
    for (const sw of this.shockwaves) {
      const alpha = clamp(sw.life / sw.maxLife, 0, 1);
      front.lineStyle(4 * alpha + 1, sw.color, alpha * 0.85);
      front.strokeCircle(sw.x, sw.y, sw.radius);
    }

    // Particles
    for (const m of this.motes) {
      const a = clamp(m.life / m.maxLife, 0, 1) * m.alpha;
      front.fillStyle(m.color, a);
      front.fillCircle(m.x, m.y, m.size);
    }

    // Screen-edge thermal vignette (amber glow in high fever, pulsing crimson in hyperthermia)
    if (this.screen === 'playing') {
      if (zone === 'hyperthermia') {
        const pulse = 0.22 + Math.sin(this.elapsedTime * 9) * 0.12;
        vig.lineStyle(26, 0xff1f4f, pulse);
        vig.strokeRect(0, 0, this.viewW, this.viewH);
      } else if (zone === 'high') {
        vig.lineStyle(16, 0xff6b35, 0.16);
        vig.strokeRect(0, 0, this.viewW, this.viewH);
      } else if (this.feverBreakTimer > 0) {
        vig.lineStyle(18, 0x4ce8d8, 0.22);
        vig.strokeRect(0, 0, this.viewW, this.viewH);
      }
    }
  }

  public getHudSnapshot(): HudSnapshot {
    const zone = getThermalZone(this.coreTemp);
    let alertText = '';
    let alertTone: 'normal' | 'danger' | 'cool' = 'normal';

    if (this.bannerOverrideTimer > 0) {
      alertText = this.bannerOverrideText;
      alertTone = this.bannerOverrideTone;
    } else if (zone === 'hyperthermia') {
      alertText = 'HYPERTHERMIA DANGER (>40.5°C) — COOL DOWN!';
      alertTone = 'danger';
    } else if (this.metabolicCrash) {
      alertText = 'METABOLIC CRASH — COOL BELOW 37.5°C OR SIPHON';
      alertTone = 'danger';
    } else if (this.feverBreakTimer > 0) {
      alertText = `FEVER BREAK — IMMUNE CELLS STUNNED (${this.feverBreakTimer.toFixed(1)}s)`;
      alertTone = 'cool';
    } else if (this.siphoningCount > 0) {
      alertText = `PARASITIC SIPHON ACTIVE (+${Math.round(this.siphoningCount * 17.5)} ENERGY/S)`;
      alertTone = 'normal';
    }

    return {
      screen: this.screen,
      wave: this.wave,
      totalWaves: TOTAL_CAMPAIGN_WAVES,
      endless: this.endless,
      score: this.score,
      kills: this.kills,
      pathogensRemaining: this.bacteria.length + this.spawnQueue.length,
      coreTemp: this.coreTemp,
      targetTemp: this.targetTemp,
      peakTemp: this.peakTemp,
      zone,
      energy: this.energy,
      hydration: this.hydration,
      metabolicCrash: this.metabolicCrash,
      feverBreakActive: this.feverBreakTimer > 0,
      feverBreakCooldown: this.feverBreakCooldown,
      feverBreakReady: this.coreTemp >= THERMAL.FEVER_BREAK_MIN_TEMP && this.feverBreakCooldown <= 0 && this.feverBreakTimer <= 0,
      siphoningCount: this.siphoningCount,
      alertText,
      alertTone,
      endReason: this.endReason,
    };
  }

  public getDebugState() {
    return {
      screen: this.screen,
      score: this.score,
      lives: Math.ceil(this.hydration),
      wave: this.wave,
      coreTemp: Number(this.coreTemp.toFixed(2)),
      targetTemp: Number(this.targetTemp.toFixed(2)),
      energy: Number(this.energy.toFixed(1)),
      hydration: Number(this.hydration.toFixed(1)),
      metabolicCrash: this.metabolicCrash,
      feverBreakActive: this.feverBreakTimer > 0,
      pathogens: this.bacteria.length + this.spawnQueue.length,
      sweatBeads: this.sweatBeads.length,
      player: { x: Math.round(this.cx), y: Math.round(this.cy) },
    };
  }

  private emitHud(): void {
    this.onHudUpdate(this.getHudSnapshot());
  }
}
