import {
  ALL_DIRS,
  CellState,
  ConduitShape,
  DIR_DELTA,
  DIR_E,
  DIR_N,
  DIR_S,
  DIR_W,
  DreamEcho,
  FloatingText,
  GameScreen,
  LevelDef,
  Particle,
  PulsePacket,
  SensorySpark,
  ToolMode,
} from './types';
import { LEVELS } from './levels';
import { SoundEngine } from './audio';

export const WEAVE_COST = 10;
export const ECHO_RESTORE_COST = 5;
export const PRUNE_REFUND = 5;
export const PULSE_COST = 4;

const BASE_SHAPE_MASK: Record<ConduitShape, number> = {
  straight: DIR_E | DIR_W,
  elbow: DIR_N | DIR_E,
  tee: DIR_N | DIR_E | DIR_W,
  cross: DIR_N | DIR_E | DIR_S | DIR_W,
};

export function rotateMask(mask: number, steps: number): number {
  let m = mask;
  const count = ((steps % 4) + 4) % 4;
  for (let i = 0; i < count; i++) {
    let next = 0;
    if (m & DIR_N) next |= DIR_E;
    if (m & DIR_E) next |= DIR_S;
    if (m & DIR_S) next |= DIR_W;
    if (m & DIR_W) next |= DIR_N;
    m = next;
  }
  return m;
}

export function getCellMask(cell: CellState): number {
  if (cell.kind === 'empty' || cell.kind === 'barrier') return 0;
  if (cell.kind === 'conduit' && cell.shape) {
    return rotateMask(BASE_SHAPE_MASK[cell.shape], cell.rotation);
  }
  return cell.fixedMask;
}

function shapeAndRotationFromMask(mask: number): { shape: ConduitShape; rotation: number } {
  const dirs = ALL_DIRS.filter((d) => (mask & d) !== 0);
  if (dirs.length >= 4) return { shape: 'cross', rotation: 0 };
  if (dirs.length === 3) {
    for (let r = 0; r < 4; r++) {
      if (rotateMask(BASE_SHAPE_MASK.tee, r) === mask) {
        return { shape: 'tee', rotation: r };
      }
    }
  }
  if (dirs.length === 2) {
    if (mask === (DIR_E | DIR_W)) return { shape: 'straight', rotation: 0 };
    if (mask === (DIR_N | DIR_S)) return { shape: 'straight', rotation: 1 };
    for (let r = 0; r < 4; r++) {
      if (rotateMask(BASE_SHAPE_MASK.elbow, r) === mask) {
        return { shape: 'elbow', rotation: r };
      }
    }
  }
  if (dirs.length === 1) {
    const d = dirs[0];
    if (d === DIR_N || d === DIR_S) return { shape: 'straight', rotation: 1 };
    return { shape: 'straight', rotation: 0 };
  }
  return { shape: 'straight', rotation: 0 };
}

export interface SimulationCallbacks {
  onStateChange: () => void;
  onLevelClear: (levelIndex: number) => void;
  onVictory: () => void;
  onGameOver: () => void;
}

export class SynapseSimulation {
  public screen: GameScreen = 'title';
  public levelIndex = 0;
  public level: LevelDef = LEVELS[0];
  public grid: CellState[][] = [];
  public dreamEchoes: DreamEcho[] = [];
  public pulses: PulsePacket[] = [];
  public sparks: SensorySpark[] = [];
  public particles: Particle[] = [];
  public floatingTexts: FloatingText[] = [];

  public energy = 65;
  public maxEnergy = 150;
  public integrity = 100;
  public score = 0;
  public bestScore = 0;
  public simTime = 0;
  public tool: ToolMode = 'auto';
  public hoverCell: { col: number; row: number } | null = null;
  public pulseCooldown = 0;
  public paused = false;

  private nextId = 1;
  private sparkSpawnTimer = 2.5;
  private sound: SoundEngine;
  private callbacks: SimulationCallbacks;

  constructor(sound: SoundEngine, callbacks: SimulationCallbacks) {
    this.sound = sound;
    this.callbacks = callbacks;
    this.loadLevel(0, false);
  }

