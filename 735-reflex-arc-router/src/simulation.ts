import {
  ALL_DIRS,
  ConduitKind,
  ConduitShape,
  DIR_DELTA,
  Direction,
  GridCell,
  LevelDef,
  OPPOSITE_DIR,
  PulsePacket,
  SimEvent,
  SimSnapshot,
} from './types';

export const CONDUIT_LATENCY_MS: Record<ConduitKind, number> = {
  myelin: 2,
  junction: 3,
  axon: 5,
};

export const CONDUIT_SPEED_TPS: Record<ConduitKind, number> = {
  myelin: 5.8,
  junction: 4.2,
  axon: 2.7,
};

export function getConduitPorts(shape: ConduitShape, rot: number): Direction[] {
  const r = ((rot % 4) + 4) % 4;
  switch (shape) {
    case 'straight':
      return r % 2 === 0 ? ['E', 'W'] : ['N', 'S'];
    case 'corner':
      if (r === 0) return ['N', 'E'];
      if (r === 1) return ['E', 'S'];
      if (r === 2) return ['S', 'W'];
      return ['W', 'N'];
    case 'tee':
      if (r === 0) return ['N', 'E', 'W'];
      if (r === 1) return ['N', 'E', 'S'];
      if (r === 2) return ['E', 'S', 'W'];
      return ['S', 'W', 'N'];
    case 'bridge':
      return ['N', 'E', 'S', 'W'];
  }
}

export function getCellPorts(cell: GridCell): Direction[] {
  if (cell.fixedNode) return cell.fixedNode.ports;
  if (cell.conduit) return getConduitPorts(cell.conduit.shape, cell.conduit.rot);
  return [];
}

/**
 * Given a signal entering `cell` from `entryDir` (the side of the cell it arrived on),
 * return all valid exit directions out of `cell`.
 */
export function getExitDirs(cell: GridCell, entryDir: Direction): Direction[] {
  if (cell.fixedNode) {
    return [];
  }
  if (!cell.conduit) return [];
  if (cell.conduit.shape === 'bridge') {
    // Insulated crossover: straight across only!
    return [OPPOSITE_DIR[entryDir]];
  }
  const ports = getConduitPorts(cell.conduit.shape, cell.conduit.rot);
  if (!ports.includes(entryDir)) return [];
  return ports.filter((d) => d !== entryDir);
}

/** Cycle through useful orientations on single click for intuitive placement */
const STRAIGHT_CORNER_CYCLE: Array<{ shape: ConduitShape; rot: number }> = [
  { shape: 'straight', rot: 0 },
  { shape: 'straight', rot: 1 },
  { shape: 'corner', rot: 0 },
  { shape: 'corner', rot: 1 },
  { shape: 'corner', rot: 2 },
  { shape: 'corner', rot: 3 },
];

const JUNCTION_CYCLE: Array<{ shape: ConduitShape; rot: number }> = [
  { shape: 'bridge', rot: 0 },
  { shape: 'tee', rot: 0 },
  { shape: 'tee', rot: 1 },
  { shape: 'tee', rot: 2 },
  { shape: 'tee', rot: 3 },
];

export function nextCycleOrientation(
  kind: ConduitKind,
  shape: ConduitShape,
  rot: number
): { shape: ConduitShape; rot: number } {
  const list = kind === 'junction' ? JUNCTION_CYCLE : STRAIGHT_CORNER_CYCLE;
  const idx = list.findIndex((item) => item.shape === shape && item.rot === (shape === 'straight' ? rot % 2 : rot % 4));
  return list[(idx + 1) % list.length];
}

export function shapeFromTwoDirs(d1: Direction, d2: Direction): { shape: ConduitShape; rot: number } {
  if (OPPOSITE_DIR[d1] === d2) {
    return { shape: 'straight', rot: d1 === 'N' || d1 === 'S' ? 1 : 0 };
  }
  const pair = new Set<Direction>([d1, d2]);
  if (pair.has('N') && pair.has('E')) return { shape: 'corner', rot: 0 };
  if (pair.has('E') && pair.has('S')) return { shape: 'corner', rot: 1 };
  if (pair.has('S') && pair.has('W')) return { shape: 'corner', rot: 2 };
  return { shape: 'corner', rot: 3 };
}

