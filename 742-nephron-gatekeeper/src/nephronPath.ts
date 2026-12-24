import type { GateId } from './types';

export interface Vec2 {
  x: number;
  y: number;
}

export interface PathSample {
  x: number;
  y: number;
  tx: number; // unit tangent x
  ty: number; // unit tangent y
  nx: number; // unit normal x
  ny: number; // unit normal y
}

export interface GateAnchor {
  id: GateId;
  t: number;
  label: string;
  shortLabel: string;
  color: number;
  cssColor: string;
  /** Normal side (+1 or -1) toward capillary vessel */
  capillarySide: number;
}

export const GATE_ANCHORS: GateAnchor[] = [
  {
    id: 'glucose',
    t: 0.17,
    label: 'GLUCOSE GATE',
    shortLabel: 'GLUCOSE',
    color: 0xffbe3b,
    cssColor: '#ffbe3b',
    capillarySide: 1,
  },
  {
    id: 'water',
    t: 0.36,
    label: 'WATER GATE',
    shortLabel: 'WATER',
    color: 0x38e8ff,
    cssColor: '#38e8ff',
    capillarySide: 1,
  },
  {
    id: 'salt',
    t: 0.57,
    label: 'SALT GATE',
    shortLabel: 'SALTS',
    color: 0x3effa8,
    cssColor: '#3effa8',
    capillarySide: 1,
  },
];

/**
 * Normalized [0..1] anatomical waypoints for the nephron spline:
 * 0.00: Glomerulus / Bowman's Capsule (top-left)
 * 0.14-0.34: Proximal Convoluted Tubule (upper-left to center)
 * 0.38-0.52: Loop of Henle descending limb (sweeping down)
 * 0.52-0.56: Loop of Henle hairpin bend (bottom-center)
 * 0.56-0.69: Loop of Henle ascending limb (rising up)
 * 0.70-0.84: Distal Convoluted Tubule (upper-right)
 * 0.85-1.00: Collecting Duct -> Bladder (right descending to bottom-right)
 */
const RAW_CONTROL_POINTS: Vec2[] = [
  { x: 0.10, y: 0.30 }, // Bowman's capsule exit
  { x: 0.18, y: 0.19 }, // PCT bend 1
  { x: 0.27, y: 0.31 }, // PCT bend 2 (Glucose Gate ~0.24)
  { x: 0.37, y: 0.20 }, // PCT bend 3
  { x: 0.44, y: 0.36 }, // Descending Henle top
  { x: 0.45, y: 0.62 }, // Descending Henle mid (Water Gate ~0.45)
  { x: 0.47, y: 0.85 }, // Henle bottom left
  { x: 0.55, y: 0.85 }, // Henle bottom right
  { x: 0.57, y: 0.60 }, // Ascending Henle mid (Salt Gate ~0.62)
  { x: 0.59, y: 0.26 }, // Ascending Henle top
  { x: 0.69, y: 0.18 }, // DCT bend 1
  { x: 0.77, y: 0.32 }, // DCT bend 2 (blockage zone)
  { x: 0.85, y: 0.24 }, // Collecting duct junction
  { x: 0.88, y: 0.50 }, // Collecting duct mid
  { x: 0.89, y: 0.83 }, // Bladder outlet
];

/** Emergency bypass shunt from Glomerulus directly to Bladder */
const RAW_BYPASS_POINTS: Vec2[] = [
  { x: 0.10, y: 0.36 },
  { x: 0.14, y: 0.66 },
  { x: 0.30, y: 0.90 },
  { x: 0.66, y: 0.92 },
  { x: 0.86, y: 0.84 },
];

/** Surrounding peritubular capillary network paths (normalized) */
const RAW_CAPILLARY_BRANCHES: Vec2[][] = [
  [
    { x: 0.03, y: 0.18 },
    { x: 0.12, y: 0.12 },
    { x: 0.28, y: 0.13 },
    { x: 0.40, y: 0.12 },
    { x: 0.52, y: 0.16 },
    { x: 0.66, y: 0.10 },
    { x: 0.80, y: 0.14 },
  ],
  [
    { x: 0.38, y: 0.44 },
    { x: 0.36, y: 0.68 },
    { x: 0.41, y: 0.91 },
    { x: 0.59, y: 0.91 },
    { x: 0.65, y: 0.64 },
    { x: 0.66, y: 0.40 },
  ],
  [
    { x: 0.19, y: 0.40 },
    { x: 0.33, y: 0.42 },
    { x: 0.51, y: 0.48 },
    { x: 0.51, y: 0.75 },
  ],
];

function catmullRom(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
}