  public loadLevel(index: number, setPlaying = true): void {
    const clamped = Math.max(0, Math.min(LEVELS.length - 1, index));
    this.levelIndex = clamped;
    this.level = LEVELS[clamped];
    this.energy = this.level.startEnergy;
    this.integrity = 100;
    this.dreamEchoes = [];
    this.pulses = [];
    this.sparks = [];
    this.particles = [];
    this.floatingTexts = [];
    this.pulseCooldown = 0;
    this.sparkSpawnTimer = 2.2;

    this.grid = [];
    for (let r = 0; r < this.level.rows; r++) {
      const rowArr: CellState[] = [];
      for (let c = 0; c < this.level.cols; c++) {
        rowArr.push({
          col: c,
          row: r,
          kind: 'empty',
          rotation: 0,
          visualAngle: 0,
          fixedMask: 0,
          strength: 1,
          myelinated: false,
          locked: false,
          lastPulseTime: -99,
          consolidation: 0,
          consolidated: false,
          recallCooldown: 3.5, // Ready for spaced recall on first connection
          cuePulseFlash: 0,
          powered: false,
        });
      }
      this.grid.push(rowArr);
    }

    for (const def of this.level.cells) {
      const cell = this.getCell(def.col, def.row);
      if (!cell) continue;
      cell.kind = def.kind;
      cell.shape = def.shape;
      cell.rotation = def.rotation ?? 0;
      cell.visualAngle = 0;
      cell.fixedMask = def.mask ?? 0;
      cell.strength = 0.85;
      cell.locked = def.kind !== 'conduit' && def.kind !== 'empty';
    }

    this.recomputeConnectivity();
    this.spawnSensorySpark();

    if (setPlaying) {
      this.screen = 'playing';
    }
    this.callbacks.onStateChange();
  }

  public startGame(): void {
    this.score = 0;
    this.loadLevel(0, true);
    this.sound.playPulseFire();
  }

  public restartLevel(): void {
    this.loadLevel(this.levelIndex, true);
    this.sound.playClick();
  }

  public nextLevel(): void {
    if (this.levelIndex + 1 < LEVELS.length) {
      this.loadLevel(this.levelIndex + 1, true);
      this.sound.playPulseFire();
    } else {
      this.startGame();
    }
  }

  public getCell(col: number, row: number): CellState | null {
    if (row < 0 || row >= this.level.rows || col < 0 || col >= this.level.cols) {
      return null;
    }
    return this.grid[row][col];
  }

  public getAnchorCounts(): { consolidated: number; total: number } {
    let consolidated = 0;
    let total = 0;
    for (let r = 0; r < this.level.rows; r++) {
      for (let c = 0; c < this.level.cols; c++) {
        const cell = this.grid[r][c];
        if (cell.kind === 'anchor') {
          total++;
          if (cell.consolidated) consolidated++;
        }
      }
    }
    return { consolidated, total };
  }

  public recomputeConnectivity(): void {
    for (let r = 0; r < this.level.rows; r++) {
      for (let c = 0; c < this.level.cols; c++) {
        this.grid[r][c].powered = false;
      }
    }

    const queue: CellState[] = [];
    for (let r = 0; r < this.level.rows; r++) {
      for (let c = 0; c < this.level.cols; c++) {
        const cell = this.grid[r][c];
        if (cell.kind === 'cue') {
          cell.powered = true;
          queue.push(cell);
        }
      }
    }

    while (queue.length > 0) {
      const cur = queue.shift()!;
      const curMask = getCellMask(cur);
      for (const dir of ALL_DIRS) {
        if ((curMask & dir) === 0) continue;
        const { dc, dr, opp } = DIR_DELTA[dir];
        const next = this.getCell(cur.col + dc, cur.row + dr);
        if (!next || next.powered) continue;
        if ((getCellMask(next) & opp) !== 0) {
          next.powered = true;
          queue.push(next);
        }
      }
    }
  }

