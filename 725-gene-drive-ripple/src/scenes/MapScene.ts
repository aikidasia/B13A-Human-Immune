import Phaser from 'phaser';
import { EcoSimEngine } from '../sim/EcoSimEngine';
import { HabitatNode } from '../types';

interface NodeLabelObjects {
  title: Phaser.GameObjects.Text;
  telemetry: Phaser.GameObjects.Text;
}

interface AmbientParticle {
  corridorIdx: number;
  t: number;
  speed: number;
  dir: 1 | -1;
}

export class MapScene extends Phaser.Scene {
  private sim!: EcoSimEngine;
  private onNodeSelect!: (nodeId: string) => void;
  private isPlayingGetter!: () => boolean;

  private bgImage?: Phaser.GameObjects.Image;
  private netGraphics?: Phaser.GameObjects.Graphics;
  private nodeGraphics?: Phaser.GameObjects.Graphics;
  private waveGraphics?: Phaser.GameObjects.Graphics;

  private nodeLabels = new Map<string, NodeLabelObjects>();
  private waveLabelPool: Phaser.GameObjects.Text[] = [];
  private ambientParticles: AmbientParticle[] = [];
  private nodeScreenPos = new Map<string, { x: number; y: number }>();

  private elapsed = 0;
  private nodeRadius = 32;
  private resizeHandler?: (gameSize: Phaser.Structs.Size) => void;

  constructor() {
    super({ key: 'MapScene' });
  }

  public bindContext(
    sim: EcoSimEngine,
    onNodeSelect: (nodeId: string) => void,
    isPlayingGetter: () => boolean
  ): void {
    this.sim = sim;
    this.onNodeSelect = onNodeSelect;
    this.isPlayingGetter = isPlayingGetter;
  }

  public preload(): void {
    if (!this.textures.exists('region_map')) {
      this.load.image('region_map', 'assets/backgrounds/region_map.png');
    }
  }

