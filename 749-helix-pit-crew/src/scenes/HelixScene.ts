import Phaser from 'phaser';
import { AudioController } from '../audioManager';
import { GAME_CONFIG, TOOL_ORDER, TOOLS } from '../config';
import {
  DamageKind,
  DamageNode,
  EnergyPulse,
  GameStateSnapshot,
  GameStats,
  HazardState,
  RayStrike,
  RepairBotEntity,
  ScreenState,
  ToolId,
} from '../types';
import { HudController } from '../ui';

interface ParticleSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: number;
}

interface FloatingLabel {
  x: number;
  y: number;
  vy: number;
  life: number;
  maxLife: number;
  textObj: Phaser.GameObjects.Text;
}

export class HelixScene extends Phaser.Scene {
  private audio!: AudioController;
  private hud!: HudController;
  private onPersistRecord!: (score: number, cycle: number, repairs: number) => void;

  private screen: ScreenState = 'title';
  private paused = false;

  // Layout metrics
  private viewW = 1280;
  private viewH = 720;
  private helixY = 360;
  private helixAmp = 96;
  private helixFreq = 0.0115;
  private gateX = 165;
  private dockX = 110;
  private dockY = 600;

  // Display objects
  private bgTile!: Phaser.GameObjects.TileSprite;
  private helixGfx!: Phaser.GameObjects.Graphics;
  private fxGfx!: Phaser.GameObjects.Graphics;
  private overlayGfx!: Phaser.GameObjects.Graphics;
  private gateSprite!: Phaser.GameObjects.Image;
  private reticleGfx!: Phaser.GameObjects.Graphics;

  // Simulation state
  private simTime = 0;
  private scrollOffset = 0;
  private nextEntityId = 1;
  private activeTool: ToolId = 'excision';
  private spawnTimer = 0.8;
  private pulseSpawnTimer = 0.25;
  private alarmJitterTimer = 0;

  private damages: DamageNode[] = [];
  private bots: RepairBotEntity[] = [];
  private rays: RayStrike[] = [];
  private pulses: EnergyPulse[] = [];
  private sparks: ParticleSpark[] = [];
  private floatingLabels: FloatingLabel[] = [];

  private stats!: GameStats;
  private hazards!: HazardState;
  private savedHighScore = 0;

  // Gamepad virtual cursor
  private padCursorX = 640;
  private padCursorY = 360;
  private padActive = false;
  private padPrevButtons: boolean[] = [];

  private hudSyncAcc = 0;

  constructor() {
    super({ key: 'HelixScene' });
  }

  configure(
    audio: AudioController,
    hud: HudController,
    initialHighScore: number,
    onPersistRecord: (score: number, cycle: number, repairs: number) => void,
  ): void {
    this.audio = audio;
    this.hud = hud;
    this.savedHighScore = initialHighScore;
    this.onPersistRecord = onPersistRecord;
  }

  preload(): void {
    this.load.image('cell_backdrop', 'assets/backgrounds/cell_backdrop.png');
    this.load.image('bot_excision', 'assets/sprites/bot_excision.png');
    this.load.image('bot_plasma', 'assets/sprites/bot_plasma.png');
    this.load.image('bot_ligase', 'assets/sprites/bot_ligase.png');
    this.load.image('mitosis_gate', 'assets/sprites/mitosis_gate.png');
  }

