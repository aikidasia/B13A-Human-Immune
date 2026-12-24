import {
  CHAPERONE_MAX_CHARGES,
  GRID_SIZE,
  INITIAL_ENERGY,
  INITIAL_PURGE_CHARGES,
  MAX_ENERGY,
  STABILITY_FAIL_THRESHOLD,
  THERMAL_COOLDOWN_SECONDS,
  THERMAL_RADIUS_TILES,
  TOOL_CONFIG,
} from './constants';
import type {
  AudioCue,
  FloatingLabel,
  GameStateSnapshot,
  RippleVfx,
  ScreenState,
  ShardParticle,
  TelegraphEdge,
  Tile,
  TileKind,
  ToolId,
} from './types';

const ORTHO_DIRS: ReadonlyArray<[number, number]> = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
];

export class OrigamiSimulation {
  public screen: ScreenState = 'title';
  public paused = false;
  public grid: Tile[][] = [];
  public telegraphs: TelegraphEdge[] = [];
  public ripples: RippleVfx[] = [];
  public particles: ShardParticle[] = [];
  public labels: FloatingLabel[] = [];
  public energyHistory: number[] = [];

  public score = 0;
  public bestScore = 0;
  public wave = 1;
  public waveTicksRemaining = 6;
  public totalTicks = 0;
  public energy = INITIAL_ENERGY;
  public purgeCharges = INITIAL_PURGE_CHARGES;
  public thermalCooldown = 0;
  public selectedTool: ToolId = 'chaperone';
  public refoldedCount = 0;
  public stability = 100;
  public gameOverReason = '';

  public hoverRow = 3;
  public hoverCol = 3;
  public pointerOnGrid = false;

  public time = 0;
  public tickTimer = 0;
  public tickDuration = 3.4;
  public screenShake = 0;
  public bannerText = '';
  public bannerTimer = 0;

  private rngState = 1337;
  private onAudio: (cue: AudioCue) => void;
  private onStateChange: () => void;

  constructor(onAudio: (cue: AudioCue) => void, onStateChange: () => void) {
    this.onAudio = onAudio;
    this.onStateChange = onStateChange;
    this.initTitleBoard();
  }