  public create(): void {
    this.elapsed = 0;
    this.nodeLabels.clear();
    this.waveLabelPool = [];
    this.ambientParticles = [];

    // Full-bleed dark-slate topographic regional map
    this.bgImage = this.add.image(0, 0, 'region_map').setOrigin(0.5, 0.5).setDepth(0);
    this.bgImage.setTint(0xc8deee);
    this.bgImage.setAlpha(0.76);

    // Layered graphics for corridors, habitat nodes, and glowing inheritance waves
    this.netGraphics = this.add.graphics().setDepth(2);
    this.nodeGraphics = this.add.graphics().setDepth(4);
    this.waveGraphics = this.add.graphics().setDepth(6);

    // Create crisp node labels
    for (const node of this.sim.nodes) {
      const title = this.add
        .text(0, 0, node.name, {
          fontFamily: 'ChakraPetch, sans-serif',
          fontSize: '14px',
          fontStyle: 'bold',
          color: '#e6f2ff',
          stroke: '#050c14',
          strokeThickness: 4,
        })
        .setOrigin(0.5, 0)
        .setDepth(8);

      const telemetry = this.add
        .text(0, 0, '', {
          fontFamily: 'SpaceMono, monospace',
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#94b8d4',
          backgroundColor: 'rgba(6, 14, 24, 0.78)',
          padding: { left: 5, right: 5, top: 2, bottom: 2 },
        })
        .setOrigin(0.5, 0)
        .setDepth(8);

      this.nodeLabels.set(node.id, { title, telemetry });
    }

    // Pool of glowing inheritance-wave counter texts
    for (let i = 0; i < 18; i++) {
      const txt = this.add
        .text(0, 0, '', {
          fontFamily: 'SpaceMono, monospace',
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#ecfeff',
          backgroundColor: 'rgba(8, 28, 42, 0.88)',
          padding: { left: 4, right: 4, top: 1, bottom: 1 },
        })
        .setOrigin(0.5, 0.5)
        .setDepth(10)
        .setVisible(false);
      this.waveLabelPool.push(txt);
    }

    // Subtle pulsing ambient corridor particles
    for (let i = 0; i < this.sim.corridors.length; i++) {
      this.ambientParticles.push({
        corridorIdx: i,
        t: (i * 0.27) % 1,
        speed: 0.14 + (i % 3) * 0.04,
        dir: i % 2 === 0 ? 1 : -1,
      });
    }

    // Pointer / Touch node selection with generous tap radius
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (!this.isPlayingGetter()) return;
      const tapRadius = Math.max(46, this.nodeRadius + 16);
      let closestId: string | null = null;
      let bestDist = tapRadius;
      for (const node of this.sim.nodes) {
        const pos = this.nodeScreenPos.get(node.id);
        if (!pos) continue;
        const d = Phaser.Math.Distance.Between(pointer.x, pointer.y, pos.x, pos.y);
        if (d < bestDist) {
          bestDist = d;
          closestId = node.id;
        }
      }
      if (closestId) {
        this.onNodeSelect(closestId);
      }
    });

    this.resizeHandler = () => this.layoutViewport();
    this.scale.on('resize', this.resizeHandler);
    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
        this.resizeHandler = undefined;
      }
    });

    this.layoutViewport();
  }

  private layoutViewport(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    if (w <= 0 || h <= 0) return;

    // Cover background proportionally
    if (this.bgImage) {
      this.bgImage.setPosition(w * 0.5, h * 0.5);
      const scaleX = w / this.bgImage.width;
      const scaleY = h / this.bgImage.height;
      this.bgImage.setScale(Math.max(scaleX, scaleY));
    }

    // Safe inner playfield area between Top Telemetry Bar and Bottom Action Dock
    const isCompact = w < 920 || h < 500;
    const topSafe = isCompact ? 54 : 78;
    const bottomSafe = isCompact ? 96 : 138;
    const sideSafe = isCompact ? 42 : 76;

    const mapW = Math.max(200, w - sideSafe * 2);
    const mapH = Math.max(140, h - topSafe - bottomSafe);

    this.nodeRadius = Math.round(Phaser.Math.Clamp(Math.min(mapW / 24, mapH / 12), 17, 34));

    const titleSize = isCompact ? '12px' : '14px';
    const teleSize = isCompact ? '10px' : '11px';

    for (const node of this.sim.nodes) {
      const px = sideSafe + node.nx * mapW;
      const py = topSafe + node.ny * mapH;
      this.nodeScreenPos.set(node.id, { x: px, y: py });

      const lbl = this.nodeLabels.get(node.id);
      if (lbl) {
        lbl.title.setFontSize(titleSize);
        lbl.title.setPosition(px, py + this.nodeRadius + 7);
        lbl.telemetry.setFontSize(teleSize);
        lbl.telemetry.setPosition(px, py + this.nodeRadius + (isCompact ? 22 : 25));
      }
    }
  }

  public update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.1);
    this.elapsed += dt;

    // Advance simulation when actively playing
    this.sim.update(dt, this.isPlayingGetter());

    // Advance subtle ambient flow particles
    for (const p of this.ambientParticles) {
      p.t += p.speed * dt * p.dir;
      if (p.t > 1) p.t -= 1;
      if (p.t < 0) p.t += 1;
    }

    this.renderNetwork();
    this.renderNodes();
    this.renderWaves();
  }

  private renderNetwork(): void {
    const g = this.netGraphics;
    if (!g) return;
    g.clear();

    for (let i = 0; i < this.sim.corridors.length; i++) {
      const c = this.sim.corridors[i];
      const a = this.sim.getNode(c.from);
      const b = this.sim.getNode(c.to);
      const pa = this.nodeScreenPos.get(c.from);
      const pb = this.nodeScreenPos.get(c.to);
      if (!a || !b || !pa || !pb) continue;

      const blocked = a.quarantined || b.quarantined;
      const hasDrive =
        a.crisprDrive + a.daisyDrive > 12 || b.crisprDrive + b.daisyDrive > 12;
      const hasRes = a.resistant > 5 || b.resistant > 5;

      // Outer soft glow line
      const baseColor = blocked
        ? 0xf59e0b
        : hasRes
          ? 0xf472b6
          : hasDrive
            ? 0x22d3ee
            : 0x38bdf8;
      const baseAlpha = blocked ? 0.22 : hasDrive || hasRes ? 0.28 : 0.16;

      g.lineStyle(blocked ? 2 : 5, baseColor, baseAlpha * 0.65);
      g.beginPath();
      g.moveTo(pa.x, pa.y);
      g.lineTo(pb.x, pb.y);
      g.strokePath();

      // Crisp inner network corridor line
      g.lineStyle(blocked ? 1.5 : 2, baseColor, blocked ? 0.45 : 0.55);
      g.beginPath();
      g.moveTo(pa.x, pa.y);
      g.lineTo(pb.x, pb.y);
      g.strokePath();

      // If blocked by quarantine, draw subtle amber containment slash at midpoint
      if (blocked) {
        const mx = (pa.x + pb.x) * 0.5;
        const my = (pa.y + pb.y) * 0.5;
        g.fillStyle(0xf59e0b, 0.85);
        g.fillCircle(mx, my, 4);
      }
    }

    // Ambient pulsing corridor particles
    for (const p of this.ambientParticles) {
      const c = this.sim.corridors[p.corridorIdx];
      if (!c) continue;
      const a = this.sim.getNode(c.from);
      const b = this.sim.getNode(c.to);
      if (!a || !b || a.quarantined || b.quarantined) continue;
      const pa = this.nodeScreenPos.get(c.from);
      const pb = this.nodeScreenPos.get(c.to);
      if (!pa || !pb) continue;

      const x = Phaser.Math.Linear(pa.x, pb.x, p.t);
      const y = Phaser.Math.Linear(pa.y, pb.y, p.t);
      const pulse = 0.45 + 0.35 * Math.sin(this.elapsed * 3.5 + p.corridorIdx);
      g.fillStyle(0x7dd3fc, pulse);
      g.fillCircle(x, y, 2.3);
    }
  }

  private renderNodes(): void {
    const g = this.nodeGraphics;
    if (!g) return;
    g.clear();

    const r = this.nodeRadius;

    for (const node of this.sim.nodes) {
      const pos = this.nodeScreenPos.get(node.id);
      if (!pos) continue;
      const { x, y } = pos;
      const isSelected = node.id === this.sim.selectedNodeId;

      // 1. Deploy shockwave ripple
      if (node.lastDeployPulse > 0) {
        const prog = 1 - node.lastDeployPulse;
        const rippleR = r + prog * 48;
        const rippleColor = node.lastDeployType === 'crispr' ? 0x22d3ee : 0x34d399;
        g.lineStyle(3, rippleColor, node.lastDeployPulse * 0.85);
        g.strokeCircle(x, y, rippleR);
      }

      // 2. Quarantine animated warning pulse hexagon
      if (node.quarantined) {
        const pulse = 0.55 + 0.45 * Math.sin(this.elapsed * 5.2);
        const hexR = r + 11 + pulse * 4;
        g.lineStyle(2.5, 0xf59e0b, 0.55 + pulse * 0.4);
        this.strokeHexagon(g, x, y, hexR, this.elapsed * 0.25);
        g.fillStyle(0xf59e0b, 0.09);
        g.fillCircle(x, y, r + 9);
      }

      // 3. Resistant outbreak animated warning pulse
      if (node.resistant > 4) {
        const pulse = (this.elapsed * 1.4) % 1;
        g.lineStyle(2.5, 0xf472b6, (1 - pulse) * 0.9);
        g.strokeCircle(x, y, r + 6 + pulse * 20);
      }

      // 4. Selection halo
      if (isSelected) {
        const selPulse = 0.65 + 0.35 * Math.sin(this.elapsed * 4.0);
        g.lineStyle(2.5, 0x38bdf8, selPulse);
        g.strokeCircle(x, y, r + 7);
      }

      // 5. Dark slate core disc
      g.fillStyle(0x09131f, 0.94);
      g.fillCircle(x, y, r);
      g.lineStyle(1.5, 0x1e3a52, 0.9);
      g.strokeCircle(x, y, r);

      // 6. Multi-segment outer mosquito composition ring
      const totalMosq = node.wild + node.crisprDrive + node.daisyDrive + node.resistant;
      const ringR = r - 3;
      if (totalMosq > 0.5) {
        let angle = -Math.PI * 0.5;
        const segments: { val: number; color: number }[] = [
          { val: node.wild, color: 0xff5d73 },
          { val: node.crisprDrive, color: 0x22d3ee },
          { val: node.daisyDrive, color: 0x34d399 },
          { val: node.resistant, color: 0xf472b6 },
        ];
        for (const seg of segments) {
          if (seg.val <= 0.1) continue;
          const sweep = (seg.val / totalMosq) * Math.PI * 2;
          g.lineStyle(5, seg.color, 0.95);
          g.beginPath();
          g.arc(x, y, ringR, angle, angle + sweep, false);
          g.strokePath();
          angle += sweep;
        }
      } else {
        g.lineStyle(4, 0x334155, 0.5);
        g.strokeCircle(x, y, ringR);
      }

      // 7. Inner predator bird & bat stability arc
      const predFrac = Phaser.Math.Clamp(node.predators / 100, 0, 1);
      const predColor = node.predators < 40 ? 0xef4444 : node.predators < 60 ? 0xf59e0b : 0xfbbf24;
      const innerR = Math.max(8, r - 11);
      g.lineStyle(3.5, 0x1e293b, 0.7);
      g.strokeCircle(x, y, innerR);
      if (predFrac > 0.02) {
        g.lineStyle(3.5, predColor, 0.95);
        g.beginPath();
        g.arc(x, y, innerR, -Math.PI * 0.5, -Math.PI * 0.5 + predFrac * Math.PI * 2, false);
        g.strokePath();
      }

      // 8. Center status dot (pulses softly when daisy-chain active)
      const centerColor =
        node.resistant > 4
          ? 0xf472b6
          : node.daisyLinks > 0
            ? 0x34d399
            : node.crisprDrive > node.wild
              ? 0x22d3ee
              : 0xff5d73;
      g.fillStyle(centerColor, 0.85);
      g.fillCircle(x, y, 4.2);

      // Update live compact telemetry text under node
      this.updateNodeTelemetry(node);
    }
  }

  private updateNodeTelemetry(node: HabitatNode): void {
    const lbl = this.nodeLabels.get(node.id);
    if (!lbl) return;

    const malPct = Math.round(((node.wild + node.resistant) / node.carryingCapacity) * 100);
    const predPct = Math.round(node.predators);
    const daisyTag = node.daisyLinks > 0 ? ` · D${node.daisyLinks}` : '';
    lbl.telemetry.setText(`M:${malPct}% P:${predPct}%${daisyTag}`);

    if (node.resistant > 4) {
      lbl.telemetry.setColor('#f9a8d4');
    } else if (malPct < 6 && predPct >= 55) {
      lbl.telemetry.setColor('#6ee7b7');
    } else if (predPct < 45) {
      lbl.telemetry.setColor('#fca5a5');
    } else {
      lbl.telemetry.setColor('#bae6fd');
    }
  }

  private renderWaves(): void {
    const g = this.waveGraphics;
    if (!g) return;
    g.clear();

    // Hide pooled wave labels first
    for (const lbl of this.waveLabelPool) {
      lbl.setVisible(false);
    }

    const waves = this.sim.waves;
    const pad = this.nodeRadius + 14;
    for (let i = 0; i < waves.length; i++) {
      const w = waves[i];
      const pa = this.nodeScreenPos.get(w.fromId);
      const pb = this.nodeScreenPos.get(w.toId);
      if (!pa || !pb) continue;

      const dx = pb.x - pa.x;
      const dy = pb.y - pa.y;
      const len = Math.max(1, Math.hypot(dx, dy));
      const ux = dx / len;
      const uy = dy / len;
      const inset = Math.min(pad, len * 0.25);

      const sx = pa.x + ux * inset;
      const sy = pa.y + uy * inset;
      const ex = pb.x - ux * inset;
      const ey = pb.y - uy * inset;

      const x = Phaser.Math.Linear(sx, ex, w.progress);
      const y = Phaser.Math.Linear(sy, ey, w.progress);

      const color =
        w.kind === 'crispr' ? 0x22d3ee : w.kind === 'daisy' ? 0x34d399 : 0xf472b6;

      // Glowing halo + core pulse
      g.fillStyle(color, 0.28);
      g.fillCircle(x, y, 10);
      g.fillStyle(color, 0.95);
      g.fillCircle(x, y, 4.5);

      // Floating glowing inheritance-wave counter badge
      if (i < this.waveLabelPool.length) {
        const txt = this.waveLabelPool[i];
        txt.setText(w.label);
        txt.setPosition(x, y - 15);
        txt.setColor(w.kind === 'crispr' ? '#a5f3fc' : w.kind === 'daisy' ? '#a7f3d0' : '#fbcfe8');
        txt.setVisible(true);
      }
    }
  }

  private strokeHexagon(
    g: Phaser.GameObjects.Graphics,
    cx: number,
    cy: number,
    radius: number,
    rotOffset: number
  ): void {
    g.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = rotOffset + (i * Math.PI) / 3;
      const px = cx + Math.cos(a) * radius;
      const py = cy + Math.sin(a) * radius;
      if (i === 0) g.moveTo(px, py);
      else g.lineTo(px, py);
    }
    g.closePath();
    g.strokePath();
  }
}
