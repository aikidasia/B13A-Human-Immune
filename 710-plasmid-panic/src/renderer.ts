import { ANTIBIOTIC_COLORS, ANTIBIOTIC_IDS, type Bacterium, type Sector } from './types';
import { SECTOR_COUNT, type Simulation } from './simulation';

export interface DishLayout {
  cx: number;
  cy: number;
  radius: number;
  width: number;
  height: number;
}

export class DishRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private dpr = 1;
  public layout: DishLayout = { cx: 640, cy: 360, radius: 220, width: 1280, height: 720 };

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not acquire 2D canvas context');
    this.ctx = ctx;
    this.resize();
  }

  public resize(): void {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.canvas.width = Math.floor(w * this.dpr);
    this.canvas.height = Math.floor(h * this.dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;

    // Reserve top & bottom HUD safe space so the glowing petri dish sits cleanly centered
    const topPad = h < 460 ? 58 : 88;
    const bottomPad = h < 460 ? 64 : 106;
    const availH = Math.max(120, h - topPad - bottomPad);
    const availW = Math.max(160, w - 32);
    const radius = Math.max(70, Math.min(availW, availH) * 0.47);

    this.layout = {
      cx: w * 0.5,
      cy: topPad + availH * 0.5,
      radius,
      width: w,
      height: h,
    };
  }

  public screenToDish(clientX: number, clientY: number): { x: number; y: number; dist: number } {
    const rect = this.canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const x = (sx - this.layout.cx) / this.layout.radius;
    const y = (sy - this.layout.cy) / this.layout.radius;
    return { x, y, dist: Math.hypot(x, y) };
  }

  public render(sim: Simulation): void {
    const ctx = this.ctx;
    const { width, height, cx, cy, radius } = this.layout;

    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // 1. Dark laboratory backdrop
    this.drawLabBackground(ctx, width, height, cx, cy, radius, sim.time);

    // Camera micro-shake on shockwaves / traps
    let shakeX = 0;
    let shakeY = 0;
    if (sim.shakeTimer > 0) {
      const mag = sim.shakeIntensity * radius * (sim.shakeTimer / 0.45);
      shakeX = (Math.random() - 0.5) * 2 * mag;
      shakeY = (Math.random() - 0.5) * 2 * mag;
    }

    ctx.save();
    ctx.translate(cx + shakeX, cy + shakeY);

    // 2. Glowing Petri Dish Agar Base
    this.drawDishBase(ctx, radius, sim);

    // 3. Sector overlays (hover, buffer shields, flare telegraphs, WBC waves)
    this.drawSectors(ctx, radius, sim);

    // 4. Active Antibiotic Wash Tint
    this.drawActiveCourseTint(ctx, radius, sim);

    // Clip inner dish for bacteria, plasmids, phages, waves
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.96, 0, Math.PI * 2);
    ctx.clip();

    // 5. Horizontal Plasmid Transfer Rings & Pilus Bridges
    this.drawPlasmidRings(ctx, radius, sim);

    // 6. Emergency Flush Waves
    this.drawFlushWaves(ctx, radius, sim);

    // 7. Bacteria Colony
    this.drawBacteria(ctx, radius, sim);

    // 8. Bacteriophages
    this.drawPhages(ctx, radius, sim);

    // 9. Particles
    this.drawParticles(ctx, radius, sim);

    ctx.restore(); // end dish clip

    // 10. Shockwave Arcs (over rim for maximum impact!)
    this.drawShockwaves(ctx, radius, sim);

    // 11. Glass Rim, Specular Highlights & Sector Labels
    this.drawDishRim(ctx, radius, sim);

    // 12. Floating World Callouts
    this.drawFloatingTexts(ctx, radius, sim);

    ctx.restore();
    ctx.restore();
  }

  private drawLabBackground(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    cx: number,
    cy: number,
    radius: number,
    time: number
  ): void {
    const bgGrad = ctx.createRadialGradient(cx, cy, radius * 0.25, cx, cy, Math.max(w, h) * 0.78);
    bgGrad.addColorStop(0, '#0a1829');
    bgGrad.addColorStop(0.55, '#060e1a');
    bgGrad.addColorStop(1, '#03060c');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle microscope reticle grid
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.055)';
    ctx.lineWidth = 1;
    const grid = 48;
    const offsetX = cx % grid;
    const offsetY = cy % grid;
    ctx.beginPath();
    for (let x = offsetX; x < w; x += grid) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }
    for (let y = offsetY; y < h; y += grid) {
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
    }
    ctx.stroke();

    // Outer calibration rings
    ctx.strokeStyle = 'rgba(34, 229, 184, 0.09)';
    ctx.setLineDash([4, 10]);
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 1.13, time * 0.06, time * 0.06 + Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  private drawDishBase(ctx: CanvasRenderingContext2D, radius: number, sim: Simulation): void {
    // Outer ambient glow
    const glowColor =
      sim.evolutionTrapTimer > 0
        ? 'rgba(255, 77, 109, 0.28)'
        : sim.envState === 'nutrient_surge'
          ? 'rgba(132, 204, 22, 0.24)'
          : sim.envState === 'temp_drop'
            ? 'rgba(56, 189, 248, 0.28)'
            : 'rgba(34, 229, 184, 0.22)';

    const outerGlow = ctx.createRadialGradient(0, 0, radius * 0.85, 0, 0, radius * 1.18);
    outerGlow.addColorStop(0, glowColor);
    outerGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = outerGlow;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.18, 0, Math.PI * 2);
    ctx.fill();

    // Inner glowing agar medium
    const agarGrad = ctx.createRadialGradient(0, -radius * 0.12, radius * 0.08, 0, 0, radius);
    if (sim.envState === 'nutrient_surge') {
      agarGrad.addColorStop(0, '#0f2d27');
      agarGrad.addColorStop(0.65, '#0b221e');
      agarGrad.addColorStop(1, '#071717');
    } else if (sim.envState === 'temp_drop') {
      agarGrad.addColorStop(0, '#0a253b');
      agarGrad.addColorStop(0.65, '#071b2d');
      agarGrad.addColorStop(1, '#051220');
    } else {
      agarGrad.addColorStop(0, '#0c2434');
      agarGrad.addColorStop(0.68, '#081927');
      agarGrad.addColorStop(1, '#05111b');
    }

    ctx.fillStyle = agarGrad;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();

    // Subtle concentric agar rings
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
    ctx.lineWidth = 1;
    for (const frac of [0.32, 0.64]) {
      ctx.beginPath();
      ctx.arc(0, 0, radius * frac, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  private drawSectors(ctx: CanvasRenderingContext2D, radius: number, sim: Simulation): void {
    for (const s of sim.sectors) {
      // Hover highlight
      if (s.hoverAmount > 0.02 && sim.screen === 'playing') {
        ctx.fillStyle = `rgba(56, 189, 248, ${0.08 * s.hoverAmount})`;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, radius * 0.96, s.startAngle, s.endAngle);
        ctx.closePath();
        ctx.fill();
      }

      // Active Buffer Shield
      if (s.bufferTimer > 0) {
        const frac = Math.min(1, s.bufferTimer / s.bufferMax);
        const pulse = 0.85 + 0.15 * Math.sin(sim.time * 8 + s.index);
        ctx.save();
        ctx.fillStyle = `rgba(52, 211, 153, ${0.13 * frac * pulse})`;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, radius * 0.95, s.startAngle, s.endAngle);
        ctx.closePath();
        ctx.fill();

        // Crisp glowing outer buffer barrier arc
        ctx.strokeStyle = `rgba(110, 231, 183, ${0.55 + 0.4 * frac})`;
        ctx.lineWidth = 4.5;
        ctx.shadowColor = '#34d399';
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(0, 0, radius * 0.92, s.startAngle + 0.04, s.endAngle - 0.04);
        ctx.stroke();
        ctx.restore();
      }

      // Immune Flare Telegraph
      if (s.flareTelegraph > 0) {
        const urgency = 1 - s.flareTelegraph / s.flareTelegraphMax;
        const blink = 0.5 + 0.5 * Math.sin(sim.time * (10 + urgency * 14));
        ctx.save();
        ctx.fillStyle = `rgba(255, 77, 109, ${0.1 + 0.16 * blink})`;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, radius * 0.96, s.startAngle, s.endAngle);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = `rgba(255, 77, 109, ${0.55 + 0.45 * blink})`;
        ctx.lineWidth = 4;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.arc(0, 0, radius * 0.95, s.startAngle + 0.03, s.endAngle - 0.03);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      // Active White Blood Cell Wave sweeping inward!
      if (s.flareActive) {
        this.drawImmuneWave(ctx, radius, s, sim.time);
      }

      // Sector divider radial line
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(s.startAngle) * radius, Math.sin(s.startAngle) * radius);
      ctx.stroke();
    }
  }

  private drawImmuneWave(ctx: CanvasRenderingContext2D, radius: number, s: Sector, time: number): void {
    const waveR = radius * (0.98 - s.flareProgress * 0.86);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // Glowing crimson-white wave front arc
    ctx.strokeStyle = 'rgba(255, 107, 139, 0.85)';
    ctx.lineWidth = 7;
    ctx.shadowColor = '#ff4d6d';
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(8, waveR), s.startAngle + 0.04, s.endAngle - 0.04);
    ctx.stroke();

    // Translucent White Blood Cell silhouettes riding the wave
    const wbcCount = 4;
    for (let i = 0; i < wbcCount; i++) {
      const t = (i + 0.5) / wbcCount;
      const ang = s.startAngle + (s.endAngle - s.startAngle) * t;
      const wx = Math.cos(ang) * waveR;
      const wy = Math.sin(ang) * waveR;
      const cellR = Math.max(7, radius * 0.055);

      ctx.fillStyle = 'rgba(248, 250, 252, 0.88)';
      ctx.beginPath();
      const lobes = 7;
      for (let k = 0; k <= lobes; k++) {
        const la = (k / lobes) * Math.PI * 2 + time * 2.5 + i;
        const lr = cellR * (0.82 + 0.22 * Math.sin(k * 3 + time * 6));
        const px = wx + Math.cos(la) * lr;
        const py = wy + Math.sin(la) * lr;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();

      // Multi-lobed nucleus
      ctx.fillStyle = 'rgba(255, 77, 109, 0.78)';
      ctx.beginPath();
      ctx.arc(wx - cellR * 0.2, wy, cellR * 0.28, 0, Math.PI * 2);
      ctx.arc(wx + cellR * 0.22, wy + cellR * 0.12, cellR * 0.24, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  private drawActiveCourseTint(ctx: CanvasRenderingContext2D, radius: number, sim: Simulation): void {
    const active = sim.getActiveCourses();
    if (active.length === 0) return;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const id of active) {
      const c = sim.courses[id];
      const pulse = 0.05 + 0.03 * Math.sin(sim.time * 5);
      const grad = ctx.createRadialGradient(0, 0, radius * 0.1, 0, 0, radius);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, this.hexToRgba(ANTIBIOTIC_COLORS[id], pulse + 0.05 * c.progress));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.96, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawPlasmidRings(ctx: CanvasRenderingContext2D, radius: number, sim: Simulation): void {
    if (sim.plasmidRings.length === 0) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (const ring of sim.plasmidRings) {
      const color = ANTIBIOTIC_COLORS[ring.antibiotic];
      const px = ring.x * radius;
      const py = ring.y * radius;
      const r = ring.radius * radius;

      // Expanding color-coded plasmid transfer ring
      ctx.strokeStyle = this.hexToRgba(color, ring.alpha * 0.9);
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.stroke();

      // Secondary inner echo ring
      if (r > 6) {
        ctx.strokeStyle = this.hexToRgba(color, ring.alpha * 0.4);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(px, py, r * 0.72, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Conjugation pilus bridge line to recipient
      if (ring.targetX !== undefined && ring.targetY !== undefined && ring.alpha > 0.35) {
        ctx.strokeStyle = this.hexToRgba(color, ring.alpha * 0.75);
        ctx.lineWidth = 1.6;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(ring.targetX * radius, ring.targetY * radius);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    ctx.restore();
  }

  private drawFlushWaves(ctx: CanvasRenderingContext2D, radius: number, sim: Simulation): void {
    if (sim.flushWaves.length === 0) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const f of sim.flushWaves) {
      const alpha = f.life / f.maxLife;
      const r = f.radius * radius;
      ctx.strokeStyle = `rgba(52, 211, 153, ${alpha * 0.85})`;
      ctx.lineWidth = 10 * alpha + 2;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = `rgba(34, 229, 184, ${alpha * 0.14})`;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawBacteria(ctx: CanvasRenderingContext2D, radius: number, sim: Simulation): void {
    const deepScan = sim.upgrades.deep_scan > 0;

    for (const b of sim.bacteria) {
      const px = b.x * radius;
      const py = b.y * radius;
      const br = Math.max(5.5, b.radius * radius);
      const held = ANTIBIOTIC_IDS.filter((id) => b.resistances[id]);
      const isSuperbug = held.length >= 2;

      ctx.save();
      ctx.translate(px, py);

      // Deep Scan imminent plasmid swap reticle
      if (deepScan && held.length > 0 && b.plasmidCooldown < 1.1) {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
        ctx.lineWidth = 1.2;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.arc(0, 0, br * 1.9, sim.time * 3, sim.time * 3 + Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Resistance aura rings (color-coded per antibiotic!)
      if (held.length > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        held.forEach((ab, idx) => {
          const ringR = br * (1.35 + idx * 0.3);
          ctx.strokeStyle = this.hexToRgba(ANTIBIOTIC_COLORS[ab], isSuperbug ? 0.92 : 0.78);
          ctx.lineWidth = isSuperbug ? 2.1 : 1.7;
          ctx.beginPath();
          ctx.arc(0, 0, ringR, 0, Math.PI * 2);
          ctx.stroke();
        });

        // Superbug pulsing outer warning glow
        if (isSuperbug) {
          const pulse = 0.65 + 0.35 * Math.sin(sim.time * 9 + b.id);
          ctx.fillStyle = `rgba(255, 46, 147, ${0.18 * pulse})`;
          ctx.beginPath();
          ctx.arc(0, 0, br * 1.85, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Cell body rotated by angle
      ctx.rotate(b.angle);

      const coreFill =
        held.length === 0
          ? '#22e5b8'
          : held.length === 1
            ? ANTIBIOTIC_COLORS[held[0]]
            : '#ff4d6d';

      const bodyAlpha = b.stunTimer > 0 ? 0.55 : 0.94;
      const hitPulse = b.damageFlash > 0 ? 0.45 + 0.55 * Math.sin(sim.time * 28 + b.id) : 0;
      ctx.fillStyle = this.hexToRgba(coreFill, bodyAlpha * (0.42 + hitPulse * 0.2));
      ctx.strokeStyle =
        hitPulse > 0.72 ? 'rgba(255, 255, 255, 0.92)' : this.hexToRgba(coreFill, bodyAlpha);
      ctx.lineWidth = hitPulse > 0.72 ? 2.2 : 1.8;

      this.drawCellShape(ctx, b, br);

      // Internal glowing plasmid mini-rings inside the cell
      if (held.length > 0) {
        held.forEach((ab, idx) => {
          const ox = (idx - (held.length - 1) * 0.5) * br * 0.55;
          ctx.strokeStyle = ANTIBIOTIC_COLORS[ab];
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(ox, 0, Math.max(2, br * 0.25), 0, Math.PI * 2);
          ctx.stroke();
        });
      } else {
        // Susceptible nucleoid dot
        ctx.fillStyle = '#a7f3d0';
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(1.8, br * 0.24), 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  private drawCellShape(ctx: CanvasRenderingContext2D, b: Bacterium, br: number): void {
    if (b.shape === 'bacillus') {
      const len = br * 1.35;
      const rad = br * 0.62;
      ctx.beginPath();
      ctx.moveTo(-len * 0.5, -rad);
      ctx.lineTo(len * 0.5, -rad);
      ctx.arc(len * 0.5, 0, rad, -Math.PI / 2, Math.PI / 2);
      ctx.lineTo(-len * 0.5, rad);
      ctx.arc(-len * 0.5, 0, rad, Math.PI / 2, -Math.PI / 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (b.shape === 'diplococcus') {
      const r = br * 0.65;
      ctx.beginPath();
      ctx.arc(-r * 0.68, 0, r, 0, Math.PI * 2);
      ctx.arc(r * 0.68, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, br * 0.86, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  private drawPhages(ctx: CanvasRenderingContext2D, radius: number, sim: Simulation): void {
    if (sim.phages.length === 0) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (const p of sim.phages) {
      const px = p.x * radius;
      const py = p.y * radius;
      const s = Math.max(5.5, radius * 0.028);

      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(p.angle + Math.PI / 2);

      // T4 Bacteriophage vector silhouette
      ctx.strokeStyle = '#38bdf8';
      ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
      ctx.lineWidth = 1.6;

      // Hexagonal capsid head
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
        const hx = Math.cos(a) * s * 0.72;
        const hy = -s * 0.55 + Math.sin(a) * s * 0.72;
        if (i === 0) ctx.moveTo(hx, hy);
        else ctx.lineTo(hx, hy);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Tail sheath + legs
      ctx.beginPath();
      ctx.moveTo(0, s * 0.15);
      ctx.lineTo(0, s * 0.95);
      ctx.moveTo(0, s * 0.85);
      ctx.lineTo(-s * 0.75, s * 1.3);
      ctx.moveTo(0, s * 0.85);
      ctx.lineTo(s * 0.75, s * 1.3);
      ctx.stroke();

      ctx.restore();
    }

    ctx.restore();
  }

  private drawParticles(ctx: CanvasRenderingContext2D, radius: number, sim: Simulation): void {
    if (sim.particles.length === 0) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const p of sim.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = this.hexToRgba(p.color, alpha);
      ctx.beginPath();
      ctx.arc(p.x * radius, p.y * radius, Math.max(1.5, p.radius * radius), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawShockwaves(ctx: CanvasRenderingContext2D, radius: number, sim: Simulation): void {
    if (sim.shockwaves.length === 0) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const w of sim.shockwaves) {
      const s = sim.sectors[w.sectorIndex];
      const alpha = Math.max(0, w.life / w.maxLife);
      ctx.strokeStyle = this.hexToRgba(w.color, alpha);
      ctx.lineWidth = w.width * alpha + 1.5;
      ctx.shadowColor = w.color;
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(6, w.radius * radius), s.startAngle, s.endAngle);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawDishRim(ctx: CanvasRenderingContext2D, radius: number, sim: Simulation): void {
    // Glass outer rim
    const rimColor =
      sim.evolutionTrapTimer > 0
        ? 'rgba(255, 77, 109, 0.8)'
        : sim.envState === 'temp_drop'
          ? 'rgba(125, 211, 252, 0.8)'
          : 'rgba(56, 189, 248, 0.62)';

    ctx.save();
    ctx.strokeStyle = rimColor;
    ctx.lineWidth = 3.5;
    ctx.shadowColor = rimColor;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Inner glass bevel highlight
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.97, -Math.PI * 0.85, -Math.PI * 0.2);
    ctx.stroke();

    // Sector labels around perimeter (S1..S6)
    ctx.save();
    ctx.font = `700 ${Math.max(11, Math.round(radius * 0.055))}px "Space Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let i = 0; i < SECTOR_COUNT; i++) {
      const s = sim.sectors[i];
      const mid = (s.startAngle + s.endAngle) / 2;
      const lx = Math.cos(mid) * (radius + 17);
      const ly = Math.sin(mid) * (radius + 17);
      ctx.fillStyle =
        s.flareTelegraph > 0 || s.flareActive
          ? '#ff4d6d'
          : s.bufferTimer > 0
            ? '#34d399'
            : 'rgba(138, 180, 208, 0.82)';
      ctx.fillText(`S${i + 1}`, lx, ly);
    }
    ctx.restore();
  }

  private drawFloatingTexts(ctx: CanvasRenderingContext2D, radius: number, sim: Simulation): void {
    if (sim.floatingTexts.length === 0) return;
    ctx.save();
    ctx.font = `700 ${Math.max(12, Math.round(radius * 0.06))}px "Chakra Petch", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (const ft of sim.floatingTexts) {
      const alpha = Math.min(1, (ft.life / ft.maxLife) * 1.4);
      const x = ft.x * radius;
      const y = ft.y * radius;
      ctx.fillStyle = `rgba(3, 8, 16, ${alpha * 0.78})`;
      ctx.fillText(ft.text, x + 1, y + 1.5);
      ctx.fillStyle = this.hexToRgba(ft.color, alpha);
      ctx.fillText(ft.text, x, y);
    }
    ctx.restore();
  }

  private hexToRgba(hex: string, alpha: number): string {
    const clean = hex.replace('#', '');
    if (clean.length !== 6) return hex;
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha))})`;
  }
}
