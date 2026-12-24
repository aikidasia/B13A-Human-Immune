import Phaser from 'phaser';
import type { NeuralAudio } from '../audio';
import type { HudController } from '../hud';
import type { NeuralSimulation } from '../simulation';
import type { PulseKind, SimEvent } from '../types';

interface FloatingTextItem {
  text: Phaser.GameObjects.Text;
  vy: number;
  life: number;
  maxLife: number;
}

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: number;
  life: number;
  maxLife: number;
}

interface BreathWave {
  radius: number;
  maxRadius: number;
  alpha: number;
}

const SPRITE_KEYS: Record<PulseKind, string> = {
  sabertooth: 'stress_sabertooth',
  alarm: 'stress_alarm',
  caffeine: 'caffeine_spike',
  sleep: 'recovery_sleep',
  move: 'recovery_move',
  social: 'recovery_social',
};

export class NeuralScene extends Phaser.Scene {
  private sim!: NeuralSimulation;
  private audio!: NeuralAudio;
  private hud!: HudController;

  // Layout geometry (updated on create + resize)
  private viewW = 1280;
  private viewH = 720;
  private playLeft = 180;
  private playRight = 1100;
  private playTop = 90;
  private playBottom = 600;
  private fulcrumX = 640;
  private fulcrumY = 500;
  private beamHalfLen = 220;
  private spriteScale = 0.24;

  // Display objects
  private bgImage!: Phaser.GameObjects.Image;
  private circuitGfx!: Phaser.GameObjects.Graphics;
  private scaleGfx!: Phaser.GameObjects.Graphics;
  private fxGfx!: Phaser.GameObjects.Graphics;
  private vignetteGfx!: Phaser.GameObjects.Graphics;

  private amygdalaSprite!: Phaser.GameObjects.Image;
  private prefrontalSprite!: Phaser.GameObjects.Image;
  private amygdalaLabel!: Phaser.GameObjects.Text;
  private prefrontalLabel!: Phaser.GameObjects.Text;
  private fulcrumStatusText!: Phaser.GameObjects.Text;
  private freezeBannerText!: Phaser.GameObjects.Text;

  private pulseSprites = new Map<number, Phaser.GameObjects.Image>();
  private floatingTexts: FloatingTextItem[] = [];
  private particles: BurstParticle[] = [];
  private breathWaves: BreathWave[] = [];

  // Keyboard & pointer
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private keyA!: Phaser.Input.Keyboard.Key;
  private keyD!: Phaser.Input.Keyboard.Key;
  private keySpace!: Phaser.Input.Keyboard.Key;
  private key1!: Phaser.Input.Keyboard.Key;
  private key2!: Phaser.Input.Keyboard.Key;
  private key3!: Phaser.Input.Keyboard.Key;
  private keyQ!: Phaser.Input.Keyboard.Key;
  private keyW!: Phaser.Input.Keyboard.Key;
  private keyE!: Phaser.Input.Keyboard.Key;
  private keyX!: Phaser.Input.Keyboard.Key;

  private pointerDown = false;
  private paused = false;
  private animTime = 0;
  private onResizeBound?: (gameSize: Phaser.Structs.Size) => void;

  constructor() {
    super({ key: 'NeuralScene' });
  }

  init(data: { sim: NeuralSimulation; audio: NeuralAudio; hud: HudController }): void {
    this.sim = data.sim;
    this.audio = data.audio;
    this.hud = data.hud;
    this.paused = false;
    this.pointerDown = false;
    this.pulseSprites.clear();
    this.floatingTexts = [];
    this.particles = [];
    this.breathWaves = [];
  }

  preload(): void {
    this.load.image('neural_bg', 'assets/backgrounds/neural_bg.png');
    this.load.image('amygdala_node', 'assets/sprites/amygdala_node.png');
    this.load.image('prefrontal_node', 'assets/sprites/prefrontal_node.png');
    this.load.image('stress_sabertooth', 'assets/sprites/stress_sabertooth.png');
    this.load.image('stress_alarm', 'assets/sprites/stress_alarm.png');
    this.load.image('caffeine_spike', 'assets/sprites/caffeine_spike.png');
    this.load.image('recovery_sleep', 'assets/sprites/recovery_sleep.png');
    this.load.image('recovery_move', 'assets/sprites/recovery_move.png');
    this.load.image('recovery_social', 'assets/sprites/recovery_social.png');
  }

