import Phaser from 'phaser';
import {
  BLOODSTREAM_X,
  BREACH_DAMAGE,
  BREACH_X,
  ENGULF_STAMINA_COST,
  EXHAUST_RECOVER,
  EXHAUST_THRESHOLD,
  FEVER_DURATION_SEC,
  FEVER_REINFORCEMENT_COUNT,
  FLARE_COOLDOWN_SEC,
  FLARE_RADIUS,
  FLARE_REINFORCEMENT_COUNT,
  FLARE_SLOW_DURATION,
  FLARE_STAMINA_COST,
  getWaveConfig,
  HEAL_PHASE_DURATION,
  MAX_HEALTH,
  MAX_STAMINA,
  PALETTE,
  PLATELET_HEAL_HP,
  PLATELET_STAMINA_RESTORE,
  PLAY_BOTTOM,
  PLAY_TOP,
  PLAYER_DISPLAY_SIZE,
  PLAYER_EXHAUSTED_SPEED,
  PLAYER_RADIUS,
  PLAYER_SPEED,
  STAMINA_REGEN_PER_SEC,
  STAMINA_REGEN_TOXIC_DRAIN,
  WORLD_H,
  WORLD_W,
} from '../config';
import type { SoundController } from '../audio';
import type { HudUI } from '../ui';
import type { BacteriumKind, GameScreen, GameStateSnapshot, PersistentRecords } from '../types';

interface BacteriumEntity {
  sprite: Phaser.GameObjects.Image;
  kind: BacteriumKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  baseScale: number;
  hp: number;
  maxHp: number;
  speed: number;
  divideTimer: number;
  divideDuration: number;
  slowTimer: number;
  wobblePhase: number;
  hitFlash: number;
  generations: number;
}

interface ReinforcementEntity {
  sprite: Phaser.GameObjects.Image;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  speed: number;
  wobblePhase: number;
  engulfCooldown: number;
}

interface PlateletEntity {
  sprite: Phaser.GameObjects.Image;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  pulsePhase: number;
}

interface NecroticPocket {
  sprite: Phaser.GameObjects.Image;
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
  pulsePhase: number;
}

interface RingEffect {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: number;
  alpha: number;
  lineWidth: number;
  life: number;
  maxLife: number;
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

interface BloodCorpuscle {
  x: number;
  y: number;
  vy: number;
  rx: number;
  ry: number;
  alpha: number;
}

interface TissuePulseNode {
  x: number;
  y: number;
  baseR: number;
  phase: number;
}

export interface SceneServices {
  sound: SoundController;
  ui: HudUI;
  records: PersistentRecords;
  onSaveRecords: (records: PersistentRecords) => void;
  onReady: () => void;
}

export class GameScene extends Phaser.Scene {
  private services!: SceneServices;

  // Game state
  private screen: GameScreen = 'title';
  private score = 0;
  private health = MAX_HEALTH;
  private stamina = MAX_STAMINA;
  private exhausted = false;
  private inToxic = false;
  private wave = 1;
  private waveSpawnsRemaining = 0;
  private waveSpawnTimer = 0;
  private engulfedTotal = 0;
  private comboCount = 0;
  private comboTimer = 0;

  private feverActive = false;
  private feverTimer = 0;
  private temperature = 37.0;

  private healingActive = false;
  private healingTimer = 0;

  private flareCooldown = 0;
  private elapsed = 0;
  private screenShake = 0;
  private hudSyncAccum = 0;

  // Player state
  private playerSprite!: Phaser.GameObjects.Image;
  private playerX = 480;
  private playerY = WORLD_H * 0.5;
  private playerVx = 0;
  private playerVy = 0;
  private playerSquish = 0;
  private playerHitFlash = 0;
  private pointerTarget: { x: number; y: number } | null = null;
  private pointerDown = false;

  // Input keys
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private keys!: {
    W: Phaser.Input.Keyboard.Key;
    A: Phaser.Input.Keyboard.Key;
    S: Phaser.Input.Keyboard.Key;
    D: Phaser.Input.Keyboard.Key;
    SPACE: Phaser.Input.Keyboard.Key;
    E: Phaser.Input.Keyboard.Key;
    P: Phaser.Input.Keyboard.Key;
    ESC: Phaser.Input.Keyboard.Key;
    M: Phaser.Input.Keyboard.Key;
    ENTER: Phaser.Input.Keyboard.Key;
  };
  private gamepadFlarePrev = false;

  // Layers & Graphics
  private bgImage!: Phaser.GameObjects.Image;
  private envGfx!: Phaser.GameObjects.Graphics;
  private fxBackGfx!: Phaser.GameObjects.Graphics;
  private fxFrontGfx!: Phaser.GameObjects.Graphics;
  private feverOverlayGfx!: Phaser.GameObjects.Graphics;

  // Entity pools
  private bacteria: BacteriumEntity[] = [];
  private reinforcements: ReinforcementEntity[] = [];
  private platelets: PlateletEntity[] = [];
  private necroticPockets: NecroticPocket[] = [];
  private rings: RingEffect[] = [];
  private particles: ParticleDot[] = [];
  private corpuscles: BloodCorpuscle[] = [];
  private tissueNodes: TissuePulseNode[] = [];
  private floatingTexts: Phaser.GameObjects.Text[] = [];

  private resizeHandler?: (gameSize: Phaser.Structs.Size) => void;

  constructor() {
    super({ key: 'GameScene' });
  }

  public setServices(services: SceneServices): void {
    this.services = services;
  }

  public preload(): void {
    this.load.image('tissue_bg', 'assets/backgrounds/tissue_bg.png');
    this.load.image('macrophage', 'assets/sprites/macrophage.png');
    this.load.image('bacterium_crimson', 'assets/sprites/bacterium_crimson.png');
    this.load.image('bacterium_fast', 'assets/sprites/bacterium_fast.png');
    this.load.image('reinforcement', 'assets/sprites/reinforcement.png');
    this.load.image('platelet', 'assets/sprites/platelet.png');
    this.load.image('necrotic_pocket', 'assets/sprites/necrotic_pocket.png');
  }