interface EmitterTracker {
  nodeId: string;
  kind: 'hazard' | 'telemetry';
  col: number;
  row: number;
  timer: number;
  interval: number;
  emitted: number;
  burstCount: number;
}

export class CircuitSimulation {
  public level: LevelDef;
  public grid: GridCell[][] = [];
  public budgetLeft: Record<ConduitKind, number> = { myelin: 0, axon: 0, junction: 0 };
  public pulses: PulsePacket[] = [];
  public running = false;
  public finished = false;
  public victory = false;
  public failReason = '';
  public tissueIntegrity = 100;
  public peakReflexMs = 0;
  public reflexDelivered = 0;
  public reflexExpected = 0;
  public cortexDelivered = 0;
  public cortexExpected = 0;
  public bottleneckCount = 0;
  public fineMotorUnlocked = false;
  public score = 0;
  public simTime = 0;

  private nextPulseId = 1;
  private emitters: EmitterTracker[] = [];

  constructor(level: LevelDef) {
    this.level = level;
    this.loadLevel(level);
  }

  loadLevel(level: LevelDef): void {
    this.level = level;
    this.budgetLeft = { ...level.budget };
    this.grid = [];
    for (let r = 0; r < level.rows; r++) {
      const rowCells: GridCell[] = [];
      for (let c = 0; c < level.cols; c++) {
        rowCells.push({
          col: c,
          row: r,
          fixedNode: null,
          conduit: null,
          interferenceCleared: false,
          activePulses: 0,
          refractoryTimer: 0,
          bottleneckFlash: 0,
          lastSignalKind: null,
        });
      }
      this.grid.push(rowCells);
    }

    for (const node of level.nodes) {
      if (this.inBounds(node.col, node.row)) {
        this.grid[node.row][node.col].fixedNode = node;
      }
    }

    if (level.presetConduits) {
      for (const p of level.presetConduits) {
        if (this.inBounds(p.col, p.row) && !this.grid[p.row][p.col].fixedNode) {
          this.grid[p.row][p.col].conduit = { kind: p.kind, shape: p.shape, rot: p.rot };
          this.budgetLeft[p.kind] = Math.max(0, this.budgetLeft[p.kind] - 1);
        }
      }
    }

    this.resetSimulationState();
  }

  clearAllConduits(): void {
    this.stopSimulation();
    this.budgetLeft = { ...this.level.budget };
    for (let r = 0; r < this.level.rows; r++) {
      for (let c = 0; c < this.level.cols; c++) {
        this.grid[r][c].conduit = null;
        this.grid[r][c].lastSignalKind = null;
      }
    }
  }

  inBounds(col: number, row: number): boolean {
    return col >= 0 && col < this.level.cols && row >= 0 && row < this.level.rows;
  }

  getCell(col: number, row: number): GridCell | null {
    return this.inBounds(col, row) ? this.grid[row][col] : null;
  }

  isCellInterfered(col: number, row: number): boolean {
    for (const node of this.level.nodes) {
      if (node.kind !== 'interference') continue;
      const icell = this.grid[node.row][node.col];
      if (icell.interferenceCleared) continue;
      const dist = Math.abs(node.col - col) + Math.abs(node.row - row);
      if (dist <= 1) return true;
    }
    return false;
  }

