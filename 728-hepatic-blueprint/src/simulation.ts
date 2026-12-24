import {
  CellState,
  GameScreen,
  GameStateSnapshot,
  ScarZoneInfo,
  SectorConfig,
  SimEvent,
  TileType,
  TOOL_COSTS,
  ToolType,
} from './types';

const ORTHO_DIRS: ReadonlyArray<readonly [number, number]> = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
];

export class HepaticSimulation {
  public sector: SectorConfig;
  public sectorIndex = 0;
  public grid: CellState[][] = [];
  public screen: GameScreen = 'title';
  public tokens = 0;
  public score = 0;
  public cycleCount = 0;
  public cycleTimer = 0;
  public selectedTool: ToolType = 'vessel';
  public scarsCleared = 0;
  public necrosisCount = 0;
  public loseReason = '';

  private rngState = 1337;

  constructor(sector: SectorConfig, sectorIndex = 0) {
    this.sector = sector;
    this.sectorIndex = sectorIndex;
    this.reset(sector, sectorIndex, 'title');
  }

  public reset(sector: SectorConfig, sectorIndex: number, screen: GameScreen = 'playing'): void {
    this.sector = sector;
    this.sectorIndex = sectorIndex;
    this.screen = screen;
    this.tokens = sector.startTokens;
    this.score = 0;
    this.cycleCount = 0;
    this.cycleTimer = 0;
    this.scarsCleared = 0;
    this.necrosisCount = 0;
    this.loseReason = '';
    this.rngState = 1009 + sectorIndex * 7919;

    const n = sector.gridSize;
    this.grid = [];
    for (let r = 0; r < n; r++) {
      const row: CellState[] = [];
      for (let c = 0; c < n; c++) {
        row.push({
          row: r,
          col: c,
          type: 'empty',
          vascularized: false,
          vesselConnected: false,
          nourished: false,
          scarPressure: 0,
          warned: false,
          divisionCharge: 0,
          isDivider: false,
          phase: ((r * 7 + c * 13) % 16) * 0.4,
        });
      }
      this.grid.push(row);
    }

    for (const p of sector.initialTiles) {
      if (this.inBounds(p.row, p.col)) {
        const cell = this.grid[p.row][p.col];
        cell.type = p.type;
        cell.isDivider = Boolean(p.isDivider);
      }
    }

    this.recomputeFieldState();
    this.updateWarnings();
  }

  private nextRand(): number {
    this.rngState = (this.rngState * 1664525 + 1013904223) >>> 0;
    return this.rngState / 4294967296;
  }

  public inBounds(r: number, c: number): boolean {
    return r >= 0 && c >= 0 && r < this.sector.gridSize && c < this.sector.gridSize;
  }

  public isHealthyType(t: TileType): boolean {
    return t === 'vessel_node' || t === 'vessel' || t === 'nutrient' || t === 'hepatocyte';
  }

  public canPlace(row: number, col: number, tool: ToolType = this.selectedTool): boolean {
    if (this.screen !== 'playing') return false;
    if (!this.inBounds(row, col)) return false;
    if (this.tokens < TOOL_COSTS[tool]) return false;

    const cell = this.grid[row][col];
    if (cell.type !== 'empty') return false;

    if (tool === 'vessel') {
      // Must connect orthogonally to an active connected vessel or vessel_node
      return this.getOrthoNeighbors(row, col).some(
        (nb) => (nb.type === 'vessel_node' || nb.type === 'vessel') && nb.vesselConnected
      );
    }

    // Nutrient and hepatocyte can be placed on any empty cell
    return true;
  }

