import Phaser from 'phaser';
import type {
  ComponentKind,
  HudSnapshot,
  ScreenState,
  ToolType,
  UpgradeId,
  UpgradeState,
} from './types';
import { FactoryAudio } from './audio';
import { UPGRADE_COSTS } from './ui';

interface ConveyorItem {
  id: number;
  kind: ComponentKind;
  lane: number;
  x: number;
  y: number;
  speed: number;
  sprite: Phaser.GameObjects.Image;
  overlayGfx: Phaser.GameObjects.Graphics;
  state: 'moving' | 'bagged' | 'dissolving';
  // For toxic_clump multi-bubble tag team
  tagCount: number;
  tagsNeeded: number;
  tagDecayTimer: number;
  // For viral_intruder disguise & quarantine
  disguiseKey: 'healthy_enzyme' | 'healthy_ribosome';
  quarantined: boolean;
  quarantineTimer: number;
  glitchTimer: number;
  glitchFlash: number;
  // For bagged ferrying to lysosome
  bagProgress: number;
  bagStartX: number;
  bagStartY: number;
  targetVatIndex: number;
  wobblePhase: number;
}

interface AcidZone {
  id: number;
  lane: number;
  x: number;
  y: number;
  radius: number;
  remaining: number;
  maxDuration: number;
  gfx: Phaser.GameObjects.Graphics;
  phase: number;
}

interface FloatingParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: number;
  size: number;
}

interface SortingArmState {
  x: number;
  targetX: number;
  reachX: number;
  reachY: number;
  reachProgress: number; // 0 = retracted, 1 = extended
  extending: boolean;
  cooldown: number;
  beamColor: number;
  beamAlpha: number;
  beamToX: number;
  beamToY: number;
}

export interface SceneCallbacks {
  onHudUpdate: (snap: HudSnapshot) => void;
  onBestScore: (best: number) => void;
}

export class FactoryScene extends Phaser.Scene {
  private audio!: FactoryAudio;
  private callbacks!: SceneCallbacks;

  private screen: ScreenState = 'title';
  private score = 0;
  private bestScore = 0;
  private efficiency = 100;
  private aminoAcids = 0;
  private wave = 1;
  private elapsedSec = 0;
  private activeTool: ToolType = 'tag';
  private recycledCount = 0;
  private virusesNeutralized = 0;
  private combo = 0;
  private upgrades: UpgradeState = { arms: 0, acid: 0, scanner: 0 };

  // Fasting / Maintenance window
  private fastingActive = false;
  private fastingTimer = 22; // time until next fasting window or remaining
  private readonly fastingInterval = 26;
  private readonly fastingDuration = 10;

  // Spawners
  private spawnTimer = 0.8;
  private acidSpawnTimer = 14;
  private nextItemId = 1;
  private beltOffset = 0;

  // Layout geometry
  private viewW = 1280;
  private viewH = 720;
  private beltLeft = 90;
  private beltRight = 1190;
  private laneYs: number[] = [240, 360, 480];
  private laneHeight = 82;
  private vatPositions: { x: number; y: number }[] = [
    { x: 640, y: 120 },
    { x: 640, y: 600 },
  ];

  // Display objects
  private bgImage!: Phaser.GameObjects.Image;
  private trackGfx!: Phaser.GameObjects.Graphics;
  private fxGfx!: Phaser.GameObjects.Graphics;
  private armGfx!: Phaser.GameObjects.Graphics;
  private fastingVignette!: Phaser.GameObjects.Graphics;
  private vatSprites: Phaser.GameObjects.Image[] = [];

  // Entities
  private items: ConveyorItem[] = [];
  private acidZones: AcidZone[] = [];
  private particles: FloatingParticle[] = [];
  private arm: SortingArmState = {
    x: 640,
    targetX: 640,
    reachX: 640,
    reachY: 130,
    reachProgress: 0,
    extending: false,
    cooldown: 0,
    beamColor: 0x4af2c8,
    beamAlpha: 0,
    beamToX: 640,
    beamToY: 360,
  };

  private hudSyncAccum = 0;
  private isPausedSim = false;
  private resizeHandler?: (gameSize: Phaser.Structs.Size) => void;

  constructor() {
    super({ key: 'FactoryScene' });
  }

  public configure(audio: FactoryAudio, callbacks: SceneCallbacks, bestScore: number): void {
    this.audio = audio;
    this.callbacks = callbacks;
    this.bestScore = bestScore;
  }

  public preload(): void {
    this.load.image('cell_floor', 'assets/backgrounds/cell_floor.png');
    this.load.image('damaged_protein', 'assets/sprites/damaged_protein.png');
    this.load.image('worn_organelle', 'assets/sprites/worn_organelle.png');
    this.load.image('healthy_enzyme', 'assets/sprites/healthy_enzyme.png');
    this.load.image('healthy_ribosome', 'assets/sprites/healthy_ribosome.png');
    this.load.image('toxic_clump', 'assets/sprites/toxic_clump.png');
    this.load.image('viral_intruder', 'assets/sprites/viral_intruder.png');
    this.load.image('lysosome_vat', 'assets/sprites/lysosome_vat.png');
  }

