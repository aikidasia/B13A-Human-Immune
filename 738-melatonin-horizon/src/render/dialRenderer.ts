import type { DailySchedule, DayMetrics, ScenarioConfig, TokenId } from '../types';
import {
  CAFFEINE_HALF_LIFE_HOURS,
  formatHour24,
  formatPhaseOffset,
  forwardHours,
  getBiologicalPhaseLabel,
  signedHourDiff,
  wrapHour,
} from '../sim/circadian';

export interface DialGeometry {
  cx: number;
  cy: number;
  outerR: number;
  tokenR: number;
  curveOuterR: number;
  curveInnerR: number;
  coreR: number;
}

export interface PhotonParticle {
  x: number;
  y: number;
  tx: number;
  ty: number;
  progress: number;
  speed: number;
  color: string;
  size: number;
}

export interface RipplePulse {
  radius: number;
  maxRadius: number;
  alpha: number;
  color: string;
}

export interface DialRenderState {
  scenario: ScenarioConfig;
  schedule: DailySchedule;
  metrics: DayMetrics;
  phaseOffset: number;
  socialJetLag: number;
  selectedToken: TokenId;
  draggingToken: TokenId | null;
  hoveredToken: TokenId | null;
  simulating: boolean;
  simHour: number;
  timeSec: number;
  isTitle: boolean;
  photons: PhotonParticle[];
  ripples: RipplePulse[];
}

/** Map 24h decimal hour to canvas radians: 12:00 top (-PI/2), 18:00 right (0), 00:00 bottom (PI/2), 06:00 left (PI) */
export function hourToAngle(hour: number): number {
  return ((wrapHour(hour) - 12) / 24) * Math.PI * 2 - Math.PI / 2;
}

/** Map canvas radians back to 24h decimal hour in [0, 24) */
export function angleToHour(angle: number): number {
  const norm = (angle + Math.PI / 2) / (Math.PI * 2);
  return wrapHour(norm * 24 + 12);
}

/** Smoothly interpolate daylight sky color around the 24-hour sunrise-to-starlight ring */
function getDaylightColor(hour: number, sunrise: number, sunset: number): string {
  const h = wrapHour(hour);
  const stops: [number, [number, number, number]][] = [
    [0.0, [18, 27, 58]],
    [Math.max(0.5, sunrise - 1.6), [22, 34, 72]],
    [sunrise - 0.5, [156, 76, 98]],
    [sunrise + 0.2, [246, 142, 86]],
    [sunrise + 1.3, [252, 188, 114]],
    [sunrise + 2.6, [92, 198, 245]],
    [12.0, [118, 218, 255]],
    [sunset - 2.3, [86, 186, 240]],
    [sunset - 0.9, [246, 158, 92]],
    [sunset + 0.1, [226, 102, 78]],
    [sunset + 1.2, [104, 58, 104]],
    [Math.min(23.5, sunset + 2.5), [22, 33, 70]],
    [24.0, [18, 27, 58]],
  ];

  for (let i = 0; i < stops.length - 1; i++) {
    const [h0, c0] = stops[i];
    const [h1, c1] = stops[i + 1];
    if (h >= h0 && h <= h1) {
      const t = h1 > h0 ? (h - h0) / (h1 - h0) : 0;
      return lerpRgb(c0, c1, t);
    }
  }
  return 'rgb(18,27,58)';
}

function lerpRgb(a: [number, number, number], b: [number, number, number], t: number): string {
  const k = Math.max(0, Math.min(1, t));
  const r = Math.round(a[0] + (b[0] - a[0]) * k);
  const g = Math.round(a[1] + (b[1] - a[1]) * k);
  const bl = Math.round(a[2] + (b[2] - a[2]) * k);
  return `rgb(${r},${g},${bl})`;
}

const TOKEN_META: Record<
  TokenId,
  { label: string; shortLabel: string; color: string; glow: string }
