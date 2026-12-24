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

  // ../tmp/pf-build-phaser-shim-HpZby5/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-HpZby5/phaser-global-shim.cjs"(exports, module) {
      module.exports = globalThis.Phaser;
    }
  });

  // ../home/sandbox/node_modules/eventemitter3/index.js
  var require_eventemitter3 = __commonJS({
    "../home/sandbox/node_modules/eventemitter3/index.js"(exports, module) {
      "use strict";
      var has = Object.prototype.hasOwnProperty;
      var prefix = "~";
      function Events() {
      }
      if (Object.create) {
        Events.prototype = /* @__PURE__ */ Object.create(null);
        if (!new Events().__proto__) prefix = false;
      }
      function EE(fn, context, once) {
        this.fn = fn;
        this.context = context;
        this.once = once || false;
      }
      function addListener(emitter, event, fn, context, once) {
        if (typeof fn !== "function") {
          throw new TypeError("The listener must be a function");
        }
        var listener = new EE(fn, context || emitter, once), evt = prefix ? prefix + event : event;
        if (!emitter._events[evt]) emitter._events[evt] = listener, emitter._eventsCount++;
        else if (!emitter._events[evt].fn) emitter._events[evt].push(listener);
        else emitter._events[evt] = [emitter._events[evt], listener];
        return emitter;
      }
      function clearEvent(emitter, evt) {
        if (--emitter._eventsCount === 0) emitter._events = new Events();
        else delete emitter._events[evt];
      }
      function EventEmitter2() {
        this._events = new Events();
        this._eventsCount = 0;
      }
      EventEmitter2.prototype.eventNames = function eventNames() {
        var names = [], events, name;
        if (this._eventsCount === 0) return names;
        for (name in events = this._events) {
          if (has.call(events, name)) names.push(prefix ? name.slice(1) : name);
        }
        if (Object.getOwnPropertySymbols) {
          return names.concat(Object.getOwnPropertySymbols(events));
        }
        return names;
      };
      EventEmitter2.prototype.listeners = function listeners(event) {
        var evt = prefix ? prefix + event : event, handlers = this._events[evt];
        if (!handlers) return [];
        if (handlers.fn) return [handlers.fn];
        for (var i = 0, l = handlers.length, ee = new Array(l); i < l; i++) {
          ee[i] = handlers[i].fn;
        }
        return ee;
      };
      EventEmitter2.prototype.listenerCount = function listenerCount(event) {
        var evt = prefix ? prefix + event : event, listeners = this._events[evt];
        if (!listeners) return 0;
        if (listeners.fn) return 1;
        return listeners.length;
      };
      EventEmitter2.prototype.emit = function emit(event, a1, a2, a3, a4, a5) {
        var evt = prefix ? prefix + event : event;
        if (!this._events[evt]) return false;
        var listeners = this._events[evt], len = arguments.length, args, i;
        if (listeners.fn) {
          if (listeners.once) this.removeListener(event, listeners.fn, void 0, true);
          switch (len) {
            case 1:
              return listeners.fn.call(listeners.context), true;
            case 2:
              return listeners.fn.call(listeners.context, a1), true;
            case 3:
              return listeners.fn.call(listeners.context, a1, a2), true;
            case 4:
              return listeners.fn.call(listeners.context, a1, a2, a3), true;
            case 5:
              return listeners.fn.call(listeners.context, a1, a2, a3, a4), true;
            case 6:
              return listeners.fn.call(listeners.context, a1, a2, a3, a4, a5), true;
          }
          for (i = 1, args = new Array(len - 1); i < len; i++) {
            args[i - 1] = arguments[i];
          }
          listeners.fn.apply(listeners.context, args);
        } else {
          var length = listeners.length, j;
          for (i = 0; i < length; i++) {
            if (listeners[i].once) this.removeListener(event, listeners[i].fn, void 0, true);
            switch (len) {
              case 1:
                listeners[i].fn.call(listeners[i].context);
                break;
              case 2:
                listeners[i].fn.call(listeners[i].context, a1);
                break;
              case 3:
                listeners[i].fn.call(listeners[i].context, a1, a2);
                break;
              case 4:
                listeners[i].fn.call(listeners[i].context, a1, a2, a3);
                break;
              default:
                if (!args) for (j = 1, args = new Array(len - 1); j < len; j++) {
                  args[j - 1] = arguments[j];
                }
                listeners[i].fn.apply(listeners[i].context, args);
            }
          }
        }
        return true;
      };
      EventEmitter2.prototype.on = function on(event, fn, context) {
        return addListener(this, event, fn, context, false);
      };
      EventEmitter2.prototype.once = function once(event, fn, context) {
        return addListener(this, event, fn, context, true);
      };
      EventEmitter2.prototype.removeListener = function removeListener(event, fn, context, once) {
        var evt = prefix ? prefix + event : event;
        if (!this._events[evt]) return this;
        if (!fn) {
          clearEvent(this, evt);
          return this;
        }
        var listeners = this._events[evt];
        if (listeners.fn) {
          if (listeners.fn === fn && (!once || listeners.once) && (!context || listeners.context === context)) {
            clearEvent(this, evt);
          }
        } else {
          for (var i = 0, events = [], length = listeners.length; i < length; i++) {
            if (listeners[i].fn !== fn || once && !listeners[i].once || context && listeners[i].context !== context) {
              events.push(listeners[i]);
            }
          }
          if (events.length) this._events[evt] = events.length === 1 ? events[0] : events;
          else clearEvent(this, evt);
        }
        return this;
      };
      EventEmitter2.prototype.removeAllListeners = function removeAllListeners(event) {
        var evt;
        if (event) {
          evt = prefix ? prefix + event : event;
          if (this._events[evt]) clearEvent(this, evt);
        } else {
          this._events = new Events();
          this._eventsCount = 0;
        }
        return this;
      };
      EventEmitter2.prototype.off = EventEmitter2.prototype.removeListener;
      EventEmitter2.prototype.addListener = EventEmitter2.prototype.on;
      EventEmitter2.prefixed = prefix;
      EventEmitter2.EventEmitter = EventEmitter2;
      if ("undefined" !== typeof module) {
        module.exports = EventEmitter2;
      }
    }
  });

  // src/main.ts
  var import_phaser2 = __toESM(require_phaser_global_shim());

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/data/ecosystem.ts
  var SIM_CONSTANTS = {
    /** Base duration of 1 generation at 1x speed (seconds) */
    GENERATION_DURATION_SEC: 2.2,
    INITIAL_CREDITS: 100,
    CREDITS_PER_GEN: 14,
    MAX_CREDITS: 260,
    QUARANTINE_ACTIVATION_COST: 10,
    QUARANTINE_UPKEEP_PER_GEN: 6,
    /** Win condition thresholds */
    WIN_MALARIA_MAX_PCT: 5,
    WIN_PREDATOR_MIN_PCT: 55,
    WIN_HOLD_GENS: 6,
    /** Loss condition thresholds */
    LOSS_PREDATOR_COLLAPSE_PCT: 30,
    LOSS_RESISTANT_SHARE_PCT: 45,
    /** Daisy-chain initial link count */
    DAISY_MAX_LINKS: 5
  };
  var RELEASE_CONFIG = {
    low: { label: "Low", fraction: 0.16, cost: 15 },
    medium: { label: "Med", fraction: 0.34, cost: 30 },
    high: { label: "High", fraction: 0.58, cost: 50 }
  };
  var DRIVE_CONFIG = {
    crispr: {
      name: "CRISPR 99%",
      homingRate: 0.99,
      biomassSuppression: 0.34,
      resistancePressure: 1
    },
    daisy: {
      name: "Daisy-Chain",
      homingRate: 0.88,
      biomassSuppression: 0.08,
      resistancePressure: 0.12
    }
  };
  var HABITAT_CONFIGS = [
    {
      id: "highland_canopy",
      name: "Highland Canopy",
      biome: "Bat Sanctuary",
      nx: 0.29,
      ny: 0.25,
      carryingCapacity: 85,
      initialWild: 56,
      initialPredators: 88,
      predatorSensitivity: 1.25
    },
    {
      id: "forest_edge",
      name: "Forest Edge",
      biome: "Songbird Woods",
      nx: 0.56,
      ny: 0.27,
      carryingCapacity: 100,
      initialWild: 68,
      initialPredators: 86,
      predatorSensitivity: 1.15
    },
    {
      id: "village_marsh",
      name: "Village Marsh",
      biome: "Malaria Hotspot",
      nx: 0.18,
      ny: 0.56,
      carryingCapacity: 130,
      initialWild: 112,
      initialPredators: 76,
      predatorSensitivity: 0.88
    },
    {
      id: "river_valley",
      name: "River Valley",
      biome: "Central Hub",
      nx: 0.44,
      ny: 0.53,
      carryingCapacity: 120,
      initialWild: 96,
      initialPredators: 84,
      predatorSensitivity: 1
    },
    {
      id: "irrigated_basin",
      name: "Irrigated Basin",
      biome: "Canal Reservoir",
      nx: 0.8,
      ny: 0.39,
      carryingCapacity: 115,
      initialWild: 94,
      initialPredators: 78,
      predatorSensitivity: 0.92
    },
    {
      id: "wetlands",
      name: "Wetlands",
      biome: "Breeding Basin",
      nx: 0.33,
      ny: 0.77,
      carryingCapacity: 135,
      initialWild: 116,
      initialPredators: 85,
      predatorSensitivity: 1.05
    },
    {
      id: "estuary_delta",
      name: "Estuary Delta",
      biome: "Migratory Marsh",
      nx: 0.69,
      ny: 0.73,
      carryingCapacity: 125,
      initialWild: 102,
      initialPredators: 87,
      predatorSensitivity: 1.1
    }
  ];
  var CORRIDOR_CONFIGS = [
    { id: "c1", from: "highland_canopy", to: "forest_edge", flux: 0.08 },
    { id: "c2", from: "highland_canopy", to: "village_marsh", flux: 0.07 },
    { id: "c3", from: "highland_canopy", to: "river_valley", flux: 0.09 },
    { id: "c4", from: "forest_edge", to: "river_valley", flux: 0.1 },
    { id: "c5", from: "forest_edge", to: "irrigated_basin", flux: 0.09 },
    { id: "c6", from: "village_marsh", to: "river_valley", flux: 0.11 },
    { id: "c7", from: "village_marsh", to: "wetlands", flux: 0.11 },
    { id: "c8", from: "river_valley", to: "wetlands", flux: 0.1 },
    { id: "c9", from: "river_valley", to: "estuary_delta", flux: 0.1 },
    { id: "c10", from: "river_valley", to: "irrigated_basin", flux: 0.09 },
    { id: "c11", from: "wetlands", to: "estuary_delta", flux: 0.08 },
    { id: "c12", from: "estuary_delta", to: "irrigated_basin", flux: 0.09 }
  ];

  // src/sim/EcoSimEngine.ts
  var EcoSimEngine = class extends eventemitter3_default {
    nodes = [];
    corridors = [];
    waves = [];
    generation = 0;
    credits = SIM_CONSTANTS.INITIAL_CREDITS;
    stabilityHoldGens = 0;
    outcome = "none";
    outcomeReason = "";
    paused = false;
    speed = 1;
    selectedNodeId = "river_valley";
    driveType = "crispr";
    releaseRatio = "medium";
    genAccumulator = 0;
    waveIdCounter = 1;
    alertIdCounter = 1;
    initialMalariaPrevalence = 0;
    rngState = 133742;
    constructor() {
      super();
      this.reset();
    }
    reset() {
      this.nodes = HABITAT_CONFIGS.map((cfg) => ({
        ...cfg,
        wild: cfg.initialWild,
        crisprDrive: 0,
        daisyDrive: 0,
        daisyLinks: 0,
        resistant: 0,
        predators: cfg.initialPredators,
        quarantined: false,
        lastDeployPulse: 0,
        lastDeployType: "crispr",
        selectionPressure: 0
      }));
      this.corridors = CORRIDOR_CONFIGS.map((c) => ({ ...c }));
      this.waves = [];
      this.generation = 0;
      this.credits = SIM_CONSTANTS.INITIAL_CREDITS;
      this.stabilityHoldGens = 0;
      this.outcome = "none";
      this.outcomeReason = "";
      this.genAccumulator = 0;
      this.paused = false;
      this.speed = 1;
      this.selectedNodeId = "river_valley";
      this.rngState = 133742;
      this.initialMalariaPrevalence = this.computeRawMalariaPrevalence();
      this.emit("state", this.getMetrics());
    }
    nextRandom() {
      this.rngState = this.rngState * 1664525 + 1013904223 >>> 0;
      return this.rngState / 4294967296;
    }
    getNode(id) {
      return this.nodes.find((n) => n.id === id);
    }
    getSelectedNode() {
      return this.getNode(this.selectedNodeId) ?? this.nodes[0];
    }
    selectNode(id) {
      if (this.nodes.some((n) => n.id === id)) {
        this.selectedNodeId = id;
        this.emit("state", this.getMetrics());
      }
    }
    setDriveType(drive) {
      this.driveType = drive;
      this.emit("state", this.getMetrics());
    }
    setReleaseRatio(ratio) {
      this.releaseRatio = ratio;
      this.emit("state", this.getMetrics());
    }
    setSpeed(speed) {
      this.speed = speed;
      this.emit("state", this.getMetrics());
    }
    setPaused(paused) {
      this.paused = paused;
      this.emit("state", this.getMetrics());
    }
    togglePause() {
      this.paused = !this.paused;
      this.emit("state", this.getMetrics());
      return this.paused;
    }
    deployDrive(nodeId = this.selectedNodeId, driveType = this.driveType, ratio = this.releaseRatio) {
      if (this.outcome !== "none") return false;
      const node = this.getNode(nodeId);
      if (!node) return false;
      const rel = RELEASE_CONFIG[ratio];
      if (this.credits < rel.cost) {
        this.pushAlert(`Need ${rel.cost} Bio-Credits for ${rel.label} release.`, "warn");
        return false;
      }
      this.credits -= rel.cost;
      const releaseAmount = node.carryingCapacity * rel.fraction;
      if (driveType === "crispr") {
        node.crisprDrive = Math.min(node.carryingCapacity * 1.15, node.crisprDrive + releaseAmount);
        node.wild = Math.max(0, node.wild - releaseAmount * 0.22);
        node.selectionPressure += rel.fraction * 0.45;
      } else {
        node.daisyDrive = Math.min(node.carryingCapacity * 1.15, node.daisyDrive + releaseAmount);
        node.daisyLinks = SIM_CONSTANTS.DAISY_MAX_LINKS;
        node.wild = Math.max(0, node.wild - releaseAmount * 0.18);
      }
      node.lastDeployPulse = 1;
      node.lastDeployType = driveType;
      const label = driveType === "crispr" ? `CRISPR 99% (${rel.label}) deployed at ${node.name}` : `Daisy-Chain (${rel.label}, 5G) deployed at ${node.name}`;
      this.pushAlert(label, "info");
      this.emit("deploy", node.id, driveType);
      this.emit("state", this.getMetrics());
      return true;
    }
    toggleQuarantine(nodeId = this.selectedNodeId) {
      if (this.outcome !== "none") return false;
      const node = this.getNode(nodeId);
      if (!node) return false;
      if (!node.quarantined) {
        if (this.credits < SIM_CONSTANTS.QUARANTINE_ACTIVATION_COST) {
          this.pushAlert(
            `Need ${SIM_CONSTANTS.QUARANTINE_ACTIVATION_COST} Bio-Credits to activate Quarantine.`,
            "warn"
          );
          return false;
        }
        this.credits -= SIM_CONSTANTS.QUARANTINE_ACTIVATION_COST;
        node.quarantined = true;
        this.pushAlert(`Quarantine Zone active at ${node.name} (-90% dispersal).`, "info");
        this.emit("quarantine", node.id, true);
      } else {
        node.quarantined = false;
        this.pushAlert(`Quarantine lifted at ${node.name}.`, "info");
        this.emit("quarantine", node.id, false);
      }
      this.emit("state", this.getMetrics());
      return true;
    }
    update(dtSeconds, allowAdvance = true) {
      const dt = Math.max(0, Math.min(dtSeconds, 0.25));
      const simDt = !this.paused && allowAdvance && this.outcome === "none" ? dt * this.speed : 0;
      for (const node of this.nodes) {
        if (node.lastDeployPulse > 0) {
          node.lastDeployPulse = Math.max(0, node.lastDeployPulse - dt * 1.15);
        }
      }
      if (simDt > 0) {
        for (let i = this.waves.length - 1; i >= 0; i--) {
          this.waves[i].progress += this.waves[i].speed * simDt;
          if (this.waves[i].progress >= 1) {
            this.waves.splice(i, 1);
          }
        }
        this.genAccumulator += simDt;
        while (this.genAccumulator >= SIM_CONSTANTS.GENERATION_DURATION_SEC && this.outcome === "none") {
          this.genAccumulator -= SIM_CONSTANTS.GENERATION_DURATION_SEC;
          this.stepGeneration();
        }
      }
    }
    stepGeneration() {
      if (this.outcome !== "none") return;
      this.generation += 1;
      const quarantinedNodes = this.nodes.filter((n) => n.quarantined);
      const totalUpkeep = quarantinedNodes.length * SIM_CONSTANTS.QUARANTINE_UPKEEP_PER_GEN;
      this.credits = Math.min(
        SIM_CONSTANTS.MAX_CREDITS,
        this.credits + SIM_CONSTANTS.CREDITS_PER_GEN - totalUpkeep
      );
      if (this.credits < 0) {
        this.credits = 0;
        for (const qn of quarantinedNodes) {
          qn.quarantined = false;
          this.emit("quarantine", qn.id, false);
        }
        if (quarantinedNodes.length > 0) {
          this.pushAlert("Bio-Credits depleted \u2014 Quarantine Zones disengaged!", "warn");
        }
      }
      for (const node of this.nodes) {
        const cap = node.carryingCapacity;
        const total = Math.max(0.01, node.wild + node.crisprDrive + node.daisyDrive + node.resistant);
        const crisprFrac = node.crisprDrive / total;
        const daisyFrac = node.daisyDrive / total;
        if (node.crisprDrive > 0.5 && node.wild > 0.1) {
          const homingConvert = Math.min(
            node.wild,
            node.wild * crisprFrac * DRIVE_CONFIG.crispr.homingRate * 1.55 + node.crisprDrive * 0.14
          );
          node.wild -= homingConvert;
          node.crisprDrive += homingConvert * 0.88;
        }
        if (node.daisyDrive > 0.5) {
          if (node.daisyLinks > 0 && node.wild > 0.1) {
            const linkFactor = 0.54 + node.daisyLinks / SIM_CONSTANTS.DAISY_MAX_LINKS * 0.34;
            const daisyConvert = Math.min(
              node.wild,
              node.wild * daisyFrac * linkFactor * 1.48 + node.daisyDrive * 0.12
            );
            node.wild -= daisyConvert;
            node.daisyDrive += daisyConvert * 0.96;
          }
          if (node.daisyLinks > 0) {
            node.daisyLinks = Math.max(0, node.daisyLinks - 1);
          } else if (node.wild > 0.4) {
            const revert = Math.min(node.daisyDrive, node.daisyDrive * 0.08);
            node.daisyDrive -= revert;
            node.wild += revert * 0.85;
          }
        }
        if (node.quarantined) {
          node.resistant *= 0.72;
          node.crisprDrive *= 0.82;
          node.wild *= 0.94;
        }
        const currentTotal = node.wild + node.crisprDrive + node.daisyDrive + node.resistant;
        const effectiveCap = cap * (1 - crisprFrac * DRIVE_CONFIG.crispr.biomassSuppression * 1.65 - daisyFrac * DRIVE_CONFIG.daisy.biomassSuppression);
        const safeCap = Math.max(cap * 0.22, effectiveCap);
        const growthRoom = Math.max(-0.35, (safeCap - currentTotal) / cap);
        node.wild = Math.max(0, node.wild * (1 + growthRoom * 0.55));
        node.resistant = Math.max(0, node.resistant * (1 + Math.max(-0.2, (cap - currentTotal) / cap) * 0.62));
        node.crisprDrive = Math.max(
          0,
          node.crisprDrive * (1 + growthRoom * 0.42 - crisprFrac * 0.14)
        );
        node.daisyDrive = Math.max(0, node.daisyDrive * (1 + growthRoom * 0.48));
        if (node.wild < 0.25) node.wild = 0;
        if (node.crisprDrive < 0.25) node.crisprDrive = 0;
        if (node.daisyDrive < 0.25) {
          node.daisyDrive = 0;
          node.daisyLinks = 0;
        }
        if (node.resistant < 0.25) node.resistant = 0;
        if (crisprFrac > 0.32 && !node.quarantined) {
          node.selectionPressure += crisprFrac * 0.28;
          const mutationChance = Math.min(0.32, Math.max(0, (node.selectionPressure - 0.55) * 0.22));
          if (node.resistant < 4 && this.nextRandom() < mutationChance) {
            node.resistant += cap * 0.14;
            node.selectionPressure = 0.1;
            this.pushAlert(`Resistant strain detected in ${node.name}! Activate Quarantine.`, "warn");
          }
        } else {
          node.selectionPressure = Math.max(0, node.selectionPressure - 0.08);
        }
        const postTotal = node.wild + node.crisprDrive + node.daisyDrive + node.resistant;
        const biomassRatio = postTotal / cap;
        const healthyFloor = 0.52;
        if (biomassRatio < healthyFloor) {
          const deficit = healthyFloor - biomassRatio;
          const loss = deficit * 26 * node.predatorSensitivity;
          node.predators = Math.max(0, node.predators - loss);
        } else {
          const recovery = Math.min(3.5, (biomassRatio - healthyFloor + 0.12) * 8);
          node.predators = Math.min(96, node.predators + recovery);
        }
      }
      const deltaMap = /* @__PURE__ */ new Map();
      for (const n of this.nodes) {
        deltaMap.set(n.id, { wild: 0, crispr: 0, daisy: 0, resistant: 0, daisyLinks: 0 });
      }
      let emittedWaveThisGen = false;
      for (const c of this.corridors) {
        const a = this.getNode(c.from);
        const b = this.getNode(c.to);
        if (!a || !b) continue;
        const blocked = a.quarantined || b.quarantined;
        const rate = blocked ? c.flux * 0.1 : c.flux;
        const pairs = [
          [a, b],
          [b, a]
        ];
        for (const [src, dst] of pairs) {
          const dSrc = deltaMap.get(src.id);
          const dDst = deltaMap.get(dst.id);
          const mWild = src.wild * rate;
          const mCrispr = src.crisprDrive * rate * 1.15;
          const mDaisy = src.daisyDrive * rate * 1.05;
          const mRes = src.resistant * rate * 1.1;
          dSrc.wild -= mWild;
          dDst.wild += mWild;
          dSrc.crispr -= mCrispr;
          dDst.crispr += mCrispr;
          dSrc.daisy -= mDaisy;
          dDst.daisy += mDaisy;
          dSrc.resistant -= mRes;
          dDst.resistant += mRes;
          if (mDaisy > 1.8 && src.daisyLinks > 1) {
            dDst.daisyLinks = Math.max(dDst.daisyLinks, src.daisyLinks - 1);
          }
          if (!blocked && this.waves.length < 18) {
            if (mRes > 1.9 && src.resistant > dst.resistant * 0.85) {
              this.spawnWave(src.id, dst.id, "resistant", "RES!");
              emittedWaveThisGen = true;
            } else if (mCrispr > 2.4 && src.crisprDrive > dst.crisprDrive * 0.9) {
              this.spawnWave(src.id, dst.id, "crispr", "99%");
              emittedWaveThisGen = true;
            } else if (mDaisy > 2.4 && src.daisyLinks > 0 && src.daisyDrive > dst.daisyDrive * 0.9) {
              const pct = Math.round(54 + src.daisyLinks / SIM_CONSTANTS.DAISY_MAX_LINKS * 34);
              this.spawnWave(src.id, dst.id, "daisy", `${pct}%\xB7${src.daisyLinks}G`);
              emittedWaveThisGen = true;
            }
          }
        }
      }
      for (const n of this.nodes) {
        const d = deltaMap.get(n.id);
        n.wild = Math.max(0, n.wild + d.wild);
        n.crisprDrive = Math.max(0, n.crisprDrive + d.crispr);
        n.daisyDrive = Math.max(0, n.daisyDrive + d.daisy);
        n.resistant = Math.max(0, n.resistant + d.resistant);
        if (d.daisyLinks > n.daisyLinks) {
          n.daisyLinks = d.daisyLinks;
        }
      }
      if (emittedWaveThisGen && this.waves.length > 0) {
        this.emit("wave", this.waves[this.waves.length - 1]);
      }
      const metrics = this.getMetrics();
      if (metrics.malariaPrevalence < SIM_CONSTANTS.WIN_MALARIA_MAX_PCT && metrics.predatorStability >= SIM_CONSTANTS.WIN_PREDATOR_MIN_PCT) {
        this.stabilityHoldGens += 1;
        if (this.stabilityHoldGens === 1) {
          this.pushAlert("Target threshold reached! Hold ecological stability for 6 generations.", "good");
        }
      } else {
        this.stabilityHoldGens = 0;
      }
      if (this.stabilityHoldGens >= SIM_CONSTANTS.WIN_HOLD_GENS) {
        this.outcome = "victory";
        this.outcomeReason = "Regional malaria suppressed below 5% while preserving bird and bat food webs across 6 sustained generations.";
        this.emit("outcome", this.outcome, this.getMetrics());
      } else if (metrics.predatorStability < SIM_CONSTANTS.LOSS_PREDATOR_COLLAPSE_PCT) {
        this.outcome = "collapse";
        this.outcomeReason = "Ecological collapse: Aggressive mosquito suppression starved regional bird and bat predator populations.";
        this.emit("outcome", this.outcome, this.getMetrics());
      } else if (metrics.resistantShare >= SIM_CONSTANTS.LOSS_RESISTANT_SHARE_PCT) {
        this.outcome = "resistance";
        this.outcomeReason = "Runaway resistance: Drive-immune malaria mosquitoes overtook the regional ecosystem.";
        this.emit("outcome", this.outcome, this.getMetrics());
      }
      this.emit("generation", this.generation);
      this.emit("state", this.getMetrics());
    }
    spawnWave(fromId, toId, kind, label) {
      const wave = {
        id: this.waveIdCounter++,
        fromId,
        toId,
        kind,
        label,
        progress: 0,
        speed: 0.62
      };
      this.waves.push(wave);
    }
    pushAlert(text, tone) {
      this.emit("alert", { id: this.alertIdCounter++, text, tone });
    }
    computeRawMalariaPrevalence() {
      let totalCap = 0;
      let totalMalaria = 0;
      for (const n of this.nodes) {
        totalCap += n.carryingCapacity;
        totalMalaria += n.wild + n.resistant;
      }
      return totalCap > 0 ? Math.min(100, totalMalaria / totalCap * 100) : 0;
    }
    getMetrics() {
      let totalCap = 0;
      let totalMosquitoes = 0;
      let totalMalaria = 0;
      let totalDrive = 0;
      let totalResistant = 0;
      let totalPredators = 0;
      for (const n of this.nodes) {
        totalCap += n.carryingCapacity;
        totalMalaria += n.wild + n.resistant;
        totalDrive += n.crisprDrive + n.daisyDrive;
        totalResistant += n.resistant;
        totalMosquitoes += n.wild + n.crisprDrive + n.daisyDrive + n.resistant;
        totalPredators += n.predators;
      }
      const malariaPrevalence = totalCap > 0 ? Math.min(100, totalMalaria / totalCap * 100) : 0;
      const predatorStability = this.nodes.length > 0 ? totalPredators / this.nodes.length : 0;
      const resistantShare = totalMosquitoes > 0 ? totalResistant / totalMosquitoes * 100 : 0;
      const driveCoverage = totalMosquitoes > 0 ? totalDrive / totalMosquitoes * 100 : 0;
      return {
        generation: this.generation,
        malariaPrevalence,
        initialMalariaPrevalence: this.initialMalariaPrevalence,
        predatorStability,
        resistantShare,
        driveCoverage,
        credits: Math.floor(this.credits),
        stabilityHoldGens: this.stabilityHoldGens,
        targetHoldGens: SIM_CONSTANTS.WIN_HOLD_GENS,
        outcome: this.outcome,
        outcomeReason: this.outcomeReason
      };
    }
  };

  // src/scenes/MapScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var MapScene = class extends import_phaser.default.Scene {
    sim;
    onNodeSelect;
    isPlayingGetter;
    bgImage;
    netGraphics;
    nodeGraphics;
    waveGraphics;
    nodeLabels = /* @__PURE__ */ new Map();
    waveLabelPool = [];
    ambientParticles = [];
    nodeScreenPos = /* @__PURE__ */ new Map();
    elapsed = 0;
    nodeRadius = 32;
    resizeHandler;
    constructor() {
      super({ key: "MapScene" });
    }
    bindContext(sim, onNodeSelect, isPlayingGetter) {
      this.sim = sim;
      this.onNodeSelect = onNodeSelect;
      this.isPlayingGetter = isPlayingGetter;
    }
    preload() {
      if (!this.textures.exists("region_map")) {
        this.load.image("region_map", "assets/backgrounds/region_map.png");
      }
    }
    create() {
      this.elapsed = 0;
      this.nodeLabels.clear();
      this.waveLabelPool = [];
      this.ambientParticles = [];
      this.bgImage = this.add.image(0, 0, "region_map").setOrigin(0.5, 0.5).setDepth(0);
      this.bgImage.setTint(13164270);
      this.bgImage.setAlpha(0.76);
      this.netGraphics = this.add.graphics().setDepth(2);
      this.nodeGraphics = this.add.graphics().setDepth(4);
      this.waveGraphics = this.add.graphics().setDepth(6);
      for (const node of this.sim.nodes) {
        const title = this.add.text(0, 0, node.name, {
          fontFamily: "ChakraPetch, sans-serif",
          fontSize: "14px",
          fontStyle: "bold",
          color: "#e6f2ff",
          stroke: "#050c14",
          strokeThickness: 4
        }).setOrigin(0.5, 0).setDepth(8);
        const telemetry = this.add.text(0, 0, "", {
          fontFamily: "SpaceMono, monospace",
          fontSize: "11px",
          fontStyle: "bold",
          color: "#94b8d4",
          backgroundColor: "rgba(6, 14, 24, 0.78)",
          padding: { left: 5, right: 5, top: 2, bottom: 2 }
        }).setOrigin(0.5, 0).setDepth(8);
        this.nodeLabels.set(node.id, { title, telemetry });
      }
      for (let i = 0; i < 18; i++) {
        const txt = this.add.text(0, 0, "", {
          fontFamily: "SpaceMono, monospace",
          fontSize: "11px",
          fontStyle: "bold",
          color: "#ecfeff",
          backgroundColor: "rgba(8, 28, 42, 0.88)",
          padding: { left: 4, right: 4, top: 1, bottom: 1 }
        }).setOrigin(0.5, 0.5).setDepth(10).setVisible(false);
        this.waveLabelPool.push(txt);
      }
      for (let i = 0; i < this.sim.corridors.length; i++) {
        this.ambientParticles.push({
          corridorIdx: i,
          t: i * 0.27 % 1,
          speed: 0.14 + i % 3 * 0.04,
          dir: i % 2 === 0 ? 1 : -1
        });
      }
      this.input.on("pointerdown", (pointer) => {
        if (!this.isPlayingGetter()) return;
        const tapRadius = Math.max(46, this.nodeRadius + 16);
        let closestId = null;
        let bestDist = tapRadius;
        for (const node of this.sim.nodes) {
          const pos = this.nodeScreenPos.get(node.id);
          if (!pos) continue;
          const d = import_phaser.default.Math.Distance.Between(pointer.x, pointer.y, pos.x, pos.y);
          if (d < bestDist) {
            bestDist = d;
            closestId = node.id;
          }
        }
        if (closestId) {
          this.onNodeSelect(closestId);
        }
      });
      this.resizeHandler = () => this.layoutViewport();
      this.scale.on("resize", this.resizeHandler);
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
          this.resizeHandler = void 0;
        }
      });
      this.layoutViewport();
    }
    layoutViewport() {
      const w = this.scale.width;
      const h = this.scale.height;
      if (w <= 0 || h <= 0) return;
      if (this.bgImage) {
        this.bgImage.setPosition(w * 0.5, h * 0.5);
        const scaleX = w / this.bgImage.width;
        const scaleY = h / this.bgImage.height;
        this.bgImage.setScale(Math.max(scaleX, scaleY));
      }
      const isCompact = w < 920 || h < 500;
      const topSafe = isCompact ? 54 : 78;
      const bottomSafe = isCompact ? 96 : 138;
      const sideSafe = isCompact ? 42 : 76;
      const mapW = Math.max(200, w - sideSafe * 2);
      const mapH = Math.max(140, h - topSafe - bottomSafe);
      this.nodeRadius = Math.round(import_phaser.default.Math.Clamp(Math.min(mapW / 24, mapH / 12), 17, 34));
      const titleSize = isCompact ? "12px" : "14px";
      const teleSize = isCompact ? "10px" : "11px";
      for (const node of this.sim.nodes) {
        const px = sideSafe + node.nx * mapW;
        const py = topSafe + node.ny * mapH;
        this.nodeScreenPos.set(node.id, { x: px, y: py });
        const lbl = this.nodeLabels.get(node.id);
        if (lbl) {
          lbl.title.setFontSize(titleSize);
          lbl.title.setPosition(px, py + this.nodeRadius + 7);
          lbl.telemetry.setFontSize(teleSize);
          lbl.telemetry.setPosition(px, py + this.nodeRadius + (isCompact ? 22 : 25));
        }
      }
    }
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.1);
      this.elapsed += dt;
      this.sim.update(dt, this.isPlayingGetter());
      for (const p of this.ambientParticles) {
        p.t += p.speed * dt * p.dir;
        if (p.t > 1) p.t -= 1;
        if (p.t < 0) p.t += 1;
      }
      this.renderNetwork();
      this.renderNodes();
      this.renderWaves();
    }
    renderNetwork() {
      const g = this.netGraphics;
      if (!g) return;
      g.clear();
      for (let i = 0; i < this.sim.corridors.length; i++) {
        const c = this.sim.corridors[i];
        const a = this.sim.getNode(c.from);
        const b = this.sim.getNode(c.to);
        const pa = this.nodeScreenPos.get(c.from);
        const pb = this.nodeScreenPos.get(c.to);
        if (!a || !b || !pa || !pb) continue;
        const blocked = a.quarantined || b.quarantined;
        const hasDrive = a.crisprDrive + a.daisyDrive > 12 || b.crisprDrive + b.daisyDrive > 12;
        const hasRes = a.resistant > 5 || b.resistant > 5;
        const baseColor = blocked ? 16096779 : hasRes ? 16020150 : hasDrive ? 2282478 : 3718648;
        const baseAlpha = blocked ? 0.22 : hasDrive || hasRes ? 0.28 : 0.16;
        g.lineStyle(blocked ? 2 : 5, baseColor, baseAlpha * 0.65);
        g.beginPath();
        g.moveTo(pa.x, pa.y);
        g.lineTo(pb.x, pb.y);
        g.strokePath();
        g.lineStyle(blocked ? 1.5 : 2, baseColor, blocked ? 0.45 : 0.55);
        g.beginPath();
        g.moveTo(pa.x, pa.y);
        g.lineTo(pb.x, pb.y);
        g.strokePath();
        if (blocked) {
          const mx = (pa.x + pb.x) * 0.5;
          const my = (pa.y + pb.y) * 0.5;
          g.fillStyle(16096779, 0.85);
          g.fillCircle(mx, my, 4);
        }
      }
      for (const p of this.ambientParticles) {
        const c = this.sim.corridors[p.corridorIdx];
        if (!c) continue;
        const a = this.sim.getNode(c.from);
        const b = this.sim.getNode(c.to);
        if (!a || !b || a.quarantined || b.quarantined) continue;
        const pa = this.nodeScreenPos.get(c.from);
        const pb = this.nodeScreenPos.get(c.to);
        if (!pa || !pb) continue;
        const x = import_phaser.default.Math.Linear(pa.x, pb.x, p.t);
        const y = import_phaser.default.Math.Linear(pa.y, pb.y, p.t);
        const pulse = 0.45 + 0.35 * Math.sin(this.elapsed * 3.5 + p.corridorIdx);
        g.fillStyle(8246268, pulse);
        g.fillCircle(x, y, 2.3);
      }
    }
    renderNodes() {
      const g = this.nodeGraphics;
      if (!g) return;
      g.clear();
      const r = this.nodeRadius;
      for (const node of this.sim.nodes) {
        const pos = this.nodeScreenPos.get(node.id);
        if (!pos) continue;
        const { x, y } = pos;
        const isSelected = node.id === this.sim.selectedNodeId;
        if (node.lastDeployPulse > 0) {
          const prog = 1 - node.lastDeployPulse;
          const rippleR = r + prog * 48;
          const rippleColor = node.lastDeployType === "crispr" ? 2282478 : 3462041;
          g.lineStyle(3, rippleColor, node.lastDeployPulse * 0.85);
          g.strokeCircle(x, y, rippleR);
        }
        if (node.quarantined) {
          const pulse = 0.55 + 0.45 * Math.sin(this.elapsed * 5.2);
          const hexR = r + 11 + pulse * 4;
          g.lineStyle(2.5, 16096779, 0.55 + pulse * 0.4);
          this.strokeHexagon(g, x, y, hexR, this.elapsed * 0.25);
          g.fillStyle(16096779, 0.09);
          g.fillCircle(x, y, r + 9);
        }
        if (node.resistant > 4) {
          const pulse = this.elapsed * 1.4 % 1;
          g.lineStyle(2.5, 16020150, (1 - pulse) * 0.9);
          g.strokeCircle(x, y, r + 6 + pulse * 20);
        }
        if (isSelected) {
          const selPulse = 0.65 + 0.35 * Math.sin(this.elapsed * 4);
          g.lineStyle(2.5, 3718648, selPulse);
          g.strokeCircle(x, y, r + 7);
        }
        g.fillStyle(594719, 0.94);
        g.fillCircle(x, y, r);
        g.lineStyle(1.5, 1981010, 0.9);
        g.strokeCircle(x, y, r);
        const totalMosq = node.wild + node.crisprDrive + node.daisyDrive + node.resistant;
        const ringR = r - 3;
        if (totalMosq > 0.5) {
          let angle = -Math.PI * 0.5;
          const segments = [
            { val: node.wild, color: 16735603 },
            { val: node.crisprDrive, color: 2282478 },
            { val: node.daisyDrive, color: 3462041 },
            { val: node.resistant, color: 16020150 }
          ];
          for (const seg of segments) {
            if (seg.val <= 0.1) continue;
            const sweep = seg.val / totalMosq * Math.PI * 2;
            g.lineStyle(5, seg.color, 0.95);
            g.beginPath();
            g.arc(x, y, ringR, angle, angle + sweep, false);
            g.strokePath();
            angle += sweep;
          }
        } else {
          g.lineStyle(4, 3359061, 0.5);
          g.strokeCircle(x, y, ringR);
        }
        const predFrac = import_phaser.default.Math.Clamp(node.predators / 100, 0, 1);
        const predColor = node.predators < 40 ? 15680580 : node.predators < 60 ? 16096779 : 16498468;
        const innerR = Math.max(8, r - 11);
        g.lineStyle(3.5, 1976635, 0.7);
        g.strokeCircle(x, y, innerR);
        if (predFrac > 0.02) {
          g.lineStyle(3.5, predColor, 0.95);
          g.beginPath();
          g.arc(x, y, innerR, -Math.PI * 0.5, -Math.PI * 0.5 + predFrac * Math.PI * 2, false);
          g.strokePath();
        }
        const centerColor = node.resistant > 4 ? 16020150 : node.daisyLinks > 0 ? 3462041 : node.crisprDrive > node.wild ? 2282478 : 16735603;
        g.fillStyle(centerColor, 0.85);
        g.fillCircle(x, y, 4.2);
        this.updateNodeTelemetry(node);
      }
    }
    updateNodeTelemetry(node) {
      const lbl = this.nodeLabels.get(node.id);
      if (!lbl) return;
      const malPct = Math.round((node.wild + node.resistant) / node.carryingCapacity * 100);
      const predPct = Math.round(node.predators);
      const daisyTag = node.daisyLinks > 0 ? ` \xB7 D${node.daisyLinks}` : "";
      lbl.telemetry.setText(`M:${malPct}% P:${predPct}%${daisyTag}`);
      if (node.resistant > 4) {
        lbl.telemetry.setColor("#f9a8d4");
      } else if (malPct < 6 && predPct >= 55) {
        lbl.telemetry.setColor("#6ee7b7");
      } else if (predPct < 45) {
        lbl.telemetry.setColor("#fca5a5");
      } else {
        lbl.telemetry.setColor("#bae6fd");
      }
    }
    renderWaves() {
      const g = this.waveGraphics;
      if (!g) return;
      g.clear();
      for (const lbl of this.waveLabelPool) {
        lbl.setVisible(false);
      }
      const waves = this.sim.waves;
      const pad = this.nodeRadius + 14;
      for (let i = 0; i < waves.length; i++) {
        const w = waves[i];
        const pa = this.nodeScreenPos.get(w.fromId);
        const pb = this.nodeScreenPos.get(w.toId);
        if (!pa || !pb) continue;
        const dx = pb.x - pa.x;
        const dy = pb.y - pa.y;
        const len = Math.max(1, Math.hypot(dx, dy));
        const ux = dx / len;
        const uy = dy / len;
        const inset = Math.min(pad, len * 0.25);
        const sx = pa.x + ux * inset;
        const sy = pa.y + uy * inset;
        const ex = pb.x - ux * inset;
        const ey = pb.y - uy * inset;
        const x = import_phaser.default.Math.Linear(sx, ex, w.progress);
        const y = import_phaser.default.Math.Linear(sy, ey, w.progress);
        const color = w.kind === "crispr" ? 2282478 : w.kind === "daisy" ? 3462041 : 16020150;
        g.fillStyle(color, 0.28);
        g.fillCircle(x, y, 10);
        g.fillStyle(color, 0.95);
        g.fillCircle(x, y, 4.5);
        if (i < this.waveLabelPool.length) {
          const txt = this.waveLabelPool[i];
          txt.setText(w.label);
          txt.setPosition(x, y - 15);
          txt.setColor(w.kind === "crispr" ? "#a5f3fc" : w.kind === "daisy" ? "#a7f3d0" : "#fbcfe8");
          txt.setVisible(true);
        }
      }
    }
    strokeHexagon(g, cx, cy, radius, rotOffset) {
      g.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = rotOffset + i * Math.PI / 3;
        const px = cx + Math.cos(a) * radius;
        const py = cy + Math.sin(a) * radius;
        if (i === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.closePath();
      g.strokePath();
    }
  };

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

  // src/audio/SoundController.ts
  var SoundController = class {
    audio;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.36,
        sfxVolume: 0.65,
        muteStorageKey: "gene_drive_ripple_muted",
        defaultSfxMinGapMs: 65
      });
    }
    async preload() {
      if (this.loaded) return;
      await this.audio.load({
        bgm: "assets/audio/bgm_bio_network.mp3",
        select: "assets/audio/sfx_select.wav",
        deploy_crispr: "assets/audio/sfx_deploy_crispr.wav",
        deploy_daisy: "assets/audio/sfx_deploy_daisy.wav",
        wave: "assets/audio/sfx_wave.wav",
        quarantine_on: "assets/audio/sfx_quarantine_on.wav",
        quarantine_off: "assets/audio/sfx_quarantine_off.wav",
        resistance_alert: "assets/audio/sfx_resistance_alert.wav",
        victory: "assets/audio/sfx_victory.wav",
        defeat: "assets/audio/sfx_defeat.wav"
      });
      this.loaded = true;
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, fadeMs: 900 });
      }
    }
    isMuted() {
      return this.audio.isMuted();
    }
    toggleMute() {
      this.audio.unlock();
      return this.audio.toggleMute();
    }
    playSelect() {
      this.audio.playSfx("select", { volume: 0.45, jitter: 0.06 });
    }
    playDeploy(type) {
      this.audio.playSfx(type === "crispr" ? "deploy_crispr" : "deploy_daisy", {
        volume: 0.72,
        jitter: 0.04
      });
    }
    playWave() {
      this.audio.playSfx("wave", { volume: 0.24, jitter: 0.08, minGapMs: 360 });
    }
    playQuarantine(enabled) {
      this.audio.playSfx(enabled ? "quarantine_on" : "quarantine_off", {
        volume: 0.65
      });
    }
    playResistanceAlert() {
      this.audio.playSfx("resistance_alert", { volume: 0.78, minGapMs: 900 });
    }
    playVictory() {
      this.audio.playSfx("victory", { volume: 0.85 });
    }
    playDefeat() {
      this.audio.playSfx("defeat", { volume: 0.8 });
    }
  };

  // src/ui/HudController.ts
  var HudController = class {
    sim;
    sound;
    onStart;
    onRestart;
    topBar = document.getElementById("top-bar");
    bottomDock = document.getElementById("bottom-dock");
    titleOverlay = document.getElementById("title-overlay");
    reportOverlay = document.getElementById("report-overlay");
    guideCard = document.getElementById("guide-card");
    quickTip = document.getElementById("quick-tip");
    btnCloseTip = document.getElementById("btn-close-tip");
    alertBanner = document.getElementById("alert-banner");
    statGen = document.getElementById("stat-gen");
    statMalaria = document.getElementById("stat-malaria");
    statPredators = document.getElementById("stat-predators");
    statCredits = document.getElementById("stat-credits");
    statHold = document.getElementById("stat-hold");
    holdFill = document.getElementById("hold-fill");
    btnPlayPause = document.getElementById("btn-play-pause");
    btnMute = document.getElementById("btn-mute");
    btnHelp = document.getElementById("btn-help");
    btnCloseGuide = document.getElementById("btn-close-guide");
    speedButtons = Array.from(document.querySelectorAll("[data-speed]"));
    selNodeName = document.getElementById("sel-node-name");
    selNodeBiome = document.getElementById("sel-node-biome");
    selNodeQBadge = document.getElementById("sel-node-qbadge");
    selWild = document.getElementById("sel-wild");
    selDrive = document.getElementById("sel-drive");
    selRes = document.getElementById("sel-res");
    selPred = document.getElementById("sel-pred");
    driveButtons = Array.from(document.querySelectorAll("[data-drive]"));
    ratioButtons = Array.from(document.querySelectorAll("[data-ratio]"));
    btnDeploy = document.getElementById("btn-deploy");
    btnQuarantine = document.getElementById("btn-quarantine");
    btnStart = document.getElementById("btn-start");
    btnRestart = document.getElementById("btn-restart");
    reportEyebrow = document.getElementById("report-eyebrow");
    reportTitle = document.getElementById("report-title");
    reportSummary = document.getElementById("report-summary");
    repGens = document.getElementById("rep-gens");
    repMalaria = document.getElementById("rep-malaria");
    repPredators = document.getElementById("rep-predators");
    alertTimer = null;
    hasShownInitialGuide = false;
    constructor(sim, sound, onStart, onRestart) {
      this.sim = sim;
      this.sound = sound;
      this.onStart = onStart;
      this.onRestart = onRestart;
      this.bindDomEvents();
      this.bindSimEvents();
      this.syncMuteLabel();
    }
    bindDomEvents() {
      this.btnStart.addEventListener("click", () => {
        this.sound.unlockAndStartBgm();
        this.sound.playSelect();
        this.onStart();
      });
      this.btnRestart.addEventListener("click", () => {
        this.sound.unlockAndStartBgm();
        this.sound.playSelect();
        this.onRestart();
      });
      this.btnPlayPause.addEventListener("click", () => {
        this.sound.playSelect();
        this.sim.togglePause();
      });
      for (const btn of this.speedButtons) {
        btn.addEventListener("click", () => {
          const sp = Number(btn.dataset.speed);
          this.sound.playSelect();
          this.sim.setSpeed(sp);
        });
      }
      this.btnMute.addEventListener("click", () => {
        this.sound.toggleMute();
        this.syncMuteLabel();
      });
      this.btnHelp.addEventListener("click", () => {
        this.sound.playSelect();
        this.quickTip.classList.remove("open");
        this.guideCard.classList.toggle("open");
      });
      this.btnCloseGuide.addEventListener("click", () => {
        this.sound.playSelect();
        this.guideCard.classList.remove("open");
      });
      this.btnCloseTip.addEventListener("click", () => {
        this.sound.playSelect();
        this.quickTip.classList.remove("open");
      });
      for (const btn of this.driveButtons) {
        btn.addEventListener("click", () => {
          const drive = btn.dataset.drive;
          this.sound.playSelect();
          this.sim.setDriveType(drive);
        });
      }
      for (const btn of this.ratioButtons) {
        btn.addEventListener("click", () => {
          const ratio = btn.dataset.ratio;
          this.sound.playSelect();
          this.sim.setReleaseRatio(ratio);
        });
      }
      this.btnDeploy.addEventListener("click", () => {
        this.sound.unlockAndStartBgm();
        if (this.sim.deployDrive()) {
          this.guideCard.classList.remove("open");
          this.quickTip.classList.remove("open");
        }
      });
      this.btnQuarantine.addEventListener("click", () => {
        this.sound.unlockAndStartBgm();
        this.quickTip.classList.remove("open");
        this.sim.toggleQuarantine();
      });
    }
    bindSimEvents() {
      this.sim.on("state", (metrics) => this.render(metrics));
      this.sim.on("alert", (alert) => this.showAlert(alert));
      this.sim.on("deploy", (_nodeId, type) => this.sound.playDeploy(type));
      this.sim.on("quarantine", (_nodeId, active) => this.sound.playQuarantine(active));
      this.sim.on("wave", () => this.sound.playWave());
      this.sim.on("outcome", (outcome, metrics) => this.showReport(outcome, metrics));
    }
    setScreen(screen) {
      if (screen === "title") {
        this.titleOverlay.classList.remove("hidden");
        this.reportOverlay.classList.add("hidden");
        this.topBar.classList.add("hidden");
        this.bottomDock.classList.add("hidden");
        this.guideCard.classList.remove("open");
        this.quickTip.classList.remove("open");
      } else if (screen === "playing") {
        this.titleOverlay.classList.add("hidden");
        this.reportOverlay.classList.add("hidden");
        this.topBar.classList.remove("hidden");
        this.bottomDock.classList.remove("hidden");
        if (!this.hasShownInitialGuide) {
          this.hasShownInitialGuide = true;
          this.quickTip.classList.add("open");
        }
        this.render(this.sim.getMetrics());
      } else if (screen === "gameover") {
        this.titleOverlay.classList.add("hidden");
        this.guideCard.classList.remove("open");
        this.quickTip.classList.remove("open");
        this.reportOverlay.classList.remove("hidden");
      }
    }
    syncMuteLabel() {
      const muted = this.sound.isMuted();
      this.btnMute.textContent = muted ? "Muted" : "Audio";
      this.btnMute.classList.toggle("active", !muted);
    }
    showAlert(alert) {
      this.quickTip.classList.remove("open");
      this.alertBanner.textContent = alert.text;
      this.alertBanner.className = "visible";
      if (alert.tone === "warn") {
        this.alertBanner.classList.add("warn");
        if (alert.text.toLowerCase().includes("resistant")) {
          this.sound.playResistanceAlert();
        }
      } else if (alert.tone === "good") {
        this.alertBanner.classList.add("good");
      }
      if (this.alertTimer !== null) {
        window.clearTimeout(this.alertTimer);
      }
      this.alertTimer = window.setTimeout(() => {
        this.alertBanner.classList.remove("visible");
        this.alertTimer = null;
      }, 3400);
    }
    showReport(outcome, metrics) {
      const isWin = outcome === "victory";
      this.reportEyebrow.textContent = isWin ? "Bioethics Model Succeeded" : "Ecological Alert \u2014 Run Terminated";
      this.reportTitle.textContent = isWin ? "ECOSYSTEM STABILIZED" : outcome === "collapse" ? "PREDATOR COLLAPSE" : "RESISTANT OUTBREAK";
      this.reportSummary.textContent = metrics.outcomeReason;
      const malariaDrop = Math.max(
        0,
        metrics.initialMalariaPrevalence - metrics.malariaPrevalence
      );
      this.repGens.textContent = `GEN ${metrics.generation}`;
      this.repMalaria.textContent = `-${malariaDrop.toFixed(1)}%`;
      this.repPredators.textContent = `${metrics.predatorStability.toFixed(1)}%`;
      if (isWin) {
        this.sound.playVictory();
      } else {
        this.sound.playDefeat();
      }
      this.setScreen("gameover");
    }
    render(metrics) {
      this.statGen.textContent = `GEN ${metrics.generation}`;
      this.statMalaria.textContent = `${metrics.malariaPrevalence.toFixed(1)}%`;
      this.statPredators.textContent = `${metrics.predatorStability.toFixed(1)}%`;
      this.statCredits.textContent = `${metrics.credits}`;
      this.statHold.textContent = `${metrics.stabilityHoldGens} / ${metrics.targetHoldGens}`;
      const holdPct = Math.min(100, metrics.stabilityHoldGens / metrics.targetHoldGens * 100);
      this.holdFill.style.width = `${holdPct}%`;
      this.btnPlayPause.textContent = this.sim.paused ? "Play" : "Pause";
      this.btnPlayPause.classList.toggle("active", !this.sim.paused);
      for (const btn of this.speedButtons) {
        btn.classList.toggle("active", Number(btn.dataset.speed) === this.sim.speed);
      }
      const node = this.sim.getSelectedNode();
      const totalMosq = Math.max(
        0.01,
        node.wild + node.crisprDrive + node.daisyDrive + node.resistant
      );
      const wildPct = Math.round(node.wild / totalMosq * 100);
      const drivePct = Math.round((node.crisprDrive + node.daisyDrive) / totalMosq * 100);
      const resPct = Math.round(node.resistant / totalMosq * 100);
      this.selNodeName.textContent = node.name;
      this.selNodeBiome.textContent = node.daisyLinks > 0 ? `${node.biome} \xB7 Daisy ${node.daisyLinks}G` : node.biome;
      this.selNodeQBadge.style.display = node.quarantined ? "inline-block" : "none";
      this.selWild.textContent = `${wildPct}%`;
      this.selDrive.textContent = `${drivePct}%`;
      this.selRes.textContent = `${resPct}%`;
      this.selPred.textContent = `${Math.round(node.predators)}%`;
      for (const btn of this.driveButtons) {
        btn.classList.remove("active-crispr", "active-daisy");
        if (btn.dataset.drive === this.sim.driveType) {
          btn.classList.add(this.sim.driveType === "crispr" ? "active-crispr" : "active-daisy");
        }
      }
      for (const btn of this.ratioButtons) {
        btn.classList.toggle("active-ratio", btn.dataset.ratio === this.sim.releaseRatio);
      }
      const rel = RELEASE_CONFIG[this.sim.releaseRatio];
      this.btnDeploy.textContent = `Deploy (${rel.cost} CR)`;
      this.btnDeploy.classList.toggle("daisy-mode", this.sim.driveType === "daisy");
      this.btnDeploy.disabled = metrics.credits < rel.cost || metrics.outcome !== "none";
      if (node.quarantined) {
        this.btnQuarantine.textContent = "Lift Quarantine";
        this.btnQuarantine.classList.add("active");
      } else {
        this.btnQuarantine.textContent = `Quarantine (${SIM_CONSTANTS.QUARANTINE_ACTIVATION_COST} CR)`;
        this.btnQuarantine.classList.remove("active");
      }
    }
  };

  // src/main.ts
  async function bootstrap() {
    if (document.fonts && document.fonts.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    let screen = "title";
    const sim = new EcoSimEngine();
    const sound = new SoundController();
    void sound.preload();
    const mapScene = new MapScene();
    mapScene.bindContext(
      sim,
      (nodeId) => {
        sound.unlockAndStartBgm();
        sound.playSelect();
        sim.selectNode(nodeId);
      },
      () => screen === "playing"
    );
    const startGame = () => {
      if (screen === "playing") return;
      screen = "playing";
      sim.setPaused(false);
      hud.setScreen("playing");
      syncWindowGame();
    };
    const restartGame = () => {
      sim.reset();
      screen = "playing";
      hud.setScreen("playing");
      syncWindowGame();
    };
    const hud = new HudController(sim, sound, startGame, restartGame);
    hud.setScreen("title");
    const config = {
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      backgroundColor: "#070d14",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        width: window.innerWidth,
        height: window.innerHeight
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [mapScene]
    };
    const phaserGame = new import_phaser2.default.Game(config);
    phaserGame.events.once("ready", () => {
      const canvas = phaserGame.canvas;
      if (canvas) {
        canvas.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
        });
      }
    });
    window.addEventListener("keydown", (e) => {
      if (screen === "title" && (e.code === "Space" || e.code === "Enter")) {
        e.preventDefault();
        sound.unlockAndStartBgm();
        startGame();
        return;
      }
      if (screen === "gameover" && (e.code === "KeyR" || e.code === "Enter")) {
        e.preventDefault();
        restartGame();
        return;
      }
      if (screen !== "playing") return;
      if (e.code === "Space") {
        e.preventDefault();
        sim.togglePause();
      } else if (e.code === "Digit1") {
        sim.setSpeed(1);
      } else if (e.code === "Digit2") {
        sim.setSpeed(2);
      } else if (e.code === "Digit3") {
        sim.setSpeed(4);
      } else if (e.code === "KeyQ") {
        sim.toggleQuarantine();
      } else if (e.code === "KeyD") {
        sim.deployDrive();
      } else if (e.code === "KeyM") {
        sound.toggleMute();
        hud.syncMuteLabel();
      }
    });
    const syncWindowGame = () => {
      const m = sim.getMetrics();
      if (m.outcome !== "none" && screen === "playing") {
        screen = "gameover";
      }
      const score = Math.max(
        0,
        Math.round((m.initialMalariaPrevalence - m.malariaPrevalence) * 10 + m.predatorStability * 5)
      );
      window.game = {
        state: {
          screen,
          score,
          lives: Math.max(0, Math.round(m.predatorStability)),
          player: {
            selectedNodeId: sim.selectedNodeId,
            driveType: sim.driveType,
            releaseRatio: sim.releaseRatio,
            credits: m.credits
          },
          generation: m.generation,
          malariaPrevalence: Number(m.malariaPrevalence.toFixed(2)),
          predatorStability: Number(m.predatorStability.toFixed(2)),
          resistantShare: Number(m.resistantShare.toFixed(2)),
          stabilityHoldGens: m.stabilityHoldGens,
          outcome: m.outcome,
          paused: sim.paused,
          speed: sim.speed
        },
        sim(seconds) {
          const steps = Math.max(1, Math.ceil(seconds / 0.1));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            sim.update(dt, screen === "playing");
          }
          syncWindowGame();
        },
        pause() {
          sim.setPaused(true);
          syncWindowGame();
        },
        resume() {
          sim.setPaused(false);
          syncWindowGame();
        },
        selectNode(nodeId) {
          sim.selectNode(nodeId);
          syncWindowGame();
        },
        deploy(nodeId, driveType, ratio) {
          const ok = sim.deployDrive(nodeId, driveType, ratio);
          syncWindowGame();
          return ok;
        },
        toggleQuarantine(nodeId) {
          const ok = sim.toggleQuarantine(nodeId);
          syncWindowGame();
          return ok;
        },
        startGame,
        restart: restartGame
      };
    };
    sim.on("state", syncWindowGame);
    sim.on("outcome", () => {
      screen = "gameover";
      syncWindowGame();
    });
    syncWindowGame();
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLUhwWmJ5NS9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL2V2ZW50ZW1pdHRlcjMvaW5kZXgubWpzIiwgIi4uL3NyYy9kYXRhL2Vjb3N5c3RlbS50cyIsICIuLi9zcmMvc2ltL0Vjb1NpbUVuZ2luZS50cyIsICIuLi9zcmMvc2NlbmVzL01hcFNjZW5lLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8vU291bmRDb250cm9sbGVyLnRzIiwgIi4uL3NyYy91aS9IdWRDb250cm9sbGVyLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgIid1c2Ugc3RyaWN0JztcblxudmFyIGhhcyA9IE9iamVjdC5wcm90b3R5cGUuaGFzT3duUHJvcGVydHlcbiAgLCBwcmVmaXggPSAnfic7XG5cbi8qKlxuICogQ29uc3RydWN0b3IgdG8gY3JlYXRlIGEgc3RvcmFnZSBmb3Igb3VyIGBFRWAgb2JqZWN0cy5cbiAqIEFuIGBFdmVudHNgIGluc3RhbmNlIGlzIGEgcGxhaW4gb2JqZWN0IHdob3NlIHByb3BlcnRpZXMgYXJlIGV2ZW50IG5hbWVzLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRXZlbnRzKCkge31cblxuLy9cbi8vIFdlIHRyeSB0byBub3QgaW5oZXJpdCBmcm9tIGBPYmplY3QucHJvdG90eXBlYC4gSW4gc29tZSBlbmdpbmVzIGNyZWF0aW5nIGFuXG4vLyBpbnN0YW5jZSBpbiB0aGlzIHdheSBpcyBmYXN0ZXIgdGhhbiBjYWxsaW5nIGBPYmplY3QuY3JlYXRlKG51bGwpYCBkaXJlY3RseS5cbi8vIElmIGBPYmplY3QuY3JlYXRlKG51bGwpYCBpcyBub3Qgc3VwcG9ydGVkIHdlIHByZWZpeCB0aGUgZXZlbnQgbmFtZXMgd2l0aCBhXG4vLyBjaGFyYWN0ZXIgdG8gbWFrZSBzdXJlIHRoYXQgdGhlIGJ1aWx0LWluIG9iamVjdCBwcm9wZXJ0aWVzIGFyZSBub3Rcbi8vIG92ZXJyaWRkZW4gb3IgdXNlZCBhcyBhbiBhdHRhY2sgdmVjdG9yLlxuLy9cbmlmIChPYmplY3QuY3JlYXRlKSB7XG4gIEV2ZW50cy5wcm90b3R5cGUgPSBPYmplY3QuY3JlYXRlKG51bGwpO1xuXG4gIC8vXG4gIC8vIFRoaXMgaGFjayBpcyBuZWVkZWQgYmVjYXVzZSB0aGUgYF9fcHJvdG9fX2AgcHJvcGVydHkgaXMgc3RpbGwgaW5oZXJpdGVkIGluXG4gIC8vIHNvbWUgb2xkIGJyb3dzZXJzIGxpa2UgQW5kcm9pZCA0LCBpUGhvbmUgNS4xLCBPcGVyYSAxMSBhbmQgU2FmYXJpIDUuXG4gIC8vXG4gIGlmICghbmV3IEV2ZW50cygpLl9fcHJvdG9fXykgcHJlZml4ID0gZmFsc2U7XG59XG5cbi8qKlxuICogUmVwcmVzZW50YXRpb24gb2YgYSBzaW5nbGUgZXZlbnQgbGlzdGVuZXIuXG4gKlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gW29uY2U9ZmFsc2VdIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEVFKGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHRoaXMuZm4gPSBmbjtcbiAgdGhpcy5jb250ZXh0ID0gY29udGV4dDtcbiAgdGhpcy5vbmNlID0gb25jZSB8fCBmYWxzZTtcbn1cblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn1cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGFkZExpc3RlbmVyKGVtaXR0ZXIsIGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICBpZiAodHlwZW9mIGZuICE9PSAnZnVuY3Rpb24nKSB7XG4gICAgdGhyb3cgbmV3IFR5cGVFcnJvcignVGhlIGxpc3RlbmVyIG11c3QgYmUgYSBmdW5jdGlvbicpO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVyID0gbmV3IEVFKGZuLCBjb250ZXh0IHx8IGVtaXR0ZXIsIG9uY2UpXG4gICAgLCBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0pIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gbGlzdGVuZXIsIGVtaXR0ZXIuX2V2ZW50c0NvdW50Kys7XG4gIGVsc2UgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XS5mbikgZW1pdHRlci5fZXZlbnRzW2V2dF0ucHVzaChsaXN0ZW5lcik7XG4gIGVsc2UgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBbZW1pdHRlci5fZXZlbnRzW2V2dF0sIGxpc3RlbmVyXTtcblxuICByZXR1cm4gZW1pdHRlcjtcbn1cblxuLyoqXG4gKiBDbGVhciBldmVudCBieSBuYW1lLlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZ0IFRoZSBFdmVudCBuYW1lLlxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gY2xlYXJFdmVudChlbWl0dGVyLCBldnQpIHtcbiAgaWYgKC0tZW1pdHRlci5fZXZlbnRzQ291bnQgPT09IDApIGVtaXR0ZXIuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgZWxzZSBkZWxldGUgZW1pdHRlci5fZXZlbnRzW2V2dF07XG59XG5cbi8qKlxuICogTWluaW1hbCBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UgdGhhdCBpcyBtb2xkZWQgYWdhaW5zdCB0aGUgTm9kZS5qc1xuICogYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHB1YmxpY1xuICovXG5mdW5jdGlvbiBFdmVudEVtaXR0ZXIoKSB7XG4gIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xufVxuXG4vKipcbiAqIFJldHVybiBhbiBhcnJheSBsaXN0aW5nIHRoZSBldmVudHMgZm9yIHdoaWNoIHRoZSBlbWl0dGVyIGhhcyByZWdpc3RlcmVkXG4gKiBsaXN0ZW5lcnMuXG4gKlxuICogQHJldHVybnMge0FycmF5fVxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmV2ZW50TmFtZXMgPSBmdW5jdGlvbiBldmVudE5hbWVzKCkge1xuICB2YXIgbmFtZXMgPSBbXVxuICAgICwgZXZlbnRzXG4gICAgLCBuYW1lO1xuXG4gIGlmICh0aGlzLl9ldmVudHNDb3VudCA9PT0gMCkgcmV0dXJuIG5hbWVzO1xuXG4gIGZvciAobmFtZSBpbiAoZXZlbnRzID0gdGhpcy5fZXZlbnRzKSkge1xuICAgIGlmIChoYXMuY2FsbChldmVudHMsIG5hbWUpKSBuYW1lcy5wdXNoKHByZWZpeCA/IG5hbWUuc2xpY2UoMSkgOiBuYW1lKTtcbiAgfVxuXG4gIGlmIChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKSB7XG4gICAgcmV0dXJuIG5hbWVzLmNvbmNhdChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKGV2ZW50cykpO1xuICB9XG5cbiAgcmV0dXJuIG5hbWVzO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtBcnJheX0gVGhlIHJlZ2lzdGVyZWQgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVycyA9IGZ1bmN0aW9uIGxpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgaGFuZGxlcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWhhbmRsZXJzKSByZXR1cm4gW107XG4gIGlmIChoYW5kbGVycy5mbikgcmV0dXJuIFtoYW5kbGVycy5mbl07XG5cbiAgZm9yICh2YXIgaSA9IDAsIGwgPSBoYW5kbGVycy5sZW5ndGgsIGVlID0gbmV3IEFycmF5KGwpOyBpIDwgbDsgaSsrKSB7XG4gICAgZWVbaV0gPSBoYW5kbGVyc1tpXS5mbjtcbiAgfVxuXG4gIHJldHVybiBlZTtcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBudW1iZXIgb2YgbGlzdGVuZXJzIGxpc3RlbmluZyB0byBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtOdW1iZXJ9IFRoZSBudW1iZXIgb2YgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVyQ291bnQgPSBmdW5jdGlvbiBsaXN0ZW5lckNvdW50KGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWxpc3RlbmVycykgcmV0dXJuIDA7XG4gIGlmIChsaXN0ZW5lcnMuZm4pIHJldHVybiAxO1xuICByZXR1cm4gbGlzdGVuZXJzLmxlbmd0aDtcbn07XG5cbi8qKlxuICogQ2FsbHMgZWFjaCBvZiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0Jvb2xlYW59IGB0cnVlYCBpZiB0aGUgZXZlbnQgaGFkIGxpc3RlbmVycywgZWxzZSBgZmFsc2VgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmVtaXQgPSBmdW5jdGlvbiBlbWl0KGV2ZW50LCBhMSwgYTIsIGEzLCBhNCwgYTUpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIGZhbHNlO1xuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XVxuICAgICwgbGVuID0gYXJndW1lbnRzLmxlbmd0aFxuICAgICwgYXJnc1xuICAgICwgaTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKGxpc3RlbmVycy5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnMuZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgY2FzZSAxOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQpLCB0cnVlO1xuICAgICAgY2FzZSAyOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExKSwgdHJ1ZTtcbiAgICAgIGNhc2UgMzogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIpLCB0cnVlO1xuICAgICAgY2FzZSA0OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMpLCB0cnVlO1xuICAgICAgY2FzZSA1OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgNjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCwgYTUpLCB0cnVlO1xuICAgIH1cblxuICAgIGZvciAoaSA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaSA8IGxlbjsgaSsrKSB7XG4gICAgICBhcmdzW2kgLSAxXSA9IGFyZ3VtZW50c1tpXTtcbiAgICB9XG5cbiAgICBsaXN0ZW5lcnMuZm4uYXBwbHkobGlzdGVuZXJzLmNvbnRleHQsIGFyZ3MpO1xuICB9IGVsc2Uge1xuICAgIHZhciBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoXG4gICAgICAsIGo7XG5cbiAgICBmb3IgKGkgPSAwOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChsaXN0ZW5lcnNbaV0ub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzW2ldLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgICBjYXNlIDE6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0KTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMjogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMzogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMik7IGJyZWFrO1xuICAgICAgICBjYXNlIDQ6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIsIGEzKTsgYnJlYWs7XG4gICAgICAgIGRlZmF1bHQ6XG4gICAgICAgICAgaWYgKCFhcmdzKSBmb3IgKGogPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGogPCBsZW47IGorKykge1xuICAgICAgICAgICAgYXJnc1tqIC0gMV0gPSBhcmd1bWVudHNbal07XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgbGlzdGVuZXJzW2ldLmZuLmFwcGx5KGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhcmdzKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICByZXR1cm4gdHJ1ZTtcbn07XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub24gPSBmdW5jdGlvbiBvbihldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgZmFsc2UpO1xufTtcblxuLyoqXG4gKiBBZGQgYSBvbmUtdGltZSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbmNlID0gZnVuY3Rpb24gb25jZShldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgdHJ1ZSk7XG59O1xuXG4vKipcbiAqIFJlbW92ZSB0aGUgbGlzdGVuZXJzIG9mIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IG1hdGNoIHRoaXMgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IGhhdmUgdGhpcyBjb250ZXh0LlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIE9ubHkgcmVtb3ZlIG9uZS10aW1lIGxpc3RlbmVycy5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lciA9IGZ1bmN0aW9uIHJlbW92ZUxpc3RlbmVyKGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gdGhpcztcbiAgaWYgKCFmbikge1xuICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICByZXR1cm4gdGhpcztcbiAgfVxuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKFxuICAgICAgbGlzdGVuZXJzLmZuID09PSBmbiAmJlxuICAgICAgKCFvbmNlIHx8IGxpc3RlbmVycy5vbmNlKSAmJlxuICAgICAgKCFjb250ZXh0IHx8IGxpc3RlbmVycy5jb250ZXh0ID09PSBjb250ZXh0KVxuICAgICkge1xuICAgICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIH1cbiAgfSBlbHNlIHtcbiAgICBmb3IgKHZhciBpID0gMCwgZXZlbnRzID0gW10sIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGg7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKFxuICAgICAgICBsaXN0ZW5lcnNbaV0uZm4gIT09IGZuIHx8XG4gICAgICAgIChvbmNlICYmICFsaXN0ZW5lcnNbaV0ub25jZSkgfHxcbiAgICAgICAgKGNvbnRleHQgJiYgbGlzdGVuZXJzW2ldLmNvbnRleHQgIT09IGNvbnRleHQpXG4gICAgICApIHtcbiAgICAgICAgZXZlbnRzLnB1c2gobGlzdGVuZXJzW2ldKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvL1xuICAgIC8vIFJlc2V0IHRoZSBhcnJheSwgb3IgcmVtb3ZlIGl0IGNvbXBsZXRlbHkgaWYgd2UgaGF2ZSBubyBtb3JlIGxpc3RlbmVycy5cbiAgICAvL1xuICAgIGlmIChldmVudHMubGVuZ3RoKSB0aGlzLl9ldmVudHNbZXZ0XSA9IGV2ZW50cy5sZW5ndGggPT09IDEgPyBldmVudHNbMF0gOiBldmVudHM7XG4gICAgZWxzZSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8qKlxuICogUmVtb3ZlIGFsbCBsaXN0ZW5lcnMsIG9yIHRob3NlIG9mIHRoZSBzcGVjaWZpZWQgZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IFtldmVudF0gVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlQWxsTGlzdGVuZXJzID0gZnVuY3Rpb24gcmVtb3ZlQWxsTGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQ7XG5cbiAgaWYgKGV2ZW50KSB7XG4gICAgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcbiAgICBpZiAodGhpcy5fZXZlbnRzW2V2dF0pIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfSBlbHNlIHtcbiAgICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gICAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vL1xuLy8gQWxpYXMgbWV0aG9kcyBuYW1lcyBiZWNhdXNlIHBlb3BsZSByb2xsIGxpa2UgdGhhdC5cbi8vXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9mZiA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXI7XG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmFkZExpc3RlbmVyID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgcHJlZml4LlxuLy9cbkV2ZW50RW1pdHRlci5wcmVmaXhlZCA9IHByZWZpeDtcblxuLy9cbi8vIEFsbG93IGBFdmVudEVtaXR0ZXJgIHRvIGJlIGltcG9ydGVkIGFzIG1vZHVsZSBuYW1lc3BhY2UuXG4vL1xuRXZlbnRFbWl0dGVyLkV2ZW50RW1pdHRlciA9IEV2ZW50RW1pdHRlcjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgbW9kdWxlLlxuLy9cbmlmICgndW5kZWZpbmVkJyAhPT0gdHlwZW9mIG1vZHVsZSkge1xuICBtb2R1bGUuZXhwb3J0cyA9IEV2ZW50RW1pdHRlcjtcbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBFY29TaW1FbmdpbmUgfSBmcm9tICcuL3NpbS9FY29TaW1FbmdpbmUnO1xuaW1wb3J0IHsgTWFwU2NlbmUgfSBmcm9tICcuL3NjZW5lcy9NYXBTY2VuZSc7XG5pbXBvcnQgeyBTb3VuZENvbnRyb2xsZXIgfSBmcm9tICcuL2F1ZGlvL1NvdW5kQ29udHJvbGxlcic7XG5pbXBvcnQgeyBIdWRDb250cm9sbGVyIH0gZnJvbSAnLi91aS9IdWRDb250cm9sbGVyJztcbmltcG9ydCB7IERyaXZlVHlwZSwgR2FtZVNjcmVlbiwgUmVsZWFzZVJhdGlvIH0gZnJvbSAnLi90eXBlcyc7XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3RzdHJhcCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgLy8gV2FpdCBmb3Igb2ZmbGluZSBPRkwgZm9udHMgYmVmb3JlIHJlbmRlcmluZyBQaGFzZXIgY2FudmFzIGxhYmVsc1xuICBpZiAoZG9jdW1lbnQuZm9udHMgJiYgZG9jdW1lbnQuZm9udHMucmVhZHkpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBQcm9jZWVkIHdpdGggZmFsbGJhY2sgZm9udHMgaWYgbmVlZGVkXG4gICAgfVxuICB9XG5cbiAgbGV0IHNjcmVlbjogR2FtZVNjcmVlbiA9ICd0aXRsZSc7XG4gIGNvbnN0IHNpbSA9IG5ldyBFY29TaW1FbmdpbmUoKTtcbiAgY29uc3Qgc291bmQgPSBuZXcgU291bmRDb250cm9sbGVyKCk7XG4gIHZvaWQgc291bmQucHJlbG9hZCgpO1xuXG4gIGNvbnN0IG1hcFNjZW5lID0gbmV3IE1hcFNjZW5lKCk7XG4gIG1hcFNjZW5lLmJpbmRDb250ZXh0KFxuICAgIHNpbSxcbiAgICAobm9kZUlkOiBzdHJpbmcpID0+IHtcbiAgICAgIHNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBzb3VuZC5wbGF5U2VsZWN0KCk7XG4gICAgICBzaW0uc2VsZWN0Tm9kZShub2RlSWQpO1xuICAgIH0sXG4gICAgKCkgPT4gc2NyZWVuID09PSAncGxheWluZydcbiAgKTtcblxuICBjb25zdCBzdGFydEdhbWUgPSAoKTogdm9pZCA9PiB7XG4gICAgaWYgKHNjcmVlbiA9PT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHNpbS5zZXRQYXVzZWQoZmFsc2UpO1xuICAgIGh1ZC5zZXRTY3JlZW4oJ3BsYXlpbmcnKTtcbiAgICBzeW5jV2luZG93R2FtZSgpO1xuICB9O1xuXG4gIGNvbnN0IHJlc3RhcnRHYW1lID0gKCk6IHZvaWQgPT4ge1xuICAgIHNpbS5yZXNldCgpO1xuICAgIHNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICBodWQuc2V0U2NyZWVuKCdwbGF5aW5nJyk7XG4gICAgc3luY1dpbmRvd0dhbWUoKTtcbiAgfTtcblxuICBjb25zdCBodWQgPSBuZXcgSHVkQ29udHJvbGxlcihzaW0sIHNvdW5kLCBzdGFydEdhbWUsIHJlc3RhcnRHYW1lKTtcbiAgaHVkLnNldFNjcmVlbigndGl0bGUnKTtcblxuICBjb25zdCBjb25maWc6IFBoYXNlci5UeXBlcy5Db3JlLkdhbWVDb25maWcgPSB7XG4gICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgcGFyZW50OiAnZ2FtZS1jb250YWluZXInLFxuICAgIGJhY2tncm91bmRDb2xvcjogJyMwNzBkMTQnLFxuICAgIHNjYWxlOiB7XG4gICAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoLFxuICAgICAgaGVpZ2h0OiB3aW5kb3cuaW5uZXJIZWlnaHQsXG4gICAgfSxcbiAgICByZW5kZXI6IHtcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICB9LFxuICAgIHNjZW5lOiBbbWFwU2NlbmVdLFxuICB9O1xuXG4gIGNvbnN0IHBoYXNlckdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoY29uZmlnKTtcblxuICAvLyBIYW5kbGUgV2ViR0wgY29udGV4dCBsb3NzIGdyYWNlZnVsbHlcbiAgcGhhc2VyR2FtZS5ldmVudHMub25jZSgncmVhZHknLCAoKSA9PiB7XG4gICAgY29uc3QgY2FudmFzID0gcGhhc2VyR2FtZS5jYW52YXM7XG4gICAgaWYgKGNhbnZhcykge1xuICAgICAgY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZSkgPT4ge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICB9KTtcbiAgICB9XG4gIH0pO1xuXG4gIC8vIEtleWJvYXJkIHNob3J0Y3V0cyBmb3IgZGVza3RvcCBwbGF5ZXJzXG4gIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICBpZiAoc2NyZWVuID09PSAndGl0bGUnICYmIChlLmNvZGUgPT09ICdTcGFjZScgfHwgZS5jb2RlID09PSAnRW50ZXInKSkge1xuICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgc291bmQudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHN0YXJ0R2FtZSgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBpZiAoc2NyZWVuID09PSAnZ2FtZW92ZXInICYmIChlLmNvZGUgPT09ICdLZXlSJyB8fCBlLmNvZGUgPT09ICdFbnRlcicpKSB7XG4gICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICByZXN0YXJ0R2FtZSgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBpZiAoc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcblxuICAgIGlmIChlLmNvZGUgPT09ICdTcGFjZScpIHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIHNpbS50b2dnbGVQYXVzZSgpO1xuICAgIH0gZWxzZSBpZiAoZS5jb2RlID09PSAnRGlnaXQxJykge1xuICAgICAgc2ltLnNldFNwZWVkKDEpO1xuICAgIH0gZWxzZSBpZiAoZS5jb2RlID09PSAnRGlnaXQyJykge1xuICAgICAgc2ltLnNldFNwZWVkKDIpO1xuICAgIH0gZWxzZSBpZiAoZS5jb2RlID09PSAnRGlnaXQzJykge1xuICAgICAgc2ltLnNldFNwZWVkKDQpO1xuICAgIH0gZWxzZSBpZiAoZS5jb2RlID09PSAnS2V5UScpIHtcbiAgICAgIHNpbS50b2dnbGVRdWFyYW50aW5lKCk7XG4gICAgfSBlbHNlIGlmIChlLmNvZGUgPT09ICdLZXlEJykge1xuICAgICAgc2ltLmRlcGxveURyaXZlKCk7XG4gICAgfSBlbHNlIGlmIChlLmNvZGUgPT09ICdLZXlNJykge1xuICAgICAgc291bmQudG9nZ2xlTXV0ZSgpO1xuICAgICAgaHVkLnN5bmNNdXRlTGFiZWwoKTtcbiAgICB9XG4gIH0pO1xuXG4gIGNvbnN0IHN5bmNXaW5kb3dHYW1lID0gKCk6IHZvaWQgPT4ge1xuICAgIGNvbnN0IG0gPSBzaW0uZ2V0TWV0cmljcygpO1xuICAgIGlmIChtLm91dGNvbWUgIT09ICdub25lJyAmJiBzY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICB9XG4gICAgY29uc3Qgc2NvcmUgPSBNYXRoLm1heChcbiAgICAgIDAsXG4gICAgICBNYXRoLnJvdW5kKChtLmluaXRpYWxNYWxhcmlhUHJldmFsZW5jZSAtIG0ubWFsYXJpYVByZXZhbGVuY2UpICogMTAgKyBtLnByZWRhdG9yU3RhYmlsaXR5ICogNSlcbiAgICApO1xuICAgIHdpbmRvdy5nYW1lID0ge1xuICAgICAgc3RhdGU6IHtcbiAgICAgICAgc2NyZWVuLFxuICAgICAgICBzY29yZSxcbiAgICAgICAgbGl2ZXM6IE1hdGgubWF4KDAsIE1hdGgucm91bmQobS5wcmVkYXRvclN0YWJpbGl0eSkpLFxuICAgICAgICBwbGF5ZXI6IHtcbiAgICAgICAgICBzZWxlY3RlZE5vZGVJZDogc2ltLnNlbGVjdGVkTm9kZUlkLFxuICAgICAgICAgIGRyaXZlVHlwZTogc2ltLmRyaXZlVHlwZSxcbiAgICAgICAgICByZWxlYXNlUmF0aW86IHNpbS5yZWxlYXNlUmF0aW8sXG4gICAgICAgICAgY3JlZGl0czogbS5jcmVkaXRzLFxuICAgICAgICB9LFxuICAgICAgICBnZW5lcmF0aW9uOiBtLmdlbmVyYXRpb24sXG4gICAgICAgIG1hbGFyaWFQcmV2YWxlbmNlOiBOdW1iZXIobS5tYWxhcmlhUHJldmFsZW5jZS50b0ZpeGVkKDIpKSxcbiAgICAgICAgcHJlZGF0b3JTdGFiaWxpdHk6IE51bWJlcihtLnByZWRhdG9yU3RhYmlsaXR5LnRvRml4ZWQoMikpLFxuICAgICAgICByZXNpc3RhbnRTaGFyZTogTnVtYmVyKG0ucmVzaXN0YW50U2hhcmUudG9GaXhlZCgyKSksXG4gICAgICAgIHN0YWJpbGl0eUhvbGRHZW5zOiBtLnN0YWJpbGl0eUhvbGRHZW5zLFxuICAgICAgICBvdXRjb21lOiBtLm91dGNvbWUsXG4gICAgICAgIHBhdXNlZDogc2ltLnBhdXNlZCxcbiAgICAgICAgc3BlZWQ6IHNpbS5zcGVlZCxcbiAgICAgIH0sXG4gICAgICBzaW0oc2Vjb25kczogbnVtYmVyKSB7XG4gICAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5jZWlsKHNlY29uZHMgLyAwLjEpKTtcbiAgICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICAgIHNpbS51cGRhdGUoZHQsIHNjcmVlbiA9PT0gJ3BsYXlpbmcnKTtcbiAgICAgICAgfVxuICAgICAgICBzeW5jV2luZG93R2FtZSgpO1xuICAgICAgfSxcbiAgICAgIHBhdXNlKCkge1xuICAgICAgICBzaW0uc2V0UGF1c2VkKHRydWUpO1xuICAgICAgICBzeW5jV2luZG93R2FtZSgpO1xuICAgICAgfSxcbiAgICAgIHJlc3VtZSgpIHtcbiAgICAgICAgc2ltLnNldFBhdXNlZChmYWxzZSk7XG4gICAgICAgIHN5bmNXaW5kb3dHYW1lKCk7XG4gICAgICB9LFxuICAgICAgc2VsZWN0Tm9kZShub2RlSWQ6IHN0cmluZykge1xuICAgICAgICBzaW0uc2VsZWN0Tm9kZShub2RlSWQpO1xuICAgICAgICBzeW5jV2luZG93R2FtZSgpO1xuICAgICAgfSxcbiAgICAgIGRlcGxveShub2RlSWQ/OiBzdHJpbmcsIGRyaXZlVHlwZT86IERyaXZlVHlwZSwgcmF0aW8/OiBSZWxlYXNlUmF0aW8pIHtcbiAgICAgICAgY29uc3Qgb2sgPSBzaW0uZGVwbG95RHJpdmUobm9kZUlkLCBkcml2ZVR5cGUsIHJhdGlvKTtcbiAgICAgICAgc3luY1dpbmRvd0dhbWUoKTtcbiAgICAgICAgcmV0dXJuIG9rO1xuICAgICAgfSxcbiAgICAgIHRvZ2dsZVF1YXJhbnRpbmUobm9kZUlkPzogc3RyaW5nKSB7XG4gICAgICAgIGNvbnN0IG9rID0gc2ltLnRvZ2dsZVF1YXJhbnRpbmUobm9kZUlkKTtcbiAgICAgICAgc3luY1dpbmRvd0dhbWUoKTtcbiAgICAgICAgcmV0dXJuIG9rO1xuICAgICAgfSxcbiAgICAgIHN0YXJ0R2FtZSxcbiAgICAgIHJlc3RhcnQ6IHJlc3RhcnRHYW1lLFxuICAgIH07XG4gIH07XG5cbiAgc2ltLm9uKCdzdGF0ZScsIHN5bmNXaW5kb3dHYW1lKTtcbiAgc2ltLm9uKCdvdXRjb21lJywgKCkgPT4ge1xuICAgIHNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgc3luY1dpbmRvd0dhbWUoKTtcbiAgfSk7XG4gIHN5bmNXaW5kb3dHYW1lKCk7XG59XG5cbnZvaWQgYm9vdHN0cmFwKCk7XG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICcuL2luZGV4LmpzJ1xuXG5leHBvcnQgeyBFdmVudEVtaXR0ZXIgfVxuZXhwb3J0IGRlZmF1bHQgRXZlbnRFbWl0dGVyXG4iLCAiaW1wb3J0IHsgQ29ycmlkb3IsIERyaXZlVHlwZSwgSGFiaXRhdENvbmZpZywgUmVsZWFzZVJhdGlvIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgU0lNX0NPTlNUQU5UUyA9IHtcbiAgLyoqIEJhc2UgZHVyYXRpb24gb2YgMSBnZW5lcmF0aW9uIGF0IDF4IHNwZWVkIChzZWNvbmRzKSAqL1xuICBHRU5FUkFUSU9OX0RVUkFUSU9OX1NFQzogMi4yLFxuICBJTklUSUFMX0NSRURJVFM6IDEwMCxcbiAgQ1JFRElUU19QRVJfR0VOOiAxNCxcbiAgTUFYX0NSRURJVFM6IDI2MCxcbiAgUVVBUkFOVElORV9BQ1RJVkFUSU9OX0NPU1Q6IDEwLFxuICBRVUFSQU5USU5FX1VQS0VFUF9QRVJfR0VOOiA2LFxuICAvKiogV2luIGNvbmRpdGlvbiB0aHJlc2hvbGRzICovXG4gIFdJTl9NQUxBUklBX01BWF9QQ1Q6IDUuMCxcbiAgV0lOX1BSRURBVE9SX01JTl9QQ1Q6IDU1LjAsXG4gIFdJTl9IT0xEX0dFTlM6IDYsXG4gIC8qKiBMb3NzIGNvbmRpdGlvbiB0aHJlc2hvbGRzICovXG4gIExPU1NfUFJFREFUT1JfQ09MTEFQU0VfUENUOiAzMC4wLFxuICBMT1NTX1JFU0lTVEFOVF9TSEFSRV9QQ1Q6IDQ1LjAsXG4gIC8qKiBEYWlzeS1jaGFpbiBpbml0aWFsIGxpbmsgY291bnQgKi9cbiAgREFJU1lfTUFYX0xJTktTOiA1LFxufTtcblxuZXhwb3J0IGNvbnN0IFJFTEVBU0VfQ09ORklHOiBSZWNvcmQ8XG4gIFJlbGVhc2VSYXRpbyxcbiAgeyBsYWJlbDogc3RyaW5nOyBmcmFjdGlvbjogbnVtYmVyOyBjb3N0OiBudW1iZXIgfVxuPiA9IHtcbiAgbG93OiB7IGxhYmVsOiAnTG93JywgZnJhY3Rpb246IDAuMTYsIGNvc3Q6IDE1IH0sXG4gIG1lZGl1bTogeyBsYWJlbDogJ01lZCcsIGZyYWN0aW9uOiAwLjM0LCBjb3N0OiAzMCB9LFxuICBoaWdoOiB7IGxhYmVsOiAnSGlnaCcsIGZyYWN0aW9uOiAwLjU4LCBjb3N0OiA1MCB9LFxufTtcblxuZXhwb3J0IGNvbnN0IERSSVZFX0NPTkZJRzogUmVjb3JkPFxuICBEcml2ZVR5cGUsXG4gIHtcbiAgICBuYW1lOiBzdHJpbmc7XG4gICAgaG9taW5nUmF0ZTogbnVtYmVyO1xuICAgIGJpb21hc3NTdXBwcmVzc2lvbjogbnVtYmVyO1xuICAgIHJlc2lzdGFuY2VQcmVzc3VyZTogbnVtYmVyO1xuICB9XG4+ID0ge1xuICBjcmlzcHI6IHtcbiAgICBuYW1lOiAnQ1JJU1BSIDk5JScsXG4gICAgaG9taW5nUmF0ZTogMC45OSxcbiAgICBiaW9tYXNzU3VwcHJlc3Npb246IDAuMzQsXG4gICAgcmVzaXN0YW5jZVByZXNzdXJlOiAxLjAsXG4gIH0sXG4gIGRhaXN5OiB7XG4gICAgbmFtZTogJ0RhaXN5LUNoYWluJyxcbiAgICBob21pbmdSYXRlOiAwLjg4LFxuICAgIGJpb21hc3NTdXBwcmVzc2lvbjogMC4wOCxcbiAgICByZXNpc3RhbmNlUHJlc3N1cmU6IDAuMTIsXG4gIH0sXG59O1xuXG5leHBvcnQgY29uc3QgSEFCSVRBVF9DT05GSUdTOiBIYWJpdGF0Q29uZmlnW10gPSBbXG4gIHtcbiAgICBpZDogJ2hpZ2hsYW5kX2Nhbm9weScsXG4gICAgbmFtZTogJ0hpZ2hsYW5kIENhbm9weScsXG4gICAgYmlvbWU6ICdCYXQgU2FuY3R1YXJ5JyxcbiAgICBueDogMC4yOSxcbiAgICBueTogMC4yNSxcbiAgICBjYXJyeWluZ0NhcGFjaXR5OiA4NSxcbiAgICBpbml0aWFsV2lsZDogNTYsXG4gICAgaW5pdGlhbFByZWRhdG9yczogODgsXG4gICAgcHJlZGF0b3JTZW5zaXRpdml0eTogMS4yNSxcbiAgfSxcbiAge1xuICAgIGlkOiAnZm9yZXN0X2VkZ2UnLFxuICAgIG5hbWU6ICdGb3Jlc3QgRWRnZScsXG4gICAgYmlvbWU6ICdTb25nYmlyZCBXb29kcycsXG4gICAgbng6IDAuNTYsXG4gICAgbnk6IDAuMjcsXG4gICAgY2FycnlpbmdDYXBhY2l0eTogMTAwLFxuICAgIGluaXRpYWxXaWxkOiA2OCxcbiAgICBpbml0aWFsUHJlZGF0b3JzOiA4NixcbiAgICBwcmVkYXRvclNlbnNpdGl2aXR5OiAxLjE1LFxuICB9LFxuICB7XG4gICAgaWQ6ICd2aWxsYWdlX21hcnNoJyxcbiAgICBuYW1lOiAnVmlsbGFnZSBNYXJzaCcsXG4gICAgYmlvbWU6ICdNYWxhcmlhIEhvdHNwb3QnLFxuICAgIG54OiAwLjE4LFxuICAgIG55OiAwLjU2LFxuICAgIGNhcnJ5aW5nQ2FwYWNpdHk6IDEzMCxcbiAgICBpbml0aWFsV2lsZDogMTEyLFxuICAgIGluaXRpYWxQcmVkYXRvcnM6IDc2LFxuICAgIHByZWRhdG9yU2Vuc2l0aXZpdHk6IDAuODgsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3JpdmVyX3ZhbGxleScsXG4gICAgbmFtZTogJ1JpdmVyIFZhbGxleScsXG4gICAgYmlvbWU6ICdDZW50cmFsIEh1YicsXG4gICAgbng6IDAuNDQsXG4gICAgbnk6IDAuNTMsXG4gICAgY2FycnlpbmdDYXBhY2l0eTogMTIwLFxuICAgIGluaXRpYWxXaWxkOiA5NixcbiAgICBpbml0aWFsUHJlZGF0b3JzOiA4NCxcbiAgICBwcmVkYXRvclNlbnNpdGl2aXR5OiAxLjAsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2lycmlnYXRlZF9iYXNpbicsXG4gICAgbmFtZTogJ0lycmlnYXRlZCBCYXNpbicsXG4gICAgYmlvbWU6ICdDYW5hbCBSZXNlcnZvaXInLFxuICAgIG54OiAwLjgwLFxuICAgIG55OiAwLjM5LFxuICAgIGNhcnJ5aW5nQ2FwYWNpdHk6IDExNSxcbiAgICBpbml0aWFsV2lsZDogOTQsXG4gICAgaW5pdGlhbFByZWRhdG9yczogNzgsXG4gICAgcHJlZGF0b3JTZW5zaXRpdml0eTogMC45MixcbiAgfSxcbiAge1xuICAgIGlkOiAnd2V0bGFuZHMnLFxuICAgIG5hbWU6ICdXZXRsYW5kcycsXG4gICAgYmlvbWU6ICdCcmVlZGluZyBCYXNpbicsXG4gICAgbng6IDAuMzMsXG4gICAgbnk6IDAuNzcsXG4gICAgY2FycnlpbmdDYXBhY2l0eTogMTM1LFxuICAgIGluaXRpYWxXaWxkOiAxMTYsXG4gICAgaW5pdGlhbFByZWRhdG9yczogODUsXG4gICAgcHJlZGF0b3JTZW5zaXRpdml0eTogMS4wNSxcbiAgfSxcbiAge1xuICAgIGlkOiAnZXN0dWFyeV9kZWx0YScsXG4gICAgbmFtZTogJ0VzdHVhcnkgRGVsdGEnLFxuICAgIGJpb21lOiAnTWlncmF0b3J5IE1hcnNoJyxcbiAgICBueDogMC42OSxcbiAgICBueTogMC43MyxcbiAgICBjYXJyeWluZ0NhcGFjaXR5OiAxMjUsXG4gICAgaW5pdGlhbFdpbGQ6IDEwMixcbiAgICBpbml0aWFsUHJlZGF0b3JzOiA4NyxcbiAgICBwcmVkYXRvclNlbnNpdGl2aXR5OiAxLjEsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgQ09SUklET1JfQ09ORklHUzogQ29ycmlkb3JbXSA9IFtcbiAgeyBpZDogJ2MxJywgZnJvbTogJ2hpZ2hsYW5kX2Nhbm9weScsIHRvOiAnZm9yZXN0X2VkZ2UnLCBmbHV4OiAwLjA4IH0sXG4gIHsgaWQ6ICdjMicsIGZyb206ICdoaWdobGFuZF9jYW5vcHknLCB0bzogJ3ZpbGxhZ2VfbWFyc2gnLCBmbHV4OiAwLjA3IH0sXG4gIHsgaWQ6ICdjMycsIGZyb206ICdoaWdobGFuZF9jYW5vcHknLCB0bzogJ3JpdmVyX3ZhbGxleScsIGZsdXg6IDAuMDkgfSxcbiAgeyBpZDogJ2M0JywgZnJvbTogJ2ZvcmVzdF9lZGdlJywgdG86ICdyaXZlcl92YWxsZXknLCBmbHV4OiAwLjEgfSxcbiAgeyBpZDogJ2M1JywgZnJvbTogJ2ZvcmVzdF9lZGdlJywgdG86ICdpcnJpZ2F0ZWRfYmFzaW4nLCBmbHV4OiAwLjA5IH0sXG4gIHsgaWQ6ICdjNicsIGZyb206ICd2aWxsYWdlX21hcnNoJywgdG86ICdyaXZlcl92YWxsZXknLCBmbHV4OiAwLjExIH0sXG4gIHsgaWQ6ICdjNycsIGZyb206ICd2aWxsYWdlX21hcnNoJywgdG86ICd3ZXRsYW5kcycsIGZsdXg6IDAuMTEgfSxcbiAgeyBpZDogJ2M4JywgZnJvbTogJ3JpdmVyX3ZhbGxleScsIHRvOiAnd2V0bGFuZHMnLCBmbHV4OiAwLjEgfSxcbiAgeyBpZDogJ2M5JywgZnJvbTogJ3JpdmVyX3ZhbGxleScsIHRvOiAnZXN0dWFyeV9kZWx0YScsIGZsdXg6IDAuMSB9LFxuICB7IGlkOiAnYzEwJywgZnJvbTogJ3JpdmVyX3ZhbGxleScsIHRvOiAnaXJyaWdhdGVkX2Jhc2luJywgZmx1eDogMC4wOSB9LFxuICB7IGlkOiAnYzExJywgZnJvbTogJ3dldGxhbmRzJywgdG86ICdlc3R1YXJ5X2RlbHRhJywgZmx1eDogMC4wOCB9LFxuICB7IGlkOiAnYzEyJywgZnJvbTogJ2VzdHVhcnlfZGVsdGEnLCB0bzogJ2lycmlnYXRlZF9iYXNpbicsIGZsdXg6IDAuMDkgfSxcbl07XG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICdldmVudGVtaXR0ZXIzJztcbmltcG9ydCB7XG4gIENPUlJJRE9SX0NPTkZJR1MsXG4gIERSSVZFX0NPTkZJRyxcbiAgSEFCSVRBVF9DT05GSUdTLFxuICBSRUxFQVNFX0NPTkZJRyxcbiAgU0lNX0NPTlNUQU5UUyxcbn0gZnJvbSAnLi4vZGF0YS9lY29zeXN0ZW0nO1xuaW1wb3J0IHtcbiAgQ29ycmlkb3IsXG4gIERyaXZlVHlwZSxcbiAgSGFiaXRhdE5vZGUsXG4gIEluaGVyaXRhbmNlV2F2ZSxcbiAgT3V0Y29tZVR5cGUsXG4gIFJlbGVhc2VSYXRpbyxcbiAgU2ltQWxlcnQsXG4gIFNpbU1ldHJpY3MsXG59IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBFY29TaW1FdmVudHMge1xuICBzdGF0ZTogKG1ldHJpY3M6IFNpbU1ldHJpY3MpID0+IHZvaWQ7XG4gIGdlbmVyYXRpb246IChnZW5lcmF0aW9uOiBudW1iZXIpID0+IHZvaWQ7XG4gIHdhdmU6ICh3YXZlOiBJbmhlcml0YW5jZVdhdmUpID0+IHZvaWQ7XG4gIGFsZXJ0OiAoYWxlcnQ6IFNpbUFsZXJ0KSA9PiB2b2lkO1xuICBvdXRjb21lOiAob3V0Y29tZTogT3V0Y29tZVR5cGUsIG1ldHJpY3M6IFNpbU1ldHJpY3MpID0+IHZvaWQ7XG4gIGRlcGxveTogKG5vZGVJZDogc3RyaW5nLCBkcml2ZVR5cGU6IERyaXZlVHlwZSkgPT4gdm9pZDtcbiAgcXVhcmFudGluZTogKG5vZGVJZDogc3RyaW5nLCBhY3RpdmU6IGJvb2xlYW4pID0+IHZvaWQ7XG59XG5cbmV4cG9ydCBjbGFzcyBFY29TaW1FbmdpbmUgZXh0ZW5kcyBFdmVudEVtaXR0ZXI8RWNvU2ltRXZlbnRzPiB7XG4gIHB1YmxpYyBub2RlczogSGFiaXRhdE5vZGVbXSA9IFtdO1xuICBwdWJsaWMgY29ycmlkb3JzOiBDb3JyaWRvcltdID0gW107XG4gIHB1YmxpYyB3YXZlczogSW5oZXJpdGFuY2VXYXZlW10gPSBbXTtcbiAgcHVibGljIGdlbmVyYXRpb24gPSAwO1xuICBwdWJsaWMgY3JlZGl0cyA9IFNJTV9DT05TVEFOVFMuSU5JVElBTF9DUkVESVRTO1xuICBwdWJsaWMgc3RhYmlsaXR5SG9sZEdlbnMgPSAwO1xuICBwdWJsaWMgb3V0Y29tZTogT3V0Y29tZVR5cGUgPSAnbm9uZSc7XG4gIHB1YmxpYyBvdXRjb21lUmVhc29uID0gJyc7XG4gIHB1YmxpYyBwYXVzZWQgPSBmYWxzZTtcbiAgcHVibGljIHNwZWVkOiAxIHwgMiB8IDQgPSAxO1xuICBwdWJsaWMgc2VsZWN0ZWROb2RlSWQgPSAncml2ZXJfdmFsbGV5JztcbiAgcHVibGljIGRyaXZlVHlwZTogRHJpdmVUeXBlID0gJ2NyaXNwcic7XG4gIHB1YmxpYyByZWxlYXNlUmF0aW86IFJlbGVhc2VSYXRpbyA9ICdtZWRpdW0nO1xuXG4gIHByaXZhdGUgZ2VuQWNjdW11bGF0b3IgPSAwO1xuICBwcml2YXRlIHdhdmVJZENvdW50ZXIgPSAxO1xuICBwcml2YXRlIGFsZXJ0SWRDb3VudGVyID0gMTtcbiAgcHJpdmF0ZSBpbml0aWFsTWFsYXJpYVByZXZhbGVuY2UgPSAwO1xuICBwcml2YXRlIHJuZ1N0YXRlID0gMTMzNzQyO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKCk7XG4gICAgdGhpcy5yZXNldCgpO1xuICB9XG5cbiAgcHVibGljIHJlc2V0KCk6IHZvaWQge1xuICAgIHRoaXMubm9kZXMgPSBIQUJJVEFUX0NPTkZJR1MubWFwKChjZmcpID0+ICh7XG4gICAgICAuLi5jZmcsXG4gICAgICB3aWxkOiBjZmcuaW5pdGlhbFdpbGQsXG4gICAgICBjcmlzcHJEcml2ZTogMCxcbiAgICAgIGRhaXN5RHJpdmU6IDAsXG4gICAgICBkYWlzeUxpbmtzOiAwLFxuICAgICAgcmVzaXN0YW50OiAwLFxuICAgICAgcHJlZGF0b3JzOiBjZmcuaW5pdGlhbFByZWRhdG9ycyxcbiAgICAgIHF1YXJhbnRpbmVkOiBmYWxzZSxcbiAgICAgIGxhc3REZXBsb3lQdWxzZTogMCxcbiAgICAgIGxhc3REZXBsb3lUeXBlOiAnY3Jpc3ByJyxcbiAgICAgIHNlbGVjdGlvblByZXNzdXJlOiAwLFxuICAgIH0pKTtcbiAgICB0aGlzLmNvcnJpZG9ycyA9IENPUlJJRE9SX0NPTkZJR1MubWFwKChjKSA9PiAoeyAuLi5jIH0pKTtcbiAgICB0aGlzLndhdmVzID0gW107XG4gICAgdGhpcy5nZW5lcmF0aW9uID0gMDtcbiAgICB0aGlzLmNyZWRpdHMgPSBTSU1fQ09OU1RBTlRTLklOSVRJQUxfQ1JFRElUUztcbiAgICB0aGlzLnN0YWJpbGl0eUhvbGRHZW5zID0gMDtcbiAgICB0aGlzLm91dGNvbWUgPSAnbm9uZSc7XG4gICAgdGhpcy5vdXRjb21lUmVhc29uID0gJyc7XG4gICAgdGhpcy5nZW5BY2N1bXVsYXRvciA9IDA7XG4gICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICB0aGlzLnNwZWVkID0gMTtcbiAgICB0aGlzLnNlbGVjdGVkTm9kZUlkID0gJ3JpdmVyX3ZhbGxleSc7XG4gICAgdGhpcy5ybmdTdGF0ZSA9IDEzMzc0MjtcbiAgICB0aGlzLmluaXRpYWxNYWxhcmlhUHJldmFsZW5jZSA9IHRoaXMuY29tcHV0ZVJhd01hbGFyaWFQcmV2YWxlbmNlKCk7XG4gICAgdGhpcy5lbWl0KCdzdGF0ZScsIHRoaXMuZ2V0TWV0cmljcygpKTtcbiAgfVxuXG4gIHByaXZhdGUgbmV4dFJhbmRvbSgpOiBudW1iZXIge1xuICAgIC8vIERldGVybWluaXN0aWMgTENHIGZvciByZXByb2R1Y2libGUgc2ltdWxhdGlvbnMgYW5kIHBsYXl0ZXN0c1xuICAgIHRoaXMucm5nU3RhdGUgPSAodGhpcy5ybmdTdGF0ZSAqIDE2NjQ1MjUgKyAxMDEzOTA0MjIzKSA+Pj4gMDtcbiAgICByZXR1cm4gdGhpcy5ybmdTdGF0ZSAvIDQyOTQ5NjcyOTY7XG4gIH1cblxuICBwdWJsaWMgZ2V0Tm9kZShpZDogc3RyaW5nKTogSGFiaXRhdE5vZGUgfCB1bmRlZmluZWQge1xuICAgIHJldHVybiB0aGlzLm5vZGVzLmZpbmQoKG4pID0+IG4uaWQgPT09IGlkKTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRTZWxlY3RlZE5vZGUoKTogSGFiaXRhdE5vZGUge1xuICAgIHJldHVybiB0aGlzLmdldE5vZGUodGhpcy5zZWxlY3RlZE5vZGVJZCkgPz8gdGhpcy5ub2Rlc1swXTtcbiAgfVxuXG4gIHB1YmxpYyBzZWxlY3ROb2RlKGlkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5ub2Rlcy5zb21lKChuKSA9PiBuLmlkID09PSBpZCkpIHtcbiAgICAgIHRoaXMuc2VsZWN0ZWROb2RlSWQgPSBpZDtcbiAgICAgIHRoaXMuZW1pdCgnc3RhdGUnLCB0aGlzLmdldE1ldHJpY3MoKSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHNldERyaXZlVHlwZShkcml2ZTogRHJpdmVUeXBlKTogdm9pZCB7XG4gICAgdGhpcy5kcml2ZVR5cGUgPSBkcml2ZTtcbiAgICB0aGlzLmVtaXQoJ3N0YXRlJywgdGhpcy5nZXRNZXRyaWNzKCkpO1xuICB9XG5cbiAgcHVibGljIHNldFJlbGVhc2VSYXRpbyhyYXRpbzogUmVsZWFzZVJhdGlvKTogdm9pZCB7XG4gICAgdGhpcy5yZWxlYXNlUmF0aW8gPSByYXRpbztcbiAgICB0aGlzLmVtaXQoJ3N0YXRlJywgdGhpcy5nZXRNZXRyaWNzKCkpO1xuICB9XG5cbiAgcHVibGljIHNldFNwZWVkKHNwZWVkOiAxIHwgMiB8IDQpOiB2b2lkIHtcbiAgICB0aGlzLnNwZWVkID0gc3BlZWQ7XG4gICAgdGhpcy5lbWl0KCdzdGF0ZScsIHRoaXMuZ2V0TWV0cmljcygpKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRQYXVzZWQocGF1c2VkOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5wYXVzZWQgPSBwYXVzZWQ7XG4gICAgdGhpcy5lbWl0KCdzdGF0ZScsIHRoaXMuZ2V0TWV0cmljcygpKTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVQYXVzZSgpOiBib29sZWFuIHtcbiAgICB0aGlzLnBhdXNlZCA9ICF0aGlzLnBhdXNlZDtcbiAgICB0aGlzLmVtaXQoJ3N0YXRlJywgdGhpcy5nZXRNZXRyaWNzKCkpO1xuICAgIHJldHVybiB0aGlzLnBhdXNlZDtcbiAgfVxuXG4gIHB1YmxpYyBkZXBsb3lEcml2ZShcbiAgICBub2RlSWQgPSB0aGlzLnNlbGVjdGVkTm9kZUlkLFxuICAgIGRyaXZlVHlwZSA9IHRoaXMuZHJpdmVUeXBlLFxuICAgIHJhdGlvID0gdGhpcy5yZWxlYXNlUmF0aW9cbiAgKTogYm9vbGVhbiB7XG4gICAgaWYgKHRoaXMub3V0Y29tZSAhPT0gJ25vbmUnKSByZXR1cm4gZmFsc2U7XG4gICAgY29uc3Qgbm9kZSA9IHRoaXMuZ2V0Tm9kZShub2RlSWQpO1xuICAgIGlmICghbm9kZSkgcmV0dXJuIGZhbHNlO1xuICAgIGNvbnN0IHJlbCA9IFJFTEVBU0VfQ09ORklHW3JhdGlvXTtcbiAgICBpZiAodGhpcy5jcmVkaXRzIDwgcmVsLmNvc3QpIHtcbiAgICAgIHRoaXMucHVzaEFsZXJ0KGBOZWVkICR7cmVsLmNvc3R9IEJpby1DcmVkaXRzIGZvciAke3JlbC5sYWJlbH0gcmVsZWFzZS5gLCAnd2FybicpO1xuICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cblxuICAgIHRoaXMuY3JlZGl0cyAtPSByZWwuY29zdDtcbiAgICBjb25zdCByZWxlYXNlQW1vdW50ID0gbm9kZS5jYXJyeWluZ0NhcGFjaXR5ICogcmVsLmZyYWN0aW9uO1xuXG4gICAgaWYgKGRyaXZlVHlwZSA9PT0gJ2NyaXNwcicpIHtcbiAgICAgIG5vZGUuY3Jpc3ByRHJpdmUgPSBNYXRoLm1pbihub2RlLmNhcnJ5aW5nQ2FwYWNpdHkgKiAxLjE1LCBub2RlLmNyaXNwckRyaXZlICsgcmVsZWFzZUFtb3VudCk7XG4gICAgICAvLyBJbW1lZGlhdGUgcGFydGlhbCBjb21wZXRpdGl2ZSBkaXNwbGFjZW1lbnRcbiAgICAgIG5vZGUud2lsZCA9IE1hdGgubWF4KDAsIG5vZGUud2lsZCAtIHJlbGVhc2VBbW91bnQgKiAwLjIyKTtcbiAgICAgIG5vZGUuc2VsZWN0aW9uUHJlc3N1cmUgKz0gcmVsLmZyYWN0aW9uICogMC40NTtcbiAgICB9IGVsc2Uge1xuICAgICAgbm9kZS5kYWlzeURyaXZlID0gTWF0aC5taW4obm9kZS5jYXJyeWluZ0NhcGFjaXR5ICogMS4xNSwgbm9kZS5kYWlzeURyaXZlICsgcmVsZWFzZUFtb3VudCk7XG4gICAgICBub2RlLmRhaXN5TGlua3MgPSBTSU1fQ09OU1RBTlRTLkRBSVNZX01BWF9MSU5LUztcbiAgICAgIG5vZGUud2lsZCA9IE1hdGgubWF4KDAsIG5vZGUud2lsZCAtIHJlbGVhc2VBbW91bnQgKiAwLjE4KTtcbiAgICB9XG5cbiAgICBub2RlLmxhc3REZXBsb3lQdWxzZSA9IDEuMDtcbiAgICBub2RlLmxhc3REZXBsb3lUeXBlID0gZHJpdmVUeXBlO1xuXG4gICAgY29uc3QgbGFiZWwgPVxuICAgICAgZHJpdmVUeXBlID09PSAnY3Jpc3ByJ1xuICAgICAgICA/IGBDUklTUFIgOTklICgke3JlbC5sYWJlbH0pIGRlcGxveWVkIGF0ICR7bm9kZS5uYW1lfWBcbiAgICAgICAgOiBgRGFpc3ktQ2hhaW4gKCR7cmVsLmxhYmVsfSwgNUcpIGRlcGxveWVkIGF0ICR7bm9kZS5uYW1lfWA7XG4gICAgdGhpcy5wdXNoQWxlcnQobGFiZWwsICdpbmZvJyk7XG4gICAgdGhpcy5lbWl0KCdkZXBsb3knLCBub2RlLmlkLCBkcml2ZVR5cGUpO1xuICAgIHRoaXMuZW1pdCgnc3RhdGUnLCB0aGlzLmdldE1ldHJpY3MoKSk7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlUXVhcmFudGluZShub2RlSWQgPSB0aGlzLnNlbGVjdGVkTm9kZUlkKTogYm9vbGVhbiB7XG4gICAgaWYgKHRoaXMub3V0Y29tZSAhPT0gJ25vbmUnKSByZXR1cm4gZmFsc2U7XG4gICAgY29uc3Qgbm9kZSA9IHRoaXMuZ2V0Tm9kZShub2RlSWQpO1xuICAgIGlmICghbm9kZSkgcmV0dXJuIGZhbHNlO1xuXG4gICAgaWYgKCFub2RlLnF1YXJhbnRpbmVkKSB7XG4gICAgICBpZiAodGhpcy5jcmVkaXRzIDwgU0lNX0NPTlNUQU5UUy5RVUFSQU5USU5FX0FDVElWQVRJT05fQ09TVCkge1xuICAgICAgICB0aGlzLnB1c2hBbGVydChcbiAgICAgICAgICBgTmVlZCAke1NJTV9DT05TVEFOVFMuUVVBUkFOVElORV9BQ1RJVkFUSU9OX0NPU1R9IEJpby1DcmVkaXRzIHRvIGFjdGl2YXRlIFF1YXJhbnRpbmUuYCxcbiAgICAgICAgICAnd2FybidcbiAgICAgICAgKTtcbiAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgICAgfVxuICAgICAgdGhpcy5jcmVkaXRzIC09IFNJTV9DT05TVEFOVFMuUVVBUkFOVElORV9BQ1RJVkFUSU9OX0NPU1Q7XG4gICAgICBub2RlLnF1YXJhbnRpbmVkID0gdHJ1ZTtcbiAgICAgIHRoaXMucHVzaEFsZXJ0KGBRdWFyYW50aW5lIFpvbmUgYWN0aXZlIGF0ICR7bm9kZS5uYW1lfSAoLTkwJSBkaXNwZXJzYWwpLmAsICdpbmZvJyk7XG4gICAgICB0aGlzLmVtaXQoJ3F1YXJhbnRpbmUnLCBub2RlLmlkLCB0cnVlKTtcbiAgICB9IGVsc2Uge1xuICAgICAgbm9kZS5xdWFyYW50aW5lZCA9IGZhbHNlO1xuICAgICAgdGhpcy5wdXNoQWxlcnQoYFF1YXJhbnRpbmUgbGlmdGVkIGF0ICR7bm9kZS5uYW1lfS5gLCAnaW5mbycpO1xuICAgICAgdGhpcy5lbWl0KCdxdWFyYW50aW5lJywgbm9kZS5pZCwgZmFsc2UpO1xuICAgIH1cblxuICAgIHRoaXMuZW1pdCgnc3RhdGUnLCB0aGlzLmdldE1ldHJpY3MoKSk7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlKGR0U2Vjb25kczogbnVtYmVyLCBhbGxvd0FkdmFuY2UgPSB0cnVlKTogdm9pZCB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1heCgwLCBNYXRoLm1pbihkdFNlY29uZHMsIDAuMjUpKTtcblxuICAgIC8vIEFuaW1hdGUgdmlzdWFsIGRlcGxveSBwdWxzZXMgJiB0cmF2ZWxpbmcgaW5oZXJpdGFuY2Ugd2F2ZXMgZXZlbiB3aGVuIHBhdXNlZD9cbiAgICAvLyBXaGVuIHBhdXNlZCwgZnJlZXplIHdhdmVzIHNvIGluc3BlY3Rpb24gaXMgY2xlYXI7IHdoZW4gcnVubmluZywgYWR2YW5jZSBzbW9vdGhseS5cbiAgICBjb25zdCBzaW1EdCA9ICF0aGlzLnBhdXNlZCAmJiBhbGxvd0FkdmFuY2UgJiYgdGhpcy5vdXRjb21lID09PSAnbm9uZScgPyBkdCAqIHRoaXMuc3BlZWQgOiAwO1xuXG4gICAgZm9yIChjb25zdCBub2RlIG9mIHRoaXMubm9kZXMpIHtcbiAgICAgIGlmIChub2RlLmxhc3REZXBsb3lQdWxzZSA+IDApIHtcbiAgICAgICAgbm9kZS5sYXN0RGVwbG95UHVsc2UgPSBNYXRoLm1heCgwLCBub2RlLmxhc3REZXBsb3lQdWxzZSAtIGR0ICogMS4xNSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKHNpbUR0ID4gMCkge1xuICAgICAgZm9yIChsZXQgaSA9IHRoaXMud2F2ZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgICAgdGhpcy53YXZlc1tpXS5wcm9ncmVzcyArPSB0aGlzLndhdmVzW2ldLnNwZWVkICogc2ltRHQ7XG4gICAgICAgIGlmICh0aGlzLndhdmVzW2ldLnByb2dyZXNzID49IDEpIHtcbiAgICAgICAgICB0aGlzLndhdmVzLnNwbGljZShpLCAxKTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICB0aGlzLmdlbkFjY3VtdWxhdG9yICs9IHNpbUR0O1xuICAgICAgd2hpbGUgKHRoaXMuZ2VuQWNjdW11bGF0b3IgPj0gU0lNX0NPTlNUQU5UUy5HRU5FUkFUSU9OX0RVUkFUSU9OX1NFQyAmJiB0aGlzLm91dGNvbWUgPT09ICdub25lJykge1xuICAgICAgICB0aGlzLmdlbkFjY3VtdWxhdG9yIC09IFNJTV9DT05TVEFOVFMuR0VORVJBVElPTl9EVVJBVElPTl9TRUM7XG4gICAgICAgIHRoaXMuc3RlcEdlbmVyYXRpb24oKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc3RlcEdlbmVyYXRpb24oKTogdm9pZCB7XG4gICAgaWYgKHRoaXMub3V0Y29tZSAhPT0gJ25vbmUnKSByZXR1cm47XG4gICAgdGhpcy5nZW5lcmF0aW9uICs9IDE7XG5cbiAgICAvLyAxLiBCaW8tY3JlZGl0IGluY29tZSAmIHF1YXJhbnRpbmUgdXBrZWVwXG4gICAgY29uc3QgcXVhcmFudGluZWROb2RlcyA9IHRoaXMubm9kZXMuZmlsdGVyKChuKSA9PiBuLnF1YXJhbnRpbmVkKTtcbiAgICBjb25zdCB0b3RhbFVwa2VlcCA9IHF1YXJhbnRpbmVkTm9kZXMubGVuZ3RoICogU0lNX0NPTlNUQU5UUy5RVUFSQU5USU5FX1VQS0VFUF9QRVJfR0VOO1xuICAgIHRoaXMuY3JlZGl0cyA9IE1hdGgubWluKFxuICAgICAgU0lNX0NPTlNUQU5UUy5NQVhfQ1JFRElUUyxcbiAgICAgIHRoaXMuY3JlZGl0cyArIFNJTV9DT05TVEFOVFMuQ1JFRElUU19QRVJfR0VOIC0gdG90YWxVcGtlZXBcbiAgICApO1xuICAgIGlmICh0aGlzLmNyZWRpdHMgPCAwKSB7XG4gICAgICB0aGlzLmNyZWRpdHMgPSAwO1xuICAgICAgZm9yIChjb25zdCBxbiBvZiBxdWFyYW50aW5lZE5vZGVzKSB7XG4gICAgICAgIHFuLnF1YXJhbnRpbmVkID0gZmFsc2U7XG4gICAgICAgIHRoaXMuZW1pdCgncXVhcmFudGluZScsIHFuLmlkLCBmYWxzZSk7XG4gICAgICB9XG4gICAgICBpZiAocXVhcmFudGluZWROb2Rlcy5sZW5ndGggPiAwKSB7XG4gICAgICAgIHRoaXMucHVzaEFsZXJ0KCdCaW8tQ3JlZGl0cyBkZXBsZXRlZCBcdTIwMTQgUXVhcmFudGluZSBab25lcyBkaXNlbmdhZ2VkIScsICd3YXJuJyk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gMi4gTG9jYWwgaW5oZXJpdGFuY2UgJiBwb3B1bGF0aW9uIGR5bmFtaWNzIHBlciBub2RlXG4gICAgZm9yIChjb25zdCBub2RlIG9mIHRoaXMubm9kZXMpIHtcbiAgICAgIGNvbnN0IGNhcCA9IG5vZGUuY2FycnlpbmdDYXBhY2l0eTtcbiAgICAgIGNvbnN0IHRvdGFsID0gTWF0aC5tYXgoMC4wMSwgbm9kZS53aWxkICsgbm9kZS5jcmlzcHJEcml2ZSArIG5vZGUuZGFpc3lEcml2ZSArIG5vZGUucmVzaXN0YW50KTtcblxuICAgICAgY29uc3QgY3Jpc3ByRnJhYyA9IG5vZGUuY3Jpc3ByRHJpdmUgLyB0b3RhbDtcbiAgICAgIGNvbnN0IGRhaXN5RnJhYyA9IG5vZGUuZGFpc3lEcml2ZSAvIHRvdGFsO1xuXG4gICAgICAvLyAyYS4gQ1JJU1BSIDk5JSBzdXBlci1NZW5kZWxpYW4gaG9taW5nIGNvbnZlcnNpb24gb2Ygd2lsZC10eXBlXG4gICAgICBpZiAobm9kZS5jcmlzcHJEcml2ZSA+IDAuNSAmJiBub2RlLndpbGQgPiAwLjEpIHtcbiAgICAgICAgY29uc3QgaG9taW5nQ29udmVydCA9IE1hdGgubWluKFxuICAgICAgICAgIG5vZGUud2lsZCxcbiAgICAgICAgICBub2RlLndpbGQgKiBjcmlzcHJGcmFjICogRFJJVkVfQ09ORklHLmNyaXNwci5ob21pbmdSYXRlICogMS41NSArIG5vZGUuY3Jpc3ByRHJpdmUgKiAwLjE0XG4gICAgICAgICk7XG4gICAgICAgIG5vZGUud2lsZCAtPSBob21pbmdDb252ZXJ0O1xuICAgICAgICBub2RlLmNyaXNwckRyaXZlICs9IGhvbWluZ0NvbnZlcnQgKiAwLjg4O1xuICAgICAgfVxuXG4gICAgICAvLyAyYi4gRGFpc3ktQ2hhaW4gc2VsZi1saW1pdGluZyBpbmhlcml0YW5jZSBjb252ZXJzaW9uXG4gICAgICBpZiAobm9kZS5kYWlzeURyaXZlID4gMC41KSB7XG4gICAgICAgIGlmIChub2RlLmRhaXN5TGlua3MgPiAwICYmIG5vZGUud2lsZCA+IDAuMSkge1xuICAgICAgICAgIGNvbnN0IGxpbmtGYWN0b3IgPSAwLjU0ICsgKG5vZGUuZGFpc3lMaW5rcyAvIFNJTV9DT05TVEFOVFMuREFJU1lfTUFYX0xJTktTKSAqIDAuMzQ7XG4gICAgICAgICAgY29uc3QgZGFpc3lDb252ZXJ0ID0gTWF0aC5taW4oXG4gICAgICAgICAgICBub2RlLndpbGQsXG4gICAgICAgICAgICBub2RlLndpbGQgKiBkYWlzeUZyYWMgKiBsaW5rRmFjdG9yICogMS40OCArIG5vZGUuZGFpc3lEcml2ZSAqIDAuMTJcbiAgICAgICAgICApO1xuICAgICAgICAgIG5vZGUud2lsZCAtPSBkYWlzeUNvbnZlcnQ7XG4gICAgICAgICAgbm9kZS5kYWlzeURyaXZlICs9IGRhaXN5Q29udmVydCAqIDAuOTY7XG4gICAgICAgIH1cbiAgICAgICAgaWYgKG5vZGUuZGFpc3lMaW5rcyA+IDApIHtcbiAgICAgICAgICBub2RlLmRhaXN5TGlua3MgPSBNYXRoLm1heCgwLCBub2RlLmRhaXN5TGlua3MgLSAxKTtcbiAgICAgICAgfSBlbHNlIGlmIChub2RlLndpbGQgPiAwLjQpIHtcbiAgICAgICAgICAvLyBPbmNlIGRhaXN5IGxpbmtzIGZhZGUgdG8gTWVuZGVsaWFuIDUwLzUwLCBzbGlnaHQgZml0bmVzcyBkcmFnIGxldHMgd2lsZC10eXBlIGdyYWR1YWxseSByZXR1cm4gaWYgcHJlc2VudFxuICAgICAgICAgIGNvbnN0IHJldmVydCA9IE1hdGgubWluKG5vZGUuZGFpc3lEcml2ZSwgbm9kZS5kYWlzeURyaXZlICogMC4wOCk7XG4gICAgICAgICAgbm9kZS5kYWlzeURyaXZlIC09IHJldmVydDtcbiAgICAgICAgICBub2RlLndpbGQgKz0gcmV2ZXJ0ICogMC44NTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICAvLyAyYy4gUXVhcmFudGluZSBsb2NhbGl6ZWQgY29udGFpbm1lbnQgKHN1cHByZXNzZXMgcmVzaXN0YW50IHN0cmFpbnMgJiBkYW1wcyBydW5hd2F5IENSSVNQUilcbiAgICAgIGlmIChub2RlLnF1YXJhbnRpbmVkKSB7XG4gICAgICAgIG5vZGUucmVzaXN0YW50ICo9IDAuNzI7XG4gICAgICAgIG5vZGUuY3Jpc3ByRHJpdmUgKj0gMC44MjtcbiAgICAgICAgbm9kZS53aWxkICo9IDAuOTQ7XG4gICAgICB9XG5cbiAgICAgIC8vIDJkLiBMb2dpc3RpYyBncm93dGggJiBDUklTUFIgYmlvbWFzcyBzdXBwcmVzc2lvbiBsb2FkXG4gICAgICBjb25zdCBjdXJyZW50VG90YWwgPSBub2RlLndpbGQgKyBub2RlLmNyaXNwckRyaXZlICsgbm9kZS5kYWlzeURyaXZlICsgbm9kZS5yZXNpc3RhbnQ7XG4gICAgICBjb25zdCBlZmZlY3RpdmVDYXAgPVxuICAgICAgICBjYXAgKlxuICAgICAgICAoMSAtXG4gICAgICAgICAgY3Jpc3ByRnJhYyAqIERSSVZFX0NPTkZJRy5jcmlzcHIuYmlvbWFzc1N1cHByZXNzaW9uICogMS42NSAtXG4gICAgICAgICAgZGFpc3lGcmFjICogRFJJVkVfQ09ORklHLmRhaXN5LmJpb21hc3NTdXBwcmVzc2lvbik7XG4gICAgICBjb25zdCBzYWZlQ2FwID0gTWF0aC5tYXgoY2FwICogMC4yMiwgZWZmZWN0aXZlQ2FwKTtcblxuICAgICAgLy8gV2lsZC10eXBlICYgcmVzaXN0YW50IGdyb3cgcmFwaWRseSB0b3dhcmQgY2FycnlpbmcgY2FwYWNpdHkgaWYgYmVsb3cgY2FwXG4gICAgICBjb25zdCBncm93dGhSb29tID0gTWF0aC5tYXgoLTAuMzUsIChzYWZlQ2FwIC0gY3VycmVudFRvdGFsKSAvIGNhcCk7XG4gICAgICBub2RlLndpbGQgPSBNYXRoLm1heCgwLCBub2RlLndpbGQgKiAoMSArIGdyb3d0aFJvb20gKiAwLjU1KSk7XG4gICAgICBub2RlLnJlc2lzdGFudCA9IE1hdGgubWF4KDAsIG5vZGUucmVzaXN0YW50ICogKDEgKyBNYXRoLm1heCgtMC4yLCAoY2FwIC0gY3VycmVudFRvdGFsKSAvIGNhcCkgKiAwLjYyKSk7XG4gICAgICBub2RlLmNyaXNwckRyaXZlID0gTWF0aC5tYXgoXG4gICAgICAgIDAsXG4gICAgICAgIG5vZGUuY3Jpc3ByRHJpdmUgKiAoMSArIGdyb3d0aFJvb20gKiAwLjQyIC0gY3Jpc3ByRnJhYyAqIDAuMTQpXG4gICAgICApO1xuICAgICAgbm9kZS5kYWlzeURyaXZlID0gTWF0aC5tYXgoMCwgbm9kZS5kYWlzeURyaXZlICogKDEgKyBncm93dGhSb29tICogMC40OCkpO1xuXG4gICAgICAvLyBUcmltIG5lYXItemVybyBnaG9zdHNcbiAgICAgIGlmIChub2RlLndpbGQgPCAwLjI1KSBub2RlLndpbGQgPSAwO1xuICAgICAgaWYgKG5vZGUuY3Jpc3ByRHJpdmUgPCAwLjI1KSBub2RlLmNyaXNwckRyaXZlID0gMDtcbiAgICAgIGlmIChub2RlLmRhaXN5RHJpdmUgPCAwLjI1KSB7XG4gICAgICAgIG5vZGUuZGFpc3lEcml2ZSA9IDA7XG4gICAgICAgIG5vZGUuZGFpc3lMaW5rcyA9IDA7XG4gICAgICB9XG4gICAgICBpZiAobm9kZS5yZXNpc3RhbnQgPCAwLjI1KSBub2RlLnJlc2lzdGFudCA9IDA7XG5cbiAgICAgIC8vIDJlLiBTZWxlY3Rpb24gcHJlc3N1cmUgJiBzcG9udGFuZW91cyBSZXNpc3RhbnQgU3RyYWluIGVtZXJnZW5jZVxuICAgICAgaWYgKGNyaXNwckZyYWMgPiAwLjMyICYmICFub2RlLnF1YXJhbnRpbmVkKSB7XG4gICAgICAgIG5vZGUuc2VsZWN0aW9uUHJlc3N1cmUgKz0gY3Jpc3ByRnJhYyAqIDAuMjg7XG4gICAgICAgIGNvbnN0IG11dGF0aW9uQ2hhbmNlID0gTWF0aC5taW4oMC4zMiwgTWF0aC5tYXgoMCwgKG5vZGUuc2VsZWN0aW9uUHJlc3N1cmUgLSAwLjU1KSAqIDAuMjIpKTtcbiAgICAgICAgaWYgKG5vZGUucmVzaXN0YW50IDwgNCAmJiB0aGlzLm5leHRSYW5kb20oKSA8IG11dGF0aW9uQ2hhbmNlKSB7XG4gICAgICAgICAgbm9kZS5yZXNpc3RhbnQgKz0gY2FwICogMC4xNDtcbiAgICAgICAgICBub2RlLnNlbGVjdGlvblByZXNzdXJlID0gMC4xO1xuICAgICAgICAgIHRoaXMucHVzaEFsZXJ0KGBSZXNpc3RhbnQgc3RyYWluIGRldGVjdGVkIGluICR7bm9kZS5uYW1lfSEgQWN0aXZhdGUgUXVhcmFudGluZS5gLCAnd2FybicpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBub2RlLnNlbGVjdGlvblByZXNzdXJlID0gTWF0aC5tYXgoMCwgbm9kZS5zZWxlY3Rpb25QcmVzc3VyZSAtIDAuMDgpO1xuICAgICAgfVxuXG4gICAgICAvLyAyZi4gUHJlZGF0b3IgYmlyZCAmIGJhdCBmb29kLXdlYiByZXNwb25zZVxuICAgICAgY29uc3QgcG9zdFRvdGFsID0gbm9kZS53aWxkICsgbm9kZS5jcmlzcHJEcml2ZSArIG5vZGUuZGFpc3lEcml2ZSArIG5vZGUucmVzaXN0YW50O1xuICAgICAgY29uc3QgYmlvbWFzc1JhdGlvID0gcG9zdFRvdGFsIC8gY2FwO1xuICAgICAgY29uc3QgaGVhbHRoeUZsb29yID0gMC41MjtcbiAgICAgIGlmIChiaW9tYXNzUmF0aW8gPCBoZWFsdGh5Rmxvb3IpIHtcbiAgICAgICAgY29uc3QgZGVmaWNpdCA9IGhlYWx0aHlGbG9vciAtIGJpb21hc3NSYXRpbztcbiAgICAgICAgY29uc3QgbG9zcyA9IGRlZmljaXQgKiAyNiAqIG5vZGUucHJlZGF0b3JTZW5zaXRpdml0eTtcbiAgICAgICAgbm9kZS5wcmVkYXRvcnMgPSBNYXRoLm1heCgwLCBub2RlLnByZWRhdG9ycyAtIGxvc3MpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY29uc3QgcmVjb3ZlcnkgPSBNYXRoLm1pbigzLjUsIChiaW9tYXNzUmF0aW8gLSBoZWFsdGh5Rmxvb3IgKyAwLjEyKSAqIDgpO1xuICAgICAgICBub2RlLnByZWRhdG9ycyA9IE1hdGgubWluKDk2LCBub2RlLnByZWRhdG9ycyArIHJlY292ZXJ5KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyAzLiBDb3JyaWRvciBkaXNwZXJzYWwgJiBJbmhlcml0YW5jZS1XYXZlIHNwYXduaW5nXG4gICAgY29uc3QgZGVsdGFNYXAgPSBuZXcgTWFwPFxuICAgICAgc3RyaW5nLFxuICAgICAgeyB3aWxkOiBudW1iZXI7IGNyaXNwcjogbnVtYmVyOyBkYWlzeTogbnVtYmVyOyByZXNpc3RhbnQ6IG51bWJlcjsgZGFpc3lMaW5rczogbnVtYmVyIH1cbiAgICA+KCk7XG4gICAgZm9yIChjb25zdCBuIG9mIHRoaXMubm9kZXMpIHtcbiAgICAgIGRlbHRhTWFwLnNldChuLmlkLCB7IHdpbGQ6IDAsIGNyaXNwcjogMCwgZGFpc3k6IDAsIHJlc2lzdGFudDogMCwgZGFpc3lMaW5rczogMCB9KTtcbiAgICB9XG5cbiAgICBsZXQgZW1pdHRlZFdhdmVUaGlzR2VuID0gZmFsc2U7XG4gICAgZm9yIChjb25zdCBjIG9mIHRoaXMuY29ycmlkb3JzKSB7XG4gICAgICBjb25zdCBhID0gdGhpcy5nZXROb2RlKGMuZnJvbSk7XG4gICAgICBjb25zdCBiID0gdGhpcy5nZXROb2RlKGMudG8pO1xuICAgICAgaWYgKCFhIHx8ICFiKSBjb250aW51ZTtcblxuICAgICAgY29uc3QgYmxvY2tlZCA9IGEucXVhcmFudGluZWQgfHwgYi5xdWFyYW50aW5lZDtcbiAgICAgIGNvbnN0IHJhdGUgPSBibG9ja2VkID8gYy5mbHV4ICogMC4xIDogYy5mbHV4O1xuXG4gICAgICBjb25zdCBwYWlyczogW0hhYml0YXROb2RlLCBIYWJpdGF0Tm9kZV1bXSA9IFtcbiAgICAgICAgW2EsIGJdLFxuICAgICAgICBbYiwgYV0sXG4gICAgICBdO1xuXG4gICAgICBmb3IgKGNvbnN0IFtzcmMsIGRzdF0gb2YgcGFpcnMpIHtcbiAgICAgICAgY29uc3QgZFNyYyA9IGRlbHRhTWFwLmdldChzcmMuaWQpITtcbiAgICAgICAgY29uc3QgZERzdCA9IGRlbHRhTWFwLmdldChkc3QuaWQpITtcblxuICAgICAgICBjb25zdCBtV2lsZCA9IHNyYy53aWxkICogcmF0ZTtcbiAgICAgICAgY29uc3QgbUNyaXNwciA9IHNyYy5jcmlzcHJEcml2ZSAqIHJhdGUgKiAxLjE1O1xuICAgICAgICBjb25zdCBtRGFpc3kgPSBzcmMuZGFpc3lEcml2ZSAqIHJhdGUgKiAxLjA1O1xuICAgICAgICBjb25zdCBtUmVzID0gc3JjLnJlc2lzdGFudCAqIHJhdGUgKiAxLjE7XG5cbiAgICAgICAgZFNyYy53aWxkIC09IG1XaWxkO1xuICAgICAgICBkRHN0LndpbGQgKz0gbVdpbGQ7XG4gICAgICAgIGRTcmMuY3Jpc3ByIC09IG1DcmlzcHI7XG4gICAgICAgIGREc3QuY3Jpc3ByICs9IG1DcmlzcHI7XG4gICAgICAgIGRTcmMuZGFpc3kgLT0gbURhaXN5O1xuICAgICAgICBkRHN0LmRhaXN5ICs9IG1EYWlzeTtcbiAgICAgICAgZFNyYy5yZXNpc3RhbnQgLT0gbVJlcztcbiAgICAgICAgZERzdC5yZXNpc3RhbnQgKz0gbVJlcztcblxuICAgICAgICBpZiAobURhaXN5ID4gMS44ICYmIHNyYy5kYWlzeUxpbmtzID4gMSkge1xuICAgICAgICAgIGREc3QuZGFpc3lMaW5rcyA9IE1hdGgubWF4KGREc3QuZGFpc3lMaW5rcywgc3JjLmRhaXN5TGlua3MgLSAxKTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIFNwYXduIGdsb3dpbmcgY29ycmlkb3IgaW5oZXJpdGFuY2Ugd2F2ZSBpZiBzaWduaWZpY2FudCBkcml2ZSBvciByZXNpc3RhbmNlIG1vdmVzXG4gICAgICAgIGlmICghYmxvY2tlZCAmJiB0aGlzLndhdmVzLmxlbmd0aCA8IDE4KSB7XG4gICAgICAgICAgaWYgKG1SZXMgPiAxLjkgJiYgc3JjLnJlc2lzdGFudCA+IGRzdC5yZXNpc3RhbnQgKiAwLjg1KSB7XG4gICAgICAgICAgICB0aGlzLnNwYXduV2F2ZShzcmMuaWQsIGRzdC5pZCwgJ3Jlc2lzdGFudCcsICdSRVMhJyk7XG4gICAgICAgICAgICBlbWl0dGVkV2F2ZVRoaXNHZW4gPSB0cnVlO1xuICAgICAgICAgIH0gZWxzZSBpZiAobUNyaXNwciA+IDIuNCAmJiBzcmMuY3Jpc3ByRHJpdmUgPiBkc3QuY3Jpc3ByRHJpdmUgKiAwLjkpIHtcbiAgICAgICAgICAgIHRoaXMuc3Bhd25XYXZlKHNyYy5pZCwgZHN0LmlkLCAnY3Jpc3ByJywgJzk5JScpO1xuICAgICAgICAgICAgZW1pdHRlZFdhdmVUaGlzR2VuID0gdHJ1ZTtcbiAgICAgICAgICB9IGVsc2UgaWYgKG1EYWlzeSA+IDIuNCAmJiBzcmMuZGFpc3lMaW5rcyA+IDAgJiYgc3JjLmRhaXN5RHJpdmUgPiBkc3QuZGFpc3lEcml2ZSAqIDAuOSkge1xuICAgICAgICAgICAgY29uc3QgcGN0ID0gTWF0aC5yb3VuZCg1NCArIChzcmMuZGFpc3lMaW5rcyAvIFNJTV9DT05TVEFOVFMuREFJU1lfTUFYX0xJTktTKSAqIDM0KTtcbiAgICAgICAgICAgIHRoaXMuc3Bhd25XYXZlKHNyYy5pZCwgZHN0LmlkLCAnZGFpc3knLCBgJHtwY3R9JVx1MDBCNyR7c3JjLmRhaXN5TGlua3N9R2ApO1xuICAgICAgICAgICAgZW1pdHRlZFdhdmVUaGlzR2VuID0gdHJ1ZTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICBmb3IgKGNvbnN0IG4gb2YgdGhpcy5ub2Rlcykge1xuICAgICAgY29uc3QgZCA9IGRlbHRhTWFwLmdldChuLmlkKSE7XG4gICAgICBuLndpbGQgPSBNYXRoLm1heCgwLCBuLndpbGQgKyBkLndpbGQpO1xuICAgICAgbi5jcmlzcHJEcml2ZSA9IE1hdGgubWF4KDAsIG4uY3Jpc3ByRHJpdmUgKyBkLmNyaXNwcik7XG4gICAgICBuLmRhaXN5RHJpdmUgPSBNYXRoLm1heCgwLCBuLmRhaXN5RHJpdmUgKyBkLmRhaXN5KTtcbiAgICAgIG4ucmVzaXN0YW50ID0gTWF0aC5tYXgoMCwgbi5yZXNpc3RhbnQgKyBkLnJlc2lzdGFudCk7XG4gICAgICBpZiAoZC5kYWlzeUxpbmtzID4gbi5kYWlzeUxpbmtzKSB7XG4gICAgICAgIG4uZGFpc3lMaW5rcyA9IGQuZGFpc3lMaW5rcztcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAoZW1pdHRlZFdhdmVUaGlzR2VuICYmIHRoaXMud2F2ZXMubGVuZ3RoID4gMCkge1xuICAgICAgdGhpcy5lbWl0KCd3YXZlJywgdGhpcy53YXZlc1t0aGlzLndhdmVzLmxlbmd0aCAtIDFdKTtcbiAgICB9XG5cbiAgICAvLyA0LiBFdmFsdWF0ZSBXaW4gLyBMb3NzICYgU3RhYmlsaXR5IEhvbGRcbiAgICBjb25zdCBtZXRyaWNzID0gdGhpcy5nZXRNZXRyaWNzKCk7XG4gICAgaWYgKFxuICAgICAgbWV0cmljcy5tYWxhcmlhUHJldmFsZW5jZSA8IFNJTV9DT05TVEFOVFMuV0lOX01BTEFSSUFfTUFYX1BDVCAmJlxuICAgICAgbWV0cmljcy5wcmVkYXRvclN0YWJpbGl0eSA+PSBTSU1fQ09OU1RBTlRTLldJTl9QUkVEQVRPUl9NSU5fUENUXG4gICAgKSB7XG4gICAgICB0aGlzLnN0YWJpbGl0eUhvbGRHZW5zICs9IDE7XG4gICAgICBpZiAodGhpcy5zdGFiaWxpdHlIb2xkR2VucyA9PT0gMSkge1xuICAgICAgICB0aGlzLnB1c2hBbGVydCgnVGFyZ2V0IHRocmVzaG9sZCByZWFjaGVkISBIb2xkIGVjb2xvZ2ljYWwgc3RhYmlsaXR5IGZvciA2IGdlbmVyYXRpb25zLicsICdnb29kJyk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc3RhYmlsaXR5SG9sZEdlbnMgPSAwO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnN0YWJpbGl0eUhvbGRHZW5zID49IFNJTV9DT05TVEFOVFMuV0lOX0hPTERfR0VOUykge1xuICAgICAgdGhpcy5vdXRjb21lID0gJ3ZpY3RvcnknO1xuICAgICAgdGhpcy5vdXRjb21lUmVhc29uID1cbiAgICAgICAgJ1JlZ2lvbmFsIG1hbGFyaWEgc3VwcHJlc3NlZCBiZWxvdyA1JSB3aGlsZSBwcmVzZXJ2aW5nIGJpcmQgYW5kIGJhdCBmb29kIHdlYnMgYWNyb3NzIDYgc3VzdGFpbmVkIGdlbmVyYXRpb25zLic7XG4gICAgICB0aGlzLmVtaXQoJ291dGNvbWUnLCB0aGlzLm91dGNvbWUsIHRoaXMuZ2V0TWV0cmljcygpKTtcbiAgICB9IGVsc2UgaWYgKG1ldHJpY3MucHJlZGF0b3JTdGFiaWxpdHkgPCBTSU1fQ09OU1RBTlRTLkxPU1NfUFJFREFUT1JfQ09MTEFQU0VfUENUKSB7XG4gICAgICB0aGlzLm91dGNvbWUgPSAnY29sbGFwc2UnO1xuICAgICAgdGhpcy5vdXRjb21lUmVhc29uID1cbiAgICAgICAgJ0Vjb2xvZ2ljYWwgY29sbGFwc2U6IEFnZ3Jlc3NpdmUgbW9zcXVpdG8gc3VwcHJlc3Npb24gc3RhcnZlZCByZWdpb25hbCBiaXJkIGFuZCBiYXQgcHJlZGF0b3IgcG9wdWxhdGlvbnMuJztcbiAgICAgIHRoaXMuZW1pdCgnb3V0Y29tZScsIHRoaXMub3V0Y29tZSwgdGhpcy5nZXRNZXRyaWNzKCkpO1xuICAgIH0gZWxzZSBpZiAobWV0cmljcy5yZXNpc3RhbnRTaGFyZSA+PSBTSU1fQ09OU1RBTlRTLkxPU1NfUkVTSVNUQU5UX1NIQVJFX1BDVCkge1xuICAgICAgdGhpcy5vdXRjb21lID0gJ3Jlc2lzdGFuY2UnO1xuICAgICAgdGhpcy5vdXRjb21lUmVhc29uID1cbiAgICAgICAgJ1J1bmF3YXkgcmVzaXN0YW5jZTogRHJpdmUtaW1tdW5lIG1hbGFyaWEgbW9zcXVpdG9lcyBvdmVydG9vayB0aGUgcmVnaW9uYWwgZWNvc3lzdGVtLic7XG4gICAgICB0aGlzLmVtaXQoJ291dGNvbWUnLCB0aGlzLm91dGNvbWUsIHRoaXMuZ2V0TWV0cmljcygpKTtcbiAgICB9XG5cbiAgICB0aGlzLmVtaXQoJ2dlbmVyYXRpb24nLCB0aGlzLmdlbmVyYXRpb24pO1xuICAgIHRoaXMuZW1pdCgnc3RhdGUnLCB0aGlzLmdldE1ldHJpY3MoKSk7XG4gIH1cblxuICBwcml2YXRlIHNwYXduV2F2ZShcbiAgICBmcm9tSWQ6IHN0cmluZyxcbiAgICB0b0lkOiBzdHJpbmcsXG4gICAga2luZDogSW5oZXJpdGFuY2VXYXZlWydraW5kJ10sXG4gICAgbGFiZWw6IHN0cmluZ1xuICApOiB2b2lkIHtcbiAgICBjb25zdCB3YXZlOiBJbmhlcml0YW5jZVdhdmUgPSB7XG4gICAgICBpZDogdGhpcy53YXZlSWRDb3VudGVyKyssXG4gICAgICBmcm9tSWQsXG4gICAgICB0b0lkLFxuICAgICAga2luZCxcbiAgICAgIGxhYmVsLFxuICAgICAgcHJvZ3Jlc3M6IDAsXG4gICAgICBzcGVlZDogMC42MixcbiAgICB9O1xuICAgIHRoaXMud2F2ZXMucHVzaCh3YXZlKTtcbiAgfVxuXG4gIHByaXZhdGUgcHVzaEFsZXJ0KHRleHQ6IHN0cmluZywgdG9uZTogU2ltQWxlcnRbJ3RvbmUnXSk6IHZvaWQge1xuICAgIHRoaXMuZW1pdCgnYWxlcnQnLCB7IGlkOiB0aGlzLmFsZXJ0SWRDb3VudGVyKyssIHRleHQsIHRvbmUgfSk7XG4gIH1cblxuICBwcml2YXRlIGNvbXB1dGVSYXdNYWxhcmlhUHJldmFsZW5jZSgpOiBudW1iZXIge1xuICAgIGxldCB0b3RhbENhcCA9IDA7XG4gICAgbGV0IHRvdGFsTWFsYXJpYSA9IDA7XG4gICAgZm9yIChjb25zdCBuIG9mIHRoaXMubm9kZXMpIHtcbiAgICAgIHRvdGFsQ2FwICs9IG4uY2FycnlpbmdDYXBhY2l0eTtcbiAgICAgIHRvdGFsTWFsYXJpYSArPSBuLndpbGQgKyBuLnJlc2lzdGFudDtcbiAgICB9XG4gICAgcmV0dXJuIHRvdGFsQ2FwID4gMCA/IE1hdGgubWluKDEwMCwgKHRvdGFsTWFsYXJpYSAvIHRvdGFsQ2FwKSAqIDEwMCkgOiAwO1xuICB9XG5cbiAgcHVibGljIGdldE1ldHJpY3MoKTogU2ltTWV0cmljcyB7XG4gICAgbGV0IHRvdGFsQ2FwID0gMDtcbiAgICBsZXQgdG90YWxNb3NxdWl0b2VzID0gMDtcbiAgICBsZXQgdG90YWxNYWxhcmlhID0gMDtcbiAgICBsZXQgdG90YWxEcml2ZSA9IDA7XG4gICAgbGV0IHRvdGFsUmVzaXN0YW50ID0gMDtcbiAgICBsZXQgdG90YWxQcmVkYXRvcnMgPSAwO1xuXG4gICAgZm9yIChjb25zdCBuIG9mIHRoaXMubm9kZXMpIHtcbiAgICAgIHRvdGFsQ2FwICs9IG4uY2FycnlpbmdDYXBhY2l0eTtcbiAgICAgIHRvdGFsTWFsYXJpYSArPSBuLndpbGQgKyBuLnJlc2lzdGFudDtcbiAgICAgIHRvdGFsRHJpdmUgKz0gbi5jcmlzcHJEcml2ZSArIG4uZGFpc3lEcml2ZTtcbiAgICAgIHRvdGFsUmVzaXN0YW50ICs9IG4ucmVzaXN0YW50O1xuICAgICAgdG90YWxNb3NxdWl0b2VzICs9IG4ud2lsZCArIG4uY3Jpc3ByRHJpdmUgKyBuLmRhaXN5RHJpdmUgKyBuLnJlc2lzdGFudDtcbiAgICAgIHRvdGFsUHJlZGF0b3JzICs9IG4ucHJlZGF0b3JzO1xuICAgIH1cblxuICAgIGNvbnN0IG1hbGFyaWFQcmV2YWxlbmNlID0gdG90YWxDYXAgPiAwID8gTWF0aC5taW4oMTAwLCAodG90YWxNYWxhcmlhIC8gdG90YWxDYXApICogMTAwKSA6IDA7XG4gICAgY29uc3QgcHJlZGF0b3JTdGFiaWxpdHkgPSB0aGlzLm5vZGVzLmxlbmd0aCA+IDAgPyB0b3RhbFByZWRhdG9ycyAvIHRoaXMubm9kZXMubGVuZ3RoIDogMDtcbiAgICBjb25zdCByZXNpc3RhbnRTaGFyZSA9IHRvdGFsTW9zcXVpdG9lcyA+IDAgPyAodG90YWxSZXNpc3RhbnQgLyB0b3RhbE1vc3F1aXRvZXMpICogMTAwIDogMDtcbiAgICBjb25zdCBkcml2ZUNvdmVyYWdlID0gdG90YWxNb3NxdWl0b2VzID4gMCA/ICh0b3RhbERyaXZlIC8gdG90YWxNb3NxdWl0b2VzKSAqIDEwMCA6IDA7XG5cbiAgICByZXR1cm4ge1xuICAgICAgZ2VuZXJhdGlvbjogdGhpcy5nZW5lcmF0aW9uLFxuICAgICAgbWFsYXJpYVByZXZhbGVuY2UsXG4gICAgICBpbml0aWFsTWFsYXJpYVByZXZhbGVuY2U6IHRoaXMuaW5pdGlhbE1hbGFyaWFQcmV2YWxlbmNlLFxuICAgICAgcHJlZGF0b3JTdGFiaWxpdHksXG4gICAgICByZXNpc3RhbnRTaGFyZSxcbiAgICAgIGRyaXZlQ292ZXJhZ2UsXG4gICAgICBjcmVkaXRzOiBNYXRoLmZsb29yKHRoaXMuY3JlZGl0cyksXG4gICAgICBzdGFiaWxpdHlIb2xkR2VuczogdGhpcy5zdGFiaWxpdHlIb2xkR2VucyxcbiAgICAgIHRhcmdldEhvbGRHZW5zOiBTSU1fQ09OU1RBTlRTLldJTl9IT0xEX0dFTlMsXG4gICAgICBvdXRjb21lOiB0aGlzLm91dGNvbWUsXG4gICAgICBvdXRjb21lUmVhc29uOiB0aGlzLm91dGNvbWVSZWFzb24sXG4gICAgfTtcbiAgfVxufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IEVjb1NpbUVuZ2luZSB9IGZyb20gJy4uL3NpbS9FY29TaW1FbmdpbmUnO1xuaW1wb3J0IHsgSGFiaXRhdE5vZGUgfSBmcm9tICcuLi90eXBlcyc7XG5cbmludGVyZmFjZSBOb2RlTGFiZWxPYmplY3RzIHtcbiAgdGl0bGU6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICB0ZWxlbWV0cnk6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xufVxuXG5pbnRlcmZhY2UgQW1iaWVudFBhcnRpY2xlIHtcbiAgY29ycmlkb3JJZHg6IG51bWJlcjtcbiAgdDogbnVtYmVyO1xuICBzcGVlZDogbnVtYmVyO1xuICBkaXI6IDEgfCAtMTtcbn1cblxuZXhwb3J0IGNsYXNzIE1hcFNjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHJpdmF0ZSBzaW0hOiBFY29TaW1FbmdpbmU7XG4gIHByaXZhdGUgb25Ob2RlU2VsZWN0ITogKG5vZGVJZDogc3RyaW5nKSA9PiB2b2lkO1xuICBwcml2YXRlIGlzUGxheWluZ0dldHRlciE6ICgpID0+IGJvb2xlYW47XG5cbiAgcHJpdmF0ZSBiZ0ltYWdlPzogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIG5ldEdyYXBoaWNzPzogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIG5vZGVHcmFwaGljcz86IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSB3YXZlR3JhcGhpY3M/OiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG5cbiAgcHJpdmF0ZSBub2RlTGFiZWxzID0gbmV3IE1hcDxzdHJpbmcsIE5vZGVMYWJlbE9iamVjdHM+KCk7XG4gIHByaXZhdGUgd2F2ZUxhYmVsUG9vbDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHRbXSA9IFtdO1xuICBwcml2YXRlIGFtYmllbnRQYXJ0aWNsZXM6IEFtYmllbnRQYXJ0aWNsZVtdID0gW107XG4gIHByaXZhdGUgbm9kZVNjcmVlblBvcyA9IG5ldyBNYXA8c3RyaW5nLCB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0+KCk7XG5cbiAgcHJpdmF0ZSBlbGFwc2VkID0gMDtcbiAgcHJpdmF0ZSBub2RlUmFkaXVzID0gMzI7XG4gIHByaXZhdGUgcmVzaXplSGFuZGxlcj86IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4gdm9pZDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcih7IGtleTogJ01hcFNjZW5lJyB9KTtcbiAgfVxuXG4gIHB1YmxpYyBiaW5kQ29udGV4dChcbiAgICBzaW06IEVjb1NpbUVuZ2luZSxcbiAgICBvbk5vZGVTZWxlY3Q6IChub2RlSWQ6IHN0cmluZykgPT4gdm9pZCxcbiAgICBpc1BsYXlpbmdHZXR0ZXI6ICgpID0+IGJvb2xlYW5cbiAgKTogdm9pZCB7XG4gICAgdGhpcy5zaW0gPSBzaW07XG4gICAgdGhpcy5vbk5vZGVTZWxlY3QgPSBvbk5vZGVTZWxlY3Q7XG4gICAgdGhpcy5pc1BsYXlpbmdHZXR0ZXIgPSBpc1BsYXlpbmdHZXR0ZXI7XG4gIH1cblxuICBwdWJsaWMgcHJlbG9hZCgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMudGV4dHVyZXMuZXhpc3RzKCdyZWdpb25fbWFwJykpIHtcbiAgICAgIHRoaXMubG9hZC5pbWFnZSgncmVnaW9uX21hcCcsICdhc3NldHMvYmFja2dyb3VuZHMvcmVnaW9uX21hcC5wbmcnKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgY3JlYXRlKCk6IHZvaWQge1xuICAgIHRoaXMuZWxhcHNlZCA9IDA7XG4gICAgdGhpcy5ub2RlTGFiZWxzLmNsZWFyKCk7XG4gICAgdGhpcy53YXZlTGFiZWxQb29sID0gW107XG4gICAgdGhpcy5hbWJpZW50UGFydGljbGVzID0gW107XG5cbiAgICAvLyBGdWxsLWJsZWVkIGRhcmstc2xhdGUgdG9wb2dyYXBoaWMgcmVnaW9uYWwgbWFwXG4gICAgdGhpcy5iZ0ltYWdlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ3JlZ2lvbl9tYXAnKS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDApO1xuICAgIHRoaXMuYmdJbWFnZS5zZXRUaW50KDB4YzhkZWVlKTtcbiAgICB0aGlzLmJnSW1hZ2Uuc2V0QWxwaGEoMC43Nik7XG5cbiAgICAvLyBMYXllcmVkIGdyYXBoaWNzIGZvciBjb3JyaWRvcnMsIGhhYml0YXQgbm9kZXMsIGFuZCBnbG93aW5nIGluaGVyaXRhbmNlIHdhdmVzXG4gICAgdGhpcy5uZXRHcmFwaGljcyA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMik7XG4gICAgdGhpcy5ub2RlR3JhcGhpY3MgPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDQpO1xuICAgIHRoaXMud2F2ZUdyYXBoaWNzID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg2KTtcblxuICAgIC8vIENyZWF0ZSBjcmlzcCBub2RlIGxhYmVsc1xuICAgIGZvciAoY29uc3Qgbm9kZSBvZiB0aGlzLnNpbS5ub2Rlcykge1xuICAgICAgY29uc3QgdGl0bGUgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dCgwLCAwLCBub2RlLm5hbWUsIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWYnLFxuICAgICAgICAgIGZvbnRTaXplOiAnMTRweCcsXG4gICAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgICAgY29sb3I6ICcjZTZmMmZmJyxcbiAgICAgICAgICBzdHJva2U6ICcjMDUwYzE0JyxcbiAgICAgICAgICBzdHJva2VUaGlja25lc3M6IDQsXG4gICAgICAgIH0pXG4gICAgICAgIC5zZXRPcmlnaW4oMC41LCAwKVxuICAgICAgICAuc2V0RGVwdGgoOCk7XG5cbiAgICAgIGNvbnN0IHRlbGVtZXRyeSA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KDAsIDAsICcnLCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgICBmb250U2l6ZTogJzExcHgnLFxuICAgICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICAgIGNvbG9yOiAnIzk0YjhkNCcsXG4gICAgICAgICAgYmFja2dyb3VuZENvbG9yOiAncmdiYSg2LCAxNCwgMjQsIDAuNzgpJyxcbiAgICAgICAgICBwYWRkaW5nOiB7IGxlZnQ6IDUsIHJpZ2h0OiA1LCB0b3A6IDIsIGJvdHRvbTogMiB9LFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSwgMClcbiAgICAgICAgLnNldERlcHRoKDgpO1xuXG4gICAgICB0aGlzLm5vZGVMYWJlbHMuc2V0KG5vZGUuaWQsIHsgdGl0bGUsIHRlbGVtZXRyeSB9KTtcbiAgICB9XG5cbiAgICAvLyBQb29sIG9mIGdsb3dpbmcgaW5oZXJpdGFuY2Utd2F2ZSBjb3VudGVyIHRleHRzXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAxODsgaSsrKSB7XG4gICAgICBjb25zdCB0eHQgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dCgwLCAwLCAnJywge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8sIG1vbm9zcGFjZScsXG4gICAgICAgICAgZm9udFNpemU6ICcxMXB4JyxcbiAgICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgICBjb2xvcjogJyNlY2ZlZmYnLFxuICAgICAgICAgIGJhY2tncm91bmRDb2xvcjogJ3JnYmEoOCwgMjgsIDQyLCAwLjg4KScsXG4gICAgICAgICAgcGFkZGluZzogeyBsZWZ0OiA0LCByaWdodDogNCwgdG9wOiAxLCBib3R0b206IDEgfSxcbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgICAgLnNldERlcHRoKDEwKVxuICAgICAgICAuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgICB0aGlzLndhdmVMYWJlbFBvb2wucHVzaCh0eHQpO1xuICAgIH1cblxuICAgIC8vIFN1YnRsZSBwdWxzaW5nIGFtYmllbnQgY29ycmlkb3IgcGFydGljbGVzXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLnNpbS5jb3JyaWRvcnMubGVuZ3RoOyBpKyspIHtcbiAgICAgIHRoaXMuYW1iaWVudFBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgY29ycmlkb3JJZHg6IGksXG4gICAgICAgIHQ6IChpICogMC4yNykgJSAxLFxuICAgICAgICBzcGVlZDogMC4xNCArIChpICUgMykgKiAwLjA0LFxuICAgICAgICBkaXI6IGkgJSAyID09PSAwID8gMSA6IC0xLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgLy8gUG9pbnRlciAvIFRvdWNoIG5vZGUgc2VsZWN0aW9uIHdpdGggZ2VuZXJvdXMgdGFwIHJhZGl1c1xuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJkb3duJywgKHBvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICBpZiAoIXRoaXMuaXNQbGF5aW5nR2V0dGVyKCkpIHJldHVybjtcbiAgICAgIGNvbnN0IHRhcFJhZGl1cyA9IE1hdGgubWF4KDQ2LCB0aGlzLm5vZGVSYWRpdXMgKyAxNik7XG4gICAgICBsZXQgY2xvc2VzdElkOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgICAgIGxldCBiZXN0RGlzdCA9IHRhcFJhZGl1cztcbiAgICAgIGZvciAoY29uc3Qgbm9kZSBvZiB0aGlzLnNpbS5ub2Rlcykge1xuICAgICAgICBjb25zdCBwb3MgPSB0aGlzLm5vZGVTY3JlZW5Qb3MuZ2V0KG5vZGUuaWQpO1xuICAgICAgICBpZiAoIXBvcykgY29udGludWU7XG4gICAgICAgIGNvbnN0IGQgPSBQaGFzZXIuTWF0aC5EaXN0YW5jZS5CZXR3ZWVuKHBvaW50ZXIueCwgcG9pbnRlci55LCBwb3MueCwgcG9zLnkpO1xuICAgICAgICBpZiAoZCA8IGJlc3REaXN0KSB7XG4gICAgICAgICAgYmVzdERpc3QgPSBkO1xuICAgICAgICAgIGNsb3Nlc3RJZCA9IG5vZGUuaWQ7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIGlmIChjbG9zZXN0SWQpIHtcbiAgICAgICAgdGhpcy5vbk5vZGVTZWxlY3QoY2xvc2VzdElkKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMucmVzaXplSGFuZGxlciA9ICgpID0+IHRoaXMubGF5b3V0Vmlld3BvcnQoKTtcbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCB0aGlzLnJlc2l6ZUhhbmRsZXIpO1xuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMucmVzaXplSGFuZGxlcikge1xuICAgICAgICB0aGlzLnNjYWxlLm9mZigncmVzaXplJywgdGhpcy5yZXNpemVIYW5kbGVyKTtcbiAgICAgICAgdGhpcy5yZXNpemVIYW5kbGVyID0gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5sYXlvdXRWaWV3cG9ydCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBsYXlvdXRWaWV3cG9ydCgpOiB2b2lkIHtcbiAgICBjb25zdCB3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG4gICAgaWYgKHcgPD0gMCB8fCBoIDw9IDApIHJldHVybjtcblxuICAgIC8vIENvdmVyIGJhY2tncm91bmQgcHJvcG9ydGlvbmFsbHlcbiAgICBpZiAodGhpcy5iZ0ltYWdlKSB7XG4gICAgICB0aGlzLmJnSW1hZ2Uuc2V0UG9zaXRpb24odyAqIDAuNSwgaCAqIDAuNSk7XG4gICAgICBjb25zdCBzY2FsZVggPSB3IC8gdGhpcy5iZ0ltYWdlLndpZHRoO1xuICAgICAgY29uc3Qgc2NhbGVZID0gaCAvIHRoaXMuYmdJbWFnZS5oZWlnaHQ7XG4gICAgICB0aGlzLmJnSW1hZ2Uuc2V0U2NhbGUoTWF0aC5tYXgoc2NhbGVYLCBzY2FsZVkpKTtcbiAgICB9XG5cbiAgICAvLyBTYWZlIGlubmVyIHBsYXlmaWVsZCBhcmVhIGJldHdlZW4gVG9wIFRlbGVtZXRyeSBCYXIgYW5kIEJvdHRvbSBBY3Rpb24gRG9ja1xuICAgIGNvbnN0IGlzQ29tcGFjdCA9IHcgPCA5MjAgfHwgaCA8IDUwMDtcbiAgICBjb25zdCB0b3BTYWZlID0gaXNDb21wYWN0ID8gNTQgOiA3ODtcbiAgICBjb25zdCBib3R0b21TYWZlID0gaXNDb21wYWN0ID8gOTYgOiAxMzg7XG4gICAgY29uc3Qgc2lkZVNhZmUgPSBpc0NvbXBhY3QgPyA0MiA6IDc2O1xuXG4gICAgY29uc3QgbWFwVyA9IE1hdGgubWF4KDIwMCwgdyAtIHNpZGVTYWZlICogMik7XG4gICAgY29uc3QgbWFwSCA9IE1hdGgubWF4KDE0MCwgaCAtIHRvcFNhZmUgLSBib3R0b21TYWZlKTtcblxuICAgIHRoaXMubm9kZVJhZGl1cyA9IE1hdGgucm91bmQoUGhhc2VyLk1hdGguQ2xhbXAoTWF0aC5taW4obWFwVyAvIDI0LCBtYXBIIC8gMTIpLCAxNywgMzQpKTtcblxuICAgIGNvbnN0IHRpdGxlU2l6ZSA9IGlzQ29tcGFjdCA/ICcxMnB4JyA6ICcxNHB4JztcbiAgICBjb25zdCB0ZWxlU2l6ZSA9IGlzQ29tcGFjdCA/ICcxMHB4JyA6ICcxMXB4JztcblxuICAgIGZvciAoY29uc3Qgbm9kZSBvZiB0aGlzLnNpbS5ub2Rlcykge1xuICAgICAgY29uc3QgcHggPSBzaWRlU2FmZSArIG5vZGUubnggKiBtYXBXO1xuICAgICAgY29uc3QgcHkgPSB0b3BTYWZlICsgbm9kZS5ueSAqIG1hcEg7XG4gICAgICB0aGlzLm5vZGVTY3JlZW5Qb3Muc2V0KG5vZGUuaWQsIHsgeDogcHgsIHk6IHB5IH0pO1xuXG4gICAgICBjb25zdCBsYmwgPSB0aGlzLm5vZGVMYWJlbHMuZ2V0KG5vZGUuaWQpO1xuICAgICAgaWYgKGxibCkge1xuICAgICAgICBsYmwudGl0bGUuc2V0Rm9udFNpemUodGl0bGVTaXplKTtcbiAgICAgICAgbGJsLnRpdGxlLnNldFBvc2l0aW9uKHB4LCBweSArIHRoaXMubm9kZVJhZGl1cyArIDcpO1xuICAgICAgICBsYmwudGVsZW1ldHJ5LnNldEZvbnRTaXplKHRlbGVTaXplKTtcbiAgICAgICAgbGJsLnRlbGVtZXRyeS5zZXRQb3NpdGlvbihweCwgcHkgKyB0aGlzLm5vZGVSYWRpdXMgKyAoaXNDb21wYWN0ID8gMjIgOiAyNSkpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGUoX3RpbWU6IG51bWJlciwgZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oZGVsdGEgLyAxMDAwLCAwLjEpO1xuICAgIHRoaXMuZWxhcHNlZCArPSBkdDtcblxuICAgIC8vIEFkdmFuY2Ugc2ltdWxhdGlvbiB3aGVuIGFjdGl2ZWx5IHBsYXlpbmdcbiAgICB0aGlzLnNpbS51cGRhdGUoZHQsIHRoaXMuaXNQbGF5aW5nR2V0dGVyKCkpO1xuXG4gICAgLy8gQWR2YW5jZSBzdWJ0bGUgYW1iaWVudCBmbG93IHBhcnRpY2xlc1xuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLmFtYmllbnRQYXJ0aWNsZXMpIHtcbiAgICAgIHAudCArPSBwLnNwZWVkICogZHQgKiBwLmRpcjtcbiAgICAgIGlmIChwLnQgPiAxKSBwLnQgLT0gMTtcbiAgICAgIGlmIChwLnQgPCAwKSBwLnQgKz0gMTtcbiAgICB9XG5cbiAgICB0aGlzLnJlbmRlck5ldHdvcmsoKTtcbiAgICB0aGlzLnJlbmRlck5vZGVzKCk7XG4gICAgdGhpcy5yZW5kZXJXYXZlcygpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJOZXR3b3JrKCk6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLm5ldEdyYXBoaWNzO1xuICAgIGlmICghZykgcmV0dXJuO1xuICAgIGcuY2xlYXIoKTtcblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy5zaW0uY29ycmlkb3JzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBjID0gdGhpcy5zaW0uY29ycmlkb3JzW2ldO1xuICAgICAgY29uc3QgYSA9IHRoaXMuc2ltLmdldE5vZGUoYy5mcm9tKTtcbiAgICAgIGNvbnN0IGIgPSB0aGlzLnNpbS5nZXROb2RlKGMudG8pO1xuICAgICAgY29uc3QgcGEgPSB0aGlzLm5vZGVTY3JlZW5Qb3MuZ2V0KGMuZnJvbSk7XG4gICAgICBjb25zdCBwYiA9IHRoaXMubm9kZVNjcmVlblBvcy5nZXQoYy50byk7XG4gICAgICBpZiAoIWEgfHwgIWIgfHwgIXBhIHx8ICFwYikgY29udGludWU7XG5cbiAgICAgIGNvbnN0IGJsb2NrZWQgPSBhLnF1YXJhbnRpbmVkIHx8IGIucXVhcmFudGluZWQ7XG4gICAgICBjb25zdCBoYXNEcml2ZSA9XG4gICAgICAgIGEuY3Jpc3ByRHJpdmUgKyBhLmRhaXN5RHJpdmUgPiAxMiB8fCBiLmNyaXNwckRyaXZlICsgYi5kYWlzeURyaXZlID4gMTI7XG4gICAgICBjb25zdCBoYXNSZXMgPSBhLnJlc2lzdGFudCA+IDUgfHwgYi5yZXNpc3RhbnQgPiA1O1xuXG4gICAgICAvLyBPdXRlciBzb2Z0IGdsb3cgbGluZVxuICAgICAgY29uc3QgYmFzZUNvbG9yID0gYmxvY2tlZFxuICAgICAgICA/IDB4ZjU5ZTBiXG4gICAgICAgIDogaGFzUmVzXG4gICAgICAgICAgPyAweGY0NzJiNlxuICAgICAgICAgIDogaGFzRHJpdmVcbiAgICAgICAgICAgID8gMHgyMmQzZWVcbiAgICAgICAgICAgIDogMHgzOGJkZjg7XG4gICAgICBjb25zdCBiYXNlQWxwaGEgPSBibG9ja2VkID8gMC4yMiA6IGhhc0RyaXZlIHx8IGhhc1JlcyA/IDAuMjggOiAwLjE2O1xuXG4gICAgICBnLmxpbmVTdHlsZShibG9ja2VkID8gMiA6IDUsIGJhc2VDb2xvciwgYmFzZUFscGhhICogMC42NSk7XG4gICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgZy5tb3ZlVG8ocGEueCwgcGEueSk7XG4gICAgICBnLmxpbmVUbyhwYi54LCBwYi55KTtcbiAgICAgIGcuc3Ryb2tlUGF0aCgpO1xuXG4gICAgICAvLyBDcmlzcCBpbm5lciBuZXR3b3JrIGNvcnJpZG9yIGxpbmVcbiAgICAgIGcubGluZVN0eWxlKGJsb2NrZWQgPyAxLjUgOiAyLCBiYXNlQ29sb3IsIGJsb2NrZWQgPyAwLjQ1IDogMC41NSk7XG4gICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgZy5tb3ZlVG8ocGEueCwgcGEueSk7XG4gICAgICBnLmxpbmVUbyhwYi54LCBwYi55KTtcbiAgICAgIGcuc3Ryb2tlUGF0aCgpO1xuXG4gICAgICAvLyBJZiBibG9ja2VkIGJ5IHF1YXJhbnRpbmUsIGRyYXcgc3VidGxlIGFtYmVyIGNvbnRhaW5tZW50IHNsYXNoIGF0IG1pZHBvaW50XG4gICAgICBpZiAoYmxvY2tlZCkge1xuICAgICAgICBjb25zdCBteCA9IChwYS54ICsgcGIueCkgKiAwLjU7XG4gICAgICAgIGNvbnN0IG15ID0gKHBhLnkgKyBwYi55KSAqIDAuNTtcbiAgICAgICAgZy5maWxsU3R5bGUoMHhmNTllMGIsIDAuODUpO1xuICAgICAgICBnLmZpbGxDaXJjbGUobXgsIG15LCA0KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBBbWJpZW50IHB1bHNpbmcgY29ycmlkb3IgcGFydGljbGVzXG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMuYW1iaWVudFBhcnRpY2xlcykge1xuICAgICAgY29uc3QgYyA9IHRoaXMuc2ltLmNvcnJpZG9yc1twLmNvcnJpZG9ySWR4XTtcbiAgICAgIGlmICghYykgY29udGludWU7XG4gICAgICBjb25zdCBhID0gdGhpcy5zaW0uZ2V0Tm9kZShjLmZyb20pO1xuICAgICAgY29uc3QgYiA9IHRoaXMuc2ltLmdldE5vZGUoYy50byk7XG4gICAgICBpZiAoIWEgfHwgIWIgfHwgYS5xdWFyYW50aW5lZCB8fCBiLnF1YXJhbnRpbmVkKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IHBhID0gdGhpcy5ub2RlU2NyZWVuUG9zLmdldChjLmZyb20pO1xuICAgICAgY29uc3QgcGIgPSB0aGlzLm5vZGVTY3JlZW5Qb3MuZ2V0KGMudG8pO1xuICAgICAgaWYgKCFwYSB8fCAhcGIpIGNvbnRpbnVlO1xuXG4gICAgICBjb25zdCB4ID0gUGhhc2VyLk1hdGguTGluZWFyKHBhLngsIHBiLngsIHAudCk7XG4gICAgICBjb25zdCB5ID0gUGhhc2VyLk1hdGguTGluZWFyKHBhLnksIHBiLnksIHAudCk7XG4gICAgICBjb25zdCBwdWxzZSA9IDAuNDUgKyAwLjM1ICogTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMy41ICsgcC5jb3JyaWRvcklkeCk7XG4gICAgICBnLmZpbGxTdHlsZSgweDdkZDNmYywgcHVsc2UpO1xuICAgICAgZy5maWxsQ2lyY2xlKHgsIHksIDIuMyk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJOb2RlcygpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5ub2RlR3JhcGhpY3M7XG4gICAgaWYgKCFnKSByZXR1cm47XG4gICAgZy5jbGVhcigpO1xuXG4gICAgY29uc3QgciA9IHRoaXMubm9kZVJhZGl1cztcblxuICAgIGZvciAoY29uc3Qgbm9kZSBvZiB0aGlzLnNpbS5ub2Rlcykge1xuICAgICAgY29uc3QgcG9zID0gdGhpcy5ub2RlU2NyZWVuUG9zLmdldChub2RlLmlkKTtcbiAgICAgIGlmICghcG9zKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IHsgeCwgeSB9ID0gcG9zO1xuICAgICAgY29uc3QgaXNTZWxlY3RlZCA9IG5vZGUuaWQgPT09IHRoaXMuc2ltLnNlbGVjdGVkTm9kZUlkO1xuXG4gICAgICAvLyAxLiBEZXBsb3kgc2hvY2t3YXZlIHJpcHBsZVxuICAgICAgaWYgKG5vZGUubGFzdERlcGxveVB1bHNlID4gMCkge1xuICAgICAgICBjb25zdCBwcm9nID0gMSAtIG5vZGUubGFzdERlcGxveVB1bHNlO1xuICAgICAgICBjb25zdCByaXBwbGVSID0gciArIHByb2cgKiA0ODtcbiAgICAgICAgY29uc3QgcmlwcGxlQ29sb3IgPSBub2RlLmxhc3REZXBsb3lUeXBlID09PSAnY3Jpc3ByJyA/IDB4MjJkM2VlIDogMHgzNGQzOTk7XG4gICAgICAgIGcubGluZVN0eWxlKDMsIHJpcHBsZUNvbG9yLCBub2RlLmxhc3REZXBsb3lQdWxzZSAqIDAuODUpO1xuICAgICAgICBnLnN0cm9rZUNpcmNsZSh4LCB5LCByaXBwbGVSKTtcbiAgICAgIH1cblxuICAgICAgLy8gMi4gUXVhcmFudGluZSBhbmltYXRlZCB3YXJuaW5nIHB1bHNlIGhleGFnb25cbiAgICAgIGlmIChub2RlLnF1YXJhbnRpbmVkKSB7XG4gICAgICAgIGNvbnN0IHB1bHNlID0gMC41NSArIDAuNDUgKiBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiA1LjIpO1xuICAgICAgICBjb25zdCBoZXhSID0gciArIDExICsgcHVsc2UgKiA0O1xuICAgICAgICBnLmxpbmVTdHlsZSgyLjUsIDB4ZjU5ZTBiLCAwLjU1ICsgcHVsc2UgKiAwLjQpO1xuICAgICAgICB0aGlzLnN0cm9rZUhleGFnb24oZywgeCwgeSwgaGV4UiwgdGhpcy5lbGFwc2VkICogMC4yNSk7XG4gICAgICAgIGcuZmlsbFN0eWxlKDB4ZjU5ZTBiLCAwLjA5KTtcbiAgICAgICAgZy5maWxsQ2lyY2xlKHgsIHksIHIgKyA5KTtcbiAgICAgIH1cblxuICAgICAgLy8gMy4gUmVzaXN0YW50IG91dGJyZWFrIGFuaW1hdGVkIHdhcm5pbmcgcHVsc2VcbiAgICAgIGlmIChub2RlLnJlc2lzdGFudCA+IDQpIHtcbiAgICAgICAgY29uc3QgcHVsc2UgPSAodGhpcy5lbGFwc2VkICogMS40KSAlIDE7XG4gICAgICAgIGcubGluZVN0eWxlKDIuNSwgMHhmNDcyYjYsICgxIC0gcHVsc2UpICogMC45KTtcbiAgICAgICAgZy5zdHJva2VDaXJjbGUoeCwgeSwgciArIDYgKyBwdWxzZSAqIDIwKTtcbiAgICAgIH1cblxuICAgICAgLy8gNC4gU2VsZWN0aW9uIGhhbG9cbiAgICAgIGlmIChpc1NlbGVjdGVkKSB7XG4gICAgICAgIGNvbnN0IHNlbFB1bHNlID0gMC42NSArIDAuMzUgKiBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiA0LjApO1xuICAgICAgICBnLmxpbmVTdHlsZSgyLjUsIDB4MzhiZGY4LCBzZWxQdWxzZSk7XG4gICAgICAgIGcuc3Ryb2tlQ2lyY2xlKHgsIHksIHIgKyA3KTtcbiAgICAgIH1cblxuICAgICAgLy8gNS4gRGFyayBzbGF0ZSBjb3JlIGRpc2NcbiAgICAgIGcuZmlsbFN0eWxlKDB4MDkxMzFmLCAwLjk0KTtcbiAgICAgIGcuZmlsbENpcmNsZSh4LCB5LCByKTtcbiAgICAgIGcubGluZVN0eWxlKDEuNSwgMHgxZTNhNTIsIDAuOSk7XG4gICAgICBnLnN0cm9rZUNpcmNsZSh4LCB5LCByKTtcblxuICAgICAgLy8gNi4gTXVsdGktc2VnbWVudCBvdXRlciBtb3NxdWl0byBjb21wb3NpdGlvbiByaW5nXG4gICAgICBjb25zdCB0b3RhbE1vc3EgPSBub2RlLndpbGQgKyBub2RlLmNyaXNwckRyaXZlICsgbm9kZS5kYWlzeURyaXZlICsgbm9kZS5yZXNpc3RhbnQ7XG4gICAgICBjb25zdCByaW5nUiA9IHIgLSAzO1xuICAgICAgaWYgKHRvdGFsTW9zcSA+IDAuNSkge1xuICAgICAgICBsZXQgYW5nbGUgPSAtTWF0aC5QSSAqIDAuNTtcbiAgICAgICAgY29uc3Qgc2VnbWVudHM6IHsgdmFsOiBudW1iZXI7IGNvbG9yOiBudW1iZXIgfVtdID0gW1xuICAgICAgICAgIHsgdmFsOiBub2RlLndpbGQsIGNvbG9yOiAweGZmNWQ3MyB9LFxuICAgICAgICAgIHsgdmFsOiBub2RlLmNyaXNwckRyaXZlLCBjb2xvcjogMHgyMmQzZWUgfSxcbiAgICAgICAgICB7IHZhbDogbm9kZS5kYWlzeURyaXZlLCBjb2xvcjogMHgzNGQzOTkgfSxcbiAgICAgICAgICB7IHZhbDogbm9kZS5yZXNpc3RhbnQsIGNvbG9yOiAweGY0NzJiNiB9LFxuICAgICAgICBdO1xuICAgICAgICBmb3IgKGNvbnN0IHNlZyBvZiBzZWdtZW50cykge1xuICAgICAgICAgIGlmIChzZWcudmFsIDw9IDAuMSkgY29udGludWU7XG4gICAgICAgICAgY29uc3Qgc3dlZXAgPSAoc2VnLnZhbCAvIHRvdGFsTW9zcSkgKiBNYXRoLlBJICogMjtcbiAgICAgICAgICBnLmxpbmVTdHlsZSg1LCBzZWcuY29sb3IsIDAuOTUpO1xuICAgICAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICAgICAgZy5hcmMoeCwgeSwgcmluZ1IsIGFuZ2xlLCBhbmdsZSArIHN3ZWVwLCBmYWxzZSk7XG4gICAgICAgICAgZy5zdHJva2VQYXRoKCk7XG4gICAgICAgICAgYW5nbGUgKz0gc3dlZXA7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGcubGluZVN0eWxlKDQsIDB4MzM0MTU1LCAwLjUpO1xuICAgICAgICBnLnN0cm9rZUNpcmNsZSh4LCB5LCByaW5nUik7XG4gICAgICB9XG5cbiAgICAgIC8vIDcuIElubmVyIHByZWRhdG9yIGJpcmQgJiBiYXQgc3RhYmlsaXR5IGFyY1xuICAgICAgY29uc3QgcHJlZEZyYWMgPSBQaGFzZXIuTWF0aC5DbGFtcChub2RlLnByZWRhdG9ycyAvIDEwMCwgMCwgMSk7XG4gICAgICBjb25zdCBwcmVkQ29sb3IgPSBub2RlLnByZWRhdG9ycyA8IDQwID8gMHhlZjQ0NDQgOiBub2RlLnByZWRhdG9ycyA8IDYwID8gMHhmNTllMGIgOiAweGZiYmYyNDtcbiAgICAgIGNvbnN0IGlubmVyUiA9IE1hdGgubWF4KDgsIHIgLSAxMSk7XG4gICAgICBnLmxpbmVTdHlsZSgzLjUsIDB4MWUyOTNiLCAwLjcpO1xuICAgICAgZy5zdHJva2VDaXJjbGUoeCwgeSwgaW5uZXJSKTtcbiAgICAgIGlmIChwcmVkRnJhYyA+IDAuMDIpIHtcbiAgICAgICAgZy5saW5lU3R5bGUoMy41LCBwcmVkQ29sb3IsIDAuOTUpO1xuICAgICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgICBnLmFyYyh4LCB5LCBpbm5lclIsIC1NYXRoLlBJICogMC41LCAtTWF0aC5QSSAqIDAuNSArIHByZWRGcmFjICogTWF0aC5QSSAqIDIsIGZhbHNlKTtcbiAgICAgICAgZy5zdHJva2VQYXRoKCk7XG4gICAgICB9XG5cbiAgICAgIC8vIDguIENlbnRlciBzdGF0dXMgZG90IChwdWxzZXMgc29mdGx5IHdoZW4gZGFpc3ktY2hhaW4gYWN0aXZlKVxuICAgICAgY29uc3QgY2VudGVyQ29sb3IgPVxuICAgICAgICBub2RlLnJlc2lzdGFudCA+IDRcbiAgICAgICAgICA/IDB4ZjQ3MmI2XG4gICAgICAgICAgOiBub2RlLmRhaXN5TGlua3MgPiAwXG4gICAgICAgICAgICA/IDB4MzRkMzk5XG4gICAgICAgICAgICA6IG5vZGUuY3Jpc3ByRHJpdmUgPiBub2RlLndpbGRcbiAgICAgICAgICAgICAgPyAweDIyZDNlZVxuICAgICAgICAgICAgICA6IDB4ZmY1ZDczO1xuICAgICAgZy5maWxsU3R5bGUoY2VudGVyQ29sb3IsIDAuODUpO1xuICAgICAgZy5maWxsQ2lyY2xlKHgsIHksIDQuMik7XG5cbiAgICAgIC8vIFVwZGF0ZSBsaXZlIGNvbXBhY3QgdGVsZW1ldHJ5IHRleHQgdW5kZXIgbm9kZVxuICAgICAgdGhpcy51cGRhdGVOb2RlVGVsZW1ldHJ5KG5vZGUpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlTm9kZVRlbGVtZXRyeShub2RlOiBIYWJpdGF0Tm9kZSk6IHZvaWQge1xuICAgIGNvbnN0IGxibCA9IHRoaXMubm9kZUxhYmVscy5nZXQobm9kZS5pZCk7XG4gICAgaWYgKCFsYmwpIHJldHVybjtcblxuICAgIGNvbnN0IG1hbFBjdCA9IE1hdGgucm91bmQoKChub2RlLndpbGQgKyBub2RlLnJlc2lzdGFudCkgLyBub2RlLmNhcnJ5aW5nQ2FwYWNpdHkpICogMTAwKTtcbiAgICBjb25zdCBwcmVkUGN0ID0gTWF0aC5yb3VuZChub2RlLnByZWRhdG9ycyk7XG4gICAgY29uc3QgZGFpc3lUYWcgPSBub2RlLmRhaXN5TGlua3MgPiAwID8gYCBcdTAwQjcgRCR7bm9kZS5kYWlzeUxpbmtzfWAgOiAnJztcbiAgICBsYmwudGVsZW1ldHJ5LnNldFRleHQoYE06JHttYWxQY3R9JSBQOiR7cHJlZFBjdH0lJHtkYWlzeVRhZ31gKTtcblxuICAgIGlmIChub2RlLnJlc2lzdGFudCA+IDQpIHtcbiAgICAgIGxibC50ZWxlbWV0cnkuc2V0Q29sb3IoJyNmOWE4ZDQnKTtcbiAgICB9IGVsc2UgaWYgKG1hbFBjdCA8IDYgJiYgcHJlZFBjdCA+PSA1NSkge1xuICAgICAgbGJsLnRlbGVtZXRyeS5zZXRDb2xvcignIzZlZTdiNycpO1xuICAgIH0gZWxzZSBpZiAocHJlZFBjdCA8IDQ1KSB7XG4gICAgICBsYmwudGVsZW1ldHJ5LnNldENvbG9yKCcjZmNhNWE1Jyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGxibC50ZWxlbWV0cnkuc2V0Q29sb3IoJyNiYWU2ZmQnKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlcldhdmVzKCk6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLndhdmVHcmFwaGljcztcbiAgICBpZiAoIWcpIHJldHVybjtcbiAgICBnLmNsZWFyKCk7XG5cbiAgICAvLyBIaWRlIHBvb2xlZCB3YXZlIGxhYmVscyBmaXJzdFxuICAgIGZvciAoY29uc3QgbGJsIG9mIHRoaXMud2F2ZUxhYmVsUG9vbCkge1xuICAgICAgbGJsLnNldFZpc2libGUoZmFsc2UpO1xuICAgIH1cblxuICAgIGNvbnN0IHdhdmVzID0gdGhpcy5zaW0ud2F2ZXM7XG4gICAgY29uc3QgcGFkID0gdGhpcy5ub2RlUmFkaXVzICsgMTQ7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB3YXZlcy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3QgdyA9IHdhdmVzW2ldO1xuICAgICAgY29uc3QgcGEgPSB0aGlzLm5vZGVTY3JlZW5Qb3MuZ2V0KHcuZnJvbUlkKTtcbiAgICAgIGNvbnN0IHBiID0gdGhpcy5ub2RlU2NyZWVuUG9zLmdldCh3LnRvSWQpO1xuICAgICAgaWYgKCFwYSB8fCAhcGIpIGNvbnRpbnVlO1xuXG4gICAgICBjb25zdCBkeCA9IHBiLnggLSBwYS54O1xuICAgICAgY29uc3QgZHkgPSBwYi55IC0gcGEueTtcbiAgICAgIGNvbnN0IGxlbiA9IE1hdGgubWF4KDEsIE1hdGguaHlwb3QoZHgsIGR5KSk7XG4gICAgICBjb25zdCB1eCA9IGR4IC8gbGVuO1xuICAgICAgY29uc3QgdXkgPSBkeSAvIGxlbjtcbiAgICAgIGNvbnN0IGluc2V0ID0gTWF0aC5taW4ocGFkLCBsZW4gKiAwLjI1KTtcblxuICAgICAgY29uc3Qgc3ggPSBwYS54ICsgdXggKiBpbnNldDtcbiAgICAgIGNvbnN0IHN5ID0gcGEueSArIHV5ICogaW5zZXQ7XG4gICAgICBjb25zdCBleCA9IHBiLnggLSB1eCAqIGluc2V0O1xuICAgICAgY29uc3QgZXkgPSBwYi55IC0gdXkgKiBpbnNldDtcblxuICAgICAgY29uc3QgeCA9IFBoYXNlci5NYXRoLkxpbmVhcihzeCwgZXgsIHcucHJvZ3Jlc3MpO1xuICAgICAgY29uc3QgeSA9IFBoYXNlci5NYXRoLkxpbmVhcihzeSwgZXksIHcucHJvZ3Jlc3MpO1xuXG4gICAgICBjb25zdCBjb2xvciA9XG4gICAgICAgIHcua2luZCA9PT0gJ2NyaXNwcicgPyAweDIyZDNlZSA6IHcua2luZCA9PT0gJ2RhaXN5JyA/IDB4MzRkMzk5IDogMHhmNDcyYjY7XG5cbiAgICAgIC8vIEdsb3dpbmcgaGFsbyArIGNvcmUgcHVsc2VcbiAgICAgIGcuZmlsbFN0eWxlKGNvbG9yLCAwLjI4KTtcbiAgICAgIGcuZmlsbENpcmNsZSh4LCB5LCAxMCk7XG4gICAgICBnLmZpbGxTdHlsZShjb2xvciwgMC45NSk7XG4gICAgICBnLmZpbGxDaXJjbGUoeCwgeSwgNC41KTtcblxuICAgICAgLy8gRmxvYXRpbmcgZ2xvd2luZyBpbmhlcml0YW5jZS13YXZlIGNvdW50ZXIgYmFkZ2VcbiAgICAgIGlmIChpIDwgdGhpcy53YXZlTGFiZWxQb29sLmxlbmd0aCkge1xuICAgICAgICBjb25zdCB0eHQgPSB0aGlzLndhdmVMYWJlbFBvb2xbaV07XG4gICAgICAgIHR4dC5zZXRUZXh0KHcubGFiZWwpO1xuICAgICAgICB0eHQuc2V0UG9zaXRpb24oeCwgeSAtIDE1KTtcbiAgICAgICAgdHh0LnNldENvbG9yKHcua2luZCA9PT0gJ2NyaXNwcicgPyAnI2E1ZjNmYycgOiB3LmtpbmQgPT09ICdkYWlzeScgPyAnI2E3ZjNkMCcgOiAnI2ZiY2ZlOCcpO1xuICAgICAgICB0eHQuc2V0VmlzaWJsZSh0cnVlKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHN0cm9rZUhleGFnb24oXG4gICAgZzogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzLFxuICAgIGN4OiBudW1iZXIsXG4gICAgY3k6IG51bWJlcixcbiAgICByYWRpdXM6IG51bWJlcixcbiAgICByb3RPZmZzZXQ6IG51bWJlclxuICApOiB2b2lkIHtcbiAgICBnLmJlZ2luUGF0aCgpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNjsgaSsrKSB7XG4gICAgICBjb25zdCBhID0gcm90T2Zmc2V0ICsgKGkgKiBNYXRoLlBJKSAvIDM7XG4gICAgICBjb25zdCBweCA9IGN4ICsgTWF0aC5jb3MoYSkgKiByYWRpdXM7XG4gICAgICBjb25zdCBweSA9IGN5ICsgTWF0aC5zaW4oYSkgKiByYWRpdXM7XG4gICAgICBpZiAoaSA9PT0gMCkgZy5tb3ZlVG8ocHgsIHB5KTtcbiAgICAgIGVsc2UgZy5saW5lVG8ocHgsIHB5KTtcbiAgICB9XG4gICAgZy5jbG9zZVBhdGgoKTtcbiAgICBnLnN0cm9rZVBhdGgoKTtcbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5pbXBvcnQgeyBEcml2ZVR5cGUgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjbGFzcyBTb3VuZENvbnRyb2xsZXIge1xuICBwcml2YXRlIGF1ZGlvOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuYXVkaW8gPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzYsXG4gICAgICBzZnhWb2x1bWU6IDAuNjUsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ2dlbmVfZHJpdmVfcmlwcGxlX211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNjUsXG4gICAgfSk7XG4gIH1cblxuICBhc3luYyBwcmVsb2FkKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIGF3YWl0IHRoaXMuYXVkaW8ubG9hZCh7XG4gICAgICBiZ206ICdhc3NldHMvYXVkaW8vYmdtX2Jpb19uZXR3b3JrLm1wMycsXG4gICAgICBzZWxlY3Q6ICdhc3NldHMvYXVkaW8vc2Z4X3NlbGVjdC53YXYnLFxuICAgICAgZGVwbG95X2NyaXNwcjogJ2Fzc2V0cy9hdWRpby9zZnhfZGVwbG95X2NyaXNwci53YXYnLFxuICAgICAgZGVwbG95X2RhaXN5OiAnYXNzZXRzL2F1ZGlvL3NmeF9kZXBsb3lfZGFpc3kud2F2JyxcbiAgICAgIHdhdmU6ICdhc3NldHMvYXVkaW8vc2Z4X3dhdmUud2F2JyxcbiAgICAgIHF1YXJhbnRpbmVfb246ICdhc3NldHMvYXVkaW8vc2Z4X3F1YXJhbnRpbmVfb24ud2F2JyxcbiAgICAgIHF1YXJhbnRpbmVfb2ZmOiAnYXNzZXRzL2F1ZGlvL3NmeF9xdWFyYW50aW5lX29mZi53YXYnLFxuICAgICAgcmVzaXN0YW5jZV9hbGVydDogJ2Fzc2V0cy9hdWRpby9zZnhfcmVzaXN0YW5jZV9hbGVydC53YXYnLFxuICAgICAgdmljdG9yeTogJ2Fzc2V0cy9hdWRpby9zZnhfdmljdG9yeS53YXYnLFxuICAgICAgZGVmZWF0OiAnYXNzZXRzL2F1ZGlvL3NmeF9kZWZlYXQud2F2JyxcbiAgICB9KTtcbiAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gIH1cblxuICB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5hdWRpby5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIGZhZGVNczogOTAwIH0pO1xuICAgIH1cbiAgfVxuXG4gIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIHJldHVybiB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgfVxuXG4gIHBsYXlTZWxlY3QoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdzZWxlY3QnLCB7IHZvbHVtZTogMC40NSwgaml0dGVyOiAwLjA2IH0pO1xuICB9XG5cbiAgcGxheURlcGxveSh0eXBlOiBEcml2ZVR5cGUpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngodHlwZSA9PT0gJ2NyaXNwcicgPyAnZGVwbG95X2NyaXNwcicgOiAnZGVwbG95X2RhaXN5Jywge1xuICAgICAgdm9sdW1lOiAwLjcyLFxuICAgICAgaml0dGVyOiAwLjA0LFxuICAgIH0pO1xuICB9XG5cbiAgcGxheVdhdmUoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCd3YXZlJywgeyB2b2x1bWU6IDAuMjQsIGppdHRlcjogMC4wOCwgbWluR2FwTXM6IDM2MCB9KTtcbiAgfVxuXG4gIHBsYXlRdWFyYW50aW5lKGVuYWJsZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoZW5hYmxlZCA/ICdxdWFyYW50aW5lX29uJyA6ICdxdWFyYW50aW5lX29mZicsIHtcbiAgICAgIHZvbHVtZTogMC42NSxcbiAgICB9KTtcbiAgfVxuXG4gIHBsYXlSZXNpc3RhbmNlQWxlcnQoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdyZXNpc3RhbmNlX2FsZXJ0JywgeyB2b2x1bWU6IDAuNzgsIG1pbkdhcE1zOiA5MDAgfSk7XG4gIH1cblxuICBwbGF5VmljdG9yeSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3ZpY3RvcnknLCB7IHZvbHVtZTogMC44NSB9KTtcbiAgfVxuXG4gIHBsYXlEZWZlYXQoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdkZWZlYXQnLCB7IHZvbHVtZTogMC44IH0pO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgUkVMRUFTRV9DT05GSUcsIFNJTV9DT05TVEFOVFMgfSBmcm9tICcuLi9kYXRhL2Vjb3N5c3RlbSc7XG5pbXBvcnQgeyBFY29TaW1FbmdpbmUgfSBmcm9tICcuLi9zaW0vRWNvU2ltRW5naW5lJztcbmltcG9ydCB7IFNvdW5kQ29udHJvbGxlciB9IGZyb20gJy4uL2F1ZGlvL1NvdW5kQ29udHJvbGxlcic7XG5pbXBvcnQgeyBEcml2ZVR5cGUsIEdhbWVTY3JlZW4sIE91dGNvbWVUeXBlLCBSZWxlYXNlUmF0aW8sIFNpbUFsZXJ0LCBTaW1NZXRyaWNzIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY2xhc3MgSHVkQ29udHJvbGxlciB7XG4gIHByaXZhdGUgc2ltOiBFY29TaW1FbmdpbmU7XG4gIHByaXZhdGUgc291bmQ6IFNvdW5kQ29udHJvbGxlcjtcbiAgcHJpdmF0ZSBvblN0YXJ0OiAoKSA9PiB2b2lkO1xuICBwcml2YXRlIG9uUmVzdGFydDogKCkgPT4gdm9pZDtcblxuICBwcml2YXRlIHRvcEJhciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0b3AtYmFyJykhO1xuICBwcml2YXRlIGJvdHRvbURvY2sgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYm90dG9tLWRvY2snKSE7XG4gIHByaXZhdGUgdGl0bGVPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW92ZXJsYXknKSE7XG4gIHByaXZhdGUgcmVwb3J0T3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXBvcnQtb3ZlcmxheScpITtcbiAgcHJpdmF0ZSBndWlkZUNhcmQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ3VpZGUtY2FyZCcpITtcbiAgcHJpdmF0ZSBxdWlja1RpcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdxdWljay10aXAnKSE7XG4gIHByaXZhdGUgYnRuQ2xvc2VUaXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNsb3NlLXRpcCcpITtcbiAgcHJpdmF0ZSBhbGVydEJhbm5lciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdhbGVydC1iYW5uZXInKSE7XG5cbiAgcHJpdmF0ZSBzdGF0R2VuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXQtZ2VuJykhO1xuICBwcml2YXRlIHN0YXRNYWxhcmlhID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXQtbWFsYXJpYScpITtcbiAgcHJpdmF0ZSBzdGF0UHJlZGF0b3JzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXQtcHJlZGF0b3JzJykhO1xuICBwcml2YXRlIHN0YXRDcmVkaXRzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXQtY3JlZGl0cycpITtcbiAgcHJpdmF0ZSBzdGF0SG9sZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGF0LWhvbGQnKSE7XG4gIHByaXZhdGUgaG9sZEZpbGwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaG9sZC1maWxsJykhO1xuXG4gIHByaXZhdGUgYnRuUGxheVBhdXNlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1wbGF5LXBhdXNlJykhO1xuICBwcml2YXRlIGJ0bk11dGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSE7XG4gIHByaXZhdGUgYnRuSGVscCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4taGVscCcpITtcbiAgcHJpdmF0ZSBidG5DbG9zZUd1aWRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jbG9zZS1ndWlkZScpITtcbiAgcHJpdmF0ZSBzcGVlZEJ1dHRvbnMgPSBBcnJheS5mcm9tKGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdbZGF0YS1zcGVlZF0nKSk7XG5cbiAgcHJpdmF0ZSBzZWxOb2RlTmFtZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzZWwtbm9kZS1uYW1lJykhO1xuICBwcml2YXRlIHNlbE5vZGVCaW9tZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzZWwtbm9kZS1iaW9tZScpITtcbiAgcHJpdmF0ZSBzZWxOb2RlUUJhZGdlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NlbC1ub2RlLXFiYWRnZScpITtcbiAgcHJpdmF0ZSBzZWxXaWxkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NlbC13aWxkJykhO1xuICBwcml2YXRlIHNlbERyaXZlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NlbC1kcml2ZScpITtcbiAgcHJpdmF0ZSBzZWxSZXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2VsLXJlcycpITtcbiAgcHJpdmF0ZSBzZWxQcmVkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NlbC1wcmVkJykhO1xuXG4gIHByaXZhdGUgZHJpdmVCdXR0b25zID0gQXJyYXkuZnJvbShkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignW2RhdGEtZHJpdmVdJykpO1xuICBwcml2YXRlIHJhdGlvQnV0dG9ucyA9IEFycmF5LmZyb20oZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJ1tkYXRhLXJhdGlvXScpKTtcbiAgcHJpdmF0ZSBidG5EZXBsb3kgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWRlcGxveScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0blF1YXJhbnRpbmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXF1YXJhbnRpbmUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGJ0blN0YXJ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFydCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0blJlc3RhcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlc3RhcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIHJlcG9ydEV5ZWJyb3cgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVwb3J0LWV5ZWJyb3cnKSE7XG4gIHByaXZhdGUgcmVwb3J0VGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVwb3J0LXRpdGxlJykhO1xuICBwcml2YXRlIHJlcG9ydFN1bW1hcnkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVwb3J0LXN1bW1hcnknKSE7XG4gIHByaXZhdGUgcmVwR2VucyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXAtZ2VucycpITtcbiAgcHJpdmF0ZSByZXBNYWxhcmlhID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3JlcC1tYWxhcmlhJykhO1xuICBwcml2YXRlIHJlcFByZWRhdG9ycyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXAtcHJlZGF0b3JzJykhO1xuXG4gIHByaXZhdGUgYWxlcnRUaW1lcjogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgaGFzU2hvd25Jbml0aWFsR3VpZGUgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcihcbiAgICBzaW06IEVjb1NpbUVuZ2luZSxcbiAgICBzb3VuZDogU291bmRDb250cm9sbGVyLFxuICAgIG9uU3RhcnQ6ICgpID0+IHZvaWQsXG4gICAgb25SZXN0YXJ0OiAoKSA9PiB2b2lkXG4gICkge1xuICAgIHRoaXMuc2ltID0gc2ltO1xuICAgIHRoaXMuc291bmQgPSBzb3VuZDtcbiAgICB0aGlzLm9uU3RhcnQgPSBvblN0YXJ0O1xuICAgIHRoaXMub25SZXN0YXJ0ID0gb25SZXN0YXJ0O1xuXG4gICAgdGhpcy5iaW5kRG9tRXZlbnRzKCk7XG4gICAgdGhpcy5iaW5kU2ltRXZlbnRzKCk7XG4gICAgdGhpcy5zeW5jTXV0ZUxhYmVsKCk7XG4gIH1cblxuICBwcml2YXRlIGJpbmREb21FdmVudHMoKTogdm9pZCB7XG4gICAgdGhpcy5idG5TdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuc291bmQucGxheVNlbGVjdCgpO1xuICAgICAgdGhpcy5vblN0YXJ0KCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blJlc3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlTZWxlY3QoKTtcbiAgICAgIHRoaXMub25SZXN0YXJ0KCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blBsYXlQYXVzZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQucGxheVNlbGVjdCgpO1xuICAgICAgdGhpcy5zaW0udG9nZ2xlUGF1c2UoKTtcbiAgICB9KTtcblxuICAgIGZvciAoY29uc3QgYnRuIG9mIHRoaXMuc3BlZWRCdXR0b25zKSB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGNvbnN0IHNwID0gTnVtYmVyKGJ0bi5kYXRhc2V0LnNwZWVkKSBhcyAxIHwgMiB8IDQ7XG4gICAgICAgIHRoaXMuc291bmQucGxheVNlbGVjdCgpO1xuICAgICAgICB0aGlzLnNpbS5zZXRTcGVlZChzcCk7XG4gICAgICB9KTtcbiAgICB9XG5cbiAgICB0aGlzLmJ0bk11dGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMuc3luY011dGVMYWJlbCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5IZWxwLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZC5wbGF5U2VsZWN0KCk7XG4gICAgICB0aGlzLnF1aWNrVGlwLmNsYXNzTGlzdC5yZW1vdmUoJ29wZW4nKTtcbiAgICAgIHRoaXMuZ3VpZGVDYXJkLmNsYXNzTGlzdC50b2dnbGUoJ29wZW4nKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuQ2xvc2VHdWlkZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQucGxheVNlbGVjdCgpO1xuICAgICAgdGhpcy5ndWlkZUNhcmQuY2xhc3NMaXN0LnJlbW92ZSgnb3BlbicpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5DbG9zZVRpcC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQucGxheVNlbGVjdCgpO1xuICAgICAgdGhpcy5xdWlja1RpcC5jbGFzc0xpc3QucmVtb3ZlKCdvcGVuJyk7XG4gICAgfSk7XG5cbiAgICBmb3IgKGNvbnN0IGJ0biBvZiB0aGlzLmRyaXZlQnV0dG9ucykge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBjb25zdCBkcml2ZSA9IGJ0bi5kYXRhc2V0LmRyaXZlIGFzIERyaXZlVHlwZTtcbiAgICAgICAgdGhpcy5zb3VuZC5wbGF5U2VsZWN0KCk7XG4gICAgICAgIHRoaXMuc2ltLnNldERyaXZlVHlwZShkcml2ZSk7XG4gICAgICB9KTtcbiAgICB9XG5cbiAgICBmb3IgKGNvbnN0IGJ0biBvZiB0aGlzLnJhdGlvQnV0dG9ucykge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBjb25zdCByYXRpbyA9IGJ0bi5kYXRhc2V0LnJhdGlvIGFzIFJlbGVhc2VSYXRpbztcbiAgICAgICAgdGhpcy5zb3VuZC5wbGF5U2VsZWN0KCk7XG4gICAgICAgIHRoaXMuc2ltLnNldFJlbGVhc2VSYXRpbyhyYXRpbyk7XG4gICAgICB9KTtcbiAgICB9XG5cbiAgICB0aGlzLmJ0bkRlcGxveS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIGlmICh0aGlzLnNpbS5kZXBsb3lEcml2ZSgpKSB7XG4gICAgICAgIHRoaXMuZ3VpZGVDYXJkLmNsYXNzTGlzdC5yZW1vdmUoJ29wZW4nKTtcbiAgICAgICAgdGhpcy5xdWlja1RpcC5jbGFzc0xpc3QucmVtb3ZlKCdvcGVuJyk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blF1YXJhbnRpbmUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLnF1aWNrVGlwLmNsYXNzTGlzdC5yZW1vdmUoJ29wZW4nKTtcbiAgICAgIHRoaXMuc2ltLnRvZ2dsZVF1YXJhbnRpbmUoKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZFNpbUV2ZW50cygpOiB2b2lkIHtcbiAgICB0aGlzLnNpbS5vbignc3RhdGUnLCAobWV0cmljcykgPT4gdGhpcy5yZW5kZXIobWV0cmljcykpO1xuICAgIHRoaXMuc2ltLm9uKCdhbGVydCcsIChhbGVydCkgPT4gdGhpcy5zaG93QWxlcnQoYWxlcnQpKTtcbiAgICB0aGlzLnNpbS5vbignZGVwbG95JywgKF9ub2RlSWQsIHR5cGUpID0+IHRoaXMuc291bmQucGxheURlcGxveSh0eXBlKSk7XG4gICAgdGhpcy5zaW0ub24oJ3F1YXJhbnRpbmUnLCAoX25vZGVJZCwgYWN0aXZlKSA9PiB0aGlzLnNvdW5kLnBsYXlRdWFyYW50aW5lKGFjdGl2ZSkpO1xuICAgIHRoaXMuc2ltLm9uKCd3YXZlJywgKCkgPT4gdGhpcy5zb3VuZC5wbGF5V2F2ZSgpKTtcbiAgICB0aGlzLnNpbS5vbignb3V0Y29tZScsIChvdXRjb21lLCBtZXRyaWNzKSA9PiB0aGlzLnNob3dSZXBvcnQob3V0Y29tZSwgbWV0cmljcykpO1xuICB9XG5cbiAgcHVibGljIHNldFNjcmVlbihzY3JlZW46IEdhbWVTY3JlZW4pOiB2b2lkIHtcbiAgICBpZiAoc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMucmVwb3J0T3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMudG9wQmFyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5ib3R0b21Eb2NrLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5ndWlkZUNhcmQuY2xhc3NMaXN0LnJlbW92ZSgnb3BlbicpO1xuICAgICAgdGhpcy5xdWlja1RpcC5jbGFzc0xpc3QucmVtb3ZlKCdvcGVuJyk7XG4gICAgfSBlbHNlIGlmIChzY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnJlcG9ydE92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnRvcEJhci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuYm90dG9tRG9jay5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIGlmICghdGhpcy5oYXNTaG93bkluaXRpYWxHdWlkZSkge1xuICAgICAgICB0aGlzLmhhc1Nob3duSW5pdGlhbEd1aWRlID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5xdWlja1RpcC5jbGFzc0xpc3QuYWRkKCdvcGVuJyk7XG4gICAgICB9XG4gICAgICB0aGlzLnJlbmRlcih0aGlzLnNpbS5nZXRNZXRyaWNzKCkpO1xuICAgIH0gZWxzZSBpZiAoc2NyZWVuID09PSAnZ2FtZW92ZXInKSB7XG4gICAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuZ3VpZGVDYXJkLmNsYXNzTGlzdC5yZW1vdmUoJ29wZW4nKTtcbiAgICAgIHRoaXMucXVpY2tUaXAuY2xhc3NMaXN0LnJlbW92ZSgnb3BlbicpO1xuICAgICAgdGhpcy5yZXBvcnRPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzeW5jTXV0ZUxhYmVsKCk6IHZvaWQge1xuICAgIGNvbnN0IG11dGVkID0gdGhpcy5zb3VuZC5pc011dGVkKCk7XG4gICAgdGhpcy5idG5NdXRlLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnTXV0ZWQnIDogJ0F1ZGlvJztcbiAgICB0aGlzLmJ0bk11dGUuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgIW11dGVkKTtcbiAgfVxuXG4gIHB1YmxpYyBzaG93QWxlcnQoYWxlcnQ6IFNpbUFsZXJ0KTogdm9pZCB7XG4gICAgdGhpcy5xdWlja1RpcC5jbGFzc0xpc3QucmVtb3ZlKCdvcGVuJyk7XG4gICAgdGhpcy5hbGVydEJhbm5lci50ZXh0Q29udGVudCA9IGFsZXJ0LnRleHQ7XG4gICAgdGhpcy5hbGVydEJhbm5lci5jbGFzc05hbWUgPSAndmlzaWJsZSc7XG4gICAgaWYgKGFsZXJ0LnRvbmUgPT09ICd3YXJuJykge1xuICAgICAgdGhpcy5hbGVydEJhbm5lci5jbGFzc0xpc3QuYWRkKCd3YXJuJyk7XG4gICAgICBpZiAoYWxlcnQudGV4dC50b0xvd2VyQ2FzZSgpLmluY2x1ZGVzKCdyZXNpc3RhbnQnKSkge1xuICAgICAgICB0aGlzLnNvdW5kLnBsYXlSZXNpc3RhbmNlQWxlcnQoKTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKGFsZXJ0LnRvbmUgPT09ICdnb29kJykge1xuICAgICAgdGhpcy5hbGVydEJhbm5lci5jbGFzc0xpc3QuYWRkKCdnb29kJyk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuYWxlcnRUaW1lciAhPT0gbnVsbCkge1xuICAgICAgd2luZG93LmNsZWFyVGltZW91dCh0aGlzLmFsZXJ0VGltZXIpO1xuICAgIH1cbiAgICB0aGlzLmFsZXJ0VGltZXIgPSB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICB0aGlzLmFsZXJ0QmFubmVyLmNsYXNzTGlzdC5yZW1vdmUoJ3Zpc2libGUnKTtcbiAgICAgIHRoaXMuYWxlcnRUaW1lciA9IG51bGw7XG4gICAgfSwgMzQwMCk7XG4gIH1cblxuICBwcml2YXRlIHNob3dSZXBvcnQob3V0Y29tZTogT3V0Y29tZVR5cGUsIG1ldHJpY3M6IFNpbU1ldHJpY3MpOiB2b2lkIHtcbiAgICBjb25zdCBpc1dpbiA9IG91dGNvbWUgPT09ICd2aWN0b3J5JztcbiAgICB0aGlzLnJlcG9ydEV5ZWJyb3cudGV4dENvbnRlbnQgPSBpc1dpbiA/ICdCaW9ldGhpY3MgTW9kZWwgU3VjY2VlZGVkJyA6ICdFY29sb2dpY2FsIEFsZXJ0IFx1MjAxNCBSdW4gVGVybWluYXRlZCc7XG4gICAgdGhpcy5yZXBvcnRUaXRsZS50ZXh0Q29udGVudCA9IGlzV2luXG4gICAgICA/ICdFQ09TWVNURU0gU1RBQklMSVpFRCdcbiAgICAgIDogb3V0Y29tZSA9PT0gJ2NvbGxhcHNlJ1xuICAgICAgICA/ICdQUkVEQVRPUiBDT0xMQVBTRSdcbiAgICAgICAgOiAnUkVTSVNUQU5UIE9VVEJSRUFLJztcbiAgICB0aGlzLnJlcG9ydFN1bW1hcnkudGV4dENvbnRlbnQgPSBtZXRyaWNzLm91dGNvbWVSZWFzb247XG5cbiAgICBjb25zdCBtYWxhcmlhRHJvcCA9IE1hdGgubWF4KFxuICAgICAgMCxcbiAgICAgIG1ldHJpY3MuaW5pdGlhbE1hbGFyaWFQcmV2YWxlbmNlIC0gbWV0cmljcy5tYWxhcmlhUHJldmFsZW5jZVxuICAgICk7XG4gICAgdGhpcy5yZXBHZW5zLnRleHRDb250ZW50ID0gYEdFTiAke21ldHJpY3MuZ2VuZXJhdGlvbn1gO1xuICAgIHRoaXMucmVwTWFsYXJpYS50ZXh0Q29udGVudCA9IGAtJHttYWxhcmlhRHJvcC50b0ZpeGVkKDEpfSVgO1xuICAgIHRoaXMucmVwUHJlZGF0b3JzLnRleHRDb250ZW50ID0gYCR7bWV0cmljcy5wcmVkYXRvclN0YWJpbGl0eS50b0ZpeGVkKDEpfSVgO1xuXG4gICAgaWYgKGlzV2luKSB7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlWaWN0b3J5KCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc291bmQucGxheURlZmVhdCgpO1xuICAgIH1cbiAgICB0aGlzLnNldFNjcmVlbignZ2FtZW92ZXInKTtcbiAgfVxuXG4gIHB1YmxpYyByZW5kZXIobWV0cmljczogU2ltTWV0cmljcyk6IHZvaWQge1xuICAgIHRoaXMuc3RhdEdlbi50ZXh0Q29udGVudCA9IGBHRU4gJHttZXRyaWNzLmdlbmVyYXRpb259YDtcbiAgICB0aGlzLnN0YXRNYWxhcmlhLnRleHRDb250ZW50ID0gYCR7bWV0cmljcy5tYWxhcmlhUHJldmFsZW5jZS50b0ZpeGVkKDEpfSVgO1xuICAgIHRoaXMuc3RhdFByZWRhdG9ycy50ZXh0Q29udGVudCA9IGAke21ldHJpY3MucHJlZGF0b3JTdGFiaWxpdHkudG9GaXhlZCgxKX0lYDtcbiAgICB0aGlzLnN0YXRDcmVkaXRzLnRleHRDb250ZW50ID0gYCR7bWV0cmljcy5jcmVkaXRzfWA7XG4gICAgdGhpcy5zdGF0SG9sZC50ZXh0Q29udGVudCA9IGAke21ldHJpY3Muc3RhYmlsaXR5SG9sZEdlbnN9IC8gJHttZXRyaWNzLnRhcmdldEhvbGRHZW5zfWA7XG4gICAgY29uc3QgaG9sZFBjdCA9IE1hdGgubWluKDEwMCwgKG1ldHJpY3Muc3RhYmlsaXR5SG9sZEdlbnMgLyBtZXRyaWNzLnRhcmdldEhvbGRHZW5zKSAqIDEwMCk7XG4gICAgdGhpcy5ob2xkRmlsbC5zdHlsZS53aWR0aCA9IGAke2hvbGRQY3R9JWA7XG5cbiAgICAvLyBQbGF5L1BhdXNlICYgU3BlZWQgYnV0dG9uc1xuICAgIHRoaXMuYnRuUGxheVBhdXNlLnRleHRDb250ZW50ID0gdGhpcy5zaW0ucGF1c2VkID8gJ1BsYXknIDogJ1BhdXNlJztcbiAgICB0aGlzLmJ0blBsYXlQYXVzZS5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCAhdGhpcy5zaW0ucGF1c2VkKTtcbiAgICBmb3IgKGNvbnN0IGJ0biBvZiB0aGlzLnNwZWVkQnV0dG9ucykge1xuICAgICAgYnRuLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIE51bWJlcihidG4uZGF0YXNldC5zcGVlZCkgPT09IHRoaXMuc2ltLnNwZWVkKTtcbiAgICB9XG5cbiAgICAvLyBTZWxlY3RlZCBIYWJpdGF0IE5vZGUgSW5zcGVjdG9yXG4gICAgY29uc3Qgbm9kZSA9IHRoaXMuc2ltLmdldFNlbGVjdGVkTm9kZSgpO1xuICAgIGNvbnN0IHRvdGFsTW9zcSA9IE1hdGgubWF4KFxuICAgICAgMC4wMSxcbiAgICAgIG5vZGUud2lsZCArIG5vZGUuY3Jpc3ByRHJpdmUgKyBub2RlLmRhaXN5RHJpdmUgKyBub2RlLnJlc2lzdGFudFxuICAgICk7XG4gICAgY29uc3Qgd2lsZFBjdCA9IE1hdGgucm91bmQoKG5vZGUud2lsZCAvIHRvdGFsTW9zcSkgKiAxMDApO1xuICAgIGNvbnN0IGRyaXZlUGN0ID0gTWF0aC5yb3VuZCgoKG5vZGUuY3Jpc3ByRHJpdmUgKyBub2RlLmRhaXN5RHJpdmUpIC8gdG90YWxNb3NxKSAqIDEwMCk7XG4gICAgY29uc3QgcmVzUGN0ID0gTWF0aC5yb3VuZCgobm9kZS5yZXNpc3RhbnQgLyB0b3RhbE1vc3EpICogMTAwKTtcblxuICAgIHRoaXMuc2VsTm9kZU5hbWUudGV4dENvbnRlbnQgPSBub2RlLm5hbWU7XG4gICAgdGhpcy5zZWxOb2RlQmlvbWUudGV4dENvbnRlbnQgPVxuICAgICAgbm9kZS5kYWlzeUxpbmtzID4gMCA/IGAke25vZGUuYmlvbWV9IFx1MDBCNyBEYWlzeSAke25vZGUuZGFpc3lMaW5rc31HYCA6IG5vZGUuYmlvbWU7XG4gICAgdGhpcy5zZWxOb2RlUUJhZGdlLnN0eWxlLmRpc3BsYXkgPSBub2RlLnF1YXJhbnRpbmVkID8gJ2lubGluZS1ibG9jaycgOiAnbm9uZSc7XG5cbiAgICB0aGlzLnNlbFdpbGQudGV4dENvbnRlbnQgPSBgJHt3aWxkUGN0fSVgO1xuICAgIHRoaXMuc2VsRHJpdmUudGV4dENvbnRlbnQgPSBgJHtkcml2ZVBjdH0lYDtcbiAgICB0aGlzLnNlbFJlcy50ZXh0Q29udGVudCA9IGAke3Jlc1BjdH0lYDtcbiAgICB0aGlzLnNlbFByZWQudGV4dENvbnRlbnQgPSBgJHtNYXRoLnJvdW5kKG5vZGUucHJlZGF0b3JzKX0lYDtcblxuICAgIC8vIERyaXZlICYgUmF0aW8gU2VnbWVudGVkIENvbnRyb2xzXG4gICAgZm9yIChjb25zdCBidG4gb2YgdGhpcy5kcml2ZUJ1dHRvbnMpIHtcbiAgICAgIGJ0bi5jbGFzc0xpc3QucmVtb3ZlKCdhY3RpdmUtY3Jpc3ByJywgJ2FjdGl2ZS1kYWlzeScpO1xuICAgICAgaWYgKGJ0bi5kYXRhc2V0LmRyaXZlID09PSB0aGlzLnNpbS5kcml2ZVR5cGUpIHtcbiAgICAgICAgYnRuLmNsYXNzTGlzdC5hZGQodGhpcy5zaW0uZHJpdmVUeXBlID09PSAnY3Jpc3ByJyA/ICdhY3RpdmUtY3Jpc3ByJyA6ICdhY3RpdmUtZGFpc3knKTtcbiAgICAgIH1cbiAgICB9XG4gICAgZm9yIChjb25zdCBidG4gb2YgdGhpcy5yYXRpb0J1dHRvbnMpIHtcbiAgICAgIGJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUtcmF0aW8nLCBidG4uZGF0YXNldC5yYXRpbyA9PT0gdGhpcy5zaW0ucmVsZWFzZVJhdGlvKTtcbiAgICB9XG5cbiAgICAvLyBEZXBsb3kgJiBRdWFyYW50aW5lIEFjdGlvbiBCdXR0b25zXG4gICAgY29uc3QgcmVsID0gUkVMRUFTRV9DT05GSUdbdGhpcy5zaW0ucmVsZWFzZVJhdGlvXTtcbiAgICB0aGlzLmJ0bkRlcGxveS50ZXh0Q29udGVudCA9IGBEZXBsb3kgKCR7cmVsLmNvc3R9IENSKWA7XG4gICAgdGhpcy5idG5EZXBsb3kuY2xhc3NMaXN0LnRvZ2dsZSgnZGFpc3ktbW9kZScsIHRoaXMuc2ltLmRyaXZlVHlwZSA9PT0gJ2RhaXN5Jyk7XG4gICAgdGhpcy5idG5EZXBsb3kuZGlzYWJsZWQgPSBtZXRyaWNzLmNyZWRpdHMgPCByZWwuY29zdCB8fCBtZXRyaWNzLm91dGNvbWUgIT09ICdub25lJztcblxuICAgIGlmIChub2RlLnF1YXJhbnRpbmVkKSB7XG4gICAgICB0aGlzLmJ0blF1YXJhbnRpbmUudGV4dENvbnRlbnQgPSAnTGlmdCBRdWFyYW50aW5lJztcbiAgICAgIHRoaXMuYnRuUXVhcmFudGluZS5jbGFzc0xpc3QuYWRkKCdhY3RpdmUnKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5idG5RdWFyYW50aW5lLnRleHRDb250ZW50ID0gYFF1YXJhbnRpbmUgKCR7U0lNX0NPTlNUQU5UUy5RVUFSQU5USU5FX0FDVElWQVRJT05fQ09TVH0gQ1IpYDtcbiAgICAgIHRoaXMuYnRuUXVhcmFudGluZS5jbGFzc0xpc3QucmVtb3ZlKCdhY3RpdmUnKTtcbiAgICB9XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCO0FBQUE7QUFBQTtBQUVBLFVBQUksTUFBTSxPQUFPLFVBQVU7QUFBM0IsVUFDSSxTQUFTO0FBU2IsZUFBUyxTQUFTO0FBQUEsTUFBQztBQVNuQixVQUFJLE9BQU8sUUFBUTtBQUNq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QkFBbUIsT0FBTyxFQUFFLGtCQUFrQixRQUFRLENBQUMsQ0FBQztBQUFBLFVBQ3hELG1CQUFtQixPQUFPLEVBQUUsa0JBQWtCLFFBQVEsQ0FBQyxDQUFDO0FBQUEsVUFDeEQsZ0JBQWdCLE9BQU8sRUFBRSxlQUFlLFFBQVEsQ0FBQyxDQUFDO0FBQUEsVUFDbEQsbUJBQW1CLEVBQUU7QUFBQSxVQUNyQixTQUFTLEVBQUU7QUFBQSxVQUNYLFFBQVEsSUFBSTtBQUFBLFVBQ1osT0FBTyxJQUFJO0FBQUEsUUFDYjtBQUFBLFFBQ0EsSUFBSSxTQUFpQjtBQUNuQixnQkFBTSxRQUFRLEtBQUssSUFBSSxHQUFHLEtBQUssS0FBSyxVQUFVLEdBQUcsQ0FBQztBQUNsRCxnQkFBTSxLQUFLLFVBQVU7QUFDckIsbUJBQVMsSUFBSSxHQUFHLElBQUksT0FBTyxLQUFLO0FBQzlCLGdCQUFJLE9BQU8sSUFBSSxXQUFXLFNBQVM7QUFBQSxVQUNyQztBQUNBLHlCQUFlO0FBQUEsUUFDakI7QUFBQSxRQUNBLFFBQVE7QUFDTixjQUFJLFVBQVUsSUFBSTtBQUNsQix5QkFBZTtBQUFBLFFBQ2pCO0FBQUEsUUFDQSxTQUFTO0FBQ1AsY0FBSSxVQUFVLEtBQUs7QUFDbkIseUJBQWU7QUFBQSxRQUNqQjtBQUFBLFFBQ0EsV0FBVyxRQUFnQjtBQUN6QixjQUFJLFdBQVcsTUFBTTtBQUNyQix5QkFBZTtBQUFBLFFBQ2pCO0FBQUEsUUFDQSxPQUFPLFFBQWlCLFdBQXVCLE9BQXNCO0FBQ25FLGdCQUFNLEtBQUssSUFBSSxZQUFZLFFBQVEsV0FBVyxLQUFLO0FBQ25ELHlCQUFlO0FBQ2YsaUJBQU87QUFBQSxRQUNUO0FBQUEsUUFDQSxpQkFBaUIsUUFBaUI7QUFDaEMsZ0JBQU0sS0FBSyxJQUFJLGlCQUFpQixNQUFNO0FBQ3RDLHlCQUFlO0FBQ2YsaUJBQU87QUFBQSxRQUNUO0FBQUEsUUFDQTtBQUFBLFFBQ0EsU0FBUztBQUFBLE1BQ1g7QUFBQSxJQUNGO0FBRUEsUUFBSSxHQUFHLFNBQVMsY0FBYztBQUM5QixRQUFJLEdBQUcsV0FBVyxNQUFNO0FBQ3RCLGVBQVM7QUFDVCxxQkFBZTtBQUFBLElBQ2pCLENBQUM7QUFDRCxtQkFBZTtBQUFBLEVBQ2pCO0FBRUEsT0FBSyxVQUFVOyIsCiAgIm5hbWVzIjogWyJFdmVudEVtaXR0ZXIiLCAiaW1wb3J0X3BoYXNlciIsICJFdmVudEVtaXR0ZXIiLCAiUGhhc2VyIiwgIlBoYXNlciJdCn0K
