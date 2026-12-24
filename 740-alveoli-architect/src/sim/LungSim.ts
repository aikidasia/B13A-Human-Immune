import EventEmitter from 'eventemitter3';
import {
  GRID_COLS,
  GRID_ROWS,
  LEVELS,
  ROOT_GX,
  ROOT_GY,
  TOOL_COSTS,
  UPGRADE_META,
} from '../levels';
import type {
  CellType,
  GameScreen,
  GridCell,
  LevelConfig,
  NitrogenBubble,
  SimSnapshot,
  ToolId,
  UpgradeId,
  UpgradesState,
} from '../types';

export interface SimEvents {
  placed: (cell: GridCell, kind: CellType) => void;
  pruned: (cell: GridCell, refund: number) => void;
  repaired: (cell: GridCell) => void;
  bubbleSpawn: (bubble: NitrogenBubble) => void;
  bubblePop: (x: number, y: number, fracturedCells: GridCell[], deflected: boolean) => void;
  pressureShift: (compressed: boolean) => void;
  upgradeBought: (id: UpgradeId, level: number) => void;
  levelWon: (levelIndex: number) => void;
  levelLost: (levelIndex: number) => void;
  alert: (text: string, tone: 'info' | 'warn' | 'danger') => void;
  stateChanged: () => void;
}

const CARDINAL_DIRS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;

export class LungSim extends EventEmitter<SimEvents> {
  public cols = GRID_COLS;
  public rows = GRID_ROWS;
  public grid: GridCell[][] = [];
  public bubbles: NitrogenBubble[] = [];
  public screen: GameScreen = 'title';
  public levelIndex = 0;
  public selectedTool: ToolId = 'bronchiole';
  public atp = 150;
  public oxygenation = 18;
  public peakOxygenation = 18;
  public sustainTimer = 0;
  public hypoxiaTimer = 0;
  public surfaceArea = 0;
  public volumeUsed = 0;
  public volumeAvailable = 98;
  public saToVRatio = 0;
  public fracturedCount = 0;
  public elapsed = 0;
  public paused = false;
  public upgrades: UpgradesState = { elastic: 0, enzyme: 0, scaffolding: 0 };

  public pressurePhase = 0; // 0 = base inset, 1 = extra corner pinch
  private pressureTimer = 0;
  private bubbleSpawnTimer = 2.5;
  private nextBubbleId = 1;
  private rngState = 1337;

  constructor() {
    super();
    this.loadLevel(0, 'title');
  }

  public get level(): LevelConfig {
    return LEVELS[this.levelIndex] ?? LEVELS[0];
  }

  private rand(): number {
    // Deterministic LCG for reproducible simulations
    this.rngState = (Math.imul(1664525, this.rngState) + 1013904223) >>> 0;
    return this.rngState / 4294967296;
  }

  public loadLevel(idx: number, nextScreen: GameScreen = 'playing'): void {
    this.levelIndex = Math.max(0, Math.min(LEVELS.length - 1, idx));
    const cfg = this.level;
    this.screen = nextScreen;
    this.atp = cfg.startingAtp;
    this.oxygenation = 14;
    this.peakOxygenation = 14;
    this.sustainTimer = 0;
    this.hypoxiaTimer = 0;
    this.elapsed = 0;
    this.paused = false;
    this.upgrades = { elastic: 0, enzyme: 0, scaffolding: 0 };
    this.bubbles = [];
    this.pressurePhase = 0;
    this.pressureTimer = cfg.pressureInterval;
    this.bubbleSpawnTimer = cfg.bubbleSpawnInterval > 0 ? 3.2 : 9999;
    this.rngState = 1337 + this.levelIndex * 97;

    this.grid = [];
    for (let y = 0; y < this.rows; y++) {
      const row: GridCell[] = [];
      for (let x = 0; x < this.cols; x++) {
        const isRoot = x === ROOT_GX && y === ROOT_GY;
        const isCompressed = this.isCellCompressed(x, y, cfg.baseInset, 0);
        row.push({
          gx: x,
          gy: y,
          type: isRoot ? 'root' : isCompressed ? 'compressed' : 'empty',
          ventilated: isRoot,
          fractured: false,
          shielded: false,
          surfaceArea: 0,
          openNeighbors: 0,
          pulsePhase: (x * 0.55 + y * 0.73) % (Math.PI * 2),
          repairProgress: 0,
        });
      }
      this.grid.push(row);
    }

    // Seed two starter bronchioles on left & right of root so the player immediately sees coral branching
    this.grid[ROOT_GY][ROOT_GX - 1].type = 'bronchiole';
    this.grid[ROOT_GY][ROOT_GX + 1].type = 'bronchiole';

    this.recomputeTopology();
    this.emit('stateChanged');
  }