  public tryCollectSparkAt(gx: number, gy: number): boolean {
    let bestIdx = -1;
    let bestDist = 0.72; // Generous tap target in grid units
    for (let i = 0; i < this.sparks.length; i++) {
      const s = this.sparks[i];
      const d = Math.hypot(s.gx - gx, s.gy - gy);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    if (bestIdx >= 0) {
      const spark = this.sparks.splice(bestIdx, 1)[0];
      this.collectSpark(spark);
      return true;
    }
    return false;
  }

  private collectSpark(spark: SensorySpark): void {
    this.energy = Math.min(this.maxEnergy, this.energy + spark.energyValue);
    this.score += 50;
    this.bestScore = Math.max(this.bestScore, this.score);
    this.sound.playSparkCollect();
    this.spawnBurst(spark.gx, spark.gy, '#ffd166', 14);
    this.addFloatingText(spark.gx, spark.gy, `+${spark.energyValue} ENERGY`, '#ffd166');
    this.callbacks.onStateChange();
  }

  public interactCell(col: number, row: number, isRightClick = false): void {
    if (this.screen !== 'playing') return;
    const cell = this.getCell(col, row);
    if (!cell) return;

    // Right-click or Prune tool removes non-myelinated conduits
    if (isRightClick || this.tool === 'prune') {
      if (cell.kind === 'conduit' && !cell.myelinated) {
        cell.kind = 'empty';
        cell.shape = undefined;
        cell.rotation = 0;
        cell.strength = 1;
        this.energy = Math.min(this.maxEnergy, this.energy + PRUNE_REFUND);
        this.recomputeConnectivity();
        this.sound.playPrune();
        this.spawnBurst(col + 0.5, row + 0.5, '#5ce1ff', 8);
        this.addFloatingText(col + 0.5, row + 0.5, `+${PRUNE_REFUND} ENERGY`, '#8be9ff');
        this.callbacks.onStateChange();
      }
      return;
    }

    // Clicking a Sensory Cue fires a retrieval pulse!
    if (cell.kind === 'cue') {
      this.fireRetrievalPulse();
      return;
    }

    // Clicking an existing conduit rotates it clockwise (free, tactile!)
    if (cell.kind === 'conduit') {
      if (cell.myelinated) {
        this.addFloatingText(col + 0.5, row + 0.35, 'MYELINATED', '#ffd166');
        return;
      }
      cell.rotation = (cell.rotation + 1) % 4;
      cell.visualAngle -= Math.PI / 2; // Smooth spring-back animation
      cell.strength = Math.min(1, cell.strength + 0.06);
      this.recomputeConnectivity();
      this.sound.playRotate();
      this.spawnBurst(col + 0.5, row + 0.5, '#5ce1ff', 5);
      this.callbacks.onStateChange();
      return;
    }

    // Clicking an empty cell weaves a new conduit (or restores a Dream Echo!)
    if (cell.kind === 'empty') {
      const echoIdx = this.dreamEchoes.findIndex((e) => e.col === col && e.row === row);
      const cost = echoIdx >= 0 ? ECHO_RESTORE_COST : WEAVE_COST;

      if (this.energy < cost) {
        this.sound.playError();
        this.addFloatingText(col + 0.5, row + 0.5, 'LOW ENERGY', '#ff6b81');
        return;
      }

      this.energy -= cost;
      cell.kind = 'conduit';
      cell.strength = echoIdx >= 0 ? 1.0 : 0.9;
      cell.visualAngle = 0;

      if (echoIdx >= 0) {
        const echo = this.dreamEchoes.splice(echoIdx, 1)[0];
        cell.shape = echo.shape;
        cell.rotation = echo.rotation;
        this.integrity = Math.min(100, this.integrity + 6);
        this.score += 35;
        this.sound.playWeave(true);
        this.spawnBurst(col + 0.5, row + 0.5, '#a78bfa', 12);
        this.addFloatingText(col + 0.5, row + 0.4, 'ECHO RESTORED', '#c4b5fd');
      } else {
        if (this.tool === 'auto') {
          const inferred = this.inferSmartConduit(col, row);
          cell.shape = inferred.shape;
          cell.rotation = inferred.rotation;
        } else {
          cell.shape = this.tool;
          cell.rotation = 0;
        }
        this.sound.playWeave(false);
        this.spawnBurst(col + 0.5, row + 0.5, '#5ce1ff', 10);
      }

      this.recomputeConnectivity();
      this.callbacks.onStateChange();
    }
  }

  private inferSmartConduit(col: number, row: number): { shape: ConduitShape; rotation: number } {
    let desiredMask = 0;
    for (const dir of ALL_DIRS) {
      const { dc, dr, opp } = DIR_DELTA[dir];
      const neighbor = this.getCell(col + dc, row + dr);
      if (!neighbor) continue;
      if ((getCellMask(neighbor) & opp) !== 0) {
        desiredMask |= dir;
      }
    }
    if (desiredMask !== 0) {
      return shapeAndRotationFromMask(desiredMask);
    }
    return { shape: 'straight', rotation: 0 };
  }

  public fireRetrievalPulse(): void {
    if (this.screen !== 'playing') return;
    if (this.pulseCooldown > 0) return;

    const cost = this.energy >= PULSE_COST ? PULSE_COST : 0;
    this.energy = Math.max(0, this.energy - cost);
    this.pulseCooldown = 0.45;

    let launched = 0;
    for (let r = 0; r < this.level.rows; r++) {
      for (let c = 0; c < this.level.cols; c++) {
        const cell = this.grid[r][c];
        if (cell.kind === 'cue') {
          cell.cuePulseFlash = 1.0;
          const paths = this.tracePathsFromCue(c, r);
          for (const p of paths) {
            this.pulses.push({
              id: this.nextId++,
              path: p.nodes,
              segmentIndex: 0,
              segmentT: 0,
              speed: 4.8,
              potency: 1.0,
              hue: p.reachesAnchor ? 'gold' : 'cyan',
              targetAnchor: p.reachesAnchor,
            });
            launched++;
          }
          this.spawnBurst(c + 0.5, r + 0.5, '#ffd166', 10);
        }
      }
    }

    if (launched > 0) {
      this.sound.playPulseFire();
    } else {
      this.sound.playError();
      this.addFloatingText(this.level.cols * 0.5, 0.5, 'NO CONNECTED PATH', '#93b3d8');
    }
    this.callbacks.onStateChange();
  }

  /**
   * Traces shortest simple paths from a Sensory Cue to all reachable terminal nodes
   * (Cortex Anchors and dead-end conduits so players can reinforce unfinished branches).
   */
  private tracePathsFromCue(
    startCol: number,
    startRow: number,
  ): Array<{ nodes: Array<{ col: number; row: number }>; reachesAnchor: boolean }> {
    const start = this.getCell(startCol, startRow);
    if (!start) return [];

    const results: Array<{ nodes: Array<{ col: number; row: number }>; reachesAnchor: boolean }> = [];
    const visited = new Set<string>([`${startCol},${startRow}`]);
    const queue: Array<{
      cell: CellState;
      path: Array<{ col: number; row: number }>;
    }> = [{ cell: start, path: [{ col: startCol, row: startRow }] }];

    while (queue.length > 0) {
      const { cell, path } = queue.shift()!;
      const mask = getCellMask(cell);
      let extended = false;

      for (const dir of ALL_DIRS) {
        if ((mask & dir) === 0) continue;
        const { dc, dr, opp } = DIR_DELTA[dir];
        const next = this.getCell(cell.col + dc, cell.row + dr);
        if (!next) continue;
        if ((getCellMask(next) & opp) === 0) continue;

        const key = `${next.col},${next.row}`;
        if (next.kind === 'anchor') {
          results.push({
            nodes: [...path, { col: next.col, row: next.row }],
            reachesAnchor: true,
          });
          extended = true;
          continue;
        }
        if (visited.has(key)) continue;
        visited.add(key);
        queue.push({
          cell: next,
          path: [...path, { col: next.col, row: next.row }],
        });
        extended = true;
      }

      if (!extended && path.length > 1) {
        results.push({ nodes: path, reachesAnchor: false });
      }
    }

    return results;
  }

  private myelinatePath(path: Array<{ col: number; row: number }>): void {
    for (const pt of path) {
      const cell = this.getCell(pt.col, pt.row);
      if (cell && cell.kind === 'conduit') {
        cell.myelinated = true;
        cell.strength = 1.0;
        this.spawnBurst(pt.col + 0.5, pt.row + 0.5, '#ffd166', 6);
      }
    }
  }

  private spawnSensorySpark(): void {
    if (this.sparks.length >= 3) return;
    const edge = Math.floor(Math.random() * 4);
    const cols = this.level.cols;
    const rows = this.level.rows;
    let gx = 0.5;
    let gy = 0.5;
    let vx = 0;
    let vy = 0;

    if (edge === 0) {
      gx = 0.4 + Math.random() * (cols - 0.8);
      gy = 0.2;
      vx = (Math.random() - 0.5) * 0.25;
      vy = 0.18 + Math.random() * 0.14;
    } else if (edge === 1) {
      gx = cols - 0.2;
      gy = 0.4 + Math.random() * (rows - 0.8);
      vx = -(0.18 + Math.random() * 0.14);
      vy = (Math.random() - 0.5) * 0.25;
    } else if (edge === 2) {
      gx = 0.4 + Math.random() * (cols - 0.8);
      gy = rows - 0.2;
      vx = (Math.random() - 0.5) * 0.25;
      vy = -(0.18 + Math.random() * 0.14);
    } else {
      gx = 0.2;
      gy = 0.4 + Math.random() * (rows - 0.8);
      vx = 0.18 + Math.random() * 0.14;
      vy = (Math.random() - 0.5) * 0.25;
    }

    this.sparks.push({
      id: this.nextId++,
      gx,
      gy,
      vx,
      vy,
      phase: Math.random() * Math.PI * 2,
      energyValue: 20,
      ttl: 18,
      maxTtl: 18,
    });
  }

  public spawnBurst(gx: number, gy: number, color: string, count: number): void {
    for (let i = 0; i < count; i++) {
      if (this.particles.length > 220) break;
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const speed = 0.6 + Math.random() * 1.9;
      this.particles.push({
        x: gx,
        y: gy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: 1.8 + Math.random() * 2.5,
        color,
        alpha: 1,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
      });
    }
  }

  public addFloatingText(gx: number, gy: number, text: string, color: string): void {
    this.floatingTexts.push({
      x: gx,
      y: gy,
      text,
      color,
      life: 1.15,
      maxLife: 1.15,
    });
  }

  public step(dt: number): void {
    if (this.paused) return;
    const clampedDt = Math.min(dt, 0.05);
    this.simTime += clampedDt;

    // Smooth visual animations even on non-playing screens
    for (let r = 0; r < this.level.rows; r++) {
      for (let c = 0; c < this.level.cols; c++) {
        const cell = this.grid[r][c];
        if (Math.abs(cell.visualAngle) > 0.002) {
          cell.visualAngle *= Math.pow(0.0008, clampedDt);
        } else {
          cell.visualAngle = 0;
        }
        if (cell.cuePulseFlash > 0) {
          cell.cuePulseFlash = Math.max(0, cell.cuePulseFlash - clampedDt * 2.2);
        }
      }
    }

    // Update particles & floating text
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * clampedDt;
      p.y += p.vy * clampedDt;
      p.vx *= Math.pow(0.25, clampedDt);
      p.vy *= Math.pow(0.25, clampedDt);
      p.life -= clampedDt;
      p.alpha = Math.max(0, p.life / p.maxLife);
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.y -= 0.42 * clampedDt;
      ft.life -= clampedDt;
      if (ft.life <= 0) this.floatingTexts.splice(i, 1);
    }

    if (this.screen !== 'playing') return;

    if (this.pulseCooldown > 0) {
      this.pulseCooldown = Math.max(0, this.pulseCooldown - clampedDt);
    }

    // Update drifting sensory sparks
    this.sparkSpawnTimer -= clampedDt;
    if (this.sparkSpawnTimer <= 0) {
      this.sparkSpawnTimer = this.level.sparkInterval;
      this.spawnSensorySpark();
    }

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.phase += clampedDt * 2.6;
      s.gx += (s.vx + Math.sin(s.phase) * 0.08) * clampedDt;
      s.gy += (s.vy + Math.cos(s.phase * 0.8) * 0.08) * clampedDt;
      s.ttl -= clampedDt;
      // Gentle bounce inside grid bounds
      if (s.gx < 0.25 || s.gx > this.level.cols - 0.25) s.vx *= -1;
      if (s.gy < 0.25 || s.gy > this.level.rows - 0.25) s.vy *= -1;
      s.gx = Math.max(0.2, Math.min(this.level.cols - 0.2, s.gx));
      s.gy = Math.max(0.2, Math.min(this.level.rows - 0.2, s.gy));
      if (s.ttl <= 0) {
        this.sparks.splice(i, 1);
      }
    }