  public create(): void {
    this.cameras.main.setBackgroundColor(PALETTE.bgDeep);

    // Extended background so wide/tall viewports never show bare edges
    this.bgImage = this.add.image(WORLD_W * 0.5, WORLD_H * 0.5, 'tissue_bg');
    this.bgImage.setDisplaySize(WORLD_W * 1.45, WORLD_H * 1.45);
    this.bgImage.setAlpha(0.88);
    this.bgImage.setDepth(0);

    // Living pulsing tissue overlay + Skin cut breach + Bloodstream channel
    this.envGfx = this.add.graphics().setDepth(2);
    this.fxBackGfx = this.add.graphics().setDepth(4);

    // Diegetic zone labels along left Skin Cut Breach and right Bloodstream Channel
    this.add
      .text(38, WORLD_H * 0.5, 'SKIN CUT BREACH', {
        fontFamily: 'LilitaOne, sans-serif',
        fontSize: '20px',
        color: '#ffb26b',
        letterSpacing: 3,
      })
      .setOrigin(0.5)
      .setRotation(-Math.PI * 0.5)
      .setAlpha(0.55)
      .setDepth(3);

    this.add
      .text(WORLD_W - 42, WORLD_H * 0.5, 'BLOODSTREAM', {
        fontFamily: 'LilitaOne, sans-serif',
        fontSize: '20px',
        color: '#ff9eb5',
        letterSpacing: 4,
      })
      .setOrigin(0.5)
      .setRotation(Math.PI * 0.5)
      .setAlpha(0.55)
      .setDepth(3);

    // Player Macrophage
    this.playerSprite = this.add.image(this.playerX, this.playerY, 'macrophage');
    this.playerSprite.setDisplaySize(PLAYER_DISPLAY_SIZE, PLAYER_DISPLAY_SIZE);
    this.playerSprite.setDepth(15);

    this.fxFrontGfx = this.add.graphics().setDepth(25);
    this.feverOverlayGfx = this.add.graphics().setDepth(30);

    // Precompute ambient tissue pulse nodes and bloodstream corpuscles
    this.initAmbientBiology();

    // Keyboard bindings
    if (this.input.keyboard) {
      this.cursors = this.input.keyboard.createCursorKeys();
      this.keys = {
        W: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
        A: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
        S: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
        D: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
        SPACE: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
        E: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E),
        P: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.P),
        ESC: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC),
        M: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.M),
        ENTER: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER),
      };

      this.keys.SPACE.on('down', () => {
        if (this.screen === 'playing') {
          this.triggerFlare();
        } else if (this.screen === 'title') {
          this.startGame();
        }
      });
      this.keys.E.on('down', () => {
        if (this.screen === 'playing') this.triggerFlare();
      });
      this.keys.ENTER.on('down', () => {
        if (this.screen === 'title') this.startGame();
        else if (this.screen === 'gameover') this.restartGame();
      });
      this.keys.P.on('down', () => this.togglePause());
      this.keys.ESC.on('down', () => this.togglePause());
      this.keys.M.on('down', () => {
        const muted = this.services.sound.toggleMute();
        this.services.ui.setMuteIcon(muted);
      });
    }

    // Pointer / Touch direct steering
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      this.services.sound.unlockAndLoad();
      if (this.screen !== 'playing') return;
      this.pointerDown = true;
      const wp = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
      this.pointerTarget = {
        x: Phaser.Math.Clamp(wp.x, BREACH_X + 20, BLOODSTREAM_X - 20),
        y: Phaser.Math.Clamp(wp.y, PLAY_TOP, PLAY_BOTTOM),
      };
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (!this.pointerDown || this.screen !== 'playing') return;
      const wp = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
      this.pointerTarget = {
        x: Phaser.Math.Clamp(wp.x, BREACH_X + 20, BLOODSTREAM_X - 20),
        y: Phaser.Math.Clamp(wp.y, PLAY_TOP, PLAY_BOTTOM),
      };
    });

    this.input.on('pointerup', () => {
      this.pointerDown = false;
    });

    // Responsive camera framing
    this.applyCameraLayout(this.scale.width, this.scale.height);
    this.resizeHandler = (gameSize: Phaser.Structs.Size) => {
      this.applyCameraLayout(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.resizeHandler);

    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
      }
      this.clearAllEntities();
    });

    // Seed a lively ambient attract scene on Title screen
    this.resetRunState('title');
    this.seedTitleShowcase();

    this.services.onReady();
    this.services.ui.sync(this.getSnapshot());
  }

  private applyCameraLayout(viewW: number, viewH: number): void {
    const cam = this.cameras.main;
    if (!cam) return;
    const zoom = Math.min(viewW / WORLD_W, viewH / WORLD_H);
    cam.setZoom(Math.max(0.25, zoom));
    cam.centerOn(WORLD_W * 0.5, WORLD_H * 0.5);
  }

  private initAmbientBiology(): void {
    this.tissueNodes = [];
    const cols = 10;
    const rows = 5;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const offsetX = r % 2 === 0 ? 0 : 52;
        const x = BREACH_X + 75 + c * 102 + offsetX;
        const y = PLAY_TOP + 55 + r * 116;
        if (x < BLOODSTREAM_X - 40) {
          this.tissueNodes.push({
            x,
            y,
            baseR: 26 + ((r * 7 + c * 13) % 14),
            phase: (r * 0.9 + c * 0.65) % (Math.PI * 2),
          });
        }
      }
    }

    this.corpuscles = [];
    for (let i = 0; i < 22; i++) {
      this.corpuscles.push({
        x: BLOODSTREAM_X + 26 + (i * 37) % 88,
        y: (i * 73) % WORLD_H,
        vy: 55 + (i % 5) * 18,
        rx: 10 + (i % 4) * 3,
        ry: 15 + (i % 3) * 4,
        alpha: 0.32 + (i % 4) * 0.1,
      });
    }
  }

  private clearAllEntities(): void {
    for (const b of this.bacteria) b.sprite.destroy();
    for (const r of this.reinforcements) r.sprite.destroy();
    for (const p of this.platelets) p.sprite.destroy();
    for (const n of this.necroticPockets) n.sprite.destroy();
    for (const t of this.floatingTexts) t.destroy();
    this.bacteria = [];
    this.reinforcements = [];
    this.platelets = [];
    this.necroticPockets = [];
    this.rings = [];
    this.particles = [];
    this.floatingTexts = [];
  }

  private resetRunState(targetScreen: GameScreen): void {
    this.clearAllEntities();
    this.screen = targetScreen;
    this.score = 0;
    this.health = MAX_HEALTH;
    this.stamina = MAX_STAMINA;
    this.exhausted = false;
    this.inToxic = false;
    this.wave = 1;
    this.waveSpawnsRemaining = 0;
    this.waveSpawnTimer = 0;
    this.engulfedTotal = 0;
    this.comboCount = 0;
    this.comboTimer = 0;
    this.feverActive = false;
    this.feverTimer = 0;
    this.temperature = 37.0;
    this.healingActive = false;
    this.healingTimer = 0;
    this.flareCooldown = 0;
    this.screenShake = 0;
    this.pointerTarget = null;
    this.pointerDown = false;

    this.playerX = 470;
    this.playerY = WORLD_H * 0.5;
    this.playerVx = 0;
    this.playerVy = 0;
    this.playerSquish = 0;
    this.playerHitFlash = 0;
    this.playerSprite.setPosition(this.playerX, this.playerY);
    this.playerSprite.setDisplaySize(PLAYER_DISPLAY_SIZE, PLAYER_DISPLAY_SIZE);
    this.playerSprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
  }

  private seedTitleShowcase(): void {
    // A couple of decorative drifting bacteria & a platelet in the live background behind Title
    this.spawnBacterium('crimson', 240, 210);
    this.spawnBacterium('crimson', 290, 520);
    this.spawnBacterium('fast', 190, 360);
    this.spawnNecroticPocket(760, 230, 60);
    this.spawnPlatelet(980, 480);
  }

  public startGame(): void {
    this.services.sound.unlockAndLoad();
    this.services.sound.playClick();
    this.resetRunState('playing');
    this.beginWave(1);
    this.services.ui.sync(this.getSnapshot());
  }

  public restartGame(): void {
    this.services.sound.unlockAndLoad();
    this.services.sound.playClick();
    this.resetRunState('playing');
    this.beginWave(1);
    this.services.ui.sync(this.getSnapshot());
  }

  public pauseGame(): void {
    if (this.screen !== 'playing') return;
    this.services.sound.playClick();
    this.screen = 'paused';
    this.services.ui.sync(this.getSnapshot());
  }

  public resumeGame(): void {
    if (this.screen !== 'paused') return;
    this.services.sound.playClick();
    this.screen = 'playing';
    this.services.ui.sync(this.getSnapshot());
  }

  public togglePause(): void {
    if (this.screen === 'playing') this.pauseGame();
    else if (this.screen === 'paused') this.resumeGame();
  }

  public triggerFlare(): boolean {
    if (this.screen !== 'playing') return false;
    if (this.flareCooldown > 0 || this.stamina < FLARE_STAMINA_COST) return false;

    this.services.sound.unlockAndLoad();
    this.stamina = Math.max(0, this.stamina - FLARE_STAMINA_COST);
    this.flareCooldown = FLARE_COOLDOWN_SEC;
    if (this.stamina <= EXHAUST_THRESHOLD) {
      this.exhausted = true;
    }

    this.services.sound.playFlare();
    this.playerSquish = 0.32;
    this.screenShake = Math.max(this.screenShake, 5);
    navigator.vibrate?.(18);

    // Concentric golden cytokine signal rings
    this.spawnRing(this.playerX, this.playerY, FLARE_RADIUS, PALETTE.flareGold, 5, 0.72);
    this.spawnRing(this.playerX, this.playerY, FLARE_RADIUS * 0.65, PALETTE.flareOrange, 3, 0.52);
    this.spawnBurst(this.playerX, this.playerY, PALETTE.flareGold, 16, 180);

    // Slow nearby bacteria caught in the cytokine wave
    for (const b of this.bacteria) {
      const dist = Phaser.Math.Distance.Between(this.playerX, this.playerY, b.x, b.y);
      if (dist <= FLARE_RADIUS) {
        b.slowTimer = Math.max(b.slowTimer, FLARE_SLOW_DURATION);
        b.hitFlash = 0.25;
      }
    }

    // Summon fast-moving bloodstream reinforcements
    const count = this.feverActive ? FLARE_REINFORCEMENT_COUNT + 1 : FLARE_REINFORCEMENT_COUNT;
    for (let i = 0; i < count; i++) {
      const spawnY = Phaser.Math.Clamp(
        this.playerY + (i - (count - 1) * 0.5) * 95 + Phaser.Math.Between(-25, 25),
        PLAY_TOP + 25,
        PLAY_BOTTOM - 25
      );
      this.spawnReinforcement(BLOODSTREAM_X + 28, spawnY, 9.5);
    }

    this.spawnFloatingText(this.playerX, this.playerY - 46, 'CYTOKINE FLARE!', '#ffd166');
    this.services.ui.sync(this.getSnapshot());
    return true;
  }

  private beginWave(waveNum: number): void {
    this.wave = waveNum;
    const cfg = getWaveConfig(waveNum);
    this.waveSpawnsRemaining = cfg.totalSpawns;
    this.waveSpawnTimer = 0.35;
    this.healingActive = false;
    this.healingTimer = 0;

    // Refresh necrotic pockets for the new wave
    while (this.necroticPockets.length < cfg.necroticPockets) {
      const px = Phaser.Math.Between(BREACH_X + 180, BLOODSTREAM_X - 180);
      const py = Phaser.Math.Between(PLAY_TOP + 65, PLAY_BOTTOM - 65);
      // Keep clear of immediate player start position
      if (Phaser.Math.Distance.Between(px, py, this.playerX, this.playerY) > 130) {
        this.spawnNecroticPocket(px, py, 24 + waveNum * 3);
      } else {
        this.spawnNecroticPocket(Phaser.Math.Clamp(px + 190, BREACH_X + 180, BLOODSTREAM_X - 170), py, 24 + waveNum * 3);
      }
    }

    // Spawn 2 immediate scouts at the skin cut breach so action starts right away
    for (let i = 0; i < 2 && this.waveSpawnsRemaining > 0; i++) {
      this.spawnWaveBacterium(cfg);
      this.waveSpawnsRemaining--;
    }

    this.services.ui.showBanner(`WAVE ${waveNum} — BREACH INCURSION`, 'wave', 2200);
    this.updateBestRecords();
  }

  private spawnWaveBacterium(cfg: ReturnType<typeof getWaveConfig>): void {
    const roll = Math.random();
    let kind: BacteriumKind = 'crimson';
    if (roll < cfg.bruteChance) {
      kind = 'brute';
    } else if (roll < cfg.bruteChance + cfg.fastChance) {
      kind = 'fast';
    }
    const y = Phaser.Math.Between(PLAY_TOP + 34, PLAY_BOTTOM - 34);
    this.spawnBacterium(kind, BREACH_X - 6, y, cfg);
  }

  private spawnBacterium(
    kind: BacteriumKind,
    x: number,
    y: number,
    cfg = getWaveConfig(this.wave),
    generations = 0
  ): void {
    // Cap total active bacteria so performance & fairness stay smooth
    if (this.bacteria.length >= 48) return;

    const texKey = kind === 'fast' ? 'bacterium_fast' : 'bacterium_crimson';
    const sprite = this.add.image(x, y, texKey).setDepth(10);

    let radius = 21;
    let displayW = 52;
    let displayH = 52;
    let speed = cfg.baseSpeed * Phaser.Math.FloatBetween(0.88, 1.14);
    let hp = 1;
    let divideDuration = cfg.divideTime * Phaser.Math.FloatBetween(0.9, 1.15);

    if (kind === 'fast') {
      radius = 18;
      displayW = 64;
      displayH = 32;
      speed = cfg.baseSpeed * 1.48;
      divideDuration = cfg.divideTime * 1.3;
    } else if (kind === 'brute') {
      radius = 29;
      displayW = 72;
      displayH = 72;
      speed = cfg.baseSpeed * 0.72;
      hp = 2;
      divideDuration = cfg.divideTime * 1.25;
      sprite.setTint(0xff99cc);
    }

    sprite.setDisplaySize(displayW, displayH);
    const baseScale = sprite.scaleX;

    this.bacteria.push({
      sprite,
      kind,
      x,
      y,
      vx: speed,
      vy: Phaser.Math.FloatBetween(-26, 26),
      radius,
      baseScale,
      hp,
      maxHp: hp,
      speed,
      divideTimer: divideDuration,
      divideDuration,
      slowTimer: 0,
      wobblePhase: Math.random() * Math.PI * 2,
      hitFlash: 0,
      generations,
    });
  }

  private spawnReinforcement(x: number, y: number, durationSec: number): void {
    const sprite = this.add.image(x, y, 'reinforcement').setDepth(14);
    sprite.setDisplaySize(54, 54);
    this.reinforcements.push({
      sprite,
      x,
      y,
      vx: -260,
      vy: 0,
      life: durationSec,
      maxLife: durationSec,
      speed: this.feverActive ? 410 : 350,
      wobblePhase: Math.random() * Math.PI * 2,
      engulfCooldown: 0,
    });
    this.spawnRing(x, y, 48, PALETTE.cyanBright, 3, 0.35);
  }

  private spawnPlatelet(x: number, y: number): void {
    const sprite = this.add.image(x, y, 'platelet').setDepth(12);
    sprite.setDisplaySize(44, 44);
    this.platelets.push({
      sprite,
      x,
      y,
      vx: -Phaser.Math.FloatBetween(85, 130),
      vy: Phaser.Math.FloatBetween(-28, 28),
      life: 9.0,
      pulsePhase: Math.random() * Math.PI * 2,
    });
  }

  private spawnNecroticPocket(x: number, y: number, durationSec: number): void {
    if (this.necroticPockets.length >= 6) return;
    const sprite = this.add.image(x, y, 'necrotic_pocket').setDepth(5);
    const size = Phaser.Math.Between(108, 136);
    sprite.setDisplaySize(size, size);
    sprite.setAlpha(0.88);
    this.necroticPockets.push({
      sprite,
      x,
      y,
      radius: size * 0.42,
      life: durationSec,
      maxLife: durationSec,
      pulsePhase: Math.random() * Math.PI * 2,
    });
  }

  private spawnRing(
    x: number,
    y: number,
    maxRadius: number,
    color: number,
    lineWidth: number,
    duration: number
  ): void {
    this.rings.push({
      x,
      y,
      radius: 14,
      maxRadius,
      color,
      alpha: 0.95,
      lineWidth,
      life: duration,
      maxLife: duration,
    });
  }

  private spawnBurst(x: number, y: number, color: number, count: number, maxSpeed: number): void {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Phaser.Math.FloatBetween(-0.25, 0.25);
      const spd = Phaser.Math.FloatBetween(maxSpeed * 0.35, maxSpeed);
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        radius: Phaser.Math.FloatBetween(3, 6.5),
        color,
        life: Phaser.Math.FloatBetween(0.28, 0.58),
        maxLife: 0.58,
      });
    }
  }

  private spawnFloatingText(x: number, y: number, text: string, color: string): void {
    const label = this.add
      .text(x, y, text, {
        fontFamily: 'LilitaOne, sans-serif',
        fontSize: '20px',
        color,
        stroke: '#070c1a',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(28);
    this.floatingTexts.push(label);
    this.tweens.add({
      targets: label,
      y: y - 34,
      alpha: 0,
      duration: 680,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        const idx = this.floatingTexts.indexOf(label);
        if (idx >= 0) this.floatingTexts.splice(idx, 1);
        label.destroy();
      },
    });
  }

  public update(_time: number, delta: number): void {
    const dt = Math.min(0.05, delta / 1000);
    this.stepSimulation(dt);
  }

  public sim(seconds: number): void {
    const step = 1 / 60;
    let remaining = Math.max(0, seconds);
    while (remaining > 0.0001) {
      const dt = Math.min(step, remaining);
      this.stepSimulation(dt);
      remaining -= dt;
    }
    this.services.ui.sync(this.getSnapshot());
  }

  private stepSimulation(dt: number): void {
    this.elapsed += dt;

    // Always animate bloodstream corpuscles & environment breathing
    this.updateAmbientCorpuscles(dt);

    if (this.screen === 'title') {
      this.updateTitleShowcase(dt);
      this.renderWorldGraphics();
      return;
    }

    if (this.screen !== 'playing') {
      this.renderWorldGraphics();
      return;
    }

    // Active gameplay timers
    if (this.flareCooldown > 0) {
      this.flareCooldown = Math.max(0, this.flareCooldown - dt);
    }
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.comboCount = 0;
    }
    if (this.screenShake > 0) {
      this.screenShake = Math.max(0, this.screenShake - dt * 18);
    }

    // Fever Surge timer & temperature
    if (this.feverActive) {
      this.feverTimer -= dt;
      this.temperature = Phaser.Math.Linear(this.temperature, 39.5, dt * 3.5);
      if (this.feverTimer <= 0) {
        this.feverActive = false;
        this.feverTimer = 0;
      }
    } else {
      this.temperature = Phaser.Math.Linear(this.temperature, 37.0, dt * 1.8);
    }

    // Wave spawning or Tissue Healing phase
    if (this.healingActive) {
      this.healingTimer -= dt;
      if (this.healingTimer <= 0) {
        this.beginWave(this.wave + 1);
      }
    } else {
      if (this.waveSpawnsRemaining > 0) {
        this.waveSpawnTimer -= dt;
        if (this.waveSpawnTimer <= 0) {
          const cfg = getWaveConfig(this.wave);
          this.spawnWaveBacterium(cfg);
          this.waveSpawnsRemaining--;
          this.waveSpawnTimer = cfg.spawnInterval * Phaser.Math.FloatBetween(0.8, 1.2);
        }
      } else if (this.bacteria.length === 0) {
        this.triggerTissueHealing();
      }
    }

    this.updatePlayer(dt);
    this.updateNecroticPockets(dt);
    this.updateBacteria(dt);
    this.updateReinforcements(dt);
    this.updatePlatelets(dt);
    this.updateEffects(dt);
    this.renderWorldGraphics();

    // Sync HUD at ~20 Hz for crisp responsiveness without DOM churn
    this.hudSyncAccum += dt;
    if (this.hudSyncAccum >= 0.05) {
      this.hudSyncAccum = 0;
      this.services.ui.sync(this.getSnapshot());
    }
  }

  private updateAmbientCorpuscles(dt: number): void {
    const speedMult = this.feverActive ? 2.1 : 1.0;
    for (const c of this.corpuscles) {
      c.y += c.vy * speedMult * dt;
      if (c.y > WORLD_H + 24) {
        c.y = -24;
      }
    }
  }

  private updateTitleShowcase(dt: number): void {
    // Gentle patrol orbit for the Macrophage behind the Title overlay
    this.playerX = 480 + Math.cos(this.elapsed * 0.7) * 90;
    this.playerY = WORLD_H * 0.5 + Math.sin(this.elapsed * 1.1) * 75;
    const pulse = 1 + Math.sin(this.elapsed * 3.5) * 0.04;
    this.playerSprite.setPosition(this.playerX, this.playerY);
    this.playerSprite.setDisplaySize(PLAYER_DISPLAY_SIZE * pulse, PLAYER_DISPLAY_SIZE / pulse);

    for (const b of this.bacteria) {
      b.wobblePhase += dt * 4;
      b.sprite.setPosition(b.x + Math.sin(b.wobblePhase) * 6, b.y + Math.cos(b.wobblePhase * 0.8) * 6);
      if (b.kind !== 'fast') b.sprite.rotation += dt * 0.5;
    }
    for (const n of this.necroticPockets) {
      n.pulsePhase += dt * 2.2;
      n.sprite.rotation += dt * 0.15;
    }
    for (const p of this.platelets) {
      p.pulsePhase += dt * 3;
      p.sprite.rotation += dt * 0.6;
    }
  }

  private updatePlayer(dt: number): void {
    let moveX = 0;
    let moveY = 0;

    // Keyboard directional input
    if (this.cursors?.left.isDown || this.keys?.A.isDown) moveX -= 1;
    if (this.cursors?.right.isDown || this.keys?.D.isDown) moveX += 1;
    if (this.cursors?.up.isDown || this.keys?.W.isDown) moveY -= 1;
    if (this.cursors?.down.isDown || this.keys?.S.isDown) moveY += 1;

    // Hardware gamepad support
    const pads = navigator.getGamepads?.();
    const pad = pads?.[0];
    if (pad) {
      const ax0 = Math.abs(pad.axes[0] ?? 0) > 0.18 ? pad.axes[0] : 0;
      const ax1 = Math.abs(pad.axes[1] ?? 0) > 0.18 ? pad.axes[1] : 0;
      if (ax0 !== 0 || ax1 !== 0) {
        moveX += ax0;
        moveY += ax1;
      }
      const flarePressed = Boolean(pad.buttons[0]?.pressed || pad.buttons[2]?.pressed);
      if (flarePressed && !this.gamepadFlarePrev) {
        this.triggerFlare();
      }
      this.gamepadFlarePrev = flarePressed;
    }

    if (moveX !== 0 || moveY !== 0) {
      // Keyboard/gamepad overrides tap waypoint
      this.pointerTarget = null;
      const mag = Math.hypot(moveX, moveY);
      if (mag > 1) {
        moveX /= mag;
        moveY /= mag;
      }
    } else if (this.pointerTarget) {
      const dx = this.pointerTarget.x - this.playerX;
      const dy = this.pointerTarget.y - this.playerY;
      const dist = Math.hypot(dx, dy);
      if (dist > 10) {
        const factor = Math.min(1, dist / 42);
        moveX = (dx / dist) * factor;
        moveY = (dy / dist) * factor;
      } else if (!this.pointerDown) {
        this.pointerTarget = null;
      }
    }

    // Check necrotic toxic pockets
    this.inToxic = false;
    for (const pocket of this.necroticPockets) {
      const d = Phaser.Math.Distance.Between(this.playerX, this.playerY, pocket.x, pocket.y);
      if (d <= pocket.radius + PLAYER_RADIUS * 0.5) {
        this.inToxic = true;
        break;
      }
    }

    // Stamina drain vs regen
    if (this.inToxic) {
      this.stamina = Math.max(0, this.stamina - STAMINA_REGEN_TOXIC_DRAIN * dt);
      this.services.sound.playDrain();
      if (this.stamina <= EXHAUST_THRESHOLD) {
        this.exhausted = true;
      }
      if (Math.random() < dt * 10) {
        this.particles.push({
          x: this.playerX + Phaser.Math.FloatBetween(-22, 22),
          y: this.playerY + Phaser.Math.FloatBetween(-22, 22),
          vx: Phaser.Math.FloatBetween(-20, 20),
          vy: -Phaser.Math.FloatBetween(30, 65),
          radius: Phaser.Math.FloatBetween(3, 5.5),
          color: PALETTE.toxicLime,
          life: 0.45,
          maxLife: 0.45,
        });
      }
    } else {
      const regenMult = this.feverActive ? 1.25 : 1.0;
      this.stamina = Math.min(MAX_STAMINA, this.stamina + STAMINA_REGEN_PER_SEC * regenMult * dt);
      if (this.exhausted && this.stamina >= EXHAUST_RECOVER) {
        this.exhausted = false;
      }
    }

    const baseSpd = this.exhausted ? PLAYER_EXHAUSTED_SPEED : PLAYER_SPEED;
    const speed = this.inToxic ? baseSpd * 0.78 : baseSpd;

    const targetVx = moveX * speed;
    const targetVy = moveY * speed;
    const accel = 11.5;
    this.playerVx = Phaser.Math.Linear(this.playerVx, targetVx, Math.min(1, accel * dt));
    this.playerVy = Phaser.Math.Linear(this.playerVy, targetVy, Math.min(1, accel * dt));

    this.playerX = Phaser.Math.Clamp(this.playerX + this.playerVx * dt, BREACH_X + 24, BLOODSTREAM_X - 24);
    this.playerY = Phaser.Math.Clamp(this.playerY + this.playerVy * dt, PLAY_TOP, PLAY_BOTTOM);

    // Organic macrophage squash-and-stretch + gentle pseudopod trail
    this.playerSquish = Math.max(0, this.playerSquish - dt * 2.4);
    const spdMag = Math.hypot(this.playerVx, this.playerVy);
    const breathe = Math.sin(this.elapsed * 4.5) * 0.04;
    const stretch = Math.min(0.14, (spdMag / PLAYER_SPEED) * 0.1) + this.playerSquish * 0.35;

    this.playerSprite.setPosition(this.playerX, this.playerY);
    this.playerSprite.setDisplaySize(
      PLAYER_DISPLAY_SIZE * (1 + stretch + breathe),
      PLAYER_DISPLAY_SIZE * (1 - stretch * 0.55 - breathe)
    );

    if (spdMag > 35) {
      const targetAngle = Math.atan2(this.playerVy, this.playerVx);
      this.playerSprite.rotation = Phaser.Math.Angle.RotateTo(this.playerSprite.rotation, targetAngle, dt * 6);
      if (Math.random() < dt * 14) {
        this.particles.push({
          x: this.playerX - Math.cos(targetAngle) * 20 + Phaser.Math.FloatBetween(-8, 8),
          y: this.playerY - Math.sin(targetAngle) * 20 + Phaser.Math.FloatBetween(-8, 8),
          vx: -this.playerVx * 0.15,
          vy: -this.playerVy * 0.15,
          radius: Phaser.Math.FloatBetween(2.5, 4.5),
          color: PALETTE.cyanBright,
          life: 0.32,
          maxLife: 0.32,
        });
      }
    }

    // Visual tint feedback for toxic drain / exhaustion / hit
    if (this.playerHitFlash > 0) {
      this.playerHitFlash -= dt;
      this.playerSprite.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    } else if (this.inToxic) {
      this.playerSprite.setTint(0xc084fc).setTintMode(Phaser.TintModes.MULTIPLY);
    } else if (this.exhausted) {
      this.playerSprite.setTint(0x94a3b8).setTintMode(Phaser.TintModes.MULTIPLY);
    } else {
      this.playerSprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
    }
  }

  private updateNecroticPockets(dt: number): void {
    for (let i = this.necroticPockets.length - 1; i >= 0; i--) {
      const n = this.necroticPockets[i];
      n.life -= dt;
      n.pulsePhase += dt * 2.5;
      n.sprite.rotation += dt * 0.14;
      const scalePulse = 1 + Math.sin(n.pulsePhase) * 0.04;
      const baseD = n.radius / 0.42;
      n.sprite.setDisplaySize(baseD * scalePulse, baseD * (2 - scalePulse));

      if (n.life < 2.0) {
        n.sprite.setAlpha(Math.max(0, (n.life / 2.0) * 0.88));
      }
      if (n.life <= 0) {
        n.sprite.destroy();
        this.necroticPockets.splice(i, 1);
      }
    }
  }

  private updateBacteria(dt: number): void {
    const feverSpeedMult = this.feverActive ? 1.24 : 1.0;

    for (let i = this.bacteria.length - 1; i >= 0; i--) {
      const b = this.bacteria[i];
      b.wobblePhase += dt * (b.kind === 'fast' ? 8.5 : 4.6);

      if (b.slowTimer > 0) b.slowTimer = Math.max(0, b.slowTimer - dt);
      if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - dt);

      const slowMult = b.slowTimer > 0 ? 0.45 : 1.0;
      const curSpd = b.speed * feverSpeedMult * slowMult;

      // Migrate right toward the bloodstream with organic vertical weaving
      const weaveY = Math.sin(b.wobblePhase) * (b.kind === 'fast' ? 68 : 42);
      b.vx = Phaser.Math.Linear(b.vx, curSpd, dt * 3.2);
      b.vy = Phaser.Math.Linear(b.vy, weaveY, dt * 2.8);

      b.x += b.vx * dt;
      b.y = Phaser.Math.Clamp(b.y + b.vy * dt, PLAY_TOP + 16, PLAY_BOTTOM - 16);

      b.sprite.setPosition(b.x, b.y);
      if (b.kind === 'fast') {
        b.sprite.rotation = Math.atan2(b.vy, b.vx);
      } else {
        b.sprite.rotation += dt * (b.kind === 'brute' ? 0.55 : 1.25);
      }

      if (b.hitFlash > 0) {
        b.sprite.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
      } else if (b.slowTimer > 0) {
        b.sprite.setTint(PALETTE.flareGold).setTintMode(Phaser.TintModes.MULTIPLY);
      } else if (b.kind === 'brute') {
        b.sprite.setTint(0xff99cc).setTintMode(Phaser.TintModes.MULTIPLY);
      } else {
        b.sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
      }

      // Bacterial division (mitosis!)
      b.divideTimer -= dt * (b.slowTimer > 0 ? 0.35 : 1.0);
      if (b.divideTimer <= 0) {
        b.divideTimer = b.divideDuration;
        if (b.generations < 3 && this.bacteria.length < 44) {
          b.generations++;
          const offsetY = Phaser.Math.FloatBetween(-26, 26);
          const childY = Phaser.Math.Clamp(b.y + offsetY, PLAY_TOP + 22, PLAY_BOTTOM - 22);
          const childKind: BacteriumKind = b.kind === 'brute' ? 'crimson' : b.kind;
          this.spawnBacterium(childKind, Math.max(BREACH_X + 10, b.x - 10), childY, getWaveConfig(this.wave), b.generations);
          this.spawnRing(b.x, b.y, 38, PALETTE.crimson, 2.5, 0.32);
          this.services.sound.playDivide();

          // Occasionally leave behind a necrotic debris pocket if bacteria multiply deeply
          if (b.generations >= 2 && Math.random() < 0.25 && this.necroticPockets.length < 5) {
            this.spawnNecroticPocket(b.x, b.y, 18);
          }
        }
      }

      // Check player phagocytosis engulfing!
      const distToPlayer = Phaser.Math.Distance.Between(this.playerX, this.playerY, b.x, b.y);
      const engulfRange = PLAYER_RADIUS + b.radius + 4;
      if (distToPlayer <= engulfRange) {
        this.engulfBacterium(i, true);
        continue;
      }

      // Check bloodstream breach!
      if (b.x >= BLOODSTREAM_X) {
        this.onBloodstreamBreach(i);
        continue;
      }
    }
  }

  private engulfBacterium(index: number, byPlayer: boolean): void {
    const b = this.bacteria[index];
    if (!b) return;

    b.hp -= 1;
    if (byPlayer) {
      const cost = this.exhausted ? ENGULF_STAMINA_COST * 0.5 : ENGULF_STAMINA_COST;
      this.stamina = Math.max(0, this.stamina - cost);
      if (this.stamina <= EXHAUST_THRESHOLD) {
        this.exhausted = true;
      }
      this.playerSquish = 0.28;
    }

    if (b.hp > 0) {
      // Brute took a hit — knock back and flash
      b.x = Math.max(BREACH_X + 20, b.x - 42);
      b.hitFlash = 0.22;
      this.spawnBurst(b.x, b.y, PALETTE.magenta, 8, 130);
      this.services.sound.playEngulf(1);
      return;
    }

    // Bacterium fully engulfed!
    this.engulfedTotal++;
    this.comboCount++;
    this.comboTimer = 2.0;

    const basePts = b.kind === 'brute' ? 35 : b.kind === 'fast' ? 20 : 10;
    const pts = basePts + Math.min(25, (this.comboCount - 1) * 5);
    this.score += pts;

    this.spawnBurst(b.x, b.y, b.kind === 'fast' ? PALETTE.magenta : PALETTE.crimson, 11, 155);
    this.spawnRing(b.x, b.y, 44, byPlayer ? PALETTE.cyanBright : PALETTE.flareGold, 3, 0.28);
    this.spawnFloatingText(b.x, b.y - 18, `+${pts}`, byPlayer ? '#38f2e6' : '#ffd166');
    this.services.sound.playEngulf(this.comboCount);
    if (byPlayer) navigator.vibrate?.(10);

    b.sprite.destroy();
    this.bacteria.splice(index, 1);
    this.updateBestRecords();
  }

  private onBloodstreamBreach(index: number): void {
    const b = this.bacteria[index];
    if (!b) return;

    const dmg = b.kind === 'brute' ? BREACH_DAMAGE + 5 : BREACH_DAMAGE;
    this.health = Math.max(0, this.health - dmg);
    this.screenShake = Math.max(this.screenShake, 11);

    this.spawnBurst(BLOODSTREAM_X, b.y, PALETTE.bloodBright, 16, 200);
    this.spawnRing(BLOODSTREAM_X, b.y, 92, PALETTE.bloodBright, 4, 0.48);
    this.spawnFloatingText(BLOODSTREAM_X - 42, b.y, `-${dmg} HP!`, '#ff4d6d');

    b.sprite.destroy();
    this.bacteria.splice(index, 1);

    if (this.health <= 0) {
      this.triggerGameOver();
      return;
    }

    // Trigger Fever Surge!
    const wasFever = this.feverActive;
    this.feverActive = true;
    this.feverTimer = FEVER_DURATION_SEC;
    this.services.sound.playFever();
    navigator.vibrate?.([25, 40, 25]);

    if (!wasFever) {
      this.services.ui.showBanner('🔥 FEVER SURGE! REINFORCEMENTS INBOUND', 'fever', 2800);
      for (let i = 0; i < FEVER_REINFORCEMENT_COUNT; i++) {
        const sy = PLAY_TOP + 60 + (i / (FEVER_REINFORCEMENT_COUNT - 1)) * (PLAY_BOTTOM - PLAY_TOP - 120);
        this.spawnReinforcement(BLOODSTREAM_X + 30, sy, 8.5);
      }
    }
    this.services.ui.sync(this.getSnapshot());
  }

  private triggerTissueHealing(): void {
    this.healingActive = true;
    this.healingTimer = HEAL_PHASE_DURATION;
    this.services.sound.playWaveClear();
    this.services.ui.showBanner(`WAVE ${this.wave} CLEARED — TISSUE HEALING!`, 'heal', 2800);

    // Spawn regenerative platelets from the bloodstream
    const count = 4;
    for (let i = 0; i < count; i++) {
      const py = PLAY_TOP + 70 + (i / (count - 1)) * (PLAY_BOTTOM - PLAY_TOP - 140);
      this.spawnPlatelet(BLOODSTREAM_X - 18 - i * 24, py);
    }
    this.services.ui.sync(this.getSnapshot());
  }

  private updateReinforcements(dt: number): void {
    for (let i = this.reinforcements.length - 1; i >= 0; i--) {
      const r = this.reinforcements[i];
      r.life -= dt;
      r.wobblePhase += dt * 9;
      if (r.engulfCooldown > 0) r.engulfCooldown -= dt;

      // Home in on the nearest bacterium (prioritizing ones closest to bloodstream!)
      let targetIdx = -1;
      let bestScore = -Infinity;
      for (let j = 0; j < this.bacteria.length; j++) {
        const b = this.bacteria[j];
        const d = Phaser.Math.Distance.Between(r.x, r.y, b.x, b.y);
        const urgency = b.x * 0.7 - d;
        if (urgency > bestScore) {
          bestScore = urgency;
          targetIdx = j;
        }
      }

      if (targetIdx >= 0) {
        const b = this.bacteria[targetIdx];
        const dx = b.x - r.x;
        const dy = b.y - r.y;
        const dist = Math.hypot(dx, dy) || 1;
        const desiredVx = (dx / dist) * r.speed;
        const desiredVy = (dy / dist) * r.speed;
        r.vx = Phaser.Math.Linear(r.vx, desiredVx, dt * 7);
        r.vy = Phaser.Math.Linear(r.vy, desiredVy, dt * 7);

        if (dist <= b.radius + 26 && r.engulfCooldown <= 0) {
          this.engulfBacterium(targetIdx, false);
          r.engulfCooldown = 0.18;
        }
      } else {
        // Patrol near the player when no bacteria remain
        const dx = this.playerX - r.x;
        const dy = this.playerY - r.y;
        const dist = Math.hypot(dx, dy) || 1;
        const orbitAngle = Math.atan2(dy, dx) + Math.PI * 0.45;
        r.vx = Phaser.Math.Linear(r.vx, Math.cos(orbitAngle) * 190 + (dx / dist) * 60, dt * 4);
        r.vy = Phaser.Math.Linear(r.vy, Math.sin(orbitAngle) * 190 + (dy / dist) * 60, dt * 4);
      }

      r.x = Phaser.Math.Clamp(r.x + r.vx * dt, BREACH_X + 18, BLOODSTREAM_X + 40);
      r.y = Phaser.Math.Clamp(r.y + r.vy * dt, PLAY_TOP, PLAY_BOTTOM);
      r.sprite.setPosition(r.x, r.y);
      // Sprite faces left natively, so add PI to align nose with velocity
      r.sprite.rotation = Math.atan2(r.vy, r.vx) + Math.PI;

      if (r.life < 1.2) {
        r.sprite.setAlpha(Math.max(0, r.life / 1.2));
      }
      if (r.life <= 0) {
        r.sprite.destroy();
        this.reinforcements.splice(i, 1);
      }
    }
  }

  private updatePlatelets(dt: number): void {
    for (let i = this.platelets.length - 1; i >= 0; i--) {
      const p = this.platelets[i];
      p.life -= dt;
      p.pulsePhase += dt * 4.5;

      // Gentle magnet pull toward player when close
      const dx = this.playerX - p.x;
      const dy = this.playerY - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 190 && dist > 1) {
        p.vx = Phaser.Math.Linear(p.vx, (dx / dist) * 280, dt * 6);
        p.vy = Phaser.Math.Linear(p.vy, (dy / dist) * 280, dt * 6);
      }

      p.x += p.vx * dt;
      p.y = Phaser.Math.Clamp(p.y + p.vy * dt, PLAY_TOP + 16, PLAY_BOTTOM - 16);
      p.sprite.setPosition(p.x, p.y);
      p.sprite.rotation += dt * 1.1;
      const s = 44 * (1 + Math.sin(p.pulsePhase) * 0.08);
      p.sprite.setDisplaySize(s, s);

      // Collect platelet (either touched by Macrophage or reached skin cut to seal tissue)
      const collectedByPlayer = dist <= PLAYER_RADIUS + 22;
      const sealedAtBreach = p.x <= BREACH_X + 12;
      if (collectedByPlayer || sealedAtBreach) {
        this.health = Math.min(MAX_HEALTH, this.health + PLATELET_HEAL_HP);
        this.stamina = Math.min(MAX_STAMINA, this.stamina + PLATELET_STAMINA_RESTORE);
        this.exhausted = false;
        this.score += 15;
        this.spawnBurst(p.x, p.y, PALETTE.healMint, 10, 120);
        this.spawnRing(p.x, p.y, 48, PALETTE.healMint, 3, 0.35);
        this.spawnFloatingText(p.x, p.y - 16, `+${PLATELET_HEAL_HP} HP`, '#6ee7b7');
        this.services.sound.playHeal();

        p.sprite.destroy();
        this.platelets.splice(i, 1);
        continue;
      }

      if (p.life <= 0) {
        p.sprite.destroy();
        this.platelets.splice(i, 1);
      }
    }
  }

  private updateEffects(dt: number): void {
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const ring = this.rings[i];
      ring.life -= dt;
      const t = 1 - Math.max(0, ring.life / ring.maxLife);
      ring.radius = Phaser.Math.Linear(16, ring.maxRadius, 1 - Math.pow(1 - t, 2.2));
      ring.alpha = Math.max(0, 1 - t);
      if (ring.life <= 0) {
        this.rings.splice(i, 1);
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.94;
      pt.vy *= 0.94;
      if (pt.life <= 0) {
        this.particles.splice(i, 1);
      }
    }
  }

  private renderWorldGraphics(): void {
    // Subtle camera shake offset
    const shakeX = this.screenShake > 0.2 ? Phaser.Math.FloatBetween(-this.screenShake, this.screenShake) : 0;
    const shakeY = this.screenShake > 0.2 ? Phaser.Math.FloatBetween(-this.screenShake, this.screenShake) : 0;
    this.cameras.main.centerOn(WORLD_W * 0.5 + shakeX, WORLD_H * 0.5 + shakeY);

    // 1. Living Tissue Pulses + Skin Cut Breach (Left) + Bloodstream Channel (Right)
    this.envGfx.clear();

    // Pulsing living tissue cells
    for (const node of this.tissueNodes) {
      const wave = 0.5 + 0.5 * Math.sin(this.elapsed * 2.1 + node.phase);
      const r = node.baseR * (0.9 + wave * 0.2);
      this.envGfx.fillStyle(PALETTE.tealGlow, 0.05 + wave * 0.05);
      this.envGfx.fillCircle(node.x, node.y, r);
      this.envGfx.lineStyle(1.5, PALETTE.cyanBright, 0.09 + wave * 0.09);
      this.envGfx.strokeCircle(node.x, node.y, r);
    }

    // Left Edge: Skin Cut Breach (glowing jagged coral-amber wound fissure)
    const breachPulse = 0.5 + 0.5 * Math.sin(this.elapsed * 3.8);
    this.envGfx.fillStyle(0x3b0f1e, 0.88);
    this.envGfx.fillRect(-160, -80, BREACH_X + 160, WORLD_H + 160);

    // Jagged fissure glow edge
    this.envGfx.fillStyle(PALETTE.breachCoral, 0.22 + breachPulse * 0.14);
    this.envGfx.fillRect(BREACH_X - 24, 0, 34, WORLD_H);

    this.envGfx.lineStyle(5, PALETTE.breachAmber, 0.85);
    this.envGfx.beginPath();
    this.envGfx.moveTo(BREACH_X, 0);
    for (let y = 0; y <= WORLD_H; y += 36) {
      const jag = Math.sin(y * 0.09 + this.elapsed * 2.2) * 8 + ((y / 36) % 2 === 0 ? 7 : -7);
      this.envGfx.lineTo(BREACH_X + jag, y);
    }
    this.envGfx.strokePath();

    // Right Edge: Glowing Bloodstream Channel
    const bloodPulse = 0.5 + 0.5 * Math.sin(this.elapsed * (this.feverActive ? 8.0 : 3.2));
    this.envGfx.fillStyle(PALETTE.bloodDark, 0.92);
    this.envGfx.fillRect(BLOODSTREAM_X, -80, WORLD_W - BLOODSTREAM_X + 220, WORLD_H + 160);

    // Glowing arterial wall
    this.envGfx.fillStyle(PALETTE.bloodBright, 0.24 + bloodPulse * 0.16);
    this.envGfx.fillRect(BLOODSTREAM_X - 10, 0, 26, WORLD_H);
    this.envGfx.lineStyle(4, PALETTE.bloodLight, 0.88);
    this.envGfx.beginPath();
    this.envGfx.moveTo(BLOODSTREAM_X, 0);
    this.envGfx.lineTo(BLOODSTREAM_X, WORLD_H);
    this.envGfx.strokePath();

    // Flowing red blood corpuscles inside the bloodstream channel
    for (const c of this.corpuscles) {
      this.envGfx.fillStyle(PALETTE.bloodBright, c.alpha);
      this.envGfx.fillEllipse(c.x, c.y, c.rx * 2, c.ry * 2);
      this.envGfx.fillStyle(PALETTE.bloodLight, c.alpha * 0.65);
      this.envGfx.fillEllipse(c.x - 2, c.y - 2, c.rx, c.ry);
    }

    // 2. Back FX (necrotic warning rings, bacteria division rings, tap waypoint)
    this.fxBackGfx.clear();

    for (const n of this.necroticPockets) {
      const pulse = 0.5 + 0.5 * Math.sin(n.pulsePhase * 1.4);
      this.fxBackGfx.lineStyle(2.5, PALETTE.toxicLime, 0.25 + pulse * 0.35);
      this.fxBackGfx.strokeCircle(n.x, n.y, n.radius * (0.96 + pulse * 0.06));
    }

    // Bacteria division charge rings
    for (const b of this.bacteria) {
      const progress = 1 - Phaser.Math.Clamp(b.divideTimer / b.divideDuration, 0, 1);
      if (progress > 0.35) {
        const ringColor = progress > 0.82 ? PALETTE.flareGold : PALETTE.crimson;
        this.fxBackGfx.lineStyle(2.5, ringColor, 0.35 + progress * 0.5);
        this.fxBackGfx.beginPath();
        this.fxBackGfx.arc(
          b.x,
          b.y,
          b.radius + 7,
          -Math.PI * 0.5,
          -Math.PI * 0.5 + Math.PI * 2 * progress
        );
        this.fxBackGfx.strokePath();
      }
    }

    // Tap/click waypoint indicator
    if (this.pointerTarget && this.screen === 'playing') {
      const p = 0.5 + 0.5 * Math.sin(this.elapsed * 8);
      this.fxBackGfx.lineStyle(2, PALETTE.cyanBright, 0.55);
      this.fxBackGfx.strokeCircle(this.pointerTarget.x, this.pointerTarget.y, 10 + p * 5);
    }

    // 3. Front FX (expanding rings, particles, player toxic/stamina halo)
    this.fxFrontGfx.clear();

    if (this.inToxic && this.screen === 'playing') {
      const p = 0.5 + 0.5 * Math.sin(this.elapsed * 12);
      this.fxFrontGfx.lineStyle(3.5, PALETTE.toxicLime, 0.55 + p * 0.4);
      this.fxFrontGfx.strokeCircle(this.playerX, this.playerY, PLAYER_RADIUS + 10 + p * 4);
    }

    for (const ring of this.rings) {
      this.fxFrontGfx.lineStyle(ring.lineWidth, ring.color, ring.alpha);
      this.fxFrontGfx.strokeCircle(ring.x, ring.y, ring.radius);
    }

    for (const pt of this.particles) {
      const alpha = Math.max(0, pt.life / pt.maxLife);
      this.fxFrontGfx.fillStyle(pt.color, alpha);
      this.fxFrontGfx.fillCircle(pt.x, pt.y, pt.radius * alpha);
    }

    // 4. Fever Surge thermal screen vignette
    this.feverOverlayGfx.clear();
    if (this.feverActive) {
      const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * 7.5);
      const borderAlpha = 0.14 + pulse * 0.12;
      this.feverOverlayGfx.lineStyle(26, PALETTE.bloodBright, borderAlpha);
      this.feverOverlayGfx.strokeRect(0, 0, WORLD_W, WORLD_H);
    }
  }

  private triggerGameOver(): void {
    this.screen = 'gameover';
    this.feverActive = false;
    this.healingActive = false;
    this.services.ui.hideBanner();
    this.updateBestRecords();
    this.services.ui.sync(this.getSnapshot());
  }

  private updateBestRecords(): void {
    let changed = false;
    if (this.score > this.services.records.highScore) {
      this.services.records.highScore = this.score;
      changed = true;
    }
    if (this.wave > this.services.records.bestWave) {
      this.services.records.bestWave = this.wave;
      changed = true;
    }
    if (changed) {
      this.services.onSaveRecords({ ...this.services.records });
    }
  }

  public getSnapshot(): GameStateSnapshot {
    return {
      screen: this.screen,
      score: this.score,
      lives: Math.max(0, Math.ceil(this.health / BREACH_DAMAGE)),
      health: Math.round(this.health),
      maxHealth: MAX_HEALTH,
      stamina: Math.round(this.stamina),
      maxStamina: MAX_STAMINA,
      wave: this.wave,
      bacteriaCount: this.bacteria.length + this.waveSpawnsRemaining,
      reinforcementCount: this.reinforcements.length,
      plateletCount: this.platelets.length,
      necroticCount: this.necroticPockets.length,
      engulfedTotal: this.engulfedTotal,
      feverActive: this.feverActive,
      feverTimer: Number(this.feverTimer.toFixed(2)),
      temperature: Number(this.temperature.toFixed(1)),
      healingActive: this.healingActive,
      flareCooldown: Number(this.flareCooldown.toFixed(2)),
      flareReady: this.flareCooldown <= 0 && this.stamina >= FLARE_STAMINA_COST,
      highScore: this.services?.records.highScore ?? 0,
      bestWave: this.services?.records.bestWave ?? 1,
      player: {
        x: Math.round(this.playerX),
        y: Math.round(this.playerY),
        vx: Math.round(this.playerVx),
        vy: Math.round(this.playerVy),
        stamina: Math.round(this.stamina),
        maxStamina: MAX_STAMINA,
        exhausted: this.exhausted,
        inToxic: this.inToxic,
      },
    };
  }
}
