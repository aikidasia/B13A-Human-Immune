import Phaser from 'phaser';
import type { PlantAudio } from '../audio';
import { LOGICAL_H, LOGICAL_W, NODE_POS, PlantSimulation } from '../simulation';
import type { PlantEvent } from '../types';

interface FlowParticle {
  pathIdx: number;
  t: number;
  speed: number;
  color: number;
  radius: number;
}

interface FloatingLabel {
  text: Phaser.GameObjects.Text;
  vy: number;
  life: number;
  maxLife: number;
}

interface TurbineVisual {
  housing: Phaser.GameObjects.Image;
  rotor: Phaser.GameObjects.Image;
  ring: Phaser.GameObjects.Graphics;
  label: Phaser.GameObjects.Text;
  status: Phaser.GameObjects.Text;
  hitZone: Phaser.GameObjects.Zone;
}

interface SparkVisual {
  id: number;
  sprite: Phaser.GameObjects.Image;
  hitZone: Phaser.GameObjects.Zone;
}

export class PlantScene extends Phaser.Scene {
  private sim!: PlantSimulation;
  private audio!: PlantAudio;
  private onReadyCallback?: () => void;
  private onStateChanged?: () => void;

  private bgImage!: Phaser.GameObjects.Image;
  private worldContainer!: Phaser.GameObjects.Container;
  private pipeGfx!: Phaser.GameObjects.Graphics;
  private flowGfx!: Phaser.GameObjects.Graphics;
  private fxGfx!: Phaser.GameObjects.Graphics;

  private glucoseNode!: Phaser.GameObjects.Image;
  private oxygenNode!: Phaser.GameObjects.Image;
  private steamNode!: Phaser.GameObjects.Image;
  private coolantNode!: Phaser.GameObjects.Image;
  private antioxidantNode!: Phaser.GameObjects.Image;
  private storageNode!: Phaser.GameObjects.Image;
  private divertGfx!: Phaser.GameObjects.Graphics;
  private divertLabel!: Phaser.GameObjects.Text;

  private glucoseMeter!: Phaser.GameObjects.Text;
  private oxygenMeter!: Phaser.GameObjects.Text;
  private protonMeter!: Phaser.GameObjects.Text;
  private storageMeter!: Phaser.GameObjects.Text;
  private steamMeter!: Phaser.GameObjects.Text;
  private coolantMeter!: Phaser.GameObjects.Text;
  private antiMeter!: Phaser.GameObjects.Text;

  private turbineVisuals: TurbineVisual[] = [];
  private sparkVisuals: Map<number, SparkVisual> = new Map();
  private flowParticles: FlowParticle[] = [];
  private floatingLabels: FloatingLabel[] = [];
  private pipePaths: Phaser.Curves.QuadraticBezier[] = [];

  private isTouchDevice = false;
  private padCooldowns = new Map<number, number>();
  private resizeHandler?: (gameSize: Phaser.Structs.Size) => void;
  private worldScale = 1;
  private worldOffsetX = 0;
  private worldOffsetY = 0;

  constructor() {
    super({ key: 'PlantScene' });
  }

  configure(
    sim: PlantSimulation,
    audio: PlantAudio,
    onReady: () => void,
    onStateChanged: () => void
  ): void {
    this.sim = sim;
    this.audio = audio;
    this.onReadyCallback = onReady;
    this.onStateChanged = onStateChanged;
  }

  preload(): void {
    this.load.image('mito_bg', 'assets/backgrounds/mito_bg.png');
    this.load.image('turbine_housing', 'assets/sprites/turbine_housing.png');
    this.load.image('turbine_rotor', 'assets/sprites/turbine_rotor.png');
    this.load.image('fuel_node', 'assets/sprites/fuel_node.png');
    this.load.image('storage_cell', 'assets/sprites/storage_cell.png');
    this.load.image('control_valve', 'assets/sprites/control_valve.png');
    this.load.image('radical_spark', 'assets/sprites/radical_spark.png');
  }

