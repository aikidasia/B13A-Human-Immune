import Phaser from 'phaser';
import { playSfx, unlockAndStartBgm } from '../audio';
import {
  ARENA_H,
  ARENA_W,
  BASE_ATP_REGEN,
  DEPLOY_COST,
  DEPOT_POSITIONS,
  DEPOT_RADIUS,
  MAX_ATP,
  MAX_NEUTROPHILS,
  NET_BASE_INFLAMMATION,
  NET_DPS,
  NET_DURATION,
  NET_RADIUS,
  NET_SCORCH_RADIUS,
  NET_SLOW_FACTOR,
  NET_TISSUE_SCORCH_DMG,
  NET_TISSUE_SCORCH_INFLAM,
  NEUTROPHIL_ACID_DMG,
  NEUTROPHIL_ACID_SPEED,
  NEUTROPHIL_FIRE_COOLDOWN,
  NEUTROPHIL_RANGE,
  NEUTROPHIL_SCORCH_DIST,
  NEUTROPHIL_SPEED,
  OVERCLOCK_COOLDOWN,
  OVERCLOCK_COST,
  OVERCLOCK_DURATION,
  OVERCLOCK_INFLAMMATION_PER_SEC,
  PATHOGEN_CONFIGS,
  STARTING_ATP,
  TISSUE_LAYOUT,
  WAVES,
} from '../constants';
import { HudController } from '../hud';
import { loadHighScore, saveHighScore } from '../storage';
import {
  ActiveStageEvent,
  GameStateSnapshot,
  PathogenKind,
  ScreenState,
  StageEventKind,
  TacticalMode,
} from '../types';

interface TissueCell {
  id: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  scorchFlash: number;
  phase: number;
  sprite: Phaser.GameObjects.Image;
}

interface RestingDepot {
  x: number;
  y: number;
  sprite: Phaser.GameObjects.Image;
  label: Phaser.GameObjects.Text;
  occupants: number;
}

interface NeutrophilUnit {
  id: number;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  fireCd: number;
  heat: number; // 0..100
  resting: boolean;
  sprite: Phaser.GameObjects.Image;
}

interface PathogenEntity {
  id: number;
  kind: PathogenKind;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  speed: number;
  radius: number;
  tissueDps: number;
  score: number;
  atpReward: number;
  slowed: boolean;
  hitFlash: number;
  plumeTimer: number;
  sprite: Phaser.GameObjects.Image;
}

interface AcidProjectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  dmg: number;
  life: number;
  fromHotUnit: boolean;
}

interface NetTrap {
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
  sprite: Phaser.GameObjects.Image;
}

interface NecroticPlume {
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
}

interface PulseRing {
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
  color: number;
  size: number;
  life: number;
  maxLife: number;
}

interface FloatingCallout {
  text: Phaser.GameObjects.Text;
  vy: number;
  life: number;
  maxLife: number;
}

interface PendingSpawn {
  kind: PathogenKind;
  remaining: number;
  timer: number;
  interval: number;
}

export class BattleScene extends Phaser.Scene {
  private hud!: HudController;

  // World display layers
  private bgTile!: Phaser.GameObjects.TileSprite;
  private gfxUnder!: Phaser.GameObjects.Graphics;
  private gfxOver!: Phaser.GameObjects.Graphics;
  private gfxVignette!: Phaser.GameObjects.Graphics;

  // Entities
  private tissueCells: TissueCell[] = [];
  private depots: RestingDepot[] = [];
  private neutrophils: NeutrophilUnit[] = [];
  private pathogens: PathogenEntity[] = [];
  private projectiles: AcidProjectile[] = [];
  private nets: NetTrap[] = [];
  private plumes: NecroticPlume[] = [];
  private rings: PulseRing[] = [];
  private particles: ParticleDot[] = [];
  private callouts: FloatingCallout[] = [];
  private pendingSpawns: PendingSpawn[] = [];

  // Run state
  private screen: ScreenState = 'title';
  private mode: TacticalMode = 'deploy';
  private selectedUnitId: number | null = null;
  private nextEntityId = 1;

  private waveIndex = 0; // 0-based into WAVES
  private waveBreakTimer = 0;
  private score = 0;
  private highScore = 0;
  private kills = 0;
  private atp = STARTING_ATP;
  private inflammation = 0;
  private overclockRemaining = 0;
  private overclockCooldown = 0;
  private activeEvent: ActiveStageEvent | null = null;
  private nextEventTimer = 17;
  private eventCycleIndex = 0;
  private warnSfxTimer = 0;
  private simTime = 0;
  private endReason = '';
  private pointerWorld = { x: ARENA_W * 0.5, y: ARENA_H * 0.5 };
  private pointerInside = false;

  // Ambient background specks
  private ambientSpecks: Array<{ x: number; y: number; r: number; vx: number; vy: number; a: number }> = [];

  // Camera layout
  private resizeHandler?: (gameSize: Phaser.Structs.Size) => void;

  constructor() {
    super({ key: 'BattleScene' });
  }

  preload(): void {
    this.load.image('tissue_bg', 'assets/backgrounds/tissue_bg.png');
    this.load.image('neutrophil', 'assets/sprites/neutrophil.png');
    this.load.image('bacterium_standard', 'assets/sprites/bacterium_standard.png');
    this.load.image('bacterium_spore', 'assets/sprites/bacterium_spore.png');
    this.load.image('bacterium_necrotic', 'assets/sprites/bacterium_necrotic.png');
    this.load.image('tissue_cell', 'assets/sprites/tissue_cell.png');
    this.load.image('resting_depot', 'assets/sprites/resting_depot.png');
    this.load.image('net_trap', 'assets/sprites/net_trap.png');
  }