function sampleSplinePoints(ctrl: Vec2[], subdivisionsPerSeg: number): Vec2[] {
  const pts: Vec2[] = [];
  const n = ctrl.length;
  for (let i = 0; i < n - 1; i++) {
    const p0 = ctrl[Math.max(0, i - 1)];
    const p1 = ctrl[i];
    const p2 = ctrl[i + 1];
    const p3 = ctrl[Math.min(n - 1, i + 2)];
    for (let s = 0; s < subdivisionsPerSeg; s++) {
      const u = s / subdivisionsPerSeg;
      pts.push({
        x: catmullRom(p0.x, p1.x, p2.x, p3.x, u),
        y: catmullRom(p0.y, p1.y, p2.y, p3.y, u),
      });
    }
  }
  pts.push({ ...ctrl[n - 1] });
  return pts;
}

export class NephronLayout {
  public left = 0;
  public top = 0;
  public width = 800;
  public height = 450;
  public tubuleRadius = 18;

  private samples: Vec2[] = [];
  private cumLengths: number[] = [];
  private totalLength = 1;

  public bypassPoints: Vec2[] = [];
  public capillaryBranches: Vec2[][] = [];

  constructor(viewW: number, viewH: number) {
    this.resize(viewW, viewH);
  }

  public resize(viewW: number, viewH: number): void {
    const isCompact = viewH < 480 || viewW < 640;
    const topPad = isCompact ? 66 : 86;
    const bottomPad = isCompact ? 98 : 124;
    const sidePad = isCompact ? 18 : 34;

    const availW = Math.max(260, viewW - sidePad * 2);
    const availH = Math.max(180, viewH - topPad - bottomPad);

    // Maintain a comfortable aspect ratio for the nephron diagram while filling viewport cleanly
    const maxAspect = 2.05;
    const minAspect = 1.15;
    let drawW = availW;
    let drawH = availH;
    const aspect = availW / availH;
    if (aspect > maxAspect) {
      drawW = availH * maxAspect;
    } else if (aspect < minAspect) {
      drawH = availW / minAspect;
    }

    this.width = drawW;
    this.height = drawH;
    this.left = (viewW - drawW) * 0.5;
    this.top = topPad + (availH - drawH) * 0.5;
    this.tubuleRadius = Math.max(11, Math.min(22, Math.min(drawW, drawH) * 0.036));

    const project = (p: Vec2): Vec2 => ({
      x: this.left + p.x * this.width,
      y: this.top + p.y * this.height,
    });

    const projectedCtrl = RAW_CONTROL_POINTS.map(project);
    this.samples = sampleSplinePoints(projectedCtrl, 16);

    this.cumLengths = [0];
    let acc = 0;
    for (let i = 1; i < this.samples.length; i++) {
      const dx = this.samples[i].x - this.samples[i - 1].x;
      const dy = this.samples[i].y - this.samples[i - 1].y;
      acc += Math.hypot(dx, dy);
      this.cumLengths.push(acc);
    }
    this.totalLength = Math.max(1, acc);

    this.bypassPoints = sampleSplinePoints(RAW_BYPASS_POINTS.map(project), 10);
    this.capillaryBranches = RAW_CAPILLARY_BRANCHES.map((branch) =>
      sampleSplinePoints(branch.map(project), 10)
    );
  }

  public getTubulePoints(): Vec2[] {
    return this.samples;
  }

  public sampleAt(t: number): PathSample {
    const clamped = Math.max(0, Math.min(1, t));
    const targetDist = clamped * this.totalLength;

    // Binary search cumLengths
    let lo = 0;
    let hi = this.cumLengths.length - 1;
    while (lo < hi - 1) {
      const mid = (lo + hi) >> 1;
      if (this.cumLengths[mid] <= targetDist) {
        lo = mid;
      } else {
        hi = mid;
      }
    }

    const d0 = this.cumLengths[lo];
    const d1 = this.cumLengths[hi];
    const segLen = Math.max(0.0001, d1 - d0);
    const alpha = (targetDist - d0) / segLen;

    const p0 = this.samples[lo];
    const p1 = this.samples[hi];
    const x = p0.x + (p1.x - p0.x) * alpha;
    const y = p0.y + (p1.y - p0.y) * alpha;

    const dx = p1.x - p0.x;
    const dy = p1.y - p0.y;
    const len = Math.hypot(dx, dy) || 1;
    const tx = dx / len;
    const ty = dy / len;

    return {
      x,
      y,
      tx,
      ty,
      nx: -ty,
      ny: tx,
    };
  }

  public getGlomerulusCenter(): Vec2 {
    return {
      x: this.left + 0.08 * this.width,
      y: this.top + 0.30 * this.height,
    };
  }

  public getBladderCenter(): Vec2 {
    return {
      x: this.left + 0.89 * this.width,
      y: this.top + 0.89 * this.height,
    };
  }

  public getGateAnchor(id: GateId): GateAnchor {
    return GATE_ANCHORS.find((g) => g.id === id) ?? GATE_ANCHORS[0];
  }
}
