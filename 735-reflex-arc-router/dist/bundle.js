(() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __commonJS = (cb, mod) => function __require() {
    try {
      return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
    } catch (e) {
      throw mod = 0, e;
    }
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));

  // ../tmp/pf-build-phaser-shim-nmP0hO/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-nmP0hO/phaser-global-shim.cjs"(exports, module) {
      module.exports = globalThis.Phaser;
    }
  });

  // src/main.ts
  var import_phaser2 = __toESM(require_phaser_global_shim());

  // src/scenes/CircuitScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/types.ts
  var ALL_DIRS = ["N", "E", "S", "W"];
  var OPPOSITE_DIR = {
    N: "S",
    E: "W",
    S: "N",
    W: "E"
  };
  var DIR_DELTA = {
    N: { dx: 0, dy: -1 },
    E: { dx: 1, dy: 0 },
    S: { dx: 0, dy: 1 },
    W: { dx: -1, dy: 0 }
  };

  // src/simulation.ts
  var CONDUIT_LATENCY_MS = {
    myelin: 2,
    junction: 3,
    axon: 5
  };
  var CONDUIT_SPEED_TPS = {
    myelin: 5.8,
    junction: 4.2,
    axon: 2.7
  };
  function getConduitPorts(shape, rot) {
    const r = (rot % 4 + 4) % 4;
    switch (shape) {
      case "straight":
        return r % 2 === 0 ? ["E", "W"] : ["N", "S"];
      case "corner":
        if (r === 0) return ["N", "E"];
        if (r === 1) return ["E", "S"];
        if (r === 2) return ["S", "W"];
        return ["W", "N"];
      case "tee":
        if (r === 0) return ["N", "E", "W"];
        if (r === 1) return ["N", "E", "S"];
        if (r === 2) return ["E", "S", "W"];
        return ["S", "W", "N"];
      case "bridge":
        return ["N", "E", "S", "W"];
    }
  }
  function getCellPorts(cell) {
    if (cell.fixedNode) return cell.fixedNode.ports;
    if (cell.conduit) return getConduitPorts(cell.conduit.shape, cell.conduit.rot);
    return [];
  }
  function getExitDirs(cell, entryDir) {
    if (cell.fixedNode) {
      return [];
    }
    if (!cell.conduit) return [];
    if (cell.conduit.shape === "bridge") {
      return [OPPOSITE_DIR[entryDir]];
    }
    const ports = getConduitPorts(cell.conduit.shape, cell.conduit.rot);
    if (!ports.includes(entryDir)) return [];
    return ports.filter((d) => d !== entryDir);
  }
  var STRAIGHT_CORNER_CYCLE = [
    { shape: "straight", rot: 0 },
    { shape: "straight", rot: 1 },
    { shape: "corner", rot: 0 },
    { shape: "corner", rot: 1 },
    { shape: "corner", rot: 2 },
    { shape: "corner", rot: 3 }
  ];
  var JUNCTION_CYCLE = [
    { shape: "bridge", rot: 0 },
    { shape: "tee", rot: 0 },
    { shape: "tee", rot: 1 },
    { shape: "tee", rot: 2 },
    { shape: "tee", rot: 3 }
  ];
  function nextCycleOrientation(kind, shape, rot) {
    const list = kind === "junction" ? JUNCTION_CYCLE : STRAIGHT_CORNER_CYCLE;
    const idx = list.findIndex((item) => item.shape === shape && item.rot === (shape === "straight" ? rot % 2 : rot % 4));
    return list[(idx + 1) % list.length];
  }
  function shapeFromTwoDirs(d1, d2) {
    if (OPPOSITE_DIR[d1] === d2) {
      return { shape: "straight", rot: d1 === "N" || d1 === "S" ? 1 : 0 };
    }
    const pair = /* @__PURE__ */ new Set([d1, d2]);
    if (pair.has("N") && pair.has("E")) return { shape: "corner", rot: 0 };
    if (pair.has("E") && pair.has("S")) return { shape: "corner", rot: 1 };
    if (pair.has("S") && pair.has("W")) return { shape: "corner", rot: 2 };
    return { shape: "corner", rot: 3 };
  }
  var CircuitSimulation = class {
    level;
    grid = [];
    budgetLeft = { myelin: 0, axon: 0, junction: 0 };
    pulses = [];
    running = false;
    finished = false;
    victory = false;
    failReason = "";
    tissueIntegrity = 100;
    peakReflexMs = 0;
    reflexDelivered = 0;
    reflexExpected = 0;
    cortexDelivered = 0;
    cortexExpected = 0;
    bottleneckCount = 0;
    fineMotorUnlocked = false;
    score = 0;
    simTime = 0;
    nextPulseId = 1;
    emitters = [];
    constructor(level) {
      this.level = level;
      this.loadLevel(level);
    }
    loadLevel(level) {
      this.level = level;
      this.budgetLeft = { ...level.budget };
      this.grid = [];
      for (let r = 0; r < level.rows; r++) {
        const rowCells = [];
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
            lastSignalKind: null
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
    clearAllConduits() {
      this.stopSimulation();
      this.budgetLeft = { ...this.level.budget };
      for (let r = 0; r < this.level.rows; r++) {
        for (let c = 0; c < this.level.cols; c++) {
          this.grid[r][c].conduit = null;
          this.grid[r][c].lastSignalKind = null;
        }
      }
    }
    inBounds(col, row) {
      return col >= 0 && col < this.level.cols && row >= 0 && row < this.level.rows;
    }
    getCell(col, row) {
      return this.inBounds(col, row) ? this.grid[row][col] : null;
    }
    isCellInterfered(col, row) {
      for (const node of this.level.nodes) {
        if (node.kind !== "interference") continue;
        const icell = this.grid[node.row][node.col];
        if (icell.interferenceCleared) continue;
        const dist = Math.abs(node.col - col) + Math.abs(node.row - row);
        if (dist <= 1) return true;
      }
      return false;
    }
    /** Pick an intelligent default shape based on neighboring open ports */
    pickSmartPlacement(col, row, kind) {
      if (kind === "junction") {
        return { shape: "bridge", rot: 0 };
      }
      const openNeighbors = [];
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
        return { shape: "straight", rot: d === "N" || d === "S" ? 1 : 0 };
      }
      return { shape: "straight", rot: 0 };
    }
    placeConduit(col, row, kind, shape, rot) {
      if (this.running) return false;
      const cell = this.getCell(col, row);
      if (!cell || cell.fixedNode) return false;
      if (cell.conduit) {
        if (cell.conduit.kind === kind && shape === void 0) {
          const next = nextCycleOrientation(kind, cell.conduit.shape, cell.conduit.rot);
          cell.conduit.shape = next.shape;
          cell.conduit.rot = next.rot;
          return true;
        }
        if (cell.conduit.kind !== kind) {
          if (this.budgetLeft[kind] <= 0) return false;
          this.budgetLeft[cell.conduit.kind]++;
          this.budgetLeft[kind]--;
          const chosen2 = shape !== void 0 && rot !== void 0 ? { shape, rot } : kind === "junction" ? { shape: "bridge", rot: 0 } : { shape: cell.conduit.shape === "bridge" || cell.conduit.shape === "tee" ? "straight" : cell.conduit.shape, rot: cell.conduit.rot };
          cell.conduit = { kind, shape: chosen2.shape, rot: chosen2.rot };
          return true;
        }
        if (shape !== void 0 && rot !== void 0) {
          cell.conduit.shape = shape;
          cell.conduit.rot = rot;
          return true;
        }
        return false;
      }
      if (this.budgetLeft[kind] <= 0) return false;
      const chosen = shape !== void 0 && rot !== void 0 ? { shape, rot } : this.pickSmartPlacement(col, row, kind);
      cell.conduit = { kind, shape: chosen.shape, rot: chosen.rot };
      this.budgetLeft[kind]--;
      return true;
    }
    rotateConduit(col, row) {
      if (this.running) return false;
      const cell = this.getCell(col, row);
      if (!cell || !cell.conduit) return false;
      const next = nextCycleOrientation(cell.conduit.kind, cell.conduit.shape, cell.conduit.rot);
      cell.conduit.shape = next.shape;
      cell.conduit.rot = next.rot;
      return true;
    }
    eraseConduit(col, row) {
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
    dragConnect(c1, r1, c2, r2, kind) {
      if (this.running) return false;
      const dx = c2 - c1;
      const dy = r2 - r1;
      if (Math.abs(dx) + Math.abs(dy) !== 1) return false;
      const dirFrom1To2 = dx === 1 ? "E" : dx === -1 ? "W" : dy === 1 ? "S" : "N";
      const dirFrom2To1 = OPPOSITE_DIR[dirFrom1To2];
      const cell1 = this.getCell(c1, r1);
      const cell2 = this.getCell(c2, r2);
      if (!cell1 || !cell2) return false;
      let changed = false;
      if (cell1.conduit && (cell1.conduit.shape === "straight" || cell1.conduit.shape === "corner")) {
        const ports = getConduitPorts(cell1.conduit.shape, cell1.conduit.rot);
        if (!ports.includes(dirFrom1To2)) {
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
      if (!cell2.fixedNode) {
        if (!cell2.conduit) {
          if (this.budgetLeft[kind] > 0) {
            let secondDir = null;
            for (const d of ALL_DIRS) {
              if (d === dirFrom2To1) continue;
              const nb = this.getCell(c2 + DIR_DELTA[d].dx, r2 + DIR_DELTA[d].dy);
              if (nb && getCellPorts(nb).includes(OPPOSITE_DIR[d])) {
                secondDir = d;
                break;
              }
            }
            const chosen = kind === "junction" ? { shape: "bridge", rot: 0 } : secondDir ? shapeFromTwoDirs(dirFrom2To1, secondDir) : { shape: "straight", rot: dirFrom2To1 === "N" || dirFrom2To1 === "S" ? 1 : 0 };
            cell2.conduit = { kind, shape: chosen.shape, rot: chosen.rot };
            this.budgetLeft[kind]--;
            changed = true;
          }
        } else if (cell2.conduit.shape === "straight" || cell2.conduit.shape === "corner") {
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
    estimateReflexLatencyMs() {
      let worstBest = null;
      for (const node of this.level.nodes) {
        if (node.kind !== "hazard") continue;
        const best = this.shortestRouteMs(node.col, node.row, node.ports, "motor");
        if (best === null) return null;
        worstBest = worstBest === null ? best : Math.max(worstBest, best);
      }
      return worstBest;
    }
    shortestRouteMs(startCol, startRow, startPorts, targetKind) {
      const queue = [];
      const visited = /* @__PURE__ */ new Map();
      for (const d of startPorts) {
        const nc = startCol + DIR_DELTA[d].dx;
        const nr = startRow + DIR_DELTA[d].dy;
        if (this.inBounds(nc, nr)) {
          queue.push({ col: nc, row: nr, entryDir: OPPOSITE_DIR[d], ms: 0 });
        }
      }
      let best = null;
      while (queue.length > 0) {
        const cur = queue.shift();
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
        if (prevBest !== void 0 && prevBest <= nextMs) continue;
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
    resetSimulationState() {
      this.running = false;
      this.finished = false;
      this.victory = false;
      this.failReason = "";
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
        if (node.kind === "hazard" || node.kind === "telemetry") {
          const count = node.burstCount ?? 3;
          if (node.kind === "hazard") this.reflexExpected += count;
          else this.cortexExpected += count;
          this.emitters.push({
            nodeId: node.id,
            kind: node.kind,
            col: node.col,
            row: node.row,
            timer: node.startDelay ?? 0.25,
            interval: node.interval ?? 1.25,
            emitted: 0,
            burstCount: count
          });
        }
      }
    }
    startSimulation() {
      this.resetSimulationState();
      this.running = true;
    }
    stopSimulation() {
      this.resetSimulationState();
    }
    step(dt) {
      const events = [];
      if (!this.running || this.finished) return events;
      const clampedDt = Math.min(dt, 0.05);
      this.simTime += clampedDt;
      for (let r = 0; r < this.level.rows; r++) {
        for (let c = 0; c < this.level.cols; c++) {
          const cell = this.grid[r][c];
          if (cell.refractoryTimer > 0) cell.refractoryTimer = Math.max(0, cell.refractoryTimer - clampedDt);
          if (cell.bottleneckFlash > 0) cell.bottleneckFlash = Math.max(0, cell.bottleneckFlash - clampedDt);
        }
      }
      for (const em of this.emitters) {
        if (em.emitted >= em.burstCount) continue;
        em.timer -= clampedDt;
        if (em.timer <= 0) {
          em.emitted++;
          em.timer += em.interval;
          const node = this.grid[em.row][em.col].fixedNode;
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
          events.push({ type: "emit", col: em.col, row: em.row });
          if (!emittedAny && em.kind === "hazard") {
            this.applyTissueBurn(em.col, em.row, "UNROUTED HAZARD!", events);
          }
        }
      }
      const spawnedThisStep = [];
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
        if (Math.floor(prevProgress * 4) !== Math.floor(p.progress * 4)) {
          p.trail.push({ col: p.col, row: p.row, progress: Math.min(1, p.progress), fromDir: p.fromDir, toDir: p.toDir });
          if (p.trail.length > 7) p.trail.shift();
        }
        if (p.progress >= 1) {
          const curCell = this.getCell(p.col, p.row);
          if (curCell && curCell.conduit) {
            curCell.activePulses = Math.max(0, curCell.activePulses - 1);
            curCell.refractoryTimer = curCell.conduit.kind === "axon" ? 0.26 : 0.04;
          }
          const nc = p.col + DIR_DELTA[p.toDir].dx;
          const nr = p.row + DIR_DELTA[p.toDir].dy;
          const entryDir = OPPOSITE_DIR[p.toDir];
          const nextCell = this.getCell(nc, nr);
          if (!nextCell) {
            p.done = true;
            if (p.kind === "hazard") {
              this.applyTissueBurn(p.col, p.row, "SIGNAL LOST!", events);
            }
            continue;
          }
          if (nextCell.fixedNode) {
            p.done = true;
            const node = nextCell.fixedNode;
            if (!node.ports.includes(entryDir)) {
              if (p.kind === "hazard") this.applyTissueBurn(nc, nr, "BLOCKED PORT!", events);
              continue;
            }
            if (node.kind === "motor" && p.kind === "hazard") {
              this.peakReflexMs = Math.max(this.peakReflexMs, Math.round(p.elapsedMs));
              if (p.elapsedMs <= this.level.maxReflexMs) {
                this.reflexDelivered++;
                events.push({
                  type: "reflex_snap",
                  col: nc,
                  row: nr,
                  valueMs: Math.round(p.elapsedMs),
                  text: `${Math.round(p.elapsedMs)}ms SNAP!`
                });
              } else {
                events.push({
                  type: "reflex_late",
                  col: nc,
                  row: nr,
                  valueMs: Math.round(p.elapsedMs),
                  text: `${Math.round(p.elapsedMs)}ms LATE!`
                });
                this.applyTissueBurn(nc, nr, `TOO SLOW (${Math.round(p.elapsedMs)}ms)`, events);
              }
            } else if (node.kind === "cortex" && p.kind === "telemetry") {
              if (!p.bottlenecked && p.elapsedMs <= this.level.maxCortexMs) {
                this.cortexDelivered++;
                events.push({
                  type: "cortex_lock",
                  col: nc,
                  row: nr,
                  valueMs: Math.round(p.elapsedMs),
                  text: "FINE-MOTOR SYNC!"
                });
                if (!this.fineMotorUnlocked) {
                  this.fineMotorUnlocked = true;
                  for (const other of this.level.nodes) {
                    if (other.kind === "interference") {
                      const dist = Math.abs(other.col - nc) + Math.abs(other.row - nr);
                      const icell = this.grid[other.row][other.col];
                      if (dist <= 5 && !icell.interferenceCleared) {
                        icell.interferenceCleared = true;
                        events.push({
                          type: "interference_cleared",
                          col: other.col,
                          row: other.row,
                          text: "NOISE CLEARED!"
                        });
                      }
                    }
                  }
                }
              } else {
                events.push({
                  type: "cortex_delayed",
                  col: nc,
                  row: nr,
                  valueMs: Math.round(p.elapsedMs),
                  text: p.bottlenecked ? "BOTTLENECKED!" : `DELAYED ${Math.round(p.elapsedMs)}ms`
                });
              }
            } else {
              if (p.kind === "hazard") {
                this.applyTissueBurn(nc, nr, "WRONG TARGET!", events);
              }
            }
            continue;
          }
          if (!nextCell.conduit) {
            p.done = true;
            if (p.kind === "hazard") {
              this.applyTissueBurn(p.col, p.row, "OPEN CIRCUIT!", events);
            }
            continue;
          }
          const exits = getExitDirs(nextCell, entryDir);
          if (exits.length === 0) {
            p.done = true;
            if (p.kind === "hazard") {
              this.applyTissueBurn(nc, nr, "DEAD END!", events);
            }
            continue;
          }
          const cKind = nextCell.conduit.kind;
          const interfered = this.isCellInterfered(nc, nr);
          const tileMs = CONDUIT_LATENCY_MS[cKind] + (interfered ? 8 : 0);
          const speed = CONDUIT_SPEED_TPS[cKind] * (interfered ? 0.55 : 1);
          let hitBottleneck = false;
          if (cKind === "axon") {
            const sameStream = nextCell.lastSignalKind === p.kind;
            if (nextCell.activePulses >= 1 || nextCell.refractoryTimer > 0 && !sameStream) {
              hitBottleneck = true;
              this.bottleneckCount++;
              nextCell.bottleneckFlash = 0.85;
              events.push({
                type: "bottleneck",
                col: nc,
                row: nr,
                text: "BOTTLENECK +8ms!"
              });
            }
          }
          nextCell.activePulses++;
          nextCell.lastSignalKind = p.kind;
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
            const clone = {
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
              trail: [...p.trail]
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
      if (this.tissueIntegrity <= 0) {
        this.finished = true;
        this.running = false;
        this.victory = false;
        this.failReason = "Tissue burned! Route urgent hazards through fast Myelin Arcs directly to Spinal Motor.";
        events.push({ type: "fail", col: 0, row: 0, reason: this.failReason });
        return events;
      }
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
          const efficiencyBonus = this.budgetLeft.myelin * 50 + this.budgetLeft.axon * 20 + this.budgetLeft.junction * 35;
          this.score = 1e3 + speedBonus + tissueBonus + efficiencyBonus;
          events.push({ type: "complete", col: Math.floor(this.level.cols / 2), row: Math.floor(this.level.rows / 2) });
        } else {
          this.victory = false;
          if (!reflexOk) {
            this.failReason = this.peakReflexMs > this.level.maxReflexMs ? `Reflex latency (${this.peakReflexMs}ms) exceeded ${this.level.maxReflexMs}ms limit. Use shorter Myelin Arcs!` : "Urgent hazard signals failed to reach the Spinal Motor Output.";
          } else if (this.bottleneckCount > 0) {
            this.failReason = "Signal bottleneck detected! Separate streams with Bridges or upgrade congested Axons to Myelin.";
          } else {
            this.failReason = `Only ${this.cortexDelivered}/${this.cortexExpected} clean telemetry bursts reached the Sensory Cortex.`;
          }
          events.push({ type: "fail", col: 0, row: 0, reason: this.failReason });
        }
      }
      return events;
    }
    spawnPulse(kind, sourceId, col, row, fromDir, toDir, elapsedMs, bottlenecked) {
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
        trail: []
      });
    }
    applyTissueBurn(col, row, label, events) {
      this.tissueIntegrity = Math.max(0, this.tissueIntegrity - 25);
      events.push({
        type: "tissue_burn",
        col,
        row,
        text: label
      });
    }
    getSnapshot() {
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
        score: this.score
      };
    }
  };

  // src/levels.ts
  var LEVELS = [
    {
      id: 1,
      code: "CIRCUIT 01 / 04",
      name: "Hot Stove Shortcut",
      hint: "Wire HOT STOVE to SPINAL MOTOR with fast Myelin (\u226414ms), and TEMP to CORTEX with Standard Axon.",
      cols: 7,
      rows: 5,
      maxReflexMs: 14,
      maxCortexMs: 34,
      budget: {
        myelin: 6,
        axon: 10,
        junction: 1
      },
      nodes: [
        {
          id: "haz_stove",
          kind: "hazard",
          col: 0,
          row: 3,
          label: "HOT STOVE",
          ports: ["E"],
          startDelay: 0.35,
          interval: 1.25,
          burstCount: 3
        },
        {
          id: "mot_hand",
          kind: "motor",
          col: 6,
          row: 3,
          label: "SPINAL MOTOR",
          ports: ["W", "N", "S"]
        },
        {
          id: "tel_temp",
          kind: "telemetry",
          col: 0,
          row: 1,
          label: "TEMP SENSOR",
          ports: ["E"],
          startDelay: 0.15,
          interval: 1.35,
          burstCount: 3
        },
        {
          id: "cor_main",
          kind: "cortex",
          col: 6,
          row: 1,
          label: "CORTEX HUB",
          ports: ["W", "N", "S"]
        }
      ],
      presetConduits: [
        { col: 1, row: 3, kind: "myelin", shape: "straight", rot: 0 },
        { col: 1, row: 1, kind: "axon", shape: "straight", rot: 0 }
      ]
    },
    {
      id: 2,
      code: "CIRCUIT 02 / 04",
      name: "Cross-Stream Isolation",
      hint: "Paths cross! Use a Bridge / T-Junction to keep SHARP PIN fast (\u226418ms) without bottlenecking telemetry.",
      cols: 8,
      rows: 5,
      maxReflexMs: 18,
      maxCortexMs: 45,
      budget: {
        myelin: 9,
        axon: 12,
        junction: 2
      },
      nodes: [
        {
          id: "haz_pin",
          kind: "hazard",
          col: 0,
          row: 1,
          label: "SHARP PIN",
          ports: ["E"],
          startDelay: 0.3,
          interval: 1.2,
          burstCount: 3
        },
        {
          id: "mot_pull",
          kind: "motor",
          col: 7,
          row: 3,
          label: "SPINAL MOTOR",
          ports: ["W", "N", "S"]
        },
        {
          id: "tel_press",
          kind: "telemetry",
          col: 0,
          row: 3,
          label: "GRIP PRESS.",
          ports: ["E"],
          startDelay: 0.25,
          interval: 1.2,
          burstCount: 3
        },
        {
          id: "cor_fine",
          kind: "cortex",
          col: 7,
          row: 1,
          label: "CORTEX HUB",
          ports: ["W", "N", "S"]
        }
      ]
    },
    {
      id: 3,
      code: "CIRCUIT 03 / 04",
      name: "Interference & Bottleneck",
      hint: "Clean Telemetry into CORTEX clears nearby Signal Interference! Avoid sharing a slow Axon between streams.",
      cols: 8,
      rows: 6,
      maxReflexMs: 18,
      maxCortexMs: 42,
      budget: {
        myelin: 10,
        axon: 16,
        junction: 3
      },
      nodes: [
        {
          id: "tel_temp",
          kind: "telemetry",
          col: 0,
          row: 1,
          label: "TEMP DATA",
          ports: ["E"],
          startDelay: 0.1,
          interval: 1.35,
          burstCount: 3
        },
        {
          id: "tel_press",
          kind: "telemetry",
          col: 0,
          row: 2,
          label: "PRESSURE",
          ports: ["E"],
          startDelay: 0.15,
          interval: 1.35,
          burstCount: 3
        },
        {
          id: "cor_main",
          kind: "cortex",
          col: 6,
          row: 1,
          label: "CORTEX HUB",
          ports: ["W", "S", "E"]
        },
        {
          id: "haz_stove",
          kind: "hazard",
          col: 0,
          row: 4,
          label: "HOT STOVE",
          ports: ["E"],
          startDelay: 0.85,
          interval: 1.25,
          burstCount: 3
        },
        {
          id: "mot_arm",
          kind: "motor",
          col: 7,
          row: 4,
          label: "SPINAL MOTOR",
          ports: ["W", "N", "S"]
        },
        {
          id: "int_noise1",
          kind: "interference",
          col: 4,
          row: 3,
          label: "NOISE",
          ports: []
        }
      ]
    },
    {
      id: 4,
      code: "CIRCUIT 04 / 04",
      name: "Full Neural Architecture",
      hint: "Dual hazards (\u226420ms) + dual telemetry to Cortex! Prioritize Myelin for reflexes and bridges for clean crossings.",
      cols: 9,
      rows: 6,
      maxReflexMs: 20,
      maxCortexMs: 48,
      budget: {
        myelin: 18,
        axon: 18,
        junction: 4
      },
      nodes: [
        {
          id: "haz_stove",
          kind: "hazard",
          col: 0,
          row: 1,
          label: "HOT STOVE",
          ports: ["E"],
          startDelay: 0.65,
          interval: 1.3,
          burstCount: 3
        },
        {
          id: "mot_upper",
          kind: "motor",
          col: 8,
          row: 2,
          label: "MOTOR A",
          ports: ["W", "N", "S"]
        },
        {
          id: "haz_impact",
          kind: "hazard",
          col: 0,
          row: 5,
          label: "IMPACT",
          ports: ["E"],
          startDelay: 0.85,
          interval: 1.3,
          burstCount: 3
        },
        {
          id: "mot_lower",
          kind: "motor",
          col: 8,
          row: 4,
          label: "MOTOR B",
          ports: ["W", "N", "S"]
        },
        {
          id: "tel_temp",
          kind: "telemetry",
          col: 0,
          row: 3,
          label: "TEMP DATA",
          ports: ["E"],
          startDelay: 0.12,
          interval: 1.4,
          burstCount: 3
        },
        {
          id: "tel_press",
          kind: "telemetry",
          col: 3,
          row: 5,
          label: "PRESSURE",
          ports: ["N", "E"],
          startDelay: 0.22,
          interval: 1.4,
          burstCount: 3
        },
        {
          id: "cor_crown",
          kind: "cortex",
          col: 5,
          row: 0,
          label: "CORTEX HUB",
          ports: ["W", "S", "E"]
        },
        {
          id: "int_1",
          kind: "interference",
          col: 4,
          row: 2,
          label: "NOISE",
          ports: []
        },
        {
          id: "int_2",
          kind: "interference",
          col: 5,
          row: 4,
          label: "NOISE",
          ports: []
        }
      ]
    }
  ];

  // ../opt/pillowfort/web-kit/platform.ts
  var HOST_STORAGE_TIMEOUT_MS = 2e3;
  var timedOutStorages = /* @__PURE__ */ new WeakSet();
  function getPillowfort() {
    return globalThis.pillowfort;
  }
  function callHostStorage(storage, fn) {
    if (timedOutStorages.has(storage)) {
      return Promise.reject(new Error("Host storage timed out"));
    }
    return new Promise((resolve, reject) => {
      let settled = false;
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        timedOutStorages.add(storage);
        console.warn(
          "[web-kit] host storage timed out; falling back to localStorage for this session."
        );
        reject(new Error("Host storage timed out"));
      }, HOST_STORAGE_TIMEOUT_MS);
      Promise.resolve().then(fn).then(
        (value) => {
          clearTimeout(timer);
          if (!settled) {
            settled = true;
            resolve(value);
          }
        },
        (err) => {
          clearTimeout(timer);
          if (!settled) {
            settled = true;
            reject(err);
          }
        }
      );
    });
  }
  function readLocalStorage(key, defaultValue) {
    try {
      const raw = globalThis.localStorage?.getItem(key);
      if (raw === null || raw === void 0) return defaultValue;
      return JSON.parse(raw);
    } catch {
      return defaultValue;
    }
  }
  function writeLocalStorage(key, value) {
    try {
      if (value === void 0) {
        globalThis.localStorage?.removeItem(key);
        return;
      }
      const serialized = JSON.stringify(value);
      if (serialized !== void 0) {
        globalThis.localStorage?.setItem(key, serialized);
      }
    } catch {
    }
  }
  async function loadState(key, defaultValue) {
    const storage = getPillowfort()?.storage;
    if (storage?.get) {
      try {
        const value = await callHostStorage(
          storage,
          () => storage.get(key, defaultValue)
        );
        return value === null || value === void 0 ? defaultValue : value;
      } catch {
      }
    }
    return readLocalStorage(key, defaultValue);
  }
  async function saveState(key, value) {
    const storage = getPillowfort()?.storage;
    if (storage?.set) {
      try {
        return await callHostStorage(storage, () => storage.set(key, value));
      } catch {
      }
    }
    writeLocalStorage(key, value);
    return value;
  }
  function mirrorAutoSaveToLocalStorage(data, options) {
    if (data === void 0 || data === null) return;
    if (options.key) {
      writeLocalStorage(options.key, data);
    } else if (typeof data === "object" && !Array.isArray(data)) {
      for (const [k, v] of Object.entries(data)) {
        if (v !== void 0) writeLocalStorage(k, v);
      }
    }
  }
  async function persistAutoSaveResult(data, options) {
    if (data === void 0 || data === null) return;
    if (options.key) {
      await saveState(options.key, data);
    } else if (typeof data === "object" && !Array.isArray(data)) {
      await Promise.all(
        Object.entries(data).filter(([, v]) => v !== void 0).map(([k, v]) => saveState(k, v))
      );
    }
  }
  function registerAutoSave(callback, options = {}) {
    const storage = getPillowfort()?.storage;
    if (storage?.onAutoSave && !timedOutStorages.has(storage)) {
      return storage.onAutoSave(async (reason) => {
        const data = await callback(reason);
        if (timedOutStorages.has(storage)) {
          await persistAutoSaveResult(data, options);
          return void 0;
        }
        mirrorAutoSaveToLocalStorage(data, options);
        return data;
      }, options);
    }
    let disposed = false;
    const run = async (reason) => {
      if (disposed) return;
      try {
        const data = await callback(reason);
        await persistAutoSaveResult(data, options);
      } catch (error) {
        console.error("[web-kit] auto-save:", error);
      }
    };
    const abort = new AbortController();
    const listenerOpts = { signal: abort.signal };
    const doc = globalThis.document;
    const win = globalThis.window;
    doc?.addEventListener(
      "visibilitychange",
      () => {
        if (doc?.visibilityState === "hidden") void run("visibilitychange");
      },
      listenerOpts
    );
    win?.addEventListener("pagehide", () => void run("pagehide"), listenerOpts);
    const rawInterval = options.intervalMs ?? 1e4;
    let timer = null;
    if (Number.isFinite(rawInterval) && rawInterval > 0) {
      const clampedMs = Math.max(1e3, rawInterval);
      timer = setInterval(() => void run("interval"), clampedMs);
    }
    return () => {
      disposed = true;
      abort.abort();
      if (timer !== null) clearInterval(timer);
    };
  }

  // ../opt/pillowfort/web-kit/audio.ts
  function clamp01(v) {
    return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0;
  }
  async function readSavedMute(key) {
    const val = await loadState(key, null);
    return typeof val === "boolean" ? val : null;
  }
  function writeSavedMute(key, muted) {
    void saveState(key, muted);
  }
  function createAudio(options = {}) {
    let bgmVolume = clamp01(options.bgmVolume ?? 0.5);
    let sfxVolume = clamp01(options.sfxVolume ?? 0.8);
    let muted = Boolean(options.muted ?? false);
    const muteStorageKey = options.muteStorageKey;
    const defaultSfxMinGapMs = Math.max(0, options.defaultSfxMinGapMs ?? 40);
    const now = options.now ?? (() => performance.now());
    let ctx = null;
    let masterGain = null;
    let bgmGain = null;
    let sfxGain = null;
    let disposed = false;
    let muteExplicitlySet = false;
    const rawBytes = /* @__PURE__ */ new Map();
    const decoded = /* @__PURE__ */ new Map();
    const pendingLoads = /* @__PURE__ */ new Map();
    const registeredKeys = /* @__PURE__ */ new Set();
    const pendingDecodes = /* @__PURE__ */ new Map();
    const lastSfxAt = /* @__PURE__ */ new Map();
    let currentBgm = null;
    let pendingBgm = null;
    let loadingBgmKey = null;
    let bgmGeneration = 0;
    if (muteStorageKey) {
      void readSavedMute(muteStorageKey).then((saved) => {
        if (!disposed && !muteExplicitlySet && saved !== null) {
          muted = saved;
          syncGains();
        }
      });
    }
    function syncGains() {
      if (masterGain) masterGain.gain.value = muted ? 0 : 1;
      if (bgmGain) bgmGain.gain.value = bgmVolume;
      if (sfxGain) sfxGain.gain.value = sfxVolume;
    }
    function ensureContext() {
      if (disposed) return null;
      if (ctx) return ctx;
      const ctor = options.createContext ?? (() => {
        const AudioCtx = globalThis.AudioContext ?? globalThis.webkitAudioContext;
        if (!AudioCtx) throw new Error("AudioContext unavailable");
        return new AudioCtx();
      });
      try {
        ctx = ctor();
        masterGain = ctx.createGain();
        bgmGain = ctx.createGain();
        sfxGain = ctx.createGain();
        bgmGain.connect(masterGain);
        sfxGain.connect(masterGain);
        masterGain.connect(ctx.destination);
        syncGains();
        return ctx;
      } catch {
        ctx = null;
        return null;
      }
    }
    async function fetchBytes(url) {
      try {
        const res = await fetch(String(url));
        if (!res.ok) return null;
        return await res.arrayBuffer();
      } catch {
        return null;
      }
    }
    async function resolveBuffer(keyOrUrl) {
      if (disposed) return null;
      const cached = decoded.get(keyOrUrl);
      if (cached) return cached;
      const inflight = pendingDecodes.get(keyOrUrl);
      if (inflight) return inflight;
      const task = (async () => {
        try {
          const pendingLoad = pendingLoads.get(keyOrUrl);
          if (pendingLoad) {
            await pendingLoad;
            if (disposed) return null;
            const afterLoad = decoded.get(keyOrUrl);
            if (afterLoad) return afterLoad;
          }
          const audioCtx = ensureContext();
          if (!audioCtx) return null;
          let bytes = rawBytes.get(keyOrUrl);
          if (!bytes) {
            if (registeredKeys.has(keyOrUrl)) return null;
            const fetched = await fetchBytes(keyOrUrl);
            if (!fetched || disposed) return null;
            bytes = fetched;
          }
          const buf = await audioCtx.decodeAudioData(bytes.slice(0));
          if (disposed) return null;
          rawBytes.delete(keyOrUrl);
          decoded.set(keyOrUrl, buf);
          return buf;
        } catch {
          rawBytes.delete(keyOrUrl);
          return null;
        } finally {
          pendingDecodes.delete(keyOrUrl);
        }
      })();
      pendingDecodes.set(keyOrUrl, task);
      return task;
    }
    function stopBgm(fadeMs = 0) {
      bgmGeneration++;
      pendingBgm = null;
      loadingBgmKey = null;
      if (!currentBgm) return;
      const active = currentBgm;
      currentBgm = null;
      try {
        if (fadeMs > 0 && ctx && active.gain.gain.linearRampToValueAtTime) {
          const t = ctx.currentTime;
          active.gain.gain.cancelScheduledValues?.(t);
          active.gain.gain.setValueAtTime?.(active.gain.gain.value, t);
          active.gain.gain.linearRampToValueAtTime(0, t + fadeMs / 1e3);
          active.source.stop(t + fadeMs / 1e3);
        } else {
          active.source.stop();
        }
      } catch {
      }
    }
    function startBgmNow(key, opts, gen) {
      loadingBgmKey = key;
      void resolveBuffer(key).then((buffer) => {
        if (gen === bgmGeneration && loadingBgmKey === key) {
          loadingBgmKey = null;
        }
        if (disposed || gen !== bgmGeneration || !buffer || !ctx || !bgmGain) {
          return;
        }
        if (ctx.state === "suspended") {
          pendingBgm = { key, opts };
          return;
        }
        const source = ctx.createBufferSource();
        const gain = ctx.createGain();
        const targetVol = clamp01(opts.volume ?? 1);
        source.buffer = buffer;
        source.loop = opts.loop ?? true;
        source.connect(gain);
        gain.connect(bgmGain);
        const fadeMs = Math.max(0, opts.fadeMs ?? 0);
        if (fadeMs > 0 && gain.gain.linearRampToValueAtTime) {
          const t = ctx.currentTime;
          gain.gain.setValueAtTime?.(0, t);
          gain.gain.linearRampToValueAtTime(targetVol, t + fadeMs / 1e3);
        } else {
          gain.gain.value = targetVol;
        }
        source.onended = () => {
          if (currentBgm?.source === source) {
            currentBgm = null;
          }
        };
        source.start();
        currentBgm = { key, source, gain };
      });
    }
    function playBgm(keyOrUrl, opts = {}) {
      if (disposed) return;
      if (currentBgm?.key === keyOrUrl || loadingBgmKey === keyOrUrl) return;
      stopBgm(opts.fadeMs ?? 0);
      const gen = ++bgmGeneration;
      const audioCtx = ensureContext();
      if (!audioCtx || audioCtx.state === "suspended") {
        pendingBgm = { key: keyOrUrl, opts };
        return;
      }
      startBgmNow(keyOrUrl, opts, gen);
    }
    async function unlock() {
      if (disposed) return;
      const audioCtx = ensureContext();
      if (!audioCtx) return;
      if (audioCtx.state === "suspended") {
        try {
          await audioCtx.resume();
        } catch {
          return;
        }
      }
      if (audioCtx.state === "running") {
        abort.abort();
        if (pendingBgm && !disposed) {
          const { key, opts } = pendingBgm;
          pendingBgm = null;
          startBgmNow(key, opts, bgmGeneration);
        }
      }
    }
    const abort = new AbortController();
    const win = globalThis.window;
    if (win?.addEventListener) {
      const onGesture = () => {
        void unlock();
      };
      win.addEventListener("pointerdown", onGesture, { signal: abort.signal });
      win.addEventListener("keydown", onGesture, { signal: abort.signal });
    }
    return {
      get context() {
        return ctx;
      },
      get bgmGain() {
        return bgmGain;
      },
      get sfxGain() {
        return sfxGain;
      },
      unlock,
      async load(tracks) {
        if (disposed) return { loaded: [], failed: Object.keys(tracks) };
        const loaded = [];
        const failed = [];
        await Promise.all(
          Object.entries(tracks).map(([key, url]) => {
            registeredKeys.add(key);
            const task = (async () => {
              const bytes = await fetchBytes(url);
              if (!bytes || disposed) {
                failed.push(key);
                return;
              }
              if (ctx) {
                try {
                  const buf = await ctx.decodeAudioData(bytes.slice(0));
                  if (disposed) {
                    failed.push(key);
                    return;
                  }
                  decoded.set(key, buf);
                  loaded.push(key);
                  return;
                } catch {
                  failed.push(key);
                  return;
                }
              }
              rawBytes.set(key, bytes);
              loaded.push(key);
            })();
            const tracked = task.finally(() => {
              if (pendingLoads.get(key) === tracked) {
                pendingLoads.delete(key);
              }
            });
            pendingLoads.set(key, tracked);
            return tracked;
          })
        );
        return { loaded, failed };
      },
      playBgm,
      stopBgm,
      playSfx(keyOrUrl, opts = {}) {
        if (disposed || muted) return;
        const audioCtx = ensureContext();
        if (!audioCtx || audioCtx.state === "suspended" || !sfxGain) return;
        const minGap = opts.minGapMs ?? defaultSfxMinGapMs;
        const t = now();
        const prev = lastSfxAt.get(keyOrUrl);
        if (minGap > 0 && prev !== void 0 && t - prev < minGap) return;
        lastSfxAt.set(keyOrUrl, t);
        void resolveBuffer(keyOrUrl).then((buffer) => {
          if (disposed || muted || !buffer || !ctx || !sfxGain) return;
          const source = ctx.createBufferSource();
          const gain = ctx.createGain();
          source.buffer = buffer;
          const baseRate = opts.rate ?? 1;
          const jitter = opts.jitter ?? 0;
          if (source.playbackRate) {
            source.playbackRate.value = jitter > 0 ? Math.max(0.25, baseRate + (Math.random() * 2 - 1) * jitter) : baseRate;
          }
          gain.gain.value = clamp01(opts.volume ?? 1);
          source.connect(gain);
          gain.connect(sfxGain);
          source.start();
        });
      },
      setMuted(next) {
        muteExplicitlySet = true;
        muted = Boolean(next);
        syncGains();
        if (muteStorageKey) writeSavedMute(muteStorageKey, muted);
      },
      toggleMute() {
        muteExplicitlySet = true;
        muted = !muted;
        syncGains();
        if (muteStorageKey) writeSavedMute(muteStorageKey, muted);
        return muted;
      },
      isMuted: () => muted,
      setBgmVolume(volume) {
        bgmVolume = clamp01(volume);
        syncGains();
      },
      setSfxVolume(volume) {
        sfxVolume = clamp01(volume);
        syncGains();
      },
      dispose() {
        disposed = true;
        stopBgm();
        abort.abort();
        const toClose = ctx;
        ctx = null;
        masterGain = null;
        bgmGain = null;
        sfxGain = null;
        void toClose?.close?.().catch(() => {
        });
      }
    };
  }

  // src/audio.ts
  var TRACKS = {
    bgm: "assets/audio/bgm_neural.mp3",
    place: "assets/audio/sfx_place.wav",
    rotate: "assets/audio/sfx_rotate.wav",
    erase: "assets/audio/sfx_erase.wav",
    pulse: "assets/audio/sfx_pulse.wav",
    reflex: "assets/audio/sfx_reflex.wav",
    cortex: "assets/audio/sfx_cortex.wav",
    bottleneck: "assets/audio/sfx_bottleneck.wav",
    damage: "assets/audio/sfx_damage.wav",
    victory: "assets/audio/sfx_victory.wav",
    ui: "assets/audio/sfx_ui.wav"
  };
  var GameAudio = class {
    manager = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: "reflex_arc_router_muted",
      defaultSfxMinGapMs: 45
    });
    loaded = false;
    bgmStarted = false;
    async init() {
      if (this.loaded) return;
      this.loaded = true;
      try {
        await this.manager.load(TRACKS);
      } catch {
      }
    }
    unlockAndStartBgm() {
      try {
        this.manager.unlock();
        if (!this.bgmStarted) {
          this.bgmStarted = true;
          this.manager.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
        }
      } catch {
      }
    }
    play(key, opts) {
      try {
        this.manager.playSfx(key, opts);
      } catch {
      }
    }
    toggleMute() {
      try {
        return this.manager.toggleMute();
      } catch {
        return false;
      }
    }
    isMuted() {
      try {
        return this.manager.isMuted();
      } catch {
        return false;
      }
    }
  };
  var gameAudio = new GameAudio();

  // src/scenes/CircuitScene.ts
  var CircuitScene = class extends import_phaser.default.Scene {
    sim;
    currentLevelIndex = 0;
    activeTool = "myelin";
    isTitleMode = true;
    isPaused = false;
    callbacks;
    // Layout metrics
    boardX = 0;
    boardY = 0;
    cellSize = 72;
    // Visual layers
    bgImage;
    boardGraphics;
    wireGraphics;
    pulseGraphics;
    ringGraphics;
    hoverGraphics;
    nodeSprites = /* @__PURE__ */ new Map();
    nodeLabels = /* @__PURE__ */ new Map();
    rings = [];
    callouts = [];
    // Input state
    hoverCell = null;
    isDragging = false;
    lastDragCell = null;
    draggedAcrossMultiple = false;
    pendingRotateCell = null;
    // Ambient animation timer
    animTime = 0;
    victoryRingTimer = 0;
    constructor() {
      super({ key: "CircuitScene" });
    }
    setCallbacks(cb) {
      this.callbacks = cb;
    }
    preload() {
      if (!this.textures.exists("bg_neural")) {
        this.load.image("bg_neural", "assets/backgrounds/neural_board_bg.png");
        this.load.image("node_hazard", "assets/sprites/node_hazard.png");
        this.load.image("node_telemetry", "assets/sprites/node_telemetry.png");
        this.load.image("node_motor", "assets/sprites/node_motor.png");
        this.load.image("node_cortex", "assets/sprites/node_cortex.png");
        this.load.image("node_interference", "assets/sprites/node_interference.png");
      }
    }
    create() {
      this.nodeSprites.clear();
      this.nodeLabels.clear();
      this.rings = [];
      this.callouts = [];
      this.isDragging = false;
      this.lastDragCell = null;
      this.hoverCell = null;
      this.bgImage = this.add.image(0, 0, "bg_neural").setOrigin(0.5, 0.5).setDepth(0);
      this.boardGraphics = this.add.graphics().setDepth(1);
      this.wireGraphics = this.add.graphics().setDepth(2);
      this.hoverGraphics = this.add.graphics().setDepth(4);
      this.pulseGraphics = this.add.graphics().setDepth(6);
      this.ringGraphics = this.add.graphics().setDepth(7);
      if (!this.sim) {
        this.sim = new CircuitSimulation(LEVELS[this.currentLevelIndex]);
      }
      this.rebuildNodeVisuals();
      this.handleResize(this.scale.width, this.scale.height);
      this.input.mouse?.disableContextMenu();
      this.input.on("pointerdown", this.onPointerDown, this);
      this.input.on("pointermove", this.onPointerMove, this);
      this.input.on("pointerup", this.onPointerUp, this);
      const onResize = (gameSize) => {
        this.handleResize(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", onResize, this);
      this.events.once("shutdown", () => {
        this.scale.off("resize", onResize, this);
        this.input.off("pointerdown", this.onPointerDown, this);
        this.input.off("pointermove", this.onPointerMove, this);
        this.input.off("pointerup", this.onPointerUp, this);
      });
      this.callbacks?.onHudUpdate();
    }
    loadLevel(index) {
      const safeIdx = Math.max(0, Math.min(LEVELS.length - 1, index));
      this.currentLevelIndex = safeIdx;
      const level = LEVELS[safeIdx];
      if (!this.sim) {
        this.sim = new CircuitSimulation(level);
      } else {
        this.sim.loadLevel(level);
      }
      this.rings = [];
      this.clearCallouts();
      this.victoryRingTimer = 0;
      this.rebuildNodeVisuals();
      this.handleResize(this.scale.width, this.scale.height);
      this.callbacks?.onHudUpdate();
    }
    setTool(tool) {
      this.activeTool = tool;
      this.callbacks?.onHudUpdate();
    }
    startSimulation() {
      if (!this.sim) return;
      this.clearCallouts();
      this.rings = [];
      this.victoryRingTimer = 0;
      this.sim.startSimulation();
      gameAudio.play("pulse", { rate: 1.1 });
      this.callbacks?.onHudUpdate();
    }
    stopSimulation() {
      if (!this.sim) return;
      this.sim.stopSimulation();
      this.clearCallouts();
      this.victoryRingTimer = 0;
      this.callbacks?.onHudUpdate();
    }
    resetBoard() {
      if (!this.sim) return;
      this.sim.clearAllConduits();
      this.clearCallouts();
      this.rings = [];
      this.victoryRingTimer = 0;
      gameAudio.play("erase");
      this.callbacks?.onHudUpdate();
    }
    /** Step simulation deterministically (also used by window.game.sim) */
    stepSimulation(dt) {
      if (!this.sim || this.isPaused) return;
      this.animTime += dt;
      if (this.sim.running) {
        const events = this.sim.step(dt);
        if (events.length > 0) {
          this.handleSimEvents(events);
          this.callbacks?.onHudUpdate();
        }
      } else if (this.sim.victory) {
        this.victoryRingTimer -= dt;
        if (this.victoryRingTimer <= 0) {
          this.victoryRingTimer = 0.65;
          this.spawnCompletionWave();
        }
      }
      for (const ring of this.rings) {
        ring.radius += ring.speed * dt;
        ring.alpha = Math.max(0, 1 - ring.radius / ring.maxRadius);
      }
      this.rings = this.rings.filter((r) => r.alpha > 0.02);
      for (const c of this.callouts) {
        c.life += dt;
        c.textObj.y += c.vy * dt;
        const t = c.life / c.maxLife;
        c.textObj.setAlpha(t < 0.7 ? 1 : Math.max(0, 1 - (t - 0.7) / 0.3));
      }
      const alive = [];
      for (const c of this.callouts) {
        if (c.life >= c.maxLife) {
          c.textObj.destroy();
        } else {
          alive.push(c);
        }
      }
      this.callouts = alive;
    }
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.05);
      this.stepSimulation(dt);
      this.renderFrame();
    }
    handleSimEvents(events) {
      for (const ev of events) {
        const pos = this.cellCenter(ev.col, ev.row);
        switch (ev.type) {
          case "emit":
            gameAudio.play("pulse", { volume: 0.45, jitter: 0.06 });
            this.spawnRing(pos.x, pos.y, this.cellSize * 0.85, 61695, 2.5, 160);
            break;
          case "reflex_snap":
            gameAudio.play("reflex", { volume: 0.85 });
            this.spawnRing(pos.x, pos.y, this.cellSize * 1.9, 16734815, 4, 240);
            this.spawnRing(pos.x, pos.y, this.cellSize * 1.2, 16765286, 2.5, 180);
            this.spawnCallout(pos.x, pos.y - this.cellSize * 0.35, ev.text ?? "SNAP!", "#ff8b8e");
            break;
          case "reflex_late":
            gameAudio.play("damage", { volume: 0.8 });
            this.spawnRing(pos.x, pos.y, this.cellSize * 1.5, 16726832, 3.5, 190);
            this.spawnCallout(pos.x, pos.y - this.cellSize * 0.35, ev.text ?? "LATE!", "#ff5a5f");
            break;
          case "tissue_burn":
            gameAudio.play("damage", { volume: 0.85 });
            this.cameras.main.shake(140, 4e-3);
            this.spawnRing(pos.x, pos.y, this.cellSize * 1.6, 16726832, 4, 210);
            this.spawnCallout(pos.x, pos.y - this.cellSize * 0.4, ev.text ?? "TISSUE BURN!", "#ff5a5f");
            break;
          case "cortex_lock":
            gameAudio.play("cortex", { volume: 0.85 });
            this.spawnRing(pos.x, pos.y, this.cellSize * 2.4, 61695, 4, 260);
            this.spawnCallout(pos.x, pos.y - this.cellSize * 0.4, ev.text ?? "CORTEX SYNC!", "#00f0ff");
            break;
          case "cortex_delayed":
            gameAudio.play("bottleneck", { volume: 0.75 });
            this.spawnRing(pos.x, pos.y, this.cellSize * 1.4, 16758861, 3, 180);
            this.spawnCallout(pos.x, pos.y - this.cellSize * 0.35, ev.text ?? "DELAYED!", "#ffb84d");
            break;
          case "interference_cleared":
            this.spawnRing(pos.x, pos.y, this.cellSize * 2, 4125624, 3.5, 220);
            this.spawnCallout(pos.x, pos.y - this.cellSize * 0.3, "NOISE CLEARED!", "#3ef3b8");
            break;
          case "bottleneck":
            gameAudio.play("bottleneck", { volume: 0.75 });
            this.spawnRing(pos.x, pos.y, this.cellSize * 1.25, 16758861, 3, 170);
            this.spawnCallout(pos.x, pos.y - this.cellSize * 0.3, ev.text ?? "BOTTLENECK!", "#ffb84d");
            break;
          case "complete":
            gameAudio.play("victory", { volume: 0.9 });
            this.spawnCompletionWave();
            this.callbacks?.onSimComplete(true, "");
            break;
          case "fail":
            gameAudio.play("damage", { volume: 0.75 });
            this.callbacks?.onSimComplete(false, ev.reason ?? "Circuit failed verification.");
            break;
        }
      }
    }
    spawnCompletionWave() {
      const cx = this.boardX + this.sim.level.cols * this.cellSize / 2;
      const cy = this.boardY + this.sim.level.rows * this.cellSize / 2;
      this.spawnRing(cx, cy, Math.max(this.scale.width, this.scale.height) * 0.55, 61695, 4.5, 340);
      this.spawnRing(cx, cy, Math.max(this.scale.width, this.scale.height) * 0.42, 16734815, 3.2, 260);
      for (const node of this.sim.level.nodes) {
        if (node.kind === "interference") continue;
        const p = this.cellCenter(node.col, node.row);
        const col = node.kind === "hazard" || node.kind === "motor" ? 16734815 : 61695;
        this.spawnRing(p.x, p.y, this.cellSize * 1.8, col, 3, 190);
      }
    }
    spawnRing(x, y, maxRadius, color, lineWidth, speed) {
      this.rings.push({ x, y, radius: this.cellSize * 0.18, maxRadius, color, alpha: 1, lineWidth, speed });
    }
    spawnCallout(x, y, text, color) {
      const obj = this.add.text(x, y, text, {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: `${Math.max(12, Math.round(this.cellSize * 0.21))}px`,
        fontStyle: "bold",
        color,
        stroke: "#060c18",
        strokeThickness: 4
      }).setOrigin(0.5, 0.5).setDepth(9);
      this.callouts.push({ textObj: obj, vy: -32, life: 0, maxLife: 1.15 });
    }
    clearCallouts() {
      for (const c of this.callouts) c.textObj.destroy();
      this.callouts = [];
    }
    rebuildNodeVisuals() {
      for (const spr of this.nodeSprites.values()) spr.destroy();
      for (const lbl of this.nodeLabels.values()) lbl.destroy();
      this.nodeSprites.clear();
      this.nodeLabels.clear();
      if (!this.sim) return;
      for (const node of this.sim.level.nodes) {
        const texKey = node.kind === "hazard" ? "node_hazard" : node.kind === "telemetry" ? "node_telemetry" : node.kind === "motor" ? "node_motor" : node.kind === "cortex" ? "node_cortex" : "node_interference";
        const spr = this.add.image(0, 0, texKey).setOrigin(0.5, 0.5).setDepth(3);
        this.nodeSprites.set(node.id, spr);
        const labelColor = node.kind === "hazard" || node.kind === "motor" ? "#ff9b9e" : node.kind === "interference" ? "#d98bff" : "#8cf8ff";
        const lbl = this.add.text(0, 0, node.label, {
          fontFamily: '"Chakra Petch", sans-serif',
          fontSize: "11px",
          fontStyle: "bold",
          color: labelColor,
          backgroundColor: "rgba(6, 12, 24, 0.82)",
          padding: { x: 4, y: 1 }
        }).setOrigin(0.5, 0.5).setDepth(5);
        this.nodeLabels.set(node.id, lbl);
      }
    }
    handleResize(width, height) {
      if (!this.bgImage || !this.sim) return;
      const bgScale = Math.max(width / this.bgImage.width, height / this.bgImage.height);
      this.bgImage.setPosition(width / 2, height / 2).setScale(bgScale);
      const topSafe = height < 460 ? 58 : 94;
      const bottomSafe = height < 460 ? 64 : 84;
      const sideSafe = width < 700 ? 18 : 36;
      const availW = Math.max(200, width - sideSafe * 2);
      const availH = Math.max(160, height - topSafe - bottomSafe);
      const cols = this.sim.level.cols;
      const rows = this.sim.level.rows;
      this.cellSize = Math.floor(Math.min(availW / cols, availH / rows, 92));
      this.cellSize = Math.max(38, this.cellSize);
      const boardW = cols * this.cellSize;
      const boardH = rows * this.cellSize;
      this.boardX = Math.floor((width - boardW) / 2);
      this.boardY = Math.floor(topSafe + (availH - boardH) / 2);
      const spriteSize = this.cellSize * 0.88;
      const fontSize = Math.max(9, Math.min(12, Math.round(this.cellSize * 0.145)));
      for (const node of this.sim.level.nodes) {
        const pos = this.cellCenter(node.col, node.row);
        const spr = this.nodeSprites.get(node.id);
        if (spr) {
          spr.setPosition(pos.x, pos.y);
          spr.setScale(spriteSize / 256);
        }
        const lbl = this.nodeLabels.get(node.id);
        if (lbl) {
          lbl.setFontSize(fontSize);
          lbl.setPosition(pos.x, pos.y + this.cellSize * 0.43);
        }
      }
    }
    cellCenter(col, row) {
      return {
        x: this.boardX + (col + 0.5) * this.cellSize,
        y: this.boardY + (row + 0.5) * this.cellSize
      };
    }
    pointerToCell(x, y) {
      if (!this.sim) return null;
      const col = Math.floor((x - this.boardX) / this.cellSize);
      const row = Math.floor((y - this.boardY) / this.cellSize);
      if (!this.sim.inBounds(col, row)) return null;
      return { col, row };
    }
    onPointerDown(pointer) {
      if (this.isTitleMode || !this.sim || this.sim.running) return;
      gameAudio.unlockAndStartBgm();
      const hit = this.pointerToCell(pointer.x, pointer.y);
      if (!hit) return;
      if (pointer.rightButtonDown() || this.activeTool === "erase") {
        if (this.sim.eraseConduit(hit.col, hit.row)) {
          gameAudio.play("erase");
          this.callbacks?.onHudUpdate();
        }
        this.isDragging = true;
        this.lastDragCell = hit;
        return;
      }
      if (this.activeTool === "rotate") {
        if (this.sim.rotateConduit(hit.col, hit.row)) {
          gameAudio.play("rotate");
          this.callbacks?.onHudUpdate();
        }
        return;
      }
      this.isDragging = true;
      this.draggedAcrossMultiple = false;
      this.lastDragCell = hit;
      const cell = this.sim.getCell(hit.col, hit.row);
      if (cell && !cell.fixedNode) {
        if (!cell.conduit) {
          if (this.sim.placeConduit(hit.col, hit.row, this.activeTool)) {
            gameAudio.play("place");
            const pos = this.cellCenter(hit.col, hit.row);
            this.spawnRing(
              pos.x,
              pos.y,
              this.cellSize * 0.65,
              this.activeTool === "myelin" ? 16734815 : 61695,
              2,
              180
            );
            this.callbacks?.onHudUpdate();
          } else {
            gameAudio.play("bottleneck", { volume: 0.45, rate: 1.3 });
            const pos = this.cellCenter(hit.col, hit.row);
            this.spawnCallout(pos.x, pos.y - 14, "NO SEGMENTS!", "#ffb84d");
          }
        } else if (cell.conduit.kind !== this.activeTool) {
          if (this.sim.placeConduit(hit.col, hit.row, this.activeTool)) {
            gameAudio.play("place", { rate: 1.1 });
            this.callbacks?.onHudUpdate();
          }
        } else {
          this.pendingRotateCell = hit;
        }
      }
    }
    onPointerMove(pointer) {
      if (this.isTitleMode || !this.sim) return;
      const hit = this.pointerToCell(pointer.x, pointer.y);
      this.hoverCell = hit;
      if (!this.isDragging || !hit || !this.lastDragCell || this.sim.running) return;
      if (hit.col === this.lastDragCell.col && hit.row === this.lastDragCell.row) return;
      this.draggedAcrossMultiple = true;
      this.pendingRotateCell = null;
      if (pointer.rightButtonDown() || this.activeTool === "erase") {
        if (this.sim.eraseConduit(hit.col, hit.row)) {
          gameAudio.play("erase");
          this.callbacks?.onHudUpdate();
        }
        this.lastDragCell = hit;
        return;
      }
      if (this.activeTool === "myelin" || this.activeTool === "axon" || this.activeTool === "junction") {
        if (this.sim.dragConnect(this.lastDragCell.col, this.lastDragCell.row, hit.col, hit.row, this.activeTool)) {
          gameAudio.play("place", { rate: 1.05 });
          this.callbacks?.onHudUpdate();
        }
        this.lastDragCell = hit;
      }
    }
    onPointerUp() {
      if (this.pendingRotateCell && !this.draggedAcrossMultiple && !this.sim.running) {
        this.rotateAt(this.pendingRotateCell.col, this.pendingRotateCell.row);
      }
      this.pendingRotateCell = null;
      this.isDragging = false;
      this.lastDragCell = null;
      this.draggedAcrossMultiple = false;
    }
    // Handle single-click rotation cleanly by tracking whether pointerdown placed a brand-new tile
    renderFrame() {
      if (!this.sim) return;
      this.drawBoard();
      this.drawConduits();
      this.drawHover();
      this.drawPulses();
      this.drawRings();
      this.animateNodes();
    }
    drawBoard() {
      const g = this.boardGraphics;
      g.clear();
      const cols = this.sim.level.cols;
      const rows = this.sim.level.rows;
      const cs = this.cellSize;
      const bw = cols * cs;
      const bh = rows * cs;
      g.fillStyle(462622, 0.86);
      g.fillRoundedRect(this.boardX - 10, this.boardY - 10, bw + 20, bh + 20, 14);
      g.lineStyle(2, this.sim.victory ? 61695 : 1459299, this.sim.victory ? 0.9 : 0.75);
      g.strokeRoundedRect(this.boardX - 10, this.boardY - 10, bw + 20, bh + 20, 14);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = this.boardX + c * cs;
          const y = this.boardY + r * cs;
          const cell = this.sim.grid[r][c];
          const interfered = this.sim.isCellInterfered(c, r);
          g.fillStyle(interfered ? 2495027 : 726569, interfered ? 0.65 : 0.72);
          g.fillRoundedRect(x + 3, y + 3, cs - 6, cs - 6, 8);
          if (interfered) {
            const pulseA = 0.25 + 0.2 * Math.sin(this.animTime * 6 + c + r);
            g.lineStyle(1.5, 13134847, pulseA);
            g.strokeRoundedRect(x + 4, y + 4, cs - 8, cs - 8, 7);
          } else {
            g.lineStyle(1, 1520205, 0.55);
            g.strokeRoundedRect(x + 3, y + 3, cs - 6, cs - 6, 8);
          }
          if (cell.bottleneckFlash > 0) {
            g.fillStyle(16758861, cell.bottleneckFlash * 0.35);
            g.fillRoundedRect(x + 3, y + 3, cs - 6, cs - 6, 8);
            g.lineStyle(2.5, 16758861, cell.bottleneckFlash);
            g.strokeRoundedRect(x + 3, y + 3, cs - 6, cs - 6, 8);
          }
          if (cell.fixedNode && cell.fixedNode.ports.length > 0) {
            const cx = x + cs / 2;
            const cy = y + cs / 2;
            const pColor = cell.fixedNode.kind === "hazard" || cell.fixedNode.kind === "motor" ? 16734815 : 61695;
            g.lineStyle(Math.max(4, cs * 0.1), pColor, 0.75);
            for (const dir of cell.fixedNode.ports) {
              const ex = cx + DIR_DELTA[dir].dx * (cs * 0.5);
              const ey = cy + DIR_DELTA[dir].dy * (cs * 0.5);
              g.beginPath();
              g.moveTo(cx + DIR_DELTA[dir].dx * (cs * 0.3), cy + DIR_DELTA[dir].dy * (cs * 0.3));
              g.lineTo(ex, ey);
              g.strokePath();
            }
          }
        }
      }
    }
    drawConduits() {
      const g = this.wireGraphics;
      g.clear();
      const cs = this.cellSize;
      for (let r = 0; r < this.sim.level.rows; r++) {
        for (let c = 0; c < this.sim.level.cols; c++) {
          const cell = this.sim.grid[r][c];
          if (!cell.conduit) continue;
          this.drawSingleConduit(g, cell, cs);
        }
      }
    }
    drawSingleConduit(g, cell, cs) {
      const conduit = cell.conduit;
      const cx = this.boardX + (cell.col + 0.5) * cs;
      const cy = this.boardY + (cell.row + 0.5) * cs;
      const half = cs * 0.5;
      const ports = getConduitPorts(conduit.shape, conduit.rot);
      const isMyelin = conduit.kind === "myelin";
      const isBridge = conduit.shape === "bridge";
      const glowColor = isMyelin ? 16734815 : conduit.kind === "junction" ? 4125624 : 61695;
      const coreColor = isMyelin ? 16765138 : conduit.kind === "junction" ? 12779498 : 10418431;
      const baseWidth = Math.max(4, cs * (isMyelin ? 0.16 : 0.1));
      if (isBridge) {
        g.lineStyle(baseWidth + 5, 61695, 0.25);
        g.lineBetween(cx - half, cy, cx + half, cy);
        g.lineStyle(baseWidth, 61695, 0.9);
        g.lineBetween(cx - half, cy, cx + half, cy);
        g.fillStyle(727086, 1);
        g.fillCircle(cx, cy, cs * 0.18);
        g.lineStyle(2, 4125624, 0.9);
        g.strokeCircle(cx, cy, cs * 0.18);
        g.lineStyle(baseWidth + 5, 16734815, 0.28);
        g.lineBetween(cx, cy - half, cx, cy + half);
        g.lineStyle(baseWidth, 16734815, 0.95);
        g.lineBetween(cx, cy - half, cx, cy + half);
        g.lineStyle(Math.max(2, baseWidth * 0.35), 16777215, 0.9);
        g.lineBetween(cx, cy - half, cx, cy + half);
        return;
      }
      g.lineStyle(baseWidth + 7, glowColor, 0.22);
      for (const d of ports) {
        g.lineBetween(cx, cy, cx + DIR_DELTA[d].dx * half, cy + DIR_DELTA[d].dy * half);
      }
      g.lineStyle(baseWidth, glowColor, 0.88);
      for (const d of ports) {
        g.lineBetween(cx, cy, cx + DIR_DELTA[d].dx * half, cy + DIR_DELTA[d].dy * half);
      }
      g.lineStyle(Math.max(2, baseWidth * 0.34), coreColor, 0.95);
      for (const d of ports) {
        g.lineBetween(cx, cy, cx + DIR_DELTA[d].dx * half, cy + DIR_DELTA[d].dy * half);
      }
      g.fillStyle(glowColor, 1);
      g.fillCircle(cx, cy, baseWidth * 0.52);
      g.fillStyle(16777215, 0.9);
      g.fillCircle(cx, cy, baseWidth * 0.24);
      if (isMyelin) {
        for (const d of ports) {
          const sx = cx + DIR_DELTA[d].dx * (half * 0.56);
          const sy = cy + DIR_DELTA[d].dy * (half * 0.56);
          const isVert = d === "N" || d === "S";
          const rw = isVert ? baseWidth * 1.45 : cs * 0.24;
          const rh = isVert ? cs * 0.24 : baseWidth * 1.45;
          g.fillStyle(16748174, 0.92);
          g.fillRoundedRect(sx - rw / 2, sy - rh / 2, rw, rh, 4);
          g.lineStyle(1.5, 16777215, 0.85);
          g.strokeRoundedRect(sx - rw / 2, sy - rh / 2, rw, rh, 4);
        }
      }
      if (!this.sim.running) {
        const shimmer = 0.5 + 0.5 * Math.sin(this.animTime * 3.2 - (cell.col + cell.row) * 0.65);
        g.fillStyle(16777215, shimmer * (this.sim.victory ? 0.85 : 0.28));
        g.fillCircle(cx, cy, baseWidth * 0.36);
      }
    }
    drawHover() {
      const g = this.hoverGraphics;
      g.clear();
      if (this.isTitleMode || !this.hoverCell || this.sim.running) return;
      const { col, row } = this.hoverCell;
      const cell = this.sim.getCell(col, row);
      if (!cell || cell.fixedNode) return;
      const cs = this.cellSize;
      const x = this.boardX + col * cs;
      const y = this.boardY + row * cs;
      const color = this.activeTool === "erase" ? 16734815 : this.activeTool === "myelin" ? 16743039 : this.activeTool === "junction" ? 4125624 : 61695;
      g.lineStyle(2, color, 0.85);
      g.strokeRoundedRect(x + 3, y + 3, cs - 6, cs - 6, 8);
    }
    drawPulses() {
      const g = this.pulseGraphics;
      g.clear();
      const cs = this.cellSize;
      for (const p of this.sim.pulses) {
        const pos = this.pulseWorldPos(p);
        const isHazard = p.kind === "hazard";
        const mainColor = p.queued ? 16758861 : isHazard ? 16734815 : 61695;
        const coreColor = 16777215;
        for (let i = 0; i < p.trail.length; i++) {
          const tr = p.trail[i];
          const tp = this.segmentWorldPos(tr.col, tr.row, tr.fromDir, tr.toDir, tr.progress);
          const frac = (i + 1) / (p.trail.length + 1);
          g.fillStyle(mainColor, frac * 0.55);
          g.fillCircle(tp.x, tp.y, Math.max(2.5, cs * 0.1 * frac));
        }
        g.fillStyle(mainColor, 0.32);
        g.fillCircle(pos.x, pos.y, cs * 0.24);
        g.fillStyle(mainColor, 0.95);
        g.fillCircle(pos.x, pos.y, cs * 0.13);
        g.fillStyle(coreColor, 1);
        g.fillCircle(pos.x, pos.y, cs * 0.065);
      }
      if (this.isTitleMode) {
        for (const node of this.sim.level.nodes) {
          if (node.kind === "interference") continue;
          const p = this.cellCenter(node.col, node.row);
          const wave = (this.animTime * 0.8 + node.col * 0.2) % 1;
          const col = node.kind === "hazard" || node.kind === "motor" ? 16734815 : 61695;
          g.lineStyle(2, col, (1 - wave) * 0.55);
          g.strokeCircle(p.x, p.y, cs * (0.35 + wave * 0.65));
        }
      }
    }
    pulseWorldPos(p) {
      return this.segmentWorldPos(p.col, p.row, p.fromDir, p.toDir, p.progress);
    }
    segmentWorldPos(col, row, fromDir, toDir, progress) {
      const center = this.cellCenter(col, row);
      const half = this.cellSize * 0.5;
      const t = Math.max(0, Math.min(1, progress));
      if (fromDir === null) {
        const u = Math.max(0, (t - 0.45) / 0.55);
        return {
          x: center.x + DIR_DELTA[toDir].dx * half * u,
          y: center.y + DIR_DELTA[toDir].dy * half * u
        };
      }
      if (t < 0.5) {
        const u = t * 2;
        const sx = center.x + DIR_DELTA[fromDir].dx * half;
        const sy = center.y + DIR_DELTA[fromDir].dy * half;
        return {
          x: sx + (center.x - sx) * u,
          y: sy + (center.y - sy) * u
        };
      } else {
        const u = (t - 0.5) * 2;
        const ex = center.x + DIR_DELTA[toDir].dx * half;
        const ey = center.y + DIR_DELTA[toDir].dy * half;
        return {
          x: center.x + (ex - center.x) * u,
          y: center.y + (ey - center.y) * u
        };
      }
    }
    drawRings() {
      const g = this.ringGraphics;
      g.clear();
      for (const r of this.rings) {
        g.lineStyle(r.lineWidth, r.color, r.alpha);
        g.strokeCircle(r.x, r.y, r.radius);
      }
    }
    animateNodes() {
      const baseScale = this.cellSize * 0.88 / 256;
      for (const node of this.sim.level.nodes) {
        const spr = this.nodeSprites.get(node.id);
        if (!spr) continue;
        const cell = this.sim.grid[node.row][node.col];
        if (node.kind === "interference") {
          if (cell.interferenceCleared) {
            spr.setAlpha(0.22);
            spr.setScale(baseScale * 0.85);
          } else {
            spr.setAlpha(0.95);
            spr.setRotation(Math.sin(this.animTime * 9 + node.col) * 0.08);
            spr.setScale(baseScale * (1 + 0.04 * Math.sin(this.animTime * 7)));
          }
        } else {
          const pulse = 1 + 0.03 * Math.sin(this.animTime * 3.5 + node.col * 0.9);
          spr.setScale(baseScale * pulse);
        }
      }
    }
    /** Rotate a tile directly (also callable from click-to-rotate) */
    rotateAt(col, row) {
      if (!this.sim || this.sim.running) return false;
      const ok = this.sim.rotateConduit(col, row);
      if (ok) {
        gameAudio.play("rotate");
        this.callbacks?.onHudUpdate();
      }
      return ok;
    }
    /** Programmatic helper for window.game */
    placeExplicit(col, row, kind, shape, rot) {
      if (!this.sim) return false;
      const ok = this.sim.placeConduit(col, row, kind, shape, rot);
      if (ok) this.callbacks?.onHudUpdate();
      return ok;
    }
  };

  // src/storage.ts
  var SAVE_KEY = "reflex_arc_router_v1";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    unlockedLevel: 0,
    completedLevels: [],
    bestScores: {},
    bestReflexMs: {}
  };
  var cachedSave = structuredClone(DEFAULT_SAVE);
  async function hydrateSave() {
    try {
      const raw = await loadState(SAVE_KEY, DEFAULT_SAVE);
      if (!raw || typeof raw !== "object") {
        cachedSave = structuredClone(DEFAULT_SAVE);
        return cachedSave;
      }
      cachedSave = {
        schemaVersion: 1,
        unlockedLevel: Number.isFinite(raw.unlockedLevel) ? Math.max(0, Math.min(3, Number(raw.unlockedLevel))) : 0,
        completedLevels: Array.isArray(raw.completedLevels) ? raw.completedLevels.filter((n) => Number.isFinite(n)) : [],
        bestScores: raw.bestScores && typeof raw.bestScores === "object" ? { ...raw.bestScores } : {},
        bestReflexMs: raw.bestReflexMs && typeof raw.bestReflexMs === "object" ? { ...raw.bestReflexMs } : {}
      };
    } catch {
      cachedSave = structuredClone(DEFAULT_SAVE);
    }
    return cachedSave;
  }
  function getSave() {
    return cachedSave;
  }
  async function recordLevelComplete(levelIdx, score, peakReflexMs) {
    if (!cachedSave.completedLevels.includes(levelIdx)) {
      cachedSave.completedLevels.push(levelIdx);
    }
    cachedSave.unlockedLevel = Math.max(cachedSave.unlockedLevel, Math.min(3, levelIdx + 1));
    const prevScore = cachedSave.bestScores[levelIdx] ?? 0;
    if (score > prevScore) {
      cachedSave.bestScores[levelIdx] = score;
    }
    const prevMs = cachedSave.bestReflexMs[levelIdx];
    if (peakReflexMs > 0 && (!Number.isFinite(prevMs) || peakReflexMs < prevMs)) {
      cachedSave.bestReflexMs[levelIdx] = Math.round(peakReflexMs);
    }
    try {
      await saveState(SAVE_KEY, cachedSave);
    } catch {
    }
  }
  function initAutoSave() {
    return registerAutoSave(() => cachedSave, { intervalMs: 15e3, key: SAVE_KEY });
  }

  // src/ui.ts
  var UIController = class {
    scene;
    hudTop = document.getElementById("hud-top");
    hudBottom = document.getElementById("hud-bottom");
    hintStrip = document.getElementById("hint-strip");
    titleOverlay = document.getElementById("title-overlay");
    resultOverlay = document.getElementById("result-overlay");
    elLevelTag = document.getElementById("hud-level-tag");
    elLevelName = document.getElementById("hud-level-name");
    elTissueVal = document.getElementById("hud-tissue-val");
    elTissueFill = document.getElementById("hud-tissue-fill");
    elLatencyVal = document.getElementById("hud-latency-val");
    elLatencyTarget = document.getElementById("hud-latency-target");
    elCortexVal = document.getElementById("hud-cortex-val");
    countMyelin = document.getElementById("count-myelin");
    countAxon = document.getElementById("count-axon");
    countJunction = document.getElementById("count-junction");
    btnRun = document.getElementById("btn-run");
    btnReset = document.getElementById("btn-reset");
    btnStart = document.getElementById("btn-start");
    btnMute = document.getElementById("btn-mute");
    btnLevels = document.getElementById("btn-levels");
    btnEditCircuit = document.getElementById("btn-edit-circuit");
    btnNextLevel = document.getElementById("btn-next-level");
    titleLevelPills = document.getElementById("title-level-pills");
    resEyebrow = document.getElementById("result-eyebrow");
    resTitle = document.getElementById("result-title");
    resDesc = document.getElementById("result-desc");
    resLatency = document.getElementById("res-latency");
    resTissue = document.getElementById("res-tissue");
    resBottlenecks = document.getElementById("res-bottlenecks");
    toolButtons;
    constructor(scene) {
      this.scene = scene;
      this.toolButtons = document.querySelectorAll(".tool-btn");
      this.bindEvents();
      this.renderLevelPills();
      this.updateMuteLabel();
    }
    bindEvents() {
      this.btnStart.addEventListener("click", () => {
        gameAudio.unlockAndStartBgm();
        gameAudio.play("ui");
        this.enterGame(this.scene.currentLevelIndex);
      });
      this.btnLevels.addEventListener("click", () => {
        gameAudio.play("ui");
        this.scene.stopSimulation();
        this.showTitle();
      });
      this.btnMute.addEventListener("click", () => {
        gameAudio.unlockAndStartBgm();
        gameAudio.toggleMute();
        this.updateMuteLabel();
      });
      this.btnReset.addEventListener("click", () => {
        gameAudio.unlockAndStartBgm();
        this.scene.resetBoard();
      });
      this.btnRun.addEventListener("click", () => {
        gameAudio.unlockAndStartBgm();
        if (this.scene.sim.running) {
          gameAudio.play("ui");
          this.scene.stopSimulation();
        } else {
          this.resultOverlay.classList.add("hidden");
          this.scene.startSimulation();
        }
      });
      this.btnEditCircuit.addEventListener("click", () => {
        gameAudio.play("ui");
        this.resultOverlay.classList.add("hidden");
        this.scene.stopSimulation();
      });
      this.btnNextLevel.addEventListener("click", () => {
        gameAudio.play("ui");
        this.resultOverlay.classList.add("hidden");
        const nextIdx = (this.scene.currentLevelIndex + 1) % LEVELS.length;
        this.scene.loadLevel(nextIdx);
      });
      this.toolButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
          gameAudio.unlockAndStartBgm();
          gameAudio.play("ui", { rate: 1.15 });
          const tool = btn.dataset.tool;
          this.scene.setTool(tool);
        });
      });
      window.addEventListener("keydown", (e) => {
        if (this.scene.isTitleMode) {
          if (e.code === "Space" || e.code === "Enter") {
            e.preventDefault();
            gameAudio.unlockAndStartBgm();
            this.enterGame(this.scene.currentLevelIndex);
          }
          return;
        }
        if (e.code === "Space") {
          e.preventDefault();
          if (!this.resultOverlay.classList.contains("hidden")) {
            this.resultOverlay.classList.add("hidden");
            this.scene.stopSimulation();
            return;
          }
          if (this.scene.sim.running) this.scene.stopSimulation();
          else this.scene.startSimulation();
        } else if (e.key === "1") {
          this.scene.setTool("myelin");
        } else if (e.key === "2") {
          this.scene.setTool("axon");
        } else if (e.key === "3") {
          this.scene.setTool("junction");
        } else if (e.key === "4" || e.key.toLowerCase() === "q") {
          this.scene.setTool("rotate");
        } else if (e.key === "5" || e.key.toLowerCase() === "x") {
          this.scene.setTool("erase");
        } else if (e.key.toLowerCase() === "r") {
          this.scene.resetBoard();
        }
      });
    }
    enterGame(levelIdx) {
      this.scene.isTitleMode = false;
      this.titleOverlay.classList.add("hidden");
      this.resultOverlay.classList.add("hidden");
      this.hudTop.classList.add("visible");
      this.hudBottom.classList.add("visible");
      this.hintStrip.classList.add("visible");
      this.scene.loadLevel(levelIdx);
      this.syncHud();
    }
    showTitle() {
      this.scene.isTitleMode = true;
      this.renderLevelPills();
      this.resultOverlay.classList.add("hidden");
      this.titleOverlay.classList.remove("hidden");
      this.hudTop.classList.remove("visible");
      this.hudBottom.classList.remove("visible");
      this.hintStrip.classList.remove("visible");
    }
    renderLevelPills() {
      const save = getSave();
      this.titleLevelPills.innerHTML = "";
      LEVELS.forEach((lvl, idx) => {
        const btn = document.createElement("button");
        btn.className = "lvl-pill";
        const done = save.completedLevels.includes(idx);
        if (done) btn.classList.add("completed");
        btn.textContent = `${done ? "\u2713 " : ""}0${idx + 1} \xB7 ${lvl.name}`;
        btn.addEventListener("click", () => {
          gameAudio.unlockAndStartBgm();
          gameAudio.play("ui");
          this.enterGame(idx);
        });
        this.titleLevelPills.appendChild(btn);
      });
    }
    updateMuteLabel() {
      const muted = gameAudio.isMuted();
      this.btnMute.textContent = muted ? "SFX OFF" : "SFX ON";
    }
    syncHud() {
      const sim = this.scene.sim;
      if (!sim) return;
      const lvl = sim.level;
      this.elLevelTag.textContent = lvl.code;
      this.elLevelName.textContent = lvl.name;
      this.hintStrip.textContent = lvl.hint;
      this.elTissueVal.textContent = `${sim.tissueIntegrity}%`;
      this.elTissueFill.style.width = `${sim.tissueIntegrity}%`;
      this.elTissueFill.style.background = sim.tissueIntegrity > 50 ? "linear-gradient(90deg, #ff5a5f, #ff8e6e)" : "linear-gradient(90deg, #ff2a2a, #ff5a5f)";
      if (sim.running || sim.finished) {
        const ms = sim.peakReflexMs;
        this.elLatencyVal.textContent = ms > 0 ? `${ms} ms` : "-- ms";
        this.elLatencyVal.className = `hud-value ${ms > lvl.maxReflexMs ? "coral" : "mint"}`;
      } else {
        const est = sim.estimateReflexLatencyMs();
        this.elLatencyVal.textContent = est !== null ? `~${est} ms` : "-- ms";
        this.elLatencyVal.className = `hud-value ${est !== null && est <= lvl.maxReflexMs ? "mint" : est !== null ? "amber" : ""}`;
      }
      this.elLatencyTarget.textContent = `Target \u2264 ${lvl.maxReflexMs}ms`;
      this.elCortexVal.textContent = `${sim.cortexDelivered} / ${sim.cortexExpected}`;
      this.elCortexVal.className = `hud-value ${sim.cortexDelivered >= sim.cortexExpected && sim.cortexExpected > 0 ? "mint" : ""}`;
      this.setBadge(this.countMyelin, sim.budgetLeft.myelin);
      this.setBadge(this.countAxon, sim.budgetLeft.axon);
      this.setBadge(this.countJunction, sim.budgetLeft.junction);
      this.toolButtons.forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.tool === this.scene.activeTool);
      });
      if (sim.running) {
        this.btnRun.textContent = "Stop Pulse";
        this.btnRun.classList.add("running");
      } else {
        this.btnRun.textContent = "Run Pulse";
        this.btnRun.classList.remove("running");
      }
    }
    setBadge(el, val) {
      el.textContent = String(val);
      el.classList.toggle("empty", val <= 0);
    }
    showResult(victory, failReason) {
      const sim = this.scene.sim;
      if (victory) {
        void recordLevelComplete(this.scene.currentLevelIndex, sim.score, sim.peakReflexMs);
        this.resEyebrow.textContent = "CIRCUIT VERIFIED \xB7 FINE-MOTOR OPTIMAL";
        this.resEyebrow.style.color = "#3ef3b8";
        this.resTitle.textContent = this.scene.currentLevelIndex === LEVELS.length - 1 ? "ALL CIRCUITS MASTERED" : "REFLEX ARC OPTIMAL";
        this.resDesc.textContent = `Spinal motor reflex snapped in ${sim.peakReflexMs}ms while nuanced telemetry locked cleanly into the sensory cortex.`;
        this.btnNextLevel.style.display = "inline-flex";
        this.btnNextLevel.textContent = this.scene.currentLevelIndex === LEVELS.length - 1 ? "Replay Circuit 01" : "Next Circuit";
      } else {
        this.resEyebrow.textContent = "DIAGNOSTIC ALERT";
        this.resEyebrow.style.color = "#ff5a5f";
        this.resTitle.textContent = sim.tissueIntegrity <= 0 ? "TISSUE DAMAGE" : "SIGNAL FAULT";
        this.resDesc.textContent = failReason;
        this.btnNextLevel.style.display = "none";
      }
      this.resLatency.textContent = sim.peakReflexMs > 0 ? `${sim.peakReflexMs} ms` : "-- ms";
      this.resTissue.textContent = `${sim.tissueIntegrity}%`;
      this.resBottlenecks.textContent = String(sim.bottleneckCount);
      this.resultOverlay.classList.remove("hidden");
    }
  };

  // src/main.ts
  async function bootstrap() {
    try {
      await document.fonts.ready;
    } catch {
    }
    await hydrateSave();
    void gameAudio.init();
    const stopAutoSave = initAutoSave();
    const circuitScene = new CircuitScene();
    let ui = null;
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      backgroundColor: "#080e1a",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        width: window.innerWidth,
        height: window.innerHeight
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [circuitScene]
    });
    game.events.once("ready", () => {
      const canvas = game.canvas;
      if (canvas) {
        canvas.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
        });
      }
    });
    ui = new UIController(circuitScene);
    circuitScene.setCallbacks({
      onHudUpdate: () => ui?.syncHud(),
      onSimComplete: (victory, failReason) => {
        ui?.syncHud();
        ui?.showResult(victory, failReason);
      }
    });
    window.game = {
      get state() {
        const sim = circuitScene.sim;
        const screen = circuitScene.isTitleMode ? "title" : sim?.finished && !sim?.victory ? "gameover" : "playing";
        return {
          screen,
          levelIndex: circuitScene.currentLevelIndex,
          levelName: sim?.level.name ?? "",
          score: sim?.score ?? 0,
          lives: sim ? Math.ceil(sim.tissueIntegrity / 25) : 4,
          tissueIntegrity: sim?.tissueIntegrity ?? 100,
          running: sim?.running ?? false,
          tool: circuitScene.activeTool,
          budgetLeft: sim ? { ...sim.budgetLeft } : { myelin: 0, axon: 0, junction: 0 },
          player: { x: 0, y: 0 }
        };
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          circuitScene.stepSimulation(dt);
        }
        ui?.syncHud();
      },
      pause() {
        circuitScene.isPaused = true;
      },
      resume() {
        circuitScene.isPaused = false;
      },
      loadLevel(index) {
        ui?.enterGame(index);
      },
      runSimulation() {
        circuitScene.startSimulation();
      },
      stopSimulation() {
        circuitScene.stopSimulation();
      },
      selectTool(tool) {
        circuitScene.setTool(tool);
      },
      placeConduit(col, row, kind, shape, rot) {
        return circuitScene.placeExplicit(col, row, kind, shape, rot);
      }
    };
    window.addEventListener("beforeunload", () => {
      stopAutoSave();
    });
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLW5tUDBoTy9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uL3NyYy9zY2VuZXMvQ2lyY3VpdFNjZW5lLnRzIiwgIi4uL3NyYy90eXBlcy50cyIsICIuLi9zcmMvc2ltdWxhdGlvbi50cyIsICIuLi9zcmMvbGV2ZWxzLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL3N0b3JhZ2UudHMiLCAiLi4vc3JjL3VpLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IENpcmN1aXRTY2VuZSB9IGZyb20gJy4vc2NlbmVzL0NpcmN1aXRTY2VuZSc7XG5pbXBvcnQgeyBVSUNvbnRyb2xsZXIgfSBmcm9tICcuL3VpJztcbmltcG9ydCB7IGdhbWVBdWRpbyB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgaHlkcmF0ZVNhdmUsIGluaXRBdXRvU2F2ZSB9IGZyb20gJy4vc3RvcmFnZSc7XG5pbXBvcnQgeyBDb25kdWl0S2luZCwgQ29uZHVpdFNoYXBlLCBUb29sTW9kZSB9IGZyb20gJy4vdHlwZXMnO1xuXG5hc3luYyBmdW5jdGlvbiBib290c3RyYXAoKTogUHJvbWlzZTx2b2lkPiB7XG4gIC8vIFdhaXQgZm9yIGxvY2FsIG9mZmxpbmUgZm9udHMgdG8gZmluaXNoIGxvYWRpbmcgYmVmb3JlIFBoYXNlciByZW5kZXJzIHRleHRcbiAgdHJ5IHtcbiAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gUHJvY2VlZCBldmVuIGlmIGZvbnRzIEFQSSBpcyB1bmF2YWlsYWJsZVxuICB9XG5cbiAgYXdhaXQgaHlkcmF0ZVNhdmUoKTtcbiAgdm9pZCBnYW1lQXVkaW8uaW5pdCgpO1xuICBjb25zdCBzdG9wQXV0b1NhdmUgPSBpbml0QXV0b1NhdmUoKTtcblxuICBjb25zdCBjaXJjdWl0U2NlbmUgPSBuZXcgQ2lyY3VpdFNjZW5lKCk7XG4gIGxldCB1aTogVUlDb250cm9sbGVyIHwgbnVsbCA9IG51bGw7XG5cbiAgY29uc3QgZ2FtZSA9IG5ldyBQaGFzZXIuR2FtZSh7XG4gICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgcGFyZW50OiAnZ2FtZS1jb250YWluZXInLFxuICAgIGJhY2tncm91bmRDb2xvcjogJyMwODBlMWEnLFxuICAgIHNjYWxlOiB7XG4gICAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoLFxuICAgICAgaGVpZ2h0OiB3aW5kb3cuaW5uZXJIZWlnaHQsXG4gICAgfSxcbiAgICByZW5kZXI6IHtcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICB9LFxuICAgIHNjZW5lOiBbY2lyY3VpdFNjZW5lXSxcbiAgfSk7XG5cbiAgLy8gSGFuZGxlIFdlYkdMIGNvbnRleHQgbG9zcyBncmFjZWZ1bGx5XG4gIGdhbWUuZXZlbnRzLm9uY2UoJ3JlYWR5JywgKCkgPT4ge1xuICAgIGNvbnN0IGNhbnZhcyA9IGdhbWUuY2FudmFzO1xuICAgIGlmIChjYW52YXMpIHtcbiAgICAgIGNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgfSk7XG4gICAgfVxuICB9KTtcblxuICB1aSA9IG5ldyBVSUNvbnRyb2xsZXIoY2lyY3VpdFNjZW5lKTtcbiAgY2lyY3VpdFNjZW5lLnNldENhbGxiYWNrcyh7XG4gICAgb25IdWRVcGRhdGU6ICgpID0+IHVpPy5zeW5jSHVkKCksXG4gICAgb25TaW1Db21wbGV0ZTogKHZpY3RvcnksIGZhaWxSZWFzb24pID0+IHtcbiAgICAgIHVpPy5zeW5jSHVkKCk7XG4gICAgICB1aT8uc2hvd1Jlc3VsdCh2aWN0b3J5LCBmYWlsUmVhc29uKTtcbiAgICB9LFxuICB9KTtcblxuICAvLyBFeHBvc2UgZGV0ZXJtaW5pc3RpYyB3aW5kb3cuZ2FtZSBoYW5kbGUgZm9yIHBmLXBsYXl0ZXN0ICYgcGYtaW5zcGVjdFxuICB3aW5kb3cuZ2FtZSA9IHtcbiAgICBnZXQgc3RhdGUoKSB7XG4gICAgICBjb25zdCBzaW0gPSBjaXJjdWl0U2NlbmUuc2ltO1xuICAgICAgY29uc3Qgc2NyZWVuOiAndGl0bGUnIHwgJ3BsYXlpbmcnIHwgJ2dhbWVvdmVyJyA9IGNpcmN1aXRTY2VuZS5pc1RpdGxlTW9kZVxuICAgICAgICA/ICd0aXRsZSdcbiAgICAgICAgOiBzaW0/LmZpbmlzaGVkICYmICFzaW0/LnZpY3RvcnlcbiAgICAgICAgICA/ICdnYW1lb3ZlcidcbiAgICAgICAgICA6ICdwbGF5aW5nJztcbiAgICAgIHJldHVybiB7XG4gICAgICAgIHNjcmVlbixcbiAgICAgICAgbGV2ZWxJbmRleDogY2lyY3VpdFNjZW5lLmN1cnJlbnRMZXZlbEluZGV4LFxuICAgICAgICBsZXZlbE5hbWU6IHNpbT8ubGV2ZWwubmFtZSA/PyAnJyxcbiAgICAgICAgc2NvcmU6IHNpbT8uc2NvcmUgPz8gMCxcbiAgICAgICAgbGl2ZXM6IHNpbSA/IE1hdGguY2VpbChzaW0udGlzc3VlSW50ZWdyaXR5IC8gMjUpIDogNCxcbiAgICAgICAgdGlzc3VlSW50ZWdyaXR5OiBzaW0/LnRpc3N1ZUludGVncml0eSA/PyAxMDAsXG4gICAgICAgIHJ1bm5pbmc6IHNpbT8ucnVubmluZyA/PyBmYWxzZSxcbiAgICAgICAgdG9vbDogY2lyY3VpdFNjZW5lLmFjdGl2ZVRvb2wsXG4gICAgICAgIGJ1ZGdldExlZnQ6IHNpbSA/IHsgLi4uc2ltLmJ1ZGdldExlZnQgfSA6IHsgbXllbGluOiAwLCBheG9uOiAwLCBqdW5jdGlvbjogMCB9LFxuICAgICAgICBwbGF5ZXI6IHsgeDogMCwgeTogMCB9LFxuICAgICAgfTtcbiAgICB9LFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChzZWNvbmRzICogNjApKTtcbiAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgIGNpcmN1aXRTY2VuZS5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgICB9XG4gICAgICB1aT8uc3luY0h1ZCgpO1xuICAgIH0sXG4gICAgcGF1c2UoKSB7XG4gICAgICBjaXJjdWl0U2NlbmUuaXNQYXVzZWQgPSB0cnVlO1xuICAgIH0sXG4gICAgcmVzdW1lKCkge1xuICAgICAgY2lyY3VpdFNjZW5lLmlzUGF1c2VkID0gZmFsc2U7XG4gICAgfSxcbiAgICBsb2FkTGV2ZWwoaW5kZXg6IG51bWJlcikge1xuICAgICAgdWk/LmVudGVyR2FtZShpbmRleCk7XG4gICAgfSxcbiAgICBydW5TaW11bGF0aW9uKCkge1xuICAgICAgY2lyY3VpdFNjZW5lLnN0YXJ0U2ltdWxhdGlvbigpO1xuICAgIH0sXG4gICAgc3RvcFNpbXVsYXRpb24oKSB7XG4gICAgICBjaXJjdWl0U2NlbmUuc3RvcFNpbXVsYXRpb24oKTtcbiAgICB9LFxuICAgIHNlbGVjdFRvb2wodG9vbDogVG9vbE1vZGUpIHtcbiAgICAgIGNpcmN1aXRTY2VuZS5zZXRUb29sKHRvb2wpO1xuICAgIH0sXG4gICAgcGxhY2VDb25kdWl0KGNvbDogbnVtYmVyLCByb3c6IG51bWJlciwga2luZDogQ29uZHVpdEtpbmQsIHNoYXBlOiBDb25kdWl0U2hhcGUsIHJvdDogbnVtYmVyKSB7XG4gICAgICByZXR1cm4gY2lyY3VpdFNjZW5lLnBsYWNlRXhwbGljaXQoY29sLCByb3csIGtpbmQsIHNoYXBlLCByb3QpO1xuICAgIH0sXG4gIH07XG5cbiAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2JlZm9yZXVubG9hZCcsICgpID0+IHtcbiAgICBzdG9wQXV0b1NhdmUoKTtcbiAgfSk7XG59XG5cbnZvaWQgYm9vdHN0cmFwKCk7XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHtcbiAgQUxMX0RJUlMsXG4gIENvbmR1aXRLaW5kLFxuICBDb25kdWl0U2hhcGUsXG4gIERJUl9ERUxUQSxcbiAgRGlyZWN0aW9uLFxuICBHcmlkQ2VsbCxcbiAgTGV2ZWxEZWYsXG4gIE9QUE9TSVRFX0RJUixcbiAgUHVsc2VQYWNrZXQsXG4gIFNpbUV2ZW50LFxuICBUb29sTW9kZSxcbn0gZnJvbSAnLi4vdHlwZXMnO1xuaW1wb3J0IHsgQ2lyY3VpdFNpbXVsYXRpb24sIGdldENlbGxQb3J0cywgZ2V0Q29uZHVpdFBvcnRzIH0gZnJvbSAnLi4vc2ltdWxhdGlvbic7XG5pbXBvcnQgeyBMRVZFTFMgfSBmcm9tICcuLi9sZXZlbHMnO1xuaW1wb3J0IHsgZ2FtZUF1ZGlvIH0gZnJvbSAnLi4vYXVkaW8nO1xuXG5pbnRlcmZhY2UgUmluZ0VmZmVjdCB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICByYWRpdXM6IG51bWJlcjtcbiAgbWF4UmFkaXVzOiBudW1iZXI7XG4gIGNvbG9yOiBudW1iZXI7XG4gIGFscGhhOiBudW1iZXI7XG4gIGxpbmVXaWR0aDogbnVtYmVyO1xuICBzcGVlZDogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgRmxvYXRpbmdDYWxsb3V0IHtcbiAgdGV4dE9iajogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHZ5OiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIENpcmN1aXRTY2VuZUNhbGxiYWNrcyB7XG4gIG9uSHVkVXBkYXRlOiAoKSA9PiB2b2lkO1xuICBvblNpbUNvbXBsZXRlOiAodmljdG9yeTogYm9vbGVhbiwgZmFpbFJlYXNvbjogc3RyaW5nKSA9PiB2b2lkO1xufVxuXG5leHBvcnQgY2xhc3MgQ2lyY3VpdFNjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHVibGljIHNpbSE6IENpcmN1aXRTaW11bGF0aW9uO1xuICBwdWJsaWMgY3VycmVudExldmVsSW5kZXggPSAwO1xuICBwdWJsaWMgYWN0aXZlVG9vbDogVG9vbE1vZGUgPSAnbXllbGluJztcbiAgcHVibGljIGlzVGl0bGVNb2RlID0gdHJ1ZTtcbiAgcHVibGljIGlzUGF1c2VkID0gZmFsc2U7XG5cbiAgcHJpdmF0ZSBjYWxsYmFja3M/OiBDaXJjdWl0U2NlbmVDYWxsYmFja3M7XG5cbiAgLy8gTGF5b3V0IG1ldHJpY3NcbiAgcHJpdmF0ZSBib2FyZFggPSAwO1xuICBwcml2YXRlIGJvYXJkWSA9IDA7XG4gIHByaXZhdGUgY2VsbFNpemUgPSA3MjtcblxuICAvLyBWaXN1YWwgbGF5ZXJzXG4gIHByaXZhdGUgYmdJbWFnZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBib2FyZEdyYXBoaWNzITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHdpcmVHcmFwaGljcyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBwdWxzZUdyYXBoaWNzITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHJpbmdHcmFwaGljcyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBob3ZlckdyYXBoaWNzITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuXG4gIHByaXZhdGUgbm9kZVNwcml0ZXM6IE1hcDxzdHJpbmcsIFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZT4gPSBuZXcgTWFwKCk7XG4gIHByaXZhdGUgbm9kZUxhYmVsczogTWFwPHN0cmluZywgUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ+ID0gbmV3IE1hcCgpO1xuICBwcml2YXRlIHJpbmdzOiBSaW5nRWZmZWN0W10gPSBbXTtcbiAgcHJpdmF0ZSBjYWxsb3V0czogRmxvYXRpbmdDYWxsb3V0W10gPSBbXTtcblxuICAvLyBJbnB1dCBzdGF0ZVxuICBwcml2YXRlIGhvdmVyQ2VsbDogeyBjb2w6IG51bWJlcjsgcm93OiBudW1iZXIgfSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGlzRHJhZ2dpbmcgPSBmYWxzZTtcbiAgcHJpdmF0ZSBsYXN0RHJhZ0NlbGw6IHsgY29sOiBudW1iZXI7IHJvdzogbnVtYmVyIH0gfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBkcmFnZ2VkQWNyb3NzTXVsdGlwbGUgPSBmYWxzZTtcbiAgcHJpdmF0ZSBwZW5kaW5nUm90YXRlQ2VsbDogeyBjb2w6IG51bWJlcjsgcm93OiBudW1iZXIgfSB8IG51bGwgPSBudWxsO1xuXG4gIC8vIEFtYmllbnQgYW5pbWF0aW9uIHRpbWVyXG4gIHByaXZhdGUgYW5pbVRpbWUgPSAwO1xuICBwcml2YXRlIHZpY3RvcnlSaW5nVGltZXIgPSAwO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKHsga2V5OiAnQ2lyY3VpdFNjZW5lJyB9KTtcbiAgfVxuXG4gIHNldENhbGxiYWNrcyhjYjogQ2lyY3VpdFNjZW5lQ2FsbGJhY2tzKTogdm9pZCB7XG4gICAgdGhpcy5jYWxsYmFja3MgPSBjYjtcbiAgfVxuXG4gIHByZWxvYWQoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnRleHR1cmVzLmV4aXN0cygnYmdfbmV1cmFsJykpIHtcbiAgICAgIHRoaXMubG9hZC5pbWFnZSgnYmdfbmV1cmFsJywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9uZXVyYWxfYm9hcmRfYmcucG5nJyk7XG4gICAgICB0aGlzLmxvYWQuaW1hZ2UoJ25vZGVfaGF6YXJkJywgJ2Fzc2V0cy9zcHJpdGVzL25vZGVfaGF6YXJkLnBuZycpO1xuICAgICAgdGhpcy5sb2FkLmltYWdlKCdub2RlX3RlbGVtZXRyeScsICdhc3NldHMvc3ByaXRlcy9ub2RlX3RlbGVtZXRyeS5wbmcnKTtcbiAgICAgIHRoaXMubG9hZC5pbWFnZSgnbm9kZV9tb3RvcicsICdhc3NldHMvc3ByaXRlcy9ub2RlX21vdG9yLnBuZycpO1xuICAgICAgdGhpcy5sb2FkLmltYWdlKCdub2RlX2NvcnRleCcsICdhc3NldHMvc3ByaXRlcy9ub2RlX2NvcnRleC5wbmcnKTtcbiAgICAgIHRoaXMubG9hZC5pbWFnZSgnbm9kZV9pbnRlcmZlcmVuY2UnLCAnYXNzZXRzL3Nwcml0ZXMvbm9kZV9pbnRlcmZlcmVuY2UucG5nJyk7XG4gICAgfVxuICB9XG5cbiAgY3JlYXRlKCk6IHZvaWQge1xuICAgIC8vIFJlc2V0IHBlci1ydW4gY29sbGVjdGlvbnMgc2FmZWx5XG4gICAgdGhpcy5ub2RlU3ByaXRlcy5jbGVhcigpO1xuICAgIHRoaXMubm9kZUxhYmVscy5jbGVhcigpO1xuICAgIHRoaXMucmluZ3MgPSBbXTtcbiAgICB0aGlzLmNhbGxvdXRzID0gW107XG4gICAgdGhpcy5pc0RyYWdnaW5nID0gZmFsc2U7XG4gICAgdGhpcy5sYXN0RHJhZ0NlbGwgPSBudWxsO1xuICAgIHRoaXMuaG92ZXJDZWxsID0gbnVsbDtcblxuICAgIHRoaXMuYmdJbWFnZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdiZ19uZXVyYWwnKS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDApO1xuICAgIHRoaXMuYm9hcmRHcmFwaGljcyA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMSk7XG4gICAgdGhpcy53aXJlR3JhcGhpY3MgPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDIpO1xuICAgIHRoaXMuaG92ZXJHcmFwaGljcyA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNCk7XG4gICAgdGhpcy5wdWxzZUdyYXBoaWNzID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg2KTtcbiAgICB0aGlzLnJpbmdHcmFwaGljcyA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNyk7XG5cbiAgICBpZiAoIXRoaXMuc2ltKSB7XG4gICAgICB0aGlzLnNpbSA9IG5ldyBDaXJjdWl0U2ltdWxhdGlvbihMRVZFTFNbdGhpcy5jdXJyZW50TGV2ZWxJbmRleF0pO1xuICAgIH1cbiAgICB0aGlzLnJlYnVpbGROb2RlVmlzdWFscygpO1xuICAgIHRoaXMuaGFuZGxlUmVzaXplKHRoaXMuc2NhbGUud2lkdGgsIHRoaXMuc2NhbGUuaGVpZ2h0KTtcblxuICAgIC8vIFByZXZlbnQgYnJvd3NlciBjb250ZXh0IG1lbnUgb24gcmlnaHQtY2xpY2sgZXJhc2VcbiAgICB0aGlzLmlucHV0Lm1vdXNlPy5kaXNhYmxlQ29udGV4dE1lbnUoKTtcblxuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJkb3duJywgdGhpcy5vblBvaW50ZXJEb3duLCB0aGlzKTtcbiAgICB0aGlzLmlucHV0Lm9uKCdwb2ludGVybW92ZScsIHRoaXMub25Qb2ludGVyTW92ZSwgdGhpcyk7XG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcnVwJywgdGhpcy5vblBvaW50ZXJVcCwgdGhpcyk7XG5cbiAgICBjb25zdCBvblJlc2l6ZSA9IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4ge1xuICAgICAgdGhpcy5oYW5kbGVSZXNpemUoZ2FtZVNpemUud2lkdGgsIGdhbWVTaXplLmhlaWdodCk7XG4gICAgfTtcbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCBvblJlc2l6ZSwgdGhpcyk7XG5cbiAgICB0aGlzLmV2ZW50cy5vbmNlKCdzaHV0ZG93bicsICgpID0+IHtcbiAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCBvblJlc2l6ZSwgdGhpcyk7XG4gICAgICB0aGlzLmlucHV0Lm9mZigncG9pbnRlcmRvd24nLCB0aGlzLm9uUG9pbnRlckRvd24sIHRoaXMpO1xuICAgICAgdGhpcy5pbnB1dC5vZmYoJ3BvaW50ZXJtb3ZlJywgdGhpcy5vblBvaW50ZXJNb3ZlLCB0aGlzKTtcbiAgICAgIHRoaXMuaW5wdXQub2ZmKCdwb2ludGVydXAnLCB0aGlzLm9uUG9pbnRlclVwLCB0aGlzKTtcbiAgICB9KTtcblxuICAgIHRoaXMuY2FsbGJhY2tzPy5vbkh1ZFVwZGF0ZSgpO1xuICB9XG5cbiAgbG9hZExldmVsKGluZGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBzYWZlSWR4ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oTEVWRUxTLmxlbmd0aCAtIDEsIGluZGV4KSk7XG4gICAgdGhpcy5jdXJyZW50TGV2ZWxJbmRleCA9IHNhZmVJZHg7XG4gICAgY29uc3QgbGV2ZWw6IExldmVsRGVmID0gTEVWRUxTW3NhZmVJZHhdO1xuICAgIGlmICghdGhpcy5zaW0pIHtcbiAgICAgIHRoaXMuc2ltID0gbmV3IENpcmN1aXRTaW11bGF0aW9uKGxldmVsKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zaW0ubG9hZExldmVsKGxldmVsKTtcbiAgICB9XG4gICAgdGhpcy5yaW5ncyA9IFtdO1xuICAgIHRoaXMuY2xlYXJDYWxsb3V0cygpO1xuICAgIHRoaXMudmljdG9yeVJpbmdUaW1lciA9IDA7XG4gICAgdGhpcy5yZWJ1aWxkTm9kZVZpc3VhbHMoKTtcbiAgICB0aGlzLmhhbmRsZVJlc2l6ZSh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCk7XG4gICAgdGhpcy5jYWxsYmFja3M/Lm9uSHVkVXBkYXRlKCk7XG4gIH1cblxuICBzZXRUb29sKHRvb2w6IFRvb2xNb2RlKTogdm9pZCB7XG4gICAgdGhpcy5hY3RpdmVUb29sID0gdG9vbDtcbiAgICB0aGlzLmNhbGxiYWNrcz8ub25IdWRVcGRhdGUoKTtcbiAgfVxuXG4gIHN0YXJ0U2ltdWxhdGlvbigpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuc2ltKSByZXR1cm47XG4gICAgdGhpcy5jbGVhckNhbGxvdXRzKCk7XG4gICAgdGhpcy5yaW5ncyA9IFtdO1xuICAgIHRoaXMudmljdG9yeVJpbmdUaW1lciA9IDA7XG4gICAgdGhpcy5zaW0uc3RhcnRTaW11bGF0aW9uKCk7XG4gICAgZ2FtZUF1ZGlvLnBsYXkoJ3B1bHNlJywgeyByYXRlOiAxLjEgfSk7XG4gICAgdGhpcy5jYWxsYmFja3M/Lm9uSHVkVXBkYXRlKCk7XG4gIH1cblxuICBzdG9wU2ltdWxhdGlvbigpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuc2ltKSByZXR1cm47XG4gICAgdGhpcy5zaW0uc3RvcFNpbXVsYXRpb24oKTtcbiAgICB0aGlzLmNsZWFyQ2FsbG91dHMoKTtcbiAgICB0aGlzLnZpY3RvcnlSaW5nVGltZXIgPSAwO1xuICAgIHRoaXMuY2FsbGJhY2tzPy5vbkh1ZFVwZGF0ZSgpO1xuICB9XG5cbiAgcmVzZXRCb2FyZCgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuc2ltKSByZXR1cm47XG4gICAgdGhpcy5zaW0uY2xlYXJBbGxDb25kdWl0cygpO1xuICAgIHRoaXMuY2xlYXJDYWxsb3V0cygpO1xuICAgIHRoaXMucmluZ3MgPSBbXTtcbiAgICB0aGlzLnZpY3RvcnlSaW5nVGltZXIgPSAwO1xuICAgIGdhbWVBdWRpby5wbGF5KCdlcmFzZScpO1xuICAgIHRoaXMuY2FsbGJhY2tzPy5vbkh1ZFVwZGF0ZSgpO1xuICB9XG5cbiAgLyoqIFN0ZXAgc2ltdWxhdGlvbiBkZXRlcm1pbmlzdGljYWxseSAoYWxzbyB1c2VkIGJ5IHdpbmRvdy5nYW1lLnNpbSkgKi9cbiAgc3RlcFNpbXVsYXRpb24oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICghdGhpcy5zaW0gfHwgdGhpcy5pc1BhdXNlZCkgcmV0dXJuO1xuICAgIHRoaXMuYW5pbVRpbWUgKz0gZHQ7XG5cbiAgICBpZiAodGhpcy5zaW0ucnVubmluZykge1xuICAgICAgY29uc3QgZXZlbnRzID0gdGhpcy5zaW0uc3RlcChkdCk7XG4gICAgICBpZiAoZXZlbnRzLmxlbmd0aCA+IDApIHtcbiAgICAgICAgdGhpcy5oYW5kbGVTaW1FdmVudHMoZXZlbnRzKTtcbiAgICAgICAgdGhpcy5jYWxsYmFja3M/Lm9uSHVkVXBkYXRlKCk7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmICh0aGlzLnNpbS52aWN0b3J5KSB7XG4gICAgICAvLyBDb250aW51b3VzbHkgZW1pdCByYWRpYW50IGVsZWN0cmljYWwgcmluZ3MgYWNyb3NzIHN1cnJvdW5kaW5nIHBhdGh3YXlzIHVwb24gY29tcGxldGlvbiFcbiAgICAgIHRoaXMudmljdG9yeVJpbmdUaW1lciAtPSBkdDtcbiAgICAgIGlmICh0aGlzLnZpY3RvcnlSaW5nVGltZXIgPD0gMCkge1xuICAgICAgICB0aGlzLnZpY3RvcnlSaW5nVGltZXIgPSAwLjY1O1xuICAgICAgICB0aGlzLnNwYXduQ29tcGxldGlvbldhdmUoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgZXhwYW5kaW5nIHJpbmcgZWZmZWN0c1xuICAgIGZvciAoY29uc3QgcmluZyBvZiB0aGlzLnJpbmdzKSB7XG4gICAgICByaW5nLnJhZGl1cyArPSByaW5nLnNwZWVkICogZHQ7XG4gICAgICByaW5nLmFscGhhID0gTWF0aC5tYXgoMCwgMSAtIHJpbmcucmFkaXVzIC8gcmluZy5tYXhSYWRpdXMpO1xuICAgIH1cbiAgICB0aGlzLnJpbmdzID0gdGhpcy5yaW5ncy5maWx0ZXIoKHIpID0+IHIuYWxwaGEgPiAwLjAyKTtcblxuICAgIC8vIFVwZGF0ZSBmbG9hdGluZyB0ZXh0IGNhbGxvdXRzXG4gICAgZm9yIChjb25zdCBjIG9mIHRoaXMuY2FsbG91dHMpIHtcbiAgICAgIGMubGlmZSArPSBkdDtcbiAgICAgIGMudGV4dE9iai55ICs9IGMudnkgKiBkdDtcbiAgICAgIGNvbnN0IHQgPSBjLmxpZmUgLyBjLm1heExpZmU7XG4gICAgICBjLnRleHRPYmouc2V0QWxwaGEodCA8IDAuNyA/IDEgOiBNYXRoLm1heCgwLCAxIC0gKHQgLSAwLjcpIC8gMC4zKSk7XG4gICAgfVxuICAgIGNvbnN0IGFsaXZlOiBGbG9hdGluZ0NhbGxvdXRbXSA9IFtdO1xuICAgIGZvciAoY29uc3QgYyBvZiB0aGlzLmNhbGxvdXRzKSB7XG4gICAgICBpZiAoYy5saWZlID49IGMubWF4TGlmZSkge1xuICAgICAgICBjLnRleHRPYmouZGVzdHJveSgpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWxpdmUucHVzaChjKTtcbiAgICAgIH1cbiAgICB9XG4gICAgdGhpcy5jYWxsb3V0cyA9IGFsaXZlO1xuICB9XG5cbiAgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKGRlbHRhIC8gMTAwMCwgMC4wNSk7XG4gICAgdGhpcy5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgdGhpcy5yZW5kZXJGcmFtZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVTaW1FdmVudHMoZXZlbnRzOiBTaW1FdmVudFtdKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBldiBvZiBldmVudHMpIHtcbiAgICAgIGNvbnN0IHBvcyA9IHRoaXMuY2VsbENlbnRlcihldi5jb2wsIGV2LnJvdyk7XG4gICAgICBzd2l0Y2ggKGV2LnR5cGUpIHtcbiAgICAgICAgY2FzZSAnZW1pdCc6XG4gICAgICAgICAgZ2FtZUF1ZGlvLnBsYXkoJ3B1bHNlJywgeyB2b2x1bWU6IDAuNDUsIGppdHRlcjogMC4wNiB9KTtcbiAgICAgICAgICB0aGlzLnNwYXduUmluZyhwb3MueCwgcG9zLnksIHRoaXMuY2VsbFNpemUgKiAwLjg1LCAweDAwZjBmZiwgMi41LCAxNjApO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICBjYXNlICdyZWZsZXhfc25hcCc6XG4gICAgICAgICAgZ2FtZUF1ZGlvLnBsYXkoJ3JlZmxleCcsIHsgdm9sdW1lOiAwLjg1IH0pO1xuICAgICAgICAgIHRoaXMuc3Bhd25SaW5nKHBvcy54LCBwb3MueSwgdGhpcy5jZWxsU2l6ZSAqIDEuOSwgMHhmZjVhNWYsIDQsIDI0MCk7XG4gICAgICAgICAgdGhpcy5zcGF3blJpbmcocG9zLngsIHBvcy55LCB0aGlzLmNlbGxTaXplICogMS4yLCAweGZmZDE2NiwgMi41LCAxODApO1xuICAgICAgICAgIHRoaXMuc3Bhd25DYWxsb3V0KHBvcy54LCBwb3MueSAtIHRoaXMuY2VsbFNpemUgKiAwLjM1LCBldi50ZXh0ID8/ICdTTkFQIScsICcjZmY4YjhlJyk7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIGNhc2UgJ3JlZmxleF9sYXRlJzpcbiAgICAgICAgICBnYW1lQXVkaW8ucGxheSgnZGFtYWdlJywgeyB2b2x1bWU6IDAuOCB9KTtcbiAgICAgICAgICB0aGlzLnNwYXduUmluZyhwb3MueCwgcG9zLnksIHRoaXMuY2VsbFNpemUgKiAxLjUsIDB4ZmYzYjMwLCAzLjUsIDE5MCk7XG4gICAgICAgICAgdGhpcy5zcGF3bkNhbGxvdXQocG9zLngsIHBvcy55IC0gdGhpcy5jZWxsU2l6ZSAqIDAuMzUsIGV2LnRleHQgPz8gJ0xBVEUhJywgJyNmZjVhNWYnKTtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgY2FzZSAndGlzc3VlX2J1cm4nOlxuICAgICAgICAgIGdhbWVBdWRpby5wbGF5KCdkYW1hZ2UnLCB7IHZvbHVtZTogMC44NSB9KTtcbiAgICAgICAgICB0aGlzLmNhbWVyYXMubWFpbi5zaGFrZSgxNDAsIDAuMDA0KTtcbiAgICAgICAgICB0aGlzLnNwYXduUmluZyhwb3MueCwgcG9zLnksIHRoaXMuY2VsbFNpemUgKiAxLjYsIDB4ZmYzYjMwLCA0LCAyMTApO1xuICAgICAgICAgIHRoaXMuc3Bhd25DYWxsb3V0KHBvcy54LCBwb3MueSAtIHRoaXMuY2VsbFNpemUgKiAwLjQsIGV2LnRleHQgPz8gJ1RJU1NVRSBCVVJOIScsICcjZmY1YTVmJyk7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIGNhc2UgJ2NvcnRleF9sb2NrJzpcbiAgICAgICAgICBnYW1lQXVkaW8ucGxheSgnY29ydGV4JywgeyB2b2x1bWU6IDAuODUgfSk7XG4gICAgICAgICAgdGhpcy5zcGF3blJpbmcocG9zLngsIHBvcy55LCB0aGlzLmNlbGxTaXplICogMi40LCAweDAwZjBmZiwgNCwgMjYwKTtcbiAgICAgICAgICB0aGlzLnNwYXduQ2FsbG91dChwb3MueCwgcG9zLnkgLSB0aGlzLmNlbGxTaXplICogMC40LCBldi50ZXh0ID8/ICdDT1JURVggU1lOQyEnLCAnIzAwZjBmZicpO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICBjYXNlICdjb3J0ZXhfZGVsYXllZCc6XG4gICAgICAgICAgZ2FtZUF1ZGlvLnBsYXkoJ2JvdHRsZW5lY2snLCB7IHZvbHVtZTogMC43NSB9KTtcbiAgICAgICAgICB0aGlzLnNwYXduUmluZyhwb3MueCwgcG9zLnksIHRoaXMuY2VsbFNpemUgKiAxLjQsIDB4ZmZiODRkLCAzLCAxODApO1xuICAgICAgICAgIHRoaXMuc3Bhd25DYWxsb3V0KHBvcy54LCBwb3MueSAtIHRoaXMuY2VsbFNpemUgKiAwLjM1LCBldi50ZXh0ID8/ICdERUxBWUVEIScsICcjZmZiODRkJyk7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIGNhc2UgJ2ludGVyZmVyZW5jZV9jbGVhcmVkJzpcbiAgICAgICAgICB0aGlzLnNwYXduUmluZyhwb3MueCwgcG9zLnksIHRoaXMuY2VsbFNpemUgKiAyLjAsIDB4M2VmM2I4LCAzLjUsIDIyMCk7XG4gICAgICAgICAgdGhpcy5zcGF3bkNhbGxvdXQocG9zLngsIHBvcy55IC0gdGhpcy5jZWxsU2l6ZSAqIDAuMywgJ05PSVNFIENMRUFSRUQhJywgJyMzZWYzYjgnKTtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgY2FzZSAnYm90dGxlbmVjayc6XG4gICAgICAgICAgZ2FtZUF1ZGlvLnBsYXkoJ2JvdHRsZW5lY2snLCB7IHZvbHVtZTogMC43NSB9KTtcbiAgICAgICAgICB0aGlzLnNwYXduUmluZyhwb3MueCwgcG9zLnksIHRoaXMuY2VsbFNpemUgKiAxLjI1LCAweGZmYjg0ZCwgMywgMTcwKTtcbiAgICAgICAgICB0aGlzLnNwYXduQ2FsbG91dChwb3MueCwgcG9zLnkgLSB0aGlzLmNlbGxTaXplICogMC4zLCBldi50ZXh0ID8/ICdCT1RUTEVORUNLIScsICcjZmZiODRkJyk7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIGNhc2UgJ2NvbXBsZXRlJzpcbiAgICAgICAgICBnYW1lQXVkaW8ucGxheSgndmljdG9yeScsIHsgdm9sdW1lOiAwLjkgfSk7XG4gICAgICAgICAgdGhpcy5zcGF3bkNvbXBsZXRpb25XYXZlKCk7XG4gICAgICAgICAgdGhpcy5jYWxsYmFja3M/Lm9uU2ltQ29tcGxldGUodHJ1ZSwgJycpO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICBjYXNlICdmYWlsJzpcbiAgICAgICAgICBnYW1lQXVkaW8ucGxheSgnZGFtYWdlJywgeyB2b2x1bWU6IDAuNzUgfSk7XG4gICAgICAgICAgdGhpcy5jYWxsYmFja3M/Lm9uU2ltQ29tcGxldGUoZmFsc2UsIGV2LnJlYXNvbiA/PyAnQ2lyY3VpdCBmYWlsZWQgdmVyaWZpY2F0aW9uLicpO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25Db21wbGV0aW9uV2F2ZSgpOiB2b2lkIHtcbiAgICBjb25zdCBjeCA9IHRoaXMuYm9hcmRYICsgKHRoaXMuc2ltLmxldmVsLmNvbHMgKiB0aGlzLmNlbGxTaXplKSAvIDI7XG4gICAgY29uc3QgY3kgPSB0aGlzLmJvYXJkWSArICh0aGlzLnNpbS5sZXZlbC5yb3dzICogdGhpcy5jZWxsU2l6ZSkgLyAyO1xuICAgIHRoaXMuc3Bhd25SaW5nKGN4LCBjeSwgTWF0aC5tYXgodGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQpICogMC41NSwgMHgwMGYwZmYsIDQuNSwgMzQwKTtcbiAgICB0aGlzLnNwYXduUmluZyhjeCwgY3ksIE1hdGgubWF4KHRoaXMuc2NhbGUud2lkdGgsIHRoaXMuc2NhbGUuaGVpZ2h0KSAqIDAuNDIsIDB4ZmY1YTVmLCAzLjIsIDI2MCk7XG4gICAgZm9yIChjb25zdCBub2RlIG9mIHRoaXMuc2ltLmxldmVsLm5vZGVzKSB7XG4gICAgICBpZiAobm9kZS5raW5kID09PSAnaW50ZXJmZXJlbmNlJykgY29udGludWU7XG4gICAgICBjb25zdCBwID0gdGhpcy5jZWxsQ2VudGVyKG5vZGUuY29sLCBub2RlLnJvdyk7XG4gICAgICBjb25zdCBjb2wgPSBub2RlLmtpbmQgPT09ICdoYXphcmQnIHx8IG5vZGUua2luZCA9PT0gJ21vdG9yJyA/IDB4ZmY1YTVmIDogMHgwMGYwZmY7XG4gICAgICB0aGlzLnNwYXduUmluZyhwLngsIHAueSwgdGhpcy5jZWxsU2l6ZSAqIDEuOCwgY29sLCAzLCAxOTApO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25SaW5nKFxuICAgIHg6IG51bWJlcixcbiAgICB5OiBudW1iZXIsXG4gICAgbWF4UmFkaXVzOiBudW1iZXIsXG4gICAgY29sb3I6IG51bWJlcixcbiAgICBsaW5lV2lkdGg6IG51bWJlcixcbiAgICBzcGVlZDogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIHRoaXMucmluZ3MucHVzaCh7IHgsIHksIHJhZGl1czogdGhpcy5jZWxsU2l6ZSAqIDAuMTgsIG1heFJhZGl1cywgY29sb3IsIGFscGhhOiAxLCBsaW5lV2lkdGgsIHNwZWVkIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bkNhbGxvdXQoeDogbnVtYmVyLCB5OiBudW1iZXIsIHRleHQ6IHN0cmluZywgY29sb3I6IHN0cmluZyk6IHZvaWQge1xuICAgIGNvbnN0IG9iaiA9IHRoaXMuYWRkXG4gICAgICAudGV4dCh4LCB5LCB0ZXh0LCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6IGAke01hdGgubWF4KDEyLCBNYXRoLnJvdW5kKHRoaXMuY2VsbFNpemUgKiAwLjIxKSl9cHhgLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3IsXG4gICAgICAgIHN0cm9rZTogJyMwNjBjMTgnLFxuICAgICAgICBzdHJva2VUaGlja25lc3M6IDQsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgIC5zZXREZXB0aCg5KTtcbiAgICB0aGlzLmNhbGxvdXRzLnB1c2goeyB0ZXh0T2JqOiBvYmosIHZ5OiAtMzIsIGxpZmU6IDAsIG1heExpZmU6IDEuMTUgfSk7XG4gIH1cblxuICBwcml2YXRlIGNsZWFyQ2FsbG91dHMoKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBjIG9mIHRoaXMuY2FsbG91dHMpIGMudGV4dE9iai5kZXN0cm95KCk7XG4gICAgdGhpcy5jYWxsb3V0cyA9IFtdO1xuICB9XG5cbiAgcHJpdmF0ZSByZWJ1aWxkTm9kZVZpc3VhbHMoKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBzcHIgb2YgdGhpcy5ub2RlU3ByaXRlcy52YWx1ZXMoKSkgc3ByLmRlc3Ryb3koKTtcbiAgICBmb3IgKGNvbnN0IGxibCBvZiB0aGlzLm5vZGVMYWJlbHMudmFsdWVzKCkpIGxibC5kZXN0cm95KCk7XG4gICAgdGhpcy5ub2RlU3ByaXRlcy5jbGVhcigpO1xuICAgIHRoaXMubm9kZUxhYmVscy5jbGVhcigpO1xuXG4gICAgaWYgKCF0aGlzLnNpbSkgcmV0dXJuO1xuICAgIGZvciAoY29uc3Qgbm9kZSBvZiB0aGlzLnNpbS5sZXZlbC5ub2Rlcykge1xuICAgICAgY29uc3QgdGV4S2V5ID1cbiAgICAgICAgbm9kZS5raW5kID09PSAnaGF6YXJkJ1xuICAgICAgICAgID8gJ25vZGVfaGF6YXJkJ1xuICAgICAgICAgIDogbm9kZS5raW5kID09PSAndGVsZW1ldHJ5J1xuICAgICAgICAgICAgPyAnbm9kZV90ZWxlbWV0cnknXG4gICAgICAgICAgICA6IG5vZGUua2luZCA9PT0gJ21vdG9yJ1xuICAgICAgICAgICAgICA/ICdub2RlX21vdG9yJ1xuICAgICAgICAgICAgICA6IG5vZGUua2luZCA9PT0gJ2NvcnRleCdcbiAgICAgICAgICAgICAgICA/ICdub2RlX2NvcnRleCdcbiAgICAgICAgICAgICAgICA6ICdub2RlX2ludGVyZmVyZW5jZSc7XG5cbiAgICAgIGNvbnN0IHNwciA9IHRoaXMuYWRkLmltYWdlKDAsIDAsIHRleEtleSkuc2V0T3JpZ2luKDAuNSwgMC41KS5zZXREZXB0aCgzKTtcbiAgICAgIHRoaXMubm9kZVNwcml0ZXMuc2V0KG5vZGUuaWQsIHNwcik7XG5cbiAgICAgIGNvbnN0IGxhYmVsQ29sb3IgPVxuICAgICAgICBub2RlLmtpbmQgPT09ICdoYXphcmQnIHx8IG5vZGUua2luZCA9PT0gJ21vdG9yJ1xuICAgICAgICAgID8gJyNmZjliOWUnXG4gICAgICAgICAgOiBub2RlLmtpbmQgPT09ICdpbnRlcmZlcmVuY2UnXG4gICAgICAgICAgICA/ICcjZDk4YmZmJ1xuICAgICAgICAgICAgOiAnIzhjZjhmZic7XG5cbiAgICAgIGNvbnN0IGxibCA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KDAsIDAsIG5vZGUubGFiZWwsIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZicsXG4gICAgICAgICAgZm9udFNpemU6ICcxMXB4JyxcbiAgICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgICBjb2xvcjogbGFiZWxDb2xvcixcbiAgICAgICAgICBiYWNrZ3JvdW5kQ29sb3I6ICdyZ2JhKDYsIDEyLCAyNCwgMC44MiknLFxuICAgICAgICAgIHBhZGRpbmc6IHsgeDogNCwgeTogMSB9LFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgICAuc2V0RGVwdGgoNSk7XG4gICAgICB0aGlzLm5vZGVMYWJlbHMuc2V0KG5vZGUuaWQsIGxibCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVSZXNpemUod2lkdGg6IG51bWJlciwgaGVpZ2h0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuYmdJbWFnZSB8fCAhdGhpcy5zaW0pIHJldHVybjtcblxuICAgIC8vIENvdmVyIHZpZXdwb3J0IHdpdGggbmV1cmFsIGJhY2tncm91bmRcbiAgICBjb25zdCBiZ1NjYWxlID0gTWF0aC5tYXgod2lkdGggLyB0aGlzLmJnSW1hZ2Uud2lkdGgsIGhlaWdodCAvIHRoaXMuYmdJbWFnZS5oZWlnaHQpO1xuICAgIHRoaXMuYmdJbWFnZS5zZXRQb3NpdGlvbih3aWR0aCAvIDIsIGhlaWdodCAvIDIpLnNldFNjYWxlKGJnU2NhbGUpO1xuXG4gICAgLy8gUmVzZXJ2ZSBzYWZlIEhVRCB6b25lcyB0b3AgJiBib3R0b21cbiAgICBjb25zdCB0b3BTYWZlID0gaGVpZ2h0IDwgNDYwID8gNTggOiA5NDtcbiAgICBjb25zdCBib3R0b21TYWZlID0gaGVpZ2h0IDwgNDYwID8gNjQgOiA4NDtcbiAgICBjb25zdCBzaWRlU2FmZSA9IHdpZHRoIDwgNzAwID8gMTggOiAzNjtcblxuICAgIGNvbnN0IGF2YWlsVyA9IE1hdGgubWF4KDIwMCwgd2lkdGggLSBzaWRlU2FmZSAqIDIpO1xuICAgIGNvbnN0IGF2YWlsSCA9IE1hdGgubWF4KDE2MCwgaGVpZ2h0IC0gdG9wU2FmZSAtIGJvdHRvbVNhZmUpO1xuXG4gICAgY29uc3QgY29scyA9IHRoaXMuc2ltLmxldmVsLmNvbHM7XG4gICAgY29uc3Qgcm93cyA9IHRoaXMuc2ltLmxldmVsLnJvd3M7XG4gICAgdGhpcy5jZWxsU2l6ZSA9IE1hdGguZmxvb3IoTWF0aC5taW4oYXZhaWxXIC8gY29scywgYXZhaWxIIC8gcm93cywgOTIpKTtcbiAgICB0aGlzLmNlbGxTaXplID0gTWF0aC5tYXgoMzgsIHRoaXMuY2VsbFNpemUpO1xuXG4gICAgY29uc3QgYm9hcmRXID0gY29scyAqIHRoaXMuY2VsbFNpemU7XG4gICAgY29uc3QgYm9hcmRIID0gcm93cyAqIHRoaXMuY2VsbFNpemU7XG4gICAgdGhpcy5ib2FyZFggPSBNYXRoLmZsb29yKCh3aWR0aCAtIGJvYXJkVykgLyAyKTtcbiAgICB0aGlzLmJvYXJkWSA9IE1hdGguZmxvb3IodG9wU2FmZSArIChhdmFpbEggLSBib2FyZEgpIC8gMik7XG5cbiAgICAvLyBQb3NpdGlvbiBub2RlIHNwcml0ZXMgJiBsYWJlbHNcbiAgICBjb25zdCBzcHJpdGVTaXplID0gdGhpcy5jZWxsU2l6ZSAqIDAuODg7XG4gICAgY29uc3QgZm9udFNpemUgPSBNYXRoLm1heCg5LCBNYXRoLm1pbigxMiwgTWF0aC5yb3VuZCh0aGlzLmNlbGxTaXplICogMC4xNDUpKSk7XG5cbiAgICBmb3IgKGNvbnN0IG5vZGUgb2YgdGhpcy5zaW0ubGV2ZWwubm9kZXMpIHtcbiAgICAgIGNvbnN0IHBvcyA9IHRoaXMuY2VsbENlbnRlcihub2RlLmNvbCwgbm9kZS5yb3cpO1xuICAgICAgY29uc3Qgc3ByID0gdGhpcy5ub2RlU3ByaXRlcy5nZXQobm9kZS5pZCk7XG4gICAgICBpZiAoc3ByKSB7XG4gICAgICAgIHNwci5zZXRQb3NpdGlvbihwb3MueCwgcG9zLnkpO1xuICAgICAgICBzcHIuc2V0U2NhbGUoc3ByaXRlU2l6ZSAvIDI1Nik7XG4gICAgICB9XG4gICAgICBjb25zdCBsYmwgPSB0aGlzLm5vZGVMYWJlbHMuZ2V0KG5vZGUuaWQpO1xuICAgICAgaWYgKGxibCkge1xuICAgICAgICBsYmwuc2V0Rm9udFNpemUoZm9udFNpemUpO1xuICAgICAgICBsYmwuc2V0UG9zaXRpb24ocG9zLngsIHBvcy55ICsgdGhpcy5jZWxsU2l6ZSAqIDAuNDMpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgY2VsbENlbnRlcihjb2w6IG51bWJlciwgcm93OiBudW1iZXIpOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0ge1xuICAgIHJldHVybiB7XG4gICAgICB4OiB0aGlzLmJvYXJkWCArIChjb2wgKyAwLjUpICogdGhpcy5jZWxsU2l6ZSxcbiAgICAgIHk6IHRoaXMuYm9hcmRZICsgKHJvdyArIDAuNSkgKiB0aGlzLmNlbGxTaXplLFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIHBvaW50ZXJUb0NlbGwoeDogbnVtYmVyLCB5OiBudW1iZXIpOiB7IGNvbDogbnVtYmVyOyByb3c6IG51bWJlciB9IHwgbnVsbCB7XG4gICAgaWYgKCF0aGlzLnNpbSkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY29sID0gTWF0aC5mbG9vcigoeCAtIHRoaXMuYm9hcmRYKSAvIHRoaXMuY2VsbFNpemUpO1xuICAgIGNvbnN0IHJvdyA9IE1hdGguZmxvb3IoKHkgLSB0aGlzLmJvYXJkWSkgLyB0aGlzLmNlbGxTaXplKTtcbiAgICBpZiAoIXRoaXMuc2ltLmluQm91bmRzKGNvbCwgcm93KSkgcmV0dXJuIG51bGw7XG4gICAgcmV0dXJuIHsgY29sLCByb3cgfTtcbiAgfVxuXG4gIHByaXZhdGUgb25Qb2ludGVyRG93bihwb2ludGVyOiBQaGFzZXIuSW5wdXQuUG9pbnRlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLmlzVGl0bGVNb2RlIHx8ICF0aGlzLnNpbSB8fCB0aGlzLnNpbS5ydW5uaW5nKSByZXR1cm47XG4gICAgZ2FtZUF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG5cbiAgICBjb25zdCBoaXQgPSB0aGlzLnBvaW50ZXJUb0NlbGwocG9pbnRlci54LCBwb2ludGVyLnkpO1xuICAgIGlmICghaGl0KSByZXR1cm47XG5cbiAgICAvLyBSaWdodC1jbGljayBhbHdheXMgZXJhc2VzXG4gICAgaWYgKHBvaW50ZXIucmlnaHRCdXR0b25Eb3duKCkgfHwgdGhpcy5hY3RpdmVUb29sID09PSAnZXJhc2UnKSB7XG4gICAgICBpZiAodGhpcy5zaW0uZXJhc2VDb25kdWl0KGhpdC5jb2wsIGhpdC5yb3cpKSB7XG4gICAgICAgIGdhbWVBdWRpby5wbGF5KCdlcmFzZScpO1xuICAgICAgICB0aGlzLmNhbGxiYWNrcz8ub25IdWRVcGRhdGUoKTtcbiAgICAgIH1cbiAgICAgIHRoaXMuaXNEcmFnZ2luZyA9IHRydWU7XG4gICAgICB0aGlzLmxhc3REcmFnQ2VsbCA9IGhpdDtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5hY3RpdmVUb29sID09PSAncm90YXRlJykge1xuICAgICAgaWYgKHRoaXMuc2ltLnJvdGF0ZUNvbmR1aXQoaGl0LmNvbCwgaGl0LnJvdykpIHtcbiAgICAgICAgZ2FtZUF1ZGlvLnBsYXkoJ3JvdGF0ZScpO1xuICAgICAgICB0aGlzLmNhbGxiYWNrcz8ub25IdWRVcGRhdGUoKTtcbiAgICAgIH1cbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBQbGFjZW1lbnQgLyBkcmFnIHN0YXJ0XG4gICAgdGhpcy5pc0RyYWdnaW5nID0gdHJ1ZTtcbiAgICB0aGlzLmRyYWdnZWRBY3Jvc3NNdWx0aXBsZSA9IGZhbHNlO1xuICAgIHRoaXMubGFzdERyYWdDZWxsID0gaGl0O1xuXG4gICAgY29uc3QgY2VsbCA9IHRoaXMuc2ltLmdldENlbGwoaGl0LmNvbCwgaGl0LnJvdyk7XG4gICAgaWYgKGNlbGwgJiYgIWNlbGwuZml4ZWROb2RlKSB7XG4gICAgICBpZiAoIWNlbGwuY29uZHVpdCkge1xuICAgICAgICBpZiAodGhpcy5zaW0ucGxhY2VDb25kdWl0KGhpdC5jb2wsIGhpdC5yb3csIHRoaXMuYWN0aXZlVG9vbCkpIHtcbiAgICAgICAgICBnYW1lQXVkaW8ucGxheSgncGxhY2UnKTtcbiAgICAgICAgICBjb25zdCBwb3MgPSB0aGlzLmNlbGxDZW50ZXIoaGl0LmNvbCwgaGl0LnJvdyk7XG4gICAgICAgICAgdGhpcy5zcGF3blJpbmcoXG4gICAgICAgICAgICBwb3MueCxcbiAgICAgICAgICAgIHBvcy55LFxuICAgICAgICAgICAgdGhpcy5jZWxsU2l6ZSAqIDAuNjUsXG4gICAgICAgICAgICB0aGlzLmFjdGl2ZVRvb2wgPT09ICdteWVsaW4nID8gMHhmZjVhNWYgOiAweDAwZjBmZixcbiAgICAgICAgICAgIDIsXG4gICAgICAgICAgICAxODBcbiAgICAgICAgICApO1xuICAgICAgICAgIHRoaXMuY2FsbGJhY2tzPy5vbkh1ZFVwZGF0ZSgpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIGdhbWVBdWRpby5wbGF5KCdib3R0bGVuZWNrJywgeyB2b2x1bWU6IDAuNDUsIHJhdGU6IDEuMyB9KTtcbiAgICAgICAgICBjb25zdCBwb3MgPSB0aGlzLmNlbGxDZW50ZXIoaGl0LmNvbCwgaGl0LnJvdyk7XG4gICAgICAgICAgdGhpcy5zcGF3bkNhbGxvdXQocG9zLngsIHBvcy55IC0gMTQsICdOTyBTRUdNRU5UUyEnLCAnI2ZmYjg0ZCcpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKGNlbGwuY29uZHVpdC5raW5kICE9PSB0aGlzLmFjdGl2ZVRvb2wpIHtcbiAgICAgICAgaWYgKHRoaXMuc2ltLnBsYWNlQ29uZHVpdChoaXQuY29sLCBoaXQucm93LCB0aGlzLmFjdGl2ZVRvb2wpKSB7XG4gICAgICAgICAgZ2FtZUF1ZGlvLnBsYXkoJ3BsYWNlJywgeyByYXRlOiAxLjEgfSk7XG4gICAgICAgICAgdGhpcy5jYWxsYmFja3M/Lm9uSHVkVXBkYXRlKCk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIC8vIFNhbWUgdG9vbCBvbiBleGlzdGluZyB0aWxlOiByb3RhdGUgb24gcG9pbnRlcnVwIGlmIHVzZXIgZGlkbid0IGRyYWcgdG8gYW5vdGhlciBjZWxsXG4gICAgICAgIHRoaXMucGVuZGluZ1JvdGF0ZUNlbGwgPSBoaXQ7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBvblBvaW50ZXJNb3ZlKHBvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuaXNUaXRsZU1vZGUgfHwgIXRoaXMuc2ltKSByZXR1cm47XG4gICAgY29uc3QgaGl0ID0gdGhpcy5wb2ludGVyVG9DZWxsKHBvaW50ZXIueCwgcG9pbnRlci55KTtcbiAgICB0aGlzLmhvdmVyQ2VsbCA9IGhpdDtcblxuICAgIGlmICghdGhpcy5pc0RyYWdnaW5nIHx8ICFoaXQgfHwgIXRoaXMubGFzdERyYWdDZWxsIHx8IHRoaXMuc2ltLnJ1bm5pbmcpIHJldHVybjtcbiAgICBpZiAoaGl0LmNvbCA9PT0gdGhpcy5sYXN0RHJhZ0NlbGwuY29sICYmIGhpdC5yb3cgPT09IHRoaXMubGFzdERyYWdDZWxsLnJvdykgcmV0dXJuO1xuXG4gICAgdGhpcy5kcmFnZ2VkQWNyb3NzTXVsdGlwbGUgPSB0cnVlO1xuICAgIHRoaXMucGVuZGluZ1JvdGF0ZUNlbGwgPSBudWxsO1xuXG4gICAgaWYgKHBvaW50ZXIucmlnaHRCdXR0b25Eb3duKCkgfHwgdGhpcy5hY3RpdmVUb29sID09PSAnZXJhc2UnKSB7XG4gICAgICBpZiAodGhpcy5zaW0uZXJhc2VDb25kdWl0KGhpdC5jb2wsIGhpdC5yb3cpKSB7XG4gICAgICAgIGdhbWVBdWRpby5wbGF5KCdlcmFzZScpO1xuICAgICAgICB0aGlzLmNhbGxiYWNrcz8ub25IdWRVcGRhdGUoKTtcbiAgICAgIH1cbiAgICAgIHRoaXMubGFzdERyYWdDZWxsID0gaGl0O1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLmFjdGl2ZVRvb2wgPT09ICdteWVsaW4nIHx8IHRoaXMuYWN0aXZlVG9vbCA9PT0gJ2F4b24nIHx8IHRoaXMuYWN0aXZlVG9vbCA9PT0gJ2p1bmN0aW9uJykge1xuICAgICAgaWYgKHRoaXMuc2ltLmRyYWdDb25uZWN0KHRoaXMubGFzdERyYWdDZWxsLmNvbCwgdGhpcy5sYXN0RHJhZ0NlbGwucm93LCBoaXQuY29sLCBoaXQucm93LCB0aGlzLmFjdGl2ZVRvb2wpKSB7XG4gICAgICAgIGdhbWVBdWRpby5wbGF5KCdwbGFjZScsIHsgcmF0ZTogMS4wNSB9KTtcbiAgICAgICAgdGhpcy5jYWxsYmFja3M/Lm9uSHVkVXBkYXRlKCk7XG4gICAgICB9XG4gICAgICB0aGlzLmxhc3REcmFnQ2VsbCA9IGhpdDtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIG9uUG9pbnRlclVwKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnBlbmRpbmdSb3RhdGVDZWxsICYmICF0aGlzLmRyYWdnZWRBY3Jvc3NNdWx0aXBsZSAmJiAhdGhpcy5zaW0ucnVubmluZykge1xuICAgICAgdGhpcy5yb3RhdGVBdCh0aGlzLnBlbmRpbmdSb3RhdGVDZWxsLmNvbCwgdGhpcy5wZW5kaW5nUm90YXRlQ2VsbC5yb3cpO1xuICAgIH1cbiAgICB0aGlzLnBlbmRpbmdSb3RhdGVDZWxsID0gbnVsbDtcbiAgICB0aGlzLmlzRHJhZ2dpbmcgPSBmYWxzZTtcbiAgICB0aGlzLmxhc3REcmFnQ2VsbCA9IG51bGw7XG4gICAgdGhpcy5kcmFnZ2VkQWNyb3NzTXVsdGlwbGUgPSBmYWxzZTtcbiAgfVxuXG4gIC8vIEhhbmRsZSBzaW5nbGUtY2xpY2sgcm90YXRpb24gY2xlYW5seSBieSB0cmFja2luZyB3aGV0aGVyIHBvaW50ZXJkb3duIHBsYWNlZCBhIGJyYW5kLW5ldyB0aWxlXG4gIHByaXZhdGUgcmVuZGVyRnJhbWUoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnNpbSkgcmV0dXJuO1xuICAgIHRoaXMuZHJhd0JvYXJkKCk7XG4gICAgdGhpcy5kcmF3Q29uZHVpdHMoKTtcbiAgICB0aGlzLmRyYXdIb3ZlcigpO1xuICAgIHRoaXMuZHJhd1B1bHNlcygpO1xuICAgIHRoaXMuZHJhd1JpbmdzKCk7XG4gICAgdGhpcy5hbmltYXRlTm9kZXMoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0JvYXJkKCk6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLmJvYXJkR3JhcGhpY3M7XG4gICAgZy5jbGVhcigpO1xuXG4gICAgY29uc3QgY29scyA9IHRoaXMuc2ltLmxldmVsLmNvbHM7XG4gICAgY29uc3Qgcm93cyA9IHRoaXMuc2ltLmxldmVsLnJvd3M7XG4gICAgY29uc3QgY3MgPSB0aGlzLmNlbGxTaXplO1xuICAgIGNvbnN0IGJ3ID0gY29scyAqIGNzO1xuICAgIGNvbnN0IGJoID0gcm93cyAqIGNzO1xuXG4gICAgLy8gT3V0ZXIgYmlvLWNpcmN1aXQgcGxhdGVcbiAgICBnLmZpbGxTdHlsZSgweDA3MGYxZSwgMC44Nik7XG4gICAgZy5maWxsUm91bmRlZFJlY3QodGhpcy5ib2FyZFggLSAxMCwgdGhpcy5ib2FyZFkgLSAxMCwgYncgKyAyMCwgYmggKyAyMCwgMTQpO1xuICAgIGcubGluZVN0eWxlKDIsIHRoaXMuc2ltLnZpY3RvcnkgPyAweDAwZjBmZiA6IDB4MTY0NDYzLCB0aGlzLnNpbS52aWN0b3J5ID8gMC45IDogMC43NSk7XG4gICAgZy5zdHJva2VSb3VuZGVkUmVjdCh0aGlzLmJvYXJkWCAtIDEwLCB0aGlzLmJvYXJkWSAtIDEwLCBidyArIDIwLCBiaCArIDIwLCAxNCk7XG5cbiAgICAvLyBTdWJ0bGUgY2VsbHMgKyBJbnRlcmZlcmVuY2UgYXVyYVxuICAgIGZvciAobGV0IHIgPSAwOyByIDwgcm93czsgcisrKSB7XG4gICAgICBmb3IgKGxldCBjID0gMDsgYyA8IGNvbHM7IGMrKykge1xuICAgICAgICBjb25zdCB4ID0gdGhpcy5ib2FyZFggKyBjICogY3M7XG4gICAgICAgIGNvbnN0IHkgPSB0aGlzLmJvYXJkWSArIHIgKiBjcztcbiAgICAgICAgY29uc3QgY2VsbCA9IHRoaXMuc2ltLmdyaWRbcl1bY107XG4gICAgICAgIGNvbnN0IGludGVyZmVyZWQgPSB0aGlzLnNpbS5pc0NlbGxJbnRlcmZlcmVkKGMsIHIpO1xuXG4gICAgICAgIGcuZmlsbFN0eWxlKGludGVyZmVyZWQgPyAweDI2MTIzMyA6IDB4MGIxNjI5LCBpbnRlcmZlcmVkID8gMC42NSA6IDAuNzIpO1xuICAgICAgICBnLmZpbGxSb3VuZGVkUmVjdCh4ICsgMywgeSArIDMsIGNzIC0gNiwgY3MgLSA2LCA4KTtcblxuICAgICAgICBpZiAoaW50ZXJmZXJlZCkge1xuICAgICAgICAgIGNvbnN0IHB1bHNlQSA9IDAuMjUgKyAwLjIgKiBNYXRoLnNpbih0aGlzLmFuaW1UaW1lICogNiArIGMgKyByKTtcbiAgICAgICAgICBnLmxpbmVTdHlsZSgxLjUsIDB4Yzg2YmZmLCBwdWxzZUEpO1xuICAgICAgICAgIGcuc3Ryb2tlUm91bmRlZFJlY3QoeCArIDQsIHkgKyA0LCBjcyAtIDgsIGNzIC0gOCwgNyk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgZy5saW5lU3R5bGUoMSwgMHgxNzMyNGQsIDAuNTUpO1xuICAgICAgICAgIGcuc3Ryb2tlUm91bmRlZFJlY3QoeCArIDMsIHkgKyAzLCBjcyAtIDYsIGNzIC0gNiwgOCk7XG4gICAgICAgIH1cblxuICAgICAgICBpZiAoY2VsbC5ib3R0bGVuZWNrRmxhc2ggPiAwKSB7XG4gICAgICAgICAgZy5maWxsU3R5bGUoMHhmZmI4NGQsIGNlbGwuYm90dGxlbmVja0ZsYXNoICogMC4zNSk7XG4gICAgICAgICAgZy5maWxsUm91bmRlZFJlY3QoeCArIDMsIHkgKyAzLCBjcyAtIDYsIGNzIC0gNiwgOCk7XG4gICAgICAgICAgZy5saW5lU3R5bGUoMi41LCAweGZmYjg0ZCwgY2VsbC5ib3R0bGVuZWNrRmxhc2gpO1xuICAgICAgICAgIGcuc3Ryb2tlUm91bmRlZFJlY3QoeCArIDMsIHkgKyAzLCBjcyAtIDYsIGNzIC0gNiwgOCk7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBGaXhlZCBub2RlIHBvcnQgc3R1YnMgc28gcGxheWVycyBzZWUgY2xlYXJseSB3aGljaCBzaWRlcyBhY2NlcHQgd2lyZXMhXG4gICAgICAgIGlmIChjZWxsLmZpeGVkTm9kZSAmJiBjZWxsLmZpeGVkTm9kZS5wb3J0cy5sZW5ndGggPiAwKSB7XG4gICAgICAgICAgY29uc3QgY3ggPSB4ICsgY3MgLyAyO1xuICAgICAgICAgIGNvbnN0IGN5ID0geSArIGNzIC8gMjtcbiAgICAgICAgICBjb25zdCBwQ29sb3IgPVxuICAgICAgICAgICAgY2VsbC5maXhlZE5vZGUua2luZCA9PT0gJ2hhemFyZCcgfHwgY2VsbC5maXhlZE5vZGUua2luZCA9PT0gJ21vdG9yJyA/IDB4ZmY1YTVmIDogMHgwMGYwZmY7XG4gICAgICAgICAgZy5saW5lU3R5bGUoTWF0aC5tYXgoNCwgY3MgKiAwLjEpLCBwQ29sb3IsIDAuNzUpO1xuICAgICAgICAgIGZvciAoY29uc3QgZGlyIG9mIGNlbGwuZml4ZWROb2RlLnBvcnRzKSB7XG4gICAgICAgICAgICBjb25zdCBleCA9IGN4ICsgRElSX0RFTFRBW2Rpcl0uZHggKiAoY3MgKiAwLjUpO1xuICAgICAgICAgICAgY29uc3QgZXkgPSBjeSArIERJUl9ERUxUQVtkaXJdLmR5ICogKGNzICogMC41KTtcbiAgICAgICAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICAgICAgICBnLm1vdmVUbyhjeCArIERJUl9ERUxUQVtkaXJdLmR4ICogKGNzICogMC4zKSwgY3kgKyBESVJfREVMVEFbZGlyXS5keSAqIChjcyAqIDAuMykpO1xuICAgICAgICAgICAgZy5saW5lVG8oZXgsIGV5KTtcbiAgICAgICAgICAgIGcuc3Ryb2tlUGF0aCgpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd0NvbmR1aXRzKCk6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLndpcmVHcmFwaGljcztcbiAgICBnLmNsZWFyKCk7XG4gICAgY29uc3QgY3MgPSB0aGlzLmNlbGxTaXplO1xuXG4gICAgZm9yIChsZXQgciA9IDA7IHIgPCB0aGlzLnNpbS5sZXZlbC5yb3dzOyByKyspIHtcbiAgICAgIGZvciAobGV0IGMgPSAwOyBjIDwgdGhpcy5zaW0ubGV2ZWwuY29sczsgYysrKSB7XG4gICAgICAgIGNvbnN0IGNlbGwgPSB0aGlzLnNpbS5ncmlkW3JdW2NdO1xuICAgICAgICBpZiAoIWNlbGwuY29uZHVpdCkgY29udGludWU7XG4gICAgICAgIHRoaXMuZHJhd1NpbmdsZUNvbmR1aXQoZywgY2VsbCwgY3MpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd1NpbmdsZUNvbmR1aXQoZzogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzLCBjZWxsOiBHcmlkQ2VsbCwgY3M6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGNvbmR1aXQgPSBjZWxsLmNvbmR1aXQhO1xuICAgIGNvbnN0IGN4ID0gdGhpcy5ib2FyZFggKyAoY2VsbC5jb2wgKyAwLjUpICogY3M7XG4gICAgY29uc3QgY3kgPSB0aGlzLmJvYXJkWSArIChjZWxsLnJvdyArIDAuNSkgKiBjcztcbiAgICBjb25zdCBoYWxmID0gY3MgKiAwLjU7XG4gICAgY29uc3QgcG9ydHMgPSBnZXRDb25kdWl0UG9ydHMoY29uZHVpdC5zaGFwZSwgY29uZHVpdC5yb3QpO1xuXG4gICAgY29uc3QgaXNNeWVsaW4gPSBjb25kdWl0LmtpbmQgPT09ICdteWVsaW4nO1xuICAgIGNvbnN0IGlzQnJpZGdlID0gY29uZHVpdC5zaGFwZSA9PT0gJ2JyaWRnZSc7XG5cbiAgICBjb25zdCBnbG93Q29sb3IgPSBpc015ZWxpbiA/IDB4ZmY1YTVmIDogY29uZHVpdC5raW5kID09PSAnanVuY3Rpb24nID8gMHgzZWYzYjggOiAweDAwZjBmZjtcbiAgICBjb25zdCBjb3JlQ29sb3IgPSBpc015ZWxpbiA/IDB4ZmZkMGQyIDogY29uZHVpdC5raW5kID09PSAnanVuY3Rpb24nID8gMHhjMmZmZWEgOiAweDllZjhmZjtcbiAgICBjb25zdCBiYXNlV2lkdGggPSBNYXRoLm1heCg0LCBjcyAqIChpc015ZWxpbiA/IDAuMTYgOiAwLjEpKTtcblxuICAgIGlmIChpc0JyaWRnZSkge1xuICAgICAgLy8gRHJhdyBob3Jpem9udGFsIGJvdHRvbSB3aXJlIGZpcnN0IChFLVcpLCB0aGVuIHZlcnRpY2FsIG92ZXItYnJpZGdlIChOLVMpIHdpdGggaW5zdWxhdGVkIGdhcFxuICAgICAgZy5saW5lU3R5bGUoYmFzZVdpZHRoICsgNSwgMHgwMGYwZmYsIDAuMjUpO1xuICAgICAgZy5saW5lQmV0d2VlbihjeCAtIGhhbGYsIGN5LCBjeCArIGhhbGYsIGN5KTtcbiAgICAgIGcubGluZVN0eWxlKGJhc2VXaWR0aCwgMHgwMGYwZmYsIDAuOSk7XG4gICAgICBnLmxpbmVCZXR3ZWVuKGN4IC0gaGFsZiwgY3ksIGN4ICsgaGFsZiwgY3kpO1xuXG4gICAgICAvLyBJbnN1bGF0ZWQgYXJjaCBzZXBhcmF0b3JcbiAgICAgIGcuZmlsbFN0eWxlKDB4MGIxODJlLCAxKTtcbiAgICAgIGcuZmlsbENpcmNsZShjeCwgY3ksIGNzICogMC4xOCk7XG4gICAgICBnLmxpbmVTdHlsZSgyLCAweDNlZjNiOCwgMC45KTtcbiAgICAgIGcuc3Ryb2tlQ2lyY2xlKGN4LCBjeSwgY3MgKiAwLjE4KTtcblxuICAgICAgLy8gVmVydGljYWwgb3Zlci1icmlkZ2UgKE4tUylcbiAgICAgIGcubGluZVN0eWxlKGJhc2VXaWR0aCArIDUsIDB4ZmY1YTVmLCAwLjI4KTtcbiAgICAgIGcubGluZUJldHdlZW4oY3gsIGN5IC0gaGFsZiwgY3gsIGN5ICsgaGFsZik7XG4gICAgICBnLmxpbmVTdHlsZShiYXNlV2lkdGgsIDB4ZmY1YTVmLCAwLjk1KTtcbiAgICAgIGcubGluZUJldHdlZW4oY3gsIGN5IC0gaGFsZiwgY3gsIGN5ICsgaGFsZik7XG4gICAgICBnLmxpbmVTdHlsZShNYXRoLm1heCgyLCBiYXNlV2lkdGggKiAwLjM1KSwgMHhmZmZmZmYsIDAuOSk7XG4gICAgICBnLmxpbmVCZXR3ZWVuKGN4LCBjeSAtIGhhbGYsIGN4LCBjeSArIGhhbGYpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIE91dGVyIGFtYmllbnQgZ2xvd1xuICAgIGcubGluZVN0eWxlKGJhc2VXaWR0aCArIDcsIGdsb3dDb2xvciwgMC4yMik7XG4gICAgZm9yIChjb25zdCBkIG9mIHBvcnRzKSB7XG4gICAgICBnLmxpbmVCZXR3ZWVuKGN4LCBjeSwgY3ggKyBESVJfREVMVEFbZF0uZHggKiBoYWxmLCBjeSArIERJUl9ERUxUQVtkXS5keSAqIGhhbGYpO1xuICAgIH1cblxuICAgIC8vIE1haW4gZmliZXIgYm9keVxuICAgIGcubGluZVN0eWxlKGJhc2VXaWR0aCwgZ2xvd0NvbG9yLCAwLjg4KTtcbiAgICBmb3IgKGNvbnN0IGQgb2YgcG9ydHMpIHtcbiAgICAgIGcubGluZUJldHdlZW4oY3gsIGN5LCBjeCArIERJUl9ERUxUQVtkXS5keCAqIGhhbGYsIGN5ICsgRElSX0RFTFRBW2RdLmR5ICogaGFsZik7XG4gICAgfVxuXG4gICAgLy8gQnJpZ2h0IGlubmVyIGF4b24gY29yZVxuICAgIGcubGluZVN0eWxlKE1hdGgubWF4KDIsIGJhc2VXaWR0aCAqIDAuMzQpLCBjb3JlQ29sb3IsIDAuOTUpO1xuICAgIGZvciAoY29uc3QgZCBvZiBwb3J0cykge1xuICAgICAgZy5saW5lQmV0d2VlbihjeCwgY3ksIGN4ICsgRElSX0RFTFRBW2RdLmR4ICogaGFsZiwgY3kgKyBESVJfREVMVEFbZF0uZHkgKiBoYWxmKTtcbiAgICB9XG5cbiAgICAvLyBDZW50ZXIgaHViIGpvaW50XG4gICAgZy5maWxsU3R5bGUoZ2xvd0NvbG9yLCAxKTtcbiAgICBnLmZpbGxDaXJjbGUoY3gsIGN5LCBiYXNlV2lkdGggKiAwLjUyKTtcbiAgICBnLmZpbGxTdHlsZSgweGZmZmZmZiwgMC45KTtcbiAgICBnLmZpbGxDaXJjbGUoY3gsIGN5LCBiYXNlV2lkdGggKiAwLjI0KTtcblxuICAgIC8vIE15ZWxpbmF0ZWQgQXJjOiBkcmF3IGNyaXNwIHdoaXRlLWNvcmFsIGluc3VsYXRlZCBTY2h3YW5uLWNlbGwgc2hlYXRoIGN1ZmZzIVxuICAgIGlmIChpc015ZWxpbikge1xuICAgICAgZm9yIChjb25zdCBkIG9mIHBvcnRzKSB7XG4gICAgICAgIGNvbnN0IHN4ID0gY3ggKyBESVJfREVMVEFbZF0uZHggKiAoaGFsZiAqIDAuNTYpO1xuICAgICAgICBjb25zdCBzeSA9IGN5ICsgRElSX0RFTFRBW2RdLmR5ICogKGhhbGYgKiAwLjU2KTtcbiAgICAgICAgY29uc3QgaXNWZXJ0ID0gZCA9PT0gJ04nIHx8IGQgPT09ICdTJztcbiAgICAgICAgY29uc3QgcncgPSBpc1ZlcnQgPyBiYXNlV2lkdGggKiAxLjQ1IDogY3MgKiAwLjI0O1xuICAgICAgICBjb25zdCByaCA9IGlzVmVydCA/IGNzICogMC4yNCA6IGJhc2VXaWR0aCAqIDEuNDU7XG4gICAgICAgIGcuZmlsbFN0eWxlKDB4ZmY4ZThlLCAwLjkyKTtcbiAgICAgICAgZy5maWxsUm91bmRlZFJlY3Qoc3ggLSBydyAvIDIsIHN5IC0gcmggLyAyLCBydywgcmgsIDQpO1xuICAgICAgICBnLmxpbmVTdHlsZSgxLjUsIDB4ZmZmZmZmLCAwLjg1KTtcbiAgICAgICAgZy5zdHJva2VSb3VuZGVkUmVjdChzeCAtIHJ3IC8gMiwgc3kgLSByaCAvIDIsIHJ3LCByaCwgNCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gSWRsZSBzdWJ0bGUgZW5lcmd5IHNoaW1tZXIgYWxvbmcgY29ubmVjdGVkIGNvbmR1aXRzIHdoZW4gZWRpdGluZ1xuICAgIGlmICghdGhpcy5zaW0ucnVubmluZykge1xuICAgICAgY29uc3Qgc2hpbW1lciA9IDAuNSArIDAuNSAqIE1hdGguc2luKHRoaXMuYW5pbVRpbWUgKiAzLjIgLSAoY2VsbC5jb2wgKyBjZWxsLnJvdykgKiAwLjY1KTtcbiAgICAgIGcuZmlsbFN0eWxlKDB4ZmZmZmZmLCBzaGltbWVyICogKHRoaXMuc2ltLnZpY3RvcnkgPyAwLjg1IDogMC4yOCkpO1xuICAgICAgZy5maWxsQ2lyY2xlKGN4LCBjeSwgYmFzZVdpZHRoICogMC4zNik7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3SG92ZXIoKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMuaG92ZXJHcmFwaGljcztcbiAgICBnLmNsZWFyKCk7XG4gICAgaWYgKHRoaXMuaXNUaXRsZU1vZGUgfHwgIXRoaXMuaG92ZXJDZWxsIHx8IHRoaXMuc2ltLnJ1bm5pbmcpIHJldHVybjtcblxuICAgIGNvbnN0IHsgY29sLCByb3cgfSA9IHRoaXMuaG92ZXJDZWxsO1xuICAgIGNvbnN0IGNlbGwgPSB0aGlzLnNpbS5nZXRDZWxsKGNvbCwgcm93KTtcbiAgICBpZiAoIWNlbGwgfHwgY2VsbC5maXhlZE5vZGUpIHJldHVybjtcblxuICAgIGNvbnN0IGNzID0gdGhpcy5jZWxsU2l6ZTtcbiAgICBjb25zdCB4ID0gdGhpcy5ib2FyZFggKyBjb2wgKiBjcztcbiAgICBjb25zdCB5ID0gdGhpcy5ib2FyZFkgKyByb3cgKiBjcztcbiAgICBjb25zdCBjb2xvciA9XG4gICAgICB0aGlzLmFjdGl2ZVRvb2wgPT09ICdlcmFzZSdcbiAgICAgICAgPyAweGZmNWE1ZlxuICAgICAgICA6IHRoaXMuYWN0aXZlVG9vbCA9PT0gJ215ZWxpbidcbiAgICAgICAgICA/IDB4ZmY3YTdmXG4gICAgICAgICAgOiB0aGlzLmFjdGl2ZVRvb2wgPT09ICdqdW5jdGlvbidcbiAgICAgICAgICAgID8gMHgzZWYzYjhcbiAgICAgICAgICAgIDogMHgwMGYwZmY7XG5cbiAgICBnLmxpbmVTdHlsZSgyLCBjb2xvciwgMC44NSk7XG4gICAgZy5zdHJva2VSb3VuZGVkUmVjdCh4ICsgMywgeSArIDMsIGNzIC0gNiwgY3MgLSA2LCA4KTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1B1bHNlcygpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5wdWxzZUdyYXBoaWNzO1xuICAgIGcuY2xlYXIoKTtcbiAgICBjb25zdCBjcyA9IHRoaXMuY2VsbFNpemU7XG5cbiAgICAvLyBMaXZlIHB1bHNlcyBkdXJpbmcgc2ltdWxhdGlvblxuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLnNpbS5wdWxzZXMpIHtcbiAgICAgIGNvbnN0IHBvcyA9IHRoaXMucHVsc2VXb3JsZFBvcyhwKTtcbiAgICAgIGNvbnN0IGlzSGF6YXJkID0gcC5raW5kID09PSAnaGF6YXJkJztcbiAgICAgIGNvbnN0IG1haW5Db2xvciA9IHAucXVldWVkID8gMHhmZmI4NGQgOiBpc0hhemFyZCA/IDB4ZmY1YTVmIDogMHgwMGYwZmY7XG4gICAgICBjb25zdCBjb3JlQ29sb3IgPSAweGZmZmZmZjtcblxuICAgICAgLy8gVGFwZXJlZCBlbGVjdHJpYyB0cmFpbFxuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBwLnRyYWlsLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIGNvbnN0IHRyID0gcC50cmFpbFtpXTtcbiAgICAgICAgY29uc3QgdHAgPSB0aGlzLnNlZ21lbnRXb3JsZFBvcyh0ci5jb2wsIHRyLnJvdywgdHIuZnJvbURpciwgdHIudG9EaXIsIHRyLnByb2dyZXNzKTtcbiAgICAgICAgY29uc3QgZnJhYyA9IChpICsgMSkgLyAocC50cmFpbC5sZW5ndGggKyAxKTtcbiAgICAgICAgZy5maWxsU3R5bGUobWFpbkNvbG9yLCBmcmFjICogMC41NSk7XG4gICAgICAgIGcuZmlsbENpcmNsZSh0cC54LCB0cC55LCBNYXRoLm1heCgyLjUsIGNzICogMC4xICogZnJhYykpO1xuICAgICAgfVxuXG4gICAgICAvLyBPdXRlciBlbmVyZ3kgaGFsb1xuICAgICAgZy5maWxsU3R5bGUobWFpbkNvbG9yLCAwLjMyKTtcbiAgICAgIGcuZmlsbENpcmNsZShwb3MueCwgcG9zLnksIGNzICogMC4yNCk7XG4gICAgICAvLyBNaWQgYnVyc3RcbiAgICAgIGcuZmlsbFN0eWxlKG1haW5Db2xvciwgMC45NSk7XG4gICAgICBnLmZpbGxDaXJjbGUocG9zLngsIHBvcy55LCBjcyAqIDAuMTMpO1xuICAgICAgLy8gQnJpZ2h0IHdoaXRlIHNwYXJrIGNvcmVcbiAgICAgIGcuZmlsbFN0eWxlKGNvcmVDb2xvciwgMSk7XG4gICAgICBnLmZpbGxDaXJjbGUocG9zLngsIHBvcy55LCBjcyAqIDAuMDY1KTtcbiAgICB9XG5cbiAgICAvLyBBbWJpZW50IGRlY29yYXRpdmUgcHVsc2Ugc3BhcmtzIG9uIFRpdGxlIHNjcmVlbiBzbyB0aGUgd29ybGQgZmVlbHMgYWxpdmUhXG4gICAgaWYgKHRoaXMuaXNUaXRsZU1vZGUpIHtcbiAgICAgIGZvciAoY29uc3Qgbm9kZSBvZiB0aGlzLnNpbS5sZXZlbC5ub2Rlcykge1xuICAgICAgICBpZiAobm9kZS5raW5kID09PSAnaW50ZXJmZXJlbmNlJykgY29udGludWU7XG4gICAgICAgIGNvbnN0IHAgPSB0aGlzLmNlbGxDZW50ZXIobm9kZS5jb2wsIG5vZGUucm93KTtcbiAgICAgICAgY29uc3Qgd2F2ZSA9ICh0aGlzLmFuaW1UaW1lICogMC44ICsgbm9kZS5jb2wgKiAwLjIpICUgMTtcbiAgICAgICAgY29uc3QgY29sID0gbm9kZS5raW5kID09PSAnaGF6YXJkJyB8fCBub2RlLmtpbmQgPT09ICdtb3RvcicgPyAweGZmNWE1ZiA6IDB4MDBmMGZmO1xuICAgICAgICBnLmxpbmVTdHlsZSgyLCBjb2wsICgxIC0gd2F2ZSkgKiAwLjU1KTtcbiAgICAgICAgZy5zdHJva2VDaXJjbGUocC54LCBwLnksIGNzICogKDAuMzUgKyB3YXZlICogMC42NSkpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcHVsc2VXb3JsZFBvcyhwOiBQdWxzZVBhY2tldCk6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSB7XG4gICAgcmV0dXJuIHRoaXMuc2VnbWVudFdvcmxkUG9zKHAuY29sLCBwLnJvdywgcC5mcm9tRGlyLCBwLnRvRGlyLCBwLnByb2dyZXNzKTtcbiAgfVxuXG4gIHByaXZhdGUgc2VnbWVudFdvcmxkUG9zKFxuICAgIGNvbDogbnVtYmVyLFxuICAgIHJvdzogbnVtYmVyLFxuICAgIGZyb21EaXI6IERpcmVjdGlvbiB8IG51bGwsXG4gICAgdG9EaXI6IERpcmVjdGlvbixcbiAgICBwcm9ncmVzczogbnVtYmVyXG4gICk6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSB7XG4gICAgY29uc3QgY2VudGVyID0gdGhpcy5jZWxsQ2VudGVyKGNvbCwgcm93KTtcbiAgICBjb25zdCBoYWxmID0gdGhpcy5jZWxsU2l6ZSAqIDAuNTtcbiAgICBjb25zdCB0ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMSwgcHJvZ3Jlc3MpKTtcblxuICAgIGlmIChmcm9tRGlyID09PSBudWxsKSB7XG4gICAgICAvLyBMZWF2aW5nIGVtaXR0ZXIgY2VudGVyIHRvd2FyZCBlZGdlXG4gICAgICBjb25zdCB1ID0gTWF0aC5tYXgoMCwgKHQgLSAwLjQ1KSAvIDAuNTUpO1xuICAgICAgcmV0dXJuIHtcbiAgICAgICAgeDogY2VudGVyLnggKyBESVJfREVMVEFbdG9EaXJdLmR4ICogaGFsZiAqIHUsXG4gICAgICAgIHk6IGNlbnRlci55ICsgRElSX0RFTFRBW3RvRGlyXS5keSAqIGhhbGYgKiB1LFxuICAgICAgfTtcbiAgICB9XG5cbiAgICBpZiAodCA8IDAuNSkge1xuICAgICAgY29uc3QgdSA9IHQgKiAyO1xuICAgICAgY29uc3Qgc3ggPSBjZW50ZXIueCArIERJUl9ERUxUQVtmcm9tRGlyXS5keCAqIGhhbGY7XG4gICAgICBjb25zdCBzeSA9IGNlbnRlci55ICsgRElSX0RFTFRBW2Zyb21EaXJdLmR5ICogaGFsZjtcbiAgICAgIHJldHVybiB7XG4gICAgICAgIHg6IHN4ICsgKGNlbnRlci54IC0gc3gpICogdSxcbiAgICAgICAgeTogc3kgKyAoY2VudGVyLnkgLSBzeSkgKiB1LFxuICAgICAgfTtcbiAgICB9IGVsc2Uge1xuICAgICAgY29uc3QgdSA9ICh0IC0gMC41KSAqIDI7XG4gICAgICBjb25zdCBleCA9IGNlbnRlci54ICsgRElSX0RFTFRBW3RvRGlyXS5keCAqIGhhbGY7XG4gICAgICBjb25zdCBleSA9IGNlbnRlci55ICsgRElSX0RFTFRBW3RvRGlyXS5keSAqIGhhbGY7XG4gICAgICByZXR1cm4ge1xuICAgICAgICB4OiBjZW50ZXIueCArIChleCAtIGNlbnRlci54KSAqIHUsXG4gICAgICAgIHk6IGNlbnRlci55ICsgKGV5IC0gY2VudGVyLnkpICogdSxcbiAgICAgIH07XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3UmluZ3MoKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMucmluZ0dyYXBoaWNzO1xuICAgIGcuY2xlYXIoKTtcbiAgICBmb3IgKGNvbnN0IHIgb2YgdGhpcy5yaW5ncykge1xuICAgICAgZy5saW5lU3R5bGUoci5saW5lV2lkdGgsIHIuY29sb3IsIHIuYWxwaGEpO1xuICAgICAgZy5zdHJva2VDaXJjbGUoci54LCByLnksIHIucmFkaXVzKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGFuaW1hdGVOb2RlcygpOiB2b2lkIHtcbiAgICBjb25zdCBiYXNlU2NhbGUgPSAodGhpcy5jZWxsU2l6ZSAqIDAuODgpIC8gMjU2O1xuICAgIGZvciAoY29uc3Qgbm9kZSBvZiB0aGlzLnNpbS5sZXZlbC5ub2Rlcykge1xuICAgICAgY29uc3Qgc3ByID0gdGhpcy5ub2RlU3ByaXRlcy5nZXQobm9kZS5pZCk7XG4gICAgICBpZiAoIXNwcikgY29udGludWU7XG4gICAgICBjb25zdCBjZWxsID0gdGhpcy5zaW0uZ3JpZFtub2RlLnJvd11bbm9kZS5jb2xdO1xuICAgICAgaWYgKG5vZGUua2luZCA9PT0gJ2ludGVyZmVyZW5jZScpIHtcbiAgICAgICAgaWYgKGNlbGwuaW50ZXJmZXJlbmNlQ2xlYXJlZCkge1xuICAgICAgICAgIHNwci5zZXRBbHBoYSgwLjIyKTtcbiAgICAgICAgICBzcHIuc2V0U2NhbGUoYmFzZVNjYWxlICogMC44NSk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgc3ByLnNldEFscGhhKDAuOTUpO1xuICAgICAgICAgIHNwci5zZXRSb3RhdGlvbihNYXRoLnNpbih0aGlzLmFuaW1UaW1lICogOSArIG5vZGUuY29sKSAqIDAuMDgpO1xuICAgICAgICAgIHNwci5zZXRTY2FsZShiYXNlU2NhbGUgKiAoMSArIDAuMDQgKiBNYXRoLnNpbih0aGlzLmFuaW1UaW1lICogNykpKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY29uc3QgcHVsc2UgPSAxICsgMC4wMyAqIE1hdGguc2luKHRoaXMuYW5pbVRpbWUgKiAzLjUgKyBub2RlLmNvbCAqIDAuOSk7XG4gICAgICAgIHNwci5zZXRTY2FsZShiYXNlU2NhbGUgKiBwdWxzZSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgLyoqIFJvdGF0ZSBhIHRpbGUgZGlyZWN0bHkgKGFsc28gY2FsbGFibGUgZnJvbSBjbGljay10by1yb3RhdGUpICovXG4gIHJvdGF0ZUF0KGNvbDogbnVtYmVyLCByb3c6IG51bWJlcik6IGJvb2xlYW4ge1xuICAgIGlmICghdGhpcy5zaW0gfHwgdGhpcy5zaW0ucnVubmluZykgcmV0dXJuIGZhbHNlO1xuICAgIGNvbnN0IG9rID0gdGhpcy5zaW0ucm90YXRlQ29uZHVpdChjb2wsIHJvdyk7XG4gICAgaWYgKG9rKSB7XG4gICAgICBnYW1lQXVkaW8ucGxheSgncm90YXRlJyk7XG4gICAgICB0aGlzLmNhbGxiYWNrcz8ub25IdWRVcGRhdGUoKTtcbiAgICB9XG4gICAgcmV0dXJuIG9rO1xuICB9XG5cbiAgLyoqIFByb2dyYW1tYXRpYyBoZWxwZXIgZm9yIHdpbmRvdy5nYW1lICovXG4gIHBsYWNlRXhwbGljaXQoY29sOiBudW1iZXIsIHJvdzogbnVtYmVyLCBraW5kOiBDb25kdWl0S2luZCwgc2hhcGU6IENvbmR1aXRTaGFwZSwgcm90OiBudW1iZXIpOiBib29sZWFuIHtcbiAgICBpZiAoIXRoaXMuc2ltKSByZXR1cm4gZmFsc2U7XG4gICAgY29uc3Qgb2sgPSB0aGlzLnNpbS5wbGFjZUNvbmR1aXQoY29sLCByb3csIGtpbmQsIHNoYXBlLCByb3QpO1xuICAgIGlmIChvaykgdGhpcy5jYWxsYmFja3M/Lm9uSHVkVXBkYXRlKCk7XG4gICAgcmV0dXJuIG9rO1xuICB9XG59XG4iLCAiZXhwb3J0IHR5cGUgRGlyZWN0aW9uID0gJ04nIHwgJ0UnIHwgJ1MnIHwgJ1cnO1xuXG5leHBvcnQgY29uc3QgQUxMX0RJUlM6IERpcmVjdGlvbltdID0gWydOJywgJ0UnLCAnUycsICdXJ107XG5cbmV4cG9ydCBjb25zdCBPUFBPU0lURV9ESVI6IFJlY29yZDxEaXJlY3Rpb24sIERpcmVjdGlvbj4gPSB7XG4gIE46ICdTJyxcbiAgRTogJ1cnLFxuICBTOiAnTicsXG4gIFc6ICdFJyxcbn07XG5cbmV4cG9ydCBjb25zdCBESVJfREVMVEE6IFJlY29yZDxEaXJlY3Rpb24sIHsgZHg6IG51bWJlcjsgZHk6IG51bWJlciB9PiA9IHtcbiAgTjogeyBkeDogMCwgZHk6IC0xIH0sXG4gIEU6IHsgZHg6IDEsIGR5OiAwIH0sXG4gIFM6IHsgZHg6IDAsIGR5OiAxIH0sXG4gIFc6IHsgZHg6IC0xLCBkeTogMCB9LFxufTtcblxuZXhwb3J0IHR5cGUgVG9vbE1vZGUgPSAnbXllbGluJyB8ICdheG9uJyB8ICdqdW5jdGlvbicgfCAncm90YXRlJyB8ICdlcmFzZSc7XG5cbmV4cG9ydCB0eXBlIE5vZGVLaW5kID0gJ2hhemFyZCcgfCAndGVsZW1ldHJ5JyB8ICdtb3RvcicgfCAnY29ydGV4JyB8ICdpbnRlcmZlcmVuY2UnO1xuXG5leHBvcnQgdHlwZSBDb25kdWl0S2luZCA9ICdteWVsaW4nIHwgJ2F4b24nIHwgJ2p1bmN0aW9uJztcblxuLyoqXG4gKiBTaGFwZSBvZiBhIHBsYWNlZCBuZXJ2ZSBjb25kdWl0OlxuICogLSBzdHJhaWdodDogcm90IDAgPT4gRS1XLCByb3QgMSA9PiBOLVNcbiAqIC0gY29ybmVyOiByb3QgMCA9PiBOLUUsIHJvdCAxID0+IEUtUywgcm90IDIgPT4gUy1XLCByb3QgMyA9PiBXLU5cbiAqIC0gdGVlOiByb3QgMCA9PiBOLUUtVywgcm90IDEgPT4gTi1FLVMsIHJvdCAyID0+IEUtUy1XLCByb3QgMyA9PiBTLVctTlxuICogLSBicmlkZ2U6IGluc3VsYXRlZCBjcm9zc292ZXIgKE48LT5TIGluZGVwZW5kZW50IG9mIEU8LT5XKVxuICovXG5leHBvcnQgdHlwZSBDb25kdWl0U2hhcGUgPSAnc3RyYWlnaHQnIHwgJ2Nvcm5lcicgfCAndGVlJyB8ICdicmlkZ2UnO1xuXG5leHBvcnQgaW50ZXJmYWNlIEZpeGVkTm9kZURlZiB7XG4gIGlkOiBzdHJpbmc7XG4gIGtpbmQ6IE5vZGVLaW5kO1xuICBjb2w6IG51bWJlcjtcbiAgcm93OiBudW1iZXI7XG4gIGxhYmVsOiBzdHJpbmc7XG4gIHBvcnRzOiBEaXJlY3Rpb25bXTtcbiAgLyoqIERlbGF5IGluIHNlY29uZHMgYmVmb3JlIGZpcnN0IGJ1cnN0IChmb3IgZW1pdHRlcnMpICovXG4gIHN0YXJ0RGVsYXk/OiBudW1iZXI7XG4gIC8qKiBJbnRlcnZhbCBpbiBzZWNvbmRzIGJldHdlZW4gYnVyc3RzIChmb3IgZW1pdHRlcnMpICovXG4gIGludGVydmFsPzogbnVtYmVyO1xuICAvKiogTnVtYmVyIG9mIHB1bHNlcyB0byBlbWl0IGluIHRoZSBzaW11bGF0aW9uIHRlc3QgKi9cbiAgYnVyc3RDb3VudD86IG51bWJlcjtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBMZXZlbERlZiB7XG4gIGlkOiBudW1iZXI7XG4gIGNvZGU6IHN0cmluZztcbiAgbmFtZTogc3RyaW5nO1xuICBoaW50OiBzdHJpbmc7XG4gIGNvbHM6IG51bWJlcjtcbiAgcm93czogbnVtYmVyO1xuICBtYXhSZWZsZXhNczogbnVtYmVyO1xuICBtYXhDb3J0ZXhNczogbnVtYmVyO1xuICBidWRnZXQ6IFJlY29yZDxDb25kdWl0S2luZCwgbnVtYmVyPjtcbiAgbm9kZXM6IEZpeGVkTm9kZURlZltdO1xuICAvKiogT3B0aW9uYWwgcHJlLXBsYWNlZCBzdGFydGVyIGNvbmR1aXRzIGZvciBsZXZlbCAxIG9uYm9hcmRpbmcgKi9cbiAgcHJlc2V0Q29uZHVpdHM/OiBBcnJheTx7XG4gICAgY29sOiBudW1iZXI7XG4gICAgcm93OiBudW1iZXI7XG4gICAga2luZDogQ29uZHVpdEtpbmQ7XG4gICAgc2hhcGU6IENvbmR1aXRTaGFwZTtcbiAgICByb3Q6IG51bWJlcjtcbiAgfT47XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgR3JpZENlbGwge1xuICBjb2w6IG51bWJlcjtcbiAgcm93OiBudW1iZXI7XG4gIGZpeGVkTm9kZTogRml4ZWROb2RlRGVmIHwgbnVsbDtcbiAgY29uZHVpdDoge1xuICAgIGtpbmQ6IENvbmR1aXRLaW5kO1xuICAgIHNoYXBlOiBDb25kdWl0U2hhcGU7XG4gICAgcm90OiBudW1iZXI7IC8vIDAuLjNcbiAgfSB8IG51bGw7XG4gIC8qKiBSdW50aW1lIGludGVyZmVyZW5jZSBzdGF0ZSAodHJ1ZSBpZiBhbiBhY3RpdmUgaW50ZXJmZXJlbmNlIG5vZGUgaXMgaGVyZSBvciBhZGphY2VudCkgKi9cbiAgaW50ZXJmZXJlbmNlQ2xlYXJlZDogYm9vbGVhbjtcbiAgLyoqIFJ1bnRpbWUgcHVsc2UgY29uZ2VzdGlvbiB0cmFja2luZyAqL1xuICBhY3RpdmVQdWxzZXM6IG51bWJlcjtcbiAgcmVmcmFjdG9yeVRpbWVyOiBudW1iZXI7XG4gIGJvdHRsZW5lY2tGbGFzaDogbnVtYmVyO1xuICBsYXN0U2lnbmFsS2luZDogJ2hhemFyZCcgfCAndGVsZW1ldHJ5JyB8IG51bGw7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgUHVsc2VQYWNrZXQge1xuICBpZDogbnVtYmVyO1xuICBraW5kOiAnaGF6YXJkJyB8ICd0ZWxlbWV0cnknO1xuICBzb3VyY2VJZDogc3RyaW5nO1xuICBjb2w6IG51bWJlcjtcbiAgcm93OiBudW1iZXI7XG4gIGZyb21EaXI6IERpcmVjdGlvbiB8IG51bGw7XG4gIHRvRGlyOiBEaXJlY3Rpb247XG4gIHByb2dyZXNzOiBudW1iZXI7IC8vIDAuLjEgYWNyb3NzIGN1cnJlbnQgdGlsZVxuICBzcGVlZFRpbGVzUGVyU2VjOiBudW1iZXI7XG4gIGVsYXBzZWRNczogbnVtYmVyO1xuICBib3R0bGVuZWNrZWQ6IGJvb2xlYW47XG4gIHF1ZXVlZDogYm9vbGVhbjtcbiAgcXVldWVUaW1lcjogbnVtYmVyO1xuICBkb25lOiBib29sZWFuO1xuICB0cmFpbDogQXJyYXk8eyBjb2w6IG51bWJlcjsgcm93OiBudW1iZXI7IHByb2dyZXNzOiBudW1iZXI7IGZyb21EaXI6IERpcmVjdGlvbiB8IG51bGw7IHRvRGlyOiBEaXJlY3Rpb24gfT47XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgU2ltRXZlbnQge1xuICB0eXBlOlxuICAgIHwgJ2VtaXQnXG4gICAgfCAncmVmbGV4X3NuYXAnXG4gICAgfCAncmVmbGV4X2xhdGUnXG4gICAgfCAndGlzc3VlX2J1cm4nXG4gICAgfCAnY29ydGV4X2xvY2snXG4gICAgfCAnY29ydGV4X2RlbGF5ZWQnXG4gICAgfCAnaW50ZXJmZXJlbmNlX2NsZWFyZWQnXG4gICAgfCAnYm90dGxlbmVjaydcbiAgICB8ICdjb21wbGV0ZSdcbiAgICB8ICdmYWlsJztcbiAgY29sOiBudW1iZXI7XG4gIHJvdzogbnVtYmVyO1xuICB0ZXh0Pzogc3RyaW5nO1xuICB2YWx1ZU1zPzogbnVtYmVyO1xuICByZWFzb24/OiBzdHJpbmc7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgU2ltU25hcHNob3Qge1xuICBydW5uaW5nOiBib29sZWFuO1xuICBmaW5pc2hlZDogYm9vbGVhbjtcbiAgdmljdG9yeTogYm9vbGVhbjtcbiAgZmFpbFJlYXNvbjogc3RyaW5nO1xuICB0aXNzdWVJbnRlZ3JpdHk6IG51bWJlcjtcbiAgcGVha1JlZmxleE1zOiBudW1iZXI7XG4gIHJlZmxleERlbGl2ZXJlZDogbnVtYmVyO1xuICByZWZsZXhFeHBlY3RlZDogbnVtYmVyO1xuICBjb3J0ZXhEZWxpdmVyZWQ6IG51bWJlcjtcbiAgY29ydGV4RXhwZWN0ZWQ6IG51bWJlcjtcbiAgYm90dGxlbmVja0NvdW50OiBudW1iZXI7XG4gIGZpbmVNb3RvclVubG9ja2VkOiBib29sZWFuO1xuICBzY29yZTogbnVtYmVyO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIFNhdmVEYXRhIHtcbiAgc2NoZW1hVmVyc2lvbjogbnVtYmVyO1xuICB1bmxvY2tlZExldmVsOiBudW1iZXI7XG4gIGNvbXBsZXRlZExldmVsczogbnVtYmVyW107XG4gIGJlc3RTY29yZXM6IFJlY29yZDxudW1iZXIsIG51bWJlcj47XG4gIGJlc3RSZWZsZXhNczogUmVjb3JkPG51bWJlciwgbnVtYmVyPjtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBHYW1lSGFuZGxlIHtcbiAgc3RhdGU6IHtcbiAgICBzY3JlZW46ICd0aXRsZScgfCAncGxheWluZycgfCAnZ2FtZW92ZXInO1xuICAgIGxldmVsSW5kZXg6IG51bWJlcjtcbiAgICBsZXZlbE5hbWU6IHN0cmluZztcbiAgICBzY29yZTogbnVtYmVyO1xuICAgIGxpdmVzOiBudW1iZXI7XG4gICAgdGlzc3VlSW50ZWdyaXR5OiBudW1iZXI7XG4gICAgcnVubmluZzogYm9vbGVhbjtcbiAgICB0b29sOiBUb29sTW9kZTtcbiAgICBidWRnZXRMZWZ0OiBSZWNvcmQ8Q29uZHVpdEtpbmQsIG51bWJlcj47XG4gICAgcGxheWVyOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH07XG4gIH07XG4gIHNpbShzZWNvbmRzOiBudW1iZXIpOiB2b2lkO1xuICBwYXVzZSgpOiB2b2lkO1xuICByZXN1bWUoKTogdm9pZDtcbiAgbG9hZExldmVsKGluZGV4OiBudW1iZXIpOiB2b2lkO1xuICBydW5TaW11bGF0aW9uKCk6IHZvaWQ7XG4gIHN0b3BTaW11bGF0aW9uKCk6IHZvaWQ7XG4gIHNlbGVjdFRvb2wodG9vbDogVG9vbE1vZGUpOiB2b2lkO1xuICBwbGFjZUNvbmR1aXQoY29sOiBudW1iZXIsIHJvdzogbnVtYmVyLCBraW5kOiBDb25kdWl0S2luZCwgc2hhcGU6IENvbmR1aXRTaGFwZSwgcm90OiBudW1iZXIpOiBib29sZWFuO1xufVxuXG5kZWNsYXJlIGdsb2JhbCB7XG4gIGludGVyZmFjZSBXaW5kb3cge1xuICAgIGdhbWU/OiBHYW1lSGFuZGxlO1xuICB9XG59XG4iLCAiaW1wb3J0IHtcbiAgQUxMX0RJUlMsXG4gIENvbmR1aXRLaW5kLFxuICBDb25kdWl0U2hhcGUsXG4gIERJUl9ERUxUQSxcbiAgRGlyZWN0aW9uLFxuICBHcmlkQ2VsbCxcbiAgTGV2ZWxEZWYsXG4gIE9QUE9TSVRFX0RJUixcbiAgUHVsc2VQYWNrZXQsXG4gIFNpbUV2ZW50LFxuICBTaW1TbmFwc2hvdCxcbn0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBDT05EVUlUX0xBVEVOQ1lfTVM6IFJlY29yZDxDb25kdWl0S2luZCwgbnVtYmVyPiA9IHtcbiAgbXllbGluOiAyLFxuICBqdW5jdGlvbjogMyxcbiAgYXhvbjogNSxcbn07XG5cbmV4cG9ydCBjb25zdCBDT05EVUlUX1NQRUVEX1RQUzogUmVjb3JkPENvbmR1aXRLaW5kLCBudW1iZXI+ID0ge1xuICBteWVsaW46IDUuOCxcbiAganVuY3Rpb246IDQuMixcbiAgYXhvbjogMi43LFxufTtcblxuZXhwb3J0IGZ1bmN0aW9uIGdldENvbmR1aXRQb3J0cyhzaGFwZTogQ29uZHVpdFNoYXBlLCByb3Q6IG51bWJlcik6IERpcmVjdGlvbltdIHtcbiAgY29uc3QgciA9ICgocm90ICUgNCkgKyA0KSAlIDQ7XG4gIHN3aXRjaCAoc2hhcGUpIHtcbiAgICBjYXNlICdzdHJhaWdodCc6XG4gICAgICByZXR1cm4gciAlIDIgPT09IDAgPyBbJ0UnLCAnVyddIDogWydOJywgJ1MnXTtcbiAgICBjYXNlICdjb3JuZXInOlxuICAgICAgaWYgKHIgPT09IDApIHJldHVybiBbJ04nLCAnRSddO1xuICAgICAgaWYgKHIgPT09IDEpIHJldHVybiBbJ0UnLCAnUyddO1xuICAgICAgaWYgKHIgPT09IDIpIHJldHVybiBbJ1MnLCAnVyddO1xuICAgICAgcmV0dXJuIFsnVycsICdOJ107XG4gICAgY2FzZSAndGVlJzpcbiAgICAgIGlmIChyID09PSAwKSByZXR1cm4gWydOJywgJ0UnLCAnVyddO1xuICAgICAgaWYgKHIgPT09IDEpIHJldHVybiBbJ04nLCAnRScsICdTJ107XG4gICAgICBpZiAociA9PT0gMikgcmV0dXJuIFsnRScsICdTJywgJ1cnXTtcbiAgICAgIHJldHVybiBbJ1MnLCAnVycsICdOJ107XG4gICAgY2FzZSAnYnJpZGdlJzpcbiAgICAgIHJldHVybiBbJ04nLCAnRScsICdTJywgJ1cnXTtcbiAgfVxufVxuXG5leHBvcnQgZnVuY3Rpb24gZ2V0Q2VsbFBvcnRzKGNlbGw6IEdyaWRDZWxsKTogRGlyZWN0aW9uW10ge1xuICBpZiAoY2VsbC5maXhlZE5vZGUpIHJldHVybiBjZWxsLmZpeGVkTm9kZS5wb3J0cztcbiAgaWYgKGNlbGwuY29uZHVpdCkgcmV0dXJuIGdldENvbmR1aXRQb3J0cyhjZWxsLmNvbmR1aXQuc2hhcGUsIGNlbGwuY29uZHVpdC5yb3QpO1xuICByZXR1cm4gW107XG59XG5cbi8qKlxuICogR2l2ZW4gYSBzaWduYWwgZW50ZXJpbmcgYGNlbGxgIGZyb20gYGVudHJ5RGlyYCAodGhlIHNpZGUgb2YgdGhlIGNlbGwgaXQgYXJyaXZlZCBvbiksXG4gKiByZXR1cm4gYWxsIHZhbGlkIGV4aXQgZGlyZWN0aW9ucyBvdXQgb2YgYGNlbGxgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gZ2V0RXhpdERpcnMoY2VsbDogR3JpZENlbGwsIGVudHJ5RGlyOiBEaXJlY3Rpb24pOiBEaXJlY3Rpb25bXSB7XG4gIGlmIChjZWxsLmZpeGVkTm9kZSkge1xuICAgIHJldHVybiBbXTtcbiAgfVxuICBpZiAoIWNlbGwuY29uZHVpdCkgcmV0dXJuIFtdO1xuICBpZiAoY2VsbC5jb25kdWl0LnNoYXBlID09PSAnYnJpZGdlJykge1xuICAgIC8vIEluc3VsYXRlZCBjcm9zc292ZXI6IHN0cmFpZ2h0IGFjcm9zcyBvbmx5IVxuICAgIHJldHVybiBbT1BQT1NJVEVfRElSW2VudHJ5RGlyXV07XG4gIH1cbiAgY29uc3QgcG9ydHMgPSBnZXRDb25kdWl0UG9ydHMoY2VsbC5jb25kdWl0LnNoYXBlLCBjZWxsLmNvbmR1aXQucm90KTtcbiAgaWYgKCFwb3J0cy5pbmNsdWRlcyhlbnRyeURpcikpIHJldHVybiBbXTtcbiAgcmV0dXJuIHBvcnRzLmZpbHRlcigoZCkgPT4gZCAhPT0gZW50cnlEaXIpO1xufVxuXG4vKiogQ3ljbGUgdGhyb3VnaCB1c2VmdWwgb3JpZW50YXRpb25zIG9uIHNpbmdsZSBjbGljayBmb3IgaW50dWl0aXZlIHBsYWNlbWVudCAqL1xuY29uc3QgU1RSQUlHSFRfQ09STkVSX0NZQ0xFOiBBcnJheTx7IHNoYXBlOiBDb25kdWl0U2hhcGU7IHJvdDogbnVtYmVyIH0+ID0gW1xuICB7IHNoYXBlOiAnc3RyYWlnaHQnLCByb3Q6IDAgfSxcbiAgeyBzaGFwZTogJ3N0cmFpZ2h0Jywgcm90OiAxIH0sXG4gIHsgc2hhcGU6ICdjb3JuZXInLCByb3Q6IDAgfSxcbiAgeyBzaGFwZTogJ2Nvcm5lcicsIHJvdDogMSB9LFxuICB7IHNoYXBlOiAnY29ybmVyJywgcm90OiAyIH0sXG4gIHsgc2hhcGU6ICdjb3JuZXInLCByb3Q6IDMgfSxcbl07XG5cbmNvbnN0IEpVTkNUSU9OX0NZQ0xFOiBBcnJheTx7IHNoYXBlOiBDb25kdWl0U2hhcGU7IHJvdDogbnVtYmVyIH0+ID0gW1xuICB7IHNoYXBlOiAnYnJpZGdlJywgcm90OiAwIH0sXG4gIHsgc2hhcGU6ICd0ZWUnLCByb3Q6IDAgfSxcbiAgeyBzaGFwZTogJ3RlZScsIHJvdDogMSB9LFxuICB7IHNoYXBlOiAndGVlJywgcm90OiAyIH0sXG4gIHsgc2hhcGU6ICd0ZWUnLCByb3Q6IDMgfSxcbl07XG5cbmV4cG9ydCBmdW5jdGlvbiBuZXh0Q3ljbGVPcmllbnRhdGlvbihcbiAga2luZDogQ29uZHVpdEtpbmQsXG4gIHNoYXBlOiBDb25kdWl0U2hhcGUsXG4gIHJvdDogbnVtYmVyXG4pOiB7IHNoYXBlOiBDb25kdWl0U2hhcGU7IHJvdDogbnVtYmVyIH0ge1xuICBjb25zdCBsaXN0ID0ga2luZCA9PT0gJ2p1bmN0aW9uJyA/IEpVTkNUSU9OX0NZQ0xFIDogU1RSQUlHSFRfQ09STkVSX0NZQ0xFO1xuICBjb25zdCBpZHggPSBsaXN0LmZpbmRJbmRleCgoaXRlbSkgPT4gaXRlbS5zaGFwZSA9PT0gc2hhcGUgJiYgaXRlbS5yb3QgPT09IChzaGFwZSA9PT0gJ3N0cmFpZ2h0JyA/IHJvdCAlIDIgOiByb3QgJSA0KSk7XG4gIHJldHVybiBsaXN0WyhpZHggKyAxKSAlIGxpc3QubGVuZ3RoXTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHNoYXBlRnJvbVR3b0RpcnMoZDE6IERpcmVjdGlvbiwgZDI6IERpcmVjdGlvbik6IHsgc2hhcGU6IENvbmR1aXRTaGFwZTsgcm90OiBudW1iZXIgfSB7XG4gIGlmIChPUFBPU0lURV9ESVJbZDFdID09PSBkMikge1xuICAgIHJldHVybiB7IHNoYXBlOiAnc3RyYWlnaHQnLCByb3Q6IGQxID09PSAnTicgfHwgZDEgPT09ICdTJyA/IDEgOiAwIH07XG4gIH1cbiAgY29uc3QgcGFpciA9IG5ldyBTZXQ8RGlyZWN0aW9uPihbZDEsIGQyXSk7XG4gIGlmIChwYWlyLmhhcygnTicpICYmIHBhaXIuaGFzKCdFJykpIHJldHVybiB7IHNoYXBlOiAnY29ybmVyJywgcm90OiAwIH07XG4gIGlmIChwYWlyLmhhcygnRScpICYmIHBhaXIuaGFzKCdTJykpIHJldHVybiB7IHNoYXBlOiAnY29ybmVyJywgcm90OiAxIH07XG4gIGlmIChwYWlyLmhhcygnUycpICYmIHBhaXIuaGFzKCdXJykpIHJldHVybiB7IHNoYXBlOiAnY29ybmVyJywgcm90OiAyIH07XG4gIHJldHVybiB7IHNoYXBlOiAnY29ybmVyJywgcm90OiAzIH07XG59XG5cbmludGVyZmFjZSBFbWl0dGVyVHJhY2tlciB7XG4gIG5vZGVJZDogc3RyaW5nO1xuICBraW5kOiAnaGF6YXJkJyB8ICd0ZWxlbWV0cnknO1xuICBjb2w6IG51bWJlcjtcbiAgcm93OiBudW1iZXI7XG4gIHRpbWVyOiBudW1iZXI7XG4gIGludGVydmFsOiBudW1iZXI7XG4gIGVtaXR0ZWQ6IG51bWJlcjtcbiAgYnVyc3RDb3VudDogbnVtYmVyO1xufVxuXG5leHBvcnQgY2xhc3MgQ2lyY3VpdFNpbXVsYXRpb24ge1xuICBwdWJsaWMgbGV2ZWw6IExldmVsRGVmO1xuICBwdWJsaWMgZ3JpZDogR3JpZENlbGxbXVtdID0gW107XG4gIHB1YmxpYyBidWRnZXRMZWZ0OiBSZWNvcmQ8Q29uZHVpdEtpbmQsIG51bWJlcj4gPSB7IG15ZWxpbjogMCwgYXhvbjogMCwganVuY3Rpb246IDAgfTtcbiAgcHVibGljIHB1bHNlczogUHVsc2VQYWNrZXRbXSA9IFtdO1xuICBwdWJsaWMgcnVubmluZyA9IGZhbHNlO1xuICBwdWJsaWMgZmluaXNoZWQgPSBmYWxzZTtcbiAgcHVibGljIHZpY3RvcnkgPSBmYWxzZTtcbiAgcHVibGljIGZhaWxSZWFzb24gPSAnJztcbiAgcHVibGljIHRpc3N1ZUludGVncml0eSA9IDEwMDtcbiAgcHVibGljIHBlYWtSZWZsZXhNcyA9IDA7XG4gIHB1YmxpYyByZWZsZXhEZWxpdmVyZWQgPSAwO1xuICBwdWJsaWMgcmVmbGV4RXhwZWN0ZWQgPSAwO1xuICBwdWJsaWMgY29ydGV4RGVsaXZlcmVkID0gMDtcbiAgcHVibGljIGNvcnRleEV4cGVjdGVkID0gMDtcbiAgcHVibGljIGJvdHRsZW5lY2tDb3VudCA9IDA7XG4gIHB1YmxpYyBmaW5lTW90b3JVbmxvY2tlZCA9IGZhbHNlO1xuICBwdWJsaWMgc2NvcmUgPSAwO1xuICBwdWJsaWMgc2ltVGltZSA9IDA7XG5cbiAgcHJpdmF0ZSBuZXh0UHVsc2VJZCA9IDE7XG4gIHByaXZhdGUgZW1pdHRlcnM6IEVtaXR0ZXJUcmFja2VyW10gPSBbXTtcblxuICBjb25zdHJ1Y3RvcihsZXZlbDogTGV2ZWxEZWYpIHtcbiAgICB0aGlzLmxldmVsID0gbGV2ZWw7XG4gICAgdGhpcy5sb2FkTGV2ZWwobGV2ZWwpO1xuICB9XG5cbiAgbG9hZExldmVsKGxldmVsOiBMZXZlbERlZik6IHZvaWQge1xuICAgIHRoaXMubGV2ZWwgPSBsZXZlbDtcbiAgICB0aGlzLmJ1ZGdldExlZnQgPSB7IC4uLmxldmVsLmJ1ZGdldCB9O1xuICAgIHRoaXMuZ3JpZCA9IFtdO1xuICAgIGZvciAobGV0IHIgPSAwOyByIDwgbGV2ZWwucm93czsgcisrKSB7XG4gICAgICBjb25zdCByb3dDZWxsczogR3JpZENlbGxbXSA9IFtdO1xuICAgICAgZm9yIChsZXQgYyA9IDA7IGMgPCBsZXZlbC5jb2xzOyBjKyspIHtcbiAgICAgICAgcm93Q2VsbHMucHVzaCh7XG4gICAgICAgICAgY29sOiBjLFxuICAgICAgICAgIHJvdzogcixcbiAgICAgICAgICBmaXhlZE5vZGU6IG51bGwsXG4gICAgICAgICAgY29uZHVpdDogbnVsbCxcbiAgICAgICAgICBpbnRlcmZlcmVuY2VDbGVhcmVkOiBmYWxzZSxcbiAgICAgICAgICBhY3RpdmVQdWxzZXM6IDAsXG4gICAgICAgICAgcmVmcmFjdG9yeVRpbWVyOiAwLFxuICAgICAgICAgIGJvdHRsZW5lY2tGbGFzaDogMCxcbiAgICAgICAgICBsYXN0U2lnbmFsS2luZDogbnVsbCxcbiAgICAgICAgfSk7XG4gICAgICB9XG4gICAgICB0aGlzLmdyaWQucHVzaChyb3dDZWxscyk7XG4gICAgfVxuXG4gICAgZm9yIChjb25zdCBub2RlIG9mIGxldmVsLm5vZGVzKSB7XG4gICAgICBpZiAodGhpcy5pbkJvdW5kcyhub2RlLmNvbCwgbm9kZS5yb3cpKSB7XG4gICAgICAgIHRoaXMuZ3JpZFtub2RlLnJvd11bbm9kZS5jb2xdLmZpeGVkTm9kZSA9IG5vZGU7XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKGxldmVsLnByZXNldENvbmR1aXRzKSB7XG4gICAgICBmb3IgKGNvbnN0IHAgb2YgbGV2ZWwucHJlc2V0Q29uZHVpdHMpIHtcbiAgICAgICAgaWYgKHRoaXMuaW5Cb3VuZHMocC5jb2wsIHAucm93KSAmJiAhdGhpcy5ncmlkW3Aucm93XVtwLmNvbF0uZml4ZWROb2RlKSB7XG4gICAgICAgICAgdGhpcy5ncmlkW3Aucm93XVtwLmNvbF0uY29uZHVpdCA9IHsga2luZDogcC5raW5kLCBzaGFwZTogcC5zaGFwZSwgcm90OiBwLnJvdCB9O1xuICAgICAgICAgIHRoaXMuYnVkZ2V0TGVmdFtwLmtpbmRdID0gTWF0aC5tYXgoMCwgdGhpcy5idWRnZXRMZWZ0W3Aua2luZF0gLSAxKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMucmVzZXRTaW11bGF0aW9uU3RhdGUoKTtcbiAgfVxuXG4gIGNsZWFyQWxsQ29uZHVpdHMoKTogdm9pZCB7XG4gICAgdGhpcy5zdG9wU2ltdWxhdGlvbigpO1xuICAgIHRoaXMuYnVkZ2V0TGVmdCA9IHsgLi4udGhpcy5sZXZlbC5idWRnZXQgfTtcbiAgICBmb3IgKGxldCByID0gMDsgciA8IHRoaXMubGV2ZWwucm93czsgcisrKSB7XG4gICAgICBmb3IgKGxldCBjID0gMDsgYyA8IHRoaXMubGV2ZWwuY29sczsgYysrKSB7XG4gICAgICAgIHRoaXMuZ3JpZFtyXVtjXS5jb25kdWl0ID0gbnVsbDtcbiAgICAgICAgdGhpcy5ncmlkW3JdW2NdLmxhc3RTaWduYWxLaW5kID0gbnVsbDtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBpbkJvdW5kcyhjb2w6IG51bWJlciwgcm93OiBudW1iZXIpOiBib29sZWFuIHtcbiAgICByZXR1cm4gY29sID49IDAgJiYgY29sIDwgdGhpcy5sZXZlbC5jb2xzICYmIHJvdyA+PSAwICYmIHJvdyA8IHRoaXMubGV2ZWwucm93cztcbiAgfVxuXG4gIGdldENlbGwoY29sOiBudW1iZXIsIHJvdzogbnVtYmVyKTogR3JpZENlbGwgfCBudWxsIHtcbiAgICByZXR1cm4gdGhpcy5pbkJvdW5kcyhjb2wsIHJvdykgPyB0aGlzLmdyaWRbcm93XVtjb2xdIDogbnVsbDtcbiAgfVxuXG4gIGlzQ2VsbEludGVyZmVyZWQoY29sOiBudW1iZXIsIHJvdzogbnVtYmVyKTogYm9vbGVhbiB7XG4gICAgZm9yIChjb25zdCBub2RlIG9mIHRoaXMubGV2ZWwubm9kZXMpIHtcbiAgICAgIGlmIChub2RlLmtpbmQgIT09ICdpbnRlcmZlcmVuY2UnKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IGljZWxsID0gdGhpcy5ncmlkW25vZGUucm93XVtub2RlLmNvbF07XG4gICAgICBpZiAoaWNlbGwuaW50ZXJmZXJlbmNlQ2xlYXJlZCkgY29udGludWU7XG4gICAgICBjb25zdCBkaXN0ID0gTWF0aC5hYnMobm9kZS5jb2wgLSBjb2wpICsgTWF0aC5hYnMobm9kZS5yb3cgLSByb3cpO1xuICAgICAgaWYgKGRpc3QgPD0gMSkgcmV0dXJuIHRydWU7XG4gICAgfVxuICAgIHJldHVybiBmYWxzZTtcbiAgfVxuXG4gIC8qKiBQaWNrIGFuIGludGVsbGlnZW50IGRlZmF1bHQgc2hhcGUgYmFzZWQgb24gbmVpZ2hib3Jpbmcgb3BlbiBwb3J0cyAqL1xuICBwaWNrU21hcnRQbGFjZW1lbnQoY29sOiBudW1iZXIsIHJvdzogbnVtYmVyLCBraW5kOiBDb25kdWl0S2luZCk6IHsgc2hhcGU6IENvbmR1aXRTaGFwZTsgcm90OiBudW1iZXIgfSB7XG4gICAgaWYgKGtpbmQgPT09ICdqdW5jdGlvbicpIHtcbiAgICAgIHJldHVybiB7IHNoYXBlOiAnYnJpZGdlJywgcm90OiAwIH07XG4gICAgfVxuICAgIGNvbnN0IG9wZW5OZWlnaGJvcnM6IERpcmVjdGlvbltdID0gW107XG4gICAgZm9yIChjb25zdCBkIG9mIEFMTF9ESVJTKSB7XG4gICAgICBjb25zdCBuYyA9IGNvbCArIERJUl9ERUxUQVtkXS5keDtcbiAgICAgIGNvbnN0IG5yID0gcm93ICsgRElSX0RFTFRBW2RdLmR5O1xuICAgICAgY29uc3QgbmVpZ2hib3IgPSB0aGlzLmdldENlbGwobmMsIG5yKTtcbiAgICAgIGlmICghbmVpZ2hib3IpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgblBvcnRzID0gZ2V0Q2VsbFBvcnRzKG5laWdoYm9yKTtcbiAgICAgIGlmIChuUG9ydHMuaW5jbHVkZXMoT1BQT1NJVEVfRElSW2RdKSkge1xuICAgICAgICBvcGVuTmVpZ2hib3JzLnB1c2goZCk7XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChvcGVuTmVpZ2hib3JzLmxlbmd0aCA+PSAyKSB7XG4gICAgICByZXR1cm4gc2hhcGVGcm9tVHdvRGlycyhvcGVuTmVpZ2hib3JzWzBdLCBvcGVuTmVpZ2hib3JzWzFdKTtcbiAgICB9XG4gICAgaWYgKG9wZW5OZWlnaGJvcnMubGVuZ3RoID09PSAxKSB7XG4gICAgICBjb25zdCBkID0gb3Blbk5laWdoYm9yc1swXTtcbiAgICAgIHJldHVybiB7IHNoYXBlOiAnc3RyYWlnaHQnLCByb3Q6IGQgPT09ICdOJyB8fCBkID09PSAnUycgPyAxIDogMCB9O1xuICAgIH1cbiAgICByZXR1cm4geyBzaGFwZTogJ3N0cmFpZ2h0Jywgcm90OiAwIH07XG4gIH1cblxuICBwbGFjZUNvbmR1aXQoY29sOiBudW1iZXIsIHJvdzogbnVtYmVyLCBraW5kOiBDb25kdWl0S2luZCwgc2hhcGU/OiBDb25kdWl0U2hhcGUsIHJvdD86IG51bWJlcik6IGJvb2xlYW4ge1xuICAgIGlmICh0aGlzLnJ1bm5pbmcpIHJldHVybiBmYWxzZTtcbiAgICBjb25zdCBjZWxsID0gdGhpcy5nZXRDZWxsKGNvbCwgcm93KTtcbiAgICBpZiAoIWNlbGwgfHwgY2VsbC5maXhlZE5vZGUpIHJldHVybiBmYWxzZTtcblxuICAgIGlmIChjZWxsLmNvbmR1aXQpIHtcbiAgICAgIC8vIElmIHNhbWUga2luZCBhbmQgbm8gZXhwbGljaXQgc2hhcGUsIHJvdGF0ZS9jeWNsZSBpdFxuICAgICAgaWYgKGNlbGwuY29uZHVpdC5raW5kID09PSBraW5kICYmIHNoYXBlID09PSB1bmRlZmluZWQpIHtcbiAgICAgICAgY29uc3QgbmV4dCA9IG5leHRDeWNsZU9yaWVudGF0aW9uKGtpbmQsIGNlbGwuY29uZHVpdC5zaGFwZSwgY2VsbC5jb25kdWl0LnJvdCk7XG4gICAgICAgIGNlbGwuY29uZHVpdC5zaGFwZSA9IG5leHQuc2hhcGU7XG4gICAgICAgIGNlbGwuY29uZHVpdC5yb3QgPSBuZXh0LnJvdDtcbiAgICAgICAgcmV0dXJuIHRydWU7XG4gICAgICB9XG4gICAgICAvLyBSZXBsYWNlIGV4aXN0aW5nIGNvbmR1aXQga2luZCAocmVmdW5kIG9sZCwgc3BlbmQgbmV3KVxuICAgICAgaWYgKGNlbGwuY29uZHVpdC5raW5kICE9PSBraW5kKSB7XG4gICAgICAgIGlmICh0aGlzLmJ1ZGdldExlZnRba2luZF0gPD0gMCkgcmV0dXJuIGZhbHNlO1xuICAgICAgICB0aGlzLmJ1ZGdldExlZnRbY2VsbC5jb25kdWl0LmtpbmRdKys7XG4gICAgICAgIHRoaXMuYnVkZ2V0TGVmdFtraW5kXS0tO1xuICAgICAgICBjb25zdCBjaG9zZW4gPVxuICAgICAgICAgIHNoYXBlICE9PSB1bmRlZmluZWQgJiYgcm90ICE9PSB1bmRlZmluZWRcbiAgICAgICAgICAgID8geyBzaGFwZSwgcm90IH1cbiAgICAgICAgICAgIDoga2luZCA9PT0gJ2p1bmN0aW9uJ1xuICAgICAgICAgICAgICA/IHsgc2hhcGU6ICdicmlkZ2UnIGFzIENvbmR1aXRTaGFwZSwgcm90OiAwIH1cbiAgICAgICAgICAgICAgOiB7IHNoYXBlOiBjZWxsLmNvbmR1aXQuc2hhcGUgPT09ICdicmlkZ2UnIHx8IGNlbGwuY29uZHVpdC5zaGFwZSA9PT0gJ3RlZScgPyAnc3RyYWlnaHQnIDogY2VsbC5jb25kdWl0LnNoYXBlLCByb3Q6IGNlbGwuY29uZHVpdC5yb3QgfTtcbiAgICAgICAgY2VsbC5jb25kdWl0ID0geyBraW5kLCBzaGFwZTogY2hvc2VuLnNoYXBlLCByb3Q6IGNob3Nlbi5yb3QgfTtcbiAgICAgICAgcmV0dXJuIHRydWU7XG4gICAgICB9XG4gICAgICBpZiAoc2hhcGUgIT09IHVuZGVmaW5lZCAmJiByb3QgIT09IHVuZGVmaW5lZCkge1xuICAgICAgICBjZWxsLmNvbmR1aXQuc2hhcGUgPSBzaGFwZTtcbiAgICAgICAgY2VsbC5jb25kdWl0LnJvdCA9IHJvdDtcbiAgICAgICAgcmV0dXJuIHRydWU7XG4gICAgICB9XG4gICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuYnVkZ2V0TGVmdFtraW5kXSA8PSAwKSByZXR1cm4gZmFsc2U7XG4gICAgY29uc3QgY2hvc2VuID0gc2hhcGUgIT09IHVuZGVmaW5lZCAmJiByb3QgIT09IHVuZGVmaW5lZCA/IHsgc2hhcGUsIHJvdCB9IDogdGhpcy5waWNrU21hcnRQbGFjZW1lbnQoY29sLCByb3csIGtpbmQpO1xuICAgIGNlbGwuY29uZHVpdCA9IHsga2luZCwgc2hhcGU6IGNob3Nlbi5zaGFwZSwgcm90OiBjaG9zZW4ucm90IH07XG4gICAgdGhpcy5idWRnZXRMZWZ0W2tpbmRdLS07XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICByb3RhdGVDb25kdWl0KGNvbDogbnVtYmVyLCByb3c6IG51bWJlcik6IGJvb2xlYW4ge1xuICAgIGlmICh0aGlzLnJ1bm5pbmcpIHJldHVybiBmYWxzZTtcbiAgICBjb25zdCBjZWxsID0gdGhpcy5nZXRDZWxsKGNvbCwgcm93KTtcbiAgICBpZiAoIWNlbGwgfHwgIWNlbGwuY29uZHVpdCkgcmV0dXJuIGZhbHNlO1xuICAgIGNvbnN0IG5leHQgPSBuZXh0Q3ljbGVPcmllbnRhdGlvbihjZWxsLmNvbmR1aXQua2luZCwgY2VsbC5jb25kdWl0LnNoYXBlLCBjZWxsLmNvbmR1aXQucm90KTtcbiAgICBjZWxsLmNvbmR1aXQuc2hhcGUgPSBuZXh0LnNoYXBlO1xuICAgIGNlbGwuY29uZHVpdC5yb3QgPSBuZXh0LnJvdDtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIGVyYXNlQ29uZHVpdChjb2w6IG51bWJlciwgcm93OiBudW1iZXIpOiBib29sZWFuIHtcbiAgICBpZiAodGhpcy5ydW5uaW5nKSByZXR1cm4gZmFsc2U7XG4gICAgY29uc3QgY2VsbCA9IHRoaXMuZ2V0Q2VsbChjb2wsIHJvdyk7XG4gICAgaWYgKCFjZWxsIHx8ICFjZWxsLmNvbmR1aXQpIHJldHVybiBmYWxzZTtcbiAgICB0aGlzLmJ1ZGdldExlZnRbY2VsbC5jb25kdWl0LmtpbmRdKys7XG4gICAgY2VsbC5jb25kdWl0ID0gbnVsbDtcbiAgICBjZWxsLmxhc3RTaWduYWxLaW5kID0gbnVsbDtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIC8qKlxuICAgKiBTbWFydCBkcmFnLWNvbm5lY3QgZnJvbSAoYzEsIHIxKSB0byBhZGphY2VudCAoYzIsIHIyKSB3aXRoIGBraW5kYC5cbiAgICogQXV0b21hdGljYWxseSBiZW5kcyB0aGUgcHJldmlvdXMgY29uZHVpdCB0byBjb25uZWN0IGNsZWFubHkgdG8gdGhlIG5ldyBjZWxsLlxuICAgKi9cbiAgZHJhZ0Nvbm5lY3QoYzE6IG51bWJlciwgcjE6IG51bWJlciwgYzI6IG51bWJlciwgcjI6IG51bWJlciwga2luZDogQ29uZHVpdEtpbmQpOiBib29sZWFuIHtcbiAgICBpZiAodGhpcy5ydW5uaW5nKSByZXR1cm4gZmFsc2U7XG4gICAgY29uc3QgZHggPSBjMiAtIGMxO1xuICAgIGNvbnN0IGR5ID0gcjIgLSByMTtcbiAgICBpZiAoTWF0aC5hYnMoZHgpICsgTWF0aC5hYnMoZHkpICE9PSAxKSByZXR1cm4gZmFsc2U7XG5cbiAgICBjb25zdCBkaXJGcm9tMVRvMjogRGlyZWN0aW9uID0gZHggPT09IDEgPyAnRScgOiBkeCA9PT0gLTEgPyAnVycgOiBkeSA9PT0gMSA/ICdTJyA6ICdOJztcbiAgICBjb25zdCBkaXJGcm9tMlRvMSA9IE9QUE9TSVRFX0RJUltkaXJGcm9tMVRvMl07XG5cbiAgICBjb25zdCBjZWxsMSA9IHRoaXMuZ2V0Q2VsbChjMSwgcjEpO1xuICAgIGNvbnN0IGNlbGwyID0gdGhpcy5nZXRDZWxsKGMyLCByMik7XG4gICAgaWYgKCFjZWxsMSB8fCAhY2VsbDIpIHJldHVybiBmYWxzZTtcblxuICAgIGxldCBjaGFuZ2VkID0gZmFsc2U7XG5cbiAgICAvLyBVcGRhdGUgY2VsbDEgaWYgaXQncyBhIHBsYWNlZCBzdHJhaWdodC9jb3JuZXIgY29uZHVpdCBzbyBpdCBjb25uZWN0cyB0b3dhcmQgY2VsbDJcbiAgICBpZiAoY2VsbDEuY29uZHVpdCAmJiAoY2VsbDEuY29uZHVpdC5zaGFwZSA9PT0gJ3N0cmFpZ2h0JyB8fCBjZWxsMS5jb25kdWl0LnNoYXBlID09PSAnY29ybmVyJykpIHtcbiAgICAgIGNvbnN0IHBvcnRzID0gZ2V0Q29uZHVpdFBvcnRzKGNlbGwxLmNvbmR1aXQuc2hhcGUsIGNlbGwxLmNvbmR1aXQucm90KTtcbiAgICAgIGlmICghcG9ydHMuaW5jbHVkZXMoZGlyRnJvbTFUbzIpKSB7XG4gICAgICAgIC8vIEtlZXAgd2hpY2hldmVyIGV4aXN0aW5nIHBvcnQgaXMgYWN0dWFsbHkgY29ubmVjdGVkIHRvIGEgbmVpZ2hib3JcbiAgICAgICAgbGV0IGFuY2hvckRpciA9IHBvcnRzWzBdO1xuICAgICAgICBmb3IgKGNvbnN0IHAgb2YgcG9ydHMpIHtcbiAgICAgICAgICBjb25zdCBuYiA9IHRoaXMuZ2V0Q2VsbChjMSArIERJUl9ERUxUQVtwXS5keCwgcjEgKyBESVJfREVMVEFbcF0uZHkpO1xuICAgICAgICAgIGlmIChuYiAmJiBnZXRDZWxsUG9ydHMobmIpLmluY2x1ZGVzKE9QUE9TSVRFX0RJUltwXSkpIHtcbiAgICAgICAgICAgIGFuY2hvckRpciA9IHA7XG4gICAgICAgICAgICBicmVhaztcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgbmV3U2hhcGUgPSBzaGFwZUZyb21Ud29EaXJzKGFuY2hvckRpciwgZGlyRnJvbTFUbzIpO1xuICAgICAgICBjZWxsMS5jb25kdWl0LnNoYXBlID0gbmV3U2hhcGUuc2hhcGU7XG4gICAgICAgIGNlbGwxLmNvbmR1aXQucm90ID0gbmV3U2hhcGUucm90O1xuICAgICAgICBjaGFuZ2VkID0gdHJ1ZTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBQbGFjZSBvciBvcmllbnQgY2VsbDJcbiAgICBpZiAoIWNlbGwyLmZpeGVkTm9kZSkge1xuICAgICAgaWYgKCFjZWxsMi5jb25kdWl0KSB7XG4gICAgICAgIGlmICh0aGlzLmJ1ZGdldExlZnRba2luZF0gPiAwKSB7XG4gICAgICAgICAgLy8gQ2hlY2sgaWYgY2VsbDIgaGFzIGFub3RoZXIgb3BlbiBuZWlnaGJvciAoZS5nLiBhIHRhcmdldCBub2RlKSB0byBzbmFwIHRvd2FyZFxuICAgICAgICAgIGxldCBzZWNvbmREaXI6IERpcmVjdGlvbiB8IG51bGwgPSBudWxsO1xuICAgICAgICAgIGZvciAoY29uc3QgZCBvZiBBTExfRElSUykge1xuICAgICAgICAgICAgaWYgKGQgPT09IGRpckZyb20yVG8xKSBjb250aW51ZTtcbiAgICAgICAgICAgIGNvbnN0IG5iID0gdGhpcy5nZXRDZWxsKGMyICsgRElSX0RFTFRBW2RdLmR4LCByMiArIERJUl9ERUxUQVtkXS5keSk7XG4gICAgICAgICAgICBpZiAobmIgJiYgZ2V0Q2VsbFBvcnRzKG5iKS5pbmNsdWRlcyhPUFBPU0lURV9ESVJbZF0pKSB7XG4gICAgICAgICAgICAgIHNlY29uZERpciA9IGQ7XG4gICAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cbiAgICAgICAgICBjb25zdCBjaG9zZW4gPVxuICAgICAgICAgICAga2luZCA9PT0gJ2p1bmN0aW9uJ1xuICAgICAgICAgICAgICA/IHsgc2hhcGU6ICdicmlkZ2UnIGFzIENvbmR1aXRTaGFwZSwgcm90OiAwIH1cbiAgICAgICAgICAgICAgOiBzZWNvbmREaXJcbiAgICAgICAgICAgICAgICA/IHNoYXBlRnJvbVR3b0RpcnMoZGlyRnJvbTJUbzEsIHNlY29uZERpcilcbiAgICAgICAgICAgICAgICA6IHsgc2hhcGU6ICdzdHJhaWdodCcgYXMgQ29uZHVpdFNoYXBlLCByb3Q6IGRpckZyb20yVG8xID09PSAnTicgfHwgZGlyRnJvbTJUbzEgPT09ICdTJyA/IDEgOiAwIH07XG4gICAgICAgICAgY2VsbDIuY29uZHVpdCA9IHsga2luZCwgc2hhcGU6IGNob3Nlbi5zaGFwZSwgcm90OiBjaG9zZW4ucm90IH07XG4gICAgICAgICAgdGhpcy5idWRnZXRMZWZ0W2tpbmRdLS07XG4gICAgICAgICAgY2hhbmdlZCA9IHRydWU7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAoY2VsbDIuY29uZHVpdC5zaGFwZSA9PT0gJ3N0cmFpZ2h0JyB8fCBjZWxsMi5jb25kdWl0LnNoYXBlID09PSAnY29ybmVyJykge1xuICAgICAgICBjb25zdCBwb3J0cyA9IGdldENvbmR1aXRQb3J0cyhjZWxsMi5jb25kdWl0LnNoYXBlLCBjZWxsMi5jb25kdWl0LnJvdCk7XG4gICAgICAgIGlmICghcG9ydHMuaW5jbHVkZXMoZGlyRnJvbTJUbzEpKSB7XG4gICAgICAgICAgbGV0IGFuY2hvckRpciA9IHBvcnRzWzBdO1xuICAgICAgICAgIGZvciAoY29uc3QgcCBvZiBwb3J0cykge1xuICAgICAgICAgICAgY29uc3QgbmIgPSB0aGlzLmdldENlbGwoYzIgKyBESVJfREVMVEFbcF0uZHgsIHIyICsgRElSX0RFTFRBW3BdLmR5KTtcbiAgICAgICAgICAgIGlmIChuYiAmJiBnZXRDZWxsUG9ydHMobmIpLmluY2x1ZGVzKE9QUE9TSVRFX0RJUltwXSkpIHtcbiAgICAgICAgICAgICAgYW5jaG9yRGlyID0gcDtcbiAgICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuICAgICAgICAgIGNvbnN0IG5ld1NoYXBlID0gc2hhcGVGcm9tVHdvRGlycyhkaXJGcm9tMlRvMSwgYW5jaG9yRGlyKTtcbiAgICAgICAgICBjZWxsMi5jb25kdWl0LnNoYXBlID0gbmV3U2hhcGUuc2hhcGU7XG4gICAgICAgICAgY2VsbDIuY29uZHVpdC5yb3QgPSBuZXdTaGFwZS5yb3Q7XG4gICAgICAgICAgY2hhbmdlZCA9IHRydWU7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICByZXR1cm4gY2hhbmdlZDtcbiAgfVxuXG4gIC8qKiBTdGF0aWMgcHJldmlldyBlc3RpbWF0ZSBvZiBmYXN0ZXN0IHJlZmxleCBsYXRlbmN5IChtcykgYmVmb3JlIHJ1bm5pbmcgKi9cbiAgZXN0aW1hdGVSZWZsZXhMYXRlbmN5TXMoKTogbnVtYmVyIHwgbnVsbCB7XG4gICAgbGV0IHdvcnN0QmVzdDogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gICAgZm9yIChjb25zdCBub2RlIG9mIHRoaXMubGV2ZWwubm9kZXMpIHtcbiAgICAgIGlmIChub2RlLmtpbmQgIT09ICdoYXphcmQnKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IGJlc3QgPSB0aGlzLnNob3J0ZXN0Um91dGVNcyhub2RlLmNvbCwgbm9kZS5yb3csIG5vZGUucG9ydHMsICdtb3RvcicpO1xuICAgICAgaWYgKGJlc3QgPT09IG51bGwpIHJldHVybiBudWxsO1xuICAgICAgd29yc3RCZXN0ID0gd29yc3RCZXN0ID09PSBudWxsID8gYmVzdCA6IE1hdGgubWF4KHdvcnN0QmVzdCwgYmVzdCk7XG4gICAgfVxuICAgIHJldHVybiB3b3JzdEJlc3Q7XG4gIH1cblxuICBwcml2YXRlIHNob3J0ZXN0Um91dGVNcyhcbiAgICBzdGFydENvbDogbnVtYmVyLFxuICAgIHN0YXJ0Um93OiBudW1iZXIsXG4gICAgc3RhcnRQb3J0czogRGlyZWN0aW9uW10sXG4gICAgdGFyZ2V0S2luZDogJ21vdG9yJyB8ICdjb3J0ZXgnXG4gICk6IG51bWJlciB8IG51bGwge1xuICAgIGNvbnN0IHF1ZXVlOiBBcnJheTx7IGNvbDogbnVtYmVyOyByb3c6IG51bWJlcjsgZW50cnlEaXI6IERpcmVjdGlvbjsgbXM6IG51bWJlciB9PiA9IFtdO1xuICAgIGNvbnN0IHZpc2l0ZWQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gICAgZm9yIChjb25zdCBkIG9mIHN0YXJ0UG9ydHMpIHtcbiAgICAgIGNvbnN0IG5jID0gc3RhcnRDb2wgKyBESVJfREVMVEFbZF0uZHg7XG4gICAgICBjb25zdCBuciA9IHN0YXJ0Um93ICsgRElSX0RFTFRBW2RdLmR5O1xuICAgICAgaWYgKHRoaXMuaW5Cb3VuZHMobmMsIG5yKSkge1xuICAgICAgICBxdWV1ZS5wdXNoKHsgY29sOiBuYywgcm93OiBuciwgZW50cnlEaXI6IE9QUE9TSVRFX0RJUltkXSwgbXM6IDAgfSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgbGV0IGJlc3Q6IG51bWJlciB8IG51bGwgPSBudWxsO1xuICAgIHdoaWxlIChxdWV1ZS5sZW5ndGggPiAwKSB7XG4gICAgICBjb25zdCBjdXIgPSBxdWV1ZS5zaGlmdCgpITtcbiAgICAgIGNvbnN0IGNlbGwgPSB0aGlzLmdldENlbGwoY3VyLmNvbCwgY3VyLnJvdyk7XG4gICAgICBpZiAoIWNlbGwpIGNvbnRpbnVlO1xuXG4gICAgICBpZiAoY2VsbC5maXhlZE5vZGUpIHtcbiAgICAgICAgaWYgKGNlbGwuZml4ZWROb2RlLmtpbmQgPT09IHRhcmdldEtpbmQgJiYgY2VsbC5maXhlZE5vZGUucG9ydHMuaW5jbHVkZXMoY3VyLmVudHJ5RGlyKSkge1xuICAgICAgICAgIGlmIChiZXN0ID09PSBudWxsIHx8IGN1ci5tcyA8IGJlc3QpIGJlc3QgPSBjdXIubXM7XG4gICAgICAgIH1cbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG5cbiAgICAgIGlmICghY2VsbC5jb25kdWl0KSBjb250aW51ZTtcbiAgICAgIGNvbnN0IGV4aXRzID0gZ2V0RXhpdERpcnMoY2VsbCwgY3VyLmVudHJ5RGlyKTtcbiAgICAgIGlmIChleGl0cy5sZW5ndGggPT09IDApIGNvbnRpbnVlO1xuXG4gICAgICBjb25zdCBzdGVwTXMgPSBDT05EVUlUX0xBVEVOQ1lfTVNbY2VsbC5jb25kdWl0LmtpbmRdICsgKHRoaXMuaXNDZWxsSW50ZXJmZXJlZChjdXIuY29sLCBjdXIucm93KSA/IDggOiAwKTtcbiAgICAgIGNvbnN0IG5leHRNcyA9IGN1ci5tcyArIHN0ZXBNcztcbiAgICAgIGNvbnN0IHN0YXRlS2V5ID0gYCR7Y3VyLmNvbH0sJHtjdXIucm93fSwke2N1ci5lbnRyeURpcn1gO1xuICAgICAgY29uc3QgcHJldkJlc3QgPSB2aXNpdGVkLmdldChzdGF0ZUtleSk7XG4gICAgICBpZiAocHJldkJlc3QgIT09IHVuZGVmaW5lZCAmJiBwcmV2QmVzdCA8PSBuZXh0TXMpIGNvbnRpbnVlO1xuICAgICAgdmlzaXRlZC5zZXQoc3RhdGVLZXksIG5leHRNcyk7XG5cbiAgICAgIGZvciAoY29uc3QgZXggb2YgZXhpdHMpIHtcbiAgICAgICAgY29uc3QgbmMgPSBjdXIuY29sICsgRElSX0RFTFRBW2V4XS5keDtcbiAgICAgICAgY29uc3QgbnIgPSBjdXIucm93ICsgRElSX0RFTFRBW2V4XS5keTtcbiAgICAgICAgaWYgKHRoaXMuaW5Cb3VuZHMobmMsIG5yKSkge1xuICAgICAgICAgIHF1ZXVlLnB1c2goeyBjb2w6IG5jLCByb3c6IG5yLCBlbnRyeURpcjogT1BQT1NJVEVfRElSW2V4XSwgbXM6IG5leHRNcyB9KTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIHJldHVybiBiZXN0O1xuICB9XG5cbiAgcmVzZXRTaW11bGF0aW9uU3RhdGUoKTogdm9pZCB7XG4gICAgdGhpcy5ydW5uaW5nID0gZmFsc2U7XG4gICAgdGhpcy5maW5pc2hlZCA9IGZhbHNlO1xuICAgIHRoaXMudmljdG9yeSA9IGZhbHNlO1xuICAgIHRoaXMuZmFpbFJlYXNvbiA9ICcnO1xuICAgIHRoaXMudGlzc3VlSW50ZWdyaXR5ID0gMTAwO1xuICAgIHRoaXMucGVha1JlZmxleE1zID0gMDtcbiAgICB0aGlzLnJlZmxleERlbGl2ZXJlZCA9IDA7XG4gICAgdGhpcy5yZWZsZXhFeHBlY3RlZCA9IDA7XG4gICAgdGhpcy5jb3J0ZXhEZWxpdmVyZWQgPSAwO1xuICAgIHRoaXMuY29ydGV4RXhwZWN0ZWQgPSAwO1xuICAgIHRoaXMuYm90dGxlbmVja0NvdW50ID0gMDtcbiAgICB0aGlzLmZpbmVNb3RvclVubG9ja2VkID0gZmFsc2U7XG4gICAgdGhpcy5zY29yZSA9IDA7XG4gICAgdGhpcy5zaW1UaW1lID0gMDtcbiAgICB0aGlzLnB1bHNlcyA9IFtdO1xuICAgIHRoaXMuZW1pdHRlcnMgPSBbXTtcblxuICAgIGZvciAobGV0IHIgPSAwOyByIDwgdGhpcy5sZXZlbC5yb3dzOyByKyspIHtcbiAgICAgIGZvciAobGV0IGMgPSAwOyBjIDwgdGhpcy5sZXZlbC5jb2xzOyBjKyspIHtcbiAgICAgICAgY29uc3QgY2VsbCA9IHRoaXMuZ3JpZFtyXVtjXTtcbiAgICAgICAgY2VsbC5pbnRlcmZlcmVuY2VDbGVhcmVkID0gZmFsc2U7XG4gICAgICAgIGNlbGwuYWN0aXZlUHVsc2VzID0gMDtcbiAgICAgICAgY2VsbC5yZWZyYWN0b3J5VGltZXIgPSAwO1xuICAgICAgICBjZWxsLmJvdHRsZW5lY2tGbGFzaCA9IDA7XG4gICAgICB9XG4gICAgfVxuXG4gICAgZm9yIChjb25zdCBub2RlIG9mIHRoaXMubGV2ZWwubm9kZXMpIHtcbiAgICAgIGlmIChub2RlLmtpbmQgPT09ICdoYXphcmQnIHx8IG5vZGUua2luZCA9PT0gJ3RlbGVtZXRyeScpIHtcbiAgICAgICAgY29uc3QgY291bnQgPSBub2RlLmJ1cnN0Q291bnQgPz8gMztcbiAgICAgICAgaWYgKG5vZGUua2luZCA9PT0gJ2hhemFyZCcpIHRoaXMucmVmbGV4RXhwZWN0ZWQgKz0gY291bnQ7XG4gICAgICAgIGVsc2UgdGhpcy5jb3J0ZXhFeHBlY3RlZCArPSBjb3VudDtcbiAgICAgICAgdGhpcy5lbWl0dGVycy5wdXNoKHtcbiAgICAgICAgICBub2RlSWQ6IG5vZGUuaWQsXG4gICAgICAgICAga2luZDogbm9kZS5raW5kLFxuICAgICAgICAgIGNvbDogbm9kZS5jb2wsXG4gICAgICAgICAgcm93OiBub2RlLnJvdyxcbiAgICAgICAgICB0aW1lcjogbm9kZS5zdGFydERlbGF5ID8/IDAuMjUsXG4gICAgICAgICAgaW50ZXJ2YWw6IG5vZGUuaW50ZXJ2YWwgPz8gMS4yNSxcbiAgICAgICAgICBlbWl0dGVkOiAwLFxuICAgICAgICAgIGJ1cnN0Q291bnQ6IGNvdW50LFxuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBzdGFydFNpbXVsYXRpb24oKTogdm9pZCB7XG4gICAgdGhpcy5yZXNldFNpbXVsYXRpb25TdGF0ZSgpO1xuICAgIHRoaXMucnVubmluZyA9IHRydWU7XG4gIH1cblxuICBzdG9wU2ltdWxhdGlvbigpOiB2b2lkIHtcbiAgICB0aGlzLnJlc2V0U2ltdWxhdGlvblN0YXRlKCk7XG4gIH1cblxuICBzdGVwKGR0OiBudW1iZXIpOiBTaW1FdmVudFtdIHtcbiAgICBjb25zdCBldmVudHM6IFNpbUV2ZW50W10gPSBbXTtcbiAgICBpZiAoIXRoaXMucnVubmluZyB8fCB0aGlzLmZpbmlzaGVkKSByZXR1cm4gZXZlbnRzO1xuXG4gICAgY29uc3QgY2xhbXBlZER0ID0gTWF0aC5taW4oZHQsIDAuMDUpO1xuICAgIHRoaXMuc2ltVGltZSArPSBjbGFtcGVkRHQ7XG5cbiAgICAvLyBEZWNheSB0aWxlIHJlZnJhY3RvcnkgYW5kIGJvdHRsZW5lY2sgZmxhc2ggdGltZXJzXG4gICAgZm9yIChsZXQgciA9IDA7IHIgPCB0aGlzLmxldmVsLnJvd3M7IHIrKykge1xuICAgICAgZm9yIChsZXQgYyA9IDA7IGMgPCB0aGlzLmxldmVsLmNvbHM7IGMrKykge1xuICAgICAgICBjb25zdCBjZWxsID0gdGhpcy5ncmlkW3JdW2NdO1xuICAgICAgICBpZiAoY2VsbC5yZWZyYWN0b3J5VGltZXIgPiAwKSBjZWxsLnJlZnJhY3RvcnlUaW1lciA9IE1hdGgubWF4KDAsIGNlbGwucmVmcmFjdG9yeVRpbWVyIC0gY2xhbXBlZER0KTtcbiAgICAgICAgaWYgKGNlbGwuYm90dGxlbmVja0ZsYXNoID4gMCkgY2VsbC5ib3R0bGVuZWNrRmxhc2ggPSBNYXRoLm1heCgwLCBjZWxsLmJvdHRsZW5lY2tGbGFzaCAtIGNsYW1wZWREdCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gMS4gRW1pdCByaHl0aG1pYyBidXJzdHMgZnJvbSBIYXphcmQgJiBUZWxlbWV0cnkgbm9kZXNcbiAgICBmb3IgKGNvbnN0IGVtIG9mIHRoaXMuZW1pdHRlcnMpIHtcbiAgICAgIGlmIChlbS5lbWl0dGVkID49IGVtLmJ1cnN0Q291bnQpIGNvbnRpbnVlO1xuICAgICAgZW0udGltZXIgLT0gY2xhbXBlZER0O1xuICAgICAgaWYgKGVtLnRpbWVyIDw9IDApIHtcbiAgICAgICAgZW0uZW1pdHRlZCsrO1xuICAgICAgICBlbS50aW1lciArPSBlbS5pbnRlcnZhbDtcbiAgICAgICAgY29uc3Qgbm9kZSA9IHRoaXMuZ3JpZFtlbS5yb3ddW2VtLmNvbF0uZml4ZWROb2RlITtcbiAgICAgICAgbGV0IGVtaXR0ZWRBbnkgPSBmYWxzZTtcbiAgICAgICAgZm9yIChjb25zdCBvdXREaXIgb2Ygbm9kZS5wb3J0cykge1xuICAgICAgICAgIGNvbnN0IG5jID0gZW0uY29sICsgRElSX0RFTFRBW291dERpcl0uZHg7XG4gICAgICAgICAgY29uc3QgbnIgPSBlbS5yb3cgKyBESVJfREVMVEFbb3V0RGlyXS5keTtcbiAgICAgICAgICBjb25zdCBuZXh0Q2VsbCA9IHRoaXMuZ2V0Q2VsbChuYywgbnIpO1xuICAgICAgICAgIGlmIChuZXh0Q2VsbCAmJiBnZXRDZWxsUG9ydHMobmV4dENlbGwpLmluY2x1ZGVzKE9QUE9TSVRFX0RJUltvdXREaXJdKSkge1xuICAgICAgICAgICAgZW1pdHRlZEFueSA9IHRydWU7XG4gICAgICAgICAgICB0aGlzLnNwYXduUHVsc2UoZW0ua2luZCwgZW0ubm9kZUlkLCBlbS5jb2wsIGVtLnJvdywgbnVsbCwgb3V0RGlyLCAwLCBmYWxzZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIGV2ZW50cy5wdXNoKHsgdHlwZTogJ2VtaXQnLCBjb2w6IGVtLmNvbCwgcm93OiBlbS5yb3cgfSk7XG4gICAgICAgIGlmICghZW1pdHRlZEFueSAmJiBlbS5raW5kID09PSAnaGF6YXJkJykge1xuICAgICAgICAgIHRoaXMuYXBwbHlUaXNzdWVCdXJuKGVtLmNvbCwgZW0ucm93LCAnVU5ST1VURUQgSEFaQVJEIScsIGV2ZW50cyk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyAyLiBBZHZhbmNlIGFjdGl2ZSBwdWxzZXNcbiAgICBjb25zdCBzcGF3bmVkVGhpc1N0ZXA6IFB1bHNlUGFja2V0W10gPSBbXTtcbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5wdWxzZXMpIHtcbiAgICAgIGlmIChwLmRvbmUpIGNvbnRpbnVlO1xuXG4gICAgICBpZiAocC5xdWV1ZWQpIHtcbiAgICAgICAgcC5xdWV1ZVRpbWVyIC09IGNsYW1wZWREdDtcbiAgICAgICAgcC5lbGFwc2VkTXMgKz0gY2xhbXBlZER0ICogMTg7XG4gICAgICAgIGlmIChwLnF1ZXVlVGltZXIgPD0gMCkge1xuICAgICAgICAgIHAucXVldWVkID0gZmFsc2U7XG4gICAgICAgIH1cbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG5cbiAgICAgIGNvbnN0IHByZXZQcm9ncmVzcyA9IHAucHJvZ3Jlc3M7XG4gICAgICBwLnByb2dyZXNzICs9IHAuc3BlZWRUaWxlc1BlclNlYyAqIGNsYW1wZWREdDtcblxuICAgICAgLy8gUmVjb3JkIHRyYWlsIHNhbXBsZVxuICAgICAgaWYgKE1hdGguZmxvb3IocHJldlByb2dyZXNzICogNCkgIT09IE1hdGguZmxvb3IocC5wcm9ncmVzcyAqIDQpKSB7XG4gICAgICAgIHAudHJhaWwucHVzaCh7IGNvbDogcC5jb2wsIHJvdzogcC5yb3csIHByb2dyZXNzOiBNYXRoLm1pbigxLCBwLnByb2dyZXNzKSwgZnJvbURpcjogcC5mcm9tRGlyLCB0b0RpcjogcC50b0RpciB9KTtcbiAgICAgICAgaWYgKHAudHJhaWwubGVuZ3RoID4gNykgcC50cmFpbC5zaGlmdCgpO1xuICAgICAgfVxuXG4gICAgICBpZiAocC5wcm9ncmVzcyA+PSAxKSB7XG4gICAgICAgIC8vIFJlbGVhc2Ugb2NjdXBhbmN5IG9uIGN1cnJlbnQgdGlsZVxuICAgICAgICBjb25zdCBjdXJDZWxsID0gdGhpcy5nZXRDZWxsKHAuY29sLCBwLnJvdyk7XG4gICAgICAgIGlmIChjdXJDZWxsICYmIGN1ckNlbGwuY29uZHVpdCkge1xuICAgICAgICAgIGN1ckNlbGwuYWN0aXZlUHVsc2VzID0gTWF0aC5tYXgoMCwgY3VyQ2VsbC5hY3RpdmVQdWxzZXMgLSAxKTtcbiAgICAgICAgICBjdXJDZWxsLnJlZnJhY3RvcnlUaW1lciA9IGN1ckNlbGwuY29uZHVpdC5raW5kID09PSAnYXhvbicgPyAwLjI2IDogMC4wNDtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIE1vdmUgaW50byBuZXh0IGNlbGwgYWxvbmcgcC50b0RpclxuICAgICAgICBjb25zdCBuYyA9IHAuY29sICsgRElSX0RFTFRBW3AudG9EaXJdLmR4O1xuICAgICAgICBjb25zdCBuciA9IHAucm93ICsgRElSX0RFTFRBW3AudG9EaXJdLmR5O1xuICAgICAgICBjb25zdCBlbnRyeURpciA9IE9QUE9TSVRFX0RJUltwLnRvRGlyXTtcbiAgICAgICAgY29uc3QgbmV4dENlbGwgPSB0aGlzLmdldENlbGwobmMsIG5yKTtcblxuICAgICAgICBpZiAoIW5leHRDZWxsKSB7XG4gICAgICAgICAgcC5kb25lID0gdHJ1ZTtcbiAgICAgICAgICBpZiAocC5raW5kID09PSAnaGF6YXJkJykge1xuICAgICAgICAgICAgdGhpcy5hcHBseVRpc3N1ZUJ1cm4ocC5jb2wsIHAucm93LCAnU0lHTkFMIExPU1QhJywgZXZlbnRzKTtcbiAgICAgICAgICB9XG4gICAgICAgICAgY29udGludWU7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBBcnJpdmVkIGF0IGEgZml4ZWQgbm9kZT9cbiAgICAgICAgaWYgKG5leHRDZWxsLmZpeGVkTm9kZSkge1xuICAgICAgICAgIHAuZG9uZSA9IHRydWU7XG4gICAgICAgICAgY29uc3Qgbm9kZSA9IG5leHRDZWxsLmZpeGVkTm9kZTtcbiAgICAgICAgICBpZiAoIW5vZGUucG9ydHMuaW5jbHVkZXMoZW50cnlEaXIpKSB7XG4gICAgICAgICAgICBpZiAocC5raW5kID09PSAnaGF6YXJkJykgdGhpcy5hcHBseVRpc3N1ZUJ1cm4obmMsIG5yLCAnQkxPQ0tFRCBQT1JUIScsIGV2ZW50cyk7XG4gICAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICBpZiAobm9kZS5raW5kID09PSAnbW90b3InICYmIHAua2luZCA9PT0gJ2hhemFyZCcpIHtcbiAgICAgICAgICAgIHRoaXMucGVha1JlZmxleE1zID0gTWF0aC5tYXgodGhpcy5wZWFrUmVmbGV4TXMsIE1hdGgucm91bmQocC5lbGFwc2VkTXMpKTtcbiAgICAgICAgICAgIGlmIChwLmVsYXBzZWRNcyA8PSB0aGlzLmxldmVsLm1heFJlZmxleE1zKSB7XG4gICAgICAgICAgICAgIHRoaXMucmVmbGV4RGVsaXZlcmVkKys7XG4gICAgICAgICAgICAgIGV2ZW50cy5wdXNoKHtcbiAgICAgICAgICAgICAgICB0eXBlOiAncmVmbGV4X3NuYXAnLFxuICAgICAgICAgICAgICAgIGNvbDogbmMsXG4gICAgICAgICAgICAgICAgcm93OiBucixcbiAgICAgICAgICAgICAgICB2YWx1ZU1zOiBNYXRoLnJvdW5kKHAuZWxhcHNlZE1zKSxcbiAgICAgICAgICAgICAgICB0ZXh0OiBgJHtNYXRoLnJvdW5kKHAuZWxhcHNlZE1zKX1tcyBTTkFQIWAsXG4gICAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgZXZlbnRzLnB1c2goe1xuICAgICAgICAgICAgICAgIHR5cGU6ICdyZWZsZXhfbGF0ZScsXG4gICAgICAgICAgICAgICAgY29sOiBuYyxcbiAgICAgICAgICAgICAgICByb3c6IG5yLFxuICAgICAgICAgICAgICAgIHZhbHVlTXM6IE1hdGgucm91bmQocC5lbGFwc2VkTXMpLFxuICAgICAgICAgICAgICAgIHRleHQ6IGAke01hdGgucm91bmQocC5lbGFwc2VkTXMpfW1zIExBVEUhYCxcbiAgICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICAgIHRoaXMuYXBwbHlUaXNzdWVCdXJuKG5jLCBuciwgYFRPTyBTTE9XICgke01hdGgucm91bmQocC5lbGFwc2VkTXMpfW1zKWAsIGV2ZW50cyk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSBlbHNlIGlmIChub2RlLmtpbmQgPT09ICdjb3J0ZXgnICYmIHAua2luZCA9PT0gJ3RlbGVtZXRyeScpIHtcbiAgICAgICAgICAgIGlmICghcC5ib3R0bGVuZWNrZWQgJiYgcC5lbGFwc2VkTXMgPD0gdGhpcy5sZXZlbC5tYXhDb3J0ZXhNcykge1xuICAgICAgICAgICAgICB0aGlzLmNvcnRleERlbGl2ZXJlZCsrO1xuICAgICAgICAgICAgICBldmVudHMucHVzaCh7XG4gICAgICAgICAgICAgICAgdHlwZTogJ2NvcnRleF9sb2NrJyxcbiAgICAgICAgICAgICAgICBjb2w6IG5jLFxuICAgICAgICAgICAgICAgIHJvdzogbnIsXG4gICAgICAgICAgICAgICAgdmFsdWVNczogTWF0aC5yb3VuZChwLmVsYXBzZWRNcyksXG4gICAgICAgICAgICAgICAgdGV4dDogJ0ZJTkUtTU9UT1IgU1lOQyEnLFxuICAgICAgICAgICAgICB9KTtcbiAgICAgICAgICAgICAgaWYgKCF0aGlzLmZpbmVNb3RvclVubG9ja2VkKSB7XG4gICAgICAgICAgICAgICAgdGhpcy5maW5lTW90b3JVbmxvY2tlZCA9IHRydWU7XG4gICAgICAgICAgICAgICAgLy8gQ2xlYXIgbmVhcmJ5IHNpZ25hbCBpbnRlcmZlcmVuY2Ugd2l0aGluIE1hbmhhdHRhbiBkaXN0YW5jZSA0XG4gICAgICAgICAgICAgICAgZm9yIChjb25zdCBvdGhlciBvZiB0aGlzLmxldmVsLm5vZGVzKSB7XG4gICAgICAgICAgICAgICAgICBpZiAob3RoZXIua2luZCA9PT0gJ2ludGVyZmVyZW5jZScpIHtcbiAgICAgICAgICAgICAgICAgICAgY29uc3QgZGlzdCA9IE1hdGguYWJzKG90aGVyLmNvbCAtIG5jKSArIE1hdGguYWJzKG90aGVyLnJvdyAtIG5yKTtcbiAgICAgICAgICAgICAgICAgICAgY29uc3QgaWNlbGwgPSB0aGlzLmdyaWRbb3RoZXIucm93XVtvdGhlci5jb2xdO1xuICAgICAgICAgICAgICAgICAgICBpZiAoZGlzdCA8PSA1ICYmICFpY2VsbC5pbnRlcmZlcmVuY2VDbGVhcmVkKSB7XG4gICAgICAgICAgICAgICAgICAgICAgaWNlbGwuaW50ZXJmZXJlbmNlQ2xlYXJlZCA9IHRydWU7XG4gICAgICAgICAgICAgICAgICAgICAgZXZlbnRzLnB1c2goe1xuICAgICAgICAgICAgICAgICAgICAgICAgdHlwZTogJ2ludGVyZmVyZW5jZV9jbGVhcmVkJyxcbiAgICAgICAgICAgICAgICAgICAgICAgIGNvbDogb3RoZXIuY29sLFxuICAgICAgICAgICAgICAgICAgICAgICAgcm93OiBvdGhlci5yb3csXG4gICAgICAgICAgICAgICAgICAgICAgICB0ZXh0OiAnTk9JU0UgQ0xFQVJFRCEnLFxuICAgICAgICAgICAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICBldmVudHMucHVzaCh7XG4gICAgICAgICAgICAgICAgdHlwZTogJ2NvcnRleF9kZWxheWVkJyxcbiAgICAgICAgICAgICAgICBjb2w6IG5jLFxuICAgICAgICAgICAgICAgIHJvdzogbnIsXG4gICAgICAgICAgICAgICAgdmFsdWVNczogTWF0aC5yb3VuZChwLmVsYXBzZWRNcyksXG4gICAgICAgICAgICAgICAgdGV4dDogcC5ib3R0bGVuZWNrZWQgPyAnQk9UVExFTkVDS0VEIScgOiBgREVMQVlFRCAke01hdGgucm91bmQocC5lbGFwc2VkTXMpfW1zYCxcbiAgICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIC8vIFdyb25nIGRlc3RpbmF0aW9uIChlLmcuIGhhemFyZCBzZW50IHRvIGNvcnRleCBvciB0ZWxlbWV0cnkgdG8gbW90b3IpXG4gICAgICAgICAgICBpZiAocC5raW5kID09PSAnaGF6YXJkJykge1xuICAgICAgICAgICAgICB0aGlzLmFwcGx5VGlzc3VlQnVybihuYywgbnIsICdXUk9ORyBUQVJHRVQhJywgZXZlbnRzKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG4gICAgICAgICAgY29udGludWU7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBBcnJpdmVkIGF0IGEgY29uZHVpdCBjZWxsP1xuICAgICAgICBpZiAoIW5leHRDZWxsLmNvbmR1aXQpIHtcbiAgICAgICAgICBwLmRvbmUgPSB0cnVlO1xuICAgICAgICAgIGlmIChwLmtpbmQgPT09ICdoYXphcmQnKSB7XG4gICAgICAgICAgICB0aGlzLmFwcGx5VGlzc3VlQnVybihwLmNvbCwgcC5yb3csICdPUEVOIENJUkNVSVQhJywgZXZlbnRzKTtcbiAgICAgICAgICB9XG4gICAgICAgICAgY29udGludWU7XG4gICAgICAgIH1cblxuICAgICAgICBjb25zdCBleGl0cyA9IGdldEV4aXREaXJzKG5leHRDZWxsLCBlbnRyeURpcik7XG4gICAgICAgIGlmIChleGl0cy5sZW5ndGggPT09IDApIHtcbiAgICAgICAgICBwLmRvbmUgPSB0cnVlO1xuICAgICAgICAgIGlmIChwLmtpbmQgPT09ICdoYXphcmQnKSB7XG4gICAgICAgICAgICB0aGlzLmFwcGx5VGlzc3VlQnVybihuYywgbnIsICdERUFEIEVORCEnLCBldmVudHMpO1xuICAgICAgICAgIH1cbiAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgfVxuXG4gICAgICAgIGNvbnN0IGNLaW5kID0gbmV4dENlbGwuY29uZHVpdC5raW5kO1xuICAgICAgICBjb25zdCBpbnRlcmZlcmVkID0gdGhpcy5pc0NlbGxJbnRlcmZlcmVkKG5jLCBucik7XG4gICAgICAgIGNvbnN0IHRpbGVNcyA9IENPTkRVSVRfTEFURU5DWV9NU1tjS2luZF0gKyAoaW50ZXJmZXJlZCA/IDggOiAwKTtcbiAgICAgICAgY29uc3Qgc3BlZWQgPSBDT05EVUlUX1NQRUVEX1RQU1tjS2luZF0gKiAoaW50ZXJmZXJlZCA/IDAuNTUgOiAxLjApO1xuXG4gICAgICAgIC8vIEJvdHRsZW5lY2sgZGV0ZWN0aW9uIG9uIHN0YW5kYXJkIHVubXllbGluYXRlZCBheG9uc1xuICAgICAgICBsZXQgaGl0Qm90dGxlbmVjayA9IGZhbHNlO1xuICAgICAgICBpZiAoY0tpbmQgPT09ICdheG9uJykge1xuICAgICAgICAgIGNvbnN0IHNhbWVTdHJlYW0gPSBuZXh0Q2VsbC5sYXN0U2lnbmFsS2luZCA9PT0gcC5raW5kO1xuICAgICAgICAgIGlmIChuZXh0Q2VsbC5hY3RpdmVQdWxzZXMgPj0gMSB8fCAobmV4dENlbGwucmVmcmFjdG9yeVRpbWVyID4gMCAmJiAhc2FtZVN0cmVhbSkpIHtcbiAgICAgICAgICAgIGhpdEJvdHRsZW5lY2sgPSB0cnVlO1xuICAgICAgICAgICAgdGhpcy5ib3R0bGVuZWNrQ291bnQrKztcbiAgICAgICAgICAgIG5leHRDZWxsLmJvdHRsZW5lY2tGbGFzaCA9IDAuODU7XG4gICAgICAgICAgICBldmVudHMucHVzaCh7XG4gICAgICAgICAgICAgIHR5cGU6ICdib3R0bGVuZWNrJyxcbiAgICAgICAgICAgICAgY29sOiBuYyxcbiAgICAgICAgICAgICAgcm93OiBucixcbiAgICAgICAgICAgICAgdGV4dDogJ0JPVFRMRU5FQ0sgKzhtcyEnLFxuICAgICAgICAgICAgfSk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgbmV4dENlbGwuYWN0aXZlUHVsc2VzKys7XG4gICAgICAgIG5leHRDZWxsLmxhc3RTaWduYWxLaW5kID0gcC5raW5kO1xuXG4gICAgICAgIC8vIEZpcnN0IGV4aXQgcmV1c2VzIGN1cnJlbnQgcGFja2V0OyBhZGRpdGlvbmFsIGV4aXRzIChULWp1bmN0aW9uIHNwbGl0KSBzcGF3biBjbG9uZXNcbiAgICAgICAgY29uc3QgZmlyc3RFeGl0ID0gZXhpdHNbMF07XG4gICAgICAgIHAuY29sID0gbmM7XG4gICAgICAgIHAucm93ID0gbnI7XG4gICAgICAgIHAuZnJvbURpciA9IGVudHJ5RGlyO1xuICAgICAgICBwLnRvRGlyID0gZmlyc3RFeGl0O1xuICAgICAgICBwLnByb2dyZXNzID0gMDtcbiAgICAgICAgcC5zcGVlZFRpbGVzUGVyU2VjID0gc3BlZWQ7XG4gICAgICAgIHAuZWxhcHNlZE1zICs9IHRpbGVNcyArIChoaXRCb3R0bGVuZWNrID8gOCA6IDApO1xuICAgICAgICBpZiAoaGl0Qm90dGxlbmVjaykge1xuICAgICAgICAgIHAuYm90dGxlbmVja2VkID0gdHJ1ZTtcbiAgICAgICAgICBwLnF1ZXVlZCA9IHRydWU7XG4gICAgICAgICAgcC5xdWV1ZVRpbWVyID0gMC4yODtcbiAgICAgICAgfVxuXG4gICAgICAgIGZvciAobGV0IGkgPSAxOyBpIDwgZXhpdHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgICBjb25zdCBjbG9uZTogUHVsc2VQYWNrZXQgPSB7XG4gICAgICAgICAgICBpZDogdGhpcy5uZXh0UHVsc2VJZCsrLFxuICAgICAgICAgICAga2luZDogcC5raW5kLFxuICAgICAgICAgICAgc291cmNlSWQ6IHAuc291cmNlSWQsXG4gICAgICAgICAgICBjb2w6IG5jLFxuICAgICAgICAgICAgcm93OiBucixcbiAgICAgICAgICAgIGZyb21EaXI6IGVudHJ5RGlyLFxuICAgICAgICAgICAgdG9EaXI6IGV4aXRzW2ldLFxuICAgICAgICAgICAgcHJvZ3Jlc3M6IDAsXG4gICAgICAgICAgICBzcGVlZFRpbGVzUGVyU2VjOiBzcGVlZCxcbiAgICAgICAgICAgIGVsYXBzZWRNczogcC5lbGFwc2VkTXMsXG4gICAgICAgICAgICBib3R0bGVuZWNrZWQ6IHAuYm90dGxlbmVja2VkLFxuICAgICAgICAgICAgcXVldWVkOiBwLnF1ZXVlZCxcbiAgICAgICAgICAgIHF1ZXVlVGltZXI6IHAucXVldWVUaW1lcixcbiAgICAgICAgICAgIGRvbmU6IGZhbHNlLFxuICAgICAgICAgICAgdHJhaWw6IFsuLi5wLnRyYWlsXSxcbiAgICAgICAgICB9O1xuICAgICAgICAgIG5leHRDZWxsLmFjdGl2ZVB1bHNlcysrO1xuICAgICAgICAgIHNwYXduZWRUaGlzU3RlcC5wdXNoKGNsb25lKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIGlmIChzcGF3bmVkVGhpc1N0ZXAubGVuZ3RoID4gMCkge1xuICAgICAgdGhpcy5wdWxzZXMucHVzaCguLi5zcGF3bmVkVGhpc1N0ZXApO1xuICAgIH1cbiAgICB0aGlzLnB1bHNlcyA9IHRoaXMucHVsc2VzLmZpbHRlcigocCkgPT4gIXAuZG9uZSk7XG5cbiAgICAvLyAzLiBDaGVjayBpbnN0YW50IGZhaWx1cmUgKFRpc3N1ZSBJbnRlZ3JpdHkgZGVwbGV0ZWQpXG4gICAgaWYgKHRoaXMudGlzc3VlSW50ZWdyaXR5IDw9IDApIHtcbiAgICAgIHRoaXMuZmluaXNoZWQgPSB0cnVlO1xuICAgICAgdGhpcy5ydW5uaW5nID0gZmFsc2U7XG4gICAgICB0aGlzLnZpY3RvcnkgPSBmYWxzZTtcbiAgICAgIHRoaXMuZmFpbFJlYXNvbiA9ICdUaXNzdWUgYnVybmVkISBSb3V0ZSB1cmdlbnQgaGF6YXJkcyB0aHJvdWdoIGZhc3QgTXllbGluIEFyY3MgZGlyZWN0bHkgdG8gU3BpbmFsIE1vdG9yLic7XG4gICAgICBldmVudHMucHVzaCh7IHR5cGU6ICdmYWlsJywgY29sOiAwLCByb3c6IDAsIHJlYXNvbjogdGhpcy5mYWlsUmVhc29uIH0pO1xuICAgICAgcmV0dXJuIGV2ZW50cztcbiAgICB9XG5cbiAgICAvLyA0LiBDaGVjayBjb21wbGV0aW9uIG9uY2UgYWxsIGVtaXR0ZXJzIGZpbmlzaGVkIGFuZCBhbGwgcHVsc2VzIHJlc29sdmVkXG4gICAgY29uc3QgYWxsRW1pdHRlZCA9IHRoaXMuZW1pdHRlcnMuZXZlcnkoKGUpID0+IGUuZW1pdHRlZCA+PSBlLmJ1cnN0Q291bnQpO1xuICAgIGlmIChhbGxFbWl0dGVkICYmIHRoaXMucHVsc2VzLmxlbmd0aCA9PT0gMCkge1xuICAgICAgdGhpcy5maW5pc2hlZCA9IHRydWU7XG4gICAgICB0aGlzLnJ1bm5pbmcgPSBmYWxzZTtcblxuICAgICAgY29uc3QgcmVmbGV4T2sgPSB0aGlzLnJlZmxleERlbGl2ZXJlZCA+PSB0aGlzLnJlZmxleEV4cGVjdGVkICYmIHRoaXMudGlzc3VlSW50ZWdyaXR5ID4gMDtcbiAgICAgIGNvbnN0IGNvcnRleE9rID0gdGhpcy5jb3J0ZXhEZWxpdmVyZWQgPj0gdGhpcy5jb3J0ZXhFeHBlY3RlZDtcblxuICAgICAgaWYgKHJlZmxleE9rICYmIGNvcnRleE9rKSB7XG4gICAgICAgIHRoaXMudmljdG9yeSA9IHRydWU7XG4gICAgICAgIGNvbnN0IHNwZWVkQm9udXMgPSBNYXRoLm1heCgwLCAodGhpcy5sZXZlbC5tYXhSZWZsZXhNcyAtIHRoaXMucGVha1JlZmxleE1zKSAqIDQwKTtcbiAgICAgICAgY29uc3QgdGlzc3VlQm9udXMgPSB0aGlzLnRpc3N1ZUludGVncml0eSAqIDEwO1xuICAgICAgICBjb25zdCBlZmZpY2llbmN5Qm9udXMgPVxuICAgICAgICAgICh0aGlzLmJ1ZGdldExlZnQubXllbGluICogNTAgKyB0aGlzLmJ1ZGdldExlZnQuYXhvbiAqIDIwICsgdGhpcy5idWRnZXRMZWZ0Lmp1bmN0aW9uICogMzUpO1xuICAgICAgICB0aGlzLnNjb3JlID0gMTAwMCArIHNwZWVkQm9udXMgKyB0aXNzdWVCb251cyArIGVmZmljaWVuY3lCb251cztcbiAgICAgICAgZXZlbnRzLnB1c2goeyB0eXBlOiAnY29tcGxldGUnLCBjb2w6IE1hdGguZmxvb3IodGhpcy5sZXZlbC5jb2xzIC8gMiksIHJvdzogTWF0aC5mbG9vcih0aGlzLmxldmVsLnJvd3MgLyAyKSB9KTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMudmljdG9yeSA9IGZhbHNlO1xuICAgICAgICBpZiAoIXJlZmxleE9rKSB7XG4gICAgICAgICAgdGhpcy5mYWlsUmVhc29uID1cbiAgICAgICAgICAgIHRoaXMucGVha1JlZmxleE1zID4gdGhpcy5sZXZlbC5tYXhSZWZsZXhNc1xuICAgICAgICAgICAgICA/IGBSZWZsZXggbGF0ZW5jeSAoJHt0aGlzLnBlYWtSZWZsZXhNc31tcykgZXhjZWVkZWQgJHt0aGlzLmxldmVsLm1heFJlZmxleE1zfW1zIGxpbWl0LiBVc2Ugc2hvcnRlciBNeWVsaW4gQXJjcyFgXG4gICAgICAgICAgICAgIDogJ1VyZ2VudCBoYXphcmQgc2lnbmFscyBmYWlsZWQgdG8gcmVhY2ggdGhlIFNwaW5hbCBNb3RvciBPdXRwdXQuJztcbiAgICAgICAgfSBlbHNlIGlmICh0aGlzLmJvdHRsZW5lY2tDb3VudCA+IDApIHtcbiAgICAgICAgICB0aGlzLmZhaWxSZWFzb24gPVxuICAgICAgICAgICAgJ1NpZ25hbCBib3R0bGVuZWNrIGRldGVjdGVkISBTZXBhcmF0ZSBzdHJlYW1zIHdpdGggQnJpZGdlcyBvciB1cGdyYWRlIGNvbmdlc3RlZCBBeG9ucyB0byBNeWVsaW4uJztcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLmZhaWxSZWFzb24gPSBgT25seSAke3RoaXMuY29ydGV4RGVsaXZlcmVkfS8ke3RoaXMuY29ydGV4RXhwZWN0ZWR9IGNsZWFuIHRlbGVtZXRyeSBidXJzdHMgcmVhY2hlZCB0aGUgU2Vuc29yeSBDb3J0ZXguYDtcbiAgICAgICAgfVxuICAgICAgICBldmVudHMucHVzaCh7IHR5cGU6ICdmYWlsJywgY29sOiAwLCByb3c6IDAsIHJlYXNvbjogdGhpcy5mYWlsUmVhc29uIH0pO1xuICAgICAgfVxuICAgIH1cblxuICAgIHJldHVybiBldmVudHM7XG4gIH1cblxuICBwcml2YXRlIHNwYXduUHVsc2UoXG4gICAga2luZDogJ2hhemFyZCcgfCAndGVsZW1ldHJ5JyxcbiAgICBzb3VyY2VJZDogc3RyaW5nLFxuICAgIGNvbDogbnVtYmVyLFxuICAgIHJvdzogbnVtYmVyLFxuICAgIGZyb21EaXI6IERpcmVjdGlvbiB8IG51bGwsXG4gICAgdG9EaXI6IERpcmVjdGlvbixcbiAgICBlbGFwc2VkTXM6IG51bWJlcixcbiAgICBib3R0bGVuZWNrZWQ6IGJvb2xlYW5cbiAgKTogdm9pZCB7XG4gICAgdGhpcy5wdWxzZXMucHVzaCh7XG4gICAgICBpZDogdGhpcy5uZXh0UHVsc2VJZCsrLFxuICAgICAga2luZCxcbiAgICAgIHNvdXJjZUlkLFxuICAgICAgY29sLFxuICAgICAgcm93LFxuICAgICAgZnJvbURpcixcbiAgICAgIHRvRGlyLFxuICAgICAgcHJvZ3Jlc3M6IDAuNDUsXG4gICAgICBzcGVlZFRpbGVzUGVyU2VjOiA0LjUsXG4gICAgICBlbGFwc2VkTXMsXG4gICAgICBib3R0bGVuZWNrZWQsXG4gICAgICBxdWV1ZWQ6IGZhbHNlLFxuICAgICAgcXVldWVUaW1lcjogMCxcbiAgICAgIGRvbmU6IGZhbHNlLFxuICAgICAgdHJhaWw6IFtdLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBhcHBseVRpc3N1ZUJ1cm4oY29sOiBudW1iZXIsIHJvdzogbnVtYmVyLCBsYWJlbDogc3RyaW5nLCBldmVudHM6IFNpbUV2ZW50W10pOiB2b2lkIHtcbiAgICB0aGlzLnRpc3N1ZUludGVncml0eSA9IE1hdGgubWF4KDAsIHRoaXMudGlzc3VlSW50ZWdyaXR5IC0gMjUpO1xuICAgIGV2ZW50cy5wdXNoKHtcbiAgICAgIHR5cGU6ICd0aXNzdWVfYnVybicsXG4gICAgICBjb2wsXG4gICAgICByb3csXG4gICAgICB0ZXh0OiBsYWJlbCxcbiAgICB9KTtcbiAgfVxuXG4gIGdldFNuYXBzaG90KCk6IFNpbVNuYXBzaG90IHtcbiAgICByZXR1cm4ge1xuICAgICAgcnVubmluZzogdGhpcy5ydW5uaW5nLFxuICAgICAgZmluaXNoZWQ6IHRoaXMuZmluaXNoZWQsXG4gICAgICB2aWN0b3J5OiB0aGlzLnZpY3RvcnksXG4gICAgICBmYWlsUmVhc29uOiB0aGlzLmZhaWxSZWFzb24sXG4gICAgICB0aXNzdWVJbnRlZ3JpdHk6IHRoaXMudGlzc3VlSW50ZWdyaXR5LFxuICAgICAgcGVha1JlZmxleE1zOiB0aGlzLnBlYWtSZWZsZXhNcyxcbiAgICAgIHJlZmxleERlbGl2ZXJlZDogdGhpcy5yZWZsZXhEZWxpdmVyZWQsXG4gICAgICByZWZsZXhFeHBlY3RlZDogdGhpcy5yZWZsZXhFeHBlY3RlZCxcbiAgICAgIGNvcnRleERlbGl2ZXJlZDogdGhpcy5jb3J0ZXhEZWxpdmVyZWQsXG4gICAgICBjb3J0ZXhFeHBlY3RlZDogdGhpcy5jb3J0ZXhFeHBlY3RlZCxcbiAgICAgIGJvdHRsZW5lY2tDb3VudDogdGhpcy5ib3R0bGVuZWNrQ291bnQsXG4gICAgICBmaW5lTW90b3JVbmxvY2tlZDogdGhpcy5maW5lTW90b3JVbmxvY2tlZCxcbiAgICAgIHNjb3JlOiB0aGlzLnNjb3JlLFxuICAgIH07XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBMZXZlbERlZiB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgTEVWRUxTOiBMZXZlbERlZltdID0gW1xuICB7XG4gICAgaWQ6IDEsXG4gICAgY29kZTogJ0NJUkNVSVQgMDEgLyAwNCcsXG4gICAgbmFtZTogJ0hvdCBTdG92ZSBTaG9ydGN1dCcsXG4gICAgaGludDogJ1dpcmUgSE9UIFNUT1ZFIHRvIFNQSU5BTCBNT1RPUiB3aXRoIGZhc3QgTXllbGluIChcdTIyNjQxNG1zKSwgYW5kIFRFTVAgdG8gQ09SVEVYIHdpdGggU3RhbmRhcmQgQXhvbi4nLFxuICAgIGNvbHM6IDcsXG4gICAgcm93czogNSxcbiAgICBtYXhSZWZsZXhNczogMTQsXG4gICAgbWF4Q29ydGV4TXM6IDM0LFxuICAgIGJ1ZGdldDoge1xuICAgICAgbXllbGluOiA2LFxuICAgICAgYXhvbjogMTAsXG4gICAgICBqdW5jdGlvbjogMSxcbiAgICB9LFxuICAgIG5vZGVzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnaGF6X3N0b3ZlJyxcbiAgICAgICAga2luZDogJ2hhemFyZCcsXG4gICAgICAgIGNvbDogMCxcbiAgICAgICAgcm93OiAzLFxuICAgICAgICBsYWJlbDogJ0hPVCBTVE9WRScsXG4gICAgICAgIHBvcnRzOiBbJ0UnXSxcbiAgICAgICAgc3RhcnREZWxheTogMC4zNSxcbiAgICAgICAgaW50ZXJ2YWw6IDEuMjUsXG4gICAgICAgIGJ1cnN0Q291bnQ6IDMsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ21vdF9oYW5kJyxcbiAgICAgICAga2luZDogJ21vdG9yJyxcbiAgICAgICAgY29sOiA2LFxuICAgICAgICByb3c6IDMsXG4gICAgICAgIGxhYmVsOiAnU1BJTkFMIE1PVE9SJyxcbiAgICAgICAgcG9ydHM6IFsnVycsICdOJywgJ1MnXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndGVsX3RlbXAnLFxuICAgICAgICBraW5kOiAndGVsZW1ldHJ5JyxcbiAgICAgICAgY29sOiAwLFxuICAgICAgICByb3c6IDEsXG4gICAgICAgIGxhYmVsOiAnVEVNUCBTRU5TT1InLFxuICAgICAgICBwb3J0czogWydFJ10sXG4gICAgICAgIHN0YXJ0RGVsYXk6IDAuMTUsXG4gICAgICAgIGludGVydmFsOiAxLjM1LFxuICAgICAgICBidXJzdENvdW50OiAzLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjb3JfbWFpbicsXG4gICAgICAgIGtpbmQ6ICdjb3J0ZXgnLFxuICAgICAgICBjb2w6IDYsXG4gICAgICAgIHJvdzogMSxcbiAgICAgICAgbGFiZWw6ICdDT1JURVggSFVCJyxcbiAgICAgICAgcG9ydHM6IFsnVycsICdOJywgJ1MnXSxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBwcmVzZXRDb25kdWl0czogW1xuICAgICAgeyBjb2w6IDEsIHJvdzogMywga2luZDogJ215ZWxpbicsIHNoYXBlOiAnc3RyYWlnaHQnLCByb3Q6IDAgfSxcbiAgICAgIHsgY29sOiAxLCByb3c6IDEsIGtpbmQ6ICdheG9uJywgc2hhcGU6ICdzdHJhaWdodCcsIHJvdDogMCB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogMixcbiAgICBjb2RlOiAnQ0lSQ1VJVCAwMiAvIDA0JyxcbiAgICBuYW1lOiAnQ3Jvc3MtU3RyZWFtIElzb2xhdGlvbicsXG4gICAgaGludDogJ1BhdGhzIGNyb3NzISBVc2UgYSBCcmlkZ2UgLyBULUp1bmN0aW9uIHRvIGtlZXAgU0hBUlAgUElOIGZhc3QgKFx1MjI2NDE4bXMpIHdpdGhvdXQgYm90dGxlbmVja2luZyB0ZWxlbWV0cnkuJyxcbiAgICBjb2xzOiA4LFxuICAgIHJvd3M6IDUsXG4gICAgbWF4UmVmbGV4TXM6IDE4LFxuICAgIG1heENvcnRleE1zOiA0NSxcbiAgICBidWRnZXQ6IHtcbiAgICAgIG15ZWxpbjogOSxcbiAgICAgIGF4b246IDEyLFxuICAgICAganVuY3Rpb246IDIsXG4gICAgfSxcbiAgICBub2RlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2hhel9waW4nLFxuICAgICAgICBraW5kOiAnaGF6YXJkJyxcbiAgICAgICAgY29sOiAwLFxuICAgICAgICByb3c6IDEsXG4gICAgICAgIGxhYmVsOiAnU0hBUlAgUElOJyxcbiAgICAgICAgcG9ydHM6IFsnRSddLFxuICAgICAgICBzdGFydERlbGF5OiAwLjMsXG4gICAgICAgIGludGVydmFsOiAxLjIsXG4gICAgICAgIGJ1cnN0Q291bnQ6IDMsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ21vdF9wdWxsJyxcbiAgICAgICAga2luZDogJ21vdG9yJyxcbiAgICAgICAgY29sOiA3LFxuICAgICAgICByb3c6IDMsXG4gICAgICAgIGxhYmVsOiAnU1BJTkFMIE1PVE9SJyxcbiAgICAgICAgcG9ydHM6IFsnVycsICdOJywgJ1MnXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndGVsX3ByZXNzJyxcbiAgICAgICAga2luZDogJ3RlbGVtZXRyeScsXG4gICAgICAgIGNvbDogMCxcbiAgICAgICAgcm93OiAzLFxuICAgICAgICBsYWJlbDogJ0dSSVAgUFJFU1MuJyxcbiAgICAgICAgcG9ydHM6IFsnRSddLFxuICAgICAgICBzdGFydERlbGF5OiAwLjI1LFxuICAgICAgICBpbnRlcnZhbDogMS4yLFxuICAgICAgICBidXJzdENvdW50OiAzLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjb3JfZmluZScsXG4gICAgICAgIGtpbmQ6ICdjb3J0ZXgnLFxuICAgICAgICBjb2w6IDcsXG4gICAgICAgIHJvdzogMSxcbiAgICAgICAgbGFiZWw6ICdDT1JURVggSFVCJyxcbiAgICAgICAgcG9ydHM6IFsnVycsICdOJywgJ1MnXSxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAzLFxuICAgIGNvZGU6ICdDSVJDVUlUIDAzIC8gMDQnLFxuICAgIG5hbWU6ICdJbnRlcmZlcmVuY2UgJiBCb3R0bGVuZWNrJyxcbiAgICBoaW50OiAnQ2xlYW4gVGVsZW1ldHJ5IGludG8gQ09SVEVYIGNsZWFycyBuZWFyYnkgU2lnbmFsIEludGVyZmVyZW5jZSEgQXZvaWQgc2hhcmluZyBhIHNsb3cgQXhvbiBiZXR3ZWVuIHN0cmVhbXMuJyxcbiAgICBjb2xzOiA4LFxuICAgIHJvd3M6IDYsXG4gICAgbWF4UmVmbGV4TXM6IDE4LFxuICAgIG1heENvcnRleE1zOiA0MixcbiAgICBidWRnZXQ6IHtcbiAgICAgIG15ZWxpbjogMTAsXG4gICAgICBheG9uOiAxNixcbiAgICAgIGp1bmN0aW9uOiAzLFxuICAgIH0sXG4gICAgbm9kZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0ZWxfdGVtcCcsXG4gICAgICAgIGtpbmQ6ICd0ZWxlbWV0cnknLFxuICAgICAgICBjb2w6IDAsXG4gICAgICAgIHJvdzogMSxcbiAgICAgICAgbGFiZWw6ICdURU1QIERBVEEnLFxuICAgICAgICBwb3J0czogWydFJ10sXG4gICAgICAgIHN0YXJ0RGVsYXk6IDAuMSxcbiAgICAgICAgaW50ZXJ2YWw6IDEuMzUsXG4gICAgICAgIGJ1cnN0Q291bnQ6IDMsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3RlbF9wcmVzcycsXG4gICAgICAgIGtpbmQ6ICd0ZWxlbWV0cnknLFxuICAgICAgICBjb2w6IDAsXG4gICAgICAgIHJvdzogMixcbiAgICAgICAgbGFiZWw6ICdQUkVTU1VSRScsXG4gICAgICAgIHBvcnRzOiBbJ0UnXSxcbiAgICAgICAgc3RhcnREZWxheTogMC4xNSxcbiAgICAgICAgaW50ZXJ2YWw6IDEuMzUsXG4gICAgICAgIGJ1cnN0Q291bnQ6IDMsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2Nvcl9tYWluJyxcbiAgICAgICAga2luZDogJ2NvcnRleCcsXG4gICAgICAgIGNvbDogNixcbiAgICAgICAgcm93OiAxLFxuICAgICAgICBsYWJlbDogJ0NPUlRFWCBIVUInLFxuICAgICAgICBwb3J0czogWydXJywgJ1MnLCAnRSddLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdoYXpfc3RvdmUnLFxuICAgICAgICBraW5kOiAnaGF6YXJkJyxcbiAgICAgICAgY29sOiAwLFxuICAgICAgICByb3c6IDQsXG4gICAgICAgIGxhYmVsOiAnSE9UIFNUT1ZFJyxcbiAgICAgICAgcG9ydHM6IFsnRSddLFxuICAgICAgICBzdGFydERlbGF5OiAwLjg1LFxuICAgICAgICBpbnRlcnZhbDogMS4yNSxcbiAgICAgICAgYnVyc3RDb3VudDogMyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnbW90X2FybScsXG4gICAgICAgIGtpbmQ6ICdtb3RvcicsXG4gICAgICAgIGNvbDogNyxcbiAgICAgICAgcm93OiA0LFxuICAgICAgICBsYWJlbDogJ1NQSU5BTCBNT1RPUicsXG4gICAgICAgIHBvcnRzOiBbJ1cnLCAnTicsICdTJ10sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2ludF9ub2lzZTEnLFxuICAgICAgICBraW5kOiAnaW50ZXJmZXJlbmNlJyxcbiAgICAgICAgY29sOiA0LFxuICAgICAgICByb3c6IDMsXG4gICAgICAgIGxhYmVsOiAnTk9JU0UnLFxuICAgICAgICBwb3J0czogW10sXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogNCxcbiAgICBjb2RlOiAnQ0lSQ1VJVCAwNCAvIDA0JyxcbiAgICBuYW1lOiAnRnVsbCBOZXVyYWwgQXJjaGl0ZWN0dXJlJyxcbiAgICBoaW50OiAnRHVhbCBoYXphcmRzIChcdTIyNjQyMG1zKSArIGR1YWwgdGVsZW1ldHJ5IHRvIENvcnRleCEgUHJpb3JpdGl6ZSBNeWVsaW4gZm9yIHJlZmxleGVzIGFuZCBicmlkZ2VzIGZvciBjbGVhbiBjcm9zc2luZ3MuJyxcbiAgICBjb2xzOiA5LFxuICAgIHJvd3M6IDYsXG4gICAgbWF4UmVmbGV4TXM6IDIwLFxuICAgIG1heENvcnRleE1zOiA0OCxcbiAgICBidWRnZXQ6IHtcbiAgICAgIG15ZWxpbjogMTgsXG4gICAgICBheG9uOiAxOCxcbiAgICAgIGp1bmN0aW9uOiA0LFxuICAgIH0sXG4gICAgbm9kZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdoYXpfc3RvdmUnLFxuICAgICAgICBraW5kOiAnaGF6YXJkJyxcbiAgICAgICAgY29sOiAwLFxuICAgICAgICByb3c6IDEsXG4gICAgICAgIGxhYmVsOiAnSE9UIFNUT1ZFJyxcbiAgICAgICAgcG9ydHM6IFsnRSddLFxuICAgICAgICBzdGFydERlbGF5OiAwLjY1LFxuICAgICAgICBpbnRlcnZhbDogMS4zLFxuICAgICAgICBidXJzdENvdW50OiAzLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdtb3RfdXBwZXInLFxuICAgICAgICBraW5kOiAnbW90b3InLFxuICAgICAgICBjb2w6IDgsXG4gICAgICAgIHJvdzogMixcbiAgICAgICAgbGFiZWw6ICdNT1RPUiBBJyxcbiAgICAgICAgcG9ydHM6IFsnVycsICdOJywgJ1MnXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnaGF6X2ltcGFjdCcsXG4gICAgICAgIGtpbmQ6ICdoYXphcmQnLFxuICAgICAgICBjb2w6IDAsXG4gICAgICAgIHJvdzogNSxcbiAgICAgICAgbGFiZWw6ICdJTVBBQ1QnLFxuICAgICAgICBwb3J0czogWydFJ10sXG4gICAgICAgIHN0YXJ0RGVsYXk6IDAuODUsXG4gICAgICAgIGludGVydmFsOiAxLjMsXG4gICAgICAgIGJ1cnN0Q291bnQ6IDMsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ21vdF9sb3dlcicsXG4gICAgICAgIGtpbmQ6ICdtb3RvcicsXG4gICAgICAgIGNvbDogOCxcbiAgICAgICAgcm93OiA0LFxuICAgICAgICBsYWJlbDogJ01PVE9SIEInLFxuICAgICAgICBwb3J0czogWydXJywgJ04nLCAnUyddLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0ZWxfdGVtcCcsXG4gICAgICAgIGtpbmQ6ICd0ZWxlbWV0cnknLFxuICAgICAgICBjb2w6IDAsXG4gICAgICAgIHJvdzogMyxcbiAgICAgICAgbGFiZWw6ICdURU1QIERBVEEnLFxuICAgICAgICBwb3J0czogWydFJ10sXG4gICAgICAgIHN0YXJ0RGVsYXk6IDAuMTIsXG4gICAgICAgIGludGVydmFsOiAxLjQsXG4gICAgICAgIGJ1cnN0Q291bnQ6IDMsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3RlbF9wcmVzcycsXG4gICAgICAgIGtpbmQ6ICd0ZWxlbWV0cnknLFxuICAgICAgICBjb2w6IDMsXG4gICAgICAgIHJvdzogNSxcbiAgICAgICAgbGFiZWw6ICdQUkVTU1VSRScsXG4gICAgICAgIHBvcnRzOiBbJ04nLCAnRSddLFxuICAgICAgICBzdGFydERlbGF5OiAwLjIyLFxuICAgICAgICBpbnRlcnZhbDogMS40LFxuICAgICAgICBidXJzdENvdW50OiAzLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjb3JfY3Jvd24nLFxuICAgICAgICBraW5kOiAnY29ydGV4JyxcbiAgICAgICAgY29sOiA1LFxuICAgICAgICByb3c6IDAsXG4gICAgICAgIGxhYmVsOiAnQ09SVEVYIEhVQicsXG4gICAgICAgIHBvcnRzOiBbJ1cnLCAnUycsICdFJ10sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2ludF8xJyxcbiAgICAgICAga2luZDogJ2ludGVyZmVyZW5jZScsXG4gICAgICAgIGNvbDogNCxcbiAgICAgICAgcm93OiAyLFxuICAgICAgICBsYWJlbDogJ05PSVNFJyxcbiAgICAgICAgcG9ydHM6IFtdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdpbnRfMicsXG4gICAgICAgIGtpbmQ6ICdpbnRlcmZlcmVuY2UnLFxuICAgICAgICBjb2w6IDUsXG4gICAgICAgIHJvdzogNCxcbiAgICAgICAgbGFiZWw6ICdOT0lTRScsXG4gICAgICAgIHBvcnRzOiBbXSxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbl07XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmNvbnN0IFRSQUNLUzogUmVjb3JkPHN0cmluZywgc3RyaW5nPiA9IHtcbiAgYmdtOiAnYXNzZXRzL2F1ZGlvL2JnbV9uZXVyYWwubXAzJyxcbiAgcGxhY2U6ICdhc3NldHMvYXVkaW8vc2Z4X3BsYWNlLndhdicsXG4gIHJvdGF0ZTogJ2Fzc2V0cy9hdWRpby9zZnhfcm90YXRlLndhdicsXG4gIGVyYXNlOiAnYXNzZXRzL2F1ZGlvL3NmeF9lcmFzZS53YXYnLFxuICBwdWxzZTogJ2Fzc2V0cy9hdWRpby9zZnhfcHVsc2Uud2F2JyxcbiAgcmVmbGV4OiAnYXNzZXRzL2F1ZGlvL3NmeF9yZWZsZXgud2F2JyxcbiAgY29ydGV4OiAnYXNzZXRzL2F1ZGlvL3NmeF9jb3J0ZXgud2F2JyxcbiAgYm90dGxlbmVjazogJ2Fzc2V0cy9hdWRpby9zZnhfYm90dGxlbmVjay53YXYnLFxuICBkYW1hZ2U6ICdhc3NldHMvYXVkaW8vc2Z4X2RhbWFnZS53YXYnLFxuICB2aWN0b3J5OiAnYXNzZXRzL2F1ZGlvL3NmeF92aWN0b3J5LndhdicsXG4gIHVpOiAnYXNzZXRzL2F1ZGlvL3NmeF91aS53YXYnLFxufTtcblxuZXhwb3J0IGNsYXNzIEdhbWVBdWRpbyB7XG4gIHByaXZhdGUgbWFuYWdlciA9IGNyZWF0ZUF1ZGlvKHtcbiAgICBiZ21Wb2x1bWU6IDAuMzQsXG4gICAgc2Z4Vm9sdW1lOiAwLjcyLFxuICAgIG11dGVTdG9yYWdlS2V5OiAncmVmbGV4X2FyY19yb3V0ZXJfbXV0ZWQnLFxuICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNDUsXG4gIH0pO1xuXG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIGFzeW5jIGluaXQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKHRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCB0aGlzLm1hbmFnZXIubG9hZChUUkFDS1MpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gQXVkaW8gZGVjb2RlIG1heSBmYWlsIG9uIHJlc3RyaWN0ZWQgZW52aXJvbm1lbnRzOyBzdGF5IHJlc2lsaWVudFxuICAgIH1cbiAgfVxuXG4gIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRyeSB7XG4gICAgICB0aGlzLm1hbmFnZXIudW5sb2NrKCk7XG4gICAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgICB0aGlzLm1hbmFnZXIucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzQsIGZhZGVNczogNjAwIH0pO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gSWdub3JlIGF1dG9wbGF5IGVycm9ycyBwcmlvciB0byBnZXN0dXJlXG4gICAgfVxuICB9XG5cbiAgcGxheShrZXk6IGtleW9mIHR5cGVvZiBUUkFDS1MsIG9wdHM/OiB7IHZvbHVtZT86IG51bWJlcjsgcmF0ZT86IG51bWJlcjsgaml0dGVyPzogbnVtYmVyOyBtaW5HYXBNcz86IG51bWJlciB9KTogdm9pZCB7XG4gICAgdHJ5IHtcbiAgICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KGtleSwgb3B0cyk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBJZ25vcmUgYXVkaW8gZXJyb3JzXG4gICAgfVxuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIHRoaXMubWFuYWdlci50b2dnbGVNdXRlKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuICB9XG5cbiAgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIHRoaXMubWFuYWdlci5pc011dGVkKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuICB9XG59XG5cbmV4cG9ydCBjb25zdCBnYW1lQXVkaW8gPSBuZXcgR2FtZUF1ZGlvKCk7XG4iLCAiaW1wb3J0IHsgbG9hZFN0YXRlLCBzYXZlU3RhdGUsIHJlZ2lzdGVyQXV0b1NhdmUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IFNhdmVEYXRhIH0gZnJvbSAnLi90eXBlcyc7XG5cbmNvbnN0IFNBVkVfS0VZID0gJ3JlZmxleF9hcmNfcm91dGVyX3YxJztcblxuZXhwb3J0IGNvbnN0IERFRkFVTFRfU0FWRTogU2F2ZURhdGEgPSB7XG4gIHNjaGVtYVZlcnNpb246IDEsXG4gIHVubG9ja2VkTGV2ZWw6IDAsXG4gIGNvbXBsZXRlZExldmVsczogW10sXG4gIGJlc3RTY29yZXM6IHt9LFxuICBiZXN0UmVmbGV4TXM6IHt9LFxufTtcblxubGV0IGNhY2hlZFNhdmU6IFNhdmVEYXRhID0gc3RydWN0dXJlZENsb25lKERFRkFVTFRfU0FWRSk7XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBoeWRyYXRlU2F2ZSgpOiBQcm9taXNlPFNhdmVEYXRhPiB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gYXdhaXQgbG9hZFN0YXRlPFBhcnRpYWw8U2F2ZURhdGE+PihTQVZFX0tFWSwgREVGQVVMVF9TQVZFKTtcbiAgICBpZiAoIXJhdyB8fCB0eXBlb2YgcmF3ICE9PSAnb2JqZWN0Jykge1xuICAgICAgY2FjaGVkU2F2ZSA9IHN0cnVjdHVyZWRDbG9uZShERUZBVUxUX1NBVkUpO1xuICAgICAgcmV0dXJuIGNhY2hlZFNhdmU7XG4gICAgfVxuICAgIGNhY2hlZFNhdmUgPSB7XG4gICAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgICAgdW5sb2NrZWRMZXZlbDogTnVtYmVyLmlzRmluaXRlKHJhdy51bmxvY2tlZExldmVsKSA/IE1hdGgubWF4KDAsIE1hdGgubWluKDMsIE51bWJlcihyYXcudW5sb2NrZWRMZXZlbCkpKSA6IDAsXG4gICAgICBjb21wbGV0ZWRMZXZlbHM6IEFycmF5LmlzQXJyYXkocmF3LmNvbXBsZXRlZExldmVscylcbiAgICAgICAgPyByYXcuY29tcGxldGVkTGV2ZWxzLmZpbHRlcigobikgPT4gTnVtYmVyLmlzRmluaXRlKG4pKVxuICAgICAgICA6IFtdLFxuICAgICAgYmVzdFNjb3JlczogcmF3LmJlc3RTY29yZXMgJiYgdHlwZW9mIHJhdy5iZXN0U2NvcmVzID09PSAnb2JqZWN0JyA/IHsgLi4ucmF3LmJlc3RTY29yZXMgfSA6IHt9LFxuICAgICAgYmVzdFJlZmxleE1zOiByYXcuYmVzdFJlZmxleE1zICYmIHR5cGVvZiByYXcuYmVzdFJlZmxleE1zID09PSAnb2JqZWN0JyA/IHsgLi4ucmF3LmJlc3RSZWZsZXhNcyB9IDoge30sXG4gICAgfTtcbiAgfSBjYXRjaCB7XG4gICAgY2FjaGVkU2F2ZSA9IHN0cnVjdHVyZWRDbG9uZShERUZBVUxUX1NBVkUpO1xuICB9XG4gIHJldHVybiBjYWNoZWRTYXZlO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZ2V0U2F2ZSgpOiBTYXZlRGF0YSB7XG4gIHJldHVybiBjYWNoZWRTYXZlO1xufVxuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gcmVjb3JkTGV2ZWxDb21wbGV0ZShsZXZlbElkeDogbnVtYmVyLCBzY29yZTogbnVtYmVyLCBwZWFrUmVmbGV4TXM6IG51bWJlcik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoIWNhY2hlZFNhdmUuY29tcGxldGVkTGV2ZWxzLmluY2x1ZGVzKGxldmVsSWR4KSkge1xuICAgIGNhY2hlZFNhdmUuY29tcGxldGVkTGV2ZWxzLnB1c2gobGV2ZWxJZHgpO1xuICB9XG4gIGNhY2hlZFNhdmUudW5sb2NrZWRMZXZlbCA9IE1hdGgubWF4KGNhY2hlZFNhdmUudW5sb2NrZWRMZXZlbCwgTWF0aC5taW4oMywgbGV2ZWxJZHggKyAxKSk7XG4gIGNvbnN0IHByZXZTY29yZSA9IGNhY2hlZFNhdmUuYmVzdFNjb3Jlc1tsZXZlbElkeF0gPz8gMDtcbiAgaWYgKHNjb3JlID4gcHJldlNjb3JlKSB7XG4gICAgY2FjaGVkU2F2ZS5iZXN0U2NvcmVzW2xldmVsSWR4XSA9IHNjb3JlO1xuICB9XG4gIGNvbnN0IHByZXZNcyA9IGNhY2hlZFNhdmUuYmVzdFJlZmxleE1zW2xldmVsSWR4XTtcbiAgaWYgKHBlYWtSZWZsZXhNcyA+IDAgJiYgKCFOdW1iZXIuaXNGaW5pdGUocHJldk1zKSB8fCBwZWFrUmVmbGV4TXMgPCBwcmV2TXMpKSB7XG4gICAgY2FjaGVkU2F2ZS5iZXN0UmVmbGV4TXNbbGV2ZWxJZHhdID0gTWF0aC5yb3VuZChwZWFrUmVmbGV4TXMpO1xuICB9XG4gIHRyeSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKFNBVkVfS0VZLCBjYWNoZWRTYXZlKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIHN0b3JhZ2UgcXVvdGEgLyBvZmZsaW5lIGVycm9yc1xuICB9XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBpbml0QXV0b1NhdmUoKTogKCkgPT4gdm9pZCB7XG4gIHJldHVybiByZWdpc3RlckF1dG9TYXZlKCgpID0+IGNhY2hlZFNhdmUsIHsgaW50ZXJ2YWxNczogMTUwMDAsIGtleTogU0FWRV9LRVkgfSk7XG59XG4iLCAiaW1wb3J0IHsgTEVWRUxTIH0gZnJvbSAnLi9sZXZlbHMnO1xuaW1wb3J0IHsgVG9vbE1vZGUgfSBmcm9tICcuL3R5cGVzJztcbmltcG9ydCB7IENpcmN1aXRTY2VuZSB9IGZyb20gJy4vc2NlbmVzL0NpcmN1aXRTY2VuZSc7XG5pbXBvcnQgeyBnYW1lQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IGdldFNhdmUsIHJlY29yZExldmVsQ29tcGxldGUgfSBmcm9tICcuL3N0b3JhZ2UnO1xuXG5leHBvcnQgY2xhc3MgVUlDb250cm9sbGVyIHtcbiAgcHJpdmF0ZSBzY2VuZTogQ2lyY3VpdFNjZW5lO1xuXG4gIHByaXZhdGUgaHVkVG9wID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC10b3AnKSE7XG4gIHByaXZhdGUgaHVkQm90dG9tID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1ib3R0b20nKSE7XG4gIHByaXZhdGUgaGludFN0cmlwID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2hpbnQtc3RyaXAnKSE7XG4gIHByaXZhdGUgdGl0bGVPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW92ZXJsYXknKSE7XG4gIHByaXZhdGUgcmVzdWx0T3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXN1bHQtb3ZlcmxheScpITtcblxuICBwcml2YXRlIGVsTGV2ZWxUYWcgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWxldmVsLXRhZycpITtcbiAgcHJpdmF0ZSBlbExldmVsTmFtZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtbGV2ZWwtbmFtZScpITtcbiAgcHJpdmF0ZSBlbFRpc3N1ZVZhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtdGlzc3VlLXZhbCcpITtcbiAgcHJpdmF0ZSBlbFRpc3N1ZUZpbGwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXRpc3N1ZS1maWxsJykhO1xuICBwcml2YXRlIGVsTGF0ZW5jeVZhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtbGF0ZW5jeS12YWwnKSE7XG4gIHByaXZhdGUgZWxMYXRlbmN5VGFyZ2V0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1sYXRlbmN5LXRhcmdldCcpITtcbiAgcHJpdmF0ZSBlbENvcnRleFZhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtY29ydGV4LXZhbCcpITtcblxuICBwcml2YXRlIGNvdW50TXllbGluID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvdW50LW15ZWxpbicpITtcbiAgcHJpdmF0ZSBjb3VudEF4b24gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY291bnQtYXhvbicpITtcbiAgcHJpdmF0ZSBjb3VudEp1bmN0aW9uID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvdW50LWp1bmN0aW9uJykhO1xuXG4gIHByaXZhdGUgYnRuUnVuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1ydW4nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5SZXNldCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmVzZXQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5TdGFydCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5NdXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuTGV2ZWxzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1sZXZlbHMnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5FZGl0Q2lyY3VpdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZWRpdC1jaXJjdWl0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuTmV4dExldmVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1uZXh0LWxldmVsJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSB0aXRsZUxldmVsUGlsbHMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtbGV2ZWwtcGlsbHMnKSE7XG5cbiAgcHJpdmF0ZSByZXNFeWVicm93ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Jlc3VsdC1leWVicm93JykhO1xuICBwcml2YXRlIHJlc1RpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Jlc3VsdC10aXRsZScpITtcbiAgcHJpdmF0ZSByZXNEZXNjID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Jlc3VsdC1kZXNjJykhO1xuICBwcml2YXRlIHJlc0xhdGVuY3kgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzLWxhdGVuY3knKSE7XG4gIHByaXZhdGUgcmVzVGlzc3VlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Jlcy10aXNzdWUnKSE7XG4gIHByaXZhdGUgcmVzQm90dGxlbmVja3MgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzLWJvdHRsZW5lY2tzJykhO1xuXG4gIHByaXZhdGUgdG9vbEJ1dHRvbnM6IE5vZGVMaXN0T2Y8SFRNTEJ1dHRvbkVsZW1lbnQ+O1xuXG4gIGNvbnN0cnVjdG9yKHNjZW5lOiBDaXJjdWl0U2NlbmUpIHtcbiAgICB0aGlzLnNjZW5lID0gc2NlbmU7XG4gICAgdGhpcy50b29sQnV0dG9ucyA9IGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCcudG9vbC1idG4nKTtcbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgICB0aGlzLnJlbmRlckxldmVsUGlsbHMoKTtcbiAgICB0aGlzLnVwZGF0ZU11dGVMYWJlbCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIHRoaXMuYnRuU3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBnYW1lQXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIGdhbWVBdWRpby5wbGF5KCd1aScpO1xuICAgICAgdGhpcy5lbnRlckdhbWUodGhpcy5zY2VuZS5jdXJyZW50TGV2ZWxJbmRleCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bkxldmVscy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGdhbWVBdWRpby5wbGF5KCd1aScpO1xuICAgICAgdGhpcy5zY2VuZS5zdG9wU2ltdWxhdGlvbigpO1xuICAgICAgdGhpcy5zaG93VGl0bGUoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGdhbWVBdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgZ2FtZUF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMudXBkYXRlTXV0ZUxhYmVsKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blJlc2V0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgZ2FtZUF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLnNjZW5lLnJlc2V0Qm9hcmQoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuUnVuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgZ2FtZUF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBpZiAodGhpcy5zY2VuZS5zaW0ucnVubmluZykge1xuICAgICAgICBnYW1lQXVkaW8ucGxheSgndWknKTtcbiAgICAgICAgdGhpcy5zY2VuZS5zdG9wU2ltdWxhdGlvbigpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5yZXN1bHRPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgICB0aGlzLnNjZW5lLnN0YXJ0U2ltdWxhdGlvbigpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5idG5FZGl0Q2lyY3VpdC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGdhbWVBdWRpby5wbGF5KCd1aScpO1xuICAgICAgdGhpcy5yZXN1bHRPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5zY2VuZS5zdG9wU2ltdWxhdGlvbigpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5OZXh0TGV2ZWwuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBnYW1lQXVkaW8ucGxheSgndWknKTtcbiAgICAgIHRoaXMucmVzdWx0T3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIGNvbnN0IG5leHRJZHggPSAodGhpcy5zY2VuZS5jdXJyZW50TGV2ZWxJbmRleCArIDEpICUgTEVWRUxTLmxlbmd0aDtcbiAgICAgIHRoaXMuc2NlbmUubG9hZExldmVsKG5leHRJZHgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy50b29sQnV0dG9ucy5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgZ2FtZUF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIGdhbWVBdWRpby5wbGF5KCd1aScsIHsgcmF0ZTogMS4xNSB9KTtcbiAgICAgICAgY29uc3QgdG9vbCA9IGJ0bi5kYXRhc2V0LnRvb2wgYXMgVG9vbE1vZGU7XG4gICAgICAgIHRoaXMuc2NlbmUuc2V0VG9vbCh0b29sKTtcbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NlbmUuaXNUaXRsZU1vZGUpIHtcbiAgICAgICAgaWYgKGUuY29kZSA9PT0gJ1NwYWNlJyB8fCBlLmNvZGUgPT09ICdFbnRlcicpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgZ2FtZUF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgICAgdGhpcy5lbnRlckdhbWUodGhpcy5zY2VuZS5jdXJyZW50TGV2ZWxJbmRleCk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGUuY29kZSA9PT0gJ1NwYWNlJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIGlmICghdGhpcy5yZXN1bHRPdmVybGF5LmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykpIHtcbiAgICAgICAgICB0aGlzLnJlc3VsdE92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICAgICAgdGhpcy5zY2VuZS5zdG9wU2ltdWxhdGlvbigpO1xuICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgICBpZiAodGhpcy5zY2VuZS5zaW0ucnVubmluZykgdGhpcy5zY2VuZS5zdG9wU2ltdWxhdGlvbigpO1xuICAgICAgICBlbHNlIHRoaXMuc2NlbmUuc3RhcnRTaW11bGF0aW9uKCk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnMScpIHtcbiAgICAgICAgdGhpcy5zY2VuZS5zZXRUb29sKCdteWVsaW4nKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICcyJykge1xuICAgICAgICB0aGlzLnNjZW5lLnNldFRvb2woJ2F4b24nKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICczJykge1xuICAgICAgICB0aGlzLnNjZW5lLnNldFRvb2woJ2p1bmN0aW9uJyk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnNCcgfHwgZS5rZXkudG9Mb3dlckNhc2UoKSA9PT0gJ3EnKSB7XG4gICAgICAgIHRoaXMuc2NlbmUuc2V0VG9vbCgncm90YXRlJyk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnNScgfHwgZS5rZXkudG9Mb3dlckNhc2UoKSA9PT0gJ3gnKSB7XG4gICAgICAgIHRoaXMuc2NlbmUuc2V0VG9vbCgnZXJhc2UnKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkudG9Mb3dlckNhc2UoKSA9PT0gJ3InKSB7XG4gICAgICAgIHRoaXMuc2NlbmUucmVzZXRCb2FyZCgpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZW50ZXJHYW1lKGxldmVsSWR4OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnNjZW5lLmlzVGl0bGVNb2RlID0gZmFsc2U7XG4gICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5yZXN1bHRPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuaHVkVG9wLmNsYXNzTGlzdC5hZGQoJ3Zpc2libGUnKTtcbiAgICB0aGlzLmh1ZEJvdHRvbS5jbGFzc0xpc3QuYWRkKCd2aXNpYmxlJyk7XG4gICAgdGhpcy5oaW50U3RyaXAuY2xhc3NMaXN0LmFkZCgndmlzaWJsZScpO1xuICAgIHRoaXMuc2NlbmUubG9hZExldmVsKGxldmVsSWR4KTtcbiAgICB0aGlzLnN5bmNIdWQoKTtcbiAgfVxuXG4gIHNob3dUaXRsZSgpOiB2b2lkIHtcbiAgICB0aGlzLnNjZW5lLmlzVGl0bGVNb2RlID0gdHJ1ZTtcbiAgICB0aGlzLnJlbmRlckxldmVsUGlsbHMoKTtcbiAgICB0aGlzLnJlc3VsdE92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5odWRUb3AuY2xhc3NMaXN0LnJlbW92ZSgndmlzaWJsZScpO1xuICAgIHRoaXMuaHVkQm90dG9tLmNsYXNzTGlzdC5yZW1vdmUoJ3Zpc2libGUnKTtcbiAgICB0aGlzLmhpbnRTdHJpcC5jbGFzc0xpc3QucmVtb3ZlKCd2aXNpYmxlJyk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckxldmVsUGlsbHMoKTogdm9pZCB7XG4gICAgY29uc3Qgc2F2ZSA9IGdldFNhdmUoKTtcbiAgICB0aGlzLnRpdGxlTGV2ZWxQaWxscy5pbm5lckhUTUwgPSAnJztcbiAgICBMRVZFTFMuZm9yRWFjaCgobHZsLCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYnRuLmNsYXNzTmFtZSA9ICdsdmwtcGlsbCc7XG4gICAgICBjb25zdCBkb25lID0gc2F2ZS5jb21wbGV0ZWRMZXZlbHMuaW5jbHVkZXMoaWR4KTtcbiAgICAgIGlmIChkb25lKSBidG4uY2xhc3NMaXN0LmFkZCgnY29tcGxldGVkJyk7XG4gICAgICBidG4udGV4dENvbnRlbnQgPSBgJHtkb25lID8gJ1x1MjcxMyAnIDogJyd9MCR7aWR4ICsgMX0gXHUwMEI3ICR7bHZsLm5hbWV9YDtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgZ2FtZUF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIGdhbWVBdWRpby5wbGF5KCd1aScpO1xuICAgICAgICB0aGlzLmVudGVyR2FtZShpZHgpO1xuICAgICAgfSk7XG4gICAgICB0aGlzLnRpdGxlTGV2ZWxQaWxscy5hcHBlbmRDaGlsZChidG4pO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVNdXRlTGFiZWwoKTogdm9pZCB7XG4gICAgY29uc3QgbXV0ZWQgPSBnYW1lQXVkaW8uaXNNdXRlZCgpO1xuICAgIHRoaXMuYnRuTXV0ZS50ZXh0Q29udGVudCA9IG11dGVkID8gJ1NGWCBPRkYnIDogJ1NGWCBPTic7XG4gIH1cblxuICBzeW5jSHVkKCk6IHZvaWQge1xuICAgIGNvbnN0IHNpbSA9IHRoaXMuc2NlbmUuc2ltO1xuICAgIGlmICghc2ltKSByZXR1cm47XG4gICAgY29uc3QgbHZsID0gc2ltLmxldmVsO1xuXG4gICAgdGhpcy5lbExldmVsVGFnLnRleHRDb250ZW50ID0gbHZsLmNvZGU7XG4gICAgdGhpcy5lbExldmVsTmFtZS50ZXh0Q29udGVudCA9IGx2bC5uYW1lO1xuICAgIHRoaXMuaGludFN0cmlwLnRleHRDb250ZW50ID0gbHZsLmhpbnQ7XG5cbiAgICB0aGlzLmVsVGlzc3VlVmFsLnRleHRDb250ZW50ID0gYCR7c2ltLnRpc3N1ZUludGVncml0eX0lYDtcbiAgICB0aGlzLmVsVGlzc3VlRmlsbC5zdHlsZS53aWR0aCA9IGAke3NpbS50aXNzdWVJbnRlZ3JpdHl9JWA7XG4gICAgdGhpcy5lbFRpc3N1ZUZpbGwuc3R5bGUuYmFja2dyb3VuZCA9XG4gICAgICBzaW0udGlzc3VlSW50ZWdyaXR5ID4gNTBcbiAgICAgICAgPyAnbGluZWFyLWdyYWRpZW50KDkwZGVnLCAjZmY1YTVmLCAjZmY4ZTZlKSdcbiAgICAgICAgOiAnbGluZWFyLWdyYWRpZW50KDkwZGVnLCAjZmYyYTJhLCAjZmY1YTVmKSc7XG5cbiAgICAvLyBMYXRlbmN5IGRpc3BsYXk6IGxpdmUgcGVhayBkdXJpbmcgc2ltLCBvciBzdGF0aWMgcm91dGUgcHJldmlldyB3aGlsZSBlZGl0aW5nIVxuICAgIGlmIChzaW0ucnVubmluZyB8fCBzaW0uZmluaXNoZWQpIHtcbiAgICAgIGNvbnN0IG1zID0gc2ltLnBlYWtSZWZsZXhNcztcbiAgICAgIHRoaXMuZWxMYXRlbmN5VmFsLnRleHRDb250ZW50ID0gbXMgPiAwID8gYCR7bXN9IG1zYCA6ICctLSBtcyc7XG4gICAgICB0aGlzLmVsTGF0ZW5jeVZhbC5jbGFzc05hbWUgPSBgaHVkLXZhbHVlICR7bXMgPiBsdmwubWF4UmVmbGV4TXMgPyAnY29yYWwnIDogJ21pbnQnfWA7XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IGVzdCA9IHNpbS5lc3RpbWF0ZVJlZmxleExhdGVuY3lNcygpO1xuICAgICAgdGhpcy5lbExhdGVuY3lWYWwudGV4dENvbnRlbnQgPSBlc3QgIT09IG51bGwgPyBgfiR7ZXN0fSBtc2AgOiAnLS0gbXMnO1xuICAgICAgdGhpcy5lbExhdGVuY3lWYWwuY2xhc3NOYW1lID0gYGh1ZC12YWx1ZSAke2VzdCAhPT0gbnVsbCAmJiBlc3QgPD0gbHZsLm1heFJlZmxleE1zID8gJ21pbnQnIDogZXN0ICE9PSBudWxsID8gJ2FtYmVyJyA6ICcnfWA7XG4gICAgfVxuICAgIHRoaXMuZWxMYXRlbmN5VGFyZ2V0LnRleHRDb250ZW50ID0gYFRhcmdldCBcdTIyNjQgJHtsdmwubWF4UmVmbGV4TXN9bXNgO1xuXG4gICAgdGhpcy5lbENvcnRleFZhbC50ZXh0Q29udGVudCA9IGAke3NpbS5jb3J0ZXhEZWxpdmVyZWR9IC8gJHtzaW0uY29ydGV4RXhwZWN0ZWR9YDtcbiAgICB0aGlzLmVsQ29ydGV4VmFsLmNsYXNzTmFtZSA9IGBodWQtdmFsdWUgJHtzaW0uY29ydGV4RGVsaXZlcmVkID49IHNpbS5jb3J0ZXhFeHBlY3RlZCAmJiBzaW0uY29ydGV4RXhwZWN0ZWQgPiAwID8gJ21pbnQnIDogJyd9YDtcblxuICAgIC8vIEJ1ZGdldCBiYWRnZXNcbiAgICB0aGlzLnNldEJhZGdlKHRoaXMuY291bnRNeWVsaW4sIHNpbS5idWRnZXRMZWZ0Lm15ZWxpbik7XG4gICAgdGhpcy5zZXRCYWRnZSh0aGlzLmNvdW50QXhvbiwgc2ltLmJ1ZGdldExlZnQuYXhvbik7XG4gICAgdGhpcy5zZXRCYWRnZSh0aGlzLmNvdW50SnVuY3Rpb24sIHNpbS5idWRnZXRMZWZ0Lmp1bmN0aW9uKTtcblxuICAgIC8vIEFjdGl2ZSB0b29sIGhpZ2hsaWdodFxuICAgIHRoaXMudG9vbEJ1dHRvbnMuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgYnRuLmRhdGFzZXQudG9vbCA9PT0gdGhpcy5zY2VuZS5hY3RpdmVUb29sKTtcbiAgICB9KTtcblxuICAgIC8vIFJ1biBidXR0b24gbGFiZWxcbiAgICBpZiAoc2ltLnJ1bm5pbmcpIHtcbiAgICAgIHRoaXMuYnRuUnVuLnRleHRDb250ZW50ID0gJ1N0b3AgUHVsc2UnO1xuICAgICAgdGhpcy5idG5SdW4uY2xhc3NMaXN0LmFkZCgncnVubmluZycpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmJ0blJ1bi50ZXh0Q29udGVudCA9ICdSdW4gUHVsc2UnO1xuICAgICAgdGhpcy5idG5SdW4uY2xhc3NMaXN0LnJlbW92ZSgncnVubmluZycpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc2V0QmFkZ2UoZWw6IEhUTUxFbGVtZW50LCB2YWw6IG51bWJlcik6IHZvaWQge1xuICAgIGVsLnRleHRDb250ZW50ID0gU3RyaW5nKHZhbCk7XG4gICAgZWwuY2xhc3NMaXN0LnRvZ2dsZSgnZW1wdHknLCB2YWwgPD0gMCk7XG4gIH1cblxuICBzaG93UmVzdWx0KHZpY3Rvcnk6IGJvb2xlYW4sIGZhaWxSZWFzb246IHN0cmluZyk6IHZvaWQge1xuICAgIGNvbnN0IHNpbSA9IHRoaXMuc2NlbmUuc2ltO1xuICAgIGlmICh2aWN0b3J5KSB7XG4gICAgICB2b2lkIHJlY29yZExldmVsQ29tcGxldGUodGhpcy5zY2VuZS5jdXJyZW50TGV2ZWxJbmRleCwgc2ltLnNjb3JlLCBzaW0ucGVha1JlZmxleE1zKTtcbiAgICAgIHRoaXMucmVzRXllYnJvdy50ZXh0Q29udGVudCA9ICdDSVJDVUlUIFZFUklGSUVEIFx1MDBCNyBGSU5FLU1PVE9SIE9QVElNQUwnO1xuICAgICAgdGhpcy5yZXNFeWVicm93LnN0eWxlLmNvbG9yID0gJyMzZWYzYjgnO1xuICAgICAgdGhpcy5yZXNUaXRsZS50ZXh0Q29udGVudCA9XG4gICAgICAgIHRoaXMuc2NlbmUuY3VycmVudExldmVsSW5kZXggPT09IExFVkVMUy5sZW5ndGggLSAxID8gJ0FMTCBDSVJDVUlUUyBNQVNURVJFRCcgOiAnUkVGTEVYIEFSQyBPUFRJTUFMJztcbiAgICAgIHRoaXMucmVzRGVzYy50ZXh0Q29udGVudCA9IGBTcGluYWwgbW90b3IgcmVmbGV4IHNuYXBwZWQgaW4gJHtzaW0ucGVha1JlZmxleE1zfW1zIHdoaWxlIG51YW5jZWQgdGVsZW1ldHJ5IGxvY2tlZCBjbGVhbmx5IGludG8gdGhlIHNlbnNvcnkgY29ydGV4LmA7XG4gICAgICB0aGlzLmJ0bk5leHRMZXZlbC5zdHlsZS5kaXNwbGF5ID0gJ2lubGluZS1mbGV4JztcbiAgICAgIHRoaXMuYnRuTmV4dExldmVsLnRleHRDb250ZW50ID1cbiAgICAgICAgdGhpcy5zY2VuZS5jdXJyZW50TGV2ZWxJbmRleCA9PT0gTEVWRUxTLmxlbmd0aCAtIDEgPyAnUmVwbGF5IENpcmN1aXQgMDEnIDogJ05leHQgQ2lyY3VpdCc7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMucmVzRXllYnJvdy50ZXh0Q29udGVudCA9ICdESUFHTk9TVElDIEFMRVJUJztcbiAgICAgIHRoaXMucmVzRXllYnJvdy5zdHlsZS5jb2xvciA9ICcjZmY1YTVmJztcbiAgICAgIHRoaXMucmVzVGl0bGUudGV4dENvbnRlbnQgPSBzaW0udGlzc3VlSW50ZWdyaXR5IDw9IDAgPyAnVElTU1VFIERBTUFHRScgOiAnU0lHTkFMIEZBVUxUJztcbiAgICAgIHRoaXMucmVzRGVzYy50ZXh0Q29udGVudCA9IGZhaWxSZWFzb247XG4gICAgICB0aGlzLmJ0bk5leHRMZXZlbC5zdHlsZS5kaXNwbGF5ID0gJ25vbmUnO1xuICAgIH1cblxuICAgIHRoaXMucmVzTGF0ZW5jeS50ZXh0Q29udGVudCA9IHNpbS5wZWFrUmVmbGV4TXMgPiAwID8gYCR7c2ltLnBlYWtSZWZsZXhNc30gbXNgIDogJy0tIG1zJztcbiAgICB0aGlzLnJlc1Rpc3N1ZS50ZXh0Q29udGVudCA9IGAke3NpbS50aXNzdWVJbnRlZ3JpdHl9JWA7XG4gICAgdGhpcy5yZXNCb3R0bGVuZWNrcy50ZXh0Q29udGVudCA9IFN0cmluZyhzaW0uYm90dGxlbmVja0NvdW50KTtcblxuICAgIHRoaXMucmVzdWx0T3ZlcmxheS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxufVxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUEsYUFBTyxVQUFVLFdBQVc7QUFBQTtBQUFBOzs7QUNBNUIsTUFBQUEsaUJBQW1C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MUQsVUFDQSxLQUFLLFlBQVksQ0FBQyxLQUFLLFVBQ3JCLGFBQ0E7QUFDTixlQUFPO0FBQUEsVUFDTDtBQUFBLFVBQ0EsWUFBWSxhQUFhO0FBQUEsVUFDekIsV0FBVyxLQUFLLE1BQU0sUUFBUTtBQUFBLFVBQzlCLE9BQU8sS0FBSyxTQUFTO0FBQUEsVUFDckIsT0FBTyxNQUFNLEtBQUssS0FBSyxJQUFJLGtCQUFrQixFQUFFLElBQUk7QUFBQSxVQUNuRCxpQkFBaUIsS0FBSyxtQkFBbUI7QUFBQSxVQUN6QyxTQUFTLEtBQUssV0FBVztBQUFBLFVBQ3pCLE1BQU0sYUFBYTtBQUFBLFVBQ25CLFlBQVksTUFBTSxFQUFFLEdBQUcsSUFBSSxXQUFXLElBQUksRUFBRSxRQUFRLEdBQUcsTUFBTSxHQUFHLFVBQVUsRUFBRTtBQUFBLFVBQzVFLFFBQVEsRUFBRSxHQUFHLEdBQUcsR0FBRyxFQUFFO0FBQUEsUUFDdkI7QUFBQSxNQUNGO0FBQUEsTUFDQSxJQUFJLFNBQWlCO0FBQ25CLGNBQU0sUUFBUSxLQUFLLElBQUksR0FBRyxLQUFLLE1BQU0sVUFBVSxFQUFFLENBQUM7QUFDbEQsY0FBTSxLQUFLLFVBQVU7QUFDckIsaUJBQVMsSUFBSSxHQUFHLElBQUksT0FBTyxLQUFLO0FBQzlCLHVCQUFhLGVBQWUsRUFBRTtBQUFBLFFBQ2hDO0FBQ0EsWUFBSSxRQUFRO0FBQUEsTUFDZDtBQUFBLE1BQ0EsUUFBUTtBQUNOLHFCQUFhLFdBQVc7QUFBQSxNQUMxQjtBQUFBLE1BQ0EsU0FBUztBQUNQLHFCQUFhLFdBQVc7QUFBQSxNQUMxQjtBQUFBLE1BQ0EsVUFBVSxPQUFlO0FBQ3ZCLFlBQUksVUFBVSxLQUFLO0FBQUEsTUFDckI7QUFBQSxNQUNBLGdCQUFnQjtBQUNkLHFCQUFhLGdCQUFnQjtBQUFBLE1BQy9CO0FBQUEsTUFDQSxpQkFBaUI7QUFDZixxQkFBYSxlQUFlO0FBQUEsTUFDOUI7QUFBQSxNQUNBLFdBQVcsTUFBZ0I7QUFDekIscUJBQWEsUUFBUSxJQUFJO0FBQUEsTUFDM0I7QUFBQSxNQUNBLGFBQWEsS0FBYSxLQUFhLE1BQW1CLE9BQXFCLEtBQWE7QUFDMUYsZUFBTyxhQUFhLGNBQWMsS0FBSyxLQUFLLE1BQU0sT0FBTyxHQUFHO0FBQUEsTUFDOUQ7QUFBQSxJQUNGO0FBRUEsV0FBTyxpQkFBaUIsZ0JBQWdCLE1BQU07QUFDNUMsbUJBQWE7QUFBQSxJQUNmLENBQUM7QUFBQSxFQUNIO0FBRUEsT0FBSyxVQUFVOyIsCiAgIm5hbWVzIjogWyJpbXBvcnRfcGhhc2VyIiwgImNob3NlbiIsICJQaGFzZXIiLCAiUGhhc2VyIl0KfQo=
