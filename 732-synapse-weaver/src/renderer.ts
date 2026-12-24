import {
  ALL_DIRS,
  CellState,
  ConduitShape,
  DIR_E,
  DIR_N,
  DIR_S,
  DIR_W,
} from './types';
import { getCellMask, rotateMask, SynapseSimulation } from './simulation';

interface Star {
  x: number;
  y: number;
  r: number;
  twinkleSpeed: number;
  phase: number;
  tint: string;
}

interface GliaMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
}

export interface GridMetrics {
  originX: number;
  originY: number;
  cellSize: number;
  boardW: number;
  boardH: number;
}

const SHAPE_BASE_MASK: Record<ConduitShape, number> = {
  straight: DIR_E | DIR_W,
  elbow: DIR_N | DIR_E,
  tee: DIR_N | DIR_E | DIR_W,
  cross: DIR_N | DIR_E | DIR_S | DIR_W,
};

export class NeuralRenderer {
  private stars: Star[] = [];
  private glia: GliaMote[] = [];
  private metrics: GridMetrics = { originX: 0, originY: 0, cellSize: 64, boardW: 320, boardH: 320 };

  constructor() {
    this.initBackdropElements();
  }

  private initBackdropElements(): void {
    const tints = ['#ffffff', '#bae6fd', '#fde68a', '#c7d2fe', '#93c5fd'];
    for (let i = 0; i < 110; i++) {
      this.stars.push({
        x: Math.random(),
        y: Math.random(),
        r: 0.6 + Math.random() * 1.6,
        twinkleSpeed: 1.0 + Math.random() * 2.6,
        phase: Math.random() * Math.PI * 2,
        tint: tints[i % tints.length],
      });
    }
    for (let i = 0; i < 24; i++) {
      this.glia.push({
        x: Math.random(),
        y: Math.random(),
        vx: (Math.random() - 0.5) * 0.012,
        vy: (Math.random() - 0.5) * 0.012,
        r: 1.5 + Math.random() * 2.5,
      });
    }
  }

  public computeLayout(
    viewW: number,
    viewH: number,
    cols: number,
    rows: number,
  ): GridMetrics {
    const isCompact = viewW <= 760 || viewH <= 440;
    const topSafe = isCompact ? 62 : 84;
    const bottomSafe = isCompact ? 66 : 86;
    const sideSafe = isCompact ? 16 : 32;

    const availW = Math.max(180, viewW - sideSafe * 2);
    const availH = Math.max(160, viewH - topSafe - bottomSafe);

    const cellSize = Math.floor(Math.min(availW / cols, availH / rows, 108));
    const boardW = cellSize * cols;
    const boardH = cellSize * rows;
    const originX = Math.floor((viewW - boardW) / 2);
    const originY = Math.floor(topSafe + (availH - boardH) / 2);

    this.metrics = { originX, originY, cellSize, boardW, boardH };
    return this.metrics;
  }

  public getMetrics(): GridMetrics {
    return this.metrics;
  }

  public screenToGrid(sx: number, sy: number): { gx: number; gy: number; col: number; row: number } {
    const gx = (sx - this.metrics.originX) / this.metrics.cellSize;
    const gy = (sy - this.metrics.originY) / this.metrics.cellSize;
    return {
      gx,
      gy,
      col: Math.floor(gx),
      row: Math.floor(gy),
    };
  }

  public render(
    ctx: CanvasRenderingContext2D,
    viewW: number,
    viewH: number,
    sim: SynapseSimulation,
  ): void {
    const t = sim.simTime;
    const m = this.computeLayout(viewW, viewH, sim.level.cols, sim.level.rows);

    this.drawCosmicBackdrop(ctx, viewW, viewH, t);
    this.drawBoardFrame(ctx, m, sim, t);
    this.drawDreamEchoes(ctx, m, sim, t);
    this.drawGridCells(ctx, m, sim, t);
    this.drawPulses(ctx, m, sim);
    this.drawSensorySparks(ctx, m, sim, t);
    this.drawParticles(ctx, m, sim);
    this.drawFloatingTexts(ctx, m, sim);
  }

