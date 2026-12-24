import { GesturePoint, UnitType } from './types';

export interface GestureResult {
  kind: 'tap' | 'gesture';
  unit?: UnitType;
  label?: string;
  centerX: number;
  centerY: number;
}

/**
 * Classifies a player's drawn stroke into one of the four immune summoning gestures:
 * - Circle / Loop      -> macrophage
 * - Zigzag / Lightning -> neutrophil
 * - Triangle / V       -> antibody
 * - Wave / S-curve     -> treg
 */
export function classifyGesture(points: GesturePoint[]): GestureResult {
  if (points.length === 0) {
    return { kind: 'tap', centerX: 0, centerY: 0 };
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let totalLen = 0;

  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
    if (i > 0) {
      totalLen += Math.hypot(p.x - points[i - 1].x, p.y - points[i - 1].y);
    }
  }

  const centerX = (minX + maxX) * 0.5;
  const centerY = (minY + maxY) * 0.5;
  const width = Math.max(1, maxX - minX);
  const height = Math.max(1, maxY - minY);
  const diag = Math.hypot(width, height);

  // Short stroke -> treat as direct tap/click
  if (totalLen < 28 || diag < 18 || points.length < 4) {
    return { kind: 'tap', centerX: points[0].x, centerY: points[0].y };
  }

  // Resample to 28 evenly spaced points for reliable shape analysis
  const resampled = resamplePoints(points, 28);
  const first = resampled[0];
  const last = resampled[resampled.length - 1];
  const endDist = Math.hypot(last.x - first.x, last.y - first.y);
  const closureRatio = endDist / Math.max(1, diag);

  // Count sharp direction turns and total signed winding angle
  let totalSignedTurn = 0;
  let sharpCorners = 0;
  let xReversals = 0;
  let yReversals = 0;
  let prevDxSign = 0;
  let prevDySign = 0;

  for (let i = 1; i < resampled.length - 1; i++) {
    const v1x = resampled[i].x - resampled[i - 1].x;
    const v1y = resampled[i].y - resampled[i - 1].y;
    const v2x = resampled[i + 1].x - resampled[i].x;
    const v2y = resampled[i + 1].y - resampled[i].y;

    const a1 = Math.atan2(v1y, v1x);
    const a2 = Math.atan2(v2y, v2x);
    let diff = a2 - a1;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    totalSignedTurn += diff;

    if (Math.abs(diff) > 0.72) {
      sharpCorners++;
    }

    const dxSign = Math.abs(v1x) > 1.2 ? Math.sign(v1x) : 0;
    const dySign = Math.abs(v1y) > 1.2 ? Math.sign(v1y) : 0;
    if (dxSign !== 0 && prevDxSign !== 0 && dxSign !== prevDxSign) xReversals++;
    if (dySign !== 0 && prevDySign !== 0 && dySign !== prevDySign) yReversals++;
    if (dxSign !== 0) prevDxSign = dxSign;
    if (dySign !== 0) prevDySign = dySign;
  }

  const absWinding = Math.abs(totalSignedTurn);

  // Check radial variance from centroid (circles have consistent radius)
  let meanR = 0;
  const radii: number[] = [];
  for (const p of resampled) {
    const r = Math.hypot(p.x - centerX, p.y - centerY);
    radii.push(r);
    meanR += r;
  }
  meanR /= resampled.length;
  let varR = 0;
  for (const r of radii) {
    const d = r - meanR;
    varR += d * d;
  }
  const radialCV = Math.sqrt(varR / resampled.length) / Math.max(1, meanR);

  // 1) Closed or nearly-closed shape -> distinguish Circle vs Triangle
  if (closureRatio < 0.52 && absWinding > Math.PI * 1.15) {
    if (sharpCorners >= 2 && radialCV > 0.19) {
      return { kind: 'gesture', unit: 'antibody', label: '△ ANTIBODY', centerX, centerY };
    }
    return { kind: 'gesture', unit: 'macrophage', label: '○ MACROPHAGE', centerX, centerY };
  }

  // 2) Horizontal Wave / S-curve -> Regulatory T-Cell
  // Wide horizontal travel with gentle vertical oscillation (or smooth S)
  if (width > height * 1.35 && yReversals >= 1 && xReversals <= 1 && sharpCorners <= 2) {
    return { kind: 'gesture', unit: 'treg', label: '∿ REG T-CELL', centerX, centerY };
  }

  // 3) Zigzag / Lightning -> Neutrophil
  // Multiple direction reversals or sharp corners
  if ((xReversals >= 2 || (xReversals >= 1 && yReversals >= 2)) || sharpCorners >= 3) {
    return { kind: 'gesture', unit: 'neutrophil', label: '⚡ NEUTROPHIL', centerX, centerY };
  }

  // 4) Open V / Chevron / Caret -> Antibody / B-Cell
  if ((yReversals === 1 && height > width * 0.45) || sharpCorners === 1 || sharpCorners === 2) {
    return { kind: 'gesture', unit: 'antibody', label: '△ ANTIBODY', centerX, centerY };
  }

  // 5) Smooth horizontal line/wave fallback -> Treg
  if (width > height * 1.2) {
    return { kind: 'gesture', unit: 'treg', label: '∿ REG T-CELL', centerX, centerY };
  }

  // 6) Curving arc fallback -> Macrophage
  if (absWinding > Math.PI * 0.85) {
    return { kind: 'gesture', unit: 'macrophage', label: '○ MACROPHAGE', centerX, centerY };
  }

  return { kind: 'gesture', unit: 'neutrophil', label: '⚡ NEUTROPHIL', centerX, centerY };
}

function resamplePoints(points: GesturePoint[], n: number): GesturePoint[] {
  if (points.length <= 2) return points;
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    total += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
  }
  if (total < 1e-3) return [points[0]];

  const step = total / (n - 1);
  const out: GesturePoint[] = [points[0]];
  let accum = 0;
  let prev = points[0];

  for (let i = 1; i < points.length; i++) {
    const curr = points[i];
    let seg = Math.hypot(curr.x - prev.x, curr.y - prev.y);
    while (accum + seg >= step && out.length < n) {
      const remain = step - accum;
      const t = seg > 1e-5 ? remain / seg : 0;
      const nx = prev.x + (curr.x - prev.x) * t;
      const ny = prev.y + (curr.y - prev.y) * t;
      const nt = prev.t + (curr.t - prev.t) * t;
      const np: GesturePoint = { x: nx, y: ny, t: nt };
      out.push(np);
      prev = np;
      seg = Math.hypot(curr.x - prev.x, curr.y - prev.y);
      accum = 0;
    }
    accum += seg;
    prev = curr;
  }

  while (out.length < n) {
    out.push(points[points.length - 1]);
  }
  return out;
}
