import Phaser from 'phaser';
import { AROMA_BY_ID, FLASKS, GEAR_ITEMS } from '../data/chemistry';
import { AromaId, AromaShape, FlaskId, GearId, TasteProfile } from '../types';

interface BubbleParticle {
  x: number;
  y: number;
  r: number;
  vy: number;
  alpha: number;
  phase: number;
}

interface AromaCloud {
  aromaId: AromaId;
  shape: AromaShape;
  color: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vrot: number;
  alpha: number;
  bounced: boolean;
  life: number;
}

interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: number;
  size: number;
  life: number;
  maxLife: number;
}

export interface LabVisualState {
  tastes: TasteProfile;
  aromas: AromaId[];
  liquidColorHex: number;
  stuffyNose: boolean;
  equippedFlask: FlaskId;
  equippedGear: GearId[];
  matchPercent: number;
}

export class LabScene extends Phaser.Scene {
  private bgImage!: Phaser.GameObjects.Image;
  private airwayGfx!: Phaser.GameObjects.Graphics;
  private liquidGfx!: Phaser.GameObjects.Graphics;
  private cloudsGfx!: Phaser.GameObjects.Graphics;
  private fxGfx!: Phaser.GameObjects.Graphics;
  private flaskSprite!: Phaser.GameObjects.Sprite;
  private gearSprites = new Map<GearId, Phaser.GameObjects.Sprite>();

  private centerX = 640;
  private flaskY = 430;
  private flaskScale = 0.52;
  private airwayTopY = 130;
  private airwayBlockY = 235;

  private simTime = 0;
  private bubbleSpawnAccum = 0;
  private cloudSpawnAccum = 0;
  private blockAnim = 0; // 0 = open, 1 = blocked
  private flaskWobble = 0;
  private receptorPulse = 0;

  private bubbles: BubbleParticle[] = [];
  private clouds: AromaCloud[] = [];
  private sparks: SparkParticle[] = [];

  private visualState: LabVisualState = {
    tastes: { sweet: 0, salty: 0, sour: 0, bitter: 0, umami: 0 },
    aromas: [],
    liquidColorHex: 0xcff5ee,
    stuffyNose: false,
    equippedFlask: 'beaker',
    equippedGear: [],
    matchPercent: 0,
  };

  private onReadyCallback?: () => void;
  private onFlaskDropCallback?: (aromaId: AromaId) => void;

  constructor() {
    super({ key: 'LabScene' });
  }

  setCallbacks(onReady: () => void, onFlaskDrop: (id: AromaId) => void): void {
    this.onReadyCallback = onReady;
    this.onFlaskDropCallback = onFlaskDrop;
  }

  preload(): void {
    this.load.image('lab_bench', 'assets/backgrounds/lab_bench.png');
    this.load.spritesheet('flasks_sheet', 'assets/sprites/flasks_sheet_4x1.png', {
      frameWidth: 512,
      frameHeight: 512,
    });
    this.load.spritesheet('gear_sheet', 'assets/sprites/gear_sheet_4x1.png', {
      frameWidth: 512,
      frameHeight: 512,
    });
  }