  private nextRand(): number {
    // Mulberry32 deterministic PRNG
    this.rngState = (this.rngState + 0x6d2b79f5) | 0;
    let t = Math.imul(this.rngState ^ (this.rngState >>> 15), 1 | this.rngState);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  private createFreshGrid(): Tile[][] {
    const g: Tile[][] = [];
    for (let r = 0; r < GRID_SIZE; r++) {
      const row: Tile[] = [];
      for (let c = 0; c < GRID_SIZE; c++) {
        row.push({
          row: r,
          col: c,
          kind: 'normal',
          phase: (r * 0.65 + c * 0.85) % (Math.PI * 2),
          foldAnim: 1,
          stressTicks: 0,
          stunTicks: 0,
          healProgress: 0,
          prionAge: 0,
          charges: 0,
          flash: 0,
          variant: (r * 3 + c * 5) % 4,
        });
      }
      g.push(row);
    }
    return g;
  }

  public initTitleBoard(): void {
    this.screen = 'title';
    this.paused = false;
    this.rngState = 7221;
    this.grid = this.createFreshGrid();
    // Decorative live origami composition for the title backdrop
    this.setTileKind(this.grid[2][2], 'prion', false);
    this.setTileKind(this.grid[2][3], 'stressed', false);
    this.setTileKind(this.grid[5][5], 'prion', false);
    this.setTileKind(this.grid[4][5], 'chaperone', false);
    this.setTileKind(this.grid[3][4], 'barrier', false);
    this.energyHistory = new Array(28).fill(86);
    this.recomputeTelegraphs();
    this.recomputeStability();
  }

  public startNewGame(): void {
    this.screen = 'playing';
    this.paused = false;
    this.rngState = (Date.now() & 0xfffffff) ^ 0x51a7;
    this.grid = this.createFreshGrid();
    this.ripples = [];
    this.particles = [];
    this.labels = [];

    this.score = 0;
    this.wave = 1;
    this.waveTicksRemaining = 6;
    this.totalTicks = 0;
    this.energy = INITIAL_ENERGY;
    this.purgeCharges = INITIAL_PURGE_CHARGES;
    this.thermalCooldown = 0;
    this.selectedTool = 'chaperone';
    this.refoldedCount = 0;
    this.tickDuration = 3.5;
    this.tickTimer = 0;
    this.screenShake = 0;
    this.gameOverReason = '';
    this.energyHistory = new Array(28).fill(95);

    // Seed 2 well-spaced initial prion seeds
    this.seedPrions(2, true);
    this.recomputeTelegraphs();
    this.recomputeStability();
    this.showBanner('WAVE 01 — CONTAIN THE MISFOLD', 2.4);
    this.onAudio('paper_fold');
    this.onStateChange();
  }

  public showBanner(text: string, duration = 2.0): void {
    this.bannerText = text;
    this.bannerTimer = duration;
  }

  private setTileKind(tile: Tile, kind: TileKind, animate = true): void {
    tile.kind = kind;
    tile.foldAnim = animate ? 0 : 1;
    tile.flash = animate ? 0.9 : 0;
    if (kind === 'normal') {
      tile.stressTicks = 0;
      tile.stunTicks = 0;
      tile.healProgress = 0;
      tile.prionAge = 0;
      tile.charges = 0;
    } else if (kind === 'stressed') {
      tile.stressTicks = 0;
      tile.stunTicks = 0;
      tile.healProgress = 0;
      tile.prionAge = 0;
    } else if (kind === 'prion') {
      tile.stressTicks = 0;
      tile.stunTicks = 0;
      tile.healProgress = 0;
      tile.prionAge = 0;
    } else if (kind === 'chaperone') {
      tile.charges = CHAPERONE_MAX_CHARGES;
      tile.stressTicks = 0;
      tile.healProgress = 0;
    } else if (kind === 'barrier') {
      tile.stressTicks = 0;
      tile.charges = 0;
    } else if (kind === 'amyloid') {
      tile.stunTicks = 0;
      tile.healProgress = 0;
    }
  }

  private inBounds(r: number, c: number): boolean {
    return r >= 0 && r < GRID_SIZE && c >= 0 && c < GRID_SIZE;
  }

  private getNeighbors(r: number, c: number): Tile[] {
    const out: Tile[] = [];
    for (const [dr, dc] of ORTHO_DIRS) {
      const nr = r + dr;
      const nc = c + dc;
      if (this.inBounds(nr, nc)) out.push(this.grid[nr][nc]);
    }
    return out;
  }

  private isShieldedByChaperone(r: number, c: number): Tile | null {
    for (const nb of this.getNeighbors(r, c)) {
      if (nb.kind === 'chaperone' && nb.charges > 0) return nb;
    }
    return null;
  }

  private seedPrions(count: number, keepCentral = false): void {
    const candidates: Tile[] = [];
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const t = this.grid[r][c];
        if (t.kind !== 'normal') continue;
        if (keepCentral && (r === 0 || r === GRID_SIZE - 1 || c === 0 || c === GRID_SIZE - 1)) {
          continue;
        }
        // Avoid spawning directly next to a chaperone if possible
        if (this.isShieldedByChaperone(r, c)) continue;
        candidates.push(t);
      }
    }

