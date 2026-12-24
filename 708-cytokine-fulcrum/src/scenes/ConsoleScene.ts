import Phaser from 'phaser';
import { CytokineSimulation } from '../simulation';

interface OrbitParticle {
  sprite: Phaser.GameObjects.Image;
  angle: number;
  radius: number;
  speed: number;
  baseScale: number;
  phase: number;
}

interface EdemaBubble {
  xNorm: number;
  yNorm: number;
  r: number;
  speed: number;
}

interface ShockRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: number;
  alpha: number;
}

export class ConsoleScene extends Phaser.Scene {
  private sim!: CytokineSimulation;

  private bg!: Phaser.GameObjects.Image;
  private alveoli!: Phaser.GameObjects.Image;
  private alveoliGlow!: Phaser.GameObjects.Graphics;
  private conduitsGfx!: Phaser.GameObjects.Graphics;
  private fluidGfx!: Phaser.GameObjects.Graphics;
  private fulcrumGfx!: Phaser.GameObjects.Graphics;
  private o2Gfx!: Phaser.GameObjects.Graphics;
  private fxGfx!: Phaser.GameObjects.Graphics;

  private virusPool: OrbitParticle[] = [];
  private immunePool: OrbitParticle[] = [];
  private tregPool: OrbitParticle[] = [];
  private edemaBubbles: EdemaBubble[] = [];
  private shockRings: ShockRing[] = [];

  private alertIcons: Phaser.GameObjects.Image[] = [];

  // Canvas-rendered telemetry readouts integrated with the fulcrum & SpO2 column
  private txtViral!: Phaser.GameObjects.Text;
  private txtImmune!: Phaser.GameObjects.Text;
  private txtFluid!: Phaser.GameObjects.Text;
  private txtZone!: Phaser.GameObjects.Text;
  private txtO2Pct!: Phaser.GameObjects.Text;
  private txtO2Label!: Phaser.GameObjects.Text;

  // Layout geometry computed on resize
  private cx = 640;
  private cy = 310;
  private alveoliScale = 0.56;
  private alveoliRadius = 115;
  private fulcrumX = 640;
  private fulcrumY = 515;
  private fulcrumHalfW = 190;
  private o2X = 1140;
  private o2Top = 120;
  private o2Height = 360;
  private o2Width = 34;

  private flushFlash = 0;
  private surgeFlash = 0;
  private animTime = 0;

  private boundResize?: (gameSize: Phaser.Structs.Size) => void;
  private unsubs: Array<() => void> = [];

  constructor() {
    super({ key: 'ConsoleScene' });
  }

  public bindSimulation(sim: CytokineSimulation): void {
    this.sim = sim;
  }

  preload(): void {
    this.load.image('console_bg', 'assets/backgrounds/console_bg.png');
    this.load.image('alveoli_cluster', 'assets/sprites/alveoli_cluster.png');
    this.load.image('virus_cell', 'assets/sprites/virus_cell.png');
    this.load.image('immune_cell', 'assets/sprites/immune_cell.png');
    this.load.image('treg_cell', 'assets/sprites/treg_cell.png');
    this.load.image('o2_alert_icon', 'assets/sprites/o2_alert_icon.png');
  }