  /** Pick an intelligent default shape based on neighboring open ports */
  pickSmartPlacement(col: number, row: number, kind: ConduitKind): { shape: ConduitShape; rot: number } {
    if (kind === 'junction') {
      return { shape: 'bridge', rot: 0 };
    }
    const openNeighbors: Direction[] = [];
    for (const d of ALL_DIRS) {
      const nc = col + DIR_DELTA[d].dx;
      const nr = row + DIR_DELTA[d].dy;
      const neighbor = this.getCell(nc, nr);
      if (!neighbor) continue;
      const nPorts = getCellPorts(neighbor);
      if (nPorts.includes(OPPOSITE_DIR[d])) {
        openNeighbors.push(d);
      }
    }
    if (openNeighbors.length >= 2) {
      return shapeFromTwoDirs(openNeighbors[0], openNeighbors[1]);
    }
    if (openNeighbors.length === 1) {
      const d = openNeighbors[0];
      return { shape: 'straight', rot: d === 'N' || d === 'S' ? 1 : 0 };
    }
    return { shape: 'straight', rot: 0 };
  }

  placeConduit(col: number, row: number, kind: ConduitKind, shape?: ConduitShape, rot?: number): boolean {
    if (this.running) return false;
    const cell = this.getCell(col, row);
    if (!cell || cell.fixedNode) return false;

    if (cell.conduit) {
      // If same kind and no explicit shape, rotate/cycle it
      if (cell.conduit.kind === kind && shape === undefined) {
        const next = nextCycleOrientation(kind, cell.conduit.shape, cell.conduit.rot);
        cell.conduit.shape = next.shape;
        cell.conduit.rot = next.rot;
        return true;
      }
      // Replace existing conduit kind (refund old, spend new)
      if (cell.conduit.kind !== kind) {
        if (this.budgetLeft[kind] <= 0) return false;
        this.budgetLeft[cell.conduit.kind]++;
        this.budgetLeft[kind]--;
        const chosen =
          shape !== undefined && rot !== undefined
            ? { shape, rot }
            : kind === 'junction'
              ? { shape: 'bridge' as ConduitShape, rot: 0 }
              : { shape: cell.conduit.shape === 'bridge' || cell.conduit.shape === 'tee' ? 'straight' : cell.conduit.shape, rot: cell.conduit.rot };
        cell.conduit = { kind, shape: chosen.shape, rot: chosen.rot };
        return true;
      }
      if (shape !== undefined && rot !== undefined) {
        cell.conduit.shape = shape;
        cell.conduit.rot = rot;
        return true;
      }
      return false;
    }

    if (this.budgetLeft[kind] <= 0) return false;
    const chosen = shape !== undefined && rot !== undefined ? { shape, rot } : this.pickSmartPlacement(col, row, kind);
    cell.conduit = { kind, shape: chosen.shape, rot: chosen.rot };
    this.budgetLeft[kind]--;
    return true;
  }

  rotateConduit(col: number, row: number): boolean {
    if (this.running) return false;
    const cell = this.getCell(col, row);
    if (!cell || !cell.conduit) return false;
    const next = nextCycleOrientation(cell.conduit.kind, cell.conduit.shape, cell.conduit.rot);
    cell.conduit.shape = next.shape;
    cell.conduit.rot = next.rot;
    return true;
  }

  eraseConduit(col: number, row: number): boolean {
    if (this.running) return false;
    const cell = this.getCell(col, row);
    if (!cell || !cell.conduit) return false;
    this.budgetLeft[cell.conduit.kind]++;
    cell.conduit = null;
    cell.lastSignalKind = null;
    return true;
  }

