import { ARMOR_COLORS, ARMOR_SHAPES, COLORS, PANEL_META } from './config';
import { ImmuneSimulation } from './simulation';
import { ArmorShape, GesturePoint, ImmuneUnit, PanelId, PanelRect, Pathogen } from './types';

export class BioDashboardRenderer {
  public panelRects: PanelRect[] = [];
  private width = 1280;
  private height = 720;

  public computeLayout(width: number, height: number): PanelRect[] {
    this.width = Math.max(320, width);
    this.height = Math.max(240, height);
    const pad = Math.max(8, Math.min(14, Math.floor(Math.min(width, height) * 0.018)));
    const gap = pad;
    const pw = (this.width - pad * 2 - gap) * 0.5;
    const ph = (this.height - pad * 2 - gap) * 0.5;

    this.panelRects = [
      { id: 'skin', ...PANEL_META.skin, x: pad, y: pad, w: pw, h: ph },
      { id: 'frontline', ...PANEL_META.frontline, x: pad + pw + gap, y: pad, w: pw, h: ph },
      { id: 'lymph', ...PANEL_META.lymph, x: pad, y: pad + ph + gap, w: pw, h: ph },
      { id: 'treg', ...PANEL_META.treg, x: pad + pw + gap, y: pad + ph + gap, w: pw, h: ph },
    ];
    return this.panelRects;
  }