  public isInBounds(gx: number, gy: number): boolean {
    return gx >= 0 && gx < this.cols && gy >= 0 && gy < this.rows;
  }

  public getCell(gx: number, gy: number): GridCell | null {
    if (!this.isInBounds(gx, gy)) return null;
    return this.grid[gy][gx];
  }

  private isCellCompressed(gx: number, gy: number, baseInset: number, phase: number): boolean {
    if (gx === ROOT_GX && gy === ROOT_GY) return false;
    if (baseInset > 0) {
      if (
        gx < baseInset ||
        gx >= this.cols - baseInset ||
        gy < baseInset ||
        gy >= this.rows - baseInset
      ) {
        return true;
      }
    }
    if (phase > 0) {
      // Deep-sea pressure pinch squeezes the 4 inner corners of the remaining cavity
      const minX = baseInset;
      const maxX = this.cols - 1 - baseInset;
      const minY = baseInset;
      const maxY = this.rows - 1 - baseInset;
      const dx = Math.min(gx - minX, maxX - gx);
      const dy = Math.min(gy - minY, maxY - gy);
      if (dx + dy <= 1) return true;
    }
    return false;
  }

  public isConductive(cell: GridCell | null): boolean {
    if (!cell || cell.fractured) return false;
    return (
      cell.type === 'root' ||
      cell.type === 'bronchiole' ||
      cell.type === 'alveoli' ||
      cell.type === 'strut'
    );
  }

  public canPlaceAt(gx: number, gy: number, tool: ToolId): { ok: boolean; reason?: string } {
    const cell = this.getCell(gx, gy);
    if (!cell) return { ok: false, reason: 'Out of bounds' };

    if (tool === 'prune') {
      if (cell.type === 'root') return { ok: false, reason: 'Cannot prune trachea root' };
      if (cell.type === 'empty' || cell.type === 'compressed') {
        return { ok: false, reason: 'Nothing to prune' };
      }
      return { ok: true };
    }

    if (cell.type === 'compressed') {
      return { ok: false, reason: 'Compressed by hydrostatic pressure' };
    }

    // Clicking a fractured cell with any build tool repairs it for 10 ATP
    if (cell.fractured) {
      if (this.atp < 10) return { ok: false, reason: 'Need 10 ATP to repair fracture' };
      return { ok: true };
    }

    if (cell.type !== 'empty') {
      return { ok: false, reason: 'Cell occupied (use Prune to clear)' };
    }

    const cost = TOOL_COSTS[tool];
    if (this.atp < cost) {
      return { ok: false, reason: `Need ${cost} ATP` };
    }

    // Must be adjacent (cardinally) to an existing airway structure (root, bronchiole, strut, or alveoli)
    let hasNeighborAirway = false;
    for (const [dx, dy] of CARDINAL_DIRS) {
      const nb = this.getCell(gx + dx, gy + dy);
      if (
        nb &&
        (nb.type === 'root' ||
          nb.type === 'bronchiole' ||
          nb.type === 'strut' ||
          nb.type === 'alveoli')
      ) {
        hasNeighborAirway = true;
        break;
      }
    }
    if (!hasNeighborAirway) {
      return { ok: false, reason: 'Must connect to an adjacent airway' };
    }

    return { ok: true };
  }

