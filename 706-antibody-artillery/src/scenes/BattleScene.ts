import Phaser from 'phaser';
import EventEmitter from 'eventemitter3';
import type { ArenaBounds, GameScreen, HudSnapshot, WaveDefinition } from '../types';
import type { GameAudio } from '../audio';
import { getWaveDefinition } from '../waves';
import {
  clampAimAngle,
  computeArenaBounds,
  isMutantShieldDeflect,
  MAX_WALL_BOUNCES,
  PROJECTILE_GRAVITY,
  simulateTrajectory,
  SPECIAL_LAUNCH_SPEED,
  STANDARD_LAUNCH_SPEED,
} from '../physics';

interface HostCell {
  sprite: Phaser.GameObjects.Image;
  x: number;
  y: number;
  baseY: number;
  phase: number;
  damageFlash: number;
}

interface AntibodyShot {
  sprite: Phaser.GameObjects.Image;
  x: number;
  y: number;
  vx: number;
  vy: number;
  isSpecial: boolean;
  bounces: number;
  life: number;
  trail: Array<{ x: number; y: number }>;
  hitIds: Set<number>;
}

interface VirusEntity {
  id: number;
  sprite: Phaser.GameObjects.Image;
  mutant: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  coat: number;
  maxCoat: number;
  targetHostIndex: number;
  wobblePhase: number;
  flashTimer: number;
  attachedAntibodies: Phaser.GameObjects.Image[];
}

interface BacteriumEntity {
  id: number;
  sprite: Phaser.GameObjects.Image;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  sticky: boolean;
  clumpId: number | null;
  swimPhase: number;
  attachedAntibody: Phaser.GameObjects.Image | null;
}

interface ClumpEntity {
  id: number;
  memberIds: number[];
  x: number;
  y: number;
  label: Phaser.GameObjects.Text;
  targetedByMacrophage: number | null;
  pulsePhase: number;
}

interface MacrophageEntity {
  id: number;
  sprite: Phaser.GameObjects.Image;
  x: number;
  y: number;
  vx: number;
  vy: number;
  homeX: number;
  homeY: number;
  patrolPhase: number;
  targetClumpId: number | null;
  eatPulse: number;
}

interface WasteEntity {
  sprite: Phaser.GameObjects.Image;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  rotSpeed: number;
}

interface ShockwaveRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  color: number;
}

interface ParticleDot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: number;
  life: number;
  maxLife: number;
}

interface AmbientBubble {
  x: number;
  y: number;
  radius: number;
  speed: number;
  drift: number;
  alpha: number;
}

interface PendingSpawn {
  kind: 'virus' | 'mutant' | 'bacteria';
}

export class BattleScene extends Phaser.Scene {
  public readonly bus = new EventEmitter();

  private audio!: GameAudio;
  private bestScore = 0;

  private screen: GameScreen = 'title';
  private bounds!: ArenaBounds;
  private unitScale = 1;

  private bgImage!: Phaser.GameObjects.Image;
  private fxGraphics!: Phaser.GameObjects.Graphics;
  private aimGraphics!: Phaser.GameObjects.Graphics;
  private cannonBaseGlow!: Phaser.GameObjects.Arc;
  private cannonSprite!: Phaser.GameObjects.Image;

  private hostCells: HostCell[] = [];
  private shots: AntibodyShot[] = [];
  private viruses: VirusEntity[] = [];
  private bacteria: BacteriumEntity[] = [];
  private clumps: ClumpEntity[] = [];
  private macrophages: MacrophageEntity[] = [];
  private wastes: WasteEntity[] = [];
  private shockwaves: ShockwaveRing[] = [];
  private particles: ParticleDot[] = [];
  private bubbles: AmbientBubble[] = [];

  private nextEntityId = 1;
  private nextClumpId = 1;

  // Player & combat state
  private aimAngle = -Math.PI / 2;
  private aimPower = 1.0;
  private fireCooldown = 0;
  private cannonRecoil = 0;
  private shotsFiredCount = 0;
  private isPointerDown = false;
  private touchAimActive = false;

  // Score & progression
  private score = 0;
  private wave = 1;
  private combo = 1;
  private comboTimer = 0;
  private hostIntegrity = 100;
  private readonly maxIntegrity = 100;
  private specialAmmo = 1;
  private readonly maxSpecialAmmo = 3;
  private virusesNeutralized = 0;
  private shockwavesTriggered = 0;
  private isNewRecord = false;

  // Wave spawning
  private currentWaveDef!: WaveDefinition;
  private spawnQueue: PendingSpawn[] = [];
  private spawnTimer = 0;
  private waveClearDelay = 0;
  private waveBannerTimer = 0;

  // Keyboard & gamepad
  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
  private keyA?: Phaser.Input.Keyboard.Key;
  private keyD?: Phaser.Input.Keyboard.Key;
  private keyW?: Phaser.Input.Keyboard.Key;
  private keyS?: Phaser.Input.Keyboard.Key;
  private keySpace?: Phaser.Input.Keyboard.Key;
  private keyEnter?: Phaser.Input.Keyboard.Key;
  private keyF?: Phaser.Input.Keyboard.Key;
  private keyE?: Phaser.Input.Keyboard.Key;
  private keyP?: Phaser.Input.Keyboard.Key;
  private keyEsc?: Phaser.Input.Keyboard.Key;
  private gamepadPrevFire = false;
  private gamepadPrevSpecial = false;

  private onResizeBound?: (gameSize: Phaser.Structs.Size) => void;
  private simTime = 0;
  private isSceneReady = false;
  private pendingStart = false;

  constructor() {
    super({ key: 'BattleScene' });
  }

  public configure(audio: GameAudio, bestScore: number): void {
    this.audio = audio;
    this.bestScore = bestScore;
  }

  public setBestScore(bestScore: number): void {
    this.bestScore = Math.max(this.bestScore, bestScore);
    this.emitHud();
  }

  preload(): void {
    this.load.image('bg_micro', 'assets/backgrounds/micro_battlefield.png');
    this.load.image('plasma_cannon', 'assets/sprites/plasma_cannon.png');
    this.load.image('antibody_y', 'assets/sprites/antibody_y.png');
    this.load.image('virus', 'assets/sprites/virus.png');
    this.load.image('mutant_virus', 'assets/sprites/mutant_virus.png');
    this.load.image('bacteria', 'assets/sprites/bacteria.png');
    this.load.image('macrophage', 'assets/sprites/macrophage.png');
    this.load.image('host_cell', 'assets/sprites/host_cell.png');
    this.load.image('cellular_waste', 'assets/sprites/cellular_waste.png');
  }