  /**
   * Smart drag-connect from (c1, r1) to adjacent (c2, r2) with `kind`.
   * Automatically bends the previous conduit to connect cleanly to the new cell.
   */
  dragConnect(c1: number, r1: number, c2: number, r2: number, kind: ConduitKind): boolean {
    if (this.running) return false;
    const dx = c2 - c1;
    const dy = r2 - r1;
    if (Math.abs(dx) + Math.abs(dy) !== 1) return false;

    const dirFrom1To2: Direction = dx === 1 ? 'E' : dx === -1 ? 'W' : dy === 1 ? 'S' : 'N';
    const dirFrom2To1 = OPPOSITE_DIR[dirFrom1To2];

    const cell1 = this.getCell(c1, r1);
    const cell2 = this.getCell(c2, r2);
    if (!cell1 || !cell2) return false;

    let changed = false;

    // Update cell1 if it's a placed straight/corner conduit so it connects toward cell2
    if (cell1.conduit && (cell1.conduit.shape === 'straight' || cell1.conduit.shape === 'corner')) {
      const ports = getConduitPorts(cell1.conduit.shape, cell1.conduit.rot);
      if (!ports.includes(dirFrom1To2)) {
        // Keep whichever existing port is actually connected to a neighbor
        let anchorDir = ports[0];
        for (const p of ports) {
          const nb = this.getCell(c1 + DIR_DELTA[p].dx, r1 + DIR_DELTA[p].dy);
          if (nb && getCellPorts(nb).includes(OPPOSITE_DIR[p])) {
            anchorDir = p;
            break;
          }
        }
        const newShape = shapeFromTwoDirs(anchorDir, dirFrom1To2);
        cell1.conduit.shape = newShape.shape;
        cell1.conduit.rot = newShape.rot;
        changed = true;
      }
    }

    // Place or orient cell2
    if (!cell2.fixedNode) {
      if (!cell2.conduit) {
        if (this.budgetLeft[kind] > 0) {
          // Check if cell2 has another open neighbor (e.g. a target node) to snap toward
          let secondDir: Direction | null = null;
          for (const d of ALL_DIRS) {
            if (d === dirFrom2To1) continue;
            const nb = this.getCell(c2 + DIR_DELTA[d].dx, r2 + DIR_DELTA[d].dy);
            if (nb && getCellPorts(nb).includes(OPPOSITE_DIR[d])) {
              secondDir = d;
              break;
            }
          }
          const chosen =
            kind === 'junction'
              ? { shape: 'bridge' as ConduitShape, rot: 0 }
              : secondDir
                ? shapeFromTwoDirs(dirFrom2To1, secondDir)
                : { shape: 'straight' as ConduitShape, rot: dirFrom2To1 === 'N' || dirFrom2To1 === 'S' ? 1 : 0 };
          cell2.conduit = { kind, shape: chosen.shape, rot: chosen.rot };
          this.budgetLeft[kind]--;
          changed = true;
        }
      } else if (cell2.conduit.shape === 'straight' || cell2.conduit.shape === 'corner') {
        const ports = getConduitPorts(cell2.conduit.shape, cell2.conduit.rot);
        if (!ports.includes(dirFrom2To1)) {
          let anchorDir = ports[0];
          for (const p of ports) {
            const nb = this.getCell(c2 + DIR_DELTA[p].dx, r2 + DIR_DELTA[p].dy);
            if (nb && getCellPorts(nb).includes(OPPOSITE_DIR[p])) {
              anchorDir = p;
              break;
            }
          }
          const newShape = shapeFromTwoDirs(dirFrom2To1, anchorDir);
          cell2.conduit.shape = newShape.shape;
          cell2.conduit.rot = newShape.rot;
          changed = true;
        }
      }
    }

    return changed;
  }

  /** Static preview estimate of fastest reflex latency (ms) before running */
  estimateReflexLatencyMs(): number | null {
    let worstBest: number | null = null;
    for (const node of this.level.nodes) {
      if (node.kind !== 'hazard') continue;
      const best = this.shortestRouteMs(node.col, node.row, node.ports, 'motor');
      if (best === null) return null;
      worstBest = worstBest === null ? best : Math.max(worstBest, best);
    }
    return worstBest;
  }

