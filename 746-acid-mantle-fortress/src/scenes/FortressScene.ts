import Phaser from 'phaser';
import {
  BASE_ACTION_COSTS,
  BIOME_CONFIGS,
  BIOME_ORDER,
  ROUNDS,
  UPGRADES,
  WEATHER_META,
  getRoundConfig,
} from '../config';
import { gameEvents } from '../events';
import { fortressAudio } from '../audio';
import type {
  ActionId,
  BiomeId,
  BiomeState,
  GameScreen,
  GameSnapshot,
  InvaderKind,
  UpgradeId,
  UpgradeLevels,
  WeatherState,
  WeatherType,
} from '../types';

interface SentinelEntity {
  id: number;
  biome: BiomeId;
  u: number; // normalized [0.08 .. 0.92] across biome sector
  vu: number;
  dir: number;
  knockbackY: number;
  vy: number;
  stunTimer: number;
  bobPhase: number;
  attackCooldown: number;
  sprite: Phaser.GameObjects.Image;
  aura: Phaser.GameObjects.Arc;
}

interface InvaderEntity {
  id: number;
  kind: InvaderKind;
  biome: BiomeId;
  u: number; // normalized across biome sector
  altitude: number; // 1.0 = top sky, 0.0 = skin surface
  speed: number;
  wobblePhase: number;
  hp: number;
  maxHp: number;
  hitFlash: number;
  sprite: Phaser.GameObjects.Image;
  hpBarBg: Phaser.GameObjects.Rectangle;
  hpBarFill: Phaser.GameObjects.Rectangle;
}

interface FloatingTextItem {
  text: Phaser.GameObjects.Text;
  vy: number;
  life: number;
  maxLife: number;
}

interface RingVfx {
  ring: Phaser.GameObjects.Arc;
  life: number;
  maxLife: number;
  maxRadius: number;
}

interface WeatherParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
}

export class FortressScene extends Phaser.Scene {
  private screen: GameScreen = 'title';
  private paused = false;
  private round = 1;
  private endless = false;
  private roundElapsed = 0;
  private roundDuration = ROUNDS[0].duration;
  private score = 0;
  private integrity = 100;
  private bioEnergy = 65;
  private bioIncomePerSec = 4.5;
  private selectedBiome: BiomeId = 'forearm';
  private breachesSuffered = 0;
  private invadersRepelled = 0;
  private shieldCooldown = 0;

  private biomes!: Record<BiomeId, BiomeState>;
  private upgrades!: UpgradeLevels;
  private upgradeChoices: UpgradeId[] = [];
  private weather: WeatherState = {
    type: 'clear',
    label: WEATHER_META.clear.label,
    hint: WEATHER_META.clear.hint,
    remaining: 0,
    duration: 0,
  };
  private weatherTriggered = new Set<number>();

  private sentinels: SentinelEntity[] = [];
  private invaders: InvaderEntity[] = [];
  private floaters: FloatingTextItem[] = [];
  private rings: RingVfx[] = [];
  private weatherParticles: WeatherParticle[] = [];

  private nextEntityId = 1;
  private spawnTimer = 2.2;
  private snapshotAccum = 0;
  private worldTime = 0;

  // Display objects
  private bgTile!: Phaser.GameObjects.TileSprite;
  private terrainGfx!: Phaser.GameObjects.Graphics;
  private overlayGfx!: Phaser.GameObjects.Graphics;
  private weatherGfx!: Phaser.GameObjects.Graphics;
  private biomeLabels!: Record<BiomeId, Phaser.GameObjects.Text>;
  private lipidIcons!: Record<BiomeId, Phaser.GameObjects.Image>;
  private enzymeOrbs!: Record<BiomeId, Phaser.GameObjects.Image>;

  // Cached viewport dimensions
  private viewW = 1280;
  private viewH = 720;

  // Gamepad edge-trigger memory
  private prevPadButtons: boolean[] = [];
  private prevPadAxis = 0;

  // Bound event listeners for clean shutdown
  private onUiStart = () => this.startGame();
  private onUiRestart = () => this.restartGame();
  private onUiTogglePause = () => this.togglePause();
  private onUiSelectBiome = (id: BiomeId) => this.selectBiome(id);
  private onUiAction = (action: ActionId, biomeId?: BiomeId) => this.performAction(action, biomeId);
  private onUiChooseUpgrade = (id: UpgradeId) => this.chooseUpgrade(id);
  private onUiContinueEndless = () => this.continueEndless();
  private onScaleResize = (gameSize: Phaser.Structs.Size) => {
    this.layoutScene(gameSize.width, gameSize.height);
  };

  constructor() {
    super('FortressScene');
    this.upgrades = {
      lipid_formulas: 0,
      sentinel_flagella: 0,
      enzyme_shields: 0,
      peptide_surge: 0,
      follicle_nursery: 0,
    };
    this.biomes = {
      forearm: this.createInitialBiome('forearm', 5.0, 76, 56, 55),
      palm: this.createInitialBiome('palm', 5.1, 72, 54, 55),
      scalp: this.createInitialBiome('scalp', 5.0, 82, 58, 55),
    };
  }

  public preload(): void {
    this.load.image('bg_dermal_horizon', 'assets/backgrounds/bg_dermal_horizon.png');
    this.load.image('sentinel_staph', 'assets/sprites/sentinel_staph.png');
    this.load.image('invader_fungus', 'assets/sprites/invader_fungus.png');
    this.load.image('invader_bacteria', 'assets/sprites/invader_bacteria.png');
    this.load.image('lipid_shield', 'assets/sprites/lipid_shield.png');
    this.load.image('enzyme_orb', 'assets/sprites/enzyme_orb.png');
  }