  /** Preview the Surface Area delta if placing `tool` at (gx, gy). */
  public previewSurfaceDelta(gx: number, gy: number, tool: ToolId): number {
    if (tool === 'prune') return 0;
    const cell = this.getCell(gx, gy);
    if (!cell || cell.type !== 'empty') return 0;
    const elasticMult = 1 + this.upgrades.elastic * 0.22;
    let open = 0;
    for (const [dx, dy] of CARDINAL_DIRS) {
      const nb = this.getCell(gx + dx, gy + dy);
      if (nb && nb.type === 'empty') open++;
    }
    if (tool === 'bronchiole') return Math.round(2.5 * elasticMult);
    if (tool === 'strut') return Math.round(4 * elasticMult);
    if (tool === 'alveoli') {
      return Math.round((14 + open * 5) * elasticMult);
    }
    return 0;
  }

  public applyToolAt(gx: number, gy: number, tool: ToolId = this.selectedTool): boolean {
    if (this.screen !== 'playing') return false;
    const check = this.canPlaceAt(gx, gy, tool);
    if (!check.ok) {
      if (check.reason && tool !== 'prune') {
        this.emit('alert', check.reason, 'warn');
      }
      return false;
    }

    const cell = this.grid[gy][gx];

    if (tool === 'prune') {
      const prev = cell.type;
      const baseCost =
        prev === 'bronchiole'
          ? TOOL_COSTS.bronchiole
          : prev === 'alveoli'
            ? TOOL_COSTS.alveoli
            : prev === 'strut'
              ? TOOL_COSTS.strut
              : 0;
      const refund = Math.round(baseCost * 0.5);
      cell.type = 'empty';
      cell.fractured = false;
      cell.repairProgress = 0;
      this.atp += refund;
      this.recomputeTopology();
      this.emit('pruned', cell, refund);
      this.emit('stateChanged');
      return true;
    }

    // Repair fractured cell
    if (cell.fractured) {
      this.atp -= 10;
      cell.fractured = false;
      cell.repairProgress = 0;
      this.recomputeTopology();
      this.emit('repaired', cell);
      this.emit('stateChanged');
      return true;
    }

    const cost = TOOL_COSTS[tool];
    this.atp -= cost;
    cell.type = tool;
    cell.fractured = false;
    cell.repairProgress = 0;
    this.recomputeTopology();
    this.emit('placed', cell, tool);
    this.emit('stateChanged');
    return true;
  }

  public getUpgradeCost(id: UpgradeId): number {
    const meta = UPGRADE_META[id];
    const lvl = this.upgrades[id];
    return meta.baseCost + lvl * meta.costStep;
  }

  public buyUpgrade(id: UpgradeId): boolean {
    if (this.screen !== 'playing') return false;
    const meta = UPGRADE_META[id];
    const cur = this.upgrades[id];
    if (cur >= meta.maxLevel) return false;
    const cost = this.getUpgradeCost(id);
    if (this.atp < cost) {
      this.emit('alert', `Need ${cost} ATP for ${meta.name}`, 'warn');
      return false;
    }
    this.atp -= cost;
    this.upgrades[id] = cur + 1;
    this.recomputeTopology();
    this.emit('upgradeBought', id, this.upgrades[id]);
    this.emit('alert', `${meta.name} Lv.${this.upgrades[id]} activated!`, 'info');
    this.emit('stateChanged');
    return true;
  }

