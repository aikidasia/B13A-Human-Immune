import Phaser from 'phaser';
import { getPlatformById, VACCINE_PLATFORMS } from '../data/platforms';
import { labAudio } from '../audio/labAudio';
import { HudController } from '../ui/hudController';
import type {
  AntigenShape,
  GamePhase,
  GameStateSnapshot,
  VaccinePlatformId,
} from '../types';

const WORLD_W = 1400;
const WORLD_H = 840;
const ARENA_TOP = 110;
const ARENA_BOTTOM = WORLD_H - 90;
const ARENA_LEFT = 86;
const ARENA_RIGHT = WORLD_W - 86;

interface ProteinGate {
  x: number;
  baseY: number;
  amp: number;
  speed: number;
  phaseOffset: number;
  gapHeight: number;
  currentGapY: number;
  width: number;
  cooldown: number;
}

interface PatrolScout {
  sprite: Phaser.GameObjects.Image;
  halo: Phaser.GameObjects.Arc;
  baseX: number;
  minY: number;
  maxY: number;
  speed: number;
  dir: number;
  tradeCooldown: number;
}

interface GermEntity {
  sprite: Phaser.GameObjects.Image;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  isRealVirus: boolean;
  wobblePhase: number;
}

interface AntibodyShot {
  gfx: Phaser.GameObjects.Arc;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  isGold: boolean;
}

interface FloatingParticle {
  gfx: Phaser.GameObjects.Arc;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
}

export class DojoScene extends Phaser.Scene {
  private hud!: HudController;

  // Background & world visuals
  private floorTile!: Phaser.GameObjects.TileSprite;
  private arenaGfx!: Phaser.GameObjects.Graphics;
  private guideGfx!: Phaser.GameObjects.Graphics;
  private gateGfx!: Phaser.GameObjects.Graphics;

  // Stations
  private ribosomeSprite!: Phaser.GameObjects.Image;
  private ribosomeLabel!: Phaser.GameObjects.Text;
  private dendriticSprite!: Phaser.GameObjects.Image;
  private dendriticLabel!: Phaser.GameObjects.Text;
  private launchLabel!: Phaser.GameObjects.Text;

  // Player payload
  private playerSprite!: Phaser.GameObjects.Image;
  private playerAura!: Phaser.GameObjects.Arc;
  private playerX = 180;
  private playerY = WORLD_H / 2;
  private playerVx = 0;
  private playerVy = 0;

  // Entities
  private gates: ProteinGate[] = [];
  private scouts: PatrolScout[] = [];
  private germs: GermEntity[] = [];
  private memoryDefenders: { sprite: Phaser.GameObjects.Image; angle: number; radius: number }[] = [];
  private shots: AntibodyShot[] = [];
  private particles: FloatingParticle[] = [];

  // Input
  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd?: {
    W: Phaser.Input.Keyboard.Key;
    A: Phaser.Input.Keyboard.Key;
    S: Phaser.Input.Keyboard.Key;
    D: Phaser.Input.Keyboard.Key;
  };
  private pointerActive = false;
  private pointerWorldX = 180;
  private pointerWorldY = WORLD_H / 2;

  // Simulation state
  private simTime = 0;
  private phase: GamePhase = 'title';
  private selectedPlatform: VaccinePlatformId = 'mrna';
  private completedPlatforms: VaccinePlatformId[] = [];
  private score = 0;
  private memoryBadges = 0;
  private activationSpeed = 1.0;
  private ribosomeDelivered = false;
  private dendriticDelivered = false;
  private dummiesCleared = 0;
  private dummiesTotal = 6;
  private dummiesSpawned = 0;
  private spawnTimer = 0;
  private fireTimer = 0;
  private virusesNeutralized = 0;
  private virusesTotal = 14;
  private virusesSpawned = 0;
  private invasionHours = 0;
  private invasionTargetHours = 4;
  private vaultTransitionTimer = 0;
  private paused = false;

  private boundResize?: (gameSize: Phaser.Structs.Size) => void;

  constructor() {
    super({ key: 'DojoScene' });
  }

  preload(): void {
    this.load.image('lab_floor', 'assets/backgrounds/lab_floor.png');
    for (const p of VACCINE_PLATFORMS) {
      this.load.image(p.spriteKey, p.spritePath);
    }
    this.load.image('ribosome', 'assets/sprites/ribosome.png');
    this.load.image('dendritic_cell', 'assets/sprites/dendritic_cell.png');
    this.load.image('scout', 'assets/sprites/scout.png');
    this.load.image('dummy_germ', 'assets/sprites/dummy_germ.png');
    this.load.image('real_virus', 'assets/sprites/real_virus.png');
    this.load.image('memory_cell', 'assets/sprites/memory_cell.png');
  }

