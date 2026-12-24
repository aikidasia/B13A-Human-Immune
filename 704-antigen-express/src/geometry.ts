import { HUBS, VESSEL_SEGMENTS } from './config';
import type { BranchId, VesselSegment } from './types';

export interface SegmentProjection {
  dist: number;
  t: number;
  cx: number;
  cy: number;
  dirX: number;
  dirY: number;
  length: number;
}

export function projectToSegment(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number
): SegmentProjection {
  const vx = bx - ax;
  const vy = by - ay;
  const lenSq = vx * vx + vy * vy;
  const length = Math.sqrt(lenSq) || 1;
  let t = ((px - ax) * vx + (py - ay) * vy) / (lenSq || 1);
  if (t < 0) t = 0;
  else if (t > 1) t = 1;
  const cx = ax + vx * t;
  const cy = ay + vy * t;
  const dx = px - cx;
  const dy = py - cy;
  return {
    dist: Math.sqrt(dx * dx + dy * dy),
    t,
    cx,
    cy,
    dirX: vx / length,
    dirY: vy / length,
    length,
  };
}

/**
 * Keeps an entity smoothly inside the union of all hub chambers and lymphatic vessels,
 * while pushing it gently out of any active inflammation roadblock segment.
 */
export function constrainToNetwork(
  x: number,
  y: number,
  entityRadius: number,
  blockedSegmentIds: ReadonlySet<string>
): { x: number; y: number; hitWall: boolean; hitBlock: boolean } {
  let px = x;
  let py = y;
  let hitBlock = false;

  // 1. Push out of active inflammation roadblock cores (middle 46% of blocked segment)
  for (const seg of VESSEL_SEGMENTS) {
    if (!blockedSegmentIds.has(seg.id)) continue;
    const midX = (seg.ax + seg.bx) * 0.5;
    const midY = (seg.ay + seg.by) * 0.5;
    const blockRadius = seg.width * 0.58 + entityRadius;
    const dx = px - midX;
    const dy = py - midY;
    const d = Math.hypot(dx, dy);
    if (d < blockRadius) {
      hitBlock = true;
      const push = blockRadius - d + 1.5;
      if (d > 0.001) {
        px += (dx / d) * push;
        py += (dy / d) * push;
      } else {
        // Push toward start of segment
        const vx = seg.ax - seg.bx;
        const vy = seg.ay - seg.by;
        const vl = Math.hypot(vx, vy) || 1;
        px += (vx / vl) * push;
        py += (vy / vl) * push;
      }
    }
  }

  // 2. Check signed distance to union of hubs + vessel capsules (negative = inside)
  let bestSignedDist = Infinity;
  let bestSnapX = px;
  let bestSnapY = py;

  for (const hub of HUBS) {
    const dx = px - hub.x;
    const dy = py - hub.y;
    const d = Math.hypot(dx, dy);
    const maxR = Math.max(12, hub.radius - entityRadius);
    const signed = d - maxR;
    if (signed <= 0) {
      return { x: px, y: py, hitWall: false, hitBlock };
    }
    if (signed < bestSignedDist) {
      bestSignedDist = signed;
      const scale = d > 0.001 ? maxR / d : 0;
      bestSnapX = hub.x + dx * scale;
      bestSnapY = hub.y + dy * scale;
    }
  }

  for (const seg of VESSEL_SEGMENTS) {
    const proj = projectToSegment(px, py, seg.ax, seg.ay, seg.bx, seg.by);
    const maxR = Math.max(12, seg.width * 0.5 - entityRadius);
    const signed = proj.dist - maxR;
    if (signed <= 0) {
      return { x: px, y: py, hitWall: false, hitBlock };
    }
    if (signed < bestSignedDist) {
      bestSignedDist = signed;
      const dx = px - proj.cx;
      const dy = py - proj.cy;
      const scale = proj.dist > 0.001 ? maxR / proj.dist : 0;
      bestSnapX = proj.cx + dx * scale;
      bestSnapY = proj.cy + dy * scale;
    }
  }

  return { x: bestSnapX, y: bestSnapY, hitWall: true, hitBlock };
}

/**
 * Samples the directional lymph-vessel current and fluid surge boost at (x, y).
 */
export function sampleFlowAt(
  x: number,
  y: number,
  surgeBranch: BranchId | null,
  surgeBoostMult: number
): { fx: number; fy: number; inSurge: boolean; segment: VesselSegment | null } {
  let bestSeg: VesselSegment | null = null;
  let bestDist = Infinity;
  let bestDirX = 0;
  let bestDirY = 0;

  for (const seg of VESSEL_SEGMENTS) {
    const proj = projectToSegment(x, pyOrZero(y), seg.ax, seg.ay, seg.bx, seg.by);
    if (proj.dist <= seg.width * 0.56 && proj.dist < bestDist) {
      bestDist = proj.dist;
      bestSeg = seg;
      bestDirX = proj.dirX;
      bestDirY = proj.dirY;
    }
  }

  if (!bestSeg) {
    return { fx: 0, fy: 0, inSurge: false, segment: null };
  }

  const inSurge = surgeBranch !== null && bestSeg.branch === surgeBranch;
  const speed = inSurge
    ? Math.abs(bestSeg.flowSpeed) * surgeBoostMult
    : bestSeg.flowSpeed;
  const sign = inSurge ? 1 : Math.sign(bestSeg.flowSpeed) || 1;
  return {
    fx: bestDirX * Math.abs(speed) * sign,
    fy: bestDirY * Math.abs(speed) * sign,
    inSurge,
    segment: bestSeg,
  };
}

function pyOrZero(v: number): number {
  return Number.isFinite(v) ? v : 0;
}
