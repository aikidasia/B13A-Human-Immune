import { RESOURCE_META } from './config';
import { NodeId, RouteEdge, SimulationState, TropicalNode } from './types';

export interface HitResult {
  type: 'node' | 'logjam' | 'none';
  id?: string;
}

export class MapRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private bgImg: HTMLImageElement | null = null;
  private width = 640;
  private height = 480;
  private dpr = 1;
  private time = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not acquire 2D canvas context');
    this.ctx = ctx;
  }

  public setBackgroundImage(img: HTMLImageElement): void {
    this.bgImg = img;
  }

  public resize(): void {
    const rect = this.canvas.parentElement?.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) return;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.round(rect.width);
    this.height = Math.round(rect.height);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
  }

  private toPx(nx: number, ny: number): { x: number; y: number } {
    const padX = Math.max(44, this.width * 0.08);
    const padY = Math.max(46, this.height * 0.11);
    const usableW = Math.max(100, this.width - padX * 2);
    const usableH = Math.max(100, this.height - padY * 2 - 26); // leave room at bottom for compact legend
    return {
      x: padX + nx * usableW,
      y: padY + ny * usableH,
    };
  }

  public hitTest(clientX: number, clientY: number, state: SimulationState): HitResult {
    const rect = this.canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    // Prioritize clickable logjam barricades first
    for (const route of state.routes) {
      if (!route.logjammed) continue;
      const mid = this.getRouteMidpoint(route, state);
      const dist = Math.hypot(x - mid.x, y - mid.y);
      if (dist <= 30) {
        return { type: 'logjam', id: route.id };
      }
    }

    // Check nodes
    const nodeRadius = Math.max(30, Math.min(44, Math.min(this.width, this.height) * 0.072));
    for (const node of state.nodes) {
      const p = this.toPx(node.nx, node.ny);
      if (Math.hypot(x - p.x, y - p.y) <= nodeRadius + 10) {
        return { type: 'node', id: node.id };
      }
    }

    return { type: 'none' };
  }

  private getRouteMidpoint(route: RouteEdge, state: SimulationState): { x: number; y: number } {
    const from = state.nodes.find((n) => n.id === route.from)!;
    const to = state.nodes.find((n) => n.id === route.to)!;
    const a = this.toPx(from.nx, from.ny);
    const b = this.toPx(to.nx, to.ny);
    return { x: (a.x + b.x) * 0.5, y: (a.y + b.y) * 0.5 };
  }

  public render(state: SimulationState, dt: number): void {
    this.time += dt;
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    this.drawBackdrop(ctx);
    this.drawRoutes(ctx, state);
    this.drawSupplyPackets(ctx, state);
    this.drawNodes(ctx, state);
    this.drawFloatingTexts(ctx, state);
    this.drawCycleLegend(ctx, state);

    ctx.restore();
  }

  private drawBackdrop(ctx: CanvasRenderingContext2D): void {
    ctx.fillStyle = '#07171b';
    ctx.fillRect(0, 0, this.width, this.height);

    if (this.bgImg && this.bgImg.complete && this.bgImg.naturalWidth > 0) {
      const iw = this.bgImg.naturalWidth;
      const ih = this.bgImg.naturalHeight;
      const scale = Math.max(this.width / iw, this.height / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      const dx = (this.width - dw) * 0.5;
      const dy = (this.height - dh) * 0.5;
      ctx.save();
      ctx.globalAlpha = 0.72;
      ctx.drawImage(this.bgImg, dx, dy, dw, dh);
      ctx.restore();
    }

    // Subtle dark tactical vignette so bright dual cycle rings pop cleanly
    const grad = ctx.createRadialGradient(
      this.width * 0.5,
      this.height * 0.48,
      Math.min(this.width, this.height) * 0.18,
      this.width * 0.5,
      this.height * 0.5,
      Math.max(this.width, this.height) * 0.75
    );
    grad.addColorStop(0, 'rgba(6, 22, 26, 0.18)');
    grad.addColorStop(1, 'rgba(4, 14, 18, 0.68)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);

    // Subtle scientific lat/lon grid lines
    ctx.save();
    ctx.strokeStyle = 'rgba(45, 212, 191, 0.06)';
    ctx.lineWidth = 1;
    const step = 64;
    for (let x = step; x < this.width; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, this.height);
      ctx.stroke();
    }
    for (let y = step; y < this.height; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(this.width, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawRoutes(ctx: CanvasRenderingContext2D, state: SimulationState): void {
    for (const route of state.routes) {
      const aNode = state.nodes.find((n) => n.id === route.from)!;
      const bNode = state.nodes.find((n) => n.id === route.to)!;
      const a = this.toPx(aNode.nx, aNode.ny);
      const b = this.toPx(bNode.nx, bNode.ny);

      ctx.save();
      if (route.logjammed) {
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.85)';
        ctx.lineWidth = 3.5;
        ctx.setLineDash([8, 6]);
        ctx.lineDashOffset = -this.time * 18;
      } else {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.34)';
        ctx.lineWidth = 2.4;
        ctx.setLineDash([6, 8]);
        ctx.lineDashOffset = -this.time * 24;
      }
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      ctx.restore();

      // Draw clickable Logjam Barricade badge at route midpoint
      if (route.logjammed) {
        const mx = (a.x + b.x) * 0.5;
        const my = (a.y + b.y) * 0.5;
        const pulse = 1 + Math.sin(this.time * 7) * 0.08;

        ctx.save();
        ctx.translate(mx, my);
        ctx.scale(pulse, pulse);

        // Outer glow ring
        ctx.beginPath();
        ctx.arc(0, 0, 22, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(245, 158, 11, 0.22)';
        ctx.fill();

        // Pill backing
        ctx.fillStyle = '#331c05';
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2;
        this.roundRect(ctx, -34, -14, 68, 28, 14);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#fef3c7';
        ctx.font = '700 10px "Chakra Petch", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('LOGJAM', 0, -4);

        ctx.fillStyle = '#fbbf24';
        ctx.font = '700 9px "Space Mono", monospace';
        ctx.fillText('TAP CLEAR', 0, 6);
        ctx.restore();
      }
    }
  }

  private drawSupplyPackets(ctx: CanvasRenderingContext2D, state: SimulationState): void {
    for (const pkt of state.packets) {
      const aNode = state.nodes.find((n) => n.id === pkt.from)!;
      const bNode = state.nodes.find((n) => n.id === pkt.to)!;
      const a = this.toPx(aNode.nx, aNode.ny);
      const b = this.toPx(bNode.nx, bNode.ny);
      const x = a.x + (b.x - a.x) * pkt.progress;
      const y = a.y + (b.y - a.y) * pkt.progress;
      const color = pkt.corrupted ? '#fb5656' : RESOURCE_META[pkt.resource].color;

      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, 7, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = 12;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.restore();
    }
  }

  private drawNodes(ctx: CanvasRenderingContext2D, state: SimulationState): void {
    const baseR = Math.max(20, Math.min(36, Math.min(this.width, this.height) * 0.062));

    for (const node of state.nodes) {
      const p = this.toPx(node.nx, node.ny);
      const isSelected = state.selectedNodeId === node.id;

      ctx.save();
      ctx.translate(p.x, p.y);

      // Fever spike shockwave
      if (node.feverPulse > 0) {
        const waveR = baseR + (1 - node.feverPulse) * 44;
        ctx.beginPath();
        ctx.arc(0, 0, waveR, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(251, 86, 86, ${node.feverPulse * 0.85})`;
        ctx.lineWidth = 4 * node.feverPulse;
        ctx.stroke();
      }

      // Shield / intervention pulse
      if (node.shieldPulse > 0) {
        const waveR = baseR + (1 - node.shieldPulse) * 32;
        ctx.beginPath();
        ctx.arc(0, 0, waveR, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(45, 212, 191, ${node.shieldPulse * 0.8})`;
        ctx.lineWidth = 3 * node.shieldPulse;
        ctx.stroke();
      }

      // Selection reticle
      if (isSelected) {
        ctx.beginPath();
        ctx.arc(0, 0, baseR + 15, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.88)';
        ctx.lineWidth = 2;
        ctx.setLineDash([7, 5]);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // OUTER RING: Anopheles Mosquito Vector Cycle (Breeding -> Transmission)
      const outerR = baseR + 8;
      ctx.beginPath();
      ctx.arc(0, 0, outerR, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(15, 42, 49, 0.9)';
      ctx.lineWidth = 5;
      ctx.stroke();

      const vectorArcColor = node.stabilized
        ? '#2dd4bf'
        : node.vectorPhase >= 0.55
          ? '#f59e0b'
          : '#84cc16';
      ctx.beginPath();
      ctx.arc(0, 0, outerR, -Math.PI * 0.5, -Math.PI * 0.5 + node.vectorPhase * Math.PI * 2);
      ctx.strokeStyle = vectorArcColor;
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      ctx.stroke();

      // Orbiting mosquito vector dots scaled by vectorLoad
      if (!node.stabilized && node.vectorLoad > 15) {
        const dotCount = Math.min(5, Math.ceil(node.vectorLoad / 22));
        for (let i = 0; i < dotCount; i++) {
          const ang = this.time * (1.2 + i * 0.25) + (i * Math.PI * 2) / dotCount;
          const ox = Math.cos(ang) * (outerR + 5);
          const oy = Math.sin(ang) * (outerR + 5);
          ctx.beginPath();
          ctx.arc(ox, oy, 2.3, 0, Math.PI * 2);
          ctx.fillStyle = '#fde047';
          ctx.fill();
        }
      }

      // INNER RING: Human Host Cycle (Liver Stage -> RBC Replication -> Fever Spike)
      const innerR = baseR;
      ctx.beginPath();
      ctx.arc(0, 0, innerR, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(20, 32, 38, 0.92)';
      ctx.lineWidth = 6;
      ctx.stroke();

      // Danger Fever-Spike zone arc highlight (85%-100% of ring)
      if (!node.stabilized) {
        ctx.beginPath();
        ctx.arc(
          0,
          0,
          innerR,
          -Math.PI * 0.5 + 0.85 * Math.PI * 2,
          -Math.PI * 0.5 + Math.PI * 2
        );
        ctx.strokeStyle = 'rgba(251, 86, 86, 0.32)';
        ctx.lineWidth = 6;
        ctx.stroke();
      }

      const humanColor = node.stabilized
        ? '#2dd4bf'
        : node.humanPhase >= 0.82
          ? '#ff3b3b'
          : node.humanPhase >= 0.55
            ? '#fb7185'
            : '#38bdf8';
      ctx.beginPath();
      ctx.arc(0, 0, innerR, -Math.PI * 0.5, -Math.PI * 0.5 + node.humanPhase * Math.PI * 2);
      ctx.strokeStyle = humanColor;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.stroke();

      // Core Node Disc
      ctx.beginPath();
      ctx.arc(0, 0, baseR - 5, 0, Math.PI * 2);
      const discColor = node.stabilized
        ? '#0d3b38'
        : node.infection >= 70
          ? '#4a141c'
          : node.infection >= 40
            ? '#2d2318'
            : '#102932';
      ctx.fillStyle = discColor;
      ctx.fill();
      ctx.strokeStyle = node.stabilized ? '#2dd4bf' : 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Core Value Text
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (node.stabilized) {
        ctx.fillStyle = '#5eead4';
        ctx.font = '700 13px "Space Mono", monospace';
        ctx.fillText('CLEAR', 0, 0);
      } else {
        ctx.fillStyle = node.infection >= 65 ? '#fca5a5' : '#f1f5f9';
        ctx.font = '700 14px "Space Mono", monospace';
        ctx.fillText(`${Math.round(node.infection)}%`, 0, -3);

        ctx.fillStyle = '#94a3b8';
        ctx.font = '700 9px "Chakra Petch", sans-serif';
        const phaseLabel =
          node.humanPhase >= 0.82 ? 'FEVER!' : node.humanPhase >= 0.55 ? 'RBC' : 'LIVER';
        ctx.fillText(phaseLabel, 0, 10);
      }

      // Active protection pills above node
      const activeBadges: Array<{ label: string; color: string }> = [];
      if (node.antimalarialTimer > 0) activeBadges.push({ label: 'MED', color: '#38bdf8' });
      if (node.bednetTimer > 0) activeBadges.push({ label: 'NET', color: '#2dd4bf' });
      if (node.vectorControlTimer > 0) activeBadges.push({ label: 'SPR', color: '#a3e635' });

      if (activeBadges.length > 0) {
        const pillW = 28;
        const gap = 3;
        const totalW = activeBadges.length * pillW + (activeBadges.length - 1) * gap;
        activeBadges.forEach((b, idx) => {
          const bx = -totalW * 0.5 + idx * (pillW + gap);
          const by = -(outerR + 17);
          ctx.fillStyle = '#07181d';
          ctx.strokeStyle = b.color;
          ctx.lineWidth = 1.3;
          this.roundRect(ctx, bx, by, pillW, 13, 4);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = b.color;
          ctx.font = '700 8px "Space Mono", monospace';
          ctx.fillText(b.label, bx + pillW * 0.5, by + 6.8);
        });
      }

      // Vulnerable Clinic badge on top-right
      if (node.vulnerable) {
        const vx = outerR * 0.78;
        const vy = -outerR * 0.78;
        ctx.beginPath();
        ctx.arc(vx, vy, 9, 0, Math.PI * 2);
        ctx.fillStyle = '#451a03';
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1.5;
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fde68a';
        ctx.font = '700 10px "Chakra Petch", sans-serif';
        ctx.fillText('+', vx, vy + 0.5);
      }

      // Name plate below node
      const labelY = outerR + 18;
      ctx.font = '700 12px "Chakra Petch", sans-serif';
      const labelW = Math.max(76, ctx.measureText(node.name).width + 14);
      ctx.fillStyle = isSelected ? 'rgba(14, 58, 72, 0.94)' : 'rgba(7, 22, 27, 0.88)';
      ctx.strokeStyle = isSelected ? '#38bdf8' : 'rgba(45, 212, 191, 0.32)';
      ctx.lineWidth = 1.2;
      this.roundRect(ctx, -labelW * 0.5, labelY - 9, labelW, 19, 5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#eef8f8';
      ctx.fillText(node.name, 0, labelY + 0.5);

      ctx.restore();
    }
  }

  private drawFloatingTexts(ctx: CanvasRenderingContext2D, state: SimulationState): void {
    for (const ft of state.floatingTexts) {
      const p = this.toPx(ft.nx, ft.ny);
      const alpha = Math.max(0, 1 - ft.age / ft.duration);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '700 12px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(4, 14, 18, 0.88)';
      const w = ctx.measureText(ft.text).width + 12;
      this.roundRect(ctx, p.x - w * 0.5, p.y - 9, w, 18, 5);
      ctx.fill();
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, p.x, p.y);
      ctx.restore();
    }
  }

  private drawCycleLegend(ctx: CanvasRenderingContext2D, state: SimulationState): void {
    const sel = state.nodes.find((n) => n.id === state.selectedNodeId) || state.nodes[0];
    const barH = 30;
    const y = this.height - barH - 8;
    const x = 10;
    const w = Math.min(this.width - 20, 560);

    ctx.save();
    ctx.fillStyle = 'rgba(7, 22, 27, 0.88)';
    ctx.strokeStyle = 'rgba(45, 212, 191, 0.28)';
    ctx.lineWidth = 1;
    this.roundRect(ctx, x, y, w, barH, 7);
    ctx.fill();
    ctx.stroke();

    ctx.font = '700 11px "Chakra Petch", sans-serif';
    ctx.textBaseline = 'middle';
    const cy = y + barH * 0.5;

    // Inner ring key
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.arc(x + 14, cy, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#dbeff0';
    ctx.textAlign = 'left';
    const humanStage =
      sel.humanPhase >= 0.82 ? 'Fever Spike' : sel.humanPhase >= 0.55 ? 'RBC Bursting' : 'Liver Stage';
    ctx.fillText(`Inner: Human (${humanStage})`, x + 23, cy);

    // Outer ring key
    const midX = x + Math.min(200, w * 0.41);
    ctx.fillStyle = '#a3e635';
    ctx.beginPath();
    ctx.arc(midX, cy, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#dbeff0';
    const vecStage = sel.vectorPhase >= 0.55 ? 'Biting' : 'Breeding';
    ctx.fillText(`Outer: Vector (${vecStage} ${Math.round(sel.vectorLoad)}%)`, midX + 9, cy);

    // Vulnerable badge key if space permits
    if (w > 410) {
      const rightX = x + w - 122;
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(rightX, cy, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef3c7';
      ctx.fillText('Vulnerable Clinic', rightX + 9, cy);
    }

    ctx.restore();
  }

  private roundRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
  ): void {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
}