  create(): void {
    this.virusPool = [];
    this.immunePool = [];
    this.tregPool = [];
    this.edemaBubbles = [];
    this.shockRings = [];
    this.alertIcons = [];
    this.unsubs = [];
    this.flushFlash = 0;
    this.surgeFlash = 0;

    // 1. Background
    this.bg = this.add.image(0, 0, 'console_bg').setOrigin(0.5, 0.5).setDepth(0);

    // 2. Feedback loop conduits (behind alveoli)
    this.conduitsGfx = this.add.graphics().setDepth(2);

    // 3. Alveoli ambient halo + main alveoli sprite + dynamic fluid overlay
    this.alveoliGlow = this.add.graphics().setDepth(3);
    this.alveoli = this.add.image(this.cx, this.cy, 'alveoli_cluster').setOrigin(0.5, 0.5).setDepth(4);
    this.fluidGfx = this.add.graphics().setDepth(5);

    // 4. Orbiting biological cell pools
    for (let i = 0; i < 14; i++) {
      const sprite = this.add.image(this.cx, this.cy, 'virus_cell').setDepth(6).setAlpha(0);
      this.virusPool.push({
        sprite,
        angle: (i / 14) * Math.PI * 2,
        radius: 0.45 + (i % 5) * 0.16,
        speed: 0.45 + (i % 4) * 0.14,
        baseScale: 0.16 + (i % 3) * 0.035,
        phase: i * 1.13,
      });
    }

    for (let i = 0; i < 14; i++) {
      const sprite = this.add.image(this.cx, this.cy, 'immune_cell').setDepth(7).setAlpha(0);
      this.immunePool.push({
        sprite,
        angle: (i / 14) * Math.PI * 2 + 0.3,
        radius: 0.38 + (i % 4) * 0.17,
        speed: -(0.52 + (i % 3) * 0.18),
        baseScale: 0.17 + (i % 3) * 0.035,
        phase: i * 1.47,
      });
    }

    for (let i = 0; i < 10; i++) {
      const sprite = this.add.image(this.cx, this.cy, 'treg_cell').setDepth(8).setAlpha(0);
      this.tregPool.push({
        sprite,
        angle: (i / 10) * Math.PI * 2,
        radius: 0.55 + (i % 3) * 0.15,
        speed: 0.8 + (i % 3) * 0.2,
        baseScale: 0.16 + (i % 2) * 0.03,
        phase: i * 0.9,
      });
    }

    // Edema bubbles inside alveoli
    for (let i = 0; i < 16; i++) {
      this.edemaBubbles.push({
        xNorm: (Math.random() - 0.5) * 1.3,
        yNorm: Math.random(),
        r: 2.5 + Math.random() * 4.5,
        speed: 0.18 + Math.random() * 0.3,
      });
    }

    // 5. Shockwave FX layer
    this.fxGfx = this.add.graphics().setDepth(9);

    // 6. Balance Scale Fulcrum & Oxygen Meter layers
    this.fulcrumGfx = this.add.graphics().setDepth(10);
    this.o2Gfx = this.add.graphics().setDepth(10);

    // 7. Flashing Oxygen Alert Bubble icons next to SpO2 meter
    for (let i = 0; i < 2; i++) {
      const icon = this.add.image(0, 0, 'o2_alert_icon').setOrigin(0.5, 0.5).setDepth(12).setAlpha(0);
      this.alertIcons.push(icon);
    }

    // 8. Integrated console labels
    const labelStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: '"Chakra Petch", sans-serif',
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#eaf6ff',
      stroke: '#050b14',
      strokeThickness: 3,
    };