  create(): void {
    // Reset all runtime collections cleanly for singleton scene restarts
    this.clearAllEntities();
    this.screen = 'title';
    this.simTime = 0;
    this.nextEntityId = 1;
    this.nextClumpId = 1;
    this.score = 0;
    this.wave = 1;
    this.combo = 1;
    this.comboTimer = 0;
    this.hostIntegrity = this.maxIntegrity;
    this.specialAmmo = 1;
    this.virusesNeutralized = 0;
    this.shockwavesTriggered = 0;
    this.isNewRecord = false;
    this.waveBannerTimer = 0;
    this.aimAngle = -Math.PI / 2;
    this.aimPower = 1.0;
    this.fireCooldown = 0;
    this.cannonRecoil = 0;
    this.shotsFiredCount = 0;
    this.isPointerDown = false;
    this.touchAimActive = false;

    const w = this.scale.width;
    const h = this.scale.height;
    this.bounds = computeArenaBounds(w, h);
    this.unitScale = this.computeUnitScale(w, h);

    // Background
    this.bgImage = this.add.image(w * 0.5, h * 0.5, 'bg_micro').setDepth(0);

    // Graphics layers
    this.fxGraphics = this.add.graphics().setDepth(5);
    this.aimGraphics = this.add.graphics().setDepth(12);

    // Ambient plasma bubbles
    this.bubbles = [];
    for (let i = 0; i < 26; i++) {
      this.bubbles.push({
        x: Math.random() * w,
        y: Math.random() * h,
        radius: 3 + Math.random() * 9,
        speed: 12 + Math.random() * 24,
        drift: Math.random() * Math.PI * 2,
        alpha: 0.08 + Math.random() * 0.16,
      });
    }

    // Host cells along the bottom membrane
    this.createHostCells();

    // Plasma-Cell Artillery Cannon
    this.cannonBaseGlow = this.add
      .circle(this.bounds.cannonX, this.bounds.cannonY, 44 * this.unitScale, 0x22f5ff, 0.22)
      .setDepth(13);

    this.cannonSprite = this.add
      .image(this.bounds.cannonX, this.bounds.cannonY, 'plasma_cannon')
      .setOrigin(0.5, 0.72)
      .setDepth(15);

    // Friendly Macrophages
    this.createMacrophages();

    // Apply initial responsive layout
    this.handleResize(w, h);

    this.onResizeBound = (gameSize: Phaser.Structs.Size) => {
      this.handleResize(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.onResizeBound);

    this.events.once('shutdown', () => {
      this.isSceneReady = false;
      if (this.onResizeBound) {
        this.scale.off('resize', this.onResizeBound);
      }
      this.clearAllEntities();
    });

    this.setupInputs();
    this.isSceneReady = true;
    this.emitHud();
    this.bus.emit('ready');

    if (this.pendingStart) {
      this.pendingStart = false;
      this.startNewGame();
    }
  }

  private computeUnitScale(w: number, h: number): number {
    return Phaser.Math.Clamp(Math.min(w / 1280, h / 720), 0.58, 1.15);
  }

  private handleResize(w: number, h: number): void {
    if (!this.bgImage || !this.cannonSprite) return;

    this.bounds = computeArenaBounds(w, h);
    this.unitScale = this.computeUnitScale(w, h);

    // Cover background cleanly
    this.bgImage.setPosition(w * 0.5, h * 0.5);
    const scaleX = w / this.bgImage.width;
    const scaleY = h / this.bgImage.height;
    this.bgImage.setScale(Math.max(scaleX, scaleY));

    // Position cannon
    this.cannonSprite.setPosition(this.bounds.cannonX, this.bounds.cannonY);
    this.cannonSprite.setScale(0.36 * this.unitScale);
    this.cannonBaseGlow.setPosition(this.bounds.cannonX, this.bounds.cannonY);
    this.cannonBaseGlow.setRadius(44 * this.unitScale);

    // Reposition host cells along bottom membrane flanking cannon
    const offsets = [-0.36, -0.20, 0.20, 0.36];
    for (let i = 0; i < this.hostCells.length; i++) {
      const hc = this.hostCells[i];
      const frac = offsets[i] ?? 0;
      hc.x = this.bounds.cannonX + frac * this.bounds.width;
      hc.baseY = this.bounds.bottom - 18 * this.unitScale - Math.abs(frac) * 30 * this.unitScale;
      hc.y = hc.baseY;
      hc.sprite.setPosition(hc.x, hc.y);
      hc.sprite.setScale(0.27 * this.unitScale);
    }

    // Update Macrophage patrol homes
    if (this.macrophages.length >= 2) {
      this.macrophages[0].homeX = this.bounds.left + 64 * this.unitScale;
      this.macrophages[0].homeY = this.bounds.top + this.bounds.height * 0.34;
      this.macrophages[1].homeX = this.bounds.right - 64 * this.unitScale;
      this.macrophages[1].homeY = this.bounds.top + this.bounds.height * 0.34;
      for (const m of this.macrophages) {
        m.sprite.setScale(0.31 * this.unitScale);
      }
    }
  }

  private createHostCells(): void {
    this.hostCells = [];
    for (let i = 0; i < 4; i++) {
      const sprite = this.add.image(0, 0, 'host_cell').setDepth(8);
      this.hostCells.push({
        sprite,
        x: 0,
        y: 0,
        baseY: 0,
        phase: i * 1.4,
        damageFlash: 0,
      });
    }
  }

  private createMacrophages(): void {
    this.macrophages = [];
    for (let i = 0; i < 2; i++) {
      const homeX = i === 0 ? this.bounds.left + 64 : this.bounds.right - 64;
      const homeY = this.bounds.top + this.bounds.height * 0.34;
      const sprite = this.add.image(homeX, homeY, 'macrophage').setDepth(11);
      this.macrophages.push({
        id: this.nextEntityId++,
        sprite,
        x: homeX,
        y: homeY,
        vx: 0,
        vy: 0,
        homeX,
        homeY,
        patrolPhase: i * Math.PI,
        targetClumpId: null,
        eatPulse: 0,
      });
    }
  }

  private setupInputs(): void {
    this.input.mouse?.disableContextMenu();

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (this.screen !== 'playing') return;
      this.updateAimFromPoint(pointer.x, pointer.y);
    });

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.screen !== 'playing') return;
      this.updateAimFromPoint(pointer.x, pointer.y);
      this.isPointerDown = true;

      if (pointer.rightButtonDown()) {
        this.fireSpecial();
        return;
      }

      if (pointer.wasTouch) {
        this.touchAimActive = true;
      } else {
        this.fireStandard();
      }
    });

    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      if (this.screen !== 'playing') return;
      if (this.touchAimActive && pointer.wasTouch) {
        this.updateAimFromPoint(pointer.x, pointer.y);
        this.fireStandard();
      }
      this.isPointerDown = false;
      this.touchAimActive = false;
    });

    if (this.input.keyboard) {
      this.cursors = this.input.keyboard.createCursorKeys();
      this.keyA = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A);
      this.keyD = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D);
      this.keyW = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W);
      this.keyS = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S);
      this.keySpace = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
      this.keyEnter = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);
      this.keyF = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.F);
      this.keyE = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E);
      this.keyP = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.P);
      this.keyEsc = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
    }
  }

  private updateAimFromPoint(px: number, py: number): void {
    const dx = px - this.bounds.cannonX;
    const dy = py - this.bounds.cannonY;
    const rawAngle = Math.atan2(dy, dx);
    this.aimAngle = clampAimAngle(rawAngle);
    const dist = Math.hypot(dx, dy);
    const maxDist = Math.max(260, this.bounds.height * 0.72);
    this.aimPower = Phaser.Math.Clamp(0.62 + (dist / maxDist) * 0.52, 0.65, 1.15);
  }

  // --- Public Controls ---

  public startNewGame(): void {
    if (!this.isSceneReady || !this.bounds) {
      this.pendingStart = true;
      return;
    }
    this.audio?.unlockAndStartBgm();
    this.audio?.playUiClick();

    this.clearCombatEntities();
    this.screen = 'playing';
    this.score = 0;
    this.wave = 1;
    this.combo = 1;
    this.comboTimer = 0;
    this.hostIntegrity = this.maxIntegrity;
    this.specialAmmo = 1;
    this.virusesNeutralized = 0;
    this.shockwavesTriggered = 0;
    this.isNewRecord = false;
    this.shotsFiredCount = 0;
    this.aimAngle = -Math.PI / 2;
    this.aimPower = 1.0;
    this.fireCooldown = 0;
    this.waveClearDelay = 0;

    for (const m of this.macrophages) {
      m.targetClumpId = null;
      m.x = m.homeX;
      m.y = m.homeY;
      m.sprite.setPosition(m.x, m.y);
    }

    this.startWave(1);
    this.emitHud();
  }

  public pauseGame(): void {
    if (this.screen !== 'playing') return;
    this.audio?.playUiClick();
    this.screen = 'paused';
    this.emitHud();
  }

  public resumeGame(): void {
    if (this.screen !== 'paused') return;
    this.audio?.playUiClick();
    this.screen = 'playing';
    this.emitHud();
  }

  public fireStandard(angleOverride?: number, powerOverride?: number): void {
    if (this.screen !== 'playing') return;
    if (this.fireCooldown > 0) return;

    const angle = angleOverride !== undefined ? clampAimAngle(angleOverride) : this.aimAngle;
    const power = powerOverride !== undefined ? Phaser.Math.Clamp(powerOverride, 0.65, 1.15) : this.aimPower;

    this.aimAngle = angle;
    this.fireCooldown = 0.24;
    this.cannonRecoil = 1.0;
    this.shotsFiredCount++;
    if (this.shotsFiredCount === 4) {
      this.bus.emit('fadeHint');
    }

    const barrelLen = 46 * this.unitScale;
    const muzzleX = this.bounds.cannonX + Math.cos(angle) * barrelLen;
    const muzzleY = this.bounds.cannonY + Math.sin(angle) * barrelLen;
    const speed = STANDARD_LAUNCH_SPEED * power * Math.max(0.82, this.unitScale);

    // Launch a tight 3-antibody volley
    const spreads = [-0.055, 0, 0.055];
    for (const delta of spreads) {
      this.spawnAntibody(muzzleX, muzzleY, angle + delta, speed, false);
    }

    this.spawnParticles(muzzleX, muzzleY, 0x22f5ff, 6, 130);
    this.audio?.playLaunch();
    try {
      navigator.vibrate?.(10);
    } catch {
      // ignore on unsupported devices
    }
  }

  public fireSpecial(angleOverride?: number): void {
    if (this.screen !== 'playing') return;
    if (this.specialAmmo <= 0) return;

    const angle = angleOverride !== undefined ? clampAimAngle(angleOverride) : this.aimAngle;
    this.aimAngle = angle;
    this.specialAmmo--;
    this.fireCooldown = 0.35;
    this.cannonRecoil = 1.4;

    const barrelLen = 46 * this.unitScale;
    const muzzleX = this.bounds.cannonX + Math.cos(angle) * barrelLen;
    const muzzleY = this.bounds.cannonY + Math.sin(angle) * barrelLen;
    const speed = SPECIAL_LAUNCH_SPEED * Math.max(0.85, this.unitScale);

    // Massive 12-antibody Plasma Wave fan that pierces waste & shatters mutated armor
    const count = 12;
    const fanHalf = 0.56;
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const a = angle - fanHalf + t * fanHalf * 2;
      this.spawnAntibody(muzzleX, muzzleY, a, speed * (0.94 + (i % 2) * 0.08), true);
    }

    this.shockwaves.push({
      x: muzzleX,
      y: muzzleY,
      radius: 14,
      maxRadius: 115 * this.unitScale,
      alpha: 0.9,
      color: 0xfef08a,
    });
    this.spawnParticles(muzzleX, muzzleY, 0xfef08a, 18, 240);
    this.cameras.main.shake(140, 0.006);
    this.audio?.playSpecial();
    try {
      navigator.vibrate?.(25);
    } catch {
      // ignore
    }
    this.emitHud();
  }

  private spawnAntibody(x: number, y: number, angle: number, speed: number, isSpecial: boolean): void {
    const sprite = this.add.image(x, y, 'antibody_y').setDepth(14);
    const scale = (isSpecial ? 0.145 : 0.115) * this.unitScale;
    sprite.setScale(scale);
    sprite.setRotation(angle + Math.PI / 2);

    this.shots.push({
      sprite,
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      isSpecial,
      bounces: 0,
      life: isSpecial ? 3.2 : 2.8,
      trail: [{ x, y }],
      hitIds: new Set<number>(),
    });
  }

  // --- Wave Setup & Spawning ---

  private startWave(waveNum: number): void {
    this.wave = waveNum;
    this.currentWaveDef = getWaveDefinition(waveNum);
    this.spawnQueue = [];
    this.spawnTimer = 0.45;
    this.waveClearDelay = 0;

    // Build interleaved spawn queue for lively variety
    const totalV = this.currentWaveDef.viruses;
    const totalM = this.currentWaveDef.mutantViruses;
    const totalB = this.currentWaveDef.bacteria;

    // Start each wave with 2 bacteria + 1 virus immediately so the battlefield is active right away
    let vLeft = totalV;
    let mLeft = totalM;
    let bLeft = totalB;

    while (vLeft > 0 || mLeft > 0 || bLeft > 0) {
      if (bLeft > 0) {
        this.spawnQueue.push({ kind: 'bacteria' });
        bLeft--;
      }
      if (vLeft > 0) {
        this.spawnQueue.push({ kind: 'virus' });
        vLeft--;
      }
      if (mLeft > 0) {
        this.spawnQueue.push({ kind: 'mutant' });
        mLeft--;
      }
      if (bLeft > 0) {
        this.spawnQueue.push({ kind: 'bacteria' });
        bLeft--;
      }
    }

    // Spawn initial 3 bacteria + 1 virus immediately so the screen is populated on frame 1 of gameplay
    for (let i = 0; i < 4 && this.spawnQueue.length > 0; i++) {
      const next = this.spawnQueue.shift()!;
      this.spawnTarget(next.kind, true);
    }

    // Setup floating cellular waste obstacles for this wave
    this.setupWasteObstacles(this.currentWaveDef.wasteCount);

    this.waveBannerTimer = 2.0;
    this.bus.emit('waveBanner', this.currentWaveDef.title, this.currentWaveDef.subtitle);
    this.emitHud();
  }

  private setupWasteObstacles(count: number): void {
    for (const w of this.wastes) {
      w.sprite.destroy();
    }
    this.wastes = [];

    for (let i = 0; i < count; i++) {
      const frac = (i + 1) / (count + 1);
      const x = this.bounds.left + this.bounds.width * frac;
      const y = this.bounds.top + this.bounds.height * (0.44 + (i % 2) * 0.14);
      const sprite = this.add.image(x, y, 'cellular_waste').setDepth(7);
      const radius = 32 * this.unitScale;
      sprite.setScale((radius * 2.15) / 256);

      const dir = i % 2 === 0 ? 1 : -1;
      this.wastes.push({
        sprite,
        x,
        y,
        vx: dir * (24 + i * 7) * this.unitScale,
        vy: Math.sin(i * 2.1) * 8 * this.unitScale,
        radius,
        rotSpeed: dir * (0.28 + i * 0.08),
      });
    }
  }

  private spawnTarget(kind: 'virus' | 'mutant' | 'bacteria', initial = false): void {
    const padX = 56 * this.unitScale;
    const x = Phaser.Math.Between(Math.round(this.bounds.left + padX), Math.round(this.bounds.right - padX));

    if (kind === 'bacteria') {
      const y = initial
        ? this.bounds.top + Phaser.Math.Between(Math.round(52 * this.unitScale), Math.round(this.bounds.height * 0.36))
        : this.bounds.top + 38 * this.unitScale;
      const sprite = this.add.image(x, y, 'bacteria').setDepth(9);
      const scale = 0.24 * this.unitScale;
      sprite.setScale(scale);
      const dir = Math.random() < 0.5 ? -1 : 1;
      sprite.setFlipX(dir < 0);

      this.bacteria.push({
        id: this.nextEntityId++,
        sprite,
        x,
        y,
        vx: dir * (58 + Math.random() * 34) * this.unitScale,
        vy: (10 + Math.random() * 14) * this.unitScale,
        radius: 22 * this.unitScale,
        sticky: false,
        clumpId: null,
        swimPhase: Math.random() * Math.PI * 2,
        attachedAntibody: null,
      });
      return;
    }

    const isMutant = kind === 'mutant';
    const y = initial
      ? this.bounds.top + 42 * this.unitScale
      : this.bounds.top + 22 * this.unitScale;
    const texture = isMutant ? 'mutant_virus' : 'virus';
    const sprite = this.add.image(x, y, texture).setDepth(10);
    const radius = (isMutant ? 30 : 25) * this.unitScale;
    sprite.setScale((radius * 2.35) / 256);

    const targetHostIndex = Math.floor(Math.random() * this.hostCells.length);
    this.viruses.push({
      id: this.nextEntityId++,
      sprite,
      mutant: isMutant,
      x,
      y,
      vx: (Math.random() - 0.5) * 28,
      vy: this.currentWaveDef.virusSpeed * 0.45,
      radius,
      coat: 0,
      maxCoat: isMutant ? 3 : 2,
      targetHostIndex,
      wobblePhase: Math.random() * Math.PI * 2,
      flashTimer: 0,
      attachedAntibodies: [],
    });
  }

  // --- Main Update Loop & Deterministic Step ---

  update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    this.stepSimulation(dt);
  }

  public stepSimulation(dt: number): void {
    this.simTime += dt;
    this.updateAmbientBubbles(dt);
    this.updateHostCells(dt);

    if (this.screen === 'title') {
      this.updateMacrophages(dt);
      this.cannonSprite.setRotation(Math.sin(this.simTime * 0.9) * 0.35);
      this.renderEffects();
      this.aimGraphics.clear();
      return;
    }

    if (this.screen !== 'playing') {
      this.renderEffects();
      return;
    }

    this.pollKeyboardAndGamepad(dt);

    if (this.waveBannerTimer > 0) {
      this.waveBannerTimer -= dt;
      if (this.waveBannerTimer <= 0) {
        this.bus.emit('hideWaveBanner');
      }
    }

    if (this.fireCooldown > 0) {
      this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    }

    if (this.cannonRecoil > 0) {
      this.cannonRecoil = Math.max(0, this.cannonRecoil - dt * 5.2);
    }

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0 && this.combo > 1) {
        this.combo = 1;
        this.emitHud();
      }
    }

    // Cannon transform + recoil juice
    const recoilOffset = this.cannonRecoil * 9 * this.unitScale;
    this.cannonSprite.setPosition(
      this.bounds.cannonX - Math.cos(this.aimAngle) * recoilOffset,
      this.bounds.cannonY - Math.sin(this.aimAngle) * recoilOffset,
    );
    this.cannonSprite.setRotation(this.aimAngle + Math.PI / 2);
    const stretch = 1 - this.cannonRecoil * 0.1;
    this.cannonSprite.setScale(0.36 * this.unitScale * (1 + this.cannonRecoil * 0.08), 0.36 * this.unitScale * stretch);

    // Glow ring pulses brighter when special ammo is ready
    const glowAlpha = this.specialAmmo > 0 ? 0.28 + Math.sin(this.simTime * 6) * 0.12 : 0.12;
    this.cannonBaseGlow.setFillStyle(this.specialAmmo > 0 ? 0x67f3ff : 0x0ea5e9, glowAlpha);

    // Wave spawning
    if (this.spawnQueue.length > 0) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        const next = this.spawnQueue.shift()!;
        this.spawnTarget(next.kind);
        this.spawnTimer = this.currentWaveDef.spawnInterval;
      }
    } else if (this.viruses.length === 0) {
      // Wave clear once all viruses are neutralized (remaining bacteria get auto-bonus or cleaned up)
      this.waveClearDelay += dt;
      if (this.waveClearDelay >= 1.1) {
        this.audio?.playWaveClear();
        this.addScore(250 * this.wave, this.bounds.cannonX, this.bounds.top + 110, `WAVE ${this.wave} CLEAR!`);
        this.startWave(this.wave + 1);
      }
    }

    this.updateWastes(dt);
    this.updateAntibodyShots(dt);
    this.updateViruses(dt);
    this.updateBacteriaAndClumps(dt);
    this.updateMacrophages(dt);
    this.updateShockwaves(dt);
    this.updateParticles(dt);

    this.renderEffects();
    this.renderTrajectoryPreview();
  }

  private pollKeyboardAndGamepad(dt: number): void {
    const turnSpeed = 2.0;
    if (this.cursors?.left.isDown || this.keyA?.isDown) {
      this.aimAngle = clampAimAngle(this.aimAngle - turnSpeed * dt);
    }
    if (this.cursors?.right.isDown || this.keyD?.isDown) {
      this.aimAngle = clampAimAngle(this.aimAngle + turnSpeed * dt);
    }
    if (this.cursors?.up.isDown || this.keyW?.isDown) {
      this.aimPower = Phaser.Math.Clamp(this.aimPower + 0.65 * dt, 0.65, 1.15);
    }
    if (this.cursors?.down.isDown || this.keyS?.isDown) {
      this.aimPower = Phaser.Math.Clamp(this.aimPower - 0.65 * dt, 0.65, 1.15);
    }

    if (
      (this.keyEnter && Phaser.Input.Keyboard.JustDown(this.keyEnter)) ||
      (this.keyF && Phaser.Input.Keyboard.JustDown(this.keyF))
    ) {
      this.fireStandard();
    }
    if (
      (this.keySpace && Phaser.Input.Keyboard.JustDown(this.keySpace)) ||
      (this.keyE && Phaser.Input.Keyboard.JustDown(this.keyE))
    ) {
      this.fireSpecial();
    }
    if (
      (this.keyP && Phaser.Input.Keyboard.JustDown(this.keyP)) ||
      (this.keyEsc && Phaser.Input.Keyboard.JustDown(this.keyEsc))
    ) {
      this.pauseGame();
    }

    // Hardware Gamepad support
    const pads = navigator.getGamepads?.();
    if (pads) {
      for (const pad of pads) {
        if (!pad) continue;
        const ax = pad.axes[0] ?? 0;
        const ay = pad.axes[1] ?? 0;
        if (Math.abs(ax) > 0.2) {
          this.aimAngle = clampAimAngle(this.aimAngle + ax * turnSpeed * dt);
        }
        if (Math.abs(ay) > 0.2) {
          this.aimPower = Phaser.Math.Clamp(this.aimPower - ay * 0.65 * dt, 0.65, 1.15);
        }
        const firePressed = Boolean(pad.buttons[0]?.pressed || pad.buttons[7]?.pressed);
        const specialPressed = Boolean(pad.buttons[1]?.pressed || pad.buttons[2]?.pressed || pad.buttons[6]?.pressed);
        if (firePressed && !this.gamepadPrevFire) {
          this.fireStandard();
        }
        if (specialPressed && !this.gamepadPrevSpecial) {
          this.fireSpecial();
        }
        this.gamepadPrevFire = firePressed;
        this.gamepadPrevSpecial = specialPressed;
        break;
      }
    }
  }

  private updateAmbientBubbles(dt: number): void {
    const w = this.scale.width;
    const h = this.scale.height;
    for (const b of this.bubbles) {
      b.y -= b.speed * dt;
      b.x += Math.sin(this.simTime * 0.8 + b.drift) * 8 * dt;
      if (b.y < -20) {
        b.y = h + 20;
        b.x = Math.random() * w;
      }
    }
  }

  private updateHostCells(dt: number): void {
    for (const hc of this.hostCells) {
      hc.phase += dt * 2.1;
      hc.y = hc.baseY + Math.sin(hc.phase) * 3.5 * this.unitScale;
      hc.sprite.setPosition(hc.x, hc.y);

      if (hc.damageFlash > 0) {
        hc.damageFlash = Math.max(0, hc.damageFlash - dt);
        if (hc.damageFlash > 0) {
          hc.sprite.setTint(0xff3366).setTintMode(Phaser.TintModes.FILL);
        } else {
          hc.sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
        }
      }
    }
  }

  private updateWastes(dt: number): void {
    for (const w of this.wastes) {
      w.x += w.vx * dt;
      w.y += w.vy * dt;
      if (w.x < this.bounds.left + w.radius + 14) {
        w.x = this.bounds.left + w.radius + 14;
        w.vx = Math.abs(w.vx);
      } else if (w.x > this.bounds.right - w.radius - 14) {
        w.x = this.bounds.right - w.radius - 14;
        w.vx = -Math.abs(w.vx);
      }
      const minY = this.bounds.top + this.bounds.height * 0.28;
      const maxY = this.bounds.top + this.bounds.height * 0.64;
      if (w.y < minY) {
        w.y = minY;
        w.vy = Math.abs(w.vy);
      } else if (w.y > maxY) {
        w.y = maxY;
        w.vy = -Math.abs(w.vy);
      }
      w.sprite.setPosition(w.x, w.y);
      w.sprite.rotation += w.rotSpeed * dt;
    }
  }

  private updateAntibodyShots(dt: number): void {
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i];
      s.life -= dt;
      s.vy += PROJECTILE_GRAVITY * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;

      // Membrane wall ricochets
      let bounced = false;
      if (s.x < this.bounds.left + 10) {
        s.x = this.bounds.left + 10;
        s.vx = Math.abs(s.vx) * 0.94;
        s.bounces++;
        bounced = true;
      } else if (s.x > this.bounds.right - 10) {
        s.x = this.bounds.right - 10;
        s.vx = -Math.abs(s.vx) * 0.94;
        s.bounces++;
        bounced = true;
      }
      if (s.y < this.bounds.top + 10) {
        s.y = this.bounds.top + 10;
        s.vy = Math.abs(s.vy) * 0.92;
        s.bounces++;
        bounced = true;
      }
      if (bounced) {
        this.spawnParticles(s.x, s.y, 0x67f3ff, 4, 90);
        this.audio?.playBounce();
      }

      s.sprite.setPosition(s.x, s.y);
      s.sprite.setRotation(Math.atan2(s.vy, s.vx) + Math.PI / 2);

      s.trail.push({ x: s.x, y: s.y });
      if (s.trail.length > (s.isSpecial ? 10 : 7)) {
        s.trail.shift();
      }

      if (s.life <= 0 || s.bounces > MAX_WALL_BOUNCES || s.y > this.bounds.bottom + 40) {
        s.sprite.destroy();
        this.shots.splice(i, 1);
        continue;
      }

      // Check Cellular Waste collision (blocks standard shots, special Plasma Wave pierces!)
      let consumed = false;
      if (!s.isSpecial) {
        for (const w of this.wastes) {
          const dx = s.x - w.x;
          const dy = s.y - w.y;
          const hitR = w.radius + 7 * this.unitScale;
          if (dx * dx + dy * dy <= hitR * hitR) {
            this.spawnParticles(s.x, s.y, 0x94a3b8, 6, 110);
            this.audio?.playWasteHit();
            consumed = true;
            break;
          }
        }
      }
      if (consumed) {
        s.sprite.destroy();
        this.shots.splice(i, 1);
        continue;
      }

      // Check Virus collisions
      for (let vIdx = this.viruses.length - 1; vIdx >= 0; vIdx--) {
        const v = this.viruses[vIdx];
        if (s.hitIds.has(v.id)) continue;
        const dx = s.x - v.x;
        const dy = s.y - v.y;
        const hitR = v.radius + 10 * this.unitScale;
        if (dx * dx + dy * dy <= hitR * hitR) {
          s.hitIds.add(v.id);

          // Mutated lower spike shield deflects standard bursts!
          if (v.mutant && !s.isSpecial && isMutantShieldDeflect(s.x, s.y, v.x, v.y)) {
            const nx = dx / Math.max(1, Math.hypot(dx, dy));
            const ny = dy / Math.max(1, Math.hypot(dx, dy));
            const dot = s.vx * nx + s.vy * ny;
            s.vx = (s.vx - 2 * dot * nx) * 0.72;
            s.vy = (s.vy - 2 * dot * ny) * 0.72;
            s.bounces++;
            this.spawnParticles(s.x, s.y, 0xfbbf24, 7, 150);
            this.showFloatingText(v.x, v.y + v.radius * 0.8, 'DEFLECTED!', '#fbbf24', 13);
            this.audio?.playDeflect();
            break;
          }

          // Coat the viral spike!
          this.coatVirus(v, vIdx, s.x, s.y, s.isSpecial ? 2 : 1);
          if (!s.isSpecial) {
            consumed = true;
          }
          break;
        }
      }

      if (consumed) {
        s.sprite.destroy();
        this.shots.splice(i, 1);
        continue;
      }

      // Check Bacteria collisions (Agglutination Glue!)
      for (const b of this.bacteria) {
        if (s.hitIds.has(b.id)) continue;
        const dx = s.x - b.x;
        const dy = s.y - b.y;
        const hitR = b.radius + 11 * this.unitScale;
        if (dx * dx + dy * dy <= hitR * hitR) {
          s.hitIds.add(b.id);
          this.tagBacterium(b);
          if (!s.isSpecial) {
            consumed = true;
          }
          break;
        }
      }

      if (consumed) {
        s.sprite.destroy();
        this.shots.splice(i, 1);
      }
    }
  }

  private coatVirus(v: VirusEntity, vIdx: number, hitX: number, hitY: number, amount: number): void {
    v.coat += amount;
    v.flashTimer = 0.12;
    this.spawnParticles(hitX, hitY, 0x22f5ff, 8, 130);

    // Visually latch a miniature glowing cyan Y-antibody onto the virus rim
    const angle = Math.atan2(hitY - v.y, hitX - v.x);
    const ax = v.x + Math.cos(angle) * (v.radius * 0.88);
    const ay = v.y + Math.sin(angle) * (v.radius * 0.88);
    const latched = this.add
      .image(ax, ay, 'antibody_y')
      .setScale(0.085 * this.unitScale)
      .setRotation(angle - Math.PI / 2)
      .setDepth(11);
    latched.setData('offsetAngle', angle);
    v.attachedAntibodies.push(latched);

    if (v.coat >= v.maxCoat) {
      this.neutralizeVirus(vIdx);
    } else {
      this.audio?.playCoat();
    }
  }

  private neutralizeVirus(vIdx: number): void {
    const v = this.viruses[vIdx];
    this.virusesNeutralized++;
    this.bumpCombo();

    const basePts = v.mutant ? 250 : 120;
    const pts = basePts * this.combo;
    this.addScore(pts, v.x, v.y, v.mutant ? `SHATTERED +${pts}` : `NEUTRALIZED +${pts}`);

    this.spawnParticles(v.x, v.y, 0x22f5ff, 16, 190);
    this.spawnParticles(v.x, v.y, v.mutant ? 0xfbbf24 : 0xf43f5e, 10, 150);
    this.audio?.playNeutralize();

    for (const ab of v.attachedAntibodies) {
      ab.destroy();
    }
    v.sprite.destroy();
    this.viruses.splice(vIdx, 1);
  }

  private updateViruses(dt: number): void {
    const speed = this.currentWaveDef.virusSpeed * Math.max(0.8, this.unitScale);

    for (let i = this.viruses.length - 1; i >= 0; i--) {
      const v = this.viruses[i];
      v.wobblePhase += dt * 2.6;

      const host = this.hostCells[v.targetHostIndex] ?? this.hostCells[0];
      const dx = host.x - v.x;
      const dy = host.y - v.y;
      const dist = Math.max(1, Math.hypot(dx, dy));

      // Coated viruses slow down as their spikes are blocked
      const slowFactor = Math.max(0.45, 1 - v.coat * 0.22);
      const desiredVx = (dx / dist) * speed * slowFactor + Math.sin(v.wobblePhase) * 26 * this.unitScale;
      const desiredVy = (dy / dist) * speed * slowFactor;

      v.vx = Phaser.Math.Linear(v.vx, desiredVx, dt * 2.2);
      v.vy = Phaser.Math.Linear(v.vy, desiredVy, dt * 2.2);
      v.x += v.vx * dt;
      v.y += v.vy * dt;

      v.x = Phaser.Math.Clamp(v.x, this.bounds.left + v.radius, this.bounds.right - v.radius);
      v.sprite.setPosition(v.x, v.y);
      v.sprite.setRotation(Math.sin(v.wobblePhase * 0.7) * 0.14);

      if (v.flashTimer > 0) {
        v.flashTimer -= dt;
        if (v.flashTimer > 0) {
          v.sprite.setTint(0x67f3ff).setTintMode(Phaser.TintModes.FILL);
        } else {
          v.sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
        }
      }

      // Keep latched Y-antibodies synced to virus rim
      for (const ab of v.attachedAntibodies) {
        const ang = (ab.getData('offsetAngle') as number) ?? 0;
        ab.setPosition(v.x + Math.cos(ang) * (v.radius * 0.88), v.y + Math.sin(ang) * (v.radius * 0.88));
      }

      // Check docking with host cell!
      if (dist <= v.radius + 26 * this.unitScale) {
        this.onVirusDocked(i, host);
      }
    }
  }

  private onVirusDocked(vIdx: number, host: HostCell): void {
    const v = this.viruses[vIdx];
    host.damageFlash = 0.45;
    this.hostIntegrity = Math.max(0, this.hostIntegrity - (v.mutant ? 25 : 20));
    this.combo = 1;
    this.comboTimer = 0;

    this.spawnParticles(host.x, host.y, 0xff3366, 18, 200);
    this.showFloatingText(host.x, host.y - 26, 'HOST DOCKED!', '#ff5c7c', 16);
    this.cameras.main.shake(220, 0.011);
    this.audio?.playHostHit();
    try {
      navigator.vibrate?.([35, 30, 35]);
    } catch {
      // ignore
    }

    for (const ab of v.attachedAntibodies) {
      ab.destroy();
    }
    v.sprite.destroy();
    this.viruses.splice(vIdx, 1);

    if (this.hostIntegrity <= 0) {
      this.triggerGameOver();
    } else {
      this.emitHud();
    }
  }

  // --- Bacteria & Agglutination Clumping ---

  private tagBacterium(b: BacteriumEntity): void {
    const wasSticky = b.sticky;
    b.sticky = true;
    b.vx *= 0.25;
    b.vy *= 0.25;

    if (!b.attachedAntibody) {
      b.attachedAntibody = this.add
        .image(b.x, b.y - 12 * this.unitScale, 'antibody_y')
        .setScale(0.08 * this.unitScale)
        .setDepth(10);
    }

    this.spawnParticles(b.x, b.y, 0x22f5ff, 8, 120);
    this.audio?.playGlue();

    // Immediately check if we can glue into a nearby sticky bacterium or clump
    const mergeRadius = 158 * this.unitScale;
    let joinedClump: ClumpEntity | null = null;

    for (const other of this.bacteria) {
      if (other.id === b.id || !other.sticky) continue;
      const dist = Math.hypot(other.x - b.x, other.y - b.y);
      if (dist <= mergeRadius) {
        if (other.clumpId !== null) {
          joinedClump = this.clumps.find((c) => c.id === other.clumpId) ?? null;
          if (joinedClump) break;
        } else {
          // Create a brand new clump containing both!
          joinedClump = this.createClump([other, b]);
          break;
        }
      }
    }

    if (joinedClump && b.clumpId !== joinedClump.id) {
      this.addMemberToClump(joinedClump, b);
    } else if (wasSticky && b.clumpId === null) {
      // Hitting an already-sticky lone bacterium immobilizes it into a size-1 clump
      this.createClump([b]);
    }
  }

  private createClump(members: BacteriumEntity[]): ClumpEntity {
    const id = this.nextClumpId++;
    const label = this.add
      .text(0, 0, '', {
        fontFamily: 'LilitaOne, ChakraPetch, sans-serif',
        fontSize: `${Math.round(14 * this.unitScale)}px`,
        color: '#fef08a',
        stroke: '#032038',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(16);

    const clump: ClumpEntity = {
      id,
      memberIds: [],
      x: 0,
      y: 0,
      label,
      targetedByMacrophage: null,
      pulsePhase: 0,
    };
    this.clumps.push(clump);

    for (const m of members) {
      this.addMemberToClump(clump, m);
    }
    return clump;
  }

  private addMemberToClump(clump: ClumpEntity, b: BacteriumEntity): void {
    if (b.clumpId === clump.id) return;

    // If b belonged to another clump, merge that clump into this one
    if (b.clumpId !== null) {
      const oldIdx = this.clumps.findIndex((c) => c.id === b.clumpId);
      if (oldIdx !== -1) {
        const old = this.clumps[oldIdx];
        for (const mid of old.memberIds) {
          const mb = this.bacteria.find((item) => item.id === mid);
          if (mb) {
            mb.clumpId = clump.id;
            if (!clump.memberIds.includes(mid)) clump.memberIds.push(mid);
          }
        }
        old.label.destroy();
        this.clumps.splice(oldIdx, 1);
      }
    } else {
      b.clumpId = clump.id;
      if (!clump.memberIds.includes(b.id)) {
        clump.memberIds.push(b.id);
      }
    }

    b.vx = 0;
    b.vy = 0;
    this.recomputeClumpCenter(clump);

    if (clump.memberIds.length === 3) {
      this.showFloatingText(clump.x, clump.y - 26, 'GIANT CLUMP ×3!', '#67f3ff', 17);
    }
  }

  private recomputeClumpCenter(clump: ClumpEntity): void {
    let sx = 0;
    let sy = 0;
    let count = 0;
    for (const id of clump.memberIds) {
      const b = this.bacteria.find((item) => item.id === id);
      if (b) {
        sx += b.x;
        sy += b.y;
        count++;
      }
    }
    if (count > 0) {
      clump.x = sx / count;
      clump.y = sy / count;
      clump.label.setPosition(clump.x, clump.y - 30 * this.unitScale);
      clump.label.setText(count >= 3 ? `GIANT ×${count}!` : `CLUMP ×${count}`);
      clump.label.setColor(count >= 3 ? '#fef08a' : '#67f3ff');
    }
  }

  private updateBacteriaAndClumps(dt: number): void {
    const pullRadius = 175 * this.unitScale;
    const snapDist = 56 * this.unitScale;

    // Merge nearby clumps together so players form Giant Clusters (3+) fluidly
    const clumpMergeDist = 155 * this.unitScale;
    for (let i = 0; i < this.clumps.length; i++) {
      for (let j = i + 1; j < this.clumps.length; j++) {
        const c1 = this.clumps[i];
        const c2 = this.clumps[j];
        if (Math.hypot(c1.x - c2.x, c1.y - c2.y) <= clumpMergeDist) {
          const memberId = c2.memberIds[0];
          const member = this.bacteria.find((b) => b.id === memberId);
          if (member) {
            this.addMemberToClump(c1, member);
            j--;
          }
        }
      }
    }

    for (const b of this.bacteria) {
      b.swimPhase += dt * 4.5;

      if (b.clumpId !== null) {
        // Pull gently toward clump center so members sit snugly glued together
        const clump = this.clumps.find((c) => c.id === b.clumpId);
        if (clump) {
          const dx = clump.x - b.x;
          const dy = clump.y - b.y;
          const d = Math.hypot(dx, dy);
          if (d > 24 * this.unitScale) {
            b.x += (dx / d) * 90 * dt;
            b.y += (dy / d) * 90 * dt;
          }
        }
      } else {
        // Free-swimming or sticky-drifting bacterium
        if (b.sticky) {
          // Gently attract toward nearest sticky bacterium or clump
          for (const other of this.bacteria) {
            if (other.id === b.id || !other.sticky) continue;
            const dx = other.x - b.x;
            const dy = other.y - b.y;
            const d = Math.hypot(dx, dy);
            if (d < pullRadius && d > 1) {
              b.x += (dx / d) * 75 * dt;
              b.y += (dy / d) * 75 * dt;
              if (d <= snapDist) {
                if (other.clumpId !== null) {
                  const clump = this.clumps.find((c) => c.id === other.clumpId);
                  if (clump) this.addMemberToClump(clump, b);
                } else {
                  this.createClump([other, b]);
                }
                break;
              }
            }
          }
        }

        b.x += b.vx * dt;
        b.y += (b.vy + Math.sin(b.swimPhase) * (b.sticky ? 6 : 24) * this.unitScale) * dt;

        // Bounce cleanly inside upper-mid arena
        if (b.x < this.bounds.left + 26 * this.unitScale) {
          b.x = this.bounds.left + 26 * this.unitScale;
          b.vx = Math.abs(b.vx);
          b.sprite.setFlipX(false);
        } else if (b.x > this.bounds.right - 26 * this.unitScale) {
          b.x = this.bounds.right - 26 * this.unitScale;
          b.vx = -Math.abs(b.vx);
          b.sprite.setFlipX(true);
        }

        const minY = this.bounds.top + 30 * this.unitScale;
        const maxY = this.bounds.top + this.bounds.height * 0.68;
        if (b.y < minY) {
          b.y = minY;
          b.vy = Math.abs(b.vy);
        } else if (b.y > maxY) {
          b.y = maxY;
          b.vy = -Math.abs(b.vy);
        }
      }

      b.sprite.setPosition(b.x, b.y);
      b.sprite.setRotation(Math.sin(b.swimPhase) * (b.clumpId !== null ? 0.05 : 0.14));
      if (b.attachedAntibody) {
        b.attachedAntibody.setPosition(b.x, b.y - 14 * this.unitScale);
      }
    }

    for (const c of this.clumps) {
      c.pulsePhase += dt * 4.2;
      this.recomputeClumpCenter(c);
    }
  }

  // --- Friendly Macrophages & Giant Cluster Shockwaves ---

  private updateMacrophages(dt: number): void {
    for (const m of this.macrophages) {
      m.patrolPhase += dt * 1.4;
      if (m.eatPulse > 0) {
        m.eatPulse = Math.max(0, m.eatPulse - dt * 3);
      }

      let targetX = m.homeX + Math.sin(m.patrolPhase) * 28 * this.unitScale;
      let targetY = m.homeY + Math.cos(m.patrolPhase * 0.8) * 46 * this.unitScale;
      let speed = 95 * this.unitScale;

      if (this.screen === 'playing') {
        // Validate existing target clump
        let targetClump = m.targetClumpId !== null
          ? this.clumps.find((c) => c.id === m.targetClumpId) ?? null
          : null;

        if (!targetClump) {
          m.targetClumpId = null;
          // Pick the largest unclaimed clump (prefer Giant Clusters!)
          let bestClump: ClumpEntity | null = null;
          for (const c of this.clumps) {
            if (c.targetedByMacrophage !== null && c.targetedByMacrophage !== m.id) continue;
            if (!bestClump || c.memberIds.length > bestClump.memberIds.length) {
              bestClump = c;
            }
          }
          if (bestClump) {
            targetClump = bestClump;
            m.targetClumpId = bestClump.id;
            bestClump.targetedByMacrophage = m.id;
          }
        }

        if (targetClump) {
          targetX = targetClump.x;
          targetY = targetClump.y;
          speed = (targetClump.memberIds.length >= 3 ? 255 : 195) * this.unitScale;

          const dist = Math.hypot(targetX - m.x, targetY - m.y);
          if (dist <= 30 * this.unitScale) {
            this.engulfClump(m, targetClump);
            m.targetClumpId = null;
          }
        }
      }

      const dx = targetX - m.x;
      const dy = targetY - m.y;
      const dist = Math.max(1, Math.hypot(dx, dy));
      const step = Math.min(dist, speed * dt);
      m.x += (dx / dist) * step;
      m.y += (dy / dist) * step;

      m.sprite.setPosition(m.x, m.y);
      const baseScale = 0.31 * this.unitScale;
      const wobble = 1 + Math.sin(m.patrolPhase * 2.2) * 0.04 + m.eatPulse * 0.22;
      m.sprite.setScale(baseScale * wobble, baseScale * (2 - wobble));
    }
  }

  private engulfClump(m: MacrophageEntity, clump: ClumpEntity): void {
    const count = clump.memberIds.length;
    const cx = clump.x;
    const cy = clump.y;

    m.eatPulse = 1.0;
    this.bumpCombo();

    // Remove clumped bacteria
    for (const id of clump.memberIds) {
      const idx = this.bacteria.findIndex((b) => b.id === id);
      if (idx !== -1) {
        const b = this.bacteria[idx];
        b.attachedAntibody?.destroy();
        b.sprite.destroy();
        this.bacteria.splice(idx, 1);
      }
    }

    const cIdx = this.clumps.findIndex((c) => c.id === clump.id);
    if (cIdx !== -1) {
      this.clumps[cIdx].label.destroy();
      this.clumps.splice(cIdx, 1);
    }

    const pts = 140 * count * this.combo;
    this.addScore(pts, cx, cy, `CLEANUP ×${count} +${pts}`);
    this.spawnParticles(cx, cy, 0xa3e635, 12 + count * 3, 175);
    this.audio?.playMacrophage();

    // Giant Cluster (3+ bacteria) triggers AGGLUTINATION SHOCKWAVE + refills Special Ammo!
    if (count >= 3) {
      this.triggerClusterShockwave(cx, cy, count);
    }
  }

  private triggerClusterShockwave(x: number, y: number, clumpSize: number): void {
    this.shockwavesTriggered++;
    const maxRadius = (210 + (clumpSize - 3) * 35) * this.unitScale;

    this.shockwaves.push({
      x,
      y,
      radius: 16,
      maxRadius,
      alpha: 1,
      color: 0x22f5ff,
    });
    this.shockwaves.push({
      x,
      y,
      radius: 8,
      maxRadius: maxRadius * 0.82,
      alpha: 0.95,
      color: 0xfef08a,
    });

    // Refill Special Plasma Wave ammo!
    if (this.specialAmmo < this.maxSpecialAmmo) {
      this.specialAmmo++;
    }

    this.showFloatingText(x, y - 34, 'SHOCKWAVE! +1 PLASMA WAVE', '#fef08a', 20);
    this.spawnParticles(x, y, 0x22f5ff, 26, 280);
    this.spawnParticles(x, y, 0xfef08a, 16, 240);
    this.cameras.main.shake(200, 0.009);
    this.audio?.playShockwave();
    try {
      navigator.vibrate?.(35);
    } catch {
      // ignore
    }

    // Pop nearby viruses (even Mutated Viruses!) and glue nearby bacteria
    for (let i = this.viruses.length - 1; i >= 0; i--) {
      const v = this.viruses[i];
      if (Math.hypot(v.x - x, v.y - y) <= maxRadius) {
        this.neutralizeVirus(i);
      }
    }

    for (const b of this.bacteria) {
      if (!b.sticky && Math.hypot(b.x - x, b.y - y) <= maxRadius) {
        this.tagBacterium(b);
      }
    }

    this.emitHud();
  }

  private updateShockwaves(dt: number): void {
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.radius += (sw.maxRadius - sw.radius) * Math.min(1, dt * 8.5) + 140 * dt;
      sw.alpha -= dt * 1.65;
      if (sw.alpha <= 0 || sw.radius >= sw.maxRadius) {
        this.shockwaves.splice(i, 1);
      }
    }
  }

  private spawnParticles(x: number, y: number, color: number, count: number, maxSpeed: number): void {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.3 + Math.random() * 0.7) * maxSpeed;
      const life = 0.28 + Math.random() * 0.34;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        radius: (2.5 + Math.random() * 4.5) * this.unitScale,
        color,
        life,
        maxLife: life,
      });
    }
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }
  }

  // --- Rendering Vector Effects & Physics Trajectory Arc ---

  private renderEffects(): void {
    const g = this.fxGraphics;
    g.clear();

    // Ambient bubbles
    for (const b of this.bubbles) {
      g.fillStyle(0x7ee8fa, b.alpha);
      g.fillCircle(b.x, b.y, b.radius);
      g.lineStyle(1, 0xe0faff, b.alpha * 0.9);
      g.strokeCircle(b.x, b.y, b.radius);
    }

    // Subtle glowing ricochet wall rails along left & right arena boundaries
    g.lineStyle(3, 0x22f5ff, 0.24);
    g.beginPath();
    g.moveTo(this.bounds.left, this.bounds.top + 12);
    g.lineTo(this.bounds.left, this.bounds.bottom - 18);
    g.moveTo(this.bounds.right, this.bounds.top + 12);
    g.lineTo(this.bounds.right, this.bounds.bottom - 18);
    g.strokePath();

    // Sticky bacteria auras & Agglutination Clump glue bridges
    for (const b of this.bacteria) {
      if (b.sticky) {
        g.fillStyle(0x22f5ff, 0.2);
        g.fillCircle(b.x, b.y, b.radius * 1.28);
        g.lineStyle(2, 0x67f3ff, 0.55);
        g.strokeCircle(b.x, b.y, b.radius * 1.28);
      }
    }

    for (const c of this.clumps) {
      const members = c.memberIds
        .map((id) => this.bacteria.find((b) => b.id === id))
        .filter((b): b is BacteriumEntity => Boolean(b));

      const isGiant = members.length >= 3;
      const pulse = 1 + Math.sin(c.pulsePhase) * 0.08;
      g.fillStyle(isGiant ? 0xfef08a : 0x22f5ff, isGiant ? 0.16 : 0.12);
      g.fillCircle(c.x, c.y, (30 + members.length * 9) * this.unitScale * pulse);
      g.lineStyle(2.5, isGiant ? 0xfef08a : 0x67f3ff, 0.65);
      g.strokeCircle(c.x, c.y, (30 + members.length * 9) * this.unitScale * pulse);

      // Draw glowing cyan antibody glue tethers between clumped bacteria
      g.lineStyle(3, 0x67f3ff, 0.85);
      for (let i = 0; i < members.length; i++) {
        for (let j = i + 1; j < members.length; j++) {
          g.beginPath();
          g.moveTo(members[i].x, members[i].y);
          g.lineTo(members[j].x, members[j].y);
          g.strokePath();
        }
      }
    }

    // Mutated virus golden shield arc visual cue
    for (const v of this.viruses) {
      if (v.mutant) {
        g.lineStyle(4, 0xfbbf24, 0.72);
        g.beginPath();
        g.arc(v.x, v.y, v.radius + 5 * this.unitScale, 0.35, Math.PI - 0.35, false);
        g.strokePath();
      }
    }

    // Antibody shot glowing trails
    for (const s of this.shots) {
      if (s.isSpecial) {
        g.fillStyle(0xfef08a, 0.22);
        g.fillCircle(s.x, s.y, 18 * this.unitScale);
        g.lineStyle(2, 0xfef08a, 0.72);
        g.strokeCircle(s.x, s.y, 18 * this.unitScale);
      }
      if (s.trail.length < 2) continue;
      const color = s.isSpecial ? 0xfef08a : 0x22f5ff;
      for (let i = 1; i < s.trail.length; i++) {
        const alpha = (i / s.trail.length) * 0.65;
        g.lineStyle((s.isSpecial ? 5 : 3) * this.unitScale, color, alpha);
        g.beginPath();
        g.moveTo(s.trail[i - 1].x, s.trail[i - 1].y);
        g.lineTo(s.trail[i].x, s.trail[i].y);
        g.strokePath();
      }
    }

    // Shockwave rings
    for (const sw of this.shockwaves) {
      g.lineStyle(6 * this.unitScale, sw.color, Math.max(0, sw.alpha));
      g.strokeCircle(sw.x, sw.y, sw.radius);
      g.fillStyle(sw.color, Math.max(0, sw.alpha * 0.12));
      g.fillCircle(sw.x, sw.y, sw.radius);
    }

    // Juice particles
    for (const p of this.particles) {
      const a = Math.max(0, p.life / p.maxLife);
      g.fillStyle(p.color, a);
      g.fillCircle(p.x, p.y, p.radius * a);
    }
  }

  private renderTrajectoryPreview(): void {
    const g = this.aimGraphics;
    g.clear();

    const barrelLen = 46 * this.unitScale;
    const startX = this.bounds.cannonX + Math.cos(this.aimAngle) * barrelLen;
    const startY = this.bounds.cannonY + Math.sin(this.aimAngle) * barrelLen;
    const speed = STANDARD_LAUNCH_SPEED * this.aimPower * Math.max(0.82, this.unitScale);

    const pts = simulateTrajectory(
      startX,
      startY,
      this.aimAngle,
      speed,
      this.bounds,
      this.wastes,
      40,
      0.025,
    );

    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const frac = 1 - i / pts.length;
      if (p.bounced) {
        g.lineStyle(2.5, 0xfef08a, 0.9);
        g.strokeCircle(p.x, p.y, 9 * this.unitScale);
      }
      if (i % 2 === 0) {
        g.fillStyle(0x67f3ff, 0.25 + frac * 0.65);
        g.fillCircle(p.x, p.y, (2.4 + frac * 3.2) * this.unitScale);
      }
    }
  }

  // --- Scoring, Floating Text & Game Over ---

  private bumpCombo(): void {
    this.combo = Math.min(12, this.combo + 1);
    this.comboTimer = 4.0;
  }

  private addScore(points: number, x: number, y: number, label: string): void {
    this.score += points;
    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      this.isNewRecord = true;
      this.bus.emit('newBest', this.bestScore, this.wave);
    }
    this.showFloatingText(x, y, label, '#67f3ff', 16);
    this.emitHud();
  }

  private showFloatingText(x: number, y: number, text: string, color: string, sizePx: number): void {
    const txt = this.add
      .text(x, y, text, {
        fontFamily: 'LilitaOne, ChakraPetch, sans-serif',
        fontSize: `${Math.round(sizePx * this.unitScale)}px`,
        color,
        stroke: '#03172b',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(20);

    this.tweens.add({
      targets: txt,
      y: y - 42 * this.unitScale,
      alpha: 0,
      duration: 850,
      ease: 'Cubic.easeOut',
      onComplete: () => txt.destroy(),
    });
  }

  private triggerGameOver(): void {
    this.screen = 'gameover';
    this.bus.emit('gameover', this.score, this.wave);
    this.emitHud();
  }

  private clearCombatEntities(): void {
    for (const s of this.shots) s.sprite.destroy();
    this.shots = [];

    for (const v of this.viruses) {
      for (const ab of v.attachedAntibodies) ab.destroy();
      v.sprite.destroy();
    }
    this.viruses = [];

    for (const b of this.bacteria) {
      b.attachedAntibody?.destroy();
      b.sprite.destroy();
    }
    this.bacteria = [];

    for (const c of this.clumps) c.label.destroy();
    this.clumps = [];

    for (const w of this.wastes) w.sprite.destroy();
    this.wastes = [];

    this.shockwaves = [];
    this.particles = [];
  }

  private clearAllEntities(): void {
    this.clearCombatEntities();
    for (const hc of this.hostCells) hc.sprite.destroy();
    this.hostCells = [];
    for (const m of this.macrophages) m.sprite.destroy();
    this.macrophages = [];
  }

  public getHudSnapshot(): HudSnapshot {
    return {
      screen: this.screen,
      score: this.score,
      bestScore: this.bestScore,
      wave: this.wave,
      combo: this.combo,
      hostIntegrity: this.hostIntegrity,
      maxIntegrity: this.maxIntegrity,
      specialAmmo: this.specialAmmo,
      maxSpecialAmmo: this.maxSpecialAmmo,
      virusesNeutralized: this.virusesNeutralized,
      shockwavesTriggered: this.shockwavesTriggered,
      isNewRecord: this.isNewRecord,
    };
  }

  public getDebugState() {
    return {
      screen: this.screen,
      score: this.score,
      bestScore: this.bestScore,
      wave: this.wave,
      combo: this.combo,
      lives: Math.ceil(this.hostIntegrity / 20),
      hostIntegrity: this.hostIntegrity,
      specialAmmo: this.specialAmmo,
      virusesActive: this.viruses.length,
      bacteriaActive: this.bacteria.length,
      clumpsActive: this.clumps.length,
      shockwavesTriggered: this.shockwavesTriggered,
      player: {
        x: Math.round(this.bounds?.cannonX ?? 0),
        y: Math.round(this.bounds?.cannonY ?? 0),
        aimAngle: Number(this.aimAngle.toFixed(3)),
      },
    };
  }

  private emitHud(): void {
    this.bus.emit('hud', this.getHudSnapshot());
  }
}