  private shortestRouteMs(
    startCol: number,
    startRow: number,
    startPorts: Direction[],
    targetKind: 'motor' | 'cortex'
  ): number | null {
    const queue: Array<{ col: number; row: number; entryDir: Direction; ms: number }> = [];
    const visited = new Map<string, number>();

    for (const d of startPorts) {
      const nc = startCol + DIR_DELTA[d].dx;
      const nr = startRow + DIR_DELTA[d].dy;
      if (this.inBounds(nc, nr)) {
        queue.push({ col: nc, row: nr, entryDir: OPPOSITE_DIR[d], ms: 0 });
      }
    }

    let best: number | null = null;
    while (queue.length > 0) {
      const cur = queue.shift()!;
      const cell = this.getCell(cur.col, cur.row);
      if (!cell) continue;

      if (cell.fixedNode) {
        if (cell.fixedNode.kind === targetKind && cell.fixedNode.ports.includes(cur.entryDir)) {
          if (best === null || cur.ms < best) best = cur.ms;
        }
        continue;
      }

      if (!cell.conduit) continue;
      const exits = getExitDirs(cell, cur.entryDir);
      if (exits.length === 0) continue;

      const stepMs = CONDUIT_LATENCY_MS[cell.conduit.kind] + (this.isCellInterfered(cur.col, cur.row) ? 8 : 0);
      const nextMs = cur.ms + stepMs;
      const stateKey = `${cur.col},${cur.row},${cur.entryDir}`;
      const prevBest = visited.get(stateKey);
      if (prevBest !== undefined && prevBest <= nextMs) continue;
      visited.set(stateKey, nextMs);

      for (const ex of exits) {
        const nc = cur.col + DIR_DELTA[ex].dx;
        const nr = cur.row + DIR_DELTA[ex].dy;
        if (this.inBounds(nc, nr)) {
          queue.push({ col: nc, row: nr, entryDir: OPPOSITE_DIR[ex], ms: nextMs });
        }
      }
    }

    return best;
  }

  resetSimulationState(): void {
    this.running = false;
    this.finished = false;
    this.victory = false;
    this.failReason = '';
    this.tissueIntegrity = 100;
    this.peakReflexMs = 0;
    this.reflexDelivered = 0;
    this.reflexExpected = 0;
    this.cortexDelivered = 0;
    this.cortexExpected = 0;
    this.bottleneckCount = 0;
    this.fineMotorUnlocked = false;
    this.score = 0;
    this.simTime = 0;
    this.pulses = [];
    this.emitters = [];

    for (let r = 0; r < this.level.rows; r++) {
      for (let c = 0; c < this.level.cols; c++) {
        const cell = this.grid[r][c];
        cell.interferenceCleared = false;
        cell.activePulses = 0;
        cell.refractoryTimer = 0;
        cell.bottleneckFlash = 0;
      }
    }

    for (const node of this.level.nodes) {
      if (node.kind === 'hazard' || node.kind === 'telemetry') {
        const count = node.burstCount ?? 3;
        if (node.kind === 'hazard') this.reflexExpected += count;
        else this.cortexExpected += count;
        this.emitters.push({
          nodeId: node.id,
          kind: node.kind,
          col: node.col,
          row: node.row,
          timer: node.startDelay ?? 0.25,
          interval: node.interval ?? 1.25,
          emitted: 0,
          burstCount: count,
        });
      }
    }
  }

  startSimulation(): void {
    this.resetSimulationState();
    this.running = true;
  }

  stopSimulation(): void {
    this.resetSimulationState();
  }