    // Update Dream Echoes
    for (let i = this.dreamEchoes.length - 1; i >= 0; i--) {
      this.dreamEchoes[i].ttl -= clampedDt;
      if (this.dreamEchoes[i].ttl <= 0) {
        this.dreamEchoes.splice(i, 1);
      }
    }

    // Update active retrieval pulses
    let stateChanged = false;
    for (let i = this.pulses.length - 1; i >= 0; i--) {
      const pulse = this.pulses[i];
      pulse.segmentT += pulse.speed * clampedDt;

      // Compute current grid-space position for spark collection
      const segA = pulse.path[pulse.segmentIndex];
      const segB = pulse.path[Math.min(pulse.segmentIndex + 1, pulse.path.length - 1)];
      const px = segA.col + (segB.col - segA.col) * Math.min(1, pulse.segmentT) + 0.5;
      const py = segA.row + (segB.row - segA.row) * Math.min(1, pulse.segmentT) + 0.5;

      // Collect any sensory spark intersected by this pulse
      for (let si = this.sparks.length - 1; si >= 0; si--) {
        const sp = this.sparks[si];
        if (Math.hypot(sp.gx - px, sp.gy - py) < 0.6) {
          this.sparks.splice(si, 1);
          this.collectSpark(sp);
        }
      }

      if (pulse.segmentT >= 1.0) {
        pulse.segmentT -= 1.0;
        pulse.segmentIndex++;

        const arrived = pulse.path[Math.min(pulse.segmentIndex, pulse.path.length - 1)];
        const arrivedCell = this.getCell(arrived.col, arrived.row);

        if (arrivedCell) {
          arrivedCell.lastPulseTime = this.simTime;
          if (arrivedCell.kind === 'conduit') {
            arrivedCell.strength = Math.min(1.0, arrivedCell.strength + 0.55 * pulse.potency);
          } else if (arrivedCell.kind === 'relay') {
            pulse.potency = 1.35;
            this.spawnBurst(arrived.col + 0.5, arrived.row + 0.5, '#5ce1ff', 8);
          } else if (arrivedCell.kind === 'anchor') {
            this.handleAnchorPulseHit(arrivedCell, pulse);
            stateChanged = true;
          }
        }

        if (pulse.segmentIndex >= pulse.path.length - 1) {
          this.pulses.splice(i, 1);
        }
      }
    }

