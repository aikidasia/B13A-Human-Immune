import { GRID_SIZE, PALETTE, THERMAL_RADIUS_TILES } from './constants';
import type { OrigamiSimulation } from './simulation';
import type { Tile } from './types';

export interface BoardMetrics {
  originX: number;
  originY: number;
  boardPx: number;
  cellPx: number;
}

export class OrigamiRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private landscapeCanvas: HTMLCanvasElement | null;
  private landscapeCtx: CanvasRenderingContext2D | null;
  public metrics: BoardMetrics = { originX: 0, originY: 0, boardPx: 400, cellPx: 50 };

  constructor(canvas: HTMLCanvasElement, landscapeCanvas: HTMLCanvasElement | null) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Failed to acquire 2D canvas context');
    this.ctx = ctx;
    this.landscapeCanvas = landscapeCanvas;
    this.landscapeCtx = landscapeCanvas ? landscapeCanvas.getContext('2d') : null;
  }

  public resize(width: number, height: number): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.max(1, Math.floor(width * dpr));
    this.canvas.height = Math.max(1, Math.floor(height * dpr));
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Reserve safe top/bottom margins for HUD
    const isShortLandscape = height < 460;
    const topReserve = isShortLandscape ? 54 : 80;
    const bottomReserve = isShortLandscape ? 64 : 118;
    const sideReserve = 24;

    const availW = Math.max(180, width - sideReserve * 2);
    const availH = Math.max(180, height - topReserve - bottomReserve);
    const boardPx = Math.floor(Math.min(availW, availH, 600));
    const cellPx = boardPx / GRID_SIZE;
    const originX = Math.floor((width - boardPx) * 0.5);
    const originY = Math.floor(topReserve + (availH - boardPx) * 0.5);

    this.metrics = { originX, originY, boardPx, cellPx };
  }

  public screenToCell(clientX: number, clientY: number): { row: number; col: number } | null {
    const rect = this.canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const { originX, originY, cellPx } = this.metrics;
    const col = Math.floor((x - originX) / cellPx);
    const row = Math.floor((y - originY) / cellPx);
    if (row >= 0 && row < GRID_SIZE && col >= 0 && col < GRID_SIZE) {
      return { row, col };
    }
    return null;
  }

  public render(sim: OrigamiSimulation, viewW: number, viewH: number): void {
    const ctx = this.ctx;
    ctx.save();

    // 1. Minimalist drafting-paper / energy-contour background
    const bgGrad = ctx.createLinearGradient(0, 0, 0, viewH);
    bgGrad.addColorStop(0, PALETTE.bgTop);
    bgGrad.addColorStop(1, PALETTE.bgBottom);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, viewW, viewH);

    this.drawBackgroundContours(ctx, viewW, viewH, sim.time);

    // Screen shake offset
    if (sim.screenShake > 0.001) {
      const mag = sim.screenShake * 7;
      ctx.translate(
        Math.sin(sim.time * 62) * mag,
        Math.cos(sim.time * 54) * mag * 0.7
      );
    }

    const { originX, originY, boardPx, cellPx } = this.metrics;

    // 2. Outer geometric lattice plate
    ctx.save();
    ctx.fillStyle = PALETTE.gridBg;
    ctx.strokeStyle = PALETTE.gridBorder;
    ctx.lineWidth = 1.5;
    const pad = 8;
    const cut = 14;
    ctx.beginPath();
    ctx.moveTo(originX - pad, originY - pad);
    ctx.lineTo(originX + boardPx + pad - cut, originY - pad);
    ctx.lineTo(originX + boardPx + pad, originY - pad + cut);
    ctx.lineTo(originX + boardPx + pad, originY + boardPx + pad);
    ctx.lineTo(originX - pad + cut, originY + boardPx + pad);
    ctx.lineTo(originX - pad, originY + boardPx + pad - cut);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 3. Subtle cell grid & chaperone protective aura tiles
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const x = originX + c * cellPx;
        const y = originY + r * cellPx;
        ctx.strokeStyle = PALETTE.cellStroke;
        ctx.lineWidth = 1;
        ctx.strokeRect(x, y, cellPx, cellPx);
      }
    }

    // Highlight tiles shielded by active chaperones
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (sim.grid[r][c].kind === 'chaperone' && sim.grid[r][c].charges > 0) {
          const dirs = [
            [-1, 0],
            [1, 0],
            [0, -1],
            [0, 1],
          ];
          for (const [dr, dc] of dirs) {
            const nr = r + dr;
            const nc = c + dc;
            if (nr >= 0 && nr < GRID_SIZE && nc >= 0 && nc < GRID_SIZE) {
              const x = originX + nc * cellPx;
              const y = originY + nr * cellPx;
              ctx.fillStyle = 'rgba(52, 211, 153, 0.08)';
              ctx.fillRect(x + 1, y + 1, cellPx - 2, cellPx - 2);
            }
          }
        }
      }
    }

    // 4. Draw all origami protein tiles
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        this.drawTile(ctx, sim.grid[r][c], sim.time);
      }
    }

    // 5. Telegraph folding lines (incoming prion contagion vectors)
    this.drawTelegraphs(ctx, sim);

    // 6. Hover / active tool footprint preview
    if (sim.screen === 'playing' && sim.pointerOnGrid) {
      this.drawToolPreview(ctx, sim);
    }

    // 7. Radial pressure & thermal pulse ripples
    for (const rp of sim.ripples) {
      this.drawPolygonRipple(
        ctx,
        originX + rp.x * cellPx,
        originY + rp.y * cellPx,
        rp.radius * cellPx,
        rp.sides,
        rp.color,
        rp.alpha,
        rp.lineWidth
      );
    }

    // 8. Origami triangle shard particles
    for (const p of sim.particles) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      const px = originX + p.x * cellPx;
      const py = originY + p.y * cellPx;
      const sz = p.size * cellPx;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(p.angle);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.moveTo(0, -sz);
      ctx.lineTo(sz * 0.85, sz * 0.65);
      ctx.lineTo(-sz * 0.85, sz * 0.45);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // 9. Floating status labels
    ctx.save();
    ctx.font = `700 ${Math.max(11, Math.round(cellPx * 0.22))}px "Chakra Petch", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const lb of sim.labels) {
      const progress = lb.age / lb.duration;
      const lx = originX + (lb.col + 0.5) * cellPx;
      const ly = originY + (lb.row + 0.35 - progress * 0.55) * cellPx;
      ctx.globalAlpha = Math.max(0, 1 - Math.pow(progress, 1.8));
      ctx.fillStyle = 'rgba(7, 12, 18, 0.82)';
      ctx.fillText(lb.text, lx + 1, ly + 1);
      ctx.fillStyle = lb.color;
      ctx.fillText(lb.text, lx, ly);
    }
    ctx.restore();

    // 10. Wave / Event Banner (anchored cleanly over top of board)
    if (sim.screen === 'playing' && sim.bannerTimer > 0 && sim.bannerText) {
      const alpha = Math.min(1, sim.bannerTimer * 2.2);
      ctx.save();
      ctx.globalAlpha = alpha;
      const bw = Math.min(boardPx - 16, 360);
      const bh = 30;
      const bx = originX + (boardPx - bw) * 0.5;
      const by = originY + 10;
      ctx.fillStyle = 'rgba(10, 18, 28, 0.9)';
      ctx.strokeStyle = 'rgba(56, 217, 192, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeRect(bx, by, bw, bh);
      ctx.fillStyle = '#edf4f7';
      ctx.font = '700 13px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(sim.bannerText, bx + bw * 0.5, by + bh * 0.5);
      ctx.restore();
    }

    ctx.restore();

    // 11. Energy Landscape mini sparkline in HUD
    this.renderEnergyLandscape(sim);
  }

  private drawBackgroundContours(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    t: number
  ): void {
    ctx.save();
    ctx.strokeStyle = 'rgba(99, 179, 237, 0.05)';
    ctx.lineWidth = 1;
    const cx = w * 0.5;
    const cy = h * 0.5;
    for (let i = 1; i <= 5; i++) {
      const r = i * Math.min(w, h) * 0.14 + Math.sin(t * 0.35 + i) * 6;
      ctx.beginPath();
      const sides = 6;
      for (let s = 0; s <= sides; s++) {
        const a = (Math.PI * 2 * s) / sides + t * 0.02 * (i % 2 === 0 ? 1 : -1);
        const px = cx + Math.cos(a) * r;
        const py = cy + Math.sin(a) * r;
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawTile(ctx: CanvasRenderingContext2D, tile: Tile, time: number): void {
    const { originX, originY, cellPx } = this.metrics;
    const cx = originX + (tile.col + 0.5) * cellPx;
    const cy = originY + (tile.row + 0.5) * cellPx;

    // Ease-out fold pop when transitioning
    const ease = 1 - Math.pow(1 - tile.foldAnim, 3);
    const scale = 0.72 + 0.28 * ease;
    const r = cellPx * 0.38 * scale;

    ctx.save();
    ctx.translate(cx, cy);

    if (tile.kind === 'normal') {
      this.drawNormalRibbon(ctx, tile, r, time);
    } else if (tile.kind === 'stressed') {
      this.drawStressedRibbon(ctx, tile, r, time);
    } else if (tile.kind === 'prion') {
      this.drawPrionSpike(ctx, tile, r, time);
    } else if (tile.kind === 'amyloid') {
      this.drawAmyloidClump(ctx, tile, r, time);
    } else if (tile.kind === 'chaperone') {
      this.drawChaperoneOrigami(ctx, tile, r, time);
    } else if (tile.kind === 'barrier') {
      this.drawBarrierFold(ctx, tile, r);
    }

    if (tile.flash > 0.02) {
      ctx.globalAlpha = tile.flash * 0.45;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  private drawNormalRibbon(
    ctx: CanvasRenderingContext2D,
    tile: Tile,
    r: number,
    time: number
  ): void {
    const breathe = Math.sin(time * 1.9 + tile.phase) * 0.09;
    const tilt = (tile.variant * Math.PI) * 0.25 + Math.sin(time * 0.9 + tile.phase) * 0.14;
    ctx.rotate(tilt);

    const w = r * (0.95 + breathe);
    const h = r * (0.62 - breathe * 0.5);

    // Upper ivory/cool-blue origami ribbon facet
    ctx.fillStyle = PALETTE.normalLight;
    ctx.beginPath();
    ctx.moveTo(-w, -h * 0.15);
    ctx.lineTo(0, -h);
    ctx.lineTo(w * 0.85, -h * 0.25);
    ctx.lineTo(-w * 0.1, h * 0.15);
    ctx.closePath();
    ctx.fill();

    // Mid teal folded ribbon facet
    ctx.fillStyle = PALETTE.normalMid;
    ctx.beginPath();
    ctx.moveTo(-w * 0.1, h * 0.15);
    ctx.lineTo(w * 0.85, -h * 0.25);
    ctx.lineTo(w, h * 0.45);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Shadow under-fold facet
    ctx.fillStyle = PALETTE.normalDark;
    ctx.beginPath();
    ctx.moveTo(-w, -h * 0.15);
    ctx.lineTo(-w * 0.1, h * 0.15);
    ctx.lineTo(0, h);
    ctx.lineTo(-w * 0.65, h * 0.55);
    ctx.closePath();
    ctx.fill();

    // Crisp paper crease highlight
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-w * 0.1, h * 0.15);
    ctx.lineTo(w * 0.85, -h * 0.25);
    ctx.stroke();
  }

  private drawStressedRibbon(
    ctx: CanvasRenderingContext2D,
    tile: Tile,
    r: number,
    time: number
  ): void {
    // Trembling deformed amber ribbon
    const jitterX = Math.sin(time * 28 + tile.phase) * 1.4;
    const jitterY = Math.cos(time * 24 + tile.phase) * 1.4;
    ctx.translate(jitterX, jitterY);
    ctx.rotate(Math.sin(time * 4 + tile.phase) * 0.2);

    ctx.fillStyle = PALETTE.stressedLight;
    ctx.beginPath();
    ctx.moveTo(-r * 0.95, -r * 0.3);
    ctx.lineTo(r * 0.15, -r * 0.92);
    ctx.lineTo(r * 0.78, -r * 0.1);
    ctx.lineTo(-r * 0.1, r * 0.1);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = PALETTE.stressedMid;
    ctx.beginPath();
    ctx.moveTo(-r * 0.1, r * 0.1);
    ctx.lineTo(r * 0.78, -r * 0.1);
    ctx.lineTo(r * 0.95, r * 0.65);
    ctx.lineTo(-r * 0.25, r * 0.88);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = PALETTE.stressedDark;
    ctx.beginPath();
    ctx.moveTo(-r * 0.95, -r * 0.3);
    ctx.lineTo(-r * 0.1, r * 0.1);
    ctx.lineTo(-r * 0.25, r * 0.88);
    ctx.lineTo(-r * 0.85, r * 0.45);
    ctx.closePath();
    ctx.fill();
  }

  private drawPrionSpike(
    ctx: CanvasRenderingContext2D,
    tile: Tile,
    r: number,
    time: number
  ): void {
    const stunned = tile.stunTicks > 0;
    const pulse = stunned ? 0.92 : 1 + Math.sin(time * 7 + tile.phase) * 0.08;
    const spin = stunned ? 0.15 : time * 0.45 + tile.phase;
    ctx.scale(pulse, pulse);
    ctx.rotate(spin);

    // 4-point sharp jagged origami star/spike with faceted shading
    const spikes = 4;
    for (let i = 0; i < spikes; i++) {
      const a0 = (Math.PI * 2 * i) / spikes;
      const aMid = a0 + Math.PI / spikes;
      const a1 = a0 + (Math.PI * 2) / spikes;

      const tipX = Math.cos(a0) * r * 1.18;
      const tipY = Math.sin(a0) * r * 1.18;
      const valleyX = Math.cos(aMid) * r * 0.38;
      const valleyY = Math.sin(aMid) * r * 0.38;
      const prevValleyX = Math.cos(a0 - Math.PI / spikes) * r * 0.38;
      const prevValleyY = Math.sin(a0 - Math.PI / spikes) * r * 0.38;

      // Light facet
      ctx.fillStyle = stunned ? '#fbbf24' : i % 2 === 0 ? PALETTE.prionMid : PALETTE.prionAmber;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(tipX, tipY);
      ctx.lineTo(valleyX, valleyY);
      ctx.closePath();
      ctx.fill();

      // Dark facet
      ctx.fillStyle = stunned ? '#78350f' : PALETTE.prionDark;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(tipX, tipY);
      ctx.lineTo(prevValleyX, prevValleyY);
      ctx.closePath();
      ctx.fill();

      // Specular crease
      ctx.strokeStyle = stunned ? '#fef3c7' : PALETTE.prionLight;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(tipX, tipY);
      ctx.stroke();

      void a1;
    }

    // Center diamond core
    ctx.fillStyle = stunned ? '#fef08a' : '#fff1f2';
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.24);
    ctx.lineTo(r * 0.24, 0);
    ctx.lineTo(0, r * 0.24);
    ctx.lineTo(-r * 0.24, 0);
    ctx.closePath();
    ctx.fill();
  }

  private drawAmyloidClump(
    ctx: CanvasRenderingContext2D,
    tile: Tile,
    r: number,
    time: number
  ): void {
    // Heavy locked octagonal beta-sheet slab
    const s = r * 1.16;
    ctx.fillStyle = PALETTE.amyloidDark;
    ctx.beginPath();
    ctx.moveTo(-s, -s * 0.5);
    ctx.lineTo(-s * 0.5, -s);
    ctx.lineTo(s * 0.5, -s);
    ctx.lineTo(s, -s * 0.5);
    ctx.lineTo(s, s * 0.5);
    ctx.lineTo(s * 0.5, s);
    ctx.lineTo(-s * 0.5, s);
    ctx.lineTo(-s, s * 0.5);
    ctx.closePath();
    ctx.fill();

    // Sharp beveled obsidian-crimson facets
    ctx.fillStyle = PALETTE.amyloidMid;
    ctx.beginPath();
    ctx.moveTo(-s * 0.72, -s * 0.72);
    ctx.lineTo(s * 0.72, -s * 0.72);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = PALETTE.amyloidLight;
    ctx.beginPath();
    ctx.moveTo(-s * 0.72, -s * 0.72);
    ctx.lineTo(0, 0);
    ctx.lineTo(-s * 0.72, s * 0.72);
    ctx.closePath();
    ctx.fill();

    // Glowing fracture lines
    const glow = 0.55 + Math.sin(time * 3.5 + tile.phase) * 0.35;
    ctx.strokeStyle = `rgba(255, 77, 109, ${glow.toFixed(2)})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-s * 0.65, -s * 0.65);
    ctx.lineTo(s * 0.65, s * 0.65);
    ctx.moveTo(s * 0.65, -s * 0.65);
    ctx.lineTo(-s * 0.65, s * 0.65);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 130, 150, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(-s * 0.85, -s * 0.85, s * 1.7, s * 1.7);
  }

  private drawChaperoneOrigami(
    ctx: CanvasRenderingContext2D,
    tile: Tile,
    r: number,
    time: number
  ): void {
    const hover = Math.sin(time * 3.2 + tile.phase) * 1.6;
    ctx.translate(0, hover);

    // Origami crane/diamond shield fold
    // Top-left luminous facet
    ctx.fillStyle = PALETTE.chaperoneLight;
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.08);
    ctx.lineTo(0, 0);
    ctx.lineTo(-r * 1.02, -r * 0.08);
    ctx.closePath();
    ctx.fill();

    // Top-right emerald facet
    ctx.fillStyle = PALETTE.chaperoneMid;
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.08);
    ctx.lineTo(r * 1.02, -r * 0.08);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();

    // Bottom-right deep emerald facet
    ctx.fillStyle = PALETTE.chaperoneDark;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(r * 1.02, -r * 0.08);
    ctx.lineTo(0, r * 0.96);
    ctx.closePath();
    ctx.fill();

    // Bottom-left mid facet
    ctx.fillStyle = '#10b981';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, r * 0.96);
    ctx.lineTo(-r * 1.02, -r * 0.08);
    ctx.closePath();
    ctx.fill();

    // Crisp gold-mint center spine
    ctx.strokeStyle = '#ecfdf5';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.08);
    ctx.lineTo(0, r * 0.96);
    ctx.stroke();

    // Small charge pips at bottom
    const pips = tile.charges;
    for (let i = 0; i < pips; i++) {
      const px = (i - (pips - 1) * 0.5) * 6;
      ctx.fillStyle = '#ecfdf5';
      ctx.fillRect(px - 1.8, r * 1.02, 3.6, 3.6);
    }
  }

  private drawBarrierFold(ctx: CanvasRenderingContext2D, _tile: Tile, r: number): void {
    const s = r * 1.04;
    // Outer slate square
    ctx.fillStyle = PALETTE.barrierDark;
    ctx.fillRect(-s, -s, s * 2, s * 2);

    // Upper-left bright metallic paper bevel
    ctx.fillStyle = PALETTE.barrierLight;
    ctx.beginPath();
    ctx.moveTo(-s, -s);
    ctx.lineTo(s, -s);
    ctx.lineTo(-s, s);
    ctx.closePath();
    ctx.fill();

    // Inner titanium diamond plate
    ctx.fillStyle = PALETTE.barrierMid;
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.72);
    ctx.lineTo(s * 0.72, 0);
    ctx.lineTo(0, s * 0.72);
    ctx.lineTo(-s * 0.72, 0);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  private drawTelegraphs(ctx: CanvasRenderingContext2D, sim: OrigamiSimulation): void {
    const { originX, originY, cellPx } = this.metrics;
    const urgency = sim.screen === 'playing' ? sim.tickTimer / sim.tickDuration : 0.45;
    const dashOffset = -sim.time * 28;

    ctx.save();
    for (const edge of sim.telegraphs) {
      const x1 = originX + (edge.fromCol + 0.5) * cellPx;
      const y1 = originY + (edge.fromRow + 0.5) * cellPx;
      const x2 = originX + (edge.toCol + 0.5) * cellPx;
      const y2 = originY + (edge.toRow + 0.5) * cellPx;

      const dx = x2 - x1;
      const dy = y2 - y1;
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len;
      const uy = dy / len;

      const sx = x1 + ux * cellPx * 0.28;
      const sy = y1 + uy * cellPx * 0.28;
      const ex = x2 - ux * cellPx * 0.24;
      const ey = y2 - uy * cellPx * 0.24;

      ctx.strokeStyle = edge.blockedByChaperone
        ? 'rgba(52, 211, 153, 0.75)'
        : `rgba(244, 63, 94, ${(0.45 + urgency * 0.5).toFixed(2)})`;
      ctx.lineWidth = edge.blockedByChaperone ? 1.8 : 2 + urgency * 1.4;
      ctx.setLineDash([5, 4]);
      ctx.lineDashOffset = dashOffset;

      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      // Arrow chevron at target
      ctx.setLineDash([]);
      const head = 6;
      const angle = Math.atan2(dy, dx);
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      ctx.lineTo(ex - Math.cos(angle - 0.55) * head, ey - Math.sin(angle - 0.55) * head);
      ctx.moveTo(ex, ey);
      ctx.lineTo(ex - Math.cos(angle + 0.55) * head, ey - Math.sin(angle + 0.55) * head);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawToolPreview(ctx: CanvasRenderingContext2D, sim: OrigamiSimulation): void {
    const { originX, originY, cellPx } = this.metrics;
    const { hoverRow, hoverCol, selectedTool } = sim;

    ctx.save();
    if (selectedTool === 'chaperone') {
      const cells = [
        [hoverRow, hoverCol],
        [hoverRow - 1, hoverCol],
        [hoverRow + 1, hoverCol],
        [hoverRow, hoverCol - 1],
        [hoverRow, hoverCol + 1],
      ];
      for (let i = 0; i < cells.length; i++) {
        const [r, c] = cells[i];
        if (r < 0 || r >= GRID_SIZE || c < 0 || c >= GRID_SIZE) continue;
        ctx.fillStyle = i === 0 ? 'rgba(52, 211, 153, 0.24)' : 'rgba(52, 211, 153, 0.11)';
        ctx.strokeStyle = i === 0 ? '#34d399' : 'rgba(52, 211, 153, 0.5)';
        ctx.lineWidth = i === 0 ? 2 : 1;
        ctx.fillRect(originX + c * cellPx + 1, originY + r * cellPx + 1, cellPx - 2, cellPx - 2);
        ctx.strokeRect(originX + c * cellPx + 1, originY + r * cellPx + 1, cellPx - 2, cellPx - 2);
      }
    } else if (selectedTool === 'barrier') {
      const x = originX + hoverCol * cellPx;
      const y = originY + hoverRow * cellPx;
      ctx.fillStyle = 'rgba(203, 213, 225, 0.22)';
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 2;
      ctx.fillRect(x + 1, y + 1, cellPx - 2, cellPx - 2);
      ctx.strokeRect(x + 1, y + 1, cellPx - 2, cellPx - 2);
    } else if (selectedTool === 'thermal') {
      const cx = originX + (hoverCol + 0.5) * cellPx;
      const cy = originY + (hoverRow + 0.5) * cellPx;
      const rad = THERMAL_RADIUS_TILES * cellPx;
      ctx.fillStyle = 'rgba(246, 173, 85, 0.11)';
      ctx.strokeStyle = 'rgba(246, 173, 85, 0.85)';
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (selectedTool === 'purge') {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const r = hoverRow + dr;
          const c = hoverCol + dc;
          if (r < 0 || r >= GRID_SIZE || c < 0 || c >= GRID_SIZE) continue;
          ctx.fillStyle = 'rgba(244, 63, 94, 0.2)';
          ctx.strokeStyle = '#f43f5e';
          ctx.lineWidth = 1.6;
          ctx.fillRect(originX + c * cellPx + 1, originY + r * cellPx + 1, cellPx - 2, cellPx - 2);
          ctx.strokeRect(originX + c * cellPx + 1, originY + r * cellPx + 1, cellPx - 2, cellPx - 2);
        }
      }
    }
    ctx.restore();
  }

  private drawPolygonRipple(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    radius: number,
    sides: number,
    color: string,
    alpha: number,
    lineWidth: number
  ): void {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.beginPath();
    for (let i = 0; i <= sides; i++) {
      const a = (Math.PI * 2 * i) / sides + Math.PI / sides;
      const px = cx + Math.cos(a) * radius;
      const py = cy + Math.sin(a) * radius;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();
  }

  private renderEnergyLandscape(sim: OrigamiSimulation): void {
    if (!this.landscapeCtx || !this.landscapeCanvas) return;
    const lctx = this.landscapeCtx;
    const w = this.landscapeCanvas.width;
    const h = this.landscapeCanvas.height;
    lctx.clearRect(0, 0, w, h);

    // Reference threshold line (25% stability)
    const threshY = h - (25 / 100) * (h - 6) - 3;
    lctx.strokeStyle = 'rgba(244, 63, 94, 0.4)';
    lctx.lineWidth = 1;
    lctx.beginPath();
    lctx.moveTo(0, threshY);
    lctx.lineTo(w, threshY);
    lctx.stroke();

    const hist = sim.energyHistory;
    if (hist.length < 2) return;

    lctx.strokeStyle = sim.stability >= 55 ? '#38d9c0' : sim.stability >= 38 ? '#f6ad55' : '#f43f5e';
    lctx.lineWidth = 1.8;
    lctx.beginPath();
    for (let i = 0; i < hist.length; i++) {
      const x = (i / (hist.length - 1)) * (w - 4) + 2;
      const y = h - (hist[i] / 100) * (h - 6) - 3;
      if (i === 0) lctx.moveTo(x, y);
      else lctx.lineTo(x, y);
    }
    lctx.stroke();
  }
}