  step(dt: number): SimEvent[] {
    const events: SimEvent[] = [];
    if (!this.running || this.finished) return events;

    const clampedDt = Math.min(dt, 0.05);
    this.simTime += clampedDt;

    // Decay tile refractory and bottleneck flash timers
    for (let r = 0; r < this.level.rows; r++) {
      for (let c = 0; c < this.level.cols; c++) {
        const cell = this.grid[r][c];
        if (cell.refractoryTimer > 0) cell.refractoryTimer = Math.max(0, cell.refractoryTimer - clampedDt);
        if (cell.bottleneckFlash > 0) cell.bottleneckFlash = Math.max(0, cell.bottleneckFlash - clampedDt);
      }
    }

    // 1. Emit rhythmic bursts from Hazard & Telemetry nodes
    for (const em of this.emitters) {
      if (em.emitted >= em.burstCount) continue;
      em.timer -= clampedDt;
      if (em.timer <= 0) {
        em.emitted++;
        em.timer += em.interval;
        const node = this.grid[em.row][em.col].fixedNode!;
        let emittedAny = false;
        for (const outDir of node.ports) {
          const nc = em.col + DIR_DELTA[outDir].dx;
          const nr = em.row + DIR_DELTA[outDir].dy;
          const nextCell = this.getCell(nc, nr);
          if (nextCell && getCellPorts(nextCell).includes(OPPOSITE_DIR[outDir])) {
            emittedAny = true;
            this.spawnPulse(em.kind, em.nodeId, em.col, em.row, null, outDir, 0, false);
          }
        }
        events.push({ type: 'emit', col: em.col, row: em.row });
        if (!emittedAny && em.kind === 'hazard') {
          this.applyTissueBurn(em.col, em.row, 'UNROUTED HAZARD!', events);
        }
      }
    }

    // 2. Advance active pulses
    const spawnedThisStep: PulsePacket[] = [];
    for (const p of this.pulses) {
      if (p.done) continue;

      if (p.queued) {
        p.queueTimer -= clampedDt;
        p.elapsedMs += clampedDt * 18;
        if (p.queueTimer <= 0) {
          p.queued = false;
        }
        continue;
      }

      const prevProgress = p.progress;
      p.progress += p.speedTilesPerSec * clampedDt;

      // Record trail sample
      if (Math.floor(prevProgress * 4) !== Math.floor(p.progress * 4)) {
        p.trail.push({ col: p.col, row: p.row, progress: Math.min(1, p.progress), fromDir: p.fromDir, toDir: p.toDir });
        if (p.trail.length > 7) p.trail.shift();
      }

      if (p.progress >= 1) {
        // Release occupancy on current tile
        const curCell = this.getCell(p.col, p.row);
        if (curCell && curCell.conduit) {
          curCell.activePulses = Math.max(0, curCell.activePulses - 1);
          curCell.refractoryTimer = curCell.conduit.kind === 'axon' ? 0.26 : 0.04;
        }

        // Move into next cell along p.toDir
        const nc = p.col + DIR_DELTA[p.toDir].dx;
        const nr = p.row + DIR_DELTA[p.toDir].dy;
        const entryDir = OPPOSITE_DIR[p.toDir];
        const nextCell = this.getCell(nc, nr);

        if (!nextCell) {
          p.done = true;
          if (p.kind === 'hazard') {
            this.applyTissueBurn(p.col, p.row, 'SIGNAL LOST!', events);
          }
          continue;
        }

        // Arrived at a fixed node?
        if (nextCell.fixedNode) {
          p.done = true;
          const node = nextCell.fixedNode;
          if (!node.ports.includes(entryDir)) {
            if (p.kind === 'hazard') this.applyTissueBurn(nc, nr, 'BLOCKED PORT!', events);
            continue;
          }

          if (node.kind === 'motor' && p.kind === 'hazard') {
            this.peakReflexMs = Math.max(this.peakReflexMs, Math.round(p.elapsedMs));
            if (p.elapsedMs <= this.level.maxReflexMs) {
              this.reflexDelivered++;
              events.push({
                type: 'reflex_snap',
                col: nc,
                row: nr,
                valueMs: Math.round(p.elapsedMs),
                text: `${Math.round(p.elapsedMs)}ms SNAP!`,
              });
            } else {
              events.push({
                type: 'reflex_late',
                col: nc,
                row: nr,
                valueMs: Math.round(p.elapsedMs),
                text: `${Math.round(p.elapsedMs)}ms LATE!`,
              });
              this.applyTissueBurn(nc, nr, `TOO SLOW (${Math.round(p.elapsedMs)}ms)`, events);
            }
          } else if (node.kind === 'cortex' && p.kind === 'telemetry') {
            if (!p.bottlenecked && p.elapsedMs <= this.level.maxCortexMs) {
              this.cortexDelivered++;
              events.push({
                type: 'cortex_lock',
                col: nc,
                row: nr,
                valueMs: Math.round(p.elapsedMs),
                text: 'FINE-MOTOR SYNC!',
              });
              if (!this.fineMotorUnlocked) {
                this.fineMotorUnlocked = true;
                // Clear nearby signal interference within Manhattan distance 4
                for (const other of this.level.nodes) {
                  if (other.kind === 'interference') {
                    const dist = Math.abs(other.col - nc) + Math.abs(other.row - nr);
                    const icell = this.grid[other.row][other.col];
                    if (dist <= 5 && !icell.interferenceCleared) {
                      icell.interferenceCleared = true;
                      events.push({
                        type: 'interference_cleared',
                        col: other.col,
                        row: other.row,
                        text: 'NOISE CLEARED!',
                      });
                    }
                  }
                }
              }
            } else {
              events.push({
                type: 'cortex_delayed',
                col: nc,
                row: nr,
                valueMs: Math.round(p.elapsedMs),
                text: p.bottlenecked ? 'BOTTLENECKED!' : `DELAYED ${Math.round(p.elapsedMs)}ms`,
              });
            }
          } else {
            // Wrong destination (e.g. hazard sent to cortex or telemetry to motor)
            if (p.kind === 'hazard') {
              this.applyTissueBurn(nc, nr, 'WRONG TARGET!', events);
            }
          }
          continue;
        }

        // Arrived at a conduit cell?
        if (!nextCell.conduit) {
          p.done = true;
          if (p.kind === 'hazard') {
            this.applyTissueBurn(p.col, p.row, 'OPEN CIRCUIT!', events);
          }
          continue;
        }

        const exits = getExitDirs(nextCell, entryDir);
        if (exits.length === 0) {
          p.done = true;
          if (p.kind === 'hazard') {
            this.applyTissueBurn(nc, nr, 'DEAD END!', events);
          }
          continue;
        }

        const cKind = nextCell.conduit.kind;
        const interfered = this.isCellInterfered(nc, nr);
        const tileMs = CONDUIT_LATENCY_MS[cKind] + (interfered ? 8 : 0);
        const speed = CONDUIT_SPEED_TPS[cKind] * (interfered ? 0.55 : 1.0);

        // Bottleneck detection on standard unmyelinated axons
        let hitBottleneck = false;
        if (cKind === 'axon') {
          const sameStream = nextCell.lastSignalKind === p.kind;
          if (nextCell.activePulses >= 1 || (nextCell.refractoryTimer > 0 && !sameStream)) {
            hitBottleneck = true;
            this.bottleneckCount++;
            nextCell.bottleneckFlash = 0.85;
            events.push({
              type: 'bottleneck',
              col: nc,
              row: nr,
              text: 'BOTTLENECK +8ms!',
            });
          }
        }

        nextCell.activePulses++;
        nextCell.lastSignalKind = p.kind;

        // First exit reuses current packet; additional exits (T-junction split) spawn clones
        const firstExit = exits[0];
        p.col = nc;
        p.row = nr;
        p.fromDir = entryDir;
        p.toDir = firstExit;
        p.progress = 0;
        p.speedTilesPerSec = speed;
        p.elapsedMs += tileMs + (hitBottleneck ? 8 : 0);
        if (hitBottleneck) {
          p.bottlenecked = true;
          p.queued = true;
          p.queueTimer = 0.28;
        }

        for (let i = 1; i < exits.length; i++) {
          const clone: PulsePacket = {
            id: this.nextPulseId++,
            kind: p.kind,
            sourceId: p.sourceId,
            col: nc,
            row: nr,
            fromDir: entryDir,
            toDir: exits[i],
            progress: 0,
            speedTilesPerSec: speed,
            elapsedMs: p.elapsedMs,
            bottlenecked: p.bottlenecked,
            queued: p.queued,
            queueTimer: p.queueTimer,
            done: false,
            trail: [...p.trail],
          };
          nextCell.activePulses++;
          spawnedThisStep.push(clone);
        }
      }
    }

    if (spawnedThisStep.length > 0) {
      this.pulses.push(...spawnedThisStep);
    }
    this.pulses = this.pulses.filter((p) => !p.done);

    // 3. Check instant failure (Tissue Integrity depleted)
    if (this.tissueIntegrity <= 0) {
      this.finished = true;
      this.running = false;
      this.victory = false;
      this.failReason = 'Tissue burned! Route urgent hazards through fast Myelin Arcs directly to Spinal Motor.';
      events.push({ type: 'fail', col: 0, row: 0, reason: this.failReason });
      return events;
    }

    // 4. Check completion once all emitters finished and all pulses resolved
    const allEmitted = this.emitters.every((e) => e.emitted >= e.burstCount);
    if (allEmitted && this.pulses.length === 0) {
      this.finished = true;
      this.running = false;

      const reflexOk = this.reflexDelivered >= this.reflexExpected && this.tissueIntegrity > 0;
      const cortexOk = this.cortexDelivered >= this.cortexExpected;

      if (reflexOk && cortexOk) {
        this.victory = true;
        const speedBonus = Math.max(0, (this.level.maxReflexMs - this.peakReflexMs) * 40);
        const tissueBonus = this.tissueIntegrity * 10;
        const efficiencyBonus =
          (this.budgetLeft.myelin * 50 + this.budgetLeft.axon * 20 + this.budgetLeft.junction * 35);
        this.score = 1000 + speedBonus + tissueBonus + efficiencyBonus;
        events.push({ type: 'complete', col: Math.floor(this.level.cols / 2), row: Math.floor(this.level.rows / 2) });
      } else {
        this.victory = false;
        if (!reflexOk) {
          this.failReason =
            this.peakReflexMs > this.level.maxReflexMs
              ? `Reflex latency (${this.peakReflexMs}ms) exceeded ${this.level.maxReflexMs}ms limit. Use shorter Myelin Arcs!`
              : 'Urgent hazard signals failed to reach the Spinal Motor Output.';
        } else if (this.bottleneckCount > 0) {
          this.failReason =
            'Signal bottleneck detected! Separate streams with Bridges or upgrade congested Axons to Myelin.';
        } else {
          this.failReason = `Only ${this.cortexDelivered}/${this.cortexExpected} clean telemetry bursts reached the Sensory Cortex.`;
        }
        events.push({ type: 'fail', col: 0, row: 0, reason: this.failReason });
      }
    }

    return events;
  }

