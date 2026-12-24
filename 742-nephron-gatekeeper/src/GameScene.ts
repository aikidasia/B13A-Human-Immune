import Phaser from 'phaser';
import { GATE_ANCHORS, NephronLayout, type Vec2 } from './nephronPath';
import { GATE_LEVEL_LABELS, NephronSimulation } from './simulation';
import type { GateId, SoluteType } from './types';

const SOLUTE_COLORS: Record<SoluteType, { hex: number; css: string; key: string }> = {
  water: { hex: 0x38e8ff, css: '#38e8ff', key: 'dot_water' },
  glucose: { hex: 0xffbe3b, css: '#ffbe3b', key: 'dot_glucose' },
  salt: { hex: 0x3effa8, css: '#3effa8', key: 'dot_salt' },
  toxin: { hex: 0xff3ea5, css: '#ff3ea5', key: 'dot_toxin' },
};

export interface GameSceneCallbacks {
  onSimEvents: () => void;
  onHudSync: () => void;
  onGateClicked: (gate: GateId) => void;
}

export class GameScene extends Phaser.Scene {
  public sim!: NephronSimulation;
  private callbacks!: GameSceneCallbacks;

  private layout!: NephronLayout;
  private bgGfx!: Phaser.GameObjects.Graphics;
  private capillaryGfx!: Phaser.GameObjects.Graphics;
  private tubuleGfx!: Phaser.GameObjects.Graphics;
  private fxGfx!: Phaser.GameObjects.Graphics;
  private labelObjects: Phaser.GameObjects.Text[] = [];
  private gateLabels: Record<GateId, Phaser.GameObjects.Text> = {} as Record<
    GateId,
    Phaser.GameObjects.Text
  >;
  private gateZones: Record<GateId, Phaser.GameObjects.Zone> = {} as Record<
    GateId,
    Phaser.GameObjects.Zone
  >;

  private dotPool: Phaser.GameObjects.Image[] = [];
  private flowOffset = 0;
  private hudSyncTimer = 0;
  private resizeHandler?: (gameSize: Phaser.Structs.Size) => void;

  constructor() {
    super({ key: 'GameScene' });
  }

  public bindExternal(sim: NephronSimulation, callbacks: GameSceneCallbacks): void {
    this.sim = sim;
    this.callbacks = callbacks;
  }

