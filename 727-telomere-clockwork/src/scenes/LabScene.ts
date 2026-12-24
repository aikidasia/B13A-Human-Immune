import Phaser from 'phaser';
import { CONFIG } from '../config';
import type { TissueSimulation } from '../simulation';
import type { VfxEvent } from '../types';

interface Shockwave {
  x: number;
  y: number;
  maxRadius: number;
  age: number;
  duration: number;
  color: number;
  lineWidth: number;
}

interface ProbeLaser {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  age: number;
  duration: number;
}

export class LabScene extends Phaser.Scene {
  private sim!: TissueSimulation;
  private onReadyCallback?: () => void;

  private backdrop!: Phaser.GameObjects.Image;
  private conduitGfx!: Phaser.GameObjects.Graphics;
  private auraGfx!: Phaser.GameObjects.Graphics;
  private telomereGfx!: Phaser.GameObjects.Graphics;
  private vfxGfx!: Phaser.GameObjects.Graphics;

  private cellSprites: Phaser.GameObjects.Sprite[] = [];
  private probeSprites: Map<number, Phaser.GameObjects.Image> = new Map();

  private cellPositions: Array<{ x: number; y: number }> = [];
  private centerX = 640;
  private centerY = 360;
  private hexSize = 36;
  private latticeRadiusPx = 220;

  private hoveredCellId: number | null = null;
  private isPointerDown = false;
  private lastDraggedCellId: number | null = null;

  private shockwaves: Shockwave[] = [];
  private lasers: ProbeLaser[] = [];
  private divisionPulseAge = -1;
  private elapsedVisual = 0;

  private boundOnVfx!: (ev: VfxEvent) => void;
  private boundOnResize!: (gameSize: Phaser.Structs.Size) => void;

  constructor() {
    super({ key: 'LabScene' });
  }

  public init(data: { sim: TissueSimulation; onReady?: () => void }): void {
    this.sim = data.sim;
    this.onReadyCallback = data.onReady;
    this.cellSprites = [];
    this.probeSprites = new Map();
    this.shockwaves = [];
    this.lasers = [];
    this.hoveredCellId = null;
    this.isPointerDown = false;
    this.lastDraggedCellId = null;
  }

  public preload(): void {
    this.load.image('lab_backdrop', 'assets/backgrounds/lab_backdrop.png');
    this.load.spritesheet('cell_states', 'assets/sprites/cell_states_4x1.png', {
      frameWidth: 512,
      frameHeight: 512,
    });
    this.load.image('micro_probe', 'assets/sprites/micro_probe.png');
  }

