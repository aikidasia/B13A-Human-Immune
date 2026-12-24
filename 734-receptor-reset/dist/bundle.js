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

  // ../tmp/pf-build-phaser-shim-8E6N0P/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-8E6N0P/phaser-global-shim.cjs"(exports, module) {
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

  // src/config.ts
  var SIM_CONFIG = {
    INITIAL_BASELINE: 38,
    INITIAL_DOPAMINE: 42,
    INITIAL_ENERGY: 6,
    MAX_ENERGY: 12,
    PASSIVE_ENERGY_PER_SEC: 0.32,
    TARGET_BASELINE: 80,
    STABILITY_GOAL_SECONDS: 12,
    CYCLE_DURATION_SECONDS: 18,
    STORM_CALM_DURATION: 20,
    STORM_WARNING_DURATION: 4,
    STORM_ACTIVE_DURATION: 11,
    LURE_FUSE_SECONDS: 7.5,
    RESIST_COST: 1,
    RESIST_BASELINE_BONUS: 5,
    RESIST_SCORE_BONUS: 160,
    SPIKE_ENERGY_GAIN: 4,
    SPIKE_DOPAMINE_BOOST: 44,
    SPIKE_BASELINE_DROP: 11,
    SPIKE_TOLERANCE_DEBT: 18,
    PULSE_INTERVAL_SECONDS: 9,
    WAVE_HISTORY_MAX: 120,
    WAVE_SAMPLE_INTERVAL: 0.16
  };
  var NODE_DEFS = {
    social: {
      kind: "social",
      name: "Social",
      shortDesc: "+Base \u2022 +Links",
      cost: 2,
      color: "#E47864",
      hexColor: 14973028,
      spriteKey: "node_social",
      spriteUrl: "assets/sprites/node_social.png",
      baselinePerSec: 0.85,
      energyPerSec: 0.08,
      scorePerSec: 6,
      isHealthy: true
    },
    mastery: {
      kind: "mastery",
      name: "Mastery",
      shortDesc: "++Base \u2022 +Score",
      cost: 3,
      color: "#4FA881",
      hexColor: 5220481,
      spriteKey: "node_mastery",
      spriteUrl: "assets/sprites/node_mastery.png",
      baselinePerSec: 1.15,
      energyPerSec: 0.05,
      scorePerSec: 12,
      isHealthy: true
    },
    ratpark: {
      kind: "ratpark",
      name: "Rat Park",
      shortDesc: "Shield \u2022 +40% Adj",
      cost: 3,
      color: "#558CD1",
      hexColor: 5606609,
      spriteKey: "node_ratpark",
      spriteUrl: "assets/sprites/node_ratpark.png",
      baselinePerSec: 0.55,
      energyPerSec: 0.06,
      scorePerSec: 8,
      isHealthy: true
    },
    routine: {
      kind: "routine",
      name: "Routine",
      shortDesc: "+Energy \u2022 Calms",
      cost: 2,
      color: "#D49B38",
      hexColor: 13933368,
      spriteKey: "node_routine",
      spriteUrl: "assets/sprites/node_routine.png",
      baselinePerSec: 0.45,
      energyPerSec: 0.34,
      scorePerSec: 5,
      isHealthy: true
    },
    spike: {
      kind: "spike",
      name: "Quick Spike",
      shortDesc: "+4\u26A1 / -11% Base",
      cost: 0,
      color: "#D93E87",
      hexColor: 14237319,
      spriteKey: "node_spike",
      spriteUrl: "assets/sprites/node_spike.png",
      baselinePerSec: 0,
      energyPerSec: 0,
      scorePerSec: 0,
      isHealthy: false
    }
  };
  var TOOL_ORDER = ["social", "mastery", "ratpark", "routine", "spike"];
  function buildBoardSlots() {
    const slots = [];
    const innerRadius = 0.46;
    const outerRadius = 0.88;
    for (let i = 0; i < 6; i++) {
      const angle = i * Math.PI / 3 - Math.PI / 2;
      slots.push({
        id: i,
        ring: "inner",
        nx: Math.cos(angle) * innerRadius,
        ny: Math.sin(angle) * innerRadius,
        neighbors: [
          (i + 5) % 6,
          (i + 1) % 6,
          6 + i,
          6 + (i + 5) % 6
        ]
      });
    }
    for (let i = 0; i < 6; i++) {
      const angle = i * Math.PI / 3 - Math.PI / 2 + Math.PI / 6;
      slots.push({
        id: 6 + i,
        ring: "outer",
        nx: Math.cos(angle) * outerRadius,
        ny: Math.sin(angle) * outerRadius,
        neighbors: [
          i,
          (i + 1) % 6,
          6 + (i + 5) % 6,
          6 + (i + 1) % 6
        ]
      });
    }
    return slots;
  }
  var BOARD_SLOTS = buildBoardSlots();

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/simulation.ts
  var ReceptorSimulation = class {
    events = new eventemitter3_default();
    screen = "title";
    elapsed = 0;
    cycle = 1;
    score = 0;
    baseline = SIM_CONFIG.INITIAL_BASELINE;
    dopamine = SIM_CONFIG.INITIAL_DOPAMINE;
    toleranceDebt = 0;
    energy = SIM_CONFIG.INITIAL_ENERGY;
    stabilityTime = 0;
    selectedTool = "social";
    nodesBuilt = 0;
    stormsResisted = 0;
    spikesTaken = 0;
    synergyLinksTotal = 0;
    highestMilestone = 0;
    slots = [];
    storm = {
      phase: "calm",
      timer: SIM_CONFIG.STORM_CALM_DURATION,
      count: 0
    };
    waveHistory = [];
    waveSampleAccum = 0;
    nextLureId = 1;
    rngState = 133742;
    constructor() {
      this.reset(true);
    }
    rand() {
      this.rngState = 1664525 * this.rngState + 1013904223 >>> 0;
      return this.rngState / 4294967295;
    }
    reset(stayOnTitle = false) {
      this.screen = stayOnTitle ? "title" : "playing";
      this.elapsed = 0;
      this.cycle = 1;
      this.score = 0;
      this.baseline = SIM_CONFIG.INITIAL_BASELINE;
      this.dopamine = SIM_CONFIG.INITIAL_DOPAMINE;
      this.toleranceDebt = 0;
      this.energy = SIM_CONFIG.INITIAL_ENERGY;
      this.stabilityTime = 0;
      this.selectedTool = "social";
      this.nodesBuilt = 0;
      this.stormsResisted = 0;
      this.spikesTaken = 0;
      this.synergyLinksTotal = 0;
      this.highestMilestone = 40;
      this.waveSampleAccum = 0;
      this.nextLureId = 1;
      this.rngState = 133742;
      this.storm = {
        phase: "calm",
        timer: SIM_CONFIG.STORM_CALM_DURATION,
        count: 0
      };
      this.slots = BOARD_SLOTS.map((def) => ({
        id: def.id,
        kind: null,
        level: 0,
        placedAt: 0,
        pulseTimer: 0,
        pulseReady: false,
        shielded: false,
        synergyLinks: 0,
        lure: null
      }));
      this.waveHistory = [];
      for (let i = 0; i < SIM_CONFIG.WAVE_HISTORY_MAX; i++) {
        const wobble = Math.sin(i * 0.22) * 2.2;
        this.waveHistory.push({
          baseline: this.baseline,
          dopamine: this.dopamine + wobble
        });
      }
      this.events.emit("stateChange");
    }
    start() {
      if (this.screen === "title") {
        this.reset(false);
      } else if (this.screen === "paused") {
        this.screen = "playing";
        this.events.emit("stateChange");
      }
    }
    pause() {
      if (this.screen === "playing") {
        this.screen = "paused";
        this.events.emit("stateChange");
      }
    }
    resume() {
      if (this.screen === "paused") {
        this.screen = "playing";
        this.events.emit("stateChange");
      }
    }
    selectTool(kind) {
      this.selectedTool = kind;
      this.events.emit("stateChange");
    }
    recomputeBoardNetwork() {
      let totalLinks = 0;
      for (const slot of this.slots) {
        slot.shielded = false;
        slot.synergyLinks = 0;
      }
      for (const def of BOARD_SLOTS) {
        const slot = this.slots[def.id];
        if (!slot.kind) continue;
        if (slot.kind === "ratpark") {
          slot.shielded = true;
        }
        for (const nId of def.neighbors) {
          const neighbor = this.slots[nId];
          if (!neighbor.kind) continue;
          if (neighbor.kind === "ratpark") {
            slot.shielded = true;
          }
          if (slot.kind !== neighbor.kind || slot.kind === "social") {
            slot.synergyLinks++;
            totalLinks++;
          }
        }
      }
      this.synergyLinksTotal = Math.floor(totalLinks / 2);
    }
    interactSlot(slotId) {
      if (this.screen !== "playing") return false;
      const slot = this.slots[slotId];
      if (!slot) return false;
      if (slot.lure) {
        return this.resistLure(slotId);
      }
      if (this.selectedTool === "spike") {
        this.triggerQuickSpike(slotId);
        return true;
      }
      if (slot.kind) {
        if (slot.pulseReady) {
          return this.harvestNode(slotId);
        }
        return false;
      }
      return this.placeHealthyNode(slotId, this.selectedTool);
    }
    placeHealthyNode(slotId, kind) {
      const slot = this.slots[slotId];
      if (!slot || slot.kind || slot.lure) return false;
      const def = NODE_DEFS[kind];
      if (this.energy < def.cost) return false;
      this.energy = Math.max(0, this.energy - def.cost);
      slot.kind = kind;
      slot.level = 1;
      slot.placedAt = this.elapsed;
      slot.pulseTimer = SIM_CONFIG.PULSE_INTERVAL_SECONDS * 0.65;
      slot.pulseReady = false;
      this.nodesBuilt++;
      this.recomputeBoardNetwork();
      const synergyBonus = slot.synergyLinks * 1.4;
      this.baseline = Math.min(100, this.baseline + 2.2 + synergyBonus * 0.5);
      this.dopamine = Math.min(100, this.dopamine + 9 + synergyBonus);
      this.score += Math.round(75 + slot.synergyLinks * 40);
      const payload = {
        slotId,
        kind,
        color: def.hexColor,
        strength: slot.synergyLinks > 0 ? 1.35 : 1,
        text: slot.synergyLinks > 0 ? `${def.name} +Synergy!` : `${def.name} Placed`
      };
      this.events.emit("nodePlaced", payload);
      this.events.emit("ripple", payload);
      this.events.emit("stateChange");
      return true;
    }
    harvestNode(slotId) {
      const slot = this.slots[slotId];
      if (!slot || !slot.kind || !slot.pulseReady) return false;
      const def = NODE_DEFS[slot.kind];
      slot.pulseReady = false;
      slot.pulseTimer = SIM_CONFIG.PULSE_INTERVAL_SECONDS;
      const energyGain = slot.kind === "routine" ? 2 : 1;
      const baseGain = 1.6 + slot.synergyLinks * 0.45;
      this.energy = Math.min(SIM_CONFIG.MAX_ENERGY, this.energy + energyGain);
      this.baseline = Math.min(100, this.baseline + baseGain);
      this.dopamine = Math.min(100, this.dopamine + 7);
      this.score += 65 + slot.synergyLinks * 25;
      const payload = {
        slotId,
        kind: slot.kind,
        color: def.hexColor,
        strength: 0.85,
        energyDelta: energyGain,
        baselineDelta: baseGain,
        text: `+${energyGain}\u26A1  +${baseGain.toFixed(1)}% Base`
      };
      this.events.emit("nodeHarvested", payload);
      this.events.emit("ripple", payload);
      this.events.emit("stateChange");
      return true;
    }
    triggerQuickSpike(slotId) {
      if (this.screen !== "playing") return;
      this.spikesTaken++;
      this.energy = Math.min(SIM_CONFIG.MAX_ENERGY, this.energy + SIM_CONFIG.SPIKE_ENERGY_GAIN);
      this.dopamine = Math.min(100, this.dopamine + SIM_CONFIG.SPIKE_DOPAMINE_BOOST);
      this.baseline = Math.max(0, this.baseline - SIM_CONFIG.SPIKE_BASELINE_DROP);
      this.toleranceDebt = Math.min(45, this.toleranceDebt + SIM_CONFIG.SPIKE_TOLERANCE_DEBT);
      const payload = {
        slotId,
        kind: "spike",
        color: NODE_DEFS.spike.hexColor,
        strength: 1.5,
        energyDelta: SIM_CONFIG.SPIKE_ENERGY_GAIN,
        baselineDelta: -SIM_CONFIG.SPIKE_BASELINE_DROP,
        text: `+${SIM_CONFIG.SPIKE_ENERGY_GAIN}\u26A1  -${SIM_CONFIG.SPIKE_BASELINE_DROP}% Tolerance!`
      };
      this.events.emit("spikeTriggered", payload);
      this.events.emit("ripple", payload);
      this.events.emit("stateChange");
    }
    resistLure(slotId) {
      const slot = this.slots[slotId];
      if (!slot || !slot.lure) return false;
      if (this.energy < SIM_CONFIG.RESIST_COST) {
        slot.lure = null;
        this.stormsResisted++;
        this.baseline = Math.min(100, this.baseline + 3);
        this.dopamine = Math.min(100, this.dopamine + 6);
        this.score += 100;
        const payload2 = {
          slotId,
          color: 3906446,
          strength: 1.2,
          text: "Resisted! +3% Base"
        };
        this.events.emit("lureResisted", payload2);
        this.events.emit("ripple", payload2);
        this.events.emit("stateChange");
        return true;
      }
      this.energy -= SIM_CONFIG.RESIST_COST;
      slot.lure = null;
      this.stormsResisted++;
      this.baseline = Math.min(100, this.baseline + SIM_CONFIG.RESIST_BASELINE_BONUS);
      this.dopamine = Math.min(100, this.dopamine + 9);
      this.score += SIM_CONFIG.RESIST_SCORE_BONUS;
      const payload = {
        slotId,
        color: 3906446,
        strength: 1.4,
        baselineDelta: SIM_CONFIG.RESIST_BASELINE_BONUS,
        text: `Resisted! +${SIM_CONFIG.RESIST_BASELINE_BONUS}% Base`
      };
      this.events.emit("lureResisted", payload);
      this.events.emit("ripple", payload);
      this.events.emit("stateChange");
      return true;
    }
    spawnStormLures() {
      const emptySlots = this.slots.filter((s) => !s.kind && !s.lure);
      const lureCount = Math.min(emptySlots.length, this.storm.count >= 2 ? 3 : 2);
      for (let i = emptySlots.length - 1; i > 0; i--) {
        const j = Math.floor(this.rand() * (i + 1));
        const tmp = emptySlots[i];
        emptySlots[i] = emptySlots[j];
        emptySlots[j] = tmp;
      }
      for (let i = 0; i < lureCount; i++) {
        const target = emptySlots[i];
        target.lure = {
          id: this.nextLureId++,
          slotId: target.id,
          timeLeft: SIM_CONFIG.LURE_FUSE_SECONDS,
          maxTime: SIM_CONFIG.LURE_FUSE_SECONDS
        };
        this.events.emit("lureSpawned", {
          slotId: target.id,
          color: NODE_DEFS.spike.hexColor
        });
      }
      const healthyNodes = this.slots.filter((s) => s.kind !== null);
      if (healthyNodes.length > 0) {
        const picked = healthyNodes[Math.floor(this.rand() * healthyNodes.length)];
        if (picked.shielded) {
          this.score += 80;
          this.events.emit("shieldDeflect", {
            slotId: picked.id,
            color: NODE_DEFS.ratpark.hexColor,
            strength: 1.15,
            text: "Rat Park Shielded!"
          });
          this.events.emit("ripple", {
            slotId: picked.id,
            color: NODE_DEFS.ratpark.hexColor,
            strength: 1.15
          });
        }
      }
    }
    step(dt) {
      const clampedDt = Math.min(Math.max(dt, 0), 0.1);
      if (this.screen === "title") {
        this.elapsed += clampedDt;
        this.waveSampleAccum += clampedDt;
        if (this.waveSampleAccum >= SIM_CONFIG.WAVE_SAMPLE_INTERVAL) {
          this.waveSampleAccum = 0;
          const t = this.elapsed;
          const demoBase = 48 + Math.sin(t * 0.4) * 14;
          const demoSpike = demoBase + Math.sin(t * 2.2) * 12 + (Math.sin(t * 0.9) > 0.85 ? 24 : 0);
          this.pushWaveSample(Math.max(5, Math.min(98, demoSpike)), demoBase);
        }
        return;
      }
      if (this.screen !== "playing") return;
      this.elapsed += clampedDt;
      const newCycle = Math.floor(this.elapsed / SIM_CONFIG.CYCLE_DURATION_SECONDS) + 1;
      if (newCycle > this.cycle) {
        this.cycle = newCycle;
        this.score += 100;
        this.events.emit("ripple", {
          color: 3906446,
          strength: 1.25,
          text: `Cycle ${this.cycle}`
        });
      }
      let baseRecoveryPerSec = 0;
      let energyPerSec = SIM_CONFIG.PASSIVE_ENERGY_PER_SEC;
      let scorePerSec = 0;
      let routineCount = 0;
      for (const slot of this.slots) {
        if (!slot.kind) continue;
        const def = NODE_DEFS[slot.kind];
        const ratParkMult = slot.shielded ? 1.4 : 1;
        const synergyMult = 1 + slot.synergyLinks * 0.16;
        baseRecoveryPerSec += def.baselinePerSec * ratParkMult * synergyMult;
        energyPerSec += def.energyPerSec * (slot.shielded ? 1.2 : 1);
        scorePerSec += def.scorePerSec * synergyMult;
        if (slot.kind === "routine") routineCount++;
        if (!slot.pulseReady) {
          slot.pulseTimer -= clampedDt;
          if (slot.pulseTimer <= 0) {
            slot.pulseReady = true;
            slot.pulseTimer = 0;
          }
        }
      }
      const emptyDrift = this.nodesBuilt === 0 ? -0.45 : -0.18;
      const debtDrag = this.toleranceDebt > 0 ? -0.22 * (this.toleranceDebt / 18) : 0;
      const highEndFriction = this.baseline > 75 ? -0.42 : 0;
      const netBaseDelta = (baseRecoveryPerSec + emptyDrift + debtDrag + highEndFriction) * clampedDt;
      this.baseline = Math.max(0, Math.min(100, this.baseline + netBaseDelta));
      const debtClearRate = 1.6 + routineCount * 0.9;
      this.toleranceDebt = Math.max(0, this.toleranceDebt - debtClearRate * clampedDt);
      const crashTarget = Math.max(4, this.baseline - this.toleranceDebt * 0.72);
      const relaxRate = this.dopamine > crashTarget ? 1.45 : 0.85;
      this.dopamine += (crashTarget - this.dopamine) * Math.min(1, relaxRate * clampedDt);
      this.dopamine = Math.max(0, Math.min(100, this.dopamine + Math.sin(this.elapsed * 3.1) * 0.08));
      this.energy = Math.min(SIM_CONFIG.MAX_ENERGY, this.energy + energyPerSec * clampedDt);
      this.score += scorePerSec * clampedDt;
      if (this.baseline >= 60 && this.highestMilestone < 60) {
        this.highestMilestone = 60;
        this.score += 200;
        this.events.emit("milestone", {
          color: 5220481,
          strength: 1.6,
          text: "Baseline 60% \u2014 Colors Returning!"
        });
        this.events.emit("ripple", { color: 5220481, strength: 1.7 });
      } else if (this.baseline >= 80 && this.highestMilestone < 80) {
        this.highestMilestone = 80;
        this.score += 350;
        this.events.emit("milestone", {
          color: 3906446,
          strength: 1.9,
          text: "80% Baseline! Hold to Lock Reset!"
        });
        this.events.emit("ripple", { color: 3906446, strength: 1.9 });
      }
      this.updateStorm(clampedDt);
      for (const slot of this.slots) {
        if (!slot.lure) continue;
        slot.lure.timeLeft -= clampedDt;
        if (slot.lure.timeLeft <= 0) {
          slot.lure = null;
          this.dopamine = Math.min(100, this.dopamine + 34);
          this.baseline = Math.max(0, this.baseline - 9);
          this.toleranceDebt = Math.min(45, this.toleranceDebt + 14);
          const payload = {
            slotId: slot.id,
            color: NODE_DEFS.spike.hexColor,
            strength: 1.45,
            baselineDelta: -9,
            text: "Hijacked! -9% Base"
          };
          this.events.emit("lureDetonated", payload);
          this.events.emit("ripple", payload);
        }
      }
      if (this.baseline >= SIM_CONFIG.TARGET_BASELINE) {
        this.stabilityTime = Math.min(
          SIM_CONFIG.STABILITY_GOAL_SECONDS,
          this.stabilityTime + clampedDt
        );
        if (this.stabilityTime >= SIM_CONFIG.STABILITY_GOAL_SECONDS) {
          this.screen = "victory";
          this.score += 1e3;
          this.events.emit("victory");
          this.events.emit("stateChange");
          return;
        }
      } else {
        this.stabilityTime = Math.max(0, this.stabilityTime - clampedDt * 0.45);
      }
      if (this.baseline <= 0.5) {
        this.baseline = 0;
        this.screen = "gameover";
        this.events.emit("burnout");
        this.events.emit("stateChange");
        return;
      }
      this.waveSampleAccum += clampedDt;
      if (this.waveSampleAccum >= SIM_CONFIG.WAVE_SAMPLE_INTERVAL) {
        this.waveSampleAccum = 0;
        this.pushWaveSample(this.dopamine, this.baseline);
      }
    }
    updateStorm(dt) {
      this.storm.timer -= dt;
      if (this.storm.timer > 0) return;
      if (this.storm.phase === "calm") {
        this.storm.phase = "warning";
        this.storm.timer = SIM_CONFIG.STORM_WARNING_DURATION;
        this.events.emit("stormWarning");
      } else if (this.storm.phase === "warning") {
        this.storm.phase = "active";
        this.storm.count++;
        this.storm.timer = SIM_CONFIG.STORM_ACTIVE_DURATION;
        this.spawnStormLures();
        this.events.emit("stormStart");
      } else {
        this.storm.phase = "calm";
        this.storm.timer = Math.max(14, SIM_CONFIG.STORM_CALM_DURATION - this.storm.count * 1.2);
        this.events.emit("stormEnd");
      }
    }
    pushWaveSample(dopamine, baseline) {
      this.waveHistory.push({ dopamine, baseline });
      if (this.waveHistory.length > SIM_CONFIG.WAVE_HISTORY_MAX) {
        this.waveHistory.shift();
      }
    }
    getPublicState() {
      const stabilityPct = Math.round(
        this.stabilityTime / SIM_CONFIG.STABILITY_GOAL_SECONDS * 100
      );
      return {
        screen: this.screen,
        score: Math.round(this.score),
        lives: Math.max(0, Math.ceil(this.baseline / 20)),
        baseline: Math.round(this.baseline),
        dopamine: Math.round(this.dopamine),
        energy: Math.floor(this.energy),
        cycle: this.cycle,
        stabilityPct,
        stormPhase: this.storm.phase,
        nodesBuilt: this.nodesBuilt,
        stormsResisted: this.stormsResisted,
        spikesTaken: this.spikesTaken,
        selectedTool: this.selectedTool,
        player: { x: 0, y: 0 }
      };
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

  // src/audio.ts
  var AudioController = class {
    audio;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.32,
        sfxVolume: 0.65,
        muteStorageKey: "receptor_reset_muted",
        defaultSfxMinGapMs: 55
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      try {
        await this.audio.load({
          bgm: "assets/audio/ambient_bgm.mp3",
          place: "assets/audio/place.wav",
          ripple: "assets/audio/ripple.wav",
          spike: "assets/audio/spike.wav",
          resist: "assets/audio/resist.wav",
          storm_warn: "assets/audio/storm_warn.wav",
          harvest: "assets/audio/harvest.wav",
          victory: "assets/audio/victory.wav",
          burnout: "assets/audio/burnout.wav"
        });
      } catch {
      }
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    }
    play(key, opts) {
      this.audio.unlock();
      this.audio.playSfx(key, {
        volume: opts?.volume ?? 0.72,
        jitter: opts?.jitter ?? 0.05
      });
    }
    toggleMute() {
      const muted = this.audio.toggleMute();
      return muted;
    }
    isMuted() {
      return this.audio.isMuted();
    }
  };

  // src/hud.ts
  var HudController = class {
    sim;
    audio;
    gameContainer;
    hudLayer;
    titleOverlay;
    pauseOverlay;
    endOverlay;
    elCycle;
    elEnergy;
    elScore;
    elBaseline;
    elDopamine;
    elStabilityFill;
    elStabilityPct;
    elBanner;
    btnStart;
    btnMute;
    btnPause;
    btnResume;
    btnPauseRestart;
    btnRestart;
    endEyebrow;
    endTitle;
    endMessage;
    endBaseline;
    endScore;
    endResisted;
    endSpikes;
    waveCanvas;
    waveCtx;
    paletteBar;
    toolButtons = /* @__PURE__ */ new Map();
    bannerTimeout = null;
    lastScreen = "";
    constructor(sim, audio) {
      this.sim = sim;
      this.audio = audio;
      this.gameContainer = document.getElementById("game-container");
      this.hudLayer = document.getElementById("hud-layer");
      this.titleOverlay = document.getElementById("title-overlay");
      this.pauseOverlay = document.getElementById("pause-overlay");
      this.endOverlay = document.getElementById("end-overlay");
      this.elCycle = document.getElementById("hud-cycle");
      this.elEnergy = document.getElementById("hud-energy");
      this.elScore = document.getElementById("hud-score");
      this.elBaseline = document.getElementById("hud-baseline");
      this.elDopamine = document.getElementById("hud-dopamine");
      this.elStabilityFill = document.getElementById("hud-stability-fill");
      this.elStabilityPct = document.getElementById("hud-stability-pct");
      this.elBanner = document.getElementById("status-banner");
      this.btnStart = document.getElementById("btn-start");
      this.btnMute = document.getElementById("btn-mute");
      this.btnPause = document.getElementById("btn-pause");
      this.btnResume = document.getElementById("btn-resume");
      this.btnPauseRestart = document.getElementById("btn-pause-restart");
      this.btnRestart = document.getElementById("btn-restart");
      this.endEyebrow = document.getElementById("end-eyebrow");
      this.endTitle = document.getElementById("end-title");
      this.endMessage = document.getElementById("end-message");
      this.endBaseline = document.getElementById("end-baseline");
      this.endScore = document.getElementById("end-score");
      this.endResisted = document.getElementById("end-resisted");
      this.endSpikes = document.getElementById("end-spikes");
      this.waveCanvas = document.getElementById("waveform-canvas");
      this.waveCtx = this.waveCanvas.getContext("2d");
      this.paletteBar = document.getElementById("palette-bar");
      this.buildPalette();
      this.bindControls();
      this.bindSimEvents();
      this.updateMuteIcon();
    }
    setSceneReady() {
      this.btnStart.disabled = false;
      this.btnStart.textContent = "Begin Reset";
    }
    buildPalette() {
      this.paletteBar.innerHTML = "";
      TOOL_ORDER.forEach((kind, idx) => {
        const def = NODE_DEFS[kind];
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `tool-btn${kind === "spike" ? " spike-btn" : ""}`;
        btn.style.setProperty("--tool-color", def.color);
        btn.dataset.tool = kind;
        btn.innerHTML = `
        <img class="tool-icon" src="${def.spriteUrl}" alt="${def.name}" />
        <div class="tool-meta">
          <span class="tool-name">${def.name}</span>
          <span class="tool-sub">${def.shortDesc}</span>
        </div>
        <span class="tool-cost">${kind === "spike" ? "+4\u26A1" : `${def.cost}\u26A1`}</span>
      `;
        btn.title = `${def.name} (${idx + 1}): ${def.shortDesc}`;
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          this.audio.unlockAndStartBgm();
          if (kind === "spike") {
            this.sim.triggerQuickSpike();
          } else {
            this.sim.selectTool(kind);
          }
        });
        this.paletteBar.appendChild(btn);
        this.toolButtons.set(kind, btn);
      });
    }
    bindControls() {
      const startAction = () => {
        if (this.btnStart.disabled) return;
        this.audio.unlockAndStartBgm();
        this.audio.play("ripple", { volume: 0.55 });
        this.sim.start();
      };
      this.btnStart.addEventListener("click", startAction);
      this.btnMute.addEventListener("click", () => {
        this.audio.toggleMute();
        this.updateMuteIcon();
      });
      this.btnPause.addEventListener("click", () => {
        if (this.sim.screen === "playing") this.sim.pause();
        else if (this.sim.screen === "paused") this.sim.resume();
      });
      this.btnResume.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.sim.resume();
      });
      const restartAction = () => {
        this.audio.unlockAndStartBgm();
        this.audio.play("ripple", { volume: 0.55 });
        this.sim.reset(false);
      };
      this.btnPauseRestart.addEventListener("click", restartAction);
      this.btnRestart.addEventListener("click", restartAction);
    }
    bindSimEvents() {
      this.sim.events.on("stormWarning", () => {
        this.showBanner("DOPAMINE STORM APPROACHING \u2014 Prepare to resist magenta lures!", "warning", 4200);
      });
      this.sim.events.on("stormStart", () => {
        this.showBanner("DOPAMINE STORM ACTIVE \u2014 Tap magenta crystals to Resist!", "storm", 6500);
      });
      this.sim.events.on("stormEnd", () => {
        this.showBanner("Storm Passed \u2014 Baseline receptors stabilizing.", "positive", 3e3);
      });
      this.sim.events.on("milestone", (p) => {
        if (p?.text) this.showBanner(p.text, "positive", 4200);
      });
      this.sim.events.on("spikeTriggered", () => {
        this.showBanner("ARTIFICIAL SPIKE \u2014 Instant energy, but receptor tolerance drops baseline!", "storm", 3600);
      });
      this.sim.events.on("stateChange", () => {
        this.sync();
      });
    }
    showBanner(text, tone = "neutral", durationMs = 3e3) {
      this.elBanner.textContent = text;
      this.elBanner.className = tone === "neutral" ? "visible" : `visible ${tone}`;
      if (this.bannerTimeout !== null) {
        window.clearTimeout(this.bannerTimeout);
      }
      this.bannerTimeout = window.setTimeout(() => {
        this.elBanner.classList.remove("visible");
        this.bannerTimeout = null;
      }, durationMs);
    }
    updateMuteIcon() {
      if (this.audio.isMuted()) {
        this.btnMute.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/></svg>`;
      } else {
        this.btnMute.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`;
      }
    }
    sync() {
      const st = this.sim.getPublicState();
      if (st.screen !== this.lastScreen) {
        this.lastScreen = st.screen;
        this.titleOverlay.classList.toggle("hidden", st.screen !== "title");
        this.pauseOverlay.classList.toggle("hidden", st.screen !== "paused");
        this.hudLayer.classList.toggle("hidden", st.screen === "title");
        const isEnd = st.screen === "victory" || st.screen === "gameover";
        this.endOverlay.classList.toggle("hidden", !isEnd);
        if (isEnd) {
          if (st.screen === "victory") {
            this.endEyebrow.textContent = "Receptor Sensitivity Restored";
            this.endTitle.textContent = "Receptor Reset!";
            this.endMessage.textContent = "Your balanced Rat Park environment and healthy routines rebuilt sustainable baseline joy\u2014making everyday life vivid again.";
          } else {
            this.endEyebrow.textContent = "Tolerance Overload";
            this.endTitle.textContent = "Baseline Gray-Out";
            this.endMessage.textContent = "Repeated artificial spikes numbed receptor sensitivity. Build Rat Park sanctuaries and Routines early to resist storms without crashing.";
          }
          this.endBaseline.textContent = `${st.baseline}%`;
          this.endScore.textContent = `${st.score}`;
          this.endResisted.textContent = `${st.stormsResisted}`;
          this.endSpikes.textContent = `${st.spikesTaken}`;
        }
      }
      this.elCycle.textContent = `${st.cycle}`;
      this.elEnergy.textContent = `${st.energy}/${SIM_CONFIG.MAX_ENERGY}`;
      this.elScore.textContent = `${st.score}`;
      this.elBaseline.textContent = `${st.baseline}%`;
      this.elDopamine.textContent = `${st.dopamine}%`;
      this.elStabilityFill.style.width = `${st.stabilityPct}%`;
      this.elStabilityPct.textContent = `${st.stabilityPct}%`;
      if (st.screen === "title") {
        this.gameContainer.style.filter = "saturate(1)";
      } else {
        let sat = 1;
        if (this.sim.baseline < 55) {
          sat = 0.16 + this.sim.baseline / 55 * 0.84;
        } else {
          sat = 1 + (this.sim.baseline - 55) / 45 * 0.16;
        }
        this.gameContainer.style.filter = `saturate(${sat.toFixed(2)})`;
      }
      for (const [kind, btn] of this.toolButtons.entries()) {
        const def = NODE_DEFS[kind];
        btn.classList.toggle("selected", st.selectedTool === kind);
        const affordable = kind === "spike" || this.sim.energy >= def.cost;
        btn.classList.toggle("unaffordable", !affordable);
      }
      this.drawWaveform();
    }
    drawWaveform() {
      const ctx = this.waveCtx;
      if (!ctx) return;
      const rect = this.waveCanvas.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.round(rect.width * dpr);
      const h = Math.round(rect.height * dpr);
      if (this.waveCanvas.width !== w || this.waveCanvas.height !== h) {
        this.waveCanvas.width = w;
        this.waveCanvas.height = h;
      }
      ctx.save();
      ctx.scale(dpr, dpr);
      const cw = rect.width;
      const ch = rect.height;
      ctx.clearRect(0, 0, cw, ch);
      ctx.strokeStyle = "rgba(38, 48, 61, 0.08)";
      ctx.lineWidth = 1;
      for (const pct of [25, 50]) {
        const y = ch - pct / 100 * (ch - 8) - 4;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(cw, y);
        ctx.stroke();
      }
      const goalY = ch - SIM_CONFIG.TARGET_BASELINE / 100 * (ch - 8) - 4;
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = "rgba(59, 155, 142, 0.55)";
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(0, goalY);
      ctx.lineTo(cw, goalY);
      ctx.stroke();
      ctx.restore();
      const samples = this.sim.waveHistory;
      if (samples.length < 2) {
        ctx.restore();
        return;
      }
      const stepX = cw / (SIM_CONFIG.WAVE_HISTORY_MAX - 1);
      const startX = cw - (samples.length - 1) * stepX;
      const mapY = (val) => ch - val / 100 * (ch - 10) - 5;
      ctx.beginPath();
      ctx.moveTo(startX, ch);
      for (let i = 0; i < samples.length; i++) {
        ctx.lineTo(startX + i * stepX, mapY(samples[i].baseline));
      }
      ctx.lineTo(startX + (samples.length - 1) * stepX, ch);
      ctx.closePath();
      const grad = ctx.createLinearGradient(0, 0, 0, ch);
      grad.addColorStop(0, "rgba(59, 155, 142, 0.28)");
      grad.addColorStop(1, "rgba(59, 155, 142, 0.02)");
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.beginPath();
      for (let i = 0; i < samples.length; i++) {
        const x = startX + i * stepX;
        const y = mapY(samples[i].dopamine);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = "#D93E87";
      ctx.lineWidth = 1.8;
      ctx.lineJoin = "round";
      ctx.stroke();
      ctx.beginPath();
      for (let i = 0; i < samples.length; i++) {
        const x = startX + i * stepX;
        const y = mapY(samples[i].baseline);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = "#2F8F83";
      ctx.lineWidth = 2.8;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.stroke();
      const last = samples[samples.length - 1];
      const headX = startX + (samples.length - 1) * stepX;
      ctx.fillStyle = "#D93E87";
      ctx.beginPath();
      ctx.arc(headX, mapY(last.dopamine), 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#2F8F83";
      ctx.beginPath();
      ctx.arc(headX, mapY(last.baseline), 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  };

  // src/scenes/ParkScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var ParkScene = class extends import_phaser.default.Scene {
    sim;
    audio;
    onReadyCallback;
    bgImage;
    networkGfx;
    slotGfx;
    rippleGfx;
    stormGfx;
    coreSprite;
    slotVisuals = [];
    ripples = [];
    badges = [];
    boardCx = 640;
    boardCy = 360;
    boardRadius = 210;
    slotDisplaySize = 72;
    resizeHandler;
    unbindSimListeners = [];
    constructor() {
      super({ key: "ParkScene" });
    }
    bindContext(sim, audio, onReady) {
      this.sim = sim;
      this.audio = audio;
      this.onReadyCallback = onReady;
    }
    preload() {
      this.load.image("park_bg", "assets/backgrounds/park_bg.png");
      this.load.image("core_hub", "assets/sprites/core_hub.png");
      this.load.image("node_social", "assets/sprites/node_social.png");
      this.load.image("node_mastery", "assets/sprites/node_mastery.png");
      this.load.image("node_ratpark", "assets/sprites/node_ratpark.png");
      this.load.image("node_routine", "assets/sprites/node_routine.png");
      this.load.image("node_spike", "assets/sprites/node_spike.png");
    }
    create() {
      this.ripples = [];
      this.badges = [];
      this.slotVisuals = [];
      this.bgImage = this.add.image(0, 0, "park_bg").setOrigin(0.5).setDepth(0);
      this.networkGfx = this.add.graphics().setDepth(2);
      this.slotGfx = this.add.graphics().setDepth(4);
      this.rippleGfx = this.add.graphics().setDepth(15);
      this.stormGfx = this.add.graphics().setDepth(18);
      this.coreSprite = this.add.image(0, 0, "core_hub").setOrigin(0.5).setDepth(8);
      for (const def of BOARD_SLOTS) {
        const sprite = this.add.image(0, 0, "node_social").setOrigin(0.5).setDepth(9).setVisible(false);
        const lureSprite = this.add.image(0, 0, "node_spike").setOrigin(0.5).setDepth(11).setVisible(false);
        const hitZone = this.add.zone(0, 0, 84, 84).setInteractive({ useHandCursor: true }).setDepth(12);
        const sv = {
          id: def.id,
          x: 0,
          y: 0,
          hitZone,
          sprite,
          lureSprite,
          hovered: false,
          popScale: 1
        };
        hitZone.on("pointerover", () => {
          sv.hovered = true;
        });
        hitZone.on("pointerout", () => {
          sv.hovered = false;
        });
        hitZone.on("pointerdown", () => {
          this.audio.unlockAndStartBgm();
          const ok = this.sim.interactSlot(sv.id);
          if (ok) {
            sv.popScale = 1.24;
          }
        });
        this.slotVisuals.push(sv);
      }
      this.layoutBoard(this.scale.width, this.scale.height);
      this.resizeHandler = (gameSize) => {
        this.layoutBoard(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.resizeHandler);
      this.attachSimEvents();
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
          this.resizeHandler = void 0;
        }
        for (const unsub of this.unbindSimListeners) unsub();
        this.unbindSimListeners = [];
      });
      if (this.onReadyCallback) {
        this.onReadyCallback();
      }
    }
    attachSimEvents() {
      const on = (ev, fn) => {
        this.sim.events.on(ev, fn);
        this.unbindSimListeners.push(() => this.sim.events.off(ev, fn));
      };
      on("ripple", (p) => {
        const pos = this.resolveEventPos(p?.slotId);
        const strength = p?.strength ?? 1;
        const color = p?.color ?? 3906446;
        this.spawnWaveformRipple(pos.x, pos.y, color, strength);
      });
      on("nodePlaced", (p) => {
        this.audio.play("place");
        if (p?.slotId !== void 0) {
          const sv = this.slotVisuals[p.slotId];
          if (sv) sv.popScale = 1.28;
          if (p.text) this.spawnFloatingBadge(sv.x, sv.y - 30, p.text, "#26303D");
        }
      });
      on("nodeHarvested", (p) => {
        this.audio.play("harvest");
        if (p?.slotId !== void 0) {
          const sv = this.slotVisuals[p.slotId];
          if (sv) sv.popScale = 1.2;
          if (p.text) this.spawnFloatingBadge(sv.x, sv.y - 28, p.text, "#2E7D5B");
        }
      });
      on("spikeTriggered", (p) => {
        this.audio.play("spike");
        const pos = this.resolveEventPos(p?.slotId);
        this.spawnWaveformRipple(pos.x, pos.y, NODE_DEFS.spike.hexColor, 1.85);
        if (p?.text) this.spawnFloatingBadge(pos.x, pos.y - 32, p.text, "#B02467");
        this.cameras.main.shake(180, 45e-4);
      });
      on("lureResisted", (p) => {
        this.audio.play("resist");
        const pos = this.resolveEventPos(p?.slotId);
        if (p?.text) this.spawnFloatingBadge(pos.x, pos.y - 28, p.text, "#2E7D5B");
      });
      on("lureDetonated", (p) => {
        this.audio.play("spike", { volume: 0.65 });
        const pos = this.resolveEventPos(p?.slotId);
        if (p?.text) this.spawnFloatingBadge(pos.x, pos.y - 28, p.text, "#B02467");
        this.cameras.main.shake(150, 4e-3);
      });
      on("shieldDeflect", (p) => {
        this.audio.play("ripple", { volume: 0.55 });
        const pos = this.resolveEventPos(p?.slotId);
        if (p?.text) this.spawnFloatingBadge(pos.x, pos.y - 30, p.text, "#3A6EA8");
      });
      on("stormWarning", () => {
        this.audio.play("storm_warn");
      });
      on("milestone", () => {
        this.audio.play("ripple", { volume: 0.8 });
      });
      on("victory", () => {
        this.audio.play("victory", { volume: 0.85 });
        this.spawnWaveformRipple(this.boardCx, this.boardCy, 3906446, 2.4);
      });
      on("burnout", () => {
        this.audio.play("burnout", { volume: 0.85 });
      });
    }
    resolveEventPos(slotId) {
      if (slotId !== void 0 && this.slotVisuals[slotId]) {
        return { x: this.slotVisuals[slotId].x, y: this.slotVisuals[slotId].y };
      }
      return { x: this.boardCx, y: this.boardCy };
    }
    spawnWaveformRipple(x, y, color, strength = 1) {
      const maxR = this.boardRadius * (0.75 + strength * 0.55);
      this.ripples.push({
        x,
        y,
        radius: 18,
        maxRadius: maxR,
        color,
        alpha: 0.78,
        lineWidth: 3.2,
        waveAmp: 4.5 * strength,
        waveFreq: 10
      });
      this.ripples.push({
        x,
        y,
        radius: 8,
        maxRadius: maxR * 0.72,
        color,
        alpha: 0.45,
        lineWidth: 1.8,
        waveAmp: 0,
        waveFreq: 0
      });
    }
    spawnFloatingBadge(x, y, label, color) {
      const textObj = this.add.text(x, y, label, {
        fontFamily: "SpaceMono, monospace",
        fontSize: "13px",
        fontStyle: "bold",
        color,
        backgroundColor: "rgba(254, 252, 248, 0.92)",
        padding: { x: 8, y: 4 }
      }).setOrigin(0.5).setDepth(25);
      this.badges.push({
        textObj,
        vy: -34,
        life: 0,
        maxLife: 1.35
      });
    }
    layoutBoard(w, h) {
      if (!this.bgImage) return;
      const bgScale = Math.max(w / 2048, h / 1024);
      this.bgImage.setPosition(w / 2, h / 2).setScale(bgScale);
      const isShortLandscape = h < 460;
      const topSafe = isShortLandscape ? 92 : h < 620 ? 124 : 138;
      const bottomSafe = isShortLandscape ? 64 : 88;
      const availH = Math.max(160, h - topSafe - bottomSafe);
      const availW = Math.max(240, w - 40);
      this.boardCx = w / 2;
      this.boardCy = topSafe + availH / 2;
      this.boardRadius = Math.min(availW * 0.44, availH * 0.46, 265);
      this.slotDisplaySize = import_phaser.default.Math.Clamp(this.boardRadius * 0.33, 44, 78);
      const coreScale = this.slotDisplaySize * 1.15 / 256;
      this.coreSprite.setPosition(this.boardCx, this.boardCy).setScale(coreScale);
      for (const def of BOARD_SLOTS) {
        const sv = this.slotVisuals[def.id];
        sv.x = this.boardCx + def.nx * this.boardRadius;
        sv.y = this.boardCy + def.ny * this.boardRadius;
        sv.sprite.setPosition(sv.x, sv.y);
        sv.lureSprite.setPosition(sv.x, sv.y);
        sv.hitZone.setPosition(sv.x, sv.y);
        sv.hitZone.setSize(this.slotDisplaySize * 1.15, this.slotDisplaySize * 1.15);
      }
    }
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.05);
      const t = this.sim.elapsed;
      const coreBreath = 1 + Math.sin(t * 2.1) * 0.025;
      const baseCoreScale = this.slotDisplaySize * 1.15 / 256;
      this.coreSprite.setScale(baseCoreScale * coreBreath);
      this.coreSprite.rotation = t * 0.14;
      this.drawNetworkAndAuras(t);
      this.drawSlotsAndEntities(dt, t);
      this.drawRipples(dt);
      this.drawStormOverlay(t);
      this.updateBadges(dt);
    }
    drawNetworkAndAuras(t) {
      const g = this.networkGfx;
      g.clear();
      g.lineStyle(1.5, 3161678, 0.09);
      g.strokeCircle(this.boardCx, this.boardCy, this.boardRadius * 0.46);
      g.strokeCircle(this.boardCx, this.boardCy, this.boardRadius * 0.88);
      for (let i = 0; i < 6; i++) {
        const sv = this.slotVisuals[i];
        const slot = this.sim.slots[i];
        g.lineStyle(slot.kind ? 2 : 1.2, slot.kind ? 3906446 : 3161678, slot.kind ? 0.28 : 0.08);
        g.lineBetween(this.boardCx, this.boardCy, sv.x, sv.y);
      }
      for (const def of BOARD_SLOTS) {
        const a = this.slotVisuals[def.id];
        const sa = this.sim.slots[def.id];
        for (const nId of def.neighbors) {
          if (nId < def.id) continue;
          const b = this.slotVisuals[nId];
          const sb = this.sim.slots[nId];
          const hasSynergy = sa.kind !== null && sb.kind !== null && (sa.kind !== sb.kind || sa.kind === "social");
          if (hasSynergy) {
            const pulse = 0.42 + 0.18 * Math.sin(t * 3.4 + def.id);
            g.lineStyle(3.5, 5220481, pulse);
            g.lineBetween(a.x, a.y, b.x, b.y);
          } else {
            g.lineStyle(1.25, 3161678, 0.09);
            g.lineBetween(a.x, a.y, b.x, b.y);
          }
        }
      }
      for (const sv of this.slotVisuals) {
        const slot = this.sim.slots[sv.id];
        if (slot.kind === "ratpark") {
          const auraR = this.boardRadius * 0.56 + Math.sin(t * 2 + sv.id) * 4;
          g.fillStyle(5606609, 0.08);
          g.fillCircle(sv.x, sv.y, auraR);
          g.lineStyle(1.8, 5606609, 0.28);
          g.strokeCircle(sv.x, sv.y, auraR);
        }
      }
      const coreRingR = this.slotDisplaySize * 0.66;
      g.lineStyle(4, 3161678, 0.12);
      g.strokeCircle(this.boardCx, this.boardCy, coreRingR);
      const baseAngle = this.sim.baseline / 100 * Math.PI * 2;
      g.lineStyle(4.5, this.sim.baseline >= SIM_CONFIG.TARGET_BASELINE ? 3116931 : 5606609, 0.85);
      g.beginPath();
      g.arc(
        this.boardCx,
        this.boardCy,
        coreRingR,
        -Math.PI / 2,
        -Math.PI / 2 + baseAngle,
        false
      );
      g.strokePath();
    }
    drawSlotsAndEntities(dt, t) {
      const g = this.slotGfx;
      g.clear();
      const baseNodeScale = this.slotDisplaySize / 256;
      const padR = this.slotDisplaySize * 0.48;
      for (const sv of this.slotVisuals) {
        const slot = this.sim.slots[sv.id];
        sv.popScale += (1 - sv.popScale) * Math.min(1, dt * 10);
        if (!slot.kind && !slot.lure) {
          const hoverBoost = sv.hovered && this.sim.screen === "playing" ? 1 : 0;
          g.fillStyle(16579060, hoverBoost ? 0.96 : 0.78);
          g.fillCircle(sv.x, sv.y, padR);
          const selColor = NODE_DEFS[this.sim.selectedTool].hexColor;
          g.lineStyle(hoverBoost ? 2.8 : 1.6, hoverBoost ? selColor : 3161678, hoverBoost ? 0.85 : 0.2);
          g.strokeCircle(sv.x, sv.y, padR);
          const plus = padR * 0.24;
          g.lineStyle(1.8, hoverBoost ? selColor : 6056826, hoverBoost ? 0.85 : 0.35);
          g.lineBetween(sv.x - plus, sv.y, sv.x + plus, sv.y);
          g.lineBetween(sv.x, sv.y - plus, sv.x, sv.y + plus);
          sv.sprite.setVisible(false);
        } else if (slot.kind) {
          const def = NODE_DEFS[slot.kind];
          g.fillStyle(2502717, 0.11);
          g.fillCircle(sv.x, sv.y + 4, padR * 1.02);
          if (slot.shielded && slot.kind !== "ratpark") {
            g.lineStyle(2.2, 5606609, 0.55);
            g.strokeCircle(sv.x, sv.y, padR * 1.12);
          }
          if (slot.pulseReady) {
            const pulseR = padR * (1.16 + Math.sin(t * 6 + sv.id) * 0.08);
            g.lineStyle(3.2, def.hexColor, 0.85);
            g.strokeCircle(sv.x, sv.y, pulseR);
          }
          sv.sprite.setTexture(def.spriteKey);
          sv.sprite.setVisible(true);
          const breath = 1 + Math.sin(t * 2.5 + sv.id) * 0.025;
          const hoverScale = sv.hovered && slot.pulseReady ? 1.08 : 1;
          sv.sprite.setScale(baseNodeScale * sv.popScale * breath * hoverScale);
        } else {
          sv.sprite.setVisible(false);
        }
        if (slot.lure) {
          const frac = Math.max(0, slot.lure.timeLeft / slot.lure.maxTime);
          const jitter = 1 + Math.sin(t * 14 + sv.id) * 0.06;
          sv.lureSprite.setVisible(true);
          sv.lureSprite.setScale(baseNodeScale * 1.06 * jitter * (sv.hovered ? 1.1 : 1));
          sv.lureSprite.rotation = Math.sin(t * 6 + sv.id) * 0.16;
          g.lineStyle(4, 14237319, 0.88);
          g.beginPath();
          g.arc(
            sv.x,
            sv.y,
            padR * 1.18,
            -Math.PI / 2,
            -Math.PI / 2 + frac * Math.PI * 2,
            false
          );
          g.strokePath();
        } else {
          sv.lureSprite.setVisible(false);
        }
      }
    }
    drawRipples(dt) {
      const g = this.rippleGfx;
      g.clear();
      for (let i = this.ripples.length - 1; i >= 0; i--) {
        const r = this.ripples[i];
        r.radius += (r.maxRadius - r.radius) * Math.min(1, dt * 3.4) + 75 * dt;
        const progress = r.radius / r.maxRadius;
        const alpha = r.alpha * Math.max(0, 1 - progress);
        if (progress >= 1 || alpha <= 0.01) {
          this.ripples.splice(i, 1);
          continue;
        }
        g.lineStyle(r.lineWidth * (1 - progress * 0.5), r.color, alpha);
        if (r.waveAmp > 0.2) {
          const segs = 48;
          g.beginPath();
          for (let s = 0; s <= segs; s++) {
            const ang = s / segs * Math.PI * 2;
            const mod = Math.sin(ang * r.waveFreq + r.radius * 0.06) * r.waveAmp * (1 - progress);
            const px = r.x + Math.cos(ang) * (r.radius + mod);
            const py = r.y + Math.sin(ang) * (r.radius + mod);
            if (s === 0) g.moveTo(px, py);
            else g.lineTo(px, py);
          }
          g.closePath();
          g.strokePath();
        } else {
          g.strokeCircle(r.x, r.y, r.radius);
        }
      }
    }
    drawStormOverlay(t) {
      const g = this.stormGfx;
      g.clear();
      if (this.sim.storm.phase !== "active" || this.sim.screen !== "playing") return;
      const w = this.scale.width;
      const h = this.scale.height;
      g.lineStyle(2, 14237319, 0.16);
      for (let k = 0; k < 3; k++) {
        const yBase = (t * 95 + k * (h / 3)) % (h + 60) - 30;
        g.beginPath();
        for (let x = 0; x <= w; x += 28) {
          const y = yBase + Math.sin(x * 0.025 + t * 5 + k) * 14;
          if (x === 0) g.moveTo(x, y);
          else g.lineTo(x, y);
        }
        g.strokePath();
      }
    }
    updateBadges(dt) {
      for (let i = this.badges.length - 1; i >= 0; i--) {
        const b = this.badges[i];
        b.life += dt;
        b.textObj.y += b.vy * dt;
        const frac = b.life / b.maxLife;
        b.textObj.setAlpha(Math.max(0, 1 - frac * frac));
        if (b.life >= b.maxLife) {
          b.textObj.destroy();
          this.badges.splice(i, 1);
        }
      }
    }
  };

  // src/main.ts
  async function boot() {
    if (document.fonts && document.fonts.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    const sim = new ReceptorSimulation();
    const audio = new AudioController();
    void audio.preload();
    const hud = new HudController(sim, audio);
    const parkScene = new ParkScene();
    parkScene.bindContext(sim, audio, () => {
      hud.setSceneReady();
      hud.sync();
    });
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      backgroundColor: "#F7F3EC",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        width: window.innerWidth,
        height: window.innerHeight
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [parkScene]
    });
    game.events.once("ready", () => {
      const canvas = game.canvas;
      if (canvas) {
        canvas.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
        });
      }
    });
    game.events.on("step", (_time, delta) => {
      sim.step(delta / 1e3);
      hud.sync();
    });
    window.addEventListener("keydown", (e) => {
      if (e.key >= "1" && e.key <= "5") {
        const idx = Number(e.key) - 1;
        const kind = TOOL_ORDER[idx];
        if (kind) {
          audio.unlockAndStartBgm();
          if (kind === "spike") sim.triggerQuickSpike();
          else sim.selectTool(kind);
        }
      } else if (e.key === "p" || e.key === "P" || e.key === "Escape") {
        if (sim.screen === "playing") sim.pause();
        else if (sim.screen === "paused") sim.resume();
      } else if (e.key === "m" || e.key === "M") {
        audio.toggleMute();
      } else if ((e.key === "Enter" || e.key === " ") && sim.screen === "title") {
        audio.unlockAndStartBgm();
        sim.start();
      }
    });
    window.game = {
      get state() {
        return sim.getPublicState();
      },
      sim(seconds) {
        const steps = Math.max(1, Math.ceil(seconds / 0.05));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          sim.step(dt);
        }
        hud.sync();
      },
      pause() {
        sim.pause();
      },
      resume() {
        sim.resume();
      },
      start() {
        sim.start();
      },
      restart() {
        sim.reset(false);
      },
      selectTool(kind) {
        sim.selectTool(kind);
      },
      interactSlot(slotId) {
        const res = sim.interactSlot(slotId);
        hud.sync();
        return res;
      },
      triggerQuickSpike() {
        sim.triggerQuickSpike();
        hud.sync();
      }
    };
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLThFNk4wUC9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi9zcmMvY29uZmlnLnRzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5tanMiLCAiLi4vc3JjL3NpbXVsYXRpb24udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvaHVkLnRzIiwgIi4uL3NyYy9zY2VuZXMvUGFya1NjZW5lLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgIid1c2Ugc3RyaWN0JztcblxudmFyIGhhcyA9IE9iamVjdC5wcm90b3R5cGUuaGFzT3duUHJvcGVydHlcbiAgLCBwcmVmaXggPSAnfic7XG5cbi8qKlxuICogQ29uc3RydWN0b3IgdG8gY3JlYXRlIGEgc3RvcmFnZSBmb3Igb3VyIGBFRWAgb2JqZWN0cy5cbiAqIEFuIGBFdmVudHNgIGluc3RhbmNlIGlzIGEgcGxhaW4gb2JqZWN0IHdob3NlIHByb3BlcnRpZXMgYXJlIGV2ZW50IG5hbWVzLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRXZlbnRzKCkge31cblxuLy9cbi8vIFdlIHRyeSB0byBub3QgaW5oZXJpdCBmcm9tIGBPYmplY3QucHJvdG90eXBlYC4gSW4gc29tZSBlbmdpbmVzIGNyZWF0aW5nIGFuXG4vLyBpbnN0YW5jZSBpbiB0aGlzIHdheSBpcyBmYXN0ZXIgdGhhbiBjYWxsaW5nIGBPYmplY3QuY3JlYXRlKG51bGwpYCBkaXJlY3RseS5cbi8vIElmIGBPYmplY3QuY3JlYXRlKG51bGwpYCBpcyBub3Qgc3VwcG9ydGVkIHdlIHByZWZpeCB0aGUgZXZlbnQgbmFtZXMgd2l0aCBhXG4vLyBjaGFyYWN0ZXIgdG8gbWFrZSBzdXJlIHRoYXQgdGhlIGJ1aWx0LWluIG9iamVjdCBwcm9wZXJ0aWVzIGFyZSBub3Rcbi8vIG92ZXJyaWRkZW4gb3IgdXNlZCBhcyBhbiBhdHRhY2sgdmVjdG9yLlxuLy9cbmlmIChPYmplY3QuY3JlYXRlKSB7XG4gIEV2ZW50cy5wcm90b3R5cGUgPSBPYmplY3QuY3JlYXRlKG51bGwpO1xuXG4gIC8vXG4gIC8vIFRoaXMgaGFjayBpcyBuZWVkZWQgYmVjYXVzZSB0aGUgYF9fcHJvdG9fX2AgcHJvcGVydHkgaXMgc3RpbGwgaW5oZXJpdGVkIGluXG4gIC8vIHNvbWUgb2xkIGJyb3dzZXJzIGxpa2UgQW5kcm9pZCA0LCBpUGhvbmUgNS4xLCBPcGVyYSAxMSBhbmQgU2FmYXJpIDUuXG4gIC8vXG4gIGlmICghbmV3IEV2ZW50cygpLl9fcHJvdG9fXykgcHJlZml4ID0gZmFsc2U7XG59XG5cbi8qKlxuICogUmVwcmVzZW50YXRpb24gb2YgYSBzaW5nbGUgZXZlbnQgbGlzdGVuZXIuXG4gKlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gW29uY2U9ZmFsc2VdIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEVFKGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHRoaXMuZm4gPSBmbjtcbiAgdGhpcy5jb250ZXh0ID0gY29udGV4dDtcbiAgdGhpcy5vbmNlID0gb25jZSB8fCBmYWxzZTtcbn1cblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn1cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGFkZExpc3RlbmVyKGVtaXR0ZXIsIGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICBpZiAodHlwZW9mIGZuICE9PSAnZnVuY3Rpb24nKSB7XG4gICAgdGhyb3cgbmV3IFR5cGVFcnJvcignVGhlIGxpc3RlbmVyIG11c3QgYmUgYSBmdW5jdGlvbicpO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVyID0gbmV3IEVFKGZuLCBjb250ZXh0IHx8IGVtaXR0ZXIsIG9uY2UpXG4gICAgLCBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0pIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gbGlzdGVuZXIsIGVtaXR0ZXIuX2V2ZW50c0NvdW50Kys7XG4gIGVsc2UgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XS5mbikgZW1pdHRlci5fZXZlbnRzW2V2dF0ucHVzaChsaXN0ZW5lcik7XG4gIGVsc2UgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBbZW1pdHRlci5fZXZlbnRzW2V2dF0sIGxpc3RlbmVyXTtcblxuICByZXR1cm4gZW1pdHRlcjtcbn1cblxuLyoqXG4gKiBDbGVhciBldmVudCBieSBuYW1lLlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZ0IFRoZSBFdmVudCBuYW1lLlxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gY2xlYXJFdmVudChlbWl0dGVyLCBldnQpIHtcbiAgaWYgKC0tZW1pdHRlci5fZXZlbnRzQ291bnQgPT09IDApIGVtaXR0ZXIuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgZWxzZSBkZWxldGUgZW1pdHRlci5fZXZlbnRzW2V2dF07XG59XG5cbi8qKlxuICogTWluaW1hbCBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UgdGhhdCBpcyBtb2xkZWQgYWdhaW5zdCB0aGUgTm9kZS5qc1xuICogYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHB1YmxpY1xuICovXG5mdW5jdGlvbiBFdmVudEVtaXR0ZXIoKSB7XG4gIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xufVxuXG4vKipcbiAqIFJldHVybiBhbiBhcnJheSBsaXN0aW5nIHRoZSBldmVudHMgZm9yIHdoaWNoIHRoZSBlbWl0dGVyIGhhcyByZWdpc3RlcmVkXG4gKiBsaXN0ZW5lcnMuXG4gKlxuICogQHJldHVybnMge0FycmF5fVxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmV2ZW50TmFtZXMgPSBmdW5jdGlvbiBldmVudE5hbWVzKCkge1xuICB2YXIgbmFtZXMgPSBbXVxuICAgICwgZXZlbnRzXG4gICAgLCBuYW1lO1xuXG4gIGlmICh0aGlzLl9ldmVudHNDb3VudCA9PT0gMCkgcmV0dXJuIG5hbWVzO1xuXG4gIGZvciAobmFtZSBpbiAoZXZlbnRzID0gdGhpcy5fZXZlbnRzKSkge1xuICAgIGlmIChoYXMuY2FsbChldmVudHMsIG5hbWUpKSBuYW1lcy5wdXNoKHByZWZpeCA/IG5hbWUuc2xpY2UoMSkgOiBuYW1lKTtcbiAgfVxuXG4gIGlmIChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKSB7XG4gICAgcmV0dXJuIG5hbWVzLmNvbmNhdChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKGV2ZW50cykpO1xuICB9XG5cbiAgcmV0dXJuIG5hbWVzO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtBcnJheX0gVGhlIHJlZ2lzdGVyZWQgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVycyA9IGZ1bmN0aW9uIGxpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgaGFuZGxlcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWhhbmRsZXJzKSByZXR1cm4gW107XG4gIGlmIChoYW5kbGVycy5mbikgcmV0dXJuIFtoYW5kbGVycy5mbl07XG5cbiAgZm9yICh2YXIgaSA9IDAsIGwgPSBoYW5kbGVycy5sZW5ndGgsIGVlID0gbmV3IEFycmF5KGwpOyBpIDwgbDsgaSsrKSB7XG4gICAgZWVbaV0gPSBoYW5kbGVyc1tpXS5mbjtcbiAgfVxuXG4gIHJldHVybiBlZTtcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBudW1iZXIgb2YgbGlzdGVuZXJzIGxpc3RlbmluZyB0byBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtOdW1iZXJ9IFRoZSBudW1iZXIgb2YgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVyQ291bnQgPSBmdW5jdGlvbiBsaXN0ZW5lckNvdW50KGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWxpc3RlbmVycykgcmV0dXJuIDA7XG4gIGlmIChsaXN0ZW5lcnMuZm4pIHJldHVybiAxO1xuICByZXR1cm4gbGlzdGVuZXJzLmxlbmd0aDtcbn07XG5cbi8qKlxuICogQ2FsbHMgZWFjaCBvZiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0Jvb2xlYW59IGB0cnVlYCBpZiB0aGUgZXZlbnQgaGFkIGxpc3RlbmVycywgZWxzZSBgZmFsc2VgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmVtaXQgPSBmdW5jdGlvbiBlbWl0KGV2ZW50LCBhMSwgYTIsIGEzLCBhNCwgYTUpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIGZhbHNlO1xuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XVxuICAgICwgbGVuID0gYXJndW1lbnRzLmxlbmd0aFxuICAgICwgYXJnc1xuICAgICwgaTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKGxpc3RlbmVycy5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnMuZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgY2FzZSAxOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQpLCB0cnVlO1xuICAgICAgY2FzZSAyOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExKSwgdHJ1ZTtcbiAgICAgIGNhc2UgMzogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIpLCB0cnVlO1xuICAgICAgY2FzZSA0OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMpLCB0cnVlO1xuICAgICAgY2FzZSA1OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgNjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCwgYTUpLCB0cnVlO1xuICAgIH1cblxuICAgIGZvciAoaSA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaSA8IGxlbjsgaSsrKSB7XG4gICAgICBhcmdzW2kgLSAxXSA9IGFyZ3VtZW50c1tpXTtcbiAgICB9XG5cbiAgICBsaXN0ZW5lcnMuZm4uYXBwbHkobGlzdGVuZXJzLmNvbnRleHQsIGFyZ3MpO1xuICB9IGVsc2Uge1xuICAgIHZhciBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoXG4gICAgICAsIGo7XG5cbiAgICBmb3IgKGkgPSAwOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChsaXN0ZW5lcnNbaV0ub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzW2ldLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgICBjYXNlIDE6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0KTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMjogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMzogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMik7IGJyZWFrO1xuICAgICAgICBjYXNlIDQ6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIsIGEzKTsgYnJlYWs7XG4gICAgICAgIGRlZmF1bHQ6XG4gICAgICAgICAgaWYgKCFhcmdzKSBmb3IgKGogPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGogPCBsZW47IGorKykge1xuICAgICAgICAgICAgYXJnc1tqIC0gMV0gPSBhcmd1bWVudHNbal07XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgbGlzdGVuZXJzW2ldLmZuLmFwcGx5KGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhcmdzKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICByZXR1cm4gdHJ1ZTtcbn07XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub24gPSBmdW5jdGlvbiBvbihldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgZmFsc2UpO1xufTtcblxuLyoqXG4gKiBBZGQgYSBvbmUtdGltZSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbmNlID0gZnVuY3Rpb24gb25jZShldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgdHJ1ZSk7XG59O1xuXG4vKipcbiAqIFJlbW92ZSB0aGUgbGlzdGVuZXJzIG9mIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IG1hdGNoIHRoaXMgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IGhhdmUgdGhpcyBjb250ZXh0LlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIE9ubHkgcmVtb3ZlIG9uZS10aW1lIGxpc3RlbmVycy5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lciA9IGZ1bmN0aW9uIHJlbW92ZUxpc3RlbmVyKGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gdGhpcztcbiAgaWYgKCFmbikge1xuICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICByZXR1cm4gdGhpcztcbiAgfVxuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKFxuICAgICAgbGlzdGVuZXJzLmZuID09PSBmbiAmJlxuICAgICAgKCFvbmNlIHx8IGxpc3RlbmVycy5vbmNlKSAmJlxuICAgICAgKCFjb250ZXh0IHx8IGxpc3RlbmVycy5jb250ZXh0ID09PSBjb250ZXh0KVxuICAgICkge1xuICAgICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIH1cbiAgfSBlbHNlIHtcbiAgICBmb3IgKHZhciBpID0gMCwgZXZlbnRzID0gW10sIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGg7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKFxuICAgICAgICBsaXN0ZW5lcnNbaV0uZm4gIT09IGZuIHx8XG4gICAgICAgIChvbmNlICYmICFsaXN0ZW5lcnNbaV0ub25jZSkgfHxcbiAgICAgICAgKGNvbnRleHQgJiYgbGlzdGVuZXJzW2ldLmNvbnRleHQgIT09IGNvbnRleHQpXG4gICAgICApIHtcbiAgICAgICAgZXZlbnRzLnB1c2gobGlzdGVuZXJzW2ldKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvL1xuICAgIC8vIFJlc2V0IHRoZSBhcnJheSwgb3IgcmVtb3ZlIGl0IGNvbXBsZXRlbHkgaWYgd2UgaGF2ZSBubyBtb3JlIGxpc3RlbmVycy5cbiAgICAvL1xuICAgIGlmIChldmVudHMubGVuZ3RoKSB0aGlzLl9ldmVudHNbZXZ0XSA9IGV2ZW50cy5sZW5ndGggPT09IDEgPyBldmVudHNbMF0gOiBldmVudHM7XG4gICAgZWxzZSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8qKlxuICogUmVtb3ZlIGFsbCBsaXN0ZW5lcnMsIG9yIHRob3NlIG9mIHRoZSBzcGVjaWZpZWQgZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IFtldmVudF0gVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlQWxsTGlzdGVuZXJzID0gZnVuY3Rpb24gcmVtb3ZlQWxsTGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQ7XG5cbiAgaWYgKGV2ZW50KSB7XG4gICAgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcbiAgICBpZiAodGhpcy5fZXZlbnRzW2V2dF0pIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfSBlbHNlIHtcbiAgICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gICAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vL1xuLy8gQWxpYXMgbWV0aG9kcyBuYW1lcyBiZWNhdXNlIHBlb3BsZSByb2xsIGxpa2UgdGhhdC5cbi8vXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9mZiA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXI7XG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmFkZExpc3RlbmVyID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgcHJlZml4LlxuLy9cbkV2ZW50RW1pdHRlci5wcmVmaXhlZCA9IHByZWZpeDtcblxuLy9cbi8vIEFsbG93IGBFdmVudEVtaXR0ZXJgIHRvIGJlIGltcG9ydGVkIGFzIG1vZHVsZSBuYW1lc3BhY2UuXG4vL1xuRXZlbnRFbWl0dGVyLkV2ZW50RW1pdHRlciA9IEV2ZW50RW1pdHRlcjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgbW9kdWxlLlxuLy9cbmlmICgndW5kZWZpbmVkJyAhPT0gdHlwZW9mIG1vZHVsZSkge1xuICBtb2R1bGUuZXhwb3J0cyA9IEV2ZW50RW1pdHRlcjtcbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBUT09MX09SREVSIH0gZnJvbSAnLi9jb25maWcnO1xuaW1wb3J0IHsgUmVjZXB0b3JTaW11bGF0aW9uIH0gZnJvbSAnLi9zaW11bGF0aW9uJztcbmltcG9ydCB7IEF1ZGlvQ29udHJvbGxlciB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgSHVkQ29udHJvbGxlciB9IGZyb20gJy4vaHVkJztcbmltcG9ydCB7IFBhcmtTY2VuZSB9IGZyb20gJy4vc2NlbmVzL1BhcmtTY2VuZSc7XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3QoKTogUHJvbWlzZTx2b2lkPiB7XG4gIC8vIEVuc3VyZSBvZmZsaW5lIE9GTCBmb250cyBhcmUgcmVhZHkgYmVmb3JlIHJlbmRlcmluZyBDYW52YXMvV2ViR0wgdHlwb2dyYXBoeVxuICBpZiAoZG9jdW1lbnQuZm9udHMgJiYgZG9jdW1lbnQuZm9udHMucmVhZHkpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBpZ25vcmVcbiAgICB9XG4gIH1cblxuICBjb25zdCBzaW0gPSBuZXcgUmVjZXB0b3JTaW11bGF0aW9uKCk7XG4gIGNvbnN0IGF1ZGlvID0gbmV3IEF1ZGlvQ29udHJvbGxlcigpO1xuICB2b2lkIGF1ZGlvLnByZWxvYWQoKTtcblxuICBjb25zdCBodWQgPSBuZXcgSHVkQ29udHJvbGxlcihzaW0sIGF1ZGlvKTtcbiAgY29uc3QgcGFya1NjZW5lID0gbmV3IFBhcmtTY2VuZSgpO1xuICBwYXJrU2NlbmUuYmluZENvbnRleHQoc2ltLCBhdWRpbywgKCkgPT4ge1xuICAgIGh1ZC5zZXRTY2VuZVJlYWR5KCk7XG4gICAgaHVkLnN5bmMoKTtcbiAgfSk7XG5cbiAgY29uc3QgZ2FtZSA9IG5ldyBQaGFzZXIuR2FtZSh7XG4gICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgcGFyZW50OiAnZ2FtZS1jb250YWluZXInLFxuICAgIGJhY2tncm91bmRDb2xvcjogJyNGN0YzRUMnLFxuICAgIHNjYWxlOiB7XG4gICAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoLFxuICAgICAgaGVpZ2h0OiB3aW5kb3cuaW5uZXJIZWlnaHQsXG4gICAgfSxcbiAgICByZW5kZXI6IHtcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICB9LFxuICAgIHNjZW5lOiBbcGFya1NjZW5lXSxcbiAgfSk7XG5cbiAgLy8gSGFuZGxlIFdlYkdMIGNvbnRleHQgbG9zcyBncmFjZWZ1bGx5XG4gIGdhbWUuZXZlbnRzLm9uY2UoJ3JlYWR5JywgKCkgPT4ge1xuICAgIGNvbnN0IGNhbnZhcyA9IGdhbWUuY2FudmFzO1xuICAgIGlmIChjYW52YXMpIHtcbiAgICAgIGNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgfSk7XG4gICAgfVxuICB9KTtcblxuICAvLyBNYWluIHNpbXVsYXRpb24gJiBIVUQgc3luYyBsb29wIHRpZWQgdG8gUGhhc2VyJ3Mgc3RlcFxuICBnYW1lLmV2ZW50cy5vbignc3RlcCcsIChfdGltZTogbnVtYmVyLCBkZWx0YTogbnVtYmVyKSA9PiB7XG4gICAgc2ltLnN0ZXAoZGVsdGEgLyAxMDAwKTtcbiAgICBodWQuc3luYygpO1xuICB9KTtcblxuICAvLyBLZXlib2FyZCBzaG9ydGN1dHMgKDEtNSB0b29scywgUC9Fc2NhcGUgcGF1c2UsIE0gbXV0ZSwgRW50ZXIvU3BhY2Ugc3RhcnQpXG4gIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICBpZiAoZS5rZXkgPj0gJzEnICYmIGUua2V5IDw9ICc1Jykge1xuICAgICAgY29uc3QgaWR4ID0gTnVtYmVyKGUua2V5KSAtIDE7XG4gICAgICBjb25zdCBraW5kID0gVE9PTF9PUkRFUltpZHhdO1xuICAgICAgaWYgKGtpbmQpIHtcbiAgICAgICAgYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgaWYgKGtpbmQgPT09ICdzcGlrZScpIHNpbS50cmlnZ2VyUXVpY2tTcGlrZSgpO1xuICAgICAgICBlbHNlIHNpbS5zZWxlY3RUb29sKGtpbmQpO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdwJyB8fCBlLmtleSA9PT0gJ1AnIHx8IGUua2V5ID09PSAnRXNjYXBlJykge1xuICAgICAgaWYgKHNpbS5zY3JlZW4gPT09ICdwbGF5aW5nJykgc2ltLnBhdXNlKCk7XG4gICAgICBlbHNlIGlmIChzaW0uc2NyZWVuID09PSAncGF1c2VkJykgc2ltLnJlc3VtZSgpO1xuICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdtJyB8fCBlLmtleSA9PT0gJ00nKSB7XG4gICAgICBhdWRpby50b2dnbGVNdXRlKCk7XG4gICAgfSBlbHNlIGlmICgoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykgJiYgc2ltLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHNpbS5zdGFydCgpO1xuICAgIH1cbiAgfSk7XG5cbiAgLy8gRXhwb3NlIGRldGVybWluaXN0aWMgd2luZG93LmdhbWUgaGFuZGxlIGZvciBwbGF5dGVzdGluZyAmIGluc3BlY3Rpb25cbiAgd2luZG93LmdhbWUgPSB7XG4gICAgZ2V0IHN0YXRlKCkge1xuICAgICAgcmV0dXJuIHNpbS5nZXRQdWJsaWNTdGF0ZSgpO1xuICAgIH0sXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLmNlaWwoc2Vjb25kcyAvIDAuMDUpKTtcbiAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgIHNpbS5zdGVwKGR0KTtcbiAgICAgIH1cbiAgICAgIGh1ZC5zeW5jKCk7XG4gICAgfSxcbiAgICBwYXVzZSgpIHtcbiAgICAgIHNpbS5wYXVzZSgpO1xuICAgIH0sXG4gICAgcmVzdW1lKCkge1xuICAgICAgc2ltLnJlc3VtZSgpO1xuICAgIH0sXG4gICAgc3RhcnQoKSB7XG4gICAgICBzaW0uc3RhcnQoKTtcbiAgICB9LFxuICAgIHJlc3RhcnQoKSB7XG4gICAgICBzaW0ucmVzZXQoZmFsc2UpO1xuICAgIH0sXG4gICAgc2VsZWN0VG9vbChraW5kKSB7XG4gICAgICBzaW0uc2VsZWN0VG9vbChraW5kKTtcbiAgICB9LFxuICAgIGludGVyYWN0U2xvdChzbG90SWQ6IG51bWJlcikge1xuICAgICAgY29uc3QgcmVzID0gc2ltLmludGVyYWN0U2xvdChzbG90SWQpO1xuICAgICAgaHVkLnN5bmMoKTtcbiAgICAgIHJldHVybiByZXM7XG4gICAgfSxcbiAgICB0cmlnZ2VyUXVpY2tTcGlrZSgpIHtcbiAgICAgIHNpbS50cmlnZ2VyUXVpY2tTcGlrZSgpO1xuICAgICAgaHVkLnN5bmMoKTtcbiAgICB9LFxuICB9O1xufVxuXG52b2lkIGJvb3QoKTtcbiIsICJpbXBvcnQgeyBOb2RlRGVmaW5pdGlvbiwgTm9kZUtpbmQsIFNsb3REZWZpbml0aW9uIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBTSU1fQ09ORklHID0ge1xuICBJTklUSUFMX0JBU0VMSU5FOiAzOCxcbiAgSU5JVElBTF9ET1BBTUlORTogNDIsXG4gIElOSVRJQUxfRU5FUkdZOiA2LFxuICBNQVhfRU5FUkdZOiAxMixcbiAgUEFTU0lWRV9FTkVSR1lfUEVSX1NFQzogMC4zMixcbiAgVEFSR0VUX0JBU0VMSU5FOiA4MCxcbiAgU1RBQklMSVRZX0dPQUxfU0VDT05EUzogMTIsXG4gIENZQ0xFX0RVUkFUSU9OX1NFQ09ORFM6IDE4LFxuICBTVE9STV9DQUxNX0RVUkFUSU9OOiAyMCxcbiAgU1RPUk1fV0FSTklOR19EVVJBVElPTjogNCxcbiAgU1RPUk1fQUNUSVZFX0RVUkFUSU9OOiAxMSxcbiAgTFVSRV9GVVNFX1NFQ09ORFM6IDcuNSxcbiAgUkVTSVNUX0NPU1Q6IDEsXG4gIFJFU0lTVF9CQVNFTElORV9CT05VUzogNSxcbiAgUkVTSVNUX1NDT1JFX0JPTlVTOiAxNjAsXG4gIFNQSUtFX0VORVJHWV9HQUlOOiA0LFxuICBTUElLRV9ET1BBTUlORV9CT09TVDogNDQsXG4gIFNQSUtFX0JBU0VMSU5FX0RST1A6IDExLFxuICBTUElLRV9UT0xFUkFOQ0VfREVCVDogMTgsXG4gIFBVTFNFX0lOVEVSVkFMX1NFQ09ORFM6IDksXG4gIFdBVkVfSElTVE9SWV9NQVg6IDEyMCxcbiAgV0FWRV9TQU1QTEVfSU5URVJWQUw6IDAuMTYsXG59O1xuXG5leHBvcnQgY29uc3QgTk9ERV9ERUZTOiBSZWNvcmQ8Tm9kZUtpbmQsIE5vZGVEZWZpbml0aW9uPiA9IHtcbiAgc29jaWFsOiB7XG4gICAga2luZDogJ3NvY2lhbCcsXG4gICAgbmFtZTogJ1NvY2lhbCcsXG4gICAgc2hvcnREZXNjOiAnK0Jhc2UgXHUyMDIyICtMaW5rcycsXG4gICAgY29zdDogMixcbiAgICBjb2xvcjogJyNFNDc4NjQnLFxuICAgIGhleENvbG9yOiAweGU0Nzg2NCxcbiAgICBzcHJpdGVLZXk6ICdub2RlX3NvY2lhbCcsXG4gICAgc3ByaXRlVXJsOiAnYXNzZXRzL3Nwcml0ZXMvbm9kZV9zb2NpYWwucG5nJyxcbiAgICBiYXNlbGluZVBlclNlYzogMC44NSxcbiAgICBlbmVyZ3lQZXJTZWM6IDAuMDgsXG4gICAgc2NvcmVQZXJTZWM6IDYsXG4gICAgaXNIZWFsdGh5OiB0cnVlLFxuICB9LFxuICBtYXN0ZXJ5OiB7XG4gICAga2luZDogJ21hc3RlcnknLFxuICAgIG5hbWU6ICdNYXN0ZXJ5JyxcbiAgICBzaG9ydERlc2M6ICcrK0Jhc2UgXHUyMDIyICtTY29yZScsXG4gICAgY29zdDogMyxcbiAgICBjb2xvcjogJyM0RkE4ODEnLFxuICAgIGhleENvbG9yOiAweDRmYTg4MSxcbiAgICBzcHJpdGVLZXk6ICdub2RlX21hc3RlcnknLFxuICAgIHNwcml0ZVVybDogJ2Fzc2V0cy9zcHJpdGVzL25vZGVfbWFzdGVyeS5wbmcnLFxuICAgIGJhc2VsaW5lUGVyU2VjOiAxLjE1LFxuICAgIGVuZXJneVBlclNlYzogMC4wNSxcbiAgICBzY29yZVBlclNlYzogMTIsXG4gICAgaXNIZWFsdGh5OiB0cnVlLFxuICB9LFxuICByYXRwYXJrOiB7XG4gICAga2luZDogJ3JhdHBhcmsnLFxuICAgIG5hbWU6ICdSYXQgUGFyaycsXG4gICAgc2hvcnREZXNjOiAnU2hpZWxkIFx1MjAyMiArNDAlIEFkaicsXG4gICAgY29zdDogMyxcbiAgICBjb2xvcjogJyM1NThDRDEnLFxuICAgIGhleENvbG9yOiAweDU1OGNkMSxcbiAgICBzcHJpdGVLZXk6ICdub2RlX3JhdHBhcmsnLFxuICAgIHNwcml0ZVVybDogJ2Fzc2V0cy9zcHJpdGVzL25vZGVfcmF0cGFyay5wbmcnLFxuICAgIGJhc2VsaW5lUGVyU2VjOiAwLjU1LFxuICAgIGVuZXJneVBlclNlYzogMC4wNixcbiAgICBzY29yZVBlclNlYzogOCxcbiAgICBpc0hlYWx0aHk6IHRydWUsXG4gIH0sXG4gIHJvdXRpbmU6IHtcbiAgICBraW5kOiAncm91dGluZScsXG4gICAgbmFtZTogJ1JvdXRpbmUnLFxuICAgIHNob3J0RGVzYzogJytFbmVyZ3kgXHUyMDIyIENhbG1zJyxcbiAgICBjb3N0OiAyLFxuICAgIGNvbG9yOiAnI0Q0OUIzOCcsXG4gICAgaGV4Q29sb3I6IDB4ZDQ5YjM4LFxuICAgIHNwcml0ZUtleTogJ25vZGVfcm91dGluZScsXG4gICAgc3ByaXRlVXJsOiAnYXNzZXRzL3Nwcml0ZXMvbm9kZV9yb3V0aW5lLnBuZycsXG4gICAgYmFzZWxpbmVQZXJTZWM6IDAuNDUsXG4gICAgZW5lcmd5UGVyU2VjOiAwLjM0LFxuICAgIHNjb3JlUGVyU2VjOiA1LFxuICAgIGlzSGVhbHRoeTogdHJ1ZSxcbiAgfSxcbiAgc3Bpa2U6IHtcbiAgICBraW5kOiAnc3Bpa2UnLFxuICAgIG5hbWU6ICdRdWljayBTcGlrZScsXG4gICAgc2hvcnREZXNjOiAnKzRcdTI2QTEgLyAtMTElIEJhc2UnLFxuICAgIGNvc3Q6IDAsXG4gICAgY29sb3I6ICcjRDkzRTg3JyxcbiAgICBoZXhDb2xvcjogMHhkOTNlODcsXG4gICAgc3ByaXRlS2V5OiAnbm9kZV9zcGlrZScsXG4gICAgc3ByaXRlVXJsOiAnYXNzZXRzL3Nwcml0ZXMvbm9kZV9zcGlrZS5wbmcnLFxuICAgIGJhc2VsaW5lUGVyU2VjOiAwLFxuICAgIGVuZXJneVBlclNlYzogMCxcbiAgICBzY29yZVBlclNlYzogMCxcbiAgICBpc0hlYWx0aHk6IGZhbHNlLFxuICB9LFxufTtcblxuZXhwb3J0IGNvbnN0IFRPT0xfT1JERVI6IE5vZGVLaW5kW10gPSBbJ3NvY2lhbCcsICdtYXN0ZXJ5JywgJ3JhdHBhcmsnLCAncm91dGluZScsICdzcGlrZSddO1xuXG4vKipcbiAqIDEyIHRvcC1kb3duIGdlb21ldHJpYyBwYXJrIHNsb3RzIGFycmFuZ2VkIGluIDIgaGFybW9uaW91cyBjb25jZW50cmljIHJpbmdzXG4gKiAoNiBpbm5lciByaW5nICsgNiBvdXRlciByaW5nLCBvZmZzZXQgc2xpZ2h0bHkgZm9yIGFuIG9yZ2FuaWMgYXJjaGl0ZWN0dXJhbCBmZWVsKS5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGJ1aWxkQm9hcmRTbG90cygpOiBTbG90RGVmaW5pdGlvbltdIHtcbiAgY29uc3Qgc2xvdHM6IFNsb3REZWZpbml0aW9uW10gPSBbXTtcbiAgY29uc3QgaW5uZXJSYWRpdXMgPSAwLjQ2O1xuICBjb25zdCBvdXRlclJhZGl1cyA9IDAuODg7XG5cbiAgLy8gSW5uZXIgcmluZzogSURzIDAuLjVcbiAgZm9yIChsZXQgaSA9IDA7IGkgPCA2OyBpKyspIHtcbiAgICBjb25zdCBhbmdsZSA9IChpICogTWF0aC5QSSkgLyAzIC0gTWF0aC5QSSAvIDI7XG4gICAgc2xvdHMucHVzaCh7XG4gICAgICBpZDogaSxcbiAgICAgIHJpbmc6ICdpbm5lcicsXG4gICAgICBueDogTWF0aC5jb3MoYW5nbGUpICogaW5uZXJSYWRpdXMsXG4gICAgICBueTogTWF0aC5zaW4oYW5nbGUpICogaW5uZXJSYWRpdXMsXG4gICAgICBuZWlnaGJvcnM6IFtcbiAgICAgICAgKGkgKyA1KSAlIDYsXG4gICAgICAgIChpICsgMSkgJSA2LFxuICAgICAgICA2ICsgaSxcbiAgICAgICAgNiArICgoaSArIDUpICUgNiksXG4gICAgICBdLFxuICAgIH0pO1xuICB9XG5cbiAgLy8gT3V0ZXIgcmluZzogSURzIDYuLjExIChyb3RhdGVkIGJ5IDMwIGRlZyBmb3IgY2xlYW4gdHJpYW5ndWxhdGlvbilcbiAgZm9yIChsZXQgaSA9IDA7IGkgPCA2OyBpKyspIHtcbiAgICBjb25zdCBhbmdsZSA9IChpICogTWF0aC5QSSkgLyAzIC0gTWF0aC5QSSAvIDIgKyBNYXRoLlBJIC8gNjtcbiAgICBzbG90cy5wdXNoKHtcbiAgICAgIGlkOiA2ICsgaSxcbiAgICAgIHJpbmc6ICdvdXRlcicsXG4gICAgICBueDogTWF0aC5jb3MoYW5nbGUpICogb3V0ZXJSYWRpdXMsXG4gICAgICBueTogTWF0aC5zaW4oYW5nbGUpICogb3V0ZXJSYWRpdXMsXG4gICAgICBuZWlnaGJvcnM6IFtcbiAgICAgICAgaSxcbiAgICAgICAgKGkgKyAxKSAlIDYsXG4gICAgICAgIDYgKyAoKGkgKyA1KSAlIDYpLFxuICAgICAgICA2ICsgKChpICsgMSkgJSA2KSxcbiAgICAgIF0sXG4gICAgfSk7XG4gIH1cblxuICByZXR1cm4gc2xvdHM7XG59XG5cbmV4cG9ydCBjb25zdCBCT0FSRF9TTE9UUzogU2xvdERlZmluaXRpb25bXSA9IGJ1aWxkQm9hcmRTbG90cygpO1xuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnLi9pbmRleC5qcydcblxuZXhwb3J0IHsgRXZlbnRFbWl0dGVyIH1cbmV4cG9ydCBkZWZhdWx0IEV2ZW50RW1pdHRlclxuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnZXZlbnRlbWl0dGVyMyc7XG5pbXBvcnQgeyBCT0FSRF9TTE9UUywgTk9ERV9ERUZTLCBTSU1fQ09ORklHIH0gZnJvbSAnLi9jb25maWcnO1xuaW1wb3J0IHtcbiAgR2FtZVB1YmxpY1N0YXRlLFxuICBHYW1lU2NyZWVuLFxuICBIZWFsdGh5Tm9kZUtpbmQsXG4gIE5vZGVLaW5kLFxuICBTaW1FdmVudFBheWxvYWQsXG4gIFNsb3RTdGF0ZSxcbiAgU3Rvcm1TdGF0ZSxcbiAgV2F2ZVNhbXBsZSxcbn0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCB0eXBlIFNpbUV2ZW50TmFtZSA9XG4gIHwgJ3JpcHBsZSdcbiAgfCAnbm9kZVBsYWNlZCdcbiAgfCAnbm9kZUhhcnZlc3RlZCdcbiAgfCAnc3Bpa2VUcmlnZ2VyZWQnXG4gIHwgJ2x1cmVTcGF3bmVkJ1xuICB8ICdsdXJlUmVzaXN0ZWQnXG4gIHwgJ2x1cmVEZXRvbmF0ZWQnXG4gIHwgJ3NoaWVsZERlZmxlY3QnXG4gIHwgJ3N0b3JtV2FybmluZydcbiAgfCAnc3Rvcm1TdGFydCdcbiAgfCAnc3Rvcm1FbmQnXG4gIHwgJ21pbGVzdG9uZSdcbiAgfCAndmljdG9yeSdcbiAgfCAnYnVybm91dCdcbiAgfCAnc3RhdGVDaGFuZ2UnO1xuXG5leHBvcnQgY2xhc3MgUmVjZXB0b3JTaW11bGF0aW9uIHtcbiAgcHVibGljIHJlYWRvbmx5IGV2ZW50cyA9IG5ldyBFdmVudEVtaXR0ZXI8U2ltRXZlbnROYW1lPigpO1xuXG4gIHB1YmxpYyBzY3JlZW46IEdhbWVTY3JlZW4gPSAndGl0bGUnO1xuICBwdWJsaWMgZWxhcHNlZCA9IDA7XG4gIHB1YmxpYyBjeWNsZSA9IDE7XG4gIHB1YmxpYyBzY29yZSA9IDA7XG4gIHB1YmxpYyBiYXNlbGluZSA9IFNJTV9DT05GSUcuSU5JVElBTF9CQVNFTElORTtcbiAgcHVibGljIGRvcGFtaW5lID0gU0lNX0NPTkZJRy5JTklUSUFMX0RPUEFNSU5FO1xuICBwdWJsaWMgdG9sZXJhbmNlRGVidCA9IDA7XG4gIHB1YmxpYyBlbmVyZ3kgPSBTSU1fQ09ORklHLklOSVRJQUxfRU5FUkdZO1xuICBwdWJsaWMgc3RhYmlsaXR5VGltZSA9IDA7XG4gIHB1YmxpYyBzZWxlY3RlZFRvb2w6IE5vZGVLaW5kID0gJ3NvY2lhbCc7XG5cbiAgcHVibGljIG5vZGVzQnVpbHQgPSAwO1xuICBwdWJsaWMgc3Rvcm1zUmVzaXN0ZWQgPSAwO1xuICBwdWJsaWMgc3Bpa2VzVGFrZW4gPSAwO1xuICBwdWJsaWMgc3luZXJneUxpbmtzVG90YWwgPSAwO1xuICBwdWJsaWMgaGlnaGVzdE1pbGVzdG9uZSA9IDA7XG5cbiAgcHVibGljIHNsb3RzOiBTbG90U3RhdGVbXSA9IFtdO1xuICBwdWJsaWMgc3Rvcm06IFN0b3JtU3RhdGUgPSB7XG4gICAgcGhhc2U6ICdjYWxtJyxcbiAgICB0aW1lcjogU0lNX0NPTkZJRy5TVE9STV9DQUxNX0RVUkFUSU9OLFxuICAgIGNvdW50OiAwLFxuICB9O1xuXG4gIHB1YmxpYyB3YXZlSGlzdG9yeTogV2F2ZVNhbXBsZVtdID0gW107XG4gIHByaXZhdGUgd2F2ZVNhbXBsZUFjY3VtID0gMDtcbiAgcHJpdmF0ZSBuZXh0THVyZUlkID0gMTtcbiAgcHJpdmF0ZSBybmdTdGF0ZSA9IDEzMzc0MjtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLnJlc2V0KHRydWUpO1xuICB9XG5cbiAgcHJpdmF0ZSByYW5kKCk6IG51bWJlciB7XG4gICAgLy8gRGV0ZXJtaW5pc3RpYyBMQ0cgc28gc2ltKCkgcmVwbGF5cyByZWxpYWJseVxuICAgIHRoaXMucm5nU3RhdGUgPSAoMTY2NDUyNSAqIHRoaXMucm5nU3RhdGUgKyAxMDEzOTA0MjIzKSA+Pj4gMDtcbiAgICByZXR1cm4gdGhpcy5ybmdTdGF0ZSAvIDB4ZmZmZmZmZmY7XG4gIH1cblxuICBwdWJsaWMgcmVzZXQoc3RheU9uVGl0bGUgPSBmYWxzZSk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gc3RheU9uVGl0bGUgPyAndGl0bGUnIDogJ3BsYXlpbmcnO1xuICAgIHRoaXMuZWxhcHNlZCA9IDA7XG4gICAgdGhpcy5jeWNsZSA9IDE7XG4gICAgdGhpcy5zY29yZSA9IDA7XG4gICAgdGhpcy5iYXNlbGluZSA9IFNJTV9DT05GSUcuSU5JVElBTF9CQVNFTElORTtcbiAgICB0aGlzLmRvcGFtaW5lID0gU0lNX0NPTkZJRy5JTklUSUFMX0RPUEFNSU5FO1xuICAgIHRoaXMudG9sZXJhbmNlRGVidCA9IDA7XG4gICAgdGhpcy5lbmVyZ3kgPSBTSU1fQ09ORklHLklOSVRJQUxfRU5FUkdZO1xuICAgIHRoaXMuc3RhYmlsaXR5VGltZSA9IDA7XG4gICAgdGhpcy5zZWxlY3RlZFRvb2wgPSAnc29jaWFsJztcbiAgICB0aGlzLm5vZGVzQnVpbHQgPSAwO1xuICAgIHRoaXMuc3Rvcm1zUmVzaXN0ZWQgPSAwO1xuICAgIHRoaXMuc3Bpa2VzVGFrZW4gPSAwO1xuICAgIHRoaXMuc3luZXJneUxpbmtzVG90YWwgPSAwO1xuICAgIHRoaXMuaGlnaGVzdE1pbGVzdG9uZSA9IDQwO1xuICAgIHRoaXMud2F2ZVNhbXBsZUFjY3VtID0gMDtcbiAgICB0aGlzLm5leHRMdXJlSWQgPSAxO1xuICAgIHRoaXMucm5nU3RhdGUgPSAxMzM3NDI7XG5cbiAgICB0aGlzLnN0b3JtID0ge1xuICAgICAgcGhhc2U6ICdjYWxtJyxcbiAgICAgIHRpbWVyOiBTSU1fQ09ORklHLlNUT1JNX0NBTE1fRFVSQVRJT04sXG4gICAgICBjb3VudDogMCxcbiAgICB9O1xuXG4gICAgdGhpcy5zbG90cyA9IEJPQVJEX1NMT1RTLm1hcCgoZGVmKSA9PiAoe1xuICAgICAgaWQ6IGRlZi5pZCxcbiAgICAgIGtpbmQ6IG51bGwsXG4gICAgICBsZXZlbDogMCxcbiAgICAgIHBsYWNlZEF0OiAwLFxuICAgICAgcHVsc2VUaW1lcjogMCxcbiAgICAgIHB1bHNlUmVhZHk6IGZhbHNlLFxuICAgICAgc2hpZWxkZWQ6IGZhbHNlLFxuICAgICAgc3luZXJneUxpbmtzOiAwLFxuICAgICAgbHVyZTogbnVsbCxcbiAgICB9KSk7XG5cbiAgICAvLyBQcmUtcG9wdWxhdGUgZnVsbCB3YXZlZm9ybSBoaXN0b3J5IHdpdGggYSBnZW50bGUgaW5pdGlhbCBjdXJ2ZVxuICAgIHRoaXMud2F2ZUhpc3RvcnkgPSBbXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IFNJTV9DT05GSUcuV0FWRV9ISVNUT1JZX01BWDsgaSsrKSB7XG4gICAgICBjb25zdCB3b2JibGUgPSBNYXRoLnNpbihpICogMC4yMikgKiAyLjI7XG4gICAgICB0aGlzLndhdmVIaXN0b3J5LnB1c2goe1xuICAgICAgICBiYXNlbGluZTogdGhpcy5iYXNlbGluZSxcbiAgICAgICAgZG9wYW1pbmU6IHRoaXMuZG9wYW1pbmUgKyB3b2JibGUsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICB0aGlzLmV2ZW50cy5lbWl0KCdzdGF0ZUNoYW5nZScpO1xuICB9XG5cbiAgcHVibGljIHN0YXJ0KCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy5yZXNldChmYWxzZSk7XG4gICAgfSBlbHNlIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BhdXNlZCcpIHtcbiAgICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgICAgdGhpcy5ldmVudHMuZW1pdCgnc3RhdGVDaGFuZ2UnKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcGF1c2UoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIHRoaXMuc2NyZWVuID0gJ3BhdXNlZCc7XG4gICAgICB0aGlzLmV2ZW50cy5lbWl0KCdzdGF0ZUNoYW5nZScpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyByZXN1bWUoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGF1c2VkJykge1xuICAgICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgICB0aGlzLmV2ZW50cy5lbWl0KCdzdGF0ZUNoYW5nZScpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzZWxlY3RUb29sKGtpbmQ6IE5vZGVLaW5kKTogdm9pZCB7XG4gICAgdGhpcy5zZWxlY3RlZFRvb2wgPSBraW5kO1xuICAgIHRoaXMuZXZlbnRzLmVtaXQoJ3N0YXRlQ2hhbmdlJyk7XG4gIH1cblxuICBwdWJsaWMgcmVjb21wdXRlQm9hcmROZXR3b3JrKCk6IHZvaWQge1xuICAgIGxldCB0b3RhbExpbmtzID0gMDtcbiAgICBmb3IgKGNvbnN0IHNsb3Qgb2YgdGhpcy5zbG90cykge1xuICAgICAgc2xvdC5zaGllbGRlZCA9IGZhbHNlO1xuICAgICAgc2xvdC5zeW5lcmd5TGlua3MgPSAwO1xuICAgIH1cblxuICAgIGZvciAoY29uc3QgZGVmIG9mIEJPQVJEX1NMT1RTKSB7XG4gICAgICBjb25zdCBzbG90ID0gdGhpcy5zbG90c1tkZWYuaWRdO1xuICAgICAgaWYgKCFzbG90LmtpbmQpIGNvbnRpbnVlO1xuXG4gICAgICBpZiAoc2xvdC5raW5kID09PSAncmF0cGFyaycpIHtcbiAgICAgICAgc2xvdC5zaGllbGRlZCA9IHRydWU7XG4gICAgICB9XG5cbiAgICAgIGZvciAoY29uc3QgbklkIG9mIGRlZi5uZWlnaGJvcnMpIHtcbiAgICAgICAgY29uc3QgbmVpZ2hib3IgPSB0aGlzLnNsb3RzW25JZF07XG4gICAgICAgIGlmICghbmVpZ2hib3Iua2luZCkgY29udGludWU7XG4gICAgICAgIGlmIChuZWlnaGJvci5raW5kID09PSAncmF0cGFyaycpIHtcbiAgICAgICAgICBzbG90LnNoaWVsZGVkID0gdHJ1ZTtcbiAgICAgICAgfVxuICAgICAgICAvLyBEaXN0aW5jdCBoZWFsdGh5IGhhYml0cyBvciBzb2NpYWwtc29jaWFsIGxpbmtzIGZvcm0gc3luZXJnaWVzXG4gICAgICAgIGlmIChzbG90LmtpbmQgIT09IG5laWdoYm9yLmtpbmQgfHwgc2xvdC5raW5kID09PSAnc29jaWFsJykge1xuICAgICAgICAgIHNsb3Quc3luZXJneUxpbmtzKys7XG4gICAgICAgICAgdG90YWxMaW5rcysrO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5zeW5lcmd5TGlua3NUb3RhbCA9IE1hdGguZmxvb3IodG90YWxMaW5rcyAvIDIpO1xuICB9XG5cbiAgcHVibGljIGludGVyYWN0U2xvdChzbG90SWQ6IG51bWJlcik6IGJvb2xlYW4ge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm4gZmFsc2U7XG4gICAgY29uc3Qgc2xvdCA9IHRoaXMuc2xvdHNbc2xvdElkXTtcbiAgICBpZiAoIXNsb3QpIHJldHVybiBmYWxzZTtcblxuICAgIC8vIDEuIElmIGEgU3Rvcm0gTHVyZSBpcyBvbiB0aGlzIHNsb3QsIGNsaWNraW5nIHJlc2lzdHMgaXQhXG4gICAgaWYgKHNsb3QubHVyZSkge1xuICAgICAgcmV0dXJuIHRoaXMucmVzaXN0THVyZShzbG90SWQpO1xuICAgIH1cblxuICAgIC8vIDIuIElmIHRoZSBzZWxlY3RlZCB0b29sIGlzIFF1aWNrIFNwaWtlLCB0cmlnZ2VyIGl0IGNlbnRlcmVkIG9uIHRoaXMgc2xvdFxuICAgIGlmICh0aGlzLnNlbGVjdGVkVG9vbCA9PT0gJ3NwaWtlJykge1xuICAgICAgdGhpcy50cmlnZ2VyUXVpY2tTcGlrZShzbG90SWQpO1xuICAgICAgcmV0dXJuIHRydWU7XG4gICAgfVxuXG4gICAgLy8gMy4gSWYgc2xvdCBhbHJlYWR5IGhhcyBhIGhlYWx0aHkgbm9kZTogaGFydmVzdCBwdWxzZSBpZiByZWFkeVxuICAgIGlmIChzbG90LmtpbmQpIHtcbiAgICAgIGlmIChzbG90LnB1bHNlUmVhZHkpIHtcbiAgICAgICAgcmV0dXJuIHRoaXMuaGFydmVzdE5vZGUoc2xvdElkKTtcbiAgICAgIH1cbiAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9XG5cbiAgICAvLyA0LiBFbXB0eSBzbG90OiBwbGFjZSBzZWxlY3RlZCBoZWFsdGh5IG5vZGVcbiAgICByZXR1cm4gdGhpcy5wbGFjZUhlYWx0aHlOb2RlKHNsb3RJZCwgdGhpcy5zZWxlY3RlZFRvb2wpO1xuICB9XG5cbiAgcHVibGljIHBsYWNlSGVhbHRoeU5vZGUoc2xvdElkOiBudW1iZXIsIGtpbmQ6IEhlYWx0aHlOb2RlS2luZCk6IGJvb2xlYW4ge1xuICAgIGNvbnN0IHNsb3QgPSB0aGlzLnNsb3RzW3Nsb3RJZF07XG4gICAgaWYgKCFzbG90IHx8IHNsb3Qua2luZCB8fCBzbG90Lmx1cmUpIHJldHVybiBmYWxzZTtcblxuICAgIGNvbnN0IGRlZiA9IE5PREVfREVGU1traW5kXTtcbiAgICBpZiAodGhpcy5lbmVyZ3kgPCBkZWYuY29zdCkgcmV0dXJuIGZhbHNlO1xuXG4gICAgdGhpcy5lbmVyZ3kgPSBNYXRoLm1heCgwLCB0aGlzLmVuZXJneSAtIGRlZi5jb3N0KTtcbiAgICBzbG90LmtpbmQgPSBraW5kO1xuICAgIHNsb3QubGV2ZWwgPSAxO1xuICAgIHNsb3QucGxhY2VkQXQgPSB0aGlzLmVsYXBzZWQ7XG4gICAgc2xvdC5wdWxzZVRpbWVyID0gU0lNX0NPTkZJRy5QVUxTRV9JTlRFUlZBTF9TRUNPTkRTICogMC42NTtcbiAgICBzbG90LnB1bHNlUmVhZHkgPSBmYWxzZTtcblxuICAgIHRoaXMubm9kZXNCdWlsdCsrO1xuICAgIHRoaXMucmVjb21wdXRlQm9hcmROZXR3b3JrKCk7XG5cbiAgICAvLyBJbW1lZGlhdGUgZ2VudGxlIGRvcGFtaW5lIGxpZnQgKyBiYXNlbGluZSBzZWVkXG4gICAgY29uc3Qgc3luZXJneUJvbnVzID0gc2xvdC5zeW5lcmd5TGlua3MgKiAxLjQ7XG4gICAgdGhpcy5iYXNlbGluZSA9IE1hdGgubWluKDEwMCwgdGhpcy5iYXNlbGluZSArIDIuMiArIHN5bmVyZ3lCb251cyAqIDAuNSk7XG4gICAgdGhpcy5kb3BhbWluZSA9IE1hdGgubWluKDEwMCwgdGhpcy5kb3BhbWluZSArIDkgKyBzeW5lcmd5Qm9udXMpO1xuICAgIHRoaXMuc2NvcmUgKz0gTWF0aC5yb3VuZCg3NSArIHNsb3Quc3luZXJneUxpbmtzICogNDApO1xuXG4gICAgY29uc3QgcGF5bG9hZDogU2ltRXZlbnRQYXlsb2FkID0ge1xuICAgICAgc2xvdElkLFxuICAgICAga2luZCxcbiAgICAgIGNvbG9yOiBkZWYuaGV4Q29sb3IsXG4gICAgICBzdHJlbmd0aDogc2xvdC5zeW5lcmd5TGlua3MgPiAwID8gMS4zNSA6IDEuMCxcbiAgICAgIHRleHQ6IHNsb3Quc3luZXJneUxpbmtzID4gMCA/IGAke2RlZi5uYW1lfSArU3luZXJneSFgIDogYCR7ZGVmLm5hbWV9IFBsYWNlZGAsXG4gICAgfTtcbiAgICB0aGlzLmV2ZW50cy5lbWl0KCdub2RlUGxhY2VkJywgcGF5bG9hZCk7XG4gICAgdGhpcy5ldmVudHMuZW1pdCgncmlwcGxlJywgcGF5bG9hZCk7XG4gICAgdGhpcy5ldmVudHMuZW1pdCgnc3RhdGVDaGFuZ2UnKTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIHB1YmxpYyBoYXJ2ZXN0Tm9kZShzbG90SWQ6IG51bWJlcik6IGJvb2xlYW4ge1xuICAgIGNvbnN0IHNsb3QgPSB0aGlzLnNsb3RzW3Nsb3RJZF07XG4gICAgaWYgKCFzbG90IHx8ICFzbG90LmtpbmQgfHwgIXNsb3QucHVsc2VSZWFkeSkgcmV0dXJuIGZhbHNlO1xuXG4gICAgY29uc3QgZGVmID0gTk9ERV9ERUZTW3Nsb3Qua2luZF07XG4gICAgc2xvdC5wdWxzZVJlYWR5ID0gZmFsc2U7XG4gICAgc2xvdC5wdWxzZVRpbWVyID0gU0lNX0NPTkZJRy5QVUxTRV9JTlRFUlZBTF9TRUNPTkRTO1xuXG4gICAgY29uc3QgZW5lcmd5R2FpbiA9IHNsb3Qua2luZCA9PT0gJ3JvdXRpbmUnID8gMiA6IDE7XG4gICAgY29uc3QgYmFzZUdhaW4gPSAxLjYgKyBzbG90LnN5bmVyZ3lMaW5rcyAqIDAuNDU7XG4gICAgdGhpcy5lbmVyZ3kgPSBNYXRoLm1pbihTSU1fQ09ORklHLk1BWF9FTkVSR1ksIHRoaXMuZW5lcmd5ICsgZW5lcmd5R2Fpbik7XG4gICAgdGhpcy5iYXNlbGluZSA9IE1hdGgubWluKDEwMCwgdGhpcy5iYXNlbGluZSArIGJhc2VHYWluKTtcbiAgICB0aGlzLmRvcGFtaW5lID0gTWF0aC5taW4oMTAwLCB0aGlzLmRvcGFtaW5lICsgNyk7XG4gICAgdGhpcy5zY29yZSArPSA2NSArIHNsb3Quc3luZXJneUxpbmtzICogMjU7XG5cbiAgICBjb25zdCBwYXlsb2FkOiBTaW1FdmVudFBheWxvYWQgPSB7XG4gICAgICBzbG90SWQsXG4gICAgICBraW5kOiBzbG90LmtpbmQsXG4gICAgICBjb2xvcjogZGVmLmhleENvbG9yLFxuICAgICAgc3RyZW5ndGg6IDAuODUsXG4gICAgICBlbmVyZ3lEZWx0YTogZW5lcmd5R2FpbixcbiAgICAgIGJhc2VsaW5lRGVsdGE6IGJhc2VHYWluLFxuICAgICAgdGV4dDogYCske2VuZXJneUdhaW59XHUyNkExICArJHtiYXNlR2Fpbi50b0ZpeGVkKDEpfSUgQmFzZWAsXG4gICAgfTtcbiAgICB0aGlzLmV2ZW50cy5lbWl0KCdub2RlSGFydmVzdGVkJywgcGF5bG9hZCk7XG4gICAgdGhpcy5ldmVudHMuZW1pdCgncmlwcGxlJywgcGF5bG9hZCk7XG4gICAgdGhpcy5ldmVudHMuZW1pdCgnc3RhdGVDaGFuZ2UnKTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIHB1YmxpYyB0cmlnZ2VyUXVpY2tTcGlrZShzbG90SWQ/OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuXG4gICAgdGhpcy5zcGlrZXNUYWtlbisrO1xuICAgIHRoaXMuZW5lcmd5ID0gTWF0aC5taW4oU0lNX0NPTkZJRy5NQVhfRU5FUkdZLCB0aGlzLmVuZXJneSArIFNJTV9DT05GSUcuU1BJS0VfRU5FUkdZX0dBSU4pO1xuICAgIHRoaXMuZG9wYW1pbmUgPSBNYXRoLm1pbigxMDAsIHRoaXMuZG9wYW1pbmUgKyBTSU1fQ09ORklHLlNQSUtFX0RPUEFNSU5FX0JPT1NUKTtcbiAgICB0aGlzLmJhc2VsaW5lID0gTWF0aC5tYXgoMCwgdGhpcy5iYXNlbGluZSAtIFNJTV9DT05GSUcuU1BJS0VfQkFTRUxJTkVfRFJPUCk7XG4gICAgdGhpcy50b2xlcmFuY2VEZWJ0ID0gTWF0aC5taW4oNDUsIHRoaXMudG9sZXJhbmNlRGVidCArIFNJTV9DT05GSUcuU1BJS0VfVE9MRVJBTkNFX0RFQlQpO1xuXG4gICAgY29uc3QgcGF5bG9hZDogU2ltRXZlbnRQYXlsb2FkID0ge1xuICAgICAgc2xvdElkLFxuICAgICAga2luZDogJ3NwaWtlJyxcbiAgICAgIGNvbG9yOiBOT0RFX0RFRlMuc3Bpa2UuaGV4Q29sb3IsXG4gICAgICBzdHJlbmd0aDogMS41LFxuICAgICAgZW5lcmd5RGVsdGE6IFNJTV9DT05GSUcuU1BJS0VfRU5FUkdZX0dBSU4sXG4gICAgICBiYXNlbGluZURlbHRhOiAtU0lNX0NPTkZJRy5TUElLRV9CQVNFTElORV9EUk9QLFxuICAgICAgdGV4dDogYCske1NJTV9DT05GSUcuU1BJS0VfRU5FUkdZX0dBSU59XHUyNkExICAtJHtTSU1fQ09ORklHLlNQSUtFX0JBU0VMSU5FX0RST1B9JSBUb2xlcmFuY2UhYCxcbiAgICB9O1xuICAgIHRoaXMuZXZlbnRzLmVtaXQoJ3NwaWtlVHJpZ2dlcmVkJywgcGF5bG9hZCk7XG4gICAgdGhpcy5ldmVudHMuZW1pdCgncmlwcGxlJywgcGF5bG9hZCk7XG4gICAgdGhpcy5ldmVudHMuZW1pdCgnc3RhdGVDaGFuZ2UnKTtcbiAgfVxuXG4gIHB1YmxpYyByZXNpc3RMdXJlKHNsb3RJZDogbnVtYmVyKTogYm9vbGVhbiB7XG4gICAgY29uc3Qgc2xvdCA9IHRoaXMuc2xvdHNbc2xvdElkXTtcbiAgICBpZiAoIXNsb3QgfHwgIXNsb3QubHVyZSkgcmV0dXJuIGZhbHNlO1xuICAgIGlmICh0aGlzLmVuZXJneSA8IFNJTV9DT05GSUcuUkVTSVNUX0NPU1QpIHtcbiAgICAgIC8vIEV2ZW4gYXQgMCBlbmVyZ3ksIGFsbG93IHJlc2lzdGluZyBieSB0YXBwaW5nIHR3aWNlPyBOb1x1MjAxNGxldCBwbGF5ZXIgcmVzaXN0IGlmIGVuZXJneSA+PSAxLFxuICAgICAgLy8gb3IgaWYgZW5lcmd5IDwgMSBhbGxvdyBmcmVlIHdpbGxwb3dlciByZXNpc3Qgd2l0aCBzbWFsbGVyIGJvbnVzIHNvIHBsYXllciBpcyBuZXZlciBzb2Z0LWxvY2tlZCFcbiAgICAgIHNsb3QubHVyZSA9IG51bGw7XG4gICAgICB0aGlzLnN0b3Jtc1Jlc2lzdGVkKys7XG4gICAgICB0aGlzLmJhc2VsaW5lID0gTWF0aC5taW4oMTAwLCB0aGlzLmJhc2VsaW5lICsgMyk7XG4gICAgICB0aGlzLmRvcGFtaW5lID0gTWF0aC5taW4oMTAwLCB0aGlzLmRvcGFtaW5lICsgNik7XG4gICAgICB0aGlzLnNjb3JlICs9IDEwMDtcbiAgICAgIGNvbnN0IHBheWxvYWQ6IFNpbUV2ZW50UGF5bG9hZCA9IHtcbiAgICAgICAgc2xvdElkLFxuICAgICAgICBjb2xvcjogMHgzYjliOGUsXG4gICAgICAgIHN0cmVuZ3RoOiAxLjIsXG4gICAgICAgIHRleHQ6ICdSZXNpc3RlZCEgKzMlIEJhc2UnLFxuICAgICAgfTtcbiAgICAgIHRoaXMuZXZlbnRzLmVtaXQoJ2x1cmVSZXNpc3RlZCcsIHBheWxvYWQpO1xuICAgICAgdGhpcy5ldmVudHMuZW1pdCgncmlwcGxlJywgcGF5bG9hZCk7XG4gICAgICB0aGlzLmV2ZW50cy5lbWl0KCdzdGF0ZUNoYW5nZScpO1xuICAgICAgcmV0dXJuIHRydWU7XG4gICAgfVxuXG4gICAgdGhpcy5lbmVyZ3kgLT0gU0lNX0NPTkZJRy5SRVNJU1RfQ09TVDtcbiAgICBzbG90Lmx1cmUgPSBudWxsO1xuICAgIHRoaXMuc3Rvcm1zUmVzaXN0ZWQrKztcbiAgICB0aGlzLmJhc2VsaW5lID0gTWF0aC5taW4oMTAwLCB0aGlzLmJhc2VsaW5lICsgU0lNX0NPTkZJRy5SRVNJU1RfQkFTRUxJTkVfQk9OVVMpO1xuICAgIHRoaXMuZG9wYW1pbmUgPSBNYXRoLm1pbigxMDAsIHRoaXMuZG9wYW1pbmUgKyA5KTtcbiAgICB0aGlzLnNjb3JlICs9IFNJTV9DT05GSUcuUkVTSVNUX1NDT1JFX0JPTlVTO1xuXG4gICAgY29uc3QgcGF5bG9hZDogU2ltRXZlbnRQYXlsb2FkID0ge1xuICAgICAgc2xvdElkLFxuICAgICAgY29sb3I6IDB4M2I5YjhlLFxuICAgICAgc3RyZW5ndGg6IDEuNCxcbiAgICAgIGJhc2VsaW5lRGVsdGE6IFNJTV9DT05GSUcuUkVTSVNUX0JBU0VMSU5FX0JPTlVTLFxuICAgICAgdGV4dDogYFJlc2lzdGVkISArJHtTSU1fQ09ORklHLlJFU0lTVF9CQVNFTElORV9CT05VU30lIEJhc2VgLFxuICAgIH07XG4gICAgdGhpcy5ldmVudHMuZW1pdCgnbHVyZVJlc2lzdGVkJywgcGF5bG9hZCk7XG4gICAgdGhpcy5ldmVudHMuZW1pdCgncmlwcGxlJywgcGF5bG9hZCk7XG4gICAgdGhpcy5ldmVudHMuZW1pdCgnc3RhdGVDaGFuZ2UnKTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25TdG9ybUx1cmVzKCk6IHZvaWQge1xuICAgIGNvbnN0IGVtcHR5U2xvdHMgPSB0aGlzLnNsb3RzLmZpbHRlcigocykgPT4gIXMua2luZCAmJiAhcy5sdXJlKTtcbiAgICBjb25zdCBsdXJlQ291bnQgPSBNYXRoLm1pbihlbXB0eVNsb3RzLmxlbmd0aCwgdGhpcy5zdG9ybS5jb3VudCA+PSAyID8gMyA6IDIpO1xuXG4gICAgLy8gU2h1ZmZsZSBlbXB0eVNsb3RzIGRldGVybWluaXN0aWNhbGx5XG4gICAgZm9yIChsZXQgaSA9IGVtcHR5U2xvdHMubGVuZ3RoIC0gMTsgaSA+IDA7IGktLSkge1xuICAgICAgY29uc3QgaiA9IE1hdGguZmxvb3IodGhpcy5yYW5kKCkgKiAoaSArIDEpKTtcbiAgICAgIGNvbnN0IHRtcCA9IGVtcHR5U2xvdHNbaV07XG4gICAgICBlbXB0eVNsb3RzW2ldID0gZW1wdHlTbG90c1tqXTtcbiAgICAgIGVtcHR5U2xvdHNbal0gPSB0bXA7XG4gICAgfVxuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBsdXJlQ291bnQ7IGkrKykge1xuICAgICAgY29uc3QgdGFyZ2V0ID0gZW1wdHlTbG90c1tpXTtcbiAgICAgIHRhcmdldC5sdXJlID0ge1xuICAgICAgICBpZDogdGhpcy5uZXh0THVyZUlkKyssXG4gICAgICAgIHNsb3RJZDogdGFyZ2V0LmlkLFxuICAgICAgICB0aW1lTGVmdDogU0lNX0NPTkZJRy5MVVJFX0ZVU0VfU0VDT05EUyxcbiAgICAgICAgbWF4VGltZTogU0lNX0NPTkZJRy5MVVJFX0ZVU0VfU0VDT05EUyxcbiAgICAgIH07XG4gICAgICB0aGlzLmV2ZW50cy5lbWl0KCdsdXJlU3Bhd25lZCcsIHtcbiAgICAgICAgc2xvdElkOiB0YXJnZXQuaWQsXG4gICAgICAgIGNvbG9yOiBOT0RFX0RFRlMuc3Bpa2UuaGV4Q29sb3IsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICAvLyBDaGVjayBpZiBhbiB1bnNoaWVsZGVkIGhlYWx0aHkgbm9kZSBnZXRzIG1pbGRseSBkaXNydXB0ZWQsIG9yIHNoaWVsZGVkIG5vZGUgZGVmbGVjdHMhXG4gICAgY29uc3QgaGVhbHRoeU5vZGVzID0gdGhpcy5zbG90cy5maWx0ZXIoKHMpID0+IHMua2luZCAhPT0gbnVsbCk7XG4gICAgaWYgKGhlYWx0aHlOb2Rlcy5sZW5ndGggPiAwKSB7XG4gICAgICBjb25zdCBwaWNrZWQgPSBoZWFsdGh5Tm9kZXNbTWF0aC5mbG9vcih0aGlzLnJhbmQoKSAqIGhlYWx0aHlOb2Rlcy5sZW5ndGgpXTtcbiAgICAgIGlmIChwaWNrZWQuc2hpZWxkZWQpIHtcbiAgICAgICAgdGhpcy5zY29yZSArPSA4MDtcbiAgICAgICAgdGhpcy5ldmVudHMuZW1pdCgnc2hpZWxkRGVmbGVjdCcsIHtcbiAgICAgICAgICBzbG90SWQ6IHBpY2tlZC5pZCxcbiAgICAgICAgICBjb2xvcjogTk9ERV9ERUZTLnJhdHBhcmsuaGV4Q29sb3IsXG4gICAgICAgICAgc3RyZW5ndGg6IDEuMTUsXG4gICAgICAgICAgdGV4dDogJ1JhdCBQYXJrIFNoaWVsZGVkIScsXG4gICAgICAgIH0pO1xuICAgICAgICB0aGlzLmV2ZW50cy5lbWl0KCdyaXBwbGUnLCB7XG4gICAgICAgICAgc2xvdElkOiBwaWNrZWQuaWQsXG4gICAgICAgICAgY29sb3I6IE5PREVfREVGUy5yYXRwYXJrLmhleENvbG9yLFxuICAgICAgICAgIHN0cmVuZ3RoOiAxLjE1LFxuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc3RlcChkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgY2xhbXBlZER0ID0gTWF0aC5taW4oTWF0aC5tYXgoZHQsIDApLCAwLjEpO1xuXG4gICAgLy8gR2VudGxlIGlkbGUgd2F2ZWZvcm0gYW5pbWF0aW9uIG9uIHRpdGxlIHNjcmVlblxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy5lbGFwc2VkICs9IGNsYW1wZWREdDtcbiAgICAgIHRoaXMud2F2ZVNhbXBsZUFjY3VtICs9IGNsYW1wZWREdDtcbiAgICAgIGlmICh0aGlzLndhdmVTYW1wbGVBY2N1bSA+PSBTSU1fQ09ORklHLldBVkVfU0FNUExFX0lOVEVSVkFMKSB7XG4gICAgICAgIHRoaXMud2F2ZVNhbXBsZUFjY3VtID0gMDtcbiAgICAgICAgY29uc3QgdCA9IHRoaXMuZWxhcHNlZDtcbiAgICAgICAgY29uc3QgZGVtb0Jhc2UgPSA0OCArIE1hdGguc2luKHQgKiAwLjQpICogMTQ7XG4gICAgICAgIGNvbnN0IGRlbW9TcGlrZSA9IGRlbW9CYXNlICsgTWF0aC5zaW4odCAqIDIuMikgKiAxMiArIChNYXRoLnNpbih0ICogMC45KSA+IDAuODUgPyAyNCA6IDApO1xuICAgICAgICB0aGlzLnB1c2hXYXZlU2FtcGxlKE1hdGgubWF4KDUsIE1hdGgubWluKDk4LCBkZW1vU3Bpa2UpKSwgZGVtb0Jhc2UpO1xuICAgICAgfVxuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG5cbiAgICB0aGlzLmVsYXBzZWQgKz0gY2xhbXBlZER0O1xuICAgIGNvbnN0IG5ld0N5Y2xlID0gTWF0aC5mbG9vcih0aGlzLmVsYXBzZWQgLyBTSU1fQ09ORklHLkNZQ0xFX0RVUkFUSU9OX1NFQ09ORFMpICsgMTtcbiAgICBpZiAobmV3Q3ljbGUgPiB0aGlzLmN5Y2xlKSB7XG4gICAgICB0aGlzLmN5Y2xlID0gbmV3Q3ljbGU7XG4gICAgICB0aGlzLnNjb3JlICs9IDEwMDtcbiAgICAgIHRoaXMuZXZlbnRzLmVtaXQoJ3JpcHBsZScsIHtcbiAgICAgICAgY29sb3I6IDB4M2I5YjhlLFxuICAgICAgICBzdHJlbmd0aDogMS4yNSxcbiAgICAgICAgdGV4dDogYEN5Y2xlICR7dGhpcy5jeWNsZX1gLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgLy8gQWdncmVnYXRlIGhlYWx0aHkgbm9kZSBlZmZlY3RzXG4gICAgbGV0IGJhc2VSZWNvdmVyeVBlclNlYyA9IDA7XG4gICAgbGV0IGVuZXJneVBlclNlYyA9IFNJTV9DT05GSUcuUEFTU0lWRV9FTkVSR1lfUEVSX1NFQztcbiAgICBsZXQgc2NvcmVQZXJTZWMgPSAwO1xuICAgIGxldCByb3V0aW5lQ291bnQgPSAwO1xuXG4gICAgZm9yIChjb25zdCBzbG90IG9mIHRoaXMuc2xvdHMpIHtcbiAgICAgIGlmICghc2xvdC5raW5kKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IGRlZiA9IE5PREVfREVGU1tzbG90LmtpbmRdO1xuICAgICAgY29uc3QgcmF0UGFya011bHQgPSBzbG90LnNoaWVsZGVkID8gMS40IDogMS4wO1xuICAgICAgY29uc3Qgc3luZXJneU11bHQgPSAxICsgc2xvdC5zeW5lcmd5TGlua3MgKiAwLjE2O1xuXG4gICAgICBiYXNlUmVjb3ZlcnlQZXJTZWMgKz0gZGVmLmJhc2VsaW5lUGVyU2VjICogcmF0UGFya011bHQgKiBzeW5lcmd5TXVsdDtcbiAgICAgIGVuZXJneVBlclNlYyArPSBkZWYuZW5lcmd5UGVyU2VjICogKHNsb3Quc2hpZWxkZWQgPyAxLjIgOiAxLjApO1xuICAgICAgc2NvcmVQZXJTZWMgKz0gZGVmLnNjb3JlUGVyU2VjICogc3luZXJneU11bHQ7XG5cbiAgICAgIGlmIChzbG90LmtpbmQgPT09ICdyb3V0aW5lJykgcm91dGluZUNvdW50Kys7XG5cbiAgICAgIC8vIEFkdmFuY2UgaGFydmVzdCBwdWxzZSB0aW1lclxuICAgICAgaWYgKCFzbG90LnB1bHNlUmVhZHkpIHtcbiAgICAgICAgc2xvdC5wdWxzZVRpbWVyIC09IGNsYW1wZWREdDtcbiAgICAgICAgaWYgKHNsb3QucHVsc2VUaW1lciA8PSAwKSB7XG4gICAgICAgICAgc2xvdC5wdWxzZVJlYWR5ID0gdHJ1ZTtcbiAgICAgICAgICBzbG90LnB1bHNlVGltZXIgPSAwO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gTmF0dXJhbCBnZW50bGUgYmFzZWxpbmUgZHJpZnQgKHNsaWdodCBhdHJvcGh5IHdoZW4gYm9hcmQgaXMgZW1wdHkgb3IgdG9sZXJhbmNlIGRlYnQgaXMgaGlnaClcbiAgICBjb25zdCBlbXB0eURyaWZ0ID0gdGhpcy5ub2Rlc0J1aWx0ID09PSAwID8gLTAuNDUgOiAtMC4xODtcbiAgICBjb25zdCBkZWJ0RHJhZyA9IHRoaXMudG9sZXJhbmNlRGVidCA+IDAgPyAtMC4yMiAqICh0aGlzLnRvbGVyYW5jZURlYnQgLyAxOCkgOiAwO1xuICAgIC8vIERpbWluaXNoaW5nIHJldHVybnMgbmVhciAxMDAgc28gcGxheWVyIGJ1aWxkcyBhIHJpY2ggUmF0IFBhcmtcbiAgICBjb25zdCBoaWdoRW5kRnJpY3Rpb24gPSB0aGlzLmJhc2VsaW5lID4gNzUgPyAtMC40MiA6IDA7XG5cbiAgICBjb25zdCBuZXRCYXNlRGVsdGEgPSAoYmFzZVJlY292ZXJ5UGVyU2VjICsgZW1wdHlEcmlmdCArIGRlYnREcmFnICsgaGlnaEVuZEZyaWN0aW9uKSAqIGNsYW1wZWREdDtcbiAgICB0aGlzLmJhc2VsaW5lID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCB0aGlzLmJhc2VsaW5lICsgbmV0QmFzZURlbHRhKSk7XG5cbiAgICAvLyBUb2xlcmFuY2UgZGVidCBkZWNheXMgZmFzdGVyIHdpdGggQmFsYW5jZWQgUm91dGluZSBub2Rlc1xuICAgIGNvbnN0IGRlYnRDbGVhclJhdGUgPSAxLjYgKyByb3V0aW5lQ291bnQgKiAwLjk7XG4gICAgdGhpcy50b2xlcmFuY2VEZWJ0ID0gTWF0aC5tYXgoMCwgdGhpcy50b2xlcmFuY2VEZWJ0IC0gZGVidENsZWFyUmF0ZSAqIGNsYW1wZWREdCk7XG5cbiAgICAvLyBTaG9ydC10ZXJtIGRvcGFtaW5lIGN1cnZlOiByZWxheGVzIHRvd2FyZCAoYmFzZWxpbmUgLSB0b2xlcmFuY2VDcmFzaERpcClcbiAgICBjb25zdCBjcmFzaFRhcmdldCA9IE1hdGgubWF4KDQsIHRoaXMuYmFzZWxpbmUgLSB0aGlzLnRvbGVyYW5jZURlYnQgKiAwLjcyKTtcbiAgICBjb25zdCByZWxheFJhdGUgPSB0aGlzLmRvcGFtaW5lID4gY3Jhc2hUYXJnZXQgPyAxLjQ1IDogMC44NTtcbiAgICB0aGlzLmRvcGFtaW5lICs9IChjcmFzaFRhcmdldCAtIHRoaXMuZG9wYW1pbmUpICogTWF0aC5taW4oMSwgcmVsYXhSYXRlICogY2xhbXBlZER0KTtcbiAgICAvLyBTdWJ0bGUgYmlvbG9naWNhbCBtaWNyby1yaHl0aG1cbiAgICB0aGlzLmRvcGFtaW5lID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCB0aGlzLmRvcGFtaW5lICsgTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMy4xKSAqIDAuMDgpKTtcblxuICAgIC8vIEVuZXJneSAmIFNjb3JlXG4gICAgdGhpcy5lbmVyZ3kgPSBNYXRoLm1pbihTSU1fQ09ORklHLk1BWF9FTkVSR1ksIHRoaXMuZW5lcmd5ICsgZW5lcmd5UGVyU2VjICogY2xhbXBlZER0KTtcbiAgICB0aGlzLnNjb3JlICs9IHNjb3JlUGVyU2VjICogY2xhbXBlZER0O1xuXG4gICAgLy8gTWlsZXN0b25lcyAoNjAlLCA3NSUpXG4gICAgaWYgKHRoaXMuYmFzZWxpbmUgPj0gNjAgJiYgdGhpcy5oaWdoZXN0TWlsZXN0b25lIDwgNjApIHtcbiAgICAgIHRoaXMuaGlnaGVzdE1pbGVzdG9uZSA9IDYwO1xuICAgICAgdGhpcy5zY29yZSArPSAyMDA7XG4gICAgICB0aGlzLmV2ZW50cy5lbWl0KCdtaWxlc3RvbmUnLCB7XG4gICAgICAgIGNvbG9yOiAweDRmYTg4MSxcbiAgICAgICAgc3RyZW5ndGg6IDEuNixcbiAgICAgICAgdGV4dDogJ0Jhc2VsaW5lIDYwJSBcdTIwMTQgQ29sb3JzIFJldHVybmluZyEnLFxuICAgICAgfSk7XG4gICAgICB0aGlzLmV2ZW50cy5lbWl0KCdyaXBwbGUnLCB7IGNvbG9yOiAweDRmYTg4MSwgc3RyZW5ndGg6IDEuNyB9KTtcbiAgICB9IGVsc2UgaWYgKHRoaXMuYmFzZWxpbmUgPj0gODAgJiYgdGhpcy5oaWdoZXN0TWlsZXN0b25lIDwgODApIHtcbiAgICAgIHRoaXMuaGlnaGVzdE1pbGVzdG9uZSA9IDgwO1xuICAgICAgdGhpcy5zY29yZSArPSAzNTA7XG4gICAgICB0aGlzLmV2ZW50cy5lbWl0KCdtaWxlc3RvbmUnLCB7XG4gICAgICAgIGNvbG9yOiAweDNiOWI4ZSxcbiAgICAgICAgc3RyZW5ndGg6IDEuOSxcbiAgICAgICAgdGV4dDogJzgwJSBCYXNlbGluZSEgSG9sZCB0byBMb2NrIFJlc2V0IScsXG4gICAgICB9KTtcbiAgICAgIHRoaXMuZXZlbnRzLmVtaXQoJ3JpcHBsZScsIHsgY29sb3I6IDB4M2I5YjhlLCBzdHJlbmd0aDogMS45IH0pO1xuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBEb3BhbWluZSBTdG9ybSBzdGF0ZSBtYWNoaW5lXG4gICAgdGhpcy51cGRhdGVTdG9ybShjbGFtcGVkRHQpO1xuXG4gICAgLy8gVXBkYXRlIGFjdGl2ZSBTdG9ybSBMdXJlc1xuICAgIGZvciAoY29uc3Qgc2xvdCBvZiB0aGlzLnNsb3RzKSB7XG4gICAgICBpZiAoIXNsb3QubHVyZSkgY29udGludWU7XG4gICAgICBzbG90Lmx1cmUudGltZUxlZnQgLT0gY2xhbXBlZER0O1xuICAgICAgaWYgKHNsb3QubHVyZS50aW1lTGVmdCA8PSAwKSB7XG4gICAgICAgIC8vIEx1cmUgZGV0b25hdGVzOiBoaWphY2tzIGRvcGFtaW5lICYgZHJvcHMgYmFzZWxpbmVcbiAgICAgICAgc2xvdC5sdXJlID0gbnVsbDtcbiAgICAgICAgdGhpcy5kb3BhbWluZSA9IE1hdGgubWluKDEwMCwgdGhpcy5kb3BhbWluZSArIDM0KTtcbiAgICAgICAgdGhpcy5iYXNlbGluZSA9IE1hdGgubWF4KDAsIHRoaXMuYmFzZWxpbmUgLSA5KTtcbiAgICAgICAgdGhpcy50b2xlcmFuY2VEZWJ0ID0gTWF0aC5taW4oNDUsIHRoaXMudG9sZXJhbmNlRGVidCArIDE0KTtcbiAgICAgICAgY29uc3QgcGF5bG9hZDogU2ltRXZlbnRQYXlsb2FkID0ge1xuICAgICAgICAgIHNsb3RJZDogc2xvdC5pZCxcbiAgICAgICAgICBjb2xvcjogTk9ERV9ERUZTLnNwaWtlLmhleENvbG9yLFxuICAgICAgICAgIHN0cmVuZ3RoOiAxLjQ1LFxuICAgICAgICAgIGJhc2VsaW5lRGVsdGE6IC05LFxuICAgICAgICAgIHRleHQ6ICdIaWphY2tlZCEgLTklIEJhc2UnLFxuICAgICAgICB9O1xuICAgICAgICB0aGlzLmV2ZW50cy5lbWl0KCdsdXJlRGV0b25hdGVkJywgcGF5bG9hZCk7XG4gICAgICAgIHRoaXMuZXZlbnRzLmVtaXQoJ3JpcHBsZScsIHBheWxvYWQpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFN0YWJpbGl0eSBMb2NrIHByb2dyZXNzICh3aW4gY29uZGl0aW9uKVxuICAgIGlmICh0aGlzLmJhc2VsaW5lID49IFNJTV9DT05GSUcuVEFSR0VUX0JBU0VMSU5FKSB7XG4gICAgICB0aGlzLnN0YWJpbGl0eVRpbWUgPSBNYXRoLm1pbihcbiAgICAgICAgU0lNX0NPTkZJRy5TVEFCSUxJVFlfR09BTF9TRUNPTkRTLFxuICAgICAgICB0aGlzLnN0YWJpbGl0eVRpbWUgKyBjbGFtcGVkRHQsXG4gICAgICApO1xuICAgICAgaWYgKHRoaXMuc3RhYmlsaXR5VGltZSA+PSBTSU1fQ09ORklHLlNUQUJJTElUWV9HT0FMX1NFQ09ORFMpIHtcbiAgICAgICAgdGhpcy5zY3JlZW4gPSAndmljdG9yeSc7XG4gICAgICAgIHRoaXMuc2NvcmUgKz0gMTAwMDtcbiAgICAgICAgdGhpcy5ldmVudHMuZW1pdCgndmljdG9yeScpO1xuICAgICAgICB0aGlzLmV2ZW50cy5lbWl0KCdzdGF0ZUNoYW5nZScpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc3RhYmlsaXR5VGltZSA9IE1hdGgubWF4KDAsIHRoaXMuc3RhYmlsaXR5VGltZSAtIGNsYW1wZWREdCAqIDAuNDUpO1xuICAgIH1cblxuICAgIC8vIEJ1cm5vdXQgY2hlY2sgKGxvc3MgY29uZGl0aW9uKVxuICAgIGlmICh0aGlzLmJhc2VsaW5lIDw9IDAuNSkge1xuICAgICAgdGhpcy5iYXNlbGluZSA9IDA7XG4gICAgICB0aGlzLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgICB0aGlzLmV2ZW50cy5lbWl0KCdidXJub3V0Jyk7XG4gICAgICB0aGlzLmV2ZW50cy5lbWl0KCdzdGF0ZUNoYW5nZScpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIFJlY29yZCBkdWFsLXdhdmVmb3JtIHNhbXBsZVxuICAgIHRoaXMud2F2ZVNhbXBsZUFjY3VtICs9IGNsYW1wZWREdDtcbiAgICBpZiAodGhpcy53YXZlU2FtcGxlQWNjdW0gPj0gU0lNX0NPTkZJRy5XQVZFX1NBTVBMRV9JTlRFUlZBTCkge1xuICAgICAgdGhpcy53YXZlU2FtcGxlQWNjdW0gPSAwO1xuICAgICAgdGhpcy5wdXNoV2F2ZVNhbXBsZSh0aGlzLmRvcGFtaW5lLCB0aGlzLmJhc2VsaW5lKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVN0b3JtKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnN0b3JtLnRpbWVyIC09IGR0O1xuICAgIGlmICh0aGlzLnN0b3JtLnRpbWVyID4gMCkgcmV0dXJuO1xuXG4gICAgaWYgKHRoaXMuc3Rvcm0ucGhhc2UgPT09ICdjYWxtJykge1xuICAgICAgdGhpcy5zdG9ybS5waGFzZSA9ICd3YXJuaW5nJztcbiAgICAgIHRoaXMuc3Rvcm0udGltZXIgPSBTSU1fQ09ORklHLlNUT1JNX1dBUk5JTkdfRFVSQVRJT047XG4gICAgICB0aGlzLmV2ZW50cy5lbWl0KCdzdG9ybVdhcm5pbmcnKTtcbiAgICB9IGVsc2UgaWYgKHRoaXMuc3Rvcm0ucGhhc2UgPT09ICd3YXJuaW5nJykge1xuICAgICAgdGhpcy5zdG9ybS5waGFzZSA9ICdhY3RpdmUnO1xuICAgICAgdGhpcy5zdG9ybS5jb3VudCsrO1xuICAgICAgdGhpcy5zdG9ybS50aW1lciA9IFNJTV9DT05GSUcuU1RPUk1fQUNUSVZFX0RVUkFUSU9OO1xuICAgICAgdGhpcy5zcGF3blN0b3JtTHVyZXMoKTtcbiAgICAgIHRoaXMuZXZlbnRzLmVtaXQoJ3N0b3JtU3RhcnQnKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zdG9ybS5waGFzZSA9ICdjYWxtJztcbiAgICAgIHRoaXMuc3Rvcm0udGltZXIgPSBNYXRoLm1heCgxNCwgU0lNX0NPTkZJRy5TVE9STV9DQUxNX0RVUkFUSU9OIC0gdGhpcy5zdG9ybS5jb3VudCAqIDEuMik7XG4gICAgICB0aGlzLmV2ZW50cy5lbWl0KCdzdG9ybUVuZCcpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcHVzaFdhdmVTYW1wbGUoZG9wYW1pbmU6IG51bWJlciwgYmFzZWxpbmU6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMud2F2ZUhpc3RvcnkucHVzaCh7IGRvcGFtaW5lLCBiYXNlbGluZSB9KTtcbiAgICBpZiAodGhpcy53YXZlSGlzdG9yeS5sZW5ndGggPiBTSU1fQ09ORklHLldBVkVfSElTVE9SWV9NQVgpIHtcbiAgICAgIHRoaXMud2F2ZUhpc3Rvcnkuc2hpZnQoKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgZ2V0UHVibGljU3RhdGUoKTogR2FtZVB1YmxpY1N0YXRlIHtcbiAgICBjb25zdCBzdGFiaWxpdHlQY3QgPSBNYXRoLnJvdW5kKFxuICAgICAgKHRoaXMuc3RhYmlsaXR5VGltZSAvIFNJTV9DT05GSUcuU1RBQklMSVRZX0dPQUxfU0VDT05EUykgKiAxMDAsXG4gICAgKTtcbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIHNjb3JlOiBNYXRoLnJvdW5kKHRoaXMuc2NvcmUpLFxuICAgICAgbGl2ZXM6IE1hdGgubWF4KDAsIE1hdGguY2VpbCh0aGlzLmJhc2VsaW5lIC8gMjApKSxcbiAgICAgIGJhc2VsaW5lOiBNYXRoLnJvdW5kKHRoaXMuYmFzZWxpbmUpLFxuICAgICAgZG9wYW1pbmU6IE1hdGgucm91bmQodGhpcy5kb3BhbWluZSksXG4gICAgICBlbmVyZ3k6IE1hdGguZmxvb3IodGhpcy5lbmVyZ3kpLFxuICAgICAgY3ljbGU6IHRoaXMuY3ljbGUsXG4gICAgICBzdGFiaWxpdHlQY3QsXG4gICAgICBzdG9ybVBoYXNlOiB0aGlzLnN0b3JtLnBoYXNlLFxuICAgICAgbm9kZXNCdWlsdDogdGhpcy5ub2Rlc0J1aWx0LFxuICAgICAgc3Rvcm1zUmVzaXN0ZWQ6IHRoaXMuc3Rvcm1zUmVzaXN0ZWQsXG4gICAgICBzcGlrZXNUYWtlbjogdGhpcy5zcGlrZXNUYWtlbixcbiAgICAgIHNlbGVjdGVkVG9vbDogdGhpcy5zZWxlY3RlZFRvb2wsXG4gICAgICBwbGF5ZXI6IHsgeDogMCwgeTogMCB9LFxuICAgIH07XG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgdHlwZSBTZnhLZXkgPVxuICB8ICdwbGFjZSdcbiAgfCAncmlwcGxlJ1xuICB8ICdzcGlrZSdcbiAgfCAncmVzaXN0J1xuICB8ICdzdG9ybV93YXJuJ1xuICB8ICdoYXJ2ZXN0J1xuICB8ICd2aWN0b3J5J1xuICB8ICdidXJub3V0JztcblxuZXhwb3J0IGNsYXNzIEF1ZGlvQ29udHJvbGxlciB7XG4gIHByaXZhdGUgYXVkaW86IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5hdWRpbyA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4zMixcbiAgICAgIHNmeFZvbHVtZTogMC42NSxcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAncmVjZXB0b3JfcmVzZXRfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA1NSxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBhc3luYyBwcmVsb2FkKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgdGhpcy5hdWRpby5sb2FkKHtcbiAgICAgICAgYmdtOiAnYXNzZXRzL2F1ZGlvL2FtYmllbnRfYmdtLm1wMycsXG4gICAgICAgIHBsYWNlOiAnYXNzZXRzL2F1ZGlvL3BsYWNlLndhdicsXG4gICAgICAgIHJpcHBsZTogJ2Fzc2V0cy9hdWRpby9yaXBwbGUud2F2JyxcbiAgICAgICAgc3Bpa2U6ICdhc3NldHMvYXVkaW8vc3Bpa2Uud2F2JyxcbiAgICAgICAgcmVzaXN0OiAnYXNzZXRzL2F1ZGlvL3Jlc2lzdC53YXYnLFxuICAgICAgICBzdG9ybV93YXJuOiAnYXNzZXRzL2F1ZGlvL3N0b3JtX3dhcm4ud2F2JyxcbiAgICAgICAgaGFydmVzdDogJ2Fzc2V0cy9hdWRpby9oYXJ2ZXN0LndhdicsXG4gICAgICAgIHZpY3Rvcnk6ICdhc3NldHMvYXVkaW8vdmljdG9yeS53YXYnLFxuICAgICAgICBidXJub3V0OiAnYXNzZXRzL2F1ZGlvL2J1cm5vdXQud2F2JyxcbiAgICAgIH0pO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFpbCBncmFjZWZ1bGx5IGluIGhlYWRsZXNzL25vLWF1ZGlvIGVudmlyb25tZW50c1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5hdWRpby5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiA2MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHBsYXkoa2V5OiBTZnhLZXksIG9wdHM/OiB7IHZvbHVtZT86IG51bWJlcjsgaml0dGVyPzogbnVtYmVyIH0pOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeChrZXksIHtcbiAgICAgIHZvbHVtZTogb3B0cz8udm9sdW1lID8/IDAuNzIsXG4gICAgICBqaXR0ZXI6IG9wdHM/LmppdHRlciA/PyAwLjA1LFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICByZXR1cm4gbXV0ZWQ7XG4gIH1cblxuICBwdWJsaWMgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBOT0RFX0RFRlMsIFNJTV9DT05GSUcsIFRPT0xfT1JERVIgfSBmcm9tICcuL2NvbmZpZyc7XG5pbXBvcnQgeyBSZWNlcHRvclNpbXVsYXRpb24gfSBmcm9tICcuL3NpbXVsYXRpb24nO1xuaW1wb3J0IHsgQXVkaW9Db250cm9sbGVyIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBOb2RlS2luZCB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY2xhc3MgSHVkQ29udHJvbGxlciB7XG4gIHByaXZhdGUgc2ltOiBSZWNlcHRvclNpbXVsYXRpb247XG4gIHByaXZhdGUgYXVkaW86IEF1ZGlvQ29udHJvbGxlcjtcblxuICBwcml2YXRlIGdhbWVDb250YWluZXI6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZExheWVyOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0aXRsZU92ZXJsYXk6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHBhdXNlT3ZlcmxheTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZW5kT3ZlcmxheTogSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBlbEN5Y2xlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEVuZXJneTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxTY29yZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxCYXNlbGluZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxEb3BhbWluZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxTdGFiaWxpdHlGaWxsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFN0YWJpbGl0eVBjdDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxCYW5uZXI6IEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgYnRuU3RhcnQ6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bk11dGU6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0blBhdXNlOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5SZXN1bWU6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0blBhdXNlUmVzdGFydDogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuUmVzdGFydDogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBlbmRFeWVicm93OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbmRUaXRsZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZW5kTWVzc2FnZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZW5kQmFzZWxpbmU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVuZFNjb3JlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbmRSZXNpc3RlZDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZW5kU3Bpa2VzOiBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIHdhdmVDYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIHdhdmVDdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCB8IG51bGw7XG4gIHByaXZhdGUgcGFsZXR0ZUJhcjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdG9vbEJ1dHRvbnMgPSBuZXcgTWFwPE5vZGVLaW5kLCBIVE1MQnV0dG9uRWxlbWVudD4oKTtcblxuICBwcml2YXRlIGJhbm5lclRpbWVvdXQ6IG51bWJlciB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGxhc3RTY3JlZW4gPSAnJztcblxuICBjb25zdHJ1Y3RvcihzaW06IFJlY2VwdG9yU2ltdWxhdGlvbiwgYXVkaW86IEF1ZGlvQ29udHJvbGxlcikge1xuICAgIHRoaXMuc2ltID0gc2ltO1xuICAgIHRoaXMuYXVkaW8gPSBhdWRpbztcblxuICAgIHRoaXMuZ2FtZUNvbnRhaW5lciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnYW1lLWNvbnRhaW5lcicpITtcbiAgICB0aGlzLmh1ZExheWVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1sYXllcicpITtcbiAgICB0aGlzLnRpdGxlT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1vdmVybGF5JykhO1xuICAgIHRoaXMucGF1c2VPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3BhdXNlLW92ZXJsYXknKSE7XG4gICAgdGhpcy5lbmRPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC1vdmVybGF5JykhO1xuXG4gICAgdGhpcy5lbEN5Y2xlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1jeWNsZScpITtcbiAgICB0aGlzLmVsRW5lcmd5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1lbmVyZ3knKSE7XG4gICAgdGhpcy5lbFNjb3JlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zY29yZScpITtcbiAgICB0aGlzLmVsQmFzZWxpbmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWJhc2VsaW5lJykhO1xuICAgIHRoaXMuZWxEb3BhbWluZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtZG9wYW1pbmUnKSE7XG4gICAgdGhpcy5lbFN0YWJpbGl0eUZpbGwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXN0YWJpbGl0eS1maWxsJykhO1xuICAgIHRoaXMuZWxTdGFiaWxpdHlQY3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXN0YWJpbGl0eS1wY3QnKSE7XG4gICAgdGhpcy5lbEJhbm5lciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGF0dXMtYmFubmVyJykhO1xuXG4gICAgdGhpcy5idG5TdGFydCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmJ0bk11dGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmJ0blBhdXNlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1wYXVzZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuYnRuUmVzdW1lID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXN1bWUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmJ0blBhdXNlUmVzdGFydCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcGF1c2UtcmVzdGFydCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuYnRuUmVzdGFydCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmVzdGFydCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgdGhpcy5lbmRFeWVicm93ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC1leWVicm93JykhO1xuICAgIHRoaXMuZW5kVGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZW5kLXRpdGxlJykhO1xuICAgIHRoaXMuZW5kTWVzc2FnZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQtbWVzc2FnZScpITtcbiAgICB0aGlzLmVuZEJhc2VsaW5lID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC1iYXNlbGluZScpITtcbiAgICB0aGlzLmVuZFNjb3JlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC1zY29yZScpITtcbiAgICB0aGlzLmVuZFJlc2lzdGVkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC1yZXNpc3RlZCcpITtcbiAgICB0aGlzLmVuZFNwaWtlcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQtc3Bpa2VzJykhO1xuXG4gICAgdGhpcy53YXZlQ2FudmFzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3dhdmVmb3JtLWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50O1xuICAgIHRoaXMud2F2ZUN0eCA9IHRoaXMud2F2ZUNhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICAgIHRoaXMucGFsZXR0ZUJhciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwYWxldHRlLWJhcicpITtcblxuICAgIHRoaXMuYnVpbGRQYWxldHRlKCk7XG4gICAgdGhpcy5iaW5kQ29udHJvbHMoKTtcbiAgICB0aGlzLmJpbmRTaW1FdmVudHMoKTtcbiAgICB0aGlzLnVwZGF0ZU11dGVJY29uKCk7XG4gIH1cblxuICBwdWJsaWMgc2V0U2NlbmVSZWFkeSgpOiB2b2lkIHtcbiAgICB0aGlzLmJ0blN0YXJ0LmRpc2FibGVkID0gZmFsc2U7XG4gICAgdGhpcy5idG5TdGFydC50ZXh0Q29udGVudCA9ICdCZWdpbiBSZXNldCc7XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkUGFsZXR0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLnBhbGV0dGVCYXIuaW5uZXJIVE1MID0gJyc7XG4gICAgVE9PTF9PUkRFUi5mb3JFYWNoKChraW5kLCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IGRlZiA9IE5PREVfREVGU1traW5kXTtcbiAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIGJ0bi5jbGFzc05hbWUgPSBgdG9vbC1idG4ke2tpbmQgPT09ICdzcGlrZScgPyAnIHNwaWtlLWJ0bicgOiAnJ31gO1xuICAgICAgYnRuLnN0eWxlLnNldFByb3BlcnR5KCctLXRvb2wtY29sb3InLCBkZWYuY29sb3IpO1xuICAgICAgYnRuLmRhdGFzZXQudG9vbCA9IGtpbmQ7XG4gICAgICBidG4uaW5uZXJIVE1MID0gYFxuICAgICAgICA8aW1nIGNsYXNzPVwidG9vbC1pY29uXCIgc3JjPVwiJHtkZWYuc3ByaXRlVXJsfVwiIGFsdD1cIiR7ZGVmLm5hbWV9XCIgLz5cbiAgICAgICAgPGRpdiBjbGFzcz1cInRvb2wtbWV0YVwiPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwidG9vbC1uYW1lXCI+JHtkZWYubmFtZX08L3NwYW4+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJ0b29sLXN1YlwiPiR7ZGVmLnNob3J0RGVzY308L3NwYW4+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8c3BhbiBjbGFzcz1cInRvb2wtY29zdFwiPiR7a2luZCA9PT0gJ3NwaWtlJyA/ICcrNFx1MjZBMScgOiBgJHtkZWYuY29zdH1cdTI2QTFgfTwvc3Bhbj5cbiAgICAgIGA7XG4gICAgICBidG4udGl0bGUgPSBgJHtkZWYubmFtZX0gKCR7aWR4ICsgMX0pOiAke2RlZi5zaG9ydERlc2N9YDtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChlKSA9PiB7XG4gICAgICAgIGUuc3RvcFByb3BhZ2F0aW9uKCk7XG4gICAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgaWYgKGtpbmQgPT09ICdzcGlrZScpIHtcbiAgICAgICAgICB0aGlzLnNpbS50cmlnZ2VyUXVpY2tTcGlrZSgpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMuc2ltLnNlbGVjdFRvb2woa2luZCk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuICAgICAgdGhpcy5wYWxldHRlQmFyLmFwcGVuZENoaWxkKGJ0bik7XG4gICAgICB0aGlzLnRvb2xCdXR0b25zLnNldChraW5kLCBidG4pO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kQ29udHJvbHMoKTogdm9pZCB7XG4gICAgY29uc3Qgc3RhcnRBY3Rpb24gPSAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5idG5TdGFydC5kaXNhYmxlZCkgcmV0dXJuO1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdyaXBwbGUnLCB7IHZvbHVtZTogMC41NSB9KTtcbiAgICAgIHRoaXMuc2ltLnN0YXJ0KCk7XG4gICAgfTtcblxuICAgIHRoaXMuYnRuU3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBzdGFydEFjdGlvbik7XG5cbiAgICB0aGlzLmJ0bk11dGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMudXBkYXRlTXV0ZUljb24oKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuUGF1c2UuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5zaW0uc2NyZWVuID09PSAncGxheWluZycpIHRoaXMuc2ltLnBhdXNlKCk7XG4gICAgICBlbHNlIGlmICh0aGlzLnNpbS5zY3JlZW4gPT09ICdwYXVzZWQnKSB0aGlzLnNpbS5yZXN1bWUoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuUmVzdW1lLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5zaW0ucmVzdW1lKCk7XG4gICAgfSk7XG5cbiAgICBjb25zdCByZXN0YXJ0QWN0aW9uID0gKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdyaXBwbGUnLCB7IHZvbHVtZTogMC41NSB9KTtcbiAgICAgIHRoaXMuc2ltLnJlc2V0KGZhbHNlKTtcbiAgICB9O1xuICAgIHRoaXMuYnRuUGF1c2VSZXN0YXJ0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgcmVzdGFydEFjdGlvbik7XG4gICAgdGhpcy5idG5SZXN0YXJ0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgcmVzdGFydEFjdGlvbik7XG4gIH1cblxuICBwcml2YXRlIGJpbmRTaW1FdmVudHMoKTogdm9pZCB7XG4gICAgdGhpcy5zaW0uZXZlbnRzLm9uKCdzdG9ybVdhcm5pbmcnLCAoKSA9PiB7XG4gICAgICB0aGlzLnNob3dCYW5uZXIoJ0RPUEFNSU5FIFNUT1JNIEFQUFJPQUNISU5HIFx1MjAxNCBQcmVwYXJlIHRvIHJlc2lzdCBtYWdlbnRhIGx1cmVzIScsICd3YXJuaW5nJywgNDIwMCk7XG4gICAgfSk7XG4gICAgdGhpcy5zaW0uZXZlbnRzLm9uKCdzdG9ybVN0YXJ0JywgKCkgPT4ge1xuICAgICAgdGhpcy5zaG93QmFubmVyKCdET1BBTUlORSBTVE9STSBBQ1RJVkUgXHUyMDE0IFRhcCBtYWdlbnRhIGNyeXN0YWxzIHRvIFJlc2lzdCEnLCAnc3Rvcm0nLCA2NTAwKTtcbiAgICB9KTtcbiAgICB0aGlzLnNpbS5ldmVudHMub24oJ3N0b3JtRW5kJywgKCkgPT4ge1xuICAgICAgdGhpcy5zaG93QmFubmVyKCdTdG9ybSBQYXNzZWQgXHUyMDE0IEJhc2VsaW5lIHJlY2VwdG9ycyBzdGFiaWxpemluZy4nLCAncG9zaXRpdmUnLCAzMDAwKTtcbiAgICB9KTtcbiAgICB0aGlzLnNpbS5ldmVudHMub24oJ21pbGVzdG9uZScsIChwKSA9PiB7XG4gICAgICBpZiAocD8udGV4dCkgdGhpcy5zaG93QmFubmVyKHAudGV4dCwgJ3Bvc2l0aXZlJywgNDIwMCk7XG4gICAgfSk7XG4gICAgdGhpcy5zaW0uZXZlbnRzLm9uKCdzcGlrZVRyaWdnZXJlZCcsICgpID0+IHtcbiAgICAgIHRoaXMuc2hvd0Jhbm5lcignQVJUSUZJQ0lBTCBTUElLRSBcdTIwMTQgSW5zdGFudCBlbmVyZ3ksIGJ1dCByZWNlcHRvciB0b2xlcmFuY2UgZHJvcHMgYmFzZWxpbmUhJywgJ3N0b3JtJywgMzYwMCk7XG4gICAgfSk7XG4gICAgdGhpcy5zaW0uZXZlbnRzLm9uKCdzdGF0ZUNoYW5nZScsICgpID0+IHtcbiAgICAgIHRoaXMuc3luYygpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHNob3dCYW5uZXIoXG4gICAgdGV4dDogc3RyaW5nLFxuICAgIHRvbmU6ICduZXV0cmFsJyB8ICd3YXJuaW5nJyB8ICdzdG9ybScgfCAncG9zaXRpdmUnID0gJ25ldXRyYWwnLFxuICAgIGR1cmF0aW9uTXMgPSAzMDAwLFxuICApOiB2b2lkIHtcbiAgICB0aGlzLmVsQmFubmVyLnRleHRDb250ZW50ID0gdGV4dDtcbiAgICB0aGlzLmVsQmFubmVyLmNsYXNzTmFtZSA9IHRvbmUgPT09ICduZXV0cmFsJyA/ICd2aXNpYmxlJyA6IGB2aXNpYmxlICR7dG9uZX1gO1xuICAgIGlmICh0aGlzLmJhbm5lclRpbWVvdXQgIT09IG51bGwpIHtcbiAgICAgIHdpbmRvdy5jbGVhclRpbWVvdXQodGhpcy5iYW5uZXJUaW1lb3V0KTtcbiAgICB9XG4gICAgdGhpcy5iYW5uZXJUaW1lb3V0ID0gd2luZG93LnNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgdGhpcy5lbEJhbm5lci5jbGFzc0xpc3QucmVtb3ZlKCd2aXNpYmxlJyk7XG4gICAgICB0aGlzLmJhbm5lclRpbWVvdXQgPSBudWxsO1xuICAgIH0sIGR1cmF0aW9uTXMpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVNdXRlSWNvbigpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5hdWRpby5pc011dGVkKCkpIHtcbiAgICAgIHRoaXMuYnRuTXV0ZS5pbm5lckhUTUwgPSBgPHN2ZyB3aWR0aD1cIjE4XCIgaGVpZ2h0PVwiMThcIiB2aWV3Qm94PVwiMCAwIDI0IDI0XCIgZmlsbD1cIm5vbmVcIiBzdHJva2U9XCJjdXJyZW50Q29sb3JcIiBzdHJva2Utd2lkdGg9XCIyLjJcIiBzdHJva2UtbGluZWNhcD1cInJvdW5kXCIgc3Ryb2tlLWxpbmVqb2luPVwicm91bmRcIiBhcmlhLWhpZGRlbj1cInRydWVcIj48cG9seWdvbiBwb2ludHM9XCIxMSA1IDYgOSAyIDkgMiAxNSA2IDE1IDExIDE5IDExIDVcIi8+PGxpbmUgeDE9XCIyMlwiIHkxPVwiOVwiIHgyPVwiMTZcIiB5Mj1cIjE1XCIvPjxsaW5lIHgxPVwiMTZcIiB5MT1cIjlcIiB4Mj1cIjIyXCIgeTI9XCIxNVwiLz48L3N2Zz5gO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmJ0bk11dGUuaW5uZXJIVE1MID0gYDxzdmcgd2lkdGg9XCIxOFwiIGhlaWdodD1cIjE4XCIgdmlld0JveD1cIjAgMCAyNCAyNFwiIGZpbGw9XCJub25lXCIgc3Ryb2tlPVwiY3VycmVudENvbG9yXCIgc3Ryb2tlLXdpZHRoPVwiMi4yXCIgc3Ryb2tlLWxpbmVjYXA9XCJyb3VuZFwiIHN0cm9rZS1saW5lam9pbj1cInJvdW5kXCIgYXJpYS1oaWRkZW49XCJ0cnVlXCI+PHBvbHlnb24gcG9pbnRzPVwiMTEgNSA2IDkgMiA5IDIgMTUgNiAxNSAxMSAxOSAxMSA1XCIvPjxwYXRoIGQ9XCJNMTUuNTQgOC40NmE1IDUgMCAwIDEgMCA3LjA3XCIvPjxwYXRoIGQ9XCJNMTkuMDcgNC45M2ExMCAxMCAwIDAgMSAwIDE0LjE0XCIvPjwvc3ZnPmA7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHN5bmMoKTogdm9pZCB7XG4gICAgY29uc3Qgc3QgPSB0aGlzLnNpbS5nZXRQdWJsaWNTdGF0ZSgpO1xuXG4gICAgLy8gVG9nZ2xlIHNjcmVlbnNcbiAgICBpZiAoc3Quc2NyZWVuICE9PSB0aGlzLmxhc3RTY3JlZW4pIHtcbiAgICAgIHRoaXMubGFzdFNjcmVlbiA9IHN0LnNjcmVlbjtcbiAgICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHN0LnNjcmVlbiAhPT0gJ3RpdGxlJyk7XG4gICAgICB0aGlzLnBhdXNlT3ZlcmxheS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBzdC5zY3JlZW4gIT09ICdwYXVzZWQnKTtcbiAgICAgIHRoaXMuaHVkTGF5ZXIuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgc3Quc2NyZWVuID09PSAndGl0bGUnKTtcblxuICAgICAgY29uc3QgaXNFbmQgPSBzdC5zY3JlZW4gPT09ICd2aWN0b3J5JyB8fCBzdC5zY3JlZW4gPT09ICdnYW1lb3Zlcic7XG4gICAgICB0aGlzLmVuZE92ZXJsYXkuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIWlzRW5kKTtcblxuICAgICAgaWYgKGlzRW5kKSB7XG4gICAgICAgIGlmIChzdC5zY3JlZW4gPT09ICd2aWN0b3J5Jykge1xuICAgICAgICAgIHRoaXMuZW5kRXllYnJvdy50ZXh0Q29udGVudCA9ICdSZWNlcHRvciBTZW5zaXRpdml0eSBSZXN0b3JlZCc7XG4gICAgICAgICAgdGhpcy5lbmRUaXRsZS50ZXh0Q29udGVudCA9ICdSZWNlcHRvciBSZXNldCEnO1xuICAgICAgICAgIHRoaXMuZW5kTWVzc2FnZS50ZXh0Q29udGVudCA9XG4gICAgICAgICAgICAnWW91ciBiYWxhbmNlZCBSYXQgUGFyayBlbnZpcm9ubWVudCBhbmQgaGVhbHRoeSByb3V0aW5lcyByZWJ1aWx0IHN1c3RhaW5hYmxlIGJhc2VsaW5lIGpveVx1MjAxNG1ha2luZyBldmVyeWRheSBsaWZlIHZpdmlkIGFnYWluLic7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdGhpcy5lbmRFeWVicm93LnRleHRDb250ZW50ID0gJ1RvbGVyYW5jZSBPdmVybG9hZCc7XG4gICAgICAgICAgdGhpcy5lbmRUaXRsZS50ZXh0Q29udGVudCA9ICdCYXNlbGluZSBHcmF5LU91dCc7XG4gICAgICAgICAgdGhpcy5lbmRNZXNzYWdlLnRleHRDb250ZW50ID1cbiAgICAgICAgICAgICdSZXBlYXRlZCBhcnRpZmljaWFsIHNwaWtlcyBudW1iZWQgcmVjZXB0b3Igc2Vuc2l0aXZpdHkuIEJ1aWxkIFJhdCBQYXJrIHNhbmN0dWFyaWVzIGFuZCBSb3V0aW5lcyBlYXJseSB0byByZXNpc3Qgc3Rvcm1zIHdpdGhvdXQgY3Jhc2hpbmcuJztcbiAgICAgICAgfVxuICAgICAgICB0aGlzLmVuZEJhc2VsaW5lLnRleHRDb250ZW50ID0gYCR7c3QuYmFzZWxpbmV9JWA7XG4gICAgICAgIHRoaXMuZW5kU2NvcmUudGV4dENvbnRlbnQgPSBgJHtzdC5zY29yZX1gO1xuICAgICAgICB0aGlzLmVuZFJlc2lzdGVkLnRleHRDb250ZW50ID0gYCR7c3Quc3Rvcm1zUmVzaXN0ZWR9YDtcbiAgICAgICAgdGhpcy5lbmRTcGlrZXMudGV4dENvbnRlbnQgPSBgJHtzdC5zcGlrZXNUYWtlbn1gO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBudW1lcmljIHRlbGVtZXRyeVxuICAgIHRoaXMuZWxDeWNsZS50ZXh0Q29udGVudCA9IGAke3N0LmN5Y2xlfWA7XG4gICAgdGhpcy5lbEVuZXJneS50ZXh0Q29udGVudCA9IGAke3N0LmVuZXJneX0vJHtTSU1fQ09ORklHLk1BWF9FTkVSR1l9YDtcbiAgICB0aGlzLmVsU2NvcmUudGV4dENvbnRlbnQgPSBgJHtzdC5zY29yZX1gO1xuICAgIHRoaXMuZWxCYXNlbGluZS50ZXh0Q29udGVudCA9IGAke3N0LmJhc2VsaW5lfSVgO1xuICAgIHRoaXMuZWxEb3BhbWluZS50ZXh0Q29udGVudCA9IGAke3N0LmRvcGFtaW5lfSVgO1xuICAgIHRoaXMuZWxTdGFiaWxpdHlGaWxsLnN0eWxlLndpZHRoID0gYCR7c3Quc3RhYmlsaXR5UGN0fSVgO1xuICAgIHRoaXMuZWxTdGFiaWxpdHlQY3QudGV4dENvbnRlbnQgPSBgJHtzdC5zdGFiaWxpdHlQY3R9JWA7XG5cbiAgICAvLyBQcm9ncmVzc2l2ZSBncmF5LW91dCAvIGRlc2F0dXJhdGlvbiB3aGVuIGJhc2VsaW5lIGRyb3BzIGxvd1xuICAgIGlmIChzdC5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIHRoaXMuZ2FtZUNvbnRhaW5lci5zdHlsZS5maWx0ZXIgPSAnc2F0dXJhdGUoMSknO1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBCZWxvdyA1NSUgYmFzZWxpbmUgLT4gcHJvZ3Jlc3NpdmVseSBkZXNhdHVyYXRlIGRvd24gdG8gMC4xNjsgYWJvdmUgNzUlIC0+IGJsb29tIHdhcm1seSB1cCB0byAxLjE1XG4gICAgICBsZXQgc2F0ID0gMS4wO1xuICAgICAgaWYgKHRoaXMuc2ltLmJhc2VsaW5lIDwgNTUpIHtcbiAgICAgICAgc2F0ID0gMC4xNiArICh0aGlzLnNpbS5iYXNlbGluZSAvIDU1KSAqIDAuODQ7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBzYXQgPSAxLjAgKyAoKHRoaXMuc2ltLmJhc2VsaW5lIC0gNTUpIC8gNDUpICogMC4xNjtcbiAgICAgIH1cbiAgICAgIHRoaXMuZ2FtZUNvbnRhaW5lci5zdHlsZS5maWx0ZXIgPSBgc2F0dXJhdGUoJHtzYXQudG9GaXhlZCgyKX0pYDtcbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgcGFsZXR0ZSBidXR0b25zXG4gICAgZm9yIChjb25zdCBba2luZCwgYnRuXSBvZiB0aGlzLnRvb2xCdXR0b25zLmVudHJpZXMoKSkge1xuICAgICAgY29uc3QgZGVmID0gTk9ERV9ERUZTW2tpbmRdO1xuICAgICAgYnRuLmNsYXNzTGlzdC50b2dnbGUoJ3NlbGVjdGVkJywgc3Quc2VsZWN0ZWRUb29sID09PSBraW5kKTtcbiAgICAgIGNvbnN0IGFmZm9yZGFibGUgPSBraW5kID09PSAnc3Bpa2UnIHx8IHRoaXMuc2ltLmVuZXJneSA+PSBkZWYuY29zdDtcbiAgICAgIGJ0bi5jbGFzc0xpc3QudG9nZ2xlKCd1bmFmZm9yZGFibGUnLCAhYWZmb3JkYWJsZSk7XG4gICAgfVxuXG4gICAgLy8gRHJhdyBsaXZlIGR1YWwtd2F2ZWZvcm0gb3NjaWxsb3Njb3BlXG4gICAgdGhpcy5kcmF3V2F2ZWZvcm0oKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1dhdmVmb3JtKCk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMud2F2ZUN0eDtcbiAgICBpZiAoIWN0eCkgcmV0dXJuO1xuXG4gICAgY29uc3QgcmVjdCA9IHRoaXMud2F2ZUNhbnZhcy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICBpZiAocmVjdC53aWR0aCA8IDEwIHx8IHJlY3QuaGVpZ2h0IDwgMTApIHJldHVybjtcblxuICAgIGNvbnN0IGRwciA9IE1hdGgubWluKHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvIHx8IDEsIDIpO1xuICAgIGNvbnN0IHcgPSBNYXRoLnJvdW5kKHJlY3Qud2lkdGggKiBkcHIpO1xuICAgIGNvbnN0IGggPSBNYXRoLnJvdW5kKHJlY3QuaGVpZ2h0ICogZHByKTtcbiAgICBpZiAodGhpcy53YXZlQ2FudmFzLndpZHRoICE9PSB3IHx8IHRoaXMud2F2ZUNhbnZhcy5oZWlnaHQgIT09IGgpIHtcbiAgICAgIHRoaXMud2F2ZUNhbnZhcy53aWR0aCA9IHc7XG4gICAgICB0aGlzLndhdmVDYW52YXMuaGVpZ2h0ID0gaDtcbiAgICB9XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zY2FsZShkcHIsIGRwcik7XG4gICAgY29uc3QgY3cgPSByZWN0LndpZHRoO1xuICAgIGNvbnN0IGNoID0gcmVjdC5oZWlnaHQ7XG5cbiAgICBjdHguY2xlYXJSZWN0KDAsIDAsIGN3LCBjaCk7XG5cbiAgICAvLyBTdWJ0bGUgaG9yaXpvbnRhbCBncmlkIGxpbmVzICgyNSUsIDUwJSwgODAlIGdvYWwpXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMzgsIDQ4LCA2MSwgMC4wOCknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgIGZvciAoY29uc3QgcGN0IG9mIFsyNSwgNTBdKSB7XG4gICAgICBjb25zdCB5ID0gY2ggLSAocGN0IC8gMTAwKSAqIChjaCAtIDgpIC0gNDtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oMCwgeSk7XG4gICAgICBjdHgubGluZVRvKGN3LCB5KTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG5cbiAgICAvLyA4MCUgVGFyZ2V0IFN0YWJpbGl0eSBEYXNoZWQgTGluZVxuICAgIGNvbnN0IGdvYWxZID0gY2ggLSAoU0lNX0NPTkZJRy5UQVJHRVRfQkFTRUxJTkUgLyAxMDApICogKGNoIC0gOCkgLSA0O1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnNldExpbmVEYXNoKFs0LCA0XSk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoNTksIDE1NSwgMTQyLCAwLjU1KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuMjU7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oMCwgZ29hbFkpO1xuICAgIGN0eC5saW5lVG8oY3csIGdvYWxZKTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcblxuICAgIGNvbnN0IHNhbXBsZXMgPSB0aGlzLnNpbS53YXZlSGlzdG9yeTtcbiAgICBpZiAoc2FtcGxlcy5sZW5ndGggPCAyKSB7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IHN0ZXBYID0gY3cgLyAoU0lNX0NPTkZJRy5XQVZFX0hJU1RPUllfTUFYIC0gMSk7XG4gICAgY29uc3Qgc3RhcnRYID0gY3cgLSAoc2FtcGxlcy5sZW5ndGggLSAxKSAqIHN0ZXBYO1xuICAgIGNvbnN0IG1hcFkgPSAodmFsOiBudW1iZXIpID0+IGNoIC0gKHZhbCAvIDEwMCkgKiAoY2ggLSAxMCkgLSA1O1xuXG4gICAgLy8gU29mdCBhcmVhIGZpbGwgdW5kZXIgQmFzZWxpbmUgU2Vuc2l0aXZpdHkgY3VydmVcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhzdGFydFgsIGNoKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHNhbXBsZXMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGN0eC5saW5lVG8oc3RhcnRYICsgaSAqIHN0ZXBYLCBtYXBZKHNhbXBsZXNbaV0uYmFzZWxpbmUpKTtcbiAgICB9XG4gICAgY3R4LmxpbmVUbyhzdGFydFggKyAoc2FtcGxlcy5sZW5ndGggLSAxKSAqIHN0ZXBYLCBjaCk7XG4gICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgIGNvbnN0IGdyYWQgPSBjdHguY3JlYXRlTGluZWFyR3JhZGllbnQoMCwgMCwgMCwgY2gpO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDU5LCAxNTUsIDE0MiwgMC4yOCknKTtcbiAgICBncmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSg1OSwgMTU1LCAxNDIsIDAuMDIpJyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGdyYWQ7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIC8vIEN1cnZlIDE6IFNob3J0LXRlcm0gRG9wYW1pbmUgKHZpdmlkIG1hZ2VudGEtY29yYWwgdHJhY2UpXG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc2FtcGxlcy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3QgeCA9IHN0YXJ0WCArIGkgKiBzdGVwWDtcbiAgICAgIGNvbnN0IHkgPSBtYXBZKHNhbXBsZXNbaV0uZG9wYW1pbmUpO1xuICAgICAgaWYgKGkgPT09IDApIGN0eC5tb3ZlVG8oeCwgeSk7XG4gICAgICBlbHNlIGN0eC5saW5lVG8oeCwgeSk7XG4gICAgfVxuICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjRDkzRTg3JztcbiAgICBjdHgubGluZVdpZHRoID0gMS44O1xuICAgIGN0eC5saW5lSm9pbiA9ICdyb3VuZCc7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gQ3VydmUgMjogTG9uZy10ZXJtIEJhc2VsaW5lIFNlbnNpdGl2aXR5IChzbW9vdGggdGhpY2sgdGVhbCBjdXJ2ZSlcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzYW1wbGVzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCB4ID0gc3RhcnRYICsgaSAqIHN0ZXBYO1xuICAgICAgY29uc3QgeSA9IG1hcFkoc2FtcGxlc1tpXS5iYXNlbGluZSk7XG4gICAgICBpZiAoaSA9PT0gMCkgY3R4Lm1vdmVUbyh4LCB5KTtcbiAgICAgIGVsc2UgY3R4LmxpbmVUbyh4LCB5KTtcbiAgICB9XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJyMyRjhGODMnO1xuICAgIGN0eC5saW5lV2lkdGggPSAyLjg7XG4gICAgY3R4LmxpbmVDYXAgPSAncm91bmQnO1xuICAgIGN0eC5saW5lSm9pbiA9ICdyb3VuZCc7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gTGl2ZSBoZWFkIGRvdHMgb24gcmlnaHRtb3N0IGVkZ2VcbiAgICBjb25zdCBsYXN0ID0gc2FtcGxlc1tzYW1wbGVzLmxlbmd0aCAtIDFdO1xuICAgIGNvbnN0IGhlYWRYID0gc3RhcnRYICsgKHNhbXBsZXMubGVuZ3RoIC0gMSkgKiBzdGVwWDtcblxuICAgIGN0eC5maWxsU3R5bGUgPSAnI0Q5M0U4Nyc7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoaGVhZFgsIG1hcFkobGFzdC5kb3BhbWluZSksIDMsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMkY4RjgzJztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhoZWFkWCwgbWFwWShsYXN0LmJhc2VsaW5lKSwgNCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgQk9BUkRfU0xPVFMsIE5PREVfREVGUywgU0lNX0NPTkZJRyB9IGZyb20gJy4uL2NvbmZpZyc7XG5pbXBvcnQgeyBSZWNlcHRvclNpbXVsYXRpb24gfSBmcm9tICcuLi9zaW11bGF0aW9uJztcbmltcG9ydCB7IEF1ZGlvQ29udHJvbGxlciB9IGZyb20gJy4uL2F1ZGlvJztcbmltcG9ydCB7IFNpbUV2ZW50UGF5bG9hZCB9IGZyb20gJy4uL3R5cGVzJztcblxuaW50ZXJmYWNlIEFjdGl2ZVJpcHBsZSB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICByYWRpdXM6IG51bWJlcjtcbiAgbWF4UmFkaXVzOiBudW1iZXI7XG4gIGNvbG9yOiBudW1iZXI7XG4gIGFscGhhOiBudW1iZXI7XG4gIGxpbmVXaWR0aDogbnVtYmVyO1xuICB3YXZlQW1wOiBudW1iZXI7XG4gIHdhdmVGcmVxOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBGbG9hdGluZ0JhZGdlIHtcbiAgdGV4dE9iajogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHZ5OiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgU2xvdFZpc3VhbCB7XG4gIGlkOiBudW1iZXI7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICBoaXRab25lOiBQaGFzZXIuR2FtZU9iamVjdHMuWm9uZTtcbiAgc3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIGx1cmVTcHJpdGU6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgaG92ZXJlZDogYm9vbGVhbjtcbiAgcG9wU2NhbGU6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNsYXNzIFBhcmtTY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIHByaXZhdGUgc2ltITogUmVjZXB0b3JTaW11bGF0aW9uO1xuICBwcml2YXRlIGF1ZGlvITogQXVkaW9Db250cm9sbGVyO1xuICBwcml2YXRlIG9uUmVhZHlDYWxsYmFjaz86ICgpID0+IHZvaWQ7XG5cbiAgcHJpdmF0ZSBiZ0ltYWdlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIG5ldHdvcmtHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgc2xvdEdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSByaXBwbGVHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgc3Rvcm1HZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgY29yZVNwcml0ZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcblxuICBwcml2YXRlIHNsb3RWaXN1YWxzOiBTbG90VmlzdWFsW10gPSBbXTtcbiAgcHJpdmF0ZSByaXBwbGVzOiBBY3RpdmVSaXBwbGVbXSA9IFtdO1xuICBwcml2YXRlIGJhZGdlczogRmxvYXRpbmdCYWRnZVtdID0gW107XG5cbiAgcHJpdmF0ZSBib2FyZEN4ID0gNjQwO1xuICBwcml2YXRlIGJvYXJkQ3kgPSAzNjA7XG4gIHByaXZhdGUgYm9hcmRSYWRpdXMgPSAyMTA7XG4gIHByaXZhdGUgc2xvdERpc3BsYXlTaXplID0gNzI7XG5cbiAgcHJpdmF0ZSByZXNpemVIYW5kbGVyPzogKHNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHZvaWQ7XG4gIHByaXZhdGUgdW5iaW5kU2ltTGlzdGVuZXJzOiBBcnJheTwoKSA9PiB2b2lkPiA9IFtdO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKHsga2V5OiAnUGFya1NjZW5lJyB9KTtcbiAgfVxuXG4gIHB1YmxpYyBiaW5kQ29udGV4dChcbiAgICBzaW06IFJlY2VwdG9yU2ltdWxhdGlvbixcbiAgICBhdWRpbzogQXVkaW9Db250cm9sbGVyLFxuICAgIG9uUmVhZHk/OiAoKSA9PiB2b2lkLFxuICApOiB2b2lkIHtcbiAgICB0aGlzLnNpbSA9IHNpbTtcbiAgICB0aGlzLmF1ZGlvID0gYXVkaW87XG4gICAgdGhpcy5vblJlYWR5Q2FsbGJhY2sgPSBvblJlYWR5O1xuICB9XG5cbiAgcHVibGljIHByZWxvYWQoKTogdm9pZCB7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdwYXJrX2JnJywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9wYXJrX2JnLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnY29yZV9odWInLCAnYXNzZXRzL3Nwcml0ZXMvY29yZV9odWIucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdub2RlX3NvY2lhbCcsICdhc3NldHMvc3ByaXRlcy9ub2RlX3NvY2lhbC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ25vZGVfbWFzdGVyeScsICdhc3NldHMvc3ByaXRlcy9ub2RlX21hc3RlcnkucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdub2RlX3JhdHBhcmsnLCAnYXNzZXRzL3Nwcml0ZXMvbm9kZV9yYXRwYXJrLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnbm9kZV9yb3V0aW5lJywgJ2Fzc2V0cy9zcHJpdGVzL25vZGVfcm91dGluZS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ25vZGVfc3Bpa2UnLCAnYXNzZXRzL3Nwcml0ZXMvbm9kZV9zcGlrZS5wbmcnKTtcbiAgfVxuXG4gIHB1YmxpYyBjcmVhdGUoKTogdm9pZCB7XG4gICAgdGhpcy5yaXBwbGVzID0gW107XG4gICAgdGhpcy5iYWRnZXMgPSBbXTtcbiAgICB0aGlzLnNsb3RWaXN1YWxzID0gW107XG5cbiAgICAvLyAxLiBCYWNrZ3JvdW5kIGltYWdlXG4gICAgdGhpcy5iZ0ltYWdlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ3BhcmtfYmcnKS5zZXRPcmlnaW4oMC41KS5zZXREZXB0aCgwKTtcblxuICAgIC8vIDIuIExheWVyZWQgR3JhcGhpY3NcbiAgICB0aGlzLm5ldHdvcmtHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDIpO1xuICAgIHRoaXMuc2xvdEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNCk7XG4gICAgdGhpcy5yaXBwbGVHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDE1KTtcbiAgICB0aGlzLnN0b3JtR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgxOCk7XG5cbiAgICAvLyAzLiBDZW50cmFsIFJlY2VwdG9yIENvcmUgSHViXG4gICAgdGhpcy5jb3JlU3ByaXRlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2NvcmVfaHViJykuc2V0T3JpZ2luKDAuNSkuc2V0RGVwdGgoOCk7XG5cbiAgICAvLyA0LiBDcmVhdGUgMTIgaW50ZXJhY3RpdmUgdG9wLWRvd24gUmF0IFBhcmsgc2xvdHNcbiAgICBmb3IgKGNvbnN0IGRlZiBvZiBCT0FSRF9TTE9UUykge1xuICAgICAgY29uc3Qgc3ByaXRlID0gdGhpcy5hZGRcbiAgICAgICAgLmltYWdlKDAsIDAsICdub2RlX3NvY2lhbCcpXG4gICAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgICAuc2V0RGVwdGgoOSlcbiAgICAgICAgLnNldFZpc2libGUoZmFsc2UpO1xuXG4gICAgICBjb25zdCBsdXJlU3ByaXRlID0gdGhpcy5hZGRcbiAgICAgICAgLmltYWdlKDAsIDAsICdub2RlX3NwaWtlJylcbiAgICAgICAgLnNldE9yaWdpbigwLjUpXG4gICAgICAgIC5zZXREZXB0aCgxMSlcbiAgICAgICAgLnNldFZpc2libGUoZmFsc2UpO1xuXG4gICAgICBjb25zdCBoaXRab25lID0gdGhpcy5hZGRcbiAgICAgICAgLnpvbmUoMCwgMCwgODQsIDg0KVxuICAgICAgICAuc2V0SW50ZXJhY3RpdmUoeyB1c2VIYW5kQ3Vyc29yOiB0cnVlIH0pXG4gICAgICAgIC5zZXREZXB0aCgxMik7XG5cbiAgICAgIGNvbnN0IHN2OiBTbG90VmlzdWFsID0ge1xuICAgICAgICBpZDogZGVmLmlkLFxuICAgICAgICB4OiAwLFxuICAgICAgICB5OiAwLFxuICAgICAgICBoaXRab25lLFxuICAgICAgICBzcHJpdGUsXG4gICAgICAgIGx1cmVTcHJpdGUsXG4gICAgICAgIGhvdmVyZWQ6IGZhbHNlLFxuICAgICAgICBwb3BTY2FsZTogMSxcbiAgICAgIH07XG5cbiAgICAgIGhpdFpvbmUub24oJ3BvaW50ZXJvdmVyJywgKCkgPT4ge1xuICAgICAgICBzdi5ob3ZlcmVkID0gdHJ1ZTtcbiAgICAgIH0pO1xuICAgICAgaGl0Wm9uZS5vbigncG9pbnRlcm91dCcsICgpID0+IHtcbiAgICAgICAgc3YuaG92ZXJlZCA9IGZhbHNlO1xuICAgICAgfSk7XG4gICAgICBoaXRab25lLm9uKCdwb2ludGVyZG93bicsICgpID0+IHtcbiAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICBjb25zdCBvayA9IHRoaXMuc2ltLmludGVyYWN0U2xvdChzdi5pZCk7XG4gICAgICAgIGlmIChvaykge1xuICAgICAgICAgIHN2LnBvcFNjYWxlID0gMS4yNDtcbiAgICAgICAgfVxuICAgICAgfSk7XG5cbiAgICAgIHRoaXMuc2xvdFZpc3VhbHMucHVzaChzdik7XG4gICAgfVxuXG4gICAgLy8gNS4gTGF5b3V0IGltbWVkaWF0ZWx5IGFuZCBzdWJzY3JpYmUgdG8gcmVzaXplXG4gICAgdGhpcy5sYXlvdXRCb2FyZCh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCk7XG4gICAgdGhpcy5yZXNpemVIYW5kbGVyID0gKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB7XG4gICAgICB0aGlzLmxheW91dEJvYXJkKGdhbWVTaXplLndpZHRoLCBnYW1lU2l6ZS5oZWlnaHQpO1xuICAgIH07XG4gICAgdGhpcy5zY2FsZS5vbigncmVzaXplJywgdGhpcy5yZXNpemVIYW5kbGVyKTtcblxuICAgIC8vIDYuIEJpbmQgc2ltdWxhdGlvbiBldmVudHMgZm9yIHJpcHBsZXMsIHNob2Nrd2F2ZXMsIGJhZGdlcyAmIGF1ZGlvXG4gICAgdGhpcy5hdHRhY2hTaW1FdmVudHMoKTtcblxuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMucmVzaXplSGFuZGxlcikge1xuICAgICAgICB0aGlzLnNjYWxlLm9mZigncmVzaXplJywgdGhpcy5yZXNpemVIYW5kbGVyKTtcbiAgICAgICAgdGhpcy5yZXNpemVIYW5kbGVyID0gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgZm9yIChjb25zdCB1bnN1YiBvZiB0aGlzLnVuYmluZFNpbUxpc3RlbmVycykgdW5zdWIoKTtcbiAgICAgIHRoaXMudW5iaW5kU2ltTGlzdGVuZXJzID0gW107XG4gICAgfSk7XG5cbiAgICBpZiAodGhpcy5vblJlYWR5Q2FsbGJhY2spIHtcbiAgICAgIHRoaXMub25SZWFkeUNhbGxiYWNrKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBhdHRhY2hTaW1FdmVudHMoKTogdm9pZCB7XG4gICAgY29uc3Qgb24gPSAoXG4gICAgICBldjogUGFyYW1ldGVyczxSZWNlcHRvclNpbXVsYXRpb25bJ2V2ZW50cyddWydvbiddPlswXSxcbiAgICAgIGZuOiAocGF5bG9hZD86IFNpbUV2ZW50UGF5bG9hZCkgPT4gdm9pZCxcbiAgICApID0+IHtcbiAgICAgIHRoaXMuc2ltLmV2ZW50cy5vbihldiwgZm4pO1xuICAgICAgdGhpcy51bmJpbmRTaW1MaXN0ZW5lcnMucHVzaCgoKSA9PiB0aGlzLnNpbS5ldmVudHMub2ZmKGV2LCBmbikpO1xuICAgIH07XG5cbiAgICBvbigncmlwcGxlJywgKHApID0+IHtcbiAgICAgIGNvbnN0IHBvcyA9IHRoaXMucmVzb2x2ZUV2ZW50UG9zKHA/LnNsb3RJZCk7XG4gICAgICBjb25zdCBzdHJlbmd0aCA9IHA/LnN0cmVuZ3RoID8/IDEuMDtcbiAgICAgIGNvbnN0IGNvbG9yID0gcD8uY29sb3IgPz8gMHgzYjliOGU7XG4gICAgICB0aGlzLnNwYXduV2F2ZWZvcm1SaXBwbGUocG9zLngsIHBvcy55LCBjb2xvciwgc3RyZW5ndGgpO1xuICAgIH0pO1xuXG4gICAgb24oJ25vZGVQbGFjZWQnLCAocCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdwbGFjZScpO1xuICAgICAgaWYgKHA/LnNsb3RJZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICAgIGNvbnN0IHN2ID0gdGhpcy5zbG90VmlzdWFsc1twLnNsb3RJZF07XG4gICAgICAgIGlmIChzdikgc3YucG9wU2NhbGUgPSAxLjI4O1xuICAgICAgICBpZiAocC50ZXh0KSB0aGlzLnNwYXduRmxvYXRpbmdCYWRnZShzdi54LCBzdi55IC0gMzAsIHAudGV4dCwgJyMyNjMwM0QnKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIG9uKCdub2RlSGFydmVzdGVkJywgKHApID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnaGFydmVzdCcpO1xuICAgICAgaWYgKHA/LnNsb3RJZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICAgIGNvbnN0IHN2ID0gdGhpcy5zbG90VmlzdWFsc1twLnNsb3RJZF07XG4gICAgICAgIGlmIChzdikgc3YucG9wU2NhbGUgPSAxLjI7XG4gICAgICAgIGlmIChwLnRleHQpIHRoaXMuc3Bhd25GbG9hdGluZ0JhZGdlKHN2LngsIHN2LnkgLSAyOCwgcC50ZXh0LCAnIzJFN0Q1QicpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgb24oJ3NwaWtlVHJpZ2dlcmVkJywgKHApID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnc3Bpa2UnKTtcbiAgICAgIGNvbnN0IHBvcyA9IHRoaXMucmVzb2x2ZUV2ZW50UG9zKHA/LnNsb3RJZCk7XG4gICAgICB0aGlzLnNwYXduV2F2ZWZvcm1SaXBwbGUocG9zLngsIHBvcy55LCBOT0RFX0RFRlMuc3Bpa2UuaGV4Q29sb3IsIDEuODUpO1xuICAgICAgaWYgKHA/LnRleHQpIHRoaXMuc3Bhd25GbG9hdGluZ0JhZGdlKHBvcy54LCBwb3MueSAtIDMyLCBwLnRleHQsICcjQjAyNDY3Jyk7XG4gICAgICB0aGlzLmNhbWVyYXMubWFpbi5zaGFrZSgxODAsIDAuMDA0NSk7XG4gICAgfSk7XG5cbiAgICBvbignbHVyZVJlc2lzdGVkJywgKHApID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgncmVzaXN0Jyk7XG4gICAgICBjb25zdCBwb3MgPSB0aGlzLnJlc29sdmVFdmVudFBvcyhwPy5zbG90SWQpO1xuICAgICAgaWYgKHA/LnRleHQpIHRoaXMuc3Bhd25GbG9hdGluZ0JhZGdlKHBvcy54LCBwb3MueSAtIDI4LCBwLnRleHQsICcjMkU3RDVCJyk7XG4gICAgfSk7XG5cbiAgICBvbignbHVyZURldG9uYXRlZCcsIChwKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3NwaWtlJywgeyB2b2x1bWU6IDAuNjUgfSk7XG4gICAgICBjb25zdCBwb3MgPSB0aGlzLnJlc29sdmVFdmVudFBvcyhwPy5zbG90SWQpO1xuICAgICAgaWYgKHA/LnRleHQpIHRoaXMuc3Bhd25GbG9hdGluZ0JhZGdlKHBvcy54LCBwb3MueSAtIDI4LCBwLnRleHQsICcjQjAyNDY3Jyk7XG4gICAgICB0aGlzLmNhbWVyYXMubWFpbi5zaGFrZSgxNTAsIDAuMDA0KTtcbiAgICB9KTtcblxuICAgIG9uKCdzaGllbGREZWZsZWN0JywgKHApID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgncmlwcGxlJywgeyB2b2x1bWU6IDAuNTUgfSk7XG4gICAgICBjb25zdCBwb3MgPSB0aGlzLnJlc29sdmVFdmVudFBvcyhwPy5zbG90SWQpO1xuICAgICAgaWYgKHA/LnRleHQpIHRoaXMuc3Bhd25GbG9hdGluZ0JhZGdlKHBvcy54LCBwb3MueSAtIDMwLCBwLnRleHQsICcjM0E2RUE4Jyk7XG4gICAgfSk7XG5cbiAgICBvbignc3Rvcm1XYXJuaW5nJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdzdG9ybV93YXJuJyk7XG4gICAgfSk7XG5cbiAgICBvbignbWlsZXN0b25lJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdyaXBwbGUnLCB7IHZvbHVtZTogMC44IH0pO1xuICAgIH0pO1xuXG4gICAgb24oJ3ZpY3RvcnknLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3ZpY3RvcnknLCB7IHZvbHVtZTogMC44NSB9KTtcbiAgICAgIHRoaXMuc3Bhd25XYXZlZm9ybVJpcHBsZSh0aGlzLmJvYXJkQ3gsIHRoaXMuYm9hcmRDeSwgMHgzYjliOGUsIDIuNCk7XG4gICAgfSk7XG5cbiAgICBvbignYnVybm91dCcsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnYnVybm91dCcsIHsgdm9sdW1lOiAwLjg1IH0pO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSByZXNvbHZlRXZlbnRQb3Moc2xvdElkPzogbnVtYmVyKTogeyB4OiBudW1iZXI7IHk6IG51bWJlciB9IHtcbiAgICBpZiAoc2xvdElkICE9PSB1bmRlZmluZWQgJiYgdGhpcy5zbG90VmlzdWFsc1tzbG90SWRdKSB7XG4gICAgICByZXR1cm4geyB4OiB0aGlzLnNsb3RWaXN1YWxzW3Nsb3RJZF0ueCwgeTogdGhpcy5zbG90VmlzdWFsc1tzbG90SWRdLnkgfTtcbiAgICB9XG4gICAgcmV0dXJuIHsgeDogdGhpcy5ib2FyZEN4LCB5OiB0aGlzLmJvYXJkQ3kgfTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25XYXZlZm9ybVJpcHBsZSh4OiBudW1iZXIsIHk6IG51bWJlciwgY29sb3I6IG51bWJlciwgc3RyZW5ndGggPSAxKTogdm9pZCB7XG4gICAgY29uc3QgbWF4UiA9IHRoaXMuYm9hcmRSYWRpdXMgKiAoMC43NSArIHN0cmVuZ3RoICogMC41NSk7XG4gICAgdGhpcy5yaXBwbGVzLnB1c2goe1xuICAgICAgeCxcbiAgICAgIHksXG4gICAgICByYWRpdXM6IDE4LFxuICAgICAgbWF4UmFkaXVzOiBtYXhSLFxuICAgICAgY29sb3IsXG4gICAgICBhbHBoYTogMC43OCxcbiAgICAgIGxpbmVXaWR0aDogMy4yLFxuICAgICAgd2F2ZUFtcDogNC41ICogc3RyZW5ndGgsXG4gICAgICB3YXZlRnJlcTogMTAsXG4gICAgfSk7XG4gICAgLy8gU2Vjb25kYXJ5IGNyaXNwIGdlb21ldHJpYyBlY2hvIHJpbmdcbiAgICB0aGlzLnJpcHBsZXMucHVzaCh7XG4gICAgICB4LFxuICAgICAgeSxcbiAgICAgIHJhZGl1czogOCxcbiAgICAgIG1heFJhZGl1czogbWF4UiAqIDAuNzIsXG4gICAgICBjb2xvcixcbiAgICAgIGFscGhhOiAwLjQ1LFxuICAgICAgbGluZVdpZHRoOiAxLjgsXG4gICAgICB3YXZlQW1wOiAwLFxuICAgICAgd2F2ZUZyZXE6IDAsXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHNwYXduRmxvYXRpbmdCYWRnZSh4OiBudW1iZXIsIHk6IG51bWJlciwgbGFiZWw6IHN0cmluZywgY29sb3I6IHN0cmluZyk6IHZvaWQge1xuICAgIGNvbnN0IHRleHRPYmogPSB0aGlzLmFkZFxuICAgICAgLnRleHQoeCwgeSwgbGFiZWwsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6ICcxM3B4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yLFxuICAgICAgICBiYWNrZ3JvdW5kQ29sb3I6ICdyZ2JhKDI1NCwgMjUyLCAyNDgsIDAuOTIpJyxcbiAgICAgICAgcGFkZGluZzogeyB4OiA4LCB5OiA0IH0sXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpXG4gICAgICAuc2V0RGVwdGgoMjUpO1xuXG4gICAgdGhpcy5iYWRnZXMucHVzaCh7XG4gICAgICB0ZXh0T2JqLFxuICAgICAgdnk6IC0zNCxcbiAgICAgIGxpZmU6IDAsXG4gICAgICBtYXhMaWZlOiAxLjM1LFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBsYXlvdXRCb2FyZCh3OiBudW1iZXIsIGg6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICghdGhpcy5iZ0ltYWdlKSByZXR1cm47XG5cbiAgICAvLyBDb3ZlciB2aWV3cG9ydCBjbGVhbmx5IHdpdGggcGFya19iZ1xuICAgIGNvbnN0IGJnU2NhbGUgPSBNYXRoLm1heCh3IC8gMjA0OCwgaCAvIDEwMjQpO1xuICAgIHRoaXMuYmdJbWFnZS5zZXRQb3NpdGlvbih3IC8gMiwgaCAvIDIpLnNldFNjYWxlKGJnU2NhbGUpO1xuXG4gICAgLy8gUmVzZXJ2ZSB0b3AgJiBib3R0b20gSFVEIHNhZmUgem9uZXMgZHluYW1pY2FsbHlcbiAgICBjb25zdCBpc1Nob3J0TGFuZHNjYXBlID0gaCA8IDQ2MDtcbiAgICBjb25zdCB0b3BTYWZlID0gaXNTaG9ydExhbmRzY2FwZSA/IDkyIDogaCA8IDYyMCA/IDEyNCA6IDEzODtcbiAgICBjb25zdCBib3R0b21TYWZlID0gaXNTaG9ydExhbmRzY2FwZSA/IDY0IDogODg7XG4gICAgY29uc3QgYXZhaWxIID0gTWF0aC5tYXgoMTYwLCBoIC0gdG9wU2FmZSAtIGJvdHRvbVNhZmUpO1xuICAgIGNvbnN0IGF2YWlsVyA9IE1hdGgubWF4KDI0MCwgdyAtIDQwKTtcblxuICAgIHRoaXMuYm9hcmRDeCA9IHcgLyAyO1xuICAgIHRoaXMuYm9hcmRDeSA9IHRvcFNhZmUgKyBhdmFpbEggLyAyO1xuICAgIHRoaXMuYm9hcmRSYWRpdXMgPSBNYXRoLm1pbihhdmFpbFcgKiAwLjQ0LCBhdmFpbEggKiAwLjQ2LCAyNjUpO1xuICAgIHRoaXMuc2xvdERpc3BsYXlTaXplID0gUGhhc2VyLk1hdGguQ2xhbXAodGhpcy5ib2FyZFJhZGl1cyAqIDAuMzMsIDQ0LCA3OCk7XG5cbiAgICAvLyBDZW50cmFsIFJlY2VwdG9yIENvcmVcbiAgICBjb25zdCBjb3JlU2NhbGUgPSAodGhpcy5zbG90RGlzcGxheVNpemUgKiAxLjE1KSAvIDI1NjtcbiAgICB0aGlzLmNvcmVTcHJpdGUuc2V0UG9zaXRpb24odGhpcy5ib2FyZEN4LCB0aGlzLmJvYXJkQ3kpLnNldFNjYWxlKGNvcmVTY2FsZSk7XG5cbiAgICAvLyBQb3NpdGlvbiB0aGUgMTIgc2xvdHNcbiAgICBmb3IgKGNvbnN0IGRlZiBvZiBCT0FSRF9TTE9UUykge1xuICAgICAgY29uc3Qgc3YgPSB0aGlzLnNsb3RWaXN1YWxzW2RlZi5pZF07XG4gICAgICBzdi54ID0gdGhpcy5ib2FyZEN4ICsgZGVmLm54ICogdGhpcy5ib2FyZFJhZGl1cztcbiAgICAgIHN2LnkgPSB0aGlzLmJvYXJkQ3kgKyBkZWYubnkgKiB0aGlzLmJvYXJkUmFkaXVzO1xuICAgICAgc3Yuc3ByaXRlLnNldFBvc2l0aW9uKHN2LngsIHN2LnkpO1xuICAgICAgc3YubHVyZVNwcml0ZS5zZXRQb3NpdGlvbihzdi54LCBzdi55KTtcbiAgICAgIHN2LmhpdFpvbmUuc2V0UG9zaXRpb24oc3YueCwgc3YueSk7XG4gICAgICBzdi5oaXRab25lLnNldFNpemUodGhpcy5zbG90RGlzcGxheVNpemUgKiAxLjE1LCB0aGlzLnNsb3REaXNwbGF5U2l6ZSAqIDEuMTUpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGUoX3RpbWU6IG51bWJlciwgZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oZGVsdGEgLyAxMDAwLCAwLjA1KTtcbiAgICBjb25zdCB0ID0gdGhpcy5zaW0uZWxhcHNlZDtcblxuICAgIC8vIFJvdGF0ZSAmIGJyZWF0aGUgY2VudHJhbCBSZWNlcHRvciBDb3JlIHNtb290aGx5XG4gICAgY29uc3QgY29yZUJyZWF0aCA9IDEgKyBNYXRoLnNpbih0ICogMi4xKSAqIDAuMDI1O1xuICAgIGNvbnN0IGJhc2VDb3JlU2NhbGUgPSAodGhpcy5zbG90RGlzcGxheVNpemUgKiAxLjE1KSAvIDI1NjtcbiAgICB0aGlzLmNvcmVTcHJpdGUuc2V0U2NhbGUoYmFzZUNvcmVTY2FsZSAqIGNvcmVCcmVhdGgpO1xuICAgIHRoaXMuY29yZVNwcml0ZS5yb3RhdGlvbiA9IHQgKiAwLjE0O1xuXG4gICAgdGhpcy5kcmF3TmV0d29ya0FuZEF1cmFzKHQpO1xuICAgIHRoaXMuZHJhd1Nsb3RzQW5kRW50aXRpZXMoZHQsIHQpO1xuICAgIHRoaXMuZHJhd1JpcHBsZXMoZHQpO1xuICAgIHRoaXMuZHJhd1N0b3JtT3ZlcmxheSh0KTtcbiAgICB0aGlzLnVwZGF0ZUJhZGdlcyhkdCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdOZXR3b3JrQW5kQXVyYXModDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMubmV0d29ya0dmeDtcbiAgICBnLmNsZWFyKCk7XG5cbiAgICAvLyBTdWJ0bGUgY29uY2VudHJpYyBpbmZvZ3JhcGhpYyBndWlkZSByaW5nc1xuICAgIGcubGluZVN0eWxlKDEuNSwgMHgzMDNlNGUsIDAuMDkpO1xuICAgIGcuc3Ryb2tlQ2lyY2xlKHRoaXMuYm9hcmRDeCwgdGhpcy5ib2FyZEN5LCB0aGlzLmJvYXJkUmFkaXVzICogMC40Nik7XG4gICAgZy5zdHJva2VDaXJjbGUodGhpcy5ib2FyZEN4LCB0aGlzLmJvYXJkQ3ksIHRoaXMuYm9hcmRSYWRpdXMgKiAwLjg4KTtcblxuICAgIC8vIFJhZGlhbCBzcG9rZXMgZnJvbSBjb3JlIHRvIGlubmVyIHJpbmdcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDY7IGkrKykge1xuICAgICAgY29uc3Qgc3YgPSB0aGlzLnNsb3RWaXN1YWxzW2ldO1xuICAgICAgY29uc3Qgc2xvdCA9IHRoaXMuc2ltLnNsb3RzW2ldO1xuICAgICAgZy5saW5lU3R5bGUoc2xvdC5raW5kID8gMiA6IDEuMiwgc2xvdC5raW5kID8gMHgzYjliOGUgOiAweDMwM2U0ZSwgc2xvdC5raW5kID8gMC4yOCA6IDAuMDgpO1xuICAgICAgZy5saW5lQmV0d2Vlbih0aGlzLmJvYXJkQ3gsIHRoaXMuYm9hcmRDeSwgc3YueCwgc3YueSk7XG4gICAgfVxuXG4gICAgLy8gTmVpZ2hib3IgY29ubmVjdGlvbnMgJiBnbG93aW5nIHN5bmVyZ3kgdGV0aGVyc1xuICAgIGZvciAoY29uc3QgZGVmIG9mIEJPQVJEX1NMT1RTKSB7XG4gICAgICBjb25zdCBhID0gdGhpcy5zbG90VmlzdWFsc1tkZWYuaWRdO1xuICAgICAgY29uc3Qgc2EgPSB0aGlzLnNpbS5zbG90c1tkZWYuaWRdO1xuICAgICAgZm9yIChjb25zdCBuSWQgb2YgZGVmLm5laWdoYm9ycykge1xuICAgICAgICBpZiAobklkIDwgZGVmLmlkKSBjb250aW51ZTtcbiAgICAgICAgY29uc3QgYiA9IHRoaXMuc2xvdFZpc3VhbHNbbklkXTtcbiAgICAgICAgY29uc3Qgc2IgPSB0aGlzLnNpbS5zbG90c1tuSWRdO1xuXG4gICAgICAgIGNvbnN0IGhhc1N5bmVyZ3kgPVxuICAgICAgICAgIHNhLmtpbmQgIT09IG51bGwgJiZcbiAgICAgICAgICBzYi5raW5kICE9PSBudWxsICYmXG4gICAgICAgICAgKHNhLmtpbmQgIT09IHNiLmtpbmQgfHwgc2Eua2luZCA9PT0gJ3NvY2lhbCcpO1xuXG4gICAgICAgIGlmIChoYXNTeW5lcmd5KSB7XG4gICAgICAgICAgY29uc3QgcHVsc2UgPSAwLjQyICsgMC4xOCAqIE1hdGguc2luKHQgKiAzLjQgKyBkZWYuaWQpO1xuICAgICAgICAgIGcubGluZVN0eWxlKDMuNSwgMHg0ZmE4ODEsIHB1bHNlKTtcbiAgICAgICAgICBnLmxpbmVCZXR3ZWVuKGEueCwgYS55LCBiLngsIGIueSk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgZy5saW5lU3R5bGUoMS4yNSwgMHgzMDNlNGUsIDAuMDkpO1xuICAgICAgICAgIGcubGluZUJldHdlZW4oYS54LCBhLnksIGIueCwgYi55KTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFJhdCBQYXJrIFNhbmN0dWFyeSBzb2Z0IHNreS1ibHVlIHByb3RlY3RpdmUgYXVyYSByaW5nc1xuICAgIGZvciAoY29uc3Qgc3Ygb2YgdGhpcy5zbG90VmlzdWFscykge1xuICAgICAgY29uc3Qgc2xvdCA9IHRoaXMuc2ltLnNsb3RzW3N2LmlkXTtcbiAgICAgIGlmIChzbG90LmtpbmQgPT09ICdyYXRwYXJrJykge1xuICAgICAgICBjb25zdCBhdXJhUiA9IHRoaXMuYm9hcmRSYWRpdXMgKiAwLjU2ICsgTWF0aC5zaW4odCAqIDIgKyBzdi5pZCkgKiA0O1xuICAgICAgICBnLmZpbGxTdHlsZSgweDU1OGNkMSwgMC4wOCk7XG4gICAgICAgIGcuZmlsbENpcmNsZShzdi54LCBzdi55LCBhdXJhUik7XG4gICAgICAgIGcubGluZVN0eWxlKDEuOCwgMHg1NThjZDEsIDAuMjgpO1xuICAgICAgICBnLnN0cm9rZUNpcmNsZShzdi54LCBzdi55LCBhdXJhUik7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gQ2VudHJhbCBTdGFiaWxpdHkgTG9jayByYWRpYWwgcHJvZ3Jlc3MgYXJjIGFyb3VuZCBDb3JlIEh1YlxuICAgIGNvbnN0IGNvcmVSaW5nUiA9IHRoaXMuc2xvdERpc3BsYXlTaXplICogMC42NjtcbiAgICBnLmxpbmVTdHlsZSg0LCAweDMwM2U0ZSwgMC4xMik7XG4gICAgZy5zdHJva2VDaXJjbGUodGhpcy5ib2FyZEN4LCB0aGlzLmJvYXJkQ3ksIGNvcmVSaW5nUik7XG5cbiAgICBjb25zdCBiYXNlQW5nbGUgPSAodGhpcy5zaW0uYmFzZWxpbmUgLyAxMDApICogTWF0aC5QSSAqIDI7XG4gICAgZy5saW5lU3R5bGUoNC41LCB0aGlzLnNpbS5iYXNlbGluZSA+PSBTSU1fQ09ORklHLlRBUkdFVF9CQVNFTElORSA/IDB4MmY4ZjgzIDogMHg1NThjZDEsIDAuODUpO1xuICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgZy5hcmMoXG4gICAgICB0aGlzLmJvYXJkQ3gsXG4gICAgICB0aGlzLmJvYXJkQ3ksXG4gICAgICBjb3JlUmluZ1IsXG4gICAgICAtTWF0aC5QSSAvIDIsXG4gICAgICAtTWF0aC5QSSAvIDIgKyBiYXNlQW5nbGUsXG4gICAgICBmYWxzZSxcbiAgICApO1xuICAgIGcuc3Ryb2tlUGF0aCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3U2xvdHNBbmRFbnRpdGllcyhkdDogbnVtYmVyLCB0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5zbG90R2Z4O1xuICAgIGcuY2xlYXIoKTtcblxuICAgIGNvbnN0IGJhc2VOb2RlU2NhbGUgPSB0aGlzLnNsb3REaXNwbGF5U2l6ZSAvIDI1NjtcbiAgICBjb25zdCBwYWRSID0gdGhpcy5zbG90RGlzcGxheVNpemUgKiAwLjQ4O1xuXG4gICAgZm9yIChjb25zdCBzdiBvZiB0aGlzLnNsb3RWaXN1YWxzKSB7XG4gICAgICBjb25zdCBzbG90ID0gdGhpcy5zaW0uc2xvdHNbc3YuaWRdO1xuICAgICAgc3YucG9wU2NhbGUgKz0gKDEgLSBzdi5wb3BTY2FsZSkgKiBNYXRoLm1pbigxLCBkdCAqIDEwKTtcblxuICAgICAgLy8gQmFzZSBjaXJjdWxhciBpbmZvZ3JhcGhpYyBwYWRcbiAgICAgIGlmICghc2xvdC5raW5kICYmICFzbG90Lmx1cmUpIHtcbiAgICAgICAgY29uc3QgaG92ZXJCb29zdCA9IHN2LmhvdmVyZWQgJiYgdGhpcy5zaW0uc2NyZWVuID09PSAncGxheWluZycgPyAxIDogMDtcbiAgICAgICAgZy5maWxsU3R5bGUoMHhmY2Y5ZjQsIGhvdmVyQm9vc3QgPyAwLjk2IDogMC43OCk7XG4gICAgICAgIGcuZmlsbENpcmNsZShzdi54LCBzdi55LCBwYWRSKTtcblxuICAgICAgICBjb25zdCBzZWxDb2xvciA9IE5PREVfREVGU1t0aGlzLnNpbS5zZWxlY3RlZFRvb2xdLmhleENvbG9yO1xuICAgICAgICBnLmxpbmVTdHlsZShob3ZlckJvb3N0ID8gMi44IDogMS42LCBob3ZlckJvb3N0ID8gc2VsQ29sb3IgOiAweDMwM2U0ZSwgaG92ZXJCb29zdCA/IDAuODUgOiAwLjIpO1xuICAgICAgICBnLnN0cm9rZUNpcmNsZShzdi54LCBzdi55LCBwYWRSKTtcblxuICAgICAgICAvLyBTdWJ0bGUgJysnIGdseXBoIGluIGVtcHR5IHNsb3RcbiAgICAgICAgY29uc3QgcGx1cyA9IHBhZFIgKiAwLjI0O1xuICAgICAgICBnLmxpbmVTdHlsZSgxLjgsIGhvdmVyQm9vc3QgPyBzZWxDb2xvciA6IDB4NWM2YjdhLCBob3ZlckJvb3N0ID8gMC44NSA6IDAuMzUpO1xuICAgICAgICBnLmxpbmVCZXR3ZWVuKHN2LnggLSBwbHVzLCBzdi55LCBzdi54ICsgcGx1cywgc3YueSk7XG4gICAgICAgIGcubGluZUJldHdlZW4oc3YueCwgc3YueSAtIHBsdXMsIHN2LngsIHN2LnkgKyBwbHVzKTtcblxuICAgICAgICBzdi5zcHJpdGUuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgICB9IGVsc2UgaWYgKHNsb3Qua2luZCkge1xuICAgICAgICBjb25zdCBkZWYgPSBOT0RFX0RFRlNbc2xvdC5raW5kXTtcbiAgICAgICAgLy8gU29mdCBkcm9wIHNoYWRvd1xuICAgICAgICBnLmZpbGxTdHlsZSgweDI2MzAzZCwgMC4xMSk7XG4gICAgICAgIGcuZmlsbENpcmNsZShzdi54LCBzdi55ICsgNCwgcGFkUiAqIDEuMDIpO1xuXG4gICAgICAgIC8vIFNoaWVsZGVkIGhhbG8gaW5kaWNhdG9yXG4gICAgICAgIGlmIChzbG90LnNoaWVsZGVkICYmIHNsb3Qua2luZCAhPT0gJ3JhdHBhcmsnKSB7XG4gICAgICAgICAgZy5saW5lU3R5bGUoMi4yLCAweDU1OGNkMSwgMC41NSk7XG4gICAgICAgICAgZy5zdHJva2VDaXJjbGUoc3YueCwgc3YueSwgcGFkUiAqIDEuMTIpO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gSGFydmVzdCBQdWxzZSBSZWFkeSBnbG93aW5nIHJpbmchXG4gICAgICAgIGlmIChzbG90LnB1bHNlUmVhZHkpIHtcbiAgICAgICAgICBjb25zdCBwdWxzZVIgPSBwYWRSICogKDEuMTYgKyBNYXRoLnNpbih0ICogNiArIHN2LmlkKSAqIDAuMDgpO1xuICAgICAgICAgIGcubGluZVN0eWxlKDMuMiwgZGVmLmhleENvbG9yLCAwLjg1KTtcbiAgICAgICAgICBnLnN0cm9rZUNpcmNsZShzdi54LCBzdi55LCBwdWxzZVIpO1xuICAgICAgICB9XG5cbiAgICAgICAgc3Yuc3ByaXRlLnNldFRleHR1cmUoZGVmLnNwcml0ZUtleSk7XG4gICAgICAgIHN2LnNwcml0ZS5zZXRWaXNpYmxlKHRydWUpO1xuICAgICAgICBjb25zdCBicmVhdGggPSAxICsgTWF0aC5zaW4odCAqIDIuNSArIHN2LmlkKSAqIDAuMDI1O1xuICAgICAgICBjb25zdCBob3ZlclNjYWxlID0gc3YuaG92ZXJlZCAmJiBzbG90LnB1bHNlUmVhZHkgPyAxLjA4IDogMS4wO1xuICAgICAgICBzdi5zcHJpdGUuc2V0U2NhbGUoYmFzZU5vZGVTY2FsZSAqIHN2LnBvcFNjYWxlICogYnJlYXRoICogaG92ZXJTY2FsZSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBzdi5zcHJpdGUuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgICB9XG5cbiAgICAgIC8vIEFjdGl2ZSBEb3BhbWluZSBTdG9ybSBMdXJlIGNyeXN0YWxcbiAgICAgIGlmIChzbG90Lmx1cmUpIHtcbiAgICAgICAgY29uc3QgZnJhYyA9IE1hdGgubWF4KDAsIHNsb3QubHVyZS50aW1lTGVmdCAvIHNsb3QubHVyZS5tYXhUaW1lKTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gMSArIE1hdGguc2luKHQgKiAxNCArIHN2LmlkKSAqIDAuMDY7XG4gICAgICAgIHN2Lmx1cmVTcHJpdGUuc2V0VmlzaWJsZSh0cnVlKTtcbiAgICAgICAgc3YubHVyZVNwcml0ZS5zZXRTY2FsZShiYXNlTm9kZVNjYWxlICogMS4wNiAqIGppdHRlciAqIChzdi5ob3ZlcmVkID8gMS4xIDogMSkpO1xuICAgICAgICBzdi5sdXJlU3ByaXRlLnJvdGF0aW9uID0gTWF0aC5zaW4odCAqIDYgKyBzdi5pZCkgKiAwLjE2O1xuXG4gICAgICAgIC8vIENvdW50ZG93biBmdXNlIHJpbmcgYXJvdW5kIG1hZ2VudGEgbHVyZVxuICAgICAgICBnLmxpbmVTdHlsZSg0LCAweGQ5M2U4NywgMC44OCk7XG4gICAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICAgIGcuYXJjKFxuICAgICAgICAgIHN2LngsXG4gICAgICAgICAgc3YueSxcbiAgICAgICAgICBwYWRSICogMS4xOCxcbiAgICAgICAgICAtTWF0aC5QSSAvIDIsXG4gICAgICAgICAgLU1hdGguUEkgLyAyICsgZnJhYyAqIE1hdGguUEkgKiAyLFxuICAgICAgICAgIGZhbHNlLFxuICAgICAgICApO1xuICAgICAgICBnLnN0cm9rZVBhdGgoKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHN2Lmx1cmVTcHJpdGUuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3UmlwcGxlcyhkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMucmlwcGxlR2Z4O1xuICAgIGcuY2xlYXIoKTtcblxuICAgIGZvciAobGV0IGkgPSB0aGlzLnJpcHBsZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHIgPSB0aGlzLnJpcHBsZXNbaV07XG4gICAgICByLnJhZGl1cyArPSAoci5tYXhSYWRpdXMgLSByLnJhZGl1cykgKiBNYXRoLm1pbigxLCBkdCAqIDMuNCkgKyA3NSAqIGR0O1xuICAgICAgY29uc3QgcHJvZ3Jlc3MgPSByLnJhZGl1cyAvIHIubWF4UmFkaXVzO1xuICAgICAgY29uc3QgYWxwaGEgPSByLmFscGhhICogTWF0aC5tYXgoMCwgMSAtIHByb2dyZXNzKTtcblxuICAgICAgaWYgKHByb2dyZXNzID49IDEgfHwgYWxwaGEgPD0gMC4wMSkge1xuICAgICAgICB0aGlzLnJpcHBsZXMuc3BsaWNlKGksIDEpO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cblxuICAgICAgZy5saW5lU3R5bGUoci5saW5lV2lkdGggKiAoMSAtIHByb2dyZXNzICogMC41KSwgci5jb2xvciwgYWxwaGEpO1xuXG4gICAgICBpZiAoci53YXZlQW1wID4gMC4yKSB7XG4gICAgICAgIC8vIFNpbnVzb2lkYWwgd2F2ZWZvcm0gc2hvY2t3YXZlIHJpbmdcbiAgICAgICAgY29uc3Qgc2VncyA9IDQ4O1xuICAgICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgICBmb3IgKGxldCBzID0gMDsgcyA8PSBzZWdzOyBzKyspIHtcbiAgICAgICAgICBjb25zdCBhbmcgPSAocyAvIHNlZ3MpICogTWF0aC5QSSAqIDI7XG4gICAgICAgICAgY29uc3QgbW9kID0gTWF0aC5zaW4oYW5nICogci53YXZlRnJlcSArIHIucmFkaXVzICogMC4wNikgKiByLndhdmVBbXAgKiAoMSAtIHByb2dyZXNzKTtcbiAgICAgICAgICBjb25zdCBweCA9IHIueCArIE1hdGguY29zKGFuZykgKiAoci5yYWRpdXMgKyBtb2QpO1xuICAgICAgICAgIGNvbnN0IHB5ID0gci55ICsgTWF0aC5zaW4oYW5nKSAqIChyLnJhZGl1cyArIG1vZCk7XG4gICAgICAgICAgaWYgKHMgPT09IDApIGcubW92ZVRvKHB4LCBweSk7XG4gICAgICAgICAgZWxzZSBnLmxpbmVUbyhweCwgcHkpO1xuICAgICAgICB9XG4gICAgICAgIGcuY2xvc2VQYXRoKCk7XG4gICAgICAgIGcuc3Ryb2tlUGF0aCgpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZy5zdHJva2VDaXJjbGUoci54LCByLnksIHIucmFkaXVzKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdTdG9ybU92ZXJsYXkodDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMuc3Rvcm1HZng7XG4gICAgZy5jbGVhcigpO1xuXG4gICAgaWYgKHRoaXMuc2ltLnN0b3JtLnBoYXNlICE9PSAnYWN0aXZlJyB8fCB0aGlzLnNpbS5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuXG4gICAgLy8gU3dlZXBpbmcgdHJhbnNsdWNlbnQgbWFnZW50YS12aW9sZXQgc2ludXNvaWRhbCB3YXZlcyBhY3Jvc3MgdGhlIGNhbnZhc1xuICAgIGNvbnN0IHcgPSB0aGlzLnNjYWxlLndpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLnNjYWxlLmhlaWdodDtcbiAgICBnLmxpbmVTdHlsZSgyLCAweGQ5M2U4NywgMC4xNik7XG4gICAgZm9yIChsZXQgayA9IDA7IGsgPCAzOyBrKyspIHtcbiAgICAgIGNvbnN0IHlCYXNlID0gKCh0ICogOTUgKyBrICogKGggLyAzKSkgJSAoaCArIDYwKSkgLSAzMDtcbiAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICBmb3IgKGxldCB4ID0gMDsgeCA8PSB3OyB4ICs9IDI4KSB7XG4gICAgICAgIGNvbnN0IHkgPSB5QmFzZSArIE1hdGguc2luKHggKiAwLjAyNSArIHQgKiA1ICsgaykgKiAxNDtcbiAgICAgICAgaWYgKHggPT09IDApIGcubW92ZVRvKHgsIHkpO1xuICAgICAgICBlbHNlIGcubGluZVRvKHgsIHkpO1xuICAgICAgfVxuICAgICAgZy5zdHJva2VQYXRoKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVCYWRnZXMoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGZvciAobGV0IGkgPSB0aGlzLmJhZGdlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgYiA9IHRoaXMuYmFkZ2VzW2ldO1xuICAgICAgYi5saWZlICs9IGR0O1xuICAgICAgYi50ZXh0T2JqLnkgKz0gYi52eSAqIGR0O1xuICAgICAgY29uc3QgZnJhYyA9IGIubGlmZSAvIGIubWF4TGlmZTtcbiAgICAgIGIudGV4dE9iai5zZXRBbHBoYShNYXRoLm1heCgwLCAxIC0gZnJhYyAqIGZyYWMpKTtcbiAgICAgIGlmIChiLmxpZmUgPj0gYi5tYXhMaWZlKSB7XG4gICAgICAgIGIudGV4dE9iai5kZXN0cm95KCk7XG4gICAgICAgIHRoaXMuYmFkZ2VzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCO0FBQUE7QUFBQTtBQUVBLFVBQUksTUFBTSxPQUFPLFVBQVU7QUFBM0IsVUFDSSxTQUFTO0FBU2IsZUFBUyxTQUFTO0FBQUEsTUFBQztBQVNuQixVQUFJLE9BQU8sUUFBUTtBQUNqQixlQUFPLFlBQVksdUJBQU8sT0FBTyxJQUFJO0FBTXJDLFlBQUksQ0FBQyxJQUFJLE9BQU8sRUFBRSxVQUFXLFVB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LEdBQUc7QUFDM0IsWUFBSSxNQUFNO0FBQ1IsZ0JBQU0sa0JBQWtCO0FBQ3hCLGNBQUksU0FBUyxRQUFTLEtBQUksa0JBQWtCO0FBQUEsY0FDdkMsS0FBSSxXQUFXLElBQUk7QUFBQSxRQUMxQjtBQUFBLE1BQ0YsV0FBVyxFQUFFLFFBQVEsT0FBTyxFQUFFLFFBQVEsT0FBTyxFQUFFLFFBQVEsVUFBVTtBQUMvRCxZQUFJLElBQUksV0FBVyxVQUFXLEtBQUksTUFBTTtBQUFBLGlCQUMvQixJQUFJLFdBQVcsU0FBVSxLQUFJLE9BQU87QUFBQSxNQUMvQyxXQUFXLEVBQUUsUUFBUSxPQUFPLEVBQUUsUUFBUSxLQUFLO0FBQ3pDLGNBQU0sV0FBVztBQUFBLE1BQ25CLFlBQVksRUFBRSxRQUFRLFdBQVcsRUFBRSxRQUFRLFFBQVEsSUFBSSxXQUFXLFNBQVM7QUFDekUsY0FBTSxrQkFBa0I7QUFDeEIsWUFBSSxNQUFNO0FBQUEsTUFDWjtBQUFBLElBQ0YsQ0FBQztBQUdELFdBQU8sT0FBTztBQUFBLE1BQ1osSUFBSSxRQUFRO0FBQ1YsZUFBTyxJQUFJLGVBQWU7QUFBQSxNQUM1QjtBQUFBLE1BQ0EsSUFBSSxTQUFpQjtBQUNuQixjQUFNLFFBQVEsS0FBSyxJQUFJLEdBQUcsS0FBSyxLQUFLLFVBQVUsSUFBSSxDQUFDO0FBQ25ELGNBQU0sS0FBSyxVQUFVO0FBQ3JCLGlCQUFTLElBQUksR0FBRyxJQUFJLE9BQU8sS0FBSztBQUM5QixjQUFJLEtBQUssRUFBRTtBQUFBLFFBQ2I7QUFDQSxZQUFJLEtBQUs7QUFBQSxNQUNYO0FBQUEsTUFDQSxRQUFRO0FBQ04sWUFBSSxNQUFNO0FBQUEsTUFDWjtBQUFBLE1BQ0EsU0FBUztBQUNQLFlBQUksT0FBTztBQUFBLE1BQ2I7QUFBQSxNQUNBLFFBQVE7QUFDTixZQUFJLE1BQU07QUFBQSxNQUNaO0FBQUEsTUFDQSxVQUFVO0FBQ1IsWUFBSSxNQUFNLEtBQUs7QUFBQSxNQUNqQjtBQUFBLE1BQ0EsV0FBVyxNQUFNO0FBQ2YsWUFBSSxXQUFXLElBQUk7QUFBQSxNQUNyQjtBQUFBLE1BQ0EsYUFBYSxRQUFnQjtBQUMzQixjQUFNLE1BQU0sSUFBSSxhQUFhLE1BQU07QUFDbkMsWUFBSSxLQUFLO0FBQ1QsZUFBTztBQUFBLE1BQ1Q7QUFBQSxNQUNBLG9CQUFvQjtBQUNsQixZQUFJLGtCQUFrQjtBQUN0QixZQUFJLEtBQUs7QUFBQSxNQUNYO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7QUFFQSxPQUFLLEtBQUs7IiwKICAibmFtZXMiOiBbIkV2ZW50RW1pdHRlciIsICJpbXBvcnRfcGhhc2VyIiwgIkV2ZW50RW1pdHRlciIsICJwYXlsb2FkIiwgIlBoYXNlciIsICJQaGFzZXIiXQp9Cg==