    // Synaptic Drift & Anchor Cooldowns
    let brokenAny = false;
    let unconsolidatedAnchors = 0;

    for (let r = 0; r < this.level.rows; r++) {
      for (let c = 0; c < this.level.cols; c++) {
        const cell = this.grid[r][c];
        if (cell.kind === 'anchor' && !cell.consolidated) {
          cell.recallCooldown += clampedDt;
          unconsolidatedAnchors++;
        } else if (cell.kind === 'conduit' && !cell.myelinated) {
          const driftMult = cell.powered ? 0.85 : 1.1;
          cell.strength -= this.level.driftRate * driftMult * clampedDt;
          if (cell.strength <= 0) {
            // Pathway breaks into a lingering Dream Echo!
            if (cell.shape) {
              this.dreamEchoes.push({
                id: this.nextId++,
                col: cell.col,
                row: cell.row,
                shape: cell.shape,
                rotation: cell.rotation,
                ttl: 14,
                maxTtl: 14,
              });
            }
            cell.kind = 'empty';
            cell.shape = undefined;
            cell.rotation = 0;
            cell.strength = 1;
            this.integrity = Math.max(0, this.integrity - 14);
            brokenAny = true;
            this.sound.playDreamEchoBreak();
            this.spawnBurst(c + 0.5, r + 0.5, '#818cf8', 14);
            this.addFloatingText(c + 0.5, r + 0.5, 'DREAM ECHO', '#a5b4fc');
          }
        }
      }
    }