  create(): void {
    this.screen = 'title';
    this.mode = 'deploy';
    this.selectedUnitId = null;
    this.pointerInside = false;
    this.simTime = 0;

    // Seamless full-bleed background tile
    this.bgTile = this.add.tileSprite(ARENA_W / 2, ARENA_H / 2, ARENA_W * 3, ARENA_H * 3, 'tissue_bg');
    this.bgTile.setDepth(0);
    this.bgTile.setAlpha(0.95);

    this.gfxUnder = this.add.graphics().setDepth(5);
    this.gfxOver = this.add.graphics().setDepth(35);
    this.gfxVignette = this.add.graphics().setDepth(45);

    // Ambient microscopic specks
    this.ambientSpecks = [];
    for (let i = 0; i < 36; i++) {
      this.ambientSpecks.push({
        x: Math.random() * ARENA_W,
        y: Math.random() * ARENA_H,
        r: 1.5 + Math.random() * 2.5,
        vx: -8 - Math.random() * 14,
        vy: (Math.random() - 0.5) * 8,
        a: 0.12 + Math.random() * 0.25,
      });
    }

    // Build HUD once
    if (!this.hud) {
      this.hud = new HudController({
        onStart: () => this.startNewRun(),
        onPauseToggle: () => this.togglePause(),
        onRestart: () => this.startNewRun(),
        onModeSelect: (m) => this.setMode(m),
        onOverclock: () => this.triggerOverclock(),
      });
    }

    // Build initial living arena backdrop for title screen
    this.resetArenaEntities();
    this.spawnNeutrophil(545, 360, false);
    this.spawnNeutrophil(775, 290, false);

    // Responsive camera framing
    this.layoutCamera();
    this.resizeHandler = () => this.layoutCamera();
    this.scale.on('resize', this.resizeHandler);
    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
      }
    });

    // Input bindings
    this.bindInputs();

    // Register deterministic window.game handle
    this.registerWindowHandle();

    // Load saved high score and enable Start CTA
    void loadHighScore().then((hs) => {
      this.highScore = hs;
      this.hud.setReady(hs);
      this.syncHud();
    });

    this.syncHud();
  }

  private layoutCamera(): void {
    const cam = this.cameras.main;
    if (!cam) return;
    const vw = this.scale.width;
    const vh = this.scale.height;
    // Leave subtle breathing room for top/bottom HUD without squishing arena
    const zoom = Math.min(vw / ARENA_W, vh / ARENA_H);
    cam.setZoom(Math.max(0.35, zoom));
    cam.centerOn(ARENA_W / 2, ARENA_H / 2);
  }

  private bindInputs(): void {
    this.input.mouse?.disableContextMenu();

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      const wp = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
      this.pointerWorld.x = wp.x;
      this.pointerWorld.y = wp.y;
      this.pointerInside = wp.x >= 20 && wp.x <= ARENA_W - 20 && wp.y >= 20 && wp.y <= ARENA_H - 20;
    });

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.screen !== 'playing') return;
      unlockAndStartBgm();

      const wp = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
      this.pointerWorld.x = wp.x;
      this.pointerWorld.y = wp.y;

      const x = Phaser.Math.Clamp(wp.x, 48, ARENA_W - 48);
      const y = Phaser.Math.Clamp(wp.y, 76, ARENA_H - 76);

      // Right-click on desktop immediately detonates clicked Neutrophil into a DNA NET trap
      if (pointer.rightButtonDown()) {
        const hitUnit = this.findNeutrophilAt(x, y, 42);
        if (hitUnit) {
          this.detonateNeutrophil(hitUnit);
        }
        return;
      }

      const clickedUnit = this.findNeutrophilAt(x, y, 38);

      if (this.mode === 'net') {
        if (clickedUnit) {
          this.detonateNeutrophil(clickedUnit);
          return;
        }
        // If a unit is already selected and player clicks near it, detonate
        if (this.selectedUnitId !== null) {
          const sel = this.neutrophils.find((n) => n.id === this.selectedUnitId);
          if (sel) {
            this.detonateNeutrophil(sel);
            return;
          }
        }
        return;
      }

      if (this.mode === 'move') {
        if (clickedUnit) {
          this.selectedUnitId = clickedUnit.id;
          this.addCallout(clickedUnit.x, clickedUnit.y - 34, 'SELECTED', '#38e8ff');
          this.syncHud();
          return;
        }
        // Move selected unit (or nearest unit if none selected)
        let unit = this.neutrophils.find((n) => n.id === this.selectedUnitId);
        if (!unit && this.neutrophils.length > 0) {
          unit = this.findNearestNeutrophil(x, y);
        }
        if (unit) {
          unit.targetX = x;
          unit.targetY = y;
          this.selectedUnitId = unit.id;
          this.spawnPulseRing(x, y, 36, 0x38e8ff, 2, 0.35);
          playSfx('deploy', { volume: 0.35, rate: 1.2 });
        }
        return;
      }

      // Default DEPLOY mode:
      // Clicking an existing Neutrophil selects it (so player can press Q or click NET TRAP);
      // clicking open space deploys a new Neutrophil!
      if (clickedUnit) {
        this.selectedUnitId = clickedUnit.id;
        this.spawnPulseRing(clickedUnit.x, clickedUnit.y, 44, 0x38e8ff, 2, 0.3);
        this.syncHud();
        return;
      }

      if (this.neutrophils.length >= MAX_NEUTROPHILS) {
        this.addCallout(x, y, 'MAX UNITS (8)', '#ff9f2e');
        return;
      }
      if (this.atp < DEPLOY_COST) {
        this.addCallout(x, y, 'NEED 35 ATP', '#ff9f2e');
        return;
      }

      this.atp -= DEPLOY_COST;
      const spawned = this.spawnNeutrophil(x, y, true);
      this.selectedUnitId = spawned.id;
      this.syncHud();
    });

    // Keyboard shortcuts
    this.input.keyboard?.on('keydown', (ev: KeyboardEvent) => {
      if (this.screen === 'title' && (ev.code === 'Enter' || ev.code === 'Space')) {
        unlockAndStartBgm();
        this.startNewRun();
        return;
      }
      if (ev.code === 'KeyP' || ev.code === 'Escape') {
        if (this.screen === 'playing' || this.screen === 'paused') {
          this.togglePause();
        }
        return;
      }
      if (this.screen !== 'playing') return;

      if (ev.code === 'Digit1') {
        this.setMode('deploy');
      } else if (ev.code === 'Digit2') {
        this.setMode('net');
      } else if (ev.code === 'Digit3') {
        this.setMode('move');
      } else if (ev.code === 'KeyQ' || ev.code === 'Space') {
        ev.preventDefault();
        this.detonateSelected();
      } else if (ev.code === 'KeyE' || ev.code === 'Digit4') {
        this.triggerOverclock();
      }
    });
  }

  public setMode(mode: TacticalMode): void {
    if (mode === 'net' && this.selectedUnitId !== null && this.mode === 'net') {
      // Pressing NET TRAP again while in NET mode detonates selected unit immediately
      this.detonateSelected();
      return;
    }
    this.mode = mode;
    this.syncHud();
  }

  public detonateSelected(): boolean {
    if (this.screen !== 'playing' || this.neutrophils.length === 0) return false;
    let unit = this.neutrophils.find((n) => n.id === this.selectedUnitId);
    if (!unit) {
      // Pick the neutrophil closest to the highest concentration of bacteria
      unit = this.pickBestNetCandidate();
    }
    if (!unit) return false;
    this.detonateNeutrophil(unit);
    return true;
  }

  public triggerOverclock(): boolean {
    if (this.screen !== 'playing') return false;
    if (this.overclockRemaining > 0 || this.overclockCooldown > 0) return false;
    if (this.atp < OVERCLOCK_COST || this.neutrophils.length === 0) return false;

    this.atp -= OVERCLOCK_COST;
    this.overclockRemaining = OVERCLOCK_DURATION;
    this.overclockCooldown = OVERCLOCK_COOLDOWN;
    playSfx('overclock', { volume: 0.75 });
    for (const n of this.neutrophils) {
      this.spawnPulseRing(n.x, n.y, 70, 0xff9f2e, 3, 0.5);
    }
    this.addCallout(ARENA_W / 2, 140, 'OVERCLOCK SURGE! 2x FIRE RATE', '#ff9f2e');
    this.syncHud();
    return true;
  }

  public togglePause(): void {
    if (this.screen === 'playing') {
      this.screen = 'paused';
      this.syncHud();
    } else if (this.screen === 'paused') {
      this.screen = 'playing';
      this.syncHud();
    }
  }

  public startNewRun(): void {
    this.resetArenaEntities();
    this.screen = 'playing';
    this.mode = 'deploy';
    this.selectedUnitId = null;
    this.waveIndex = 0;
    this.waveBreakTimer = 0;
    this.score = 0;
    this.kills = 0;
    this.atp = STARTING_ATP;
    this.inflammation = 0;
    this.overclockRemaining = 0;
    this.overclockCooldown = 0;
    this.activeEvent = null;
    this.nextEventTimer = 15;
    this.eventCycleIndex = 0;
    this.warnSfxTimer = 0;
    this.endReason = '';

    // Starting squad: 2 Neutrophil shock-troops guarding the front tissue bed
    const u1 = this.spawnNeutrophil(670, 285, false);
    this.spawnNeutrophil(670, 435, false);
    this.selectedUnitId = u1.id;

    this.beginWave(0);
    this.syncHud();
  }

  private resetArenaEntities(): void {
    for (const t of this.tissueCells) t.sprite.destroy();
    for (const d of this.depots) {
      d.sprite.destroy();
      d.label.destroy();
    }
    for (const n of this.neutrophils) n.sprite.destroy();
    for (const p of this.pathogens) p.sprite.destroy();
    for (const net of this.nets) net.sprite.destroy();
    for (const c of this.callouts) c.text.destroy();

    this.tissueCells = [];
    this.depots = [];
    this.neutrophils = [];
    this.pathogens = [];
    this.projectiles = [];
    this.nets = [];
    this.plumes = [];
    this.rings = [];
    this.particles = [];
    this.callouts = [];
    this.pendingSpawns = [];
    this.nextEntityId = 1;

    // Create 2 Resting Depots
    for (const pos of DEPOT_POSITIONS) {
      const sprite = this.add.image(pos.x, pos.y, 'resting_depot');
      sprite.setScale(0.46).setDepth(8).setAlpha(0.92);
      const label = this.add.text(pos.x, pos.y + 68, 'REST DEPOT', {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#5eead4',
        stroke: '#040a14',
        strokeThickness: 3,
      });
      label.setOrigin(0.5, 0.5).setDepth(9).setAlpha(0.85);
      this.depots.push({ x: pos.x, y: pos.y, sprite, label, occupants: 0 });
    }

    // Create 12 Healthy Tissue Cells
    TISSUE_LAYOUT.forEach((pos, idx) => {
      const sprite = this.add.image(pos.x, pos.y, 'tissue_cell');
      sprite.setScale(0.35).setDepth(10);
      this.tissueCells.push({
        id: idx + 1,
        x: pos.x,
        y: pos.y,
        hp: 100,
        maxHp: 100,
        alive: true,
        scorchFlash: 0,
        phase: idx * 0.65,
        sprite,
      });
    });
  }

  private beginWave(idx: number): void {
    this.waveIndex = idx;
    const def = WAVES[idx];
    this.pendingSpawns = def.spawns.map((s) => ({
      kind: s.kind,
      remaining: s.count,
      timer: s.delay,
      interval: s.interval,
    }));
    playSfx('event', { volume: 0.55, rate: 0.95 });
    this.addCallout(ARENA_W / 2, 125, `WAVE ${def.wave}: ${def.title.toUpperCase()}`, '#38e8ff');
  }

  private spawnNeutrophil(x: number, y: number, playAudio: boolean): NeutrophilUnit {
    const sprite = this.add.image(x, y, 'neutrophil');
    sprite.setScale(0.24).setDepth(22);
    const unit: NeutrophilUnit = {
      id: this.nextEntityId++,
      x,
      y,
      targetX: x,
      targetY: y,
      fireCd: 0.2,
      heat: 0,
      resting: false,
      sprite,
    };
    this.neutrophils.push(unit);
    this.spawnPulseRing(x, y, 52, 0x38e8ff, 2.5, 0.4);
    if (playAudio) {
      playSfx('deploy', { volume: 0.6 });
    }
    return unit;
  }

  private detonateNeutrophil(unit: NeutrophilUnit): void {
    const idx = this.neutrophils.indexOf(unit);
    if (idx === -1) return;

    const { x, y } = unit;
    unit.sprite.destroy();
    this.neutrophils.splice(idx, 1);
    if (this.selectedUnitId === unit.id) {
      this.selectedUnitId = this.neutrophils[0]?.id ?? null;
    }

    // Spawn glowing neon-gold DNA NET trap
    const sprite = this.add.image(x, y, 'net_trap');
    sprite.setScale(0.05).setDepth(14).setAlpha(0.95);
    this.tweens.add({
      targets: sprite,
      scale: (NET_RADIUS * 2.18) / 512,
      duration: 240,
      ease: 'Back.easeOut',
    });

    this.nets.push({
      x,
      y,
      radius: NET_RADIUS,
      life: NET_DURATION,
      maxLife: NET_DURATION,
      sprite,
    });

    playSfx('net', { volume: 0.85 });
    this.cameras.main.shake(150, 0.0045);
    this.spawnPulseRing(x, y, NET_RADIUS * 1.15, 0xffd447, 4, 0.55);
    this.spawnBurstParticles(x, y, 0xffd447, 22, 160);
    this.addCallout(x, y - 38, 'DNA NET TRAP!', '#ffd447');

    // Collateral Inflammation & Tissue Scorch check
    let inflamGain = NET_BASE_INFLAMMATION;
    let scorchedCount = 0;

    for (const cell of this.tissueCells) {
      if (!cell.alive) continue;
      const dist = Phaser.Math.Distance.Between(x, y, cell.x, cell.y);
      if (dist <= NET_SCORCH_RADIUS) {
        scorchedCount++;
        cell.hp = Math.max(0, cell.hp - NET_TISSUE_SCORCH_DMG);
        cell.scorchFlash = 1.0;
        inflamGain += NET_TISSUE_SCORCH_INFLAM;
        this.spawnPulseRing(cell.x, cell.y, 74, 0xff3b5c, 3.5, 0.75);
        this.spawnBurstParticles(cell.x, cell.y, 0xff3b5c, 8, 90);
        if (cell.hp <= 0) {
          this.killTissueCell(cell);
        }
      }
    }

    this.addInflammation(inflamGain);
    if (scorchedCount > 0) {
      this.addCallout(
        x,
        y + 32,
        `SCORCHED ${scorchedCount} TISSUE! +${Math.round(inflamGain)}% INFLAM`,
        '#ff4d6d'
      );
      this.spawnPulseRing(x, y, NET_SCORCH_RADIUS, 0xff3b5c, 3, 0.8);
    }

    // Immediate shockwave damage to pathogens inside NET radius
    for (let i = this.pathogens.length - 1; i >= 0; i--) {
      const p = this.pathogens[i];
      if (Phaser.Math.Distance.Between(x, y, p.x, p.y) <= NET_RADIUS) {
        this.damagePathogen(p, 24, true);
      }
    }

    this.syncHud();
  }

  private spawnPathogen(kind: PathogenKind, customX?: number, customY?: number): void {
    const cfg = PATHOGEN_CONFIGS[kind];
    let x = customX;
    let y = customY;
    if (x === undefined || y === undefined) {
      // Spawn from right capillary edge or top/bottom right flanks
      const roll = Math.random();
      if (roll < 0.68) {
        x = ARENA_W + 26;
        y = 110 + Math.random() * (ARENA_H - 220);
      } else if (roll < 0.84) {
        x = ARENA_W * 0.62 + Math.random() * (ARENA_W * 0.34);
        y = -24;
      } else {
        x = ARENA_W * 0.62 + Math.random() * (ARENA_W * 0.34);
        y = ARENA_H + 24;
      }
    }

    const sprite = this.add.image(x, y, cfg.texture);
    sprite.setScale(cfg.scale).setDepth(18);
    this.pathogens.push({
      id: this.nextEntityId++,
      kind,
      x,
      y,
      hp: cfg.hp,
      maxHp: cfg.hp,
      speed: cfg.speed,
      radius: cfg.radius,
      tissueDps: cfg.tissueDps,
      score: cfg.score,
      atpReward: cfg.atpReward,
      slowed: false,
      hitFlash: 0,
      plumeTimer: 2.8,
      sprite,
    });
  }

  private damagePathogen(p: PathogenEntity, dmg: number, insideNet: boolean): void {
    p.hp -= dmg;
    p.hitFlash = 0.11;
    if (p.hp <= 0) {
      this.killPathogen(p, insideNet);
    }
  }

  private killPathogen(p: PathogenEntity, insideNet: boolean): void {
    const idx = this.pathogens.indexOf(p);
    if (idx === -1) return;

    const { x, y, kind, score, atpReward } = p;
    p.sprite.destroy();
    this.pathogens.splice(idx, 1);

    this.kills++;
    this.score += score;
    this.atp = Math.min(MAX_ATP, this.atp + atpReward);

    if (kind === 'spore') {
      playSfx('spore', { volume: 0.65 });
      this.spawnBurstParticles(x, y, 0xff9f2e, 14, 130);
      // Spore-bursting pathogen releases mini-spores on death (NET suppresses half!)
      const sporeCount = insideNet ? 1 : 3;
      for (let i = 0; i < sporeCount; i++) {
        const ang = (Math.PI * 2 * i) / sporeCount + Math.random() * 0.5;
        this.spawnPathogen('mini_spore', x + Math.cos(ang) * 18, y + Math.sin(ang) * 18);
      }
      if (insideNet) {
        this.addCallout(x, y - 22, 'SPORES SUPPRESSED', '#ffd447');
      }
    } else if (kind === 'necrotic') {
      playSfx('pop', { volume: 0.6, rate: 0.72 });
      this.spawnBurstParticles(x, y, 0x76ff03, 16, 120);
      // Releases a toxic necrotic plume unless neutralized inside a NET
      if (!insideNet) {
        this.spawnNecroticPlume(x, y, 68, 7.0);
        this.addCallout(x, y - 22, 'TOXIC PLUME!', '#84ff4a');
      } else {
        this.addCallout(x, y - 22, 'PLUME CONTAINED', '#ffd447');
      }
    } else {
      playSfx('pop', { volume: 0.48, jitter: 0.15 });
      this.spawnBurstParticles(x, y, 0xff476f, 8, 95);
    }
  }

  private spawnNecroticPlume(x: number, y: number, radius: number, duration: number): void {
    this.plumes.push({
      x,
      y,
      radius,
      life: duration,
      maxLife: duration,
    });
    this.spawnPulseRing(x, y, radius, 0x84ff4a, 2.5, 0.5);
  }

  private killTissueCell(cell: TissueCell): void {
    if (!cell.alive) return;
    cell.alive = false;
    cell.hp = 0;
    cell.sprite.setTint(0x283546).setAlpha(0.38);
    this.spawnPulseRing(cell.x, cell.y, 70, 0xff3b5c, 3.5, 0.7);
    this.spawnBurstParticles(cell.x, cell.y, 0xff3b5c, 14, 110);
    this.addCallout(cell.x, cell.y - 26, 'CELL LOST!', '#ff3b5c');
    playSfx('warn', { volume: 0.6 });
  }

  private addInflammation(amount: number): void {
    this.inflammation = Phaser.Math.Clamp(this.inflammation + amount, 0, 100);
  }

  private triggerStageEvent(): void {
    const order: StageEventKind[] = ['capillary_burst', 'oxygen_drop', 'nutrient_flush'];
    const kind = order[this.eventCycleIndex % order.length];
    this.eventCycleIndex++;

    playSfx('event', { volume: 0.72 });

    if (kind === 'capillary_burst') {
      this.activeEvent = {
        kind,
        label: 'CAPILLARY BURST',
        description: '+1 Free Neutrophil & +25 ATP Flush',
        remaining: 7.0,
        duration: 7.0,
      };
      this.atp = Math.min(MAX_ATP, this.atp + 25);
      this.addInflammation(-5);
      if (this.neutrophils.length < MAX_NEUTROPHILS) {
        this.spawnNeutrophil(165, 360 + (Math.random() - 0.5) * 80, true);
      }
      this.addCallout(ARENA_W / 2, 145, 'CAPILLARY BURST! REINFORCEMENT DEPLOYED', '#5eead4');
    } else if (kind === 'oxygen_drop') {
      this.activeEvent = {
        kind,
        label: 'OXYGEN DROP',
        description: 'Hypoxia: -45% ATP & Cooling Rate',
        remaining: 10.0,
        duration: 10.0,
      };
      this.addCallout(ARENA_W / 2, 145, 'OXYGEN DROP! RECOVERY SLOWED', '#a5b4fc');
    } else {
      this.activeEvent = {
        kind,
        label: 'NUTRIENT FLUSH',
        description: 'Bacteria +35% Speed — Use NET Traps!',
        remaining: 10.0,
        duration: 10.0,
      };
      this.addCallout(ARENA_W / 2, 145, 'NUTRIENT FLUSH! BACTERIA SURGING', '#ff6b85');
    }
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    if (this.screen === 'playing') {
      this.stepSimulation(dt);
    } else if (this.screen === 'title') {
      this.stepAmbientTitle(dt);
    }
    this.renderProceduralLayers();
  }

  private stepAmbientTitle(dt: number): void {
    this.simTime += dt;
    this.bgTile.tilePositionX += dt * 8;
    for (const cell of this.tissueCells) {
      const pulse = 1 + Math.sin(this.simTime * 2.1 + cell.phase) * 0.025;
      cell.sprite.setScale(0.35 * pulse);
    }
    for (const d of this.depots) {
      d.sprite.rotation += dt * 0.25;
    }
    for (const n of this.neutrophils) {
      n.sprite.rotation = Math.sin(this.simTime * 1.2 + n.id) * 0.2;
    }
    this.updateAmbientSpecks(dt);
  }

  public stepSimulation(dt: number): void {
    if (this.screen !== 'playing') return;

    this.simTime += dt;
    this.bgTile.tilePositionX += dt * 11;
    this.updateAmbientSpecks(dt);

    // 1. Timers: Overclock & Stage Events
    if (this.overclockRemaining > 0) {
      this.overclockRemaining = Math.max(0, this.overclockRemaining - dt);
      this.addInflammation(OVERCLOCK_INFLAMMATION_PER_SEC * dt);
    }
    if (this.overclockCooldown > 0) {
      this.overclockCooldown = Math.max(0, this.overclockCooldown - dt);
    }

    if (this.activeEvent) {
      this.activeEvent.remaining -= dt;
      if (this.activeEvent.remaining <= 0) {
        this.activeEvent = null;
      }
    } else if (this.waveIndex >= 1) {
      this.nextEventTimer -= dt;
      if (this.nextEventTimer <= 0) {
        this.triggerStageEvent();
        this.nextEventTimer = 19 + Math.random() * 5;
      }
    }

    const oxygenMult = this.activeEvent?.kind === 'oxygen_drop' ? 0.55 : 1.0;
    const nutrientSpeedMult = this.activeEvent?.kind === 'nutrient_flush' ? 1.35 : 1.0;
    const nutrientSpawnMult = this.activeEvent?.kind === 'nutrient_flush' ? 1.28 : 1.0;

    // 2. ATP passive regeneration
    this.atp = Math.min(MAX_ATP, this.atp + BASE_ATP_REGEN * oxygenMult * dt);

    // 3. Wave spawning
    if (this.waveBreakTimer > 0) {
      this.waveBreakTimer -= dt;
      if (this.waveBreakTimer <= 0) {
        this.beginWave(this.waveIndex + 1);
      }
    } else {
      let anyPending = false;
      for (const group of this.pendingSpawns) {
        if (group.remaining <= 0) continue;
        anyPending = true;
        group.timer -= dt * nutrientSpawnMult;
        if (group.timer <= 0) {
          this.spawnPathogen(group.kind);
          group.remaining--;
          group.timer = group.interval;
        }
      }

      if (!anyPending && this.pathogens.length === 0) {
        if (this.waveIndex >= WAVES.length - 1) {
          this.finishRun('victory', 'All 6 bacterial waves neutralized while preserving host tissue integrity.');
          return;
        } else {
          this.score += 150 * (this.waveIndex + 1);
          this.atp = Math.min(MAX_ATP, this.atp + 30);
          this.addInflammation(-10);
          this.waveBreakTimer = 3.8;
          this.addCallout(ARENA_W / 2, 130, `WAVE ${this.waveIndex + 1} CLEARED! +30 ATP`, '#2dd4bf');
          playSfx('event', { volume: 0.6, rate: 1.22 });
        }
      }
    }

    // 4. Resting Depots & Neutrophils
    for (const d of this.depots) {
      d.sprite.rotation += dt * 0.35;
      d.occupants = 0;
    }

    let restingCount = 0;
    const fireRateMult = this.overclockRemaining > 0 ? 2.0 : 1.0;
    const moveSpeedMult = this.overclockRemaining > 0 ? 1.45 : 1.0;

    for (const unit of this.neutrophils) {
      // Movement toward target
      const dx = unit.targetX - unit.x;
      const dy = unit.targetY - unit.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 4) {
        const step = Math.min(dist, NEUTROPHIL_SPEED * moveSpeedMult * dt);
        unit.x += (dx / dist) * step;
        unit.y += (dy / dist) * step;
      }

      // Check if inside a Resting Depot
      unit.resting = false;
      for (const d of this.depots) {
        if (Phaser.Math.Distance.Between(unit.x, unit.y, d.x, d.y) <= DEPOT_RADIUS) {
          unit.resting = true;
          d.occupants++;
          restingCount++;
          break;
        }
      }

      if (unit.resting) {
        unit.heat = Math.max(0, unit.heat - 42 * oxygenMult * dt);
      } else {
        unit.heat = Math.max(0, unit.heat - 11 * oxygenMult * dt);
      }

      // Auto-target nearest pathogen in range
      unit.fireCd -= dt * fireRateMult;
      const target = this.findNearestPathogen(unit.x, unit.y, NEUTROPHIL_RANGE);
      if (target) {
        const desiredAngle = Math.atan2(target.y - unit.y, target.x - unit.x);
        unit.sprite.rotation = Phaser.Math.Angle.RotateTo(unit.sprite.rotation, desiredAngle, dt * 8);

        if (unit.fireCd <= 0) {
          unit.fireCd = NEUTROPHIL_FIRE_COOLDOWN;
          this.fireAcidBlast(unit, target);
        }
      }

      unit.sprite.setPosition(unit.x, unit.y);
      if (unit.heat > 65) {
        unit.sprite.setTint(0xffb4a2);
      } else if (this.overclockRemaining > 0) {
        unit.sprite.setTint(0xffe08a);
      } else {
        unit.sprite.clearTint();
      }
    }

    // 5. Collateral Inflammation natural decay + depot venting + critical stress
    const inflamDecay = (1.15 + restingCount * 2.6) * oxygenMult;
    this.addInflammation(-inflamDecay * dt);

    if (this.inflammation >= 65) {
      this.warnSfxTimer -= dt;
      if (this.warnSfxTimer <= 0) {
        playSfx('warn', { volume: 0.45 });
        this.warnSfxTimer = 2.6;
      }
      // High inflammation causes mild tissue stress
      const stressDps = ((this.inflammation - 65) / 35) * 2.2;
      for (const cell of this.tissueCells) {
        if (!cell.alive) continue;
        cell.hp = Math.max(0, cell.hp - stressDps * dt);
        if (cell.hp <= 0) this.killTissueCell(cell);
      }
    }

    // 6. Acid Projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const proj = this.projectiles[i];
      proj.x += proj.vx * dt;
      proj.y += proj.vy * dt;
      proj.life -= dt;

      let hit = false;
      for (let j = this.pathogens.length - 1; j >= 0; j--) {
        const p = this.pathogens[j];
        if (Phaser.Math.Distance.Between(proj.x, proj.y, p.x, p.y) <= p.radius + 8) {
          const inNet = this.isPointInNet(p.x, p.y);
          this.damagePathogen(p, proj.dmg, inNet);
          this.spawnBurstParticles(proj.x, proj.y, 0x38e8ff, 4, 70);
          hit = true;
          break;
        }
      }

      if (hit || proj.life <= 0) {
        this.projectiles.splice(i, 1);
      }
    }

    // 7. DNA NET Traps
    for (let i = this.nets.length - 1; i >= 0; i--) {
      const net = this.nets[i];
      net.life -= dt;
      net.sprite.rotation += dt * 0.14;
      const fade = net.life < 2.0 ? net.life / 2.0 : 1.0;
      net.sprite.setAlpha(0.88 * fade);
      if (net.life <= 0) {
        net.sprite.destroy();
        this.nets.splice(i, 1);
      }
    }

    // 8. Toxic Necrotic Plumes
    for (let i = this.plumes.length - 1; i >= 0; i--) {
      const pl = this.plumes[i];
      pl.life -= dt;
      for (const cell of this.tissueCells) {
        if (!cell.alive) continue;
        if (Phaser.Math.Distance.Between(pl.x, pl.y, cell.x, cell.y) <= pl.radius + 32) {
          cell.hp = Math.max(0, cell.hp - 7.5 * dt);
          cell.scorchFlash = Math.max(cell.scorchFlash, 0.35);
          if (cell.hp <= 0) this.killTissueCell(cell);
        }
      }
      if (pl.life <= 0) {
        this.plumes.splice(i, 1);
      }
    }

    // 9. Pathogens AI, NET Entanglement & Tissue Attack
    for (let i = this.pathogens.length - 1; i >= 0; i--) {
      const p = this.pathogens[i];
      p.slowed = false;

      // Check NET trap entanglement
      let inNet = false;
      for (const net of this.nets) {
        if (Phaser.Math.Distance.Between(p.x, p.y, net.x, net.y) <= net.radius) {
          p.slowed = true;
          inNet = true;
          break;
        }
      }

      if (inNet) {
        p.hp -= NET_DPS * dt;
        if (p.hp <= 0) {
          this.killPathogen(p, true);
          continue;
        }
      }

      // Necrotic pathogen drops occasional minor toxic plume while marching
      if (p.kind === 'necrotic' && !inNet) {
        p.plumeTimer -= dt;
        if (p.plumeTimer <= 0) {
          p.plumeTimer = 4.6;
          this.spawnNecroticPlume(p.x, p.y, 44, 4.0);
        }
      }

      // Seek nearest living tissue cell
      const targetCell = this.findNearestLivingTissue(p.x, p.y);
      if (targetCell) {
        const dx = targetCell.x - p.x;
        const dy = targetCell.y - p.y;
        const dist = Math.hypot(dx, dy);
        const speed = p.speed * nutrientSpeedMult * (p.slowed ? NET_SLOW_FACTOR : 1.0);

        if (dist > p.radius + 34) {
          p.x += (dx / dist) * speed * dt;
          p.y += (dy / dist) * speed * dt;
        } else {
          // Attacking tissue cell
          targetCell.hp = Math.max(0, targetCell.hp - p.tissueDps * dt);
          targetCell.scorchFlash = Math.max(targetCell.scorchFlash, 0.45);
          if (targetCell.hp <= 0) {
            this.killTissueCell(targetCell);
          }
        }

        // Orient sprite: standard bacillus faces LEFT in texture (flagella on right), so add Math.PI
        const moveAng = Math.atan2(dy, dx);
        if (p.kind === 'standard') {
          p.sprite.rotation = moveAng + Math.PI;
        } else {
          p.sprite.rotation += dt * (p.slowed ? 0.4 : 1.8);
        }
      }

      p.sprite.setPosition(p.x, p.y);
      if (p.hitFlash > 0) {
        p.hitFlash -= dt;
        p.sprite.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
      } else if (p.slowed) {
        p.sprite.setTint(0xffe066).setTintMode(Phaser.TintModes.MULTIPLY);
      } else {
        p.sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
      }
    }

    // 10. Tissue Cell animation & visuals
    for (const cell of this.tissueCells) {
      if (!cell.alive) continue;
      const pulse = 1 + Math.sin(this.simTime * 2.2 + cell.phase) * 0.024;
      cell.sprite.setScale(0.35 * pulse);
      if (cell.scorchFlash > 0) {
        cell.scorchFlash = Math.max(0, cell.scorchFlash - dt * 1.8);
        cell.sprite.setTint(0xff6b7a);
      } else if (cell.hp < 50) {
        cell.sprite.setTint(0xffaa88);
      } else {
        cell.sprite.clearTint();
      }
    }

    // 11. VFX Rings, Particles, Callouts
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life -= dt;
      const progress = 1 - r.life / r.maxLife;
      r.radius = Phaser.Math.Linear(12, r.maxRadius, progress);
      r.alpha = Math.max(0, (1 - progress) * 0.9);
      if (r.life <= 0) this.rings.splice(i, 1);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.94;
      pt.vy *= 0.94;
      pt.life -= dt;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }

    for (let i = this.callouts.length - 1; i >= 0; i--) {
      const c = this.callouts[i];
      c.life -= dt;
      c.text.y += c.vy * dt;
      c.text.setAlpha(Math.min(1, c.life / (c.maxLife * 0.4)));
      if (c.life <= 0) {
        c.text.destroy();
        this.callouts.splice(i, 1);
      }
    }

    // 12. Win/Loss evaluation
    const livingCells = this.tissueCells.filter((c) => c.alive).length;
    if (this.inflammation >= 100) {
      this.finishRun('gameover', 'Collateral Inflammation hit 100% — Cytokine Storm destroyed the host organ.');
      return;
    }
    if (livingCells <= 2 || this.getHostHealthPct() <= 0) {
      this.finishRun('gameover', 'Too many host tissue cells were lost to bacterial necrosis.');
      return;
    }

    this.syncHud();
  }

  private fireAcidBlast(unit: NeutrophilUnit, target: PathogenEntity): void {
    const ang = Math.atan2(target.y - unit.y, target.x - unit.x);
    const muzzleX = unit.x + Math.cos(ang) * 24;
    const muzzleY = unit.y + Math.sin(ang) * 24;

    // Check if firing close to healthy tissue builds heat & minor collateral scorch
    let nearTissue: TissueCell | null = null;
    for (const cell of this.tissueCells) {
      if (!cell.alive) continue;
      if (Phaser.Math.Distance.Between(unit.x, unit.y, cell.x, cell.y) <= NEUTROPHIL_SCORCH_DIST) {
        nearTissue = cell;
        break;
      }
    }

    if (nearTissue && !unit.resting) {
      unit.heat = Math.min(100, unit.heat + 10);
      if (unit.heat >= 55) {
        this.addInflammation(0.75);
        nearTissue.scorchFlash = Math.max(nearTissue.scorchFlash, 0.35);
      }
    }

    this.projectiles.push({
      x: muzzleX,
      y: muzzleY,
      vx: Math.cos(ang) * NEUTROPHIL_ACID_SPEED,
      vy: Math.sin(ang) * NEUTROPHIL_ACID_SPEED,
      dmg: NEUTROPHIL_ACID_DMG,
      life: 0.72,
      fromHotUnit: unit.heat >= 55,
    });

    playSfx('acid', { volume: 0.32, jitter: 0.14, minGapMs: 65 });
  }

  private finishRun(outcome: 'victory' | 'gameover', reason: string): void {
    this.screen = outcome;
    this.endReason = reason;
    if (outcome === 'victory') {
      const healthBonus = Math.round(this.getHostHealthPct() * 8);
      this.score += healthBonus;
      playSfx('victory', { volume: 0.85 });
    } else {
      playSfx('gameover', { volume: 0.85 });
    }

    void saveHighScore(this.score).then((hs) => {
      this.highScore = hs;
      this.syncHud();
    });
    this.syncHud();
  }

  private renderProceduralLayers(): void {
    this.gfxUnder.clear();
    this.gfxOver.clear();
    this.gfxVignette.clear();

    // Ambient specks
    for (const s of this.ambientSpecks) {
      this.gfxUnder.fillStyle(0x5eead4, s.a);
      this.gfxUnder.fillCircle(s.x, s.y, s.r);
    }

    // Subtle tissue bed perimeter halo
    this.gfxUnder.lineStyle(1.5, 0x2dd4bf, 0.14);
    this.gfxUnder.strokeRoundedRect(225, 130, 665, 460, 48);

    // Subtle crimson bacterial entry indicators on right edge
    const entryPulse = 0.25 + Math.sin(this.simTime * 3.5) * 0.14;
    for (const ey of [190, 360, 530]) {
      this.gfxUnder.fillStyle(0xff3b5c, entryPulse);
      this.gfxUnder.fillTriangle(ARENA_W - 22, ey - 10, ARENA_W - 22, ey + 10, ARENA_W - 38, ey);
    }

    // Resting Depot cooling aura
    for (const d of this.depots) {
      const pulse = d.occupants > 0 ? 0.35 + Math.sin(this.simTime * 6) * 0.12 : 0.14;
      this.gfxUnder.lineStyle(2, 0x2dd4bf, pulse);
      this.gfxUnder.strokeCircle(d.x, d.y, DEPOT_RADIUS);
      if (d.occupants > 0) {
        this.gfxUnder.fillStyle(0x2dd4bf, 0.09);
        this.gfxUnder.fillCircle(d.x, d.y, DEPOT_RADIUS);
      }
    }

    // Toxic Necrotic Plumes
    for (const pl of this.plumes) {
      const alpha = Math.min(1, pl.life / 1.5) * 0.32;
      const wob = 1 + Math.sin(this.simTime * 5 + pl.x) * 0.06;
      this.gfxUnder.fillStyle(0x65ff2e, alpha);
      this.gfxUnder.fillCircle(pl.x, pl.y, pl.radius * wob);
      this.gfxUnder.lineStyle(2, 0x9eff57, alpha * 1.6);
      this.gfxUnder.strokeCircle(pl.x, pl.y, pl.radius * wob);
    }

    // NET Trap glowing perimeter + golden tether strands to ensnared pathogens
    for (const net of this.nets) {
      const fade = net.life < 2 ? net.life / 2 : 1;
      const pulse = 0.45 + Math.sin(this.simTime * 7) * 0.15;
      this.gfxOver.lineStyle(2.5, 0xffd447, pulse * fade);
      this.gfxOver.strokeCircle(net.x, net.y, net.radius);

      for (const p of this.pathogens) {
        if (Phaser.Math.Distance.Between(net.x, net.y, p.x, p.y) <= net.radius) {
          this.gfxOver.lineStyle(1.8, 0xffd447, 0.72 * fade);
          this.gfxOver.lineBetween(net.x, net.y, p.x, p.y);
        }
      }
    }

    // Tissue cell health arcs (only when damaged)
    for (const cell of this.tissueCells) {
      if (!cell.alive || cell.hp >= 99) continue;
      const pct = cell.hp / cell.maxHp;
      const col = pct > 0.5 ? 0x38e8ff : pct > 0.25 ? 0xffb703 : 0xff3b5c;
      this.gfxOver.lineStyle(3.5, 0x071426, 0.8);
      this.gfxOver.strokeCircle(cell.x, cell.y, 44);
      this.gfxOver.lineStyle(3.5, col, 0.95);
      this.gfxOver.beginPath();
      this.gfxOver.arc(cell.x, cell.y, 44, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
      this.gfxOver.strokePath();
    }

    // Neutrophil range / selection / heat / NET preview rings
    for (const unit of this.neutrophils) {
      const isSelected = unit.id === this.selectedUnitId;
      if (isSelected && this.screen === 'playing') {
        this.gfxOver.lineStyle(1.5, 0x38e8ff, 0.35);
        this.gfxOver.strokeCircle(unit.x, unit.y, NEUTROPHIL_RANGE);
        this.gfxOver.lineStyle(2.5, 0x38e8ff, 0.9);
        this.gfxOver.strokeCircle(unit.x, unit.y, 34);
      }

      // Overclock ring
      if (this.overclockRemaining > 0) {
        this.gfxOver.lineStyle(2.5, 0xff9f2e, 0.75 + Math.sin(this.simTime * 12) * 0.2);
        this.gfxOver.strokeCircle(unit.x, unit.y, 38);
      }

      // Heat indicator arc if hot
      if (unit.heat > 15) {
        const hpct = unit.heat / 100;
        this.gfxOver.lineStyle(3, 0xff3b5c, 0.85);
        this.gfxOver.beginPath();
        this.gfxOver.arc(unit.x, unit.y, 30, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * hpct);
        this.gfxOver.strokePath();
      }
    }

    // NET mode tactical blast preview (shows gold trap radius + red tissue scorch warnings!)
    if (this.screen === 'playing' && this.mode === 'net') {
      const previewUnit =
        this.findNeutrophilAt(this.pointerWorld.x, this.pointerWorld.y, 46) ||
        this.neutrophils.find((n) => n.id === this.selectedUnitId);
      if (previewUnit) {
        this.gfxOver.fillStyle(0xffd447, 0.08);
        this.gfxOver.fillCircle(previewUnit.x, previewUnit.y, NET_RADIUS);
        this.gfxOver.lineStyle(2, 0xffd447, 0.85);
        this.gfxOver.strokeCircle(previewUnit.x, previewUnit.y, NET_RADIUS);

        // Highlight tissue cells inside scorch radius in pulsing red
        this.gfxOver.lineStyle(1.5, 0xff3b5c, 0.5);
        this.gfxOver.strokeCircle(previewUnit.x, previewUnit.y, NET_SCORCH_RADIUS);
        for (const cell of this.tissueCells) {
          if (!cell.alive) continue;
          if (Phaser.Math.Distance.Between(previewUnit.x, previewUnit.y, cell.x, cell.y) <= NET_SCORCH_RADIUS) {
            this.gfxOver.lineStyle(3.5, 0xff3b5c, 0.9);
            this.gfxOver.strokeCircle(cell.x, cell.y, 46);
          }
        }
      }
    }

    // Deploy mode subtle placement reticle
    if (this.screen === 'playing' && this.mode === 'deploy' && this.pointerInside) {
      const canDeploy = this.atp >= DEPLOY_COST && this.neutrophils.length < MAX_NEUTROPHILS;
      const col = canDeploy ? 0x38e8ff : 0xff6b85;
      this.gfxOver.lineStyle(1.8, col, 0.45);
      this.gfxOver.strokeCircle(this.pointerWorld.x, this.pointerWorld.y, 26);
    }

    // Acid projectiles (crisp glowing bio-bolts)
    for (const proj of this.projectiles) {
      const col = proj.fromHotUnit ? 0xffaa44 : 0x4dffdf;
      this.gfxOver.fillStyle(col, 0.95);
      this.gfxOver.fillCircle(proj.x, proj.y, 5.5);
      this.gfxOver.fillStyle(0xffffff, 0.9);
      this.gfxOver.fillCircle(proj.x, proj.y, 2.4);
    }

    // Expanding pulse rings (inflammation rings, NET shockwaves, deploy pings)
    for (const r of this.rings) {
      this.gfxOver.lineStyle(r.lineWidth, r.color, r.alpha);
      this.gfxOver.strokeCircle(r.x, r.y, r.radius);
    }

    // Particle burst dots
    for (const pt of this.particles) {
      const a = Math.max(0, pt.life / pt.maxLife);
      this.gfxOver.fillStyle(pt.color, a);
      this.gfxOver.fillCircle(pt.x, pt.y, pt.size * a);
    }

    // Inflammation / Stage Event edge vignette
    if (this.screen === 'playing') {
      if (this.inflammation >= 55) {
        const intensity = ((this.inflammation - 55) / 45) * (0.28 + Math.sin(this.simTime * 6) * 0.1);
        this.gfxVignette.lineStyle(18, 0xff2a55, intensity);
        this.gfxVignette.strokeRect(9, 9, ARENA_W - 18, ARENA_H - 18);
      } else if (this.activeEvent?.kind === 'oxygen_drop') {
        this.gfxVignette.lineStyle(12, 0x6366f1, 0.22);
        this.gfxVignette.strokeRect(6, 6, ARENA_W - 12, ARENA_H - 12);
      } else if (this.activeEvent?.kind === 'nutrient_flush') {
        this.gfxVignette.lineStyle(12, 0xff3b5c, 0.22);
        this.gfxVignette.strokeRect(6, 6, ARENA_W - 12, ARENA_H - 12);
      }
    }
  }

  private updateAmbientSpecks(dt: number): void {
    for (const s of this.ambientSpecks) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (s.x < -10) s.x = ARENA_W + 10;
      if (s.y < -10) s.y = ARENA_H + 10;
      if (s.y > ARENA_H + 10) s.y = -10;
    }
  }

  private spawnPulseRing(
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
      radius: 10,
      maxRadius,
      color,
      alpha: 0.9,
      lineWidth,
      life: duration,
      maxLife: duration,
    });
  }

  private spawnBurstParticles(x: number, y: number, color: number, count: number, speed: number): void {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = speed * (0.35 + Math.random() * 0.65);
      const life = 0.25 + Math.random() * 0.35;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        color,
        size: 2.5 + Math.random() * 3,
        life,
        maxLife: life,
      });
    }
  }

  private addCallout(x: number, y: number, message: string, color: string): void {
    const txt = this.add.text(x, y, message, {
      fontFamily: 'ChakraPetch, sans-serif',
      fontSize: '15px',
      fontStyle: 'bold',
      color,
      stroke: '#040a14',
      strokeThickness: 4,
    });
    txt.setOrigin(0.5, 0.5).setDepth(42);
    this.callouts.push({ text: txt, vy: -28, life: 1.35, maxLife: 1.35 });
  }

  private findNeutrophilAt(x: number, y: number, radius: number): NeutrophilUnit | null {
    let best: NeutrophilUnit | null = null;
    let bestDist = radius;
    for (const n of this.neutrophils) {
      const d = Phaser.Math.Distance.Between(x, y, n.x, n.y);
      if (d <= bestDist) {
        bestDist = d;
        best = n;
      }
    }
    return best;
  }

  private findNearestNeutrophil(x: number, y: number): NeutrophilUnit | undefined {
    let best: NeutrophilUnit | undefined;
    let bestDist = Infinity;
    for (const n of this.neutrophils) {
      const d = Phaser.Math.Distance.Between(x, y, n.x, n.y);
      if (d < bestDist) {
        bestDist = d;
        best = n;
      }
    }
    return best;
  }

  private pickBestNetCandidate(): NeutrophilUnit | undefined {
    let best = this.neutrophils[0];
    let bestCount = -1;
    for (const n of this.neutrophils) {
      let c = 0;
      for (const p of this.pathogens) {
        if (Phaser.Math.Distance.Between(n.x, n.y, p.x, p.y) <= NET_RADIUS * 1.2) c++;
      }
      if (c > bestCount) {
        bestCount = c;
        best = n;
      }
    }
    return best;
  }

  private findNearestPathogen(x: number, y: number, maxRange: number): PathogenEntity | null {
    let best: PathogenEntity | null = null;
    let bestDist = maxRange;
    for (const p of this.pathogens) {
      const d = Phaser.Math.Distance.Between(x, y, p.x, p.y);
      if (d <= bestDist) {
        bestDist = d;
        best = p;
      }
    }
    return best;
  }

  private findNearestLivingTissue(x: number, y: number): TissueCell | null {
    let best: TissueCell | null = null;
    let bestDist = Infinity;
    for (const c of this.tissueCells) {
      if (!c.alive) continue;
      const d = Phaser.Math.Distance.Between(x, y, c.x, c.y);
      if (d < bestDist) {
        bestDist = d;
        best = c;
      }
    }
    return best;
  }

  private isPointInNet(x: number, y: number): boolean {
    for (const net of this.nets) {
      if (Phaser.Math.Distance.Between(x, y, net.x, net.y) <= net.radius) return true;
    }
    return false;
  }

  private getHostHealthPct(): number {
    if (this.tissueCells.length === 0) return 0;
    let sum = 0;
    for (const c of this.tissueCells) sum += c.hp;
    return (sum / (this.tissueCells.length * 100)) * 100;
  }

  public getStateSnapshot(): GameStateSnapshot {
    const primary = this.neutrophils[0];
    return {
      screen: this.screen,
      score: this.score,
      highScore: this.highScore,
      lives: this.tissueCells.filter((c) => c.alive).length,
      wave: this.waveIndex + 1,
      totalWaves: WAVES.length,
      hostHealth: Math.round(this.getHostHealthPct() * 10) / 10,
      inflammation: Math.round(this.inflammation * 10) / 10,
      atp: Math.round(this.atp * 10) / 10,
      maxAtp: MAX_ATP,
      neutrophils: this.neutrophils.length,
      maxNeutrophils: MAX_NEUTROPHILS,
      bacteria: this.pathogens.length,
      nets: this.nets.length,
      kills: this.kills,
      mode: this.mode,
      overclockRemaining: Math.round(this.overclockRemaining * 10) / 10,
      overclockCooldown: Math.round(this.overclockCooldown * 10) / 10,
      activeEvent: this.activeEvent ? { ...this.activeEvent } : null,
      selectedUnitId: this.selectedUnitId,
      player: primary ? { x: Math.round(primary.x), y: Math.round(primary.y) } : { x: 640, y: 360 },
      endReason: this.endReason,
    };
  }

  private syncHud(): void {
    const snap = this.getStateSnapshot();
    this.hud.render(snap);
    if (window.game) {
      window.game.state = snap;
    }
  }

  private registerWindowHandle(): void {
    window.game = {
      state: this.getStateSnapshot(),
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          this.stepSimulation(dt);
        }
        this.renderProceduralLayers();
        this.syncHud();
      },
      pause: () => {
        if (this.screen === 'playing') this.togglePause();
      },
      resume: () => {
        if (this.screen === 'paused') this.togglePause();
      },
      startGame: () => this.startNewRun(),
      restartGame: () => this.startNewRun(),
      setMode: (mode: TacticalMode) => this.setMode(mode),
      triggerOverclock: () => this.triggerOverclock(),
      detonateSelected: () => this.detonateSelected(),
    };
  }
}