  private spawnPulse(
    kind: 'hazard' | 'telemetry',
    sourceId: string,
    col: number,
    row: number,
    fromDir: Direction | null,
    toDir: Direction,
    elapsedMs: number,
    bottlenecked: boolean
  ): void {
    this.pulses.push({
      id: this.nextPulseId++,
      kind,
      sourceId,
      col,
      row,
      fromDir,
      toDir,
      progress: 0.45,
      speedTilesPerSec: 4.5,
      elapsedMs,
      bottlenecked,
      queued: false,
      queueTimer: 0,
      done: false,
      trail: [],
    });
  }

  private applyTissueBurn(col: number, row: number, label: string, events: SimEvent[]): void {
    this.tissueIntegrity = Math.max(0, this.tissueIntegrity - 25);
    events.push({
      type: 'tissue_burn',
      col,
      row,
      text: label,
    });
  }

  getSnapshot(): SimSnapshot {
    return {
      running: this.running,
      finished: this.finished,
      victory: this.victory,
      failReason: this.failReason,
      tissueIntegrity: this.tissueIntegrity,
      peakReflexMs: this.peakReflexMs,
      reflexDelivered: this.reflexDelivered,
      reflexExpected: this.reflexExpected,
      cortexDelivered: this.cortexDelivered,
      cortexExpected: this.cortexExpected,
      bottleneckCount: this.bottleneckCount,
      fineMotorUnlocked: this.fineMotorUnlocked,
      score: this.score,
    };
  }
}