    const monoStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: '"Space Mono", monospace',
      fontSize: '16px',
      fontStyle: 'bold',
      color: '#38e8ff',
      stroke: '#050b14',
      strokeThickness: 4,
    };

    this.txtViral = this.add.text(0, 0, 'VIRUS 34%', { ...labelStyle, color: '#ff6b85' }).setOrigin(0.5, 0.5).setDepth(12);
    this.txtImmune = this.add.text(0, 0, 'CYTOKINES 36%', { ...labelStyle, color: '#ff964f' }).setOrigin(0.5, 0.5).setDepth(12);
    this.txtFluid = this.add.text(0, 0, 'ALVEOLAR FLUID 10%', { ...labelStyle, color: '#7be0ff', fontSize: '12px' }).setOrigin(0.5, 0.5).setDepth(12);
    this.txtZone = this.add.text(0, 0, 'HOMEOSTASIS', { ...labelStyle, color: '#34f5a5', fontSize: '12px' }).setOrigin(0.5, 0.5).setDepth(12);
    this.txtO2Pct = this.add.text(0, 0, '96%', monoStyle).setOrigin(0.5, 0.5).setDepth(12);
    this.txtO2Label = this.add.text(0, 0, 'SpO₂', { ...labelStyle, color: '#9bc4df', fontSize: '12px' }).setOrigin(0.5, 0.5).setDepth(12);

    // Subscribe to simulation visual events
    if (this.sim) {
      const onFlush = () => {
        this.flushFlash = 1.0;
        this.shockRings.push({
          x: this.cx,
          y: this.cy,
          radius: 25,
          maxRadius: this.alveoliRadius * 1.9,
          color: 0x38e8ff,
          alpha: 0.95,
        });
      };
      const onTreg = () => {
        this.shockRings.push({
          x: this.cx,
          y: this.cy,
          radius: this.alveoliRadius * 1.35,
          maxRadius: 24,
          color: 0x34f5a5,
          alpha: 0.72,
        });
      };
      const onBoost = () => {
        this.shockRings.push({
          x: this.cx,
          y: this.cy,
          radius: 30,
          maxRadius: this.alveoliRadius * 1.45,
          color: 0xff3b5c,
          alpha: 0.72,
        });
      };
      const onSurge = () => {
        this.surgeFlash = 1.0;
        this.shockRings.push({
          x: this.cx,
          y: this.cy,
          radius: 18,
          maxRadius: this.alveoliRadius * 1.75,
          color: 0xff2255,
          alpha: 0.9,
        });
      };

      this.sim.on('flush', onFlush);
      this.sim.on('tregDeploy', onTreg);
      this.sim.on('boostPulse', onBoost);
      this.sim.on('surgePulse', onSurge);

      this.unsubs.push(
        () => this.sim.off('flush', onFlush),
        () => this.sim.off('tregDeploy', onTreg),
        () => this.sim.off('boostPulse', onBoost),
        () => this.sim.off('surgePulse', onSurge),
      );
    }

    this.layoutScene(this.scale.width, this.scale.height);

    this.boundResize = (gameSize: Phaser.Structs.Size) => {
      this.layoutScene(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.boundResize);

    this.events.once('shutdown', () => {
      if (this.boundResize) {
        this.scale.off('resize', this.boundResize);
        this.boundResize = undefined;
      }
      for (const fn of this.unsubs) fn();
      this.unsubs = [];
    });
  }

  private layoutScene(w: number, h: number): void {
    if (!this.bg || !this.alveoli) return;

    const compactH = h < 480;
    const narrowW = w < 640;

    // Cover background proportionally
    const bgScale = Math.max(w / 2048, h / 1024);
    this.bg.setPosition(w * 0.5, h * 0.5).setScale(bgScale);

    // Reserve top bar (~68px desktop / ~48px compact) and bottom deck (~88px desktop / ~66px compact)
    const topSafe = compactH ? 48 : 74;
    const bottomSafe = compactH ? 66 : 92;
    const usableH = Math.max(160, h - topSafe - bottomSafe);

    // Leave room on the right for the vertical SpO2 column + warning bubbles
    const o2MarginRight = narrowW ? 36 : compactH ? 48 : 68;
    this.o2X = w - o2MarginRight;
    this.o2Width = compactH ? 24 : 32;
    this.o2Height = Math.min(usableH * 0.78, compactH ? 195 : 350);
    this.o2Top = topSafe + (usableH - this.o2Height) * 0.5;

    // Center the alveoli & fulcrum slightly left of viewport center so SpO2 meter feels balanced
    this.cx = narrowW ? w * 0.43 : w * 0.46;
    this.cy = topSafe + usableH * (compactH ? 0.37 : 0.39);

    const maxAlveoliPx = Math.min(usableH * (compactH ? 0.58 : 0.54), (w - 140) * 0.48, 310);
    this.alveoliScale = Math.max(0.24, maxAlveoliPx / 512);
    this.alveoliRadius = maxAlveoliPx * 0.44;
    this.alveoli.setPosition(this.cx, this.cy).setScale(this.alveoliScale);

    // Balance Scale Fulcrum sits directly below the alveoli cluster
    this.fulcrumX = this.cx;
    this.fulcrumY = topSafe + usableH * (compactH ? 0.80 : 0.79);
    this.fulcrumHalfW = Math.min(w * 0.28, compactH ? 145 : 210);

    // Position static SpO2 labels
    this.txtO2Label.setPosition(this.o2X, this.o2Top - (compactH ? 14 : 18));
    this.txtO2Pct.setPosition(this.o2X, this.o2Top + this.o2Height + (compactH ? 16 : 22));
    this.txtO2Pct.setFontSize(compactH ? '14px' : '17px');

    const iconScale = compactH ? 0.14 : 0.18;
    for (const icon of this.alertIcons) {
      icon.setScale(iconScale);
    }
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    this.animTime += dt;

    if (this.sim) {
      this.sim.step(dt);
    }
    if (!this.sim) return;

    this.flushFlash = Math.max(0, this.flushFlash - dt * 1.6);
    this.surgeFlash = Math.max(0, this.surgeFlash - dt * 1.8);

    this.renderConduits();
    this.renderAlveoliAndFluid(dt);
    this.renderParticles(dt);
    this.renderShockRings(dt);
    this.renderFulcrum();
    this.renderO2Meter();
  }

  private renderConduits(): void {
    const g = this.conduitsGfx;
    g.clear();

    const viralNorm = this.sim.viralLoad / 100;
    const inflamNorm = this.sim.inflammation / 100;
    const tregActive = this.sim.inputs.tregHold && this.sim.tregReserve > 1;
    const boostActive = this.sim.inputs.boostHold;

    const maxTiltRad = 0.23;
    const angle = this.sim.fulcrumAngle * maxTiltRad;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const leftX = this.fulcrumX - this.fulcrumHalfW * cos;
    const leftY = this.fulcrumY - this.fulcrumHalfW * sin;
    const rightX = this.fulcrumX + this.fulcrumHalfW * cos;
    const rightY = this.fulcrumY + this.fulcrumHalfW * sin;

    // Left feedback loop: Viral Load -> Alveoli (Crimson/Magenta)
    const leftPts = this.sampleQuad(leftX, leftY, leftX - 45, (leftY + this.cy) * 0.5, this.cx - this.alveoliRadius * 0.72, this.cy + 10, 18);
    g.lineStyle(boostActive ? 5 : 3, 0xff3b5c, 0.22 + viralNorm * 0.45);
    this.strokePolyline(g, leftPts);

    // Animated pulses along viral loop
    for (let i = 0; i < 3; i++) {
      const t = (this.animTime * (0.4 + viralNorm * 0.9) + i / 3) % 1;
      const p = this.evalQuad(leftX, leftY, leftX - 45, (leftY + this.cy) * 0.5, this.cx - this.alveoliRadius * 0.72, this.cy + 10, t);
      g.fillStyle(0xff4d73, 0.55 + viralNorm * 0.45);
      g.fillCircle(p.x, p.y, 3.5 + viralNorm * 3);
    }

    // Right feedback loop: Cytokine Storm -> Alveoli (Orange-Red)
    const rightPts = this.sampleQuad(rightX, rightY, rightX + 45, (rightY + this.cy) * 0.5, this.cx + this.alveoliRadius * 0.72, this.cy + 10, 18);
    g.lineStyle(inflamNorm > 0.55 ? 5 : 3, 0xff7b36, 0.22 + inflamNorm * 0.5);
    this.strokePolyline(g, rightPts);

    for (let i = 0; i < 3; i++) {
      const t = (this.animTime * (0.45 + inflamNorm * 1.1) + i / 3) % 1;
      const p = this.evalQuad(rightX, rightY, rightX + 45, (rightY + this.cy) * 0.5, this.cx + this.alveoliRadius * 0.72, this.cy + 10, t);
      g.fillStyle(0xff8e42, 0.55 + inflamNorm * 0.45);
      g.fillCircle(p.x, p.y, 3.5 + inflamNorm * 3.5);
    }

    // Center T-Reg Anti-Inflammatory Conduit (Cyan/Emerald)
    const cyBottom = this.fulcrumY - 12;
    g.lineStyle(tregActive ? 6 : 2.5, 0x38e8ff, tregActive ? 0.85 : 0.25);
    g.lineBetween(this.cx, cyBottom, this.cx, this.cy + this.alveoliRadius * 0.75);
    if (tregActive || this.sim.inHomeostasis) {
      for (let i = 0; i < 3; i++) {
        const t = (this.animTime * (tregActive ? 1.8 : 0.7) + i / 3) % 1;
        const py = Phaser.Math.Linear(cyBottom, this.cy + this.alveoliRadius * 0.65, t);
        g.fillStyle(0x38e8ff, tregActive ? 0.95 : 0.5);
        g.fillCircle(this.cx, py, tregActive ? 5 : 3);
      }
    }

    // Oxygen transfer link: Alveoli -> SpO2 Meter
    const o2MidY = this.o2Top + this.o2Height * 0.5;
    const o2Norm = this.sim.oxygen / 100;
    const o2Color = o2Norm > 0.7 ? 0x38e8ff : o2Norm > 0.42 ? 0xffb830 : 0xff3b5c;
    const o2Pts = this.sampleQuad(this.cx + this.alveoliRadius * 0.85, this.cy - 10, (this.cx + this.o2X) * 0.52, this.cy - 30, this.o2X - this.o2Width * 0.7, o2MidY, 16);
    g.lineStyle(2.5, o2Color, 0.28 + o2Norm * 0.3);
    this.strokePolyline(g, o2Pts);
    for (let i = 0; i < 2; i++) {
      const t = (this.animTime * (0.35 + o2Norm * 0.65) + i * 0.5) % 1;
      const p = this.evalQuad(this.cx + this.alveoliRadius * 0.85, this.cy - 10, (this.cx + this.o2X) * 0.52, this.cy - 30, this.o2X - this.o2Width * 0.7, o2MidY, t);
      g.fillStyle(o2Color, 0.85);
      g.fillCircle(p.x, p.y, 3.5);
    }
  }

  private renderAlveoliAndFluid(dt: number): void {
    const inflamNorm = this.sim.inflammation / 100;
    const fluidNorm = this.sim.alveolarFluid / 100;
    const o2Norm = this.sim.oxygen / 100;

    // Breathing rate speeds up as oxygen drops (tachypnea!)
    const breathFreq = 1.8 + (1 - o2Norm) * 2.8;
    const breathAmp = 0.032 + (1 - fluidNorm) * 0.018;
    const breath = 1 + Math.sin(this.animTime * breathFreq) * breathAmp;
    this.alveoli.setScale(this.alveoliScale * breath);

    // Subtle tint shift: healthy cyan-white -> inflamed crimson -> emergency flush bright cyan
    if (this.flushFlash > 0.05) {
      this.alveoli.setTint(0x88f7ff);
    } else if (this.surgeFlash > 0.1 || inflamNorm > 0.68) {
      this.alveoli.setTint(0xff9aa8);
    } else if (this.sim.inHomeostasis) {
      this.alveoli.setTint(0xd6fff2);
    } else {
      this.alveoli.clearTint();
    }

    // Ambient chamber ring glow behind alveoli
    const glow = this.alveoliGlow;
    glow.clear();
    const haloColor = this.sim.inHomeostasis
      ? 0x34f5a5
      : inflamNorm > 0.6
        ? 0xff3b5c
        : 0x38e8ff;
    glow.fillStyle(haloColor, 0.08 + 0.05 * Math.sin(this.animTime * 2.2));
    glow.fillCircle(this.cx, this.cy, this.alveoliRadius * 1.25);
    glow.lineStyle(1.5, haloColor, 0.3);
    glow.strokeCircle(this.cx, this.cy, this.alveoliRadius * 1.18);

    // Dynamic Alveolar Fluid (pulmonary edema) rendered as a smooth liquid polygon inside the circular basin
    const fg = this.fluidGfx;
    fg.clear();

    const r = this.alveoliRadius * 0.94;
    if (fluidNorm > 0.02) {
      const clampedFluid = Math.min(0.97, fluidNorm);
      const fillHeight = r * 2 * clampedFluid;
      const topY = this.cy + r - fillHeight;
      const fluidColor = inflamNorm > 0.6 ? 0xff5a6e : 0x2ec8ff;
      const fluidAlpha = 0.24 + fluidNorm * 0.34;

      const sinTheta = Phaser.Math.Clamp((topY - this.cy) / r, -0.98, 0.98);
      const rightAngle = Math.asin(sinTheta);
      const leftAngle = Math.PI - rightAngle;

      // Smooth polygon: surface wave left->right, then circular arc right->bottom->left
      fg.fillStyle(fluidColor, fluidAlpha);
      fg.beginPath();
      const waveSteps = 16;
      const leftEdgeX = this.cx + Math.cos(leftAngle) * r;
      const rightEdgeX = this.cx + Math.cos(rightAngle) * r;
      for (let s = 0; s <= waveSteps; s++) {
        const frac = s / waveSteps;
        const x = Phaser.Math.Linear(leftEdgeX, rightEdgeX, frac);
        const edgeFade = Math.sin(frac * Math.PI);
        const y = topY + Math.sin(this.animTime * 5 + frac * Math.PI * 3) * 3.0 * edgeFade;
        if (s === 0) fg.moveTo(x, y);
        else fg.lineTo(x, y);
      }
      const arcSteps = 28;
      for (let a = 1; a <= arcSteps; a++) {
        const ang = Phaser.Math.Linear(rightAngle, leftAngle, a / arcSteps);
        fg.lineTo(this.cx + Math.cos(ang) * r, this.cy + Math.sin(ang) * r);
      }
      fg.closePath();
      fg.fillPath();

      // Glowing fluid surface meniscus line
      fg.lineStyle(2.5, inflamNorm > 0.6 ? 0xffa6b3 : 0x8ef3ff, 0.88);
      fg.beginPath();
      for (let s = 0; s <= waveSteps; s++) {
        const frac = s / waveSteps;
        const x = Phaser.Math.Linear(leftEdgeX, rightEdgeX, frac);
        const edgeFade = Math.sin(frac * Math.PI);
        const y = topY + Math.sin(this.animTime * 5 + frac * Math.PI * 3) * 3.0 * edgeFade;
        if (s === 0) fg.moveTo(x, y);
        else fg.lineTo(x, y);
      }
      fg.strokePath();

      // Rising edema bubbles inside fluid
      fg.fillStyle(0xd6f9ff, 0.55);
      for (const b of this.edemaBubbles) {
        b.yNorm -= b.speed * dt * (0.6 + fluidNorm);
        if (b.yNorm < 0) {
          b.yNorm = 1;
          b.xNorm = (Math.random() - 0.5) * 1.4;
        }
        const by = topY + b.yNorm * fillHeight;
        const dy = by - this.cy;
        if (Math.abs(dy) < r * 0.9) {
          const maxW = Math.sqrt(Math.max(0, r * r - dy * dy)) * 0.82;
          const bx = this.cx + clampNorm(b.xNorm) * maxW;
          fg.fillCircle(bx, by, b.r * (0.7 + fluidNorm * 0.5));
        }
      }
    }

    // Fluid percentage readout tucked cleanly under the alveoli
    this.txtFluid.setPosition(this.cx, this.cy + this.alveoliRadius * 1.13);
    this.txtFluid.setText(`ALVEOLAR FLUID ${Math.round(this.sim.alveolarFluid)}%`);
    this.txtFluid.setColor(this.sim.alveolarFluid > 55 ? '#ff7a92' : this.sim.alveolarFluid > 30 ? '#ffb830' : '#7be0ff');
  }

  private renderParticles(dt: number): void {
    const viralCount = Math.round((this.sim.viralLoad / 100) * this.virusPool.length);
    const immuneCount = Math.round((this.sim.inflammation / 100) * this.immunePool.length);
    const tregActive = this.sim.inputs.tregHold && this.sim.tregReserve > 1;
    const tregCount = tregActive ? this.tregPool.length : this.sim.inHomeostasis ? 4 : 2;

    const scaleFactor = this.alveoliScale / 0.56;

    // Virus cells orbiting and pressing inward
    for (let i = 0; i < this.virusPool.length; i++) {
      const p = this.virusPool[i];
      const active = i < viralCount;
      const targetAlpha = active ? 0.92 : 0;
      p.sprite.alpha += (targetAlpha - p.sprite.alpha) * Math.min(1, dt * 6);
      if (p.sprite.alpha < 0.02) continue;

      p.angle += p.speed * dt * (0.8 + (this.sim.viralLoad / 100) * 0.9);
      const rad = this.alveoliRadius * p.radius * (1.15 - (this.sim.viralLoad / 100) * 0.25);
      const x = this.cx + Math.cos(p.angle) * rad;
      const y = this.cy + Math.sin(p.angle) * rad * 0.85;
      p.sprite.setPosition(x, y);
      p.sprite.setScale(p.baseScale * scaleFactor * (0.92 + 0.12 * Math.sin(this.animTime * 4 + p.phase)));
      p.sprite.rotation = p.angle * 0.6;
    }

    // Pro-inflammatory immune macrophages swarming into alveoli
    for (let i = 0; i < this.immunePool.length; i++) {
      const p = this.immunePool[i];
      const active = i < immuneCount;
      const targetAlpha = active ? 0.92 : 0;
      p.sprite.alpha += (targetAlpha - p.sprite.alpha) * Math.min(1, dt * 6);
      if (p.sprite.alpha < 0.02) continue;

      p.angle += p.speed * dt * (0.8 + (this.sim.inflammation / 100) * 1.1);
      const rad = this.alveoliRadius * p.radius * (1.2 - (this.sim.inflammation / 100) * 0.35);
      const x = this.cx + Math.cos(p.angle) * rad;
      const y = this.cy + Math.sin(p.angle) * rad * 0.88;
      p.sprite.setPosition(x, y);
      p.sprite.setScale(p.baseScale * scaleFactor * (0.94 + 0.14 * Math.cos(this.animTime * 5 + p.phase)));
      p.sprite.rotation = -p.angle * 0.8;
    }

    // Regulatory T-Cells calming the outer perimeter
    for (let i = 0; i < this.tregPool.length; i++) {
      const p = this.tregPool[i];
      const active = i < tregCount;
      const targetAlpha = active ? (tregActive ? 0.95 : 0.55) : 0;
      p.sprite.alpha += (targetAlpha - p.sprite.alpha) * Math.min(1, dt * 8);
      if (p.sprite.alpha < 0.02) continue;

      p.angle += p.speed * dt * (tregActive ? 1.8 : 0.65);
      const rad = this.alveoliRadius * (tregActive ? 0.88 : 1.12);
      const x = this.cx + Math.cos(p.angle) * rad;
      const y = this.cy + Math.sin(p.angle) * rad * 0.92;
      p.sprite.setPosition(x, y);
      p.sprite.setScale(p.baseScale * scaleFactor * (tregActive ? 1.12 : 0.88));
    }
  }

  private renderShockRings(dt: number): void {
    const g = this.fxGfx;
    g.clear();
    for (let i = this.shockRings.length - 1; i >= 0; i--) {
      const ring = this.shockRings[i];
      ring.radius += (ring.maxRadius - ring.radius) * Math.min(1, dt * 6.5);
      ring.alpha -= dt * 1.45;
      if (ring.alpha <= 0.02) {
        this.shockRings.splice(i, 1);
        continue;
      }
      g.lineStyle(3, ring.color, ring.alpha);
      g.strokeCircle(ring.x, ring.y, ring.radius);
    }
  }

  private renderFulcrum(): void {
    const g = this.fulcrumGfx;
    g.clear();

    const fx = this.fulcrumX;
    const fy = this.fulcrumY;
    const hw = this.fulcrumHalfW;
    const maxTiltRad = 0.23; // ~13 degrees visual tilt
    const angle = this.sim.fulcrumAngle * maxTiltRad;

    // Homeostasis reference arc behind the pivot
    g.lineStyle(6, 0x34f5a5, this.sim.inHomeostasis ? 0.48 : 0.16);
    g.beginPath();
    g.arc(fx, fy, 46, -Math.PI * 0.62, -Math.PI * 0.38, false);
    g.strokePath();

    // Fulcrum triangular base pedestal
    g.fillStyle(0x13263d, 0.95);
    g.lineStyle(2, this.sim.inHomeostasis ? 0x34f5a5 : 0x38e8ff, 0.8);
    g.beginPath();
    g.moveTo(fx, fy + 2);
    g.lineTo(fx - 20, fy + 26);
    g.lineTo(fx + 20, fy + 26);
    g.closePath();
    g.fillPath();
    g.strokePath();

    // Beam endpoints rotated around pivot
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const lx = fx - hw * cos;
    const ly = fy - hw * sin;
    const rx = fx + hw * cos;
    const ry = fy + hw * sin;

    // Beam glow + core bar
    const beamColor = this.sim.inHomeostasis
      ? 0x34f5a5
      : this.sim.fulcrumAngle > 0.35
        ? 0xff7b36
        : this.sim.fulcrumAngle < -0.35
          ? 0xff3b5c
          : 0x38e8ff;

    g.lineStyle(9, beamColor, 0.22);
    g.lineBetween(lx, ly, rx, ry);
    g.lineStyle(4, beamColor, 0.95);
    g.lineBetween(lx, ly, rx, ry);

    // Left Pan (Viral Load)
    g.fillStyle(0x2a0f1c, 0.92);
    g.lineStyle(2, 0xff3b5c, 0.95);
    g.fillCircle(lx, ly, 14);
    g.strokeCircle(lx, ly, 14);
    g.fillStyle(0xff3b5c, 0.85);
    g.fillCircle(lx, ly, 4 + (this.sim.viralLoad / 100) * 7);

    // Right Pan (Cytokine / Immune)
    g.fillStyle(0x2e170c, 0.92);
    g.lineStyle(2, 0xff8c42, 0.95);
    g.fillCircle(rx, ry, 14);
    g.strokeCircle(rx, ry, 14);
    g.fillStyle(0xff8c42, 0.85);
    g.fillCircle(rx, ry, 4 + (this.sim.inflammation / 100) * 7);

    // Center pivot ring
    g.fillStyle(0x0b1a2d, 1);
    g.lineStyle(2.5, 0x38e8ff, 1);
    g.fillCircle(fx, fy, 9);
    g.strokeCircle(fx, fy, 9);

    // Sliding Equilibrium Bead along beam
    const beadDist = this.sim.fulcrumAngle * (hw - 26);
    const bx = fx + beadDist * cos;
    const by = fy + beadDist * sin;
    g.fillStyle(0xffffff, 0.95);
    g.fillCircle(bx, by, 5.5);

    // Position fulcrum labels
    this.txtViral.setPosition(lx, ly + 25).setText(`VIRUS ${Math.round(this.sim.viralLoad)}%`);
    this.txtImmune.setPosition(rx, ry + 25).setText(`CYTOKINES ${Math.round(this.sim.inflammation)}%`);

    let zoneText = 'HOMEOSTASIS';
    let zoneColor = '#34f5a5';
    if (!this.sim.inHomeostasis) {
      if (this.sim.inflammation > 60) {
        zoneText = 'CYTOKINE STORM RISK';
        zoneColor = '#ff8c42';
      } else if (this.sim.viralLoad > 56) {
        zoneText = 'VIRAL REBOUND';
        zoneColor = '#ff5a78';
      } else {
        zoneText = 'STABILIZING...';
        zoneColor = '#38e8ff';
      }
    }
    this.txtZone.setPosition(fx, fy + 38).setText(zoneText).setColor(zoneColor);
  }

  private renderO2Meter(): void {
    const g = this.o2Gfx;
    g.clear();

    const x = this.o2X - this.o2Width * 0.5;
    const y = this.o2Top;
    const w = this.o2Width;
    const h = this.o2Height;
    const o2Norm = this.sim.oxygen / 100;
    const alertLevel = this.sim.getO2AlertLevel();

    const fillColor = alertLevel === 2 ? 0xff3b5c : alertLevel === 1 ? 0xffb830 : 0x38e8ff;

    // Outer casing
    g.fillStyle(0x081322, 0.9);
    g.lineStyle(2, alertLevel === 2 ? 0xff3b5c : 0x38e8ff, alertLevel === 2 ? 0.95 : 0.45);
    g.fillRoundedRect(x, y, w, h, 10);
    g.strokeRoundedRect(x, y, w, h, 10);

    // Danger zone threshold ticks (70% and 42%)
    const y70 = y + h * (1 - 0.7);
    const y42 = y + h * (1 - 0.42);
    g.lineStyle(1.5, 0xffb830, 0.5);
    g.lineBetween(x - 4, y70, x + w + 4, y70);
    g.lineStyle(1.5, 0xff3b5c, 0.7);
    g.lineBetween(x - 4, y42, x + w + 4, y42);

    // Liquid O2 fill bar
    const pad = 4;
    const innerH = h - pad * 2;
    const fillH = Math.max(0, innerH * o2Norm);
    const fillY = y + h - pad - fillH;

    if (fillH > 1) {
      g.fillStyle(fillColor, 0.88);
      g.fillRoundedRect(x + pad, fillY, w - pad * 2, fillH, 6);
      // Specular vertical highlight
      g.fillStyle(0xffffff, 0.25);
      g.fillRect(x + pad + 3, fillY + 2, 4, Math.max(0, fillH - 4));
    }

    // Update live SpO2 readout
    this.txtO2Pct.setText(`${Math.round(this.sim.oxygen)}%`);
    this.txtO2Pct.setColor(alertLevel === 2 ? '#ff5a78' : alertLevel === 1 ? '#ffb830' : '#38e8ff');

    // Flashing Oxygen Alert Bubbles right next to the meter!
    for (let i = 0; i < this.alertIcons.length; i++) {
      const icon = this.alertIcons[i];
      const show = (i === 0 && alertLevel >= 1) || (i === 1 && alertLevel === 2);
      if (!show) {
        icon.setAlpha(0);
        continue;
      }
      const pulseSpeed = alertLevel === 2 ? 9.5 : 4.5;
      const pulse = 0.5 + 0.5 * Math.sin(this.animTime * pulseSpeed + i * Math.PI);
      const bx = x - (this.scale.height < 480 ? 24 : 34);
      const by = (i === 0 ? y42 : y70) + Math.sin(this.animTime * 3.5 + i * 2) * 6;
      icon.setPosition(bx, by);
      icon.setAlpha(0.4 + pulse * 0.6);

      // Pulsing halo behind warning bubble
      g.lineStyle(2, alertLevel === 2 ? 0xff3b5c : 0xffb830, pulse * 0.75);
      g.strokeCircle(bx, by, (this.scale.height < 480 ? 18 : 24) + pulse * 5);
    }
  }

  private sampleQuad(
    x0: number, y0: number,
    cx: number, cy: number,
    x1: number, y1: number,
    steps: number,
  ): Array<{ x: number; y: number }> {
    const pts: Array<{ x: number; y: number }> = [];
    for (let i = 0; i <= steps; i++) {
      pts.push(this.evalQuad(x0, y0, cx, cy, x1, y1, i / steps));
    }
    return pts;
  }

  private evalQuad(
    x0: number, y0: number,
    cx: number, cy: number,
    x1: number, y1: number,
    t: number,
  ): { x: number; y: number } {
    const inv = 1 - t;
    return {
      x: inv * inv * x0 + 2 * inv * t * cx + t * t * x1,
      y: inv * inv * y0 + 2 * inv * t * cy + t * t * y1,
    };
  }

  private strokePolyline(g: Phaser.GameObjects.Graphics, pts: Array<{ x: number; y: number }>): void {
    if (pts.length < 2) return;
    g.beginPath();
    g.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      g.lineTo(pts[i].x, pts[i].y);
    }
    g.strokePath();
  }
}

function clampNorm(v: number): number {
  return v < -1 ? -1 : v > 1 ? 1 : v;
}