    // Fallback to any normal tile if filtered list is too small
    if (candidates.length < count) {
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          const t = this.grid[r][c];
          if (t.kind === 'normal' && !candidates.includes(t)) candidates.push(t);
        }
      }
    }

    const picked: Tile[] = [];
    for (let i = 0; i < count && candidates.length > 0; i++) {
      // Pick candidate farthest from already-picked seeds for interesting spread
      let bestIdx = Math.floor(this.nextRand() * candidates.length);
      if (picked.length > 0) {
        let bestDist = -1;
        for (let k = 0; k < Math.min(8, candidates.length); k++) {
          const idx = Math.floor(this.nextRand() * candidates.length);
          const cand = candidates[idx];
          let minD = 999;
          for (const p of picked) {
            minD = Math.min(minD, Math.abs(p.row - cand.row) + Math.abs(p.col - cand.col));
          }
          if (minD > bestDist) {
            bestDist = minD;
            bestIdx = idx;
          }
        }
      }
      const chosen = candidates.splice(bestIdx, 1)[0];
      this.setTileKind(chosen, 'prion', true);
      picked.push(chosen);
      this.spawnRipple(chosen.col + 0.5, chosen.row + 0.5, 1.35, '#f43f5e', 3, 2.2);
      this.spawnShards(chosen.col + 0.5, chosen.row + 0.5, '#f43f5e', 7);
    }
  }

  public selectTool(tool: ToolId): void {
    if (this.selectedTool !== tool) {
      this.selectedTool = tool;
      this.onAudio('click');
      this.onStateChange();
    }
  }

  public actAt(row: number, col: number): boolean {
    if (this.screen !== 'playing' || this.paused) return false;
    if (!this.inBounds(row, col)) return false;

    const tile = this.grid[row][col];
    const cfg = TOOL_CONFIG[this.selectedTool];

    if (this.selectedTool === 'chaperone') {
      if (tile.kind !== 'normal' && tile.kind !== 'stressed' && tile.kind !== 'barrier') {
        this.addLabel(row, col, 'BLOCKED', '#f6ad55');
        return false;
      }
      if (this.energy < cfg.cost) {
        this.addLabel(row, col, 'LOW ATP', '#f6ad55');
        return false;
      }
      this.energy -= cfg.cost;
      this.setTileKind(tile, 'chaperone', true);
      this.spawnRipple(col + 0.5, row + 0.5, 1.65, '#34d399', 4, 2.5);
      this.spawnShards(col + 0.5, row + 0.5, '#6ee7b7', 10);
      this.addLabel(row, col, 'CHAPERONE', '#34d399');
      this.onAudio('chaperone');
      this.recomputeTelegraphs();
      this.recomputeStability();
      this.onStateChange();
      return true;
    }

    if (this.selectedTool === 'barrier') {
      if (tile.kind !== 'normal' && tile.kind !== 'stressed') {
        this.addLabel(row, col, 'INVALID', '#94a3b8');
        return false;
      }
      if (this.energy < cfg.cost) {
        this.addLabel(row, col, 'LOW ATP', '#f6ad55');
        return false;
      }
      this.energy -= cfg.cost;
      this.setTileKind(tile, 'barrier', true);
      this.spawnRipple(col + 0.5, row + 0.5, 1.15, '#cbd5e1', 4, 2.0);
      this.spawnShards(col + 0.5, row + 0.5, '#cbd5e1', 8);
      this.addLabel(row, col, 'ISOLATED', '#e2e8f0');
      this.onAudio('barrier');
      this.recomputeTelegraphs();
      this.recomputeStability();
      this.onStateChange();
      return true;
    }

    if (this.selectedTool === 'thermal') {
      return this.triggerThermalPulse(row, col);
    }

    if (this.selectedTool === 'purge') {
      return this.triggerGridPurge(row, col);
    }

    return false;
  }

  public triggerThermalPulse(centerRow: number, centerCol: number): boolean {
    if (this.screen !== 'playing' || this.paused) return false;
    if (this.thermalCooldown > 0) {
      this.addLabel(centerRow, centerCol, `CD ${Math.ceil(this.thermalCooldown)}s`, '#f6ad55');
      return false;
    }
    const cost = TOOL_CONFIG.thermal.cost;
    if (this.energy < cost) {
      this.addLabel(centerRow, centerCol, 'LOW ATP', '#f6ad55');
      return false;
    }

    this.energy -= cost;
    this.thermalCooldown = THERMAL_COOLDOWN_SECONDS;
    // Slow down the next fold cascade slightly
    this.tickTimer = Math.max(0, this.tickTimer - 1.6);

    let affected = 0;
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const dist = Math.hypot(r - centerRow, c - centerCol);
        if (dist <= THERMAL_RADIUS_TILES) {
          const t = this.grid[r][c];
          t.flash = 1;
          if (t.kind === 'stressed') {
            this.setTileKind(t, 'normal', true);
            affected++;
            this.score += 15;
          } else if (t.kind === 'prion') {
            t.stunTicks = Math.max(t.stunTicks, 2);
            t.healProgress += 1;
            affected++;
            this.score += 20;
            this.spawnShards(c + 0.5, r + 0.5, '#f6ad55', 6);
          }
        }
      }
    }

    this.spawnRipple(centerCol + 0.5, centerRow + 0.5, THERMAL_RADIUS_TILES + 0.5, '#f6ad55', 8, 3.5);
    this.spawnRipple(centerCol + 0.5, centerRow + 0.5, THERMAL_RADIUS_TILES * 0.7, '#38d9c0', 6, 2.2);
    this.screenShake = Math.max(this.screenShake, 0.25);
    this.addLabel(
      centerRow,
      centerCol,
      affected > 0 ? `SCATTER x${affected}` : 'THERMAL PULSE',
      '#f6ad55'
    );
    this.onAudio('thermal');
    this.recomputeTelegraphs();
    this.recomputeStability();
    this.onStateChange();
    return true;
  }

  public triggerThermalAtBestTarget(): boolean {
    if (this.pointerOnGrid) {
      return this.triggerThermalPulse(this.hoverRow, this.hoverCol);
    }
    // Otherwise target the tile with the most nearby prions/stressed tiles
    let bestR = Math.floor(GRID_SIZE / 2);
    let bestC = Math.floor(GRID_SIZE / 2);
    let bestScore = -1;
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        let s = 0;
        for (let rr = 0; rr < GRID_SIZE; rr++) {
          for (let cc = 0; cc < GRID_SIZE; cc++) {
            if (Math.hypot(rr - r, cc - c) <= THERMAL_RADIUS_TILES) {
              const k = this.grid[rr][cc].kind;
              if (k === 'prion') s += 3;
              else if (k === 'stressed') s += 1.5;
            }
          }
        }
        if (s > bestScore) {
          bestScore = s;
          bestR = r;
          bestC = c;
        }
      }
    }
    return this.triggerThermalPulse(bestR, bestC);
  }

  public triggerGridPurge(centerRow: number, centerCol: number): boolean {
    if (this.screen !== 'playing' || this.paused) return false;
    if (this.purgeCharges <= 0) {
      this.addLabel(centerRow, centerCol, 'NO CHARGES', '#f43f5e');
      return false;
    }
    const cost = TOOL_CONFIG.purge.cost;
    if (this.energy < cost) {
      this.addLabel(centerRow, centerCol, 'LOW ATP', '#f6ad55');
      return false;
    }

    this.energy -= cost;
    this.purgeCharges -= 1;

    let cleared = 0;
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const nr = centerRow + dr;
        const nc = centerCol + dc;
        if (!this.inBounds(nr, nc)) continue;
        const t = this.grid[nr][nc];
        if (t.kind === 'amyloid' || t.kind === 'prion' || t.kind === 'stressed') {
          if (t.kind === 'amyloid' || t.kind === 'prion') {
            this.refoldedCount++;
          }
          this.setTileKind(t, 'normal', true);
          cleared++;
          this.spawnShards(nc + 0.5, nr + 0.5, '#38d9c0', 8);
        }
      }
    }

    this.score += cleared * 35;
    this.spawnRipple(centerCol + 0.5, centerRow + 0.5, 2.8, '#f43f5e', 4, 4.0);
    this.spawnRipple(centerCol + 0.5, centerRow + 0.5, 2.1, '#edf4f7', 4, 2.4);
    this.screenShake = Math.max(this.screenShake, 0.55);
    this.addLabel(centerRow, centerCol, `PURGED ${cleared}`, '#38d9c0');
    this.onAudio('purge');
    this.recomputeTelegraphs();
    this.recomputeStability();
    this.checkWaveAdvance();
    this.onStateChange();
    return true;
  }

  public recomputeTelegraphs(): void {
    const edges: TelegraphEdge[] = [];
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const t = this.grid[r][c];
        if (t.kind !== 'prion' || t.stunTicks > 0) continue;

        const neighbors = this.getNeighbors(r, c).filter(
          (nb) => nb.kind === 'normal' || nb.kind === 'stressed'
        );
        if (neighbors.length === 0) continue;

        // Prioritize stressed neighbors, then unshielded normal neighbors
        neighbors.sort((a, b) => {
          const sa = (a.kind === 'stressed' ? 4 : 0) + (this.isShieldedByChaperone(a.row, a.col) ? 0 : 2);
          const sb = (b.kind === 'stressed' ? 4 : 0) + (this.isShieldedByChaperone(b.row, b.col) ? 0 : 2);
          if (sb !== sa) return sb - sa;
          return (a.row * 7 + a.col * 13) - (b.row * 7 + b.col * 13);
        });

        const target = neighbors[0];
        edges.push({
          fromRow: r,
          fromCol: c,
          toRow: target.row,
          toCol: target.col,
          blockedByChaperone: this.isShieldedByChaperone(target.row, target.col) !== null,
        });
      }
    }
    this.telegraphs = edges;
  }

  private executeCascadeTick(): void {
    this.totalTicks++;
    this.waveTicksRemaining--;

    // 1. Chaperone healing & prion refolding
    const chaperones: Tile[] = [];
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (this.grid[r][c].kind === 'chaperone') chaperones.push(this.grid[r][c]);
      }
    }

    for (const ch of chaperones) {
      if (ch.charges <= 0) continue;
      for (const nb of this.getNeighbors(ch.row, ch.col)) {
        if (nb.kind === 'stressed') {
          this.setTileKind(nb, 'normal', true);
          this.score += 10;
          this.spawnShards(nb.col + 0.5, nb.row + 0.5, '#34d399', 5);
        } else if (nb.kind === 'prion') {
          nb.healProgress += 1;
          nb.flash = 0.9;
          if (nb.healProgress >= 2) {
            this.setTileKind(nb, 'normal', true);
            this.refoldedCount++;
            this.score += 45;
            this.energy = Math.min(MAX_ENERGY, this.energy + 12);
            ch.charges = Math.max(0, ch.charges - 1);
            this.spawnRipple(nb.col + 0.5, nb.row + 0.5, 1.3, '#34d399', 6, 2.2);
            this.spawnShards(nb.col + 0.5, nb.row + 0.5, '#6ee7b7', 9);
            this.addLabel(nb.row, nb.col, '+45 REFOLD', '#34d399');
            this.onAudio('chaperone');
          }
        }
      }
    }

    // 2. Prion contagion bumps along telegraphed edges
    const bumpCounts = new Map<string, number>();
    let anySpread = false;

    for (const edge of this.telegraphs) {
      const src = this.grid[edge.fromRow][edge.fromCol];
      const dst = this.grid[edge.toRow][edge.toCol];
      if (src.kind !== 'prion' || src.stunTicks > 0) continue;
      if (dst.kind !== 'normal' && dst.kind !== 'stressed') continue;

      const shield = this.isShieldedByChaperone(dst.row, dst.col);
      if (shield) {
        shield.charges = Math.max(0, shield.charges - 1);
        shield.flash = 1;
        dst.flash = 0.8;
        this.score += 10;
        this.addLabel(dst.row, dst.col, 'SHIELDED', '#34d399');
        if (shield.charges <= 0) {
          this.setTileKind(shield, 'normal', true);
          this.addLabel(shield.row, shield.col, 'SPENT', '#94a3b8');
        }
        continue;
      }

      const key = `${dst.row},${dst.col}`;
      bumpCounts.set(key, (bumpCounts.get(key) ?? 0) + 1);
    }

    for (const [key, count] of bumpCounts.entries()) {
      const [rStr, cStr] = key.split(',');
      const tile = this.grid[Number(rStr)][Number(cStr)];
      if (tile.kind === 'stressed' || count >= 2) {
        this.setTileKind(tile, 'prion', true);
        this.spawnShards(tile.col + 0.5, tile.row + 0.5, '#f43f5e', 7);
        anySpread = true;
      } else if (tile.kind === 'normal') {
        this.setTileKind(tile, 'stressed', true);
        this.spawnShards(tile.col + 0.5, tile.row + 0.5, '#f59e0b', 4);
        anySpread = true;
      }
    }

    if (anySpread) {
      this.onAudio('paper_fold');
    }

    // 3. Advance stressed decay & prion aging / amyloid clumping
    const newlyClumped: Tile[] = [];
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const t = this.grid[r][c];
        if (t.kind === 'stressed') {
          t.stressTicks++;
          if (t.stressTicks >= 3 && !this.isShieldedByChaperone(r, c)) {
            this.setTileKind(t, 'prion', true);
            this.spawnShards(c + 0.5, r + 0.5, '#f43f5e', 6);
          }
        } else if (t.kind === 'prion') {
          if (t.stunTicks > 0) {
            t.stunTicks--;
          } else {
            t.prionAge++;
            const adjBad = this.getNeighbors(r, c).filter(
              (nb) => nb.kind === 'prion' || nb.kind === 'amyloid'
            ).length;
            if ((t.prionAge >= 3 && adjBad >= 1) || (t.prionAge >= 5 && adjBad === 0)) {
              newlyClumped.push(t);
            }
          }
        }
      }
    }

    for (const clump of newlyClumped) {
      this.setTileKind(clump, 'amyloid', true);
      this.spawnRipple(clump.col + 0.5, clump.row + 0.5, 1.4, '#ff4d6d', 6, 2.5);
      this.spawnShards(clump.col + 0.5, clump.row + 0.5, '#ff4d6d', 8);
      this.addLabel(clump.row, clump.col, 'CLUMP LOCK', '#ff4d6d');
    }
    if (newlyClumped.length > 0) {
      this.screenShake = Math.max(this.screenShake, 0.22);
      this.onAudio('clump');
    }

    // 4. Radial Pressure Waves from dense amyloid clusters (>= 3 connected)
    if (this.totalTicks % 2 === 0) {
      this.emitAmyloidPressureWaves();
    }

    // 5. Passive energy gain per tick based on healthy ribbons
    const counts = this.countTiles();
    const tickEnergy = Math.round(4 + counts.normal * 0.22);
    this.energy = Math.min(MAX_ENERGY, this.energy + tickEnergy);
    this.score += Math.round(counts.normal * 0.5);

    this.recomputeStability();
    this.energyHistory.push(this.stability);
    if (this.energyHistory.length > 28) this.energyHistory.shift();

    // 6. Check loss or wave advance
    if (
      this.stability < STABILITY_FAIL_THRESHOLD ||
      counts.amyloids + counts.prions >= GRID_SIZE * GRID_SIZE - 2
    ) {
      this.triggerGameOver('Indestructible amyloid clumps locked the protein lattice.');
      return;
    }

    this.checkWaveAdvance();
    this.recomputeTelegraphs();
    this.onStateChange();
  }

  private emitAmyloidPressureWaves(): void {
    const visited = new Set<string>();
    let waveFired = false;

    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const key = `${r},${c}`;
        if (visited.has(key) || this.grid[r][c].kind !== 'amyloid') continue;

        // BFS connected amyloid cluster
        const cluster: Tile[] = [];
        const queue: Tile[] = [this.grid[r][c]];
        visited.add(key);
        while (queue.length > 0) {
          const cur = queue.shift()!;
          cluster.push(cur);
          for (const nb of this.getNeighbors(cur.row, cur.col)) {
            const nk = `${nb.row},${nb.col}`;
            if (!visited.has(nk) && nb.kind === 'amyloid') {
              visited.add(nk);
              queue.push(nb);
            }
          }
        }

        if (cluster.length >= 3) {
          waveFired = true;
          let avgR = 0;
          let avgC = 0;
          for (const t of cluster) {
            avgR += t.row;
            avgC += t.col;
          }
          avgR /= cluster.length;
          avgC /= cluster.length;

          this.spawnRipple(avgC + 0.5, avgR + 0.5, 2.9, '#ff4d6d', 8, 3.2);
          this.addLabel(Math.round(avgR), Math.round(avgC), 'PRESSURE WAVE', '#ff4d6d');

          // Stress normal tiles within distance 2.2 unless shielded or adjacent to barrier
          for (let rr = 0; rr < GRID_SIZE; rr++) {
            for (let cc = 0; cc < GRID_SIZE; cc++) {
              const target = this.grid[rr][cc];
              if (target.kind !== 'normal') continue;
              const d = Math.hypot(rr - avgR, cc - avgC);
              if (d <= 2.35 && !this.isShieldedByChaperone(rr, cc)) {
                // Barriers adjacent to target absorb radial wave
                const hasBarrierCover = this.getNeighbors(rr, cc).some((n) => n.kind === 'barrier');
                if (!hasBarrierCover) {
                  this.setTileKind(target, 'stressed', true);
                }
              }
            }
          }
        }
      }
    }

    if (waveFired) {
      this.screenShake = Math.max(this.screenShake, 0.35);
      this.onAudio('pressure');
    }
  }

  private checkWaveAdvance(): void {
    const counts = this.countTiles();
    const eradicated = counts.prions === 0;
    if (eradicated || this.waveTicksRemaining <= 0) {
      const clearBonus = (eradicated ? 140 : 75) + this.wave * 30;
      this.score += clearBonus;
      this.energy = Math.min(MAX_ENERGY, this.energy + 22);
      this.wave++;
      if (this.wave % 2 === 1) {
        this.purgeCharges = Math.min(4, this.purgeCharges + 1);
      }
      this.waveTicksRemaining = Math.min(9, 5 + Math.floor(this.wave * 0.7));
      this.tickDuration = Math.max(2.25, 3.55 - (this.wave - 1) * 0.14);

      const newSeeds = Math.min(5, 1 + Math.floor((this.wave + 1) * 0.65));
      this.seedPrions(newSeeds, false);
      this.showBanner(
        eradicated
          ? `WAVE ${String(this.wave).padStart(2, '0')} — OUTBREAK CLEARED (+${clearBonus})`
          : `WAVE ${String(this.wave).padStart(2, '0')} — NEW PRION SEEDS`,
        2.5
      );
      this.onAudio('clear');
    }
  }

  private triggerGameOver(reason: string): void {
    this.screen = 'gameover';
    this.gameOverReason = reason;
    if (this.score > this.bestScore) {
      this.bestScore = this.score;
    }
    this.onAudio('gameover');
    this.onStateChange();
  }

  public update(dt: number): void {
    const clampedDt = Math.min(dt, 0.1);
    this.time += clampedDt;

    // Update tile fold & flash animations
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const t = this.grid[r][c];
        if (t.foldAnim < 1) {
          t.foldAnim = Math.min(1, t.foldAnim + clampedDt * 3.8);
        }
        if (t.flash > 0) {
          t.flash = Math.max(0, t.flash - clampedDt * 2.8);
        }
      }
    }

    // Update VFX
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const rp = this.ripples[i];
      rp.radius += clampedDt * 4.2;
      rp.alpha = Math.max(0, 1 - rp.radius / rp.maxRadius);
      if (rp.radius >= rp.maxRadius) this.ripples.splice(i, 1);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += clampedDt;
      p.x += p.vx * clampedDt;
      p.y += p.vy * clampedDt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      p.angle += p.spin * clampedDt;
      if (p.life >= p.maxLife) this.particles.splice(i, 1);
    }

    for (let i = this.labels.length - 1; i >= 0; i--) {
      this.labels[i].age += clampedDt;
      if (this.labels[i].age >= this.labels[i].duration) this.labels.splice(i, 1);
    }

    if (this.screenShake > 0) {
      this.screenShake = Math.max(0, this.screenShake - clampedDt * 1.8);
    }
    if (this.bannerTimer > 0) {
      this.bannerTimer = Math.max(0, this.bannerTimer - clampedDt);
    }

    if (this.screen !== 'playing' || this.paused) return;

    // Continuous smooth ATP regeneration
    const counts = this.countTiles();
    const regenRate = 2.6 + counts.normal * 0.08 + counts.chaperones * 0.25;
    this.energy = Math.min(MAX_ENERGY, this.energy + regenRate * clampedDt);

    if (this.thermalCooldown > 0) {
      this.thermalCooldown = Math.max(0, this.thermalCooldown - clampedDt);
    }

    this.tickTimer += clampedDt;
    if (this.tickTimer >= this.tickDuration) {
      this.tickTimer -= this.tickDuration;
      this.executeCascadeTick();
    }
  }

  private spawnRipple(
    x: number,
    y: number,
    maxRadius: number,
    color: string,
    sides: number,
    lineWidth: number
  ): void {
    this.ripples.push({ x, y, radius: 0.15, maxRadius, color, alpha: 1, lineWidth, sides });
  }

  private spawnShards(x: number, y: number, color: string, count: number): void {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + (this.nextRand() - 0.5) * 0.5;
      const spd = 1.2 + this.nextRand() * 2.6;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 0.08 + this.nextRand() * 0.11,
        angle: this.nextRand() * Math.PI * 2,
        spin: (this.nextRand() - 0.5) * 10,
        life: 0,
        maxLife: 0.45 + this.nextRand() * 0.35,
        color,
      });
    }
  }

  private addLabel(row: number, col: number, text: string, color: string): void {
    this.labels.push({ row, col, text, color, age: 0, duration: 1.15 });
  }

  public countTiles(): {
    normal: number;
    stressed: number;
    prions: number;
    amyloids: number;
    chaperones: number;
    barriers: number;
  } {
    let normal = 0;
    let stressed = 0;
    let prions = 0;
    let amyloids = 0;
    let chaperones = 0;
    let barriers = 0;
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const k = this.grid[r][c].kind;
        if (k === 'normal') normal++;
        else if (k === 'stressed') stressed++;
        else if (k === 'prion') prions++;
        else if (k === 'amyloid') amyloids++;
        else if (k === 'chaperone') chaperones++;
        else if (k === 'barrier') barriers++;
      }
    }
    return { normal, stressed, prions, amyloids, chaperones, barriers };
  }

  private recomputeStability(): void {
    const c = this.countTiles();
    const total = GRID_SIZE * GRID_SIZE;
    const healthyScore = c.normal + c.chaperones + c.barriers + c.stressed * 0.5;
    this.stability = Math.max(0, Math.min(100, Math.round((healthyScore / total) * 100)));
  }

  public getSnapshot(): GameStateSnapshot {
    const c = this.countTiles();
    return {
      screen: this.screen,
      score: Math.floor(this.score),
      bestScore: Math.floor(Math.max(this.bestScore, this.score)),
      wave: this.wave,
      stability: this.stability,
      energy: Math.floor(this.energy),
      maxEnergy: MAX_ENERGY,
      prions: c.prions,
      amyloids: c.amyloids,
      chaperones: c.chaperones,
      barriers: c.barriers,
      refoldedCount: this.refoldedCount,
      purgeCharges: this.purgeCharges,
      thermalCooldown: Number(this.thermalCooldown.toFixed(1)),
      selectedTool: this.selectedTool,
      paused: this.paused,
      lives: this.purgeCharges + 1,
      player: { row: this.hoverRow, col: this.hoverCol, tool: this.selectedTool },
    };
  }
}