  create(): void {
    this.bubbles = [];
    this.clouds = [];
    this.sparks = [];
    this.simTime = 0;
    this.gearSprites.clear();

    this.bgImage = this.add.image(0, 0, 'lab_bench').setOrigin(0.5, 0.5).setDepth(0);

    // Retronasal airway & olfactory receptors (behind/above flask)
    this.airwayGfx = this.add.graphics().setDepth(2);

    // Glass Flask Sprite
    const startFrame = FLASKS.find((f) => f.id === this.visualState.equippedFlask)?.frameIndex ?? 0;
    this.flaskSprite = this.add
      .sprite(this.centerX, this.flaskY, 'flasks_sheet', startFrame)
      .setOrigin(0.5, 0.5)
      .setDepth(4);

    // Translucent bubbling liquid drawn over glass interior so ticks & coils show through cleanly
    this.liquidGfx = this.add.graphics().setDepth(5);

    // Equipped Lab Gear Sprites arranged around the flask
    for (const gear of GEAR_ITEMS) {
      const sp = this.add
        .sprite(this.centerX, this.flaskY, 'gear_sheet', gear.frameIndex)
        .setOrigin(0.5, 0.5)
        .setDepth(6)
        .setVisible(this.visualState.equippedGear.includes(gear.id));
      this.gearSprites.set(gear.id, sp);
    }

    // Floating geometric aroma clouds & airway blockade overlay
    this.cloudsGfx = this.add.graphics().setDepth(7);

    // Sparkles & burst celebrations
    this.fxGfx = this.add.graphics().setDepth(8);

    // Seed initial gentle bubbles
    for (let i = 0; i < 10; i++) {
      this.bubbles.push({
        x: (Math.random() - 0.5) * 90,
        y: Math.random() * 80,
        r: 3 + Math.random() * 5,
        vy: 22 + Math.random() * 24,
        alpha: 0.4 + Math.random() * 0.4,
        phase: Math.random() * Math.PI * 2,
      });
    }

    const handleResize = (gameSize: Phaser.Structs.Size) => {
      this.layoutScene(gameSize.width, gameSize.height);
    };

    this.layoutScene(this.scale.width, this.scale.height);
    this.scale.on('resize', handleResize);
    this.events.once('shutdown', () => {
      this.scale.off('resize', handleResize);
    });

    this.onReadyCallback?.();
  }

  private layoutScene(width: number, height: number): void {
    const w = Math.max(320, width);
    const h = Math.max(240, height);

    // Cover background seamlessly
    this.bgImage.setPosition(w * 0.5, h * 0.5);
    const bgScale = Math.max(w / 2048, h / 1024);
    this.bgImage.setScale(bgScale);

    // Center column sits cleanly between left taste panel & right order panel
    this.centerX = w * 0.5;
    const isShort = h < 460;
    this.flaskScale = Phaser.Math.Clamp((h / 720) * (isShort ? 0.50 : 0.48), 0.24, 0.58);
    this.flaskY = h * (isShort ? 0.62 : 0.6);
    this.airwayTopY = h * (isShort ? 0.27 : 0.21);
    this.airwayBlockY = Phaser.Math.Linear(this.airwayTopY + 34, this.flaskY - 125 * this.flaskScale, 0.48);

    this.flaskSprite.setPosition(this.centerX, this.flaskY);
    this.flaskSprite.setScale(this.flaskScale);

    // Position snazzy lab gear neatly flanking the flask
    const gearScale = this.flaskScale * 0.54;
    const offsetX = Math.min(w * 0.145, 168 * (this.flaskScale / 0.48));
    const offsetY = 58 * (this.flaskScale / 0.48);
    const placements: Record<GearId, { x: number; y: number; rot: number }> = {
      pipette: { x: this.centerX - offsetX, y: this.flaskY - offsetY * 0.45, rot: -0.22 },
      stirrer: { x: this.centerX + offsetX, y: this.flaskY - offsetY * 0.45, rot: 0.24 },
      cryo: { x: this.centerX - offsetX * 0.96, y: this.flaskY + offsetY * 0.85, rot: -0.1 },
      prism: { x: this.centerX + offsetX * 0.96, y: this.flaskY + offsetY * 0.85, rot: 0.08 },
    };

    for (const [id, sp] of this.gearSprites.entries()) {
      const p = placements[id];
      sp.setPosition(p.x, p.y);
      sp.setScale(gearScale);
      sp.setRotation(p.rot);
    }
  }

  getFlaskBounds(): { x: number; y: number; radius: number } {
    return {
      x: this.centerX,
      y: this.flaskY,
      radius: 145 * this.flaskScale,
    };
  }