  create(): void {
    // Background image
    this.bgImage = this.add.image(0, 0, 'neural_bg').setOrigin(0.5, 0.5).setDepth(0);

    // Layered graphics
    this.circuitGfx = this.add.graphics().setDepth(2);
    this.scaleGfx = this.add.graphics().setDepth(4);
    this.fxGfx = this.add.graphics().setDepth(12);
    this.vignetteGfx = this.add.graphics().setDepth(20);

    // Core balance-pan brain nodes
    this.amygdalaSprite = this.add.image(0, 0, 'amygdala_node').setDepth(6);
    this.prefrontalSprite = this.add.image(0, 0, 'prefrontal_node').setDepth(6);

    const fontFamily = '"Chakra Petch", sans-serif';
    this.amygdalaLabel = this.add
      .text(0, 0, 'AMYGDALA\nSYMPATHETIC', {
        fontFamily,
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#ffb74d',
        align: 'center',
        stroke: '#070f1a',
        strokeThickness: 4,
      })
      .setOrigin(0.5, 0)
      .setDepth(8);

    this.prefrontalLabel = this.add
      .text(0, 0, 'PREFRONTAL\nPARASYMPATHETIC', {
        fontFamily,
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#5cead8',
        align: 'center',
        stroke: '#070f1a',
        strokeThickness: 4,
      })
      .setOrigin(0.5, 0)
      .setDepth(8);

    this.fulcrumStatusText = this.add
      .text(0, 0, 'EQUILIBRIUM', {
        fontFamily,
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#7ff5e6',
        stroke: '#070f1a',
        strokeThickness: 4,
      })
      .setOrigin(0.5, 0.5)
      .setDepth(8);

    this.freezeBannerText = this.add
      .text(0, 0, 'BRAIN FREEZE · CONTROLS INVERTED\nHOLD [SPACE] OR BREATHE', {
        fontFamily,
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#ffd6dc',
        align: 'center',
        stroke: '#2a0710',
        strokeThickness: 6,
      })
      .setOrigin(0.5, 0.5)
      .setDepth(22)
      .setVisible(false);

    // Bind input
    this.bindInput();

    // Responsive layout
    this.applyLayout(this.scale.width, this.scale.height);
    this.onResizeBound = (gameSize: Phaser.Structs.Size) => {
      this.applyLayout(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.onResizeBound);

    this.events.once('shutdown', () => {
      if (this.onResizeBound) {
        this.scale.off('resize', this.onResizeBound);
        this.onResizeBound = undefined;
      }
    });

    // Notify HUD that scene is ready for Start CTA
    this.hud.setReady();
    this.hud.sync(this.sim);
  }

  private bindInput(): void {
    const kb = this.input.keyboard;
    if (kb) {
      this.cursors = kb.createCursorKeys();
      this.keyA = kb.addKey(Phaser.Input.Keyboard.KeyCodes.A);
      this.keyD = kb.addKey(Phaser.Input.Keyboard.KeyCodes.D);
      this.keySpace = kb.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
      this.key1 = kb.addKey(Phaser.Input.Keyboard.KeyCodes.ONE);
      this.key2 = kb.addKey(Phaser.Input.Keyboard.KeyCodes.TWO);
      this.key3 = kb.addKey(Phaser.Input.Keyboard.KeyCodes.THREE);
      this.keyQ = kb.addKey(Phaser.Input.Keyboard.KeyCodes.Q);
      this.keyW = kb.addKey(Phaser.Input.Keyboard.KeyCodes.W);
      this.keyE = kb.addKey(Phaser.Input.Keyboard.KeyCodes.E);
      this.keyX = kb.addKey(Phaser.Input.Keyboard.KeyCodes.X);

      this.key1.on('down', () => this.sim.triggerAction('sleep'));
      this.keyQ.on('down', () => this.sim.triggerAction('sleep'));
      this.key2.on('down', () => this.sim.triggerAction('move'));
      this.keyW.on('down', () => this.sim.triggerAction('move'));
      this.key3.on('down', () => this.sim.triggerAction('social'));
      this.keyE.on('down', () => this.sim.triggerAction('social'));
      this.keyX.on('down', () => this.sim.dismissNotification());
      this.keySpace.on('down', () => {
        if (this.sim.screen === 'playing') {
          this.sim.breathHeld = true;
          this.sim.triggerBreathTap();
        } else if (this.sim.screen === 'title' || this.sim.screen === 'gameover') {
          window.game?.start();
        }
      });
      this.keySpace.on('up', () => {
        this.sim.breathHeld = false;
      });
      kb.on('keydown-ENTER', () => {
        if (this.sim.screen === 'title' || this.sim.screen === 'gameover') {
          window.game?.start();
        }
      });
    }

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.sim.screen !== 'playing') return;
      this.pointerDown = true;
      this.sim.pointerTargetX = this.screenXToNorm(pointer.x);
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (this.sim.screen !== 'playing') return;
      if (this.pointerDown || !pointer.wasTouch) {
        this.sim.pointerTargetX = this.screenXToNorm(pointer.x);
      }
    });

    this.input.on('pointerup', () => {
      this.pointerDown = false;
    });
  }

  private applyLayout(width: number, height: number): void {
    this.viewW = Math.max(320, width);
    this.viewH = Math.max(240, height);

    // Cover background cleanly
    this.bgImage.setPosition(this.viewW * 0.5, this.viewH * 0.5);
    const bgScale = Math.max(this.viewW / 2048, this.viewH / 1024);
    this.bgImage.setScale(bgScale);

    const compact = this.viewH < 480;
    const marginX = Math.max(36, this.viewW * 0.11);
    this.playLeft = marginX;
    this.playRight = this.viewW - marginX;
    this.playTop = compact ? 64 : 104;
    this.playBottom = this.viewH - (compact ? 72 : 96);

    this.fulcrumX = this.viewW * 0.5;
    this.fulcrumY = this.playTop + (this.playBottom - this.playTop) * (compact ? 0.64 : 0.70);
    this.beamHalfLen = Math.min((this.playRight - this.playLeft) * 0.36, compact ? 150 : 240);
    this.spriteScale = Math.max(0.16, Math.min(0.28, this.viewH / 2800));

    this.freezeBannerText.setPosition(this.viewW * 0.5, this.playTop + (this.playBottom - this.playTop) * 0.34);
    this.freezeBannerText.setFontSize(compact ? '15px' : '20px');
  }

  private normXToScreen(nx: number): number {
    const half = (this.playRight - this.playLeft) * 0.5;
    return this.fulcrumX + nx * half;
  }

  private screenXToNorm(sx: number): number {
    const half = Math.max(1, (this.playRight - this.playLeft) * 0.5);
    return Math.max(-0.9, Math.min(0.9, (sx - this.fulcrumX) / half));
  }

  private normYToScreen(ny: number): number {
    return this.playTop + ny * (this.fulcrumY - this.playTop);
  }

  setPaused(p: boolean): void {
    this.paused = p;
  }

  /** Called by window.game.sim(seconds) for deterministic stepping */
  stepSimulation(seconds: number): void {
    const stepDt = 1 / 60;
    let remaining = Math.max(0, seconds);
    while (remaining > 0) {
      const dt = Math.min(stepDt, remaining);
      this.sim.step(dt);
      this.processSimEvents(false);
      remaining -= dt;
    }
    this.renderFrame(0.016);
    this.hud.sync(this.sim);
  }

  override update(_time: number, deltaMs: number): void {
    const dt = Math.min(deltaMs / 1000, 0.05);
    if (!this.paused) {
      this.pollKeyboardAndGamepad();
      this.sim.step(dt);
      this.processSimEvents(true);
    }
    this.renderFrame(dt);
    this.hud.sync(this.sim);
  }

  private pollKeyboardAndGamepad(): void {
    if (this.sim.screen !== 'playing') return;

    let axis = 0;
    if (this.cursors?.left?.isDown || this.keyA?.isDown) axis -= 1;
    if (this.cursors?.right?.isDown || this.keyD?.isDown) axis += 1;

    // Hardware gamepad support
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = pads?.[0];
    if (pad) {
      const stickX = pad.axes[0] ?? 0;
      if (Math.abs(stickX) > 0.18) axis = stickX;
      if (pad.buttons[0]?.pressed) {
        if (!this.sim.breathHeld) this.sim.triggerBreathTap();
        this.sim.breathHeld = true;
      }
      if (pad.buttons[2]?.pressed) this.sim.triggerAction('sleep');
      if (pad.buttons[3]?.pressed) this.sim.triggerAction('move');
      if (pad.buttons[1]?.pressed) this.sim.triggerAction('social');
    }

    if (Math.abs(axis) > 0.05) {
      this.sim.pointerTargetX = null;
    }
    this.sim.moveAxis = axis;
  }

  private processSimEvents(playAudio: boolean): void {
    const events = this.sim.consumeEvents();
    for (const ev of events) {
      this.handleSimEvent(ev, playAudio);
    }
    if (playAudio) {
      this.audio.setStressTension(this.sim.stress / 100, this.sim.brainFreeze);
    }
  }

  private handleSimEvent(ev: SimEvent, playAudio: boolean): void {
    const sx = ev.x !== undefined ? this.normXToScreen(ev.x) : this.fulcrumX;
    const sy = ev.y !== undefined ? this.normYToScreen(ev.y) : this.fulcrumY;

    const colorHex =
      ev.color === 'crimson' ? 0xff3b4e : ev.color === 'amber' ? 0xff9f1c : 0x14e3c9;
    const cssColor =
      ev.color === 'crimson' ? '#ff6b78' : ev.color === 'amber' ? '#ffbe55' : '#7ff5e6';

    if (ev.label) {
      this.spawnFloatingText(sx, sy - 16, ev.label, cssColor);
    }

    switch (ev.type) {
      case 'deflect':
        this.spawnBurst(sx, sy, colorHex, 12);
        if (playAudio) this.audio.play('deflect', { jitter: 0.08 });
        break;
      case 'stress_hit':
        this.spawnBurst(this.fulcrumX - this.beamHalfLen, this.fulcrumY, colorHex, 14);
        this.cameras.main.shake(150, 0.005);
        if (playAudio) this.audio.play('stress_hit', { jitter: 0.06 });
        break;
      case 'recovery_catch':
      case 'recovery_action':
        this.spawnBurst(sx, sy, 0x14e3c9, 14);
        if (playAudio) this.audio.play('recovery', { jitter: 0.06 });
        break;
      case 'caffeine_start':
        this.spawnBurst(sx, sy, 0xffd166, 16);
        this.cameras.main.shake(180, 0.006);
        if (playAudio) this.audio.play('caffeine');
        break;
      case 'notify_spawn':
        if (playAudio) this.audio.play('notify');
        break;
      case 'notify_dismiss':
        this.spawnBurst(this.viewW - 100, 120, 0x14e3c9, 10);
        if (playAudio) this.audio.play('dismiss');
        break;
      case 'brain_freeze':
        this.cameras.main.shake(280, 0.01);
        if (playAudio) this.audio.play('freeze');
        break;
      case 'breath_release':
        this.breathWaves.push({
          radius: 26,
          maxRadius: Math.max(this.viewW, this.viewH) * 0.55,
          alpha: 0.9,
        });
        this.spawnBurst(this.fulcrumX, this.fulcrumY, 0x14e3c9, 22);
        if (playAudio) this.audio.play('breath');
        break;
      case 'win':
        this.breathWaves.push({
          radius: 30,
          maxRadius: Math.max(this.viewW, this.viewH) * 0.7,
          alpha: 0.95,
        });
        if (playAudio) this.audio.play('win');
        break;
      case 'loss':
        this.cameras.main.shake(320, 0.012);
        if (playAudio) this.audio.play('gameover');
        break;
    }
  }

  private spawnFloatingText(x: number, y: number, label: string, color: string): void {
    const t = this.add
      .text(x, y, label, {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color,
        stroke: '#070f1a',
        strokeThickness: 4,
      })
      .setOrigin(0.5, 0.5)
      .setDepth(16);
    this.floatingTexts.push({ text: t, vy: -42, life: 0, maxLife: 1.05 });
  }

  private spawnBurst(x: number, y: number, color: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.35;
      const spd = 70 + Math.random() * 140;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        radius: 2.5 + Math.random() * 3.5,
        color,
        life: 0,
        maxLife: 0.42 + Math.random() * 0.25,
      });
    }
  }

  private renderFrame(dt: number): void {
    this.animTime += dt;
    this.drawNeuralCircuits();
    this.drawBalanceScale();
    this.syncPulseSprites();
    this.drawFocusRingAndFx(dt);
    this.drawTunnelVision();
  }

  private drawNeuralCircuits(): void {
    const g = this.circuitGfx;
    g.clear();

    const stress01 = this.sim.stress / 100;
    const pulseSpeed = 1.2 + stress01 * 3.8;
    const laneCount = 5;

    // Subtle vertical synaptic guide lanes
    for (let i = 0; i < laneCount; i++) {
      const nx = -0.72 + (i / (laneCount - 1)) * 1.44;
      const lx = this.normXToScreen(nx);
      const isLeft = nx < 0;
      const col = isLeft ? 0xff9f1c : 0x14e3c9;
      g.lineStyle(1.2, col, 0.1 + (isLeft ? stress01 * 0.12 : 0.04));
      g.beginPath();
      g.moveTo(lx, this.playTop);
      g.lineTo(lx, this.fulcrumY - 22);
      g.strokePath();

      // Traveling signal dot along circuit trace
      const t = (this.animTime * 0.28 * (isLeft ? pulseSpeed : 1.0) + i * 0.23) % 1;
      const dy = this.playTop + t * (this.fulcrumY - this.playTop - 24);
      g.fillStyle(col, 0.42);
      g.fillCircle(lx, dy, 2.5);
    }

    // Horizontal player stabilizer rail
    const railY = this.normYToScreen(this.sim.playerY);
    const railCol = this.sim.brainFreeze ? 0xff3b4e : 0x14e3c9;
    g.lineStyle(2, railCol, 0.24);
    g.beginPath();
    g.moveTo(this.normXToScreen(-0.88), railY);
    g.lineTo(this.normXToScreen(0.88), railY);
    g.strokePath();
  }

  private drawBalanceScale(): void {
    const g = this.scaleGfx;
    g.clear();

    const cx = this.fulcrumX;
    const cy = this.fulcrumY;
    const angle = this.sim.beamAngle;
    const half = this.beamHalfLen;
    const stress01 = this.sim.stress / 100;
    const calm01 = this.sim.calm / 100;
    const inTealZone = !this.sim.brainFreeze && this.sim.stress <= 52 && this.sim.calm >= 42;

    // Infographic equilibrium arc behind fulcrum
    const arcR = half * 0.62;
    g.lineStyle(4, 0x1e344c, 0.55);
    g.beginPath();
    g.arc(cx, cy, arcR, Phaser.Math.DegToRad(200), Phaser.Math.DegToRad(340), false);
    g.strokePath();

    // Left amber danger arc
    g.lineStyle(4, 0xff5a36, 0.45 + stress01 * 0.45);
    g.beginPath();
    g.arc(cx, cy, arcR, Phaser.Math.DegToRad(200), Phaser.Math.DegToRad(252), false);
    g.strokePath();

    // Center-right teal equilibrium arc
    g.lineStyle(5, 0x14e3c9, inTealZone ? 0.9 : 0.4);
    g.beginPath();
    g.arc(cx, cy, arcR, Phaser.Math.DegToRad(256), Phaser.Math.DegToRad(316), false);
    g.strokePath();

    // Pedestal base under fulcrum
    g.fillStyle(0x0d1b2c, 0.92);
    g.lineStyle(2, inTealZone ? 0x14e3c9 : 0xff9f1c, 0.75);
    g.beginPath();
    g.moveTo(cx - 26, cy + 44);
    g.lineTo(cx, cy + 4);
    g.lineTo(cx + 26, cy + 44);
    g.closePath();
    g.fillPath();
    g.strokePath();

    // Compute left (Amygdala) and right (Prefrontal) pan positions
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    const leftX = cx - cosA * half;
    const leftY = cy - sinA * half;
    const rightX = cx + cosA * half;
    const rightY = cy + sinA * half;

    // Glowing beam shadow + main beam
    const beamColor = this.sim.brainFreeze
      ? 0xff3b4e
      : stress01 > 0.65
      ? 0xff8c2b
      : 0x14e3c9;

    g.lineStyle(12, beamColor, 0.18);
    g.beginPath();
    g.moveTo(leftX, leftY);
    g.lineTo(rightX, rightY);
    g.strokePath();

    g.lineStyle(5, beamColor, 0.92);
    g.beginPath();
    g.moveTo(leftX, leftY);
    g.lineTo(rightX, rightY);
    g.strokePath();

    // Center fulcrum hub
    g.fillStyle(0x0b1626, 1);
    g.lineStyle(3, beamColor, 0.95);
    g.fillCircle(cx, cy, 16);
    g.strokeCircle(cx, cy, 16);
    g.fillStyle(beamColor, 0.9);
    g.fillCircle(cx, cy, 6);

    // Left Pan (Sympathetic Amygdala)
    const amygPulse = 1 + Math.sin(this.animTime * (4 + stress01 * 14)) * (0.04 + stress01 * 0.08);
    const amygScale = this.spriteScale * (0.95 + stress01 * 0.35) * amygPulse;
    const panR = Math.max(30, this.spriteScale * 175);

    g.fillStyle(0x281214, 0.75);
    g.lineStyle(2.5, stress01 > 0.7 ? 0xff3b4e : 0xff9f1c, 0.88);
    g.fillCircle(leftX, leftY, panR * (0.95 + stress01 * 0.16));
    g.strokeCircle(leftX, leftY, panR * (0.95 + stress01 * 0.16));

    // Chronic loop spinning ring around Amygdala if chronicLoad > 5
    if (this.sim.chronicLoad > 4) {
      const rot = this.animTime * 2.5;
      g.lineStyle(2.5, 0xff3b4e, Math.min(0.9, this.sim.chronicLoad / 25));
      g.beginPath();
      g.arc(leftX, leftY, panR * 1.24, rot, rot + Math.PI * 1.35);
      g.strokePath();
    }

    this.amygdalaSprite.setPosition(leftX, leftY).setScale(amygScale);
    this.amygdalaLabel.setPosition(leftX, leftY + panR + 8);

    // Right Pan (Parasympathetic Prefrontal Cortex — shrinks when stress dominates!)
    const preScaleFactor = Math.max(0.56, 1.14 - stress01 * 0.52 + calm01 * 0.16);
    const prePulse = 1 + Math.sin(this.animTime * 2.6) * 0.035;
    const preScale = this.spriteScale * preScaleFactor * prePulse;

    g.fillStyle(0x0c2430, 0.78);
    g.lineStyle(2.5, 0x14e3c9, 0.45 + calm01 * 0.5);
    g.fillCircle(rightX, rightY, panR * Math.max(0.75, preScaleFactor * 0.92));
    g.strokeCircle(rightX, rightY, panR * Math.max(0.75, preScaleFactor * 0.92));

    this.prefrontalSprite.setPosition(rightX, rightY).setScale(preScale);
    this.prefrontalLabel.setPosition(rightX, rightY + panR + 8);

    // Fulcrum status caption
    this.fulcrumStatusText.setPosition(cx, cy + 56);
    if (this.sim.brainFreeze) {
      this.fulcrumStatusText.setText('OVERLOAD').setColor('#ff6b78');
    } else if (inTealZone) {
      this.fulcrumStatusText.setText('TEAL EQUILIBRIUM').setColor('#14e3c9');
    } else if (this.sim.stress > 65) {
      this.fulcrumStatusText.setText('SYMPATHETIC SPIKE').setColor('#ff9f1c');
    } else {
      this.fulcrumStatusText.setText('STABILIZING').setColor('#93b0c4');
    }
  }

  private syncPulseSprites(): void {
    const activeIds = new Set<number>();

    for (const p of this.sim.pulses) {
      activeIds.add(p.id);
      let sprite = this.pulseSprites.get(p.id);
      if (!sprite) {
        sprite = this.add.image(0, 0, SPRITE_KEYS[p.kind]).setDepth(9);
        this.pulseSprites.set(p.id, sprite);
      }
      const sx = this.normXToScreen(p.x);
      const sy = this.normYToScreen(p.y);
      const pulseBob = 1 + Math.sin(p.age * 7 + p.phaseOffset) * 0.06;
      sprite.setPosition(sx, sy);
      sprite.setScale(this.spriteScale * 0.82 * pulseBob);
      if (p.kind === 'alarm') {
        sprite.setRotation(Math.sin(p.age * 6) * 0.22);
      } else {
        sprite.setRotation(0);
      }
    }

    // Remove expired sprites
    for (const [id, sprite] of this.pulseSprites.entries()) {
      if (!activeIds.has(id)) {
        sprite.destroy();
        this.pulseSprites.delete(id);
      }
    }
  }

  private drawFocusRingAndFx(dt: number): void {
    const g = this.fxGfx;
    g.clear();

    // Player Focus Ring / Neuro-Stabilizer
    const px = this.normXToScreen(this.sim.playerX);
    const py = this.normYToScreen(this.sim.playerY);
    const ringW = Math.max(54, (this.playRight - this.playLeft) * 0.145);
    const ringH = 22;
    const isFrozen = this.sim.brainFreeze;
    const col = isFrozen ? 0xff3b4e : this.sim.caffeineTimer > 0 ? 0xffd166 : 0x14e3c9;

    // Outer glow plate
    g.fillStyle(col, 0.16);
    g.fillRoundedRect(px - ringW * 0.5, py - ringH * 0.5, ringW, ringH, 11);
    g.lineStyle(3, col, 0.95);
    g.strokeRoundedRect(px - ringW * 0.5, py - ringH * 0.5, ringW, ringH, 11);

    // Center focus reticle
    g.fillStyle(0xe8f4f8, 0.9);
    g.fillCircle(px, py, 4.5);

    // Inverted indicator chevrons during Brain Freeze
    if (isFrozen) {
      const jitter = Math.sin(this.animTime * 28) * 3;
      g.lineStyle(2.5, 0xffd6dc, 0.85);
      g.strokeCircle(px + jitter, py, ringW * 0.34);
    }

    // Expanding Deep Breath waves
    for (let i = this.breathWaves.length - 1; i >= 0; i--) {
      const w = this.breathWaves[i];
      w.radius += dt * 480;
      w.alpha = Math.max(0, 1 - w.radius / w.maxRadius);
      g.lineStyle(6 * w.alpha, 0x14e3c9, w.alpha * 0.75);
      g.strokeCircle(this.fulcrumX, this.fulcrumY, w.radius);
      if (w.radius >= w.maxRadius) {
        this.breathWaves.splice(i, 1);
      }
    }

    // Burst particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life += dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.94;
      pt.vy *= 0.94;
      const a = Math.max(0, 1 - pt.life / pt.maxLife);
      g.fillStyle(pt.color, a);
      g.fillCircle(pt.x, pt.y, pt.radius * a);
      if (pt.life >= pt.maxLife) {
        this.particles.splice(i, 1);
      }
    }

    // Floating callout texts
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life += dt;
      ft.text.y += ft.vy * dt;
      ft.text.setAlpha(Math.max(0, 1 - ft.life / ft.maxLife));
      if (ft.life >= ft.maxLife) {
        ft.text.destroy();
        this.floatingTexts.splice(i, 1);
      }
    }
  }

  private drawTunnelVision(): void {
    const g = this.vignetteGfx;
    g.clear();

    const tv = this.sim.tunnelVision;
    this.freezeBannerText.setVisible(this.sim.screen === 'playing' && this.sim.brainFreeze);
    if (this.sim.brainFreeze) {
      const s = 1 + Math.sin(this.animTime * 8) * 0.04;
      this.freezeBannerText.setScale(s);
    }

    if (tv <= 0.02 || this.sim.screen !== 'playing') return;

    const w = this.viewW;
    const h = this.viewH;
    const pulse = 0.85 + Math.sin(this.animTime * (5 + tv * 8)) * 0.15;
    const borderDepth = Math.min(w, h) * (0.12 + tv * 0.24);
    const steps = 6;

    // Layered dark-amber vignette bars framing the narrowed tunnel vision
    for (let i = 0; i < steps; i++) {
      const frac = (i + 1) / steps;
      const alpha = tv * 0.16 * frac * pulse;
      const inset = borderDepth * (1 - frac * 0.85);
      const tint = this.sim.brainFreeze ? 0x2a0610 : 0x1a0c08;
      g.fillStyle(tint, alpha);
      g.fillRect(0, 0, w, inset); // top
      g.fillRect(0, h - inset, w, inset); // bottom
      g.fillRect(0, inset, inset * 1.15, h - inset * 2); // left
      g.fillRect(w - inset * 1.15, inset, inset * 1.15, h - inset * 2); // right
    }

    // Pulsing amber/crimson perimeter circuit frame
    const edgeColor = this.sim.brainFreeze ? 0xff3b4e : 0xff9f1c;
    g.lineStyle(4, edgeColor, tv * 0.65 * pulse);
    g.strokeRect(4, 4, w - 8, h - 8);
  }
}