  public create(): void {
    this.ensureGlowTextures();

    const w = this.scale.width;
    const h = this.scale.height;
    this.layout = new NephronLayout(w, h);

    this.bgGfx = this.add.graphics().setDepth(0);
    this.capillaryGfx = this.add.graphics().setDepth(1);
    this.tubuleGfx = this.add.graphics().setDepth(2);
    this.fxGfx = this.add.graphics().setDepth(6);

    // Pre-allocate glowing solute sprite pool (additive blending for crisp bioluminescent dots)
    this.dotPool = [];
    for (let i = 0; i < 140; i++) {
      const img = this.add
        .image(-100, -100, 'dot_water')
        .setDepth(5)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setVisible(false);
      this.dotPool.push(img);
    }

    this.createLabelsAndGateZones();
    this.redrawStaticScene();

    this.resizeHandler = (gameSize: Phaser.Structs.Size) => {
      if (!this.layout || !this.bgGfx) return;
      this.layout.resize(gameSize.width, gameSize.height);
      this.repositionLabelsAndGateZones();
      this.redrawStaticScene();
    };
    this.scale.on('resize', this.resizeHandler);

    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
        this.resizeHandler = undefined;
      }
      this.labelObjects = [];
      this.dotPool = [];
    });
  }

  private ensureGlowTextures(): void {
    (Object.keys(SOLUTE_COLORS) as SoluteType[]).forEach((type) => {
      const { key, css } = SOLUTE_COLORS[type];
      if (this.textures.exists(key)) return;
      const size = 32;
      const canvasTex = this.textures.createCanvas(key, size, size);
      if (!canvasTex) return;
      const ctx = canvasTex.getContext();
      const grad = ctx.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size / 2);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.28, css);
      grad.addColorStop(0.65, css + '66');
      grad.addColorStop(1, css + '00');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);
      canvasTex.refresh();
    });
  }

  private createLabelsAndGateZones(): void {
    this.labelObjects = [];
    const labelStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: '"Chakra Petch", sans-serif',
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#88b4cc',
      backgroundColor: '#07131fcc',
      padding: { x: 6, y: 2 },
    };

    const regions = [
      'GLOMERULUS',
      'PROXIMAL TUBULE',
      'LOOP OF HENLE',
      'DISTAL TUBULE',
      'BLADDER OUTLET',
    ];
    for (const txt of regions) {
      const t = this.add.text(0, 0, txt, labelStyle).setOrigin(0.5).setDepth(7);
      this.labelObjects.push(t);
    }

    for (const anchor of GATE_ANCHORS) {
      const gt = this.add
        .text(0, 0, `${anchor.shortLabel}: NORM`, {
          fontFamily: '"Space Mono", monospace',
          fontSize: '11px',
          fontStyle: 'bold',
          color: anchor.cssColor,
          backgroundColor: '#05101ae6',
          padding: { x: 6, y: 3 },
        })
        .setOrigin(0.5)
        .setDepth(8);
      this.gateLabels[anchor.id] = gt;

      const zone = this.add
        .zone(0, 0, 68, 68)
        .setDepth(9)
        .setInteractive({ useHandCursor: true });
      zone.on('pointerdown', () => {
        if (this.sim.screen === 'playing' && !this.sim.paused) {
          this.callbacks.onGateClicked(anchor.id);
        }
      });
      this.gateZones[anchor.id] = zone;
    }

    this.repositionLabelsAndGateZones();
  }

  private repositionLabelsAndGateZones(): void {
    const L = this.layout;
    const compact = this.scale.width < 680 || this.scale.height < 460;
    const fontSize = compact ? '10px' : '12px';

    const positions: Vec2[] = [
      { x: L.left + 0.08 * L.width, y: L.top + 0.14 * L.height }, // Glomerulus
      { x: L.left + 0.28 * L.width, y: L.top + 0.09 * L.height }, // Proximal
      { x: L.left + 0.51 * L.width, y: L.top + 0.94 * L.height }, // Loop of Henle
      { x: L.left + 0.74 * L.width, y: L.top + 0.09 * L.height }, // Distal
      { x: L.left + 0.89 * L.width, y: L.top + 0.95 * L.height }, // Bladder
    ];

    this.labelObjects.forEach((lbl, idx) => {
      lbl.setFontSize(fontSize);
      lbl.setPosition(positions[idx].x, positions[idx].y);
    });

    for (const anchor of GATE_ANCHORS) {
      const s = L.sampleAt(anchor.t);
      const offsetDist = L.tubuleRadius + (compact ? 30 : 40);
      const lx = s.x + s.nx * anchor.capillarySide * offsetDist;
      const ly = s.y + s.ny * anchor.capillarySide * offsetDist;
      this.gateLabels[anchor.id].setPosition(lx, ly);
      this.gateLabels[anchor.id].setFontSize(compact ? '9px' : '11px');
      this.gateZones[anchor.id].setPosition(s.x, s.y);
      const hitSize = Math.max(54, L.tubuleRadius * 3.4);
      this.gateZones[anchor.id].setSize(hitSize, hitSize);
    }
  }

  private redrawStaticScene(): void {
    const w = this.scale.width;
    const h = this.scale.height;

    // 1. Clean medical-lab dark background with subtle coordinate grid
    this.bgGfx.clear();
    this.bgGfx.fillStyle(0x06101a, 1);
    this.bgGfx.fillRect(0, 0, w, h);

    // Subtle scientific blueprint grid
    const gridStep = Math.max(28, Math.round(Math.min(w, h) / 18));
    this.bgGfx.lineStyle(1, 0x10283d, 0.45);
    for (let x = gridStep; x < w; x += gridStep) {
      this.bgGfx.lineBetween(x, 0, x, h);
    }
    for (let y = gridStep; y < h; y += gridStep) {
      this.bgGfx.lineBetween(0, y, w, y);
    }

    // Subtle radial spotlight around the nephron center
    const cx = this.layout.left + this.layout.width * 0.5;
    const cy = this.layout.top + this.layout.height * 0.5;
    const rad = Math.max(this.layout.width, this.layout.height) * 0.62;
    this.bgGfx.fillStyle(0x0b253c, 0.24);
    this.bgGfx.fillCircle(cx, cy, rad);
    this.bgGfx.fillStyle(0x0f324d, 0.16);
    this.bgGfx.fillCircle(cx, cy, rad * 0.62);
  }

  public update(_time: number, delta: number): void {
    if (!this.sim) return;
    const dt = Math.min(0.05, delta / 1000);
    this.sim.step(dt);
    this.callbacks.onSimEvents();

    const flowSpeed =
      this.sim.screen === 'playing'
        ? 0.08 + this.sim.filtrationPressure * 0.18
        : 0.10;
    this.flowOffset = (this.flowOffset + dt * flowSpeed) % 1;

    this.renderDynamicNephron();

    this.hudSyncTimer += dt;
    if (this.hudSyncTimer >= 0.045) {
      this.hudSyncTimer = 0;
      this.callbacks.onHudSync();
    }
  }

  public triggerBypassCameraShake(): void {
    this.cameras.main.shake(320, 0.008);
  }

  private renderDynamicNephron(): void {
    const L = this.layout;
    const pts = L.getTubulePoints();
    const r = L.tubuleRadius;
    const pressureNorm = Math.min(1, this.sim.tubularPressure / 100);

    // 1. Peritubular Capillary Network (pulsing crimson-coral blood vessels)
    this.capillaryGfx.clear();
    const capGlow = 0.26 + this.sim.capillaryPulse * 0.42;
    for (const branch of L.capillaryBranches) {
      this.strokePolyline(this.capillaryGfx, branch, r * 0.95, 0x8e1f3a, capGlow * 0.45);
      this.strokePolyline(this.capillaryGfx, branch, r * 0.42, 0xe8486c, 0.35 + this.sim.capillaryPulse * 0.45);
    }

    // 2. Emergency Bypass Pipe (dashed glowing warning shunt)
    const bypassActive = this.sim.bypassFlash > 0.02 || pressureNorm > 0.80;
    const bypassColor = this.sim.bypassFlash > 0.05 ? 0xff4466 : pressureNorm > 0.80 ? 0xff9d3b : 0x2a4a64;
    const bypassAlpha = this.sim.bypassFlash > 0.05 ? 0.92 : pressureNorm > 0.80 ? 0.55 : 0.30;
    this.strokePolyline(
      this.capillaryGfx,
      L.bypassPoints,
      this.sim.bypassFlash > 0.05 ? r * 0.72 : r * 0.34,
      bypassColor,
      bypassAlpha
    );

    // 3. Nephron Tubule Walls (glowing outer halo + crisp cyan/amber vector walls + dark lumen)
    this.tubuleGfx.clear();
    const wallColor =
      pressureNorm > 0.82 ? 0xff5a5a : pressureNorm > 0.65 ? 0xffb347 : 0x2ec8ff;

    // Outer ambient glow
    this.strokePolyline(this.tubuleGfx, pts, r * 2.55, wallColor, 0.14 + pressureNorm * 0.12);
    // Crisp membrane rim
    this.strokePolyline(this.tubuleGfx, pts, r * 2.12, wallColor, 0.82);
    // Dark inner fluid lumen
    this.strokePolyline(this.tubuleGfx, pts, r * 1.72, 0x071929, 0.96);
    // Inner subtle fluid sheen
    this.strokePolyline(this.tubuleGfx, pts, r * 1.25, 0x0d304a, 0.45);

    // Animated flow chevrons inside the tubule
    const chevronCount = 16;
    this.tubuleGfx.lineStyle(2, wallColor, 0.34);
    for (let i = 0; i < chevronCount; i++) {
      const t = (i / chevronCount + this.flowOffset) % 1;
      const s = L.sampleAt(t);
      const sz = r * 0.42;
      const tipX = s.x + s.tx * sz;
      const tipY = s.y + s.ty * sz;
      const b1x = s.x - s.tx * sz * 0.55 + s.nx * sz * 0.75;
      const b1y = s.y - s.ty * sz * 0.55 + s.ny * sz * 0.75;
      const b2x = s.x - s.tx * sz * 0.55 - s.nx * sz * 0.75;
      const b2y = s.y - s.ty * sz * 0.55 - s.ny * sz * 0.75;
      this.tubuleGfx.beginPath();
      this.tubuleGfx.moveTo(b1x, b1y);
      this.tubuleGfx.lineTo(tipX, tipY);
      this.tubuleGfx.lineTo(b2x, b2y);
      this.tubuleGfx.strokePath();
    }

    // Glomerulus / Bowman's Capsule node (top-left)
    const glom = L.getGlomerulusCenter();
    const glomR = r * 1.95;
    this.tubuleGfx.fillStyle(0x0c2438, 1);
    this.tubuleGfx.fillCircle(glom.x, glom.y, glomR);
    this.tubuleGfx.lineStyle(3, 0x38e8ff, 0.9);
    this.tubuleGfx.strokeCircle(glom.x, glom.y, glomR);
    // Inner capillary knot inside Glomerulus pulsing with filtration pressure
    const knotR = glomR * (0.48 + this.sim.filtrationPressure * 0.24);
    this.tubuleGfx.fillStyle(0xe8486c, 0.32 + this.sim.filtrationPressure * 0.38);
    this.tubuleGfx.fillCircle(glom.x, glom.y, knotR);
    this.tubuleGfx.lineStyle(2, 0xff6b8b, 0.88);
    this.tubuleGfx.strokeCircle(glom.x, glom.y, knotR * 0.75);

    // Bladder Outlet node (bottom-right)
    const blad = L.getBladderCenter();
    const bladR = r * 1.45;
    this.tubuleGfx.fillStyle(0x140d26, 0.96);
    this.tubuleGfx.fillCircle(blad.x, blad.y, bladR);
    const bladGlow = this.sim.bypassFlash > 0.05 ? 0xff4466 : 0xc65cff;
    this.tubuleGfx.lineStyle(3, bladGlow, 0.75 + this.sim.bladderPulse * 0.25);
    this.tubuleGfx.strokeCircle(blad.x, blad.y, bladR);

    // 4. FX Layer: Gates, Blockages, Chemical Flush Wave, Bypass Surge
    this.fxGfx.clear();

    // Selective Reabsorption Gates
    for (const anchor of GATE_ANCHORS) {
      const s = L.sampleAt(anchor.t);
      const level = this.sim.gates[anchor.id];
      const gateR = r * 1.38;

      // Update floating gate label text
      this.gateLabels[anchor.id].setText(`${anchor.shortLabel}: ${GATE_LEVEL_LABELS[level]}`);

      // Capillary reabsorption bridge arrows (more lines = higher gate level)
      const bridgeLines = level + 1;
      for (let b = 0; b < bridgeLines; b++) {
        const spread = (b - (bridgeLines - 1) * 0.5) * 7;
        const sx = s.x + s.tx * spread + s.nx * anchor.capillarySide * (r * 0.85);
        const sy = s.y + s.ty * spread + s.ny * anchor.capillarySide * (r * 0.85);
        const ex = s.x + s.tx * spread + s.nx * anchor.capillarySide * (r * 1.85);
        const ey = s.y + s.ty * spread + s.ny * anchor.capillarySide * (r * 1.85);
        this.fxGfx.lineStyle(2.5, anchor.color, 0.35 + level * 0.3);
        this.fxGfx.lineBetween(sx, sy, ex, ey);
      }

      // Gate ring around tubule
      this.fxGfx.lineStyle(3.5, anchor.color, 0.4 + level * 0.3);
      this.fxGfx.strokeCircle(s.x, s.y, gateR);
      if (level === 2) {
        this.fxGfx.lineStyle(1.5, anchor.color, 0.35);
        this.fxGfx.strokeCircle(s.x, s.y, gateR + 5);
      }
    }

    // Toxic Blockages (pulsing magenta-violet clots inside Distal Tubule)
    for (const b of this.sim.blockages) {
      const s = L.sampleAt(b.t);
      const pulse = 1 + Math.sin(b.pulsePhase) * 0.16;
      const clotR = r * (0.65 + b.severity * 0.45) * pulse;
      this.fxGfx.fillStyle(0xff2e88, 0.32);
      this.fxGfx.fillCircle(s.x, s.y, clotR * 1.45);
      this.fxGfx.fillStyle(0xb01868, 0.9);
      this.fxGfx.fillCircle(s.x, s.y, clotR);
      this.fxGfx.lineStyle(2, 0xff80c8, 0.95);
      this.fxGfx.strokeCircle(s.x, s.y, clotR * 0.8);
    }

    // High-Flow Chemical Flush Wave
    if (this.sim.flushWaveT >= 0 && this.sim.flushWaveT <= 1.04) {
      const s = L.sampleAt(Math.min(1, this.sim.flushWaveT));
      this.fxGfx.fillStyle(0x70ffff, 0.32);
      this.fxGfx.fillCircle(s.x, s.y, r * 2.4);
      this.fxGfx.lineStyle(4, 0xffffff, 0.95);
      this.fxGfx.strokeCircle(s.x, s.y, r * 1.5);
    }

    // Emergency Bypass Surge Particles along bypass pipe
    if (bypassActive && this.sim.bypassFlash > 0.05) {
      const bp = L.bypassPoints;
      for (let k = 0; k < 10; k++) {
        const idx = Math.floor(((k / 10 + (1 - this.sim.bypassFlash) * 1.4) % 1) * (bp.length - 1));
        const p = bp[idx];
        this.fxGfx.fillStyle(0xff5577, this.sim.bypassFlash * 0.9);
        this.fxGfx.fillCircle(p.x, p.y, r * 0.48);
      }
    }

    // 5. Render Glowing Solute Dots
    const count = Math.min(this.sim.particles.length, this.dotPool.length);
    const baseScale = Math.max(0.45, Math.min(0.88, r / 20));
    for (let i = 0; i < this.dotPool.length; i++) {
      const sprite = this.dotPool[i];
      if (i >= count) {
        sprite.setVisible(false);
        continue;
      }

      const p = this.sim.particles[i];
      const s = L.sampleAt(p.t);
      const lat = p.lane * r * 0.62;
      let px = s.x + s.nx * lat;
      let py = s.y + s.ny * lat;

      let alpha = 0.95;
      let scale = baseScale;

      if (p.reabsorbing) {
        const anchor = GATE_ANCHORS.find((g) => g.id === p.type) ?? GATE_ANCHORS[0];
        const pull = p.reabsorbProgress * r * 2.5 * anchor.capillarySide;
        px += s.nx * pull;
        py += s.ny * pull;
        alpha = Math.max(0, 1 - p.reabsorbProgress);
        scale = baseScale * (1 + p.reabsorbProgress * 0.45);
      } else if (p.type === 'toxin') {
        scale = baseScale * 1.12;
      }

      const texKey = SOLUTE_COLORS[p.type].key;
      if (sprite.texture.key !== texKey) {
        sprite.setTexture(texKey);
      }
      sprite.setPosition(px, py).setScale(scale).setAlpha(alpha).setVisible(true);
    }
  }

  private strokePolyline(
    gfx: Phaser.GameObjects.Graphics,
    points: Vec2[],
    lineWidth: number,
    color: number,
    alpha: number
  ): void {
    if (points.length < 2) return;
    gfx.lineStyle(lineWidth, color, alpha);
    gfx.beginPath();
    gfx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
      gfx.lineTo(points[i].x, points[i].y);
    }
    gfx.strokePath();
  }
}