> = {
  light: {
    label: 'Morning Light',
    shortLabel: 'SUN',
    color: '#FFD166',
    glow: 'rgba(255, 209, 102, 0.55)',
  },
  meal: {
    label: 'Last Meal',
    shortLabel: 'MEAL',
    color: '#FB923C',
    glow: 'rgba(251, 146, 60, 0.5)',
  },
  caffeine: {
    label: 'Caffeine',
    shortLabel: 'CAF',
    color: '#34D399',
    glow: 'rgba(52, 211, 153, 0.5)',
  },
  phone: {
    label: 'Night Phone',
    shortLabel: 'PHONE',
    color: '#38BDF8',
    glow: 'rgba(56, 189, 248, 0.6)',
  },
};

interface StarPoint {
  x: number;
  y: number;
  r: number;
  phase: number;
}

export class DialRenderer {
  private stars: StarPoint[] = [];

  constructor() {
    // Deterministic decorative starfield
    let seed = 4219;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 85; i++) {
      this.stars.push({
        x: rand(),
        y: rand(),
        r: 0.7 + rand() * 1.4,
        phase: rand() * Math.PI * 2,
      });
    }
  }

  computeGeometry(width: number, height: number, dialCenterX: number, dialCenterY: number, maxRadius: number): DialGeometry {
    const outerR = Math.max(88, Math.min(maxRadius, Math.min(width, height) * 0.45));
    return {
      cx: dialCenterX,
      cy: dialCenterY,
      outerR,
      tokenR: outerR * 0.905,
      curveOuterR: outerR * 0.78,
      curveInnerR: outerR * 0.36,
      coreR: outerR * 0.31,
    };
  }

  getTokenPosition(geo: DialGeometry, hour: number): { x: number; y: number } {
    const a = hourToAngle(hour);
    return {
      x: geo.cx + Math.cos(a) * geo.tokenR,
      y: geo.cy + Math.sin(a) * geo.tokenR,
    };
  }

  hitTestToken(
    geo: DialGeometry,
    schedule: DailySchedule,
    px: number,
    py: number,
    hitRadius = 32,
  ): TokenId | null {
    const order: TokenId[] = ['light', 'caffeine', 'meal', 'phone'];
    let best: TokenId | null = null;
    let bestDist = hitRadius;
    for (const id of order) {
      const hour = this.getHourForToken(schedule, id);
      const pos = this.getTokenPosition(geo, hour);
      const d = Math.hypot(px - pos.x, py - pos.y);
      if (d < bestDist) {
        bestDist = d;
        best = id;
      }
    }
    return best;
  }

  getHourForToken(schedule: DailySchedule, id: TokenId): number {
    switch (id) {
      case 'light':
        return schedule.lightHour;
      case 'meal':
        return schedule.mealHour;
      case 'caffeine':
        return schedule.caffeineHour;
      case 'phone':
        return schedule.phoneHour;
    }
  }

  render(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    geo: DialGeometry,
    state: DialRenderState,
  ): void {
    const { cx, cy, outerR } = geo;

    // 1. Atmospheric sunrise-to-starlight background
    this.drawBackdrop(ctx, width, height, geo, state);

    // 2. Outer ambient glow & dial disc
    ctx.save();
    const dialBg = ctx.createRadialGradient(cx, cy, geo.coreR * 0.5, cx, cy, outerR * 1.15);
    dialBg.addColorStop(0, 'rgba(20, 30, 62, 0.94)');
    dialBg.addColorStop(0.68, 'rgba(13, 20, 42, 0.92)');
    dialBg.addColorStop(1, 'rgba(9, 14, 30, 0.0)');
    ctx.fillStyle = dialBg;
    ctx.beginPath();
    ctx.arc(cx, cy, outerR * 1.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 3. External Daylight Arc Ring (24h sunrise-to-starlight gradient)
    this.drawDaylightRing(ctx, geo, state.scenario);

    // 4. Target Cognitive Peak & Sleep Window brackets
    this.drawTargetArcs(ctx, geo, state.scenario);

    // 5. Subtle Horizon Line separating Day Sky (top) from Starlight Night (bottom)
    this.drawHorizonLine(ctx, geo, state.scenario);

    // 6. Biological Polar Curves (Cortisol, Melatonin, Adenosine, Caffeine Half-Life)
    this.drawBiologicalCurves(ctx, geo, state);

    // 7. 14-Hour Melatonin Horizon connector chord from Morning Light -> Melatonin Onset
    this.drawMelatoninHorizonChord(ctx, geo, state);

    // 8. 24-Hour Tick Marks & Numerals
    this.drawClockTicksAndLabels(ctx, geo);

    // 9. Active Photon Particles & SCN Ripple Pulses
    this.drawPhotonsAndRipples(ctx, geo, state);

    // 10. Live Simulation / Scrub Celestial Cursor
    if (state.simulating || state.isTitle) {
      this.drawCelestialCursor(ctx, geo, state);
    }

    // 11. Central SCN & Retinal Cell Medallion
    this.drawCentralSCN(ctx, geo, state);

    // 12. Interactive Schedule Tokens on the 24h track
    this.drawTokens(ctx, geo, state);
  }

  private drawBackdrop(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    geo: DialGeometry,
    state: DialRenderState,
  ): void {
    // Shift ambient sky subtly based on alignment & active simHour
    const activeHour = state.simulating || state.isTitle ? state.simHour : state.schedule.lightHour;
    const isDay = activeHour >= state.scenario.sunriseHour && activeHour <= state.scenario.sunsetHour;

    const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
    if (isDay && state.simulating) {
      bgGrad.addColorStop(0, '#10213E');
      bgGrad.addColorStop(0.5, '#132445');
      bgGrad.addColorStop(1, '#0B1328');
    } else {
      bgGrad.addColorStop(0, '#0C142B');
      bgGrad.addColorStop(0.55, '#111B36');
      bgGrad.addColorStop(1, '#090E1F');
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Warm sunrise horizon glow on left, soft starlight indigo on right
    const warmGlow = ctx.createRadialGradient(
      geo.cx - geo.outerR * 0.75,
      geo.cy - geo.outerR * 0.25,
      10,
      geo.cx - geo.outerR * 0.5,
      geo.cy,
      geo.outerR * 1.45,
    );
    warmGlow.addColorStop(0, 'rgba(248, 152, 92, 0.14)');
    warmGlow.addColorStop(0.5, 'rgba(248, 152, 92, 0.04)');
    warmGlow.addColorStop(1, 'rgba(248, 152, 92, 0)');
    ctx.fillStyle = warmGlow;
    ctx.fillRect(0, 0, width, height);

    const melGlow = ctx.createRadialGradient(
      geo.cx + geo.outerR * 0.65,
      geo.cy + geo.outerR * 0.45,
      10,
      geo.cx + geo.outerR * 0.45,
      geo.cy + geo.outerR * 0.3,
      geo.outerR * 1.3,
    );
    melGlow.addColorStop(0, 'rgba(139, 122, 255, 0.13)');
    melGlow.addColorStop(1, 'rgba(139, 122, 255, 0)');
    ctx.fillStyle = melGlow;
    ctx.fillRect(0, 0, width, height);

    // Twinkling vector stars
    for (const s of this.stars) {
      const twinkle = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(state.timeSec * 1.6 + s.phase));
      ctx.fillStyle = `rgba(226, 236, 255, ${(twinkle * 0.45).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(s.x * width, s.y * height, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawDaylightRing(
    ctx: CanvasRenderingContext2D,
    geo: DialGeometry,
    scenario: ScenarioConfig,
  ): void {
    const segments = 96;
    const ringThickness = Math.max(12, geo.outerR * 0.085);
    const midR = geo.outerR - ringThickness * 0.5;

    ctx.save();
    ctx.lineCap = 'butt';
    ctx.lineWidth = ringThickness;
    for (let i = 0; i < segments; i++) {
      const h0 = (i / segments) * 24;
      const h1 = ((i + 1.15) / segments) * 24;
      const a0 = hourToAngle(h0);
      const a1 = hourToAngle(h1);
      ctx.strokeStyle = getDaylightColor(h0, scenario.sunriseHour, scenario.sunsetHour);
      ctx.beginPath();
      ctx.arc(geo.cx, geo.cy, midR, a0, a1);
      ctx.stroke();
    }

    // Crisp outer & inner rim highlights
    ctx.strokeStyle = 'rgba(255, 244, 224, 0.22)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(geo.cx, geo.cy, geo.outerR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(geo.cx, geo.cy, geo.outerR - ringThickness, 0, Math.PI * 2);
    ctx.stroke();

    // Subtle track guide for draggable tokens
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.arc(geo.cx, geo.cy, geo.tokenR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  private drawTargetArcs(
    ctx: CanvasRenderingContext2D,
    geo: DialGeometry,
    scenario: ScenarioConfig,
  ): void {
    const r = geo.outerR + Math.max(7, geo.outerR * 0.042);

    ctx.save();
    // Target Peak Cognitive Window (Gold)
    const p0 = hourToAngle(scenario.targetPeakStart);
    const p1 = hourToAngle(scenario.targetPeakEnd);
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.85)';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(geo.cx, geo.cy, r, p0, p1);
    ctx.stroke();

    // Target Sleep Window (Soft Melatonin Lavender)
    const s0 = hourToAngle(scenario.targetSleepStart);
    const s1 = hourToAngle(scenario.targetSleepEnd);
    ctx.strokeStyle = 'rgba(168, 155, 255, 0.72)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(geo.cx, geo.cy, r, s0, s1);
    ctx.stroke();

    // Concise arc labels
    const fontSize = Math.max(10, Math.round(geo.outerR * 0.052));
    ctx.font = `700 ${fontSize}px "SpaceMono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const peakMid = hourToAngle((scenario.targetPeakStart + scenario.targetPeakEnd) * 0.5);
    ctx.fillStyle = '#FFD166';
    ctx.fillText(
      'PEAK FOCUS',
      geo.cx + Math.cos(peakMid) * (r + fontSize * 1.1),
      geo.cy + Math.sin(peakMid) * (r + fontSize * 1.1),
    );

    const sleepMid = hourToAngle(wrapHour(scenario.targetSleepStart + forwardHours(scenario.targetSleepEnd, scenario.targetSleepStart) * 0.5));
    ctx.fillStyle = '#B8ADFF';
    ctx.fillText(
      'TARGET SLEEP',
      geo.cx + Math.cos(sleepMid) * (r + fontSize * 1.1),
      geo.cy + Math.sin(sleepMid) * (r + fontSize * 1.1),
    );
    ctx.restore();
  }

  private drawHorizonLine(
    ctx: CanvasRenderingContext2D,
    geo: DialGeometry,
    scenario: ScenarioConfig,
  ): void {
    const aRise = hourToAngle(scenario.sunriseHour);
    const aSet = hourToAngle(scenario.sunsetHour);
    const r = geo.outerR * 0.83;

    ctx.save();
    const x1 = geo.cx + Math.cos(aRise) * r;
    const y1 = geo.cy + Math.sin(aRise) * r;
    const x2 = geo.cx + Math.cos(aSet) * r;
    const y2 = geo.cy + Math.sin(aSet) * r;

    const grad = ctx.createLinearGradient(x1, y1, x2, y2);
    grad.addColorStop(0, 'rgba(255, 180, 110, 0.45)');
    grad.addColorStop(0.5, 'rgba(255, 255, 255, 0.08)');
    grad.addColorStop(1, 'rgba(232, 122, 72, 0.45)');

    ctx.strokeStyle = grad;
    ctx.lineWidth = 1.25;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  private drawBiologicalCurves(
    ctx: CanvasRenderingContext2D,
    geo: DialGeometry,
    state: DialRenderState,
  ): void {
    const { samples } = state.metrics;
    const span = geo.curveOuterR - geo.curveInnerR;

    // Reference concentric grid rings
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.07)';
    ctx.lineWidth = 1;
    for (const frac of [0.25, 0.55, 0.85]) {
      ctx.beginPath();
      ctx.arc(geo.cx, geo.cy, geo.curveInnerR + span * frac, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 1. Cortisol Alertness Polar Wave (Warm Gold)
    this.drawPolarAreaCurve(
      ctx,
      geo,
      samples,
      (s) => s.cortisol,
      'rgba(255, 209, 102, 0.22)',
      'rgba(255, 209, 102, 0.92)',
      2.2,
    );

    // 2. Melatonin Horizon Polar Wave (Twilight Violet)
    this.drawPolarAreaCurve(
      ctx,
      geo,
      samples,
      (s) => s.melatonin,
      'rgba(146, 132, 255, 0.28)',
      'rgba(176, 165, 255, 0.95)',
      2.4,
    );

    // 3. Adenosine Sleep Pressure (Soft Coral Dashed Curve)
    ctx.beginPath();
    for (let i = 0; i <= samples.length; i++) {
      const s = samples[i % samples.length];
      const a = hourToAngle(s.hour);
      const r = geo.curveInnerR + span * (0.08 + s.adenosine * 0.72);
      const x = geo.cx + Math.cos(a) * r;
      const y = geo.cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.strokeStyle = 'rgba(244, 140, 95, 0.58)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([4, 4]);
    ctx.stroke();
    ctx.setLineDash([]);

    // 4. Caffeine 5.5h Half-Life Decay Arc
    if (state.schedule.caffeineEnabled) {
      this.drawCaffeineDecayArc(ctx, geo, state);
    }

    ctx.restore();
  }

  private drawPolarAreaCurve(
    ctx: CanvasRenderingContext2D,
    geo: DialGeometry,
    samples: DayMetrics['samples'],
    selector: (s: DayMetrics['samples'][number]) => number,
    fillStyle: string,
    strokeStyle: string,
    lineWidth: number,
  ): void {
    const span = geo.curveOuterR - geo.curveInnerR;

    ctx.beginPath();
    for (let i = 0; i <= samples.length; i++) {
      const s = samples[i % samples.length];
      const a = hourToAngle(s.hour);
      const r = geo.curveInnerR + span * (0.06 + selector(s) * 0.9);
      const x = geo.cx + Math.cos(a) * r;
      const y = geo.cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = fillStyle;
    ctx.fill();
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }

  private drawCaffeineDecayArc(
    ctx: CanvasRenderingContext2D,
    geo: DialGeometry,
    state: DialRenderState,
  ): void {
    const startH = state.schedule.caffeineHour;
    const melOnset = state.metrics.melatoninOnsetHour;
    const arcR = geo.curveOuterR + (geo.tokenR - geo.curveOuterR) * 0.36;
    const steps = 44;
    const maxHours = 13.5;

    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 0; i < steps; i++) {
      const dt0 = (i / steps) * maxHours;
      const dt1 = ((i + 1) / steps) * maxHours;
      const conc = Math.pow(0.5, dt0 / CAFFEINE_HALF_LIFE_HOURS);
      if (conc < 0.08) break;

      const h0 = wrapHour(startH + dt0);
      const h1 = wrapHour(startH + dt1);
      const a0 = hourToAngle(h0);
      const a1 = hourToAngle(h1);

      // Highlight overlap with melatonin onset window in coral-red warning!
      const distPastMel = forwardHours(h0, melOnset);
      const overlapsMelatonin = distPastMel >= 0 && distPastMel <= 7.5 && conc >= 0.18;

      ctx.strokeStyle = overlapsMelatonin
        ? `rgba(251, 113, 133, ${(0.35 + conc * 0.65).toFixed(2)})`
        : `rgba(52, 211, 153, ${(0.25 + conc * 0.7).toFixed(2)})`;
      ctx.lineWidth = Math.max(2, conc * 7.5);
      ctx.beginPath();
      ctx.arc(geo.cx, geo.cy, arcR, a0, a1);
      ctx.stroke();
    }

    // Draw subtle "50%" half-life tick at +5.5h
    const halfAngle = hourToAngle(startH + CAFFEINE_HALF_LIFE_HOURS);
    const tx = geo.cx + Math.cos(halfAngle) * arcR;
    const ty = geo.cy + Math.sin(halfAngle) * arcR;
    ctx.fillStyle = '#34D399';
    ctx.beginPath();
    ctx.arc(tx, ty, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawMelatoninHorizonChord(
    ctx: CanvasRenderingContext2D,
    geo: DialGeometry,
    state: DialRenderState,
  ): void {
    const aLight = hourToAngle(state.schedule.lightHour);
    const aMel = hourToAngle(state.metrics.melatoninOnsetHour);
    const r = geo.curveOuterR * 0.98;

    const x1 = geo.cx + Math.cos(aLight) * r;
    const y1 = geo.cy + Math.sin(aLight) * r;
    const x2 = geo.cx + Math.cos(aMel) * r;
    const y2 = geo.cy + Math.sin(aMel) * r;

    ctx.save();
    // Glowing marker dot at exact Melatonin Onset on the inner ring
    ctx.strokeStyle = 'rgba(168, 155, 255, 0.35)';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([3, 5]);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(geo.cx, geo.cy, x2, y2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Melatonin Horizon indicator pip
    ctx.fillStyle = '#B8ADFF';
    ctx.shadowColor = 'rgba(168, 155, 255, 0.85)';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(x2, y2, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Label melatonin onset time neatly
    const labelR = r - 18;
    const lx = geo.cx + Math.cos(aMel) * labelR;
    const ly = geo.cy + Math.sin(aMel) * labelR;
    const fs = Math.max(9, Math.round(geo.outerR * 0.048));
    ctx.font = `700 ${fs}px "SpaceMono", monospace`;
    ctx.fillStyle = '#D8D2FF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`MEL ${formatHour24(state.metrics.melatoninOnsetHour)}`, lx, ly);
    ctx.restore();
  }

  private drawClockTicksAndLabels(ctx: CanvasRenderingContext2D, geo: DialGeometry): void {
    const tickOuter = geo.outerR - Math.max(12, geo.outerR * 0.085);
    const fontSize = Math.max(10, Math.round(geo.outerR * 0.056));

    ctx.save();
    ctx.font = `700 ${fontSize}px "SpaceMono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let h = 0; h < 24; h++) {
      const a = hourToAngle(h);
      const isMajor = h % 3 === 0;
      const len = isMajor ? 8 : 4;
      const x1 = geo.cx + Math.cos(a) * tickOuter;
      const y1 = geo.cy + Math.sin(a) * tickOuter;
      const x2 = geo.cx + Math.cos(a) * (tickOuter - len);
      const y2 = geo.cy + Math.sin(a) * (tickOuter - len);

      ctx.strokeStyle = isMajor ? 'rgba(255, 245, 230, 0.55)' : 'rgba(255, 255, 255, 0.22)';
      ctx.lineWidth = isMajor ? 1.6 : 1;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      if (isMajor) {
        const lr = tickOuter - 18;
        const lx = geo.cx + Math.cos(a) * lr;
        const ly = geo.cy + Math.sin(a) * lr;
        ctx.fillStyle =
          h === 12
            ? '#FFF2C6'
            : h === 0
              ? '#B8ADFF'
              : h === 6 || h === 18
                ? '#FFB87A'
                : 'rgba(226, 234, 255, 0.72)';
        ctx.fillText(String(h).padStart(2, '0'), lx, ly);
      }
    }
    ctx.restore();
  }

  private drawPhotonsAndRipples(
    ctx: CanvasRenderingContext2D,
    geo: DialGeometry,
    state: DialRenderState,
  ): void {
    ctx.save();
    for (const r of state.ripples) {
      ctx.strokeStyle = r.color;
      ctx.globalAlpha = Math.max(0, r.alpha);
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(geo.cx, geo.cy, r.radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    for (const p of state.photons) {
      if (p.progress < 0) continue;
      const x = p.x + (p.tx - p.x) * p.progress;
      const y = p.y + (p.ty - p.y) * p.progress;
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(x, y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.shadowBlur = 0;
    ctx.restore();
  }

  private drawCelestialCursor(
    ctx: CanvasRenderingContext2D,
    geo: DialGeometry,
    state: DialRenderState,
  ): void {
    const a = hourToAngle(state.simHour);
    const xOuter = geo.cx + Math.cos(a) * geo.outerR;
    const yOuter = geo.cy + Math.sin(a) * geo.outerR;
    const xInner = geo.cx + Math.cos(a) * geo.coreR;
    const yInner = geo.cy + Math.sin(a) * geo.coreR;

    const isDay =
      state.simHour >= state.scenario.sunriseHour &&
      state.simHour <= state.scenario.sunsetHour;

    ctx.save();
    ctx.strokeStyle = isDay ? 'rgba(255, 224, 130, 0.55)' : 'rgba(176, 165, 255, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(xInner, yInner);
    ctx.lineTo(xOuter, yOuter);
    ctx.stroke();

    // Glowing orb on outer rim
    const orbColor = isDay ? '#FFE082' : '#C4B5FD';
    ctx.fillStyle = orbColor;
    ctx.shadowColor = orbColor;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(xOuter, yOuter, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.restore();
  }

  private drawCentralSCN(
    ctx: CanvasRenderingContext2D,
    geo: DialGeometry,
    state: DialRenderState,
  ): void {
    const { cx, cy, coreR } = geo;
    const activeHour = state.simulating || state.isTitle
      ? state.simHour
      : this.getHourForToken(state.schedule, state.selectedToken);

    const sampleIdx = Math.floor((wrapHour(activeHour) / 24) * state.metrics.samples.length) % state.metrics.samples.length;
    const activeSample = state.metrics.samples[sampleIdx];
    const phaseInfo = getBiologicalPhaseLabel(activeSample);

    ctx.save();
    // Core dark glass disc
    const coreGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, coreR);
    coreGrad.addColorStop(0, '#1C2A52');
    coreGrad.addColorStop(1, '#0D152C');
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, coreR, 0, Math.PI * 2);
    ctx.fill();

    // Alignment ring around the SCN core
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, coreR - 2, 0, Math.PI * 2);
    ctx.stroke();

    const alignArc = (state.metrics.alignmentPct / 100) * Math.PI * 2;
    ctx.strokeStyle =
      state.metrics.alignmentPct >= 80
        ? '#34D399'
        : state.metrics.alignmentPct >= 60
          ? '#FFD166'
          : '#FB7185';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, coreR - 2, -Math.PI / 2, -Math.PI / 2 + alignArc);
    ctx.stroke();

    // Subtle stylized retinal eye / SCN wave motif behind text
    ctx.strokeStyle = 'rgba(130, 210, 255, 0.16)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(cx, cy, coreR * 0.68, coreR * 0.38, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Central Time Readout
    const timeSize = Math.max(15, Math.round(coreR * 0.34));
    ctx.font = `700 ${timeSize}px "SpaceMono", monospace`;
    ctx.fillStyle = '#F8FAFC';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(formatHour24(activeHour), cx, cy - coreR * 0.14);

    // Biological Phase Label
    const subSize = Math.max(9, Math.round(coreR * 0.155));
    ctx.font = `600 ${subSize}px "VarelaRound", sans-serif`;
    ctx.fillStyle = phaseInfo.color;
    ctx.fillText(phaseInfo.label, cx, cy + coreR * 0.18);

    // SCN Phase Offset pill
    const badgeSize = Math.max(9, Math.round(coreR * 0.15));
    ctx.font = `700 ${badgeSize}px "SpaceMono", monospace`;
    const offsetStr = `SCN ${formatPhaseOffset(state.metrics.nextPhaseOffset)}`;
    ctx.fillStyle =
      Math.abs(state.metrics.nextPhaseOffset) <= 0.75
        ? '#34D399'
        : Math.abs(state.metrics.nextPhaseOffset) <= 2.0
          ? '#FFD166'
          : '#FB7185';
    ctx.fillText(offsetStr, cx, cy + coreR * 0.46);

    ctx.restore();
  }

  private drawTokens(
    ctx: CanvasRenderingContext2D,
    geo: DialGeometry,
    state: DialRenderState,
  ): void {
    const order: TokenId[] = ['meal', 'caffeine', 'phone', 'light'];

    for (const id of order) {
      const enabled =
        id === 'caffeine'
          ? state.schedule.caffeineEnabled
          : id === 'phone'
            ? state.schedule.phoneEnabled
            : true;

      const hour = this.getHourForToken(state.schedule, id);
      const pos = this.getTokenPosition(geo, hour);
      const meta = TOKEN_META[id];
      const isSelected = state.selectedToken === id && !state.isTitle;
      const isDragging = state.draggingToken === id;
      const isHovered = state.hoveredToken === id;

      const baseR = Math.max(15, Math.min(22, geo.outerR * 0.088));
      const r = isDragging ? baseR * 1.18 : isSelected || isHovered ? baseR * 1.08 : baseR;

      ctx.save();
      ctx.globalAlpha = enabled ? 1.0 : 0.42;

      // Warning halo for active Midnight Phone in night window
      const phoneHazardActive =
        id === 'phone' && enabled && Math.abs(signedHourDiff(hour, 0)) <= 4.0;
      if (phoneHazardActive) {
        const pulse = 0.5 + 0.5 * Math.sin(state.timeSec * 5.2);
        ctx.strokeStyle = `rgba(56, 189, 248, ${(0.4 + pulse * 0.5).toFixed(2)})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, r + 5 + pulse * 4, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Selection ring
      if (isSelected) {
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, r + 4.5, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Medallion body
      ctx.shadowColor = enabled ? meta.glow : 'transparent';
      ctx.shadowBlur = isDragging ? 18 : 10;
      ctx.fillStyle = '#121C38';
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      ctx.strokeStyle = enabled ? meta.color : '#64748B';
      ctx.lineWidth = 2.6;
      ctx.stroke();

      // Crisp vector icon inside medallion
      this.drawTokenIcon(ctx, id, pos.x, pos.y, r * 0.52, enabled ? meta.color : '#94A3B8');

      // Time pill on selected/dragging token
      if (isSelected || isDragging) {
        const label = enabled ? `${meta.shortLabel} ${formatHour24(hour)}` : `${meta.shortLabel} OFF`;
        ctx.font = `700 11px "SpaceMono", monospace`;
        const w = ctx.measureText(label).width + 12;
        const h = 20;
        const angle = hourToAngle(hour);
        const offsetDist = r + 18;
        const px = pos.x + Math.cos(angle) * offsetDist;
        const py = pos.y + Math.sin(angle) * offsetDist;

        ctx.fillStyle = 'rgba(11, 18, 38, 0.92)';
        ctx.strokeStyle = enabled ? meta.color : '#64748B';
        ctx.lineWidth = 1.2;
        this.roundRect(ctx, px - w / 2, py - h / 2, w, h, 6);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#F8FAFC';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, px, py + 0.5);
      }

      ctx.restore();
    }
  }

  private drawTokenIcon(
    ctx: CanvasRenderingContext2D,
    id: TokenId,
    x: number,
    y: number,
    s: number,
    color: string,
  ): void {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (id === 'light') {
      // Sunburst icon
      ctx.beginPath();
      ctx.arc(x, y, s * 0.48, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(a) * s * 0.72, y + Math.sin(a) * s * 0.72);
        ctx.lineTo(x + Math.cos(a) * s * 1.05, y + Math.sin(a) * s * 1.05);
        ctx.stroke();
      }
    } else if (id === 'meal') {
      // Bowl with warm steam
      ctx.beginPath();
      ctx.arc(x, y + s * 0.1, s * 0.78, 0, Math.PI, false);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x - s * 0.85, y + s * 0.1);
      ctx.lineTo(x + s * 0.85, y + s * 0.1);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x - s * 0.25, y - s * 0.25);
      ctx.lineTo(x - s * 0.25, y - s * 0.65);
      ctx.moveTo(x + s * 0.25, y - s * 0.25);
      ctx.lineTo(x + s * 0.25, y - s * 0.65);
      ctx.stroke();
    } else if (id === 'caffeine') {
      // Coffee mug
      ctx.strokeRect(x - s * 0.55, y - s * 0.35, s * 0.9, s * 0.95);
      ctx.beginPath();
      ctx.arc(x + s * 0.38, y + s * 0.08, s * 0.32, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x - s * 0.25, y - s * 0.62);
      ctx.lineTo(x - s * 0.1, y - s * 0.92);
      ctx.moveTo(x + s * 0.15, y - s * 0.62);
      ctx.lineTo(x + s * 0.3, y - s * 0.92);
      ctx.stroke();
    } else {
      // Smartphone screen
      this.roundRect(ctx, x - s * 0.48, y - s * 0.78, s * 0.96, s * 1.56, 2.5);
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.globalAlpha *= 0.45;
      ctx.fillRect(x - s * 0.32, y - s * 0.52, s * 0.64, s * 0.92);
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.arc(x, y + s * 0.56, 1.3, 0, Math.PI * 2);
      ctx.fill();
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