  public create(): void {
    this.backdrop = this.add.image(0, 0, 'lab_backdrop').setOrigin(0.5).setDepth(0);
    this.conduitGfx = this.add.graphics().setDepth(1);
    this.auraGfx = this.add.graphics().setDepth(2);

    // Create 37 cell sprites
    this.cellSprites = this.sim.cells.map((cell) => {
      const sp = this.add.sprite(0, 0, 'cell_states', 0);
      sp.setOrigin(0.5);
      sp.setDepth(3);
      sp.setData('cellId', cell.id);
      return sp;
    });

    this.telomereGfx = this.add.graphics().setDepth(4);
    this.vfxGfx = this.add.graphics().setDepth(6);

    // Input handlers for direct click & drag painting
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      const hitId = this.findNearestCell(pointer.x, pointer.y);
      this.hoveredCellId = hitId;
      if (this.isPointerDown && hitId !== null && hitId !== this.lastDraggedCellId) {
        if (this.sim.selectedTool === 'repair' || this.sim.selectedTool === 'autophagy') {
          this.lastDraggedCellId = hitId;
          this.sim.useToolAtCell(hitId);
        }
      }
    });

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      this.isPointerDown = true;
      const hitId = this.findNearestCell(pointer.x, pointer.y);
      this.hoveredCellId = hitId;
      this.lastDraggedCellId = hitId;
      if (hitId !== null) {
        this.sim.useToolAtCell(hitId);
      }
    });

    this.input.on('pointerup', () => {
      this.isPointerDown = false;
      this.lastDraggedCellId = null;
    });

    this.boundOnVfx = (ev: VfxEvent) => this.handleVfx(ev);
    this.sim.on('vfx', this.boundOnVfx);

    this.boundOnResize = (gameSize: Phaser.Structs.Size) => {
      this.layout(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.boundOnResize);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.sim.off('vfx', this.boundOnVfx);
      this.scale.off('resize', this.boundOnResize);
    });

    this.layout(this.scale.width, this.scale.height);

    if (this.onReadyCallback) {
      this.onReadyCallback();
    }
  }

  private layout(width: number, height: number): void {
    const w = Math.max(320, width);
    const h = Math.max(240, height);

    // Cover viewport with backdrop
    this.backdrop.setPosition(w * 0.5, h * 0.5);
    const bgScale = Math.max(w / this.backdrop.width, h / this.backdrop.height);
    this.backdrop.setScale(bgScale);

    // Reserve safe top & bottom margins for HUD + Toolbelt
    const topReserve = h < 460 ? 58 : 78;
    const bottomReserve = h < 460 ? 66 : 104;
    const availH = Math.max(180, h - topReserve - bottomReserve);
    const availW = Math.max(240, w - 40);

    this.centerX = w * 0.5;
    this.centerY = topReserve + availH * 0.5;

    // 7 hex columns/rows span across diameter (radius 3)
    const maxHexByH = availH / 12.2;
    const maxHexByW = availW / 13.4;
    this.hexSize = Phaser.Math.Clamp(Math.min(maxHexByH, maxHexByW), 18, 46);
    this.latticeRadiusPx = this.hexSize * (CONFIG.HEX_RADIUS * 1.85 + 0.8);

    // Pointy-top axial hex -> pixel positions
    const spacing = this.hexSize * 1.06;
    this.cellPositions = this.sim.cells.map((c) => {
      const x = this.centerX + spacing * Math.sqrt(3) * (c.q + c.r / 2);
      const y = this.centerY + spacing * 1.5 * c.r;
      return { x, y };
    });

    // Cell body inside 512x512 frame is ~236px diameter
    const targetBodyDiameter = this.hexSize * 1.46;
    const baseCellScale = targetBodyDiameter / 236;
    for (let i = 0; i < this.cellSprites.length; i++) {
      const pos = this.cellPositions[i];
      this.cellSprites[i].setPosition(pos.x, pos.y);
      this.cellSprites[i].setData('baseScale', baseCellScale);
    }
  }

  private findNearestCell(px: number, py: number): number | null {
    const maxDistSq = (this.hexSize * 0.92) ** 2;
    let bestId: number | null = null;
    let bestDistSq = maxDistSq;
    for (let i = 0; i < this.cellPositions.length; i++) {
      const pos = this.cellPositions[i];
      const dx = px - pos.x;
      const dy = py - pos.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestDistSq) {
        bestDistSq = d2;
        bestId = i;
      }
    }
    return bestId;
  }

  private handleVfx(ev: VfxEvent): void {
    const pos = ev.cellId !== undefined ? this.cellPositions[ev.cellId] : undefined;

    if (ev.type === 'repair' && pos) {
      this.shockwaves.push({
        x: pos.x,
        y: pos.y,
        maxRadius: this.hexSize * 1.2,
        age: 0,
        duration: 0.36,
        color: CONFIG.COLORS.teal,
        lineWidth: 3,
      });
    } else if (ev.type === 'autophagy' && pos) {
      this.shockwaves.push({
        x: pos.x,
        y: pos.y,
        maxRadius: this.hexSize * 1.25,
        age: 0,
        duration: 0.38,
        color: 0x6cf0a8,
        lineWidth: 3,
      });
    } else if (ev.type === 'senolytic' && pos) {
      this.shockwaves.push({
        x: pos.x,
        y: pos.y,
        maxRadius: this.hexSize * 2.9,
        age: 0,
        duration: 0.48,
        color: CONFIG.COLORS.amber,
        lineWidth: 4.5,
      });
    } else if (ev.type === 'burst' && pos) {
      this.shockwaves.push({
        x: pos.x,
        y: pos.y,
        maxRadius: this.hexSize * 4.7,
        age: 0,
        duration: 0.65,
        color: CONFIG.COLORS.stasis,
        lineWidth: 5,
      });
    } else if (ev.type === 'rogueSpawn' && pos) {
      this.shockwaves.push({
        x: pos.x,
        y: pos.y,
        maxRadius: this.hexSize * 2.1,
        age: 0,
        duration: 0.45,
        color: CONFIG.COLORS.crimson,
        lineWidth: 4,
      });
    } else if (ev.type === 'probeZap' && pos) {
      this.lasers.push({
        fromX: ev.fromX ?? this.centerX,
        fromY: ev.fromY ?? this.centerY,
        toX: pos.x,
        toY: pos.y,
        age: 0,
        duration: 0.26,
      });
      this.shockwaves.push({
        x: pos.x,
        y: pos.y,
        maxRadius: this.hexSize * 1.15,
        age: 0,
        duration: 0.3,
        color: CONFIG.COLORS.amber,
        lineWidth: 2.5,
      });
    } else if (ev.type === 'divisionWave') {
      this.divisionPulseAge = 0;
    } else if (ev.type === 'floatingText' && pos && ev.text) {
      const txt = this.add
        .text(pos.x, pos.y - this.hexSize * 0.45, ev.text, {
          fontFamily: '"Chakra Petch", sans-serif',
          fontSize: `${Math.max(12, Math.round(this.hexSize * 0.38))}px`,
          fontStyle: 'bold',
          color: ev.color ?? '#2ee8d5',
          stroke: '#041014',
          strokeThickness: 4,
        })
        .setOrigin(0.5)
        .setDepth(8);

      this.tweens.add({
        targets: txt,
        y: txt.y - 26,
        alpha: 0,
        duration: 850,
        ease: 'Cubic.easeOut',
        onComplete: () => txt.destroy(),
      });
    }
  }

  public update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.1);
    this.elapsedVisual += dt;
    this.sim.step(dt);

    this.renderConduits();
    this.renderCellsAndTelomeres();
    this.renderProbes();
    this.renderVfx(dt);
  }

  private renderConduits(): void {
    const g = this.conduitGfx;
    g.clear();

    // Subtle outer clockwork calibration ring around tissue lattice
    const ringR = this.latticeRadiusPx * 1.02;
    g.lineStyle(1.5, CONFIG.COLORS.amber, 0.22);
    g.strokeCircle(this.centerX, this.centerY, ringR);
    g.lineStyle(1, CONFIG.COLORS.teal, 0.16);
    g.strokeCircle(this.centerX, this.centerY, ringR + 10);

    // Division wave expanding sweep ring
    if (this.divisionPulseAge >= 0) {
      const frac = this.divisionPulseAge / 0.85;
      if (frac >= 1) {
        this.divisionPulseAge = -1;
      } else {
        g.lineStyle(2.5, CONFIG.COLORS.amber, (1 - frac) * 0.42);
        g.strokeCircle(this.centerX, this.centerY, ringR * frac);
      }
    }

    // Inter-cellular bio-conduit bridges
    for (const cell of this.sim.cells) {
      const p1 = this.cellPositions[cell.id];
      for (const nid of cell.neighbors) {
        if (nid <= cell.id) continue;
        const nb = this.sim.cells[nid];
        const p2 = this.cellPositions[nid];

        let color: number = CONFIG.COLORS.tealDim;
        let alpha = 0.34;
        let lw = 1.4;

        if (cell.kind === 'rogue' || nb.kind === 'rogue') {
          color = CONFIG.COLORS.crimson;
          alpha = 0.45 + 0.3 * Math.sin(this.elapsedVisual * 14 + cell.id);
          lw = 2.2;
        } else if (cell.kind === 'senescent' || nb.kind === 'senescent') {
          color = CONFIG.COLORS.amberDim;
          alpha = 0.48 + 0.18 * Math.sin(this.elapsedVisual * 4 + cell.id);
          lw = 2.0;
        }

        g.lineStyle(lw, color, alpha);
        g.beginPath();
        g.moveTo(p1.x, p1.y);
        g.lineTo(p2.x, p2.y);
        g.strokePath();
      }
    }
  }

  private renderCellsAndTelomeres(): void {
    const aura = this.auraGfx;
    const telo = this.telomereGfx;
    aura.clear();
    telo.clear();

    const t = this.elapsedVisual;

    for (let i = 0; i < this.sim.cells.length; i++) {
      const cell = this.sim.cells[i];
      const pos = this.cellPositions[i];
      const sp = this.cellSprites[i];
      const baseScale = (sp.getData('baseScale') as number) || 0.22;

      const breath = 1 + 0.032 * Math.sin(t * 2.2 + cell.phase);

      if (cell.kind === 'healthy') {
        sp.setFrame(0);
        sp.setVisible(true);
        sp.setAlpha(1);
        sp.setPosition(pos.x, pos.y);
        sp.setScale(baseScale * breath);

        // Subtle warm tint shift if inflammation is creeping in
        if (cell.inflammation > 22) {
          sp.setTint(0xffdfa6);
        } else {
          sp.clearTint();
        }

        // Glowing amber telomere caps (6 segmented clockwork arcs around perimeter)
        const telFrac = Phaser.Math.Clamp(cell.telomere / 100, 0, 1);
        const capR = this.hexSize * 0.78;
        const segments = 6;
        const maxArc = (Math.PI * 2) / segments - 0.16;
        const arcLen = Math.max(0.06, maxArc * telFrac);
        const capColor = telFrac < 0.3 ? 0xff6b3d : CONFIG.COLORS.amber;
        const capAlpha = telFrac < 0.3 ? 0.55 + 0.35 * Math.sin(t * 10 + cell.phase) : 0.88;

        telo.lineStyle(Math.max(2, this.hexSize * 0.09), capColor, capAlpha);
        for (let s = 0; s < segments; s++) {
          const midAngle = (s * Math.PI * 2) / segments + t * 0.12;
          telo.beginPath();
          telo.arc(pos.x, pos.y, capR, midAngle - arcLen * 0.5, midAngle + arcLen * 0.5, false);
          telo.strokePath();
        }

        // Local inflammatory goo warning tint ring
        if (cell.inflammation > 18) {
          const infAlpha = Phaser.Math.Clamp(cell.inflammation / 100, 0, 0.75) * 0.5;
          aura.fillStyle(CONFIG.COLORS.amberDim, infAlpha);
          aura.fillCircle(pos.x, pos.y, this.hexSize * 0.9);
        }
      } else if (cell.kind === 'senescent') {
        sp.setFrame(1);
        sp.setVisible(true);
        sp.clearTint();
        sp.setAlpha(0.98);
        sp.setPosition(pos.x, pos.y);
        sp.setScale(baseScale * (1 + 0.04 * Math.sin(t * 3.4 + cell.phase)));

        // Pulsing inflammatory goo hazard aura
        const pulse = 0.88 + 0.14 * Math.sin(t * 3.6 + cell.phase);
        aura.fillStyle(CONFIG.COLORS.amberDim, 0.24);
        aura.fillCircle(pos.x, pos.y, this.hexSize * 1.18 * pulse);
        aura.lineStyle(2, 0xff922b, 0.55);
        aura.strokeCircle(pos.x, pos.y, this.hexSize * 0.92 * pulse);
      } else if (cell.kind === 'rogue') {
        sp.setFrame(2);
        sp.setVisible(true);
        sp.clearTint();

        // Glitchy distortion, flicker & cell-wall instability!
        const glitchTick = Math.floor(t * 16 + cell.glitchSeed);
        const jitterX = (Math.sin(glitchTick * 12.9898) * 43758.5453 % 1) * 4.5 - 2.25;
        const jitterY = (Math.sin(glitchTick * 78.233) * 19341.23 % 1) * 4.5 - 2.25;
        const flickerAlpha = glitchTick % 7 === 0 ? 0.68 : 1.0;
        const distortX = 1 + 0.12 * Math.sin(t * 21 + cell.id);
        const distortY = 1 - 0.09 * Math.cos(t * 19 + cell.id);

        sp.setPosition(pos.x + jitterX, pos.y + jitterY);
        sp.setScale(baseScale * 1.06 * distortX, baseScale * 1.06 * distortY);
        sp.setAlpha(flickerAlpha);

        // Corrupted crimson hazard aura + glitch scanline bars
        aura.fillStyle(CONFIG.COLORS.crimson, 0.26 + 0.12 * Math.sin(t * 12));
        aura.fillCircle(pos.x, pos.y, this.hexSize * 1.16);

        const r = this.hexSize * 0.85;
        telo.lineStyle(2.2, CONFIG.COLORS.crimson, 0.85);
        telo.strokeCircle(pos.x + jitterX * 0.6, pos.y + jitterY * 0.6, r);

        // Horizontal glitch wall slices
        const barY1 = pos.y + Math.sin(t * 24 + cell.id) * r * 0.7;
        const barY2 = pos.y + Math.cos(t * 19 + cell.id * 2) * r * 0.65;
        telo.fillStyle(0x2ee8d5, 0.55);
        telo.fillRect(pos.x - r * 0.9 + jitterX, barY1, r * 1.8, 2.5);
        telo.fillStyle(0xff3b6b, 0.75);
        telo.fillRect(pos.x - r * 0.75 - jitterX, barY2, r * 1.5, 3);
      } else if (cell.kind === 'regenerating') {
        sp.setFrame(0);
        sp.setVisible(true);
        sp.setTint(0x2ee8d5);
        const grow = 0.35 + 0.65 * cell.regenProgress;
        sp.setAlpha(0.25 + 0.55 * cell.regenProgress);
        sp.setPosition(pos.x, pos.y);
        sp.setScale(baseScale * grow);

        telo.lineStyle(2, CONFIG.COLORS.teal, 0.65);
        telo.beginPath();
        telo.arc(
          pos.x,
          pos.y,
          this.hexSize * 0.72,
          -Math.PI / 2,
          -Math.PI / 2 + Math.PI * 2 * cell.regenProgress,
          false
        );
        telo.strokePath();
      }

      // Stasis field freeze indicator
      if (cell.stasisTimer > 0) {
        telo.lineStyle(2.2, CONFIG.COLORS.stasis, 0.85);
        telo.strokeCircle(pos.x, pos.y, this.hexSize * 0.94);
      }
    }

    // Hover / target reticle preview for active tool
    if (this.hoveredCellId !== null && this.sim.screen === 'playing') {
      const tool = this.sim.selectedTool;
      const radius = tool === 'burst' ? 2 : tool === 'senolytic' ? 1 : 0;
      const affected = this.sim.getCellsInRadius(this.hoveredCellId, radius);
      const reticleColor =
        tool === 'repair'
          ? CONFIG.COLORS.teal
          : tool === 'autophagy'
          ? 0x6cf0a8
          : tool === 'senolytic'
          ? CONFIG.COLORS.amber
          : CONFIG.COLORS.stasis;

      telo.lineStyle(2, reticleColor, 0.8);
      for (const id of affected) {
        const p = this.cellPositions[id];
        telo.strokeCircle(p.x, p.y, this.hexSize * 0.96);
      }
    }
  }

  private renderProbes(): void {
    const activeIds = new Set<number>();
    const probeScale = (this.hexSize * 0.95) / 144;

    for (const p of this.sim.probes) {
      activeIds.add(p.id);
      let sp = this.probeSprites.get(p.id);
      if (!sp) {
        sp = this.add.image(this.centerX, this.centerY, 'micro_probe').setOrigin(0.5).setDepth(5);
        this.probeSprites.set(p.id, sp);
      }

      const orbitR = this.latticeRadiusPx * p.orbitRadiusFactor;
      p.x = this.centerX + Math.cos(p.angle) * orbitR;
      p.y = this.centerY + Math.sin(p.angle) * orbitR;
      sp.setPosition(p.x, p.y);
      sp.setScale(probeScale);

      // Point probe nozzle toward current target if firing, otherwise tangent to orbit
      if (p.beamTimer > 0 && p.targetCellId !== null && this.cellPositions[p.targetCellId]) {
        const tp = this.cellPositions[p.targetCellId];
        const aimAngle = Math.atan2(tp.y - p.y, tp.x - p.x);
        sp.setRotation(aimAngle + Math.PI / 2);
      } else {
        sp.setRotation(p.angle + (p.speed >= 0 ? Math.PI : 0));
      }
    }

    // Remove stale probe sprites on restart
    for (const [id, sp] of this.probeSprites.entries()) {
      if (!activeIds.has(id)) {
        sp.destroy();
        this.probeSprites.delete(id);
      }
    }
  }

  private renderVfx(dt: number): void {
    const g = this.vfxGfx;
    g.clear();

    if (this.divisionPulseAge >= 0) {
      this.divisionPulseAge += dt;
    }

    // Expanding shockwaves
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.age += dt;
      if (sw.age >= sw.duration) {
        this.shockwaves.splice(i, 1);
        continue;
      }
      const frac = sw.age / sw.duration;
      const eased = 1 - (1 - frac) * (1 - frac);
      g.lineStyle(sw.lineWidth * (1 - frac * 0.5), sw.color, (1 - frac) * 0.9);
      g.strokeCircle(sw.x, sw.y, sw.maxRadius * eased);
    }

    // Micro-probe precision beams
    for (let i = this.lasers.length - 1; i >= 0; i--) {
      const l = this.lasers[i];
      l.age += dt;
      if (l.age >= l.duration) {
        this.lasers.splice(i, 1);
        continue;
      }
      const alpha = 1 - l.age / l.duration;
      g.lineStyle(4, CONFIG.COLORS.teal, alpha * 0.5);
      g.beginPath();
      g.moveTo(l.fromX, l.fromY);
      g.lineTo(l.toX, l.toY);
      g.strokePath();

      g.lineStyle(1.8, CONFIG.COLORS.amber, alpha);
      g.beginPath();
      g.moveTo(l.fromX, l.fromY);
      g.lineTo(l.toX, l.toY);
      g.strokePath();
    }
  }
}
