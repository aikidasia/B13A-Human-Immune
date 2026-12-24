import {
  CHAMBER_POSITIONS,
  GRID_COLS,
  GRID_ROWS,
  PIPE_BASE_PORTS,
  SOURCE_POS,
} from './constants';
import type { Direction, OrganType, PipeShape, TileData } from './types';

export function oppositeDir(d: Direction): Direction {
  return ((d + 2) % 4) as Direction;
}

export function dirDelta(d: Direction): { dc: number; dr: number } {
  switch (d) {
    case 0:
      return { dc: 0, dr: -1 };
    case 1:
      return { dc: 1, dr: 0 };
    case 2:
      return { dc: 0, dr: 1 };
    case 3:
      return { dc: -1, dr: 0 };
  }
}

export function getOpenDirs(tile: TileData): Direction[] {
  if (tile.kind === 'empty') return [];
  if (tile.kind === 'source') return [2]; // emits Down
  if (tile.kind === 'chamber') return [0, 1, 3]; // accepts from top, left, or right
  const base = PIPE_BASE_PORTS[tile.shape];
  const rot = ((tile.rotation % 4) + 4) % 4;
  return base.map((d) => ((d + rot) % 4) as Direction);
}

export function tileHasPort(tile: TileData, dir: Direction): boolean {
  return getOpenDirs(tile).includes(dir);
}

export function isTileBlockedByHazard(tile: TileData): boolean {
  return Boolean(
    tile.hazard &&
      tile.hazard.warningTime <= 0 &&
      tile.hazard.type === 'enzyme',
  );
}

/**
 * Generates a clean, responsive 7x5 branching developmental tree grid.
 * Row 0: Pluripotent Stem Cell Source at (3,0), side bypass elbows on (1,0)-(5,0) optional empty.
 * Row 1: Central distribution manifold + 2 Growth-Factor Valves at (2,1) & (4,1) and main tee at (3,1).
 * Row 2: Branching conduits + central Growth-Factor Valve at (3,2), outer alternate routes at cols 0 & 6.
 * Row 3: Final routing row leading into the 3 Target Tissue Chambers on Row 4.
 * Row 4: Chambers at (1,4) Heart, (3,4) Neuron, (5,4) Blood, with helper elbows at (0,4), (2,4), (4,4), (6,4).
 */
export function createBatchGrid(batch: number): TileData[][] {
  const grid: TileData[][] = [];

  for (let row = 0; row < GRID_ROWS; row++) {
    const rowArr: TileData[] = [];
    for (let col = 0; col < GRID_COLS; col++) {
      rowArr.push({
        col,
        row,
        kind: 'empty',
        shape: 'straight',
        rotation: 0,
        visualAngle: 0,
        valveCooldown: 0,
        valveMaxCooldown: 0.7,
        teeToggle: 0,
        hazard: null,
        pulseFlash: 0,
      });
    }
    grid.push(rowArr);
  }

  const setPipe = (col: number, row: number, shape: PipeShape, rotation: number) => {
    const t = grid[row][col];
    t.kind = 'pipe';
    t.shape = shape;
    t.rotation = ((rotation % 4) + 4) % 4;
    t.visualAngle = t.rotation * 90;
  };

  const setValve = (
    col: number,
    row: number,
    shape: PipeShape,
    rotation: number,
    factor: OrganType,
  ) => {
    const t = grid[row][col];
    t.kind = 'valve';
    t.shape = shape;
    t.rotation = ((rotation % 4) + 4) % 4;
    t.visualAngle = t.rotation * 90;
    t.factor = factor;
  };

  // Source
  grid[SOURCE_POS.row][SOURCE_POS.col].kind = 'source';

  // Target Chambers
  (['cardiac', 'neural', 'blood'] as OrganType[]).forEach((organ) => {
    const pos = CHAMBER_POSITIONS[organ];
    const t = grid[pos.row][pos.col];
    t.kind = 'chamber';
    t.factor = organ;
  });

  // Row 1: Primary developmental tree split from (3,0) -> (3,1)
  // (3,1) is a T-junction (initially open Up/Left/Right or Up/Down/Left depending on rotation)
  // On Batch 1, start with an immediately working route into Neuron (center) so first pulse succeeds!
  setPipe(0, 1, 'elbow', 1);       // Right + Down
  setPipe(1, 1, 'tee', 0);         // Right + Down + Left
  setValve(2, 1, 'straight', 1, 'cardiac'); // Horizontal valve (Cardiac)
  setPipe(3, 1, 'cross', 0);       // Central 4-way splitter/junction
  setValve(4, 1, 'straight', 1, 'blood');   // Horizontal valve (Blood)
  setPipe(5, 1, 'tee', 0);         // Right + Down + Left
  setPipe(6, 1, 'elbow', 2);       // Down + Left

  // Row 2: Mid branching + central Neural valve + alternate hazard-bypass lanes
  setPipe(0, 2, 'straight', 0);
  setPipe(1, 2, 'tee', 3);         // Up + Right + Down
  setPipe(2, 2, 'elbow', 2);       // Down + Left (rotatable)
  setValve(3, 2, 'straight', 0, 'neural'); // Vertical valve (Neural)
  setPipe(4, 2, 'elbow', 1);       // Right + Down (rotatable)
  setPipe(5, 2, 'tee', 1);         // Up + Down + Left
  setPipe(6, 2, 'straight', 0);

  // Row 3: Lower delivery manifold into chambers
  setPipe(0, 3, 'elbow', 0);       // Up + Right
  setPipe(1, 3, 'tee', 0);         // Right + Down + Left (feeds Heart at 1,4)
  setPipe(2, 3, 'tee', 2);         // Up + Left + Right (connects inner bypass lane!)
  setPipe(3, 3, 'cross', 0);       // Feeds Neuron at 3,4 + side manifolds
  setPipe(4, 3, 'tee', 2);         // Up + Left + Right (connects inner bypass lane!)
  setPipe(5, 3, 'tee', 0);         // Right + Down + Left (feeds Blood at 5,4)
  setPipe(6, 3, 'elbow', 3);       // Up + Left

  // Central distributor at (3,1) starts as a T-junction open Up, Right, Down (rotation 3)
  setPipe(3, 1, 'tee', 3);

  // Slight deterministic layout spice on higher batches (extra elbows / tees rotated differently)
  if (batch >= 2) {
    const scrambleCoords: Array<[number, number]> = [
      [2, 2],
      [4, 2],
      [2, 3],
      [4, 3],
      [1, 2],
      [5, 2],
    ];
    scrambleCoords.forEach(([c, r], idx) => {
      const tile = grid[r][c];
      if (tile.kind === 'pipe') {
        tile.rotation = (tile.rotation + ((batch + idx) % 3)) % 4;
        tile.visualAngle = tile.rotation * 90;
      }
    });
  }

  return grid;
}

export function isValidCoord(col: number, row: number): boolean {
  return col >= 0 && col < GRID_COLS && row >= 0 && row < GRID_ROWS;
}
