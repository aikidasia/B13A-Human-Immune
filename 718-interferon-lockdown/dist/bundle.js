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

  // ../tmp/pf-build-phaser-shim-rLZhue/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-rLZhue/phaser-global-shim.cjs"(exports, module) {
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

  // src/scenes/FactoryScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/levels.ts
  var SECTORS = [
    {
      index: 0,
      name: "Membrane Entry",
      subtitle: "First RNA breach detected at the outer lipid gate.",
      totalBreaches: 5,
      breachIntervalSec: 6.2,
      viralGrowRate: 6.2,
      viralSpreadCooldown: 8.5,
      rnaSpeed: 0.25,
      enzymeIntervalSec: 11,
      enzymeSpeed: 0.21,
      maxLysisAllowed: 3,
      startIfn: 75,
      nodes: [
        { id: "R1", kind: "receptor", nx: 0.1, ny: 0.5 },
        { id: "C1", kind: "cell", nx: 0.3, ny: 0.5, startHijacked: true, initialViralLoad: 24 },
        { id: "C2", kind: "cell", nx: 0.48, ny: 0.22 },
        { id: "C3", kind: "cell", nx: 0.48, ny: 0.78 },
        { id: "S1", kind: "security", nx: 0.52, ny: 0.5 },
        { id: "C4", kind: "cell", nx: 0.72, ny: 0.28 },
        { id: "C5", kind: "cell", nx: 0.72, ny: 0.72 },
        { id: "C6", kind: "cell", nx: 0.9, ny: 0.5 }
      ],
      edges: [
        { from: "R1", to: "C1" },
        { from: "C1", to: "C2" },
        { from: "C1", to: "C3" },
        { from: "C1", to: "S1" },
        { from: "C2", to: "S1" },
        { from: "C3", to: "S1" },
        { from: "C2", to: "C4" },
        { from: "C3", to: "C5" },
        { from: "S1", to: "C4" },
        { from: "S1", to: "C5" },
        { from: "C4", to: "C6" },
        { from: "C5", to: "C6" }
      ]
    },
    {
      index: 1,
      name: "Endoplasmic Junction",
      subtitle: "Dual entry receptors active. Guard both security relays.",
      totalBreaches: 7,
      breachIntervalSec: 5.4,
      viralGrowRate: 7,
      viralSpreadCooldown: 7.6,
      rnaSpeed: 0.27,
      enzymeIntervalSec: 9.5,
      enzymeSpeed: 0.23,
      maxLysisAllowed: 3,
      startIfn: 70,
      nodes: [
        { id: "R1", kind: "receptor", nx: 0.08, ny: 0.25 },
        { id: "R2", kind: "receptor", nx: 0.08, ny: 0.75 },
        { id: "C1", kind: "cell", nx: 0.28, ny: 0.25, startHijacked: true, initialViralLoad: 22 },
        { id: "C2", kind: "cell", nx: 0.28, ny: 0.75 },
        { id: "S1", kind: "security", nx: 0.48, ny: 0.32 },
        { id: "S2", kind: "security", nx: 0.48, ny: 0.68 },
        { id: "C3", kind: "cell", nx: 0.68, ny: 0.18 },
        { id: "C4", kind: "cell", nx: 0.68, ny: 0.5 },
        { id: "C5", kind: "cell", nx: 0.68, ny: 0.82 },
        { id: "C6", kind: "cell", nx: 0.9, ny: 0.34 },
        { id: "C7", kind: "cell", nx: 0.9, ny: 0.66 }
      ],
      edges: [
        { from: "R1", to: "C1" },
        { from: "R2", to: "C2" },
        { from: "C1", to: "C2" },
        { from: "C1", to: "S1" },
        { from: "C2", to: "S2" },
        { from: "S1", to: "S2" },
        { from: "C1", to: "C3" },
        { from: "S1", to: "C3" },
        { from: "S1", to: "C4" },
        { from: "S2", to: "C4" },
        { from: "S2", to: "C5" },
        { from: "C2", to: "C5" },
        { from: "C3", to: "C6" },
        { from: "C4", to: "C6" },
        { from: "C4", to: "C7" },
        { from: "C5", to: "C7" },
        { from: "C6", to: "C7" }
      ]
    },
    {
      index: 2,
      name: "Golgi Router",
      subtitle: "Cross-factory conveyor rings accelerate viral distribution.",
      totalBreaches: 9,
      breachIntervalSec: 4.8,
      viralGrowRate: 7.6,
      viralSpreadCooldown: 7,
      rnaSpeed: 0.29,
      enzymeIntervalSec: 8.5,
      enzymeSpeed: 0.25,
      maxLysisAllowed: 3,
      startIfn: 70,
      nodes: [
        { id: "R1", kind: "receptor", nx: 0.08, ny: 0.5 },
        { id: "R2", kind: "receptor", nx: 0.92, ny: 0.5 },
        { id: "C1", kind: "cell", nx: 0.24, ny: 0.26, startHijacked: true, initialViralLoad: 25 },
        { id: "C2", kind: "cell", nx: 0.24, ny: 0.74 },
        { id: "S1", kind: "security", nx: 0.38, ny: 0.5 },
        { id: "C3", kind: "cell", nx: 0.5, ny: 0.18 },
        { id: "C4", kind: "cell", nx: 0.5, ny: 0.82 },
        { id: "S2", kind: "security", nx: 0.62, ny: 0.5 },
        { id: "C5", kind: "cell", nx: 0.76, ny: 0.26 },
        { id: "C6", kind: "cell", nx: 0.76, ny: 0.74 }
      ],
      edges: [
        { from: "R1", to: "C1" },
        { from: "R1", to: "C2" },
        { from: "R2", to: "C5" },
        { from: "R2", to: "C6" },
        { from: "C1", to: "S1" },
        { from: "C2", to: "S1" },
        { from: "C1", to: "C3" },
        { from: "C2", to: "C4" },
        { from: "S1", to: "C3" },
        { from: "S1", to: "C4" },
        { from: "S1", to: "S2" },
        { from: "C3", to: "S2" },
        { from: "C4", to: "S2" },
        { from: "C3", to: "C5" },
        { from: "C4", to: "C6" },
        { from: "S2", to: "C5" },
        { from: "S2", to: "C6" },
        { from: "C5", to: "C6" }
      ]
    },
    {
      index: 3,
      name: "Cytosol Core",
      subtitle: "Three outer breaches open simultaneously. Keep relays unjammed.",
      totalBreaches: 11,
      breachIntervalSec: 4.3,
      viralGrowRate: 8.2,
      viralSpreadCooldown: 6.4,
      rnaSpeed: 0.31,
      enzymeIntervalSec: 7.5,
      enzymeSpeed: 0.27,
      maxLysisAllowed: 3,
      startIfn: 68,
      nodes: [
        { id: "R1", kind: "receptor", nx: 0.08, ny: 0.22 },
        { id: "R2", kind: "receptor", nx: 0.08, ny: 0.78 },
        { id: "R3", kind: "receptor", nx: 0.92, ny: 0.22 },
        { id: "C1", kind: "cell", nx: 0.26, ny: 0.22, startHijacked: true, initialViralLoad: 25 },
        { id: "C2", kind: "cell", nx: 0.26, ny: 0.5 },
        { id: "C3", kind: "cell", nx: 0.26, ny: 0.78 },
        { id: "S1", kind: "security", nx: 0.46, ny: 0.24 },
        { id: "C4", kind: "cell", nx: 0.5, ny: 0.54 },
        { id: "S2", kind: "security", nx: 0.5, ny: 0.84 },
        { id: "C5", kind: "cell", nx: 0.72, ny: 0.22 },
        { id: "S3", kind: "security", nx: 0.74, ny: 0.54 },
        { id: "C6", kind: "cell", nx: 0.74, ny: 0.82 },
        { id: "C7", kind: "cell", nx: 0.92, ny: 0.68 }
      ],
      edges: [
        { from: "R1", to: "C1" },
        { from: "R2", to: "C3" },
        { from: "R3", to: "C5" },
        { from: "C1", to: "C2" },
        { from: "C2", to: "C3" },
        { from: "C1", to: "S1" },
        { from: "C2", to: "S1" },
        { from: "C2", to: "C4" },
        { from: "C3", to: "C4" },
        { from: "C3", to: "S2" },
        { from: "S1", to: "C4" },
        { from: "S1", to: "C5" },
        { from: "C4", to: "S2" },
        { from: "C4", to: "S3" },
        { from: "S2", to: "C6" },
        { from: "C5", to: "S3" },
        { from: "S3", to: "C6" },
        { from: "S3", to: "C7" },
        { from: "C6", to: "C7" }
      ]
    },
    {
      index: 4,
      name: "Nucleus Firewall",
      subtitle: "Full-scale viral assault on the central genome perimeter.",
      totalBreaches: 14,
      breachIntervalSec: 3.8,
      viralGrowRate: 8.8,
      viralSpreadCooldown: 5.9,
      rnaSpeed: 0.33,
      enzymeIntervalSec: 6.8,
      enzymeSpeed: 0.29,
      maxLysisAllowed: 4,
      startIfn: 75,
      nodes: [
        { id: "R1", kind: "receptor", nx: 0.08, ny: 0.2 },
        { id: "R2", kind: "receptor", nx: 0.08, ny: 0.8 },
        { id: "R3", kind: "receptor", nx: 0.92, ny: 0.2 },
        { id: "R4", kind: "receptor", nx: 0.92, ny: 0.8 },
        { id: "C1", kind: "cell", nx: 0.24, ny: 0.22, startHijacked: true, initialViralLoad: 25 },
        { id: "C2", kind: "cell", nx: 0.24, ny: 0.78 },
        { id: "S1", kind: "security", nx: 0.32, ny: 0.5 },
        { id: "C3", kind: "cell", nx: 0.5, ny: 0.16 },
        { id: "C4", kind: "cell", nx: 0.5, ny: 0.5, startHijacked: false },
        { id: "C5", kind: "cell", nx: 0.5, ny: 0.84 },
        { id: "S2", kind: "security", nx: 0.68, ny: 0.5 },
        { id: "C6", kind: "cell", nx: 0.76, ny: 0.22 },
        { id: "C7", kind: "cell", nx: 0.76, ny: 0.78 }
      ],
      edges: [
        { from: "R1", to: "C1" },
        { from: "R2", to: "C2" },
        { from: "R3", to: "C6" },
        { from: "R4", to: "C7" },
        { from: "C1", to: "S1" },
        { from: "C2", to: "S1" },
        { from: "C1", to: "C3" },
        { from: "C2", to: "C5" },
        { from: "S1", to: "C3" },
        { from: "S1", to: "C4" },
        { from: "S1", to: "C5" },
        { from: "C3", to: "C4" },
        { from: "C4", to: "C5" },
        { from: "C3", to: "S2" },
        { from: "C4", to: "S2" },
        { from: "C5", to: "S2" },
        { from: "C3", to: "C6" },
        { from: "C5", to: "C7" },
        { from: "S2", to: "C6" },
        { from: "S2", to: "C7" }
      ]
    }
  ];

  // src/scenes/FactoryScene.ts
  var LOCKDOWN_COST = 20;
  var LOCKDOWN_DURATION = 9.5;
  var SEAL_RECEPTOR_COST = 15;
  var SEAL_RECEPTOR_DURATION = 9.5;
  var ALARM_COST = 55;
  var ALARM_DURATION = 5.5;
  var MAX_IFN = 100;
  var FactoryScene = class extends import_phaser.default.Scene {
    bus;
    audio;
    onSaveBest;
    // Game state
    screen = "title";
    sectorIndex = 0;
    sector;
    score = 0;
    bestScore = 0;
    ifnEnergy = 75;
    breachesRemaining = 5;
    breachTimer = 2;
    enzymeTimer = 8;
    alarmActiveSec = 0;
    elapsedTime = 0;
    hudEmitAccum = 0;
    nextEntityId = 1;
    // Entities
    nodes = [];
    nodeMap = /* @__PURE__ */ new Map();
    edges = [];
    adjacency = /* @__PURE__ */ new Map();
    rnaPackets = [];
    enzymes = [];
    beams = [];
    rings = [];
    floaters = [];
    // Visuals
    bgImage;
    conveyorGfx;
    overlayGfx;
    fxGfx;
    nodeSprites = /* @__PURE__ */ new Map();
    nodeLabels = /* @__PURE__ */ new Map();
    rnaSprites = /* @__PURE__ */ new Map();
    enzymeSprites = /* @__PURE__ */ new Map();
    // Layout & input
    nodeDisplaySize = 74;
    selectedNodeIndex = 0;
    reticlePulse = 0;
    gamepadCooldown = 0;
    pointerWorld = { x: 0, y: 0 };
    resizeBound = (size) => this.handleResize(size.width, size.height);
    constructor() {
      super("FactoryScene");
    }
    configure(bus, audio, initialBest, onSaveBest) {
      this.bus = bus;
      this.audio = audio;
      this.bestScore = initialBest;
      this.onSaveBest = onSaveBest;
    }
    preload() {
      this.load.image("cell_factory_bg", "assets/backgrounds/cell_factory_bg.png");
      this.load.spritesheet("cell_states", "assets/sprites/cell_states_4x1.png", {
        frameWidth: 512,
        frameHeight: 512
      });
      this.load.spritesheet("security_node_states", "assets/sprites/security_node_states_2x1.png", {
        frameWidth: 256,
        frameHeight: 256
      });
      this.load.image("receptor_gate", "assets/sprites/receptor_gate.png");
      this.load.image("rna_strand", "assets/sprites/rna_strand.png");
      this.load.image("rogue_enzyme", "assets/sprites/rogue_enzyme.png");
    }
    create() {
      this.score = 0;
      this.elapsedTime = 0;
      this.hudEmitAccum = 0;
      this.nextEntityId = 1;
      this.nodeSprites.clear();
      this.nodeLabels.clear();
      this.rnaSprites.clear();
      this.enzymeSprites.clear();
      this.floaters = [];
      this.beams = [];
      this.rings = [];
      this.bgImage = this.add.image(0, 0, "cell_factory_bg").setOrigin(0.5, 0.5).setDepth(0);
      this.bgImage.setTint(13293806);
      this.conveyorGfx = this.add.graphics().setDepth(2);
      this.overlayGfx = this.add.graphics().setDepth(12);
      this.fxGfx = this.add.graphics().setDepth(20);
      this.loadSector(0, "title");
      this.input.on("pointerdown", (pointer) => {
        this.audio?.unlockAndStartBgm();
        this.pointerWorld.x = pointer.x;
        this.pointerWorld.y = pointer.y;
        if (this.screen !== "playing") return;
        this.handleWorldTap(pointer.x, pointer.y);
      });
      this.input.on("pointermove", (pointer) => {
        this.pointerWorld.x = pointer.x;
        this.pointerWorld.y = pointer.y;
      });
      this.input.keyboard?.on("keydown", (ev) => {
        if (ev.code === "KeyM") {
          this.toggleMute();
          return;
        }
        if (ev.code === "KeyP" || ev.code === "Escape") {
          if (this.screen === "playing" || this.screen === "paused") {
            this.togglePause();
          }
          return;
        }
        if (this.screen === "title" && (ev.code === "Enter" || ev.code === "Space")) {
          this.startMission();
          return;
        }
        if (this.screen !== "playing") return;
        if (ev.code === "KeyE" || ev.code === "KeyQ") {
          this.triggerOverdriveAlarm();
          return;
        }
        if (ev.code === "ArrowRight" || ev.code === "KeyD") this.moveReticle(1, 0);
        else if (ev.code === "ArrowLeft" || ev.code === "KeyA") this.moveReticle(-1, 0);
        else if (ev.code === "ArrowDown" || ev.code === "KeyS") this.moveReticle(0, 1);
        else if (ev.code === "ArrowUp" || ev.code === "KeyW") this.moveReticle(0, -1);
        else if (ev.code === "Space" || ev.code === "Enter") {
          this.activateSelectedNode();
        }
      });
      this.handleResize(this.scale.width, this.scale.height);
      this.scale.on("resize", this.resizeBound);
      this.events.once(import_phaser.default.Scenes.Events.SHUTDOWN, () => {
        this.scale.off("resize", this.resizeBound);
      });
      this.emitHud();
    }
    startMission() {
      this.audio?.unlockAndStartBgm();
      this.audio?.play("click");
      this.score = 0;
      this.loadSector(0, "playing");
      this.bus?.emit("amberFlash", "off");
      this.bus?.emit("banner", { text: `SECTOR 01: ${this.sector.name.toUpperCase()}`, tone: "amber" });
      this.emitHud();
    }
    nextSector() {
      this.audio?.unlockAndStartBgm();
      this.audio?.play("click");
      this.bus?.emit("amberFlash", "off");
      const nextIdx = this.sectorIndex + 1;
      if (nextIdx >= SECTORS.length) {
        this.startMission();
        return;
      }
      this.loadSector(nextIdx, "playing");
      this.bus?.emit("banner", {
        text: `SECTOR 0${nextIdx + 1}: ${this.sector.name.toUpperCase()}`,
        tone: "amber"
      });
      this.emitHud();
    }
    retrySector() {
      this.audio?.unlockAndStartBgm();
      this.audio?.play("click");
      this.bus?.emit("amberFlash", "off");
      this.loadSector(this.sectorIndex, "playing");
      this.bus?.emit("banner", { text: `RETRYING ${this.sector.name.toUpperCase()}`, tone: "amber" });
      this.emitHud();
    }
    selectSector(index) {
      const clamped = import_phaser.default.Math.Clamp(index, 0, SECTORS.length - 1);
      this.bus?.emit("amberFlash", "off");
      this.loadSector(clamped, "playing");
      this.emitHud();
    }
    togglePause() {
      if (this.screen === "playing") {
        this.screen = "paused";
        this.audio?.play("click");
        this.emitHud();
      } else if (this.screen === "paused") {
        this.screen = "playing";
        this.audio?.play("click");
        this.emitHud();
      }
    }
    setPaused(paused) {
      if (paused && this.screen === "playing") {
        this.screen = "paused";
        this.emitHud();
      } else if (!paused && this.screen === "paused") {
        this.screen = "playing";
        this.emitHud();
      }
    }
    toggleMute() {
      this.audio?.toggleMute();
      this.emitHud();
    }
    triggerOverdriveAlarm() {
      if (this.screen !== "playing") return;
      if (this.ifnEnergy < ALARM_COST || this.alarmActiveSec > 0) return;
      this.ifnEnergy -= ALARM_COST;
      this.alarmActiveSec = ALARM_DURATION;
      this.audio?.play("lockdown", { volume: 0.9 });
      this.bus?.emit("amberFlash", "throb");
      this.bus?.emit("banner", { text: "INTERFERON WARNING ALARM \u2022 SYNTHESIS SLOWED!", tone: "amber" });
      for (const n of this.nodes) {
        if (n.kind === "security" && !n.jammed) {
          this.spawnRing(n.x, n.y, this.nodeDisplaySize * 2.4, 16758832, 0.75);
        }
        if (n.kind === "cell" && n.state === "hijacked") {
          n.viralLoad = Math.max(0, n.viralLoad - 22);
          n.alarmGlow = 1;
          if (n.viralLoad <= 0.1) {
            this.cureHijackedCell(n);
          }
        }
      }
      this.emitHud();
    }
    getPublicState() {
      const lysedCount = this.nodes.filter((n) => n.kind === "cell" && n.state === "lysed").length;
      const hijackedCount = this.nodes.filter((n) => n.kind === "cell" && n.state === "hijacked").length;
      const lockedCount = this.nodes.filter((n) => n.kind === "cell" && n.state === "locked").length;
      const selected = this.nodes[this.selectedNodeIndex] ?? this.nodes[0];
      return {
        screen: this.screen,
        score: this.score,
        lives: Math.max(0, (this.sector?.maxLysisAllowed ?? 3) - lysedCount),
        sector: this.sectorIndex + 1,
        ifnEnergy: Math.round(this.ifnEnergy),
        hijackedCount,
        lockedCount,
        lysedCount,
        breachesRemaining: this.breachesRemaining,
        player: {
          x: Math.round(selected?.x ?? this.scale.width * 0.5),
          y: Math.round(selected?.y ?? this.scale.height * 0.5)
        }
      };
    }
    sim(seconds) {
      const step = 1 / 60;
      let remaining = Math.max(0, seconds);
      while (remaining > 1e-4) {
        const dt = Math.min(step, remaining);
        this.simStep(dt);
        remaining -= dt;
      }
      this.renderFrame();
      this.emitHud();
    }
    clearDynamicVisuals() {
      for (const s of this.nodeSprites.values()) s.destroy();
      this.nodeSprites.clear();
      for (const t of this.nodeLabels.values()) t.destroy();
      this.nodeLabels.clear();
      for (const s of this.rnaSprites.values()) s.destroy();
      this.rnaSprites.clear();
      for (const s of this.enzymeSprites.values()) s.destroy();
      this.enzymeSprites.clear();
      for (const f of this.floaters) f.text.destroy();
      this.floaters = [];
      this.beams = [];
      this.rings = [];
    }
    loadSector(index, nextScreen) {
      this.clearDynamicVisuals();
      this.sectorIndex = index;
      this.sector = SECTORS[index];
      this.screen = nextScreen;
      this.ifnEnergy = this.sector.startIfn;
      this.breachesRemaining = this.sector.totalBreaches;
      this.breachTimer = 2.4;
      this.enzymeTimer = this.sector.enzymeIntervalSec * 0.85;
      this.alarmActiveSec = 0;
      this.nodes = [];
      this.nodeMap.clear();
      this.edges = this.sector.edges.slice();
      this.adjacency.clear();
      this.rnaPackets = [];
      this.enzymes = [];
      for (const cfg of this.sector.nodes) {
        const node = {
          id: cfg.id,
          kind: cfg.kind,
          nx: cfg.nx,
          ny: cfg.ny,
          x: 0,
          y: 0,
          state: cfg.startHijacked ? "hijacked" : "healthy",
          viralLoad: cfg.startHijacked ? cfg.initialViralLoad ?? 22 : 0,
          lockTimer: 0,
          lockDuration: LOCKDOWN_DURATION,
          spreadTimer: this.sector.viralSpreadCooldown * 0.85,
          jammed: false,
          sealTimer: 0,
          sealDuration: SEAL_RECEPTOR_DURATION,
          pulsePhase: Math.random() * Math.PI * 2,
          alarmGlow: 0
        };
        this.nodes.push(node);
        this.nodeMap.set(node.id, node);
        this.adjacency.set(node.id, []);
        let sprite;
        if (node.kind === "cell") {
          sprite = this.add.sprite(0, 0, "cell_states", node.state === "hijacked" ? 1 : 0);
        } else if (node.kind === "security") {
          sprite = this.add.sprite(0, 0, "security_node_states", 0);
        } else {
          sprite = this.add.sprite(0, 0, "receptor_gate");
        }
        sprite.setOrigin(0.5, 0.5).setDepth(6);
        this.nodeSprites.set(node.id, sprite);
        const label = this.add.text(0, 0, "", {
          fontFamily: "ChakraPetch, sans-serif",
          fontSize: "12px",
          fontStyle: "bold",
          color: "#eef7ff",
          stroke: "#040812",
          strokeThickness: 4
        }).setOrigin(0.5, 0.5).setDepth(14);
        this.nodeLabels.set(node.id, label);
      }
      for (const e of this.edges) {
        this.adjacency.get(e.from)?.push(e.to);
        this.adjacency.get(e.to)?.push(e.from);
      }
      const firstHijackedIdx = this.nodes.findIndex((n) => n.state === "hijacked");
      this.selectedNodeIndex = firstHijackedIdx >= 0 ? firstHijackedIdx : 0;
      this.layoutGrid(this.scale.width, this.scale.height);
      this.renderFrame();
    }
    handleResize(w, h) {
      if (!this.bgImage || w <= 0 || h <= 0) return;
      const bgScale = Math.max(w / this.bgImage.width, h / this.bgImage.height);
      this.bgImage.setPosition(w * 0.5, h * 0.5).setScale(bgScale);
      this.layoutGrid(w, h);
      this.renderFrame();
    }
    layoutGrid(w, h) {
      const topSafe = h < 450 ? 64 : 84;
      const bottomSafe = h < 450 ? 54 : 76;
      const sideSafe = Math.max(46, w * 0.065);
      const playW = Math.max(220, w - sideSafe * 2);
      const playH = Math.max(160, h - topSafe - bottomSafe);
      this.nodeDisplaySize = import_phaser.default.Math.Clamp(Math.min(playW * 0.105, playH * 0.17), 48, 86);
      for (const node of this.nodes) {
        node.x = sideSafe + node.nx * playW;
        node.y = topSafe + node.ny * playH;
        const sprite = this.nodeSprites.get(node.id);
        if (sprite) {
          sprite.setPosition(node.x, node.y);
          const target = node.kind === "security" ? this.nodeDisplaySize * 1.28 : node.kind === "receptor" ? this.nodeDisplaySize * 0.94 : this.nodeDisplaySize * 1.92;
          sprite.setDisplaySize(target, target);
        }
        const label = this.nodeLabels.get(node.id);
        if (label) {
          label.setPosition(node.x, node.y + this.nodeDisplaySize * 0.64);
        }
      }
    }
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.05);
      this.pollGamepad(dt);
      this.simStep(dt);
      this.renderFrame();
      this.hudEmitAccum += dt;
      if (this.hudEmitAccum >= 0.08) {
        this.hudEmitAccum = 0;
        this.emitHud();
      }
    }
    simStep(dt) {
      this.elapsedTime += dt;
      this.reticlePulse += dt * 4.2;
      for (let i = this.beams.length - 1; i >= 0; i--) {
        this.beams[i].life -= dt;
        if (this.beams[i].life <= 0) this.beams.splice(i, 1);
      }
      for (let i = this.rings.length - 1; i >= 0; i--) {
        this.rings[i].life -= dt;
        const p = 1 - this.rings[i].life / this.rings[i].maxLife;
        this.rings[i].radius = this.rings[i].maxRadius * import_phaser.default.Math.Easing.Cubic.Out(p);
        if (this.rings[i].life <= 0) this.rings.splice(i, 1);
      }
      for (let i = this.floaters.length - 1; i >= 0; i--) {
        const f = this.floaters[i];
        f.life -= dt;
        f.text.y += f.vy * dt;
        f.text.setAlpha(Math.max(0, f.life / f.maxLife));
        if (f.life <= 0) {
          f.text.destroy();
          this.floaters.splice(i, 1);
        }
      }
      if (this.screen !== "playing") return;
      if (this.alarmActiveSec > 0) {
        this.alarmActiveSec = Math.max(0, this.alarmActiveSec - dt);
      }
      let regenRate = 3.2;
      for (const n of this.nodes) {
        n.pulsePhase += dt * 2.5;
        if (n.alarmGlow > 0) n.alarmGlow = Math.max(0, n.alarmGlow - dt * 1.4);
        if (n.kind === "cell" && n.state === "healthy") regenRate += 0.65;
        if (n.kind === "security" && !n.jammed) regenRate += 1.65;
      }
      this.ifnEnergy = Math.min(MAX_IFN, this.ifnEnergy + regenRate * dt);
      if (this.breachesRemaining > 0) {
        this.breachTimer -= dt;
        if (this.breachTimer <= 0) {
          const unsealed = this.nodes.filter((n) => n.kind === "receptor" && n.sealTimer <= 0);
          if (unsealed.length > 0) {
            const gate = unsealed[Math.floor(Math.random() * unsealed.length)];
            const targets = this.adjacency.get(gate.id) ?? [];
            const validTargets = targets.filter((tid) => {
              const tn = this.nodeMap.get(tid);
              return tn && tn.state !== "lysed";
            });
            if (validTargets.length > 0) {
              const destId = validTargets[Math.floor(Math.random() * validTargets.length)];
              this.spawnRnaPacket(gate.id, destId);
              this.breachesRemaining -= 1;
              this.breachTimer = this.sector.breachIntervalSec * (0.85 + Math.random() * 0.3);
            } else {
              this.breachesRemaining -= 1;
              this.breachTimer = 1.5;
            }
          } else {
            this.breachTimer = 1.4;
          }
        }
      }
      this.enzymeTimer -= dt;
      if (this.enzymeTimer <= 0 && this.enzymes.length < 2) {
        this.trySpawnRogueEnzyme();
        this.enzymeTimer = this.sector.enzymeIntervalSec * (0.85 + Math.random() * 0.35);
      }
      const alarmSlowMult = this.alarmActiveSec > 0 ? 0.38 : 1;
      for (const node of this.nodes) {
        if (node.kind === "receptor" && node.sealTimer > 0) {
          node.sealTimer = Math.max(0, node.sealTimer - dt);
        }
        if (node.kind !== "cell") continue;
        if (node.state === "locked") {
          node.lockTimer -= dt;
          if (node.viralLoad > 0) {
            node.viralLoad = Math.max(0, node.viralLoad - 26 * dt);
            if (node.viralLoad <= 0.1) {
              node.viralLoad = 0;
              this.score += 150;
              this.ifnEnergy = Math.min(MAX_IFN, this.ifnEnergy + 12);
              this.spawnFloater(node.x, node.y - 26, "VIRUS STARVED +150", "#ffb830");
              this.audio?.play("purge", { rate: 1.15 });
            }
          }
          if (node.lockTimer <= 0) {
            node.lockTimer = 0;
            node.state = node.viralLoad > 0 ? "hijacked" : "healthy";
          }
        } else if (node.state === "hijacked") {
          const neighbors = this.adjacency.get(node.id) ?? [];
          const hasLockedNeighbor = neighbors.some((id) => this.nodeMap.get(id)?.state === "locked");
          const neighborSlow = hasLockedNeighbor ? 0.68 : 1;
          node.viralLoad += this.sector.viralGrowRate * alarmSlowMult * neighborSlow * dt;
          node.spreadTimer -= dt * alarmSlowMult * neighborSlow;
          if (node.spreadTimer <= 0) {
            node.spreadTimer = this.sector.viralSpreadCooldown * (0.9 + Math.random() * 0.25);
            const candidates = neighbors.filter((id) => {
              const nb = this.nodeMap.get(id);
              return nb && nb.kind === "cell" && nb.state !== "lysed";
            });
            if (candidates.length > 0) {
              const healthy = candidates.filter((id) => this.nodeMap.get(id)?.state === "healthy");
              const pool = healthy.length > 0 ? healthy : candidates;
              const destId = pool[Math.floor(Math.random() * pool.length)];
              this.spawnRnaPacket(node.id, destId);
            }
          }
          if (node.viralLoad >= 100) {
            this.triggerCellLysis(node);
          }
        }
      }
      const rnaSpeedMult = this.alarmActiveSec > 0 ? 0.45 : 1;
      for (let i = this.rnaPackets.length - 1; i >= 0; i--) {
        const pkt = this.rnaPackets[i];
        if (!pkt.alive) {
          this.destroyRnaPacket(i);
          continue;
        }
        pkt.progress += pkt.speed * rnaSpeedMult * dt;
        if (pkt.progress >= 1) {
          this.onRnaArrive(pkt);
          this.destroyRnaPacket(i);
        }
      }
      for (let i = this.enzymes.length - 1; i >= 0; i--) {
        const enz = this.enzymes[i];
        if (!enz.alive) {
          this.destroyEnzyme(i);
          continue;
        }
        enz.wobblePhase += dt * 11;
        enz.progress += enz.speed * dt;
        if (enz.progress >= 1) {
          this.onEnzymeStep(enz, i);
        }
      }
      this.checkWinLoss();
    }
    spawnRnaPacket(fromId, toId) {
      const id = this.nextEntityId++;
      const pkt = {
        id,
        fromId,
        toId,
        progress: 0,
        speed: this.sector.rnaSpeed,
        alive: true
      };
      this.rnaPackets.push(pkt);
      const img = this.add.image(0, 0, "rna_strand").setOrigin(0.5, 0.5).setDepth(10);
      const scale = this.nodeDisplaySize * 0.68 / 256;
      img.setScale(scale);
      this.rnaSprites.set(id, img);
    }
    destroyRnaPacket(index) {
      const pkt = this.rnaPackets[index];
      this.rnaSprites.get(pkt.id)?.destroy();
      this.rnaSprites.delete(pkt.id);
      this.rnaPackets.splice(index, 1);
    }
    onRnaArrive(pkt) {
      const dest = this.nodeMap.get(pkt.toId);
      if (!dest || dest.kind !== "cell" || dest.state === "lysed") return;
      if (dest.state === "locked") {
        this.spawnRing(dest.x, dest.y, this.nodeDisplaySize * 0.9, 16758832, 0.4);
        this.spawnFloater(dest.x, dest.y - 22, "BLOCKED", "#ffd466");
        this.score += 35;
        return;
      }
      if (dest.state === "healthy") {
        dest.state = "hijacked";
        dest.viralLoad = 16;
        dest.spreadTimer = this.sector.viralSpreadCooldown;
        this.audio?.play("alarm");
        this.spawnRing(dest.x, dest.y, this.nodeDisplaySize * 1.1, 16723592, 0.55);
        this.spawnFloater(dest.x, dest.y - 24, "HIJACKED!", "#ff5aa5");
      } else if (dest.state === "hijacked") {
        dest.viralLoad = Math.min(100, dest.viralLoad + 14);
        this.spawnRing(dest.x, dest.y, this.nodeDisplaySize * 0.85, 16723592, 0.35);
      }
    }
    trySpawnRogueEnzyme() {
      const targets = this.nodes.filter(
        (n) => n.kind === "security" && !n.jammed || n.kind === "cell" && n.state === "locked"
      );
      if (targets.length === 0) return;
      const target = targets[Math.floor(Math.random() * targets.length)];
      const spawnSources = this.nodes.filter((n) => n.kind === "receptor" || n.state === "hijacked");
      if (spawnSources.length === 0) return;
      const start = spawnSources[Math.floor(Math.random() * spawnSources.length)];
      if (start.id === target.id) return;
      const nextHop = this.findNextHop(start.id, target.id);
      if (!nextHop) return;
      const id = this.nextEntityId++;
      const enz = {
        id,
        fromId: start.id,
        toId: nextHop,
        targetNodeId: target.id,
        progress: 0,
        speed: this.sector.enzymeSpeed,
        alive: true,
        wobblePhase: Math.random() * Math.PI * 2
      };
      this.enzymes.push(enz);
      const img = this.add.image(0, 0, "rogue_enzyme").setOrigin(0.5, 0.5).setDepth(11);
      const scale = this.nodeDisplaySize * 0.62 / 256;
      img.setScale(scale);
      this.enzymeSprites.set(id, img);
      this.bus?.emit("banner", { text: "ROGUE ENZYME GLITCH DETECTED!", tone: "lime" });
    }
    destroyEnzyme(index) {
      const enz = this.enzymes[index];
      this.enzymeSprites.get(enz.id)?.destroy();
      this.enzymeSprites.delete(enz.id);
      this.enzymes.splice(index, 1);
    }
    onEnzymeStep(enz, index) {
      const arrived = this.nodeMap.get(enz.toId);
      if (!arrived) {
        this.destroyEnzyme(index);
        return;
      }
      if (arrived.kind === "security" && !arrived.jammed) {
        arrived.jammed = true;
        this.audio?.play("jam");
        this.spawnRing(arrived.x, arrived.y, this.nodeDisplaySize * 1.25, 8126266, 0.6);
        this.spawnFloater(arrived.x, arrived.y - 26, "NODE JAMMED!", "#a6ff6b");
        this.bus?.emit("banner", { text: "SECURITY RELAY JAMMED \u2022 PURGE NODE!", tone: "lime" });
        this.destroyEnzyme(index);
        return;
      }
      if (arrived.kind === "cell" && arrived.state === "locked") {
        arrived.lockTimer = 0;
        arrived.state = arrived.viralLoad > 0 ? "hijacked" : "healthy";
        this.audio?.play("jam");
        this.spawnRing(arrived.x, arrived.y, this.nodeDisplaySize * 1.15, 8126266, 0.5);
        this.spawnFloater(arrived.x, arrived.y - 26, "LOCK BROKEN!", "#a6ff6b");
        this.destroyEnzyme(index);
        return;
      }
      const nextHop = this.findNextHop(arrived.id, enz.targetNodeId);
      if (!nextHop) {
        this.destroyEnzyme(index);
        return;
      }
      enz.fromId = arrived.id;
      enz.toId = nextHop;
      enz.progress = 0;
    }
    findNextHop(startId, goalId) {
      if (startId === goalId) return null;
      const queue = [startId];
      const parent = /* @__PURE__ */ new Map();
      parent.set(startId, null);
      while (queue.length > 0) {
        const curr = queue.shift();
        if (curr === goalId) break;
        for (const nb of this.adjacency.get(curr) ?? []) {
          if (!parent.has(nb)) {
            parent.set(nb, curr);
            queue.push(nb);
          }
        }
      }
      if (!parent.has(goalId)) return null;
      let step = goalId;
      while (parent.get(step) !== startId && parent.get(step) !== null) {
        step = parent.get(step);
      }
      return step;
    }
    cureHijackedCell(node) {
      node.viralLoad = 0;
      node.state = "healthy";
      this.score += 150;
      this.ifnEnergy = Math.min(MAX_IFN, this.ifnEnergy + 12);
      this.spawnRing(node.x, node.y, this.nodeDisplaySize * 1.1, 3729663, 0.55);
      this.spawnFloater(node.x, node.y - 26, "CELL CLEARED +150", "#38e8ff");
      this.audio?.play("purge", { rate: 1.1 });
    }
    triggerCellLysis(node) {
      node.state = "lysed";
      node.viralLoad = 100;
      node.lockTimer = 0;
      this.audio?.play("lysis");
      this.cameras.main.shake(260, 0.011);
      this.spawnRing(node.x, node.y, this.nodeDisplaySize * 1.9, 16723592, 0.75);
      this.spawnFloater(node.x, node.y - 28, "CELL LYSIS!", "#ff4794");
      this.bus?.emit("banner", { text: "CELL LYSIS RUPTURE! VIRAL BURST DETECTED!", tone: "danger" });
      for (const nbId of this.adjacency.get(node.id) ?? []) {
        const nb = this.nodeMap.get(nbId);
        if (nb && nb.kind === "cell" && nb.state !== "lysed") {
          this.spawnRnaPacket(node.id, nbId);
        }
      }
    }
    handleWorldTap(wx, wy) {
      const enzymeHitR = Math.max(38, this.nodeDisplaySize * 0.58);
      for (let i = 0; i < this.enzymes.length; i++) {
        const enz = this.enzymes[i];
        const pos = this.getEdgePoint(enz.fromId, enz.toId, enz.progress);
        if (import_phaser.default.Math.Distance.Between(wx, wy, pos.x, pos.y) <= enzymeHitR) {
          this.purgeEnzyme(i, pos.x, pos.y);
          return;
        }
      }
      const rnaHitR = Math.max(32, this.nodeDisplaySize * 0.46);
      for (let i = 0; i < this.rnaPackets.length; i++) {
        const pkt = this.rnaPackets[i];
        const pos = this.getEdgePoint(pkt.fromId, pkt.toId, pkt.progress);
        if (import_phaser.default.Math.Distance.Between(wx, wy, pos.x, pos.y) <= rnaHitR) {
          this.interceptRna(i, pos.x, pos.y);
          return;
        }
      }
      const nodeHitR = Math.max(36, this.nodeDisplaySize * 0.62);
      let bestNode = null;
      let bestDist = nodeHitR;
      for (let i = 0; i < this.nodes.length; i++) {
        const n = this.nodes[i];
        const d = import_phaser.default.Math.Distance.Between(wx, wy, n.x, n.y);
        if (d <= bestDist) {
          bestDist = d;
          bestNode = n;
          this.selectedNodeIndex = i;
        }
      }
      if (bestNode) {
        this.interactWithNode(bestNode);
      }
    }
    interactWithNode(node) {
      if (node.kind === "security") {
        if (node.jammed) {
          node.jammed = false;
          this.score += 100;
          this.ifnEnergy = Math.min(MAX_IFN, this.ifnEnergy + 14);
          this.audio?.play("purge");
          this.spawnRing(node.x, node.y, this.nodeDisplaySize * 1.15, 3729663, 0.5);
          this.spawnFloater(node.x, node.y - 26, "RELAY CLEARED +100", "#38e8ff");
        } else {
          this.spawnFloater(node.x, node.y - 26, "RELAY ONLINE", "#ffb830");
          this.audio?.play("click");
        }
        this.emitHud();
        return;
      }
      if (node.kind === "receptor") {
        if (node.sealTimer > 0) {
          this.spawnFloater(node.x, node.y - 24, "ALREADY SEALED", "#38e8ff");
          return;
        }
        if (this.ifnEnergy < SEAL_RECEPTOR_COST) {
          this.spawnFloater(node.x, node.y - 24, "NEED 15 IFN", "#ff6e9c");
          this.audio?.play("click", { rate: 0.7 });
          return;
        }
        this.ifnEnergy -= SEAL_RECEPTOR_COST;
        node.sealTimer = SEAL_RECEPTOR_DURATION;
        this.score += 60;
        const origin2 = this.findBeamOrigin(node.x, node.y);
        this.spawnBeam(origin2.x, origin2.y, node.x, node.y, 3729663);
        this.spawnRing(node.x, node.y, this.nodeDisplaySize * 1.15, 3729663, 0.5);
        this.spawnFloater(node.x, node.y - 26, "RECEPTOR SEALED", "#38e8ff");
        this.audio?.play("beam", { rate: 1.2 });
        this.emitHud();
        return;
      }
      if (node.state === "lysed") {
        this.spawnFloater(node.x, node.y - 24, "CELL RUPTURED", "#899bb2");
        return;
      }
      if (node.state === "locked") {
        if (this.ifnEnergy >= LOCKDOWN_COST * 0.5) {
          this.ifnEnergy -= LOCKDOWN_COST * 0.5;
          node.lockTimer = LOCKDOWN_DURATION;
          const origin2 = this.findBeamOrigin(node.x, node.y);
          this.spawnBeam(origin2.x, origin2.y, node.x, node.y, 16758832);
          this.spawnRing(node.x, node.y, this.nodeDisplaySize * 1, 16758832, 0.45);
          this.spawnFloater(node.x, node.y - 24, "LOCK EXTENDED", "#ffb830");
          this.audio?.play("beam");
        }
        this.emitHud();
        return;
      }
      if (this.ifnEnergy < LOCKDOWN_COST) {
        this.spawnFloater(node.x, node.y - 24, "NEED 20 IFN", "#ff6e9c");
        this.audio?.play("click", { rate: 0.7 });
        return;
      }
      const origin = this.findBeamOrigin(node.x, node.y);
      this.ifnEnergy -= LOCKDOWN_COST;
      node.state = "locked";
      node.lockTimer = LOCKDOWN_DURATION;
      this.spawnBeam(origin.x, origin.y, node.x, node.y, 16758832);
      this.spawnRing(node.x, node.y, this.nodeDisplaySize * 1.2, 16758832, 0.55);
      this.spawnFloater(node.x, node.y - 26, "LOCKDOWN!", "#ffb830");
      this.audio?.play("beam");
      if (node.viralLoad >= 65) {
        this.bus?.emit("amberFlash", "throb");
        this.bus?.emit("banner", { text: "CRITICAL LOCKDOWN ENGAGED!", tone: "amber" });
      }
      this.emitHud();
    }
    purgeEnzyme(index, x, y) {
      const origin = this.findBeamOrigin(x, y);
      this.spawnBeam(origin.x, origin.y, x, y, 8126266);
      this.spawnRing(x, y, this.nodeDisplaySize * 1.05, 8126266, 0.45);
      this.spawnFloater(x, y - 22, "ENZYME PURGED +100", "#a6ff6b");
      this.score += 100;
      this.ifnEnergy = Math.min(MAX_IFN, this.ifnEnergy + 10);
      this.audio?.play("purge");
      this.destroyEnzyme(index);
      this.emitHud();
    }
    interceptRna(index, x, y) {
      const origin = this.findBeamOrigin(x, y);
      this.spawnBeam(origin.x, origin.y, x, y, 3729663);
      this.spawnRing(x, y, this.nodeDisplaySize * 0.85, 3729663, 0.4);
      this.spawnFloater(x, y - 20, "RNA TRACED +80", "#38e8ff");
      this.score += 80;
      this.ifnEnergy = Math.min(MAX_IFN, this.ifnEnergy + 6);
      this.audio?.play("purge", { rate: 1.25 });
      this.destroyRnaPacket(index);
      this.emitHud();
    }
    findBeamOrigin(tx, ty) {
      const activeRelays = this.nodes.filter((n) => n.kind === "security" && !n.jammed);
      if (activeRelays.length === 0) {
        return { x: this.scale.width * 0.5, y: 24 };
      }
      let best = activeRelays[0];
      let bestD = Infinity;
      for (const r of activeRelays) {
        const d = import_phaser.default.Math.Distance.Between(r.x, r.y, tx, ty);
        if (d < bestD) {
          bestD = d;
          best = r;
        }
      }
      return { x: best.x, y: best.y };
    }
    spawnBeam(x1, y1, x2, y2, color) {
      this.beams.push({ x1, y1, x2, y2, color, life: 0.28, maxLife: 0.28 });
    }
    spawnRing(x, y, maxRadius, color, duration) {
      this.rings.push({ x, y, radius: 6, maxRadius, color, life: duration, maxLife: duration });
    }
    spawnFloater(x, y, message, color) {
      const text = this.add.text(x, y, message, {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "13px",
        fontStyle: "bold",
        color,
        stroke: "#040812",
        strokeThickness: 4
      }).setOrigin(0.5, 0.5).setDepth(25);
      this.floaters.push({ text, vy: -34, life: 1.05, maxLife: 1.05 });
    }
    checkWinLoss() {
      const lysedCount = this.nodes.filter((n) => n.kind === "cell" && n.state === "lysed").length;
      if (lysedCount >= this.sector.maxLysisAllowed) {
        this.screen = "gameover";
        this.updateBestScore();
        this.bus?.emit("amberFlash", "off");
        this.emitHud();
        return;
      }
      const hijackedCount = this.nodes.filter(
        (n) => n.kind === "cell" && (n.state === "hijacked" || n.state === "locked" && n.viralLoad > 0.1)
      ).length;
      if (this.breachesRemaining === 0 && hijackedCount === 0 && this.rnaPackets.length === 0) {
        const intactCells = this.nodes.filter((n) => n.kind === "cell" && n.state !== "lysed").length;
        this.score += intactCells * 100 + 250;
        this.updateBestScore();
        this.audio?.play("secured");
        this.bus?.emit("amberFlash", "secured");
        if (this.sectorIndex >= SECTORS.length - 1) {
          this.screen = "victory";
        } else {
          this.screen = "sector_clear";
        }
        this.emitHud();
      }
    }
    updateBestScore() {
      if (this.score > this.bestScore) {
        this.bestScore = this.score;
        this.onSaveBest?.(this.bestScore);
      }
    }
    moveReticle(dx, dy) {
      const curr = this.nodes[this.selectedNodeIndex];
      if (!curr) return;
      let bestIdx = this.selectedNodeIndex;
      let bestScore = Infinity;
      for (let i = 0; i < this.nodes.length; i++) {
        if (i === this.selectedNodeIndex) continue;
        const n = this.nodes[i];
        const vx = n.x - curr.x;
        const vy = n.y - curr.y;
        const dot = vx * dx + vy * dy;
        if (dot <= 12) continue;
        const perp = Math.abs(vx * dy - vy * dx);
        const metric = dot + perp * 1.9;
        if (metric < bestScore) {
          bestScore = metric;
          bestIdx = i;
        }
      }
      this.selectedNodeIndex = bestIdx;
    }
    activateSelectedNode() {
      const node = this.nodes[this.selectedNodeIndex];
      if (!node) return;
      for (let i = 0; i < this.enzymes.length; i++) {
        const pos = this.getEdgePoint(this.enzymes[i].fromId, this.enzymes[i].toId, this.enzymes[i].progress);
        if (import_phaser.default.Math.Distance.Between(node.x, node.y, pos.x, pos.y) <= this.nodeDisplaySize * 1.25) {
          this.purgeEnzyme(i, pos.x, pos.y);
          return;
        }
      }
      this.interactWithNode(node);
    }
    pollGamepad(dt) {
      if (this.gamepadCooldown > 0) this.gamepadCooldown -= dt;
      const pads = navigator.getGamepads?.();
      if (!pads) return;
      const pad = pads[0];
      if (!pad || this.gamepadCooldown > 0) return;
      const ax = pad.axes[0] ?? 0;
      const ay = pad.axes[1] ?? 0;
      const dLeft = pad.buttons[14]?.pressed || ax < -0.5;
      const dRight = pad.buttons[15]?.pressed || ax > 0.5;
      const dUp = pad.buttons[12]?.pressed || ay < -0.5;
      const dDown = pad.buttons[13]?.pressed || ay > 0.5;
      if (this.screen === "playing") {
        if (dLeft) {
          this.moveReticle(-1, 0);
          this.gamepadCooldown = 0.2;
        } else if (dRight) {
          this.moveReticle(1, 0);
          this.gamepadCooldown = 0.2;
        } else if (dUp) {
          this.moveReticle(0, -1);
          this.gamepadCooldown = 0.2;
        } else if (dDown) {
          this.moveReticle(0, 1);
          this.gamepadCooldown = 0.2;
        } else if (pad.buttons[0]?.pressed) {
          this.activateSelectedNode();
          this.gamepadCooldown = 0.25;
        } else if (pad.buttons[2]?.pressed || pad.buttons[3]?.pressed) {
          this.triggerOverdriveAlarm();
          this.gamepadCooldown = 0.35;
        }
      } else if (this.screen === "title" && pad.buttons[0]?.pressed) {
        this.startMission();
        this.gamepadCooldown = 0.4;
      }
    }
    getEdgePoint(fromId, toId, progress) {
      const a = this.nodeMap.get(fromId);
      const b = this.nodeMap.get(toId);
      if (!a || !b) return { x: 0, y: 0, angle: 0 };
      return {
        x: import_phaser.default.Math.Linear(a.x, b.x, progress),
        y: import_phaser.default.Math.Linear(a.y, b.y, progress),
        angle: Math.atan2(b.y - a.y, b.x - a.x)
      };
    }
    renderFrame() {
      this.conveyorGfx.clear();
      this.overlayGfx.clear();
      this.fxGfx.clear();
      for (const e of this.edges) {
        const a = this.nodeMap.get(e.from);
        const b = this.nodeMap.get(e.to);
        if (!a || !b) continue;
        const isLysed = a.state === "lysed" || b.state === "lysed";
        const isHijacked = a.state === "hijacked" || b.state === "hijacked";
        const isLocked = a.state === "locked" || b.state === "locked";
        const trackColor = isLysed ? 3884119 : isHijacked ? 16723592 : isLocked ? 16758832 : 2545919;
        this.conveyorGfx.lineStyle(10, 726568, 0.88);
        this.conveyorGfx.beginPath();
        this.conveyorGfx.moveTo(a.x, a.y);
        this.conveyorGfx.lineTo(b.x, b.y);
        this.conveyorGfx.strokePath();
        this.conveyorGfx.lineStyle(2.5, trackColor, isLysed ? 0.25 : 0.65);
        this.conveyorGfx.beginPath();
        this.conveyorGfx.moveTo(a.x, a.y);
        this.conveyorGfx.lineTo(b.x, b.y);
        this.conveyorGfx.strokePath();
        if (!isLysed) {
          const speed = isLocked ? 0.12 : isHijacked ? 0.55 : 0.3;
          const beadCount = 3;
          for (let k = 0; k < beadCount; k++) {
            const t = (this.elapsedTime * speed + k / beadCount) % 1;
            const bx = import_phaser.default.Math.Linear(a.x, b.x, t);
            const by = import_phaser.default.Math.Linear(a.y, b.y, t);
            this.conveyorGfx.fillStyle(trackColor, 0.85);
            this.conveyorGfx.fillCircle(bx, by, 3.2);
          }
        }
      }
      const rOuter = this.nodeDisplaySize * 0.53;
      for (let i = 0; i < this.nodes.length; i++) {
        const node = this.nodes[i];
        const sprite = this.nodeSprites.get(node.id);
        const label = this.nodeLabels.get(node.id);
        if (sprite) {
          if (node.kind === "cell") {
            const frame = node.state === "healthy" ? 0 : node.state === "hijacked" ? 1 : node.state === "locked" ? 2 : 3;
            sprite.setFrame(frame);
            const pulse = node.state === "hijacked" ? 1 + Math.sin(this.elapsedTime * 7 + node.pulsePhase) * 0.055 : 1 + Math.sin(this.elapsedTime * 2.2 + node.pulsePhase) * 0.02;
            const baseSize = this.nodeDisplaySize * 1.92 * pulse;
            sprite.setDisplaySize(baseSize, baseSize);
          } else if (node.kind === "security") {
            sprite.setFrame(node.jammed ? 1 : 0);
            sprite.setRotation(node.jammed ? 0 : this.elapsedTime * 0.28);
          } else if (node.kind === "receptor") {
            sprite.setRotation(node.sealTimer > 0 ? 0 : -this.elapsedTime * 0.45);
            if (node.sealTimer > 0) {
              sprite.setTint(6615295);
            } else {
              sprite.clearTint();
            }
          }
        }
        if (node.kind === "cell") {
          if (node.state === "hijacked" && node.viralLoad > 0) {
            const frac = import_phaser.default.Math.Clamp(node.viralLoad / 100, 0, 1);
            this.overlayGfx.lineStyle(4.5, 16723592, 0.95);
            this.overlayGfx.beginPath();
            this.overlayGfx.arc(
              node.x,
              node.y,
              rOuter,
              -Math.PI / 2,
              -Math.PI / 2 + Math.PI * 2 * frac,
              false
            );
            this.overlayGfx.strokePath();
            if (node.viralLoad >= 65) {
              const warnAlpha = 0.35 + 0.55 * Math.abs(Math.sin(this.elapsedTime * 9));
              this.overlayGfx.lineStyle(2.5, 16734863, warnAlpha);
              this.overlayGfx.strokeCircle(node.x, node.y, rOuter + 6);
            }
            label?.setText(`${Math.round(node.viralLoad)}%`).setColor("#ff7bb4");
          } else if (node.state === "locked") {
            const frac = import_phaser.default.Math.Clamp(node.lockTimer / node.lockDuration, 0, 1);
            this.overlayGfx.lineStyle(4.5, 16758832, 0.95);
            this.overlayGfx.beginPath();
            this.overlayGfx.arc(
              node.x,
              node.y,
              rOuter,
              -Math.PI / 2,
              -Math.PI / 2 + Math.PI * 2 * frac,
              false
            );
            this.overlayGfx.strokePath();
            label?.setText(node.viralLoad > 0.5 ? `STARVING ${Math.round(node.viralLoad)}%` : "LOCKED").setColor("#ffd466");
          } else if (node.state === "lysed") {
            label?.setText("LYSED").setColor("#7b889e");
          } else {
            label?.setText("");
          }
        } else if (node.kind === "security") {
          if (node.jammed) {
            const a = 0.45 + 0.5 * Math.abs(Math.sin(this.elapsedTime * 8));
            this.overlayGfx.lineStyle(3.5, 8126266, a);
            this.overlayGfx.strokeCircle(node.x, node.y, rOuter + 3);
            label?.setText("JAMMED!").setColor("#a6ff6b");
          } else {
            this.overlayGfx.lineStyle(1.8, 16758832, 0.45);
            this.overlayGfx.strokeCircle(node.x, node.y, rOuter + 2);
            label?.setText("RELAY").setColor("#ffd466");
          }
        } else if (node.kind === "receptor") {
          if (node.sealTimer > 0) {
            const frac = import_phaser.default.Math.Clamp(node.sealTimer / node.sealDuration, 0, 1);
            this.overlayGfx.lineStyle(4, 3729663, 0.95);
            this.overlayGfx.beginPath();
            this.overlayGfx.arc(
              node.x,
              node.y,
              rOuter * 0.92,
              -Math.PI / 2,
              -Math.PI / 2 + Math.PI * 2 * frac,
              false
            );
            this.overlayGfx.strokePath();
            label?.setText("SEALED").setColor("#6cf2ff");
          } else {
            const a = 0.35 + 0.4 * Math.abs(Math.sin(this.elapsedTime * 4));
            this.overlayGfx.lineStyle(2, 16723592, a);
            this.overlayGfx.strokeCircle(node.x, node.y, rOuter * 0.92);
            label?.setText("RECEPTOR").setColor("#ff8ec0");
          }
        }
        if (this.screen === "playing" && i === this.selectedNodeIndex) {
          const pad = rOuter + 8 + Math.sin(this.reticlePulse) * 2.5;
          this.overlayGfx.lineStyle(2, 3729663, 0.55);
          this.overlayGfx.strokeCircle(node.x, node.y, pad);
        }
      }
      for (const pkt of this.rnaPackets) {
        const sprite = this.rnaSprites.get(pkt.id);
        if (!sprite) continue;
        const pos = this.getEdgePoint(pkt.fromId, pkt.toId, pkt.progress);
        const perp = Math.sin(this.elapsedTime * 14 + pkt.id) * 4.5;
        const nx = -Math.sin(pos.angle) * perp;
        const ny = Math.cos(pos.angle) * perp;
        sprite.setPosition(pos.x + nx, pos.y + ny).setRotation(pos.angle);
        this.fxGfx.fillStyle(16723592, 0.25);
        this.fxGfx.fillCircle(pos.x + nx, pos.y + ny, 14);
      }
      for (const enz of this.enzymes) {
        const sprite = this.enzymeSprites.get(enz.id);
        if (!sprite) continue;
        const pos = this.getEdgePoint(enz.fromId, enz.toId, enz.progress);
        const jitter = Math.sin(enz.wobblePhase) * 0.14;
        sprite.setPosition(pos.x, pos.y).setRotation(pos.angle + jitter);
        this.fxGfx.lineStyle(2, 8126266, 0.72);
        this.fxGfx.strokeCircle(pos.x, pos.y, this.nodeDisplaySize * 0.34);
      }
      for (const b of this.beams) {
        const alpha = import_phaser.default.Math.Clamp(b.life / b.maxLife, 0, 1);
        this.fxGfx.lineStyle(12 * alpha, b.color, alpha * 0.28);
        this.fxGfx.beginPath();
        this.fxGfx.moveTo(b.x1, b.y1);
        this.fxGfx.lineTo(b.x2, b.y2);
        this.fxGfx.strokePath();
        this.fxGfx.lineStyle(4 * alpha, 16777215, alpha * 0.95);
        this.fxGfx.beginPath();
        this.fxGfx.moveTo(b.x1, b.y1);
        this.fxGfx.lineTo(b.x2, b.y2);
        this.fxGfx.strokePath();
      }
      for (const ring of this.rings) {
        const alpha = import_phaser.default.Math.Clamp(ring.life / ring.maxLife, 0, 1);
        this.fxGfx.lineStyle(3.5 * alpha, ring.color, alpha * 0.9);
        this.fxGfx.strokeCircle(ring.x, ring.y, ring.radius);
      }
    }
    emitHud() {
      if (!this.bus || !this.sector) return;
      const cells = this.nodes.filter((n) => n.kind === "cell");
      let peakViral = 0;
      let hijackedCount = 0;
      let lockedCount = 0;
      let lysedCount = 0;
      for (const c of cells) {
        if (c.state === "hijacked") {
          hijackedCount++;
          if (c.viralLoad > peakViral) peakViral = c.viralLoad;
        } else if (c.state === "locked") {
          lockedCount++;
          if (c.viralLoad > peakViral) peakViral = c.viralLoad;
        } else if (c.state === "lysed") {
          lysedCount++;
        }
      }
      const snap = {
        screen: this.screen,
        sectorIndex: this.sectorIndex,
        totalSectors: SECTORS.length,
        sectorName: this.sector.name,
        score: this.score,
        bestScore: this.bestScore,
        ifnEnergy: this.ifnEnergy,
        maxIfnEnergy: MAX_IFN,
        peakViralLoad: peakViral,
        hijackedCount,
        lockedCount,
        lysedCount,
        maxLysisAllowed: this.sector.maxLysisAllowed,
        intactCells: cells.length - lysedCount,
        totalCells: cells.length,
        breachesRemaining: this.breachesRemaining,
        activeThreats: hijackedCount + this.rnaPackets.length + this.enzymes.length,
        alarmReady: this.ifnEnergy >= ALARM_COST && this.alarmActiveSec <= 0,
        alarmActiveSec: this.alarmActiveSec,
        muted: this.audio?.isMuted() ?? false
      };
      this.bus.emit("hud", snap);
    }
  };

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
  var GameAudio = class {
    mgr;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.mgr = createAudio({
        bgmVolume: 0.36,
        sfxVolume: 0.75,
        muteStorageKey: "interferon_lockdown_muted",
        defaultSfxMinGapMs: 55
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      try {
        await this.mgr.load({
          bgm: "assets/audio/bgm_factory.mp3",
          beam: "assets/audio/sfx_beam.wav",
          lockdown: "assets/audio/sfx_lockdown.wav",
          alarm: "assets/audio/sfx_alarm.wav",
          jam: "assets/audio/sfx_jam.wav",
          purge: "assets/audio/sfx_purge.wav",
          lysis: "assets/audio/sfx_lysis.wav",
          secured: "assets/audio/sfx_secured.wav",
          click: "assets/audio/sfx_click.wav"
        });
      } catch {
      }
    }
    unlockAndStartBgm() {
      this.mgr.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.mgr.playBgm("bgm", { loop: true, volume: 0.36, fadeMs: 450 });
      }
    }
    play(key, opts) {
      this.mgr.playSfx(key, opts);
    }
    toggleMute() {
      const next = this.mgr.toggleMute();
      return next;
    }
    isMuted() {
      return this.mgr.isMuted();
    }
    dispose() {
      this.mgr.dispose();
    }
  };

  // src/ui.ts
  var UIOverlay = class {
    constructor(bus, callbacks) {
      this.bus = bus;
      this.callbacks = callbacks;
      this.bindButtons();
      this.updateDeviceHint();
      this.bus.on("hud", (snap) => this.render(snap));
      this.bus.on("banner", (payload) => {
        this.showBanner(payload.text, payload.tone ?? "amber");
      });
      this.bus.on("amberFlash", (mode) => {
        this.triggerAmberFlash(mode);
      });
    }
    bus;
    callbacks;
    hudTop = document.getElementById("hud-top");
    hudBottom = document.getElementById("hud-bottom");
    hudSector = document.getElementById("hud-sector");
    hudBreaches = document.getElementById("hud-breaches");
    hudIfnVal = document.getElementById("hud-ifn-val");
    hudIfnBar = document.getElementById("hud-ifn-bar");
    hudViralVal = document.getElementById("hud-viral-val");
    hudViralBar = document.getElementById("hud-viral-bar");
    hudIntegrity = document.getElementById("hud-integrity");
    hudScore = document.getElementById("hud-score");
    hudHint = document.getElementById("hud-hint");
    btnMute = document.getElementById("btn-mute");
    btnPause = document.getElementById("btn-pause");
    btnAlarm = document.getElementById("btn-alarm");
    overlayTitle = document.getElementById("overlay-title");
    overlayPause = document.getElementById("overlay-pause");
    overlayClear = document.getElementById("overlay-clear");
    overlayEnd = document.getElementById("overlay-end");
    clearTitle = document.getElementById("clear-title");
    clearSubtitle = document.getElementById("clear-subtitle");
    clearScore = document.getElementById("clear-score");
    clearIntact = document.getElementById("clear-intact");
    clearBest = document.getElementById("clear-best");
    endCard = document.getElementById("end-card");
    endEyebrow = document.getElementById("end-eyebrow");
    endTitle = document.getElementById("end-title");
    endSubtitle = document.getElementById("end-subtitle");
    endScore = document.getElementById("end-score");
    endBest = document.getElementById("end-best");
    endSector = document.getElementById("end-sector");
    btnRetry = document.getElementById("btn-retry");
    amberFlashEl = document.getElementById("amber-flash");
    eventBannerEl = document.getElementById("event-banner");
    bannerTimer = null;
    flashTimer = null;
    bindButtons() {
      const startBtn = document.getElementById("btn-start");
      startBtn.addEventListener("click", () => this.callbacks.onStart());
      document.getElementById("btn-next-sector").addEventListener("click", () => {
        this.callbacks.onNextSector();
      });
      this.btnRetry.addEventListener("click", () => this.callbacks.onRetrySector());
      document.getElementById("btn-restart-all").addEventListener("click", () => {
        this.callbacks.onRestartCampaign();
      });
      document.getElementById("btn-resume").addEventListener("click", () => {
        this.callbacks.onTogglePause();
      });
      document.getElementById("btn-pause-retry").addEventListener("click", () => {
        this.callbacks.onRetrySector();
      });
      this.btnPause.addEventListener("click", () => this.callbacks.onTogglePause());
      this.btnMute.addEventListener("click", () => this.callbacks.onToggleMute());
      this.btnAlarm.addEventListener("click", () => this.callbacks.onTriggerAlarm());
    }
    updateDeviceHint() {
      const isCoarse = window.matchMedia?.("(pointer: coarse)").matches;
      const verb = isCoarse ? "TAP" : "CLICK";
      this.hudHint.innerHTML = `<strong>${verb} CELL</strong> Lockdown (20 IFN) &bull; <strong>${verb} RECEPTOR</strong> Seal Breach (15 IFN) &bull; <strong>${verb} ENZYME</strong> Purge Glitch`;
    }
    showBanner(text, tone = "amber") {
      if (this.bannerTimer !== null) {
        window.clearTimeout(this.bannerTimer);
      }
      this.eventBannerEl.textContent = text;
      this.eventBannerEl.className = "visible" + (tone === "amber" ? "" : ` ${tone}`);
      this.bannerTimer = window.setTimeout(() => {
        this.eventBannerEl.classList.remove("visible");
        this.bannerTimer = null;
      }, 2100);
    }
    triggerAmberFlash(mode) {
      if (this.flashTimer !== null) {
        window.clearTimeout(this.flashTimer);
        this.flashTimer = null;
      }
      this.amberFlashEl.classList.remove("throbbing", "secured-glow");
      void this.amberFlashEl.offsetWidth;
      if (mode === "throb") {
        this.amberFlashEl.classList.add("throbbing");
        this.flashTimer = window.setTimeout(() => {
          this.amberFlashEl.classList.remove("throbbing");
          this.flashTimer = null;
        }, 2e3);
      } else if (mode === "secured") {
        this.amberFlashEl.classList.add("secured-glow");
      }
    }
    render(snap) {
      const inGame = snap.screen === "playing" || snap.screen === "paused";
      this.hudTop.classList.toggle("hidden", !inGame);
      this.hudBottom.classList.toggle("hidden", !inGame);
      this.overlayTitle.classList.toggle("hidden", snap.screen !== "title");
      this.overlayPause.classList.toggle("hidden", snap.screen !== "paused");
      this.overlayClear.classList.toggle("hidden", snap.screen !== "sector_clear");
      this.overlayEnd.classList.toggle(
        "hidden",
        snap.screen !== "gameover" && snap.screen !== "victory"
      );
      const sectorNum = String(snap.sectorIndex + 1).padStart(2, "0");
      const totalNum = String(snap.totalSectors).padStart(2, "0");
      this.hudSector.textContent = `${sectorNum} / ${totalNum}`;
      this.hudBreaches.textContent = String(snap.breachesRemaining);
      const ifnInt = Math.floor(snap.ifnEnergy);
      this.hudIfnVal.textContent = String(ifnInt);
      this.hudIfnBar.style.width = `${Math.min(100, snap.ifnEnergy / snap.maxIfnEnergy * 100)}%`;
      const viralPct = Math.round(snap.peakViralLoad);
      this.hudViralVal.textContent = `${viralPct}%`;
      this.hudViralBar.style.width = `${Math.min(100, viralPct)}%`;
      const remainingIntegrity = Math.max(0, snap.maxLysisAllowed - snap.lysedCount);
      this.hudIntegrity.textContent = `${remainingIntegrity} / ${snap.maxLysisAllowed}`;
      this.hudIntegrity.className = "hud-value " + (remainingIntegrity <= 1 ? "magenta" : "cyan");
      this.hudScore.textContent = String(snap.score);
      this.btnMute.textContent = snap.muted ? "MUTE" : "SFX";
      this.btnPause.textContent = snap.screen === "paused" ? "\u25B6" : "II";
      if (snap.alarmActiveSec > 0) {
        this.btnAlarm.disabled = true;
        this.btnAlarm.textContent = `ALARM ${snap.alarmActiveSec.toFixed(1)}s`;
      } else {
        this.btnAlarm.disabled = !snap.alarmReady;
        this.btnAlarm.textContent = "IFN ALARM (55)";
      }
      if (snap.screen === "sector_clear") {
        this.clearTitle.textContent = `Sector ${sectorNum} Secured`;
        this.clearSubtitle.textContent = `${snap.sectorName}: Viral assembly line starved. Ribosome printers locked down in time.`;
        this.clearScore.textContent = String(snap.score);
        this.clearIntact.textContent = `${snap.intactCells} / ${snap.totalCells}`;
        this.clearBest.textContent = String(snap.bestScore);
      } else if (snap.screen === "gameover") {
        this.endCard.className = "modal-card magenta-theme";
        this.endEyebrow.className = "eyebrow magenta";
        this.endEyebrow.textContent = "Critical Lysis Breach";
        this.endTitle.textContent = "Tissue Lysis Failure";
        this.endSubtitle.textContent = `${snap.sectorName} ruptured under runaway viral replication. Containment lost.`;
        this.endScore.textContent = String(snap.score);
        this.endBest.textContent = String(snap.bestScore);
        this.endSector.textContent = `${sectorNum} / ${totalNum}`;
        this.btnRetry.style.display = "inline-flex";
        this.btnRetry.textContent = "Retry Sector";
      } else if (snap.screen === "victory") {
        this.endCard.className = "modal-card amber-theme";
        this.endEyebrow.className = "eyebrow amber";
        this.endEyebrow.textContent = "Warning Flash \u2022 All Sectors Secured";
        this.endTitle.textContent = "Tissue Firewall Complete";
        this.endSubtitle.textContent = "All 5 cellular factory sectors locked down and purged of viral RNA. Outstanding defense, Security Chief.";
        this.endScore.textContent = String(snap.score);
        this.endBest.textContent = String(snap.bestScore);
        this.endSector.textContent = `${totalNum} / ${totalNum}`;
        this.btnRetry.style.display = "none";
      }
    }
  };

  // src/main.ts
  var SAVE_KEY = "interferon_lockdown_v1";
  async function bootstrap() {
    if (document.fonts?.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    const bus = new eventemitter3_default();
    const audio = new GameAudio();
    void audio.preload();
    const saved = await loadState(SAVE_KEY, { bestScore: 0 });
    const factoryScene = new FactoryScene();
    factoryScene.configure(bus, audio, saved.bestScore ?? 0, (newBest) => {
      void saveState(SAVE_KEY, { bestScore: newBest });
    });
    new UIOverlay(bus, {
      onStart: () => factoryScene.startMission(),
      onNextSector: () => factoryScene.nextSector(),
      onRetrySector: () => factoryScene.retrySector(),
      onRestartCampaign: () => factoryScene.startMission(),
      onTogglePause: () => factoryScene.togglePause(),
      onToggleMute: () => factoryScene.toggleMute(),
      onTriggerAlarm: () => factoryScene.triggerOverdriveAlarm()
    });
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-root",
      backgroundColor: "#060912",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        width: window.innerWidth,
        height: window.innerHeight
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR",
        powerPreference: "high-performance"
      },
      scene: [factoryScene]
    });
    game.canvas?.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
    });
    window.game = {
      get state() {
        return factoryScene.getPublicState();
      },
      sim(seconds) {
        factoryScene.sim(seconds);
      },
      pause() {
        factoryScene.setPaused(true);
      },
      resume() {
        factoryScene.setPaused(false);
      },
      startMission() {
        factoryScene.startMission();
      },
      triggerAlarm() {
        factoryScene.triggerOverdriveAlarm();
      },
      selectSector(index) {
        factoryScene.selectSector(index);
      }
    };
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLXJMWmh1ZS9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL2V2ZW50ZW1pdHRlcjMvaW5kZXgubWpzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vc3JjL3NjZW5lcy9GYWN0b3J5U2NlbmUudHMiLCAiLi4vc3JjL2xldmVscy50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvdWkudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIm1vZHVsZS5leHBvcnRzID0gZ2xvYmFsVGhpcy5QaGFzZXI7XG4iLCAiJ3VzZSBzdHJpY3QnO1xuXG52YXIgaGFzID0gT2JqZWN0LnByb3RvdHlwZS5oYXNPd25Qcm9wZXJ0eVxuICAsIHByZWZpeCA9ICd+JztcblxuLyoqXG4gKiBDb25zdHJ1Y3RvciB0byBjcmVhdGUgYSBzdG9yYWdlIGZvciBvdXIgYEVFYCBvYmplY3RzLlxuICogQW4gYEV2ZW50c2AgaW5zdGFuY2UgaXMgYSBwbGFpbiBvYmplY3Qgd2hvc2UgcHJvcGVydGllcyBhcmUgZXZlbnQgbmFtZXMuXG4gKlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBFdmVudHMoKSB7fVxuXG4vL1xuLy8gV2UgdHJ5IHRvIG5vdCBpbmhlcml0IGZyb20gYE9iamVjdC5wcm90b3R5cGVgLiBJbiBzb21lIGVuZ2luZXMgY3JlYXRpbmcgYW5cbi8vIGluc3RhbmNlIGluIHRoaXMgd2F5IGlzIGZhc3RlciB0aGFuIGNhbGxpbmcgYE9iamVjdC5jcmVhdGUobnVsbClgIGRpcmVjdGx5LlxuLy8gSWYgYE9iamVjdC5jcmVhdGUobnVsbClgIGlzIG5vdCBzdXBwb3J0ZWQgd2UgcHJlZml4IHRoZSBldmVudCBuYW1lcyB3aXRoIGFcbi8vIGNoYXJhY3RlciB0byBtYWtlIHN1cmUgdGhhdCB0aGUgYnVpbHQtaW4gb2JqZWN0IHByb3BlcnRpZXMgYXJlIG5vdFxuLy8gb3ZlcnJpZGRlbiBvciB1c2VkIGFzIGFuIGF0dGFjayB2ZWN0b3IuXG4vL1xuaWYgKE9iamVjdC5jcmVhdGUpIHtcbiAgRXZlbnRzLnByb3RvdHlwZSA9IE9iamVjdC5jcmVhdGUobnVsbCk7XG5cbiAgLy9cbiAgLy8gVGhpcyBoYWNrIGlzIG5lZWRlZCBiZWNhdXNlIHRoZSBgX19wcm90b19fYCBwcm9wZXJ0eSBpcyBzdGlsbCBpbmhlcml0ZWQgaW5cbiAgLy8gc29tZSBvbGQgYnJvd3NlcnMgbGlrZSBBbmRyb2lkIDQsIGlQaG9uZSA1LjEsIE9wZXJhIDExIGFuZCBTYWZhcmkgNS5cbiAgLy9cbiAgaWYgKCFuZXcgRXZlbnRzKCkuX19wcm90b19fKSBwcmVmaXggPSBmYWxzZTtcbn1cblxuLyoqXG4gKiBSZXByZXNlbnRhdGlvbiBvZiBhIHNpbmdsZSBldmVudCBsaXN0ZW5lci5cbiAqXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHBhcmFtIHtCb29sZWFufSBbb25jZT1mYWxzZV0gU3BlY2lmeSBpZiB0aGUgbGlzdGVuZXIgaXMgYSBvbmUtdGltZSBsaXN0ZW5lci5cbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRUUoZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgdGhpcy5mbiA9IGZuO1xuICB0aGlzLmNvbnRleHQgPSBjb250ZXh0O1xuICB0aGlzLm9uY2UgPSBvbmNlIHx8IGZhbHNlO1xufVxuXG4vKipcbiAqIEFkZCBhIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfVxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gYWRkTGlzdGVuZXIoZW1pdHRlciwgZXZlbnQsIGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIGlmICh0eXBlb2YgZm4gIT09ICdmdW5jdGlvbicpIHtcbiAgICB0aHJvdyBuZXcgVHlwZUVycm9yKCdUaGUgbGlzdGVuZXIgbXVzdCBiZSBhIGZ1bmN0aW9uJyk7XG4gIH1cblxuICB2YXIgbGlzdGVuZXIgPSBuZXcgRUUoZm4sIGNvbnRleHQgfHwgZW1pdHRlciwgb25jZSlcbiAgICAsIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XSkgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBsaXN0ZW5lciwgZW1pdHRlci5fZXZlbnRzQ291bnQrKztcbiAgZWxzZSBpZiAoIWVtaXR0ZXIuX2V2ZW50c1tldnRdLmZuKSBlbWl0dGVyLl9ldmVudHNbZXZ0XS5wdXNoKGxpc3RlbmVyKTtcbiAgZWxzZSBlbWl0dGVyLl9ldmVudHNbZXZ0XSA9IFtlbWl0dGVyLl9ldmVudHNbZXZ0XSwgbGlzdGVuZXJdO1xuXG4gIHJldHVybiBlbWl0dGVyO1xufVxuXG4vKipcbiAqIENsZWFyIGV2ZW50IGJ5IG5hbWUuXG4gKlxuICogQHBhcmFtIHtFdmVudEVtaXR0ZXJ9IGVtaXR0ZXIgUmVmZXJlbmNlIHRvIHRoZSBgRXZlbnRFbWl0dGVyYCBpbnN0YW5jZS5cbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldnQgVGhlIEV2ZW50IG5hbWUuXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBjbGVhckV2ZW50KGVtaXR0ZXIsIGV2dCkge1xuICBpZiAoLS1lbWl0dGVyLl9ldmVudHNDb3VudCA9PT0gMCkgZW1pdHRlci5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICBlbHNlIGRlbGV0ZSBlbWl0dGVyLl9ldmVudHNbZXZ0XTtcbn1cblxuLyoqXG4gKiBNaW5pbWFsIGBFdmVudEVtaXR0ZXJgIGludGVyZmFjZSB0aGF0IGlzIG1vbGRlZCBhZ2FpbnN0IHRoZSBOb2RlLmpzXG4gKiBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UuXG4gKlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHVibGljXG4gKi9cbmZ1bmN0aW9uIEV2ZW50RW1pdHRlcigpIHtcbiAgdGhpcy5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICB0aGlzLl9ldmVudHNDb3VudCA9IDA7XG59XG5cbi8qKlxuICogUmV0dXJuIGFuIGFycmF5IGxpc3RpbmcgdGhlIGV2ZW50cyBmb3Igd2hpY2ggdGhlIGVtaXR0ZXIgaGFzIHJlZ2lzdGVyZWRcbiAqIGxpc3RlbmVycy5cbiAqXG4gKiBAcmV0dXJucyB7QXJyYXl9XG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuZXZlbnROYW1lcyA9IGZ1bmN0aW9uIGV2ZW50TmFtZXMoKSB7XG4gIHZhciBuYW1lcyA9IFtdXG4gICAgLCBldmVudHNcbiAgICAsIG5hbWU7XG5cbiAgaWYgKHRoaXMuX2V2ZW50c0NvdW50ID09PSAwKSByZXR1cm4gbmFtZXM7XG5cbiAgZm9yIChuYW1lIGluIChldmVudHMgPSB0aGlzLl9ldmVudHMpKSB7XG4gICAgaWYgKGhhcy5jYWxsKGV2ZW50cywgbmFtZSkpIG5hbWVzLnB1c2gocHJlZml4ID8gbmFtZS5zbGljZSgxKSA6IG5hbWUpO1xuICB9XG5cbiAgaWYgKE9iamVjdC5nZXRPd25Qcm9wZXJ0eVN5bWJvbHMpIHtcbiAgICByZXR1cm4gbmFtZXMuY29uY2F0KE9iamVjdC5nZXRPd25Qcm9wZXJ0eVN5bWJvbHMoZXZlbnRzKSk7XG4gIH1cblxuICByZXR1cm4gbmFtZXM7XG59O1xuXG4vKipcbiAqIFJldHVybiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0FycmF5fSBUaGUgcmVnaXN0ZXJlZCBsaXN0ZW5lcnMuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUubGlzdGVuZXJzID0gZnVuY3Rpb24gbGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBoYW5kbGVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmICghaGFuZGxlcnMpIHJldHVybiBbXTtcbiAgaWYgKGhhbmRsZXJzLmZuKSByZXR1cm4gW2hhbmRsZXJzLmZuXTtcblxuICBmb3IgKHZhciBpID0gMCwgbCA9IGhhbmRsZXJzLmxlbmd0aCwgZWUgPSBuZXcgQXJyYXkobCk7IGkgPCBsOyBpKyspIHtcbiAgICBlZVtpXSA9IGhhbmRsZXJzW2ldLmZuO1xuICB9XG5cbiAgcmV0dXJuIGVlO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIG51bWJlciBvZiBsaXN0ZW5lcnMgbGlzdGVuaW5nIHRvIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge051bWJlcn0gVGhlIG51bWJlciBvZiBsaXN0ZW5lcnMuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUubGlzdGVuZXJDb3VudCA9IGZ1bmN0aW9uIGxpc3RlbmVyQ291bnQoZXZlbnQpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnRcbiAgICAsIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmICghbGlzdGVuZXJzKSByZXR1cm4gMDtcbiAgaWYgKGxpc3RlbmVycy5mbikgcmV0dXJuIDE7XG4gIHJldHVybiBsaXN0ZW5lcnMubGVuZ3RoO1xufTtcblxuLyoqXG4gKiBDYWxscyBlYWNoIG9mIHRoZSBsaXN0ZW5lcnMgcmVnaXN0ZXJlZCBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7Qm9vbGVhbn0gYHRydWVgIGlmIHRoZSBldmVudCBoYWQgbGlzdGVuZXJzLCBlbHNlIGBmYWxzZWAuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuZW1pdCA9IGZ1bmN0aW9uIGVtaXQoZXZlbnQsIGExLCBhMiwgYTMsIGE0LCBhNSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gZmFsc2U7XG5cbiAgdmFyIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdXG4gICAgLCBsZW4gPSBhcmd1bWVudHMubGVuZ3RoXG4gICAgLCBhcmdzXG4gICAgLCBpO1xuXG4gIGlmIChsaXN0ZW5lcnMuZm4pIHtcbiAgICBpZiAobGlzdGVuZXJzLm9uY2UpIHRoaXMucmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGxpc3RlbmVycy5mbiwgdW5kZWZpbmVkLCB0cnVlKTtcblxuICAgIHN3aXRjaCAobGVuKSB7XG4gICAgICBjYXNlIDE6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCksIHRydWU7XG4gICAgICBjYXNlIDI6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEpLCB0cnVlO1xuICAgICAgY2FzZSAzOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiksIHRydWU7XG4gICAgICBjYXNlIDQ6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMyksIHRydWU7XG4gICAgICBjYXNlIDU6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMywgYTQpLCB0cnVlO1xuICAgICAgY2FzZSA2OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0LCBhNSksIHRydWU7XG4gICAgfVxuXG4gICAgZm9yIChpID0gMSwgYXJncyA9IG5ldyBBcnJheShsZW4gLTEpOyBpIDwgbGVuOyBpKyspIHtcbiAgICAgIGFyZ3NbaSAtIDFdID0gYXJndW1lbnRzW2ldO1xuICAgIH1cblxuICAgIGxpc3RlbmVycy5mbi5hcHBseShsaXN0ZW5lcnMuY29udGV4dCwgYXJncyk7XG4gIH0gZWxzZSB7XG4gICAgdmFyIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGhcbiAgICAgICwgajtcblxuICAgIGZvciAoaSA9IDA7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKGxpc3RlbmVyc1tpXS5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnNbaV0uZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICAgIHN3aXRjaCAobGVuKSB7XG4gICAgICAgIGNhc2UgMTogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQpOyBicmVhaztcbiAgICAgICAgY2FzZSAyOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEpOyBicmVhaztcbiAgICAgICAgY2FzZSAzOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEsIGEyKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgNDogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMiwgYTMpOyBicmVhaztcbiAgICAgICAgZGVmYXVsdDpcbiAgICAgICAgICBpZiAoIWFyZ3MpIGZvciAoaiA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaiA8IGxlbjsgaisrKSB7XG4gICAgICAgICAgICBhcmdzW2ogLSAxXSA9IGFyZ3VtZW50c1tqXTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICBsaXN0ZW5lcnNbaV0uZm4uYXBwbHkobGlzdGVuZXJzW2ldLmNvbnRleHQsIGFyZ3MpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHJldHVybiB0cnVlO1xufTtcblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbiA9IGZ1bmN0aW9uIG9uKGV2ZW50LCBmbiwgY29udGV4dCkge1xuICByZXR1cm4gYWRkTGlzdGVuZXIodGhpcywgZXZlbnQsIGZuLCBjb250ZXh0LCBmYWxzZSk7XG59O1xuXG4vKipcbiAqIEFkZCBhIG9uZS10aW1lIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gW2NvbnRleHQ9dGhpc10gVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uY2UgPSBmdW5jdGlvbiBvbmNlKGV2ZW50LCBmbiwgY29udGV4dCkge1xuICByZXR1cm4gYWRkTGlzdGVuZXIodGhpcywgZXZlbnQsIGZuLCBjb250ZXh0LCB0cnVlKTtcbn07XG5cbi8qKlxuICogUmVtb3ZlIHRoZSBsaXN0ZW5lcnMgb2YgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBPbmx5IHJlbW92ZSB0aGUgbGlzdGVuZXJzIHRoYXQgbWF0Y2ggdGhpcyBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBPbmx5IHJlbW92ZSB0aGUgbGlzdGVuZXJzIHRoYXQgaGF2ZSB0aGlzIGNvbnRleHQuXG4gKiBAcGFyYW0ge0Jvb2xlYW59IG9uY2UgT25seSByZW1vdmUgb25lLXRpbWUgbGlzdGVuZXJzLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUxpc3RlbmVyID0gZnVuY3Rpb24gcmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghdGhpcy5fZXZlbnRzW2V2dF0pIHJldHVybiB0aGlzO1xuICBpZiAoIWZuKSB7XG4gICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIHJldHVybiB0aGlzO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmIChsaXN0ZW5lcnMuZm4pIHtcbiAgICBpZiAoXG4gICAgICBsaXN0ZW5lcnMuZm4gPT09IGZuICYmXG4gICAgICAoIW9uY2UgfHwgbGlzdGVuZXJzLm9uY2UpICYmXG4gICAgICAoIWNvbnRleHQgfHwgbGlzdGVuZXJzLmNvbnRleHQgPT09IGNvbnRleHQpXG4gICAgKSB7XG4gICAgICBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gICAgfVxuICB9IGVsc2Uge1xuICAgIGZvciAodmFyIGkgPSAwLCBldmVudHMgPSBbXSwgbGVuZ3RoID0gbGlzdGVuZXJzLmxlbmd0aDsgaSA8IGxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAoXG4gICAgICAgIGxpc3RlbmVyc1tpXS5mbiAhPT0gZm4gfHxcbiAgICAgICAgKG9uY2UgJiYgIWxpc3RlbmVyc1tpXS5vbmNlKSB8fFxuICAgICAgICAoY29udGV4dCAmJiBsaXN0ZW5lcnNbaV0uY29udGV4dCAhPT0gY29udGV4dClcbiAgICAgICkge1xuICAgICAgICBldmVudHMucHVzaChsaXN0ZW5lcnNbaV0pO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vXG4gICAgLy8gUmVzZXQgdGhlIGFycmF5LCBvciByZW1vdmUgaXQgY29tcGxldGVseSBpZiB3ZSBoYXZlIG5vIG1vcmUgbGlzdGVuZXJzLlxuICAgIC8vXG4gICAgaWYgKGV2ZW50cy5sZW5ndGgpIHRoaXMuX2V2ZW50c1tldnRdID0gZXZlbnRzLmxlbmd0aCA9PT0gMSA/IGV2ZW50c1swXSA6IGV2ZW50cztcbiAgICBlbHNlIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfVxuXG4gIHJldHVybiB0aGlzO1xufTtcblxuLyoqXG4gKiBSZW1vdmUgYWxsIGxpc3RlbmVycywgb3IgdGhvc2Ugb2YgdGhlIHNwZWNpZmllZCBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gW2V2ZW50XSBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVBbGxMaXN0ZW5lcnMgPSBmdW5jdGlvbiByZW1vdmVBbGxMaXN0ZW5lcnMoZXZlbnQpIHtcbiAgdmFyIGV2dDtcblxuICBpZiAoZXZlbnQpIHtcbiAgICBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuICAgIGlmICh0aGlzLl9ldmVudHNbZXZ0XSkgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICB9IGVsc2Uge1xuICAgIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgICB0aGlzLl9ldmVudHNDb3VudCA9IDA7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8vXG4vLyBBbGlhcyBtZXRob2RzIG5hbWVzIGJlY2F1c2UgcGVvcGxlIHJvbGwgbGlrZSB0aGF0LlxuLy9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub2ZmID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lcjtcbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuYWRkTGlzdGVuZXIgPSBFdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uO1xuXG4vL1xuLy8gRXhwb3NlIHRoZSBwcmVmaXguXG4vL1xuRXZlbnRFbWl0dGVyLnByZWZpeGVkID0gcHJlZml4O1xuXG4vL1xuLy8gQWxsb3cgYEV2ZW50RW1pdHRlcmAgdG8gYmUgaW1wb3J0ZWQgYXMgbW9kdWxlIG5hbWVzcGFjZS5cbi8vXG5FdmVudEVtaXR0ZXIuRXZlbnRFbWl0dGVyID0gRXZlbnRFbWl0dGVyO1xuXG4vL1xuLy8gRXhwb3NlIHRoZSBtb2R1bGUuXG4vL1xuaWYgKCd1bmRlZmluZWQnICE9PSB0eXBlb2YgbW9kdWxlKSB7XG4gIG1vZHVsZS5leHBvcnRzID0gRXZlbnRFbWl0dGVyO1xufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnZXZlbnRlbWl0dGVyMyc7XG5pbXBvcnQgeyBsb2FkU3RhdGUsIHNhdmVTdGF0ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgRmFjdG9yeVNjZW5lIH0gZnJvbSAnLi9zY2VuZXMvRmFjdG9yeVNjZW5lJztcbmltcG9ydCB7IEdhbWVBdWRpbyB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgVUlPdmVybGF5IH0gZnJvbSAnLi91aSc7XG5pbXBvcnQgJy4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgU2F2ZWRQcm9ncmVzcyB7XG4gIGJlc3RTY29yZTogbnVtYmVyO1xufVxuXG5jb25zdCBTQVZFX0tFWSA9ICdpbnRlcmZlcm9uX2xvY2tkb3duX3YxJztcblxuYXN5bmMgZnVuY3Rpb24gYm9vdHN0cmFwKCk6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZG9jdW1lbnQuZm9udHM/LnJlYWR5KSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5O1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gUHJvY2VlZCBldmVuIGlmIGZvbnQgcmVhZGluZXNzIHJlamVjdHNcbiAgICB9XG4gIH1cblxuICBjb25zdCBidXMgPSBuZXcgRXZlbnRFbWl0dGVyKCk7XG4gIGNvbnN0IGF1ZGlvID0gbmV3IEdhbWVBdWRpbygpO1xuICB2b2lkIGF1ZGlvLnByZWxvYWQoKTtcblxuICBjb25zdCBzYXZlZCA9IGF3YWl0IGxvYWRTdGF0ZTxTYXZlZFByb2dyZXNzPihTQVZFX0tFWSwgeyBiZXN0U2NvcmU6IDAgfSk7XG4gIGNvbnN0IGZhY3RvcnlTY2VuZSA9IG5ldyBGYWN0b3J5U2NlbmUoKTtcbiAgZmFjdG9yeVNjZW5lLmNvbmZpZ3VyZShidXMsIGF1ZGlvLCBzYXZlZC5iZXN0U2NvcmUgPz8gMCwgKG5ld0Jlc3QpID0+IHtcbiAgICB2b2lkIHNhdmVTdGF0ZTxTYXZlZFByb2dyZXNzPihTQVZFX0tFWSwgeyBiZXN0U2NvcmU6IG5ld0Jlc3QgfSk7XG4gIH0pO1xuXG4gIG5ldyBVSU92ZXJsYXkoYnVzLCB7XG4gICAgb25TdGFydDogKCkgPT4gZmFjdG9yeVNjZW5lLnN0YXJ0TWlzc2lvbigpLFxuICAgIG9uTmV4dFNlY3RvcjogKCkgPT4gZmFjdG9yeVNjZW5lLm5leHRTZWN0b3IoKSxcbiAgICBvblJldHJ5U2VjdG9yOiAoKSA9PiBmYWN0b3J5U2NlbmUucmV0cnlTZWN0b3IoKSxcbiAgICBvblJlc3RhcnRDYW1wYWlnbjogKCkgPT4gZmFjdG9yeVNjZW5lLnN0YXJ0TWlzc2lvbigpLFxuICAgIG9uVG9nZ2xlUGF1c2U6ICgpID0+IGZhY3RvcnlTY2VuZS50b2dnbGVQYXVzZSgpLFxuICAgIG9uVG9nZ2xlTXV0ZTogKCkgPT4gZmFjdG9yeVNjZW5lLnRvZ2dsZU11dGUoKSxcbiAgICBvblRyaWdnZXJBbGFybTogKCkgPT4gZmFjdG9yeVNjZW5lLnRyaWdnZXJPdmVyZHJpdmVBbGFybSgpLFxuICB9KTtcblxuICBjb25zdCBnYW1lID0gbmV3IFBoYXNlci5HYW1lKHtcbiAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICBwYXJlbnQ6ICdnYW1lLXJvb3QnLFxuICAgIGJhY2tncm91bmRDb2xvcjogJyMwNjA5MTInLFxuICAgIHNjYWxlOiB7XG4gICAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoLFxuICAgICAgaGVpZ2h0OiB3aW5kb3cuaW5uZXJIZWlnaHQsXG4gICAgfSxcbiAgICByZW5kZXI6IHtcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICAgIHBvd2VyUHJlZmVyZW5jZTogJ2hpZ2gtcGVyZm9ybWFuY2UnLFxuICAgIH0sXG4gICAgc2NlbmU6IFtmYWN0b3J5U2NlbmVdLFxuICB9KTtcblxuICAvLyBIYW5kbGUgV2ViR0wgY29udGV4dCBsb3NzIGdyYWNlZnVsbHlcbiAgZ2FtZS5jYW52YXM/LmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZSkgPT4ge1xuICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgfSk7XG5cbiAgd2luZG93LmdhbWUgPSB7XG4gICAgZ2V0IHN0YXRlKCkge1xuICAgICAgcmV0dXJuIGZhY3RvcnlTY2VuZS5nZXRQdWJsaWNTdGF0ZSgpO1xuICAgIH0sXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgZmFjdG9yeVNjZW5lLnNpbShzZWNvbmRzKTtcbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgZmFjdG9yeVNjZW5lLnNldFBhdXNlZCh0cnVlKTtcbiAgICB9LFxuICAgIHJlc3VtZSgpIHtcbiAgICAgIGZhY3RvcnlTY2VuZS5zZXRQYXVzZWQoZmFsc2UpO1xuICAgIH0sXG4gICAgc3RhcnRNaXNzaW9uKCkge1xuICAgICAgZmFjdG9yeVNjZW5lLnN0YXJ0TWlzc2lvbigpO1xuICAgIH0sXG4gICAgdHJpZ2dlckFsYXJtKCkge1xuICAgICAgZmFjdG9yeVNjZW5lLnRyaWdnZXJPdmVyZHJpdmVBbGFybSgpO1xuICAgIH0sXG4gICAgc2VsZWN0U2VjdG9yKGluZGV4OiBudW1iZXIpIHtcbiAgICAgIGZhY3RvcnlTY2VuZS5zZWxlY3RTZWN0b3IoaW5kZXgpO1xuICAgIH0sXG4gIH07XG59XG5cbnZvaWQgYm9vdHN0cmFwKCk7XG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICcuL2luZGV4LmpzJ1xuXG5leHBvcnQgeyBFdmVudEVtaXR0ZXIgfVxuZXhwb3J0IGRlZmF1bHQgRXZlbnRFbWl0dGVyXG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICdldmVudGVtaXR0ZXIzJztcbmltcG9ydCB7XG4gIEJlYW1FZmZlY3QsXG4gIEVkZ2VDb25maWcsXG4gIEdhbWVTY3JlZW4sXG4gIEh1ZFNuYXBzaG90LFxuICBSb2d1ZUVuenltZSxcbiAgUm5hUGFja2V0LFxuICBSdW50aW1lTm9kZSxcbiAgU2VjdG9yQ29uZmlnLFxufSBmcm9tICcuLi90eXBlcyc7XG5pbXBvcnQgeyBTRUNUT1JTIH0gZnJvbSAnLi4vbGV2ZWxzJztcbmltcG9ydCB7IEdhbWVBdWRpbyB9IGZyb20gJy4uL2F1ZGlvJztcblxuY29uc3QgTE9DS0RPV05fQ09TVCA9IDIwO1xuY29uc3QgTE9DS0RPV05fRFVSQVRJT04gPSA5LjU7XG5jb25zdCBTRUFMX1JFQ0VQVE9SX0NPU1QgPSAxNTtcbmNvbnN0IFNFQUxfUkVDRVBUT1JfRFVSQVRJT04gPSA5LjU7XG5jb25zdCBBTEFSTV9DT1NUID0gNTU7XG5jb25zdCBBTEFSTV9EVVJBVElPTiA9IDUuNTtcbmNvbnN0IE1BWF9JRk4gPSAxMDA7XG5cbmludGVyZmFjZSBGbG9hdGluZ1RleHQge1xuICB0ZXh0OiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgdnk6IG51bWJlcjtcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBTaG9ja1Jpbmcge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgcmFkaXVzOiBudW1iZXI7XG4gIG1heFJhZGl1czogbnVtYmVyO1xuICBjb2xvcjogbnVtYmVyO1xuICBsaWZlOiBudW1iZXI7XG4gIG1heExpZmU6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNsYXNzIEZhY3RvcnlTY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIHByaXZhdGUgYnVzITogRXZlbnRFbWl0dGVyO1xuICBwcml2YXRlIGF1ZGlvITogR2FtZUF1ZGlvO1xuICBwcml2YXRlIG9uU2F2ZUJlc3QhOiAoc2NvcmU6IG51bWJlcikgPT4gdm9pZDtcblxuICAvLyBHYW1lIHN0YXRlXG4gIHByaXZhdGUgc2NyZWVuOiBHYW1lU2NyZWVuID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBzZWN0b3JJbmRleCA9IDA7XG4gIHByaXZhdGUgc2VjdG9yITogU2VjdG9yQ29uZmlnO1xuICBwcml2YXRlIHNjb3JlID0gMDtcbiAgcHJpdmF0ZSBiZXN0U2NvcmUgPSAwO1xuICBwcml2YXRlIGlmbkVuZXJneSA9IDc1O1xuICBwcml2YXRlIGJyZWFjaGVzUmVtYWluaW5nID0gNTtcbiAgcHJpdmF0ZSBicmVhY2hUaW1lciA9IDIuMDtcbiAgcHJpdmF0ZSBlbnp5bWVUaW1lciA9IDguMDtcbiAgcHJpdmF0ZSBhbGFybUFjdGl2ZVNlYyA9IDA7XG4gIHByaXZhdGUgZWxhcHNlZFRpbWUgPSAwO1xuICBwcml2YXRlIGh1ZEVtaXRBY2N1bSA9IDA7XG4gIHByaXZhdGUgbmV4dEVudGl0eUlkID0gMTtcblxuICAvLyBFbnRpdGllc1xuICBwcml2YXRlIG5vZGVzOiBSdW50aW1lTm9kZVtdID0gW107XG4gIHByaXZhdGUgbm9kZU1hcCA9IG5ldyBNYXA8c3RyaW5nLCBSdW50aW1lTm9kZT4oKTtcbiAgcHJpdmF0ZSBlZGdlczogRWRnZUNvbmZpZ1tdID0gW107XG4gIHByaXZhdGUgYWRqYWNlbmN5ID0gbmV3IE1hcDxzdHJpbmcsIHN0cmluZ1tdPigpO1xuICBwcml2YXRlIHJuYVBhY2tldHM6IFJuYVBhY2tldFtdID0gW107XG4gIHByaXZhdGUgZW56eW1lczogUm9ndWVFbnp5bWVbXSA9IFtdO1xuICBwcml2YXRlIGJlYW1zOiBCZWFtRWZmZWN0W10gPSBbXTtcbiAgcHJpdmF0ZSByaW5nczogU2hvY2tSaW5nW10gPSBbXTtcbiAgcHJpdmF0ZSBmbG9hdGVyczogRmxvYXRpbmdUZXh0W10gPSBbXTtcblxuICAvLyBWaXN1YWxzXG4gIHByaXZhdGUgYmdJbWFnZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBjb252ZXlvckdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBvdmVybGF5R2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGZ4R2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIG5vZGVTcHJpdGVzID0gbmV3IE1hcDxzdHJpbmcsIFBoYXNlci5HYW1lT2JqZWN0cy5TcHJpdGU+KCk7XG4gIHByaXZhdGUgbm9kZUxhYmVscyA9IG5ldyBNYXA8c3RyaW5nLCBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dD4oKTtcbiAgcHJpdmF0ZSBybmFTcHJpdGVzID0gbmV3IE1hcDxudW1iZXIsIFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZT4oKTtcbiAgcHJpdmF0ZSBlbnp5bWVTcHJpdGVzID0gbmV3IE1hcDxudW1iZXIsIFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZT4oKTtcblxuICAvLyBMYXlvdXQgJiBpbnB1dFxuICBwcml2YXRlIG5vZGVEaXNwbGF5U2l6ZSA9IDc0O1xuICBwcml2YXRlIHNlbGVjdGVkTm9kZUluZGV4ID0gMDtcbiAgcHJpdmF0ZSByZXRpY2xlUHVsc2UgPSAwO1xuICBwcml2YXRlIGdhbWVwYWRDb29sZG93biA9IDA7XG4gIHByaXZhdGUgcG9pbnRlcldvcmxkID0geyB4OiAwLCB5OiAwIH07XG4gIHByaXZhdGUgcmVzaXplQm91bmQgPSAoc2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4gdGhpcy5oYW5kbGVSZXNpemUoc2l6ZS53aWR0aCwgc2l6ZS5oZWlnaHQpO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKCdGYWN0b3J5U2NlbmUnKTtcbiAgfVxuXG4gIHB1YmxpYyBjb25maWd1cmUoXG4gICAgYnVzOiBFdmVudEVtaXR0ZXIsXG4gICAgYXVkaW86IEdhbWVBdWRpbyxcbiAgICBpbml0aWFsQmVzdDogbnVtYmVyLFxuICAgIG9uU2F2ZUJlc3Q6IChzY29yZTogbnVtYmVyKSA9PiB2b2lkLFxuICApOiB2b2lkIHtcbiAgICB0aGlzLmJ1cyA9IGJ1cztcbiAgICB0aGlzLmF1ZGlvID0gYXVkaW87XG4gICAgdGhpcy5iZXN0U2NvcmUgPSBpbml0aWFsQmVzdDtcbiAgICB0aGlzLm9uU2F2ZUJlc3QgPSBvblNhdmVCZXN0O1xuICB9XG5cbiAgcHVibGljIHByZWxvYWQoKTogdm9pZCB7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdjZWxsX2ZhY3RvcnlfYmcnLCAnYXNzZXRzL2JhY2tncm91bmRzL2NlbGxfZmFjdG9yeV9iZy5wbmcnKTtcbiAgICB0aGlzLmxvYWQuc3ByaXRlc2hlZXQoJ2NlbGxfc3RhdGVzJywgJ2Fzc2V0cy9zcHJpdGVzL2NlbGxfc3RhdGVzXzR4MS5wbmcnLCB7XG4gICAgICBmcmFtZVdpZHRoOiA1MTIsXG4gICAgICBmcmFtZUhlaWdodDogNTEyLFxuICAgIH0pO1xuICAgIHRoaXMubG9hZC5zcHJpdGVzaGVldCgnc2VjdXJpdHlfbm9kZV9zdGF0ZXMnLCAnYXNzZXRzL3Nwcml0ZXMvc2VjdXJpdHlfbm9kZV9zdGF0ZXNfMngxLnBuZycsIHtcbiAgICAgIGZyYW1lV2lkdGg6IDI1NixcbiAgICAgIGZyYW1lSGVpZ2h0OiAyNTYsXG4gICAgfSk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdyZWNlcHRvcl9nYXRlJywgJ2Fzc2V0cy9zcHJpdGVzL3JlY2VwdG9yX2dhdGUucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdybmFfc3RyYW5kJywgJ2Fzc2V0cy9zcHJpdGVzL3JuYV9zdHJhbmQucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdyb2d1ZV9lbnp5bWUnLCAnYXNzZXRzL3Nwcml0ZXMvcm9ndWVfZW56eW1lLnBuZycpO1xuICB9XG5cbiAgcHVibGljIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICAvLyBSZXNldCBwZXItcnVuIHN0YXRlIGFuZCB2aXN1YWwgbWFwcyBjbGVhbmx5IG9uIGNyZWF0ZS9yZXN0YXJ0XG4gICAgdGhpcy5zY29yZSA9IDA7XG4gICAgdGhpcy5lbGFwc2VkVGltZSA9IDA7XG4gICAgdGhpcy5odWRFbWl0QWNjdW0gPSAwO1xuICAgIHRoaXMubmV4dEVudGl0eUlkID0gMTtcbiAgICB0aGlzLm5vZGVTcHJpdGVzLmNsZWFyKCk7XG4gICAgdGhpcy5ub2RlTGFiZWxzLmNsZWFyKCk7XG4gICAgdGhpcy5ybmFTcHJpdGVzLmNsZWFyKCk7XG4gICAgdGhpcy5lbnp5bWVTcHJpdGVzLmNsZWFyKCk7XG4gICAgdGhpcy5mbG9hdGVycyA9IFtdO1xuICAgIHRoaXMuYmVhbXMgPSBbXTtcbiAgICB0aGlzLnJpbmdzID0gW107XG5cbiAgICAvLyBCYWNrZ3JvdW5kIGltYWdlXG4gICAgdGhpcy5iZ0ltYWdlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2NlbGxfZmFjdG9yeV9iZycpLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoMCk7XG4gICAgdGhpcy5iZ0ltYWdlLnNldFRpbnQoMHhjYWQ4ZWUpO1xuXG4gICAgLy8gTGF5ZXJlZCBncmFwaGljc1xuICAgIHRoaXMuY29udmV5b3JHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDIpO1xuICAgIHRoaXMub3ZlcmxheUdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMTIpO1xuICAgIHRoaXMuZnhHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDIwKTtcblxuICAgIC8vIExvYWQgU2VjdG9yIDAgYmVoaW5kIHRoZSB0aXRsZSBzY3JlZW4gc28gdGhlIGxpdmUgY2VsbHVsYXIgZmFjdG9yeSBpcyBpbW1lZGlhdGVseSB2aXNpYmxlXG4gICAgdGhpcy5sb2FkU2VjdG9yKDAsICd0aXRsZScpO1xuXG4gICAgLy8gUG9pbnRlciBpbnB1dFxuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJkb3duJywgKHBvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvPy51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5wb2ludGVyV29ybGQueCA9IHBvaW50ZXIueDtcbiAgICAgIHRoaXMucG9pbnRlcldvcmxkLnkgPSBwb2ludGVyLnk7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgICAgdGhpcy5oYW5kbGVXb3JsZFRhcChwb2ludGVyLngsIHBvaW50ZXIueSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmlucHV0Lm9uKCdwb2ludGVybW92ZScsIChwb2ludGVyOiBQaGFzZXIuSW5wdXQuUG9pbnRlcikgPT4ge1xuICAgICAgdGhpcy5wb2ludGVyV29ybGQueCA9IHBvaW50ZXIueDtcbiAgICAgIHRoaXMucG9pbnRlcldvcmxkLnkgPSBwb2ludGVyLnk7XG4gICAgfSk7XG5cbiAgICAvLyBLZXlib2FyZCBjb250cm9sc1xuICAgIHRoaXMuaW5wdXQua2V5Ym9hcmQ/Lm9uKCdrZXlkb3duJywgKGV2OiBLZXlib2FyZEV2ZW50KSA9PiB7XG4gICAgICBpZiAoZXYuY29kZSA9PT0gJ0tleU0nKSB7XG4gICAgICAgIHRoaXMudG9nZ2xlTXV0ZSgpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoZXYuY29kZSA9PT0gJ0tleVAnIHx8IGV2LmNvZGUgPT09ICdFc2NhcGUnKSB7XG4gICAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnIHx8IHRoaXMuc2NyZWVuID09PSAncGF1c2VkJykge1xuICAgICAgICAgIHRoaXMudG9nZ2xlUGF1c2UoKTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScgJiYgKGV2LmNvZGUgPT09ICdFbnRlcicgfHwgZXYuY29kZSA9PT0gJ1NwYWNlJykpIHtcbiAgICAgICAgdGhpcy5zdGFydE1pc3Npb24oKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcblxuICAgICAgaWYgKGV2LmNvZGUgPT09ICdLZXlFJyB8fCBldi5jb2RlID09PSAnS2V5UScpIHtcbiAgICAgICAgdGhpcy50cmlnZ2VyT3ZlcmRyaXZlQWxhcm0oKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGV2LmNvZGUgPT09ICdBcnJvd1JpZ2h0JyB8fCBldi5jb2RlID09PSAnS2V5RCcpIHRoaXMubW92ZVJldGljbGUoMSwgMCk7XG4gICAgICBlbHNlIGlmIChldi5jb2RlID09PSAnQXJyb3dMZWZ0JyB8fCBldi5jb2RlID09PSAnS2V5QScpIHRoaXMubW92ZVJldGljbGUoLTEsIDApO1xuICAgICAgZWxzZSBpZiAoZXYuY29kZSA9PT0gJ0Fycm93RG93bicgfHwgZXYuY29kZSA9PT0gJ0tleVMnKSB0aGlzLm1vdmVSZXRpY2xlKDAsIDEpO1xuICAgICAgZWxzZSBpZiAoZXYuY29kZSA9PT0gJ0Fycm93VXAnIHx8IGV2LmNvZGUgPT09ICdLZXlXJykgdGhpcy5tb3ZlUmV0aWNsZSgwLCAtMSk7XG4gICAgICBlbHNlIGlmIChldi5jb2RlID09PSAnU3BhY2UnIHx8IGV2LmNvZGUgPT09ICdFbnRlcicpIHtcbiAgICAgICAgdGhpcy5hY3RpdmF0ZVNlbGVjdGVkTm9kZSgpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5oYW5kbGVSZXNpemUodGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQpO1xuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIHRoaXMucmVzaXplQm91bmQpO1xuICAgIHRoaXMuZXZlbnRzLm9uY2UoUGhhc2VyLlNjZW5lcy5FdmVudHMuU0hVVERPV04sICgpID0+IHtcbiAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCB0aGlzLnJlc2l6ZUJvdW5kKTtcbiAgICB9KTtcblxuICAgIHRoaXMuZW1pdEh1ZCgpO1xuICB9XG5cbiAgcHVibGljIHN0YXJ0TWlzc2lvbigpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvPy51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuYXVkaW8/LnBsYXkoJ2NsaWNrJyk7XG4gICAgdGhpcy5zY29yZSA9IDA7XG4gICAgdGhpcy5sb2FkU2VjdG9yKDAsICdwbGF5aW5nJyk7XG4gICAgdGhpcy5idXM/LmVtaXQoJ2FtYmVyRmxhc2gnLCAnb2ZmJyk7XG4gICAgdGhpcy5idXM/LmVtaXQoJ2Jhbm5lcicsIHsgdGV4dDogYFNFQ1RPUiAwMTogJHt0aGlzLnNlY3Rvci5uYW1lLnRvVXBwZXJDYXNlKCl9YCwgdG9uZTogJ2FtYmVyJyB9KTtcbiAgICB0aGlzLmVtaXRIdWQoKTtcbiAgfVxuXG4gIHB1YmxpYyBuZXh0U2VjdG9yKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8/LnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5hdWRpbz8ucGxheSgnY2xpY2snKTtcbiAgICB0aGlzLmJ1cz8uZW1pdCgnYW1iZXJGbGFzaCcsICdvZmYnKTtcbiAgICBjb25zdCBuZXh0SWR4ID0gdGhpcy5zZWN0b3JJbmRleCArIDE7XG4gICAgaWYgKG5leHRJZHggPj0gU0VDVE9SUy5sZW5ndGgpIHtcbiAgICAgIHRoaXMuc3RhcnRNaXNzaW9uKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHRoaXMubG9hZFNlY3RvcihuZXh0SWR4LCAncGxheWluZycpO1xuICAgIHRoaXMuYnVzPy5lbWl0KCdiYW5uZXInLCB7XG4gICAgICB0ZXh0OiBgU0VDVE9SIDAke25leHRJZHggKyAxfTogJHt0aGlzLnNlY3Rvci5uYW1lLnRvVXBwZXJDYXNlKCl9YCxcbiAgICAgIHRvbmU6ICdhbWJlcicsXG4gICAgfSk7XG4gICAgdGhpcy5lbWl0SHVkKCk7XG4gIH1cblxuICBwdWJsaWMgcmV0cnlTZWN0b3IoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpbz8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLmF1ZGlvPy5wbGF5KCdjbGljaycpO1xuICAgIHRoaXMuYnVzPy5lbWl0KCdhbWJlckZsYXNoJywgJ29mZicpO1xuICAgIHRoaXMubG9hZFNlY3Rvcih0aGlzLnNlY3RvckluZGV4LCAncGxheWluZycpO1xuICAgIHRoaXMuYnVzPy5lbWl0KCdiYW5uZXInLCB7IHRleHQ6IGBSRVRSWUlORyAke3RoaXMuc2VjdG9yLm5hbWUudG9VcHBlckNhc2UoKX1gLCB0b25lOiAnYW1iZXInIH0pO1xuICAgIHRoaXMuZW1pdEh1ZCgpO1xuICB9XG5cbiAgcHVibGljIHNlbGVjdFNlY3RvcihpbmRleDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgY2xhbXBlZCA9IFBoYXNlci5NYXRoLkNsYW1wKGluZGV4LCAwLCBTRUNUT1JTLmxlbmd0aCAtIDEpO1xuICAgIHRoaXMuYnVzPy5lbWl0KCdhbWJlckZsYXNoJywgJ29mZicpO1xuICAgIHRoaXMubG9hZFNlY3RvcihjbGFtcGVkLCAncGxheWluZycpO1xuICAgIHRoaXMuZW1pdEh1ZCgpO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZVBhdXNlKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICB0aGlzLnNjcmVlbiA9ICdwYXVzZWQnO1xuICAgICAgdGhpcy5hdWRpbz8ucGxheSgnY2xpY2snKTtcbiAgICAgIHRoaXMuZW1pdEh1ZCgpO1xuICAgIH0gZWxzZSBpZiAodGhpcy5zY3JlZW4gPT09ICdwYXVzZWQnKSB7XG4gICAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICAgIHRoaXMuYXVkaW8/LnBsYXkoJ2NsaWNrJyk7XG4gICAgICB0aGlzLmVtaXRIdWQoKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc2V0UGF1c2VkKHBhdXNlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIGlmIChwYXVzZWQgJiYgdGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgdGhpcy5zY3JlZW4gPSAncGF1c2VkJztcbiAgICAgIHRoaXMuZW1pdEh1ZCgpO1xuICAgIH0gZWxzZSBpZiAoIXBhdXNlZCAmJiB0aGlzLnNjcmVlbiA9PT0gJ3BhdXNlZCcpIHtcbiAgICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgICAgdGhpcy5lbWl0SHVkKCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHRvZ2dsZU11dGUoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpbz8udG9nZ2xlTXV0ZSgpO1xuICAgIHRoaXMuZW1pdEh1ZCgpO1xuICB9XG5cbiAgcHVibGljIHRyaWdnZXJPdmVyZHJpdmVBbGFybSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIGlmICh0aGlzLmlmbkVuZXJneSA8IEFMQVJNX0NPU1QgfHwgdGhpcy5hbGFybUFjdGl2ZVNlYyA+IDApIHJldHVybjtcblxuICAgIHRoaXMuaWZuRW5lcmd5IC09IEFMQVJNX0NPU1Q7XG4gICAgdGhpcy5hbGFybUFjdGl2ZVNlYyA9IEFMQVJNX0RVUkFUSU9OO1xuICAgIHRoaXMuYXVkaW8/LnBsYXkoJ2xvY2tkb3duJywgeyB2b2x1bWU6IDAuOSB9KTtcbiAgICB0aGlzLmJ1cz8uZW1pdCgnYW1iZXJGbGFzaCcsICd0aHJvYicpO1xuICAgIHRoaXMuYnVzPy5lbWl0KCdiYW5uZXInLCB7IHRleHQ6ICdJTlRFUkZFUk9OIFdBUk5JTkcgQUxBUk0gXHUyMDIyIFNZTlRIRVNJUyBTTE9XRUQhJywgdG9uZTogJ2FtYmVyJyB9KTtcblxuICAgIC8vIFJlZHVjZSB2aXJhbCBsb2FkIGluIGFsbCBoaWphY2tlZCBjZWxscyBhbmQgZW1pdCBnb2xkZW4gc2hvY2t3YXZlcyBmcm9tIGFsbCBhY3RpdmUgc2VjdXJpdHkgbm9kZXNcbiAgICBmb3IgKGNvbnN0IG4gb2YgdGhpcy5ub2Rlcykge1xuICAgICAgaWYgKG4ua2luZCA9PT0gJ3NlY3VyaXR5JyAmJiAhbi5qYW1tZWQpIHtcbiAgICAgICAgdGhpcy5zcGF3blJpbmcobi54LCBuLnksIHRoaXMubm9kZURpc3BsYXlTaXplICogMi40LCAweGZmYjgzMCwgMC43NSk7XG4gICAgICB9XG4gICAgICBpZiAobi5raW5kID09PSAnY2VsbCcgJiYgbi5zdGF0ZSA9PT0gJ2hpamFja2VkJykge1xuICAgICAgICBuLnZpcmFsTG9hZCA9IE1hdGgubWF4KDAsIG4udmlyYWxMb2FkIC0gMjIpO1xuICAgICAgICBuLmFsYXJtR2xvdyA9IDEuMDtcbiAgICAgICAgaWYgKG4udmlyYWxMb2FkIDw9IDAuMSkge1xuICAgICAgICAgIHRoaXMuY3VyZUhpamFja2VkQ2VsbChuKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cbiAgICB0aGlzLmVtaXRIdWQoKTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRQdWJsaWNTdGF0ZSgpIHtcbiAgICBjb25zdCBseXNlZENvdW50ID0gdGhpcy5ub2Rlcy5maWx0ZXIoKG4pID0+IG4ua2luZCA9PT0gJ2NlbGwnICYmIG4uc3RhdGUgPT09ICdseXNlZCcpLmxlbmd0aDtcbiAgICBjb25zdCBoaWphY2tlZENvdW50ID0gdGhpcy5ub2Rlcy5maWx0ZXIoKG4pID0+IG4ua2luZCA9PT0gJ2NlbGwnICYmIG4uc3RhdGUgPT09ICdoaWphY2tlZCcpLmxlbmd0aDtcbiAgICBjb25zdCBsb2NrZWRDb3VudCA9IHRoaXMubm9kZXMuZmlsdGVyKChuKSA9PiBuLmtpbmQgPT09ICdjZWxsJyAmJiBuLnN0YXRlID09PSAnbG9ja2VkJykubGVuZ3RoO1xuICAgIGNvbnN0IHNlbGVjdGVkID0gdGhpcy5ub2Rlc1t0aGlzLnNlbGVjdGVkTm9kZUluZGV4XSA/PyB0aGlzLm5vZGVzWzBdO1xuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICBsaXZlczogTWF0aC5tYXgoMCwgKHRoaXMuc2VjdG9yPy5tYXhMeXNpc0FsbG93ZWQgPz8gMykgLSBseXNlZENvdW50KSxcbiAgICAgIHNlY3RvcjogdGhpcy5zZWN0b3JJbmRleCArIDEsXG4gICAgICBpZm5FbmVyZ3k6IE1hdGgucm91bmQodGhpcy5pZm5FbmVyZ3kpLFxuICAgICAgaGlqYWNrZWRDb3VudCxcbiAgICAgIGxvY2tlZENvdW50LFxuICAgICAgbHlzZWRDb3VudCxcbiAgICAgIGJyZWFjaGVzUmVtYWluaW5nOiB0aGlzLmJyZWFjaGVzUmVtYWluaW5nLFxuICAgICAgcGxheWVyOiB7XG4gICAgICAgIHg6IE1hdGgucm91bmQoc2VsZWN0ZWQ/LnggPz8gdGhpcy5zY2FsZS53aWR0aCAqIDAuNSksXG4gICAgICAgIHk6IE1hdGgucm91bmQoc2VsZWN0ZWQ/LnkgPz8gdGhpcy5zY2FsZS5oZWlnaHQgKiAwLjUpLFxuICAgICAgfSxcbiAgICB9O1xuICB9XG5cbiAgcHVibGljIHNpbShzZWNvbmRzOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBzdGVwID0gMSAvIDYwO1xuICAgIGxldCByZW1haW5pbmcgPSBNYXRoLm1heCgwLCBzZWNvbmRzKTtcbiAgICB3aGlsZSAocmVtYWluaW5nID4gMC4wMDAxKSB7XG4gICAgICBjb25zdCBkdCA9IE1hdGgubWluKHN0ZXAsIHJlbWFpbmluZyk7XG4gICAgICB0aGlzLnNpbVN0ZXAoZHQpO1xuICAgICAgcmVtYWluaW5nIC09IGR0O1xuICAgIH1cbiAgICB0aGlzLnJlbmRlckZyYW1lKCk7XG4gICAgdGhpcy5lbWl0SHVkKCk7XG4gIH1cblxuICBwcml2YXRlIGNsZWFyRHluYW1pY1Zpc3VhbHMoKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBzIG9mIHRoaXMubm9kZVNwcml0ZXMudmFsdWVzKCkpIHMuZGVzdHJveSgpO1xuICAgIHRoaXMubm9kZVNwcml0ZXMuY2xlYXIoKTtcbiAgICBmb3IgKGNvbnN0IHQgb2YgdGhpcy5ub2RlTGFiZWxzLnZhbHVlcygpKSB0LmRlc3Ryb3koKTtcbiAgICB0aGlzLm5vZGVMYWJlbHMuY2xlYXIoKTtcbiAgICBmb3IgKGNvbnN0IHMgb2YgdGhpcy5ybmFTcHJpdGVzLnZhbHVlcygpKSBzLmRlc3Ryb3koKTtcbiAgICB0aGlzLnJuYVNwcml0ZXMuY2xlYXIoKTtcbiAgICBmb3IgKGNvbnN0IHMgb2YgdGhpcy5lbnp5bWVTcHJpdGVzLnZhbHVlcygpKSBzLmRlc3Ryb3koKTtcbiAgICB0aGlzLmVuenltZVNwcml0ZXMuY2xlYXIoKTtcbiAgICBmb3IgKGNvbnN0IGYgb2YgdGhpcy5mbG9hdGVycykgZi50ZXh0LmRlc3Ryb3koKTtcbiAgICB0aGlzLmZsb2F0ZXJzID0gW107XG4gICAgdGhpcy5iZWFtcyA9IFtdO1xuICAgIHRoaXMucmluZ3MgPSBbXTtcbiAgfVxuXG4gIHByaXZhdGUgbG9hZFNlY3RvcihpbmRleDogbnVtYmVyLCBuZXh0U2NyZWVuOiBHYW1lU2NyZWVuKTogdm9pZCB7XG4gICAgdGhpcy5jbGVhckR5bmFtaWNWaXN1YWxzKCk7XG4gICAgdGhpcy5zZWN0b3JJbmRleCA9IGluZGV4O1xuICAgIHRoaXMuc2VjdG9yID0gU0VDVE9SU1tpbmRleF07XG4gICAgdGhpcy5zY3JlZW4gPSBuZXh0U2NyZWVuO1xuICAgIHRoaXMuaWZuRW5lcmd5ID0gdGhpcy5zZWN0b3Iuc3RhcnRJZm47XG4gICAgdGhpcy5icmVhY2hlc1JlbWFpbmluZyA9IHRoaXMuc2VjdG9yLnRvdGFsQnJlYWNoZXM7XG4gICAgdGhpcy5icmVhY2hUaW1lciA9IDIuNDtcbiAgICB0aGlzLmVuenltZVRpbWVyID0gdGhpcy5zZWN0b3IuZW56eW1lSW50ZXJ2YWxTZWMgKiAwLjg1O1xuICAgIHRoaXMuYWxhcm1BY3RpdmVTZWMgPSAwO1xuXG4gICAgdGhpcy5ub2RlcyA9IFtdO1xuICAgIHRoaXMubm9kZU1hcC5jbGVhcigpO1xuICAgIHRoaXMuZWRnZXMgPSB0aGlzLnNlY3Rvci5lZGdlcy5zbGljZSgpO1xuICAgIHRoaXMuYWRqYWNlbmN5LmNsZWFyKCk7XG4gICAgdGhpcy5ybmFQYWNrZXRzID0gW107XG4gICAgdGhpcy5lbnp5bWVzID0gW107XG5cbiAgICBmb3IgKGNvbnN0IGNmZyBvZiB0aGlzLnNlY3Rvci5ub2Rlcykge1xuICAgICAgY29uc3Qgbm9kZTogUnVudGltZU5vZGUgPSB7XG4gICAgICAgIGlkOiBjZmcuaWQsXG4gICAgICAgIGtpbmQ6IGNmZy5raW5kLFxuICAgICAgICBueDogY2ZnLm54LFxuICAgICAgICBueTogY2ZnLm55LFxuICAgICAgICB4OiAwLFxuICAgICAgICB5OiAwLFxuICAgICAgICBzdGF0ZTogY2ZnLnN0YXJ0SGlqYWNrZWQgPyAnaGlqYWNrZWQnIDogJ2hlYWx0aHknLFxuICAgICAgICB2aXJhbExvYWQ6IGNmZy5zdGFydEhpamFja2VkID8gKGNmZy5pbml0aWFsVmlyYWxMb2FkID8/IDIyKSA6IDAsXG4gICAgICAgIGxvY2tUaW1lcjogMCxcbiAgICAgICAgbG9ja0R1cmF0aW9uOiBMT0NLRE9XTl9EVVJBVElPTixcbiAgICAgICAgc3ByZWFkVGltZXI6IHRoaXMuc2VjdG9yLnZpcmFsU3ByZWFkQ29vbGRvd24gKiAwLjg1LFxuICAgICAgICBqYW1tZWQ6IGZhbHNlLFxuICAgICAgICBzZWFsVGltZXI6IDAsXG4gICAgICAgIHNlYWxEdXJhdGlvbjogU0VBTF9SRUNFUFRPUl9EVVJBVElPTixcbiAgICAgICAgcHVsc2VQaGFzZTogTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyLFxuICAgICAgICBhbGFybUdsb3c6IDAsXG4gICAgICB9O1xuICAgICAgdGhpcy5ub2Rlcy5wdXNoKG5vZGUpO1xuICAgICAgdGhpcy5ub2RlTWFwLnNldChub2RlLmlkLCBub2RlKTtcbiAgICAgIHRoaXMuYWRqYWNlbmN5LnNldChub2RlLmlkLCBbXSk7XG5cbiAgICAgIGxldCBzcHJpdGU6IFBoYXNlci5HYW1lT2JqZWN0cy5TcHJpdGU7XG4gICAgICBpZiAobm9kZS5raW5kID09PSAnY2VsbCcpIHtcbiAgICAgICAgc3ByaXRlID0gdGhpcy5hZGQuc3ByaXRlKDAsIDAsICdjZWxsX3N0YXRlcycsIG5vZGUuc3RhdGUgPT09ICdoaWphY2tlZCcgPyAxIDogMCk7XG4gICAgICB9IGVsc2UgaWYgKG5vZGUua2luZCA9PT0gJ3NlY3VyaXR5Jykge1xuICAgICAgICBzcHJpdGUgPSB0aGlzLmFkZC5zcHJpdGUoMCwgMCwgJ3NlY3VyaXR5X25vZGVfc3RhdGVzJywgMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBzcHJpdGUgPSB0aGlzLmFkZC5zcHJpdGUoMCwgMCwgJ3JlY2VwdG9yX2dhdGUnKTtcbiAgICAgIH1cbiAgICAgIHNwcml0ZS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDYpO1xuICAgICAgdGhpcy5ub2RlU3ByaXRlcy5zZXQobm9kZS5pZCwgc3ByaXRlKTtcblxuICAgICAgY29uc3QgbGFiZWwgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dCgwLCAwLCAnJywge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICAgICAgZm9udFNpemU6ICcxMnB4JyxcbiAgICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgICBjb2xvcjogJyNlZWY3ZmYnLFxuICAgICAgICAgIHN0cm9rZTogJyMwNDA4MTInLFxuICAgICAgICAgIHN0cm9rZVRoaWNrbmVzczogNCxcbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgICAgLnNldERlcHRoKDE0KTtcbiAgICAgIHRoaXMubm9kZUxhYmVscy5zZXQobm9kZS5pZCwgbGFiZWwpO1xuICAgIH1cblxuICAgIGZvciAoY29uc3QgZSBvZiB0aGlzLmVkZ2VzKSB7XG4gICAgICB0aGlzLmFkamFjZW5jeS5nZXQoZS5mcm9tKT8ucHVzaChlLnRvKTtcbiAgICAgIHRoaXMuYWRqYWNlbmN5LmdldChlLnRvKT8ucHVzaChlLmZyb20pO1xuICAgIH1cblxuICAgIC8vIERlZmF1bHQga2V5Ym9hcmQgcmV0aWNsZSB0byBmaXJzdCBoaWphY2tlZCBjZWxsIG9yIGZpcnN0IGNlbGxcbiAgICBjb25zdCBmaXJzdEhpamFja2VkSWR4ID0gdGhpcy5ub2Rlcy5maW5kSW5kZXgoKG4pID0+IG4uc3RhdGUgPT09ICdoaWphY2tlZCcpO1xuICAgIHRoaXMuc2VsZWN0ZWROb2RlSW5kZXggPSBmaXJzdEhpamFja2VkSWR4ID49IDAgPyBmaXJzdEhpamFja2VkSWR4IDogMDtcblxuICAgIHRoaXMubGF5b3V0R3JpZCh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCk7XG4gICAgdGhpcy5yZW5kZXJGcmFtZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVSZXNpemUodzogbnVtYmVyLCBoOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuYmdJbWFnZSB8fCB3IDw9IDAgfHwgaCA8PSAwKSByZXR1cm47XG5cbiAgICAvLyBDb3ZlciBiYWNrZ3JvdW5kIGNsZWFubHlcbiAgICBjb25zdCBiZ1NjYWxlID0gTWF0aC5tYXgodyAvIHRoaXMuYmdJbWFnZS53aWR0aCwgaCAvIHRoaXMuYmdJbWFnZS5oZWlnaHQpO1xuICAgIHRoaXMuYmdJbWFnZS5zZXRQb3NpdGlvbih3ICogMC41LCBoICogMC41KS5zZXRTY2FsZShiZ1NjYWxlKTtcblxuICAgIHRoaXMubGF5b3V0R3JpZCh3LCBoKTtcbiAgICB0aGlzLnJlbmRlckZyYW1lKCk7XG4gIH1cblxuICBwcml2YXRlIGxheW91dEdyaWQodzogbnVtYmVyLCBoOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCB0b3BTYWZlID0gaCA8IDQ1MCA/IDY0IDogODQ7XG4gICAgY29uc3QgYm90dG9tU2FmZSA9IGggPCA0NTAgPyA1NCA6IDc2O1xuICAgIGNvbnN0IHNpZGVTYWZlID0gTWF0aC5tYXgoNDYsIHcgKiAwLjA2NSk7XG5cbiAgICBjb25zdCBwbGF5VyA9IE1hdGgubWF4KDIyMCwgdyAtIHNpZGVTYWZlICogMik7XG4gICAgY29uc3QgcGxheUggPSBNYXRoLm1heCgxNjAsIGggLSB0b3BTYWZlIC0gYm90dG9tU2FmZSk7XG5cbiAgICAvLyBDb21wdXRlIGNsZWFuIG5vZGUgc2l6ZSBiYXNlZCBvbiB2aWV3cG9ydCBkaW1lbnNpb25zXG4gICAgdGhpcy5ub2RlRGlzcGxheVNpemUgPSBQaGFzZXIuTWF0aC5DbGFtcChNYXRoLm1pbihwbGF5VyAqIDAuMTA1LCBwbGF5SCAqIDAuMTcpLCA0OCwgODYpO1xuXG4gICAgZm9yIChjb25zdCBub2RlIG9mIHRoaXMubm9kZXMpIHtcbiAgICAgIG5vZGUueCA9IHNpZGVTYWZlICsgbm9kZS5ueCAqIHBsYXlXO1xuICAgICAgbm9kZS55ID0gdG9wU2FmZSArIG5vZGUubnkgKiBwbGF5SDtcblxuICAgICAgY29uc3Qgc3ByaXRlID0gdGhpcy5ub2RlU3ByaXRlcy5nZXQobm9kZS5pZCk7XG4gICAgICBpZiAoc3ByaXRlKSB7XG4gICAgICAgIHNwcml0ZS5zZXRQb3NpdGlvbihub2RlLngsIG5vZGUueSk7XG4gICAgICAgIGNvbnN0IHRhcmdldCA9XG4gICAgICAgICAgbm9kZS5raW5kID09PSAnc2VjdXJpdHknXG4gICAgICAgICAgICA/IHRoaXMubm9kZURpc3BsYXlTaXplICogMS4yOFxuICAgICAgICAgICAgOiBub2RlLmtpbmQgPT09ICdyZWNlcHRvcidcbiAgICAgICAgICAgICAgPyB0aGlzLm5vZGVEaXNwbGF5U2l6ZSAqIDAuOTRcbiAgICAgICAgICAgICAgOiB0aGlzLm5vZGVEaXNwbGF5U2l6ZSAqIDEuOTI7XG4gICAgICAgIHNwcml0ZS5zZXREaXNwbGF5U2l6ZSh0YXJnZXQsIHRhcmdldCk7XG4gICAgICB9XG5cbiAgICAgIGNvbnN0IGxhYmVsID0gdGhpcy5ub2RlTGFiZWxzLmdldChub2RlLmlkKTtcbiAgICAgIGlmIChsYWJlbCkge1xuICAgICAgICBsYWJlbC5zZXRQb3NpdGlvbihub2RlLngsIG5vZGUueSArIHRoaXMubm9kZURpc3BsYXlTaXplICogMC42NCk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbihkZWx0YSAvIDEwMDAsIDAuMDUpO1xuICAgIHRoaXMucG9sbEdhbWVwYWQoZHQpO1xuICAgIHRoaXMuc2ltU3RlcChkdCk7XG4gICAgdGhpcy5yZW5kZXJGcmFtZSgpO1xuXG4gICAgdGhpcy5odWRFbWl0QWNjdW0gKz0gZHQ7XG4gICAgaWYgKHRoaXMuaHVkRW1pdEFjY3VtID49IDAuMDgpIHtcbiAgICAgIHRoaXMuaHVkRW1pdEFjY3VtID0gMDtcbiAgICAgIHRoaXMuZW1pdEh1ZCgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc2ltU3RlcChkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5lbGFwc2VkVGltZSArPSBkdDtcbiAgICB0aGlzLnJldGljbGVQdWxzZSArPSBkdCAqIDQuMjtcblxuICAgIC8vIEFuaW1hdGUgdmlzdWFsIGVmZmVjdHMgZXZlbiB3aGVuIG5vdCBhY3RpdmVseSBwbGF5aW5nXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuYmVhbXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIHRoaXMuYmVhbXNbaV0ubGlmZSAtPSBkdDtcbiAgICAgIGlmICh0aGlzLmJlYW1zW2ldLmxpZmUgPD0gMCkgdGhpcy5iZWFtcy5zcGxpY2UoaSwgMSk7XG4gICAgfVxuICAgIGZvciAobGV0IGkgPSB0aGlzLnJpbmdzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICB0aGlzLnJpbmdzW2ldLmxpZmUgLT0gZHQ7XG4gICAgICBjb25zdCBwID0gMSAtIHRoaXMucmluZ3NbaV0ubGlmZSAvIHRoaXMucmluZ3NbaV0ubWF4TGlmZTtcbiAgICAgIHRoaXMucmluZ3NbaV0ucmFkaXVzID0gdGhpcy5yaW5nc1tpXS5tYXhSYWRpdXMgKiBQaGFzZXIuTWF0aC5FYXNpbmcuQ3ViaWMuT3V0KHApO1xuICAgICAgaWYgKHRoaXMucmluZ3NbaV0ubGlmZSA8PSAwKSB0aGlzLnJpbmdzLnNwbGljZShpLCAxKTtcbiAgICB9XG4gICAgZm9yIChsZXQgaSA9IHRoaXMuZmxvYXRlcnMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IGYgPSB0aGlzLmZsb2F0ZXJzW2ldO1xuICAgICAgZi5saWZlIC09IGR0O1xuICAgICAgZi50ZXh0LnkgKz0gZi52eSAqIGR0O1xuICAgICAgZi50ZXh0LnNldEFscGhhKE1hdGgubWF4KDAsIGYubGlmZSAvIGYubWF4TGlmZSkpO1xuICAgICAgaWYgKGYubGlmZSA8PSAwKSB7XG4gICAgICAgIGYudGV4dC5kZXN0cm95KCk7XG4gICAgICAgIHRoaXMuZmxvYXRlcnMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG5cbiAgICBpZiAodGhpcy5hbGFybUFjdGl2ZVNlYyA+IDApIHtcbiAgICAgIHRoaXMuYWxhcm1BY3RpdmVTZWMgPSBNYXRoLm1heCgwLCB0aGlzLmFsYXJtQWN0aXZlU2VjIC0gZHQpO1xuICAgIH1cblxuICAgIC8vIFJlZ2VuZXJhdGUgSUZOIEVuZXJneSBmcm9tIGhlYWx0aHkgY2VsbHMgKyBhY3RpdmUgc2VjdXJpdHkgcmVsYXlzXG4gICAgbGV0IHJlZ2VuUmF0ZSA9IDMuMjtcbiAgICBmb3IgKGNvbnN0IG4gb2YgdGhpcy5ub2Rlcykge1xuICAgICAgbi5wdWxzZVBoYXNlICs9IGR0ICogMi41O1xuICAgICAgaWYgKG4uYWxhcm1HbG93ID4gMCkgbi5hbGFybUdsb3cgPSBNYXRoLm1heCgwLCBuLmFsYXJtR2xvdyAtIGR0ICogMS40KTtcblxuICAgICAgaWYgKG4ua2luZCA9PT0gJ2NlbGwnICYmIG4uc3RhdGUgPT09ICdoZWFsdGh5JykgcmVnZW5SYXRlICs9IDAuNjU7XG4gICAgICBpZiAobi5raW5kID09PSAnc2VjdXJpdHknICYmICFuLmphbW1lZCkgcmVnZW5SYXRlICs9IDEuNjU7XG4gICAgfVxuICAgIHRoaXMuaWZuRW5lcmd5ID0gTWF0aC5taW4oTUFYX0lGTiwgdGhpcy5pZm5FbmVyZ3kgKyByZWdlblJhdGUgKiBkdCk7XG5cbiAgICAvLyBTcGF3biBSTkEgYnJlYWNoZXMgZnJvbSB1bnNlYWxlZCBvdXRlciByZWNlcHRvcnNcbiAgICBpZiAodGhpcy5icmVhY2hlc1JlbWFpbmluZyA+IDApIHtcbiAgICAgIHRoaXMuYnJlYWNoVGltZXIgLT0gZHQ7XG4gICAgICBpZiAodGhpcy5icmVhY2hUaW1lciA8PSAwKSB7XG4gICAgICAgIGNvbnN0IHVuc2VhbGVkID0gdGhpcy5ub2Rlcy5maWx0ZXIoKG4pID0+IG4ua2luZCA9PT0gJ3JlY2VwdG9yJyAmJiBuLnNlYWxUaW1lciA8PSAwKTtcbiAgICAgICAgaWYgKHVuc2VhbGVkLmxlbmd0aCA+IDApIHtcbiAgICAgICAgICBjb25zdCBnYXRlID0gdW5zZWFsZWRbTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogdW5zZWFsZWQubGVuZ3RoKV07XG4gICAgICAgICAgY29uc3QgdGFyZ2V0cyA9IHRoaXMuYWRqYWNlbmN5LmdldChnYXRlLmlkKSA/PyBbXTtcbiAgICAgICAgICBjb25zdCB2YWxpZFRhcmdldHMgPSB0YXJnZXRzLmZpbHRlcigodGlkKSA9PiB7XG4gICAgICAgICAgICBjb25zdCB0biA9IHRoaXMubm9kZU1hcC5nZXQodGlkKTtcbiAgICAgICAgICAgIHJldHVybiB0biAmJiB0bi5zdGF0ZSAhPT0gJ2x5c2VkJztcbiAgICAgICAgICB9KTtcbiAgICAgICAgICBpZiAodmFsaWRUYXJnZXRzLmxlbmd0aCA+IDApIHtcbiAgICAgICAgICAgIGNvbnN0IGRlc3RJZCA9IHZhbGlkVGFyZ2V0c1tNYXRoLmZsb29yKE1hdGgucmFuZG9tKCkgKiB2YWxpZFRhcmdldHMubGVuZ3RoKV07XG4gICAgICAgICAgICB0aGlzLnNwYXduUm5hUGFja2V0KGdhdGUuaWQsIGRlc3RJZCk7XG4gICAgICAgICAgICB0aGlzLmJyZWFjaGVzUmVtYWluaW5nIC09IDE7XG4gICAgICAgICAgICB0aGlzLmJyZWFjaFRpbWVyID0gdGhpcy5zZWN0b3IuYnJlYWNoSW50ZXJ2YWxTZWMgKiAoMC44NSArIE1hdGgucmFuZG9tKCkgKiAwLjMpO1xuICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICB0aGlzLmJyZWFjaGVzUmVtYWluaW5nIC09IDE7XG4gICAgICAgICAgICB0aGlzLmJyZWFjaFRpbWVyID0gMS41O1xuICAgICAgICAgIH1cbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAvLyBBbGwgcmVjZXB0b3JzIGN1cnJlbnRseSBzZWFsZWQgXHUyMDE0IGRlbGF5IG5leHQgYnJlYWNoIHNsaWdodGx5IVxuICAgICAgICAgIHRoaXMuYnJlYWNoVGltZXIgPSAxLjQ7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBTcGF3biBSb2d1ZSBNdXRhdGVkIEVuenltZXMgYWxvbmcgY29udmV5b3IgdHJhY2tzIHRvIGphbSBhY3RpdmUgc2VjdXJpdHkgbm9kZXMgb3IgbG9ja2VkIGNlbGxzXG4gICAgdGhpcy5lbnp5bWVUaW1lciAtPSBkdDtcbiAgICBpZiAodGhpcy5lbnp5bWVUaW1lciA8PSAwICYmIHRoaXMuZW56eW1lcy5sZW5ndGggPCAyKSB7XG4gICAgICB0aGlzLnRyeVNwYXduUm9ndWVFbnp5bWUoKTtcbiAgICAgIHRoaXMuZW56eW1lVGltZXIgPSB0aGlzLnNlY3Rvci5lbnp5bWVJbnRlcnZhbFNlYyAqICgwLjg1ICsgTWF0aC5yYW5kb20oKSAqIDAuMzUpO1xuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBOb2Rlc1xuICAgIGNvbnN0IGFsYXJtU2xvd011bHQgPSB0aGlzLmFsYXJtQWN0aXZlU2VjID4gMCA/IDAuMzggOiAxLjA7XG5cbiAgICBmb3IgKGNvbnN0IG5vZGUgb2YgdGhpcy5ub2Rlcykge1xuICAgICAgaWYgKG5vZGUua2luZCA9PT0gJ3JlY2VwdG9yJyAmJiBub2RlLnNlYWxUaW1lciA+IDApIHtcbiAgICAgICAgbm9kZS5zZWFsVGltZXIgPSBNYXRoLm1heCgwLCBub2RlLnNlYWxUaW1lciAtIGR0KTtcbiAgICAgIH1cblxuICAgICAgaWYgKG5vZGUua2luZCAhPT0gJ2NlbGwnKSBjb250aW51ZTtcblxuICAgICAgaWYgKG5vZGUuc3RhdGUgPT09ICdsb2NrZWQnKSB7XG4gICAgICAgIG5vZGUubG9ja1RpbWVyIC09IGR0O1xuICAgICAgICAvLyBTdGFydmUgdmlyYWwgcmVwbGljYXRpb24gcmFwaWRseSBkdXJpbmcgSW50ZXJmZXJvbiBMb2NrZG93biFcbiAgICAgICAgaWYgKG5vZGUudmlyYWxMb2FkID4gMCkge1xuICAgICAgICAgIG5vZGUudmlyYWxMb2FkID0gTWF0aC5tYXgoMCwgbm9kZS52aXJhbExvYWQgLSAyNiAqIGR0KTtcbiAgICAgICAgICBpZiAobm9kZS52aXJhbExvYWQgPD0gMC4xKSB7XG4gICAgICAgICAgICBub2RlLnZpcmFsTG9hZCA9IDA7XG4gICAgICAgICAgICB0aGlzLnNjb3JlICs9IDE1MDtcbiAgICAgICAgICAgIHRoaXMuaWZuRW5lcmd5ID0gTWF0aC5taW4oTUFYX0lGTiwgdGhpcy5pZm5FbmVyZ3kgKyAxMik7XG4gICAgICAgICAgICB0aGlzLnNwYXduRmxvYXRlcihub2RlLngsIG5vZGUueSAtIDI2LCAnVklSVVMgU1RBUlZFRCArMTUwJywgJyNmZmI4MzAnKTtcbiAgICAgICAgICAgIHRoaXMuYXVkaW8/LnBsYXkoJ3B1cmdlJywgeyByYXRlOiAxLjE1IH0pO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICBpZiAobm9kZS5sb2NrVGltZXIgPD0gMCkge1xuICAgICAgICAgIG5vZGUubG9ja1RpbWVyID0gMDtcbiAgICAgICAgICBub2RlLnN0YXRlID0gbm9kZS52aXJhbExvYWQgPiAwID8gJ2hpamFja2VkJyA6ICdoZWFsdGh5JztcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChub2RlLnN0YXRlID09PSAnaGlqYWNrZWQnKSB7XG4gICAgICAgIC8vIENoZWNrIGlmIGFuIGFkamFjZW50IGNlbGwgaXMgbG9ja2VkIGRvd24gLT4gSW50ZXJmZXJvbiBuZWlnaGJvciBzbG93ZG93biBib251c1xuICAgICAgICBjb25zdCBuZWlnaGJvcnMgPSB0aGlzLmFkamFjZW5jeS5nZXQobm9kZS5pZCkgPz8gW107XG4gICAgICAgIGNvbnN0IGhhc0xvY2tlZE5laWdoYm9yID0gbmVpZ2hib3JzLnNvbWUoKGlkKSA9PiB0aGlzLm5vZGVNYXAuZ2V0KGlkKT8uc3RhdGUgPT09ICdsb2NrZWQnKTtcbiAgICAgICAgY29uc3QgbmVpZ2hib3JTbG93ID0gaGFzTG9ja2VkTmVpZ2hib3IgPyAwLjY4IDogMS4wO1xuXG4gICAgICAgIG5vZGUudmlyYWxMb2FkICs9IHRoaXMuc2VjdG9yLnZpcmFsR3Jvd1JhdGUgKiBhbGFybVNsb3dNdWx0ICogbmVpZ2hib3JTbG93ICogZHQ7XG5cbiAgICAgICAgLy8gUGVyaW9kaWNhbGx5IGVtaXQgdmlyYWwgUk5BIHN0cmFuZCB0byBhIG5laWdoYm9yaW5nIGNlbGxcbiAgICAgICAgbm9kZS5zcHJlYWRUaW1lciAtPSBkdCAqIGFsYXJtU2xvd011bHQgKiBuZWlnaGJvclNsb3c7XG4gICAgICAgIGlmIChub2RlLnNwcmVhZFRpbWVyIDw9IDApIHtcbiAgICAgICAgICBub2RlLnNwcmVhZFRpbWVyID0gdGhpcy5zZWN0b3IudmlyYWxTcHJlYWRDb29sZG93biAqICgwLjkgKyBNYXRoLnJhbmRvbSgpICogMC4yNSk7XG4gICAgICAgICAgY29uc3QgY2FuZGlkYXRlcyA9IG5laWdoYm9ycy5maWx0ZXIoKGlkKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBuYiA9IHRoaXMubm9kZU1hcC5nZXQoaWQpO1xuICAgICAgICAgICAgcmV0dXJuIG5iICYmIG5iLmtpbmQgPT09ICdjZWxsJyAmJiBuYi5zdGF0ZSAhPT0gJ2x5c2VkJztcbiAgICAgICAgICB9KTtcbiAgICAgICAgICBpZiAoY2FuZGlkYXRlcy5sZW5ndGggPiAwKSB7XG4gICAgICAgICAgICAvLyBQcmVmZXIgaGVhbHRoeSBuZWlnaGJvcnNcbiAgICAgICAgICAgIGNvbnN0IGhlYWx0aHkgPSBjYW5kaWRhdGVzLmZpbHRlcigoaWQpID0+IHRoaXMubm9kZU1hcC5nZXQoaWQpPy5zdGF0ZSA9PT0gJ2hlYWx0aHknKTtcbiAgICAgICAgICAgIGNvbnN0IHBvb2wgPSBoZWFsdGh5Lmxlbmd0aCA+IDAgPyBoZWFsdGh5IDogY2FuZGlkYXRlcztcbiAgICAgICAgICAgIGNvbnN0IGRlc3RJZCA9IHBvb2xbTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogcG9vbC5sZW5ndGgpXTtcbiAgICAgICAgICAgIHRoaXMuc3Bhd25SbmFQYWNrZXQobm9kZS5pZCwgZGVzdElkKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICAvLyBDZWxsIEx5c2lzIVxuICAgICAgICBpZiAobm9kZS52aXJhbExvYWQgPj0gMTAwKSB7XG4gICAgICAgICAgdGhpcy50cmlnZ2VyQ2VsbEx5c2lzKG5vZGUpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIFJOQSBQYWNrZXRzXG4gICAgY29uc3Qgcm5hU3BlZWRNdWx0ID0gdGhpcy5hbGFybUFjdGl2ZVNlYyA+IDAgPyAwLjQ1IDogMS4wO1xuICAgIGZvciAobGV0IGkgPSB0aGlzLnJuYVBhY2tldHMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHBrdCA9IHRoaXMucm5hUGFja2V0c1tpXTtcbiAgICAgIGlmICghcGt0LmFsaXZlKSB7XG4gICAgICAgIHRoaXMuZGVzdHJveVJuYVBhY2tldChpKTtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG4gICAgICBwa3QucHJvZ3Jlc3MgKz0gcGt0LnNwZWVkICogcm5hU3BlZWRNdWx0ICogZHQ7XG4gICAgICBpZiAocGt0LnByb2dyZXNzID49IDEpIHtcbiAgICAgICAgdGhpcy5vblJuYUFycml2ZShwa3QpO1xuICAgICAgICB0aGlzLmRlc3Ryb3lSbmFQYWNrZXQoaSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIFJvZ3VlIEVuenltZXNcbiAgICBmb3IgKGxldCBpID0gdGhpcy5lbnp5bWVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBlbnogPSB0aGlzLmVuenltZXNbaV07XG4gICAgICBpZiAoIWVuei5hbGl2ZSkge1xuICAgICAgICB0aGlzLmRlc3Ryb3lFbnp5bWUoaSk7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuICAgICAgZW56LndvYmJsZVBoYXNlICs9IGR0ICogMTE7XG4gICAgICBlbnoucHJvZ3Jlc3MgKz0gZW56LnNwZWVkICogZHQ7XG4gICAgICBpZiAoZW56LnByb2dyZXNzID49IDEpIHtcbiAgICAgICAgdGhpcy5vbkVuenltZVN0ZXAoZW56LCBpKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLmNoZWNrV2luTG9zcygpO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3blJuYVBhY2tldChmcm9tSWQ6IHN0cmluZywgdG9JZDogc3RyaW5nKTogdm9pZCB7XG4gICAgY29uc3QgaWQgPSB0aGlzLm5leHRFbnRpdHlJZCsrO1xuICAgIGNvbnN0IHBrdDogUm5hUGFja2V0ID0ge1xuICAgICAgaWQsXG4gICAgICBmcm9tSWQsXG4gICAgICB0b0lkLFxuICAgICAgcHJvZ3Jlc3M6IDAsXG4gICAgICBzcGVlZDogdGhpcy5zZWN0b3Iucm5hU3BlZWQsXG4gICAgICBhbGl2ZTogdHJ1ZSxcbiAgICB9O1xuICAgIHRoaXMucm5hUGFja2V0cy5wdXNoKHBrdCk7XG5cbiAgICBjb25zdCBpbWcgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAncm5hX3N0cmFuZCcpLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoMTApO1xuICAgIGNvbnN0IHNjYWxlID0gKHRoaXMubm9kZURpc3BsYXlTaXplICogMC42OCkgLyAyNTY7XG4gICAgaW1nLnNldFNjYWxlKHNjYWxlKTtcbiAgICB0aGlzLnJuYVNwcml0ZXMuc2V0KGlkLCBpbWcpO1xuICB9XG5cbiAgcHJpdmF0ZSBkZXN0cm95Um5hUGFja2V0KGluZGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBwa3QgPSB0aGlzLnJuYVBhY2tldHNbaW5kZXhdO1xuICAgIHRoaXMucm5hU3ByaXRlcy5nZXQocGt0LmlkKT8uZGVzdHJveSgpO1xuICAgIHRoaXMucm5hU3ByaXRlcy5kZWxldGUocGt0LmlkKTtcbiAgICB0aGlzLnJuYVBhY2tldHMuc3BsaWNlKGluZGV4LCAxKTtcbiAgfVxuXG4gIHByaXZhdGUgb25SbmFBcnJpdmUocGt0OiBSbmFQYWNrZXQpOiB2b2lkIHtcbiAgICBjb25zdCBkZXN0ID0gdGhpcy5ub2RlTWFwLmdldChwa3QudG9JZCk7XG4gICAgaWYgKCFkZXN0IHx8IGRlc3Qua2luZCAhPT0gJ2NlbGwnIHx8IGRlc3Quc3RhdGUgPT09ICdseXNlZCcpIHJldHVybjtcblxuICAgIGlmIChkZXN0LnN0YXRlID09PSAnbG9ja2VkJykge1xuICAgICAgLy8gQmxvY2tlZCBieSBJbnRlcmZlcm9uIGZpcmV3YWxsIVxuICAgICAgdGhpcy5zcGF3blJpbmcoZGVzdC54LCBkZXN0LnksIHRoaXMubm9kZURpc3BsYXlTaXplICogMC45LCAweGZmYjgzMCwgMC40KTtcbiAgICAgIHRoaXMuc3Bhd25GbG9hdGVyKGRlc3QueCwgZGVzdC55IC0gMjIsICdCTE9DS0VEJywgJyNmZmQ0NjYnKTtcbiAgICAgIHRoaXMuc2NvcmUgKz0gMzU7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKGRlc3Quc3RhdGUgPT09ICdoZWFsdGh5Jykge1xuICAgICAgZGVzdC5zdGF0ZSA9ICdoaWphY2tlZCc7XG4gICAgICBkZXN0LnZpcmFsTG9hZCA9IDE2O1xuICAgICAgZGVzdC5zcHJlYWRUaW1lciA9IHRoaXMuc2VjdG9yLnZpcmFsU3ByZWFkQ29vbGRvd247XG4gICAgICB0aGlzLmF1ZGlvPy5wbGF5KCdhbGFybScpO1xuICAgICAgdGhpcy5zcGF3blJpbmcoZGVzdC54LCBkZXN0LnksIHRoaXMubm9kZURpc3BsYXlTaXplICogMS4xLCAweGZmMmU4OCwgMC41NSk7XG4gICAgICB0aGlzLnNwYXduRmxvYXRlcihkZXN0LngsIGRlc3QueSAtIDI0LCAnSElKQUNLRUQhJywgJyNmZjVhYTUnKTtcbiAgICB9IGVsc2UgaWYgKGRlc3Quc3RhdGUgPT09ICdoaWphY2tlZCcpIHtcbiAgICAgIGRlc3QudmlyYWxMb2FkID0gTWF0aC5taW4oMTAwLCBkZXN0LnZpcmFsTG9hZCArIDE0KTtcbiAgICAgIHRoaXMuc3Bhd25SaW5nKGRlc3QueCwgZGVzdC55LCB0aGlzLm5vZGVEaXNwbGF5U2l6ZSAqIDAuODUsIDB4ZmYyZTg4LCAwLjM1KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHRyeVNwYXduUm9ndWVFbnp5bWUoKTogdm9pZCB7XG4gICAgY29uc3QgdGFyZ2V0cyA9IHRoaXMubm9kZXMuZmlsdGVyKFxuICAgICAgKG4pID0+IChuLmtpbmQgPT09ICdzZWN1cml0eScgJiYgIW4uamFtbWVkKSB8fCAobi5raW5kID09PSAnY2VsbCcgJiYgbi5zdGF0ZSA9PT0gJ2xvY2tlZCcpLFxuICAgICk7XG4gICAgaWYgKHRhcmdldHMubGVuZ3RoID09PSAwKSByZXR1cm47XG4gICAgY29uc3QgdGFyZ2V0ID0gdGFyZ2V0c1tNYXRoLmZsb29yKE1hdGgucmFuZG9tKCkgKiB0YXJnZXRzLmxlbmd0aCldO1xuXG4gICAgY29uc3Qgc3Bhd25Tb3VyY2VzID0gdGhpcy5ub2Rlcy5maWx0ZXIoKG4pID0+IG4ua2luZCA9PT0gJ3JlY2VwdG9yJyB8fCBuLnN0YXRlID09PSAnaGlqYWNrZWQnKTtcbiAgICBpZiAoc3Bhd25Tb3VyY2VzLmxlbmd0aCA9PT0gMCkgcmV0dXJuO1xuICAgIGNvbnN0IHN0YXJ0ID0gc3Bhd25Tb3VyY2VzW01hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIHNwYXduU291cmNlcy5sZW5ndGgpXTtcbiAgICBpZiAoc3RhcnQuaWQgPT09IHRhcmdldC5pZCkgcmV0dXJuO1xuXG4gICAgY29uc3QgbmV4dEhvcCA9IHRoaXMuZmluZE5leHRIb3Aoc3RhcnQuaWQsIHRhcmdldC5pZCk7XG4gICAgaWYgKCFuZXh0SG9wKSByZXR1cm47XG5cbiAgICBjb25zdCBpZCA9IHRoaXMubmV4dEVudGl0eUlkKys7XG4gICAgY29uc3QgZW56OiBSb2d1ZUVuenltZSA9IHtcbiAgICAgIGlkLFxuICAgICAgZnJvbUlkOiBzdGFydC5pZCxcbiAgICAgIHRvSWQ6IG5leHRIb3AsXG4gICAgICB0YXJnZXROb2RlSWQ6IHRhcmdldC5pZCxcbiAgICAgIHByb2dyZXNzOiAwLFxuICAgICAgc3BlZWQ6IHRoaXMuc2VjdG9yLmVuenltZVNwZWVkLFxuICAgICAgYWxpdmU6IHRydWUsXG4gICAgICB3b2JibGVQaGFzZTogTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyLFxuICAgIH07XG4gICAgdGhpcy5lbnp5bWVzLnB1c2goZW56KTtcblxuICAgIGNvbnN0IGltZyA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdyb2d1ZV9lbnp5bWUnKS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDExKTtcbiAgICBjb25zdCBzY2FsZSA9ICh0aGlzLm5vZGVEaXNwbGF5U2l6ZSAqIDAuNjIpIC8gMjU2O1xuICAgIGltZy5zZXRTY2FsZShzY2FsZSk7XG4gICAgdGhpcy5lbnp5bWVTcHJpdGVzLnNldChpZCwgaW1nKTtcblxuICAgIHRoaXMuYnVzPy5lbWl0KCdiYW5uZXInLCB7IHRleHQ6ICdST0dVRSBFTlpZTUUgR0xJVENIIERFVEVDVEVEIScsIHRvbmU6ICdsaW1lJyB9KTtcbiAgfVxuXG4gIHByaXZhdGUgZGVzdHJveUVuenltZShpbmRleDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZW56ID0gdGhpcy5lbnp5bWVzW2luZGV4XTtcbiAgICB0aGlzLmVuenltZVNwcml0ZXMuZ2V0KGVuei5pZCk/LmRlc3Ryb3koKTtcbiAgICB0aGlzLmVuenltZVNwcml0ZXMuZGVsZXRlKGVuei5pZCk7XG4gICAgdGhpcy5lbnp5bWVzLnNwbGljZShpbmRleCwgMSk7XG4gIH1cblxuICBwcml2YXRlIG9uRW56eW1lU3RlcChlbno6IFJvZ3VlRW56eW1lLCBpbmRleDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgYXJyaXZlZCA9IHRoaXMubm9kZU1hcC5nZXQoZW56LnRvSWQpO1xuICAgIGlmICghYXJyaXZlZCkge1xuICAgICAgdGhpcy5kZXN0cm95RW56eW1lKGluZGV4KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBJZiBhcnJpdmVkIGF0IGEgc2VjdXJpdHkgbm9kZSAtPiBKQU0gSVQhXG4gICAgaWYgKGFycml2ZWQua2luZCA9PT0gJ3NlY3VyaXR5JyAmJiAhYXJyaXZlZC5qYW1tZWQpIHtcbiAgICAgIGFycml2ZWQuamFtbWVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuYXVkaW8/LnBsYXkoJ2phbScpO1xuICAgICAgdGhpcy5zcGF3blJpbmcoYXJyaXZlZC54LCBhcnJpdmVkLnksIHRoaXMubm9kZURpc3BsYXlTaXplICogMS4yNSwgMHg3YmZmM2EsIDAuNik7XG4gICAgICB0aGlzLnNwYXduRmxvYXRlcihhcnJpdmVkLngsIGFycml2ZWQueSAtIDI2LCAnTk9ERSBKQU1NRUQhJywgJyNhNmZmNmInKTtcbiAgICAgIHRoaXMuYnVzPy5lbWl0KCdiYW5uZXInLCB7IHRleHQ6ICdTRUNVUklUWSBSRUxBWSBKQU1NRUQgXHUyMDIyIFBVUkdFIE5PREUhJywgdG9uZTogJ2xpbWUnIH0pO1xuICAgICAgdGhpcy5kZXN0cm95RW56eW1lKGluZGV4KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBJZiBhcnJpdmVkIGF0IGEgbG9ja2VkIGNlbGwgLT4gQlJFQUsgTE9DS0RPV04hXG4gICAgaWYgKGFycml2ZWQua2luZCA9PT0gJ2NlbGwnICYmIGFycml2ZWQuc3RhdGUgPT09ICdsb2NrZWQnKSB7XG4gICAgICBhcnJpdmVkLmxvY2tUaW1lciA9IDA7XG4gICAgICBhcnJpdmVkLnN0YXRlID0gYXJyaXZlZC52aXJhbExvYWQgPiAwID8gJ2hpamFja2VkJyA6ICdoZWFsdGh5JztcbiAgICAgIHRoaXMuYXVkaW8/LnBsYXkoJ2phbScpO1xuICAgICAgdGhpcy5zcGF3blJpbmcoYXJyaXZlZC54LCBhcnJpdmVkLnksIHRoaXMubm9kZURpc3BsYXlTaXplICogMS4xNSwgMHg3YmZmM2EsIDAuNSk7XG4gICAgICB0aGlzLnNwYXduRmxvYXRlcihhcnJpdmVkLngsIGFycml2ZWQueSAtIDI2LCAnTE9DSyBCUk9LRU4hJywgJyNhNmZmNmInKTtcbiAgICAgIHRoaXMuZGVzdHJveUVuenltZShpbmRleCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gQ29udGludWUgYWxvbmcgc2hvcnRlc3QgcGF0aCB0b3dhcmQgdGFyZ2V0XG4gICAgY29uc3QgbmV4dEhvcCA9IHRoaXMuZmluZE5leHRIb3AoYXJyaXZlZC5pZCwgZW56LnRhcmdldE5vZGVJZCk7XG4gICAgaWYgKCFuZXh0SG9wKSB7XG4gICAgICB0aGlzLmRlc3Ryb3lFbnp5bWUoaW5kZXgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBlbnouZnJvbUlkID0gYXJyaXZlZC5pZDtcbiAgICBlbnoudG9JZCA9IG5leHRIb3A7XG4gICAgZW56LnByb2dyZXNzID0gMDtcbiAgfVxuXG4gIHByaXZhdGUgZmluZE5leHRIb3Aoc3RhcnRJZDogc3RyaW5nLCBnb2FsSWQ6IHN0cmluZyk6IHN0cmluZyB8IG51bGwge1xuICAgIGlmIChzdGFydElkID09PSBnb2FsSWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IHF1ZXVlOiBzdHJpbmdbXSA9IFtzdGFydElkXTtcbiAgICBjb25zdCBwYXJlbnQgPSBuZXcgTWFwPHN0cmluZywgc3RyaW5nIHwgbnVsbD4oKTtcbiAgICBwYXJlbnQuc2V0KHN0YXJ0SWQsIG51bGwpO1xuXG4gICAgd2hpbGUgKHF1ZXVlLmxlbmd0aCA+IDApIHtcbiAgICAgIGNvbnN0IGN1cnIgPSBxdWV1ZS5zaGlmdCgpITtcbiAgICAgIGlmIChjdXJyID09PSBnb2FsSWQpIGJyZWFrO1xuICAgICAgZm9yIChjb25zdCBuYiBvZiB0aGlzLmFkamFjZW5jeS5nZXQoY3VycikgPz8gW10pIHtcbiAgICAgICAgaWYgKCFwYXJlbnQuaGFzKG5iKSkge1xuICAgICAgICAgIHBhcmVudC5zZXQobmIsIGN1cnIpO1xuICAgICAgICAgIHF1ZXVlLnB1c2gobmIpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKCFwYXJlbnQuaGFzKGdvYWxJZCkpIHJldHVybiBudWxsO1xuICAgIGxldCBzdGVwID0gZ29hbElkO1xuICAgIHdoaWxlIChwYXJlbnQuZ2V0KHN0ZXApICE9PSBzdGFydElkICYmIHBhcmVudC5nZXQoc3RlcCkgIT09IG51bGwpIHtcbiAgICAgIHN0ZXAgPSBwYXJlbnQuZ2V0KHN0ZXApITtcbiAgICB9XG4gICAgcmV0dXJuIHN0ZXA7XG4gIH1cblxuICBwcml2YXRlIGN1cmVIaWphY2tlZENlbGwobm9kZTogUnVudGltZU5vZGUpOiB2b2lkIHtcbiAgICBub2RlLnZpcmFsTG9hZCA9IDA7XG4gICAgbm9kZS5zdGF0ZSA9ICdoZWFsdGh5JztcbiAgICB0aGlzLnNjb3JlICs9IDE1MDtcbiAgICB0aGlzLmlmbkVuZXJneSA9IE1hdGgubWluKE1BWF9JRk4sIHRoaXMuaWZuRW5lcmd5ICsgMTIpO1xuICAgIHRoaXMuc3Bhd25SaW5nKG5vZGUueCwgbm9kZS55LCB0aGlzLm5vZGVEaXNwbGF5U2l6ZSAqIDEuMSwgMHgzOGU4ZmYsIDAuNTUpO1xuICAgIHRoaXMuc3Bhd25GbG9hdGVyKG5vZGUueCwgbm9kZS55IC0gMjYsICdDRUxMIENMRUFSRUQgKzE1MCcsICcjMzhlOGZmJyk7XG4gICAgdGhpcy5hdWRpbz8ucGxheSgncHVyZ2UnLCB7IHJhdGU6IDEuMSB9KTtcbiAgfVxuXG4gIHByaXZhdGUgdHJpZ2dlckNlbGxMeXNpcyhub2RlOiBSdW50aW1lTm9kZSk6IHZvaWQge1xuICAgIG5vZGUuc3RhdGUgPSAnbHlzZWQnO1xuICAgIG5vZGUudmlyYWxMb2FkID0gMTAwO1xuICAgIG5vZGUubG9ja1RpbWVyID0gMDtcbiAgICB0aGlzLmF1ZGlvPy5wbGF5KCdseXNpcycpO1xuICAgIHRoaXMuY2FtZXJhcy5tYWluLnNoYWtlKDI2MCwgMC4wMTEpO1xuICAgIHRoaXMuc3Bhd25SaW5nKG5vZGUueCwgbm9kZS55LCB0aGlzLm5vZGVEaXNwbGF5U2l6ZSAqIDEuOSwgMHhmZjJlODgsIDAuNzUpO1xuICAgIHRoaXMuc3Bhd25GbG9hdGVyKG5vZGUueCwgbm9kZS55IC0gMjgsICdDRUxMIExZU0lTIScsICcjZmY0Nzk0Jyk7XG4gICAgdGhpcy5idXM/LmVtaXQoJ2Jhbm5lcicsIHsgdGV4dDogJ0NFTEwgTFlTSVMgUlVQVFVSRSEgVklSQUwgQlVSU1QgREVURUNURUQhJywgdG9uZTogJ2RhbmdlcicgfSk7XG5cbiAgICAvLyBCdXJzdCB2aXJhbCBSTkEgcGFja2V0cyBkb3duIGFsbCBjb25uZWN0ZWQgZWRnZXNcbiAgICBmb3IgKGNvbnN0IG5iSWQgb2YgdGhpcy5hZGphY2VuY3kuZ2V0KG5vZGUuaWQpID8/IFtdKSB7XG4gICAgICBjb25zdCBuYiA9IHRoaXMubm9kZU1hcC5nZXQobmJJZCk7XG4gICAgICBpZiAobmIgJiYgbmIua2luZCA9PT0gJ2NlbGwnICYmIG5iLnN0YXRlICE9PSAnbHlzZWQnKSB7XG4gICAgICAgIHRoaXMuc3Bhd25SbmFQYWNrZXQobm9kZS5pZCwgbmJJZCk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVXb3JsZFRhcCh3eDogbnVtYmVyLCB3eTogbnVtYmVyKTogdm9pZCB7XG4gICAgLy8gMS4gQ2hlY2sgUm9ndWUgRW56eW1lcyBmaXJzdCAoaGlnaGVzdCBwcmlvcml0eSwgZ2VuZXJvdXMgdGFwIHJhZGl1cylcbiAgICBjb25zdCBlbnp5bWVIaXRSID0gTWF0aC5tYXgoMzgsIHRoaXMubm9kZURpc3BsYXlTaXplICogMC41OCk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLmVuenltZXMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IGVueiA9IHRoaXMuZW56eW1lc1tpXTtcbiAgICAgIGNvbnN0IHBvcyA9IHRoaXMuZ2V0RWRnZVBvaW50KGVuei5mcm9tSWQsIGVuei50b0lkLCBlbnoucHJvZ3Jlc3MpO1xuICAgICAgaWYgKFBoYXNlci5NYXRoLkRpc3RhbmNlLkJldHdlZW4od3gsIHd5LCBwb3MueCwgcG9zLnkpIDw9IGVuenltZUhpdFIpIHtcbiAgICAgICAgdGhpcy5wdXJnZUVuenltZShpLCBwb3MueCwgcG9zLnkpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gMi4gQ2hlY2sgVmlyYWwgUk5BIFN0cmFuZHMgaW4gdHJhbnNpdCAoaW50ZXJjZXB0ISlcbiAgICBjb25zdCBybmFIaXRSID0gTWF0aC5tYXgoMzIsIHRoaXMubm9kZURpc3BsYXlTaXplICogMC40Nik7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLnJuYVBhY2tldHMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IHBrdCA9IHRoaXMucm5hUGFja2V0c1tpXTtcbiAgICAgIGNvbnN0IHBvcyA9IHRoaXMuZ2V0RWRnZVBvaW50KHBrdC5mcm9tSWQsIHBrdC50b0lkLCBwa3QucHJvZ3Jlc3MpO1xuICAgICAgaWYgKFBoYXNlci5NYXRoLkRpc3RhbmNlLkJldHdlZW4od3gsIHd5LCBwb3MueCwgcG9zLnkpIDw9IHJuYUhpdFIpIHtcbiAgICAgICAgdGhpcy5pbnRlcmNlcHRSbmEoaSwgcG9zLngsIHBvcy55KTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDMuIENoZWNrIEdyaWQgTm9kZXMgKENlbGxzLCBSZWNlcHRvcnMsIFNlY3VyaXR5IE5vZGVzKVxuICAgIGNvbnN0IG5vZGVIaXRSID0gTWF0aC5tYXgoMzYsIHRoaXMubm9kZURpc3BsYXlTaXplICogMC42Mik7XG4gICAgbGV0IGJlc3ROb2RlOiBSdW50aW1lTm9kZSB8IG51bGwgPSBudWxsO1xuICAgIGxldCBiZXN0RGlzdCA9IG5vZGVIaXRSO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy5ub2Rlcy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3QgbiA9IHRoaXMubm9kZXNbaV07XG4gICAgICBjb25zdCBkID0gUGhhc2VyLk1hdGguRGlzdGFuY2UuQmV0d2Vlbih3eCwgd3ksIG4ueCwgbi55KTtcbiAgICAgIGlmIChkIDw9IGJlc3REaXN0KSB7XG4gICAgICAgIGJlc3REaXN0ID0gZDtcbiAgICAgICAgYmVzdE5vZGUgPSBuO1xuICAgICAgICB0aGlzLnNlbGVjdGVkTm9kZUluZGV4ID0gaTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAoYmVzdE5vZGUpIHtcbiAgICAgIHRoaXMuaW50ZXJhY3RXaXRoTm9kZShiZXN0Tm9kZSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBpbnRlcmFjdFdpdGhOb2RlKG5vZGU6IFJ1bnRpbWVOb2RlKTogdm9pZCB7XG4gICAgaWYgKG5vZGUua2luZCA9PT0gJ3NlY3VyaXR5Jykge1xuICAgICAgaWYgKG5vZGUuamFtbWVkKSB7XG4gICAgICAgIG5vZGUuamFtbWVkID0gZmFsc2U7XG4gICAgICAgIHRoaXMuc2NvcmUgKz0gMTAwO1xuICAgICAgICB0aGlzLmlmbkVuZXJneSA9IE1hdGgubWluKE1BWF9JRk4sIHRoaXMuaWZuRW5lcmd5ICsgMTQpO1xuICAgICAgICB0aGlzLmF1ZGlvPy5wbGF5KCdwdXJnZScpO1xuICAgICAgICB0aGlzLnNwYXduUmluZyhub2RlLngsIG5vZGUueSwgdGhpcy5ub2RlRGlzcGxheVNpemUgKiAxLjE1LCAweDM4ZThmZiwgMC41KTtcbiAgICAgICAgdGhpcy5zcGF3bkZsb2F0ZXIobm9kZS54LCBub2RlLnkgLSAyNiwgJ1JFTEFZIENMRUFSRUQgKzEwMCcsICcjMzhlOGZmJyk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnNwYXduRmxvYXRlcihub2RlLngsIG5vZGUueSAtIDI2LCAnUkVMQVkgT05MSU5FJywgJyNmZmI4MzAnKTtcbiAgICAgICAgdGhpcy5hdWRpbz8ucGxheSgnY2xpY2snKTtcbiAgICAgIH1cbiAgICAgIHRoaXMuZW1pdEh1ZCgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmIChub2RlLmtpbmQgPT09ICdyZWNlcHRvcicpIHtcbiAgICAgIGlmIChub2RlLnNlYWxUaW1lciA+IDApIHtcbiAgICAgICAgdGhpcy5zcGF3bkZsb2F0ZXIobm9kZS54LCBub2RlLnkgLSAyNCwgJ0FMUkVBRFkgU0VBTEVEJywgJyMzOGU4ZmYnKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuaWZuRW5lcmd5IDwgU0VBTF9SRUNFUFRPUl9DT1NUKSB7XG4gICAgICAgIHRoaXMuc3Bhd25GbG9hdGVyKG5vZGUueCwgbm9kZS55IC0gMjQsICdORUVEIDE1IElGTicsICcjZmY2ZTljJyk7XG4gICAgICAgIHRoaXMuYXVkaW8/LnBsYXkoJ2NsaWNrJywgeyByYXRlOiAwLjcgfSk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIHRoaXMuaWZuRW5lcmd5IC09IFNFQUxfUkVDRVBUT1JfQ09TVDtcbiAgICAgIG5vZGUuc2VhbFRpbWVyID0gU0VBTF9SRUNFUFRPUl9EVVJBVElPTjtcbiAgICAgIHRoaXMuc2NvcmUgKz0gNjA7XG4gICAgICBjb25zdCBvcmlnaW4gPSB0aGlzLmZpbmRCZWFtT3JpZ2luKG5vZGUueCwgbm9kZS55KTtcbiAgICAgIHRoaXMuc3Bhd25CZWFtKG9yaWdpbi54LCBvcmlnaW4ueSwgbm9kZS54LCBub2RlLnksIDB4MzhlOGZmKTtcbiAgICAgIHRoaXMuc3Bhd25SaW5nKG5vZGUueCwgbm9kZS55LCB0aGlzLm5vZGVEaXNwbGF5U2l6ZSAqIDEuMTUsIDB4MzhlOGZmLCAwLjUpO1xuICAgICAgdGhpcy5zcGF3bkZsb2F0ZXIobm9kZS54LCBub2RlLnkgLSAyNiwgJ1JFQ0VQVE9SIFNFQUxFRCcsICcjMzhlOGZmJyk7XG4gICAgICB0aGlzLmF1ZGlvPy5wbGF5KCdiZWFtJywgeyByYXRlOiAxLjIgfSk7XG4gICAgICB0aGlzLmVtaXRIdWQoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBTdGFuZGFyZCBSaWJvc29tZSBDZWxsIC0+IEZpcmUgSW50ZXJmZXJvbiBMb2NrZG93biBCZWFtIVxuICAgIGlmIChub2RlLnN0YXRlID09PSAnbHlzZWQnKSB7XG4gICAgICB0aGlzLnNwYXduRmxvYXRlcihub2RlLngsIG5vZGUueSAtIDI0LCAnQ0VMTCBSVVBUVVJFRCcsICcjODk5YmIyJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKG5vZGUuc3RhdGUgPT09ICdsb2NrZWQnKSB7XG4gICAgICAvLyBSZWZyZXNoIGxvY2tkb3duIGlmIGRlc2lyZWRcbiAgICAgIGlmICh0aGlzLmlmbkVuZXJneSA+PSBMT0NLRE9XTl9DT1NUICogMC41KSB7XG4gICAgICAgIHRoaXMuaWZuRW5lcmd5IC09IExPQ0tET1dOX0NPU1QgKiAwLjU7XG4gICAgICAgIG5vZGUubG9ja1RpbWVyID0gTE9DS0RPV05fRFVSQVRJT047XG4gICAgICAgIGNvbnN0IG9yaWdpbiA9IHRoaXMuZmluZEJlYW1PcmlnaW4obm9kZS54LCBub2RlLnkpO1xuICAgICAgICB0aGlzLnNwYXduQmVhbShvcmlnaW4ueCwgb3JpZ2luLnksIG5vZGUueCwgbm9kZS55LCAweGZmYjgzMCk7XG4gICAgICAgIHRoaXMuc3Bhd25SaW5nKG5vZGUueCwgbm9kZS55LCB0aGlzLm5vZGVEaXNwbGF5U2l6ZSAqIDEuMCwgMHhmZmI4MzAsIDAuNDUpO1xuICAgICAgICB0aGlzLnNwYXduRmxvYXRlcihub2RlLngsIG5vZGUueSAtIDI0LCAnTE9DSyBFWFRFTkRFRCcsICcjZmZiODMwJyk7XG4gICAgICAgIHRoaXMuYXVkaW8/LnBsYXkoJ2JlYW0nKTtcbiAgICAgIH1cbiAgICAgIHRoaXMuZW1pdEh1ZCgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLmlmbkVuZXJneSA8IExPQ0tET1dOX0NPU1QpIHtcbiAgICAgIHRoaXMuc3Bhd25GbG9hdGVyKG5vZGUueCwgbm9kZS55IC0gMjQsICdORUVEIDIwIElGTicsICcjZmY2ZTljJyk7XG4gICAgICB0aGlzLmF1ZGlvPy5wbGF5KCdjbGljaycsIHsgcmF0ZTogMC43IH0pO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IG9yaWdpbiA9IHRoaXMuZmluZEJlYW1PcmlnaW4obm9kZS54LCBub2RlLnkpO1xuICAgIHRoaXMuaWZuRW5lcmd5IC09IExPQ0tET1dOX0NPU1Q7XG4gICAgbm9kZS5zdGF0ZSA9ICdsb2NrZWQnO1xuICAgIG5vZGUubG9ja1RpbWVyID0gTE9DS0RPV05fRFVSQVRJT047XG5cbiAgICB0aGlzLnNwYXduQmVhbShvcmlnaW4ueCwgb3JpZ2luLnksIG5vZGUueCwgbm9kZS55LCAweGZmYjgzMCk7XG4gICAgdGhpcy5zcGF3blJpbmcobm9kZS54LCBub2RlLnksIHRoaXMubm9kZURpc3BsYXlTaXplICogMS4yLCAweGZmYjgzMCwgMC41NSk7XG4gICAgdGhpcy5zcGF3bkZsb2F0ZXIobm9kZS54LCBub2RlLnkgLSAyNiwgJ0xPQ0tET1dOIScsICcjZmZiODMwJyk7XG4gICAgdGhpcy5hdWRpbz8ucGxheSgnYmVhbScpO1xuXG4gICAgLy8gVHJpZ2dlciBzdWJ0bGUgYW1iZXIgZmxhc2ggd2hlbiBsb2NraW5nIGRvd24gYSBjcml0aWNhbGx5IGhpZ2gtdmlyYWwtbG9hZCBjZWxsICg+PSA2NSUpXG4gICAgaWYgKG5vZGUudmlyYWxMb2FkID49IDY1KSB7XG4gICAgICB0aGlzLmJ1cz8uZW1pdCgnYW1iZXJGbGFzaCcsICd0aHJvYicpO1xuICAgICAgdGhpcy5idXM/LmVtaXQoJ2Jhbm5lcicsIHsgdGV4dDogJ0NSSVRJQ0FMIExPQ0tET1dOIEVOR0FHRUQhJywgdG9uZTogJ2FtYmVyJyB9KTtcbiAgICB9XG5cbiAgICB0aGlzLmVtaXRIdWQoKTtcbiAgfVxuXG4gIHByaXZhdGUgcHVyZ2VFbnp5bWUoaW5kZXg6IG51bWJlciwgeDogbnVtYmVyLCB5OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBvcmlnaW4gPSB0aGlzLmZpbmRCZWFtT3JpZ2luKHgsIHkpO1xuICAgIHRoaXMuc3Bhd25CZWFtKG9yaWdpbi54LCBvcmlnaW4ueSwgeCwgeSwgMHg3YmZmM2EpO1xuICAgIHRoaXMuc3Bhd25SaW5nKHgsIHksIHRoaXMubm9kZURpc3BsYXlTaXplICogMS4wNSwgMHg3YmZmM2EsIDAuNDUpO1xuICAgIHRoaXMuc3Bhd25GbG9hdGVyKHgsIHkgLSAyMiwgJ0VOWllNRSBQVVJHRUQgKzEwMCcsICcjYTZmZjZiJyk7XG4gICAgdGhpcy5zY29yZSArPSAxMDA7XG4gICAgdGhpcy5pZm5FbmVyZ3kgPSBNYXRoLm1pbihNQVhfSUZOLCB0aGlzLmlmbkVuZXJneSArIDEwKTtcbiAgICB0aGlzLmF1ZGlvPy5wbGF5KCdwdXJnZScpO1xuICAgIHRoaXMuZGVzdHJveUVuenltZShpbmRleCk7XG4gICAgdGhpcy5lbWl0SHVkKCk7XG4gIH1cblxuICBwcml2YXRlIGludGVyY2VwdFJuYShpbmRleDogbnVtYmVyLCB4OiBudW1iZXIsIHk6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IG9yaWdpbiA9IHRoaXMuZmluZEJlYW1PcmlnaW4oeCwgeSk7XG4gICAgdGhpcy5zcGF3bkJlYW0ob3JpZ2luLngsIG9yaWdpbi55LCB4LCB5LCAweDM4ZThmZik7XG4gICAgdGhpcy5zcGF3blJpbmcoeCwgeSwgdGhpcy5ub2RlRGlzcGxheVNpemUgKiAwLjg1LCAweDM4ZThmZiwgMC40KTtcbiAgICB0aGlzLnNwYXduRmxvYXRlcih4LCB5IC0gMjAsICdSTkEgVFJBQ0VEICs4MCcsICcjMzhlOGZmJyk7XG4gICAgdGhpcy5zY29yZSArPSA4MDtcbiAgICB0aGlzLmlmbkVuZXJneSA9IE1hdGgubWluKE1BWF9JRk4sIHRoaXMuaWZuRW5lcmd5ICsgNik7XG4gICAgdGhpcy5hdWRpbz8ucGxheSgncHVyZ2UnLCB7IHJhdGU6IDEuMjUgfSk7XG4gICAgdGhpcy5kZXN0cm95Um5hUGFja2V0KGluZGV4KTtcbiAgICB0aGlzLmVtaXRIdWQoKTtcbiAgfVxuXG4gIHByaXZhdGUgZmluZEJlYW1PcmlnaW4odHg6IG51bWJlciwgdHk6IG51bWJlcik6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSB7XG4gICAgY29uc3QgYWN0aXZlUmVsYXlzID0gdGhpcy5ub2Rlcy5maWx0ZXIoKG4pID0+IG4ua2luZCA9PT0gJ3NlY3VyaXR5JyAmJiAhbi5qYW1tZWQpO1xuICAgIGlmIChhY3RpdmVSZWxheXMubGVuZ3RoID09PSAwKSB7XG4gICAgICByZXR1cm4geyB4OiB0aGlzLnNjYWxlLndpZHRoICogMC41LCB5OiAyNCB9O1xuICAgIH1cbiAgICBsZXQgYmVzdCA9IGFjdGl2ZVJlbGF5c1swXTtcbiAgICBsZXQgYmVzdEQgPSBJbmZpbml0eTtcbiAgICBmb3IgKGNvbnN0IHIgb2YgYWN0aXZlUmVsYXlzKSB7XG4gICAgICBjb25zdCBkID0gUGhhc2VyLk1hdGguRGlzdGFuY2UuQmV0d2VlbihyLngsIHIueSwgdHgsIHR5KTtcbiAgICAgIGlmIChkIDwgYmVzdEQpIHtcbiAgICAgICAgYmVzdEQgPSBkO1xuICAgICAgICBiZXN0ID0gcjtcbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIHsgeDogYmVzdC54LCB5OiBiZXN0LnkgfTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25CZWFtKHgxOiBudW1iZXIsIHkxOiBudW1iZXIsIHgyOiBudW1iZXIsIHkyOiBudW1iZXIsIGNvbG9yOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmJlYW1zLnB1c2goeyB4MSwgeTEsIHgyLCB5MiwgY29sb3IsIGxpZmU6IDAuMjgsIG1heExpZmU6IDAuMjggfSk7XG4gIH1cblxuICBwcml2YXRlIHNwYXduUmluZyhcbiAgICB4OiBudW1iZXIsXG4gICAgeTogbnVtYmVyLFxuICAgIG1heFJhZGl1czogbnVtYmVyLFxuICAgIGNvbG9yOiBudW1iZXIsXG4gICAgZHVyYXRpb246IG51bWJlcixcbiAgKTogdm9pZCB7XG4gICAgdGhpcy5yaW5ncy5wdXNoKHsgeCwgeSwgcmFkaXVzOiA2LCBtYXhSYWRpdXMsIGNvbG9yLCBsaWZlOiBkdXJhdGlvbiwgbWF4TGlmZTogZHVyYXRpb24gfSk7XG4gIH1cblxuICBwcml2YXRlIHNwYXduRmxvYXRlcih4OiBudW1iZXIsIHk6IG51bWJlciwgbWVzc2FnZTogc3RyaW5nLCBjb2xvcjogc3RyaW5nKTogdm9pZCB7XG4gICAgY29uc3QgdGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCh4LCB5LCBtZXNzYWdlLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTNweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcixcbiAgICAgICAgc3Ryb2tlOiAnIzA0MDgxMicsXG4gICAgICAgIHN0cm9rZVRoaWNrbmVzczogNCxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgLnNldERlcHRoKDI1KTtcbiAgICB0aGlzLmZsb2F0ZXJzLnB1c2goeyB0ZXh0LCB2eTogLTM0LCBsaWZlOiAxLjA1LCBtYXhMaWZlOiAxLjA1IH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBjaGVja1dpbkxvc3MoKTogdm9pZCB7XG4gICAgY29uc3QgbHlzZWRDb3VudCA9IHRoaXMubm9kZXMuZmlsdGVyKChuKSA9PiBuLmtpbmQgPT09ICdjZWxsJyAmJiBuLnN0YXRlID09PSAnbHlzZWQnKS5sZW5ndGg7XG4gICAgaWYgKGx5c2VkQ291bnQgPj0gdGhpcy5zZWN0b3IubWF4THlzaXNBbGxvd2VkKSB7XG4gICAgICB0aGlzLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgICB0aGlzLnVwZGF0ZUJlc3RTY29yZSgpO1xuICAgICAgdGhpcy5idXM/LmVtaXQoJ2FtYmVyRmxhc2gnLCAnb2ZmJyk7XG4gICAgICB0aGlzLmVtaXRIdWQoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBjb25zdCBoaWphY2tlZENvdW50ID0gdGhpcy5ub2Rlcy5maWx0ZXIoXG4gICAgICAobikgPT4gbi5raW5kID09PSAnY2VsbCcgJiYgKG4uc3RhdGUgPT09ICdoaWphY2tlZCcgfHwgKG4uc3RhdGUgPT09ICdsb2NrZWQnICYmIG4udmlyYWxMb2FkID4gMC4xKSksXG4gICAgKS5sZW5ndGg7XG5cbiAgICBpZiAodGhpcy5icmVhY2hlc1JlbWFpbmluZyA9PT0gMCAmJiBoaWphY2tlZENvdW50ID09PSAwICYmIHRoaXMucm5hUGFja2V0cy5sZW5ndGggPT09IDApIHtcbiAgICAgIC8vIFNlY3RvciBTZWN1cmVkIVxuICAgICAgY29uc3QgaW50YWN0Q2VsbHMgPSB0aGlzLm5vZGVzLmZpbHRlcigobikgPT4gbi5raW5kID09PSAnY2VsbCcgJiYgbi5zdGF0ZSAhPT0gJ2x5c2VkJykubGVuZ3RoO1xuICAgICAgdGhpcy5zY29yZSArPSBpbnRhY3RDZWxscyAqIDEwMCArIDI1MDtcbiAgICAgIHRoaXMudXBkYXRlQmVzdFNjb3JlKCk7XG4gICAgICB0aGlzLmF1ZGlvPy5wbGF5KCdzZWN1cmVkJyk7XG4gICAgICB0aGlzLmJ1cz8uZW1pdCgnYW1iZXJGbGFzaCcsICdzZWN1cmVkJyk7XG5cbiAgICAgIGlmICh0aGlzLnNlY3RvckluZGV4ID49IFNFQ1RPUlMubGVuZ3RoIC0gMSkge1xuICAgICAgICB0aGlzLnNjcmVlbiA9ICd2aWN0b3J5JztcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuc2NyZWVuID0gJ3NlY3Rvcl9jbGVhcic7XG4gICAgICB9XG4gICAgICB0aGlzLmVtaXRIdWQoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUJlc3RTY29yZSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY29yZSA+IHRoaXMuYmVzdFNjb3JlKSB7XG4gICAgICB0aGlzLmJlc3RTY29yZSA9IHRoaXMuc2NvcmU7XG4gICAgICB0aGlzLm9uU2F2ZUJlc3Q/Lih0aGlzLmJlc3RTY29yZSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBtb3ZlUmV0aWNsZShkeDogbnVtYmVyLCBkeTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgY3VyciA9IHRoaXMubm9kZXNbdGhpcy5zZWxlY3RlZE5vZGVJbmRleF07XG4gICAgaWYgKCFjdXJyKSByZXR1cm47XG4gICAgbGV0IGJlc3RJZHggPSB0aGlzLnNlbGVjdGVkTm9kZUluZGV4O1xuICAgIGxldCBiZXN0U2NvcmUgPSBJbmZpbml0eTtcblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy5ub2Rlcy5sZW5ndGg7IGkrKykge1xuICAgICAgaWYgKGkgPT09IHRoaXMuc2VsZWN0ZWROb2RlSW5kZXgpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgbiA9IHRoaXMubm9kZXNbaV07XG4gICAgICBjb25zdCB2eCA9IG4ueCAtIGN1cnIueDtcbiAgICAgIGNvbnN0IHZ5ID0gbi55IC0gY3Vyci55O1xuICAgICAgY29uc3QgZG90ID0gdnggKiBkeCArIHZ5ICogZHk7XG4gICAgICBpZiAoZG90IDw9IDEyKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IHBlcnAgPSBNYXRoLmFicyh2eCAqIGR5IC0gdnkgKiBkeCk7XG4gICAgICBjb25zdCBtZXRyaWMgPSBkb3QgKyBwZXJwICogMS45O1xuICAgICAgaWYgKG1ldHJpYyA8IGJlc3RTY29yZSkge1xuICAgICAgICBiZXN0U2NvcmUgPSBtZXRyaWM7XG4gICAgICAgIGJlc3RJZHggPSBpO1xuICAgICAgfVxuICAgIH1cbiAgICB0aGlzLnNlbGVjdGVkTm9kZUluZGV4ID0gYmVzdElkeDtcbiAgfVxuXG4gIHByaXZhdGUgYWN0aXZhdGVTZWxlY3RlZE5vZGUoKTogdm9pZCB7XG4gICAgLy8gSWYgYW55IHJvZ3VlIGVuenltZSBpcyBjdXJyZW50bHkgYWN0aXZlLCBhbGxvdyBxdWljayBwdXJnZSBpZiBpdCdzIGNsb3NlIHRvIHNlbGVjdGVkIG5vZGVcbiAgICBjb25zdCBub2RlID0gdGhpcy5ub2Rlc1t0aGlzLnNlbGVjdGVkTm9kZUluZGV4XTtcbiAgICBpZiAoIW5vZGUpIHJldHVybjtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMuZW56eW1lcy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3QgcG9zID0gdGhpcy5nZXRFZGdlUG9pbnQodGhpcy5lbnp5bWVzW2ldLmZyb21JZCwgdGhpcy5lbnp5bWVzW2ldLnRvSWQsIHRoaXMuZW56eW1lc1tpXS5wcm9ncmVzcyk7XG4gICAgICBpZiAoUGhhc2VyLk1hdGguRGlzdGFuY2UuQmV0d2Vlbihub2RlLngsIG5vZGUueSwgcG9zLngsIHBvcy55KSA8PSB0aGlzLm5vZGVEaXNwbGF5U2l6ZSAqIDEuMjUpIHtcbiAgICAgICAgdGhpcy5wdXJnZUVuenltZShpLCBwb3MueCwgcG9zLnkpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIHRoaXMuaW50ZXJhY3RXaXRoTm9kZShub2RlKTtcbiAgfVxuXG4gIHByaXZhdGUgcG9sbEdhbWVwYWQoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLmdhbWVwYWRDb29sZG93biA+IDApIHRoaXMuZ2FtZXBhZENvb2xkb3duIC09IGR0O1xuICAgIGNvbnN0IHBhZHMgPSBuYXZpZ2F0b3IuZ2V0R2FtZXBhZHM/LigpO1xuICAgIGlmICghcGFkcykgcmV0dXJuO1xuICAgIGNvbnN0IHBhZCA9IHBhZHNbMF07XG4gICAgaWYgKCFwYWQgfHwgdGhpcy5nYW1lcGFkQ29vbGRvd24gPiAwKSByZXR1cm47XG5cbiAgICBjb25zdCBheCA9IHBhZC5heGVzWzBdID8/IDA7XG4gICAgY29uc3QgYXkgPSBwYWQuYXhlc1sxXSA/PyAwO1xuICAgIGNvbnN0IGRMZWZ0ID0gcGFkLmJ1dHRvbnNbMTRdPy5wcmVzc2VkIHx8IGF4IDwgLTAuNTtcbiAgICBjb25zdCBkUmlnaHQgPSBwYWQuYnV0dG9uc1sxNV0/LnByZXNzZWQgfHwgYXggPiAwLjU7XG4gICAgY29uc3QgZFVwID0gcGFkLmJ1dHRvbnNbMTJdPy5wcmVzc2VkIHx8IGF5IDwgLTAuNTtcbiAgICBjb25zdCBkRG93biA9IHBhZC5idXR0b25zWzEzXT8ucHJlc3NlZCB8fCBheSA+IDAuNTtcblxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICBpZiAoZExlZnQpIHtcbiAgICAgICAgdGhpcy5tb3ZlUmV0aWNsZSgtMSwgMCk7XG4gICAgICAgIHRoaXMuZ2FtZXBhZENvb2xkb3duID0gMC4yO1xuICAgICAgfSBlbHNlIGlmIChkUmlnaHQpIHtcbiAgICAgICAgdGhpcy5tb3ZlUmV0aWNsZSgxLCAwKTtcbiAgICAgICAgdGhpcy5nYW1lcGFkQ29vbGRvd24gPSAwLjI7XG4gICAgICB9IGVsc2UgaWYgKGRVcCkge1xuICAgICAgICB0aGlzLm1vdmVSZXRpY2xlKDAsIC0xKTtcbiAgICAgICAgdGhpcy5nYW1lcGFkQ29vbGRvd24gPSAwLjI7XG4gICAgICB9IGVsc2UgaWYgKGREb3duKSB7XG4gICAgICAgIHRoaXMubW92ZVJldGljbGUoMCwgMSk7XG4gICAgICAgIHRoaXMuZ2FtZXBhZENvb2xkb3duID0gMC4yO1xuICAgICAgfSBlbHNlIGlmIChwYWQuYnV0dG9uc1swXT8ucHJlc3NlZCkge1xuICAgICAgICB0aGlzLmFjdGl2YXRlU2VsZWN0ZWROb2RlKCk7XG4gICAgICAgIHRoaXMuZ2FtZXBhZENvb2xkb3duID0gMC4yNTtcbiAgICAgIH0gZWxzZSBpZiAocGFkLmJ1dHRvbnNbMl0/LnByZXNzZWQgfHwgcGFkLmJ1dHRvbnNbM10/LnByZXNzZWQpIHtcbiAgICAgICAgdGhpcy50cmlnZ2VyT3ZlcmRyaXZlQWxhcm0oKTtcbiAgICAgICAgdGhpcy5nYW1lcGFkQ29vbGRvd24gPSAwLjM1O1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScgJiYgcGFkLmJ1dHRvbnNbMF0/LnByZXNzZWQpIHtcbiAgICAgIHRoaXMuc3RhcnRNaXNzaW9uKCk7XG4gICAgICB0aGlzLmdhbWVwYWRDb29sZG93biA9IDAuNDtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGdldEVkZ2VQb2ludChmcm9tSWQ6IHN0cmluZywgdG9JZDogc3RyaW5nLCBwcm9ncmVzczogbnVtYmVyKTogeyB4OiBudW1iZXI7IHk6IG51bWJlcjsgYW5nbGU6IG51bWJlciB9IHtcbiAgICBjb25zdCBhID0gdGhpcy5ub2RlTWFwLmdldChmcm9tSWQpO1xuICAgIGNvbnN0IGIgPSB0aGlzLm5vZGVNYXAuZ2V0KHRvSWQpO1xuICAgIGlmICghYSB8fCAhYikgcmV0dXJuIHsgeDogMCwgeTogMCwgYW5nbGU6IDAgfTtcbiAgICByZXR1cm4ge1xuICAgICAgeDogUGhhc2VyLk1hdGguTGluZWFyKGEueCwgYi54LCBwcm9ncmVzcyksXG4gICAgICB5OiBQaGFzZXIuTWF0aC5MaW5lYXIoYS55LCBiLnksIHByb2dyZXNzKSxcbiAgICAgIGFuZ2xlOiBNYXRoLmF0YW4yKGIueSAtIGEueSwgYi54IC0gYS54KSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJGcmFtZSgpOiB2b2lkIHtcbiAgICB0aGlzLmNvbnZleW9yR2Z4LmNsZWFyKCk7XG4gICAgdGhpcy5vdmVybGF5R2Z4LmNsZWFyKCk7XG4gICAgdGhpcy5meEdmeC5jbGVhcigpO1xuXG4gICAgLy8gMS4gRHJhdyBQcm90ZWluLVN5bnRoZXNpcyBDb252ZXlvciBUcmFja3NcbiAgICBmb3IgKGNvbnN0IGUgb2YgdGhpcy5lZGdlcykge1xuICAgICAgY29uc3QgYSA9IHRoaXMubm9kZU1hcC5nZXQoZS5mcm9tKTtcbiAgICAgIGNvbnN0IGIgPSB0aGlzLm5vZGVNYXAuZ2V0KGUudG8pO1xuICAgICAgaWYgKCFhIHx8ICFiKSBjb250aW51ZTtcblxuICAgICAgY29uc3QgaXNMeXNlZCA9IGEuc3RhdGUgPT09ICdseXNlZCcgfHwgYi5zdGF0ZSA9PT0gJ2x5c2VkJztcbiAgICAgIGNvbnN0IGlzSGlqYWNrZWQgPSBhLnN0YXRlID09PSAnaGlqYWNrZWQnIHx8IGIuc3RhdGUgPT09ICdoaWphY2tlZCc7XG4gICAgICBjb25zdCBpc0xvY2tlZCA9IGEuc3RhdGUgPT09ICdsb2NrZWQnIHx8IGIuc3RhdGUgPT09ICdsb2NrZWQnO1xuXG4gICAgICBjb25zdCB0cmFja0NvbG9yID0gaXNMeXNlZFxuICAgICAgICA/IDB4M2I0NDU3XG4gICAgICAgIDogaXNIaWphY2tlZFxuICAgICAgICAgID8gMHhmZjJlODhcbiAgICAgICAgICA6IGlzTG9ja2VkXG4gICAgICAgICAgICA/IDB4ZmZiODMwXG4gICAgICAgICAgICA6IDB4MjZkOGZmO1xuXG4gICAgICAvLyBPdXRlciBpbmR1c3RyaWFsIGNvbmR1aXQgYmVkXG4gICAgICB0aGlzLmNvbnZleW9yR2Z4LmxpbmVTdHlsZSgxMCwgMHgwYjE2MjgsIDAuODgpO1xuICAgICAgdGhpcy5jb252ZXlvckdmeC5iZWdpblBhdGgoKTtcbiAgICAgIHRoaXMuY29udmV5b3JHZngubW92ZVRvKGEueCwgYS55KTtcbiAgICAgIHRoaXMuY29udmV5b3JHZngubGluZVRvKGIueCwgYi55KTtcbiAgICAgIHRoaXMuY29udmV5b3JHZnguc3Ryb2tlUGF0aCgpO1xuXG4gICAgICAvLyBHbG93aW5nIG5lb24gY29yZSByYWlsXG4gICAgICB0aGlzLmNvbnZleW9yR2Z4LmxpbmVTdHlsZSgyLjUsIHRyYWNrQ29sb3IsIGlzTHlzZWQgPyAwLjI1IDogMC42NSk7XG4gICAgICB0aGlzLmNvbnZleW9yR2Z4LmJlZ2luUGF0aCgpO1xuICAgICAgdGhpcy5jb252ZXlvckdmeC5tb3ZlVG8oYS54LCBhLnkpO1xuICAgICAgdGhpcy5jb252ZXlvckdmeC5saW5lVG8oYi54LCBiLnkpO1xuICAgICAgdGhpcy5jb252ZXlvckdmeC5zdHJva2VQYXRoKCk7XG5cbiAgICAgIC8vIFB1bHNpbmcgcmlib3NvbWUgY29udmV5b3IgYmVhZHMgbW92aW5nIGFsb25nIHRyYWNrXG4gICAgICBpZiAoIWlzTHlzZWQpIHtcbiAgICAgICAgY29uc3Qgc3BlZWQgPSBpc0xvY2tlZCA/IDAuMTIgOiBpc0hpamFja2VkID8gMC41NSA6IDAuMztcbiAgICAgICAgY29uc3QgYmVhZENvdW50ID0gMztcbiAgICAgICAgZm9yIChsZXQgayA9IDA7IGsgPCBiZWFkQ291bnQ7IGsrKykge1xuICAgICAgICAgIGNvbnN0IHQgPSAodGhpcy5lbGFwc2VkVGltZSAqIHNwZWVkICsgayAvIGJlYWRDb3VudCkgJSAxO1xuICAgICAgICAgIGNvbnN0IGJ4ID0gUGhhc2VyLk1hdGguTGluZWFyKGEueCwgYi54LCB0KTtcbiAgICAgICAgICBjb25zdCBieSA9IFBoYXNlci5NYXRoLkxpbmVhcihhLnksIGIueSwgdCk7XG4gICAgICAgICAgdGhpcy5jb252ZXlvckdmeC5maWxsU3R5bGUodHJhY2tDb2xvciwgMC44NSk7XG4gICAgICAgICAgdGhpcy5jb252ZXlvckdmeC5maWxsQ2lyY2xlKGJ4LCBieSwgMy4yKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDIuIFN5bmMgTm9kZSBTcHJpdGVzICYgRHJhdyBTdGF0dXMgQXJjcyAvIExhYmVsc1xuICAgIGNvbnN0IHJPdXRlciA9IHRoaXMubm9kZURpc3BsYXlTaXplICogMC41MztcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMubm9kZXMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IG5vZGUgPSB0aGlzLm5vZGVzW2ldO1xuICAgICAgY29uc3Qgc3ByaXRlID0gdGhpcy5ub2RlU3ByaXRlcy5nZXQobm9kZS5pZCk7XG4gICAgICBjb25zdCBsYWJlbCA9IHRoaXMubm9kZUxhYmVscy5nZXQobm9kZS5pZCk7XG5cbiAgICAgIGlmIChzcHJpdGUpIHtcbiAgICAgICAgaWYgKG5vZGUua2luZCA9PT0gJ2NlbGwnKSB7XG4gICAgICAgICAgY29uc3QgZnJhbWUgPVxuICAgICAgICAgICAgbm9kZS5zdGF0ZSA9PT0gJ2hlYWx0aHknXG4gICAgICAgICAgICAgID8gMFxuICAgICAgICAgICAgICA6IG5vZGUuc3RhdGUgPT09ICdoaWphY2tlZCdcbiAgICAgICAgICAgICAgICA/IDFcbiAgICAgICAgICAgICAgICA6IG5vZGUuc3RhdGUgPT09ICdsb2NrZWQnXG4gICAgICAgICAgICAgICAgICA/IDJcbiAgICAgICAgICAgICAgICAgIDogMztcbiAgICAgICAgICBzcHJpdGUuc2V0RnJhbWUoZnJhbWUpO1xuICAgICAgICAgIGNvbnN0IHB1bHNlID1cbiAgICAgICAgICAgIG5vZGUuc3RhdGUgPT09ICdoaWphY2tlZCdcbiAgICAgICAgICAgICAgPyAxICsgTWF0aC5zaW4odGhpcy5lbGFwc2VkVGltZSAqIDcgKyBub2RlLnB1bHNlUGhhc2UpICogMC4wNTVcbiAgICAgICAgICAgICAgOiAxICsgTWF0aC5zaW4odGhpcy5lbGFwc2VkVGltZSAqIDIuMiArIG5vZGUucHVsc2VQaGFzZSkgKiAwLjAyO1xuICAgICAgICAgIGNvbnN0IGJhc2VTaXplID0gdGhpcy5ub2RlRGlzcGxheVNpemUgKiAxLjkyICogcHVsc2U7XG4gICAgICAgICAgc3ByaXRlLnNldERpc3BsYXlTaXplKGJhc2VTaXplLCBiYXNlU2l6ZSk7XG4gICAgICAgIH0gZWxzZSBpZiAobm9kZS5raW5kID09PSAnc2VjdXJpdHknKSB7XG4gICAgICAgICAgc3ByaXRlLnNldEZyYW1lKG5vZGUuamFtbWVkID8gMSA6IDApO1xuICAgICAgICAgIHNwcml0ZS5zZXRSb3RhdGlvbihub2RlLmphbW1lZCA/IDAgOiB0aGlzLmVsYXBzZWRUaW1lICogMC4yOCk7XG4gICAgICAgIH0gZWxzZSBpZiAobm9kZS5raW5kID09PSAncmVjZXB0b3InKSB7XG4gICAgICAgICAgc3ByaXRlLnNldFJvdGF0aW9uKG5vZGUuc2VhbFRpbWVyID4gMCA/IDAgOiAtdGhpcy5lbGFwc2VkVGltZSAqIDAuNDUpO1xuICAgICAgICAgIGlmIChub2RlLnNlYWxUaW1lciA+IDApIHtcbiAgICAgICAgICAgIHNwcml0ZS5zZXRUaW50KDB4NjRmMGZmKTtcbiAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgc3ByaXRlLmNsZWFyVGludCgpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICAvLyBEcmF3IGNyaXNwIGNpcmN1bGFyIG1ldGVycyBhcm91bmQgbm9kZXNcbiAgICAgIGlmIChub2RlLmtpbmQgPT09ICdjZWxsJykge1xuICAgICAgICBpZiAobm9kZS5zdGF0ZSA9PT0gJ2hpamFja2VkJyAmJiBub2RlLnZpcmFsTG9hZCA+IDApIHtcbiAgICAgICAgICBjb25zdCBmcmFjID0gUGhhc2VyLk1hdGguQ2xhbXAobm9kZS52aXJhbExvYWQgLyAxMDAsIDAsIDEpO1xuICAgICAgICAgIHRoaXMub3ZlcmxheUdmeC5saW5lU3R5bGUoNC41LCAweGZmMmU4OCwgMC45NSk7XG4gICAgICAgICAgdGhpcy5vdmVybGF5R2Z4LmJlZ2luUGF0aCgpO1xuICAgICAgICAgIHRoaXMub3ZlcmxheUdmeC5hcmMoXG4gICAgICAgICAgICBub2RlLngsXG4gICAgICAgICAgICBub2RlLnksXG4gICAgICAgICAgICByT3V0ZXIsXG4gICAgICAgICAgICAtTWF0aC5QSSAvIDIsXG4gICAgICAgICAgICAtTWF0aC5QSSAvIDIgKyBNYXRoLlBJICogMiAqIGZyYWMsXG4gICAgICAgICAgICBmYWxzZSxcbiAgICAgICAgICApO1xuICAgICAgICAgIHRoaXMub3ZlcmxheUdmeC5zdHJva2VQYXRoKCk7XG5cbiAgICAgICAgICBpZiAobm9kZS52aXJhbExvYWQgPj0gNjUpIHtcbiAgICAgICAgICAgIGNvbnN0IHdhcm5BbHBoYSA9IDAuMzUgKyAwLjU1ICogTWF0aC5hYnMoTWF0aC5zaW4odGhpcy5lbGFwc2VkVGltZSAqIDkpKTtcbiAgICAgICAgICAgIHRoaXMub3ZlcmxheUdmeC5saW5lU3R5bGUoMi41LCAweGZmNWE4Ziwgd2FybkFscGhhKTtcbiAgICAgICAgICAgIHRoaXMub3ZlcmxheUdmeC5zdHJva2VDaXJjbGUobm9kZS54LCBub2RlLnksIHJPdXRlciArIDYpO1xuICAgICAgICAgIH1cbiAgICAgICAgICBsYWJlbD8uc2V0VGV4dChgJHtNYXRoLnJvdW5kKG5vZGUudmlyYWxMb2FkKX0lYCkuc2V0Q29sb3IoJyNmZjdiYjQnKTtcbiAgICAgICAgfSBlbHNlIGlmIChub2RlLnN0YXRlID09PSAnbG9ja2VkJykge1xuICAgICAgICAgIGNvbnN0IGZyYWMgPSBQaGFzZXIuTWF0aC5DbGFtcChub2RlLmxvY2tUaW1lciAvIG5vZGUubG9ja0R1cmF0aW9uLCAwLCAxKTtcbiAgICAgICAgICB0aGlzLm92ZXJsYXlHZngubGluZVN0eWxlKDQuNSwgMHhmZmI4MzAsIDAuOTUpO1xuICAgICAgICAgIHRoaXMub3ZlcmxheUdmeC5iZWdpblBhdGgoKTtcbiAgICAgICAgICB0aGlzLm92ZXJsYXlHZnguYXJjKFxuICAgICAgICAgICAgbm9kZS54LFxuICAgICAgICAgICAgbm9kZS55LFxuICAgICAgICAgICAgck91dGVyLFxuICAgICAgICAgICAgLU1hdGguUEkgLyAyLFxuICAgICAgICAgICAgLU1hdGguUEkgLyAyICsgTWF0aC5QSSAqIDIgKiBmcmFjLFxuICAgICAgICAgICAgZmFsc2UsXG4gICAgICAgICAgKTtcbiAgICAgICAgICB0aGlzLm92ZXJsYXlHZnguc3Ryb2tlUGF0aCgpO1xuICAgICAgICAgIGxhYmVsXG4gICAgICAgICAgICA/LnNldFRleHQobm9kZS52aXJhbExvYWQgPiAwLjUgPyBgU1RBUlZJTkcgJHtNYXRoLnJvdW5kKG5vZGUudmlyYWxMb2FkKX0lYCA6ICdMT0NLRUQnKVxuICAgICAgICAgICAgLnNldENvbG9yKCcjZmZkNDY2Jyk7XG4gICAgICAgIH0gZWxzZSBpZiAobm9kZS5zdGF0ZSA9PT0gJ2x5c2VkJykge1xuICAgICAgICAgIGxhYmVsPy5zZXRUZXh0KCdMWVNFRCcpLnNldENvbG9yKCcjN2I4ODllJyk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgbGFiZWw/LnNldFRleHQoJycpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKG5vZGUua2luZCA9PT0gJ3NlY3VyaXR5Jykge1xuICAgICAgICBpZiAobm9kZS5qYW1tZWQpIHtcbiAgICAgICAgICBjb25zdCBhID0gMC40NSArIDAuNSAqIE1hdGguYWJzKE1hdGguc2luKHRoaXMuZWxhcHNlZFRpbWUgKiA4KSk7XG4gICAgICAgICAgdGhpcy5vdmVybGF5R2Z4LmxpbmVTdHlsZSgzLjUsIDB4N2JmZjNhLCBhKTtcbiAgICAgICAgICB0aGlzLm92ZXJsYXlHZnguc3Ryb2tlQ2lyY2xlKG5vZGUueCwgbm9kZS55LCByT3V0ZXIgKyAzKTtcbiAgICAgICAgICBsYWJlbD8uc2V0VGV4dCgnSkFNTUVEIScpLnNldENvbG9yKCcjYTZmZjZiJyk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdGhpcy5vdmVybGF5R2Z4LmxpbmVTdHlsZSgxLjgsIDB4ZmZiODMwLCAwLjQ1KTtcbiAgICAgICAgICB0aGlzLm92ZXJsYXlHZnguc3Ryb2tlQ2lyY2xlKG5vZGUueCwgbm9kZS55LCByT3V0ZXIgKyAyKTtcbiAgICAgICAgICBsYWJlbD8uc2V0VGV4dCgnUkVMQVknKS5zZXRDb2xvcignI2ZmZDQ2NicpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKG5vZGUua2luZCA9PT0gJ3JlY2VwdG9yJykge1xuICAgICAgICBpZiAobm9kZS5zZWFsVGltZXIgPiAwKSB7XG4gICAgICAgICAgY29uc3QgZnJhYyA9IFBoYXNlci5NYXRoLkNsYW1wKG5vZGUuc2VhbFRpbWVyIC8gbm9kZS5zZWFsRHVyYXRpb24sIDAsIDEpO1xuICAgICAgICAgIHRoaXMub3ZlcmxheUdmeC5saW5lU3R5bGUoNCwgMHgzOGU4ZmYsIDAuOTUpO1xuICAgICAgICAgIHRoaXMub3ZlcmxheUdmeC5iZWdpblBhdGgoKTtcbiAgICAgICAgICB0aGlzLm92ZXJsYXlHZnguYXJjKFxuICAgICAgICAgICAgbm9kZS54LFxuICAgICAgICAgICAgbm9kZS55LFxuICAgICAgICAgICAgck91dGVyICogMC45MixcbiAgICAgICAgICAgIC1NYXRoLlBJIC8gMixcbiAgICAgICAgICAgIC1NYXRoLlBJIC8gMiArIE1hdGguUEkgKiAyICogZnJhYyxcbiAgICAgICAgICAgIGZhbHNlLFxuICAgICAgICAgICk7XG4gICAgICAgICAgdGhpcy5vdmVybGF5R2Z4LnN0cm9rZVBhdGgoKTtcbiAgICAgICAgICBsYWJlbD8uc2V0VGV4dCgnU0VBTEVEJykuc2V0Q29sb3IoJyM2Y2YyZmYnKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBjb25zdCBhID0gMC4zNSArIDAuNCAqIE1hdGguYWJzKE1hdGguc2luKHRoaXMuZWxhcHNlZFRpbWUgKiA0KSk7XG4gICAgICAgICAgdGhpcy5vdmVybGF5R2Z4LmxpbmVTdHlsZSgyLCAweGZmMmU4OCwgYSk7XG4gICAgICAgICAgdGhpcy5vdmVybGF5R2Z4LnN0cm9rZUNpcmNsZShub2RlLngsIG5vZGUueSwgck91dGVyICogMC45Mik7XG4gICAgICAgICAgbGFiZWw/LnNldFRleHQoJ1JFQ0VQVE9SJykuc2V0Q29sb3IoJyNmZjhlYzAnKTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICAvLyBLZXlib2FyZC9HYW1lcGFkIFRhY3RpY2FsIFJldGljbGVcbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmIGkgPT09IHRoaXMuc2VsZWN0ZWROb2RlSW5kZXgpIHtcbiAgICAgICAgY29uc3QgcGFkID0gck91dGVyICsgOCArIE1hdGguc2luKHRoaXMucmV0aWNsZVB1bHNlKSAqIDIuNTtcbiAgICAgICAgdGhpcy5vdmVybGF5R2Z4LmxpbmVTdHlsZSgyLCAweDM4ZThmZiwgMC41NSk7XG4gICAgICAgIHRoaXMub3ZlcmxheUdmeC5zdHJva2VDaXJjbGUobm9kZS54LCBub2RlLnksIHBhZCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gMy4gUG9zaXRpb24gUk5BIFBhY2tldHMgJiBSb2d1ZSBFbnp5bWVzXG4gICAgZm9yIChjb25zdCBwa3Qgb2YgdGhpcy5ybmFQYWNrZXRzKSB7XG4gICAgICBjb25zdCBzcHJpdGUgPSB0aGlzLnJuYVNwcml0ZXMuZ2V0KHBrdC5pZCk7XG4gICAgICBpZiAoIXNwcml0ZSkgY29udGludWU7XG4gICAgICBjb25zdCBwb3MgPSB0aGlzLmdldEVkZ2VQb2ludChwa3QuZnJvbUlkLCBwa3QudG9JZCwgcGt0LnByb2dyZXNzKTtcbiAgICAgIGNvbnN0IHBlcnAgPSBNYXRoLnNpbih0aGlzLmVsYXBzZWRUaW1lICogMTQgKyBwa3QuaWQpICogNC41O1xuICAgICAgY29uc3QgbnggPSAtTWF0aC5zaW4ocG9zLmFuZ2xlKSAqIHBlcnA7XG4gICAgICBjb25zdCBueSA9IE1hdGguY29zKHBvcy5hbmdsZSkgKiBwZXJwO1xuICAgICAgc3ByaXRlLnNldFBvc2l0aW9uKHBvcy54ICsgbngsIHBvcy55ICsgbnkpLnNldFJvdGF0aW9uKHBvcy5hbmdsZSk7XG5cbiAgICAgIC8vIE5lb24gbWFnZW50YSBhdXJhIGJlaGluZCBSTkEgc3RyYW5kXG4gICAgICB0aGlzLmZ4R2Z4LmZpbGxTdHlsZSgweGZmMmU4OCwgMC4yNSk7XG4gICAgICB0aGlzLmZ4R2Z4LmZpbGxDaXJjbGUocG9zLnggKyBueCwgcG9zLnkgKyBueSwgMTQpO1xuICAgIH1cblxuICAgIGZvciAoY29uc3QgZW56IG9mIHRoaXMuZW56eW1lcykge1xuICAgICAgY29uc3Qgc3ByaXRlID0gdGhpcy5lbnp5bWVTcHJpdGVzLmdldChlbnouaWQpO1xuICAgICAgaWYgKCFzcHJpdGUpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgcG9zID0gdGhpcy5nZXRFZGdlUG9pbnQoZW56LmZyb21JZCwgZW56LnRvSWQsIGVuei5wcm9ncmVzcyk7XG4gICAgICBjb25zdCBqaXR0ZXIgPSBNYXRoLnNpbihlbnoud29iYmxlUGhhc2UpICogMC4xNDtcbiAgICAgIHNwcml0ZS5zZXRQb3NpdGlvbihwb3MueCwgcG9zLnkpLnNldFJvdGF0aW9uKHBvcy5hbmdsZSArIGppdHRlcik7XG5cbiAgICAgIC8vIFRveGljIGxpbWUgZ2xpdGNoIGhhbG9cbiAgICAgIHRoaXMuZnhHZngubGluZVN0eWxlKDIsIDB4N2JmZjNhLCAwLjcyKTtcbiAgICAgIHRoaXMuZnhHZnguc3Ryb2tlQ2lyY2xlKHBvcy54LCBwb3MueSwgdGhpcy5ub2RlRGlzcGxheVNpemUgKiAwLjM0KTtcbiAgICB9XG5cbiAgICAvLyA0LiBEcmF3IEludGVyZmVyb24gQmVhbXMgJiBTaG9ja3dhdmUgUmluZ3NcbiAgICBmb3IgKGNvbnN0IGIgb2YgdGhpcy5iZWFtcykge1xuICAgICAgY29uc3QgYWxwaGEgPSBQaGFzZXIuTWF0aC5DbGFtcChiLmxpZmUgLyBiLm1heExpZmUsIDAsIDEpO1xuICAgICAgdGhpcy5meEdmeC5saW5lU3R5bGUoMTIgKiBhbHBoYSwgYi5jb2xvciwgYWxwaGEgKiAwLjI4KTtcbiAgICAgIHRoaXMuZnhHZnguYmVnaW5QYXRoKCk7XG4gICAgICB0aGlzLmZ4R2Z4Lm1vdmVUbyhiLngxLCBiLnkxKTtcbiAgICAgIHRoaXMuZnhHZngubGluZVRvKGIueDIsIGIueTIpO1xuICAgICAgdGhpcy5meEdmeC5zdHJva2VQYXRoKCk7XG5cbiAgICAgIHRoaXMuZnhHZngubGluZVN0eWxlKDQgKiBhbHBoYSwgMHhmZmZmZmYsIGFscGhhICogMC45NSk7XG4gICAgICB0aGlzLmZ4R2Z4LmJlZ2luUGF0aCgpO1xuICAgICAgdGhpcy5meEdmeC5tb3ZlVG8oYi54MSwgYi55MSk7XG4gICAgICB0aGlzLmZ4R2Z4LmxpbmVUbyhiLngyLCBiLnkyKTtcbiAgICAgIHRoaXMuZnhHZnguc3Ryb2tlUGF0aCgpO1xuICAgIH1cblxuICAgIGZvciAoY29uc3QgcmluZyBvZiB0aGlzLnJpbmdzKSB7XG4gICAgICBjb25zdCBhbHBoYSA9IFBoYXNlci5NYXRoLkNsYW1wKHJpbmcubGlmZSAvIHJpbmcubWF4TGlmZSwgMCwgMSk7XG4gICAgICB0aGlzLmZ4R2Z4LmxpbmVTdHlsZSgzLjUgKiBhbHBoYSwgcmluZy5jb2xvciwgYWxwaGEgKiAwLjkpO1xuICAgICAgdGhpcy5meEdmeC5zdHJva2VDaXJjbGUocmluZy54LCByaW5nLnksIHJpbmcucmFkaXVzKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGVtaXRIdWQoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmJ1cyB8fCAhdGhpcy5zZWN0b3IpIHJldHVybjtcbiAgICBjb25zdCBjZWxscyA9IHRoaXMubm9kZXMuZmlsdGVyKChuKSA9PiBuLmtpbmQgPT09ICdjZWxsJyk7XG4gICAgbGV0IHBlYWtWaXJhbCA9IDA7XG4gICAgbGV0IGhpamFja2VkQ291bnQgPSAwO1xuICAgIGxldCBsb2NrZWRDb3VudCA9IDA7XG4gICAgbGV0IGx5c2VkQ291bnQgPSAwO1xuXG4gICAgZm9yIChjb25zdCBjIG9mIGNlbGxzKSB7XG4gICAgICBpZiAoYy5zdGF0ZSA9PT0gJ2hpamFja2VkJykge1xuICAgICAgICBoaWphY2tlZENvdW50Kys7XG4gICAgICAgIGlmIChjLnZpcmFsTG9hZCA+IHBlYWtWaXJhbCkgcGVha1ZpcmFsID0gYy52aXJhbExvYWQ7XG4gICAgICB9IGVsc2UgaWYgKGMuc3RhdGUgPT09ICdsb2NrZWQnKSB7XG4gICAgICAgIGxvY2tlZENvdW50Kys7XG4gICAgICAgIGlmIChjLnZpcmFsTG9hZCA+IHBlYWtWaXJhbCkgcGVha1ZpcmFsID0gYy52aXJhbExvYWQ7XG4gICAgICB9IGVsc2UgaWYgKGMuc3RhdGUgPT09ICdseXNlZCcpIHtcbiAgICAgICAgbHlzZWRDb3VudCsrO1xuICAgICAgfVxuICAgIH1cblxuICAgIGNvbnN0IHNuYXA6IEh1ZFNuYXBzaG90ID0ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIHNlY3RvckluZGV4OiB0aGlzLnNlY3RvckluZGV4LFxuICAgICAgdG90YWxTZWN0b3JzOiBTRUNUT1JTLmxlbmd0aCxcbiAgICAgIHNlY3Rvck5hbWU6IHRoaXMuc2VjdG9yLm5hbWUsXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIGJlc3RTY29yZTogdGhpcy5iZXN0U2NvcmUsXG4gICAgICBpZm5FbmVyZ3k6IHRoaXMuaWZuRW5lcmd5LFxuICAgICAgbWF4SWZuRW5lcmd5OiBNQVhfSUZOLFxuICAgICAgcGVha1ZpcmFsTG9hZDogcGVha1ZpcmFsLFxuICAgICAgaGlqYWNrZWRDb3VudCxcbiAgICAgIGxvY2tlZENvdW50LFxuICAgICAgbHlzZWRDb3VudCxcbiAgICAgIG1heEx5c2lzQWxsb3dlZDogdGhpcy5zZWN0b3IubWF4THlzaXNBbGxvd2VkLFxuICAgICAgaW50YWN0Q2VsbHM6IGNlbGxzLmxlbmd0aCAtIGx5c2VkQ291bnQsXG4gICAgICB0b3RhbENlbGxzOiBjZWxscy5sZW5ndGgsXG4gICAgICBicmVhY2hlc1JlbWFpbmluZzogdGhpcy5icmVhY2hlc1JlbWFpbmluZyxcbiAgICAgIGFjdGl2ZVRocmVhdHM6IGhpamFja2VkQ291bnQgKyB0aGlzLnJuYVBhY2tldHMubGVuZ3RoICsgdGhpcy5lbnp5bWVzLmxlbmd0aCxcbiAgICAgIGFsYXJtUmVhZHk6IHRoaXMuaWZuRW5lcmd5ID49IEFMQVJNX0NPU1QgJiYgdGhpcy5hbGFybUFjdGl2ZVNlYyA8PSAwLFxuICAgICAgYWxhcm1BY3RpdmVTZWM6IHRoaXMuYWxhcm1BY3RpdmVTZWMsXG4gICAgICBtdXRlZDogdGhpcy5hdWRpbz8uaXNNdXRlZCgpID8/IGZhbHNlLFxuICAgIH07XG5cbiAgICB0aGlzLmJ1cy5lbWl0KCdodWQnLCBzbmFwKTtcbiAgfVxufVxuIiwgImltcG9ydCB7IFNlY3RvckNvbmZpZyB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgU0VDVE9SUzogU2VjdG9yQ29uZmlnW10gPSBbXG4gIHtcbiAgICBpbmRleDogMCxcbiAgICBuYW1lOiAnTWVtYnJhbmUgRW50cnknLFxuICAgIHN1YnRpdGxlOiAnRmlyc3QgUk5BIGJyZWFjaCBkZXRlY3RlZCBhdCB0aGUgb3V0ZXIgbGlwaWQgZ2F0ZS4nLFxuICAgIHRvdGFsQnJlYWNoZXM6IDUsXG4gICAgYnJlYWNoSW50ZXJ2YWxTZWM6IDYuMixcbiAgICB2aXJhbEdyb3dSYXRlOiA2LjIsXG4gICAgdmlyYWxTcHJlYWRDb29sZG93bjogOC41LFxuICAgIHJuYVNwZWVkOiAwLjI1LFxuICAgIGVuenltZUludGVydmFsU2VjOiAxMS4wLFxuICAgIGVuenltZVNwZWVkOiAwLjIxLFxuICAgIG1heEx5c2lzQWxsb3dlZDogMyxcbiAgICBzdGFydElmbjogNzUsXG4gICAgbm9kZXM6IFtcbiAgICAgIHsgaWQ6ICdSMScsIGtpbmQ6ICdyZWNlcHRvcicsIG54OiAwLjEsIG55OiAwLjUgfSxcbiAgICAgIHsgaWQ6ICdDMScsIGtpbmQ6ICdjZWxsJywgbng6IDAuMywgbnk6IDAuNSwgc3RhcnRIaWphY2tlZDogdHJ1ZSwgaW5pdGlhbFZpcmFsTG9hZDogMjQgfSxcbiAgICAgIHsgaWQ6ICdDMicsIGtpbmQ6ICdjZWxsJywgbng6IDAuNDgsIG55OiAwLjIyIH0sXG4gICAgICB7IGlkOiAnQzMnLCBraW5kOiAnY2VsbCcsIG54OiAwLjQ4LCBueTogMC43OCB9LFxuICAgICAgeyBpZDogJ1MxJywga2luZDogJ3NlY3VyaXR5Jywgbng6IDAuNTIsIG55OiAwLjUgfSxcbiAgICAgIHsgaWQ6ICdDNCcsIGtpbmQ6ICdjZWxsJywgbng6IDAuNzIsIG55OiAwLjI4IH0sXG4gICAgICB7IGlkOiAnQzUnLCBraW5kOiAnY2VsbCcsIG54OiAwLjcyLCBueTogMC43MiB9LFxuICAgICAgeyBpZDogJ0M2Jywga2luZDogJ2NlbGwnLCBueDogMC45LCBueTogMC41IH0sXG4gICAgXSxcbiAgICBlZGdlczogW1xuICAgICAgeyBmcm9tOiAnUjEnLCB0bzogJ0MxJyB9LFxuICAgICAgeyBmcm9tOiAnQzEnLCB0bzogJ0MyJyB9LFxuICAgICAgeyBmcm9tOiAnQzEnLCB0bzogJ0MzJyB9LFxuICAgICAgeyBmcm9tOiAnQzEnLCB0bzogJ1MxJyB9LFxuICAgICAgeyBmcm9tOiAnQzInLCB0bzogJ1MxJyB9LFxuICAgICAgeyBmcm9tOiAnQzMnLCB0bzogJ1MxJyB9LFxuICAgICAgeyBmcm9tOiAnQzInLCB0bzogJ0M0JyB9LFxuICAgICAgeyBmcm9tOiAnQzMnLCB0bzogJ0M1JyB9LFxuICAgICAgeyBmcm9tOiAnUzEnLCB0bzogJ0M0JyB9LFxuICAgICAgeyBmcm9tOiAnUzEnLCB0bzogJ0M1JyB9LFxuICAgICAgeyBmcm9tOiAnQzQnLCB0bzogJ0M2JyB9LFxuICAgICAgeyBmcm9tOiAnQzUnLCB0bzogJ0M2JyB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpbmRleDogMSxcbiAgICBuYW1lOiAnRW5kb3BsYXNtaWMgSnVuY3Rpb24nLFxuICAgIHN1YnRpdGxlOiAnRHVhbCBlbnRyeSByZWNlcHRvcnMgYWN0aXZlLiBHdWFyZCBib3RoIHNlY3VyaXR5IHJlbGF5cy4nLFxuICAgIHRvdGFsQnJlYWNoZXM6IDcsXG4gICAgYnJlYWNoSW50ZXJ2YWxTZWM6IDUuNCxcbiAgICB2aXJhbEdyb3dSYXRlOiA3LjAsXG4gICAgdmlyYWxTcHJlYWRDb29sZG93bjogNy42LFxuICAgIHJuYVNwZWVkOiAwLjI3LFxuICAgIGVuenltZUludGVydmFsU2VjOiA5LjUsXG4gICAgZW56eW1lU3BlZWQ6IDAuMjMsXG4gICAgbWF4THlzaXNBbGxvd2VkOiAzLFxuICAgIHN0YXJ0SWZuOiA3MCxcbiAgICBub2RlczogW1xuICAgICAgeyBpZDogJ1IxJywga2luZDogJ3JlY2VwdG9yJywgbng6IDAuMDgsIG55OiAwLjI1IH0sXG4gICAgICB7IGlkOiAnUjInLCBraW5kOiAncmVjZXB0b3InLCBueDogMC4wOCwgbnk6IDAuNzUgfSxcbiAgICAgIHsgaWQ6ICdDMScsIGtpbmQ6ICdjZWxsJywgbng6IDAuMjgsIG55OiAwLjI1LCBzdGFydEhpamFja2VkOiB0cnVlLCBpbml0aWFsVmlyYWxMb2FkOiAyMiB9LFxuICAgICAgeyBpZDogJ0MyJywga2luZDogJ2NlbGwnLCBueDogMC4yOCwgbnk6IDAuNzUgfSxcbiAgICAgIHsgaWQ6ICdTMScsIGtpbmQ6ICdzZWN1cml0eScsIG54OiAwLjQ4LCBueTogMC4zMiB9LFxuICAgICAgeyBpZDogJ1MyJywga2luZDogJ3NlY3VyaXR5Jywgbng6IDAuNDgsIG55OiAwLjY4IH0sXG4gICAgICB7IGlkOiAnQzMnLCBraW5kOiAnY2VsbCcsIG54OiAwLjY4LCBueTogMC4xOCB9LFxuICAgICAgeyBpZDogJ0M0Jywga2luZDogJ2NlbGwnLCBueDogMC42OCwgbnk6IDAuNSB9LFxuICAgICAgeyBpZDogJ0M1Jywga2luZDogJ2NlbGwnLCBueDogMC42OCwgbnk6IDAuODIgfSxcbiAgICAgIHsgaWQ6ICdDNicsIGtpbmQ6ICdjZWxsJywgbng6IDAuOSwgbnk6IDAuMzQgfSxcbiAgICAgIHsgaWQ6ICdDNycsIGtpbmQ6ICdjZWxsJywgbng6IDAuOSwgbnk6IDAuNjYgfSxcbiAgICBdLFxuICAgIGVkZ2VzOiBbXG4gICAgICB7IGZyb206ICdSMScsIHRvOiAnQzEnIH0sXG4gICAgICB7IGZyb206ICdSMicsIHRvOiAnQzInIH0sXG4gICAgICB7IGZyb206ICdDMScsIHRvOiAnQzInIH0sXG4gICAgICB7IGZyb206ICdDMScsIHRvOiAnUzEnIH0sXG4gICAgICB7IGZyb206ICdDMicsIHRvOiAnUzInIH0sXG4gICAgICB7IGZyb206ICdTMScsIHRvOiAnUzInIH0sXG4gICAgICB7IGZyb206ICdDMScsIHRvOiAnQzMnIH0sXG4gICAgICB7IGZyb206ICdTMScsIHRvOiAnQzMnIH0sXG4gICAgICB7IGZyb206ICdTMScsIHRvOiAnQzQnIH0sXG4gICAgICB7IGZyb206ICdTMicsIHRvOiAnQzQnIH0sXG4gICAgICB7IGZyb206ICdTMicsIHRvOiAnQzUnIH0sXG4gICAgICB7IGZyb206ICdDMicsIHRvOiAnQzUnIH0sXG4gICAgICB7IGZyb206ICdDMycsIHRvOiAnQzYnIH0sXG4gICAgICB7IGZyb206ICdDNCcsIHRvOiAnQzYnIH0sXG4gICAgICB7IGZyb206ICdDNCcsIHRvOiAnQzcnIH0sXG4gICAgICB7IGZyb206ICdDNScsIHRvOiAnQzcnIH0sXG4gICAgICB7IGZyb206ICdDNicsIHRvOiAnQzcnIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGluZGV4OiAyLFxuICAgIG5hbWU6ICdHb2xnaSBSb3V0ZXInLFxuICAgIHN1YnRpdGxlOiAnQ3Jvc3MtZmFjdG9yeSBjb252ZXlvciByaW5ncyBhY2NlbGVyYXRlIHZpcmFsIGRpc3RyaWJ1dGlvbi4nLFxuICAgIHRvdGFsQnJlYWNoZXM6IDksXG4gICAgYnJlYWNoSW50ZXJ2YWxTZWM6IDQuOCxcbiAgICB2aXJhbEdyb3dSYXRlOiA3LjYsXG4gICAgdmlyYWxTcHJlYWRDb29sZG93bjogNy4wLFxuICAgIHJuYVNwZWVkOiAwLjI5LFxuICAgIGVuenltZUludGVydmFsU2VjOiA4LjUsXG4gICAgZW56eW1lU3BlZWQ6IDAuMjUsXG4gICAgbWF4THlzaXNBbGxvd2VkOiAzLFxuICAgIHN0YXJ0SWZuOiA3MCxcbiAgICBub2RlczogW1xuICAgICAgeyBpZDogJ1IxJywga2luZDogJ3JlY2VwdG9yJywgbng6IDAuMDgsIG55OiAwLjUgfSxcbiAgICAgIHsgaWQ6ICdSMicsIGtpbmQ6ICdyZWNlcHRvcicsIG54OiAwLjkyLCBueTogMC41IH0sXG4gICAgICB7IGlkOiAnQzEnLCBraW5kOiAnY2VsbCcsIG54OiAwLjI0LCBueTogMC4yNiwgc3RhcnRIaWphY2tlZDogdHJ1ZSwgaW5pdGlhbFZpcmFsTG9hZDogMjUgfSxcbiAgICAgIHsgaWQ6ICdDMicsIGtpbmQ6ICdjZWxsJywgbng6IDAuMjQsIG55OiAwLjc0IH0sXG4gICAgICB7IGlkOiAnUzEnLCBraW5kOiAnc2VjdXJpdHknLCBueDogMC4zOCwgbnk6IDAuNSB9LFxuICAgICAgeyBpZDogJ0MzJywga2luZDogJ2NlbGwnLCBueDogMC41LCBueTogMC4xOCB9LFxuICAgICAgeyBpZDogJ0M0Jywga2luZDogJ2NlbGwnLCBueDogMC41LCBueTogMC44MiB9LFxuICAgICAgeyBpZDogJ1MyJywga2luZDogJ3NlY3VyaXR5Jywgbng6IDAuNjIsIG55OiAwLjUgfSxcbiAgICAgIHsgaWQ6ICdDNScsIGtpbmQ6ICdjZWxsJywgbng6IDAuNzYsIG55OiAwLjI2IH0sXG4gICAgICB7IGlkOiAnQzYnLCBraW5kOiAnY2VsbCcsIG54OiAwLjc2LCBueTogMC43NCB9LFxuICAgIF0sXG4gICAgZWRnZXM6IFtcbiAgICAgIHsgZnJvbTogJ1IxJywgdG86ICdDMScgfSxcbiAgICAgIHsgZnJvbTogJ1IxJywgdG86ICdDMicgfSxcbiAgICAgIHsgZnJvbTogJ1IyJywgdG86ICdDNScgfSxcbiAgICAgIHsgZnJvbTogJ1IyJywgdG86ICdDNicgfSxcbiAgICAgIHsgZnJvbTogJ0MxJywgdG86ICdTMScgfSxcbiAgICAgIHsgZnJvbTogJ0MyJywgdG86ICdTMScgfSxcbiAgICAgIHsgZnJvbTogJ0MxJywgdG86ICdDMycgfSxcbiAgICAgIHsgZnJvbTogJ0MyJywgdG86ICdDNCcgfSxcbiAgICAgIHsgZnJvbTogJ1MxJywgdG86ICdDMycgfSxcbiAgICAgIHsgZnJvbTogJ1MxJywgdG86ICdDNCcgfSxcbiAgICAgIHsgZnJvbTogJ1MxJywgdG86ICdTMicgfSxcbiAgICAgIHsgZnJvbTogJ0MzJywgdG86ICdTMicgfSxcbiAgICAgIHsgZnJvbTogJ0M0JywgdG86ICdTMicgfSxcbiAgICAgIHsgZnJvbTogJ0MzJywgdG86ICdDNScgfSxcbiAgICAgIHsgZnJvbTogJ0M0JywgdG86ICdDNicgfSxcbiAgICAgIHsgZnJvbTogJ1MyJywgdG86ICdDNScgfSxcbiAgICAgIHsgZnJvbTogJ1MyJywgdG86ICdDNicgfSxcbiAgICAgIHsgZnJvbTogJ0M1JywgdG86ICdDNicgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaW5kZXg6IDMsXG4gICAgbmFtZTogJ0N5dG9zb2wgQ29yZScsXG4gICAgc3VidGl0bGU6ICdUaHJlZSBvdXRlciBicmVhY2hlcyBvcGVuIHNpbXVsdGFuZW91c2x5LiBLZWVwIHJlbGF5cyB1bmphbW1lZC4nLFxuICAgIHRvdGFsQnJlYWNoZXM6IDExLFxuICAgIGJyZWFjaEludGVydmFsU2VjOiA0LjMsXG4gICAgdmlyYWxHcm93UmF0ZTogOC4yLFxuICAgIHZpcmFsU3ByZWFkQ29vbGRvd246IDYuNCxcbiAgICBybmFTcGVlZDogMC4zMSxcbiAgICBlbnp5bWVJbnRlcnZhbFNlYzogNy41LFxuICAgIGVuenltZVNwZWVkOiAwLjI3LFxuICAgIG1heEx5c2lzQWxsb3dlZDogMyxcbiAgICBzdGFydElmbjogNjgsXG4gICAgbm9kZXM6IFtcbiAgICAgIHsgaWQ6ICdSMScsIGtpbmQ6ICdyZWNlcHRvcicsIG54OiAwLjA4LCBueTogMC4yMiB9LFxuICAgICAgeyBpZDogJ1IyJywga2luZDogJ3JlY2VwdG9yJywgbng6IDAuMDgsIG55OiAwLjc4IH0sXG4gICAgICB7IGlkOiAnUjMnLCBraW5kOiAncmVjZXB0b3InLCBueDogMC45Miwgbnk6IDAuMjIgfSxcbiAgICAgIHsgaWQ6ICdDMScsIGtpbmQ6ICdjZWxsJywgbng6IDAuMjYsIG55OiAwLjIyLCBzdGFydEhpamFja2VkOiB0cnVlLCBpbml0aWFsVmlyYWxMb2FkOiAyNSB9LFxuICAgICAgeyBpZDogJ0MyJywga2luZDogJ2NlbGwnLCBueDogMC4yNiwgbnk6IDAuNSB9LFxuICAgICAgeyBpZDogJ0MzJywga2luZDogJ2NlbGwnLCBueDogMC4yNiwgbnk6IDAuNzggfSxcbiAgICAgIHsgaWQ6ICdTMScsIGtpbmQ6ICdzZWN1cml0eScsIG54OiAwLjQ2LCBueTogMC4yNCB9LFxuICAgICAgeyBpZDogJ0M0Jywga2luZDogJ2NlbGwnLCBueDogMC41LCBueTogMC41NCB9LFxuICAgICAgeyBpZDogJ1MyJywga2luZDogJ3NlY3VyaXR5Jywgbng6IDAuNSwgbnk6IDAuODQgfSxcbiAgICAgIHsgaWQ6ICdDNScsIGtpbmQ6ICdjZWxsJywgbng6IDAuNzIsIG55OiAwLjIyIH0sXG4gICAgICB7IGlkOiAnUzMnLCBraW5kOiAnc2VjdXJpdHknLCBueDogMC43NCwgbnk6IDAuNTQgfSxcbiAgICAgIHsgaWQ6ICdDNicsIGtpbmQ6ICdjZWxsJywgbng6IDAuNzQsIG55OiAwLjgyIH0sXG4gICAgICB7IGlkOiAnQzcnLCBraW5kOiAnY2VsbCcsIG54OiAwLjkyLCBueTogMC42OCB9LFxuICAgIF0sXG4gICAgZWRnZXM6IFtcbiAgICAgIHsgZnJvbTogJ1IxJywgdG86ICdDMScgfSxcbiAgICAgIHsgZnJvbTogJ1IyJywgdG86ICdDMycgfSxcbiAgICAgIHsgZnJvbTogJ1IzJywgdG86ICdDNScgfSxcbiAgICAgIHsgZnJvbTogJ0MxJywgdG86ICdDMicgfSxcbiAgICAgIHsgZnJvbTogJ0MyJywgdG86ICdDMycgfSxcbiAgICAgIHsgZnJvbTogJ0MxJywgdG86ICdTMScgfSxcbiAgICAgIHsgZnJvbTogJ0MyJywgdG86ICdTMScgfSxcbiAgICAgIHsgZnJvbTogJ0MyJywgdG86ICdDNCcgfSxcbiAgICAgIHsgZnJvbTogJ0MzJywgdG86ICdDNCcgfSxcbiAgICAgIHsgZnJvbTogJ0MzJywgdG86ICdTMicgfSxcbiAgICAgIHsgZnJvbTogJ1MxJywgdG86ICdDNCcgfSxcbiAgICAgIHsgZnJvbTogJ1MxJywgdG86ICdDNScgfSxcbiAgICAgIHsgZnJvbTogJ0M0JywgdG86ICdTMicgfSxcbiAgICAgIHsgZnJvbTogJ0M0JywgdG86ICdTMycgfSxcbiAgICAgIHsgZnJvbTogJ1MyJywgdG86ICdDNicgfSxcbiAgICAgIHsgZnJvbTogJ0M1JywgdG86ICdTMycgfSxcbiAgICAgIHsgZnJvbTogJ1MzJywgdG86ICdDNicgfSxcbiAgICAgIHsgZnJvbTogJ1MzJywgdG86ICdDNycgfSxcbiAgICAgIHsgZnJvbTogJ0M2JywgdG86ICdDNycgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaW5kZXg6IDQsXG4gICAgbmFtZTogJ051Y2xldXMgRmlyZXdhbGwnLFxuICAgIHN1YnRpdGxlOiAnRnVsbC1zY2FsZSB2aXJhbCBhc3NhdWx0IG9uIHRoZSBjZW50cmFsIGdlbm9tZSBwZXJpbWV0ZXIuJyxcbiAgICB0b3RhbEJyZWFjaGVzOiAxNCxcbiAgICBicmVhY2hJbnRlcnZhbFNlYzogMy44LFxuICAgIHZpcmFsR3Jvd1JhdGU6IDguOCxcbiAgICB2aXJhbFNwcmVhZENvb2xkb3duOiA1LjksXG4gICAgcm5hU3BlZWQ6IDAuMzMsXG4gICAgZW56eW1lSW50ZXJ2YWxTZWM6IDYuOCxcbiAgICBlbnp5bWVTcGVlZDogMC4yOSxcbiAgICBtYXhMeXNpc0FsbG93ZWQ6IDQsXG4gICAgc3RhcnRJZm46IDc1LFxuICAgIG5vZGVzOiBbXG4gICAgICB7IGlkOiAnUjEnLCBraW5kOiAncmVjZXB0b3InLCBueDogMC4wOCwgbnk6IDAuMiB9LFxuICAgICAgeyBpZDogJ1IyJywga2luZDogJ3JlY2VwdG9yJywgbng6IDAuMDgsIG55OiAwLjggfSxcbiAgICAgIHsgaWQ6ICdSMycsIGtpbmQ6ICdyZWNlcHRvcicsIG54OiAwLjkyLCBueTogMC4yIH0sXG4gICAgICB7IGlkOiAnUjQnLCBraW5kOiAncmVjZXB0b3InLCBueDogMC45Miwgbnk6IDAuOCB9LFxuICAgICAgeyBpZDogJ0MxJywga2luZDogJ2NlbGwnLCBueDogMC4yNCwgbnk6IDAuMjIsIHN0YXJ0SGlqYWNrZWQ6IHRydWUsIGluaXRpYWxWaXJhbExvYWQ6IDI1IH0sXG4gICAgICB7IGlkOiAnQzInLCBraW5kOiAnY2VsbCcsIG54OiAwLjI0LCBueTogMC43OCB9LFxuICAgICAgeyBpZDogJ1MxJywga2luZDogJ3NlY3VyaXR5Jywgbng6IDAuMzIsIG55OiAwLjUgfSxcbiAgICAgIHsgaWQ6ICdDMycsIGtpbmQ6ICdjZWxsJywgbng6IDAuNSwgbnk6IDAuMTYgfSxcbiAgICAgIHsgaWQ6ICdDNCcsIGtpbmQ6ICdjZWxsJywgbng6IDAuNSwgbnk6IDAuNSwgc3RhcnRIaWphY2tlZDogZmFsc2UgfSxcbiAgICAgIHsgaWQ6ICdDNScsIGtpbmQ6ICdjZWxsJywgbng6IDAuNSwgbnk6IDAuODQgfSxcbiAgICAgIHsgaWQ6ICdTMicsIGtpbmQ6ICdzZWN1cml0eScsIG54OiAwLjY4LCBueTogMC41IH0sXG4gICAgICB7IGlkOiAnQzYnLCBraW5kOiAnY2VsbCcsIG54OiAwLjc2LCBueTogMC4yMiB9LFxuICAgICAgeyBpZDogJ0M3Jywga2luZDogJ2NlbGwnLCBueDogMC43Niwgbnk6IDAuNzggfSxcbiAgICBdLFxuICAgIGVkZ2VzOiBbXG4gICAgICB7IGZyb206ICdSMScsIHRvOiAnQzEnIH0sXG4gICAgICB7IGZyb206ICdSMicsIHRvOiAnQzInIH0sXG4gICAgICB7IGZyb206ICdSMycsIHRvOiAnQzYnIH0sXG4gICAgICB7IGZyb206ICdSNCcsIHRvOiAnQzcnIH0sXG4gICAgICB7IGZyb206ICdDMScsIHRvOiAnUzEnIH0sXG4gICAgICB7IGZyb206ICdDMicsIHRvOiAnUzEnIH0sXG4gICAgICB7IGZyb206ICdDMScsIHRvOiAnQzMnIH0sXG4gICAgICB7IGZyb206ICdDMicsIHRvOiAnQzUnIH0sXG4gICAgICB7IGZyb206ICdTMScsIHRvOiAnQzMnIH0sXG4gICAgICB7IGZyb206ICdTMScsIHRvOiAnQzQnIH0sXG4gICAgICB7IGZyb206ICdTMScsIHRvOiAnQzUnIH0sXG4gICAgICB7IGZyb206ICdDMycsIHRvOiAnQzQnIH0sXG4gICAgICB7IGZyb206ICdDNCcsIHRvOiAnQzUnIH0sXG4gICAgICB7IGZyb206ICdDMycsIHRvOiAnUzInIH0sXG4gICAgICB7IGZyb206ICdDNCcsIHRvOiAnUzInIH0sXG4gICAgICB7IGZyb206ICdDNScsIHRvOiAnUzInIH0sXG4gICAgICB7IGZyb206ICdDMycsIHRvOiAnQzYnIH0sXG4gICAgICB7IGZyb206ICdDNScsIHRvOiAnQzcnIH0sXG4gICAgICB7IGZyb206ICdTMicsIHRvOiAnQzYnIH0sXG4gICAgICB7IGZyb206ICdTMicsIHRvOiAnQzcnIH0sXG4gICAgXSxcbiAgfSxcbl07XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IHR5cGUgU2Z4S2V5ID1cbiAgfCAnYmVhbSdcbiAgfCAnbG9ja2Rvd24nXG4gIHwgJ2FsYXJtJ1xuICB8ICdqYW0nXG4gIHwgJ3B1cmdlJ1xuICB8ICdseXNpcydcbiAgfCAnc2VjdXJlZCdcbiAgfCAnY2xpY2snO1xuXG5leHBvcnQgY2xhc3MgR2FtZUF1ZGlvIHtcbiAgcHJpdmF0ZSBtZ3I6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5tZ3IgPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzYsXG4gICAgICBzZnhWb2x1bWU6IDAuNzUsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ2ludGVyZmVyb25fbG9ja2Rvd25fbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA1NSxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBhc3luYyBwcmVsb2FkKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgdGhpcy5tZ3IubG9hZCh7XG4gICAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby9iZ21fZmFjdG9yeS5tcDMnLFxuICAgICAgICBiZWFtOiAnYXNzZXRzL2F1ZGlvL3NmeF9iZWFtLndhdicsXG4gICAgICAgIGxvY2tkb3duOiAnYXNzZXRzL2F1ZGlvL3NmeF9sb2NrZG93bi53YXYnLFxuICAgICAgICBhbGFybTogJ2Fzc2V0cy9hdWRpby9zZnhfYWxhcm0ud2F2JyxcbiAgICAgICAgamFtOiAnYXNzZXRzL2F1ZGlvL3NmeF9qYW0ud2F2JyxcbiAgICAgICAgcHVyZ2U6ICdhc3NldHMvYXVkaW8vc2Z4X3B1cmdlLndhdicsXG4gICAgICAgIGx5c2lzOiAnYXNzZXRzL2F1ZGlvL3NmeF9seXNpcy53YXYnLFxuICAgICAgICBzZWN1cmVkOiAnYXNzZXRzL2F1ZGlvL3NmeF9zZWN1cmVkLndhdicsXG4gICAgICAgIGNsaWNrOiAnYXNzZXRzL2F1ZGlvL3NmeF9jbGljay53YXYnLFxuICAgICAgfSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBOb24tZmF0YWwgaWYgYnJvd3NlciBibG9ja3MgYXVkaW8gZGVjb2RlIGJlZm9yZSBnZXN0dXJlXG4gICAgfVxuICB9XG5cbiAgcHVibGljIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5tZ3IucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzYsIGZhZGVNczogNDUwIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBwbGF5KGtleTogU2Z4S2V5LCBvcHRzPzogeyB2b2x1bWU/OiBudW1iZXI7IHJhdGU/OiBudW1iZXI7IGppdHRlcj86IG51bWJlciB9KTogdm9pZCB7XG4gICAgdGhpcy5tZ3IucGxheVNmeChrZXksIG9wdHMpO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgY29uc3QgbmV4dCA9IHRoaXMubWdyLnRvZ2dsZU11dGUoKTtcbiAgICByZXR1cm4gbmV4dDtcbiAgfVxuXG4gIHB1YmxpYyBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1nci5pc011dGVkKCk7XG4gIH1cblxuICBwdWJsaWMgZGlzcG9zZSgpOiB2b2lkIHtcbiAgICB0aGlzLm1nci5kaXNwb3NlKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgRXZlbnRFbWl0dGVyIGZyb20gJ2V2ZW50ZW1pdHRlcjMnO1xuaW1wb3J0IHsgSHVkU25hcHNob3QgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBVaUNhbGxiYWNrcyB7XG4gIG9uU3RhcnQ6ICgpID0+IHZvaWQ7XG4gIG9uTmV4dFNlY3RvcjogKCkgPT4gdm9pZDtcbiAgb25SZXRyeVNlY3RvcjogKCkgPT4gdm9pZDtcbiAgb25SZXN0YXJ0Q2FtcGFpZ246ICgpID0+IHZvaWQ7XG4gIG9uVG9nZ2xlUGF1c2U6ICgpID0+IHZvaWQ7XG4gIG9uVG9nZ2xlTXV0ZTogKCkgPT4gdm9pZDtcbiAgb25UcmlnZ2VyQWxhcm06ICgpID0+IHZvaWQ7XG59XG5cbmV4cG9ydCBjbGFzcyBVSU92ZXJsYXkge1xuICBwcml2YXRlIGh1ZFRvcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtdG9wJykhO1xuICBwcml2YXRlIGh1ZEJvdHRvbSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtYm90dG9tJykhO1xuICBwcml2YXRlIGh1ZFNlY3RvciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc2VjdG9yJykhO1xuICBwcml2YXRlIGh1ZEJyZWFjaGVzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1icmVhY2hlcycpITtcbiAgcHJpdmF0ZSBodWRJZm5WYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWlmbi12YWwnKSE7XG4gIHByaXZhdGUgaHVkSWZuQmFyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1pZm4tYmFyJykhO1xuICBwcml2YXRlIGh1ZFZpcmFsVmFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC12aXJhbC12YWwnKSE7XG4gIHByaXZhdGUgaHVkVmlyYWxCYXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXZpcmFsLWJhcicpITtcbiAgcHJpdmF0ZSBodWRJbnRlZ3JpdHkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWludGVncml0eScpITtcbiAgcHJpdmF0ZSBodWRTY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc2NvcmUnKSE7XG4gIHByaXZhdGUgaHVkSGludCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtaGludCcpITtcbiAgcHJpdmF0ZSBidG5NdXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuUGF1c2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXBhdXNlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuQWxhcm0gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWFsYXJtJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBvdmVybGF5VGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnb3ZlcmxheS10aXRsZScpITtcbiAgcHJpdmF0ZSBvdmVybGF5UGF1c2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnb3ZlcmxheS1wYXVzZScpITtcbiAgcHJpdmF0ZSBvdmVybGF5Q2xlYXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnb3ZlcmxheS1jbGVhcicpITtcbiAgcHJpdmF0ZSBvdmVybGF5RW5kID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ292ZXJsYXktZW5kJykhO1xuXG4gIHByaXZhdGUgY2xlYXJUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjbGVhci10aXRsZScpITtcbiAgcHJpdmF0ZSBjbGVhclN1YnRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NsZWFyLXN1YnRpdGxlJykhO1xuICBwcml2YXRlIGNsZWFyU2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2xlYXItc2NvcmUnKSE7XG4gIHByaXZhdGUgY2xlYXJJbnRhY3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2xlYXItaW50YWN0JykhO1xuICBwcml2YXRlIGNsZWFyQmVzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjbGVhci1iZXN0JykhO1xuXG4gIHByaXZhdGUgZW5kQ2FyZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQtY2FyZCcpITtcbiAgcHJpdmF0ZSBlbmRFeWVicm93ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC1leWVicm93JykhO1xuICBwcml2YXRlIGVuZFRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC10aXRsZScpITtcbiAgcHJpdmF0ZSBlbmRTdWJ0aXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQtc3VidGl0bGUnKSE7XG4gIHByaXZhdGUgZW5kU2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZW5kLXNjb3JlJykhO1xuICBwcml2YXRlIGVuZEJlc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZW5kLWJlc3QnKSE7XG4gIHByaXZhdGUgZW5kU2VjdG9yID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC1zZWN0b3InKSE7XG4gIHByaXZhdGUgYnRuUmV0cnkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJldHJ5JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBhbWJlckZsYXNoRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYW1iZXItZmxhc2gnKSE7XG4gIHByaXZhdGUgZXZlbnRCYW5uZXJFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdldmVudC1iYW5uZXInKSE7XG5cbiAgcHJpdmF0ZSBiYW5uZXJUaW1lcjogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgZmxhc2hUaW1lcjogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG5cbiAgY29uc3RydWN0b3IocHJpdmF0ZSBidXM6IEV2ZW50RW1pdHRlciwgcHJpdmF0ZSBjYWxsYmFja3M6IFVpQ2FsbGJhY2tzKSB7XG4gICAgdGhpcy5iaW5kQnV0dG9ucygpO1xuICAgIHRoaXMudXBkYXRlRGV2aWNlSGludCgpO1xuXG4gICAgdGhpcy5idXMub24oJ2h1ZCcsIChzbmFwOiBIdWRTbmFwc2hvdCkgPT4gdGhpcy5yZW5kZXIoc25hcCkpO1xuICAgIHRoaXMuYnVzLm9uKCdiYW5uZXInLCAocGF5bG9hZDogeyB0ZXh0OiBzdHJpbmc7IHRvbmU/OiAnYW1iZXInIHwgJ2RhbmdlcicgfCAnbGltZScgfSkgPT4ge1xuICAgICAgdGhpcy5zaG93QmFubmVyKHBheWxvYWQudGV4dCwgcGF5bG9hZC50b25lID8/ICdhbWJlcicpO1xuICAgIH0pO1xuICAgIHRoaXMuYnVzLm9uKCdhbWJlckZsYXNoJywgKG1vZGU6ICd0aHJvYicgfCAnc2VjdXJlZCcgfCAnb2ZmJykgPT4ge1xuICAgICAgdGhpcy50cmlnZ2VyQW1iZXJGbGFzaChtb2RlKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZEJ1dHRvbnMoKTogdm9pZCB7XG4gICAgY29uc3Qgc3RhcnRCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0JykhO1xuICAgIHN0YXJ0QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYWxsYmFja3Mub25TdGFydCgpKTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbmV4dC1zZWN0b3InKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vbk5leHRTZWN0b3IoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuUmV0cnkuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNhbGxiYWNrcy5vblJldHJ5U2VjdG9yKCkpO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXN0YXJ0LWFsbCcpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uUmVzdGFydENhbXBhaWduKCk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlc3VtZScpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uVG9nZ2xlUGF1c2UoKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcGF1c2UtcmV0cnknKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblJldHJ5U2VjdG9yKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blBhdXNlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYWxsYmFja3Mub25Ub2dnbGVQYXVzZSgpKTtcbiAgICB0aGlzLmJ0bk11dGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNhbGxiYWNrcy5vblRvZ2dsZU11dGUoKSk7XG4gICAgdGhpcy5idG5BbGFybS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2FsbGJhY2tzLm9uVHJpZ2dlckFsYXJtKCkpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVEZXZpY2VIaW50KCk6IHZvaWQge1xuICAgIGNvbnN0IGlzQ29hcnNlID0gd2luZG93Lm1hdGNoTWVkaWE/LignKHBvaW50ZXI6IGNvYXJzZSknKS5tYXRjaGVzO1xuICAgIGNvbnN0IHZlcmIgPSBpc0NvYXJzZSA/ICdUQVAnIDogJ0NMSUNLJztcbiAgICB0aGlzLmh1ZEhpbnQuaW5uZXJIVE1MID1cbiAgICAgIGA8c3Ryb25nPiR7dmVyYn0gQ0VMTDwvc3Ryb25nPiBMb2NrZG93biAoMjAgSUZOKSAmYnVsbDsgYCArXG4gICAgICBgPHN0cm9uZz4ke3ZlcmJ9IFJFQ0VQVE9SPC9zdHJvbmc+IFNlYWwgQnJlYWNoICgxNSBJRk4pICZidWxsOyBgICtcbiAgICAgIGA8c3Ryb25nPiR7dmVyYn0gRU5aWU1FPC9zdHJvbmc+IFB1cmdlIEdsaXRjaGA7XG4gIH1cblxuICBwdWJsaWMgc2hvd0Jhbm5lcih0ZXh0OiBzdHJpbmcsIHRvbmU6ICdhbWJlcicgfCAnZGFuZ2VyJyB8ICdsaW1lJyA9ICdhbWJlcicpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5iYW5uZXJUaW1lciAhPT0gbnVsbCkge1xuICAgICAgd2luZG93LmNsZWFyVGltZW91dCh0aGlzLmJhbm5lclRpbWVyKTtcbiAgICB9XG4gICAgdGhpcy5ldmVudEJhbm5lckVsLnRleHRDb250ZW50ID0gdGV4dDtcbiAgICB0aGlzLmV2ZW50QmFubmVyRWwuY2xhc3NOYW1lID0gJ3Zpc2libGUnICsgKHRvbmUgPT09ICdhbWJlcicgPyAnJyA6IGAgJHt0b25lfWApO1xuICAgIHRoaXMuYmFubmVyVGltZXIgPSB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICB0aGlzLmV2ZW50QmFubmVyRWwuY2xhc3NMaXN0LnJlbW92ZSgndmlzaWJsZScpO1xuICAgICAgdGhpcy5iYW5uZXJUaW1lciA9IG51bGw7XG4gICAgfSwgMjEwMCk7XG4gIH1cblxuICBwdWJsaWMgdHJpZ2dlckFtYmVyRmxhc2gobW9kZTogJ3Rocm9iJyB8ICdzZWN1cmVkJyB8ICdvZmYnKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuZmxhc2hUaW1lciAhPT0gbnVsbCkge1xuICAgICAgd2luZG93LmNsZWFyVGltZW91dCh0aGlzLmZsYXNoVGltZXIpO1xuICAgICAgdGhpcy5mbGFzaFRpbWVyID0gbnVsbDtcbiAgICB9XG4gICAgdGhpcy5hbWJlckZsYXNoRWwuY2xhc3NMaXN0LnJlbW92ZSgndGhyb2JiaW5nJywgJ3NlY3VyZWQtZ2xvdycpO1xuICAgIC8vIEZvcmNlIHJlZmxvdyBzbyByZS10cmlnZ2VyaW5nIHRoZSBDU1MgYW5pbWF0aW9uIHdvcmtzIHJlbGlhYmx5XG4gICAgdm9pZCB0aGlzLmFtYmVyRmxhc2hFbC5vZmZzZXRXaWR0aDtcblxuICAgIGlmIChtb2RlID09PSAndGhyb2InKSB7XG4gICAgICB0aGlzLmFtYmVyRmxhc2hFbC5jbGFzc0xpc3QuYWRkKCd0aHJvYmJpbmcnKTtcbiAgICAgIHRoaXMuZmxhc2hUaW1lciA9IHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgICAgdGhpcy5hbWJlckZsYXNoRWwuY2xhc3NMaXN0LnJlbW92ZSgndGhyb2JiaW5nJyk7XG4gICAgICAgIHRoaXMuZmxhc2hUaW1lciA9IG51bGw7XG4gICAgICB9LCAyMDAwKTtcbiAgICB9IGVsc2UgaWYgKG1vZGUgPT09ICdzZWN1cmVkJykge1xuICAgICAgdGhpcy5hbWJlckZsYXNoRWwuY2xhc3NMaXN0LmFkZCgnc2VjdXJlZC1nbG93Jyk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHJlbmRlcihzbmFwOiBIdWRTbmFwc2hvdCk6IHZvaWQge1xuICAgIGNvbnN0IGluR2FtZSA9IHNuYXAuc2NyZWVuID09PSAncGxheWluZycgfHwgc25hcC5zY3JlZW4gPT09ICdwYXVzZWQnO1xuICAgIHRoaXMuaHVkVG9wLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFpbkdhbWUpO1xuICAgIHRoaXMuaHVkQm90dG9tLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFpbkdhbWUpO1xuXG4gICAgdGhpcy5vdmVybGF5VGl0bGUuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgc25hcC5zY3JlZW4gIT09ICd0aXRsZScpO1xuICAgIHRoaXMub3ZlcmxheVBhdXNlLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHNuYXAuc2NyZWVuICE9PSAncGF1c2VkJyk7XG4gICAgdGhpcy5vdmVybGF5Q2xlYXIuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgc25hcC5zY3JlZW4gIT09ICdzZWN0b3JfY2xlYXInKTtcbiAgICB0aGlzLm92ZXJsYXlFbmQuY2xhc3NMaXN0LnRvZ2dsZShcbiAgICAgICdoaWRkZW4nLFxuICAgICAgc25hcC5zY3JlZW4gIT09ICdnYW1lb3ZlcicgJiYgc25hcC5zY3JlZW4gIT09ICd2aWN0b3J5JyxcbiAgICApO1xuXG4gICAgY29uc3Qgc2VjdG9yTnVtID0gU3RyaW5nKHNuYXAuc2VjdG9ySW5kZXggKyAxKS5wYWRTdGFydCgyLCAnMCcpO1xuICAgIGNvbnN0IHRvdGFsTnVtID0gU3RyaW5nKHNuYXAudG90YWxTZWN0b3JzKS5wYWRTdGFydCgyLCAnMCcpO1xuICAgIHRoaXMuaHVkU2VjdG9yLnRleHRDb250ZW50ID0gYCR7c2VjdG9yTnVtfSAvICR7dG90YWxOdW19YDtcbiAgICB0aGlzLmh1ZEJyZWFjaGVzLnRleHRDb250ZW50ID0gU3RyaW5nKHNuYXAuYnJlYWNoZXNSZW1haW5pbmcpO1xuXG4gICAgY29uc3QgaWZuSW50ID0gTWF0aC5mbG9vcihzbmFwLmlmbkVuZXJneSk7XG4gICAgdGhpcy5odWRJZm5WYWwudGV4dENvbnRlbnQgPSBTdHJpbmcoaWZuSW50KTtcbiAgICB0aGlzLmh1ZElmbkJhci5zdHlsZS53aWR0aCA9IGAke01hdGgubWluKDEwMCwgKHNuYXAuaWZuRW5lcmd5IC8gc25hcC5tYXhJZm5FbmVyZ3kpICogMTAwKX0lYDtcblxuICAgIGNvbnN0IHZpcmFsUGN0ID0gTWF0aC5yb3VuZChzbmFwLnBlYWtWaXJhbExvYWQpO1xuICAgIHRoaXMuaHVkVmlyYWxWYWwudGV4dENvbnRlbnQgPSBgJHt2aXJhbFBjdH0lYDtcbiAgICB0aGlzLmh1ZFZpcmFsQmFyLnN0eWxlLndpZHRoID0gYCR7TWF0aC5taW4oMTAwLCB2aXJhbFBjdCl9JWA7XG5cbiAgICBjb25zdCByZW1haW5pbmdJbnRlZ3JpdHkgPSBNYXRoLm1heCgwLCBzbmFwLm1heEx5c2lzQWxsb3dlZCAtIHNuYXAubHlzZWRDb3VudCk7XG4gICAgdGhpcy5odWRJbnRlZ3JpdHkudGV4dENvbnRlbnQgPSBgJHtyZW1haW5pbmdJbnRlZ3JpdHl9IC8gJHtzbmFwLm1heEx5c2lzQWxsb3dlZH1gO1xuICAgIHRoaXMuaHVkSW50ZWdyaXR5LmNsYXNzTmFtZSA9XG4gICAgICAnaHVkLXZhbHVlICcgKyAocmVtYWluaW5nSW50ZWdyaXR5IDw9IDEgPyAnbWFnZW50YScgOiAnY3lhbicpO1xuXG4gICAgdGhpcy5odWRTY29yZS50ZXh0Q29udGVudCA9IFN0cmluZyhzbmFwLnNjb3JlKTtcbiAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSBzbmFwLm11dGVkID8gJ01VVEUnIDogJ1NGWCc7XG4gICAgdGhpcy5idG5QYXVzZS50ZXh0Q29udGVudCA9IHNuYXAuc2NyZWVuID09PSAncGF1c2VkJyA/ICdcdTI1QjYnIDogJ0lJJztcblxuICAgIGlmIChzbmFwLmFsYXJtQWN0aXZlU2VjID4gMCkge1xuICAgICAgdGhpcy5idG5BbGFybS5kaXNhYmxlZCA9IHRydWU7XG4gICAgICB0aGlzLmJ0bkFsYXJtLnRleHRDb250ZW50ID0gYEFMQVJNICR7c25hcC5hbGFybUFjdGl2ZVNlYy50b0ZpeGVkKDEpfXNgO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmJ0bkFsYXJtLmRpc2FibGVkID0gIXNuYXAuYWxhcm1SZWFkeTtcbiAgICAgIHRoaXMuYnRuQWxhcm0udGV4dENvbnRlbnQgPSAnSUZOIEFMQVJNICg1NSknO1xuICAgIH1cblxuICAgIGlmIChzbmFwLnNjcmVlbiA9PT0gJ3NlY3Rvcl9jbGVhcicpIHtcbiAgICAgIHRoaXMuY2xlYXJUaXRsZS50ZXh0Q29udGVudCA9IGBTZWN0b3IgJHtzZWN0b3JOdW19IFNlY3VyZWRgO1xuICAgICAgdGhpcy5jbGVhclN1YnRpdGxlLnRleHRDb250ZW50ID0gYCR7c25hcC5zZWN0b3JOYW1lfTogVmlyYWwgYXNzZW1ibHkgbGluZSBzdGFydmVkLiBSaWJvc29tZSBwcmludGVycyBsb2NrZWQgZG93biBpbiB0aW1lLmA7XG4gICAgICB0aGlzLmNsZWFyU2NvcmUudGV4dENvbnRlbnQgPSBTdHJpbmcoc25hcC5zY29yZSk7XG4gICAgICB0aGlzLmNsZWFySW50YWN0LnRleHRDb250ZW50ID0gYCR7c25hcC5pbnRhY3RDZWxsc30gLyAke3NuYXAudG90YWxDZWxsc31gO1xuICAgICAgdGhpcy5jbGVhckJlc3QudGV4dENvbnRlbnQgPSBTdHJpbmcoc25hcC5iZXN0U2NvcmUpO1xuICAgIH0gZWxzZSBpZiAoc25hcC5zY3JlZW4gPT09ICdnYW1lb3ZlcicpIHtcbiAgICAgIHRoaXMuZW5kQ2FyZC5jbGFzc05hbWUgPSAnbW9kYWwtY2FyZCBtYWdlbnRhLXRoZW1lJztcbiAgICAgIHRoaXMuZW5kRXllYnJvdy5jbGFzc05hbWUgPSAnZXllYnJvdyBtYWdlbnRhJztcbiAgICAgIHRoaXMuZW5kRXllYnJvdy50ZXh0Q29udGVudCA9ICdDcml0aWNhbCBMeXNpcyBCcmVhY2gnO1xuICAgICAgdGhpcy5lbmRUaXRsZS50ZXh0Q29udGVudCA9ICdUaXNzdWUgTHlzaXMgRmFpbHVyZSc7XG4gICAgICB0aGlzLmVuZFN1YnRpdGxlLnRleHRDb250ZW50ID0gYCR7c25hcC5zZWN0b3JOYW1lfSBydXB0dXJlZCB1bmRlciBydW5hd2F5IHZpcmFsIHJlcGxpY2F0aW9uLiBDb250YWlubWVudCBsb3N0LmA7XG4gICAgICB0aGlzLmVuZFNjb3JlLnRleHRDb250ZW50ID0gU3RyaW5nKHNuYXAuc2NvcmUpO1xuICAgICAgdGhpcy5lbmRCZXN0LnRleHRDb250ZW50ID0gU3RyaW5nKHNuYXAuYmVzdFNjb3JlKTtcbiAgICAgIHRoaXMuZW5kU2VjdG9yLnRleHRDb250ZW50ID0gYCR7c2VjdG9yTnVtfSAvICR7dG90YWxOdW19YDtcbiAgICAgIHRoaXMuYnRuUmV0cnkuc3R5bGUuZGlzcGxheSA9ICdpbmxpbmUtZmxleCc7XG4gICAgICB0aGlzLmJ0blJldHJ5LnRleHRDb250ZW50ID0gJ1JldHJ5IFNlY3Rvcic7XG4gICAgfSBlbHNlIGlmIChzbmFwLnNjcmVlbiA9PT0gJ3ZpY3RvcnknKSB7XG4gICAgICB0aGlzLmVuZENhcmQuY2xhc3NOYW1lID0gJ21vZGFsLWNhcmQgYW1iZXItdGhlbWUnO1xuICAgICAgdGhpcy5lbmRFeWVicm93LmNsYXNzTmFtZSA9ICdleWVicm93IGFtYmVyJztcbiAgICAgIHRoaXMuZW5kRXllYnJvdy50ZXh0Q29udGVudCA9ICdXYXJuaW5nIEZsYXNoIFx1MjAyMiBBbGwgU2VjdG9ycyBTZWN1cmVkJztcbiAgICAgIHRoaXMuZW5kVGl0bGUudGV4dENvbnRlbnQgPSAnVGlzc3VlIEZpcmV3YWxsIENvbXBsZXRlJztcbiAgICAgIHRoaXMuZW5kU3VidGl0bGUudGV4dENvbnRlbnQgPVxuICAgICAgICAnQWxsIDUgY2VsbHVsYXIgZmFjdG9yeSBzZWN0b3JzIGxvY2tlZCBkb3duIGFuZCBwdXJnZWQgb2YgdmlyYWwgUk5BLiBPdXRzdGFuZGluZyBkZWZlbnNlLCBTZWN1cml0eSBDaGllZi4nO1xuICAgICAgdGhpcy5lbmRTY29yZS50ZXh0Q29udGVudCA9IFN0cmluZyhzbmFwLnNjb3JlKTtcbiAgICAgIHRoaXMuZW5kQmVzdC50ZXh0Q29udGVudCA9IFN0cmluZyhzbmFwLmJlc3RTY29yZSk7XG4gICAgICB0aGlzLmVuZFNlY3Rvci50ZXh0Q29udGVudCA9IGAke3RvdGFsTnVtfSAvICR7dG90YWxOdW19YDtcbiAgICAgIHRoaXMuYnRuUmV0cnkuc3R5bGUuZGlzcGxheSA9ICdub25lJztcbiAgICB9XG4gIH1cbn1cbiJdLAogICJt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LE1BQU0sWUFBWSxJQUFJLE1BQU0sSUFBSSxLQUFLO0FBQUEsUUFDakQsRUFBRSxJQUFJLE1BQU0sTUFBTSxRQUFRLElBQUksTUFBTSxJQUFJLEtBQUs7QUFBQSxRQUM3QyxFQUFFLElBQUksTUFBTSxNQUFNLFFBQVEsSUFBSSxNQUFNLElBQUksSUFBSTtBQUFBLFFBQzVDLEVBQUUsSUFBSSxNQUFNLE1BQU0sUUFBUSxJQUFJLE1BQU0sSUFBSSxLQUFLO0FBQUEsUUFDN0MsRUFBRSxJQUFJLE1BQU0sTUFBTSxRQUFRLElBQUksS0FBSyxJQUFJLEtBQUs7QUFBQSxRQUM1QyxFQUFFLElBQUksTUFBTSxNQUFNLFFBQVEsSUFBSSxLQUFLLElBQUksS0FBSztBQUFBLE1BQzlDO0FBQUEsTUFDQSxPQUFPO0FBQUEsUUFDTCxFQUFFLE1BQU0sTUFBTSxJQUFJLEtBQUs7QUFBQSxRQUN2QixFQUFFLE1BQU0sTUFBTSxJQUFJLEtBQUs7QUFBQSxRQUN2QixFQUFFLE1BQU0sTUFBTSxJQUFJLEtBQUs7QUFBQSxRQUN2QixFQUFFLE1BQU0sTUFBTSxJQUFJLEtBQUs7QUFBQSxRQUN2QixFQUFFLE1BQU0sTUFBTSxJQUFJLEtBQUs7QUFBQSxRQUN2QixFQUFFLE1BQU0sTUFBTSxJQUFJLEtBQUs7QUFBQSxRQUN2QixFQUFFLE1BQU0sTUFBTSxJQUFJLEtBQUs7QUFBQSxRQUN2QixFQUFFLE1BQU0sTUFBTSxJQUFJLEtBQUs7QUFBQSxRQUN2QixFQUFFLE1BQU0sTUFBTSxJQUFJLEtBQUs7QUFBQSxRQUN2QixFQUFFLE1BQU0sTUFBTSxJQUFJLEtBQUs7QUFBQSxRQUN2QixFQUFFLE1BQU0sTUFBTSxJQUFJLEtBQUs7QUFBQSxRQUN2QixFQUFFLE1BQU0sTUFBTSxJQUFJLEtBQUs7QUFBQSxRQUN2QixFQUFFLE1BQU0sTUFBTSxJQUFJLEtBQUs7QUFBQSxRQUN2QixFQUFFLE1BQU0sTUFBTSxJQUFJLEtBQUs7QUFBQSxRQUN2QixFQUFFLE1BQU0sTUFBTSxJQUFJLEtBQUs7QUFBQSxRQUN2QixFQUFFLE1BQU0sTUFBTSxJQUFJLEtBQUs7QUFBQSxRQUN2QixFQUFFLE1BQU0sTUFBTSxJQUFJLEtBQUs7QUFBQSxNQUN6QjtBQUFBLElBQ0Y7QUFBQSxJQUNBO0FBQUEsTUFDRSxPQUFPO0FBQUEsTUFDUCxNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixlQUFlO0FBQUEsTUFDZixtQkFBbUI7QUFBQSxNQUNuQixlQUFlO0FBQUEsTUFDZixxQkFBcUI7QUFBQSxNQUNyQixVQUFVO0FBQUEsTUFDVixtQkFBbUI7QUFBQSxNQUNuQixhQUFhO0FBQUEsTUFDYixpQkFBaUI7QUFBQSxNQUNqQixVQUFVO0FBQUEsTUFDVixPQUFPO0FBQUEsUUFDTCxFQUFFLElBQUksTUFBTSxNQUFNLFlBQVksSUFBSSxNQUFNLElBQUksSUFBSTtBQUFBLFFBQ2hELEVBQUUsSUFBSSxNQUFNLE1BQU0sWUFBWSxJQUFJLE1BQU0sSUFBSSxJQUFJO0FBQUEsUUFDaEQsRUFBRSxJQUFJLE1BQU0sTUFBTSxRQUFRLElBQUksTUFBTSxJQUFJLE1BQU0sZUFBZSxNQUFNLGtCQUFrQixHQUFHO0FBQUEsUUFDeEYsRUFBRSxJQUFJLE1BQU0sTUFBTSxRQUFRLElBQUksTUFBTSxJQUFJLEtBQUs7QUFBQSxRQUM3QyxFQUFFLElBQUksTUFBTSxNQUFNLFlBQVksSUFBSSxNQUFNLElBQUksSUFBSTtBQUFBLFFBQ2hELEVBQUUsSUFBSSxNQUFNLE1BQU0sUUFBUSxJQUFJLEtBQUssSUFBSSxLQUFLO0FBQUEsUUFDNUMsRUFBRSxJQUFJLE1BQU0sTUFBTSxRQUFRLElBQUksS0FBSyxJQUFJLEtBQUs7QUFBQSxRQUM1QyxFQUFFLElBQUksTUFBTSxNQUFNLFlBQVksSUFBSSxNQUFNLElBQUksSUFBSTtBQUFBLFFBQ2hELEVBQUUsSUFBSSxNQUFNLE1BQU0sUUFBUSxJQUFJLE1BQU0sSUFBSSxLQUFLO0FBQUEsUUFDN0MsRUFBRSxJQUFJLE1BQU0sTUFBTSxRQUFRLElBQUksTUFBTSxJQUFJLEtBQUs7QUFBQSxNQUMvQztBQUFBLE1BQ0EsT0FBTztBQUFBLFFBQ0wsRUFBRSxNQUFNLE1BQU0sSUFBSSxLQUFLO0FBQUEsUUFDdkIsRUFBRSxNQUFNLE1BQU0sSUFBSSxLQUFLO0FBQUEsUUFDdkIsRUFBRSxNQUFNLE1BQU0sSUFBSSxLQUFLO0FBQUEsUUFDdkIsRUFBRSxNQUFNLE1BQU0sSUFBSSxLQUFLO0FBQUEsUUFDdkIsRUFBRSxNQUFNLE1BQU0sSUFBSSxLQUFLO0FBQUEsUUFDdkIsRUFBRSxNQUFNLE1BQU0sSUFBSSxLQUFLO0FBQUEsUUFDdkIsRUFBRSxNQUFNLE1BQU0sSUFBSSxLQUFLO0FBQUEsUUFDdkIsRUFBRSxNQUFNLE1BQU0sSUFBSSxLQUFLO0FBQUEsUUFDdkIsRUFBRSxNQUFNLE1BQU0sSUFBSSxLQUFLO0FBQUEsUUFDdkIsRUFBRSxNQUFNLE1BQU0sSUFBSSxLQUFLO0FBQUEsUUFDdkIsRUFBRSxNQUFNLE1BQU0sSUFBSSxLQUFLO0FBQUEsUUFDdkIsRUFBRSxNQUFNLE1BQU0sSUFBSSxLQUFLO0FBQUEsUUFDdkIsRUFBRSxNQUFNLE1BQU0sSUFBSSxLQUFLO0FBQUEsUUFDdkIsRUFBRSxNQUFNLE1BQU0sSUFBSSxLQUFLO0FBQUEsUUFDdkIsRUFBRSxNQUFNLE1BQU0sSUFBSSxLQUFLO0FBQUEsUUFDdkIsRUFBRSxNQUFNLE1BQU0sSUFBSSxLQUFLO0FBQUEsUUFDdkIsRUFBRSxNQUFNLE1BQU0sSUFBSSxLQUFLO0FBQUEsUUFDdkIsRUFBRSxNQUFNLE1BQU0sSUFBSSxLQUFLO0FBQUEsTUFDekI7QUFBQSxJQUNGO0FBQUEsSUFDQTtBQUFBLE1BQ0UsT0FBTztBQUFBLE1BQ1AsTUFBTTtBQUFBLE1BQ04sVUFBVTtBQUFBLE1BQ1YsZUFBZTtBQUFBLE1BQ2YsbUJBQW1CO0FBQUEsTUFDbkIsZUFBZTtBQUFBLE1BQ2YscUJBQXFCO0FBQUEsTUFDckIsVUFBVTtBQUFBLE1BQ1YsbUJBQW1CO0FBQUEsTUFDbkIsYUFBYTtBQUFBLE1BQ2IsaUJBQWlCO0FBQUEsTUFDakIsVUFBVTtBQUFBLE1BQ1YsT0FBTztBQUFBLFFBQ0wsRUFBRSxJQUFJLE1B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QUEsTUFDNUMsZ0JBQWdCLE1BQU0sYUFBYSxzQkFBc0I7QUFBQSxJQUMzRCxDQUFDO0FBRUQsVUFBTSxPQUFPLElBQUksZUFBQUUsUUFBTyxLQUFLO0FBQUEsTUFDM0IsTUFBTSxlQUFBQSxRQUFPO0FBQUEsTUFDYixRQUFRO0FBQUEsTUFDUixpQkFBaUI7QUFBQSxNQUNqQixPQUFPO0FBQUEsUUFDTCxNQUFNLGVBQUFBLFFBQU8sTUFBTTtBQUFBLFFBQ25CLE9BQU8sT0FBTztBQUFBLFFBQ2QsUUFBUSxPQUFPO0FBQUEsTUFDakI7QUFBQSxNQUNBLFFBQVE7QUFBQSxRQUNOLFdBQVc7QUFBQSxRQUNYLGNBQWM7QUFBQSxRQUNkLGlCQUFpQjtBQUFBLE1BQ25CO0FBQUEsTUFDQSxPQUFPLENBQUMsWUFBWTtBQUFBLElBQ3RCLENBQUM7QUFHRCxTQUFLLFFBQVEsaUJBQWlCLG9CQUFvQixDQUFDLE1BQU07QUFDdkQsUUFBRSxlQUFlO0FBQUEsSUFDbkIsQ0FBQztBQUVELFdBQU8sT0FBTztBQUFBLE1BQ1osSUFBSSxRQUFRO0FBQ1YsZUFBTyxhQUFhLGVBQWU7QUFBQSxNQUNyQztBQUFBLE1BQ0EsSUFBSSxTQUFpQjtBQUNuQixxQkFBYSxJQUFJLE9BQU87QUFBQSxNQUMxQjtBQUFBLE1BQ0EsUUFBUTtBQUNOLHFCQUFhLFVBQVUsSUFBSTtBQUFBLE1BQzdCO0FBQUEsTUFDQSxTQUFTO0FBQ1AscUJBQWEsVUFBVSxLQUFLO0FBQUEsTUFDOUI7QUFBQSxNQUNBLGVBQWU7QUFDYixxQkFBYSxhQUFhO0FBQUEsTUFDNUI7QUFBQSxNQUNBLGVBQWU7QUFDYixxQkFBYSxzQkFBc0I7QUFBQSxNQUNyQztBQUFBLE1BQ0EsYUFBYSxPQUFlO0FBQzFCLHFCQUFhLGFBQWEsS0FBSztBQUFBLE1BQ2pDO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7QUFFQSxPQUFLLFVBQVU7IiwKICAibmFtZXMiOiBbIkV2ZW50RW1pdHRlciIsICJpbXBvcnRfcGhhc2VyIiwgIkV2ZW50RW1pdHRlciIsICJQaGFzZXIiLCAib3JpZ2luIiwgIlBoYXNlciJdCn0K
