import type {
  ArmorOrder,
  BondMark,
  BondTier,
  ConveyorPacket,
  FloatingToast,
  FolliclePhase,
  GateMode,
  GeometryType,
  GlowPulseWave,
  LayoutMetrics,
  MatrixParticle,
} from './types';

export interface RenderSnapshot {
  time: number;
  conveyorOffset: number;
  gates: [GateMode, GateMode, GateMode];
  gateAnim: [number, number, number]; // 0 = feed, 1 = vent
  packets: ConveyorPacket[];
  geometry: GeometryType;
  geoMorph: { ovalness: number; kidneyness: number };
  bondTier: BondTier;
  phase: FolliclePhase;
  transitionProgress: number; // 0..1 during transition
  pressure: number; // 0..100
  blowoutActive: boolean;
  fatigue: number; // 0..100
  keratinRatio: number; // 0..1
  sulfurCount: number;
  sulfurRequired: number;
  order: ArmorOrder;
  bonds: BondMark[];
  glowPulses: GlowPulseWave[];
  particles: MatrixParticle[];
  toasts: FloatingToast[];
  chamberPulse: number; // 0..1
  shakeAmount: number;
  hoveredGate: number; // -1 or 0..2
}

const COLORS = {
  bg: '#11161d',
  grid: 'rgba(138, 172, 204, 0.065)',
  gridMajor: 'rgba(138, 172, 204, 0.12)',
  trackBg: 'rgba(20, 28, 38, 0.92)',
  trackStroke: 'rgba(140, 172, 204, 0.25)',
  ink: '#ecf2f8',
  muted: '#8ea4bc',
  keratin: '#38d9c0',
  keratinDark: '#1b7a6d',
  sulfur: '#f5b841',
  sulfurDark: '#9e6c14',
  bond: '#a78bfa',
  danger: '#f25f5c',
  ok: '#4ade80',
};

export function computeLayout(width: number, height: number): LayoutMetrics {
  const isCompact = height < 460 || width < 860;
  const topSafe = isCompact ? 62 : 82;
  const bottomSafe = isCompact ? 66 : 84;
  const playTop = topSafe;
  const playBottom = Math.max(playTop + 160, height - bottomSafe);
  const playHeight = playBottom - playTop;
  const centerY = playTop + playHeight * 0.5;

  const conveyorStartX = Math.max(18, width * 0.03);
  const gateX = width * 0.29;
  const chamberX = width * 0.48;
  const chamberR = Math.max(48, Math.min(playHeight * 0.27, width * 0.088, 92));

  const laneSpread = Math.min(playHeight * 0.29, chamberR * 1.35);
  const laneYs: [number, number, number] = [
    centerY - laneSpread,
    centerY,
    centerY + laneSpread,
  ];

  const strandStartX = chamberX + chamberR + Math.max(14, width * 0.015);
  const strandEndX = Math.max(strandStartX + 120, width - Math.max(24, width * 0.04));

  return {
    width,
    height,
    topSafe,
    bottomSafe,
    playTop,
    playBottom,
    playHeight,
    conveyorStartX,
    gateX,
    chamberX,
    chamberY: centerY,
    chamberR,
    strandStartX,
    strandEndX,
    laneYs,
    gateHitRadius: Math.max(30, Math.min(42, laneSpread * 0.44)),
  };
}

export class WorkshopRenderer {
  render(ctx: CanvasRenderingContext2D, layout: LayoutMetrics, snap: RenderSnapshot): void {
    const { width, height } = layout;

    ctx.save();
    // Subtle camera micro-shake on blowout or heavy bond lock
    if (snap.shakeAmount > 0.1) {
      const sx = (Math.random() - 0.5) * snap.shakeAmount * 2;
      const sy = (Math.random() - 0.5) * snap.shakeAmount * 2;
      ctx.translate(sx, sy);
    }

    this.drawBlueprintBackground(ctx, layout, snap);
    this.drawConveyorLanes(ctx, layout, snap);
    this.drawPackets(ctx, layout, snap);
    this.drawSorterGates(ctx, layout, snap);
    this.drawStrandLoom(ctx, layout, snap);
    this.drawFollicleChamber(ctx, layout, snap);
    this.drawParticles(ctx, snap.particles);
    this.drawToasts(ctx, snap.toasts);

    ctx.restore();
  }