  create(): void {
    // Reset singleton state on restart
    this.simTime = 0;
    this.phase = 'title';
    this.selectedPlatform = 'mrna';
    this.completedPlatforms = [];
    this.score = 0;
    this.memoryBadges = 0;
    this.activationSpeed = 1.0;
    this.ribosomeDelivered = false;
    this.dendriticDelivered = false;
    this.dummiesCleared = 0;
    this.dummiesSpawned = 0;
    this.virusesNeutralized = 0;
    this.virusesSpawned = 0;
    this.invasionHours = 0;
    this.vaultTransitionTimer = 0;
    this.paused = false;
    this.playerX = 180;
    this.playerY = WORLD_H / 2;
    this.playerVx = 0;
    this.playerVy = 0;
    this.pointerActive = false;
    this.pointerWorldX = 180;
    this.pointerWorldY = WORLD_H / 2;
    this.gates = [];
    this.scouts = [];
    this.germs = [];
    this.memoryDefenders = [];
    this.shots = [];
    this.particles = [];

    void labAudio.init();

    // Seamless lab floor TileSprite
    this.floorTile = this.add
      .tileSprite(WORLD_W / 2, WORLD_H / 2, WORLD_W + 400, WORLD_H + 400, 'lab_floor')
      .setDepth(0);

    // Arena boundary and zones graphics
    this.arenaGfx = this.add.graphics().setDepth(2);
    this.drawArenaFrame();

    // Guide & Gates graphics
    this.guideGfx = this.add.graphics().setDepth(4);
    this.gateGfx = this.add.graphics().setDepth(6);

    // Stations: Ribosome (mid-right upper) and Dendritic Cell (far-right center)
    this.launchLabel = this.add
      .text(180, ARENA_TOP + 26, 'LAUNCH PAD', {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '16px',
        color: '#0e7490',
        backgroundColor: 'rgba(255,255,255,0.82)',
        padding: { x: 8, y: 4 },
      })
      .setOrigin(0.5)
      .setDepth(5);

    this.ribosomeSprite = this.add
      .image(990, 265, 'ribosome')
      .setScale(0.46)
      .setDepth(8);
    this.ribosomeLabel = this.add
      .text(990, 344, 'RIBOSOME PRINTER', {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '14px',
        color: '#0b2545',
        backgroundColor: 'rgba(224,242,254,0.9)',
        padding: { x: 8, y: 3 },
      })
      .setOrigin(0.5)
      .setDepth(9);

    this.dendriticSprite = this.add
      .image(1185, 485, 'dendritic_cell')
      .setScale(0.56)
      .setDepth(8);
    this.dendriticLabel = this.add
      .text(1185, 578, 'DENDRITIC CELL', {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '15px',
        color: '#0b2545',
        backgroundColor: 'rgba(224,242,254,0.92)',
        padding: { x: 9, y: 3 },
      })
      .setOrigin(0.5)
      .setDepth(9);

    // Shifting Protein Gates (3 columns)
    this.createProteinGates();

    // Patrolling Immune Scouts (3 friendly scouts in lanes between gates)
    this.createPatrolScouts();

    // Player vaccine payload
    this.playerAura = this.add
      .circle(this.playerX, this.playerY, 40, 0x22d3ee, 0.22)
      .setStrokeStyle(2.5, 0x0ea5a4, 0.8)
      .setDepth(11);

    this.playerSprite = this.add
      .image(this.playerX, this.playerY, 'payload_mrna')
      .setScale(0.28)
      .setDepth(12);

    // Input setup
    if (this.input.keyboard) {
      this.cursors = this.input.keyboard.createCursorKeys();
      this.wasd = {
        W: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
        A: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
        S: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
        D: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      };
    }

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.phase === 'delivery' || this.phase === 'sparring' || this.phase === 'invasion') {
        labAudio.unlockAndStartBgm();
        this.pointerActive = true;
        this.pointerWorldX = pointer.worldX;
        this.pointerWorldY = pointer.worldY;
        if (this.phase === 'sparring' || this.phase === 'invasion') {
          this.firePlayerPulse();
        }
      }
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (pointer.isDown && this.pointerActive) {
        this.pointerWorldX = pointer.worldX;
        this.pointerWorldY = pointer.worldY;
      }
    });

    this.input.on('pointerup', () => {
      this.pointerActive = false;
    });

    // HUD Controller
    this.hud = new HudController({
      onStart: () => this.openPrepPhase(),
      onSelectPlatform: (id) => this.selectPlatform(id),
      onLaunchPayload: () => this.launchPayload(),
      onVaultGuess: (shape) => this.handleVaultGuess(shape),
      onNextPlatform: () => this.openPrepPhase(),
    });

    // Camera framing & responsive resize
    this.layoutViewport(this.scale.width, this.scale.height);
    this.boundResize = (gameSize: Phaser.Structs.Size) => {
      this.layoutViewport(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.boundResize);

    this.events.once('shutdown', () => {
      if (this.boundResize) {
        this.scale.off('resize', this.boundResize);
      }
    });

    this.hud.sync(this.getSnapshot());
  }

  private layoutViewport(viewW: number, viewH: number): void {
    if (!this.cameras?.main || viewW <= 0 || viewH <= 0) return;
    const cam = this.cameras.main;
    const zoom = Math.min(viewW / WORLD_W, viewH / WORLD_H);
    cam.setZoom(Math.max(0.35, zoom));
    cam.centerOn(WORLD_W / 2, WORLD_H / 2);
  }

  private drawArenaFrame(): void {
    const g = this.arenaGfx;
    g.clear();

    // Soft glowing cellular dojo boundary membrane
    g.fillStyle(0xffffff, 0.35);
    g.fillRoundedRect(ARENA_LEFT, ARENA_TOP, ARENA_RIGHT - ARENA_LEFT, ARENA_BOTTOM - ARENA_TOP, 36);

    g.lineStyle(5, 0x0ea5a4, 0.65);
    g.strokeRoundedRect(ARENA_LEFT, ARENA_TOP, ARENA_RIGHT - ARENA_LEFT, ARENA_BOTTOM - ARENA_TOP, 36);

    g.lineStyle(2, 0x22d3ee, 0.75);
    g.strokeRoundedRect(
      ARENA_LEFT + 8,
      ARENA_TOP + 8,
      ARENA_RIGHT - ARENA_LEFT - 16,
      ARENA_BOTTOM - ARENA_TOP - 16,
      30
    );

    // Launch zone pad on left
    g.fillStyle(0x22d3ee, 0.14);
    g.fillRoundedRect(ARENA_LEFT + 18, ARENA_TOP + 46, 150, ARENA_BOTTOM - ARENA_TOP - 92, 22);
    g.lineStyle(2, 0x0ea5a4, 0.45);
    g.strokeRoundedRect(ARENA_LEFT + 18, ARENA_TOP + 46, 150, ARENA_BOTTOM - ARENA_TOP - 92, 22);
  }

  private createProteinGates(): void {
    const gateSpecs = [
      { x: 430, amp: 155, speed: 1.35, phaseOffset: 0.0, gapHeight: 195 },
      { x: 655, amp: 165, speed: 1.65, phaseOffset: 2.1, gapHeight: 190 },
      { x: 865, amp: 150, speed: 1.45, phaseOffset: 4.2, gapHeight: 195 },
    ];
    const midY = (ARENA_TOP + ARENA_BOTTOM) / 2;
    this.gates = gateSpecs.map((spec) => ({
      x: spec.x,
      baseY: midY,
      amp: spec.amp,
      speed: spec.speed,
      phaseOffset: spec.phaseOffset,
      gapHeight: spec.gapHeight,
      currentGapY: midY,
      width: 30,
      cooldown: 0,
    }));
  }

  private createPatrolScouts(): void {
    const scoutX = [325, 542, 760];
    this.scouts = scoutX.map((x, idx) => {
      const startY = idx % 2 === 0 ? ARENA_TOP + 120 : ARENA_BOTTOM - 120;
      const halo = this.add
        .circle(x, startY, 34, 0xfde047, 0.22)
        .setStrokeStyle(2, 0xf59e0b, 0.75)
        .setDepth(9);
      const sprite = this.add
        .image(x, startY, 'scout')
        .setScale(0.24)
        .setDepth(10);
      return {
        sprite,
        halo,
        baseX: x,
        minY: ARENA_TOP + 80,
        maxY: ARENA_BOTTOM - 80,
        speed: 135 + idx * 20,
        dir: idx % 2 === 0 ? 1 : -1,
        tradeCooldown: 0,
      };
    });
  }

  // Public transitions called by HUD or window.game
  openPrepPhase(): void {
    this.clearDynamicEntities();
    this.phase = 'prep';
    this.ribosomeDelivered = false;
    this.dendriticDelivered = false;
    this.dummiesCleared = 0;
    this.dummiesSpawned = 0;
    this.virusesNeutralized = 0;
    this.virusesSpawned = 0;
    this.invasionHours = 0;
    this.activationSpeed = 1.0;
    this.resetPlayerPosition();
    this.hud.sync(this.getSnapshot());
  }

  selectPlatform(id: VaccinePlatformId): void {
    this.selectedPlatform = id;
    const plat = getPlatformById(id);
    this.playerSprite.setTexture(plat.spriteKey);
    this.playerAura.setFillStyle(plat.accentHex, 0.24);
    this.hud.sync(this.getSnapshot());
  }

  launchPayload(): void {
    const plat = getPlatformById(this.selectedPlatform);
    this.clearDynamicEntities();
    this.phase = 'delivery';
    this.ribosomeDelivered = false;
    this.dendriticDelivered = false;
    this.dummiesCleared = 0;
    this.dummiesSpawned = 0;
    this.virusesNeutralized = 0;
    this.virusesSpawned = 0;
    this.invasionHours = 0;
    this.activationSpeed = 1.0;
    this.playerSprite.setTexture(plat.spriteKey);
    this.playerAura.setFillStyle(plat.accentHex, 0.24);
    this.resetPlayerPosition();
    this.spawnBurst(this.playerX, this.playerY, plat.accentHex, 14);
    this.hud.sync(this.getSnapshot());
  }

  handleVaultGuess(shape: AntigenShape): boolean {
    if (this.phase !== 'vault') return false;
    const plat = getPlatformById(this.selectedPlatform);
    if (shape !== plat.antigenShape) {
      labAudio.playSfx('error');
      return false;
    }

    // Success! Bright gold pulse + crisp chime flash across screen!
    labAudio.playSfx('gold_pulse', { volume: 0.95 });
    this.hud.triggerGoldPulse();

    const bonusBadges = this.activationSpeed >= 1.5 ? 1 : 0;
    const earned = plat.badgeYield + bonusBadges;
    this.memoryBadges += earned;
    this.score += earned * 150 + Math.round(this.activationSpeed * 100);
    if (!this.completedPlatforms.includes(plat.id)) {
      this.completedPlatforms.push(plat.id);
    }

    // Spawn radiant golden shockwave & Memory Cell defenders around Dendritic Cell
    this.spawnGoldShockwave(this.dendriticSprite.x, this.dendriticSprite.y);
    this.spawnMemoryDefenders(5);
    this.spawnFloatingText(
      this.dendriticSprite.x,
      this.dendriticSprite.y - 75,
      `+${earned} MEMORY BADGES!`,
      '#f59e0b'
    );

    // Transition smoothly into real-virus invasion payoff
    this.phase = 'invasion';
    this.virusesNeutralized = 0;
    this.virusesSpawned = 0;
    this.invasionHours = 0;
    this.invasionTargetHours = Math.max(
      2,
      Math.round((plat.baseNeutralizeHours / Math.max(1, this.activationSpeed * 0.85)) * 10) / 10
    );
    this.spawnTimer = 0.45;
    labAudio.playSfx('invasion_alarm', { volume: 0.75 });
    this.hud.sync(this.getSnapshot());
    return true;
  }

  private resetPlayerPosition(): void {
    this.playerX = 180;
    this.playerY = (ARENA_TOP + ARENA_BOTTOM) / 2;
    this.playerVx = 0;
    this.playerVy = 0;
    this.playerSprite.setPosition(this.playerX, this.playerY);
    this.playerAura.setPosition(this.playerX, this.playerY);
    this.pointerActive = false;
  }

  private clearDynamicEntities(): void {
    for (const g of this.germs) g.sprite.destroy();
    this.germs = [];
    for (const m of this.memoryDefenders) m.sprite.destroy();
    this.memoryDefenders = [];
    for (const s of this.shots) s.gfx.destroy();
    this.shots = [];
    for (const sc of this.scouts) sc.tradeCooldown = 0;
  }

  update(_time: number, delta: number): void {
    if (this.paused) return;
    const dt = Math.min(delta / 1000, 0.05);
    this.stepSimulation(dt);
  }

  public stepSimulation(dt: number): void {
    this.simTime += dt;

    // Gentle animated floor drift
    this.floorTile.tilePositionX += dt * 10;
    this.floorTile.tilePositionY += dt * 4;

    // Animate stations softly
    this.ribosomeSprite.setScale(0.46 + Math.sin(this.simTime * 2.6) * 0.014);
    this.dendriticSprite.setAngle(Math.sin(this.simTime * 1.1) * 6);

    // Update shifting protein gates
    this.updateGates(dt);

    // Update patrolling scouts
    this.updateScouts(dt);

    // Update player movement during active phases
    if (this.phase === 'delivery' || this.phase === 'sparring' || this.phase === 'invasion') {
      this.updatePlayer(dt);
    } else {
      // Gentle idle hover on launch pad
      this.playerSprite.setPosition(
        this.playerX,
        this.playerY + Math.sin(this.simTime * 3) * 5
      );
      this.playerAura.setPosition(this.playerSprite.x, this.playerSprite.y);
    }

    // Phase-specific logic
    if (this.phase === 'delivery') {
      this.updateDeliveryObjectives();
    } else if (this.phase === 'sparring') {
      this.updateSparringPhase(dt);
    } else if (this.phase === 'invasion') {
      this.updateInvasionPhase(dt);
    }

    // Update orbiting memory defenders, antibody shots, and particles
    this.updateMemoryDefenders(dt);
    this.updateShots(dt);
    this.updateParticles(dt);

    // Redraw guide trail & shifting protein gates
    this.drawGuideTrail();
    this.drawProteinGates();
  }

  private updateGates(dt: number): void {
    for (const gate of this.gates) {
      gate.currentGapY =
        gate.baseY + Math.sin(this.simTime * gate.speed + gate.phaseOffset) * gate.amp;
      if (gate.cooldown > 0) gate.cooldown = Math.max(0, gate.cooldown - dt);
    }
  }

  private drawProteinGates(): void {
    const g = this.gateGfx;
    g.clear();

    // During sparring/invasion, gates retract softly so antibodies & defenders have an open arena
    const activeAlpha = this.phase === 'delivery' || this.phase === 'title' || this.phase === 'prep' ? 0.92 : 0.22;

    for (const gate of this.gates) {
      const topEnd = Math.max(ARENA_TOP + 12, gate.currentGapY - gate.gapHeight / 2);
      const botStart = Math.min(ARENA_BOTTOM - 12, gate.currentGapY + gate.gapHeight / 2);
      const halfW = gate.width / 2;

      // Top protein membrane pillar
      if (topEnd > ARENA_TOP + 14) {
        g.fillStyle(0x0e7490, activeAlpha);
        g.fillRoundedRect(gate.x - halfW, ARENA_TOP + 8, gate.width, topEnd - (ARENA_TOP + 8), 12);
        g.lineStyle(2.5, 0x22d3ee, activeAlpha);
        g.strokeRoundedRect(gate.x - halfW, ARENA_TOP + 8, gate.width, topEnd - (ARENA_TOP + 8), 12);
        // Glowing cap node
        g.fillStyle(0x67e8f9, activeAlpha);
        g.fillCircle(gate.x, topEnd - 8, 7);
      }

      // Bottom protein membrane pillar
      if (botStart < ARENA_BOTTOM - 14) {
        g.fillStyle(0x0e7490, activeAlpha);
        g.fillRoundedRect(gate.x - halfW, botStart, gate.width, ARENA_BOTTOM - 8 - botStart, 12);
        g.lineStyle(2.5, 0x22d3ee, activeAlpha);
        g.strokeRoundedRect(gate.x - halfW, botStart, gate.width, ARENA_BOTTOM - 8 - botStart, 12);
        g.fillStyle(0x67e8f9, activeAlpha);
        g.fillCircle(gate.x, botStart + 8, 7);
      }

      // Subtle open-pathway cyan chevron indicator inside the gap
      if (this.phase === 'delivery') {
        g.lineStyle(2, 0x38bdf8, 0.55);
        g.strokeCircle(gate.x, gate.currentGapY, 12 + Math.sin(this.simTime * 5 + gate.phaseOffset) * 3);
      }
    }
  }

  private drawGuideTrail(): void {
    const g = this.guideGfx;
    g.clear();

    if (this.phase !== 'delivery') return;

    const plat = getPlatformById(this.selectedPlatform);
    const target =
      plat.requiresRibosome && !this.ribosomeDelivered
        ? this.ribosomeSprite
        : this.dendriticSprite;

    // Pulsing target beacon ring
    const pulse = 54 + Math.sin(this.simTime * 5) * 9;
    g.lineStyle(3.5, 0xf59e0b, 0.85);
    g.strokeCircle(target.x, target.y, pulse);
    g.lineStyle(2, 0x22d3ee, 0.5);
    g.strokeCircle(target.x, target.y, pulse + 12);

    // Dotted guidance path from player to target
    const dx = target.x - this.playerX;
    const dy = target.y - this.playerY;
    const dist = Math.hypot(dx, dy);
    if (dist > 60) {
      const steps = Math.min(18, Math.floor(dist / 36));
      for (let i = 1; i < steps; i++) {
        const t = i / steps;
        const px = this.playerX + dx * t;
        const py = this.playerY + dy * t;
        g.fillStyle(0x0ea5a4, 0.42);
        g.fillCircle(px, py, 3.5);
      }
    }
  }

  private updateScouts(dt: number): void {
    for (const sc of this.scouts) {
      if (sc.tradeCooldown > 0) {
        sc.tradeCooldown = Math.max(0, sc.tradeCooldown - dt);
      }
      sc.sprite.y += sc.dir * sc.speed * dt;
      if (sc.sprite.y >= sc.maxY) {
        sc.sprite.y = sc.maxY;
        sc.dir = -1;
      } else if (sc.sprite.y <= sc.minY) {
        sc.sprite.y = sc.minY;
        sc.dir = 1;
      }
      sc.halo.setPosition(sc.sprite.x, sc.sprite.y);
      const ready = sc.tradeCooldown <= 0;
      sc.halo.setAlpha(ready ? 0.28 + Math.sin(this.simTime * 6) * 0.1 : 0.06);

      // Cargo trade with player during delivery phase
      if (this.phase === 'delivery' && ready) {
        const d = Phaser.Math.Distance.Between(
          this.playerX,
          this.playerY,
          sc.sprite.x,
          sc.sprite.y
        );
        if (d < 58) {
          sc.tradeCooldown = 5.0;
          this.activationSpeed = Math.min(2.0, Math.round((this.activationSpeed + 0.25) * 100) / 100);
          this.score += 75;
          labAudio.playSfx('trade_chime');
          this.spawnBurst(sc.sprite.x, sc.sprite.y, 0xfde047, 12);
          this.spawnFloatingText(
            sc.sprite.x,
            sc.sprite.y - 34,
            '+25% ACTIVATION!',
            '#0e7490'
          );
          this.hud.sync(this.getSnapshot());
        }
      }
    }
  }

  private updatePlayer(dt: number): void {
    const plat = getPlatformById(this.selectedPlatform);
    const maxSpeed = plat.speed * (0.85 + this.activationSpeed * 0.25);

    let ix = 0;
    let iy = 0;

    if (this.cursors?.left.isDown || this.wasd?.A.isDown) ix -= 1;
    if (this.cursors?.right.isDown || this.wasd?.D.isDown) ix += 1;
    if (this.cursors?.up.isDown || this.wasd?.W.isDown) iy -= 1;
    if (this.cursors?.down.isDown || this.wasd?.S.isDown) iy += 1;

    // Hardware gamepad support
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = pads[0];
    if (pad) {
      if (Math.abs(pad.axes[0] ?? 0) > 0.2) ix += pad.axes[0];
      if (Math.abs(pad.axes[1] ?? 0) > 0.2) iy += pad.axes[1];
    }

    // Touch / Mouse drag steering
    if (ix === 0 && iy === 0 && this.pointerActive) {
      const dx = this.pointerWorldX - this.playerX;
      const dy = this.pointerWorldY - this.playerY;
      const dist = Math.hypot(dx, dy);
      if (dist > 14) {
        ix = dx / dist;
        iy = dy / dist;
      }
    }

    const mag = Math.hypot(ix, iy);
    if (mag > 0.01) {
      const nx = ix / Math.max(1, mag);
      const ny = iy / Math.max(1, mag);
      this.playerVx = Phaser.Math.Linear(this.playerVx, nx * maxSpeed, Math.min(1, dt * 11));
      this.playerVy = Phaser.Math.Linear(this.playerVy, ny * maxSpeed, Math.min(1, dt * 11));
    } else {
      this.playerVx *= Math.pow(0.001, dt);
      this.playerVy *= Math.pow(0.001, dt);
    }

    const nextX = Phaser.Math.Clamp(this.playerX + this.playerVx * dt, ARENA_LEFT + 38, ARENA_RIGHT - 38);
    const nextY = Phaser.Math.Clamp(this.playerY + this.playerVy * dt, ARENA_TOP + 38, ARENA_BOTTOM - 38);

    // Check soft cushion collision with shifting protein gates during delivery
    let blockedX = false;
    if (this.phase === 'delivery') {
      const playerR = 26;
      for (const gate of this.gates) {
        const halfW = gate.width / 2 + playerR;
        if (Math.abs(nextX - gate.x) < halfW) {
          const topEnd = gate.currentGapY - gate.gapHeight / 2;
          const botStart = gate.currentGapY + gate.gapHeight / 2;
          if (nextY - playerR < topEnd || nextY + playerR > botStart) {
            blockedX = true;
            // Gentle push back from membrane gate (zero damage)
            const pushDir = this.playerX < gate.x ? -1 : 1;
            this.playerVx = pushDir * 140;
            if (gate.cooldown <= 0) {
              gate.cooldown = 0.45;
              labAudio.playSfx('gate_hum', { volume: 0.65 });
              this.spawnBurst(gate.x + pushDir * 18, nextY, 0x22d3ee, 7);
            }
            break;
          }
        }
      }
    }

    if (!blockedX) {
      this.playerX = nextX;
    }
    this.playerY = nextY;

    this.playerSprite.setPosition(this.playerX, this.playerY);
    this.playerSprite.setAngle(this.playerVx * 0.035);
    this.playerAura.setPosition(this.playerX, this.playerY);
    this.playerAura.setScale(1 + Math.sin(this.simTime * 5) * 0.06);
  }

  private updateDeliveryObjectives(): void {
    const plat = getPlatformById(this.selectedPlatform);

    // Check Ribosome station
    if (!this.ribosomeDelivered) {
      const dRibo = Phaser.Math.Distance.Between(
        this.playerX,
        this.playerY,
        this.ribosomeSprite.x,
        this.ribosomeSprite.y
      );
      if (dRibo < 78) {
        this.ribosomeDelivered = true;
        labAudio.playSfx('deliver');
        this.spawnBurst(this.ribosomeSprite.x, this.ribosomeSprite.y, 0x22d3ee, 18);
        if (plat.requiresRibosome) {
          this.score += 120;
          this.spawnFloatingText(
            this.ribosomeSprite.x,
            this.ribosomeSprite.y - 54,
            'SPIKE POSTER PRINTED!',
            '#0284c7'
          );
        } else {
          this.activationSpeed = Math.min(2.0, Math.round((this.activationSpeed + 0.2) * 100) / 100);
          this.score += 60;
          this.spawnFloatingText(
            this.ribosomeSprite.x,
            this.ribosomeSprite.y - 54,
            'RIBOSOME BOOST +20%!',
            '#0ea5a4'
          );
        }
        this.hud.sync(this.getSnapshot());
      }
    }

    // Check Dendritic Cell delivery
    const canDeliverDendritic = !plat.requiresRibosome || this.ribosomeDelivered;
    if (canDeliverDendritic && !this.dendriticDelivered) {
      const dDend = Phaser.Math.Distance.Between(
        this.playerX,
        this.playerY,
        this.dendriticSprite.x,
        this.dendriticSprite.y
      );
      if (dDend < 90) {
        this.dendriticDelivered = true;
        this.score += 150;
        labAudio.playSfx('deliver');
        this.spawnBurst(this.dendriticSprite.x, this.dendriticSprite.y, 0xfde047, 22);
        this.spawnFloatingText(
          this.dendriticSprite.x,
          this.dendriticSprite.y - 68,
          'TARGET POSTER DISPLAYED!',
          '#0e7490'
        );

        // Begin Practice Wave of Harmless Dummy Germs!
        this.phase = 'sparring';
        this.dummiesCleared = 0;
        this.dummiesSpawned = 0;
        this.spawnTimer = 0.2;
        this.fireTimer = 0.25;
        this.hud.sync(this.getSnapshot());
      }
    }
  }

  private updateSparringPhase(dt: number): void {
    // Spawn harmless dummy germs from the right
    if (this.dummiesSpawned < this.dummiesTotal) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnGerm(false);
        this.dummiesSpawned += 1;
        this.spawnTimer = 0.65;
      }
    }

    // Auto-fire training rings from player & scouts so sparring feels brisk and joyful
    this.fireTimer -= dt;
    if (this.fireTimer <= 0 && this.germs.length > 0) {
      this.fireTimer = Math.max(0.22, 0.44 / this.activationSpeed);
      this.fireHomingShot(this.playerX, this.playerY, false);
      const randomScout = this.scouts[Math.floor(this.simTime * 3) % this.scouts.length];
      if (randomScout) {
        this.fireHomingShot(randomScout.sprite.x, randomScout.sprite.y, false);
      }
    }

    // Move dummy germs & allow direct player bump-pop
    for (let i = this.germs.length - 1; i >= 0; i--) {
      const g = this.germs[i];
      g.wobblePhase += dt * 4;
      g.sprite.x += g.vx * dt;
      g.sprite.y += (g.vy + Math.sin(g.wobblePhase) * 35) * dt;
      g.sprite.y = Phaser.Math.Clamp(g.sprite.y, ARENA_TOP + 52, ARENA_BOTTOM - 52);

      // Wrap around gently if a dummy drifts past the left side
      if (g.sprite.x < ARENA_LEFT + 50) {
        g.sprite.x = ARENA_RIGHT - 45;
      }

      // Direct bump-pop by player
      const d = Phaser.Math.Distance.Between(this.playerX, this.playerY, g.sprite.x, g.sprite.y);
      if (d < 56) {
        this.popGerm(i);
      }
    }

    if (this.dummiesCleared >= this.dummiesTotal && this.germs.length === 0) {
      this.phase = 'vault';
      this.hud.sync(this.getSnapshot());
    }
  }

  private updateInvasionPhase(dt: number): void {
    // Advance fast-forward lab clock
    if (this.virusesNeutralized < this.virusesTotal) {
      const progress = this.virusesNeutralized / Math.max(1, this.virusesTotal);
      const targetNow = progress * this.invasionTargetHours;
      this.invasionHours = Phaser.Math.Linear(
        this.invasionHours,
        Math.max(targetNow, this.invasionHours + dt * 0.55),
        Math.min(1, dt * 6)
      );
      this.invasionHours = Math.min(this.invasionTargetHours, this.invasionHours);
      this.hud.sync(this.getSnapshot());
    }

    // Spawn real virus swarm
    if (this.virusesSpawned < this.virusesTotal) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnGerm(true);
        this.virusesSpawned += 1;
        this.spawnTimer = 0.26;
      }
    }

    // Memory Cells & Dendritic Cell unleash rapid golden antibody barrage!
    this.fireTimer -= dt;
    if (this.fireTimer <= 0 && this.germs.length > 0) {
      this.fireTimer = Math.max(0.11, 0.2 / this.activationSpeed);
      for (let k = 0; k < Math.min(2, this.memoryDefenders.length); k++) {
        const def = this.memoryDefenders[(Math.floor(this.simTime * 10) + k) % this.memoryDefenders.length];
        if (def) {
          this.fireHomingShot(def.sprite.x, def.sprite.y, true);
        }
      }
      this.fireHomingShot(this.playerX, this.playerY, true);
    }

    // Move real viruses
    for (let i = this.germs.length - 1; i >= 0; i--) {
      const g = this.germs[i];
      g.wobblePhase += dt * 5;
      g.sprite.x += g.vx * dt;
      g.sprite.y += (g.vy + Math.sin(g.wobblePhase) * 45) * dt;
      g.sprite.y = Phaser.Math.Clamp(g.sprite.y, ARENA_TOP + 52, ARENA_BOTTOM - 52);
      g.sprite.angle += dt * 90;

      if (g.sprite.x < ARENA_LEFT + 70) {
        g.vx = Math.abs(g.vx);
      }

      const d = Phaser.Math.Distance.Between(this.playerX, this.playerY, g.sprite.x, g.sprite.y);
      if (d < 62) {
        this.popGerm(i);
      }
    }

    // All real viruses neutralized!
    if (this.virusesNeutralized >= this.virusesTotal && this.germs.length === 0) {
      this.vaultTransitionTimer += dt;
      if (this.vaultTransitionTimer >= 0.7) {
        this.vaultTransitionTimer = 0;
        this.invasionHours = this.invasionTargetHours;
        this.phase = 'summary';
        labAudio.playSfx('gold_pulse', { volume: 0.85 });
        this.hud.sync(this.getSnapshot());
      }
    }
  }

  private spawnGerm(isRealVirus: boolean): void {
    const y = Phaser.Math.Between(ARENA_TOP + 72, ARENA_BOTTOM - 72);
    const x = ARENA_RIGHT - 36;
    const sprite = this.add
      .image(x, y, isRealVirus ? 'real_virus' : 'dummy_germ')
      .setScale(isRealVirus ? 0.25 : 0.24)
      .setDepth(11);
    this.germs.push({
      sprite,
      vx: isRealVirus ? -Phaser.Math.Between(145, 210) : -Phaser.Math.Between(95, 135),
      vy: Phaser.Math.Between(-35, 35),
      hp: isRealVirus ? 2 : 1,
      maxHp: isRealVirus ? 2 : 1,
      isRealVirus,
      wobblePhase: Math.random() * Math.PI * 2,
    });
  }

  private firePlayerPulse(): void {
    this.fireHomingShot(this.playerX, this.playerY, this.phase === 'invasion');
    this.spawnBurst(this.playerX, this.playerY, this.phase === 'invasion' ? 0xfde047 : 0x22d3ee, 6);
  }

  private fireHomingShot(fromX: number, fromY: number, isGold: boolean): void {
    if (this.germs.length === 0) return;
    let nearest = this.germs[0];
    let bestD = Infinity;
    for (const g of this.germs) {
      const d = Phaser.Math.Distance.Between(fromX, fromY, g.sprite.x, g.sprite.y);
      if (d < bestD) {
        bestD = d;
        nearest = g;
      }
    }
    const angle = Phaser.Math.Angle.Between(fromX, fromY, nearest.sprite.x, nearest.sprite.y);
    const speed = isGold ? 640 : 520;
    const gfx = this.add
      .circle(fromX, fromY, isGold ? 8 : 7, isGold ? 0xfde047 : 0x22d3ee, 1)
      .setStrokeStyle(2, 0xffffff, 0.9)
      .setDepth(13);
    this.shots.push({
      gfx,
      x: fromX,
      y: fromY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 1.6,
      isGold,
    });
  }

  private updateShots(dt: number): void {
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i];
      s.life -= dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.gfx.setPosition(s.x, s.y);

      let hit = false;
      for (let j = this.germs.length - 1; j >= 0; j--) {
        const g = this.germs[j];
        if (Phaser.Math.Distance.Between(s.x, s.y, g.sprite.x, g.sprite.y) < 38) {
          g.hp -= 1;
          hit = true;
          if (g.hp <= 0) {
            this.popGerm(j);
          } else {
            this.spawnBurst(g.sprite.x, g.sprite.y, 0xfde047, 5);
          }
          break;
        }
      }

      if (hit || s.life <= 0) {
        s.gfx.destroy();
        this.shots.splice(i, 1);
      }
    }
  }

  private popGerm(index: number): void {
    const g = this.germs[index];
    if (!g) return;
    const { x, y } = g.sprite;
    const isReal = g.isRealVirus;
    g.sprite.destroy();
    this.germs.splice(index, 1);

    labAudio.playSfx('pop', { volume: 0.72, jitter: 0.08 });
    this.spawnBurst(x, y, isReal ? 0xfde047 : 0x38bdf8, isReal ? 14 : 10);

    if (isReal) {
      this.virusesNeutralized += 1;
      this.score += 35;
    } else {
      this.dummiesCleared += 1;
      this.score += 40;
      this.hud.sync(this.getSnapshot());
    }
  }

  private spawnMemoryDefenders(count: number): void {
    for (const m of this.memoryDefenders) m.sprite.destroy();
    this.memoryDefenders = [];
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const radius = 110;
      const sprite = this.add
        .image(
          this.dendriticSprite.x + Math.cos(angle) * radius,
          this.dendriticSprite.y + Math.sin(angle) * radius,
          'memory_cell'
        )
        .setScale(0.24)
        .setDepth(12);
      this.memoryDefenders.push({ sprite, angle, radius });
    }
  }

  private updateMemoryDefenders(dt: number): void {
    for (const m of this.memoryDefenders) {
      m.angle += dt * 1.9;
      m.sprite.x = this.dendriticSprite.x + Math.cos(m.angle) * m.radius;
      m.sprite.y = this.dendriticSprite.y + Math.sin(m.angle) * m.radius;
    }
  }

  private spawnGoldShockwave(x: number, y: number): void {
    for (let i = 0; i < 2; i++) {
      const ring = this.add
        .circle(x, y, 28, 0xfde047, 0.18)
        .setStrokeStyle(5, 0xf59e0b, 0.95)
        .setDepth(15);
      this.tweens.add({
        targets: ring,
        scale: 12 + i * 4,
        alpha: 0,
        duration: 680 + i * 180,
        ease: 'Cubic.easeOut',
        onComplete: () => ring.destroy(),
      });
    }
    this.spawnBurst(x, y, 0xfde047, 28);
  }

  private spawnBurst(x: number, y: number, color: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = 80 + Math.random() * 190;
      const gfx = this.add
        .circle(x, y, 4 + Math.random() * 4, color, 0.95)
        .setDepth(14);
      this.particles.push({
        gfx,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0.42 + Math.random() * 0.25,
        maxLife: 0.65,
      });
    }
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.gfx.x += p.vx * dt;
      p.gfx.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      p.gfx.setAlpha(Math.max(0, p.life / p.maxLife));
      if (p.life <= 0) {
        p.gfx.destroy();
        this.particles.splice(i, 1);
      }
    }
  }

  private spawnFloatingText(x: number, y: number, text: string, color: string): void {
    const txt = this.add
      .text(x, y, text, {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '18px',
        color,
        stroke: '#ffffff',
        strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setDepth(18);
    this.tweens.add({
      targets: txt,
      y: y - 48,
      alpha: 0,
      duration: 1100,
      ease: 'Quad.easeOut',
      onComplete: () => txt.destroy(),
    });
  }

  public setPaused(p: boolean): void {
    this.paused = p;
  }

  public getSnapshot(): GameStateSnapshot {
    return {
      screen: this.phase === 'title' ? 'title' : this.phase === 'summary' ? 'gameover' : 'playing',
      phase: this.phase,
      score: this.score,
      lives: 3,
      memoryBadges: this.memoryBadges,
      activationSpeed: this.activationSpeed,
      platform: this.selectedPlatform,
      completedPlatforms: [...this.completedPlatforms],
      ribosomeDelivered: this.ribosomeDelivered,
      dendriticDelivered: this.dendriticDelivered,
      dummiesCleared: this.dummiesCleared,
      dummiesTotal: this.dummiesTotal,
      virusesNeutralized: this.virusesNeutralized,
      virusesTotal: this.virusesTotal,
      invasionHours: this.invasionHours,
      pathogenDamage: 0,
      player: { x: Math.round(this.playerX), y: Math.round(this.playerY) },
    };
  }
}