  public getValidPlacementCells(tool: ToolType = this.selectedTool): Array<{ row: number; col: number }> {
    const result: Array<{ row: number; col: number }> = [];
    if (this.screen !== 'playing') return result;
    const n = this.sector.gridSize;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (this.canPlace(r, c, tool)) {
          result.push({ row: r, col: c });
        }
      }
    }
    return result;
  }

  public placeTile(row: number, col: number, tool: ToolType = this.selectedTool): SimEvent[] {
    if (!this.canPlace(row, col, tool)) return [];

    const events: SimEvent[] = [];
    const cell = this.grid[row][col];
    this.tokens -= TOOL_COSTS[tool];

    if (tool === 'vessel') {
      cell.type = 'vessel';
      cell.scarPressure = 0;
      cell.warned = false;
      // Connecting a fresh vessel relieves scar pressure on adjacent healthy tiles
      for (const nb of this.getOrthoNeighbors(row, col)) {
        if (this.isHealthyType(nb.type) || nb.type === 'empty') {
          nb.scarPressure = Math.max(0, nb.scarPressure - 1);
        }
      }
    } else if (tool === 'nutrient') {
      cell.type = 'nutrient';
      cell.scarPressure = 0;
      cell.warned = false;
      // Nutrient placement immediately soothes 3x3 area
      for (const nb of this.getRadiusNeighbors(row, col, 1)) {
        if (nb.type !== 'scar' && nb.type !== 'necrosis') {
          nb.scarPressure = Math.max(0, nb.scarPressure - 1);
        }
      }
    } else {
      cell.type = 'hepatocyte';
      cell.isDivider = true;
      cell.divisionCharge = 1;
      cell.scarPressure = 0;
      cell.warned = false;
    }

    this.score += 20;
    events.push({ type: 'placed', row, col, tool });

    this.recomputeFieldState();
    // Check immediately if placing this tile surrounded & cleared a scar zone!
    const clearedEvents = this.resolveClearedScarZones();
    events.push(...clearedEvents);

    this.recomputeFieldState();
    this.updateWarnings();
    events.push(...this.checkWinLoss());
    return events;
  }

  public update(dtSec: number): SimEvent[] {
    if (this.screen !== 'playing') return [];
    const events: SimEvent[] = [];
    this.cycleTimer += dtSec;
    while (this.cycleTimer >= this.sector.cycleDurationSec && this.screen === 'playing') {
      this.cycleTimer -= this.sector.cycleDurationSec;
      events.push(...this.stepCycle());
    }
    return events;
  }

  public stepCycle(): SimEvent[] {
    if (this.screen !== 'playing') return [];
    const events: SimEvent[] = [];
    this.cycleCount += 1;
    this.cycleTimer = 0;

    this.recomputeFieldState();

    // 1. Vascular token income
    let connectedVessels = 0;
    for (const row of this.grid) {
      for (const c of row) {
        if ((c.type === 'vessel' || c.type === 'vessel_node') && c.vesselConnected) {
          connectedVessels++;
        }
      }
    }
    const income = this.sector.baseIncome + Math.floor(connectedVessels / 4);
    this.tokens = Math.min(30, this.tokens + income);
    events.push({ type: 'cycle_tick', cycle: this.cycleCount, income });

    // 2. Nutrient healing aura reduces scar pressure on nourished healthy tiles
    for (const row of this.grid) {
      for (const c of row) {
        if (c.nourished && c.scarPressure > 0 && c.type !== 'scar' && c.type !== 'necrosis') {
          c.scarPressure = Math.max(0, c.scarPressure - 1);
        }
      }
    }

    // 3. Resolve existing scar pressure conversions (tiles that were warned)
    const toScar: CellState[] = [];
    const toNecrosis: Array<{ cell: CellState; lostType: TileType }> = [];

    for (const row of this.grid) {
      for (const c of row) {
        if (c.type === 'scar' || c.type === 'necrosis' || c.type === 'vessel_node') continue;
        const adjScars = this.getOrthoNeighbors(c.row, c.col).filter((nb) => nb.type === 'scar').length;
        if (adjScars === 0) {
          c.scarPressure = Math.max(0, c.scarPressure - 1);
          continue;
        }

        // Nourished + vascularized tiles resist 1 scar neighbor well
        const resistance = (c.nourished ? 1 : 0) + (c.vascularized && c.type === 'hepatocyte' ? 0.5 : 0);
        const pressureGain = adjScars >= 2 ? 1.5 : Math.max(0.5, 1.0 - resistance * 0.45);

        if (c.warned) {
          // Was already flashing crimson warning -> converts now!
          const isWorkingTile = c.type === 'hepatocyte' || c.type === 'nutrient' || c.type === 'vessel';
          if (isWorkingTile && (adjScars >= 2 || c.scarPressure >= 2)) {
            toNecrosis.push({ cell: c, lostType: c.type });
          } else {
            toScar.push(c);
          }
        } else {
          c.scarPressure = Math.min(2, c.scarPressure + pressureGain);
        }
      }
    }

    // Apply scar spread (cap spread slightly per cycle so it stays readable & fair)
    for (const c of toScar) {
      const wasWorking = c.type === 'hepatocyte' || c.type === 'nutrient' || c.type === 'vessel';
      c.type = 'scar';
      c.scarPressure = 0;
      c.warned = false;
      c.isDivider = false;
      c.divisionCharge = 0;
      if (wasWorking) {
        this.score = Math.max(0, this.score - 25);
      }
      events.push({ type: 'scar_spread', row: c.row, col: c.col });
    }

    for (const item of toNecrosis) {
      const c = item.cell;
      c.type = 'necrosis';
      c.scarPressure = 0;
      c.warned = false;
      c.isDivider = false;
      c.divisionCharge = 0;
      this.necrosisCount += 1;
      this.score = Math.max(0, this.score - 60);
      events.push({ type: 'necrosis', row: c.row, col: c.col, lostType: item.lostType });
    }

    // 4. Hepatocyte proliferation / division into adjacent empty tiles
    this.recomputeFieldState();
    const newDivisions: Array<{ from: CellState; to: CellState }> = [];
    const claimedTargets = new Set<string>();

    for (const row of this.grid) {
      for (const c of row) {
        if (c.type !== 'hepatocyte' || !c.vascularized) continue;

        const gain = (c.isDivider ? 1 : 0.5) * (c.nourished ? 2 : 1);
        c.divisionCharge += gain;

        if (c.divisionCharge >= 2) {
          const candidates = this.getOrthoNeighbors(c.row, c.col).filter(
            (nb) => nb.type === 'empty' && !claimedTargets.has(`${nb.row},${nb.col}`)
          );
          if (candidates.length > 0) {
            // Prioritize vascularized or scar-adjacent empty tiles to help surround scars
            candidates.sort((a, b) => {
              const aScore =
                (a.vascularized ? 3 : 0) +
                (a.nourished ? 2 : 0) +
                this.getOrthoNeighbors(a.row, a.col).filter((x) => x.type === 'scar').length * 2 +
                this.nextRand() * 0.5;
              const bScore =
                (b.vascularized ? 3 : 0) +
                (b.nourished ? 2 : 0) +
                this.getOrthoNeighbors(b.row, b.col).filter((x) => x.type === 'scar').length * 2 +
                this.nextRand() * 0.5;
              return bScore - aScore;
            });
            const target = candidates[0];
            claimedTargets.add(`${target.row},${target.col}`);
            newDivisions.push({ from: c, to: target });
            c.divisionCharge = 0;
          } else {
            c.divisionCharge = 2;
          }
        }
      }
    }

    for (const d of newDivisions) {
      d.to.type = 'hepatocyte';
      d.to.isDivider = false;
      d.to.divisionCharge = 0;
      d.to.scarPressure = 0;
      d.to.warned = false;
      this.score += 30;
      events.push({
        type: 'divided',
        fromRow: d.from.row,
        fromCol: d.from.col,
        toRow: d.to.row,
        toCol: d.to.col,
      });
    }

    // 5. Check if any scar zones are now surrounded/cut off -> Clear & trigger rapid division!
    this.recomputeFieldState();
    events.push(...this.resolveClearedScarZones());

    // 6. Recompute field & crimson warning pulses for next cycle
    this.recomputeFieldState();
    const warnedCells = this.updateWarnings();
    if (warnedCells.length > 0) {
      events.push({ type: 'warned', cells: warnedCells });
    }

    // 7. Win / Loss check
    events.push(...this.checkWinLoss());
    return events;
  }

  public getOrthoNeighbors(row: number, col: number): CellState[] {
    const out: CellState[] = [];
    for (const [dr, dc] of ORTHO_DIRS) {
      const nr = row + dr;
      const nc = col + dc;
      if (this.inBounds(nr, nc)) {
        out.push(this.grid[nr][nc]);
      }
    }
    return out;
  }

  public getRadiusNeighbors(row: number, col: number, radius: number): CellState[] {
    const out: CellState[] = [];
    for (let dr = -radius; dr <= radius; dr++) {
      for (let dc = -radius; dc <= radius; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = row + dr;
        const nc = col + dc;
        if (this.inBounds(nr, nc)) {
          out.push(this.grid[nr][nc]);
        }
      }
    }
    return out;
  }

  public recomputeFieldState(): void {
    const n = this.sector.gridSize;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const cell = this.grid[r][c];
        cell.vesselConnected = false;
        cell.vascularized = false;
        cell.nourished = false;
      }
    }

    // BFS from all vessel_node roots through connected vessels
    const queue: CellState[] = [];
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const cell = this.grid[r][c];
        if (cell.type === 'vessel_node') {
          cell.vesselConnected = true;
          queue.push(cell);
        }
      }
    }

    while (queue.length > 0) {
      const cur = queue.shift()!;
      for (const nb of this.getOrthoNeighbors(cur.row, cur.col)) {
        if ((nb.type === 'vessel' || nb.type === 'vessel_node') && !nb.vesselConnected) {
          nb.vesselConnected = true;
          queue.push(nb);
        }
      }
    }

    // Vascularized: any cell that is a connected vessel/node OR orthogonally adjacent to one
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const cell = this.grid[r][c];
        if (cell.vesselConnected) {
          cell.vascularized = true;
          for (const nb of this.getOrthoNeighbors(r, c)) {
            nb.vascularized = true;
          }
        }
      }
    }

    // Nourished: within 3x3 Chebyshev radius of a nutrient tile
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const cell = this.grid[r][c];
        if (cell.type === 'nutrient') {
          cell.nourished = true;
          for (const nb of this.getRadiusNeighbors(r, c, 1)) {
            nb.nourished = true;
          }
        }
      }
    }
  }

  public getScarZones(): ScarZoneInfo[] {
    const n = this.sector.gridSize;
    const visited = new Set<string>();
    const zones: ScarZoneInfo[] = [];

    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (this.grid[r][c].type !== 'scar') continue;
        const key = `${r},${c}`;
        if (visited.has(key)) continue;

        const cells: Array<{ row: number; col: number }> = [];
        const stack: CellState[] = [this.grid[r][c]];
        visited.add(key);

        while (stack.length > 0) {
          const cur = stack.pop()!;
          cells.push({ row: cur.row, col: cur.col });
          for (const nb of this.getOrthoNeighbors(cur.row, cur.col)) {
            const nk = `${nb.row},${nb.col}`;
            if (nb.type === 'scar' && !visited.has(nk)) {
              visited.add(nk);
              stack.push(nb);
            }
          }
        }

        // Inspect perimeter of this scar zone
        const perimeterSet = new Set<string>();
        let openNeighbors = 0;
        let healthyNeighbors = 0;
        let vascularizedNeighbors = 0;

        for (const sc of cells) {
          for (const nb of this.getOrthoNeighbors(sc.row, sc.col)) {
            if (nb.type === 'scar' || nb.type === 'necrosis') continue;
            const pk = `${nb.row},${nb.col}`;
            if (perimeterSet.has(pk)) continue;
            perimeterSet.add(pk);

            if (nb.type === 'empty') {
              openNeighbors++;
            } else if (this.isHealthyType(nb.type)) {
              healthyNeighbors++;
              if (nb.vascularized) vascularizedNeighbors++;
            }
          }
        }

        const totalBorder = openNeighbors + healthyNeighbors;
        const containmentRatio = totalBorder > 0 ? healthyNeighbors / totalBorder : 1;

        zones.push({
          cells,
          openNeighbors,
          healthyNeighbors,
          vascularizedNeighbors,
          containmentRatio,
        });
      }
    }

    return zones;
  }

  private resolveClearedScarZones(): SimEvent[] {
    const events: SimEvent[] = [];
    const zones = this.getScarZones();

    for (const zone of zones) {
      // Surrounded / cut off: no open empty tiles left around the scar zone,
      // and at least 2 bordering healthy tiles (with at least 1 vascularized)
      if (zone.openNeighbors === 0 && zone.healthyNeighbors >= 2 && zone.vascularizedNeighbors >= 1) {
        const dividedCells: Array<{ row: number; col: number }> = [];

        for (const sc of zone.cells) {
          const cell = this.grid[sc.row][sc.col];
          cell.type = 'hepatocyte';
          cell.isDivider = true;
          cell.divisionCharge = 1;
          cell.scarPressure = 0;
          cell.warned = false;
        }

        // Rapid cell division across adjacent empty tiles around the cleared zone
        for (const sc of zone.cells) {
          for (const nb of this.getOrthoNeighbors(sc.row, sc.col)) {
            if (nb.type === 'empty') {
              nb.type = 'hepatocyte';
              nb.isDivider = false;
              nb.divisionCharge = 0;
              nb.scarPressure = 0;
              nb.warned = false;
              dividedCells.push({ row: nb.row, col: nb.col });
            } else if (this.isHealthyType(nb.type)) {
              nb.scarPressure = 0;
              nb.warned = false;
            }
          }
        }

        const bonusTokens = Math.min(8, 3 + zone.cells.length);
        this.tokens = Math.min(30, this.tokens + bonusTokens);
        this.scarsCleared += 1;
        this.score += 150 + zone.cells.length * 60;

        events.push({
          type: 'scar_cleared',
          cells: zone.cells,
          bonusTokens,
          dividedCells,
        });
      }
    }

    return events;
  }

  private updateWarnings(): Array<{ row: number; col: number }> {
    const warnedCells: Array<{ row: number; col: number }> = [];
    const n = this.sector.gridSize;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const cell = this.grid[r][c];
        if (cell.type === 'scar' || cell.type === 'necrosis' || cell.type === 'vessel_node') {
          cell.warned = false;
          continue;
        }
        const adjScars = this.getOrthoNeighbors(r, c).filter((nb) => nb.type === 'scar').length;
        // Warn when scarPressure >= 1 and still touching an active scar
        cell.warned = adjScars > 0 && cell.scarPressure >= 1;
        if (cell.warned) {
          warnedCells.push({ row: r, col: c });
        }
      }
    }
    return warnedCells;
  }

  public getMetrics(): {
    totalCells: number;
    healthyVascularized: number;
    regenPct: number;
    scarCount: number;
    scarPct: number;
    necrosisCount: number;
    warnedCount: number;
  } {
    const n = this.sector.gridSize;
    const totalCells = n * n;
    let healthyVascularized = 0;
    let scarCount = 0;
    let necrosisCount = 0;
    let warnedCount = 0;

    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const cell = this.grid[r][c];
        if (this.isHealthyType(cell.type) && cell.vascularized) {
          healthyVascularized++;
        } else if (cell.type === 'scar') {
          scarCount++;
        } else if (cell.type === 'necrosis') {
          necrosisCount++;
        }
        if (cell.warned) warnedCount++;
      }
    }

    const regenPct = Math.round((healthyVascularized / totalCells) * 100);
    const scarPct = Math.round(((scarCount + necrosisCount) / totalCells) * 100);

    return {
      totalCells,
      healthyVascularized,
      regenPct,
      scarCount,
      scarPct,
      necrosisCount,
      warnedCount,
    };
  }

  private checkWinLoss(): SimEvent[] {
    if (this.screen !== 'playing') return [];
    const m = this.getMetrics();

    if (m.regenPct >= this.sector.targetRegenPct) {
      this.screen = 'victory';
      this.score += 500 + this.tokens * 15;
      return [{ type: 'win', regenPct: m.regenPct, score: this.score }];
    }

    if (this.necrosisCount >= this.sector.maxNecrosis) {
      this.screen = 'gameover';
      this.loseReason = `Critical tissue necrosis (${this.necrosisCount}/${this.sector.maxNecrosis}) collapsed sector viability.`;
      return [{ type: 'lose', reason: this.loseReason }];
    }

    // If necrotic + scar tiles exceed impossible threshold (>= 55% or max possible regen < target)
    const maxPossibleHealthy = m.totalCells - m.necrosisCount;
    if ((maxPossibleHealthy / m.totalCells) * 100 < this.sector.targetRegenPct) {
      this.screen = 'gameover';
      this.loseReason = 'Irreversible necrosis reduced remaining viable tissue below target regeneration.';
      return [{ type: 'lose', reason: this.loseReason }];
    }

    if (m.scarPct >= 55) {
      this.screen = 'gameover';
      this.loseReason = 'Inflammatory fibrosis overtook the hepatic sector.';
      return [{ type: 'lose', reason: this.loseReason }];
    }

    return [];
  }

  public getSnapshot(): GameStateSnapshot {
    const m = this.getMetrics();
    return {
      screen: this.screen,
      score: this.score,
      lives: Math.max(0, this.sector.maxNecrosis - this.necrosisCount),
      tokens: this.tokens,
      regenPct: m.regenPct,
      targetRegenPct: this.sector.targetRegenPct,
      scarPct: m.scarPct,
      necrosisCount: this.necrosisCount,
      maxNecrosis: this.sector.maxNecrosis,
      scarsCleared: this.scarsCleared,
      warnedCount: m.warnedCount,
      sectorIndex: this.sectorIndex,
      sectorName: this.sector.name,
      cycleCount: this.cycleCount,
      cycleProgress: Math.min(1, this.cycleTimer / this.sector.cycleDurationSec),
      selectedTool: this.selectedTool,
      player: {
        tokens: this.tokens,
        selectedTool: this.selectedTool,
        sectorIndex: this.sectorIndex,
      },
    };
  }
}