  private drawBlueprintBackground(
    ctx: CanvasRenderingContext2D,
    layout: LayoutMetrics,
    snap: RenderSnapshot,
  ): void {
    const { width, height, chamberX, chamberY, chamberR } = layout;

    // Base deep charcoal-slate
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, width, height);

    // Subtle radial ambient glow centered on Follicle Chamber
    const glowColor = snap.blowoutActive
      ? 'rgba(242, 95, 92, 0.16)'
      : snap.phase === 'rest'
        ? 'rgba(167, 139, 250, 0.13)'
        : snap.phase === 'transition'
          ? 'rgba(245, 184, 65, 0.14)'
          : 'rgba(56, 217, 192, 0.11)';

    const radGrad = ctx.createRadialGradient(
      chamberX,
      chamberY,
      chamberR * 0.2,
      chamberX,
      chamberY,
      Math.max(width, height) * 0.55,
    );
    radGrad.addColorStop(0, glowColor);
    radGrad.addColorStop(1, 'rgba(17, 22, 29, 0)');
    ctx.fillStyle = radGrad;
    ctx.fillRect(0, 0, width, height);

    // Crisp minimalist drafting grid
    const step = 32;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= width; x += step) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, height);
    }
    for (let y = 0; y <= height; y += step) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(width, y + 0.5);
    }
    ctx.strokeStyle = COLORS.grid;
    ctx.stroke();

    // Major crosshairs every 4 grid units
    ctx.beginPath();
    for (let x = 0; x <= width; x += step * 4) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, height);
    }
    for (let y = 0; y <= height; y += step * 4) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(width, y + 0.5);
    }
    ctx.strokeStyle = COLORS.gridMajor;
    ctx.stroke();
  }

  private drawConveyorLanes(
    ctx: CanvasRenderingContext2D,
    layout: LayoutMetrics,
    snap: RenderSnapshot,
  ): void {
    const laneNames = ['α-KERATIN', 'SULFUR S-S', 'MIXED FEED'];
    const laneAccents = [COLORS.keratin, COLORS.sulfur, '#7aa2f7'];
    const beltHalfH = Math.max(14, Math.min(20, layout.playHeight * 0.045));

    for (let lane = 0; lane < 3; lane++) {
      const y = layout.laneYs[lane];
      const isFeed = snap.gates[lane] === 'feed';

      // Feed conduit from gate to chamber
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(layout.gateX, y);
      const midX = (layout.gateX + layout.chamberX) * 0.54;
      ctx.bezierCurveTo(
        midX,
        y,
        midX,
        layout.chamberY + (lane - 1) * (layout.chamberR * 0.42),
        layout.chamberX - layout.chamberR * 0.85,
        layout.chamberY + (lane - 1) * (layout.chamberR * 0.42),
      );
      ctx.lineWidth = beltHalfH * 1.1;
      ctx.strokeStyle = 'rgba(20, 28, 38, 0.85)';
      ctx.stroke();
      ctx.lineWidth = 2;
      ctx.strokeStyle = isFeed
        ? snap.blowoutActive
          ? 'rgba(242, 95, 92, 0.55)'
          : 'rgba(56, 217, 192, 0.4)'
        : 'rgba(140, 172, 204, 0.14)';
      ctx.stroke();
      ctx.restore();

      // Exhaust vent chute below/above gate
      const ventDir = lane === 0 ? -1 : 1;
      const ventEndY = y + ventDir * Math.min(54, layout.playHeight * 0.13);
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(layout.gateX, y);
      ctx.lineTo(layout.gateX + 26, ventEndY);
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.strokeStyle = !isFeed ? 'rgba(245, 184, 65, 0.26)' : 'rgba(140, 172, 204, 0.09)';
      ctx.stroke();
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = !isFeed ? COLORS.sulfur : 'rgba(140, 172, 204, 0.25)';
      ctx.stroke();
      ctx.restore();

      // Main conveyor belt housing
      const beltX = layout.conveyorStartX;
      const beltW = layout.gateX - beltX;
      ctx.save();
      ctx.fillStyle = COLORS.trackBg;
      ctx.strokeStyle = COLORS.trackStroke;
      ctx.lineWidth = 1.5;
      this.roundRect(ctx, beltX, y - beltHalfH, beltW, beltHalfH * 2, 7);
      ctx.fill();
      ctx.stroke();

      // Moving geometric chevrons inside belt
      ctx.save();
      this.roundRect(ctx, beltX + 2, y - beltHalfH + 2, beltW - 4, beltHalfH * 2 - 4, 5);
      ctx.clip();
      const spacing = 26;
      const offset = (snap.conveyorOffset * 58) % spacing;
      ctx.strokeStyle = isFeed ? 'rgba(148, 174, 200, 0.2)' : 'rgba(245, 184, 65, 0.16)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let cx = beltX - spacing + offset; cx < layout.gateX + spacing; cx += spacing) {
        ctx.moveTo(cx - 5, y - beltHalfH * 0.52);
        ctx.lineTo(cx + 3, y);
        ctx.lineTo(cx - 5, y + beltHalfH * 0.52);
      }
      ctx.stroke();
      ctx.restore();

      // Lane label pill above belt
      ctx.font = '400 10px "Space Mono", monospace';
      ctx.fillStyle = laneAccents[lane];
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillText(laneNames[lane], beltX + 4, y - beltHalfH - 4);
      ctx.restore();
    }
  }

  private drawPackets(
    ctx: CanvasRenderingContext2D,
    layout: LayoutMetrics,
    snap: RenderSnapshot,
  ): void {
    const r = Math.max(9, Math.min(13, layout.playHeight * 0.032));

    for (const p of snap.packets) {
      if (!p.alive) continue;
      const laneY = layout.laneYs[p.lane];
      let x: number;
      let y: number;
      let alpha = 1;

      if (p.progress <= 1) {
        x = layout.conveyorStartX + (layout.gateX - layout.conveyorStartX) * p.progress;
        y = laneY;
      } else if (p.routed === 'feed') {
        const t = Math.min(1, (p.progress - 1) / 0.55);
        const startX = layout.gateX;
        const endX = layout.chamberX - layout.chamberR * 0.65;
        const endY = layout.chamberY + (p.lane - 1) * (layout.chamberR * 0.35);
        x = startX + (endX - startX) * t;
        y = laneY + (endY - laneY) * (t * t * (3 - 2 * t));
        alpha = 1 - Math.max(0, (t - 0.75) / 0.25);
      } else {
        const t = Math.min(1, (p.progress - 1) / 0.38);
        const ventDir = p.lane === 0 ? -1 : 1;
        x = layout.gateX + 26 * t;
        y = laneY + ventDir * 52 * t;
        alpha = 1 - t;
      }

      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.translate(x, y);
      ctx.rotate(p.rotation);

      if (p.kind === 'keratin') {
        // Teal α-Keratin Hexagon with inner helix bar
        this.drawPolygon(ctx, 6, r);
        ctx.fillStyle = COLORS.keratinDark;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = COLORS.keratin;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(-r * 0.45, -r * 0.25);
        ctx.lineTo(r * 0.45, r * 0.25);
        ctx.moveTo(-r * 0.45, r * 0.25);
        ctx.lineTo(r * 0.45, -r * 0.25);
        ctx.strokeStyle = '#d4fff8';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      } else if (p.kind === 'sulfur') {
        // Warm amber-gold S-S Diamond
        ctx.beginPath();
        ctx.moveTo(0, -r * 1.08);
        ctx.lineTo(r * 1.08, 0);
        ctx.lineTo(0, r * 1.08);
        ctx.lineTo(-r * 1.08, 0);
        ctx.closePath();
        ctx.fillStyle = COLORS.sulfurDark;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = COLORS.sulfur;
        ctx.stroke();

        ctx.rotate(-p.rotation);
        ctx.font = '700 10px "Space Mono", monospace';
        ctx.fillStyle = '#fff5d6';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('S', 0, 0.5);
      } else {
        // Excess / Clog Clump — spiky coral warning polygon
        this.drawStar(ctx, 8, r * 1.12, r * 0.68);
        ctx.fillStyle = 'rgba(242, 95, 92, 0.35)';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = COLORS.danger;
        ctx.stroke();

        ctx.rotate(-p.rotation);
        ctx.font = '700 11px "Chakra Petch", sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('!', 0, 0.5);
      }

      ctx.restore();
    }
  }

  private drawSorterGates(
    ctx: CanvasRenderingContext2D,
    layout: LayoutMetrics,
    snap: RenderSnapshot,
  ): void {
    const r = Math.max(19, Math.min(24, layout.gateHitRadius * 0.65));

    for (let lane = 0; lane < 3; lane++) {
      const gx = layout.gateX;
      const gy = layout.laneYs[lane];
      const isFeed = snap.gates[lane] === 'feed';
      const anim = snap.gateAnim[lane]; // 0 = feed, 1 = vent
      const isHovered = snap.hoveredGate === lane;

      ctx.save();
      ctx.translate(gx, gy);

      // Outer interactive ring
      ctx.beginPath();
      ctx.arc(0, 0, r + (isHovered ? 3 : 0), 0, Math.PI * 2);
      ctx.fillStyle = isFeed ? 'rgba(18, 36, 40, 0.96)' : 'rgba(42, 32, 18, 0.96)';
      ctx.fill();
      ctx.lineWidth = isHovered ? 2.5 : 2;
      ctx.strokeStyle = isFeed ? COLORS.keratin : COLORS.sulfur;
      ctx.stroke();

      // Mechanical rotating deflector blade
      const ventSign = lane === 0 ? -1 : 1;
      const bladeAngle = anim * ventSign * (Math.PI * 0.34);
      ctx.save();
      ctx.rotate(bladeAngle);
      ctx.beginPath();
      ctx.moveTo(-r * 0.52, 0);
      ctx.lineTo(r * 0.48, 0);
      ctx.lineTo(r * 0.16, -r * 0.32);
      ctx.moveTo(r * 0.48, 0);
      ctx.lineTo(r * 0.16, r * 0.32);
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = isFeed ? COLORS.keratin : COLORS.sulfur;
      ctx.stroke();
      ctx.restore();

      // Keybind badge (1, 2, 3) on top-left corner of gate
      ctx.beginPath();
      ctx.arc(-r * 0.88, -r * 0.78, 9, 0, Math.PI * 2);
      ctx.fillStyle = '#182230';
      ctx.fill();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = 'rgba(236, 242, 248, 0.4)';
      ctx.stroke();
      ctx.font = '700 10px "Space Mono", monospace';
      ctx.fillStyle = COLORS.ink;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(lane + 1), -r * 0.88, -r * 0.75);

      // Status micro-tag below gate
      ctx.font = '700 9px "Space Mono", monospace';
      ctx.fillStyle = isFeed ? COLORS.keratin : COLORS.sulfur;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(isFeed ? 'FEED' : 'VENT', 0, r + 4);

      ctx.restore();
    }
  }

  private drawFollicleChamber(
    ctx: CanvasRenderingContext2D,
    layout: LayoutMetrics,
    snap: RenderSnapshot,
  ): void {
    const { chamberX: cx, chamberY: cy, chamberR: r } = layout;

    ctx.save();
    ctx.translate(cx, cy);

    // Subtle expansion pulse on bond lock
    const pulseScale = 1 + snap.chamberPulse * 0.05;
    ctx.scale(pulseScale, pulseScale);

    // Outer workshop housing plate
    ctx.beginPath();
    ctx.arc(0, 0, r + 14, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(15, 22, 30, 0.95)';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(148, 174, 200, 0.24)';
    ctx.stroke();

    // Left outer arc: PRESSURE GAUGE (from 130° to 230°)
    const pStart = (132 * Math.PI) / 180;
    const pEnd = (228 * Math.PI) / 180;
    const pFrac = Math.max(0, Math.min(1, snap.pressure / 100));
    this.drawArcGauge(
      ctx,
      r + 22,
      pStart,
      pEnd,
      pFrac,
      snap.blowoutActive || snap.pressure > 75 ? COLORS.danger : COLORS.sulfur,
      5,
    );

    // Right outer arc: FATIGUE GAUGE (from -48° to +48°)
    const fStart = (-48 * Math.PI) / 180;
    const fEnd = (48 * Math.PI) / 180;
    const fFrac = Math.max(0, Math.min(1, snap.fatigue / 100));
    this.drawArcGauge(
      ctx,
      r + 22,
      fEnd,
      fStart,
      fFrac,
      snap.fatigue > 78 ? COLORS.danger : snap.phase === 'rest' ? COLORS.bond : '#7aa2f7',
      5,
      true,
    );

    // Phase ring
    const phaseColor =
      snap.phase === 'growth'
        ? COLORS.keratin
        : snap.phase === 'transition'
          ? COLORS.sulfur
          : COLORS.bond;

    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = '#131c26';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = snap.blowoutActive ? COLORS.danger : phaseColor;
    ctx.stroke();

    // Rotating schematic tick ring
    ctx.save();
    const rotSpeed = snap.phase === 'growth' ? 0.55 : snap.phase === 'transition' ? 1.8 : 0.15;
    ctx.rotate(snap.time * rotSpeed);
    ctx.strokeStyle = snap.blowoutActive
      ? 'rgba(242, 95, 92, 0.45)'
      : 'rgba(236, 242, 248, 0.22)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (r - 9), Math.sin(a) * (r - 9));
      ctx.lineTo(Math.cos(a) * (r - 3), Math.sin(a) * (r - 3));
      ctx.stroke();
    }
    ctx.restore();

    // Inner Cross-Section Aperture Die (morphing Circle -> Oval -> Kidney)
    this.drawCrossSectionDie(ctx, r * 0.56, snap);

    // Blowout clog barrier visual
    if (snap.blowoutActive) {
      const flash = 0.55 + 0.45 * Math.sin(snap.time * 12);
      ctx.beginPath();
      ctx.arc(0, 0, r + 4, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(242, 95, 92, ${0.22 + flash * 0.16})`;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = COLORS.danger;
      ctx.stroke();

      ctx.font = '700 13px "Chakra Petch", sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('PRESSURE BLOWOUT', 0, -7);
      ctx.font = '400 10px "Space Mono", monospace';
      ctx.fillStyle = '#ffd1d0';
      ctx.fillText('PRESS SPACE / FLUSH', 0, 10);
    }

    // Phase label above chamber
    const phaseText =
      snap.phase === 'growth'
        ? 'PHASE: GROWTH'
        : snap.phase === 'transition'
          ? 'PHASE: TRANSITION'
          : 'PHASE: REST';
    ctx.font = '700 11px "Space Mono", monospace';
    ctx.fillStyle = phaseColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(phaseText, 0, -r - 22);

    // Pressure & Fatigue compact telemetry below chamber
    ctx.font = '400 10px "Space Mono", monospace';
    ctx.textBaseline = 'top';
    ctx.fillStyle = snap.pressure > 75 ? COLORS.danger : COLORS.muted;
    ctx.textAlign = 'right';
    ctx.fillText(`PRES ${Math.round(snap.pressure)}%`, -8, r + 24);

    ctx.fillStyle = snap.fatigue > 78 ? COLORS.danger : COLORS.muted;
    ctx.textAlign = 'left';
    ctx.fillText(`FATIGUE ${Math.round(snap.fatigue)}%`, 8, r + 24);

    ctx.restore();
  }

  private drawCrossSectionDie(
    ctx: CanvasRenderingContext2D,
    dieR: number,
    snap: RenderSnapshot,
  ): void {
    const { ovalness, kidneyness } = snap.geoMorph;
    const isMatch = snap.geometry === snap.order.geometry;

    ctx.save();
    // Drafting caliper crosshairs
    ctx.strokeStyle = 'rgba(148, 174, 200, 0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-dieR * 1.25, 0);
    ctx.lineTo(dieR * 1.25, 0);
    ctx.moveTo(0, -dieR * 1.25);
    ctx.lineTo(0, dieR * 1.25);
    ctx.stroke();

    // Parametric morphing cross-section contour:
    // Circle (oval=0, kidney=0) -> Oval (oval=1, kidney=0) -> Kidney/Flat (oval=0.85, kidney=1)
    ctx.beginPath();
    const steps = 48;
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const scaleX = 1 + ovalness * 0.26 + kidneyness * 0.28;
      const scaleY = 1 - ovalness * 0.36 - kidneyness * 0.44;
      let px = Math.cos(a) * dieR * scaleX;
      let py = Math.sin(a) * dieR * scaleY;

      // Kidney indentation on the bottom/inner curve for curly hair follicle geometry
      if (kidneyness > 0.01) {
        const indent = Math.exp(-Math.pow(px / (dieR * 0.58), 2));
        if (Math.sin(a) > 0) {
          py -= indent * dieR * 0.42 * kidneyness;
        } else {
          py -= indent * dieR * 0.12 * kidneyness;
        }
      }

      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();

    ctx.fillStyle = isMatch ? 'rgba(56, 217, 192, 0.2)' : 'rgba(245, 184, 65, 0.14)';
    ctx.fill();
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = isMatch ? COLORS.keratin : COLORS.sulfur;
    ctx.stroke();

    // Center label showing current die geometry
    ctx.font = '700 10px "Space Mono", monospace';
    ctx.fillStyle = COLORS.ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const shortName =
      snap.geometry === 'circle' ? 'STRAIGHT' : snap.geometry === 'oval' ? 'WAVY' : 'CURLY';
    ctx.fillText(shortName, 0, 0);

    ctx.restore();
  }

  private drawStrandLoom(
    ctx: CanvasRenderingContext2D,
    layout: LayoutMetrics,
    snap: RenderSnapshot,
  ): void {
    const startX = layout.strandStartX;
    const endX = layout.strandEndX;
    const loomW = endX - startX;
    const cy = layout.chamberY;
    const loomH = Math.min(layout.playHeight * 0.72, layout.chamberR * 2.15);

    ctx.save();
    // Loom frame backdrop
    ctx.fillStyle = 'rgba(15, 22, 30, 0.62)';
    ctx.strokeStyle = 'rgba(148, 174, 200, 0.2)';
    ctx.lineWidth = 1.5;
    this.roundRect(ctx, startX - 8, cy - loomH * 0.5, loomW + 16, loomH, 12);
    ctx.fill();
    ctx.stroke();

    // Ruler graduation ticks along bottom of loom
    ctx.strokeStyle = 'rgba(148, 174, 200, 0.22)';
    ctx.lineWidth = 1;
    const rulerY = cy + loomH * 0.5 - 14;
    for (let i = 0; i <= 10; i++) {
      const rx = startX + (loomW * i) / 10;
      const tickH = i % 5 === 0 ? 8 : 4;
      ctx.beginPath();
      ctx.moveTo(rx, rulerY);
      ctx.lineTo(rx, rulerY - tickH);
      ctx.stroke();
    }

    // Loom header label & sulfur progress pips
    ctx.font = '400 10px "Space Mono", monospace';
    ctx.fillStyle = COLORS.muted;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(
      snap.order.isPlate ? 'KERATIN ARMOR PLATE LOOM' : 'KERATIN HELIX LOOM',
      startX + 4,
      cy - loomH * 0.5 + 8,
    );

    // Sulfur bond counter pips on top-right of loom
    const pipR = 4.5;
    const pipGap = 13;
    const totalPips = snap.sulfurRequired;
    const pipStartX = endX - totalPips * pipGap;
    const pipY = cy - loomH * 0.5 + 13;
    for (let i = 0; i < totalPips; i++) {
      const filled = i < snap.sulfurCount;
      ctx.beginPath();
      ctx.arc(pipStartX + i * pipGap, pipY, pipR, 0, Math.PI * 2);
      ctx.fillStyle = filled ? COLORS.sulfur : 'rgba(245, 184, 65, 0.14)';
      ctx.fill();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = COLORS.sulfur;
      ctx.stroke();
    }

    // Compute strand shift if detaching during transition phase
    const detachShift =
      snap.phase === 'transition' ? Math.pow(snap.transitionProgress, 1.8) * (loomW * 0.9) : 0;
    const visibleRatio = Math.max(0.06, snap.keratinRatio);
    const strandLen = loomW * 0.92 * visibleRatio;

    ctx.save();
    this.roundRect(ctx, startX - 6, cy - loomH * 0.5 + 2, loomW + 12, loomH - 4, 10);
    ctx.clip();

    // Draw the braided keratin strand(s)
    if (snap.order.isPlate) {
      // Fingernail plate: 3 laminated parallel keratin braids + translucent armor shell
      this.drawLaminatedPlate(ctx, startX + detachShift, cy, strandLen, loomH * 0.34, snap);
    } else {
      this.drawBraidedHelix(ctx, startX + detachShift, cy, strandLen, loomH * 0.32, snap, 1);
    }

    ctx.restore();
    ctx.restore();
  }

  private drawLaminatedPlate(
    ctx: CanvasRenderingContext2D,
    originX: number,
    cy: number,
    length: number,
    maxAmp: number,
    snap: RenderSnapshot,
  ): void {
    const offsets = [-maxAmp * 0.55, 0, maxAmp * 0.55];

    // Translucent laminated nail armor backing
    if (length > 18) {
      ctx.save();
      ctx.fillStyle = 'rgba(56, 217, 192, 0.11)';
      ctx.strokeStyle = 'rgba(245, 184, 65, 0.48)';
      ctx.lineWidth = 1.8;
      this.roundRect(ctx, originX, cy - maxAmp * 0.85, length, maxAmp * 1.7, 14);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    for (const dy of offsets) {
      this.drawBraidedHelix(ctx, originX, cy + dy, length, maxAmp * 0.24, snap, 0.72);
    }
  }

  private drawBraidedHelix(
    ctx: CanvasRenderingContext2D,
    originX: number,
    cy: number,
    length: number,
    maxAmp: number,
    snap: RenderSnapshot,
    thicknessScale: number,
  ): void {
    const { ovalness, kidneyness } = snap.geoMorph;
    const samples = Math.max(24, Math.floor(length / 4));

    // Tightening factor when glow pulses pass through
    let pulseTighten = 0;
    for (const gp of snap.glowPulses) {
      pulseTighten = Math.max(pulseTighten, gp.strength * 0.22);
    }

    // Macro strand centerline function reflecting follicle cross-section geometry
    // Uses physical pixel distance so braid pitch stays crisp and uniform as the strand extrudes
    const getCenterPoint = (t: number): { x: number; y: number } => {
      const dist = t * length;
      const waveAmp = ovalness * maxAmp * 0.62 * (1 - pulseTighten);
      const curlAmp = kidneyness * maxAmp * 0.68 * (1 - pulseTighten);

      const waveY = Math.sin(dist * 0.042 - snap.time * 1.6) * waveAmp;
      const curlAngle = dist * 0.095 - snap.time * 2.2;
      const curlX = Math.cos(curlAngle) * curlAmp * 0.36;
      const curlY = Math.sin(curlAngle) * curlAmp;

      return {
        x: originX + dist + curlX,
        y: cy + waveY + curlY,
      };
    };

    // Draw 3 intertwined geometric keratin protofibril strands
    const strandColors = [
      '#38d9c0', // Bio-teal
      '#7ee8fa', // Pale cyan highlight
      '#2bb6a8', // Deep keratin teal
    ];
    const braidRadius = (6.5 + snap.bondTier * 1.5) * thicknessScale * (1 - pulseTighten * 0.35);
    const braidFreq = 0.085 + snap.bondTier * 0.015;

    for (let s = 0; s < 3; s++) {
      const phaseOffset = (s * Math.PI * 2) / 3;
      ctx.beginPath();
      for (let i = 0; i <= samples; i++) {
        const t = i / samples;
        const dist = t * length;
        const base = getCenterPoint(t);
        const braidAngle = dist * braidFreq + phaseOffset - snap.time * 2.5;
        const bx = base.x;
        const by = base.y + Math.sin(braidAngle) * braidRadius;
        if (i === 0) ctx.moveTo(bx, by);
        else ctx.lineTo(bx, by);
      }
      ctx.lineWidth = (s === 1 ? 2.2 : 3.1) * thicknessScale;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = strandColors[s];
      ctx.stroke();
    }

    // Draw Sulfur Disulfide Cross-Link Bridges (S-S) along the strand
    for (const bond of snap.bonds) {
      if (bond.t > 1) continue;
      const p = getCenterPoint(bond.t);
      const rungHalf = braidRadius * 1.32;
      const flash = bond.flash;

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.beginPath();
      ctx.moveTo(0, -rungHalf);
      ctx.lineTo(0, rungHalf);
      ctx.lineWidth = (2.4 + bond.tier * 0.6 + flash * 3) * thicknessScale;
      ctx.strokeStyle = flash > 0.15 ? '#ffffff' : COLORS.sulfur;
      ctx.stroke();

      // End-cap sulfur diamonds
      const nodeR = (3.2 + flash * 2.2) * thicknessScale;
      ctx.fillStyle = flash > 0.2 ? '#fff6d6' : COLORS.sulfur;
      ctx.beginPath();
      ctx.arc(0, -rungHalf, nodeR, 0, Math.PI * 2);
      ctx.arc(0, rungHalf, nodeR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Glow Pulse waves sweeping along the tightened strand
    for (const gp of snap.glowPulses) {
      const p = getCenterPoint(Math.max(0, Math.min(1, gp.pos)));
      const glowR = (26 + gp.strength * 22) * thicknessScale;
      const grad = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, glowR);
      grad.addColorStop(0, gp.color);
      grad.addColorStop(0.45, 'rgba(167, 139, 250, 0.35)');
      grad.addColorStop(1, 'rgba(56, 217, 192, 0)');
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(p.x, p.y, glowR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawParticles(ctx: CanvasRenderingContext2D, particles: MatrixParticle[]): void {
    for (const pt of particles) {
      const alpha = Math.max(0, pt.life / pt.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.rotation);

      if (pt.shape === 'ring') {
        ctx.beginPath();
        ctx.arc(0, 0, pt.size * (1.8 - alpha * 0.8), 0, Math.PI * 2);
        ctx.lineWidth = 2;
        ctx.strokeStyle = pt.color;
        ctx.stroke();
      } else if (pt.shape === 'diamond') {
        ctx.beginPath();
        ctx.moveTo(0, -pt.size);
        ctx.lineTo(pt.size * 0.75, 0);
        ctx.lineTo(0, pt.size);
        ctx.lineTo(-pt.size * 0.75, 0);
        ctx.closePath();
        ctx.fillStyle = pt.color;
        ctx.fill();
      } else if (pt.shape === 'triangle') {
        this.drawPolygon(ctx, 3, pt.size);
        ctx.fillStyle = pt.color;
        ctx.fill();
      } else {
        this.drawPolygon(ctx, 6, pt.size);
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }

      ctx.restore();
    }
  }

  private drawToasts(ctx: CanvasRenderingContext2D, toasts: FloatingToast[]): void {
    for (const t of toasts) {
      const alpha = Math.max(0, Math.min(1, (t.life / t.maxLife) * 1.4));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '700 13px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(11, 15, 21, 0.75)';
      ctx.fillText(t.text, t.x + 1, t.y + 1.5);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
      ctx.restore();
    }
  }

  private drawArcGauge(
    ctx: CanvasRenderingContext2D,
    radius: number,
    startAngle: number,
    endAngle: number,
    fraction: number,
    color: string,
    lineWidth: number,
    counterClockwise = false,
  ): void {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineWidth = lineWidth;
    ctx.beginPath();
    ctx.arc(0, 0, radius, startAngle, endAngle, counterClockwise);
    ctx.strokeStyle = 'rgba(148, 174, 200, 0.16)';
    ctx.stroke();

    if (fraction > 0.005) {
      const currentEnd = startAngle + (endAngle - startAngle) * fraction;
      ctx.beginPath();
      ctx.arc(0, 0, radius, startAngle, currentEnd, counterClockwise);
      ctx.strokeStyle = color;
      ctx.stroke();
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
    const rr = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  private drawPolygon(ctx: CanvasRenderingContext2D, sides: number, radius: number): void {
    ctx.beginPath();
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2 - Math.PI / 2;
      const px = Math.cos(a) * radius;
      const py = Math.sin(a) * radius;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  private drawStar(
    ctx: CanvasRenderingContext2D,
    points: number,
    outerR: number,
    innerR: number,
  ): void {
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = (i / (points * 2)) * Math.PI * 2;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }
}