    // Subtle background drift pressure on Network Stability
    if (unconsolidatedAnchors > 0) {
      this.integrity = Math.max(0, this.integrity - clampedDt * 0.42);
    }

    if (brokenAny) {
      this.recomputeConnectivity();
      stateChanged = true;
    }

    if (this.integrity <= 0) {
      this.integrity = 0;
      this.screen = 'gameover';
      this.sound.playGameOver();
      this.callbacks.onGameOver();
      this.callbacks.onStateChange();
      return;
    }

    if (stateChanged) {
      this.callbacks.onStateChange();
    }
  }

  private handleAnchorPulseHit(anchor: CellState, pulse: PulsePacket): void {
    if (anchor.consolidated) {
      // Already locked, give a tiny energy trickle
      this.energy = Math.min(this.maxEnergy, this.energy + 3);
      return;
    }

    const inSpacedWindow = anchor.recallCooldown >= 2.2 && anchor.recallCooldown <= 10.0;
    const gain = (inSpacedWindow ? 0.38 : 0.22) * pulse.potency;
    anchor.consolidation = Math.min(1.0, anchor.consolidation + gain);
    anchor.recallCooldown = 0;
    this.integrity = Math.min(100, this.integrity + (inSpacedWindow ? 10 : 5));
    this.energy = Math.min(this.maxEnergy, this.energy + 6);

    const pts = inSpacedWindow ? 120 : 60;
    this.score += pts;
    this.bestScore = Math.max(this.bestScore, this.score);

    this.spawnBurst(anchor.col + 0.5, anchor.row + 0.5, '#ffd166', 18);

    if (anchor.consolidation >= 1.0) {
      anchor.consolidated = true;
      this.score += 300;
      this.bestScore = Math.max(this.bestScore, this.score);
      this.integrity = Math.min(100, this.integrity + 18);
      this.myelinatePath(pulse.path);
      this.sound.playAnchorConsolidated();
      this.spawnBurst(anchor.col + 0.5, anchor.row + 0.5, '#fff3b0', 28);
      this.addFloatingText(anchor.col + 0.5, anchor.row + 0.35, 'CONSOLIDATED!', '#ffd166');

      const { consolidated, total } = this.getAnchorCounts();
      if (consolidated >= total && total > 0) {
        this.score += Math.round(this.integrity * 5);
        this.bestScore = Math.max(this.bestScore, this.score);
        if (this.levelIndex + 1 >= LEVELS.length) {
          this.screen = 'victory';
          this.sound.playLevelComplete();
          this.callbacks.onVictory();
        } else {
          this.screen = 'level_clear';
          this.sound.playLevelComplete();
          this.callbacks.onLevelClear(this.levelIndex);
        }
      }
    } else {
      this.sound.playAnchorHit(inSpacedWindow);
      const label = inSpacedWindow
        ? `SPACED RECALL +${Math.round(gain * 100)}%`
        : `+${Math.round(gain * 100)}% ENGRAM`;
      this.addFloatingText(
        anchor.col + 0.5,
        anchor.row + 0.35,
        label,
        inSpacedWindow ? '#ffd166' : '#7dd3fc',
      );
    }
  }
}