  handleExternalDrop(clientX: number, clientY: number, aromaId: AromaId): boolean {
    const canvas = this.game.canvas;
    if (!canvas) return false;
    const rect = canvas.getBoundingClientRect();
    const px = ((clientX - rect.left) / Math.max(1, rect.width)) * this.scale.width;
    const py = ((clientY - rect.top) / Math.max(1, rect.height)) * this.scale.height;
    const b = this.getFlaskBounds();
    const dist = Math.hypot(px - b.x, py - b.y);
    if (dist <= b.radius * 1.45) {
      this.onFlaskDropCallback?.(aromaId);
      return true;
    }
    return false;
  }

  applyState(next: LabVisualState): void {
    const prevFlask = this.visualState.equippedFlask;
    this.visualState = {
      ...next,
      tastes: { ...next.tastes },
      aromas: [...next.aromas],
      equippedGear: [...next.equippedGear],
    };

    if (this.flaskSprite && prevFlask !== next.equippedFlask) {
      const meta = FLASKS.find((f) => f.id === next.equippedFlask) ?? FLASKS[0];
      this.flaskSprite.setFrame(meta.frameIndex);
      this.triggerSplash(0x5eead4, 18);
    }

    for (const [id, sp] of this.gearSprites.entries()) {
      sp.setVisible(next.equippedGear.includes(id));
    }
  }

  triggerSplash(colorHex: number, count = 14): void {
    this.flaskWobble = 1.0;
    const mouthY = this.flaskY - 68 * this.flaskScale;
    for (let i = 0; i < count; i++) {
      const ang = -Math.PI * 0.15 - Math.random() * Math.PI * 0.7;
      const spd = 70 + Math.random() * 130;
      this.sparks.push({
        x: this.centerX + (Math.random() - 0.5) * 44 * this.flaskScale,
        y: mouthY,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        color: colorHex,
        size: 4 + Math.random() * 5,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.35,
      });
    }
  }

  triggerCelebration(): void {
    const palette = [0xff6b9d, 0x2dd4bf, 0xfacc15, 0xa855f7, 0x84cc16];
    for (let i = 0; i < 42; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 90 + Math.random() * 230;
      this.sparks.push({
        x: this.centerX,
        y: this.flaskY - 25 * this.flaskScale,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 90,
        color: palette[i % palette.length],
        size: 5 + Math.random() * 6,
        life: 0,
        maxLife: 0.75 + Math.random() * 0.55,
      });
    }
    this.flaskWobble = 1.3;
    this.receptorPulse = 1.4;
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    this.stepSimulation(dt);
  }

  stepSimulation(dt: number): void {
    this.simTime += dt;
    this.flaskWobble = Math.max(0, this.flaskWobble - dt * 2.8);
    this.receptorPulse = Math.max(0, this.receptorPulse - dt * 1.6);

    const targetBlock = this.visualState.stuffyNose ? 1 : 0;
    this.blockAnim += (targetBlock - this.blockAnim) * Math.min(1, dt * 10);

    // Gentle wobble on flask sprite
    if (this.flaskSprite) {
      const wobbleAngle = Math.sin(this.simTime * 20) * 0.06 * this.flaskWobble;
      const squash = 1 + Math.sin(this.simTime * 18) * 0.05 * this.flaskWobble;
      this.flaskSprite.setRotation(wobbleAngle);
      this.flaskSprite.setScale(this.flaskScale * squash, this.flaskScale / squash);
    }

    // Gentle bobbing on equipped lab gear
    let gearIdx = 0;
    for (const sp of this.gearSprites.values()) {
      if (sp.visible) {
        sp.y += Math.sin(this.simTime * 2.4 + gearIdx * 1.4) * dt * 6;
      }
      gearIdx++;
    }

    // Update bubbles inside liquid
    this.bubbleSpawnAccum += dt;
    const totalTaste =
      this.visualState.tastes.sweet +
      this.visualState.tastes.salty +
      this.visualState.tastes.sour +
      this.visualState.tastes.bitter +
      this.visualState.tastes.umami;
    const bubbleRate = 0.22 - Math.min(0.14, (totalTaste / 500) * 0.14);
    if (this.bubbleSpawnAccum >= bubbleRate && this.bubbles.length < 28) {
      this.bubbleSpawnAccum = 0;
      this.bubbles.push({
        x: (Math.random() - 0.5) * 110 * this.flaskScale,
        y: 85 * this.flaskScale,
        r: (3 + Math.random() * 5.5) * (this.flaskScale / 0.48),
        vy: (26 + Math.random() * 34) * (this.flaskScale / 0.48),
        alpha: 0.45 + Math.random() * 0.4,
        phase: Math.random() * Math.PI * 2,
      });
    }

    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const b = this.bubbles[i];
      b.y -= b.vy * dt;
      b.x += Math.sin(this.simTime * 4 + b.phase) * 10 * dt;
      if (b.y < -20 * this.flaskScale) {
        this.bubbles.splice(i, 1);
      }
    }

