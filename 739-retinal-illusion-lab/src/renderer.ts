import { getActiveCase } from './simulation';
import { CaseConfig, SimulationState, TargetSceneId } from './types';

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

const FONT_DISPLAY = '"Chakra Petch", system-ui, sans-serif';
const FONT_MONO = '"Space Mono", ui-monospace, monospace';

export class LabRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private width = 1280;
  private height = 520;
  private dpr = 1;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not acquire 2D canvas context');
    }
    this.ctx = ctx;
  }

  public resize(cssWidth: number, cssHeight: number): void {
    this.width = Math.max(320, Math.floor(cssWidth));
    this.height = Math.max(180, Math.floor(cssHeight));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
  }

  public render(state: SimulationState): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    const w = this.width;
    const h = this.height;
    const compact = h < 300 || w < 720;
    const pad = compact ? 8 : 14;

    // 1. Dark oscilloscope laboratory backdrop
    this.drawLabBackdrop(ctx, w, h, state);

    // Compute main 2-column layout: Left = Ray Bench + Cone Mosaic, Right = Dual Viewfinder
    const leftW = Math.round((w - pad * 3) * 0.44);
    const rightW = w - pad * 3 - leftW;
    const mosaicH = compact ? Math.round(h * 0.34) : Math.min(156, Math.round(h * 0.32));
    const benchH = h - pad * 3 - mosaicH;

    const benchRect: Rect = { x: pad, y: pad, w: leftW, h: benchH };
    const mosaicRect: Rect = { x: pad, y: pad * 2 + benchH, w: leftW, h: mosaicH };
    const viewRect: Rect = { x: pad * 2 + leftW, y: pad, w: rightW, h: h - pad * 2 };

    // 2. Optical Ray-Tracing Cross-Section
    this.drawOpticalBench(ctx, benchRect, state, compact);

    // 3. Glowing RGB Cone & Rod Mosaic + Optic Nerve Oscilloscope
    this.drawConeMosaicPanel(ctx, mosaicRect, state, compact);

    // 4. Dual Live Optical Viewfinder (Raw Retinal vs Visual Cortex Predictive Fill)
    this.drawDualViewfinder(ctx, viewRect, state, compact);

    // 5. Stabilize Pulse Ring & Flash Warning Banner
    if (state.hazards.stabilizePulse > 0.01) {
      ctx.save();
      ctx.strokeStyle = `rgba(56, 242, 255, ${state.hazards.stabilizePulse * 0.5})`;
      ctx.lineWidth = 3;
      ctx.strokeRect(3, 3, w - 6, h - 6);
      ctx.restore();
    }

    if (state.screen === 'playing' && state.hazards.flashWarning > 0) {
      this.drawFlashWarningOverlay(ctx, w, h, state);
    }

    ctx.restore();
  }

  private drawLabBackdrop(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    state: SimulationState
  ): void {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#050b14');
    grad.addColorStop(1, '#081220');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle oscilloscope grid
    const step = 28;
    ctx.strokeStyle = 'rgba(42, 168, 210, 0.065)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = step; x < w; x += step) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, h);
    }
    for (let y = step; y < h; y += step) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(w, y + 0.5);
    }
    ctx.stroke();

    // Subtle scanline glow sweep
    const scanY = ((state.time * 38) % (h + 80)) - 40;
    const scanGrad = ctx.createLinearGradient(0, scanY - 24, 0, scanY + 24);
    scanGrad.addColorStop(0, 'rgba(34, 211, 238, 0)');
    scanGrad.addColorStop(0.5, 'rgba(34, 211, 238, 0.03)');
    scanGrad.addColorStop(1, 'rgba(34, 211, 238, 0)');
    ctx.fillStyle = scanGrad;
    ctx.fillRect(0, scanY - 24, w, 48);
  }

  private drawPanelFrame(
    ctx: CanvasRenderingContext2D,
    rect: Rect,
    title: string,
    badge: string,
    badgeColor: string,
    compact: boolean
  ): number {
    const headerH = compact ? 20 : 26;
    ctx.save();
    ctx.fillStyle = 'rgba(9, 18, 32, 0.86)';
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
    ctx.lineWidth = 1;
    this.roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 8);
    ctx.fill();
    ctx.stroke();

    // Header bar
    ctx.fillStyle = 'rgba(14, 30, 52, 0.72)';
    ctx.beginPath();
    ctx.roundRect(rect.x, rect.y, rect.w, headerH, [8, 8, 0, 0]);
    ctx.fill();

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.18)';
    ctx.beginPath();
    ctx.moveTo(rect.x, rect.y + headerH + 0.5);
    ctx.lineTo(rect.x + rect.w, rect.y + headerH + 0.5);
    ctx.stroke();

    // Title
    ctx.fillStyle = '#bae6fd';
    ctx.font = `700 ${compact ? 10 : 11.5}px ${FONT_DISPLAY}`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(title, rect.x + 10, rect.y + headerH / 2 + 0.5);

    // Right badge
    if (badge) {
      ctx.fillStyle = badgeColor;
      ctx.font = `400 ${compact ? 9.5 : 10.5}px ${FONT_MONO}`;
      ctx.textAlign = 'right';
      ctx.fillText(badge, rect.x + rect.w - 10, rect.y + headerH / 2 + 0.5);
    }

    ctx.restore();
    return headerH;
  }

  private drawOpticalBench(
    ctx: CanvasRenderingContext2D,
    rect: Rect,
    state: SimulationState,
    compact: boolean
  ): void {
    const cfg = getActiveCase(state);
    const m = state.metrics;
    const h = state.hazards;

    let focusBadge = 'FOVEAL LOCK';
    let badgeColor = '#34d399';
    if (m.focalError < -0.1) {
      focusBadge = 'MYOPIC · FRONT';
      badgeColor = '#fbbf24';
    } else if (m.focalError > 0.1) {
      focusBadge = 'HYPEROPIC · BEHIND';
      badgeColor = '#f472b6';
    }

    const headerH = this.drawPanelFrame(
      ctx,
      rect,
      'OPTICAL RAY-TRACING BENCH',
      focusBadge,
      badgeColor,
      compact
    );

    const inner: Rect = {
      x: rect.x + 8,
      y: rect.y + headerH + 6,
      w: rect.w - 16,
      h: rect.h - headerH - 12,
    };

    ctx.save();
    ctx.beginPath();
    ctx.rect(inner.x, inner.y, inner.w, inner.h);
    ctx.clip();

    const cy = inner.y + inner.h * 0.52;
    const eyeRx = Math.min(inner.w * 0.34, inner.h * 0.45) * (1 + cfg.eyeAnatomyOffset * 0.28);
    const eyeRy = Math.min(inner.w * 0.27, inner.h * 0.43);
    const eyeCx = inner.x + inner.w * 0.58;
    const lensX = eyeCx - eyeRx * 0.72;
    const retinaX = eyeCx + eyeRx * 0.96;

    // Optical axis dashed line
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(inner.x + 4, cy);
    ctx.lineTo(inner.x + inner.w - 4, cy);
    ctx.stroke();
    ctx.setLineDash([]);

    // Eyeball sclera contour
    ctx.save();
    ctx.fillStyle = 'rgba(15, 32, 56, 0.55)';
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.42)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(eyeCx, cy, eyeRx, eyeRy, 0, -Math.PI * 0.74, Math.PI * 0.74);
    ctx.stroke();
    ctx.fill();

    // Cornea bulge at front
    ctx.beginPath();
    ctx.strokeStyle = 'rgba(56, 242, 255, 0.75)';
    ctx.lineWidth = 2.2;
    const corneaStartX = eyeCx - eyeRx * 0.68;
    const corneaSpanY = eyeRy * 0.68;
    ctx.moveTo(corneaStartX, cy - corneaSpanY);
    ctx.quadraticCurveTo(corneaStartX - eyeRx * 0.34, cy, corneaStartX, cy + corneaSpanY);
    ctx.stroke();

    // Retina photosensitive inner arc (glowing amber/cyan)
    const blindAngle = 0.28; // Optic disc slightly below optical axis
    ctx.strokeStyle = m.focusScore > 0.85 ? '#34d399' : '#38bdf8';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.ellipse(eyeCx, cy, eyeRx - 4, eyeRy - 4, 0, -Math.PI * 0.46, blindAngle - 0.11);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(eyeCx, cy, eyeRx - 4, eyeRy - 4, 0, blindAngle + 0.11, Math.PI * 0.46);
    ctx.stroke();

    // Optic Disc (Blind Spot) gap & optic nerve exit
    const discX = eyeCx + Math.cos(blindAngle) * (eyeRx - 2);
    const discY = cy + Math.sin(blindAngle) * (eyeRy - 2);
    ctx.strokeStyle = 'rgba(244, 114, 182, 0.72)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(discX, discY - 5);
    ctx.lineTo(discX + 20, discY + 3);
    ctx.moveTo(discX, discY + 5);
    ctx.lineTo(discX + 20, discY + 13);
    ctx.stroke();

    // Fovea target marker on axis
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(retinaX - 5, cy - 8);
    ctx.lineTo(retinaX + 4, cy - 8);
    ctx.moveTo(retinaX - 5, cy + 8);
    ctx.lineTo(retinaX + 4, cy + 8);
    ctx.stroke();
    ctx.restore();

    // Iris Aperture blades
    const maxApertureHalf = eyeRy * 0.56;
    const minApertureHalf = eyeRy * 0.14;
    const apertureHalf = minApertureHalf + state.controls.aperture * (maxApertureHalf - minApertureHalf);
    const irisX = lensX - 11;

    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(irisX, cy - eyeRy * 0.66);
    ctx.lineTo(irisX, cy - apertureHalf);
    ctx.moveTo(irisX, cy + eyeRy * 0.66);
    ctx.lineTo(irisX, cy + apertureHalf);
    ctx.stroke();
    ctx.lineCap = 'butt';

    // Deformable Crystalline Lens
    const effectiveCurv = Math.max(0, Math.min(1, state.controls.curvature + h.driftOffset));
    const lensHalfH = eyeRy * 0.54;
    const lensBulge = 6 + effectiveCurv * 18;
    const lensGrad = ctx.createLinearGradient(lensX - lensBulge, cy, lensX + lensBulge, cy);
    lensGrad.addColorStop(0, 'rgba(56, 242, 255, 0.16)');
    lensGrad.addColorStop(0.5, 'rgba(125, 211, 252, 0.42)');
    lensGrad.addColorStop(1, 'rgba(56, 242, 255, 0.16)');

    ctx.fillStyle = lensGrad;
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(lensX, cy - lensHalfH);
    ctx.quadraticCurveTo(lensX + lensBulge, cy, lensX, cy + lensHalfH);
    ctx.quadraticCurveTo(lensX - lensBulge, cy, lensX, cy - lensHalfH);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Ray Tracing!
    // focalX moves from well in front of retina (myopic) through retinaX to behind retina (hyperopic)
    const focalSpan = eyeRx * 0.72;
    const focalX = retinaX + m.focalError * focalSpan;

    const rayCount = 7;
    const rayColors = [
      'rgba(244, 114, 182, 0.85)',
      'rgba(251, 191, 36, 0.85)',
      'rgba(56, 242, 255, 0.92)',
      'rgba(186, 248, 255, 0.95)',
      'rgba(56, 242, 255, 0.92)',
      'rgba(251, 191, 36, 0.85)',
      'rgba(244, 114, 182, 0.85)',
    ];

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < rayCount; i++) {
      const norm = (i / (rayCount - 1)) * 2 - 1; // -1 .. +1
      const rayY = cy + norm * apertureHalf * 0.92;
      const color = rayColors[i];

      // Incoming parallel ray
      ctx.strokeStyle = color;
      ctx.lineWidth = i === 3 ? 1.8 : 1.3;
      ctx.beginPath();
      ctx.moveTo(inner.x + 2, rayY);
      ctx.lineTo(lensX, rayY);

      // Refracted ray passing from (lensX, rayY) through (focalX, cy) extended to retinaX
      const dx = focalX - lensX;
      const dy = cy - rayY;
      const tRetina = (retinaX - lensX) / Math.max(12, dx);
      const hitY = rayY + dy * tRetina;
      ctx.lineTo(retinaX - 3, hitY);
      ctx.stroke();

      // If focal point is behind retina (hyperopic), draw faint dashed virtual convergence
      if (focalX > retinaX + 4) {
        ctx.save();
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = 'rgba(244, 114, 182, 0.45)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(retinaX - 2, hitY);
        ctx.lineTo(Math.min(inner.x + inner.w - 4, focalX), cy);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Glowing focal point reticle
    const clampedFocalX = Math.max(lensX + 14, Math.min(inner.x + inner.w - 8, focalX));
    const focalColor = m.focusScore > 0.85 ? '#34d399' : m.focalError < 0 ? '#fbbf24' : '#f472b6';
    ctx.fillStyle = focalColor;
    ctx.beginPath();
    ctx.arc(clampedFocalX, cy, m.focusScore > 0.85 ? 4.5 : 3.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = focalColor;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(clampedFocalX, cy, 8 + Math.sin(state.time * 6) * 1.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Compact anatomical labels
    if (!compact) {
      ctx.fillStyle = 'rgba(186, 230, 253, 0.72)';
      ctx.font = `400 9.5px ${FONT_MONO}`;
      ctx.textAlign = 'center';
      ctx.fillText('IRIS', irisX, inner.y + 11);
      ctx.fillText('LENS', lensX + 4, inner.y + inner.h - 6);
      ctx.fillText('FOVEA', retinaX - 6, inner.y + 11);
      ctx.fillStyle = 'rgba(244, 114, 182, 0.82)';
      ctx.fillText('BLIND SPOT', Math.min(inner.x + inner.w - 34, discX + 6), inner.y + inner.h - 6);
    }

    // Blurry drift indicator pill
    if (Math.abs(h.driftOffset) > 0.045 && state.screen === 'playing') {
      ctx.fillStyle = 'rgba(251, 191, 36, 0.16)';
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.65)';
      ctx.lineWidth = 1;
      const pillW = compact ? 84 : 108;
      this.roundRect(ctx, inner.x + 4, inner.y + inner.h - 22, pillW, 18, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fde68a';
      ctx.font = `700 ${compact ? 8.5 : 9.5}px ${FONT_MONO}`;
      ctx.textAlign = 'left';
      ctx.fillText('DRIFT ACTIVE', inner.x + 10, inner.y + inner.h - 10);
    }

    ctx.restore();
  }

  private drawConeMosaicPanel(
    ctx: CanvasRenderingContext2D,
    rect: Rect,
    state: SimulationState,
    compact: boolean
  ): void {
    const h = state.hazards;
    const m = state.metrics;
    const strainPct = Math.round(h.strain * 100);
    const badge =
      h.flickerIntensity > 0.15
        ? `CONE FLICKER · ${strainPct}%`
        : m.rodBoost > 0.35
        ? `SCOTOPIC RODS +${Math.round(m.rodBoost * 100)}%`
        : `STRAIN ${strainPct}%`;
    const badgeColor =
      h.flickerIntensity > 0.15 ? '#fb7185' : m.rodBoost > 0.35 ? '#38bdf8' : '#94a3b8';

    const headerH = this.drawPanelFrame(
      ctx,
      rect,
      'RGB CONE MOSAIC & SIGNAL',
      badge,
      badgeColor,
      compact
    );

    const inner: Rect = {
      x: rect.x + 8,
      y: rect.y + headerH + 6,
      w: rect.w - 16,
      h: rect.h - headerH - 12,
    };

    // Left 54% = Hexagonal RGB Cone & Rod Mosaic; Right 46% = Optic Nerve Oscilloscope
    const mosaicW = Math.round(inner.w * 0.54);
    const scopeX = inner.x + mosaicW + 8;
    const scopeW = inner.w - mosaicW - 8;

    // Draw hexagonal photoreceptor mosaic
    const cx = inner.x + mosaicW * 0.5;
    const cy = inner.y + inner.h * 0.5;
    const hexR = compact ? 6.5 : Math.min(9.2, inner.h * 0.115);
    const dx = hexR * 1.85;
    const dy = hexR * 1.62;
    const cols = compact ? 5 : 6;
    const rows = compact ? 3 : 4;

    ctx.save();
    for (let r = -Math.floor(rows / 2); r <= Math.floor(rows / 2); r++) {
      for (let c = -Math.floor(cols / 2); c <= Math.floor(cols / 2); c++) {
        const px = cx + c * dx + (r % 2 !== 0 ? dx * 0.5 : 0);
        const py = cy + r * dy;
        if (
          px < inner.x + hexR ||
          px > inner.x + mosaicW - hexR ||
          py < inner.y + hexR ||
          py > inner.y + inner.h - hexR
        ) {
          continue;
        }

        const idx = Math.abs(r * 7 + c * 13);
        const distFromCenter = Math.hypot((px - cx) / (mosaicW * 0.5), (py - cy) / (inner.h * 0.5));
        const isRod = distFromCenter > 0.72;

        let baseColor: [number, number, number];
        let gain: number;
        if (isRod) {
          baseColor = [148, 226, 255];
          gain = 0.25 + m.rodBoost * 0.95 + state.controls.aperture * 0.25;
        } else if (idx % 3 === 0) {
          baseColor = [255, 78, 106]; // L-Cone Red
          gain = state.controls.coneR;
        } else if (idx % 3 === 1) {
          baseColor = [52, 232, 148]; // M-Cone Green
          gain = state.controls.coneG;
        } else {
          baseColor = [56, 189, 255]; // S-Cone Blue
          gain = state.controls.coneB;
        }

        // Cone Flicker modulation when strain is high
        const cellPhase = state.time * 22 + idx * 1.7;
        const flickerDrop =
          h.flickerIntensity > 0.05
            ? 1 - h.flickerIntensity * (0.45 + 0.55 * Math.sin(cellPhase))
            : 1;
        const lum = Math.max(0.12, Math.min(1.0, (0.22 + gain * 0.78) * flickerDrop));

        ctx.fillStyle = `rgba(${baseColor[0]}, ${baseColor[1]}, ${baseColor[2]}, ${lum.toFixed(2)})`;
        ctx.strokeStyle = `rgba(${baseColor[0]}, ${baseColor[1]}, ${baseColor[2]}, ${(lum * 0.55).toFixed(2)})`;
        ctx.lineWidth = 1;

        this.drawHexagon(ctx, px, py, hexR * (0.76 + lum * 0.16));
        ctx.fill();
        ctx.stroke();
      }
    }
    ctx.restore();

    // Right side: Optic Nerve Oscilloscope Waveform
    ctx.save();
    ctx.fillStyle = 'rgba(4, 10, 18, 0.75)';
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
    ctx.lineWidth = 1;
    this.roundRect(ctx, scopeX, inner.y, scopeW, inner.h, 6);
    ctx.fill();
    ctx.stroke();

    // Center baseline
    const midY = inner.y + inner.h * 0.5;
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
    ctx.beginPath();
    ctx.moveTo(scopeX + 4, midY);
    ctx.lineTo(scopeX + scopeW - 4, midY);
    ctx.stroke();

    // Signal wave: smooth cyan sine when synced, noisy amber/rose when strained or blurry
    const syncRatio = m.syncPercent / 100;
    const amp = inner.h * (0.16 + syncRatio * 0.22);
    const noiseAmp = (1 - syncRatio) * inner.h * 0.18 + h.flickerIntensity * inner.h * 0.16;

    ctx.strokeStyle =
      m.syncPercent >= 90 ? '#34d399' : h.flickerIntensity > 0.2 ? '#fb7185' : '#38bdf8';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    const samples = 48;
    for (let i = 0; i <= samples; i++) {
      const frac = i / samples;
      const x = scopeX + 6 + frac * (scopeW - 12);
      const t = frac * Math.PI * 4 - state.time * 5.2;
      const carrier = Math.sin(t) * amp;
      const harmonic = Math.sin(t * 2.7 + state.time * 9) * noiseAmp * 0.65;
      const jitter = Math.sin(i * 19.3 + state.time * 31) * noiseAmp * 0.45;
      const y = Math.max(inner.y + 4, Math.min(inner.y + inner.h - 4, midY + carrier + harmonic + jitter));
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    ctx.fillStyle = 'rgba(148, 163, 184, 0.72)';
    ctx.font = `400 ${compact ? 8.5 : 9.5}px ${FONT_MONO}`;
    ctx.textAlign = 'left';
    ctx.fillText('OPTIC NERVE Hz', scopeX + 7, inner.y + 11);
    ctx.restore();
  }

  private drawDualViewfinder(
    ctx: CanvasRenderingContext2D,
    rect: Rect,
    state: SimulationState,
    compact: boolean
  ): void {
    const cfg = getActiveCase(state);
    const m = state.metrics;
    const syncBadge =
      state.lockProgress > 0.02
        ? `LOCKING ${Math.round(state.lockProgress * 100)}%`
        : `CORTEX SYNC ${m.syncPercent}%`;
    const badgeColor = m.syncPercent >= 90 ? '#34d399' : '#38bdf8';

    const headerH = this.drawPanelFrame(
      ctx,
      rect,
      'LIVE OPTICAL VIEWFINDER',
      syncBadge,
      badgeColor,
      compact
    );

    const inner: Rect = {
      x: rect.x + 10,
      y: rect.y + headerH + 8,
      w: rect.w - 20,
      h: rect.h - headerH - 16,
    };

    // Reserve bottom strip for 3 sub-meters (FOCUS / LIGHT / COLOR) + Sync Bar
    const meterH = compact ? 30 : 40;
    const vpAreaH = inner.h - meterH - 6;
    const gap = compact ? 8 : 14;
    const vpW = Math.floor((inner.w - gap) / 2);
    const vpSize = Math.min(vpW, vpAreaH - (compact ? 16 : 22));
    const vpY = inner.y + (compact ? 14 : 20) + Math.max(0, (vpAreaH - (compact ? 16 : 22) - vpSize) / 2);

    const rawCenterX = inner.x + vpW * 0.5;
    const cortexCenterX = inner.x + vpW + gap + vpW * 0.5;
    const vpCenterY = vpY + vpSize * 0.5;
    const radius = vpSize * 0.48;

    // Labels above viewports
    ctx.save();
    ctx.font = `700 ${compact ? 9.5 : 11}px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fbbf24';
    ctx.fillText('RAW RETINA (INVERTED + BLIND SPOT)', rawCenterX, inner.y + (compact ? 8 : 11));
    ctx.fillStyle = '#34d399';
    ctx.fillText('VISUAL CORTEX (PREDICTIVE FILL)', cortexCenterX, inner.y + (compact ? 8 : 11));
    ctx.restore();

    // Draw Left: Raw Retinal Image
    this.drawRetinalViewport(ctx, rawCenterX, vpCenterY, radius, cfg, state);

    // Draw Right: Visual Cortex Predictive Fill
    this.drawCortexViewport(ctx, cortexCenterX, vpCenterY, radius, cfg, state);

    // Draw Lock Progress Ring around Cortex Viewport when syncing >= 90%
    if (state.lockProgress > 0.01) {
      ctx.save();
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(
        cortexCenterX,
        vpCenterY,
        radius + 4,
        -Math.PI / 2,
        -Math.PI / 2 + Math.PI * 2 * state.lockProgress
      );
      ctx.stroke();
      ctx.restore();
    }

    // Bottom 3 calibration sub-meters
    const meterY = inner.y + vpAreaH + 6;
    this.drawSubMeters(ctx, { x: inner.x, y: meterY, w: inner.w, h: meterH }, state, compact);
  }

  private drawRetinalViewport(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    radius: number,
    cfg: CaseConfig,
    state: SimulationState
  ): void {
    const m = state.metrics;
    const h = state.hazards;

    ctx.save();
    // Clip to circular retinal viewfinder
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.clip();

    // Dark retinal background scaled by ambient light & exposure
    const bgLum = Math.max(0.08, Math.min(1.0, cfg.ambientLight * (0.35 + state.controls.aperture * 0.85)));
    const bgR = Math.round(14 * bgLum * cfg.ambientTint.r);
    const bgG = Math.round(24 * bgLum * cfg.ambientTint.g);
    const bgB = Math.round(38 * bgLum * cfg.ambientTint.b);
    ctx.fillStyle = `rgb(${bgR}, ${bgG}, ${bgB})`;
    ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

    // Microsaccade physiological eye tremor (raw retina is always slightly shaky!)
    const shakeAmp = 1.6 + h.strain * 3.8;
    const shakeX = Math.sin(state.time * 31.4) * shakeAmp + Math.cos(state.time * 17.1) * shakeAmp * 0.5;
    const shakeY = Math.cos(state.time * 27.9) * shakeAmp;

    // Apply optical defocus blur
    const blurPx = Math.round(m.blurAmount * 9.5 * 10) / 10;
    ctx.save();
    if (blurPx > 0.2) {
      ctx.filter = `blur(${blurPx}px)`;
    }

    // Raw retinal projection is UPSIDE-DOWN (scale(1, -1))
    ctx.translate(cx + shakeX, cy + shakeY);
    ctx.scale(1, -1);

    const rawRgb = {
      r: cfg.ambientTint.r * (0.35 + state.controls.coneR * 1.1),
      g: cfg.ambientTint.g * (0.35 + state.controls.coneG * 1.1),
      b: cfg.ambientTint.b * (0.35 + state.controls.coneB * 1.1),
    };
    const exposureAlpha = Math.max(0.18, Math.min(1.0, m.retinalExposure * 0.85 + m.rodBoost * 0.25));
    ctx.globalAlpha = exposureAlpha;
    this.drawTargetScene(ctx, cfg.scene, radius * 0.82, rawRgb, state.time, false);
    ctx.restore();

    // Low-light photon noise / Cone Flicker grain
    const noiseCount = Math.round((1 - m.exposureScore) * 28 + h.flickerIntensity * 45);
    if (noiseCount > 2) {
      ctx.fillStyle = `rgba(180, 230, 255, ${(0.08 + h.flickerIntensity * 0.22).toFixed(2)})`;
      for (let i = 0; i < noiseCount; i++) {
        const nx = cx + Math.sin(i * 91.7 + state.time * 19) * radius;
        const ny = cy + Math.cos(i * 53.3 + state.time * 23) * radius;
        ctx.fillRect(nx, ny, 2.2, 2.2);
      }
    }

    // Literal Blind Spot (Optic Disc) void in raw retinal image!
    const bsX = cx + radius * 0.34;
    const bsY = cy + radius * 0.22;
    const bsR = radius * 0.22;
    const bsGrad = ctx.createRadialGradient(bsX, bsY, bsR * 0.25, bsX, bsY, bsR * 1.2);
    bsGrad.addColorStop(0, '#020408');
    bsGrad.addColorStop(0.75, 'rgba(4, 8, 16, 0.96)');
    bsGrad.addColorStop(1, 'rgba(4, 8, 16, 0)');
    ctx.fillStyle = bsGrad;
    ctx.beginPath();
    ctx.arc(bsX, bsY, bsR * 1.2, 0, Math.PI * 2);
    ctx.fill();

    // Subtle optic disc outline marker
    ctx.strokeStyle = 'rgba(244, 114, 182, 0.55)';
    ctx.setLineDash([3, 3]);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(bsX, bsY, bsR * 0.85, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Pupil Dilation Spike blinding whiteout!
    if (h.flashBlindness > 0.02) {
      ctx.fillStyle = `rgba(255, 250, 225, ${Math.min(0.95, h.flashBlindness * 0.96).toFixed(2)})`;
      ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
    }

    ctx.restore();

    // Viewport bezel ring
    ctx.strokeStyle = h.flashBlindness > 0.2 ? '#fef08a' : 'rgba(251, 191, 36, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();
  }

  private drawCortexViewport(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    radius: number,
    cfg: CaseConfig,
    state: SimulationState
  ): void {
    const m = state.metrics;
    const h = state.hazards;

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.clip();

    // Clean neural dark canvas
    ctx.fillStyle = '#07111f';
    ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

    // Cortex stabilizes tremor and reduces residual blur slightly as neural sync climbs
    const cortexBlur = Math.max(0, m.blurAmount * (1 - m.blindSpotFill * 0.32)) * 7.5;
    ctx.save();
    if (cortexBlur > 0.25) {
      ctx.filter = `blur(${cortexBlur.toFixed(1)}px)`;
    }
    ctx.translate(cx, cy);
    // Upright! Visual cortex flips retinal image right-side-up
    const alpha = Math.max(0.24, Math.min(1.0, 0.35 + m.exposureScore * 0.65 + m.rodBoost * 0.2));
    ctx.globalAlpha = alpha;
    this.drawTargetScene(ctx, cfg.scene, radius * 0.82, m.perceivedRgb, state.time, true);
    ctx.restore();

    // Blind Spot Predictive Fill overlay (inverted Y maps +0.22 on retina to -0.22 in upright cortex)
    const bsX = cx + radius * 0.34;
    const bsY = cy - radius * 0.22;
    const bsR = radius * 0.22;

    if (m.blindSpotFill < 0.96) {
      // Mask out un-reconstructed center proportionally to (1 - blindSpotFill)
      const maskAlpha = (1 - m.blindSpotFill) * 0.88;
      ctx.fillStyle = `rgba(6, 15, 28, ${maskAlpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(bsX, bsY, bsR, 0, Math.PI * 2);
      ctx.fill();

      // Predictive neural interpolation mesh lines
      ctx.save();
      ctx.strokeStyle = `rgba(56, 242, 255, ${(0.35 + m.blindSpotFill * 0.5).toFixed(2)})`;
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 3]);
      ctx.beginPath();
      ctx.arc(bsX, bsY, bsR, 0, Math.PI * 2);
      ctx.stroke();

      // Rotating neural reconstruction sweep
      const ang = state.time * 2.6;
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(bsX - Math.cos(ang) * bsR, bsY - Math.sin(ang) * bsR);
      ctx.lineTo(bsX + Math.cos(ang) * bsR, bsY + Math.sin(ang) * bsR);
      ctx.stroke();
      ctx.restore();
    } else {
      // Locked! Crisp subtle emerald confirmation ring
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.55)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(bsX, bsY, bsR, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Residual flash glare in cortex (slightly attenuated vs raw retina)
    if (h.flashBlindness > 0.05) {
      ctx.fillStyle = `rgba(255, 248, 220, ${Math.min(0.75, h.flashBlindness * 0.72).toFixed(2)})`;
      ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
    }

    ctx.restore();

    // Bezel ring
    ctx.strokeStyle = m.syncPercent >= 90 ? '#34d399' : 'rgba(56, 242, 255, 0.58)';
    ctx.lineWidth = m.syncPercent >= 90 ? 2.6 : 2;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();
  }

  private drawTargetScene(
    ctx: CanvasRenderingContext2D,
    scene: TargetSceneId,
    r: number,
    rgb: { r: number; g: number; b: number },
    time: number,
    isCortex: boolean
  ): void {
    const tint = (cr: number, cg: number, cb: number, a = 1): string => {
      const rr = Math.min(255, Math.max(0, Math.round(cr * rgb.r)));
      const gg = Math.min(255, Math.max(0, Math.round(cg * rgb.g)));
      const bb = Math.min(255, Math.max(0, Math.round(cb * rgb.b)));
      return `rgba(${rr}, ${gg}, ${bb}, ${a})`;
    };

    // Subtle crosshair guides
    ctx.strokeStyle = tint(90, 180, 210, 0.25);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-r, 0);
    ctx.lineTo(r, 0);
    ctx.moveTo(0, -r);
    ctx.lineTo(0, r);
    ctx.stroke();

    if (scene === 'myopia_rings') {
      // Concentric Landolt-C optical test rings + crisp directional arrow
      const rings = [0.85, 0.58, 0.32];
      rings.forEach((f, idx) => {
        ctx.strokeStyle = idx === 1 ? tint(255, 196, 64) : tint(64, 232, 255);
        ctx.lineWidth = r * 0.085;
        ctx.beginPath();
        const gapAngle = idx * 1.6 + 0.3;
        ctx.arc(0, 0, r * f, gapAngle + 0.35, gapAngle + Math.PI * 2 - 0.35);
        ctx.stroke();
      });
      // Top orientation triangle (clearly shows upside-down vs upright!)
      ctx.fillStyle = tint(255, 96, 150);
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.94);
      ctx.lineTo(-r * 0.14, -r * 0.72);
      ctx.lineTo(r * 0.14, -r * 0.72);
      ctx.closePath();
      ctx.fill();
    } else if (scene === 'hyperopia_vernier') {
      // Precision geometric vernier prism & twin alignment chevrons
      ctx.strokeStyle = tint(64, 232, 255);
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.78);
      ctx.lineTo(r * 0.72, r * 0.54);
      ctx.lineTo(-r * 0.72, r * 0.54);
      ctx.closePath();
      ctx.stroke();

      // Inner split-line vernier bars
      ctx.strokeStyle = tint(255, 196, 64);
      ctx.lineWidth = 3;
      for (let i = -3; i <= 3; i++) {
        const y = i * r * 0.15;
        ctx.beginPath();
        ctx.moveTo(-r * 0.32, y);
        ctx.lineTo(-r * 0.06, y);
        ctx.moveTo(r * 0.06, y);
        ctx.lineTo(r * 0.32, y);
        ctx.stroke();
      }
      // Crown diamond at top
      ctx.fillStyle = tint(244, 114, 182);
      ctx.beginPath();
      ctx.arc(0, -r * 0.78, r * 0.1, 0, Math.PI * 2);
      ctx.fill();
    } else if (scene === 'night_moth') {
      // Nocturnal geometric lunar moth & starfield navigation reticle
      const flap = Math.sin(time * 3.2) * 0.06;
      ctx.fillStyle = tint(90, 228, 255, 0.85);
      ctx.strokeStyle = tint(180, 250, 255);
      ctx.lineWidth = 1.8;

      // Upper wings
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.12);
      ctx.lineTo(-r * (0.78 + flap), -r * 0.45);
      ctx.lineTo(-r * 0.52, r * 0.12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, -r * 0.12);
      ctx.lineTo(r * (0.78 + flap), -r * 0.45);
      ctx.lineTo(r * 0.52, r * 0.12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Lower wings
      ctx.fillStyle = tint(64, 210, 170, 0.8);
      ctx.beginPath();
      ctx.moveTo(0, r * 0.05);
      ctx.lineTo(-r * 0.48, r * 0.56);
      ctx.lineTo(-r * 0.12, r * 0.34);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(0, r * 0.05);
      ctx.lineTo(r * 0.48, r * 0.56);
      ctx.lineTo(r * 0.12, r * 0.34);
      ctx.closePath();
      ctx.fill();

      // Crescent moon at top
      ctx.fillStyle = tint(235, 248, 255);
      ctx.beginPath();
      ctx.arc(0, -r * 0.68, r * 0.14, 0, Math.PI * 2);
      ctx.fill();
    } else if (scene === 'color_mondrian') {
      // Color-Constancy Mondrian Chromatic Tiles + Neutral White Center Patch
      const s = r * 0.42;
      const tiles: Array<[number, number, number, number, number, number, number]> = [
        [-s * 1.45, -s * 1.45, s * 1.35, s * 1.35, 235, 72, 102], // Red
        [s * 0.1, -s * 1.45, s * 1.35, s * 1.35, 58, 218, 145], // Green
        [-s * 1.45, s * 0.1, s * 1.35, s * 1.35, 62, 168, 255], // Blue
        [s * 0.1, s * 0.1, s * 1.35, s * 1.35, 250, 204, 65], // Amber
      ];
      for (const [x, y, w, h, cr, cg, cb] of tiles) {
        ctx.fillStyle = tint(cr, cg, cb, 0.92);
        ctx.fillRect(x, y, w, h);
        ctx.strokeStyle = 'rgba(6, 12, 22, 0.85)';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(x, y, w, h);
      }
      // Center neutral white reference diamond (turns pure white when RGB cones cancel ambient tint!)
      ctx.fillStyle = tint(238, 238, 238, 1);
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.85);
      ctx.lineTo(s * 0.85, 0);
      ctx.lineTo(0, s * 0.85);
      ctx.lineTo(-s * 0.85, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#07101c';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    } else {
      // Case 5: Full Cortex Neural Mandala (crosses directly over blind spot!)
      const petals = 8;
      ctx.strokeStyle = tint(56, 242, 255);
      ctx.lineWidth = 2.2;
      for (let i = 0; i < petals; i++) {
        const a = (i / petals) * Math.PI * 2 + (isCortex ? time * 0.25 : -time * 0.25);
        ctx.beginPath();
        ctx.ellipse(
          Math.cos(a) * r * 0.42,
          Math.sin(a) * r * 0.42,
          r * 0.32,
          r * 0.13,
          a,
          0,
          Math.PI * 2
        );
        ctx.stroke();
      }
      // Chromatic triad rings
      ctx.strokeStyle = tint(255, 84, 124);
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = tint(250, 204, 65);
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.46, 0, Math.PI * 2);
      ctx.stroke();

      // Core iris eye glyph
      ctx.fillStyle = tint(240, 248, 255);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.16, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawSubMeters(
    ctx: CanvasRenderingContext2D,
    rect: Rect,
    state: SimulationState,
    compact: boolean
  ): void {
    const m = state.metrics;
    const meters = [
      { label: 'FOCUS', val: m.focusScore, color: '#38bdf8' },
      { label: 'LIGHT', val: m.exposureScore, color: '#fbbf24' },
      { label: 'COLOR', val: m.colorScore, color: '#f472b6' },
      { label: 'SYNC', val: m.syncPercent / 100, color: m.syncPercent >= 90 ? '#34d399' : '#22d3ee' },
    ];

    const gap = 8;
    const itemW = (rect.w - gap * (meters.length - 1)) / meters.length;

    ctx.save();
    meters.forEach((item, i) => {
      const x = rect.x + i * (itemW + gap);
      const y = rect.y;
      const pct = Math.round(item.val * 100);

      ctx.fillStyle = 'rgba(12, 24, 42, 0.85)';
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.2)';
      ctx.lineWidth = 1;
      this.roundRect(ctx, x, y, itemW, rect.h, 5);
      ctx.fill();
      ctx.stroke();

      ctx.font = `700 ${compact ? 9 : 10}px ${FONT_MONO}`;
      ctx.textBaseline = 'top';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#cbd5e1';
      ctx.fillText(item.label, x + 7, y + (compact ? 4 : 6));

      ctx.textAlign = 'right';
      ctx.fillStyle = item.color;
      ctx.fillText(`${pct}%`, x + itemW - 7, y + (compact ? 4 : 6));

      // Bar track
      const barY = y + rect.h - (compact ? 9 : 12);
      const barH = compact ? 5 : 6;
      const barW = itemW - 14;
      ctx.fillStyle = 'rgba(30, 41, 59, 0.9)';
      this.roundRect(ctx, x + 7, barY, barW, barH, 3);
      ctx.fill();

      ctx.fillStyle = item.color;
      this.roundRect(ctx, x + 7, barY, Math.max(2, barW * item.val), barH, 3);
      ctx.fill();
    });
    ctx.restore();
  }

  private drawFlashWarningOverlay(
    ctx: CanvasRenderingContext2D,
    w: number,
    _h: number,
    state: SimulationState
  ): void {
    const pulse = 0.5 + 0.5 * Math.sin(state.time * 24);
    ctx.save();
    const bannerW = Math.min(340, w - 32);
    const bx = (w - bannerW) / 2;
    const by = 18;
    ctx.fillStyle = `rgba(251, 191, 36, ${(0.18 + pulse * 0.2).toFixed(2)})`;
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.8;
    this.roundRect(ctx, bx, by, bannerW, 30, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fef08a';
    ctx.font = `700 12px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('! PUPIL DILATION SPIKE — NARROW IRIS OR STABILIZE !', w / 2, by + 15);
    ctx.restore();
  }

  private drawHexagon(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    r: number
  ): void {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i - Math.PI / 6;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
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
    ctx.roundRect(x, y, w, h, r);
  }
}