  private drawCosmicBackdrop(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    t: number,
  ): void {
    // Deep cosmic indigo/black radial nebula
    const bg = ctx.createRadialGradient(w * 0.5, h * 0.45, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
    bg.addColorStop(0, '#0d193d');
    bg.addColorStop(0.45, '#070e26');
    bg.addColorStop(1, '#030612');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle cosmic nebula blooms
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const g1 = ctx.createRadialGradient(w * 0.22, h * 0.3, 0, w * 0.22, h * 0.3, Math.max(w, h) * 0.38);
    g1.addColorStop(0, 'rgba(56, 189, 248, 0.08)');
    g1.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, w, h);

    const g2 = ctx.createRadialGradient(w * 0.78, h * 0.72, 0, w * 0.78, h * 0.72, Math.max(w, h) * 0.36);
    g2.addColorStop(0, 'rgba(255, 209, 102, 0.06)');
    g2.addColorStop(1, 'rgba(255, 209, 102, 0)');
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();

    // Twinkling starfield
    for (const s of this.stars) {
      const alpha = 0.25 + 0.65 * (0.5 + 0.5 * Math.sin(t * s.twinkleSpeed + s.phase));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = s.tint;
      ctx.beginPath();
      ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Background neural constellation filaments (glia motes)
    const pts: Array<{ x: number; y: number }> = [];
    for (const gm of this.glia) {
      const x = (((gm.x + gm.vx * t) % 1) + 1) % 1;
      const y = (((gm.y + gm.vy * t) % 1) + 1) % 1;
      pts.push({ x: x * w, y: y * h });
    }

    ctx.strokeStyle = 'rgba(92, 225, 255, 0.07)';
    ctx.lineWidth = 1;
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        const d = Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y);
        if (d < 170) {
          ctx.globalAlpha = (1 - d / 170) * 0.22;
          ctx.beginPath();
          ctx.moveTo(pts[i].x, pts[i].y);
          ctx.lineTo(pts[j].x, pts[j].y);
          ctx.stroke();
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  private drawBoardFrame(
    ctx: CanvasRenderingContext2D,
    m: GridMetrics,
    sim: SynapseSimulation,
    t: number,
  ): void {
    const pad = 10;
    ctx.save();
    ctx.fillStyle = 'rgba(7, 13, 34, 0.72)';
    ctx.strokeStyle = 'rgba(92, 225, 255, 0.28)';
    ctx.lineWidth = 1.5;
    this.roundRect(ctx, m.originX - pad, m.originY - pad, m.boardW + pad * 2, m.boardH + pad * 2, 16);
    ctx.fill();
    ctx.stroke();

    // Subtle cell grid + synaptic lattice nodes
    for (let r = 0; r < sim.level.rows; r++) {
      for (let c = 0; c < sim.level.cols; c++) {
        const x = m.originX + c * m.cellSize;
        const y = m.originY + r * m.cellSize;
        const isHover = sim.hoverCell?.col === c && sim.hoverCell?.row === r;

        ctx.fillStyle = isHover ? 'rgba(92, 225, 255, 0.11)' : 'rgba(16, 28, 64, 0.34)';
        ctx.strokeStyle = isHover ? 'rgba(92, 225, 255, 0.5)' : 'rgba(92, 225, 255, 0.11)';
        ctx.lineWidth = isHover ? 1.5 : 1;
        this.roundRect(ctx, x + 3, y + 3, m.cellSize - 6, m.cellSize - 6, 8);
        ctx.fill();
        ctx.stroke();

        // Subtle center synaptic socket dot on empty cells
        if (sim.grid[r][c].kind === 'empty') {
          const pulse = 0.2 + 0.12 * Math.sin(t * 2.2 + c * 0.7 + r * 0.9);
          ctx.fillStyle = `rgba(125, 211, 252, ${pulse})`;
          ctx.beginPath();
          ctx.arc(x + m.cellSize / 2, y + m.cellSize / 2, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();
  }

  private drawDreamEchoes(
    ctx: CanvasRenderingContext2D,
    m: GridMetrics,
    sim: SynapseSimulation,
    t: number,
  ): void {
    for (const echo of sim.dreamEchoes) {
      const cx = m.originX + (echo.col + 0.5) * m.cellSize;
      const cy = m.originY + (echo.row + 0.5) * m.cellSize;
      const ratio = echo.ttl / echo.maxTtl;
      const shimmer = 0.25 + 0.22 * Math.sin(t * 5 + echo.id);
      const mask = rotateMask(SHAPE_BASE_MASK[echo.shape], echo.rotation);

      ctx.save();
      ctx.translate(cx, cy);
      ctx.globalAlpha = Math.min(1, ratio * 1.4) * shimmer;
      ctx.setLineDash([5, 5]);
      ctx.lineDashOffset = -t * 14;
      this.strokeConduitGeometry(ctx, mask, m.cellSize, '#a78bfa', 4, '#c4b5fd', 12);
      ctx.setLineDash([]);

      // Subtle echo halo
      ctx.strokeStyle = 'rgba(167, 139, 250, 0.45)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, m.cellSize * 0.24 + Math.sin(t * 3.2) * 2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawGridCells(
    ctx: CanvasRenderingContext2D,
    m: GridMetrics,
    sim: SynapseSimulation,
    t: number,
  ): void {
    for (let r = 0; r < sim.level.rows; r++) {
      for (let c = 0; c < sim.level.cols; c++) {
        const cell = sim.grid[r][c];
        if (cell.kind === 'empty') continue;

        const cx = m.originX + (c + 0.5) * m.cellSize;
        const cy = m.originY + (r + 0.5) * m.cellSize;

        if (cell.kind === 'barrier') {
          this.drawBarrier(ctx, cx, cy, m.cellSize, t);
        } else if (cell.kind === 'conduit') {
          this.drawConduitCell(ctx, cx, cy, m.cellSize, cell, t);
        } else if (cell.kind === 'relay') {
          this.drawRelayCell(ctx, cx, cy, m.cellSize, cell, t);
        } else if (cell.kind === 'cue') {
          this.drawCueCell(ctx, cx, cy, m.cellSize, cell, t);
        } else if (cell.kind === 'anchor') {
          this.drawAnchorCell(ctx, cx, cy, m.cellSize, cell, t);
        }
      }
    }
  }

  private drawBarrier(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    size: number,
    t: number,
  ): void {
    const r = size * 0.34;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.sin(t * 0.4) * 0.04);
    ctx.fillStyle = 'rgba(15, 20, 44, 0.92)';
    ctx.strokeStyle = 'rgba(100, 116, 168, 0.45)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i + Math.PI / 6;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner cross hatch
    ctx.strokeStyle = 'rgba(148, 163, 210, 0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-r * 0.45, -r * 0.45);
    ctx.lineTo(r * 0.45, r * 0.45);
    ctx.moveTo(r * 0.45, -r * 0.45);
    ctx.lineTo(-r * 0.45, r * 0.45);
    ctx.stroke();
    ctx.restore();
  }

  private drawConduitCell(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    size: number,
    cell: CellState,
    t: number,
  ): void {
    const mask = getCellMask(cell);
    const recentlyPulsed = Math.max(0, 1 - (t - cell.lastPulseTime) / 1.4);

    // Flickering golden/blue expiration telemetry when strength is low
    let strokeColor = '#4cd6ff';
    let glowColor = '#38bdf8';
    let alpha = 0.92;
    let lineW = Math.max(4, size * 0.095);

    if (cell.myelinated) {
      strokeColor = '#ffd166';
      glowColor = '#ffbe3b';
      lineW = Math.max(5, size * 0.115);
    } else if (cell.strength < 0.35) {
      // Urgent flickering golden-amber & cool blue expiration warning!
      const flicker = Math.sin(t * 22 + cell.col * 3 + cell.row * 5);
      strokeColor = flicker > 0 ? '#ffb74d' : '#60a5fa';
      glowColor = flicker > 0 ? '#ff9f43' : '#3b82f6';
      alpha = 0.45 + 0.45 * Math.abs(flicker);
    } else if (cell.strength < 0.62) {
      const wave = 0.5 + 0.5 * Math.sin(t * 8 + cell.col + cell.row);
      strokeColor = wave > 0.65 ? '#fde08d' : '#5ce1ff';
      glowColor = '#38bdf8';
      alpha = 0.72 + 0.2 * wave;
    } else if (recentlyPulsed > 0.1) {
      strokeColor = '#ffe082';
      glowColor = '#ffd166';
    } else if (!cell.powered) {
      strokeColor = '#3a7ca5';
      glowColor = '#1e40af';
      alpha = 0.72;
    }

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(cell.visualAngle);
    ctx.globalAlpha = alpha;

    // Outer luminous axon glow + crisp core filament
    this.strokeConduitGeometry(ctx, mask, size, strokeColor, lineW, glowColor, cell.myelinated ? 18 : 12);
    this.strokeConduitGeometry(ctx, mask, size, '#ffffff', Math.max(1.5, lineW * 0.32), glowColor, 0);

    // Central synaptic node bead (aligned to Bezier midpoint on curved elbows)
    let beadX = 0;
    let beadY = 0;
    const dirs = ALL_DIRS.filter((d) => (mask & d) !== 0);
    if (dirs.length === 2 && mask !== (DIR_N | DIR_S) && mask !== (DIR_E | DIR_W)) {
      const half = size * 0.5;
      for (const d of dirs) {
        if (d === DIR_N) beadY -= half * 0.25;
        else if (d === DIR_E) beadX += half * 0.25;
        else if (d === DIR_S) beadY += half * 0.25;
        else if (d === DIR_W) beadX -= half * 0.25;
      }
    }
    ctx.fillStyle = cell.myelinated ? '#fff3b0' : strokeColor;
    ctx.beginPath();
    ctx.arc(beadX, beadY, Math.max(3.2, size * 0.068), 0, Math.PI * 2);
    ctx.fill();

    // Subtle circular strength meter around node when decaying (< 0.65)
    if (!cell.myelinated && cell.strength < 0.65) {
      ctx.strokeStyle = cell.strength < 0.35 ? '#ff9f43' : 'rgba(92, 225, 255, 0.65)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(beadX, beadY, size * 0.17, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, cell.strength));
      ctx.stroke();
    }

    ctx.restore();
  }

  private drawRelayCell(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    size: number,
    cell: CellState,
    t: number,
  ): void {
    const mask = getCellMask(cell);
    ctx.save();
    ctx.translate(cx, cy);
    this.strokeConduitGeometry(ctx, mask, size, '#5ce1ff', Math.max(4, size * 0.09), '#38bdf8', 12);

    const pulse = 1 + 0.08 * Math.sin(t * 4);
    ctx.fillStyle = '#0c1c42';
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.22 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Rotating diamond core
    ctx.rotate(t * 0.9);
    ctx.fillStyle = '#ffd166';
    const d = size * 0.1;
    ctx.beginPath();
    ctx.moveTo(0, -d);
    ctx.lineTo(d, 0);
    ctx.lineTo(0, d);
    ctx.lineTo(-d, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  private drawCueCell(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    size: number,
    cell: CellState,
    t: number,
  ): void {
    const mask = getCellMask(cell);
    const pulse = 1 + 0.08 * Math.sin(t * 3.8) + cell.cuePulseFlash * 0.18;

    ctx.save();
    ctx.translate(cx, cy);
    this.strokeConduitGeometry(ctx, mask, size, '#ffd166', Math.max(5, size * 0.1), '#ffbe3b', 14);

    // Pulsing outer aura ring
    ctx.strokeStyle = `rgba(255, 209, 102, ${0.35 + 0.3 * Math.sin(t * 3.5)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.37 * pulse, 0, Math.PI * 2);
    ctx.stroke();

    // Starburst emitter body
    ctx.shadowColor = '#ffd166';
    ctx.shadowBlur = 16;
    ctx.fillStyle = '#10244d';
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    const outerR = size * 0.29;
    const innerR = size * 0.17;
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI / 4) * i + t * 0.35;
      const r = i % 2 === 0 ? outerR : innerR;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Bright core
    ctx.fillStyle = '#fff6d6';
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.09, 0, Math.PI * 2);
    ctx.fill();

    // Crisp label
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fde68a';
    ctx.font = `700 ${Math.max(9, Math.floor(size * 0.14))}px "Chakra Petch", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('CUE', 0, size * 0.44);
    ctx.restore();
  }

  private drawAnchorCell(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    size: number,
    cell: CellState,
    t: number,
  ): void {
    const mask = getCellMask(cell);
    const inSpacedWindow = !cell.consolidated && cell.powered && cell.recallCooldown >= 2.2 && cell.recallCooldown <= 10.0;

    ctx.save();
    ctx.translate(cx, cy);
    this.strokeConduitGeometry(
      ctx,
      mask,
      size,
      cell.consolidated ? '#ffd166' : '#5ce1ff',
      Math.max(5, size * 0.1),
      cell.consolidated ? '#ffd166' : '#38bdf8',
      14,
    );

    // Spaced-recall optimal window shimmer ring
    if (inSpacedWindow) {
      const ringAlpha = 0.4 + 0.45 * (0.5 + 0.5 * Math.sin(t * 7));
      ctx.strokeStyle = `rgba(255, 209, 102, ${ringAlpha})`;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Hexagonal Cortex Anchor body
    const r = size * 0.3;
    ctx.shadowColor = cell.consolidated ? '#ffd166' : '#5ce1ff';
    ctx.shadowBlur = cell.consolidated ? 20 : 12;
    ctx.fillStyle = cell.consolidated ? 'rgba(66, 46, 12, 0.92)' : 'rgba(11, 24, 58, 0.94)';
    ctx.strokeStyle = cell.consolidated ? '#ffd166' : '#5ce1ff';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i - Math.PI / 6;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Radial consolidation progress arc
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.21, 0, Math.PI * 2);
    ctx.stroke();

    if (cell.consolidation > 0) {
      ctx.strokeStyle = cell.consolidated ? '#fff3b0' : '#ffd166';
      ctx.lineWidth = 3.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(
        0,
        0,
        size * 0.21,
        -Math.PI / 2,
        -Math.PI / 2 + Math.PI * 2 * Math.min(1, cell.consolidation),
      );
      ctx.stroke();
    }

    // Percentage / Lock text
    ctx.fillStyle = cell.consolidated ? '#fff6d6' : '#e0f2fe';
    ctx.font = `700 ${Math.max(10, Math.floor(size * 0.17))}px "Space Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(cell.consolidated ? '★' : `${Math.round(cell.consolidation * 100)}`, 0, 1);

    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = cell.consolidated ? '#ffd166' : '#93c5fd';
    ctx.font = `700 ${Math.max(9, Math.floor(size * 0.13))}px "Chakra Petch", sans-serif`;
    ctx.fillText(cell.consolidated ? 'LOCKED' : 'CORTEX', 0, size * 0.44);
    ctx.restore();
  }

  private strokeConduitGeometry(
    ctx: CanvasRenderingContext2D,
    mask: number,
    size: number,
    color: string,
    lineWidth: number,
    glowColor: string,
    glowBlur: number,
  ): void {
    const half = size * 0.5;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = glowBlur;

    const dirs = ALL_DIRS.filter((d) => (mask & d) !== 0);
    const portCoord = (d: number): [number, number] => {
      if (d === DIR_N) return [0, -half];
      if (d === DIR_E) return [half, 0];
      if (d === DIR_S) return [0, half];
      return [-half, 0];
    };

    ctx.beginPath();
    // Smooth quadratic Bezier curve for 2-way elbows!
    if (dirs.length === 2 && mask !== (DIR_N | DIR_S) && mask !== (DIR_E | DIR_W)) {
      const [x1, y1] = portCoord(dirs[0]);
      const [x2, y2] = portCoord(dirs[1]);
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo(0, 0, x2, y2);
    } else {
      for (const d of dirs) {
        const [px, py] = portCoord(d);
        ctx.moveTo(0, 0);
        ctx.lineTo(px, py);
      }
    }
    ctx.stroke();
    ctx.restore();
  }

  private drawPulses(
    ctx: CanvasRenderingContext2D,
    m: GridMetrics,
    sim: SynapseSimulation,
  ): void {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const p of sim.pulses) {
      const segA = p.path[p.segmentIndex];
      const segB = p.path[Math.min(p.segmentIndex + 1, p.path.length - 1)];
      const t = Math.min(1, p.segmentT);
      const gx = segA.col + (segB.col - segA.col) * t + 0.5;
      const gy = segA.row + (segB.row - segA.row) * t + 0.5;
      const sx = m.originX + gx * m.cellSize;
      const sy = m.originY + gy * m.cellSize;

      const tailT = Math.max(0, t - 0.35);
      const tx = m.originX + (segA.col + (segB.col - segA.col) * tailT + 0.5) * m.cellSize;
      const ty = m.originY + (segA.row + (segB.row - segA.row) * tailT + 0.5) * m.cellSize;

      const coreColor = p.hue === 'gold' ? '#fff7d6' : '#e0f7ff';
      const glowColor = p.hue === 'gold' ? '#ffd166' : '#5ce1ff';

      // Comet tail
      const grad = ctx.createLinearGradient(tx, ty, sx, sy);
      grad.addColorStop(0, 'rgba(255, 209, 102, 0)');
      grad.addColorStop(1, glowColor);
      ctx.strokeStyle = grad;
      ctx.lineWidth = Math.max(4, m.cellSize * 0.11);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(sx, sy);
      ctx.stroke();

      // Radiant spark head
      const rad = Math.max(7, m.cellSize * 0.16);
      const headGrad = ctx.createRadialGradient(sx, sy, 1, sx, sy, rad);
      headGrad.addColorStop(0, coreColor);
      headGrad.addColorStop(0.45, glowColor);
      headGrad.addColorStop(1, 'rgba(255, 209, 102, 0)');
      ctx.fillStyle = headGrad;
      ctx.beginPath();
      ctx.arc(sx, sy, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawSensorySparks(
    ctx: CanvasRenderingContext2D,
    m: GridMetrics,
    sim: SynapseSimulation,
    t: number,
  ): void {
    ctx.save();
    for (const s of sim.sparks) {
      const sx = m.originX + s.gx * m.cellSize;
      const sy = m.originY + s.gy * m.cellSize;
      const pulse = 1 + 0.18 * Math.sin(t * 6 + s.phase);
      const r = Math.max(10, m.cellSize * 0.18) * pulse;

      // Outer golden halo
      const grad = ctx.createRadialGradient(sx, sy, 1, sx, sy, r * 1.9);
      grad.addColorStop(0, '#fffbeb');
      grad.addColorStop(0.35, 'rgba(255, 209, 102, 0.85)');
      grad.addColorStop(0.7, 'rgba(92, 225, 255, 0.35)');
      grad.addColorStop(1, 'rgba(92, 225, 255, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(sx, sy, r * 1.9, 0, Math.PI * 2);
      ctx.fill();

      // 4-point star sparkle
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI / 4) * i + t * 1.8;
        const rad = i % 2 === 0 ? r * 0.72 : r * 0.24;
        const px = sx + Math.cos(a) * rad;
        const py = sy + Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  private drawParticles(
    ctx: CanvasRenderingContext2D,
    m: GridMetrics,
    sim: SynapseSimulation,
  ): void {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const p of sim.particles) {
      const sx = m.originX + p.x * m.cellSize;
      const sy = m.originY + p.y * m.cellSize;
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(sx, sy, p.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawFloatingTexts(
    ctx: CanvasRenderingContext2D,
    m: GridMetrics,
    sim: SynapseSimulation,
  ): void {
    ctx.save();
    ctx.font = '700 13px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    for (const ft of sim.floatingTexts) {
      const sx = m.originX + ft.x * m.cellSize;
      const sy = m.originY + ft.y * m.cellSize;
      ctx.globalAlpha = Math.min(1, (ft.life / ft.maxLife) * 1.4);
      ctx.fillStyle = 'rgba(4, 8, 22, 0.8)';
      ctx.fillText(ft.text, sx + 1, sy + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, sx, sy);
    }
    ctx.restore();
  }

  private roundRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
  ): void {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
}