  public hitTestPanel(x: number, y: number): { panel: PanelRect; nx: number; ny: number } | null {
    for (const r of this.panelRects) {
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
        return {
          panel: r,
          nx: (x - r.x) / r.w,
          ny: (y - r.y) / r.h,
        };
      }
    }
    return null;
  }

  public render(
    ctx: CanvasRenderingContext2D,
    sim: ImmuneSimulation,
    strokePoints: GesturePoint[],
    strokeColor: string,
  ): void {
    // Deep midnight-teal organic canvas backdrop
    ctx.fillStyle = COLORS.bgDeep;
    ctx.fillRect(0, 0, this.width, this.height);

    // Subtle inter-panel vascular flow connectors
    this.drawInterPanelConduits(ctx, sim);

    // Draw all 4 synchronized panels
    for (const rect of this.panelRects) {
      this.drawPanel(ctx, rect, sim);
    }

    // Draw live glowing bioluminescent gesture trail on top
    if (strokePoints.length > 1) {
      this.drawGestureTrail(ctx, strokePoints, strokeColor);
    }
  }

  private drawInterPanelConduits(ctx: CanvasRenderingContext2D, sim: ImmuneSimulation): void {
    if (this.panelRects.length < 4) return;
    const [skin, frontline, lymph, treg] = this.panelRects;
    const pulse = 0.45 + 0.35 * Math.sin(sim.time * 3.5);

    ctx.save();
    ctx.lineWidth = 3;
    ctx.strokeStyle = `rgba(34, 227, 246, ${0.22 + pulse * 0.25})`;
    ctx.beginPath();
    // Skin -> Frontline bridge
    ctx.moveTo(skin.x + skin.w, skin.y + skin.h * 0.5);
    ctx.lineTo(frontline.x, frontline.y + frontline.h * 0.5);
    // Lymph -> Frontline vertical/diagonal conduit
    ctx.moveTo(lymph.x + lymph.w * 0.72, lymph.y);
    ctx.lineTo(frontline.x + frontline.w * 0.28, frontline.y + frontline.h);
    // Treg -> Frontline conduit
    ctx.moveTo(treg.x + treg.w * 0.5, treg.y);
    ctx.lineTo(frontline.x + frontline.w * 0.5, frontline.y + frontline.h);
    ctx.stroke();
    ctx.restore();
  }

  private drawPanel(ctx: CanvasRenderingContext2D, rect: PanelRect, sim: ImmuneSimulation): void {
    const status = sim.panels[rect.id];
    const r = 14;

    ctx.save();
    this.roundRectPath(ctx, rect.x, rect.y, rect.w, rect.h, r);
    ctx.clip();

    // Kurzgesagt radial cellular gradient per panel
    const bgGrad = ctx.createRadialGradient(
      rect.x + rect.w * 0.5,
      rect.y + rect.h * 0.55,
      12,
      rect.x + rect.w * 0.5,
      rect.y + rect.h * 0.55,
      Math.max(rect.w, rect.h) * 0.85,
    );
    if (rect.id === 'skin') {
      bgGrad.addColorStop(0, '#0f2b47');
      bgGrad.addColorStop(1, '#071628');
    } else if (rect.id === 'frontline') {
      bgGrad.addColorStop(0, '#162544');
      bgGrad.addColorStop(1, '#091326');
    } else if (rect.id === 'lymph') {
      bgGrad.addColorStop(0, '#1e1c47');
      bgGrad.addColorStop(1, '#0a1228');
    } else {
      bgGrad.addColorStop(0, '#0d2e3d');
      bgGrad.addColorStop(1, '#061522');
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(rect.x, rect.y, rect.w, rect.h);

    // Subtle geometric cellular hex-dot matrix
    this.drawCellularBackdrop(ctx, rect, sim.time);

    // Bioluminescent armor-pierce pulse wash across the entire panel!
    if (status.biolumPulse > 0.01) {
      ctx.save();
      ctx.globalAlpha = status.biolumPulse * 0.38;
      const pulseGrad = ctx.createRadialGradient(
        rect.x + rect.w * 0.5,
        rect.y + rect.h * 0.5,
        8,
        rect.x + rect.w * 0.5,
        rect.y + rect.h * 0.5,
        Math.max(rect.w, rect.h) * 0.72,
      );
      pulseGrad.addColorStop(0, status.biolumColor);
      pulseGrad.addColorStop(1, 'transparent');
      ctx.fillStyle = pulseGrad;
      ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
      ctx.restore();
    }

    // Panel-specific specialized biological graphics
    if (rect.id === 'skin') {
      this.drawSkinPanel(ctx, rect, sim);
    } else if (rect.id === 'frontline') {
      this.drawFrontlinePanel(ctx, rect, sim);
    } else if (rect.id === 'lymph') {
      this.drawLymphPanel(ctx, rect, sim);
    } else if (rect.id === 'treg') {
      this.drawTregPanel(ctx, rect, sim);
    }

    // Render entities belonging to this panel
    for (const p of sim.pathogens) {
      if (p.panel === rect.id) this.drawPathogen(ctx, rect, p, sim.time);
    }
    for (const u of sim.units) {
      if (u.panel === rect.id) this.drawUnit(ctx, rect, u, sim.time);
    }

    // Render particles & floating combat callouts
    this.drawParticles(ctx, rect, sim);
    this.drawFloatingTexts(ctx, rect, sim);

    // Panel Header Strip
    this.drawPanelHeader(ctx, rect, sim);

    // Localized Necrosis Overlay (cracked darkened lockdown + stabilization bar)
    if (status.necrosis) {
      this.drawNecrosisOverlay(ctx, rect, status.stabilizeProgress, sim.time);
    }

    ctx.restore();

    // Outer crisp glowing border
    ctx.save();
    this.roundRectPath(ctx, rect.x, rect.y, rect.w, rect.h, r);
    if (status.necrosis) {
      ctx.strokeStyle = COLORS.necrosis;
      ctx.lineWidth = 2.6;
      ctx.shadowColor = COLORS.necrosis;
      ctx.shadowBlur = 14;
    } else if (status.biolumPulse > 0.05) {
      ctx.strokeStyle = status.biolumColor;
      ctx.lineWidth = 2.6;
      ctx.shadowColor = status.biolumColor;
      ctx.shadowBlur = 18 * status.biolumPulse;
    } else {
      ctx.strokeStyle = 'rgba(72, 219, 251, 0.28)';
      ctx.lineWidth = 1.4;
    }
    ctx.stroke();
    ctx.restore();
  }

  private drawCellularBackdrop(ctx: CanvasRenderingContext2D, rect: PanelRect, time: number): void {
    ctx.save();
    ctx.strokeStyle = COLORS.gridLine;
    ctx.lineWidth = 1;
    const step = Math.max(32, Math.min(48, rect.w * 0.085));
    for (let x = rect.x + step; x < rect.x + rect.w; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, rect.y + 30);
      ctx.lineTo(x, rect.y + rect.h);
      ctx.stroke();
    }
    for (let y = rect.y + 38; y < rect.y + rect.h; y += step) {
      ctx.beginPath();
      ctx.moveTo(rect.x, y);
      ctx.lineTo(rect.x + rect.w, y);
      ctx.stroke();
    }

    // Subtle floating ambient background vesicles
    ctx.fillStyle = 'rgba(110, 224, 255, 0.05)';
    for (let i = 0; i < 6; i++) {
      const bx = rect.x + (((i * 197 + time * 8) % rect.w) + rect.w) % rect.w;
      const by = rect.y + 44 + (((i * 113 + Math.sin(time + i) * 14) % (rect.h - 56)) + (rect.h - 56)) % (rect.h - 56);
      ctx.beginPath();
      ctx.arc(bx, by, 7 + (i % 3) * 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawSkinPanel(ctx: CanvasRenderingContext2D, rect: PanelRect, sim: ImmuneSimulation): void {
    const wallY = rect.y + rect.h * 0.29;
    const cellCount = 12;
    const cellW = (rect.w - 20) / cellCount;
    const cellH = Math.max(16, rect.h * 0.085);

    // Draw Kurzgesagt rounded geometric epithelial barrier bricks
    for (let i = 0; i < cellCount; i++) {
      const cx = rect.x + 10 + i * cellW + cellW * 0.5;
      const nx = (cx - rect.x) / rect.w;
      const breached = sim.breaches.some((b) => Math.abs(b.nx - nx) < 0.065);
      if (breached) continue;

      ctx.save();
      this.roundRectPath(ctx, cx - cellW * 0.45, wallY - cellH * 0.5, cellW * 0.9, cellH, 6);
      ctx.fillStyle = '#184b6b';
      ctx.fill();
      ctx.strokeStyle = '#3ad4eb';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Nucleus dot inside each epithelial cell
      ctx.fillStyle = 'rgba(58, 212, 235, 0.45)';
      ctx.beginPath();
      ctx.arc(cx, wallY, Math.min(4, cellH * 0.2), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Draw open breaches with pulsing coral hazard rings
    for (const b of sim.breaches) {
      const bx = rect.x + b.nx * rect.w;
      const by = rect.y + b.ny * rect.h;
      const pulse = 1 + 0.16 * Math.sin(b.pulsePhase);
      const rad = Math.min(rect.w, rect.h) * 0.075 * pulse;

      ctx.save();
      ctx.fillStyle = 'rgba(255, 94, 120, 0.28)';
      ctx.beginPath();
      ctx.arc(bx, by, rad * 1.45, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = COLORS.coral;
      ctx.lineWidth = 2.4;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(bx, by, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = COLORS.white;
      ctx.font = '700 10px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SEAL', bx, by + 3.5);
      ctx.restore();
    }

    // Draw Complement Protein Cascade Rings (expanding cyan hex rings)
    for (const ring of sim.complementRings) {
      const rx = rect.x + ring.nx * rect.w;
      const ry = rect.y + ring.ny * rect.h;
      const rad = ring.radius * Math.min(rect.w, rect.h);

      ctx.save();
      ctx.globalAlpha = ring.alpha;
      ctx.strokeStyle = COLORS.cyan;
      ctx.lineWidth = 2.6;
      ctx.shadowColor = COLORS.cyan;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(rx, ry, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawFrontlinePanel(ctx: CanvasRenderingContext2D, rect: PanelRect, sim: ImmuneSimulation): void {
    // Organic vascular capillary lane arcs in the tissue bed
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 94, 120, 0.14)';
    ctx.lineWidth = Math.max(10, rect.h * 0.06);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(rect.x + 12, rect.y + rect.h * 0.38);
    ctx.bezierCurveTo(
      rect.x + rect.w * 0.35,
      rect.y + rect.h * 0.25,
      rect.x + rect.w * 0.65,
      rect.y + rect.h * 0.68,
      rect.x + rect.w - 12,
      rect.y + rect.h * 0.56,
    );
    ctx.stroke();

    // Subtle tissue integrity pulse indicator if integrity is low
    if (sim.integrity < 40) {
      ctx.fillStyle = `rgba(255, 46, 85, ${0.08 + 0.06 * Math.sin(sim.time * 6)})`;
      ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
    }
    ctx.restore();
  }

  private drawLymphPanel(ctx: CanvasRenderingContext2D, rect: PanelRect, sim: ImmuneSimulation): void {
    const counts = sim.getArmoredCounts();
    const minDim = Math.min(rect.w, rect.h);

    // Central Antigen Presentation Ring
    const cx = rect.x + rect.w * 0.5;
    const cy = rect.y + rect.h * 0.33;
    ctx.save();
    ctx.strokeStyle = 'rgba(240, 86, 216, 0.32)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(cx, cy, minDim * 0.12, sim.time * 0.7, sim.time * 0.7 + Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    const totalArmored = counts.triangle + counts.circle + counts.diamond;
    ctx.fillStyle = totalArmored > 0 ? COLORS.magenta : COLORS.muted;
    ctx.font = '700 11px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      totalArmored > 0 ? `${totalArmored} MUTATED ARMOR DETECTED` : 'ANTIGEN SCANNER: CLEAR',
      cx,
      cy + 4,
    );
    ctx.restore();

    // Three clickable geometric Antibody Matchmaking Hubs: Triangle, Circle, Diamond
    const hubs: { shape: ArmorShape; x: number; y: number; key: string }[] = [
      { shape: 'triangle', x: 0.24, y: 0.6, key: 'Q' },
      { shape: 'circle', x: 0.5, y: 0.6, key: 'W' },
      { shape: 'diamond', x: 0.76, y: 0.6, key: 'E' },
    ];

    for (const hub of hubs) {
      const hx = rect.x + hub.x * rect.w;
      const hy = rect.y + hub.y * rect.h;
      const rad = Math.max(18, Math.min(44, minDim * 0.155));
      const selected = sim.selectedArmor === hub.shape;
      const activeThreat = counts[hub.shape] > 0;
      const color = ARMOR_COLORS[hub.shape];

      ctx.save();
      // Outer threat pulse if pathogens currently wear this armor!
      if (activeThreat) {
        const pr = rad + 6 + Math.sin(sim.time * 6) * 4;
        ctx.strokeStyle = color;
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(hx, hy, pr, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      // Node plate
      ctx.fillStyle = selected ? 'rgba(30, 52, 92, 0.95)' : 'rgba(10, 22, 44, 0.88)';
      ctx.beginPath();
      ctx.arc(hx, hy, rad, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = selected ? color : 'rgba(143, 180, 212, 0.32)';
      ctx.lineWidth = selected ? 3 : 1.5;
      if (selected) {
        ctx.shadowColor = color;
        ctx.shadowBlur = 14;
      }
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Draw geometric armor glyph inside hub
      this.drawArmorGlyph(ctx, hx, hy - 2, rad * 0.48, hub.shape, color);

      // Threat counter badge & hotkey
      ctx.fillStyle = activeThreat ? color : COLORS.muted;
      ctx.font = '700 11px "Space Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(
        activeThreat ? `×${counts[hub.shape]} FIRE` : `[${hub.key}]`,
        hx,
        hy + rad + 14,
      );
      ctx.restore();
    }
  }

  private drawTregPanel(ctx: CanvasRenderingContext2D, rect: PanelRect, sim: ImmuneSimulation): void {
    // Fever harmonic waveform along bottom of Treg chamber
    ctx.save();
    const feverRatio = sim.fever / 100;
    const waveColor =
      feverRatio > 0.72 ? COLORS.coral : feverRatio > 0.45 ? COLORS.amber : COLORS.lime;
    ctx.strokeStyle = waveColor;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    const baseY = rect.y + rect.h * 0.76;
    const amp = 6 + feverRatio * 20;
    const freq = 0.03 + feverRatio * 0.04;
    for (let x = rect.x + 10; x < rect.x + rect.w - 10; x += 6) {
      const y = baseY + Math.sin(x * freq + sim.time * (3 + feverRatio * 6)) * amp;
      if (x === rect.x + 10) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();

    // Render Inflammatory Cytokine Storm Nodes
    const minDim = Math.min(rect.w, rect.h);
    for (const c of sim.cytokines) {
      const cx = rect.x + c.nx * rect.w;
      const cy = rect.y + c.ny * rect.h;
      const rad = c.radius * minDim;
      const pulse = 1 + 0.14 * Math.sin(c.phase);

      ctx.save();
      const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, rad * 1.8 * pulse);
      grad.addColorStop(0, 'rgba(255, 184, 48, 0.92)');
      grad.addColorStop(0.5, 'rgba(255, 94, 120, 0.55)');
      grad.addColorStop(1, 'rgba(255, 94, 120, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, rad * 1.8 * pulse, 0, Math.PI * 2);
      ctx.fill();

      // Inner spiky storm core
      ctx.fillStyle = '#fff0c2';
      ctx.beginPath();
      ctx.arc(cx, cy, rad * 0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawPathogen(ctx: CanvasRenderingContext2D, rect: PanelRect, p: Pathogen, time: number): void {
    const x = rect.x + p.nx * rect.w;
    const y = rect.y + p.ny * rect.h;
    const rad = Math.max(9, p.radius * Math.min(rect.w, rect.h));

    ctx.save();
    ctx.translate(x, y);

    // Complement C3b tag halo
    if (p.tagged) {
      ctx.strokeStyle = COLORS.cyan;
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.arc(0, 0, rad * 1.48, time * 2, time * 2 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    if (p.kind === 'bacteria') {
      // Kurzgesagt pill-rod bacterium with animated flagella
      const angle = Math.atan2(p.vy, p.vx);
      ctx.rotate(angle);

      // Flagellum tail
      ctx.strokeStyle = 'rgba(255, 134, 152, 0.8)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-rad * 0.9, 0);
      ctx.quadraticCurveTo(
        -rad * 1.5,
        Math.sin(p.wobblePhase * 2) * rad * 0.55,
        -rad * 2.1,
        Math.cos(p.wobblePhase * 2) * rad * 0.35,
      );
      ctx.stroke();

      // Capsule body
      this.roundRectPath(ctx, -rad * 1.05, -rad * 0.62, rad * 2.1, rad * 1.24, rad * 0.62);
      ctx.fillStyle = p.hitFlash > 0.2 ? '#ffffff' : '#ff526f';
      ctx.fill();
      ctx.strokeStyle = '#ff9eb0';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Geometric inner dots
      ctx.fillStyle = '#991834';
      ctx.beginPath();
      ctx.arc(-rad * 0.35, 0, rad * 0.2, 0, Math.PI * 2);
      ctx.arc(rad * 0.35, 0, rad * 0.2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Kurzgesagt geometric spiky virus icosahedron
      const spikes = 8;
      ctx.rotate(p.wobblePhase * 0.3);
      ctx.strokeStyle = '#ff7be5';
      ctx.lineWidth = 2;
      for (let s = 0; s < spikes; s++) {
        const a = (Math.PI * 2 * s) / spikes;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * rad * 0.7, Math.sin(a) * rad * 0.7);
        ctx.lineTo(Math.cos(a) * rad * 1.32, Math.sin(a) * rad * 1.32);
        ctx.stroke();
        ctx.fillStyle = '#ff7be5';
        ctx.beginPath();
        ctx.arc(Math.cos(a) * rad * 1.35, Math.sin(a) * rad * 1.35, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Hexagon capsid core
      ctx.beginPath();
      for (let s = 0; s < 6; s++) {
        const a = (Math.PI * 2 * s) / 6;
        const px = Math.cos(a) * rad * 0.92;
        const py = Math.sin(a) * rad * 0.92;
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = p.hitFlash > 0.2 ? '#ffffff' : '#a93dff';
      ctx.fill();
      ctx.strokeStyle = '#f0a6ff';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }

    ctx.restore();

    // Mutated Geometric Armor Shield (drawn unrotated so shape is crystal clear!)
    if (p.armor) {
      const aColor = ARMOR_COLORS[p.armor];
      ctx.save();
      ctx.shadowColor = aColor;
      ctx.shadowBlur = 12;
      this.drawArmorGlyph(ctx, x, y, rad * 1.55, p.armor, aColor);
      ctx.restore();
    }
  }

  private drawUnit(ctx: CanvasRenderingContext2D, rect: PanelRect, u: ImmuneUnit, time: number): void {
    const x = rect.x + u.nx * rect.w;
    const y = rect.y + u.ny * rect.h;
    const rad = Math.max(10, u.radius * Math.min(rect.w, rect.h));

    ctx.save();
    ctx.translate(x, y);

    if (u.type === 'macrophage') {
      // Kurzgesagt glowing cyan amoeba with undulating pseudopods
      ctx.beginPath();
      const lobes = 10;
      for (let i = 0; i <= 36; i++) {
        const a = (Math.PI * 2 * i) / 36;
        const r = rad * (1 + 0.14 * Math.sin(a * lobes * 0.5 + u.pulsePhase));
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = 'rgba(34, 227, 246, 0.28)';
      ctx.fill();
      ctx.strokeStyle = COLORS.cyan;
      ctx.lineWidth = 2.4;
      ctx.shadowColor = COLORS.cyan;
      ctx.shadowBlur = 10;
      ctx.stroke();

      // Kidney-shaped nucleus
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#0e6d8c';
      ctx.beginPath();
      ctx.arc(0, 0, rad * 0.45, 0, Math.PI * 2);
      ctx.fill();
      // Cute geometric eyes (Kurzgesagt style!)
      ctx.fillStyle = COLORS.white;
      ctx.beginPath();
      ctx.arc(-rad * 0.18, -rad * 0.08, 2.2, 0, Math.PI * 2);
      ctx.arc(rad * 0.18, -rad * 0.08, 2.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (u.type === 'neutrophil') {
      // Amber starburst cell with multi-lobed nucleus
      ctx.fillStyle = 'rgba(255, 184, 48, 0.3)';
      ctx.strokeStyle = COLORS.amber;
      ctx.lineWidth = 2.3;
      ctx.shadowColor = COLORS.amber;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(0, 0, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Multi-lobed neutrophil nucleus
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ffb830';
      for (let k = 0; k < 3; k++) {
        const a = (Math.PI * 2 * k) / 3 + time * 1.4;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * rad * 0.34, Math.sin(a) * rad * 0.34, rad * 0.22, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (u.type === 'antibody') {
      // Glowing Y-shaped Antibody tuned to armor color
      const col = ARMOR_COLORS[u.armorMatch ?? 'triangle'];
      ctx.rotate(time * 2.5);
      ctx.strokeStyle = col;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.shadowColor = col;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(0, rad * 0.9);
      ctx.lineTo(0, 0);
      ctx.lineTo(-rad * 0.72, -rad * 0.72);
      ctx.moveTo(0, 0);
      ctx.lineTo(rad * 0.72, -rad * 0.72);
      ctx.stroke();
    } else if (u.type === 'treg') {
      // Calm emerald-lime hexagonal shield Regulatory T-Cell
      const pulse = 1 + 0.08 * Math.sin(u.pulsePhase);
      ctx.beginPath();
      for (let s = 0; s < 6; s++) {
        const a = (Math.PI * 2 * s) / 6 + time * 0.4;
        const px = Math.cos(a) * rad * pulse;
        const py = Math.sin(a) * rad * pulse;
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = 'rgba(71, 240, 150, 0.28)';
      ctx.fill();
      ctx.strokeStyle = COLORS.lime;
      ctx.lineWidth = 2.4;
      ctx.shadowColor = COLORS.lime;
      ctx.shadowBlur = 12;
      ctx.stroke();

      // Inner calming wave glyph
      ctx.shadowBlur = 0;
      ctx.strokeStyle = COLORS.white;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-rad * 0.45, 0);
      ctx.bezierCurveTo(-rad * 0.2, -rad * 0.4, rad * 0.2, rad * 0.4, rad * 0.45, 0);
      ctx.stroke();
    }

    ctx.restore();
  }

  private drawArmorGlyph(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    r: number,
    shape: ArmorShape,
    color: string,
  ): void {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    if (shape === 'triangle') {
      ctx.moveTo(x, y - r);
      ctx.lineTo(x + r * 0.92, y + r * 0.72);
      ctx.lineTo(x - r * 0.92, y + r * 0.72);
      ctx.closePath();
    } else if (shape === 'circle') {
      ctx.arc(x, y, r * 0.85, 0, Math.PI * 2);
    } else {
      ctx.moveTo(x, y - r);
      ctx.lineTo(x + r * 0.85, y);
      ctx.lineTo(x, y + r);
      ctx.lineTo(x - r * 0.85, y);
      ctx.closePath();
    }
    ctx.stroke();
    ctx.restore();
  }

  private drawParticles(ctx: CanvasRenderingContext2D, rect: PanelRect, sim: ImmuneSimulation): void {
    const minDim = Math.min(rect.w, rect.h);
    for (const pt of sim.particles) {
      if (pt.panel !== rect.id) continue;
      const x = rect.x + pt.nx * rect.w;
      const y = rect.y + pt.ny * rect.h;
      const alpha = Math.max(0, pt.life / pt.maxLife);

      ctx.save();
      ctx.globalAlpha = alpha;
      if (pt.ring) {
        const rad = (1 - alpha) * minDim * 0.22 + 8;
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(x, y, rad, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(x, y, Math.max(2, pt.radius * minDim), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawFloatingTexts(ctx: CanvasRenderingContext2D, rect: PanelRect, sim: ImmuneSimulation): void {
    for (const ft of sim.floatingTexts) {
      if (ft.panel !== rect.id) continue;
      const x = rect.x + ft.nx * rect.w;
      const y = rect.y + ft.ny * rect.h;
      const alpha = Math.min(1, (ft.life / ft.maxLife) * 1.4);

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '700 12px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(4, 12, 24, 0.85)';
      ctx.fillText(ft.text, x + 1, y + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, x, y);
      ctx.restore();
    }
  }

  private drawPanelHeader(ctx: CanvasRenderingContext2D, rect: PanelRect, sim: ImmuneSimulation): void {
    ctx.save();
    ctx.fillStyle = 'rgba(5, 16, 30, 0.82)';
    ctx.fillRect(rect.x, rect.y, rect.w, 30);

    // Accent bar
    ctx.fillStyle = rect.accent;
    ctx.fillRect(rect.x + 10, rect.y + 8, 4, 14);

    ctx.fillStyle = COLORS.white;
    ctx.font = '700 12px "Chakra Petch", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(rect.title, rect.x + 20, rect.y + 19);

    if (rect.w > 340) {
      ctx.fillStyle = COLORS.muted;
      ctx.font = '400 11px "Chakra Petch", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(rect.subtitle, rect.x + rect.w - 12, rect.y + 19);
    }

    // Subtle divider
    ctx.strokeStyle = 'rgba(72, 219, 251, 0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(rect.x, rect.y + 30);
    ctx.lineTo(rect.x + rect.w, rect.y + 30);
    ctx.stroke();

    // Small live entity count badge for skin/frontline
    if (rect.id === 'frontline') {
      const count = sim.pathogens.filter((p) => p.panel === 'frontline').length;
      if (count > 0 && rect.w <= 340) {
        ctx.fillStyle = COLORS.coral;
        ctx.font = '700 11px "Space Mono", monospace';
        ctx.textAlign = 'right';
        ctx.fillText(`${count} HOSTILES`, rect.x + rect.w - 10, rect.y + 19);
      }
    }
    ctx.restore();
  }

  private drawNecrosisOverlay(
    ctx: CanvasRenderingContext2D,
    rect: PanelRect,
    progress: number,
    time: number,
  ): void {
    ctx.save();
    ctx.fillStyle = `rgba(38, 6, 18, ${0.72 + 0.08 * Math.sin(time * 7)})`;
    ctx.fillRect(rect.x, rect.y, rect.w, rect.h);

    // Cracked geometric necrotic veins
    ctx.strokeStyle = 'rgba(255, 46, 85, 0.55)';
    ctx.lineWidth = 2;
    const cx = rect.x + rect.w * 0.5;
    const cy = rect.y + rect.h * 0.52;
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI * 2 * i) / 6 + 0.3;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * rect.w * 0.22, cy + Math.sin(a) * rect.h * 0.2);
      ctx.lineTo(cx + Math.cos(a + 0.22) * rect.w * 0.42, cy + Math.sin(a + 0.22) * rect.h * 0.4);
      ctx.stroke();
    }

    // Center warning plate & stabilization progress bar
    const plateW = Math.min(240, rect.w * 0.8);
    const plateH = 74;
    this.roundRectPath(ctx, cx - plateW * 0.5, cy - plateH * 0.5, plateW, plateH, 12);
    ctx.fillStyle = 'rgba(18, 6, 14, 0.94)';
    ctx.fill();
    ctx.strokeStyle = COLORS.necrosis;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#ff7b96';
    ctx.font = '700 13px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('LOCALIZED NECROSIS', cx, cy - 12);

    ctx.fillStyle = COLORS.white;
    ctx.font = '400 11px "Chakra Petch", sans-serif';
    ctx.fillText('TAP / DRAW TO CLEAR NECROSIS', cx, cy + 4);

    // Progress track
    const barW = plateW - 32;
    const barX = cx - barW * 0.5;
    const barY = cy + 14;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    this.roundRectPath(ctx, barX, barY, barW, 10, 5);
    ctx.fill();

    ctx.fillStyle = COLORS.lime;
    this.roundRectPath(ctx, barX, barY, Math.max(4, barW * progress), 10, 5);
    ctx.fill();
    ctx.restore();
  }

  private drawGestureTrail(
    ctx: CanvasRenderingContext2D,
    points: GesturePoint[],
    color: string,
  ): void {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Outer bioluminescent glow
    ctx.strokeStyle = color;
    ctx.lineWidth = 8;
    ctx.globalAlpha = 0.35;
    ctx.shadowColor = color;
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
      ctx.lineTo(points[i].x, points[i].y);
    }
    ctx.stroke();

    // Inner bright core
    ctx.globalAlpha = 0.96;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }

  private roundRectPath(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
  ): void {
    const rr = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }
}
