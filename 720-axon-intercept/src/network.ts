import { AxonNode, AxonSegment } from './types';

export const MAX_AXON_DISTANCE_MM = 800;

export const AXON_NODES: readonly AxonNode[] = [
  { id: 0, label: 'Entry Site', nx: 0.08, ny: 0.5, distanceMm: 800, kind: 'entry' },
  { id: 1, label: 'Dorsal I', nx: 0.25, ny: 0.27, distanceMm: 630, kind: 'peripheral' },
  { id: 2, label: 'Dorsal II', nx: 0.44, ny: 0.27, distanceMm: 465, kind: 'peripheral' },
  { id: 3, label: 'Ventral I', nx: 0.25, ny: 0.73, distanceMm: 630, kind: 'peripheral' },
  { id: 4, label: 'Ventral II', nx: 0.44, ny: 0.73, distanceMm: 465, kind: 'peripheral' },
  { id: 5, label: 'Spinal Ganglion', nx: 0.61, ny: 0.5, distanceMm: 310, kind: 'ganglion' },
  { id: 6, label: 'Cervical Tract', nx: 0.76, ny: 0.5, distanceMm: 155, kind: 'spinal' },
  { id: 7, label: 'CNS / BBB', nx: 0.91, ny: 0.5, distanceMm: 0, kind: 'cns' },
];

export interface SegmentBlueprint {
  id: number;
  name: string;
  from: number;
  to: number;
}

export const SEGMENT_BLUEPRINTS: readonly SegmentBlueprint[] = [
  { id: 0, name: 'Dorsal Entry Axon', from: 0, to: 1 },
  { id: 1, name: 'Dorsal Mid Axon', from: 1, to: 2 },
  { id: 2, name: 'Dorsal Ganglion Link', from: 2, to: 5 },
  { id: 3, name: 'Ventral Entry Axon', from: 0, to: 3 },
  { id: 4, name: 'Ventral Mid Axon', from: 3, to: 4 },
  { id: 5, name: 'Ventral Ganglion Link', from: 4, to: 5 },
  { id: 6, name: 'Spinal Ascending Tract', from: 5, to: 6 },
  { id: 7, name: 'Blood-Brain Approach', from: 6, to: 7 },
];

export function createInitialSegments(): AxonSegment[] {
  return SEGMENT_BLUEPRINTS.map((bp) => ({
    id: bp.id,
    name: bp.name,
    from: bp.from,
    to: bp.to,
    igTimer: 0,
    debrisTimer: 0,
    hotspotTimer: 0,
    glialTimer: 0,
  }));
}

export function getNextSegmentIds(segmentId: number): number[] {
  const seg = SEGMENT_BLUEPRINTS[segmentId];
  if (!seg) return [];
  const nextNode = seg.to;
  return SEGMENT_BLUEPRINTS.filter((s) => s.from === nextNode).map((s) => s.id);
}

export interface PlayfieldRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function computePlayfieldRect(viewWidth: number, viewHeight: number): PlayfieldRect {
  const compact = viewHeight < 460;
  const topPad = compact ? 74 : 112;
  const bottomPad = compact ? 64 : 104;
  const sidePad = Math.max(18, Math.min(48, viewWidth * 0.035));
  return {
    x: sidePad,
    y: topPad,
    width: Math.max(200, viewWidth - sidePad * 2),
    height: Math.max(140, viewHeight - topPad - bottomPad),
  };
}

export function nodeToScreen(node: AxonNode, rect: PlayfieldRect): { x: number; y: number } {
  return {
    x: rect.x + node.nx * rect.width,
    y: rect.y + node.ny * rect.height,
  };
}

export function segmentPoint(
  segmentId: number,
  t: number,
  rect: PlayfieldRect
): { x: number; y: number; angle: number } {
  const bp = SEGMENT_BLUEPRINTS[segmentId];
  const a = nodeToScreen(AXON_NODES[bp.from], rect);
  const b = nodeToScreen(AXON_NODES[bp.to], rect);
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    angle: Math.atan2(b.y - a.y, b.x - a.x),
  };
}

export function distancePointToSegment(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-6) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  const projX = x1 + t * dx;
  const projY = y1 + t * dy;
  return Math.hypot(px - projX, py - projY);
}

export function findNearestSegment(
  px: number,
  py: number,
  rect: PlayfieldRect,
  maxDistPx = 48
): number | null {
  let bestId: number | null = null;
  let bestDist = maxDistPx;
  for (const bp of SEGMENT_BLUEPRINTS) {
    const a = nodeToScreen(AXON_NODES[bp.from], rect);
    const b = nodeToScreen(AXON_NODES[bp.to], rect);
    const d = distancePointToSegment(px, py, a.x, a.y, b.x, b.y);
    if (d < bestDist) {
      bestDist = d;
      bestId = bp.id;
    }
  }
  return bestId;
}