  create(): void {
    this.viewW = this.scale.width;
    this.viewH = this.scale.height;

    // 1. Parallax cellular backdrop
    this.bgTile = this.add.tileSprite(0, 0, this.viewW, this.viewH, 'cell_backdrop');
    this.bgTile.setOrigin(0, 0);
    this.bgTile.setDepth(0);

    // 2. Main luminous DNA helix layer
    this.helixGfx = this.add.graphics().setDepth(10);

    // 3. Mitosis Checkpoint Gate pylon
    this.gateSprite = this.add.image(this.gateX, this.helixY, 'mitosis_gate');
    this.gateSprite.setDepth(15);

    // 4. Particles, rays, shields, progress rings
    this.fxGfx = this.add.graphics().setDepth(25);

    // 5. Solar flare & alarm screen overlays
    this.overlayGfx = this.add.graphics().setDepth(40);

    // 6. Gamepad targeting reticle
    this.reticleGfx = this.add.graphics().setDepth(45);

    this.resetRunState();
    this.layout(this.viewW, this.viewH);

    // Bind input listeners
    this.input.on('pointerdown', this.handlePointerDown, this);
    this.input.keyboard?.on('keydown', this.handleKeyDown, this);

    this.scale.on('resize', this.handleResize, this);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.handleResize, this);
      this.input.off('pointerdown', this.handlePointerDown, this);
      this.input.keyboard?.off('keydown', this.handleKeyDown, this);
      this.clearEntities();
    });

    // Enable title CTA now that scene is fully ready
    this.hud.setReady(this.savedHighScore);
    this.hud.setScreen('title', this.stats);
  }

  private clearEntities(): void {
    for (const bot of this.bots) {
      bot.sprite.destroy();
    }
    this.bots = [];
    for (const fl of this.floatingLabels) {
      fl.textObj.destroy();
    }
    this.floatingLabels = [];
    this.damages = [];
    this.rays = [];
    this.pulses = [];
    this.sparks = [];
  }

  private resetRunState(): void {
    this.clearEntities();
    this.simTime = 0;
    this.scrollOffset = 0;
    this.activeTool = 'excision';
    this.spawnTimer = 0.7;
    this.pulseSpawnTimer = 0.2;
    this.alarmJitterTimer = 0;
    this.paused = false;

    this.stats = {
      score: 0,
      highScore: this.savedHighScore,
      integrity: GAME_CONFIG.initialIntegrity,
      displayIntegrity: GAME_CONFIG.initialIntegrity,
      cycle: 1,
      cycleTimeLeft: GAME_CONFIG.cycleDurationBase,
      cycleDuration: GAME_CONFIG.cycleDurationBase,
      repairedCount: 0,
      mutationsCount: 0,
      streak: 0,
      bestStreak: 0,
    };

    this.hazards = {
      alarmTimer: 0,
      alarmCooldown: 14,
      flarePhase: 'none',
      flareTimer: 0,
      flareIntensity: 0,
      shieldActive: false,
      shieldTimer: 0,
      heat: 10,
      overheated: false,
      ventCooldown: 0,
      nextHazardCooldown: 11,
    };
  }

  private handleResize(gameSize: Phaser.Structs.Size): void {
    this.layout(gameSize.width, gameSize.height);
  }

  private layout(w: number, h: number): void {
    this.viewW = Math.max(320, w);
    this.viewH = Math.max(240, h);

    if (this.bgTile) {
      this.bgTile.setSize(this.viewW, this.viewH);
      const scaleY = this.viewH / 1024;
      this.bgTile.setTileScale(scaleY, scaleY);
    }

    this.helixY = this.viewH * 0.49;
    this.helixAmp = Phaser.Math.Clamp(this.viewH * 0.145, 48, 110);
    this.helixFreq = 0.0115 * (1280 / Math.max(640, this.viewW));
    this.gateX = Phaser.Math.Clamp(this.viewW * 0.125, 72, 180);
    this.dockX = this.viewW * 0.32;
    this.dockY = this.viewH - 70;

    if (this.gateSprite) {
      const targetGateH = Math.min(this.viewH * 0.62, this.helixAmp * 3.3);
      const s = targetGateH / 512;
      this.gateSprite.setPosition(this.gateX, this.helixY);
      this.gateSprite.setScale(s);
    }

    this.padCursorX = Phaser.Math.Clamp(this.padCursorX, this.gateX + 40, this.viewW - 40);
    this.padCursorY = Phaser.Math.Clamp(this.padCursorY, 80, this.viewH - 90);
  }

  // Public API called by UI & window.game
  startGame(): void {
    this.audio.unlockAndStartBgm();
    this.audio.playSelect();
    this.resetRunState();
    this.screen = 'playing';
    this.hud.setScreen('playing', this.stats);
    this.hud.hideAlert();
    this.hud.updateHud(this.stats, this.activeTool, this.hazards);

    // Spawn an immediate first UV dimer so action starts right away
    this.spawnDamage('dimer', this.viewW * 0.78);
  }

  selectTool(tool: ToolId): void {
    if (this.screen !== 'playing') return;
    this.audio.unlockAndStartBgm();
    this.activeTool = tool;
    this.audio.playSelect();
    this.hud.updateHud(this.stats, this.activeTool, this.hazards);
  }

  triggerShield(): void {
    if (this.screen !== 'playing') return;
    this.audio.unlockAndStartBgm();
    if (this.hazards.shieldActive) return;

    this.hazards.shieldActive = true;
    this.hazards.shieldTimer = GAME_CONFIG.shieldDuration;
    this.audio.playShield();

    if (this.hazards.flarePhase === 'active' || this.hazards.flarePhase === 'warning') {
      const wasActive = this.hazards.flarePhase === 'active';
      this.hazards.flarePhase = 'none';
      this.hazards.flareTimer = 0;
      const bonus = GAME_CONFIG.flareBlockScore;
      this.stats.score += bonus;
      this.stats.highScore = Math.max(this.stats.highScore, this.stats.score);
      this.spawnFloatingText(
        this.viewW * 0.5,
        this.helixY - this.helixAmp - 30,
        wasActive ? `SOLAR FLARE SHIELDED! +${bonus}` : `PREEMPTIVE SHIELD! +${bonus}`,
        '#38e2ff',
      );
      this.hud.showAlert('SOLAR FLARE DEFLECTED!', 'success', 1800);
      this.emitBurst(this.viewW * 0.5, this.helixY, 0x38e2ff, 22);
    } else {
      this.spawnFloatingText(this.viewW * 0.5, this.helixY - this.helixAmp - 24, 'CORE SHIELD ONLINE', '#38e2ff');
    }
    this.hud.updateHud(this.stats, this.activeTool, this.hazards);
  }

  tapThermalVent(): void {
    if (this.screen !== 'playing') return;
    this.audio.unlockAndStartBgm();

    const wasOverheated = this.hazards.overheated;
    this.hazards.heat = Math.max(0, this.hazards.heat - GAME_CONFIG.ventTapCoolAmount);
    this.audio.playVent(this.hazards.heat / 100);

    // Spray cyan coolant steam particles from bottom-right vent area
    for (let i = 0; i < 14; i++) {
      this.sparks.push({
        x: this.viewW - 110 + Phaser.Math.Between(-35, 35),
        y: this.viewH - 75,
        vx: Phaser.Math.Between(-140, 60),
        vy: Phaser.Math.Between(-280, -110),
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7,
        size: 4 + Math.random() * 5,
        color: 0x7ef3ff,
      });
    }

    if (wasOverheated && this.hazards.heat <= GAME_CONFIG.overheatRecoverThreshold) {
      this.hazards.overheated = false;
      this.stats.score += GAME_CONFIG.coolantBonusScore;
      this.stats.highScore = Math.max(this.stats.highScore, this.stats.score);
      this.spawnFloatingText(
        this.viewW * 0.68,
        this.helixY + this.helixAmp + 28,
        `CORE COOLED! +${GAME_CONFIG.coolantBonusScore}`,
        '#7ef3ff',
      );
      this.hud.showAlert('THERMAL CORE STABILIZED', 'success', 1600);
    }

    this.hud.updateHud(this.stats, this.activeTool, this.hazards);
  }

  triggerHazardForTest(kind: 'alarm' | 'flare' | 'heat'): void {
    if (this.screen !== 'playing') return;
    if (kind === 'alarm') this.triggerCellularAlarm();
    if (kind === 'flare') this.triggerSolarFlare();
    if (kind === 'heat') this.triggerThermalSurge();
  }

  pause(): void {
    this.paused = true;
  }

  resume(): void {
    this.paused = false;
  }

  sim(seconds: number): void {
    const dt = 1 / 60;
    const steps = Math.max(1, Math.round(seconds / dt));
    for (let i = 0; i < steps; i++) {
      this.stepSimulation(dt);
    }
    this.renderScene();
    this.hud.updateHud(this.stats, this.activeTool, this.hazards);
  }

  getStateSnapshot(): GameStateSnapshot {
    return {
      screen: this.screen,
      score: Math.floor(this.stats.score),
      highScore: Math.floor(this.stats.highScore),
      lives: Math.ceil(this.stats.integrity / 20),
      integrity: Math.round(this.stats.integrity),
      cycle: this.stats.cycle,
      cycleTimeLeft: Math.round(this.stats.cycleTimeLeft * 10) / 10,
      activeTool: this.activeTool,
      repairedCount: this.stats.repairedCount,
      mutationsCount: this.stats.mutationsCount,
      heat: Math.round(this.hazards.heat),
      overheated: this.hazards.overheated,
      flarePhase: this.hazards.flarePhase,
      alarmActive: this.hazards.alarmTimer > 0,
      activeDamageCount: this.damages.filter((d) => !d.repaired && !d.missed).length,
      player: {
        x: Math.round(this.padActive ? this.padCursorX : this.dockX),
        y: Math.round(this.padActive ? this.padCursorY : this.dockY),
        activeTool: this.activeTool,
      },
    };
  }

  // Input handlers
  private handleKeyDown(event: KeyboardEvent): void {
    if (this.screen === 'title' && (event.code === 'Space' || event.code === 'Enter')) {
      event.preventDefault();
      this.startGame();
      return;
    }
    if (this.screen === 'gameover' && (event.code === 'Space' || event.code === 'Enter')) {
      event.preventDefault();
      this.startGame();
      return;
    }
    if (this.screen !== 'playing') return;

    if (event.key === '1') this.selectTool('excision');
    else if (event.key === '2') this.selectTool('plasma');
    else if (event.key === '3') this.selectTool('ligase');
    else if (event.code === 'Space') {
      event.preventDefault();
      this.triggerShield();
    } else if (event.key === 'v' || event.key === 'V' || event.key === 'e' || event.key === 'E') {
      this.tapThermalVent();
    }
  }

  private handlePointerDown(pointer: Phaser.Input.Pointer): void {
    if (this.screen !== 'playing') return;
    this.audio.unlockAndStartBgm();
    this.tryDispatchAt(pointer.x, pointer.y, pointer.wasTouch);
  }

  private tryDispatchAt(px: number, py: number, isTouch: boolean): void {
    // Ignore clicks in top or bottom HUD bands
    if (py < 68 || py > this.viewH - 76) return;

    const hitRadius = isTouch ? 76 : 62;
    let best: DamageNode | null = null;
    let bestDist = hitRadius;

    for (const d of this.damages) {
      if (d.repaired || d.missed || d.assignedBotId !== null) continue;
      const dy = this.getDamageWorldY(d);
      const dist = Phaser.Math.Distance.Between(px, py, d.x, dy);
      if (dist < bestDist) {
        bestDist = dist;
        best = d;
      }
    }

    if (!best) return;

    const toolCfg = TOOLS[this.activeTool];
    const duration = best.kind === 'dimer' ? toolCfg.dimerDuration : toolCfg.breakDuration;

    if (duration <= 0) {
      // Wrong tool feedback (e.g. Plasma Cutter on Double-Strand Break)
      this.audio.playWrongTool();
      this.spawnFloatingText(best.x, this.getDamageWorldY(best) - 28, 'USE LIGASE [3]!', '#ff6b35');
      this.emitBurst(best.x, this.getDamageWorldY(best), 0xff6b35, 8);
      return;
    }

    // Dispatch repair bot!
    const botId = this.nextEntityId++;
    best.assignedBotId = botId;
    best.duration = duration;

    const toolIdx = TOOL_ORDER.indexOf(this.activeTool);
    const startX = this.viewW * (0.16 + toolIdx * 0.12);
    const startY = this.viewH - 76;

    const sprite = this.add.sprite(startX, startY, toolCfg.spriteKey);
    sprite.setDepth(22);
    const targetSize = this.activeTool === 'plasma' ? 54 : 52;
    sprite.setScale(targetSize / 256);

    const bot: RepairBotEntity = {
      id: botId,
      tool: this.activeTool,
      targetDamageId: best.id,
      x: startX,
      y: startY,
      startX,
      startY,
      state: 'flying',
      flightT: 0,
      workTimer: 0,
      sprite,
      trail: [],
    };
    this.bots.push(bot);
    this.audio.playDispatch(toolIdx);

    // Add core heat
    this.hazards.heat = Math.min(100, this.hazards.heat + toolCfg.heatCost);
    if (this.hazards.heat >= GAME_CONFIG.overheatThreshold && !this.hazards.overheated) {
      this.hazards.overheated = true;
      this.hud.showAlert('CORE OVERHEAT! TAP THERMAL VENT!', 'heat', 3200);
      this.audio.playAlarm();
    }

    this.hud.updateHud(this.stats, this.activeTool, this.hazards);
  }

  private pollGamepad(dt: number): void {
    const pads = navigator.getGamepads?.();
    if (!pads) return;
    const pad = pads[0];
    if (!pad) return;

    const ax = Math.abs(pad.axes[0] ?? 0) > 0.18 ? pad.axes[0] : 0;
    const ay = Math.abs(pad.axes[1] ?? 0) > 0.18 ? pad.axes[1] : 0;
    if (ax !== 0 || ay !== 0) {
      this.padActive = true;
      this.padCursorX = Phaser.Math.Clamp(this.padCursorX + ax * 540 * dt, this.gateX + 20, this.viewW - 30);
      this.padCursorY = Phaser.Math.Clamp(this.padCursorY + ay * 420 * dt, 76, this.viewH - 86);
    }

    const pressed = (idx: number): boolean => {
      const now = Boolean(pad.buttons[idx]?.pressed);
      const prev = Boolean(this.padPrevButtons[idx]);
      this.padPrevButtons[idx] = now;
      return now && !prev;
    };

    if (this.screen === 'title' || this.screen === 'gameover') {
      if (pressed(0) || pressed(9)) this.startGame();
      return;
    }

    if (pressed(0)) this.tryDispatchAt(this.padCursorX, this.padCursorY, true); // A
    if (pressed(4)) {
      // LB
      const idx = (TOOL_ORDER.indexOf(this.activeTool) + TOOL_ORDER.length - 1) % TOOL_ORDER.length;
      this.selectTool(TOOL_ORDER[idx]);
    }
    if (pressed(5)) {
      // RB
      const idx = (TOOL_ORDER.indexOf(this.activeTool) + 1) % TOOL_ORDER.length;
      this.selectTool(TOOL_ORDER[idx]);
    }
    if (pressed(2) || pressed(6) || pressed(7)) this.triggerShield(); // X / LT / RT
    if (pressed(1)) this.tapThermalVent(); // B
  }

  update(_time: number, delta: number): void {
    if (this.paused) return;
    const dt = Math.min(delta / 1000, 0.05);
    this.pollGamepad(dt);
    this.stepSimulation(dt);
    this.renderScene();

    this.hudSyncAcc += dt;
    if (this.screen === 'playing' && this.hudSyncAcc >= 0.05) {
      this.hudSyncAcc = 0;
      this.hud.updateHud(this.stats, this.activeTool, this.hazards);
    }
  }

  private getCurrentScrollSpeed(): number {
    const scaleFactor = this.viewW / 1280;
    const base = Math.min(
      GAME_CONFIG.maxScrollSpeed,
      GAME_CONFIG.baseScrollSpeed + (this.stats.cycle - 1) * 18,
    );
    return base * Math.max(0.65, scaleFactor);
  }

  private stepSimulation(dt: number): void {
    this.simTime += dt;
    const scrollSpeed = this.screen === 'playing' ? this.getCurrentScrollSpeed() : 75;
    this.scrollOffset += scrollSpeed * dt;

    if (this.bgTile) {
      this.bgTile.tilePositionX += scrollSpeed * 0.28 * dt;
    }

    // Spawn luminous energy pulses along helix strands (active in both title attract & playing!)
    this.pulseSpawnTimer -= dt;
    if (this.pulseSpawnTimer <= 0) {
      this.pulseSpawnTimer = 0.32 + Math.random() * 0.35;
      this.pulses.push({
        x: this.viewW + 20,
        strand: Math.random() < 0.5 ? 0 : 1,
        speed: scrollSpeed * (1.8 + Math.random() * 0.8),
        color: Math.random() < 0.5 ? 0x38e2ff : 0xff3db8,
      });
    }
    for (let i = this.pulses.length - 1; i >= 0; i--) {
      this.pulses[i].x -= this.pulses[i].speed * dt;
      if (this.pulses[i].x < -30) this.pulses.splice(i, 1);
    }

    // Update particles & floating labels
    this.updateSparks(dt);
    this.updateFloatingLabels(dt);
    this.updateRays(dt);

    if (this.screen !== 'playing') return;

    // Smoothly lerp displayIntegrity toward real integrity for the signature smooth bar fill
    const diff = this.stats.integrity - this.stats.displayIntegrity;
    this.stats.displayIntegrity += diff * Math.min(1, dt * 8.5);

    // Mitosis Cycle Countdown
    this.stats.cycleTimeLeft -= dt;
    if (this.stats.cycleTimeLeft <= 0) {
      this.completeMitosisCycle();
    }

    // Spawn incoming UV & Cosmic Ray damage
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      const interval = Math.max(1.15, 2.55 - (this.stats.cycle - 1) * 0.22);
      this.spawnTimer = interval * (0.82 + Math.random() * 0.36);
      const breakChance = Math.min(0.48, 0.26 + (this.stats.cycle - 1) * 0.05);
      const kind: DamageKind = Math.random() < breakChance ? 'break' : 'dimer';
      this.spawnDamage(kind, this.viewW * (0.76 + Math.random() * 0.16));
    }

    // Update hazards
    this.updateHazards(dt);

    // Move damage nodes along scrolling helix toward Mitosis Gate
    for (let i = this.damages.length - 1; i >= 0; i--) {
      const d = this.damages[i];
      d.x -= scrollSpeed * dt;
      d.pulseTimer += dt;

      if (!d.repaired && !d.missed && d.x <= this.gateX + 18) {
        d.missed = true;
        this.onDamageBreachedGate(d);
      }

      if (d.repaired || d.missed) {
        if (d.x < -80 || d.repaired) {
          this.damages.splice(i, 1);
        }
      }
    }

    // Update dispatched repair bots
    this.updateBots(dt);
  }

  private spawnDamage(kind: DamageKind, targetX: number): void {
    const phase = (targetX + this.scrollOffset) * this.helixFreq;
    const strandSign = kind === 'dimer' ? 0 : Math.random() < 0.5 ? 1 : -1;
    const yOffset = strandSign === 0 ? 0 : Math.sin(phase) * this.helixAmp * 0.65 * strandSign;

    const node: DamageNode = {
      id: this.nextEntityId++,
      kind,
      x: targetX,
      yOffset,
      phaseOffset: Math.random() * Math.PI * 2,
      assignedBotId: null,
      progress: 0,
      duration: 1.2,
      repaired: false,
      missed: false,
      pulseTimer: 0,
      warningFlash: 0,
    };
    this.damages.push(node);

    const targetY = this.getDamageWorldY(node);
    this.rays.push({
      kind,
      startX: targetX + (kind === 'dimer' ? 120 : -90),
      startY: -20,
      targetX,
      targetY,
      life: 0.42,
      maxLife: 0.42,
    });

    this.emitBurst(targetX, targetY, kind === 'dimer' ? 0xffb830 : 0xff3b5c, 10);
  }

  private getDamageWorldY(d: DamageNode): number {
    const wave = Math.sin((d.x + this.scrollOffset) * this.helixFreq);
    if (d.kind === 'dimer') {
      return this.helixY + wave * this.helixAmp * 0.32;
    }
    return this.helixY + wave * this.helixAmp * 0.72;
  }

  private updateBots(dt: number): void {
    const overheatSpeedMult = this.hazards.overheated ? 0.55 : 1.0;

    for (let i = this.bots.length - 1; i >= 0; i--) {
      const bot = this.bots[i];
      const target = this.damages.find((d) => d.id === bot.targetDamageId);

      if (bot.state === 'flying') {
        if (!target || target.missed || target.repaired) {
          bot.state = 'returning';
          bot.flightT = 0;
          bot.startX = bot.x;
          bot.startY = bot.y;
          continue;
        }
        bot.flightT += dt * 3.1 * overheatSpeedMult;
        const t = Math.min(1, bot.flightT);
        const ease = 1 - Math.pow(1 - t, 3);
        const tx = target.x;
        const ty = this.getDamageWorldY(target);
        const arcY = Math.sin(t * Math.PI) * -55;
        const prevX = bot.x;
        const prevY = bot.y;
        bot.x = Phaser.Math.Linear(bot.startX, tx, ease);
        bot.y = Phaser.Math.Linear(bot.startY, ty, ease) + arcY;
        bot.sprite.setPosition(bot.x, bot.y);
        bot.sprite.setRotation(Math.atan2(bot.y - prevY, bot.x - prevX));

        bot.trail.push({ x: bot.x, y: bot.y });
        if (bot.trail.length > 10) bot.trail.shift();

        if (t >= 1) {
          bot.state = 'working';
          bot.workTimer = 0;
        }
      } else if (bot.state === 'working') {
        if (!target || target.missed) {
          bot.state = 'returning';
          bot.flightT = 0;
          bot.startX = bot.x;
          bot.startY = bot.y;
          continue;
        }

        const tx = target.x;
        const ty = this.getDamageWorldY(target);
        const orbitAngle = this.simTime * 8;
        bot.x = tx + Math.cos(orbitAngle) * 18;
        bot.y = ty + Math.sin(orbitAngle) * 14;
        bot.sprite.setPosition(bot.x, bot.y);
        bot.sprite.setRotation(Math.atan2(ty - bot.y, tx - bot.x));

        bot.workTimer += dt * overheatSpeedMult;
        target.progress = Math.min(1, bot.workTimer / Math.max(0.25, target.duration));

        // Emit snipping / plasma / welding sparks
        if (Math.random() < 0.45) {
          this.sparks.push({
            x: tx + Phaser.Math.Between(-8, 8),
            y: ty + Phaser.Math.Between(-8, 8),
            vx: Phaser.Math.Between(-90, 90),
            vy: Phaser.Math.Between(-90, 90),
            life: 0.25,
            maxLife: 0.25,
            size: 2.5 + Math.random() * 2.5,
            color: TOOLS[bot.tool].color,
          });
        }

        if (target.progress >= 1) {
          this.completeRepair(target, bot);
          bot.state = 'returning';
          bot.flightT = 0;
          bot.startX = bot.x;
          bot.startY = bot.y;
        }
      } else if (bot.state === 'returning') {
        bot.flightT += dt * 2.4;
        const t = Math.min(1, bot.flightT);
        bot.x = Phaser.Math.Linear(bot.startX, this.dockX, t);
        bot.y = Phaser.Math.Linear(bot.startY, this.viewH + 40, t * t);
        bot.sprite.setPosition(bot.x, bot.y);
        bot.sprite.setAlpha(1 - t);
        if (t >= 1) {
          bot.sprite.destroy();
          this.bots.splice(i, 1);
        }
      }
    }
  }

  private completeRepair(target: DamageNode, bot: RepairBotEntity): void {
    target.repaired = true;
    const toolCfg = TOOLS[bot.tool];

    this.stats.repairedCount += 1;
    this.stats.streak += 1;
    this.stats.bestStreak = Math.max(this.stats.bestStreak, this.stats.streak);

    const mult = Math.min(5, 1 + Math.floor(this.stats.streak / 3));
    const basePts = target.kind === 'dimer' ? GAME_CONFIG.dimerScore : GAME_CONFIG.breakScore;
    const speedBonus = bot.tool === 'plasma' && target.kind === 'dimer' ? 40 : 0;
    const gained = (basePts + speedBonus) * mult;
    this.stats.score += gained;
    this.stats.highScore = Math.max(this.stats.highScore, this.stats.score);

    // Smooth genome integrity boost + upward-pitch chime!
    this.stats.integrity = Math.min(100, this.stats.integrity + toolCfg.healBonus);
    this.audio.playRepairComplete(this.stats.streak, this.stats.integrity / 100);

    const wy = this.getDamageWorldY(target);
    this.emitBurst(target.x, wy, 0x2eff9c, 18);
    this.spawnFloatingText(
      target.x,
      wy - 22,
      speedBonus > 0 ? `PLASMA SNIP! +${gained}` : `PATCHED! +${gained}`,
      '#2eff9c',
    );

    if (navigator.vibrate) {
      try {
        navigator.vibrate(12);
      } catch {
        // ignore unsupported vibration errors
      }
    }
  }

  private onDamageBreachedGate(d: DamageNode): void {
    const penalty =
      d.kind === 'dimer' ? GAME_CONFIG.dimerMutationPenalty : GAME_CONFIG.breakMutationPenalty;
    this.stats.integrity = Math.max(0, this.stats.integrity - penalty);
    this.stats.mutationsCount += 1;
    this.stats.streak = 0;

    this.audio.playMutation();
    this.cameras.main.shake(220, 0.01);

    const wy = this.getDamageWorldY(d);
    this.emitBurst(this.gateX + 10, wy, 0xff3b5c, 22);
    this.spawnFloatingText(this.gateX + 55, wy - 20, `MUTATION! -${penalty}%`, '#ff3b5c');

    if (this.stats.integrity <= 0) {
      this.triggerGameOver();
    }
  }

  private completeMitosisCycle(): void {
    this.stats.cycle += 1;
    this.stats.cycleDuration = GAME_CONFIG.cycleDurationBase + Math.min(18, (this.stats.cycle - 1) * 3);
    this.stats.cycleTimeLeft = this.stats.cycleDuration;
    this.stats.score += GAME_CONFIG.cycleBonusScore;
    this.stats.highScore = Math.max(this.stats.highScore, this.stats.score);
    this.stats.integrity = Math.min(100, this.stats.integrity + 14);

    this.audio.playCycleComplete();
    this.hud.showAlert(`MITOSIS CYCLE ${this.stats.cycle - 1} COMPLETE! +${GAME_CONFIG.cycleBonusScore}`, 'success', 2600);
    this.emitBurst(this.gateX + 20, this.helixY, 0x38e2ff, 28);
    this.onPersistRecord(this.stats.highScore, this.stats.cycle, this.stats.repairedCount);
  }

  private triggerGameOver(): void {
    this.screen = 'gameover';
    this.stats.highScore = Math.max(this.stats.highScore, this.stats.score);
    this.savedHighScore = this.stats.highScore;
    this.onPersistRecord(this.stats.highScore, this.stats.cycle, this.stats.repairedCount);
    this.hud.hideAlert();
    this.hud.setScreen('gameover', this.stats);
  }

  private updateHazards(dt: number): void {
    // Passive cooling when not overheated
    if (!this.hazards.overheated) {
      this.hazards.heat = Math.max(0, this.hazards.heat - GAME_CONFIG.heatPassiveCoolRate * dt);
    } else {
      // Slow passive cool even when overheated so player isn't softlocked, but tapping Vent is much faster
      this.hazards.heat = Math.max(0, this.hazards.heat - 2.0 * dt);
      if (this.hazards.heat <= GAME_CONFIG.overheatRecoverThreshold) {
        this.hazards.overheated = false;
      }
    }

    // Core Shield timer
    if (this.hazards.shieldActive) {
      this.hazards.shieldTimer -= dt;
      if (this.hazards.shieldTimer <= 0) {
        this.hazards.shieldActive = false;
      }
    }

    // Cellular Alarm countdown & tool scramble jitter
    if (this.hazards.alarmTimer > 0) {
      this.hazards.alarmTimer -= dt;
      this.alarmJitterTimer -= dt;
      if (this.alarmJitterTimer <= 0) {
        this.alarmJitterTimer = 1.45;
        const others = TOOL_ORDER.filter((t) => t !== this.activeTool);
        this.activeTool = others[Math.floor(Math.random() * others.length)];
      }
      if (this.hazards.alarmTimer <= 0) {
        this.hud.showAlert('TOOL CONTROLS RESTORED', 'success', 1400);
      }
    }

    // Solar Flare progression
    if (this.hazards.flarePhase === 'warning') {
      this.hazards.flareTimer -= dt;
      this.hazards.flareIntensity = Phaser.Math.Clamp(this.hazards.flareIntensity + dt * 0.25, 0, 0.35);
      if (this.hazards.flareTimer <= 0) {
        this.hazards.flarePhase = 'active';
        this.hazards.flareTimer = 7.0;
        this.audio.playFlare();
        this.hud.showAlert('SOLAR FLARE! ENGAGE CORE SHIELD!', 'flare', 4500);
      }
    } else if (this.hazards.flarePhase === 'active') {
      this.hazards.flareTimer -= dt;
      this.hazards.flareIntensity = Phaser.Math.Clamp(this.hazards.flareIntensity + dt * 0.9, 0, 0.88);
      if (this.hazards.flareTimer <= 0) {
        this.hazards.flarePhase = 'none';
      }
    } else {
      this.hazards.flareIntensity = Math.max(0, this.hazards.flareIntensity - dt * 2.2);
    }

    // Periodic dynamic hazard director
    this.hazards.nextHazardCooldown -= dt;
    if (this.hazards.nextHazardCooldown <= 0) {
      const baseWait = Math.max(9.5, 16.5 - (this.stats.cycle - 1) * 1.3);
      this.hazards.nextHazardCooldown = baseWait + Math.random() * 4.5;

      const roll = Math.random();
      if (roll < 0.36 && this.hazards.alarmTimer <= 0) {
        this.triggerCellularAlarm();
      } else if (roll < 0.72 && this.hazards.flarePhase === 'none') {
        this.triggerSolarFlare();
      } else {
        this.triggerThermalSurge();
      }
    }
  }

  private triggerCellularAlarm(): void {
    this.hazards.alarmTimer = GAME_CONFIG.alarmDuration;
    this.alarmJitterTimer = 0.2;
    this.cameras.main.shake(380, 0.012);
    this.audio.playAlarm();
    this.hud.showAlert('CELLULAR ALARM! TOOLS SCRAMBLED!', 'alarm', 4200);
  }

  private triggerSolarFlare(): void {
    this.hazards.flarePhase = 'warning';
    this.hazards.flareTimer = GAME_CONFIG.flareWarningDuration;
    this.audio.playFlare();
    this.hud.showAlert('SOLAR FLARE INCOMING! READY CORE SHIELD!', 'flare', 2600);
  }

  private triggerThermalSurge(): void {
    this.hazards.heat = Math.min(100, this.hazards.heat + 52);
    if (this.hazards.heat >= GAME_CONFIG.overheatThreshold) {
      this.hazards.overheated = true;
    }
    this.audio.playAlarm();
    this.hud.showAlert('THERMAL SURGE! TAP COOLING VENT!', 'heat', 3200);
  }

  private emitBurst(x: number, y: number, color: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 65 + Math.random() * 175;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0.35 + Math.random() * 0.28,
        maxLife: 0.63,
        size: 2.5 + Math.random() * 3.5,
        color,
      });
    }
  }

  private spawnFloatingText(x: number, y: number, text: string, color: string): void {
    const textObj = this.add.text(x, y, text, {
      fontFamily: '"Chakra Petch", sans-serif',
      fontSize: '15px',
      fontStyle: 'bold',
      color,
      stroke: '#030816',
      strokeThickness: 4,
    });
    textObj.setOrigin(0.5, 0.5).setDepth(35);
    this.floatingLabels.push({
      x,
      y,
      vy: -42,
      life: 1.05,
      maxLife: 1.05,
      textObj,
    });
  }

  private updateSparks(dt: number): void {
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= 0.94;
      s.vy *= 0.94;
      s.life -= dt;
      if (s.life <= 0) this.sparks.splice(i, 1);
    }
  }

  private updateFloatingLabels(dt: number): void {
    for (let i = this.floatingLabels.length - 1; i >= 0; i--) {
      const fl = this.floatingLabels[i];
      fl.y += fl.vy * dt;
      fl.life -= dt;
      fl.textObj.setPosition(fl.x, fl.y);
      fl.textObj.setAlpha(Math.max(0, fl.life / fl.maxLife));
      if (fl.life <= 0) {
        fl.textObj.destroy();
        this.floatingLabels.splice(i, 1);
      }
    }
  }

  private updateRays(dt: number): void {
    for (let i = this.rays.length - 1; i >= 0; i--) {
      this.rays[i].life -= dt;
      if (this.rays[i].life <= 0) this.rays.splice(i, 1);
    }
  }

  // Rendering: Luminous 2D Neon Double-Helix, Damage Sites, Bots, Rays, Shields, and Hazard Overlays
  private renderScene(): void {
    this.helixGfx.clear();
    this.fxGfx.clear();
    this.overlayGfx.clear();
    this.reticleGfx.clear();

    this.drawHelix();
    this.drawGateScanner();
    this.drawDamageNodes();
    this.drawBotTrails();
    this.drawRaysAndSparks();
    this.drawHazardOverlays();
    this.drawGamepadReticle();
  }

  private drawHelix(): void {
    const startX = this.gateX - 18;
    const endX = this.viewW + 24;
    const step = 14;
    const rungSpacing = 38;

    // 1. Base-pair rungs
    const firstRungWorld = Math.floor((startX + this.scrollOffset) / rungSpacing) * rungSpacing;
    for (let wx = firstRungWorld; wx < endX + this.scrollOffset; wx += rungSpacing) {
      const sx = wx - this.scrollOffset;
      if (sx < startX || sx > endX) continue;

      // Skip rungs inside a severe double-strand break gap
      const nearBreak = this.damages.some(
        (d) => d.kind === 'break' && !d.repaired && Math.abs(d.x - sx) < 30,
      );
      if (nearBreak) continue;

      const phase = wx * this.helixFreq;
      const y1 = this.helixY + Math.sin(phase) * this.helixAmp;
      const y2 = this.helixY - Math.sin(phase) * this.helixAmp;
      const depthAlpha = 0.25 + 0.45 * Math.abs(Math.sin(phase));

      const rungColor = Math.floor(wx / rungSpacing) % 2 === 0 ? 0x26c6ff : 0x45ffbe;
      this.helixGfx.lineStyle(3, rungColor, depthAlpha * 0.45);
      this.helixGfx.beginPath();
      this.helixGfx.moveTo(sx, y1);
      this.helixGfx.lineTo(sx, y2);
      this.helixGfx.strokePath();

      // Glowing nucleotide nodes at rung midpoints
      const midY = (y1 + y2) * 0.5;
      this.helixGfx.fillStyle(rungColor, depthAlpha * 0.85);
      this.helixGfx.fillCircle(sx, midY, 2.5);
    }

    // 2. Intertwined luminous double-helix backbones (outer glow + crisp core)
    const drawStrand = (sign: 1 | -1, outerColor: number, coreColor: number) => {
      for (const pass of [
        { width: 12, color: outerColor, alpha: 0.16 },
        { width: 6, color: outerColor, alpha: 0.45 },
        { width: 2.6, color: coreColor, alpha: 0.95 },
      ]) {
        this.helixGfx.lineStyle(pass.width, pass.color, pass.alpha);
        let drawing = false;
        for (let sx = startX; sx <= endX; sx += step) {
          const nearBreak = this.damages.some(
            (d) => d.kind === 'break' && !d.repaired && Math.abs(d.x - sx) < 26,
          );
          if (nearBreak) {
            if (drawing) {
              this.helixGfx.strokePath();
              drawing = false;
            }
            continue;
          }
          const phase = (sx + this.scrollOffset) * this.helixFreq;
          const sy = this.helixY + Math.sin(phase) * this.helixAmp * sign;
          if (!drawing) {
            this.helixGfx.beginPath();
            this.helixGfx.moveTo(sx, sy);
            drawing = true;
          } else {
            this.helixGfx.lineTo(sx, sy);
          }
        }
        if (drawing) this.helixGfx.strokePath();
      }
    };

    drawStrand(1, 0x16b8ff, 0xa8f5ff);
    drawStrand(-1, 0xd832ff, 0xffbaf0);

    // 3. Travelling luminous energy pulses along the strands
    for (const p of this.pulses) {
      if (p.x < startX || p.x > endX) continue;
      const phase = (p.x + this.scrollOffset) * this.helixFreq;
      const sign = p.strand === 0 ? 1 : -1;
      const py = this.helixY + Math.sin(phase) * this.helixAmp * sign;
      this.helixGfx.fillStyle(p.color, 0.25);
      this.helixGfx.fillCircle(p.x, py, 11);
      this.helixGfx.fillStyle(0xffffff, 0.9);
      this.helixGfx.fillCircle(p.x, py, 4);
    }
  }

  private drawGateScanner(): void {
    const topY = this.helixY - this.helixAmp * 1.45;
    const botY = this.helixY + this.helixAmp * 1.45;

    // Danger glow if any unpatched damage is close to the Mitosis Gate
    const dangerClose = this.damages.some(
      (d) => !d.repaired && !d.missed && d.x - this.gateX < 180,
    );
    const beamColor = dangerClose ? 0xff3b5c : 0x38e2ff;
    const beamAlpha = dangerClose ? 0.35 + 0.2 * Math.sin(this.simTime * 16) : 0.22;

    this.fxGfx.lineStyle(10, beamColor, beamAlpha * 0.45);
    this.fxGfx.beginPath();
    this.fxGfx.moveTo(this.gateX + 12, topY);
    this.fxGfx.lineTo(this.gateX + 12, botY);
    this.fxGfx.strokePath();

    this.fxGfx.lineStyle(2.5, beamColor, 0.85);
    this.fxGfx.beginPath();
    this.fxGfx.moveTo(this.gateX + 12, topY);
    this.fxGfx.lineTo(this.gateX + 12, botY);
    this.fxGfx.strokePath();
  }

  private drawDamageNodes(): void {
    for (const d of this.damages) {
      if (d.repaired || d.missed) continue;
      const wy = this.getDamageWorldY(d);
      const pulse = 0.5 + 0.5 * Math.sin(d.pulseTimer * 7);

      if (d.kind === 'dimer') {
        // Thymine Dimer (UV Kink): glowing warped amber-magenta kink + pulsing diamond ring
        const r = 24 + pulse * 5;
        this.fxGfx.fillStyle(0xffb830, 0.16 + pulse * 0.12);
        this.fxGfx.fillCircle(d.x, wy, r + 6);

        // Warped zigzag kink lines
        this.fxGfx.lineStyle(4, 0xff3db8, 0.92);
        this.fxGfx.beginPath();
        this.fxGfx.moveTo(d.x - 16, wy - 12);
        this.fxGfx.lineTo(d.x - 4, wy + 8);
        this.fxGfx.lineTo(d.x + 8, wy - 10);
        this.fxGfx.lineTo(d.x + 18, wy + 10);
        this.fxGfx.strokePath();

        // Outer target diamond
        this.fxGfx.lineStyle(2, 0xffd166, 0.88);
        this.fxGfx.beginPath();
        this.fxGfx.moveTo(d.x, wy - r);
        this.fxGfx.lineTo(d.x + r, wy);
        this.fxGfx.lineTo(d.x, wy + r);
        this.fxGfx.lineTo(d.x - r, wy);
        this.fxGfx.closePath();
        this.fxGfx.strokePath();
      } else {
        // Double-Strand Break: severed crimson sparking gap + hazard target brackets
        const r = 28 + pulse * 5;
        this.fxGfx.fillStyle(0xff3b5c, 0.18 + pulse * 0.14);
        this.fxGfx.fillCircle(d.x, wy, r + 5);

        // Crackling electric arc across the gap
        this.fxGfx.lineStyle(2.5, 0xff9bb0, 0.95);
        this.fxGfx.beginPath();
        this.fxGfx.moveTo(d.x - 22, wy - 6);
        this.fxGfx.lineTo(d.x - 7, wy + ((Math.sin(this.simTime * 42 + d.id) * 9) | 0));
        this.fxGfx.lineTo(d.x + 8, wy - ((Math.cos(this.simTime * 38 + d.id) * 9) | 0));
        this.fxGfx.lineTo(d.x + 22, wy + 6);
        this.fxGfx.strokePath();

        // Crimson warning octagon / ring
        this.fxGfx.lineStyle(2.5, 0xff3b5c, 0.92);
        this.fxGfx.strokeCircle(d.x, wy, r);
      }

      // Repair progress arc if a bot is actively patching
      if (d.assignedBotId !== null) {
        const arcR = 34;
        this.fxGfx.lineStyle(4.5, 0x2eff9c, 0.95);
        this.fxGfx.beginPath();
        this.fxGfx.arc(
          d.x,
          wy,
          arcR,
          -Math.PI / 2,
          -Math.PI / 2 + Math.PI * 2 * Math.max(0.06, d.progress),
          false,
        );
        this.fxGfx.strokePath();
      }
    }
  }

  private drawBotTrails(): void {
    for (const bot of this.bots) {
      if (bot.trail.length < 2) continue;
      const color = TOOLS[bot.tool].color;
      for (let i = 1; i < bot.trail.length; i++) {
        const alpha = (i / bot.trail.length) * 0.55;
        this.fxGfx.lineStyle(3.5 * (i / bot.trail.length), color, alpha);
        this.fxGfx.beginPath();
        this.fxGfx.moveTo(bot.trail[i - 1].x, bot.trail[i - 1].y);
        this.fxGfx.lineTo(bot.trail[i].x, bot.trail[i].y);
        this.fxGfx.strokePath();
      }
    }
  }

  private drawRaysAndSparks(): void {
    for (const r of this.rays) {
      const a = Math.max(0, r.life / r.maxLife);
      const col = r.kind === 'dimer' ? 0xd966ff : 0xff3b5c;
      this.fxGfx.lineStyle(10 * a, col, a * 0.35);
      this.fxGfx.beginPath();
      this.fxGfx.moveTo(r.startX, r.startY);
      this.fxGfx.lineTo(r.targetX, r.targetY);
      this.fxGfx.strokePath();

      this.fxGfx.lineStyle(3 * a, 0xffffff, a * 0.9);
      this.fxGfx.beginPath();
      this.fxGfx.moveTo(r.startX, r.startY);
      this.fxGfx.lineTo(r.targetX, r.targetY);
      this.fxGfx.strokePath();
    }

    for (const s of this.sparks) {
      const a = Math.max(0, s.life / s.maxLife);
      this.fxGfx.fillStyle(s.color, a);
      this.fxGfx.fillCircle(s.x, s.y, s.size * a);
    }
  }

  private drawHazardOverlays(): void {
    // 1. Core Shield luminous protective dome across helix
    if (this.hazards.shieldActive) {
      const shieldAlpha = Math.min(0.45, this.hazards.shieldTimer * 0.45);
      this.overlayGfx.lineStyle(4, 0x38e2ff, shieldAlpha * 1.9);
      this.overlayGfx.strokeRoundedRect(
        this.gateX + 26,
        this.helixY - this.helixAmp * 1.48,
        this.viewW - this.gateX - 54,
        this.helixAmp * 2.96,
        28,
      );
      this.overlayGfx.fillStyle(0x38e2ff, shieldAlpha * 0.24);
      this.overlayGfx.fillRoundedRect(
        this.gateX + 26,
        this.helixY - this.helixAmp * 1.48,
        this.viewW - this.gateX - 54,
        this.helixAmp * 2.96,
        28,
      );
    }

    // 2. Solar Flare blinding light flood
    if (this.hazards.flareIntensity > 0.01) {
      this.overlayGfx.fillStyle(0xfff5cc, this.hazards.flareIntensity);
      this.overlayGfx.fillRect(0, 0, this.viewW, this.viewH);
    }

    // 3. Cellular Alarm crimson edge pulse
    if (this.hazards.alarmTimer > 0) {
      const a = 0.16 + 0.14 * Math.sin(this.simTime * 18);
      this.overlayGfx.lineStyle(18, 0xff2b55, a);
      this.overlayGfx.strokeRect(9, 9, this.viewW - 18, this.viewH - 18);
    }
  }

  private drawGamepadReticle(): void {
    if (!this.padActive || this.screen !== 'playing') return;
    const col = TOOLS[this.activeTool].color;
    this.reticleGfx.lineStyle(2, col, 0.9);
    this.reticleGfx.strokeCircle(this.padCursorX, this.padCursorY, 20);
    this.reticleGfx.beginPath();
    this.reticleGfx.moveTo(this.padCursorX - 28, this.padCursorY);
    this.reticleGfx.lineTo(this.padCursorX - 12, this.padCursorY);
    this.reticleGfx.moveTo(this.padCursorX + 12, this.padCursorY);
    this.reticleGfx.lineTo(this.padCursorX + 28, this.padCursorY);
    this.reticleGfx.moveTo(this.padCursorX, this.padCursorY - 28);
    this.reticleGfx.lineTo(this.padCursorX, this.padCursorY - 12);
    this.reticleGfx.moveTo(this.padCursorX, this.padCursorY + 12);
    this.reticleGfx.lineTo(this.padCursorX, this.padCursorY + 28);
    this.reticleGfx.strokePath();
  }
}