    // Spawn geometric aroma clouds rising up the retronasal airway
    const activeAromas = this.visualState.aromas;
    if (activeAromas.length > 0) {
      this.cloudSpawnAccum += dt;
      const spawnEvery = Math.max(0.18, 0.42 - activeAromas.length * 0.08);
      if (this.cloudSpawnAccum >= spawnEvery && this.clouds.length < 26) {
        this.cloudSpawnAccum = 0;
        const aromaId = activeAromas[Math.floor(Math.random() * activeAromas.length)];
        const meta = AROMA_BY_ID[aromaId];
        this.clouds.push({
          aromaId,
          shape: meta.shape,
          color: meta.hex,
          x: this.centerX + (Math.random() - 0.5) * 46 * this.flaskScale,
          y: this.flaskY - 95 * this.flaskScale,
          vx: (Math.random() - 0.5) * 24,
          vy: -(68 + Math.random() * 32) * (this.flaskScale / 0.48),
          size: (11 + Math.random() * 6) * (this.flaskScale / 0.48),
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 2.2,
          alpha: 0.92,
          bounced: false,
          life: 0,
        });
      }
    }

    // Update geometric aroma clouds
    for (let i = this.clouds.length - 1; i >= 0; i--) {
      const c = this.clouds[i];
      c.life += dt;
      c.x += c.vx * dt + Math.sin(this.simTime * 3 + c.life * 4) * 14 * dt;
      c.y += c.vy * dt;
      c.rot += c.vrot * dt;

      // Gently pull toward center airway channel
      if (!c.bounced) {
        c.x += (this.centerX - c.x) * dt * 1.4;
      }

      // Check Stuffy Nose Blockade collision!
      if (this.blockAnim > 0.45 && !c.bounced && c.y <= this.airwayBlockY + 14) {
        c.bounced = true;
        c.vy = 55 + Math.random() * 45;
        c.vx = (Math.random() < 0.5 ? -1 : 1) * (65 + Math.random() * 75);
        c.vrot *= 2.5;
      }

      if (c.bounced) {
        c.alpha -= dt * 1.45;
      } else if (c.y <= this.airwayTopY + 14) {
        // Reached olfactory receptors!
        this.receptorPulse = Math.min(1.2, this.receptorPulse + 0.25);
        this.sparks.push({
          x: c.x,
          y: this.airwayTopY + 6,
          vx: (Math.random() - 0.5) * 60,
          vy: -20 - Math.random() * 45,
          color: c.color,
          size: 4,
          life: 0,
          maxLife: 0.4,
        });
        this.clouds.splice(i, 1);
        continue;
      }

      if (c.alpha <= 0.02 || c.life > 5.5) {
        this.clouds.splice(i, 1);
      }
    }