  create(): void {
    this.isTouchDevice =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(pointer: coarse)').matches;

    this.turbineVisuals = [];
    this.sparkVisuals.clear();
    this.floatingLabels = [];
    this.flowParticles = [];

    // Full-bleed background
    this.bgImage = this.add.image(0, 0, 'mito_bg').setOrigin(0.5, 0.5).setDepth(0);

    // Logical 1280x720 world container scaled & centered cleanly inside viewport
    this.worldContainer = this.add.container(0, 0).setDepth(2);

    this.pipeGfx = this.add.graphics();
    this.flowGfx = this.add.graphics();
    this.fxGfx = this.add.graphics();
    this.worldContainer.add([this.pipeGfx, this.flowGfx, this.fxGfx]);

    this.buildPipePaths();
    this.buildNodes();
    this.seedFlowParticles();
    this.bindKeyboard();

    this.applyLayout(this.scale.width, this.scale.height);
    this.resizeHandler = (gameSize: Phaser.Structs.Size) => {
      this.applyLayout(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.resizeHandler);

    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
        this.resizeHandler = undefined;
      }
      this.sparkVisuals.clear();
      this.floatingLabels = [];
    });

    this.onReadyCallback?.();
  }

  private hk(key: string): string {
    return this.isTouchDevice ? '' : ` [${key}]`;
  }

  private buildPipePaths(): void {
    const P = Phaser.Math.Vector2;
    const etc = NODE_POS.etcHub;
    const bus = NODE_POS.outputBus;

    this.pipePaths = [
      // 0: Glucose -> ETC Hub
      new Phaser.Curves.QuadraticBezier(
        new P(NODE_POS.glucose.x + 42, NODE_POS.glucose.y),
        new P(260, NODE_POS.glucose.y + 18),
        new P(etc.x - 28, etc.y - 14)
      ),
      // 1: Oxygen -> ETC Hub
      new Phaser.Curves.QuadraticBezier(
        new P(NODE_POS.oxygen.x + 42, NODE_POS.oxygen.y),
        new P(260, NODE_POS.oxygen.y - 18),
        new P(etc.x - 28, etc.y + 14)
      ),
      // 2,3,4: ETC Hub -> 3 Turbines
      new Phaser.Curves.QuadraticBezier(
        new P(etc.x + 26, etc.y - 14),
        new P(475, 200),
        new P(NODE_POS.turbines[0].x - 56, NODE_POS.turbines[0].y)
      ),
      new Phaser.Curves.QuadraticBezier(
        new P(etc.x + 30, etc.y),
        new P(490, 375),
        new P(NODE_POS.turbines[1].x - 56, NODE_POS.turbines[1].y)
      ),
      new Phaser.Curves.QuadraticBezier(
        new P(etc.x + 26, etc.y + 14),
        new P(475, 550),
        new P(NODE_POS.turbines[2].x - 56, NODE_POS.turbines[2].y)
      ),
      // 5,6,7: 3 Turbines -> Output Bus
      new Phaser.Curves.QuadraticBezier(
        new P(NODE_POS.turbines[0].x + 56, NODE_POS.turbines[0].y),
        new P(785, 225),
        new P(bus.x - 24, bus.y - 14)
      ),
      new Phaser.Curves.QuadraticBezier(
        new P(NODE_POS.turbines[1].x + 56, NODE_POS.turbines[1].y),
        new P(770, 375),
        new P(bus.x - 24, bus.y)
      ),
      new Phaser.Curves.QuadraticBezier(
        new P(NODE_POS.turbines[2].x + 56, NODE_POS.turbines[2].y),
        new P(785, 525),
        new P(bus.x - 24, bus.y + 14)
      ),
      // 8: Output Bus -> Storage Cell
      new Phaser.Curves.QuadraticBezier(
        new P(bus.x + 24, bus.y),
        new P(995, 350),
        new P(NODE_POS.storageCell.x - 58, NODE_POS.storageCell.y)
      ),
      // 9: Coolant Loop along lower membrane
      new Phaser.Curves.QuadraticBezier(
        new P(NODE_POS.coolantPump.x - 42, NODE_POS.coolantPump.y + 18),
        new P(635, 675),
        new P(NODE_POS.antioxidant.x + 44, NODE_POS.antioxidant.y + 12)
      ),
    ];
  }

  private createNodeLabel(
    x: number,
    y: number,
    text: string,
    color = '#f4f3ff',
    size = '14px'
  ): Phaser.GameObjects.Text {
    const t = this.add
      .text(x, y, text, {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: size,
        fontStyle: 'bold',
        color,
        stroke: '#09061a',
        strokeThickness: 4,
      })
      .setOrigin(0.5, 0.5);
    this.worldContainer.add(t);
    return t;
  }

  private buildNodes(): void {
    // 1. Glucose Fuel Injector
    this.glucoseNode = this.add
      .image(NODE_POS.glucose.x, NODE_POS.glucose.y, 'fuel_node')
      .setDisplaySize(108, 108)
      .setTint(0xffc95c)
      .setInteractive({ useHandCursor: true });
    this.glucoseNode.on('pointerdown', () => this.handleAction('glucose'));
    this.worldContainer.add(this.glucoseNode);
    this.createNodeLabel(NODE_POS.glucose.x, NODE_POS.glucose.y - 66, `GLUCOSE${this.hk('1')}`, '#ffbe2e', '15px');
    this.glucoseMeter = this.createNodeLabel(NODE_POS.glucose.x, NODE_POS.glucose.y + 66, '65%', '#ffe8b0', '14px');

    // 2. Oxygen Fuel Valve
    this.oxygenNode = this.add
      .image(NODE_POS.oxygen.x, NODE_POS.oxygen.y, 'fuel_node')
      .setDisplaySize(108, 108)
      .setTint(0x4ceeff)
      .setInteractive({ useHandCursor: true });
    this.oxygenNode.on('pointerdown', () => this.handleAction('oxygen'));
    this.worldContainer.add(this.oxygenNode);
    this.createNodeLabel(NODE_POS.oxygen.x, NODE_POS.oxygen.y - 66, `OXYGEN${this.hk('2')}`, '#2ce6ff', '15px');
    this.oxygenMeter = this.createNodeLabel(NODE_POS.oxygen.x, NODE_POS.oxygen.y + 66, '65%', '#bff8ff', '14px');

    // 3. ETC Manifold Hub Label
    this.createNodeLabel(NODE_POS.etcHub.x, NODE_POS.etcHub.y - 44, 'ETC CHAIN', '#ffb347', '13px');
    this.protonMeter = this.createNodeLabel(NODE_POS.etcHub.x, NODE_POS.etcHub.y + 44, 'H+ 58%', '#ff9d3b', '14px');

    // 4. Three ATP-Synthase Turbines
    NODE_POS.turbines.forEach((pos, idx) => {
      const housing = this.add.image(pos.x, pos.y, 'turbine_housing').setDisplaySize(134, 134);
      const rotor = this.add.image(pos.x, pos.y, 'turbine_rotor').setDisplaySize(98, 98);
      const ring = this.add.graphics();
      const hitZone = this.add
        .zone(pos.x, pos.y, 136, 136)
        .setInteractive({ useHandCursor: true });
      hitZone.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
        if (pointer.rightButtonDown()) {
          this.handleAction(`toggle_turbine_${idx}`);
        } else {
          this.handleAction(`turbine_${idx}`);
        }
      });

      this.worldContainer.add([housing, rotor, ring, hitZone]);
      const label = this.createNodeLabel(pos.x, pos.y - 78, `${pos.label}${this.hk(pos.hotkey)}`, '#ffd599', '13px');
      const status = this.createNodeLabel(pos.x, pos.y + 78, '9 ATP/s', '#ff9e3d', '13px');

      this.turbineVisuals.push({ housing, rotor, ring, label, status, hitZone });
    });

    // 5. Steam Release Valve (Top Right Membrane)
    this.steamNode = this.add
      .image(NODE_POS.steamValve.x, NODE_POS.steamValve.y, 'control_valve')
      .setDisplaySize(96, 96)
      .setTint(0xffd27d)
      .setInteractive({ useHandCursor: true });
    this.steamNode.on('pointerdown', () => this.handleAction('steam'));
    this.worldContainer.add(this.steamNode);
    this.createNodeLabel(NODE_POS.steamValve.x, NODE_POS.steamValve.y - 60, `STEAM VALVE${this.hk('3')}`, '#ffbe2e', '14px');
    this.steamMeter = this.createNodeLabel(NODE_POS.steamValve.x, NODE_POS.steamValve.y + 60, 'READY', '#e6f7ff', '13px');

    // 6. Coolant Pump (Bottom Right Membrane)
    this.coolantNode = this.add
      .image(NODE_POS.coolantPump.x, NODE_POS.coolantPump.y, 'control_valve')
      .setDisplaySize(96, 96)
      .setTint(0x2ce6ff)
      .setInteractive({ useHandCursor: true });
    this.coolantNode.on('pointerdown', () => this.handleAction('coolant'));
    this.worldContainer.add(this.coolantNode);
    this.createNodeLabel(NODE_POS.coolantPump.x, NODE_POS.coolantPump.y - 60, `COOLANT${this.hk('4')}`, '#2ce6ff', '14px');
    this.coolantMeter = this.createNodeLabel(NODE_POS.coolantPump.x, NODE_POS.coolantPump.y + 60, 'READY', '#bff8ff', '13px');

    // 7. Antioxidant Dispenser (Lower Left-Center Membrane)
    this.antioxidantNode = this.add
      .image(NODE_POS.antioxidant.x, NODE_POS.antioxidant.y, 'control_valve')
      .setDisplaySize(90, 90)
      .setTint(0x3ef2a8)
      .setInteractive({ useHandCursor: true });
    this.antioxidantNode.on('pointerdown', () => this.handleAction('antioxidant'));
    this.worldContainer.add(this.antioxidantNode);
    this.createNodeLabel(NODE_POS.antioxidant.x, NODE_POS.antioxidant.y - 56, `ANTIOXIDANT${this.hk('5')}`, '#3ef2a8', '14px');
    this.antiMeter = this.createNodeLabel(NODE_POS.antioxidant.x, NODE_POS.antioxidant.y + 56, 'READY', '#c8ffe8', '13px');

    // 8. ATP Storage Cell Pod (Discharge Burst)
    this.storageNode = this.add
      .image(NODE_POS.storageCell.x, NODE_POS.storageCell.y, 'storage_cell')
      .setDisplaySize(124, 124)
      .setInteractive({ useHandCursor: true });
    this.storageNode.on('pointerdown', () => this.handleAction('burst'));
    this.worldContainer.add(this.storageNode);
    this.createNodeLabel(NODE_POS.storageCell.x, NODE_POS.storageCell.y - 74, `ATP STORAGE${this.hk('SPACE')}`, '#ffbe2e', '14px');
    this.storageMeter = this.createNodeLabel(NODE_POS.storageCell.x, NODE_POS.storageCell.y + 74, '40% • TAP BURST', '#2ce6ff', '13px');

    // 9. Divert Surplus Switch
    this.divertGfx = this.add.graphics();
    this.worldContainer.add(this.divertGfx);
    const divertZone = this.add
      .zone(NODE_POS.divertSwitch.x, NODE_POS.divertSwitch.y, 152, 48)
      .setInteractive({ useHandCursor: true });
    divertZone.on('pointerdown', () => this.handleAction('divert'));
    this.worldContainer.add(divertZone);
    this.divertLabel = this.createNodeLabel(
      NODE_POS.divertSwitch.x,
      NODE_POS.divertSwitch.y,
      `DIVERT: OFF${this.hk('S')}`,
      '#d8d4ff',
      '13px'
    );
  }

  private seedFlowParticles(): void {
    const colors = [
      0xffbe2e, // 0 glucose
      0x2ce6ff, // 1 oxygen
      0xff7a18, // 2 proton A
      0xff7a18, // 3 proton B
      0xff7a18, // 4 proton C
      0xffd24c, // 5 ATP A
      0xffd24c, // 6 ATP B
      0xffd24c, // 7 ATP C
      0x3ef2a8, // 8 storage bus
      0x2ce6ff, // 9 coolant
    ];
    for (let pIdx = 0; pIdx < this.pipePaths.length; pIdx++) {
      const count = pIdx === 9 ? 7 : 5;
      for (let i = 0; i < count; i++) {
        this.flowParticles.push({
          pathIdx: pIdx,
          t: i / count,
          speed: 0.35 + (i % 3) * 0.05,
          color: colors[pIdx] ?? 0xff7a18,
          radius: pIdx >= 5 && pIdx <= 8 ? 4.5 : 3.8,
        });
      }
    }
  }

  private bindKeyboard(): void {
    const kb = this.input.keyboard;
    if (!kb) return;
    kb.on('keydown-ONE', () => this.handleAction('glucose'));
    kb.on('keydown-TWO', () => this.handleAction('oxygen'));
    kb.on('keydown-Q', () => this.handleAction('turbine_0'));
    kb.on('keydown-W', () => this.handleAction('turbine_1'));
    kb.on('keydown-E', () => this.handleAction('turbine_2'));
    kb.on('keydown-THREE', () => this.handleAction('steam'));
    kb.on('keydown-FOUR', () => this.handleAction('coolant'));
    kb.on('keydown-FIVE', () => this.handleAction('antioxidant'));
    kb.on('keydown-SPACE', () => this.handleAction('burst'));
    kb.on('keydown-S', () => this.handleAction('divert'));
    kb.on('keydown-P', () => this.handleAction('pause'));
    kb.on('keydown-M', () => this.handleAction('mute'));
    kb.on('keydown-R', () => {
      if (this.sim.screen === 'gameover') this.handleAction('restart');
    });
  }

  public handleAction(action: string): void {
    this.audio.unlockAndStartBgm();

    if (action === 'mute') {
      this.audio.toggleMute();
      this.onStateChanged?.();
      return;
    }
    if (action === 'pause') {
      if (this.sim.screen === 'playing') this.sim.screen = 'paused';
      else if (this.sim.screen === 'paused') this.sim.screen = 'playing';
      this.audio.play('click');
      this.onStateChanged?.();
      return;
    }
    if (action === 'restart') {
      this.sim.resetRun('playing');
      this.audio.play('click');
      this.onStateChanged?.();
      return;
    }

    let ok = false;
    switch (action) {
      case 'glucose':
        ok = this.sim.feedGlucose();
        if (ok) this.pulseSprite(this.glucoseNode);
        break;
      case 'oxygen':
        ok = this.sim.feedOxygen();
        if (ok) this.pulseSprite(this.oxygenNode);
        break;
      case 'turbine_0':
        ok = this.sim.boostTurbine(0);
        if (ok) this.pulseSprite(this.turbineVisuals[0]?.housing);
        break;
      case 'turbine_1':
        ok = this.sim.boostTurbine(1);
        if (ok) this.pulseSprite(this.turbineVisuals[1]?.housing);
        break;
      case 'turbine_2':
        ok = this.sim.boostTurbine(2);
        if (ok) this.pulseSprite(this.turbineVisuals[2]?.housing);
        break;
      case 'toggle_turbine_0':
        ok = this.sim.toggleTurbine(0);
        break;
      case 'toggle_turbine_1':
        ok = this.sim.toggleTurbine(1);
        break;
      case 'toggle_turbine_2':
        ok = this.sim.toggleTurbine(2);
        break;
      case 'steam':
        ok = this.sim.releaseSteamValve();
        if (ok) {
          this.pulseSprite(this.steamNode);
          this.tweens.add({ targets: this.steamNode, angle: '+=180', duration: 360, ease: 'Cubic.Out' });
        }
        break;
      case 'coolant':
        ok = this.sim.cycleCoolant();
        if (ok) {
          this.pulseSprite(this.coolantNode);
          this.tweens.add({ targets: this.coolantNode, angle: '+=240', duration: 480, ease: 'Cubic.Out' });
        }
        break;
      case 'antioxidant':
        ok = this.sim.deployAntioxidant();
        if (ok) {
          this.pulseSprite(this.antioxidantNode);
          this.tweens.add({ targets: this.antioxidantNode, angle: '-=180', duration: 360, ease: 'Cubic.Out' });
        }
        break;
      case 'burst':
        ok = this.sim.triggerStorageBurst();
        if (ok) {
          this.pulseSprite(this.storageNode);
          this.cameras.main.shake(180, 0.004);
        }
        break;
      case 'divert':
        ok = this.sim.toggleDivertStorage();
        break;
    }

    if (ok) {
      navigator.vibrate?.(12);
    }
    this.processSimEvents();
    this.onStateChanged?.();
  }

  private pulseSprite(sprite?: Phaser.GameObjects.Image): void {
    if (!sprite) return;
    const baseScaleX = sprite.scaleX;
    const baseScaleY = sprite.scaleY;
    this.tweens.killTweensOf(sprite);
    this.tweens.add({
      targets: sprite,
      scaleX: baseScaleX * 1.14,
      scaleY: baseScaleY * 1.14,
      duration: 90,
      yoyo: true,
      ease: 'Quad.Out',
      onComplete: () => {
        sprite.setScale(baseScaleX, baseScaleY);
      },
    });
  }

  private spawnFloatingText(x: number, y: number, label: string, color = '#ffbe2e'): void {
    const t = this.add
      .text(x, y - 16, label, {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '16px',
        fontStyle: 'bold',
        color,
        stroke: '#09061a',
        strokeThickness: 4,
      })
      .setOrigin(0.5, 0.5)
      .setDepth(20);
    this.worldContainer.add(t);
    this.floatingLabels.push({ text: t, vy: -36, life: 0, maxLife: 0.95 });
  }

  private processSimEvents(): void {
    const events: PlantEvent[] = this.sim.drainEvents();
    for (const ev of events) {
      if (ev.nx !== undefined && ev.ny !== undefined && ev.text) {
        this.spawnFloatingText(ev.nx, ev.ny, ev.text, ev.color);
      }
      switch (ev.type) {
        case 'fuel_glucose':
          this.audio.play('fuel', { rate: 0.96, jitter: 0.05 });
          break;
        case 'fuel_oxygen':
          this.audio.play('fuel', { rate: 1.14, jitter: 0.05 });
          break;
        case 'turbine_boost':
          this.audio.play('turbine_boost', { jitter: 0.06 });
          break;
        case 'turbine_toggle':
          this.audio.play('click');
          break;
        case 'storage_burst':
          this.audio.play('atp_burst');
          break;
        case 'steam_vent':
          this.audio.play('steam');
          break;
        case 'coolant_cycle':
          this.audio.play('coolant');
          break;
        case 'antioxidant_quench':
          this.audio.play('antioxidant');
          break;
        case 'spark_spawn':
          this.audio.play('spark', { jitter: 0.1 });
          break;
        case 'pressure_spike':
        case 'heat_surge':
        case 'muscle_spike_warn':
          this.audio.play('warning');
          break;
        case 'shift_clear':
          this.audio.play('shift_clear');
          break;
        case 'gameover':
          this.audio.play('gameover');
          break;
      }
    }
  }

  private pollGamepad(dt: number): void {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = pads?.[0];
    if (!pad) return;

    for (const [btn, cd] of this.padCooldowns) {
      if (cd > 0) this.padCooldowns.set(btn, Math.max(0, cd - dt));
    }

    const triggerOnce = (btnIdx: number, action: string) => {
      const pressed = pad.buttons[btnIdx]?.pressed;
      if (pressed && (this.padCooldowns.get(btnIdx) ?? 0) <= 0) {
        this.padCooldowns.set(btnIdx, 0.28);
        this.handleAction(action);
      }
    };

    triggerOnce(0, 'burst'); // A
    triggerOnce(1, 'steam'); // B
    triggerOnce(2, 'coolant'); // X
    triggerOnce(3, 'antioxidant'); // Y
    triggerOnce(4, 'glucose'); // LB
    triggerOnce(5, 'oxygen'); // RB
  }

  private applyLayout(width: number, height: number): void {
    if (!this.bgImage || !this.worldContainer) return;

    // Cover background seamlessly
    const bgScale = Math.max(width / 2048, height / 1024);
    this.bgImage.setPosition(width / 2, height / 2).setScale(bgScale);

    // Reserve top HUD bar and bottom shift strip so machinery never collides with HUD
    const topSafe = height < 460 ? 58 : 82;
    const bottomSafe = height < 460 ? 28 : 42;
    const availW = Math.max(320, width - 20);
    const availH = Math.max(220, height - topSafe - bottomSafe);

    const scaleX = availW / LOGICAL_W;
    const scaleY = availH / (LOGICAL_H - 110);
    this.worldScale = Math.min(scaleX, scaleY);

    this.worldOffsetX = (width - LOGICAL_W * this.worldScale) / 2;
    this.worldOffsetY = topSafe + (availH - (LOGICAL_H - 110) * this.worldScale) / 2 - 55 * this.worldScale;

    this.worldContainer.setPosition(this.worldOffsetX, this.worldOffsetY).setScale(this.worldScale);
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.1);
    this.sim.step(dt);
    this.processSimEvents();
    this.pollGamepad(dt);

    const snap = this.sim.getSnapshot();
    this.audio.updateTurbineHum(snap.avgRpm, snap.screen === 'playing');

    this.renderPipesAndFlow(dt);
    this.renderMachinery(dt);
    this.syncSparks(dt);
    this.updateFloatingLabels(dt);

    this.onStateChanged?.();
  }

  private renderPipesAndFlow(dt: number): void {
    const g = this.pipeGfx;
    g.clear();

    // Draw outer dark conduit casings + glowing inner pipe traces
    this.pipePaths.forEach((curve, idx) => {
      const isCoolant = idx === 9;
      const isAtp = idx >= 5 && idx <= 8;
      const isOxy = idx === 1;
      const baseColor = isCoolant
        ? this.sim.coolantTimer > 0
          ? 0x2ce6ff
          : 0x1a5370
        : isOxy
        ? 0x2ce6ff
        : isAtp
        ? this.sim.burstTimer > 0
          ? 0xfff08a
          : 0xff9b26
        : 0xff7a18;

      const glowAlpha = isCoolant ? (this.sim.coolantTimer > 0 ? 0.55 : 0.2) : 0.3;

      g.lineStyle(18, 0x120d30, 0.92);
      curve.draw(g, 24);
      g.lineStyle(8, baseColor, glowAlpha);
      curve.draw(g, 24);
      g.lineStyle(3, baseColor, 0.85);
      curve.draw(g, 24);
    });

    // ETC Hub glowing core
    const etc = NODE_POS.etcHub;
    const etcPulse = 0.7 + 0.3 * Math.sin(this.sim.simTime * 5);
    g.fillStyle(0x16103a, 0.96);
    g.fillCircle(etc.x, etc.y, 34);
    g.lineStyle(3, 0xff7a18, 0.9);
    g.strokeCircle(etc.x, etc.y, 34);
    g.fillStyle(0xffbe2e, 0.35 + (this.sim.protonGradient / 100) * 0.5 * etcPulse);
    g.fillCircle(etc.x, etc.y, 18);

    // Output Bus node
    const bus = NODE_POS.outputBus;
    g.fillStyle(0x16103a, 0.96);
    g.fillCircle(bus.x, bus.y, 26);
    g.lineStyle(3, this.sim.burstTimer > 0 ? 0xfff08a : 0x2ce6ff, 0.95);
    g.strokeCircle(bus.x, bus.y, 26);
    g.fillStyle(0xff7a18, 0.75);
    g.fillCircle(bus.x, bus.y, 11);

    // Animated flow particles along pipes
    const fg = this.flowGfx;
    fg.clear();
    const tmp = new Phaser.Math.Vector2();
    const active = this.sim.screen === 'playing' || this.sim.screen === 'title';

    for (const p of this.flowParticles) {
      let speedMult = 0.6;
      if (p.pathIdx === 0) speedMult = 0.25 + (this.sim.glucose / 100) * 1.4;
      else if (p.pathIdx === 1) speedMult = 0.25 + (this.sim.oxygen / 100) * 1.4;
      else if (p.pathIdx >= 2 && p.pathIdx <= 4) {
        const t = this.sim.turbines[p.pathIdx - 2];
        speedMult = t?.enabled ? 0.2 + t.rpm * 1.6 : 0.05;
      } else if (p.pathIdx >= 5 && p.pathIdx <= 7) {
        const t = this.sim.turbines[p.pathIdx - 5];
        speedMult = t?.enabled ? 0.2 + t.rpm * 1.8 : 0.05;
      } else if (p.pathIdx === 8) {
        speedMult = this.sim.burstTimer > 0 ? 2.4 : 0.4 + (this.sim.atpOutput / 80) * 1.1;
      } else if (p.pathIdx === 9) {
        speedMult = this.sim.coolantTimer > 0 ? 2.4 : 0.18;
      }

      if (active) {
        p.t = (p.t + p.speed * speedMult * dt) % 1;
      }

      const curve = this.pipePaths[p.pathIdx];
      curve.getPoint(p.t, tmp);

      const alpha = p.pathIdx === 9 && this.sim.coolantTimer <= 0 ? 0.25 : 0.92;
      fg.fillStyle(p.color, alpha * 0.32);
      fg.fillCircle(tmp.x, tmp.y, p.radius * 2.1);
      fg.fillStyle(p.color, alpha);
      fg.fillCircle(tmp.x, tmp.y, p.radius);
    }
  }

  private renderMachinery(_dt: number): void {
    // Update Turbines
    this.sim.turbines.forEach((t, idx) => {
      const vis = this.turbineVisuals[idx];
      if (!vis) return;
      vis.rotor.rotation = t.angle;
      vis.rotor.setAlpha(t.enabled ? 1 : 0.35);

      if (t.overdriveTimer > 0) {
        vis.rotor.setTint(0xfff0a6);
      } else if (!t.enabled) {
        vis.rotor.setTint(0x6d6899);
      } else {
        vis.rotor.clearTint();
      }

      vis.ring.clear();
      if (t.overdriveTimer > 0) {
        const frac = t.overdriveTimer / 4.6;
        vis.ring.lineStyle(4, 0xffbe2e, 0.95);
        vis.ring.beginPath();
        vis.ring.arc(t.nx, t.ny, 68, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac, false);
        vis.ring.strokePath();
      }

      vis.status.setText(
        !t.enabled
          ? 'BYPASSED'
          : t.overdriveTimer > 0
          ? `BOOST ${Math.round(t.atpOutput)} ATP`
          : `${Math.round(t.atpOutput)} ATP/s`
      );
    });

    // Update Node Labels & Warning Pulses
    this.glucoseMeter.setText(`${Math.round(this.sim.glucose)}%`);
    this.oxygenMeter.setText(`${Math.round(this.sim.oxygen)}%`);
    this.protonMeter.setText(`H+ ${Math.round(this.sim.protonGradient)}%`);

    this.storageMeter.setText(
      this.sim.burstTimer > 0
        ? `BURSTING!`
        : `${Math.round(this.sim.storageAtp)}%${this.sim.storageAtp >= 18 ? ' • READY' : ''}`
    );

    this.steamMeter.setText(
      this.sim.steamCooldown > 0
        ? `CD ${this.sim.steamCooldown.toFixed(1)}s`
        : this.sim.pressure >= 72
        ? 'VENT NOW!'
        : 'READY'
    );
    this.coolantMeter.setText(
      this.sim.coolantTimer > 0
        ? 'COOLING...'
        : this.sim.coolantCooldown > 0
        ? `CD ${this.sim.coolantCooldown.toFixed(1)}s`
        : this.sim.temperature >= 72
        ? 'COOL NOW!'
        : 'READY'
    );
    this.antiMeter.setText(
      this.sim.antioxidantCooldown > 0
        ? `CD ${this.sim.antioxidantCooldown.toFixed(1)}s`
        : this.sim.sparks.length > 0
        ? `QUENCH (${this.sim.sparks.length})`
        : 'READY'
    );

    // Divert switch visual
    const dPos = NODE_POS.divertSwitch;
    this.divertGfx.clear();
    this.divertGfx.fillStyle(this.sim.divertStorage ? 0x164a66 : 0x16103a, 0.92);
    this.divertGfx.fillRoundedRect(dPos.x - 76, dPos.y - 22, 152, 44, 10);
    this.divertGfx.lineStyle(2, this.sim.divertStorage ? 0x2ce6ff : 0x625a9c, 0.95);
    this.divertGfx.strokeRoundedRect(dPos.x - 76, dPos.y - 22, 152, 44, 10);
    this.divertLabel.setText(
      `${this.sim.divertStorage ? 'STORING: ON' : 'DIVERT: OFF'}${this.hk('S')}`
    );

    // Urgent halo FX on overloaded valves / ready burst
    const fx = this.fxGfx;
    fx.clear();
    const pulse = 0.5 + 0.5 * Math.sin(this.sim.simTime * 10);

    if (this.sim.pressure >= 72) {
      fx.lineStyle(4, 0xff3366, 0.45 + 0.5 * pulse);
      fx.strokeCircle(NODE_POS.steamValve.x, NODE_POS.steamValve.y, 54 + pulse * 8);
    }
    if (this.sim.temperature >= 72) {
      fx.lineStyle(4, 0xff5e1a, 0.45 + 0.5 * pulse);
      fx.strokeCircle(NODE_POS.coolantPump.x, NODE_POS.coolantPump.y, 54 + pulse * 8);
    }
    if (this.sim.sparks.length > 0) {
      fx.lineStyle(4, 0x3ef2a8, 0.4 + 0.55 * pulse);
      fx.strokeCircle(NODE_POS.antioxidant.x, NODE_POS.antioxidant.y, 50 + pulse * 8);
    }
    if (this.sim.storageAtp >= 18 && (this.sim.spikeWarningTimer > 0 || this.sim.spikeActiveTimer > 0)) {
      fx.lineStyle(4, 0xffbe2e, 0.45 + 0.5 * pulse);
      fx.strokeCircle(NODE_POS.storageCell.x, NODE_POS.storageCell.y, 68 + pulse * 9);
    }
    if (this.sim.burstTimer > 0) {
      fx.lineStyle(5, 0xfff08a, 0.85);
      fx.strokeCircle(NODE_POS.storageCell.x, NODE_POS.storageCell.y, 72);
    }
  }

  private syncSparks(dt: number): void {
    const activeIds = new Set(this.sim.sparks.map((s) => s.id));

    // Remove quenched sparks
    for (const [id, vis] of this.sparkVisuals) {
      if (!activeIds.has(id)) {
        vis.sprite.destroy();
        vis.hitZone.destroy();
        this.sparkVisuals.delete(id);
      }
    }

    // Add or animate active sparks
    for (const sp of this.sim.sparks) {
      let vis = this.sparkVisuals.get(sp.id);
      if (!vis) {
        const sprite = this.add
          .image(sp.nx, sp.ny, 'radical_spark')
          .setDisplaySize(86, 86)
          .setDepth(15);
        const hitZone = this.add
          .zone(sp.nx, sp.ny, 96, 96)
          .setDepth(16)
          .setInteractive({ useHandCursor: true });
        hitZone.on('pointerdown', () => {
          this.audio.unlockAndStartBgm();
          if (this.sim.deployAntioxidant(sp.id)) {
            navigator.vibrate?.(15);
            this.processSimEvents();
          }
        });
        this.worldContainer.add([sprite, hitZone]);
        vis = { id: sp.id, sprite, hitZone };
        this.sparkVisuals.set(sp.id, vis);
      }

      vis.sprite.rotation += dt * 4.5;
      const s = 0.92 + 0.16 * Math.sin(sp.age * 16);
      vis.sprite.setDisplaySize(86 * s, 86 * s);
    }
  }

  private updateFloatingLabels(dt: number): void {
    for (let i = this.floatingLabels.length - 1; i >= 0; i--) {
      const fl = this.floatingLabels[i];
      fl.life += dt;
      fl.text.y += fl.vy * dt;
      fl.text.setAlpha(Math.max(0, 1 - fl.life / fl.maxLife));
      if (fl.life >= fl.maxLife) {
        fl.text.destroy();
        this.floatingLabels.splice(i, 1);
      }
    }
  }
}