  public create(): void {
    this.viewW = Math.max(320, this.scale.width || window.innerWidth);
    this.viewH = Math.max(240, this.scale.height || window.innerHeight);

    this.sentinels = [];
    this.invaders = [];
    this.floaters = [];
    this.rings = [];
    this.weatherParticles = [];
    this.prevPadButtons = [];
    this.prevPadAxis = 0;

    // Background TileSprite (seamless horizontal horizon)
    this.bgTile = this.add.tileSprite(0, 0, this.viewW, this.viewH, 'bg_dermal_horizon');
    this.bgTile.setOrigin(0, 0);
    this.bgTile.setDepth(0);

    // Layered terrain graphics
    this.terrainGfx = this.add.graphics().setDepth(5);
    this.overlayGfx = this.add.graphics().setDepth(22);
    this.weatherGfx = this.add.graphics().setDepth(30);

    // Per-biome labels & shield sprites
    this.biomeLabels = {} as Record<BiomeId, Phaser.GameObjects.Text>;
    this.lipidIcons = {} as Record<BiomeId, Phaser.GameObjects.Image>;
    this.enzymeOrbs = {} as Record<BiomeId, Phaser.GameObjects.Image>;

    for (const id of BIOME_ORDER) {
      const cfg = BIOME_CONFIGS[id];
      const lbl = this.add
        .text(0, 0, `${cfg.name.toUpperCase()} · ${cfg.subtitle}`, {
          fontFamily: '"Lilita One", sans-serif',
          fontSize: '15px',
          color: '#fff4df',
          stroke: '#36170a',
          strokeThickness: 4,
        })
        .setOrigin(0.5, 0.5)
        .setDepth(24);
      this.biomeLabels[id] = lbl;

      const lipidImg = this.add
        .image(0, 0, 'lipid_shield')
        .setDepth(12)
        .setAlpha(0.85)
        .setScale(0.18);
      this.lipidIcons[id] = lipidImg;

      const orbImg = this.add
        .image(0, 0, 'enzyme_orb')
        .setDepth(26)
        .setAlpha(0)
        .setScale(0.32);
      this.enzymeOrbs[id] = orbImg;
    }

    // Initialize simulation state (stays live & animated on title screen!)
    this.resetRunState('title');
    this.layoutScene(this.viewW, this.viewH);

    // Pointer interaction on the canvas: click/tap any biome sector to select it
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.screen !== 'playing' || this.paused) return;
      fortressAudio.unlockAndStartBgm();
      const idx = Math.min(2, Math.max(0, Math.floor((pointer.x / Math.max(1, this.viewW)) * 3)));
      const clickedBiome = BIOME_ORDER[idx];
      if (clickedBiome !== this.selectedBiome) {
        this.selectBiome(clickedBiome);
        gameEvents.emit('sfx:play', 'click');
      } else {
        // Clicking directly on an already-selected biome near an invader boosts sentinel focus
        this.spawnRing(pointer.x, pointer.y, 0xf6c453, 38, 0.35);
      }
    });

    // Keyboard shortcuts
    this.input.keyboard?.on('keydown', (ev: KeyboardEvent) => {
      if (this.screen === 'title' && (ev.code === 'Enter' || ev.code === 'Space')) {
        fortressAudio.unlockAndStartBgm();
        this.startGame();
        return;
      }
      if (this.screen !== 'playing') return;

      if (ev.code === 'KeyP' || ev.code === 'Escape') {
        this.togglePause();
        return;
      }
      if (this.paused) return;

      if (ev.code === 'KeyQ') this.selectBiome('forearm');
      else if (ev.code === 'KeyW') this.selectBiome('palm');
      else if (ev.code === 'KeyE') this.selectBiome('scalp');
      else if (ev.code === 'ArrowLeft' || ev.code === 'KeyA') this.cycleBiome(-1);
      else if (ev.code === 'ArrowRight' || ev.code === 'KeyD') this.cycleBiome(1);
      else if (ev.code === 'Digit1') this.performAction('sentinel');
      else if (ev.code === 'Digit2') this.performAction('lipid');
      else if (ev.code === 'Digit3') this.performAction('ph');
      else if (ev.code === 'Digit4' || ev.code === 'Space') this.performAction('shield');
    });

    // Bind UI events & resize
    gameEvents.on('ui:start', this.onUiStart);
    gameEvents.on('ui:restart', this.onUiRestart);
    gameEvents.on('ui:toggle-pause', this.onUiTogglePause);
    gameEvents.on('ui:select-biome', this.onUiSelectBiome);
    gameEvents.on('ui:action', this.onUiAction);
    gameEvents.on('ui:choose-upgrade', this.onUiChooseUpgrade);
    gameEvents.on('ui:continue-endless', this.onUiContinueEndless);
    this.scale.on('resize', this.onScaleResize);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      gameEvents.off('ui:start', this.onUiStart);
      gameEvents.off('ui:restart', this.onUiRestart);
      gameEvents.off('ui:toggle-pause', this.onUiTogglePause);
      gameEvents.off('ui:select-biome', this.onUiSelectBiome);
      gameEvents.off('ui:action', this.onUiAction);
      gameEvents.off('ui:choose-upgrade', this.onUiChooseUpgrade);
      gameEvents.off('ui:continue-endless', this.onUiContinueEndless);
      this.scale.off('resize', this.onScaleResize);
    });

    this.emitSnapshot();
  }

  private resetRunState(targetScreen: GameScreen): void {
    // Clear existing entities
    for (const s of this.sentinels) {
      s.sprite.destroy();
      s.aura.destroy();
    }
    this.sentinels = [];

    for (const inv of this.invaders) {
      inv.sprite.destroy();
      inv.hpBarBg.destroy();
      inv.hpBarFill.destroy();
    }
    this.invaders = [];

    for (const f of this.floaters) f.text.destroy();
    this.floaters = [];

    for (const r of this.rings) r.ring.destroy();
    this.rings = [];

    this.screen = targetScreen;
    this.paused = false;
    this.round = 1;
    this.endless = false;
    this.roundElapsed = 0;
    this.roundDuration = getRoundConfig(1).duration;
    this.score = 0;
    this.integrity = 100;
    this.bioEnergy = 65;
    this.selectedBiome = 'forearm';
    this.breachesSuffered = 0;
    this.invadersRepelled = 0;
    this.shieldCooldown = 0;
    this.spawnTimer = 2.0;
    this.weatherTriggered.clear();
    this.setWeather('clear', 0);

    this.upgrades = {
      lipid_formulas: 0,
      sentinel_flagella: 0,
      enzyme_shields: 0,
      peptide_surge: 0,
      follicle_nursery: 0,
    };
    this.upgradeChoices = [];

    this.biomes = {
      forearm: this.createInitialBiome('forearm', 5.0, 76, 56, 55),
      palm: this.createInitialBiome('palm', 5.1, 72, 54, 55),
      scalp: this.createInitialBiome('scalp', 5.0, 82, 58, 55),
    };

    // Seed 2 friendly S. epidermidis sentinels in each biome so the living landscape feels alive immediately
    for (const id of BIOME_ORDER) {
      this.spawnSentinel(id, 0.34);
      this.spawnSentinel(id, 0.66);
      this.recomputeBiomeStats(id);
    }

    this.initWeatherParticles();
    this.emitSnapshot();
  }

  private createInitialBiome(
    id: BiomeId,
    ph: number,
    sebum: number,
    flora: number,
    lipidBarrier: number,
  ): BiomeState {
    const cfg = BIOME_CONFIGS[id];
    return {
      id,
      name: cfg.name,
      subtitle: cfg.subtitle,
      ph,
      sebum,
      flora,
      lipidBarrier,
      acidMantle: 80,
      enzymeShieldTimer: 0,
      sentinelCount: 0,
      maxSentinels: cfg.maxSentinels,
      invaderCount: 0,
      breachFlash: 0,
      underAttack: false,
    };
  }

  private initWeatherParticles(): void {
    this.weatherParticles = [];
    for (let i = 0; i < 42; i++) {
      this.weatherParticles.push({
        x: Math.random() * this.viewW,
        y: Math.random() * this.viewH,
        vx: -15 - Math.random() * 20,
        vy: 120 + Math.random() * 140,
        size: 2 + Math.random() * 3,
        alpha: 0.25 + Math.random() * 0.45,
      });
    }
  }

  // Public API for HUD & window.game
  public startGame(): void {
    if (this.screen === 'title') {
      this.screen = 'playing';
      this.paused = false;
      this.roundElapsed = 0;
      this.spawnTimer = 1.6;
      this.emitSnapshot();
    }
  }

  public restartGame(): void {
    this.resetRunState('playing');
  }

  public togglePause(): void {
    if (this.screen !== 'playing') return;
    this.paused = !this.paused;
    this.emitSnapshot();
  }

  public pause(): void {
    if (this.screen === 'playing') {
      this.paused = true;
      this.emitSnapshot();
    }
  }

  public resume(): void {
    if (this.screen === 'playing') {
      this.paused = false;
      this.emitSnapshot();
    }
  }

  public selectBiome(id: BiomeId): void {
    this.selectedBiome = id;
    const center = this.getBiomeCenter(id);
    this.spawnRing(center.x, center.y - 18, BIOME_CONFIGS[id].palette.accent, 44, 0.35);
    this.emitSnapshot();
  }

  private cycleBiome(delta: number): void {
    const idx = BIOME_ORDER.indexOf(this.selectedBiome);
    const next = BIOME_ORDER[(idx + delta + BIOME_ORDER.length) % BIOME_ORDER.length];
    this.selectBiome(next);
    gameEvents.emit('sfx:play', 'click');
  }

  public getActionCosts(): Record<ActionId, number> {
    const shieldDiscount = this.upgrades.enzyme_shields * 4;
    return {
      sentinel: BASE_ACTION_COSTS.sentinel,
      lipid: BASE_ACTION_COSTS.lipid,
      ph: BASE_ACTION_COSTS.ph,
      shield: Math.max(18, BASE_ACTION_COSTS.shield - shieldDiscount),
    };
  }

  public performAction(action: ActionId, biomeId?: BiomeId): boolean {
    if (this.screen !== 'playing' || this.paused) return false;
    const targetId = biomeId ?? this.selectedBiome;
    const biome = this.biomes[targetId];
    const costs = this.getActionCosts();
    const cost = costs[action];

    if (this.bioEnergy < cost) return false;

    const pos = this.getBiomeCenter(targetId);

    if (action === 'sentinel') {
      if (biome.sentinelCount >= biome.maxSentinels) return false;
      this.bioEnergy -= cost;
      this.spawnSentinel(targetId, 0.2 + Math.random() * 0.6);
      biome.flora = Math.min(100, biome.flora + 10);
      this.spawnFloatingText(pos.x, pos.y - 54, '+S. epidermidis', '#ffe699');
      this.spawnRing(pos.x, pos.y - 16, 0xf6c453, 56, 0.45);
      gameEvents.emit('sfx:play', 'deploy');
    } else if (action === 'lipid') {
      this.bioEnergy -= cost;
      const bonus = 1 + this.upgrades.lipid_formulas * 0.35;
      biome.sebum = Math.min(100, biome.sebum + 28 * bonus);
      biome.lipidBarrier = Math.min(100, biome.lipidBarrier + 38 * bonus);
      this.spawnFloatingText(pos.x, pos.y - 54, '+Lipid Barrier', '#f5b841');
      this.spawnRing(pos.x, pos.y - 14, 0xf5b841, 72, 0.55);
      gameEvents.emit('sfx:play', 'lipid');
    } else if (action === 'ph') {
      this.bioEnergy -= cost;
      biome.ph = biome.ph + (5.0 - biome.ph) * 0.85;
      if (Math.abs(biome.ph - 5.0) < 0.25) biome.ph = 5.0;
      // Acidic Peptide Surge upgrade weakens invaders in the biome!
      if (this.upgrades.peptide_surge > 0) {
        const dmg = 16 * this.upgrades.peptide_surge;
        for (const inv of this.invaders) {
          if (inv.biome === targetId) {
            inv.hp -= dmg;
            inv.hitFlash = 0.25;
          }
        }
      }
      this.spawnFloatingText(pos.x, pos.y - 54, 'pH Balanced 5.0', '#7bd67c');
      this.spawnRing(pos.x, pos.y - 16, 0x7bd67c, 64, 0.48);
      gameEvents.emit('sfx:play', 'ph');
    } else if (action === 'shield') {
      if (this.shieldCooldown > 0.05) return false;
      this.bioEnergy -= cost;
      const duration = 6.5 + this.upgrades.enzyme_shields * 2.5;
      biome.enzymeShieldTimer = Math.max(biome.enzymeShieldTimer, duration);
      this.shieldCooldown = Math.max(4.5, 9.0 - this.upgrades.enzyme_shields * 1.2);
      this.spawnFloatingText(pos.x, pos.y - 60, 'Enzyme Shield!', '#58c9b9');
      this.spawnRing(pos.x, pos.y - 24, 0x58c9b9, 92, 0.65);
      gameEvents.emit('sfx:play', 'shield');
    }

    this.recomputeBiomeStats(targetId);
    this.emitSnapshot();
    return true;
  }

  public chooseUpgrade(id: UpgradeId): void {
    if (this.screen !== 'upgrade') return;
    const def = UPGRADES[id];
    if (this.upgrades[id] < def.maxLevel) {
      this.upgrades[id] += 1;
    }

    // Apply immediate capacity/recovery perks
    for (const bid of BIOME_ORDER) {
      const cfg = BIOME_CONFIGS[bid];
      this.biomes[bid].maxSentinels = cfg.maxSentinels + this.upgrades.follicle_nursery;
      this.biomes[bid].sebum = Math.min(100, this.biomes[bid].sebum + 14);
      this.biomes[bid].lipidBarrier = Math.min(100, this.biomes[bid].lipidBarrier + 18);
      this.biomes[bid].ph = this.biomes[bid].ph + (5.0 - this.biomes[bid].ph) * 0.45;
      this.recomputeBiomeStats(bid);
    }

    this.integrity = Math.min(100, this.integrity + 15);
    this.bioEnergy += 25;
    this.startNextRound();
  }

  public continueEndless(): void {
    if (this.screen !== 'victory') return;
    this.endless = true;
    this.startNextRound();
  }

  private startNextRound(): void {
    this.round += 1;
    const cfg = getRoundConfig(this.round);
    this.roundElapsed = 0;
    this.roundDuration = cfg.duration;
    this.weatherTriggered.clear();
    this.setWeather('clear', 0);
    this.spawnTimer = 1.8;
    this.screen = 'playing';
    this.paused = false;
    this.emitSnapshot();
  }

  // Deterministic simulation stepper for window.game.sim(seconds)
  public sim(seconds: number): void {
    const step = 1 / 60;
    let remaining = Math.max(0, seconds);
    while (remaining > 1e-6) {
      const dt = Math.min(step, remaining);
      this.stepSimulation(dt);
      remaining -= dt;
    }
    this.renderWorld();
    this.emitSnapshot();
  }

  public update(_time: number, delta: number): void {
    const dt = Math.min(0.05, Math.max(0, delta / 1000));
    this.pollHardwareGamepad();
    this.stepSimulation(dt);
    this.renderWorld();

    this.snapshotAccum += dt;
    if (this.snapshotAccum >= 0.1) {
      this.snapshotAccum = 0;
      this.emitSnapshot();
    }
  }

  private pollHardwareGamepad(): void {
    if (this.screen !== 'playing' || this.paused) return;
    const pads = navigator.getGamepads?.();
    if (!pads) return;
    const pad = Array.from(pads).find((p) => p && p.connected);
    if (!pad) return;

    const ax = pad.axes[0] ?? 0;
    const dLeft = pad.buttons[14]?.pressed ?? false;
    const dRight = pad.buttons[15]?.pressed ?? false;
    const dir = dLeft || ax < -0.5 ? -1 : dRight || ax > 0.5 ? 1 : 0;
    if (dir !== 0 && this.prevPadAxis === 0) {
      this.cycleBiome(dir);
    }
    this.prevPadAxis = dir;

    const pressed = [
      pad.buttons[0]?.pressed ?? false, // A -> sentinel
      pad.buttons[1]?.pressed ?? false, // B -> lipid
      pad.buttons[2]?.pressed ?? false, // X -> ph
      pad.buttons[3]?.pressed ?? false, // Y -> shield
    ];
    const actions: ActionId[] = ['sentinel', 'lipid', 'ph', 'shield'];
    for (let i = 0; i < 4; i++) {
      if (pressed[i] && !this.prevPadButtons[i]) {
        this.performAction(actions[i]);
      }
    }
    this.prevPadButtons = pressed;
  }

  private stepSimulation(dt: number): void {
    this.worldTime += dt;
    if (this.bgTile) {
      this.bgTile.tilePositionX += dt * 7;
    }

    // Always animate floaters & rings smoothly
    this.updateVfx(dt);

    // On title screen, gently patrol sentinels for a lively backdrop
    if (this.screen === 'title') {
      this.updateSentinels(dt, false);
      return;
    }

    if (this.screen !== 'playing' || this.paused) {
      return;
    }

    const rCfg = getRoundConfig(this.round);
    this.roundElapsed += dt;
    this.shieldCooldown = Math.max(0, this.shieldCooldown - dt);

    // Weather schedule
    for (let i = 0; i < rCfg.weatherSchedule.length; i++) {
      const ev = rCfg.weatherSchedule[i];
      if (!this.weatherTriggered.has(i) && this.roundElapsed >= ev.at) {
        this.weatherTriggered.add(i);
        this.setWeather(ev.type, ev.duration);
        gameEvents.emit('sfx:play', 'weather');
      }
    }

    if (this.weather.type !== 'clear') {
      this.weather.remaining -= dt;
      if (this.weather.remaining <= 0) {
        this.setWeather('clear', 0);
      }
    }

    // Update biome ecology & passive Bio-Energy income
    let totalIncome = 1.6;
    let integrityDrain = 0;
    const lipidResist = 1 - Math.min(0.6, this.upgrades.lipid_formulas * 0.2);
    const phResist = 1 - Math.min(0.5, this.upgrades.peptide_surge * 0.16);
    const nurseryMult = 1 + this.upgrades.follicle_nursery * 0.22;

    for (const id of BIOME_ORDER) {
      const cfg = BIOME_CONFIGS[id];
      const b = this.biomes[id];

      b.breachFlash = Math.max(0, b.breachFlash - dt * 1.6);
      if (b.enzymeShieldTimer > 0) {
        b.enzymeShieldTimer = Math.max(0, b.enzymeShieldTimer - dt);
      }

      const shielded = b.enzymeShieldTimer > 0;

      // Sebum evaporation & Lipid Barrier wear
      let sebumLoss = cfg.sebumDecayRate * lipidResist;
      let phDrift = cfg.basePhDrift * phResist;
      let barrierLoss = 0.9 * lipidResist;

      if (this.weather.type === 'uv_heat') {
        sebumLoss += (shielded ? 1.2 : 5.4) * cfg.uvMultiplier * lipidResist;
        if (b.sebum < 35) b.flora = Math.max(0, b.flora - 2.6 * dt);
      } else if (this.weather.type === 'humidity_downpour') {
        phDrift += (shielded ? 0.04 : 0.14) * cfg.humidityMultiplier * phResist;
        sebumLoss *= 0.6;
      } else if (this.weather.type === 'wash_tide') {
        if (!shielded) {
          const washFactor = cfg.washMultiplier * lipidResist;
          if (b.lipidBarrier > 8) {
            barrierLoss += 11.5 * washFactor;
            sebumLoss += 3.2 * washFactor;
          } else {
            // Unshielded harsh scrubbing strips lipids & hurts flora!
            sebumLoss += 7.5 * washFactor;
            b.flora = Math.max(0, b.flora - 4.2 * dt);
            phDrift += 0.11 * washFactor;
          }
        }
      }

      b.sebum = Phaser.Math.Clamp(b.sebum - sebumLoss * dt, 0, 100);
      b.lipidBarrier = Phaser.Math.Clamp(b.lipidBarrier - barrierLoss * dt, 0, 100);
      b.ph = Phaser.Math.Clamp(b.ph + phDrift * dt, 3.6, 8.0);

      // Friendly sentinels grow flora territory when hydrated & pH-healthy
      const phOptimality = this.getPhScore(b.ph, cfg.idealPhMin, cfg.idealPhMax);
      const targetFlora = Math.min(100, b.sentinelCount * 17 + 12);
      const growthRate =
        (b.sebum > 25 ? 2.4 : 0.6) * (0.4 + 0.6 * phOptimality) * (shielded ? 1.4 : 1.0);
      if (b.flora < targetFlora) {
        b.flora = Math.min(targetFlora, b.flora + growthRate * dt);
      } else {
        b.flora = Math.max(0, b.flora - 0.8 * dt);
      }

      // Passive pH gentle self-acidification from abundant healthy S. epidermidis
      if (b.sentinelCount >= 3 && b.ph > 5.2 && this.weather.type !== 'humidity_downpour') {
        b.ph = Math.max(5.0, b.ph - 0.025 * dt);
      }

      this.recomputeBiomeStats(id);

      // Healthy flora generates Bio-Energy
      totalIncome += (b.flora / 100) * 1.9 * cfg.energyMultiplier * nurseryMult;

      // Critical acid mantle collapse drains overall Fortress Integrity
      if (b.acidMantle < 25) {
        integrityDrain += ((25 - b.acidMantle) / 25) * 2.2;
      }
    }

    this.bioIncomePerSec = totalIncome;
    this.bioEnergy = Math.min(250, this.bioEnergy + totalIncome * dt);
    this.score += dt * (2 + (this.getAvgAcidMantle() / 100) * 6);

    if (integrityDrain > 0) {
      this.integrity = Math.max(0, this.integrity - integrityDrain * dt);
    } else if (this.getAvgAcidMantle() > 70) {
      this.integrity = Math.min(100, this.integrity + 0.35 * dt);
    }

    // Invader spawning
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && this.roundElapsed < this.roundDuration - 2.5) {
      this.spawnInvader(rCfg.fungusWeight, rCfg.invaderHpScale, rCfg.invaderSpeedScale);
      const weatherSpeedup = this.weather.type === 'humidity_downpour' ? 0.82 : 1.0;
      this.spawnTimer = rCfg.spawnInterval * weatherSpeedup * (0.85 + Math.random() * 0.3);
    }

    // Update Sentinels & Invaders
    this.updateSentinels(dt, true);
    this.updateInvaders(dt);
    this.updateWeatherParticles(dt);

    // Check Game Over
    if (this.integrity <= 0) {
      this.integrity = 0;
      this.screen = 'gameover';
      gameEvents.emit('sfx:play', 'breach');
      this.emitSnapshot();
      return;
    }

    // Check Round Complete
    if (this.roundElapsed >= this.roundDuration && this.invaders.length === 0) {
      this.score += 150 * this.round;
      gameEvents.emit('sfx:play', 'round_win');

      if (!this.endless && this.round >= ROUNDS.length) {
        this.screen = 'victory';
      } else {
        this.screen = 'upgrade';
        this.upgradeChoices = this.pickUpgradeChoices();
      }
      this.emitSnapshot();
    }
  }

  private pickUpgradeChoices(): UpgradeId[] {
    const priority: UpgradeId[] = [
      'lipid_formulas',
      'sentinel_flagella',
      'enzyme_shields',
      'peptide_surge',
      'follicle_nursery',
    ];
    const available = priority.filter((id) => this.upgrades[id] < UPGRADES[id].maxLevel);
    if (available.length <= 3) {
      return available.length > 0 ? available : ['lipid_formulas', 'sentinel_flagella', 'enzyme_shields'];
    }
    // Always include the core 3 in round 1, then mix in specialized upgrades
    if (this.round === 1) {
      return ['lipid_formulas', 'sentinel_flagella', 'enzyme_shields'];
    }
    const shuffled = [...available].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, 3);
  }

  private setWeather(type: WeatherType, duration: number): void {
    const meta = WEATHER_META[type];
    this.weather = {
      type,
      label: meta.label,
      hint: meta.hint,
      remaining: duration,
      duration,
    };
    gameEvents.emit('weather:changed', type);
  }

  private getPhScore(ph: number, minIdeal: number, maxIdeal: number): number {
    if (ph >= minIdeal && ph <= maxIdeal) return 1;
    const dist = ph < minIdeal ? minIdeal - ph : ph - maxIdeal;
    return Phaser.Math.Clamp(1 - dist / 2.2, 0, 1);
  }

  private recomputeBiomeStats(id: BiomeId): void {
    const cfg = BIOME_CONFIGS[id];
    const b = this.biomes[id];
    b.sentinelCount = this.sentinels.filter((s) => s.biome === id).length;
    b.invaderCount = this.invaders.filter((inv) => inv.biome === id).length;
    b.underAttack = b.invaderCount > 0;

    const phScore = this.getPhScore(b.ph, cfg.idealPhMin, cfg.idealPhMax) * 100;
    const shieldBonus = b.enzymeShieldTimer > 0 ? 18 : 0;
    const raw =
      phScore * 0.32 + b.sebum * 0.24 + b.flora * 0.28 + b.lipidBarrier * 0.16 + shieldBonus;
    b.acidMantle = Phaser.Math.Clamp(raw, 0, 100);
  }

  private spawnSentinel(biome: BiomeId, u: number): void {
    const sprite = this.add.image(0, 0, 'sentinel_staph').setDepth(16);
    const aura = this.add
      .circle(0, 0, 22, 0xf6c453, 0.14)
      .setStrokeStyle(1.5, 0xffe49e, 0.45)
      .setDepth(15);

    this.sentinels.push({
      id: this.nextEntityId++,
      biome,
      u: Phaser.Math.Clamp(u, 0.1, 0.9),
      vu: 0,
      dir: Math.random() < 0.5 ? -1 : 1,
      knockbackY: 0,
      vy: 0,
      stunTimer: 0,
      bobPhase: Math.random() * Math.PI * 2,
      attackCooldown: 0,
      sprite,
      aura,
    });
  }

  private spawnInvader(fungusWeight: number, hpScale: number, speedScale: number): void {
    // Opportunistic targeting: prefer biomes with weaker acid mantle or alkaline pH
    const weights = BIOME_ORDER.map((id) => {
      const b = this.biomes[id];
      const weakness = 1.2 + (100 - b.acidMantle) / 55 + (b.ph > 5.7 ? 0.8 : 0);
      return weakness;
    });
    const sum = weights.reduce((a, b) => a + b, 0);
    let r = Math.random() * sum;
    let biome: BiomeId = 'forearm';
    for (let i = 0; i < BIOME_ORDER.length; i++) {
      r -= weights[i];
      if (r <= 0) {
        biome = BIOME_ORDER[i];
        break;
      }
    }

    const b = this.biomes[biome];
    const extraFungus = this.weather.type === 'humidity_downpour' || b.ph > 5.8 ? 0.2 : 0;
    const kind: InvaderKind = Math.random() < fungusWeight + extraFungus ? 'fungus' : 'bacteria';
    const texKey = kind === 'fungus' ? 'invader_fungus' : 'invader_bacteria';
    const maxHp = (kind === 'fungus' ? 42 : 34) * hpScale;
    const speed = (kind === 'fungus' ? 0.095 : 0.125) * speedScale;

    const sprite = this.add.image(0, 0, texKey).setDepth(18);
    const hpBarBg = this.add.rectangle(0, 0, 36, 5, 0x2a0f14, 0.85).setDepth(20);
    const hpBarFill = this.add
      .rectangle(0, 0, 34, 3, kind === 'fungus' ? 0xd94c8a : 0xf05a65, 1)
      .setOrigin(0, 0.5)
      .setDepth(21);

    this.invaders.push({
      id: this.nextEntityId++,
      kind,
      biome,
      u: 0.16 + Math.random() * 0.68,
      altitude: 1.0,
      speed,
      wobblePhase: Math.random() * Math.PI * 2,
      hp: maxHp,
      maxHp,
      hitFlash: 0,
      sprite,
      hpBarBg,
      hpBarFill,
    });
  }

  private updateSentinels(dt: number, canFight: boolean): void {
    const flagellaMult = 1 + this.upgrades.sentinel_flagella * 0.3;
    const baseSpeed = 0.22 * flagellaMult;

    for (const s of this.sentinels) {
      s.bobPhase += dt * (3.2 * flagellaMult);
      s.attackCooldown = Math.max(0, s.attackCooldown - dt);

      // Physics recovery from breach knockback
      if (s.stunTimer > 0) {
        s.stunTimer = Math.max(0, s.stunTimer - dt);
      }
      if (Math.abs(s.vu) > 0.001) {
        s.u += s.vu * dt;
        s.vu *= Math.pow(0.06, dt);
      }
      if (s.knockbackY < 0 || s.vy !== 0) {
        s.vy += 420 * dt;
        s.knockbackY += s.vy * dt;
        if (s.knockbackY >= 0) {
          s.knockbackY = 0;
          s.vy = 0;
        }
      }

      if (s.stunTimer <= 0) {
        // Intercept lowest invader in same biome if fighting
        let targetInv: InvaderEntity | null = null;
        if (canFight) {
          for (const inv of this.invaders) {
            if (inv.biome === s.biome && inv.altitude < 0.62) {
              if (!targetInv || inv.altitude < targetInv.altitude) {
                targetInv = inv;
              }
            }
          }
        }

        if (targetInv) {
          const diff = targetInv.u - s.u;
          if (Math.abs(diff) > 0.03) {
            s.dir = Math.sign(diff);
            s.u += s.dir * baseSpeed * 1.25 * dt;
          }
          // Crowd-out attack when close to invader
          if (Math.abs(diff) < 0.16 && targetInv.altitude < 0.36 && s.attackCooldown <= 0) {
            const b = this.biomes[s.biome];
            const mantleBoost = 0.7 + (b.acidMantle / 100) * 0.65;
            const dmg = 11.5 * flagellaMult * mantleBoost;
            targetInv.hp -= dmg;
            targetInv.hitFlash = 0.18;
            s.attackCooldown = 0.55;
            const p = this.getBiomePoint(s.biome, s.u);
            this.spawnRing(p.x, p.y - 24, 0xffe49e, 32, 0.25);
          }
        } else {
          // Gentle patrol
          s.u += s.dir * baseSpeed * 0.65 * dt;
          if (s.u <= 0.1) {
            s.u = 0.1;
            s.dir = 1;
          } else if (s.u >= 0.9) {
            s.u = 0.9;
            s.dir = -1;
          }
        }
      }

      s.u = Phaser.Math.Clamp(s.u, 0.08, 0.92);
    }
  }

  private updateInvaders(dt: number): void {
    const alive: InvaderEntity[] = [];

    for (const inv of this.invaders) {
      inv.wobblePhase += dt * 4.2;
      inv.hitFlash = Math.max(0, inv.hitFlash - dt);

      const biome = this.biomes[inv.biome];

      // Enzyme Shield actively repels & zaps invaders!
      if (biome.enzymeShieldTimer > 0 && inv.altitude < 0.45) {
        const zapDps = 26 + this.upgrades.enzyme_shields * 14;
        inv.hp -= zapDps * dt;
        inv.hitFlash = 0.15;
        inv.altitude += 0.06 * dt; // Push back gently
      } else {
        // Acid Mantle slows descent slightly when healthy
        const slowFactor = 1 - (biome.acidMantle / 100) * 0.28;
        inv.altitude -= inv.speed * slowFactor * dt;
      }

      if (inv.hp <= 0) {
        // Invader crowded out / defeated!
        const p = this.getInvaderWorldPos(inv);
        this.invadersRepelled += 1;
        this.score += 35;
        this.bioEnergy = Math.min(250, this.bioEnergy + 8);
        this.spawnFloatingText(p.x, p.y - 12, '+8 Bio', '#f6c453');
        this.spawnRing(p.x, p.y, 0xf6c453, 38, 0.32);
        gameEvents.emit('sfx:play', 'defeat');
        inv.sprite.destroy();
        inv.hpBarBg.destroy();
        inv.hpBarFill.destroy();
        continue;
      }

      if (inv.altitude <= 0) {
        // BREACH!
        this.triggerBreach(inv);
        inv.sprite.destroy();
        inv.hpBarBg.destroy();
        inv.hpBarFill.destroy();
        continue;
      }

      alive.push(inv);
    }

    this.invaders = alive;
  }

  private triggerBreach(inv: InvaderEntity): void {
    const biome = this.biomes[inv.biome];
    const cfg = BIOME_CONFIGS[inv.biome];
    const impact = this.getBiomePoint(inv.biome, inv.u);

    // If Enzyme Shield is active, deflect cleanly!
    if (biome.enzymeShieldTimer > 0) {
      this.spawnFloatingText(impact.x, impact.y - 34, 'Shield Blocked!', '#58c9b9');
      this.spawnRing(impact.x, impact.y - 16, 0x58c9b9, 68, 0.42);
      gameEvents.emit('sfx:play', 'shield');
      return;
    }

    this.breachesSuffered += 1;
    biome.breachFlash = 1.0;

    // Knock back nearby friendly S. epidermidis sentinels!
    const kbResist = Math.max(0.28, 1 - this.upgrades.sentinel_flagella * 0.24);
    for (const s of this.sentinels) {
      if (s.biome === inv.biome) {
        const dist = s.u - inv.u;
        if (Math.abs(dist) < 0.42) {
          const pushDir = dist === 0 ? (Math.random() < 0.5 ? -1 : 1) : Math.sign(dist);
          s.vu += pushDir * 1.15 * kbResist;
          s.vy = -165 * kbResist;
          s.knockbackY = -4;
          s.stunTimer = 1.15 * kbResist;
        }
      }
    }

    // Territory exposed & local Acid Mantle plummets across the affected biome
    const armorMitigation = 1 / cfg.armorFactor;
    const barrierAbsorb = biome.lipidBarrier > 15 ? 0.65 : 1.0;
    biome.lipidBarrier = Math.max(0, biome.lipidBarrier - 24 * armorMitigation);
    biome.flora = Math.max(0, biome.flora - 18 * barrierAbsorb * armorMitigation);
    biome.sebum = Math.max(0, biome.sebum - 12 * barrierAbsorb);
    biome.ph = Phaser.Math.Clamp(biome.ph + (inv.kind === 'fungus' ? 0.45 : 0.28), 3.6, 8.0);
    this.recomputeBiomeStats(inv.biome);

    // Fortress integrity damage
    const integrityLoss = (inv.kind === 'bacteria' ? 11 : 9) * barrierAbsorb * armorMitigation;
    this.integrity = Math.max(0, this.integrity - integrityLoss);

    this.spawnFloatingText(impact.x, impact.y - 44, 'BREACH! -Mantle', '#ff6b78');
    this.spawnRing(impact.x, impact.y - 8, 0xe04b5a, 96, 0.55);
    this.cameras.main.shake(180, 0.005);
    gameEvents.emit('sfx:play', 'breach');
  }

  private updateWeatherParticles(dt: number): void {
    for (const p of this.weatherParticles) {
      if (this.weather.type === 'humidity_downpour') {
        p.x += p.vx * dt * 2.2;
        p.y += p.vy * dt * 2.2;
      } else if (this.weather.type === 'uv_heat') {
        p.y -= 28 * dt;
        p.x += Math.sin(this.worldTime * 2 + p.y * 0.02) * 14 * dt;
      } else if (this.weather.type === 'wash_tide') {
        p.x += 180 * dt;
        p.y += Math.sin(this.worldTime * 4 + p.x * 0.03) * 18 * dt;
      } else {
        p.x += 12 * dt;
        p.y -= 8 * dt;
      }

      if (p.y > this.viewH + 10) p.y = -10;
      if (p.y < -10) p.y = this.viewH + 10;
      if (p.x > this.viewW + 10) p.x = -10;
      if (p.x < -10) p.x = this.viewW + 10;
    }
  }

  private updateVfx(dt: number): void {
    const keepFloaters: FloatingTextItem[] = [];
    for (const f of this.floaters) {
      f.life += dt;
      f.text.y += f.vy * dt;
      f.text.setAlpha(Math.max(0, 1 - f.life / f.maxLife));
      if (f.life >= f.maxLife) {
        f.text.destroy();
      } else {
        keepFloaters.push(f);
      }
    }
    this.floaters = keepFloaters;

    const keepRings: RingVfx[] = [];
    for (const r of this.rings) {
      r.life += dt;
      const t = Math.min(1, r.life / r.maxLife);
      r.ring.setRadius(10 + t * r.maxRadius);
      r.ring.setAlpha((1 - t) * 0.85);
      if (r.life >= r.maxLife) {
        r.ring.destroy();
      } else {
        keepRings.push(r);
      }
    }
    this.rings = keepRings;
  }

  private spawnFloatingText(x: number, y: number, label: string, color: string): void {
    const text = this.add
      .text(x, y, label, {
        fontFamily: '"Lilita One", sans-serif',
        fontSize: '18px',
        color,
        stroke: '#2b1207',
        strokeThickness: 4,
      })
      .setOrigin(0.5, 0.5)
      .setDepth(35);
    this.floaters.push({ text, vy: -38, life: 0, maxLife: 1.15 });
  }

  private spawnRing(x: number, y: number, color: number, maxRadius: number, maxLife: number): void {
    const ring = this.add
      .circle(x, y, 10, color, 0)
      .setStrokeStyle(3, color, 0.85)
      .setDepth(28);
    this.rings.push({ ring, life: 0, maxLife, maxRadius });
  }

  // Geometry helpers for 3 simultaneous biome sectors
  private getGroundBaseY(): number {
    // Keep terrain crest comfortably above the bottom biome/action HUD dock
    return this.viewH < 460 ? this.viewH * 0.62 : this.viewH * 0.66;
  }

  private getSkyTopY(): number {
    return this.viewH < 460 ? 52 : 76;
  }

  private getBiomeBounds(id: BiomeId): { x0: number; x1: number; width: number } {
    const idx = BIOME_ORDER.indexOf(id);
    const w = this.viewW / 3;
    return { x0: idx * w, x1: (idx + 1) * w, width: w };
  }

  private getBiomeSurfaceY(id: BiomeId, u: number): number {
    const base = this.getGroundBaseY();
    const amp = Math.min(24, this.viewH * 0.032);
    if (id === 'forearm') {
      return base + Math.sin(u * Math.PI) * -amp * 0.75 + Math.cos(u * Math.PI * 2) * 5;
    }
    if (id === 'palm') {
      return base + Math.sin(u * Math.PI * 3) * -amp * 0.55 - 4;
    }
    // scalp
    return base + Math.sin(u * Math.PI) * -amp * 1.05;
  }

  private getBiomePoint(id: BiomeId, u: number): { x: number; y: number } {
    const { x0, width } = this.getBiomeBounds(id);
    return { x: x0 + u * width, y: this.getBiomeSurfaceY(id, u) };
  }

  private getBiomeCenter(id: BiomeId): { x: number; y: number } {
    return this.getBiomePoint(id, 0.5);
  }

  private getInvaderWorldPos(inv: InvaderEntity): { x: number; y: number } {
    const surface = this.getBiomePoint(inv.biome, inv.u);
    const skyY = this.getSkyTopY();
    const sway = Math.sin(inv.wobblePhase) * 10;
    return {
      x: surface.x + sway,
      y: skyY + (1 - inv.altitude) * (surface.y - 20 - skyY),
    };
  }

  private layoutScene(width: number, height: number): void {
    this.viewW = Math.max(320, width);
    this.viewH = Math.max(240, height);

    if (this.bgTile) {
      this.bgTile.setSize(this.viewW, this.viewH);
      const scaleY = this.viewH / 1024;
      this.bgTile.setTileScale(scaleY, scaleY);
    }

    this.renderWorld();
  }

  private renderWorld(): void {
    if (!this.terrainGfx) return;

    const g = this.terrainGfx;
    const ov = this.overlayGfx;
    const wg = this.weatherGfx;
    g.clear();
    ov.clear();
    wg.clear();

    const base = this.getGroundBaseY();
    const spriteScale = Phaser.Math.Clamp(Math.min(this.viewW / 1280, this.viewH / 720), 0.55, 1.0);

    // Draw each biome's warm layered-landscape vector silhouette
    for (const id of BIOME_ORDER) {
      const cfg = BIOME_CONFIGS[id];
      const b = this.biomes[id];
      const { x0, x1, width } = this.getBiomeBounds(id);
      const isSelected = this.selectedBiome === id && this.screen === 'playing';

      // Selected biome warm golden glow arch along the crest (seamless horizon!)
      if (isSelected) {
        const cx = x0 + width * 0.5;
        const cy = this.getBiomeSurfaceY(id, 0.5) - 6;
        g.fillStyle(cfg.palette.accent, 0.14);
        g.fillEllipse(cx, cy, width * 0.88, 92 * spriteScale);
        g.lineStyle(2.5, 0xf6c453, 0.72);
        g.strokeEllipse(cx, cy + 4, width * 0.84, 72 * spriteScale);
      }

      // Far ridge silhouette
      g.fillStyle(cfg.palette.farHill, 0.72);
      g.beginPath();
      g.moveTo(x0, this.viewH);
      for (let i = 0; i <= 14; i++) {
        const u = i / 14;
        const px = x0 + u * width;
        const py = this.getBiomeSurfaceY(id, u) - 24 - Math.sin(u * Math.PI * 1.5 + 0.6) * 12;
        g.lineTo(px, py);
      }
      g.lineTo(x1, this.viewH);
      g.closePath();
      g.fillPath();

      // Mid dermal hill
      g.fillStyle(cfg.palette.midHill, 0.9);
      g.beginPath();
      g.moveTo(x0, this.viewH);
      for (let i = 0; i <= 16; i++) {
        const u = i / 16;
        const px = x0 + u * width;
        const py = this.getBiomeSurfaceY(id, u) - 6;
        g.lineTo(px, py);
      }
      g.lineTo(x1, this.viewH);
      g.closePath();
      g.fillPath();

      // Front epidermis layer
      g.fillStyle(cfg.palette.frontHill, 1);
      g.beginPath();
      g.moveTo(x0, this.viewH);
      for (let i = 0; i <= 16; i++) {
        const u = i / 16;
        const px = x0 + u * width;
        const py = this.getBiomeSurfaceY(id, u) + 18;
        g.lineTo(px, py);
      }
      g.lineTo(x1, this.viewH);
      g.closePath();
      g.fillPath();

      // Biome-specific vector landmarks!
      if (id === 'forearm') {
        // Sparse golden-amber hair spires & tiny salt crystals
        for (const u of [0.22, 0.55, 0.8]) {
          const pt = this.getBiomePoint(id, u);
          g.lineStyle(3, 0x7d3f18, 0.85);
          g.beginPath();
          g.moveTo(pt.x, pt.y + 4);
          g.lineTo(pt.x + 8, pt.y - 34 * spriteScale);
          g.strokePath();
        }
        for (const u of [0.34, 0.68]) {
          const pt = this.getBiomePoint(id, u);
          g.fillStyle(0xfff1d6, 0.8);
          g.fillTriangle(pt.x - 5, pt.y + 6, pt.x, pt.y - 4, pt.x + 5, pt.y + 6);
        }
      } else if (id === 'palm') {
        // Layered fingerprint dermal ridges
        g.lineStyle(2.5, cfg.palette.crestStroke, 0.32);
        for (let r = 0; r < 3; r++) {
          g.beginPath();
          for (let i = 0; i <= 16; i++) {
            const u = i / 16;
            const px = x0 + u * width;
            const py = this.getBiomeSurfaceY(id, u) + 26 + r * 14;
            if (i === 0) g.moveTo(px, py);
            else g.lineTo(px, py);
          }
          g.strokePath();
        }
      } else {
        // Scalp: lush golden-amber follicles & rich sebum pools
        for (const u of [0.18, 0.38, 0.62, 0.84]) {
          const pt = this.getBiomePoint(id, u);
          const sway = Math.sin(this.worldTime * 1.8 + u * 6) * 5;
          g.lineStyle(4, 0x5c2b10, 0.9);
          g.beginPath();
          g.moveTo(pt.x, pt.y + 8);
          g.lineTo(pt.x + sway, pt.y - 46 * spriteScale);
          g.strokePath();
          // Golden sebum droplet at follicle base
          g.fillStyle(0xf6c453, 0.72);
          g.fillCircle(pt.x, pt.y + 4, 5 * spriteScale);
        }
      }

      // Shimmering Lipid Barrier crest glow proportional to lipidBarrier %
      const barrierAlpha = Phaser.Math.Clamp(b.lipidBarrier / 100, 0.1, 0.95);
      g.lineStyle(3 + barrierAlpha * 4, 0xf6c453, barrierAlpha * 0.85);
      g.beginPath();
      for (let i = 0; i <= 16; i++) {
        const u = i / 16;
        const px = x0 + u * width;
        const py = this.getBiomeSurfaceY(id, u) - 6;
        if (i === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.strokePath();

      // Breach red flash overlay on affected biome
      if (b.breachFlash > 0.02) {
        ov.fillStyle(0xe04b5a, b.breachFlash * 0.28);
        ov.fillRect(x0, this.getSkyTopY(), width, this.viewH - this.getSkyTopY());
      }

      // Sector divider line
      if (id !== 'forearm') {
        g.lineStyle(1.5, 0xffe4b5, 0.2);
        g.lineBetween(x0, this.getSkyTopY() + 10, x0, base + 90);
      }

      // Biome world label & Lipid shield emblem
      const center = this.getBiomeCenter(id);
      const lbl = this.biomeLabels[id];
      lbl.setPosition(center.x, base + 28 * spriteScale);
      lbl.setFontSize(this.viewH < 460 ? '12px' : '15px');
      lbl.setColor(isSelected ? '#f6c453' : '#fff4df');

      const lipidIcon = this.lipidIcons[id];
      lipidIcon.setPosition(x0 + 26 * spriteScale, this.getBiomeSurfaceY(id, 0.1) + 26 * spriteScale);
      lipidIcon.setScale(0.14 * spriteScale * (0.7 + 0.3 * barrierAlpha));
      lipidIcon.setAlpha(b.lipidBarrier > 12 ? 0.35 + barrierAlpha * 0.65 : 0.12);

      // Enzyme Shield Dome & Orb
      const orb = this.enzymeOrbs[id];
      if (b.enzymeShieldTimer > 0) {
        const domeR = Math.min(width * 0.44, 155 * spriteScale);
        const pulse = 0.88 + Math.sin(this.worldTime * 5) * 0.12;
        ov.fillStyle(0x58c9b9, 0.16 * pulse);
        ov.fillCircle(center.x, center.y - 12, domeR);
        ov.lineStyle(3, 0x8ef2e3, 0.72 * pulse);
        ov.strokeCircle(center.x, center.y - 12, domeR);

        orb.setPosition(center.x, center.y - domeR * 0.65);
        orb.setScale(0.24 * spriteScale);
        orb.setAlpha(0.92);
        orb.setRotation(this.worldTime * 1.1);
      } else {
        orb.setAlpha(0);
      }
    }

    // Position & draw Sentinels
    for (const s of this.sentinels) {
      const pt = this.getBiomePoint(s.biome, s.u);
      const bob = Math.sin(s.bobPhase) * 4;
      const sx = pt.x;
      const sy = pt.y - 22 * spriteScale + bob + s.knockbackY;
      s.sprite.setPosition(sx, sy);
      s.sprite.setScale(0.21 * spriteScale);
      s.sprite.setFlipX(s.dir < 0);
      s.sprite.setAngle(s.stunTimer > 0 ? Math.sin(this.worldTime * 28) * 18 : Math.sin(s.bobPhase) * 4);

      if (s.stunTimer > 0) {
        s.sprite.setTint(0xff9b9b);
      } else {
        s.sprite.clearTint();
      }

      s.aura.setPosition(sx, sy);
      s.aura.setRadius((24 + Math.sin(s.bobPhase) * 2.5) * spriteScale);
      s.aura.setAlpha(s.stunTimer > 0 ? 0.04 : 0.18);
    }

    // Position & draw Invaders
    for (const inv of this.invaders) {
      const p = this.getInvaderWorldPos(inv);
      inv.sprite.setPosition(p.x, p.y);
      inv.sprite.setScale((inv.kind === 'fungus' ? 0.22 : 0.21) * spriteScale);
      inv.sprite.setAngle(Math.sin(inv.wobblePhase) * 10);

      if (inv.hitFlash > 0) {
        inv.sprite.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
      } else {
        inv.sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
      }

      const barW = 34 * spriteScale;
      const barY = p.y - 28 * spriteScale;
      inv.hpBarBg.setPosition(p.x, barY).setSize(barW + 2, 5);
      inv.hpBarFill
        .setPosition(p.x - barW / 2, barY)
        .setSize(Math.max(1, barW * (inv.hp / Math.max(1, inv.maxHp))), 3);
    }

    // Weather visual overlays
    if (this.weather.type === 'uv_heat') {
      const pulse = 0.1 + Math.sin(this.worldTime * 3.5) * 0.04;
      wg.fillStyle(0xff9a3c, pulse);
      wg.fillRect(0, 0, this.viewW, this.viewH);
      // Diagonal warm sunbeams
      wg.fillStyle(0xffe19c, 0.11);
      for (let i = 0; i < 4; i++) {
        const bx = ((i * 0.28 + 0.08) * this.viewW) + Math.sin(this.worldTime + i) * 18;
        wg.fillTriangle(bx, 0, bx + 95, 0, bx - 120, this.viewH);
      }
      wg.fillStyle(0xffd27d, 0.45);
      for (const p of this.weatherParticles) {
        wg.fillCircle(p.x, p.y, p.size);
      }
    } else if (this.weather.type === 'humidity_downpour') {
      wg.fillStyle(0x3a948a, 0.14);
      wg.fillRect(0, 0, this.viewW, this.viewH);
      wg.lineStyle(2, 0x9ef0e6, 0.48);
      for (const p of this.weatherParticles) {
        wg.lineBetween(p.x, p.y, p.x - 5, p.y + 16);
      }
    } else if (this.weather.type === 'wash_tide') {
      const waveY = base - 16 + Math.sin(this.worldTime * 6) * 8;
      wg.fillStyle(0x9ee7f5, 0.2);
      wg.fillRect(0, waveY - 26, this.viewW, 74);
      wg.lineStyle(4, 0xe8fbff, 0.65);
      wg.beginPath();
      for (let x = 0; x <= this.viewW; x += 24) {
        const y = waveY - 22 + Math.sin(x * 0.03 + this.worldTime * 8) * 7;
        if (x === 0) wg.moveTo(x, y);
        else wg.lineTo(x, y);
      }
      wg.strokePath();
      wg.fillStyle(0xffffff, 0.55);
      for (const p of this.weatherParticles) {
        wg.fillCircle(p.x, waveY + (p.y % 40) - 18, p.size * 1.4);
      }
    }
  }

  private getAvgAcidMantle(): number {
    return (
      (this.biomes.forearm.acidMantle +
        this.biomes.palm.acidMantle +
        this.biomes.scalp.acidMantle) /
      3
    );
  }

  public getSnapshot(): GameSnapshot {
    const f = this.biomes.forearm;
    const p = this.biomes.palm;
    const s = this.biomes.scalp;

    return {
      screen: this.screen,
      paused: this.paused,
      round: this.round,
      maxRounds: ROUNDS.length,
      endless: this.endless,
      roundElapsed: this.roundElapsed,
      roundDuration: this.roundDuration,
      score: Math.floor(this.score),
      lives: Math.round(this.integrity),
      integrity: this.integrity,
      bioEnergy: this.bioEnergy,
      bioIncomePerSec: this.bioIncomePerSec,
      selectedBiome: this.selectedBiome,
      avgPh: (f.ph + p.ph + s.ph) / 3,
      avgSebum: (f.sebum + p.sebum + s.sebum) / 3,
      avgFlora: (f.flora + p.flora + s.flora) / 3,
      avgAcidMantle: this.getAvgAcidMantle(),
      breachesSuffered: this.breachesSuffered,
      invadersRepelled: this.invadersRepelled,
      weather: { ...this.weather },
      biomes: {
        forearm: { ...f },
        palm: { ...p },
        scalp: { ...s },
      },
      upgrades: { ...this.upgrades },
      upgradeChoices: [...this.upgradeChoices],
      shieldCooldown: this.shieldCooldown,
      actionCosts: this.getActionCosts(),
      player: {
        selectedBiome: this.selectedBiome,
        bioEnergy: Math.floor(this.bioEnergy),
        sentinelsTotal: this.sentinels.length,
      },
    };
  }

  private emitSnapshot(): void {
    const snap = this.getSnapshot();
    if (window.game) {
      window.game.state = snap;
    }
    gameEvents.emit('snapshot', snap);
  }
}