    // Update celebration/neural sparks
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const sp = this.sparks[i];
      sp.life += dt;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vy += 180 * dt;
      if (sp.life >= sp.maxLife) {
        this.sparks.splice(i, 1);
      }
    }

    this.drawAirwayAndReceptors();
    this.drawLiquid();
    this.drawAromaCloudsAndBlockade();
    this.drawSparks();
  }

  private drawAirwayAndReceptors(): void {
    const g = this.airwayGfx;
    g.clear();

    const s = this.flaskScale / 0.48;
    const channelW = 34 * s;
    const bottomY = this.flaskY - 95 * this.flaskScale;
    const topY = this.airwayTopY + 12 * s;
    const height = Math.max(30, bottomY - topY);

    // Retronasal airway tube backdrop
    const tubeColor = this.visualState.stuffyNose ? 0xfecdd3 : 0xd1fae5;
    g.fillStyle(tubeColor, 0.58);
    g.fillRoundedRect(this.centerX - channelW, topY, channelW * 2, height, 18 * s);
    g.lineStyle(3 * Math.max(0.7, s), 0x1a233a, 0.55);
    g.strokeRoundedRect(this.centerX - channelW, topY, channelW * 2, height, 18 * s);

    // Subtle upward airflow chevrons when airway is open
    if (this.blockAnim < 0.7) {
      const flowAlpha = (1 - this.blockAnim) * 0.45;
      g.lineStyle(3 * Math.max(0.7, s), 0x0f766e, flowAlpha);
      for (let i = 0; i < 3; i++) {
        const frac = ((this.simTime * 0.65 + i / 3) % 1);
        const cy = bottomY - frac * (height - 16 * s);
        const cw = 13 * s;
        g.beginPath();
        g.moveTo(this.centerX - cw, cy + 7 * s);
        g.lineTo(this.centerX, cy - 5 * s);
        g.lineTo(this.centerX + cw, cy + 7 * s);
        g.strokePath();
      }
    }

    // Olfactory Receptor Dome at top of airway
    const domeW = 128 * s;
    const domeH = 44 * s;
    const activeAromas = this.visualState.aromas;
    const isReceiving = !this.visualState.stuffyNose && activeAromas.length > 0;

    g.fillStyle(isReceiving ? 0xfef9c3 : 0xe2e8f0, 0.94);
    g.fillRoundedRect(
      this.centerX - domeW * 0.5,
      this.airwayTopY - domeH * 0.55,
      domeW,
      domeH,
      20 * s
    );
    g.lineStyle(3 * Math.max(0.7, s), 0x1a233a, 0.9);
    g.strokeRoundedRect(
      this.centerX - domeW * 0.5,
      this.airwayTopY - domeH * 0.55,
      domeW,
      domeH,
      20 * s
    );

    // 5 Olfactory Receptor Bulb Nodes inside the dome
    const nodeCount = 5;
    for (let i = 0; i < nodeCount; i++) {
      const t = (i / (nodeCount - 1)) - 0.5;
      const nx = this.centerX + t * domeW * 0.72;
      const ny = this.airwayTopY - 2 * s + Math.abs(t) * 8 * s;
      let nodeColor = 0x94a3b8;
      if (isReceiving) {
        const aroma = AROMA_BY_ID[activeAromas[i % activeAromas.length]];
        nodeColor = aroma.hex;
      }
      const pulse = isReceiving
        ? 1 + Math.sin(this.simTime * 6 + i) * 0.14 + this.receptorPulse * 0.15
        : 1;
      g.fillStyle(nodeColor, 1);
      g.fillCircle(nx, ny, 8.5 * s * pulse);
      g.lineStyle(2.2 * Math.max(0.7, s), 0x1a233a, 1);
      g.strokeCircle(nx, ny, 8.5 * s * pulse);
    }
  }

  private drawLiquid(): void {
    const g = this.liquidGfx;
    g.clear();

    const s = this.flaskScale;
    const totalTaste =
      this.visualState.tastes.sweet +
      this.visualState.tastes.salty +
      this.visualState.tastes.sour +
      this.visualState.tastes.bitter +
      this.visualState.tastes.umami;
    const fillRatio = Phaser.Math.Clamp(
      0.24 + (totalTaste / 280) * 0.48 + this.visualState.aromas.length * 0.06,
      0.22,
      0.74
    );

    const baseHalfW =
      this.visualState.equippedFlask === 'erlenmeyer'
        ? 118 * s
        : this.visualState.equippedFlask === 'decanter'
          ? 106 * s
          : this.visualState.equippedFlask === 'condenser'
            ? 68 * s
            : 102 * s;
    const topHalfW =
      this.visualState.equippedFlask === 'erlenmeyer'
        ? baseHalfW * (1 - fillRatio * 0.58)
        : this.visualState.equippedFlask === 'decanter'
          ? baseHalfW * (1 - fillRatio * 0.28)
          : baseHalfW * 0.98;

    const bottomY = this.flaskY + 218 * s;
    const liquidH = 225 * s * fillRatio;
    const topY = bottomY - liquidH;

    // Draw vibrant translucent liquid body so glass ticks/coils remain readable
    g.fillStyle(this.visualState.liquidColorHex, 0.56);
    g.beginPath();
    g.moveTo(this.centerX - baseHalfW, bottomY - 12 * s);
    g.lineTo(this.centerX - topHalfW, topY);

    const steps = 12;
    for (let i = 0; i <= steps; i++) {
      const frac = i / steps;
      const x = Phaser.Math.Linear(this.centerX - topHalfW, this.centerX + topHalfW, frac);
      const wave = Math.sin(this.simTime * 4.5 + frac * Math.PI * 3) * (5 * s);
      g.lineTo(x, topY + wave);
    }

    g.lineTo(this.centerX + baseHalfW, bottomY - 12 * s);
    g.closePath();
    g.fillPath();

    // Richer bottom liquid glow ellipse for 3D cylindrical volume
    g.fillStyle(this.visualState.liquidColorHex, 0.34);
    g.fillEllipse(this.centerX, bottomY - 12 * s, baseHalfW * 2, 26 * s);

    // Bright surface meniscus ellipse + highlight wave
    g.fillStyle(0xffffff, 0.32);
    g.fillEllipse(this.centerX, topY, topHalfW * 2, 16 * s);
    g.lineStyle(3 * Math.max(0.7, s / 0.48), 0xffffff, 0.78);
    g.beginPath();
    for (let i = 0; i <= steps; i++) {
      const frac = i / steps;
      const x = Phaser.Math.Linear(this.centerX - topHalfW, this.centerX + topHalfW, frac);
      const wave = Math.sin(this.simTime * 4.5 + frac * Math.PI * 3) * (5 * s);
      if (i === 0) g.moveTo(x, topY + wave);
      else g.lineTo(x, topY + wave);
    }
    g.strokePath();

    // Plasma Stirrer cyan energy vortex inside liquid if equipped!
    if (this.visualState.equippedGear.includes('stirrer')) {
      g.lineStyle(3 * Math.max(0.7, s / 0.48), 0x22d3ee, 0.85);
      for (let ring = 0; ring < 3; ring++) {
        const ry = bottomY - (32 + ring * 44) * s;
        if (ry > topY + 12 * s) {
          const rx = (28 + ring * 18) * s;
          const phase = this.simTime * 5 + ring * 1.4;
          g.strokeEllipse(this.centerX + Math.sin(phase) * 6 * s, ry, rx * 2, 12 * s);
        }
      }
    }

    // Rising effervescent bubbles inside liquid
    for (const b of this.bubbles) {
      const bx = this.centerX + b.x * 0.85;
      const by = bottomY - 18 * s - ((b.y + 40 * s) % Math.max(24, liquidH));
      if (by > topY + 8 * s && by < bottomY - 14 * s) {
        g.fillStyle(0xffffff, Math.min(0.85, b.alpha + 0.2));
        g.fillCircle(bx, by, b.r);
      }
    }
  }

  private drawAromaCloudsAndBlockade(): void {
    const g = this.cloudsGfx;
    g.clear();

    // Draw floating geometric aroma clouds
    for (const c of this.clouds) {
      g.fillStyle(c.color, c.alpha * 0.88);
      g.lineStyle(2.4, 0x1a233a, c.alpha);
      this.drawGeometricShape(g, c.shape, c.x, c.y, c.size, c.rot);
    }

    // Draw animated Stuffy Nose Blockade Clamp across the retronasal airway!
    if (this.blockAnim > 0.03) {
      const s = this.flaskScale / 0.48;
      const spread = (1 - this.blockAnim) * 52 * s;
      const y = this.airwayBlockY;

      // Puffy coral-red congestion cloud barrier
      g.fillStyle(0xff5d73, 0.92 * this.blockAnim);
      g.lineStyle(3 * Math.max(0.7, s), 0x1a233a, this.blockAnim);

      const leftX = this.centerX - 18 * s - spread;
      const rightX = this.centerX + 18 * s + spread;
      g.fillCircle(leftX, y, 18 * s);
      g.strokeCircle(leftX, y, 18 * s);
      g.fillCircle(rightX, y, 18 * s);
      g.strokeCircle(rightX, y, 18 * s);

      if (this.blockAnim > 0.5) {
        g.fillCircle(this.centerX, y - 4 * s, 21 * s * this.blockAnim);
        g.strokeCircle(this.centerX, y - 4 * s, 21 * s * this.blockAnim);
        // Bold X block mark
        g.lineStyle(4 * Math.max(0.7, s), 0xffffff, this.blockAnim);
        const xs = 9 * s;
        g.beginPath();
        g.moveTo(this.centerX - xs, y - 4 * s - xs);
        g.lineTo(this.centerX + xs, y - 4 * s + xs);
        g.moveTo(this.centerX + xs, y - 4 * s - xs);
        g.lineTo(this.centerX - xs, y - 4 * s + xs);
        g.strokePath();
      }
    }
  }

  private drawGeometricShape(
    g: Phaser.GameObjects.Graphics,
    shape: AromaShape,
    x: number,
    y: number,
    r: number,
    rot: number
  ): void {
    const drawPoly = (sides: number) => {
      g.beginPath();
      for (let i = 0; i < sides; i++) {
        const ang = rot + (i / sides) * Math.PI * 2;
        const px = x + Math.cos(ang) * r;
        const py = y + Math.sin(ang) * r;
        if (i === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.closePath();
      g.fillPath();
      g.strokePath();
    };

    switch (shape) {
      case 'triangle':
        drawPoly(3);
        break;
      case 'diamond':
        drawPoly(4);
        break;
      case 'pentagon':
        drawPoly(5);
        break;
      case 'hexagon':
        drawPoly(6);
        break;
      case 'octagon':
        drawPoly(8);
        break;
      case 'star': {
        g.beginPath();
        const pts = 8;
        for (let i = 0; i < pts; i++) {
          const rad = i % 2 === 0 ? r * 1.15 : r * 0.5;
          const ang = rot + (i / pts) * Math.PI * 2;
          const px = x + Math.cos(ang) * rad;
          const py = y + Math.sin(ang) * rad;
          if (i === 0) g.moveTo(px, py);
          else g.lineTo(px, py);
        }
        g.closePath();
        g.fillPath();
        g.strokePath();
        break;
      }
      case 'shield': {
        g.beginPath();
        g.moveTo(x - r * 0.8, y - r * 0.7);
        g.lineTo(x + r * 0.8, y - r * 0.7);
        g.lineTo(x + r * 0.9, y + r * 0.2);
        g.lineTo(x, y + r);
        g.lineTo(x - r * 0.9, y + r * 0.2);
        g.closePath();
        g.fillPath();
        g.strokePath();
        break;
      }
      case 'ring': {
        g.fillCircle(x, y, r);
        g.strokeCircle(x, y, r);
        g.fillStyle(0xffffff, 0.75);
        g.fillCircle(x, y, r * 0.42);
        break;
      }
    }
  }

  private drawSparks(): void {
    const g = this.fxGfx;
    g.clear();
    for (const sp of this.sparks) {
      const a = 1 - sp.life / sp.maxLife;
      g.fillStyle(sp.color, a);
      g.fillCircle(sp.x, sp.y, sp.size * (0.4 + a * 0.6));
    }
  }
}
