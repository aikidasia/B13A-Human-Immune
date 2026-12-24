import Phaser from 'phaser';
import { GRID_COLS, GRID_ROWS } from './config';
import { HexCoord } from './types';

export interface BoardLayout {
  hexSize: number;
  originX: number;
  originY: number;
  boardWidth: number;
  boardHeight: number;
}

const SQRT3 = Math.sqrt(3);

/**
 * Three arterial plasma flow lanes traversing the 11x7 odd-r pointy-top hex grid
 * from Arterial Entry (left, col 0) to Vital Tissue Barrier (right, col 10).
 */
export const LANE_HEX_PATHS: HexCoord[][] = [
  // Top Artery (lane 0)
  [
    { col: 0, row: 1 },
    { col: 1, row: 1 },
    { col: 2, row: 1 },
    { col: 3, row: 0 },
    { col: 4, row: 0 },
    { col: 5, row: 1 },
    { col: 6, row: 1 },
    { col: 7, row: 1 },
    { col: 8, row: 0 },
    { col: 9, row: 1 },
    { col: 10, row: 1 },
  ],
  // Central Artery (lane 1 - primary boss & swarm spine)
  [
    { col: 0, row: 3 },
    { col: 1, row: 3 },
    { col: 2, row: 3 },
    { col: 3, row: 3 },
    { col: 4, row: 3 },
    { col: 5, row: 3 },
    { col: 6, row: 3 },
    { col: 7, row: 3 },
    { col: 8, row: 3 },
    { col: 9, row: 3 },
    { col: 10, row: 3 },
  ],
  // Bottom Artery (lane 2)
  [
    { col: 0, row: 5 },
    { col: 1, row: 5 },
    { col: 2, row: 5 },
    { col: 3, row: 6 },
    { col: 4, row: 6 },
    { col: 5, row: 5 },
    { col: 6, row: 5 },
    { col: 7, row: 5 },
    { col: 8, row: 6 },
    { col: 9, row: 5 },
    { col: 10, row: 5 },
  ],
];

const LANE_CELL_SET = new Set<string>();
for (const path of LANE_HEX_PATHS) {
  for (const c of path) {
    LANE_CELL_SET.add(`${c.col},${c.row}`);
  }
}

export function isLaneCell(col: number, row: number): boolean {
  return LANE_CELL_SET.has(`${col},${row}`);
}

export function isValidHex(col: number, row: number): boolean {
  return col >= 0 && col < GRID_COLS && row >= 0 && row < GRID_ROWS;
}

export function isBuildableSocket(col: number, row: number): boolean {
  return isValidHex(col, row) && !isLaneCell(col, row);
}

/**
 * Computes responsive board geometry so the 11x7 pointy-top hex grid fits
 * cleanly inside any desktop, editor-pane, or mobile viewport with HUD safe margins.
 */
export function computeBoardLayout(viewW: number, viewH: number): BoardLayout {
  const isCompact = viewH < 460 || viewW < 720;
  const topSafe = isCompact ? 46 : 70;
  const bottomSafe = isCompact ? 62 : 96;
  const sideSafe = isCompact ? 18 : 34;

  const availW = Math.max(240, viewW - sideSafe * 2);
  const availH = Math.max(180, viewH - topSafe - bottomSafe);

  // Total width of odd-r pointy-top grid = sqrt(3) * (COLS + 0.5) * size
  // Total height = (1.5 * (ROWS - 1) + 2) * size
  const widthFactor = SQRT3 * (GRID_COLS + 0.5);
  const heightFactor = 1.5 * (GRID_ROWS - 1) + 2;

  const hexSize = Math.max(18, Math.min(availW / widthFactor, availH / heightFactor, 52));
  const boardWidth = widthFactor * hexSize;
  const boardHeight = heightFactor * hexSize;

  const originX = (viewW - boardWidth) * 0.5 + (SQRT3 * 0.5) * hexSize;
  const originY = topSafe + (availH - boardHeight) * 0.5 + hexSize;

  return { hexSize, originX, originY, boardWidth, boardHeight };
}

export function hexToWorld(col: number, row: number, layout: BoardLayout): { x: number; y: number } {
  const offset = (row & 1) === 1 ? 0.5 : 0;
  const x = layout.originX + SQRT3 * layout.hexSize * (col + offset);
  const y = layout.originY + 1.5 * layout.hexSize * row;
  return { x, y };
}

export function oddRToCube(col: number, row: number): { q: number; r: number; s: number } {
  const q = col - ((row - (row & 1)) >> 1);
  const r = row;
  return { q, r, s: -q - r };
}

export function hexDistance(a: HexCoord, b: HexCoord): number {
  const ca = oddRToCube(a.col, a.row);
  const cb = oddRToCube(b.col, b.row);
  return Math.max(Math.abs(ca.q - cb.q), Math.abs(ca.r - cb.r), Math.abs(ca.s - cb.s));
}

export function worldToNearestHex(wx: number, wy: number, layout: BoardLayout): HexCoord | null {
  let best: HexCoord | null = null;
  let bestDistSq = (layout.hexSize * 0.96) ** 2;
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      const p = hexToWorld(c, r, layout);
      const dx = wx - p.x;
      const dy = wy - p.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestDistSq) {
        bestDistSq = d2;
        best = { col: c, row: r };
      }
    }
  }
  return best;
}

export function getPointyHexPoints(cx: number, cy: number, radius: number): Phaser.Math.Vector2[] {
  const pts: Phaser.Math.Vector2[] = [];
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 180) * (60 * i - 30);
    pts.push(
      new Phaser.Math.Vector2(
        cx + radius * Math.cos(angle),
        cy + radius * Math.sin(angle)
      )
    );
  }
  return pts;
}