  public create(): void {
    this.clearEntities();

    this.bgImage = this.add.image(0, 0, 'cell_floor').setOrigin(0.5, 0.5).setDepth(0);
    this.trackGfx = this.add.graphics().setDepth(2);

    this.vatSprites = [
      this.add.image(0, 0, 'lysosome_vat').setOrigin(0.5, 0.5).setDepth(4),
      this.add.image(0, 0, 'lysosome_vat').setOrigin(0.5, 0.5).setDepth(4),
    ];

    this.fxGfx = this.add.graphics().setDepth(18);
    this.armGfx = this.add.graphics().setDepth(22);
    this.fastingVignette = this.add.graphics().setDepth(24);

    this.updateLayout(this.scale.width, this.scale.height);

    this.resizeHandler = (gameSize: Phaser.Structs.Size) => {
      this.updateLayout(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.resizeHandler);

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.screen !== 'playing' || this.isPausedSim) return;
      this.handleBoardTap(pointer.x, pointer.y);
    });

    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
      }
      this.clearEntities();
    });

    // Seed a couple ambient components so the title screen is immediately alive
    this.spawnDemoItems();
    this.emitHud();
  }

  private clearEntities(): void {
    for (const item of this.items) {
      item.sprite.destroy();
      item.overlayGfx.destroy();
    }
    this.items = [];
    for (const z of this.acidZones) {
      z.gfx.destroy();
    }
    this.acidZones = [];
    this.particles = [];
  }

  private spawnDemoItems(): void {
    this.spawnComponent('healthy_enzyme', 0, this.beltLeft + 180);
    this.spawnComponent('damaged_protein', 1, this.beltLeft + 340);
    this.spawnComponent('healthy_ribosome', 2, this.beltLeft + 120);
    this.spawnComponent('worn_organelle', 0, this.beltLeft + 460);
  }

  public startNewShift(): void {
    this.audio.unlockAndStartBgm();
    this.audio.play('click');
    this.clearEntities();

    this.screen = 'playing';
    this.score = 0;
    this.efficiency = 100;
    this.aminoAcids = 0;
    this.wave = 1;
    this.elapsedSec = 0;
    this.activeTool = 'tag';
    this.recycledCount = 0;
    this.virusesNeutralized = 0;
    this.combo = 0;
    this.upgrades = { arms: 0, acid: 0, scanner: 0 };
    this.fastingActive = false;
    this.fastingTimer = 20;
    this.spawnTimer = 0.55;
    this.acidSpawnTimer = 15;
    this.isPausedSim = false;

    // Immediate opening wave so action begins right away
    this.spawnComponent('damaged_protein', 1, this.beltLeft + 40);
    this.spawnComponent('healthy_enzyme', 0, this.beltLeft - 40);

    this.emitHud();
  }

  public setTool(tool: ToolType): void {
    if (this.activeTool === tool) return;
    this.activeTool = tool;
    this.audio.play('click', { volume: 0.55 });
    this.emitHud();
  }

  public buyUpgrade(id: UpgradeId): boolean {
    if (this.screen !== 'playing') return false;

    if (id === 'repair') {
      const cost = UPGRADE_COSTS.repair[0];
      if (this.aminoAcids < cost || this.efficiency >= 99) return false;
      this.aminoAcids -= cost;
      this.efficiency = Math.min(100, this.efficiency + 18);
      this.audio.play('upgrade');
      this.spawnPopup(this.viewW * 0.5, this.laneYs[1], '+18% CELL REPAIR', '#a7ff3d');
      this.emitHud();
      return true;
    }

    const lvl = this.upgrades[id];
    const costs = UPGRADE_COSTS[id];
    if (lvl >= costs.length) return false;
    const cost = costs[lvl];
    if (this.aminoAcids < cost) return false;

    this.aminoAcids -= cost;
    this.upgrades[id] = lvl + 1;
    this.audio.play('upgrade');

    const labelMap: Record<Exclude<UpgradeId, 'repair'>, string> = {
      arms: `FAST ARMS LVL ${lvl + 1}!`,
      acid: `ACID CLEAR LVL ${lvl + 1}!`,
      scanner: `BIO-SCAN LVL ${lvl + 1}!`,
    };
    this.spawnPopup(this.viewW * 0.5, this.laneYs[0] - 20, labelMap[id], '#a7ff3d');
    this.emitHud();
    return true;
  }

  public setPaused(paused: boolean): void {
    this.isPausedSim = paused;
  }

  public getDebugState() {
    return {
      screen: this.screen,
      score: Math.floor(this.score),
      lives: Math.max(0, Math.ceil(this.efficiency / 20)),
      efficiency: Math.round(this.efficiency),
      aminoAcids: Math.floor(this.aminoAcids),
      wave: this.wave,
      activeTool: this.activeTool,
      fastingActive: this.fastingActive,
      player: {
        x: Math.round(this.arm.x),
        y: Math.round(this.laneYs[0] - this.laneHeight * 0.8),
        tool: this.activeTool,
      },
    };
  }

  public stepSim(seconds: number): void {
    const dt = 1 / 60;
    const steps = Math.max(1, Math.round(seconds / dt));
    for (let i = 0; i < steps; i++) {
      this.tickSimulation(dt);
    }
    this.renderDynamicLayers();
    this.emitHud();
  }

  private updateLayout(w: number, h: number): void {
    this.viewW = Math.max(320, w);
    this.viewH = Math.max(280, h);

    // Cover-scale background
    if (this.bgImage) {
      this.bgImage.setPosition(this.viewW * 0.5, this.viewH * 0.5);
      const scaleX = this.viewW / this.bgImage.width;
      const scaleY = this.viewH / this.bgImage.height;
      const scale = Math.max(scaleX, scaleY);
      this.bgImage.setScale(scale);
    }

    const compact = this.viewH < 460;
    const topSafe = compact ? 64 : 88;
    const bottomSafe = compact ? 70 : 92;
    const usableH = Math.max(160, this.viewH - topSafe - bottomSafe);

    this.beltLeft = Math.round(Math.max(48, this.viewW * 0.065));
    this.beltRight = Math.round(Math.min(this.viewW - 56, this.viewW * 0.925));

    const centerY = topSafe + usableH * 0.5;
    const laneGap = Math.min(118, usableH * 0.285);
    this.laneHeight = Math.round(Math.min(82, laneGap * 0.72));
    this.laneYs = [
      Math.round(centerY - laneGap),
      Math.round(centerY),
      Math.round(centerY + laneGap),
    ];

    if (compact) {
      this.vatPositions = [
        { x: Math.round(this.viewW * 0.32), y: Math.round(topSafe + 18) },
        { x: Math.round(this.viewW * 0.68), y: Math.round(this.viewH - bottomSafe - 16) },
      ];
    } else {
      this.vatPositions = [
        { x: Math.round(this.viewW * 0.34), y: Math.round(Math.max(topSafe + 22, this.laneYs[0] - this.laneHeight * 1.18)) },
        { x: Math.round(this.viewW * 0.66), y: Math.round(Math.min(this.viewH - bottomSafe - 22, this.laneYs[2] + this.laneHeight * 1.05)) },
      ];
    }

    const vatScale = Math.min(0.32, Math.max(0.16, (this.laneHeight * 1.42) / 512));
    this.vatSprites.forEach((vat, idx) => {
      vat.setPosition(this.vatPositions[idx].x, this.vatPositions[idx].y);
      vat.setScale(vatScale);
    });

    // Reposition existing moving items to their updated lane Y
    for (const item of this.items) {
      if (item.state === 'moving') {
        item.y = this.laneYs[item.lane];
        item.sprite.setPosition(item.x, item.y);
        item.sprite.setScale(this.getSpriteScale(item.kind));
      }
    }

    for (const z of this.acidZones) {
      z.y = this.laneYs[z.lane];
      z.radius = Math.max(38, this.laneHeight * 0.62);
    }

    this.arm.x = Phaser.Math.Clamp(this.arm.x, this.beltLeft, this.beltRight);
    this.arm.targetX = Phaser.Math.Clamp(this.arm.targetX, this.beltLeft, this.beltRight);
  }

  private getSpriteScale(kind: ComponentKind): number {
    const baseSize = this.laneHeight * 0.86;
    if (kind === 'toxic_clump') {
      // 512x512 texture with 285px body -> make it noticeably larger than normal parts
      return (baseSize * 1.48) / 285;
    }
    return baseSize / 245;
  }

  public update(_time: number, delta: number): void {
    if (this.isPausedSim) return;
    const dt = Math.min(0.05, delta / 1000);
    this.tickSimulation(dt);
    this.renderDynamicLayers();

    this.hudSyncAccum += dt;
    if (this.hudSyncAccum >= 0.1) {
      this.hudSyncAccum = 0;
      this.emitHud();
    }
  }

  private tickSimulation(dt: number): void {
    const baseBeltSpeed = this.screen === 'playing'
      ? Math.min(235, 84 + (this.wave - 1) * 14)
      : 68;
    this.beltOffset = (this.beltOffset + baseBeltSpeed * dt) % 44;

    // Gentle vat rotation
    for (let i = 0; i < this.vatSprites.length; i++) {
      this.vatSprites[i].rotation += (i === 0 ? 0.35 : -0.35) * dt;
    }

    // Update sorting arm kinematics
    const armSpeedMult = 1 + this.upgrades.arms * 0.34;
    if (this.arm.cooldown > 0) {
      this.arm.cooldown = Math.max(0, this.arm.cooldown - dt * armSpeedMult);
    }
    const lerpRate = Math.min(1, dt * 14 * armSpeedMult);
    this.arm.x += (this.arm.targetX - this.arm.x) * lerpRate;

    if (this.arm.extending) {
      this.arm.reachProgress = Math.min(1, this.arm.reachProgress + dt * 9.5 * armSpeedMult);
      if (this.arm.reachProgress >= 1) {
        this.arm.extending = false;
      }
    } else if (this.arm.reachProgress > 0) {
      this.arm.reachProgress = Math.max(0, this.arm.reachProgress - dt * 5.2 * armSpeedMult);
    }
    if (this.arm.beamAlpha > 0) {
      this.arm.beamAlpha = Math.max(0, this.arm.beamAlpha - dt * 3.8);
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
    }

    if (this.screen === 'title') {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0 && this.items.length < 7) {
        this.spawnTimer = 1.6;
        const kinds: ComponentKind[] = ['damaged_protein', 'worn_organelle', 'healthy_enzyme', 'healthy_ribosome'];
        const k = kinds[Math.floor(Math.random() * kinds.length)];
        const lane = Math.floor(Math.random() * 3);
        this.spawnComponent(k, lane, this.beltLeft - 24);
      }
      for (let i = this.items.length - 1; i >= 0; i--) {
        const it = this.items[i];
        it.x += baseBeltSpeed * dt;
        it.wobblePhase += dt * 3;
        it.sprite.setPosition(it.x, it.y + Math.sin(it.wobblePhase) * 2);
        if (it.x > this.beltRight + 30) {
          this.removeItemAt(i);
        }
      }
      return;
    }

    if (this.screen !== 'playing') return;

    this.elapsedSec += dt;
    const newWave = 1 + Math.floor(this.elapsedSec / 24);
    if (newWave > this.wave) {
      this.wave = newWave;
      this.spawnPopup(this.viewW * 0.5, this.laneYs[1] - 32, `WAVE ${this.wave} • STRESS RISING`, '#4cd7ff');
      this.emitHud();
    }

    // Fasting / Maintenance Window timer
    this.fastingTimer -= dt;
    if (this.fastingTimer <= 0) {
      this.fastingActive = !this.fastingActive;
      this.fastingTimer = this.fastingActive ? this.fastingDuration : this.fastingInterval;
      if (this.fastingActive) {
        this.audio.play('fasting');
        this.spawnPopup(this.viewW * 0.5, this.laneYs[0] - 26, 'FASTING WINDOW • 2× AMINO ACIDS!', '#a7ff3d');
      }
      this.emitHud();
    }

    // Spawn conveyor items
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      const interval = Math.max(0.72, 1.85 - (this.wave - 1) * 0.14);
      this.spawnTimer = interval * (0.85 + Math.random() * 0.3);
      this.spawnWaveComponent();
    }

    // Spawn Acid Hazard Zones (Wave 2+)
    if (this.wave >= 2) {
      this.acidSpawnTimer -= dt;
      if (this.acidSpawnTimer <= 0 && this.acidZones.length < 2) {
        this.acidSpawnTimer = Math.max(8.5, 15 - this.wave * 0.9);
        this.spawnAcidZone();
      }
    }

    // Update Acid Zones
    const acidClearMult = 1 + this.upgrades.acid * 0.45;
    for (let i = this.acidZones.length - 1; i >= 0; i--) {
      const z = this.acidZones[i];
      z.remaining -= dt * acidClearMult;
      z.phase += dt * 4.5;
      if (z.remaining <= 0) {
        z.gfx.destroy();
        this.acidZones.splice(i, 1);
      }
    }

    // Update Conveyor Items
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      it.wobblePhase += dt * 3.5;

      if (it.state === 'bagged') {
        it.bagProgress += dt * (2.1 + this.upgrades.arms * 0.35);
        const vat = this.vatPositions[it.targetVatIndex];
        const t = Math.min(1, it.bagProgress);
        const ease = 1 - Math.pow(1 - t, 3);
        const arcLift = Math.sin(t * Math.PI) * 34;
        it.x = Phaser.Math.Linear(it.bagStartX, vat.x, ease);
        it.y = Phaser.Math.Linear(it.bagStartY, vat.y, ease) - arcLift;
        it.sprite.setPosition(it.x, it.y);
        it.sprite.setScale(this.getSpriteScale(it.kind) * (1 - t * 0.45));
        it.sprite.rotation += dt * 3.2;

        if (it.bagProgress >= 1) {
          this.completeLysosomeFusion(it);
          this.removeItemAt(i);
        }
        continue;
      }

      // Moving along belt
      let moveFactor = 1;
      if (it.kind === 'toxic_clump') moveFactor = 0.62;
      if (it.quarantined) {
        moveFactor = 0.14;
        it.quarantineTimer -= dt;
        if (it.quarantineTimer <= 0) {
          it.quarantined = false;
        }
      }

      it.x += it.speed * moveFactor * dt;
      let jitterX = 0;
      let jitterY = Math.sin(it.wobblePhase) * 2;

      // Toxic clump tag-team decay
      if (it.kind === 'toxic_clump' && it.tagCount > 0) {
        it.tagDecayTimer -= dt;
        if (it.tagDecayTimer <= 0) {
          it.tagCount = Math.max(0, it.tagCount - 1);
          it.tagDecayTimer = 2.6;
          this.spawnBurst(it.x, it.y, 0x4af2c8, 6);
        }
      }

      // Disguised viral intruder subtle glitch shimmer
      if (it.kind === 'viral_intruder' && !it.quarantined) {
        it.glitchTimer -= dt;
        const scanRate = 1.25 - this.upgrades.scanner * 0.28;
        if (it.glitchTimer <= 0) {
          it.glitchTimer = Math.max(0.55, scanRate);
          it.glitchFlash = 0.28 + this.upgrades.scanner * 0.12;
        }
        if (it.glitchFlash > 0) {
          it.glitchFlash = Math.max(0, it.glitchFlash - dt);
          jitterX = (Math.random() - 0.5) * (5 + this.upgrades.scanner * 2);
          jitterY += (Math.random() - 0.5) * 4;
        }
      }

      it.sprite.setPosition(it.x + jitterX, it.y + jitterY);
      if (it.kind === 'toxic_clump') {
        it.sprite.rotation += dt * 0.45;
      }

      // Check Cell Gate exit on right
      if (it.x >= this.beltRight - 10) {
        this.handleGateExit(it);
        this.removeItemAt(i);
      }
    }

    if (this.efficiency <= 0) {
      this.triggerGameOver();
    }
  }

  private spawnWaveComponent(): void {
    // Pick a lane without a very recent spawn near beltLeft
    const candidateLanes = [0, 1, 2].filter((lane) => {
      return !this.items.some(
        (it) => it.state === 'moving' && it.lane === lane && it.x < this.beltLeft + 115,
      );
    });
    if (candidateLanes.length === 0) return;
    const lane = candidateLanes[Math.floor(Math.random() * candidateLanes.length)];

    const r = Math.random();
    let kind: ComponentKind;

    if (this.wave === 1) {
      if (r < 0.32) kind = 'damaged_protein';
      else if (r < 0.60) kind = 'worn_organelle';
      else if (r < 0.80) kind = 'healthy_enzyme';
      else kind = 'healthy_ribosome';
    } else {
      const clumpChance = Math.min(0.18, 0.08 + (this.wave - 2) * 0.025);
      const virusChance = Math.min(0.22, 0.11 + (this.wave - 2) * 0.025);
      if (r < clumpChance) kind = 'toxic_clump';
      else if (r < clumpChance + virusChance) kind = 'viral_intruder';
      else if (r < clumpChance + virusChance + 0.25) kind = 'damaged_protein';
      else if (r < clumpChance + virusChance + 0.47) kind = 'worn_organelle';
      else if (r < clumpChance + virusChance + 0.74) kind = 'healthy_enzyme';
      else kind = 'healthy_ribosome';
    }

    this.spawnComponent(kind, lane, this.beltLeft - 18);
  }

  private spawnComponent(kind: ComponentKind, lane: number, x: number): void {
    const y = this.laneYs[lane];
    const disguiseKey: 'healthy_enzyme' | 'healthy_ribosome' =
      Math.random() < 0.5 ? 'healthy_enzyme' : 'healthy_ribosome';
    const textureKey = kind === 'viral_intruder' ? disguiseKey : kind;

    const sprite = this.add.image(x, y, textureKey)
      .setOrigin(0.5, 0.5)
      .setScale(this.getSpriteScale(kind))
      .setDepth(8);

    const overlayGfx = this.add.graphics().setDepth(12);
    const speed = Math.min(235, 84 + (this.wave - 1) * 14) * (0.94 + Math.random() * 0.12);

    this.items.push({
      id: this.nextItemId++,
      kind,
      lane,
      x,
      y,
      speed,
      sprite,
      overlayGfx,
      state: 'moving',
      tagCount: 0,
      tagsNeeded: kind === 'toxic_clump' ? 3 : 1,
      tagDecayTimer: 0,
      disguiseKey,
      quarantined: false,
      quarantineTimer: 0,
      glitchTimer: 0.7 + Math.random() * 0.6,
      glitchFlash: 0,
      bagProgress: 0,
      bagStartX: x,
      bagStartY: y,
      targetVatIndex: lane === 2 ? 1 : 0,
      wobblePhase: Math.random() * Math.PI * 2,
    });
  }

  private spawnAcidZone(): void {
    const lane = Math.floor(Math.random() * 3);
    const margin = Math.max(120, (this.beltRight - this.beltLeft) * 0.22);
    const x = Phaser.Math.Between(Math.round(this.beltLeft + margin), Math.round(this.beltRight - margin));
    const y = this.laneYs[lane];
    const radius = Math.max(40, this.laneHeight * 0.64);
    const maxDuration = 8.5;

    const gfx = this.add.graphics().setDepth(6);
    this.acidZones.push({
      id: this.nextItemId++,
      lane,
      x,
      y,
      radius,
      remaining: maxDuration,
      maxDuration,
      gfx,
      phase: 0,
    });

    this.audio.play('acid_fizz', { volume: 0.55 });
    this.spawnPopup(x, y - 34, 'ACID SPILL!', '#a7ff3d');
  }

  private handleBoardTap(px: number, py: number): void {
    this.audio.unlockAndStartBgm();

    // Check if click is blocked by an active Acid Hazard Zone
    for (const z of this.acidZones) {
      const dist = Phaser.Math.Distance.Between(px, py, z.x, z.y);
      if (dist <= z.radius * 0.92) {
        this.aimArmAt(z.x, z.y, 0xa7ff3d);
        this.audio.play('error', { volume: 0.75 });
        this.spawnBurst(px, py, 0xa7ff3d, 10);
        this.spawnPopup(z.x, z.y - 28, 'ACID HAZARD BLOCKED!', '#a7ff3d');
        return;
      }
    }

    // Find closest moving component within generous tap radius
    const hitRadius = Math.max(44, this.laneHeight * 0.72);
    let target: ConveyorItem | null = null;
    let bestDist = hitRadius;

    for (const it of this.items) {
      if (it.state !== 'moving') continue;
      const rBoost = it.kind === 'toxic_clump' ? 1.25 : 1.0;
      const d = Phaser.Math.Distance.Between(px, py, it.x, it.y);
      if (d <= bestDist * rBoost) {
        bestDist = d;
        target = it;
      }
    }

    if (!target) return;

    // Also check if target itself is currently inside an acid spill zone
    for (const z of this.acidZones) {
      if (Phaser.Math.Distance.Between(target.x, target.y, z.x, z.y) <= z.radius * 0.85) {
        this.aimArmAt(target.x, target.y, 0xa7ff3d);
        this.audio.play('error', { volume: 0.75 });
        this.spawnBurst(target.x, target.y, 0xa7ff3d, 10);
        this.spawnPopup(target.x, target.y - 28, 'BLOCKED BY ACID!', '#a7ff3d');
        return;
      }
    }

    if (this.arm.cooldown > 0) return;
    this.arm.cooldown = 0.24;

    if (this.activeTool === 'tag') {
      this.applyAutophagosomeTag(target);
    } else if (this.activeTool === 'shield') {
      this.applyQuarantineShield(target);
    } else {
      this.applyNeutralizingPulse(target);
    }
  }

  private aimArmAt(x: number, y: number, color: number): void {
    this.arm.targetX = Phaser.Math.Clamp(x, this.beltLeft, this.beltRight);
    this.arm.reachX = x;
    this.arm.reachY = y;
    this.arm.extending = true;
    this.arm.beamColor = color;
    this.arm.beamAlpha = 1;
    this.arm.beamToX = x;
    this.arm.beamToY = y;
  }

  private applyAutophagosomeTag(it: ConveyorItem): void {
    this.aimArmAt(it.x, it.y, 0x4af2c8);

    if (it.kind === 'damaged_protein' || it.kind === 'worn_organelle') {
      this.bagItemForLysosome(it);
      this.audio.play('bubble_pop');
      return;
    }

    if (it.kind === 'toxic_clump') {
      it.tagCount += 1;
      it.tagDecayTimer = 2.8;
      this.spawnBurst(it.x, it.y, 0x4af2c8, 10);
      this.flashSprite(it.sprite, 0x4af2c8);

      if (it.tagCount >= it.tagsNeeded) {
        this.bagItemForLysosome(it);
        this.audio.play('bubble_pop');
        this.spawnPopup(it.x, it.y - 34, 'MULTI-BUBBLE LOCK!', '#4af2c8');
      } else {
        this.audio.play('clump_hit');
        this.spawnPopup(it.x, it.y - 30, `TAG ${it.tagCount}/${it.tagsNeeded}`, '#4af2c8');
      }
      return;
    }

    if (it.kind === 'viral_intruder') {
      this.audio.play('error');
      this.flashSprite(it.sprite, 0xf056c7);
      this.spawnBurst(it.x, it.y, 0xf056c7, 10);
      this.efficiency = Math.max(0, this.efficiency - 5);
      this.combo = 0;
      this.spawnPopup(it.x, it.y - 30, 'USE SHIELD + PULSE!', '#f056c7');
      this.emitHud();
      return;
    }

    // Healthy machinery accidentally tagged!
    this.audio.play('error');
    this.flashSprite(it.sprite, 0xff5d6c);
    this.spawnBurst(it.x, it.y, 0xff5d6c, 12);
    this.efficiency = Math.max(0, this.efficiency - 8);
    this.combo = 0;
    this.spawnPopup(it.x, it.y - 30, 'HEALTHY PART! -8%', '#ff5d6c');
    this.emitHud();
  }

  private applyQuarantineShield(it: ConveyorItem): void {
    this.aimArmAt(it.x, it.y, 0x4cd7ff);

    if (it.kind === 'viral_intruder') {
      it.quarantined = true;
      it.quarantineTimer = 8.0;
      it.sprite.setTexture('viral_intruder');
      this.audio.play('shield');
      this.spawnBurst(it.x, it.y, 0x4cd7ff, 14);
      this.spawnPopup(it.x, it.y - 32, 'QUARANTINED! USE PULSE', '#4cd7ff');
      return;
    }

    if (it.kind === 'healthy_enzyme' || it.kind === 'healthy_ribosome') {
      // Safe diagnostic scan!
      this.audio.play('click', { volume: 0.7 });
      this.spawnBurst(it.x, it.y, 0x4af2c8, 6);
      this.spawnPopup(it.x, it.y - 26, 'SCAN: HEALTHY', '#4af2c8');
      return;
    }

    this.audio.play('click', { volume: 0.5 });
    this.spawnPopup(it.x, it.y - 26, 'TAG WITH TOOL 1', '#ffaa33');
  }

  private applyNeutralizingPulse(it: ConveyorItem): void {
    this.aimArmAt(it.x, it.y, 0xf056c7);

    if (it.kind === 'viral_intruder') {
      const bonus = it.quarantined ? 1.5 : 1.0;
      const aaGain = Math.round((this.fastingActive ? 2 : 1) * 16 * bonus);
      const scoreGain = Math.round((this.fastingActive ? 1.5 : 1) * 140 * bonus);
      this.aminoAcids += aaGain;
      this.score += scoreGain;
      this.efficiency = Math.min(100, this.efficiency + (it.quarantined ? 6 : 3));
      this.virusesNeutralized += 1;
      this.combo += 1;
      this.checkBestScore();

      this.audio.play('pulse_zap');
      this.spawnBurst(it.x, it.y, 0xf056c7, 22);
      this.spawnBurst(it.x, it.y, 0x4cd7ff, 12);
      this.spawnPopup(it.x, it.y - 32, `VIRUS DISSOLVED +${aaGain} AA`, '#f056c7');

      const idx = this.items.indexOf(it);
      if (idx >= 0) this.removeItemAt(idx);
      this.emitHud();
      return;
    }

    // Zapping healthy machinery hurts efficiency
    if (it.kind === 'healthy_enzyme' || it.kind === 'healthy_ribosome') {
      this.audio.play('error');
      this.flashSprite(it.sprite, 0xff5d6c);
      this.efficiency = Math.max(0, this.efficiency - 9);
      this.combo = 0;
      this.spawnPopup(it.x, it.y - 30, 'HEALTHY ZAPPED! -9%', '#ff5d6c');
      this.emitHud();
      return;
    }

    this.audio.play('error', { volume: 0.65 });
    this.spawnPopup(it.x, it.y - 28, 'USE AUTOPHAGOSOME (1)', '#ffaa33');
  }

  private bagItemForLysosome(it: ConveyorItem): void {
    it.state = 'bagged';
    it.bagProgress = 0;
    it.bagStartX = it.x;
    it.bagStartY = it.y;
    // Choose nearest lysosome vat
    let bestIdx = 0;
    let bestD = Infinity;
    for (let v = 0; v < this.vatPositions.length; v++) {
      const d = Phaser.Math.Distance.Between(it.x, it.y, this.vatPositions[v].x, this.vatPositions[v].y);
      if (d < bestD) {
        bestD = d;
        bestIdx = v;
      }
    }
    it.targetVatIndex = bestIdx;
    this.spawnBurst(it.x, it.y, 0x4af2c8, 12);
  }

  private completeLysosomeFusion(it: ConveyorItem): void {
    const vat = this.vatPositions[it.targetVatIndex];
    const isClump = it.kind === 'toxic_clump';
    const baseAA = isClump ? 24 : 10;
    const baseScore = isClump ? 220 : 85;
    const aaGain = baseAA * (this.fastingActive ? 2 : 1);
    const scoreGain = Math.round(baseScore * (this.fastingActive ? 1.5 : 1) + Math.min(60, this.combo * 8));

    this.aminoAcids += aaGain;
    this.score += scoreGain;
    this.efficiency = Math.min(100, this.efficiency + (isClump ? 7 : 3));
    this.recycledCount += 1;
    this.combo += 1;
    this.checkBestScore();

    this.audio.play('acid_fizz');
    this.spawnBurst(vat.x, vat.y, 0xa7ff3d, isClump ? 26 : 16);
    this.spawnBurst(vat.x, vat.y, 0x4af2c8, 10);

    // Quick juicy pulse on vat sprite
    const vatSprite = this.vatSprites[it.targetVatIndex];
    if (vatSprite) {
      const baseScale = vatSprite.scaleX;
      this.tweens.add({
        targets: vatSprite,
        scaleX: baseScale * 1.16,
        scaleY: baseScale * 1.16,
        duration: 110,
        yoyo: true,
        ease: 'Quad.easeOut',
      });
    }

    this.spawnPopup(vat.x, vat.y - 26, `+${aaGain} AA`, '#a7ff3d');
    this.emitHud();
  }

  private handleGateExit(it: ConveyorItem): void {
    if (it.kind === 'healthy_enzyme' || it.kind === 'healthy_ribosome') {
      const scoreGain = Math.round(50 * (this.fastingActive ? 1.5 : 1));
      this.score += scoreGain;
      this.efficiency = Math.min(100, this.efficiency + 2);
      this.combo += 1;
      this.checkBestScore();
      this.audio.play('healthy_pass', { volume: 0.65 });
      this.spawnBurst(this.beltRight - 10, it.y, 0x4af2c8, 10);
      this.spawnPopup(this.beltRight - 46, it.y - 22, `+${scoreGain}`, '#4af2c8');
    } else if (it.kind === 'viral_intruder') {
      this.efficiency = Math.max(0, this.efficiency - 14);
      this.combo = 0;
      this.audio.play('error');
      this.spawnBurst(this.beltRight - 10, it.y, 0xf056c7, 16);
      this.spawnPopup(this.beltRight - 64, it.y - 24, 'VIRUS BREACH! -14%', '#f056c7');
    } else if (it.kind === 'toxic_clump') {
      this.efficiency = Math.max(0, this.efficiency - 15);
      this.combo = 0;
      this.audio.play('error');
      this.spawnBurst(this.beltRight - 10, it.y, 0xffaa33, 18);
      this.spawnPopup(this.beltRight - 64, it.y - 24, 'TOXIC CLOG! -15%', '#ff5d6c');
    } else {
      // Damaged protein or worn organelle missed
      this.efficiency = Math.max(0, this.efficiency - 7);
      this.combo = 0;
      this.audio.play('error', { volume: 0.7 });
      this.spawnBurst(this.beltRight - 10, it.y, 0xff5d6c, 12);
      this.spawnPopup(this.beltRight - 58, it.y - 22, 'JUNK LEAK -7%', '#ff5d6c');
    }
    this.emitHud();
  }

  private triggerGameOver(): void {
    if (this.screen === 'gameover') return;
    this.screen = 'gameover';
    this.efficiency = 0;
    this.checkBestScore();
    this.audio.play('error');
    this.emitHud();
  }

  private checkBestScore(): void {
    if (this.score > this.bestScore) {
      this.bestScore = Math.floor(this.score);
      this.callbacks.onBestScore(this.bestScore);
    }
  }

  private removeItemAt(index: number): void {
    const it = this.items[index];
    it.sprite.destroy();
    it.overlayGfx.destroy();
    this.items.splice(index, 1);
  }

  private flashSprite(sprite: Phaser.GameObjects.Image, color: number): void {
    sprite.setTint(color).setTintMode(Phaser.TintModes.FILL);
    this.time.delayedCall(120, () => {
      if (sprite && sprite.active) {
        sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
      }
    });
  }

  private spawnBurst(x: number, y: number, color: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 145;
      const maxLife = 0.28 + Math.random() * 0.28;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: maxLife,
        maxLife,
        color,
        size: 3 + Math.random() * 4.5,
      });
    }
  }

  private spawnPopup(x: number, y: number, text: string, color: string): void {
    const clampedX = Phaser.Math.Clamp(x, 80, this.viewW - 80);
    const clampedY = Phaser.Math.Clamp(y, 64, this.viewH - 64);
    const txt = this.add.text(clampedX, clampedY, text, {
      fontFamily: 'ChakraPetch, sans-serif',
      fontSize: this.viewH < 460 ? '14px' : '17px',
      fontStyle: 'bold',
      color,
      stroke: '#052027',
      strokeThickness: 4,
    }).setOrigin(0.5, 0.5).setDepth(30);

    this.tweens.add({
      targets: txt,
      y: clampedY - 34,
      alpha: 0,
      duration: 780,
      ease: 'Cubic.easeOut',
      onComplete: () => txt.destroy(),
    });
  }

  private renderDynamicLayers(): void {
    this.drawConveyors();
    this.drawAcidZones();
    this.drawItemOverlays();
    this.drawSortingArm();
    this.drawParticlesAndVignette();
  }

  private drawConveyors(): void {
    const g = this.trackGfx;
    g.clear();

    const trackW = this.beltRight - this.beltLeft;
    const halfH = this.laneHeight * 0.44;

    for (let lane = 0; lane < 3; lane++) {
      const y = this.laneYs[lane];

      // Outer metallic rail shadow
      g.fillStyle(0x0b3440, 0.86);
      g.fillRoundedRect(this.beltLeft - 6, y - halfH - 5, trackW + 12, halfH * 2 + 10, 14);

      // Conveyor belt surface
      g.fillStyle(0x164c5a, 0.92);
      g.fillRoundedRect(this.beltLeft, y - halfH, trackW, halfH * 2, 10);

      // Highlighted clean edge rails
      g.lineStyle(2.5, this.fastingActive ? 0xa7ff3d : 0x5ae8d8, 0.85);
      g.strokeRoundedRect(this.beltLeft, y - halfH, trackW, halfH * 2, 10);

      // Animated scrolling chevrons
      g.lineStyle(2.5, this.fastingActive ? 0xa7ff3d : 0x4af2c8, 0.34);
      const step = 44;
      for (let cx = this.beltLeft + (this.beltOffset % step); cx < this.beltRight - 14; cx += step) {
        g.beginPath();
        g.moveTo(cx - 8, y - halfH * 0.52);
        g.lineTo(cx + 6, y);
        g.lineTo(cx - 8, y + halfH * 0.52);
        g.strokePath();
      }

      // Left intake port
      g.fillStyle(0x0e3a46, 1);
      g.fillRoundedRect(this.beltLeft - 14, y - halfH - 4, 22, halfH * 2 + 8, 6);
      g.lineStyle(2, 0x4cd7ff, 0.9);
      g.strokeRoundedRect(this.beltLeft - 14, y - halfH - 4, 22, halfH * 2 + 8, 6);

      // Right Cell Machinery Gate (emerald glowing arch)
      g.fillStyle(0x0d4f49, 0.95);
      g.fillRoundedRect(this.beltRight - 10, y - halfH - 6, 22, halfH * 2 + 12, 8);
      g.lineStyle(3, 0x4af2c8, 0.95);
      g.strokeRoundedRect(this.beltRight - 10, y - halfH - 6, 22, halfH * 2 + 12, 8);
    }

    // Upper gantry rail for sorting arm
    const railY = this.laneYs[0] - this.laneHeight * 0.78;
    g.fillStyle(0x0d3642, 0.9);
    g.fillRoundedRect(this.beltLeft, railY - 4, trackW, 8, 4);
    g.lineStyle(1.5, 0x4cd7ff, 0.7);
    g.strokeRoundedRect(this.beltLeft, railY - 4, trackW, 8, 4);
  }

  private drawAcidZones(): void {
    for (const z of this.acidZones) {
      const g = z.gfx;
      g.clear();
      const fade = Math.min(1, z.remaining / 1.2);
      const pulse = 1 + Math.sin(z.phase) * 0.05;
      const r = z.radius * pulse;

      // Translucent corrosive puddle
      g.fillStyle(0x95ff2b, 0.24 * fade);
      g.fillCircle(z.x, z.y, r);
      g.fillStyle(0xc8ff57, 0.22 * fade);
      g.fillCircle(z.x - r * 0.18, z.y + r * 0.1, r * 0.62);

      // Warning ring
      g.lineStyle(3, 0xa7ff3d, 0.85 * fade);
      g.strokeCircle(z.x, z.y, r);

      // Animated rising acid droplets
      for (let b = 0; b < 4; b++) {
        const ang = z.phase * 0.7 + b * 1.57;
        const bx = z.x + Math.cos(ang) * r * 0.48;
        const by = z.y + Math.sin(ang * 1.3) * r * 0.36;
        g.fillStyle(0xe8ff99, 0.7 * fade);
        g.fillCircle(bx, by, 3.5 + (b % 2) * 2);
      }
    }
  }

  private drawItemOverlays(): void {
    for (const it of this.items) {
      const g = it.overlayGfx;
      g.clear();

      // Translucent glowing autophagosome bubble when bagged
      if (it.state === 'bagged') {
        const rad = this.laneHeight * (it.kind === 'toxic_clump' ? 0.62 : 0.48) * (1 - it.bagProgress * 0.25);
        g.fillStyle(0x4af2c8, 0.32);
        g.fillCircle(it.x, it.y, rad);
        g.lineStyle(3, 0xa7fff0, 0.95);
        g.strokeCircle(it.x, it.y, rad);
        // Glossy specular crescent
        g.lineStyle(3, 0xffffff, 0.75);
        g.beginPath();
        g.arc(it.x, it.y, rad * 0.72, -Math.PI * 0.78, -Math.PI * 0.32);
        g.strokePath();
        continue;
      }

      // Toxic clump multi-bubble tag indicators
      if (it.kind === 'toxic_clump') {
        const rad = this.laneHeight * 0.56;
        // Draw stacked translucent bubbles for each active tag
        for (let t = 0; t < it.tagCount; t++) {
          const r = rad + t * 5;
          g.fillStyle(0x4af2c8, 0.16);
          g.fillCircle(it.x, it.y, r);
          g.lineStyle(2.5, 0x4af2c8, 0.88);
          g.strokeCircle(it.x, it.y, r);
        }
        // 3 pip dots above clump
        for (let p = 0; p < it.tagsNeeded; p++) {
          const px = it.x + (p - 1) * 14;
          const py = it.y - rad - 10;
          g.fillStyle(p < it.tagCount ? 0x4af2c8 : 0x163842, 0.95);
          g.fillCircle(px, py, 4.5);
          g.lineStyle(1.5, 0xffffff, 0.85);
          g.strokeCircle(px, py, 4.5);
        }
      }

      // Disguised viral intruder subtle glitch cue (or Bio-Scan ring)
      if (it.kind === 'viral_intruder' && !it.quarantined) {
        if (it.glitchFlash > 0) {
          const r = this.laneHeight * 0.44;
          g.lineStyle(2.5, 0xf056c7, 0.78);
          g.strokeCircle(it.x, it.y, r);
          g.lineStyle(1.5, 0x4cd7ff, 0.7);
          g.strokeCircle(it.x + 3, it.y - 2, r * 0.86);
        }
        if (this.upgrades.scanner >= 1) {
          const alpha = this.upgrades.scanner >= 2 ? 0.52 : 0.26;
          g.lineStyle(2, 0xf056c7, alpha);
          g.strokeCircle(it.x, it.y, this.laneHeight * 0.48);
        }
      }

      // Quarantined viral intruder hexagonal containment dome
      if (it.quarantined) {
        const r = this.laneHeight * 0.52;
        g.fillStyle(0x4cd7ff, 0.24);
        g.fillCircle(it.x, it.y, r);
        g.lineStyle(3, 0x4cd7ff, 0.95);
        g.beginPath();
        for (let s = 0; s <= 6; s++) {
          const a = (s * Math.PI) / 3 + this.elapsedSec * 0.6;
          const vx = it.x + Math.cos(a) * r;
          const vy = it.y + Math.sin(a) * r;
          if (s === 0) g.moveTo(vx, vy);
          else g.lineTo(vx, vy);
        }
        g.strokePath();
      }
    }
  }

  private drawSortingArm(): void {
    const g = this.armGfx;
    g.clear();

    const railY = this.laneYs[0] - this.laneHeight * 0.78;
    const toolColor =
      this.activeTool === 'tag'
        ? 0x4af2c8
        : this.activeTool === 'shield'
          ? 0x4cd7ff
          : 0xf056c7;

    // Gantry carriage
    g.fillStyle(0xeefcf9, 1);
    g.fillRoundedRect(this.arm.x - 18, railY - 10, 36, 20, 6);
    g.lineStyle(2.5, toolColor, 1);
    g.strokeRoundedRect(this.arm.x - 18, railY - 10, 36, 20, 6);

    // Emitter indicator light
    g.fillStyle(toolColor, 1);
    g.fillCircle(this.arm.x, railY, 5);

    // Active telescoping arm + energy beam
    if (this.arm.reachProgress > 0.02) {
      const tipX = Phaser.Math.Linear(this.arm.x, this.arm.reachX, this.arm.reachProgress);
      const tipY = Phaser.Math.Linear(railY + 8, this.arm.reachY, this.arm.reachProgress);

      g.lineStyle(6, 0x0c3440, 0.9);
      g.lineBetween(this.arm.x, railY + 6, tipX, tipY);
      g.lineStyle(3, toolColor, 0.95);
      g.lineBetween(this.arm.x, railY + 6, tipX, tipY);

      g.fillStyle(toolColor, 0.95);
      g.fillCircle(tipX, tipY, 7);
    }

    if (this.arm.beamAlpha > 0.05) {
      g.lineStyle(4, this.arm.beamColor, this.arm.beamAlpha * 0.75);
      g.lineBetween(this.arm.x, railY + 8, this.arm.beamToX, this.arm.beamToY);
    }
  }

  private drawParticlesAndVignette(): void {
    const g = this.fxGfx;
    g.clear();
    for (const p of this.particles) {
      const a = Math.max(0, p.life / p.maxLife);
      g.fillStyle(p.color, a);
      g.fillCircle(p.x, p.y, p.size * a);
    }

    const v = this.fastingVignette;
    v.clear();
    if (this.fastingActive && this.screen === 'playing') {
      const pulse = 0.28 + Math.sin(this.elapsedSec * 6) * 0.12;
      v.lineStyle(10, 0xa7ff3d, pulse);
      v.strokeRect(5, 5, this.viewW - 10, this.viewH - 10);
    }
  }

  private emitHud(): void {
    if (!this.callbacks) return;
    this.callbacks.onHudUpdate({
      screen: this.screen,
      score: this.score,
      bestScore: this.bestScore,
      efficiency: this.efficiency,
      aminoAcids: this.aminoAcids,
      wave: this.wave,
      activeTool: this.activeTool,
      fastingActive: this.fastingActive,
      fastingRemaining: this.fastingActive ? this.fastingTimer : 0,
      recycledCount: this.recycledCount,
      virusesNeutralized: this.virusesNeutralized,
      upgrades: { ...this.upgrades },
    });
  }
}