  public recomputeTopology(): void {
    // 1. Reset flags
    let volAvail = 0;
    let volUsed = 0;
    let fractured = 0;

    for (let y = 0; y < this.rows; y++) {
      for (let x = 0; x < this.cols; x++) {
        const c = this.grid[y][x];
        c.ventilated = false;
        c.shielded = false;
        c.surfaceArea = 0;
        c.openNeighbors = 0;
        if (c.type !== 'compressed' && c.type !== 'root') volAvail++;
        if (c.type === 'bronchiole' || c.type === 'alveoli' || c.type === 'strut') volUsed++;
        if (c.fractured) fractured++;
      }
    }

    // 2. Mark 3x3 shielded zones around every intact strut
    for (let y = 0; y < this.rows; y++) {
      for (let x = 0; x < this.cols; x++) {
        const c = this.grid[y][x];
        if (c.type === 'strut' && !c.fractured) {
          for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
              const nb = this.getCell(x + dx, y + dy);
              if (nb) nb.shielded = true;
            }
          }
        }
      }
    }

    // 3. BFS ventilation from Trachea Root
    const root = this.grid[ROOT_GY][ROOT_GX];
    root.ventilated = true;
    const queue: GridCell[] = [root];
    let head = 0;
    while (head < queue.length) {
      const cur = queue[head++];
      for (const [dx, dy] of CARDINAL_DIRS) {
        const nb = this.getCell(cur.gx + dx, cur.gy + dy);
        if (nb && !nb.ventilated && this.isConductive(nb)) {
          nb.ventilated = true;
          queue.push(nb);
        }
      }
    }

    // 4. Compute Surface Area with Fractal Tip & Exposure Bonus
    const elasticMult = 1 + this.upgrades.elastic * 0.22;
    let totalSa = 0;

    for (let y = 0; y < this.rows; y++) {
      for (let x = 0; x < this.cols; x++) {
        const c = this.grid[y][x];
        if (!c.ventilated || c.fractured) continue;

        let open = 0;
        for (const [dx, dy] of CARDINAL_DIRS) {
          const nb = this.getCell(x + dx, y + dy);
          if (nb && nb.type === 'empty') open++;
        }
        c.openNeighbors = open;

        if (c.type === 'root') {
          c.surfaceArea = 6;
        } else if (c.type === 'bronchiole') {
          c.surfaceArea = 2.5 * elasticMult;
        } else if (c.type === 'strut') {
          c.surfaceArea = 4.0 * elasticMult;
        } else if (c.type === 'alveoli') {
          // Fractal bonus: each open neighbor exposes more capillary membrane!
          const tipBonus = open * 5.0;
          const shieldBonus = c.shielded ? 2.0 : 0;
          c.surfaceArea = (14.0 + tipBonus + shieldBonus) * elasticMult;
        }
        totalSa += c.surfaceArea;
      }
    }

    this.surfaceArea = totalSa;
    this.volumeUsed = volUsed;
    this.volumeAvailable = Math.max(1, volAvail);
    this.saToVRatio = volUsed > 0 ? totalSa / volUsed : 0;
    this.fracturedCount = fractured;
  }

  public step(dt: number): void {
    if (this.paused) return;
    const clampedDt = Math.min(dt, 0.1);
    this.elapsed += clampedDt;

    if (this.screen !== 'playing') return;

    const cfg = this.level;
    const enzymeMult = 1 + this.upgrades.enzyme * 0.3;

    // 1. Equilibrium Blood Oxygenation
    // Effective gas exchange combines Surface Area, Ambient O2, Enzyme rate, and SA:V fractal efficiency
    const ratioBonus = 1 + Math.min(0.28, Math.max(0, (this.saToVRatio - 8) * 0.018));
    const effectiveExchange =
      this.surfaceArea * cfg.ambientO2 * (1 + this.upgrades.enzyme * 0.14) * ratioBonus;
    const targetEq = Math.min(100, (effectiveExchange / cfg.metabolicDemand) * 100);

    const approachRate = 1.6 * enzymeMult;
    this.oxygenation += (targetEq - this.oxygenation) * Math.min(1, approachRate * clampedDt);
    this.oxygenation = Math.max(0, Math.min(100, this.oxygenation));
    if (this.oxygenation > this.peakOxygenation) {
      this.peakOxygenation = this.oxygenation;
    }

    // 2. Passive Bio-ATP generation from active alveoli gas exchange
    const atpPerSec = (2.8 + this.surfaceArea * 0.042) * enzymeMult;
    this.atp = Math.min(999, this.atp + atpPerSec * clampedDt);

    // 3. Auto-repair fractured cells when Cellular Scaffolding upgrade >= 1
    if (this.upgrades.scaffolding > 0 && this.fracturedCount > 0) {
      const repairSpeed = 0.14 * this.upgrades.scaffolding;
      let anyRepaired = false;
      for (let y = 0; y < this.rows; y++) {
        for (let x = 0; x < this.cols; x++) {
          const c = this.grid[y][x];
          if (c.fractured) {
            c.repairProgress += repairSpeed * clampedDt;
            if (c.repairProgress >= 1) {
              c.fractured = false;
              c.repairProgress = 0;
              anyRepaired = true;
              this.emit('repaired', c);
            }
          }
        }
      }
      if (anyRepaired) this.recomputeTopology();
    }

    // 4. Deep-Sea Hydrostatic Pressure Pulse
    if (cfg.pressurePulse && cfg.pressureInterval > 0) {
      this.pressureTimer -= clampedDt;
      if (this.pressureTimer <= 0) {
        this.pressureTimer = cfg.pressureInterval;
        this.pressurePhase = this.pressurePhase === 0 ? 1 : 0;
        this.applyPressurePhase();
      }
    }

    // 5. Erratic Nitrogen Bubbles (Deep-Sea Dive)
    if (cfg.bubbleSpawnInterval > 0) {
      this.bubbleSpawnTimer -= clampedDt;
      if (this.bubbleSpawnTimer <= 0 && this.bubbles.length < cfg.maxBubbles) {
        this.bubbleSpawnTimer = cfg.bubbleSpawnInterval;
        this.spawnNitrogenBubble();
      }
      this.updateBubbles(clampedDt);
    }

    // 6. Win / Sustain Check
    if (this.oxygenation >= cfg.targetO2 - 0.1) {
      this.sustainTimer += clampedDt;
      this.hypoxiaTimer = Math.max(0, this.hypoxiaTimer - clampedDt * 2);
      if (this.sustainTimer >= cfg.sustainSeconds) {
        this.sustainTimer = cfg.sustainSeconds;
        this.screen = 'win';
        this.emit('levelWon', this.levelIndex);
        this.emit('stateChanged');
        return;
      }
    } else {
      this.sustainTimer = Math.max(0, this.sustainTimer - clampedDt * 0.65);
    }

    // 7. Critical Hypoxia Loss Check (only in Deep-Sea Dive if fractured airways cause collapse)
    if (cfg.bubbleSpawnInterval > 0 && this.fracturedCount >= 2 && this.oxygenation < 25) {
      this.hypoxiaTimer += clampedDt;
      if (this.hypoxiaTimer >= 12) {
        this.screen = 'gameover';
        this.emit('levelLost', this.levelIndex);
        this.emit('stateChanged');
        return;
      }
    } else {
      this.hypoxiaTimer = Math.max(0, this.hypoxiaTimer - clampedDt);
    }
  }

  private applyPressurePhase(): void {
    const cfg = this.level;
    let crushedCount = 0;
    for (let y = 0; y < this.rows; y++) {
      for (let x = 0; x < this.cols; x++) {
        const c = this.grid[y][x];
        const shouldCompress = this.isCellCompressed(x, y, cfg.baseInset, this.pressurePhase);
        if (shouldCompress && c.type !== 'compressed') {
          if (c.type === 'bronchiole' || c.type === 'alveoli' || c.type === 'strut') {
            this.atp += 15;
            crushedCount++;
          }
          c.type = 'compressed';
          c.fractured = false;
        } else if (!shouldCompress && c.type === 'compressed') {
          c.type = 'empty';
        }
      }
    }
    this.recomputeTopology();
    this.emit('pressureShift', this.pressurePhase === 1);
    if (this.pressurePhase === 1) {
      this.emit(
        'alert',
        crushedCount > 0
          ? `Hydrostatic surge compressed ${crushedCount} outer cell(s)!`
          : 'Hydrostatic pressure surge: cavity corners constricted!',
        'warn',
      );
    } else {
      this.emit('alert', 'Hydrostatic pressure eased slightly.', 'info');
    }
  }

  private spawnNitrogenBubble(): void {
    const inset = this.level.baseInset;
    const minX = inset + 0.6;
    const maxX = this.cols - inset - 0.6;
    const minY = inset + 0.6;
    const maxY = this.rows - inset - 0.6;

    // Spawn near a random perimeter edge drifting toward interior
    const side = Math.floor(this.rand() * 4);
    let x = ROOT_GX + 0.5;
    let y = ROOT_GY + 0.5;
    if (side === 0) {
      x = minX;
      y = minY + this.rand() * (maxY - minY);
    } else if (side === 1) {
      x = maxX;
      y = minY + this.rand() * (maxY - minY);
    } else if (side === 2) {
      x = minX + this.rand() * (maxX - minX);
      y = minY;
    } else {
      x = minX + this.rand() * (maxX - minX);
      y = maxY;
    }

    const angle = Math.atan2(ROOT_GY + 0.5 - y, ROOT_GX + 0.5 - x) + (this.rand() - 0.5) * 0.9;
    const speed = 0.65 + this.rand() * 0.45;
    const bubble: NitrogenBubble = {
      id: this.nextBubbleId++,
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0,
      maxLife: 4.2 + this.rand() * 1.8,
      radius: 1.15,
      warningPlayed: false,
    };
    this.bubbles.push(bubble);
    this.emit('bubbleSpawn', bubble);
  }

  private updateBubbles(dt: number): void {
    const inset = this.level.baseInset;
    const minX = inset + 0.5;
    const maxX = this.cols - inset - 0.5;
    const minY = inset + 0.5;
    const maxY = this.rows - inset - 0.5;

    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const b = this.bubbles[i];
      b.life += dt;

      // Erratic wobble
      b.vx += (this.rand() - 0.5) * 1.6 * dt;
      b.vy += (this.rand() - 0.5) * 1.6 * dt;
      const spd = Math.hypot(b.vx, b.vy);
      if (spd > 1.25) {
        b.vx = (b.vx / spd) * 1.25;
        b.vy = (b.vy / spd) * 1.25;
      }

      b.x += b.vx * dt;
      b.y += b.vy * dt;

      if (b.x < minX) {
        b.x = minX;
        b.vx = Math.abs(b.vx);
      } else if (b.x > maxX) {
        b.x = maxX;
        b.vx = -Math.abs(b.vx);
      }
      if (b.y < minY) {
        b.y = minY;
        b.vy = Math.abs(b.vy);
      } else if (b.y > maxY) {
        b.y = maxY;
        b.vy = -Math.abs(b.vy);
      }

      if (b.life >= b.maxLife) {
        this.popBubble(b);
        this.bubbles.splice(i, 1);
      }
    }
  }

  private popBubble(b: NitrogenBubble): void {
    const fractured: GridCell[] = [];
    let deflected = false;
    const resistChance = this.upgrades.scaffolding * 0.25; // up to 75% resistance at Lv3

    for (let y = 0; y < this.rows; y++) {
      for (let x = 0; x < this.cols; x++) {
        const c = this.grid[y][x];
        if (c.type !== 'bronchiole' && c.type !== 'alveoli') continue;
        if (c.fractured) continue;

        const dist = Math.hypot(x + 0.5 - b.x, y + 0.5 - b.y);
        if (dist <= b.radius) {
          if (c.shielded) {
            deflected = true;
          } else if (this.rand() >= resistChance) {
            c.fractured = true;
            c.repairProgress = 0;
            fractured.push(c);
          } else {
            deflected = true;
          }
        }
      }
    }

    if (fractured.length > 0) {
      this.recomputeTopology();
      this.emit(
        'alert',
        `Nitrogen bubble fractured ${fractured.length} airway cell(s)! Click to repair.`,
        'danger',
      );
    } else if (deflected) {
      this.emit('alert', 'Reinforced Scaffolding deflected Nitrogen Bubble!', 'info');
    }

    this.emit('bubblePop', b.x, b.y, fractured, deflected);
    this.emit('stateChanged');
  }

  public getSnapshot(): SimSnapshot {
    return {
      screen: this.screen,
      levelIndex: this.levelIndex,
      levelName: this.level.name,
      score: Math.round(this.surfaceArea * 10),
      lives: Math.max(0, 3 - this.fracturedCount),
      oxygenation: Math.round(this.oxygenation * 10) / 10,
      targetO2: this.level.targetO2,
      sustainTimer: Math.round(this.sustainTimer * 100) / 100,
      sustainGoal: this.level.sustainSeconds,
      surfaceArea: Math.round(this.surfaceArea),
      volumeUsed: this.volumeUsed,
      volumeAvailable: this.volumeAvailable,
      saToVRatio: Math.round(this.saToVRatio * 10) / 10,
      atp: Math.floor(this.atp),
      selectedTool: this.selectedTool,
      upgrades: { ...this.upgrades },
      bubbleCount: this.bubbles.length,
      fracturedCount: this.fracturedCount,
      pressurePhase: this.pressurePhase,
      player: { x: ROOT_GX, y: ROOT_GY },
    };
  }
}
