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

  // ../tmp/pf-build-phaser-shim-mFUis2/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-mFUis2/phaser-global-shim.cjs"(exports, module) {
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

  // src/scenes/GameScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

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

  // src/types.ts
  var RECEPTORS = {
    triangle: {
      type: "triangle",
      label: "Tri",
      symbol: "\u25B2",
      colorHex: "#22f2ff",
      colorNum: 2290431,
      spriteKey: "bug_cyan"
    },
    square: {
      type: "square",
      label: "Sqr",
      symbol: "\u25A0",
      colorHex: "#ff3df0",
      colorNum: 16727536,
      spriteKey: "bug_magenta"
    },
    hexagon: {
      type: "hexagon",
      label: "Hex",
      symbol: "\u2B22",
      colorHex: "#ffb82e",
      colorNum: 16758830,
      spriteKey: "bug_amber"
    }
  };
  var RECEPTOR_ORDER = ["triangle", "square", "hexagon"];

  // src/levels.ts
  var WORLD_WIDTH = 1280;
  var WORLD_HEIGHT = 720;
  var LEVELS = [
    {
      id: 1,
      name: "Vascular Entry",
      subtitle: "Match phage tail-fibers to superbug receptors and curve through the upward stream.",
      floraTime: 48,
      launcherX: 135,
      launcherY: 430,
      startingAntibioticCharge: 25,
      currents: [
        {
          kind: "stream",
          x: 560,
          y: 370,
          width: 240,
          height: 410,
          ax: 70,
          ay: -340
        }
      ],
      healthyCells: [
        { x: 420, y: 390, radius: 52, driftY: 10 },
        { x: 785, y: 470, radius: 56, driftY: 12 }
      ],
      superbugs: [
        { x: 750, y: 225, receptor: "triangle", driftY: 14, driftSpeed: 1.4 },
        { x: 965, y: 340, receptor: "square", driftY: 16, driftSpeed: 1.2 },
        { x: 1060, y: 505, receptor: "triangle", driftY: 12, driftSpeed: 1.6 }
      ]
    },
    {
      id: 2,
      name: "Dual Stream",
      subtitle: "Ride opposing currents to weave around healthy gut flora and unlock Hexagon locks.",
      floraTime: 54,
      launcherX: 130,
      launcherY: 380,
      startingAntibioticCharge: 35,
      currents: [
        {
          kind: "stream",
          x: 470,
          y: 230,
          width: 270,
          height: 170,
          ax: 280,
          ay: 140
        },
        {
          kind: "stream",
          x: 760,
          y: 500,
          width: 290,
          height: 175,
          ax: 240,
          ay: -290
        }
      ],
      healthyCells: [
        { x: 430, y: 455, radius: 54, driftY: 12 },
        { x: 660, y: 355, radius: 50, driftY: 14 },
        { x: 930, y: 230, radius: 52, driftY: 10 }
      ],
      superbugs: [
        { x: 800, y: 210, receptor: "square", driftY: 16, driftSpeed: 1.5 },
        { x: 985, y: 365, receptor: "hexagon", driftY: 18, driftSpeed: 1.3 },
        { x: 1090, y: 515, receptor: "triangle", driftY: 14, driftSpeed: 1.6 },
        { x: 1120, y: 235, receptor: "hexagon", driftY: 14, driftSpeed: 1.4 }
      ]
    },
    {
      id: 3,
      name: "Adaptive Mutation",
      subtitle: "Adaptive superbugs evolve phage resistance on mismatch\u2014shatter them with Antibiotic Pulse!",
      floraTime: 58,
      launcherX: 130,
      launcherY: 440,
      startingAntibioticCharge: 65,
      currents: [
        {
          kind: "vortex",
          x: 590,
          y: 355,
          radius: 155,
          swirl: 420,
          pull: 85
        },
        {
          kind: "stream",
          x: 910,
          y: 225,
          width: 280,
          height: 140,
          ax: -140,
          ay: 230
        }
      ],
      healthyCells: [
        { x: 375, y: 325, radius: 48, driftY: 12 },
        { x: 810, y: 465, radius: 54, driftY: 14 }
      ],
      superbugs: [
        { x: 760, y: 195, receptor: "triangle", driftY: 14, driftSpeed: 1.6 },
        { x: 930, y: 360, receptor: "hexagon", adaptive: true, driftY: 18, driftSpeed: 1.4 },
        { x: 1095, y: 265, receptor: "square", adaptive: true, driftY: 16, driftSpeed: 1.5 },
        { x: 1060, y: 525, receptor: "triangle", driftY: 14, driftSpeed: 1.7 },
        { x: 640, y: 550, receptor: "square", driftY: 10, driftSpeed: 1.4 }
      ]
    },
    {
      id: 4,
      name: "Biofilm Corridor",
      subtitle: "Bank shots off healthy flora cells and thread twin cross-currents into the biofilm.",
      floraTime: 62,
      launcherX: 130,
      launcherY: 360,
      startingAntibioticCharge: 55,
      currents: [
        {
          kind: "stream",
          x: 470,
          y: 360,
          width: 170,
          height: 440,
          ax: 90,
          ay: 310
        },
        {
          kind: "stream",
          x: 760,
          y: 360,
          width: 170,
          height: 440,
          ax: 110,
          ay: -340
        }
      ],
      healthyCells: [
        { x: 350, y: 245, radius: 48, driftY: 10 },
        { x: 350, y: 485, radius: 48, driftY: 10 },
        { x: 615, y: 365, radius: 56, driftY: 16 },
        { x: 915, y: 365, radius: 50, driftY: 14 }
      ],
      superbugs: [
        { x: 625, y: 185, receptor: "triangle", driftY: 12, driftSpeed: 1.6 },
        { x: 625, y: 540, receptor: "square", driftY: 12, driftSpeed: 1.5 },
        { x: 940, y: 195, receptor: "hexagon", adaptive: true, driftY: 16, driftSpeed: 1.4 },
        { x: 1110, y: 270, receptor: "triangle", driftY: 18, driftSpeed: 1.7 },
        { x: 1115, y: 455, receptor: "square", adaptive: true, driftY: 18, driftSpeed: 1.5 },
        { x: 950, y: 540, receptor: "hexagon", driftY: 14, driftSpeed: 1.4 }
      ]
    },
    {
      id: 5,
      name: "Superbug Outbreak",
      subtitle: "Master vortex trajectories, rapid receptor switching, and the evolutionary trade-off!",
      floraTime: 70,
      launcherX: 128,
      launcherY: 420,
      startingAntibioticCharge: 65,
      currents: [
        {
          kind: "vortex",
          x: 520,
          y: 280,
          radius: 140,
          swirl: -430,
          pull: 80
        },
        {
          kind: "vortex",
          x: 825,
          y: 455,
          radius: 145,
          swirl: 450,
          pull: 90
        },
        {
          kind: "stream",
          x: 675,
          y: 165,
          width: 300,
          height: 110,
          ax: 320,
          ay: 60
        }
      ],
      healthyCells: [
        { x: 355, y: 465, radius: 48, driftY: 12 },
        { x: 670, y: 355, radius: 52, driftY: 14 },
        { x: 985, y: 335, radius: 48, driftY: 12 }
      ],
      superbugs: [
        { x: 525, y: 535, receptor: "triangle", driftY: 14, driftSpeed: 1.7 },
        { x: 755, y: 225, receptor: "square", adaptive: true, driftY: 16, driftSpeed: 1.6 },
        { x: 965, y: 185, receptor: "hexagon", driftY: 14, driftSpeed: 1.5 },
        { x: 1130, y: 245, receptor: "triangle", adaptive: true, driftY: 18, driftSpeed: 1.8 },
        { x: 1140, y: 405, receptor: "square", driftY: 16, driftSpeed: 1.6 },
        { x: 1085, y: 555, receptor: "hexagon", adaptive: true, driftY: 14, driftSpeed: 1.5 },
        { x: 875, y: 575, receptor: "triangle", driftY: 12, driftSpeed: 1.7 }
      ]
    }
  ];

  // src/physics.ts
  var PHAGE_GRAVITY = 135;
  var PHAGE_DRAG = 0.08;
  var MIN_LAUNCH_SPEED = 420;
  var MAX_LAUNCH_SPEED = 960;
  function sampleCurrentForce(x, y, currents) {
    let ax = 0;
    let ay = PHAGE_GRAVITY;
    for (let i = 0; i < currents.length; i++) {
      const c = currents[i];
      if (c.kind === "stream") {
        const halfW = c.width * 0.5;
        const halfH = c.height * 0.5;
        const dx = Math.abs(x - c.x);
        const dy = Math.abs(y - c.y);
        if (dx <= halfW && dy <= halfH) {
          const fx = dx > halfW * 0.82 ? Math.max(0, 1 - (dx - halfW * 0.82) / (halfW * 0.18)) : 1;
          const fy = dy > halfH * 0.82 ? Math.max(0, 1 - (dy - halfH * 0.82) / (halfH * 0.18)) : 1;
          const weight = fx * fy;
          ax += c.ax * weight;
          ay += c.ay * weight;
        }
      } else {
        const dx = x - c.x;
        const dy = y - c.y;
        const distSq = dx * dx + dy * dy;
        if (distSq < c.radius * c.radius && distSq > 4) {
          const dist = Math.sqrt(distSq);
          const norm = 1 - dist / c.radius;
          const weight = 0.35 + 0.65 * norm;
          const tx = -dy / dist;
          const ty = dx / dist;
          ax += tx * c.swirl * weight - dx / dist * c.pull * weight;
          ay += ty * c.swirl * weight - dy / dist * c.pull * weight;
        }
      }
    }
    return { x: ax, y: ay };
  }
  function stepPhageKinematics(pos, vel, dt, currents) {
    const force = sampleCurrentForce(pos.x, pos.y, currents);
    const damping = Math.max(0, 1 - PHAGE_DRAG * dt);
    vel.x = (vel.x + force.x * dt) * damping;
    vel.y = (vel.y + force.y * dt) * damping;
    pos.x += vel.x * dt;
    pos.y += vel.y * dt;
    let bounced = false;
    const pad = 26;
    if (pos.y < pad) {
      pos.y = pad;
      vel.y = Math.abs(vel.y) * 0.78;
      bounced = true;
    } else if (pos.y > WORLD_HEIGHT - pad) {
      pos.y = WORLD_HEIGHT - pad;
      vel.y = -Math.abs(vel.y) * 0.78;
      bounced = true;
    }
    if (pos.x > WORLD_WIDTH - pad) {
      pos.x = WORLD_WIDTH - pad;
      vel.x = -Math.abs(vel.x) * 0.76;
      bounced = true;
    } else if (pos.x < pad) {
      pos.x = pad;
      vel.x = Math.abs(vel.x) * 0.76;
      bounced = true;
    }
    return bounced;
  }
  function simulateTrajectory(startX, startY, vx, vy, currents, healthyCells = [], steps = 44, stepDt = 0.036) {
    const pts = [];
    const pos = { x: startX, y: startY };
    const vel = { x: vx, y: vy };
    for (let i = 0; i < steps; i++) {
      stepPhageKinematics(pos, vel, stepDt, currents);
      for (let c = 0; c < healthyCells.length; c++) {
        const cell = healthyCells[c];
        const dx = pos.x - cell.x;
        const dy = pos.y - cell.y;
        const minDist = cell.radius + 20;
        const distSq = dx * dx + dy * dy;
        if (distSq < minDist * minDist && distSq > 0.01) {
          const dist = Math.sqrt(distSq);
          const nx = dx / dist;
          const ny = dy / dist;
          pos.x = cell.x + nx * (minDist + 2);
          pos.y = cell.y + ny * (minDist + 2);
          const dot = vel.x * nx + vel.y * ny;
          if (dot < 0) {
            vel.x = (vel.x - 2 * dot * nx) * 0.92;
            vel.y = (vel.y - 2 * dot * ny) * 0.92;
          }
        }
      }
      pts.push({ x: pos.x, y: pos.y });
    }
    return pts;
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
  var GameAudio = class {
    mgr;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.mgr = createAudio({
        bgmVolume: 0.36,
        sfxVolume: 0.65,
        muteStorageKey: "neon_phage_hunter_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async init() {
      if (this.loaded) return;
      this.loaded = true;
      try {
        await this.mgr.load({
          bgm: "assets/audio/bgm_micro_lab.mp3",
          launch: "assets/audio/sfx_launch.wav",
          select: "assets/audio/sfx_select.wav",
          lock: "assets/audio/sfx_lock.wav",
          inject: "assets/audio/sfx_inject.wav",
          burst: "assets/audio/sfx_burst.wav",
          bounce: "assets/audio/sfx_bounce.wav",
          evolve: "assets/audio/sfx_evolve.wav",
          antibiotic: "assets/audio/sfx_antibiotic.wav",
          round_clear: "assets/audio/sfx_round_clear.wav",
          warning: "assets/audio/sfx_warning.wav",
          gameover: "assets/audio/sfx_gameover.wav"
        });
      } catch {
      }
    }
    unlockAndStartBgm() {
      this.mgr.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.mgr.playBgm("bgm", { loop: true, volume: 0.36, fadeMs: 600 });
      }
    }
    play(key, opts) {
      this.mgr.playSfx(key, {
        volume: opts?.volume ?? 0.72,
        rate: opts?.rate ?? 1,
        jitter: opts?.jitter ?? 0.04
      });
    }
    toggleMute() {
      this.mgr.toggleMute();
      return this.mgr.isMuted();
    }
    isMuted() {
      return this.mgr.isMuted();
    }
  };
  var gameAudio = new GameAudio();

  // src/scenes/GameScene.ts
  var GameScene = class extends import_phaser.default.Scene {
    bus = new eventemitter3_default();
    screen = "title";
    currentRoundIndex = 0;
    score = 0;
    highScore = 0;
    lastSpeedBonus = 0;
    isVictory = false;
    selectedReceptor = "triangle";
    antibioticCharge = 0;
    floraTime = 45;
    floraMaxTime = 45;
    aimAngle = -0.32;
    aimPower = 0.72;
    // 0..1
    level;
    isDragging = false;
    launchCooldown = 0;
    nextEntityId = 1;
    simTime = 0;
    warningTimer = 0;
    hudSyncTimer = 0;
    isPaused = false;
    padPrevFire = false;
    padPrevLb = false;
    padPrevRb = false;
    padPrevAb = false;
    // Display layers
    bgImage;
    depthGfx;
    currentGfx;
    aimGfx;
    trailGfx;
    fxGfx;
    launcherBase;
    launcherSprite;
    launcherBadge;
    roundBannerText;
    // Active world entities
    depthParticles = [];
    phages = [];
    superbugs = [];
    healthyCells = [];
    particles = [];
    shockwaves = [];
    // Keyboard keys
    cursors;
    keys;
    resizeHandler = () => this.updateCameraLayout();
    constructor() {
      super({ key: "GameScene" });
    }
    preload() {
      this.load.image("bg_micro", "assets/backgrounds/micro_env.png");
      this.load.image("phage_base", "assets/sprites/phage_base.png");
      this.load.image("bug_cyan", "assets/sprites/bug_cyan.png");
      this.load.image("bug_magenta", "assets/sprites/bug_magenta.png");
      this.load.image("bug_amber", "assets/sprites/bug_amber.png");
      this.load.image("healthy_cell", "assets/sprites/healthy_cell.png");
      this.load.image("launcher", "assets/sprites/launcher.png");
    }
    create() {
      this.screen = "title";
      this.currentRoundIndex = 0;
      this.score = 0;
      this.lastSpeedBonus = 0;
      this.isVictory = false;
      this.selectedReceptor = "triangle";
      this.antibioticCharge = 0;
      this.isDragging = false;
      this.launchCooldown = 0;
      this.simTime = 0;
      this.warningTimer = 0;
      this.isPaused = false;
      this.cameras.main.setBackgroundColor("#06091a");
      this.bgImage = this.add.image(WORLD_WIDTH * 0.5, WORLD_HEIGHT * 0.5, "bg_micro");
      this.bgImage.setDisplaySize(WORLD_WIDTH + 160, WORLD_HEIGHT + 90);
      this.bgImage.setDepth(0);
      this.depthGfx = this.add.graphics().setDepth(2);
      this.currentGfx = this.add.graphics().setDepth(4);
      this.trailGfx = this.add.graphics().setDepth(14);
      this.aimGfx = this.add.graphics().setDepth(15);
      this.launcherBase = this.add.graphics().setDepth(16);
      this.fxGfx = this.add.graphics().setDepth(30);
      this.launcherSprite = this.add.image(135, 430, "launcher").setDepth(18);
      this.launcherSprite.setScale(0.36);
      this.launcherSprite.setOrigin(0.42, 0.58);
      this.launcherBadge = this.add.text(135, 488, "\u25B2 TRI", {
        fontFamily: "Chakra Petch, sans-serif",
        fontSize: "14px",
        fontStyle: "bold",
        color: "#22f2ff",
        stroke: "#06091a",
        strokeThickness: 4
      }).setOrigin(0.5).setDepth(20);
      this.roundBannerText = this.add.text(WORLD_WIDTH * 0.5, 118, "", {
        fontFamily: "Chakra Petch, sans-serif",
        fontSize: "20px",
        fontStyle: "bold",
        color: "#eef4ff",
        stroke: "#06091a",
        strokeThickness: 5,
        align: "center"
      }).setOrigin(0.5).setDepth(35).setAlpha(0);
      this.initDepthParticles();
      this.loadRound(0, false);
      void loadState("neon_phage_high_score", 0).then((val) => {
        if (Number.isFinite(val) && val > this.highScore) {
          this.highScore = val;
          this.emitHud();
        }
      });
      this.setupInput();
      this.updateCameraLayout();
      this.scale.on("resize", this.resizeHandler);
      this.events.once("shutdown", () => {
        this.scale.off("resize", this.resizeHandler);
      });
      this.bus.emit("ready");
      this.emitHud();
    }
    initDepthParticles() {
      this.depthParticles = [];
      const palette = [2290431, 11032055, 3470773, 16727536];
      for (let i = 0; i < 42; i++) {
        this.depthParticles.push({
          x: Math.random() * WORLD_WIDTH,
          y: Math.random() * WORLD_HEIGHT,
          vx: 8 + Math.random() * 18,
          vy: (Math.random() - 0.5) * 14,
          r: 1.5 + Math.random() * 3.2,
          color: palette[i % palette.length],
          alpha: 0.16 + Math.random() * 0.34
        });
      }
    }
    setupInput() {
      if (this.input.keyboard) {
        this.cursors = this.input.keyboard.createCursorKeys();
        this.keys = {
          w: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.W),
          s: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.S),
          a: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.A),
          d: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.D),
          q: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.Q),
          e: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.E),
          f: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.F),
          r: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.R),
          one: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.ONE),
          two: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.TWO),
          three: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.THREE),
          space: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.SPACE),
          enter: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.ENTER),
          shift: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.SHIFT)
        };
        this.keys.one.on("down", () => this.selectReceptor("triangle"));
        this.keys.two.on("down", () => this.selectReceptor("square"));
        this.keys.three.on("down", () => this.selectReceptor("hexagon"));
        this.keys.q.on("down", () => this.cycleReceptor(-1));
        this.keys.e.on("down", () => this.cycleReceptor(1));
        this.keys.f.on("down", () => this.triggerAntibiotic());
        this.keys.shift.on("down", () => this.triggerAntibiotic());
        this.keys.space.on("down", () => {
          if (this.screen === "playing") this.launchCurrentPhage();
        });
        this.keys.enter.on("down", () => {
          if (this.screen === "playing") this.launchCurrentPhage();
        });
        this.keys.r.on("down", () => {
          if (this.screen === "playing") this.restartCurrentRound();
        });
      }
      this.input.on("wheel", (_pointer, _gos, _dx, dy) => {
        if (this.screen !== "playing") return;
        this.cycleReceptor(dy > 0 ? 1 : -1);
      });
      this.input.on("pointerdown", (pointer) => {
        gameAudio.unlockAndStartBgm();
        if (this.screen !== "playing" || this.isPaused) return;
        const target = pointer.event?.target;
        if (target && target !== this.game.canvas) return;
        this.isDragging = true;
        this.updateAimFromPointer(pointer);
      });
      this.input.on("pointermove", (pointer) => {
        if (!this.isDragging || this.screen !== "playing" || this.isPaused) return;
        this.updateAimFromPointer(pointer);
      });
      this.input.on("pointerup", (pointer) => {
        if (!this.isDragging) return;
        this.isDragging = false;
        if (this.screen !== "playing" || this.isPaused) return;
        this.updateAimFromPointer(pointer);
        this.launchCurrentPhage();
      });
    }
    updateAimFromPointer(pointer) {
      const worldPt = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
      const dx = worldPt.x - this.level.launcherX;
      const dy = worldPt.y - this.level.launcherY;
      const dist = Math.hypot(dx, dy);
      if (dist > 14) {
        let angle = Math.atan2(dy, dx);
        const maxArc = import_phaser.default.Math.DegToRad(80);
        angle = import_phaser.default.Math.Clamp(angle, -maxArc, maxArc);
        this.aimAngle = angle;
        this.aimPower = import_phaser.default.Math.Clamp((dist - 40) / 420, 0.18, 1);
      }
    }
    updateCameraLayout() {
      const w = this.scale.width;
      const h = this.scale.height;
      if (!w || !h || !this.cameras?.main) return;
      const zoomX = w / WORLD_WIDTH;
      const zoomY = h / WORLD_HEIGHT;
      const zoom = Math.min(zoomX, zoomY);
      this.cameras.main.setZoom(zoom);
      this.cameras.main.centerOn(WORLD_WIDTH * 0.5, WORLD_HEIGHT * 0.5);
    }
    startNewGame() {
      gameAudio.unlockAndStartBgm();
      this.score = 0;
      this.isVictory = false;
      this.currentRoundIndex = 0;
      this.screen = "playing";
      this.loadRound(0, true);
      this.emitHud();
    }
    startNextRound() {
      gameAudio.unlockAndStartBgm();
      if (this.isVictory || this.currentRoundIndex >= LEVELS.length - 1) {
        this.startNewGame();
        return;
      }
      this.currentRoundIndex += 1;
      this.screen = "playing";
      this.loadRound(this.currentRoundIndex, true);
      this.emitHud();
    }
    restartCurrentRound() {
      gameAudio.unlockAndStartBgm();
      this.screen = "playing";
      this.loadRound(this.currentRoundIndex, true);
      this.emitHud();
    }
    returnToTitle() {
      this.screen = "title";
      this.loadRound(0, false);
      this.emitHud();
    }
    selectReceptor(type) {
      if (this.selectedReceptor === type) return;
      this.selectedReceptor = type;
      if (this.screen === "playing") {
        gameAudio.play("select", { volume: 0.55 });
      }
      this.updateLauncherBadge();
      this.emitHud();
    }
    cycleReceptor(dir) {
      const idx = RECEPTOR_ORDER.indexOf(this.selectedReceptor);
      const next = (idx + dir + RECEPTOR_ORDER.length) % RECEPTOR_ORDER.length;
      this.selectReceptor(RECEPTOR_ORDER[next]);
    }
    clearEntities() {
      for (const p of this.phages) {
        p.sprite.destroy();
        p.ring.destroy();
      }
      this.phages = [];
      for (const b of this.superbugs) {
        b.sprite.destroy();
        b.badgeContainer.destroy();
      }
      this.superbugs = [];
      for (const c of this.healthyCells) {
        c.sprite.destroy();
      }
      this.healthyCells = [];
      this.particles = [];
      this.shockwaves = [];
    }
    loadRound(index, showBanner) {
      this.clearEntities();
      this.level = LEVELS[import_phaser.default.Math.Clamp(index, 0, LEVELS.length - 1)];
      this.floraMaxTime = this.level.floraTime;
      this.floraTime = this.level.floraTime;
      this.antibioticCharge = this.level.startingAntibioticCharge;
      this.launchCooldown = 0;
      this.warningTimer = 0;
      this.isDragging = false;
      this.launcherSprite.setPosition(this.level.launcherX, this.level.launcherY);
      this.launcherBadge.setPosition(this.level.launcherX, this.level.launcherY + 62);
      this.aimAngle = -0.42;
      this.aimPower = 0.72;
      if (this.level.superbugs.length > 0) {
        this.selectedReceptor = this.level.superbugs[0].receptor;
      }
      this.updateLauncherBadge();
      for (const spec of this.level.healthyCells) {
        const sprite = this.add.image(spec.x, spec.y, "healthy_cell").setDepth(10);
        const displaySize = spec.radius * 2.15;
        sprite.setDisplaySize(displaySize, displaySize);
        sprite.setAlpha(0.92);
        this.healthyCells.push({
          baseX: spec.x,
          baseY: spec.y,
          x: spec.x,
          y: spec.y,
          radius: spec.radius,
          driftY: spec.driftY ?? 10,
          phase: Math.random() * Math.PI * 2,
          sprite,
          pulseTimer: 0
        });
      }
      for (const spec of this.level.superbugs) {
        const meta = RECEPTORS[spec.receptor];
        const sprite = this.add.image(spec.x, spec.y, meta.spriteKey).setDepth(12);
        if (spec.receptor === "triangle") {
          sprite.setDisplaySize(108, 54);
        } else {
          sprite.setDisplaySize(86, 86);
        }
        const badgeGfx = this.add.graphics();
        const badgeLabel = this.add.text(0, 0, meta.symbol, {
          fontFamily: "Chakra Petch, sans-serif",
          fontSize: "15px",
          fontStyle: "bold",
          color: meta.colorHex,
          stroke: "#06091a",
          strokeThickness: 3
        }).setOrigin(0.5);
        const badgeContainer = this.add.container(spec.x, spec.y - 54, [badgeGfx, badgeLabel]).setDepth(22);
        const bug = {
          id: this.nextEntityId++,
          baseX: spec.x,
          baseY: spec.y,
          x: spec.x,
          y: spec.y,
          radius: spec.receptor === "triangle" ? 42 : 40,
          receptor: spec.receptor,
          adaptive: Boolean(spec.adaptive),
          mismatchHits: 0,
          evolved: false,
          alive: true,
          infected: false,
          driftY: spec.driftY ?? 14,
          driftSpeed: spec.driftSpeed ?? 1.4,
          phase: Math.random() * Math.PI * 2,
          sprite,
          badgeContainer,
          badgeGraphics: badgeGfx,
          badgeLabel,
          flashTimer: 0
        };
        this.redrawBugBadge(bug);
        this.superbugs.push(bug);
      }
      if (showBanner) {
        this.showRoundBanner(`ROUND ${this.level.id}: ${this.level.name.toUpperCase()}
${this.level.subtitle}`);
      } else {
        this.roundBannerText.setAlpha(0);
      }
    }
    showRoundBanner(msg) {
      this.tweens.killTweensOf(this.roundBannerText);
      this.roundBannerText.setText(msg);
      this.roundBannerText.setAlpha(1);
      this.roundBannerText.setY(156);
      this.tweens.add({
        targets: this.roundBannerText,
        alpha: 0,
        y: 142,
        delay: 2600,
        duration: 600,
        ease: "Cubic.easeOut"
      });
    }
    redrawBugBadge(bug) {
      const g = bug.badgeGraphics;
      g.clear();
      if (bug.evolved) {
        g.fillStyle(2233350, 0.92);
        g.lineStyle(2.5, 16758830, 1);
        g.fillRoundedRect(-54, -14, 108, 28, 8);
        g.strokeRoundedRect(-54, -14, 108, 28, 8);
        bug.badgeLabel.setText("\u26A1 VULNERABLE");
        bug.badgeLabel.setColor("#ffd466");
        bug.badgeLabel.setFontSize("12px");
      } else {
        const meta = RECEPTORS[bug.receptor];
        g.fillStyle(593446, 0.9);
        g.lineStyle(2, meta.colorNum, 0.95);
        const w = bug.adaptive ? 76 : 42;
        g.fillRoundedRect(-w * 0.5, -13, w, 26, 8);
        g.strokeRoundedRect(-w * 0.5, -13, w, 26, 8);
        bug.badgeLabel.setText(bug.adaptive ? `${meta.symbol} ADAPT` : meta.symbol);
        bug.badgeLabel.setColor(meta.colorHex);
        bug.badgeLabel.setFontSize(bug.adaptive ? "12px" : "15px");
      }
    }
    updateLauncherBadge() {
      const meta = RECEPTORS[this.selectedReceptor];
      this.launcherBadge.setText(`${meta.symbol} ${meta.label.toUpperCase()}`);
      this.launcherBadge.setColor(meta.colorHex);
    }
    launchAt(angleRad, powerRatio = 0.78) {
      this.aimAngle = import_phaser.default.Math.Clamp(angleRad, -import_phaser.default.Math.DegToRad(80), import_phaser.default.Math.DegToRad(80));
      this.aimPower = import_phaser.default.Math.Clamp(powerRatio, 0.18, 1);
      this.launchCurrentPhage();
    }
    launchCurrentPhage() {
      if (this.screen !== "playing" || this.isPaused) return;
      if (this.launchCooldown > 0) return;
      const activeCount = this.phages.filter((p) => p.state === "flying").length;
      if (activeCount >= 5) return;
      const speed = import_phaser.default.Math.Linear(MIN_LAUNCH_SPEED, MAX_LAUNCH_SPEED, this.aimPower);
      const nozzleDist = 48;
      const startX = this.level.launcherX + Math.cos(this.aimAngle) * nozzleDist;
      const startY = this.level.launcherY + Math.sin(this.aimAngle) * nozzleDist;
      const vx = Math.cos(this.aimAngle) * speed;
      const vy = Math.sin(this.aimAngle) * speed;
      const sprite = this.add.image(startX, startY, "phage_base").setDepth(17);
      sprite.setDisplaySize(54, 54);
      sprite.setRotation(this.aimAngle + Math.PI * 0.5);
      const ring = this.add.graphics().setDepth(16);
      this.phages.push({
        id: this.nextEntityId++,
        x: startX,
        y: startY,
        vx,
        vy,
        receptor: this.selectedReceptor,
        sprite,
        ring,
        trail: [{ x: startX, y: startY }],
        bounces: 0,
        age: 0,
        state: "flying",
        dockTimer: 0,
        dockOffsetX: 0,
        dockOffsetY: 0,
        dockAngle: 0
      });
      this.launchCooldown = 0.32;
      gameAudio.play("launch", { volume: 0.72 });
      this.tweens.killTweensOf(this.launcherSprite);
      this.launcherSprite.setPosition(
        this.level.launcherX - Math.cos(this.aimAngle) * 9,
        this.level.launcherY - Math.sin(this.aimAngle) * 9
      );
      this.tweens.add({
        targets: this.launcherSprite,
        x: this.level.launcherX,
        y: this.level.launcherY,
        duration: 180,
        ease: "Back.easeOut"
      });
      this.spawnBurst(startX, startY, RECEPTORS[this.selectedReceptor].colorNum, 7, 150);
    }
    triggerAntibiotic() {
      if (this.screen !== "playing" || this.isPaused) return;
      if (this.antibioticCharge < 100) return;
      this.antibioticCharge = 0;
      gameAudio.play("antibiotic", { volume: 0.85 });
      this.cameras.main.shake(220, 6e-3);
      this.shockwaves.push({
        x: this.level.launcherX,
        y: this.level.launcherY,
        radius: 24,
        maxRadius: 1380,
        color: 16762941,
        alpha: 0.95,
        lineWidth: 10,
        isAntibiotic: true,
        hitBugIds: /* @__PURE__ */ new Set()
      });
      this.spawnFloatingText(this.level.launcherX + 90, this.level.launcherY - 56, "\u26A1 ANTIBIOTIC PULSE!", "#ffd466");
      this.emitHud();
    }
    pauseGame() {
      this.isPaused = true;
    }
    resumeGame() {
      this.isPaused = false;
    }
    sim(seconds) {
      const clamped = import_phaser.default.Math.Clamp(seconds, 0, 15);
      const step = 1 / 60;
      let remaining = clamped;
      while (remaining > 1e-4) {
        const dt = Math.min(step, remaining);
        this.stepSimulation(dt);
        remaining -= dt;
      }
      this.renderDynamicLayers();
      this.emitHud();
    }
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.05);
      if (!this.isPaused) {
        this.stepSimulation(dt);
      }
      this.renderDynamicLayers();
    }
    pollKeyboardAndGamepad(dt) {
      if (this.screen !== "playing") return;
      const rotSpeed = 1.65;
      const pwrSpeed = 0.7;
      if (this.cursors?.up.isDown || this.keys?.w.isDown) {
        this.aimAngle = Math.max(-import_phaser.default.Math.DegToRad(80), this.aimAngle - rotSpeed * dt);
      }
      if (this.cursors?.down.isDown || this.keys?.s.isDown) {
        this.aimAngle = Math.min(import_phaser.default.Math.DegToRad(80), this.aimAngle + rotSpeed * dt);
      }
      if (this.cursors?.right.isDown || this.keys?.d.isDown) {
        this.aimPower = Math.min(1, this.aimPower + pwrSpeed * dt);
      }
      if (this.cursors?.left.isDown || this.keys?.a.isDown) {
        this.aimPower = Math.max(0.18, this.aimPower - pwrSpeed * dt);
      }
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      const pad = pads && pads[0];
      if (pad) {
        const ax = pad.axes[0] ?? 0;
        const ay = pad.axes[1] ?? 0;
        if (Math.abs(ay) > 0.2) {
          this.aimAngle = import_phaser.default.Math.Clamp(
            this.aimAngle + ay * rotSpeed * dt,
            -import_phaser.default.Math.DegToRad(80),
            import_phaser.default.Math.DegToRad(80)
          );
        }
        if (Math.abs(ax) > 0.2) {
          this.aimPower = import_phaser.default.Math.Clamp(this.aimPower + ax * pwrSpeed * dt, 0.18, 1);
        }
        const fireDown = Boolean(pad.buttons[0]?.pressed || pad.buttons[7]?.pressed);
        if (fireDown && !this.padPrevFire) this.launchCurrentPhage();
        this.padPrevFire = fireDown;
        const lbDown = Boolean(pad.buttons[4]?.pressed);
        if (lbDown && !this.padPrevLb) this.cycleReceptor(-1);
        this.padPrevLb = lbDown;
        const rbDown = Boolean(pad.buttons[5]?.pressed);
        if (rbDown && !this.padPrevRb) this.cycleReceptor(1);
        this.padPrevRb = rbDown;
        const abDown = Boolean(pad.buttons[2]?.pressed || pad.buttons[3]?.pressed);
        if (abDown && !this.padPrevAb) this.triggerAntibiotic();
        this.padPrevAb = abDown;
      }
    }
    stepSimulation(dt) {
      this.simTime += dt;
      if (this.launchCooldown > 0) this.launchCooldown = Math.max(0, this.launchCooldown - dt);
      this.pollKeyboardAndGamepad(dt);
      for (const dp of this.depthParticles) {
        dp.x += dp.vx * dt;
        dp.y += dp.vy * dt + Math.sin(this.simTime * 0.8 + dp.x * 0.01) * 4 * dt;
        if (dp.x > WORLD_WIDTH + 10) dp.x = -10;
        if (dp.y < -10) dp.y = WORLD_HEIGHT + 10;
        if (dp.y > WORLD_HEIGHT + 10) dp.y = -10;
      }
      for (const cell of this.healthyCells) {
        cell.y = cell.baseY + Math.sin(this.simTime * 1.1 + cell.phase) * cell.driftY;
        cell.sprite.setPosition(cell.x, cell.y);
        if (cell.pulseTimer > 0) {
          cell.pulseTimer = Math.max(0, cell.pulseTimer - dt);
          const s = 1 + Math.sin(cell.pulseTimer * Math.PI * 4) * 0.08;
          cell.sprite.setDisplaySize(cell.radius * 2.15 * s, cell.radius * 2.15 * s);
        }
      }
      for (const bug of this.superbugs) {
        if (!bug.alive) continue;
        bug.y = bug.baseY + Math.sin(this.simTime * bug.driftSpeed + bug.phase) * bug.driftY;
        bug.sprite.setPosition(bug.x, bug.y);
        bug.badgeContainer.setPosition(bug.x, bug.y - (bug.receptor === "triangle" ? 44 : 55));
        if (bug.flashTimer > 0) {
          bug.flashTimer = Math.max(0, bug.flashTimer - dt);
          if (bug.flashTimer <= 0) {
            if (bug.evolved) {
              bug.sprite.setTint(16763213).setTintMode(import_phaser.default.TintModes.MULTIPLY);
            } else {
              bug.sprite.clearTint().setTintMode(import_phaser.default.TintModes.MULTIPLY);
            }
          }
        }
      }
      this.launcherSprite.setRotation(this.aimAngle);
      for (let i = this.phages.length - 1; i >= 0; i--) {
        const p = this.phages[i];
        p.age += dt;
        if (p.state === "flying") {
          const pos = { x: p.x, y: p.y };
          const vel = { x: p.vx, y: p.vy };
          const wallBounce = stepPhageKinematics(pos, vel, dt, this.level.currents);
          p.x = pos.x;
          p.y = pos.y;
          p.vx = vel.x;
          p.vy = vel.y;
          if (wallBounce) {
            p.bounces += 1;
            gameAudio.play("bounce", { volume: 0.35, rate: 1.15 });
            this.spawnBurst(p.x, p.y, 9133302, 5, 110);
          }
          p.sprite.setPosition(p.x, p.y);
          const heading = Math.atan2(p.vy, p.vx);
          p.sprite.setRotation(heading + Math.PI * 0.5);
          p.trail.push({ x: p.x, y: p.y });
          if (p.trail.length > 22) p.trail.shift();
          for (const cell of this.healthyCells) {
            const dx = p.x - cell.x;
            const dy = p.y - cell.y;
            const minDist = cell.radius + 20;
            const distSq = dx * dx + dy * dy;
            if (distSq < minDist * minDist && distSq > 0.01) {
              const dist = Math.sqrt(distSq);
              const nx = dx / dist;
              const ny = dy / dist;
              p.x = cell.x + nx * (minDist + 2);
              p.y = cell.y + ny * (minDist + 2);
              const dot = p.vx * nx + p.vy * ny;
              if (dot < 0) {
                p.vx = (p.vx - 2 * dot * nx) * 0.92;
                p.vy = (p.vy - 2 * dot * ny) * 0.92;
              }
              cell.pulseTimer = 0.35;
              p.bounces += 1;
              gameAudio.play("bounce", { volume: 0.45, rate: 1.3 });
              this.shockwaves.push({
                x: cell.x,
                y: cell.y,
                radius: cell.radius * 0.9,
                maxRadius: cell.radius + 32,
                color: 3470773,
                alpha: 0.75,
                lineWidth: 3
              });
              this.spawnFloatingText(cell.x, cell.y - cell.radius - 12, "FLORA SAFE", "#34f5b5", 12);
            }
          }
          for (const bug of this.superbugs) {
            if (!bug.alive) continue;
            const dx = p.x - bug.x;
            const dy = p.y - bug.y;
            const hitDist = bug.radius + 20;
            if (dx * dx + dy * dy <= hitDist * hitDist) {
              this.handlePhageHitBug(p, bug);
              break;
            }
          }
          if (p.age > 5.2 || p.bounces > 4) {
            this.spawnBurst(p.x, p.y, 11032055, 6, 90);
            p.state = "done";
          }
        } else if (p.state === "docking" && p.dockTarget) {
          p.dockTimer += dt;
          const bug = p.dockTarget;
          if (!bug.alive) {
            p.state = "done";
          } else {
            p.x = bug.x + p.dockOffsetX;
            p.y = bug.y + p.dockOffsetY;
            p.sprite.setPosition(p.x, p.y);
            p.sprite.setRotation(p.dockAngle);
            const pulse = 1 + Math.sin(p.dockTimer * 36) * 0.08;
            p.sprite.setDisplaySize(54 * pulse, 54 * (2 - pulse));
            if (p.dockTimer >= 0.46) {
              this.lyseSuperbug(bug, "phage");
              p.state = "done";
            }
          }
        }
        if (p.state === "done") {
          p.sprite.destroy();
          p.ring.destroy();
          this.phages.splice(i, 1);
        }
      }
      for (let i = this.shockwaves.length - 1; i >= 0; i--) {
        const sw = this.shockwaves[i];
        const speed = sw.isAntibiotic ? 1450 : 280;
        sw.radius += speed * dt;
        const t = sw.radius / sw.maxRadius;
        sw.alpha = Math.max(0, 1 - t);
        if (sw.isAntibiotic && sw.hitBugIds) {
          for (const bug of this.superbugs) {
            if (!bug.alive || !bug.evolved || sw.hitBugIds.has(bug.id)) continue;
            const dist = Math.hypot(bug.x - sw.x, bug.y - sw.y);
            if (dist <= sw.radius + bug.radius * 0.5) {
              sw.hitBugIds.add(bug.id);
              this.lyseSuperbug(bug, "antibiotic");
            }
          }
        }
        if (sw.radius >= sw.maxRadius) {
          this.shockwaves.splice(i, 1);
        }
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.life += dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vx *= 0.96;
        pt.vy *= 0.96;
        pt.rot += pt.vrot * dt;
        pt.alpha = Math.max(0, 1 - pt.life / pt.maxLife);
        if (pt.life >= pt.maxLife) {
          this.particles.splice(i, 1);
        }
      }
      if (this.screen === "playing") {
        this.floraTime = Math.max(0, this.floraTime - dt);
        const hasVulnerable = this.superbugs.some((b) => b.alive && b.evolved);
        const trickleRate = hasVulnerable ? 14 : 3.5;
        if (this.antibioticCharge < 100) {
          this.antibioticCharge = Math.min(100, this.antibioticCharge + trickleRate * dt);
        }
        if (this.floraTime <= 10 && this.floraTime > 0) {
          this.warningTimer -= dt;
          if (this.warningTimer <= 0) {
            this.warningTimer = 1;
            gameAudio.play("warning", { volume: 0.4 });
          }
        }
        if (this.floraTime <= 0) {
          this.triggerGameOver();
        } else {
          const aliveCount = this.superbugs.filter((b) => b.alive).length;
          if (aliveCount === 0) {
            this.triggerRoundClear();
          }
        }
        this.hudSyncTimer += dt;
        if (this.hudSyncTimer >= 0.08) {
          this.hudSyncTimer = 0;
          this.emitHud();
        }
      }
    }
    handlePhageHitBug(p, bug) {
      if (bug.evolved) {
        this.deflectPhageOffBug(p, bug);
        gameAudio.play("bounce", { volume: 0.55, rate: 0.85 });
        this.spawnFloatingText(bug.x, bug.y - 36, "RESISTANT! USE \u26A1 PULSE", "#ffd466", 13);
        return;
      }
      if (!bug.infected && p.receptor === bug.receptor) {
        bug.infected = true;
        p.state = "docking";
        p.dockTarget = bug;
        p.dockTimer = 0;
        const angle = Math.atan2(p.y - bug.y, p.x - bug.x);
        const dockDist = bug.radius + 14;
        p.dockOffsetX = Math.cos(angle) * dockDist;
        p.dockOffsetY = Math.sin(angle) * dockDist;
        p.dockAngle = angle - Math.PI * 0.5;
        p.vx = 0;
        p.vy = 0;
        bug.flashTimer = 0.14;
        bug.sprite.setTint(14202110).setTintMode(import_phaser.default.TintModes.FILL);
        gameAudio.play("lock", { volume: 0.72 });
        gameAudio.play("inject", { volume: 0.65 });
        this.spawnFloatingText(bug.x, bug.y - 38, "DNA INJECTING...", "#d8b4fe", 13);
        return;
      }
      this.deflectPhageOffBug(p, bug);
      bug.mismatchHits += 1;
      bug.flashTimer = 0.12;
      bug.sprite.setTint(16739201).setTintMode(import_phaser.default.TintModes.FILL);
      const shouldEvolve = bug.adaptive || bug.mismatchHits >= 2;
      if (shouldEvolve && !bug.evolved && !bug.infected) {
        bug.evolved = true;
        this.redrawBugBadge(bug);
        bug.sprite.setTint(16763213).setTintMode(import_phaser.default.TintModes.MULTIPLY);
        gameAudio.play("evolve", { volume: 0.78 });
        this.shockwaves.push({
          x: bug.x,
          y: bug.y,
          radius: 16,
          maxRadius: 95,
          color: 16758830,
          alpha: 0.9,
          lineWidth: 4
        });
        this.spawnFloatingText(bug.x, bug.y - 44, "EVOLVED! \u26A1 VULNERABLE", "#ffd466", 14);
        this.antibioticCharge = Math.min(100, this.antibioticCharge + 30);
        this.emitHud();
      } else {
        gameAudio.play("bounce", { volume: 0.52, rate: 0.95 });
        const needSym = RECEPTORS[bug.receptor].symbol;
        this.spawnFloatingText(bug.x, bug.y - 36, `MISMATCH \xB7 NEED ${needSym}`, "#ff8da1", 13);
      }
    }
    deflectPhageOffBug(p, bug) {
      const dx = p.x - bug.x;
      const dy = p.y - bug.y;
      const dist = Math.max(1, Math.hypot(dx, dy));
      const nx = dx / dist;
      const ny = dy / dist;
      p.x = bug.x + nx * (bug.radius + 24);
      p.y = bug.y + ny * (bug.radius + 24);
      const dot = p.vx * nx + p.vy * ny;
      if (dot < 0) {
        p.vx = (p.vx - 2 * dot * nx) * 0.84;
        p.vy = (p.vy - 2 * dot * ny) * 0.84;
      }
      p.bounces += 1;
      this.spawnBurst(p.x, p.y, 16739201, 6, 130);
    }
    lyseSuperbug(bug, source) {
      if (!bug.alive) return;
      bug.alive = false;
      bug.sprite.setVisible(false);
      bug.badgeContainer.setVisible(false);
      const pts = source === "antibiotic" ? 250 : 150;
      this.score += pts;
      if (this.score > this.highScore) {
        this.highScore = this.score;
        void saveState("neon_phage_high_score", this.highScore);
      }
      if (source === "phage") {
        this.antibioticCharge = Math.min(100, this.antibioticCharge + 35);
      }
      const burstColor = source === "antibiotic" ? 16762941 : RECEPTORS[bug.receptor].colorNum;
      this.spawnBurst(bug.x, bug.y, burstColor, 20, 260);
      this.spawnBurst(bug.x, bug.y, 14202110, 10, 180);
      this.shockwaves.push({
        x: bug.x,
        y: bug.y,
        radius: 14,
        maxRadius: 120,
        color: burstColor,
        alpha: 0.95,
        lineWidth: 5
      });
      gameAudio.play("burst", { volume: 0.78 });
      this.cameras.main.shake(120, 45e-4);
      const label = source === "antibiotic" ? `TRADE-OFF +${pts}` : `LYSIS +${pts}`;
      this.spawnFloatingText(bug.x, bug.y - 12, label, source === "antibiotic" ? "#ffd466" : "#22f2ff", 17);
      this.emitHud();
    }
    spawnBurst(x, y, color, count, maxSpeed) {
      const shapes = ["tri", "sq", "hex", "dot"];
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 45 + Math.random() * maxSpeed;
        this.particles.push({
          x,
          y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          size: 3.5 + Math.random() * 6,
          color,
          alpha: 1,
          life: 0,
          maxLife: 0.36 + Math.random() * 0.34,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 10,
          shape: shapes[i % shapes.length]
        });
      }
    }
    spawnFloatingText(x, y, text, color, size = 15) {
      const t = this.add.text(x, y, text, {
        fontFamily: "Chakra Petch, sans-serif",
        fontSize: `${size}px`,
        fontStyle: "bold",
        color,
        stroke: "#06091a",
        strokeThickness: 4
      }).setOrigin(0.5).setDepth(34);
      this.tweens.add({
        targets: t,
        y: y - 42,
        alpha: 0,
        duration: 900,
        ease: "Cubic.easeOut",
        onComplete: () => t.destroy()
      });
    }
    triggerRoundClear() {
      if (this.screen !== "playing") return;
      this.screen = "roundclear";
      this.isDragging = false;
      this.lastSpeedBonus = Math.round(this.floraTime * 15);
      this.score += this.lastSpeedBonus;
      if (this.score > this.highScore) {
        this.highScore = this.score;
        void saveState("neon_phage_high_score", this.highScore);
      }
      this.isVictory = this.currentRoundIndex >= LEVELS.length - 1;
      gameAudio.play("round_clear", { volume: 0.85 });
      this.emitHud();
    }
    triggerGameOver() {
      if (this.screen !== "playing") return;
      this.screen = "gameover";
      this.isDragging = false;
      if (this.score > this.highScore) {
        this.highScore = this.score;
        void saveState("neon_phage_high_score", this.highScore);
      }
      gameAudio.play("gameover", { volume: 0.8 });
      this.emitHud();
    }
    renderDynamicLayers() {
      this.depthGfx.clear();
      for (const dp of this.depthParticles) {
        this.depthGfx.fillStyle(dp.color, dp.alpha);
        this.depthGfx.fillCircle(dp.x, dp.y, dp.r);
      }
      this.currentGfx.clear();
      for (const c of this.level.currents) {
        this.drawCurrentZone(this.currentGfx, c);
      }
      this.launcherBase.clear();
      const lx = this.level.launcherX;
      const ly = this.level.launcherY;
      const recColor = RECEPTORS[this.selectedReceptor].colorNum;
      this.launcherBase.fillStyle(725552, 0.82);
      this.launcherBase.lineStyle(2, recColor, 0.75);
      this.launcherBase.fillCircle(lx, ly, 42);
      this.launcherBase.strokeCircle(lx, ly, 42);
      this.launcherBase.lineStyle(4, recColor, 0.9);
      this.launcherBase.beginPath();
      this.launcherBase.arc(lx, ly, 50, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * this.aimPower);
      this.launcherBase.strokePath();
      this.aimGfx.clear();
      if (this.screen === "playing") {
        const speed = import_phaser.default.Math.Linear(MIN_LAUNCH_SPEED, MAX_LAUNCH_SPEED, this.aimPower);
        const startX = lx + Math.cos(this.aimAngle) * 48;
        const startY = ly + Math.sin(this.aimAngle) * 48;
        const pts = simulateTrajectory(
          startX,
          startY,
          Math.cos(this.aimAngle) * speed,
          Math.sin(this.aimAngle) * speed,
          this.level.currents,
          this.healthyCells,
          36,
          0.035
        );
        for (let i = 0; i < pts.length; i++) {
          const frac = 1 - i / pts.length;
          const r = 2.4 + frac * 3.2;
          const alpha = (this.isDragging ? 0.92 : 0.52) * frac;
          this.aimGfx.fillStyle(recColor, alpha);
          this.aimGfx.fillCircle(pts[i].x, pts[i].y, r);
        }
      }
      this.trailGfx.clear();
      for (const p of this.phages) {
        const col = RECEPTORS[p.receptor].colorNum;
        if (p.trail.length > 1) {
          for (let i = 1; i < p.trail.length; i++) {
            const frac = i / p.trail.length;
            this.trailGfx.lineStyle(1.5 + frac * 3.5, col, frac * 0.55);
            this.trailGfx.lineBetween(p.trail[i - 1].x, p.trail[i - 1].y, p.trail[i].x, p.trail[i].y);
          }
        }
        p.ring.clear();
        p.ring.lineStyle(2.5, col, 0.9);
        p.ring.strokeCircle(p.x, p.y, 24);
        if (p.state === "docking" && p.dockTarget && p.dockTarget.alive) {
          const bx = p.dockTarget.x;
          const by = p.dockTarget.y;
          this.trailGfx.lineStyle(4, 14202110, 0.95);
          this.trailGfx.lineBetween(p.x, p.y, bx, by);
          this.trailGfx.lineStyle(2, 2290431, 0.9);
          const segs = 7;
          for (let s = 0; s < segs; s++) {
            const t0 = s / segs;
            const t1 = (s + 1) / segs;
            const mx = import_phaser.default.Math.Linear(p.x, bx, t0);
            const my = import_phaser.default.Math.Linear(p.y, by, t0);
            const nx = import_phaser.default.Math.Linear(p.x, bx, t1);
            const ny = import_phaser.default.Math.Linear(p.y, by, t1);
            const wave = Math.sin(this.simTime * 35 + s * 1.6) * 7;
            this.trailGfx.lineBetween(mx, my + wave, nx, ny - wave);
          }
        }
      }
      this.fxGfx.clear();
      for (const bug of this.superbugs) {
        if (!bug.alive) continue;
        if (bug.evolved) {
          const pulse = 0.65 + 0.35 * Math.sin(this.simTime * 8);
          this.fxGfx.lineStyle(3, 16762941, pulse);
          this.fxGfx.strokeCircle(bug.x, bug.y, bug.radius + 9);
          const r1 = bug.radius + 4;
          const r2 = bug.radius + 16;
          for (let k = 0; k < 4; k++) {
            const a = k * Math.PI / 2 + this.simTime * 1.4;
            this.fxGfx.lineBetween(
              bug.x + Math.cos(a) * r1,
              bug.y + Math.sin(a) * r1,
              bug.x + Math.cos(a) * r2,
              bug.y + Math.sin(a) * r2
            );
          }
        } else if (bug.adaptive) {
          this.fxGfx.lineStyle(2, 16758830, 0.45);
          this.fxGfx.strokeCircle(bug.x, bug.y, bug.radius + 7);
        }
      }
      for (const sw of this.shockwaves) {
        this.fxGfx.lineStyle(sw.lineWidth, sw.color, sw.alpha);
        this.fxGfx.strokeCircle(sw.x, sw.y, sw.radius);
        if (sw.isAntibiotic) {
          this.fxGfx.lineStyle(3, 2290431, sw.alpha * 0.75);
          this.fxGfx.strokeCircle(sw.x, sw.y, Math.max(4, sw.radius - 18));
        }
      }
      for (const pt of this.particles) {
        this.fxGfx.fillStyle(pt.color, pt.alpha);
        if (pt.shape === "dot") {
          this.fxGfx.fillCircle(pt.x, pt.y, pt.size * 0.7);
        } else if (pt.shape === "sq") {
          this.fxGfx.fillRect(pt.x - pt.size * 0.5, pt.y - pt.size * 0.5, pt.size, pt.size);
        } else {
          const sides = pt.shape === "tri" ? 3 : 6;
          this.fxGfx.beginPath();
          for (let s = 0; s < sides; s++) {
            const a = pt.rot + s * Math.PI * 2 / sides;
            const px = pt.x + Math.cos(a) * pt.size;
            const py = pt.y + Math.sin(a) * pt.size;
            if (s === 0) this.fxGfx.moveTo(px, py);
            else this.fxGfx.lineTo(px, py);
          }
          this.fxGfx.closePath();
          this.fxGfx.fillPath();
        }
      }
    }
    drawCurrentZone(g, c) {
      if (c.kind === "stream") {
        const left = c.x - c.width * 0.5;
        const top = c.y - c.height * 0.5;
        g.fillStyle(1461882, 0.22);
        g.lineStyle(1.5, 2290431, 0.32);
        g.fillRoundedRect(left, top, c.width, c.height, 20);
        g.strokeRoundedRect(left, top, c.width, c.height, 20);
        const mag = Math.max(1, Math.hypot(c.ax, c.ay));
        const ux = c.ax / mag;
        const uy = c.ay / mag;
        const px = -uy;
        const py = ux;
        const cols = Math.max(2, Math.floor(c.width / 75));
        const rows = Math.max(2, Math.floor(c.height / 75));
        const flowShift = this.simTime * 72 % 64;
        g.lineStyle(2, 2290431, 0.55);
        for (let ix = 0; ix < cols; ix++) {
          for (let iy = 0; iy < rows; iy++) {
            const bx = left + (ix + 0.5) / cols * c.width;
            const by = top + (iy + 0.5) / rows * c.height;
            const offset = (flowShift + (ix + iy) * 19) % 64 - 32;
            const cx = bx + ux * offset;
            const cy = by + uy * offset;
            if (cx < left + 12 || cx > left + c.width - 12 || cy < top + 12 || cy > top + c.height - 12) continue;
            const tipX = cx + ux * 8;
            const tipY = cy + uy * 8;
            const w1X = cx - ux * 5 + px * 7;
            const w1Y = cy - uy * 5 + py * 7;
            const w2X = cx - ux * 5 - px * 7;
            const w2Y = cy - uy * 5 - py * 7;
            g.lineBetween(w1X, w1Y, tipX, tipY);
            g.lineBetween(w2X, w2Y, tipX, tipY);
          }
        }
      } else {
        g.fillStyle(3018853, 0.22);
        g.lineStyle(1.5, 11032055, 0.36);
        g.fillCircle(c.x, c.y, c.radius);
        g.strokeCircle(c.x, c.y, c.radius);
        const dir = c.swirl >= 0 ? 1 : -1;
        const baseRot = this.simTime * 1.7 * dir;
        for (let ring = 1; ring <= 3; ring++) {
          const rr = c.radius * ring / 3.4;
          const alpha = 0.25 + ring / 3 * 0.35;
          g.lineStyle(2, ring % 2 === 0 ? 2290431 : 12616956, alpha);
          for (let arm = 0; arm < 3; arm++) {
            const startA = baseRot + arm * (Math.PI * 2 / 3) + ring * 0.5;
            const endA = startA + 0.9 * dir;
            g.beginPath();
            g.arc(c.x, c.y, rr, Math.min(startA, endA), Math.max(startA, endA));
            g.strokePath();
          }
        }
      }
    }
    getHudSnapshot() {
      const aliveBugs = this.superbugs.filter((b) => b.alive);
      return {
        screen: this.screen,
        round: this.currentRoundIndex + 1,
        totalRounds: LEVELS.length,
        roundName: this.level?.name ?? "Vascular Entry",
        bugsRemaining: aliveBugs.length,
        vulnerableBugs: aliveBugs.filter((b) => b.evolved).length,
        floraTime: this.floraTime,
        floraMaxTime: this.floraMaxTime,
        score: this.score,
        highScore: this.highScore,
        selectedReceptor: this.selectedReceptor,
        antibioticCharge: this.antibioticCharge,
        lastSpeedBonus: this.lastSpeedBonus,
        isVictory: this.isVictory,
        muted: gameAudio.isMuted()
      };
    }
    emitHud() {
      this.bus.emit("hud", this.getHudSnapshot());
    }
  };

  // src/ui.ts
  function bindHudAndOverlays(scene) {
    const uiLayer = document.getElementById("ui-layer");
    const titleOverlay = document.getElementById("title-overlay");
    const roundOverlay = document.getElementById("round-overlay");
    const gameoverOverlay = document.getElementById("gameover-overlay");
    const btnPlay = document.getElementById("btn-play");
    const btnNextRound = document.getElementById("btn-next-round");
    const btnReplayRound = document.getElementById("btn-replay-round");
    const btnRetry = document.getElementById("btn-retry");
    const btnTitle = document.getElementById("btn-title");
    const btnMute = document.getElementById("btn-mute");
    const btnRestartHud = document.getElementById("btn-restart-hud");
    const btnAntibiotic = document.getElementById("btn-antibiotic");
    const hudRound = document.getElementById("hud-round");
    const hudBugs = document.getElementById("hud-bugs");
    const hudTimer = document.getElementById("hud-timer");
    const hudFloraBar = document.getElementById("hud-flora-bar");
    const hudScore = document.getElementById("hud-score");
    const titleHighscore = document.getElementById("title-highscore");
    const controlHint = document.getElementById("control-hint");
    const abBtnText = document.getElementById("ab-btn-text");
    const abFill = document.getElementById("ab-fill");
    const roundKicker = document.getElementById("round-kicker");
    const roundTitle = document.getElementById("round-title");
    const roundDesc = document.getElementById("round-desc");
    const roundBonus = document.getElementById("round-bonus");
    const roundScore = document.getElementById("round-score");
    const roundBest = document.getElementById("round-best");
    const goRound = document.getElementById("go-round");
    const goScore = document.getElementById("go-score");
    const goBest = document.getElementById("go-best");
    const recButtons = Array.from(document.querySelectorAll(".receptor-btn"));
    if (window.matchMedia && window.matchMedia("(pointer: coarse)").matches) {
      controlHint.textContent = "Drag to aim & release to launch \xB7 Tap locks & Pulse";
    }
    scene.bus.on("ready", () => {
      btnPlay.disabled = false;
      btnPlay.textContent = "Play";
    });
    btnPlay.addEventListener("click", () => scene.startNewGame());
    btnNextRound.addEventListener("click", () => scene.startNextRound());
    btnReplayRound.addEventListener("click", () => scene.restartCurrentRound());
    btnRetry.addEventListener("click", () => scene.restartCurrentRound());
    btnTitle.addEventListener("click", () => scene.returnToTitle());
    btnRestartHud.addEventListener("click", () => scene.restartCurrentRound());
    btnAntibiotic.addEventListener("click", () => scene.triggerAntibiotic());
    btnMute.addEventListener("click", () => {
      const muted = gameAudio.toggleMute();
      btnMute.textContent = muted ? "MUTE" : "SFX";
    });
    for (const btn of recButtons) {
      btn.addEventListener("click", () => {
        const type = btn.dataset.type;
        if (type) scene.selectReceptor(type);
      });
    }
    const updateUI = (snap) => {
      titleOverlay.classList.toggle("hidden", snap.screen !== "title");
      roundOverlay.classList.toggle("hidden", snap.screen !== "roundclear");
      gameoverOverlay.classList.toggle("hidden", snap.screen !== "gameover");
      uiLayer.classList.toggle("hidden", snap.screen !== "playing");
      titleHighscore.textContent = `Best Score: ${snap.highScore.toLocaleString()}`;
      btnMute.textContent = snap.muted ? "MUTE" : "SFX";
      hudRound.textContent = `${snap.round} / ${snap.totalRounds}`;
      hudBugs.textContent = `${snap.bugsRemaining}`;
      hudScore.textContent = snap.score.toLocaleString();
      const pct = snap.floraMaxTime > 0 ? Math.max(0, snap.floraTime / snap.floraMaxTime * 100) : 0;
      hudTimer.textContent = `${snap.floraTime.toFixed(1)}s`;
      hudFloraBar.style.width = `${pct.toFixed(1)}%`;
      const isWarn = snap.floraTime <= 10;
      hudFloraBar.classList.toggle("warning", isWarn);
      hudTimer.style.color = isWarn ? "#ff4769" : "#34f5b5";
      for (const btn of recButtons) {
        btn.classList.toggle("active", btn.dataset.type === snap.selectedReceptor);
      }
      const abPct = Math.round(snap.antibioticCharge);
      const abReady = abPct >= 100;
      abFill.style.width = `${abPct}%`;
      btnAntibiotic.disabled = !abReady;
      btnAntibiotic.classList.toggle("ready", abReady);
      abBtnText.textContent = abReady ? snap.vulnerableBugs > 0 ? `\u26A1 FIRE PULSE (${snap.vulnerableBugs})` : "\u26A1 PULSE READY [F]" : `\u26A1 Antibiotic ${abPct}%`;
      if (snap.screen === "roundclear") {
        roundKicker.textContent = snap.isVictory ? "Microbiome Restored" : "Sector Sterilized";
        roundTitle.textContent = snap.isVictory ? "ALL SECTORS CLEARED!" : `ROUND ${snap.round} CLEARED`;
        roundDesc.textContent = snap.isVictory ? "Outstanding bioengineering! Every superbug outbreak was neutralized while healthy gut flora thrived." : `${snap.roundName} sanitized ahead of the flora timer.`;
        roundBonus.textContent = `+${snap.lastSpeedBonus.toLocaleString()}`;
        roundScore.textContent = snap.score.toLocaleString();
        roundBest.textContent = snap.highScore.toLocaleString();
        btnNextRound.textContent = snap.isVictory ? "Play Again" : "Next Round";
      }
      if (snap.screen === "gameover") {
        goRound.textContent = `${snap.round} / ${snap.totalRounds}`;
        goScore.textContent = snap.score.toLocaleString();
        goBest.textContent = snap.highScore.toLocaleString();
      }
    };
    scene.bus.on("hud", updateUI);
  }

  // src/main.ts
  async function boot() {
    if (document.fonts && document.fonts.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    void gameAudio.init();
    const gameScene = new GameScene();
    bindHudAndOverlays(gameScene);
    const config = {
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#06091a",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [gameScene]
    };
    const game = new import_phaser2.default.Game(config);
    game.events.once("ready", () => {
      const canvas = game.canvas;
      if (canvas) {
        canvas.addEventListener("webglcontextlost", (ev) => {
          ev.preventDefault();
          gameScene.pauseGame();
        });
        canvas.addEventListener("webglcontextrestored", () => {
          gameScene.resumeGame();
        });
      }
    });
    window.game = {
      get state() {
        const snap = gameScene.getHudSnapshot();
        return {
          screen: snap.screen,
          score: snap.score,
          lives: snap.floraTime > 0 ? 1 : 0,
          round: snap.round,
          bugsRemaining: snap.bugsRemaining,
          floraTime: Math.round(snap.floraTime * 10) / 10,
          selectedReceptor: snap.selectedReceptor,
          antibioticCharge: Math.round(snap.antibioticCharge),
          player: {
            x: 135,
            y: 430,
            aimAngle: Math.round(gameScene.aimAngle * 100) / 100,
            aimPower: Math.round(gameScene.aimPower * 100) / 100
          }
        };
      },
      sim(seconds) {
        gameScene.sim(seconds);
      },
      pause() {
        gameScene.pauseGame();
      },
      resume() {
        gameScene.resumeGame();
      },
      startGame() {
        gameScene.startNewGame();
      },
      selectReceptor(type) {
        gameScene.selectReceptor(type);
      },
      triggerAntibiotic() {
        gameScene.triggerAntibiotic();
      },
      launchAt(angleRad, powerRatio) {
        gameScene.launchAt(angleRad, powerRatio);
      }
    };
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLW1GVWlzMi9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi9zcmMvc2NlbmVzL0dhbWVTY2VuZS50cyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL2V2ZW50ZW1pdHRlcjMvaW5kZXgubWpzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vc3JjL3R5cGVzLnRzIiwgIi4uL3NyYy9sZXZlbHMudHMiLCAiLi4vc3JjL3BoeXNpY3MudHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL3VpLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgIid1c2Ugc3RyaWN0JztcblxudmFyIGhhcyA9IE9iamVjdC5wcm90b3R5cGUuaGFzT3duUHJvcGVydHlcbiAgLCBwcmVmaXggPSAnfic7XG5cbi8qKlxuICogQ29uc3RydWN0b3IgdG8gY3JlYXRlIGEgc3RvcmFnZSBmb3Igb3VyIGBFRWAgb2JqZWN0cy5cbiAqIEFuIGBFdmVudHNgIGluc3RhbmNlIGlzIGEgcGxhaW4gb2JqZWN0IHdob3NlIHByb3BlcnRpZXMgYXJlIGV2ZW50IG5hbWVzLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRXZlbnRzKCkge31cblxuLy9cbi8vIFdlIHRyeSB0byBub3QgaW5oZXJpdCBmcm9tIGBPYmplY3QucHJvdG90eXBlYC4gSW4gc29tZSBlbmdpbmVzIGNyZWF0aW5nIGFuXG4vLyBpbnN0YW5jZSBpbiB0aGlzIHdheSBpcyBmYXN0ZXIgdGhhbiBjYWxsaW5nIGBPYmplY3QuY3JlYXRlKG51bGwpYCBkaXJlY3RseS5cbi8vIElmIGBPYmplY3QuY3JlYXRlKG51bGwpYCBpcyBub3Qgc3VwcG9ydGVkIHdlIHByZWZpeCB0aGUgZXZlbnQgbmFtZXMgd2l0aCBhXG4vLyBjaGFyYWN0ZXIgdG8gbWFrZSBzdXJlIHRoYXQgdGhlIGJ1aWx0LWluIG9iamVjdCBwcm9wZXJ0aWVzIGFyZSBub3Rcbi8vIG92ZXJyaWRkZW4gb3IgdXNlZCBhcyBhbiBhdHRhY2sgdmVjdG9yLlxuLy9cbmlmIChPYmplY3QuY3JlYXRlKSB7XG4gIEV2ZW50cy5wcm90b3R5cGUgPSBPYmplY3QuY3JlYXRlKG51bGwpO1xuXG4gIC8vXG4gIC8vIFRoaXMgaGFjayBpcyBuZWVkZWQgYmVjYXVzZSB0aGUgYF9fcHJvdG9fX2AgcHJvcGVydHkgaXMgc3RpbGwgaW5oZXJpdGVkIGluXG4gIC8vIHNvbWUgb2xkIGJyb3dzZXJzIGxpa2UgQW5kcm9pZCA0LCBpUGhvbmUgNS4xLCBPcGVyYSAxMSBhbmQgU2FmYXJpIDUuXG4gIC8vXG4gIGlmICghbmV3IEV2ZW50cygpLl9fcHJvdG9fXykgcHJlZml4ID0gZmFsc2U7XG59XG5cbi8qKlxuICogUmVwcmVzZW50YXRpb24gb2YgYSBzaW5nbGUgZXZlbnQgbGlzdGVuZXIuXG4gKlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gW29uY2U9ZmFsc2VdIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEVFKGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHRoaXMuZm4gPSBmbjtcbiAgdGhpcy5jb250ZXh0ID0gY29udGV4dDtcbiAgdGhpcy5vbmNlID0gb25jZSB8fCBmYWxzZTtcbn1cblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn1cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGFkZExpc3RlbmVyKGVtaXR0ZXIsIGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICBpZiAodHlwZW9mIGZuICE9PSAnZnVuY3Rpb24nKSB7XG4gICAgdGhyb3cgbmV3IFR5cGVFcnJvcignVGhlIGxpc3RlbmVyIG11c3QgYmUgYSBmdW5jdGlvbicpO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVyID0gbmV3IEVFKGZuLCBjb250ZXh0IHx8IGVtaXR0ZXIsIG9uY2UpXG4gICAgLCBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0pIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gbGlzdGVuZXIsIGVtaXR0ZXIuX2V2ZW50c0NvdW50Kys7XG4gIGVsc2UgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XS5mbikgZW1pdHRlci5fZXZlbnRzW2V2dF0ucHVzaChsaXN0ZW5lcik7XG4gIGVsc2UgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBbZW1pdHRlci5fZXZlbnRzW2V2dF0sIGxpc3RlbmVyXTtcblxuICByZXR1cm4gZW1pdHRlcjtcbn1cblxuLyoqXG4gKiBDbGVhciBldmVudCBieSBuYW1lLlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZ0IFRoZSBFdmVudCBuYW1lLlxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gY2xlYXJFdmVudChlbWl0dGVyLCBldnQpIHtcbiAgaWYgKC0tZW1pdHRlci5fZXZlbnRzQ291bnQgPT09IDApIGVtaXR0ZXIuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgZWxzZSBkZWxldGUgZW1pdHRlci5fZXZlbnRzW2V2dF07XG59XG5cbi8qKlxuICogTWluaW1hbCBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UgdGhhdCBpcyBtb2xkZWQgYWdhaW5zdCB0aGUgTm9kZS5qc1xuICogYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHB1YmxpY1xuICovXG5mdW5jdGlvbiBFdmVudEVtaXR0ZXIoKSB7XG4gIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xufVxuXG4vKipcbiAqIFJldHVybiBhbiBhcnJheSBsaXN0aW5nIHRoZSBldmVudHMgZm9yIHdoaWNoIHRoZSBlbWl0dGVyIGhhcyByZWdpc3RlcmVkXG4gKiBsaXN0ZW5lcnMuXG4gKlxuICogQHJldHVybnMge0FycmF5fVxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmV2ZW50TmFtZXMgPSBmdW5jdGlvbiBldmVudE5hbWVzKCkge1xuICB2YXIgbmFtZXMgPSBbXVxuICAgICwgZXZlbnRzXG4gICAgLCBuYW1lO1xuXG4gIGlmICh0aGlzLl9ldmVudHNDb3VudCA9PT0gMCkgcmV0dXJuIG5hbWVzO1xuXG4gIGZvciAobmFtZSBpbiAoZXZlbnRzID0gdGhpcy5fZXZlbnRzKSkge1xuICAgIGlmIChoYXMuY2FsbChldmVudHMsIG5hbWUpKSBuYW1lcy5wdXNoKHByZWZpeCA/IG5hbWUuc2xpY2UoMSkgOiBuYW1lKTtcbiAgfVxuXG4gIGlmIChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKSB7XG4gICAgcmV0dXJuIG5hbWVzLmNvbmNhdChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKGV2ZW50cykpO1xuICB9XG5cbiAgcmV0dXJuIG5hbWVzO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtBcnJheX0gVGhlIHJlZ2lzdGVyZWQgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVycyA9IGZ1bmN0aW9uIGxpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgaGFuZGxlcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWhhbmRsZXJzKSByZXR1cm4gW107XG4gIGlmIChoYW5kbGVycy5mbikgcmV0dXJuIFtoYW5kbGVycy5mbl07XG5cbiAgZm9yICh2YXIgaSA9IDAsIGwgPSBoYW5kbGVycy5sZW5ndGgsIGVlID0gbmV3IEFycmF5KGwpOyBpIDwgbDsgaSsrKSB7XG4gICAgZWVbaV0gPSBoYW5kbGVyc1tpXS5mbjtcbiAgfVxuXG4gIHJldHVybiBlZTtcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBudW1iZXIgb2YgbGlzdGVuZXJzIGxpc3RlbmluZyB0byBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtOdW1iZXJ9IFRoZSBudW1iZXIgb2YgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVyQ291bnQgPSBmdW5jdGlvbiBsaXN0ZW5lckNvdW50KGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWxpc3RlbmVycykgcmV0dXJuIDA7XG4gIGlmIChsaXN0ZW5lcnMuZm4pIHJldHVybiAxO1xuICByZXR1cm4gbGlzdGVuZXJzLmxlbmd0aDtcbn07XG5cbi8qKlxuICogQ2FsbHMgZWFjaCBvZiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0Jvb2xlYW59IGB0cnVlYCBpZiB0aGUgZXZlbnQgaGFkIGxpc3RlbmVycywgZWxzZSBgZmFsc2VgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmVtaXQgPSBmdW5jdGlvbiBlbWl0KGV2ZW50LCBhMSwgYTIsIGEzLCBhNCwgYTUpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIGZhbHNlO1xuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XVxuICAgICwgbGVuID0gYXJndW1lbnRzLmxlbmd0aFxuICAgICwgYXJnc1xuICAgICwgaTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKGxpc3RlbmVycy5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnMuZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgY2FzZSAxOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQpLCB0cnVlO1xuICAgICAgY2FzZSAyOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExKSwgdHJ1ZTtcbiAgICAgIGNhc2UgMzogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIpLCB0cnVlO1xuICAgICAgY2FzZSA0OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMpLCB0cnVlO1xuICAgICAgY2FzZSA1OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgNjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCwgYTUpLCB0cnVlO1xuICAgIH1cblxuICAgIGZvciAoaSA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaSA8IGxlbjsgaSsrKSB7XG4gICAgICBhcmdzW2kgLSAxXSA9IGFyZ3VtZW50c1tpXTtcbiAgICB9XG5cbiAgICBsaXN0ZW5lcnMuZm4uYXBwbHkobGlzdGVuZXJzLmNvbnRleHQsIGFyZ3MpO1xuICB9IGVsc2Uge1xuICAgIHZhciBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoXG4gICAgICAsIGo7XG5cbiAgICBmb3IgKGkgPSAwOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChsaXN0ZW5lcnNbaV0ub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzW2ldLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgICBjYXNlIDE6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0KTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMjogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMzogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMik7IGJyZWFrO1xuICAgICAgICBjYXNlIDQ6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIsIGEzKTsgYnJlYWs7XG4gICAgICAgIGRlZmF1bHQ6XG4gICAgICAgICAgaWYgKCFhcmdzKSBmb3IgKGogPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGogPCBsZW47IGorKykge1xuICAgICAgICAgICAgYXJnc1tqIC0gMV0gPSBhcmd1bWVudHNbal07XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgbGlzdGVuZXJzW2ldLmZuLmFwcGx5KGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhcmdzKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICByZXR1cm4gdHJ1ZTtcbn07XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub24gPSBmdW5jdGlvbiBvbihldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgZmFsc2UpO1xufTtcblxuLyoqXG4gKiBBZGQgYSBvbmUtdGltZSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbmNlID0gZnVuY3Rpb24gb25jZShldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgdHJ1ZSk7XG59O1xuXG4vKipcbiAqIFJlbW92ZSB0aGUgbGlzdGVuZXJzIG9mIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IG1hdGNoIHRoaXMgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IGhhdmUgdGhpcyBjb250ZXh0LlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIE9ubHkgcmVtb3ZlIG9uZS10aW1lIGxpc3RlbmVycy5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lciA9IGZ1bmN0aW9uIHJlbW92ZUxpc3RlbmVyKGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gdGhpcztcbiAgaWYgKCFmbikge1xuICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICByZXR1cm4gdGhpcztcbiAgfVxuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKFxuICAgICAgbGlzdGVuZXJzLmZuID09PSBmbiAmJlxuICAgICAgKCFvbmNlIHx8IGxpc3RlbmVycy5vbmNlKSAmJlxuICAgICAgKCFjb250ZXh0IHx8IGxpc3RlbmVycy5jb250ZXh0ID09PSBjb250ZXh0KVxuICAgICkge1xuICAgICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIH1cbiAgfSBlbHNlIHtcbiAgICBmb3IgKHZhciBpID0gMCwgZXZlbnRzID0gW10sIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGg7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKFxuICAgICAgICBsaXN0ZW5lcnNbaV0uZm4gIT09IGZuIHx8XG4gICAgICAgIChvbmNlICYmICFsaXN0ZW5lcnNbaV0ub25jZSkgfHxcbiAgICAgICAgKGNvbnRleHQgJiYgbGlzdGVuZXJzW2ldLmNvbnRleHQgIT09IGNvbnRleHQpXG4gICAgICApIHtcbiAgICAgICAgZXZlbnRzLnB1c2gobGlzdGVuZXJzW2ldKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvL1xuICAgIC8vIFJlc2V0IHRoZSBhcnJheSwgb3IgcmVtb3ZlIGl0IGNvbXBsZXRlbHkgaWYgd2UgaGF2ZSBubyBtb3JlIGxpc3RlbmVycy5cbiAgICAvL1xuICAgIGlmIChldmVudHMubGVuZ3RoKSB0aGlzLl9ldmVudHNbZXZ0XSA9IGV2ZW50cy5sZW5ndGggPT09IDEgPyBldmVudHNbMF0gOiBldmVudHM7XG4gICAgZWxzZSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8qKlxuICogUmVtb3ZlIGFsbCBsaXN0ZW5lcnMsIG9yIHRob3NlIG9mIHRoZSBzcGVjaWZpZWQgZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IFtldmVudF0gVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlQWxsTGlzdGVuZXJzID0gZnVuY3Rpb24gcmVtb3ZlQWxsTGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQ7XG5cbiAgaWYgKGV2ZW50KSB7XG4gICAgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcbiAgICBpZiAodGhpcy5fZXZlbnRzW2V2dF0pIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfSBlbHNlIHtcbiAgICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gICAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vL1xuLy8gQWxpYXMgbWV0aG9kcyBuYW1lcyBiZWNhdXNlIHBlb3BsZSByb2xsIGxpa2UgdGhhdC5cbi8vXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9mZiA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXI7XG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmFkZExpc3RlbmVyID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgcHJlZml4LlxuLy9cbkV2ZW50RW1pdHRlci5wcmVmaXhlZCA9IHByZWZpeDtcblxuLy9cbi8vIEFsbG93IGBFdmVudEVtaXR0ZXJgIHRvIGJlIGltcG9ydGVkIGFzIG1vZHVsZSBuYW1lc3BhY2UuXG4vL1xuRXZlbnRFbWl0dGVyLkV2ZW50RW1pdHRlciA9IEV2ZW50RW1pdHRlcjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgbW9kdWxlLlxuLy9cbmlmICgndW5kZWZpbmVkJyAhPT0gdHlwZW9mIG1vZHVsZSkge1xuICBtb2R1bGUuZXhwb3J0cyA9IEV2ZW50RW1pdHRlcjtcbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBHYW1lU2NlbmUgfSBmcm9tICcuL3NjZW5lcy9HYW1lU2NlbmUnO1xuaW1wb3J0IHsgYmluZEh1ZEFuZE92ZXJsYXlzIH0gZnJvbSAnLi91aSc7XG5pbXBvcnQgeyBnYW1lQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IFJlY2VwdG9yVHlwZSB9IGZyb20gJy4vdHlwZXMnO1xuXG5hc3luYyBmdW5jdGlvbiBib290KCk6IFByb21pc2U8dm9pZD4ge1xuICAvLyBXYWl0IGZvciBjdXN0b20gQ2hha3JhIFBldGNoIGZvbnRzIHRvIGJlIHJlYWR5IGJlZm9yZSBjYW52YXMgdGV4dCBkcmF3c1xuICBpZiAoZG9jdW1lbnQuZm9udHMgJiYgZG9jdW1lbnQuZm9udHMucmVhZHkpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsYmFjayBzYWZlbHlcbiAgICB9XG4gIH1cblxuICAvLyBLaWNrIG9mZiBhdWRpbyBwcmVsb2FkIGluIGJhY2tncm91bmRcbiAgdm9pZCBnYW1lQXVkaW8uaW5pdCgpO1xuXG4gIGNvbnN0IGdhbWVTY2VuZSA9IG5ldyBHYW1lU2NlbmUoKTtcbiAgYmluZEh1ZEFuZE92ZXJsYXlzKGdhbWVTY2VuZSk7XG5cbiAgY29uc3QgY29uZmlnOiBQaGFzZXIuVHlwZXMuQ29yZS5HYW1lQ29uZmlnID0ge1xuICAgIHR5cGU6IFBoYXNlci5BVVRPLFxuICAgIHBhcmVudDogJ2dhbWUtY29udGFpbmVyJyxcbiAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGgsXG4gICAgaGVpZ2h0OiB3aW5kb3cuaW5uZXJIZWlnaHQsXG4gICAgYmFja2dyb3VuZENvbG9yOiAnIzA2MDkxYScsXG4gICAgc2NhbGU6IHtcbiAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICBhdXRvQ2VudGVyOiBQaGFzZXIuU2NhbGUuTk9fQ0VOVEVSLFxuICAgIH0sXG4gICAgcmVuZGVyOiB7XG4gICAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgICBtaXBtYXBGaWx0ZXI6ICdMSU5FQVJfTUlQTUFQX0xJTkVBUicsXG4gICAgfSxcbiAgICBzY2VuZTogW2dhbWVTY2VuZV0sXG4gIH07XG5cbiAgY29uc3QgZ2FtZSA9IG5ldyBQaGFzZXIuR2FtZShjb25maWcpO1xuXG4gIC8vIEhhbmRsZSBXZWJHTCBjb250ZXh0IGxvc3MgZ3JhY2VmdWxseVxuICBnYW1lLmV2ZW50cy5vbmNlKCdyZWFkeScsICgpID0+IHtcbiAgICBjb25zdCBjYW52YXMgPSBnYW1lLmNhbnZhcztcbiAgICBpZiAoY2FudmFzKSB7XG4gICAgICBjYW52YXMuYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChldikgPT4ge1xuICAgICAgICBldi5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICBnYW1lU2NlbmUucGF1c2VHYW1lKCk7XG4gICAgICB9KTtcbiAgICAgIGNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRyZXN0b3JlZCcsICgpID0+IHtcbiAgICAgICAgZ2FtZVNjZW5lLnJlc3VtZUdhbWUoKTtcbiAgICAgIH0pO1xuICAgIH1cbiAgfSk7XG5cbiAgLy8gRXhwb3NlIGRldGVybWluaXN0aWMgd2luZG93LmdhbWUgZGVidWcvcGxheXRlc3QgaGFuZGxlXG4gIHdpbmRvdy5nYW1lID0ge1xuICAgIGdldCBzdGF0ZSgpIHtcbiAgICAgIGNvbnN0IHNuYXAgPSBnYW1lU2NlbmUuZ2V0SHVkU25hcHNob3QoKTtcbiAgICAgIHJldHVybiB7XG4gICAgICAgIHNjcmVlbjogc25hcC5zY3JlZW4sXG4gICAgICAgIHNjb3JlOiBzbmFwLnNjb3JlLFxuICAgICAgICBsaXZlczogc25hcC5mbG9yYVRpbWUgPiAwID8gMSA6IDAsXG4gICAgICAgIHJvdW5kOiBzbmFwLnJvdW5kLFxuICAgICAgICBidWdzUmVtYWluaW5nOiBzbmFwLmJ1Z3NSZW1haW5pbmcsXG4gICAgICAgIGZsb3JhVGltZTogTWF0aC5yb3VuZChzbmFwLmZsb3JhVGltZSAqIDEwKSAvIDEwLFxuICAgICAgICBzZWxlY3RlZFJlY2VwdG9yOiBzbmFwLnNlbGVjdGVkUmVjZXB0b3IsXG4gICAgICAgIGFudGliaW90aWNDaGFyZ2U6IE1hdGgucm91bmQoc25hcC5hbnRpYmlvdGljQ2hhcmdlKSxcbiAgICAgICAgcGxheWVyOiB7XG4gICAgICAgICAgeDogMTM1LFxuICAgICAgICAgIHk6IDQzMCxcbiAgICAgICAgICBhaW1BbmdsZTogTWF0aC5yb3VuZChnYW1lU2NlbmUuYWltQW5nbGUgKiAxMDApIC8gMTAwLFxuICAgICAgICAgIGFpbVBvd2VyOiBNYXRoLnJvdW5kKGdhbWVTY2VuZS5haW1Qb3dlciAqIDEwMCkgLyAxMDAsXG4gICAgICAgIH0sXG4gICAgICB9O1xuICAgIH0sXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgZ2FtZVNjZW5lLnNpbShzZWNvbmRzKTtcbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgZ2FtZVNjZW5lLnBhdXNlR2FtZSgpO1xuICAgIH0sXG4gICAgcmVzdW1lKCkge1xuICAgICAgZ2FtZVNjZW5lLnJlc3VtZUdhbWUoKTtcbiAgICB9LFxuICAgIHN0YXJ0R2FtZSgpIHtcbiAgICAgIGdhbWVTY2VuZS5zdGFydE5ld0dhbWUoKTtcbiAgICB9LFxuICAgIHNlbGVjdFJlY2VwdG9yKHR5cGU6IFJlY2VwdG9yVHlwZSkge1xuICAgICAgZ2FtZVNjZW5lLnNlbGVjdFJlY2VwdG9yKHR5cGUpO1xuICAgIH0sXG4gICAgdHJpZ2dlckFudGliaW90aWMoKSB7XG4gICAgICBnYW1lU2NlbmUudHJpZ2dlckFudGliaW90aWMoKTtcbiAgICB9LFxuICAgIGxhdW5jaEF0KGFuZ2xlUmFkOiBudW1iZXIsIHBvd2VyUmF0aW8/OiBudW1iZXIpIHtcbiAgICAgIGdhbWVTY2VuZS5sYXVuY2hBdChhbmdsZVJhZCwgcG93ZXJSYXRpbyk7XG4gICAgfSxcbiAgfTtcbn1cblxudm9pZCBib290KCk7XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICdldmVudGVtaXR0ZXIzJztcbmltcG9ydCB7IGxvYWRTdGF0ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQge1xuICBDdXJyZW50Wm9uZSxcbiAgR2FtZVNjcmVlbixcbiAgSHVkU25hcHNob3QsXG4gIExldmVsRGVmLFxuICBSRUNFUFRPUl9PUkRFUixcbiAgUkVDRVBUT1JTLFxuICBSZWNlcHRvclR5cGUsXG59IGZyb20gJy4uL3R5cGVzJztcbmltcG9ydCB7IExFVkVMUywgV09STERfSEVJR0hULCBXT1JMRF9XSURUSCB9IGZyb20gJy4uL2xldmVscyc7XG5pbXBvcnQge1xuICBNQVhfTEFVTkNIX1NQRUVELFxuICBNSU5fTEFVTkNIX1NQRUVELFxuICBzaW11bGF0ZVRyYWplY3RvcnksXG4gIHN0ZXBQaGFnZUtpbmVtYXRpY3MsXG59IGZyb20gJy4uL3BoeXNpY3MnO1xuaW1wb3J0IHsgZ2FtZUF1ZGlvIH0gZnJvbSAnLi4vYXVkaW8nO1xuXG5pbnRlcmZhY2UgQWN0aXZlUGhhZ2Uge1xuICBpZDogbnVtYmVyO1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgcmVjZXB0b3I6IFJlY2VwdG9yVHlwZTtcbiAgc3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHJpbmc6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgdHJhaWw6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfVtdO1xuICBib3VuY2VzOiBudW1iZXI7XG4gIGFnZTogbnVtYmVyO1xuICBzdGF0ZTogJ2ZseWluZycgfCAnZG9ja2luZycgfCAnZG9uZSc7XG4gIGRvY2tUYXJnZXQ/OiBBY3RpdmVTdXBlcmJ1ZztcbiAgZG9ja1RpbWVyOiBudW1iZXI7XG4gIGRvY2tPZmZzZXRYOiBudW1iZXI7XG4gIGRvY2tPZmZzZXRZOiBudW1iZXI7XG4gIGRvY2tBbmdsZTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgQWN0aXZlU3VwZXJidWcge1xuICBpZDogbnVtYmVyO1xuICBiYXNlWDogbnVtYmVyO1xuICBiYXNlWTogbnVtYmVyO1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgcmFkaXVzOiBudW1iZXI7XG4gIHJlY2VwdG9yOiBSZWNlcHRvclR5cGU7XG4gIGFkYXB0aXZlOiBib29sZWFuO1xuICBtaXNtYXRjaEhpdHM6IG51bWJlcjtcbiAgZXZvbHZlZDogYm9vbGVhbjsgLy8gdHJ1ZSA9IFBoYWdlLVJlc2lzdGFudCwgQW50aWJpb3RpYy1WdWxuZXJhYmxlXG4gIGFsaXZlOiBib29sZWFuO1xuICBpbmZlY3RlZDogYm9vbGVhbjtcbiAgZHJpZnRZOiBudW1iZXI7XG4gIGRyaWZ0U3BlZWQ6IG51bWJlcjtcbiAgcGhhc2U6IG51bWJlcjtcbiAgc3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIGJhZGdlQ29udGFpbmVyOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBiYWRnZUdyYXBoaWNzOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIGJhZGdlTGFiZWw6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBmbGFzaFRpbWVyOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBBY3RpdmVIZWFsdGh5Q2VsbCB7XG4gIGJhc2VYOiBudW1iZXI7XG4gIGJhc2VZOiBudW1iZXI7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICByYWRpdXM6IG51bWJlcjtcbiAgZHJpZnRZOiBudW1iZXI7XG4gIHBoYXNlOiBudW1iZXI7XG4gIHNwcml0ZTogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwdWxzZVRpbWVyOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBCdXJzdFBhcnRpY2xlIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIHNpemU6IG51bWJlcjtcbiAgY29sb3I6IG51bWJlcjtcbiAgYWxwaGE6IG51bWJlcjtcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG4gIHJvdDogbnVtYmVyO1xuICB2cm90OiBudW1iZXI7XG4gIHNoYXBlOiAndHJpJyB8ICdzcScgfCAnaGV4JyB8ICdkb3QnO1xufVxuXG5pbnRlcmZhY2UgU2hvY2t3YXZlIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHJhZGl1czogbnVtYmVyO1xuICBtYXhSYWRpdXM6IG51bWJlcjtcbiAgY29sb3I6IG51bWJlcjtcbiAgYWxwaGE6IG51bWJlcjtcbiAgbGluZVdpZHRoOiBudW1iZXI7XG4gIGlzQW50aWJpb3RpYz86IGJvb2xlYW47XG4gIGhpdEJ1Z0lkcz86IFNldDxudW1iZXI+O1xufVxuXG5pbnRlcmZhY2UgRGVwdGhQYXJ0aWNsZSB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICByOiBudW1iZXI7XG4gIGNvbG9yOiBudW1iZXI7XG4gIGFscGhhOiBudW1iZXI7XG59XG5cbmV4cG9ydCBjbGFzcyBHYW1lU2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwdWJsaWMgcmVhZG9ubHkgYnVzID0gbmV3IEV2ZW50RW1pdHRlcigpO1xuXG4gIHB1YmxpYyBzY3JlZW46IEdhbWVTY3JlZW4gPSAndGl0bGUnO1xuICBwdWJsaWMgY3VycmVudFJvdW5kSW5kZXggPSAwO1xuICBwdWJsaWMgc2NvcmUgPSAwO1xuICBwdWJsaWMgaGlnaFNjb3JlID0gMDtcbiAgcHVibGljIGxhc3RTcGVlZEJvbnVzID0gMDtcbiAgcHVibGljIGlzVmljdG9yeSA9IGZhbHNlO1xuICBwdWJsaWMgc2VsZWN0ZWRSZWNlcHRvcjogUmVjZXB0b3JUeXBlID0gJ3RyaWFuZ2xlJztcbiAgcHVibGljIGFudGliaW90aWNDaGFyZ2UgPSAwO1xuICBwdWJsaWMgZmxvcmFUaW1lID0gNDU7XG4gIHB1YmxpYyBmbG9yYU1heFRpbWUgPSA0NTtcblxuICBwdWJsaWMgYWltQW5nbGUgPSAtMC4zMjtcbiAgcHVibGljIGFpbVBvd2VyID0gMC43MjsgLy8gMC4uMVxuXG4gIHByaXZhdGUgbGV2ZWwhOiBMZXZlbERlZjtcbiAgcHJpdmF0ZSBpc0RyYWdnaW5nID0gZmFsc2U7XG4gIHByaXZhdGUgbGF1bmNoQ29vbGRvd24gPSAwO1xuICBwcml2YXRlIG5leHRFbnRpdHlJZCA9IDE7XG4gIHByaXZhdGUgc2ltVGltZSA9IDA7XG4gIHByaXZhdGUgd2FybmluZ1RpbWVyID0gMDtcbiAgcHJpdmF0ZSBodWRTeW5jVGltZXIgPSAwO1xuICBwcml2YXRlIGlzUGF1c2VkID0gZmFsc2U7XG4gIHByaXZhdGUgcGFkUHJldkZpcmUgPSBmYWxzZTtcbiAgcHJpdmF0ZSBwYWRQcmV2TGIgPSBmYWxzZTtcbiAgcHJpdmF0ZSBwYWRQcmV2UmIgPSBmYWxzZTtcbiAgcHJpdmF0ZSBwYWRQcmV2QWIgPSBmYWxzZTtcblxuICAvLyBEaXNwbGF5IGxheWVyc1xuICBwcml2YXRlIGJnSW1hZ2UhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgZGVwdGhHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgY3VycmVudEdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBhaW1HZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgdHJhaWxHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgZnhHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgbGF1bmNoZXJCYXNlITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGxhdW5jaGVyU3ByaXRlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGxhdW5jaGVyQmFkZ2UhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSByb3VuZEJhbm5lclRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcblxuICAvLyBBY3RpdmUgd29ybGQgZW50aXRpZXNcbiAgcHJpdmF0ZSBkZXB0aFBhcnRpY2xlczogRGVwdGhQYXJ0aWNsZVtdID0gW107XG4gIHByaXZhdGUgcGhhZ2VzOiBBY3RpdmVQaGFnZVtdID0gW107XG4gIHByaXZhdGUgc3VwZXJidWdzOiBBY3RpdmVTdXBlcmJ1Z1tdID0gW107XG4gIHByaXZhdGUgaGVhbHRoeUNlbGxzOiBBY3RpdmVIZWFsdGh5Q2VsbFtdID0gW107XG4gIHByaXZhdGUgcGFydGljbGVzOiBCdXJzdFBhcnRpY2xlW10gPSBbXTtcbiAgcHJpdmF0ZSBzaG9ja3dhdmVzOiBTaG9ja3dhdmVbXSA9IFtdO1xuXG4gIC8vIEtleWJvYXJkIGtleXNcbiAgcHJpdmF0ZSBjdXJzb3JzPzogUGhhc2VyLlR5cGVzLklucHV0LktleWJvYXJkLkN1cnNvcktleXM7XG4gIHByaXZhdGUga2V5cz86IHtcbiAgICB3OiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICAgIHM6IFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXk7XG4gICAgYTogUGhhc2VyLklucHV0LktleWJvYXJkLktleTtcbiAgICBkOiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICAgIHE6IFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXk7XG4gICAgZTogUGhhc2VyLklucHV0LktleWJvYXJkLktleTtcbiAgICBmOiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICAgIHI6IFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXk7XG4gICAgb25lOiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICAgIHR3bzogUGhhc2VyLklucHV0LktleWJvYXJkLktleTtcbiAgICB0aHJlZTogUGhhc2VyLklucHV0LktleWJvYXJkLktleTtcbiAgICBzcGFjZTogUGhhc2VyLklucHV0LktleWJvYXJkLktleTtcbiAgICBlbnRlcjogUGhhc2VyLklucHV0LktleWJvYXJkLktleTtcbiAgICBzaGlmdDogUGhhc2VyLklucHV0LktleWJvYXJkLktleTtcbiAgfTtcblxuICBwcml2YXRlIHJlc2l6ZUhhbmRsZXIgPSAoKSA9PiB0aGlzLnVwZGF0ZUNhbWVyYUxheW91dCgpO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKHsga2V5OiAnR2FtZVNjZW5lJyB9KTtcbiAgfVxuXG4gIHByZWxvYWQoKTogdm9pZCB7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdiZ19taWNybycsICdhc3NldHMvYmFja2dyb3VuZHMvbWljcm9fZW52LnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgncGhhZ2VfYmFzZScsICdhc3NldHMvc3ByaXRlcy9waGFnZV9iYXNlLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnYnVnX2N5YW4nLCAnYXNzZXRzL3Nwcml0ZXMvYnVnX2N5YW4ucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdidWdfbWFnZW50YScsICdhc3NldHMvc3ByaXRlcy9idWdfbWFnZW50YS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2J1Z19hbWJlcicsICdhc3NldHMvc3ByaXRlcy9idWdfYW1iZXIucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdoZWFsdGh5X2NlbGwnLCAnYXNzZXRzL3Nwcml0ZXMvaGVhbHRoeV9jZWxsLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnbGF1bmNoZXInLCAnYXNzZXRzL3Nwcml0ZXMvbGF1bmNoZXIucG5nJyk7XG4gIH1cblxuICBjcmVhdGUoKTogdm9pZCB7XG4gICAgLy8gUmVzZXQgc2luZ2xldG9uIHNjZW5lIHN0YXRlIGNsZWFubHlcbiAgICB0aGlzLnNjcmVlbiA9ICd0aXRsZSc7XG4gICAgdGhpcy5jdXJyZW50Um91bmRJbmRleCA9IDA7XG4gICAgdGhpcy5zY29yZSA9IDA7XG4gICAgdGhpcy5sYXN0U3BlZWRCb251cyA9IDA7XG4gICAgdGhpcy5pc1ZpY3RvcnkgPSBmYWxzZTtcbiAgICB0aGlzLnNlbGVjdGVkUmVjZXB0b3IgPSAndHJpYW5nbGUnO1xuICAgIHRoaXMuYW50aWJpb3RpY0NoYXJnZSA9IDA7XG4gICAgdGhpcy5pc0RyYWdnaW5nID0gZmFsc2U7XG4gICAgdGhpcy5sYXVuY2hDb29sZG93biA9IDA7XG4gICAgdGhpcy5zaW1UaW1lID0gMDtcbiAgICB0aGlzLndhcm5pbmdUaW1lciA9IDA7XG4gICAgdGhpcy5pc1BhdXNlZCA9IGZhbHNlO1xuXG4gICAgdGhpcy5jYW1lcmFzLm1haW4uc2V0QmFja2dyb3VuZENvbG9yKCcjMDYwOTFhJyk7XG5cbiAgICAvLyBCYWNrZ3JvdW5kIGltYWdlIHNjYWxlZCB0byBjb3ZlciB2aXJ0dWFsIDEyODB4NzIwIHdpdGggc2xpZ2h0IGJsZWVkXG4gICAgdGhpcy5iZ0ltYWdlID0gdGhpcy5hZGQuaW1hZ2UoV09STERfV0lEVEggKiAwLjUsIFdPUkxEX0hFSUdIVCAqIDAuNSwgJ2JnX21pY3JvJyk7XG4gICAgdGhpcy5iZ0ltYWdlLnNldERpc3BsYXlTaXplKFdPUkxEX1dJRFRIICsgMTYwLCBXT1JMRF9IRUlHSFQgKyA5MCk7XG4gICAgdGhpcy5iZ0ltYWdlLnNldERlcHRoKDApO1xuXG4gICAgLy8gTGF5ZXJlZCBncmFwaGljcyBvYmplY3RzXG4gICAgdGhpcy5kZXB0aEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMik7XG4gICAgdGhpcy5jdXJyZW50R2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg0KTtcbiAgICB0aGlzLnRyYWlsR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgxNCk7XG4gICAgdGhpcy5haW1HZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDE1KTtcbiAgICB0aGlzLmxhdW5jaGVyQmFzZSA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMTYpO1xuICAgIHRoaXMuZnhHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDMwKTtcblxuICAgIC8vIExhdW5jaGVyIHR1cnJldFxuICAgIHRoaXMubGF1bmNoZXJTcHJpdGUgPSB0aGlzLmFkZC5pbWFnZSgxMzUsIDQzMCwgJ2xhdW5jaGVyJykuc2V0RGVwdGgoMTgpO1xuICAgIHRoaXMubGF1bmNoZXJTcHJpdGUuc2V0U2NhbGUoMC4zNik7XG4gICAgdGhpcy5sYXVuY2hlclNwcml0ZS5zZXRPcmlnaW4oMC40MiwgMC41OCk7XG5cbiAgICB0aGlzLmxhdW5jaGVyQmFkZ2UgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMTM1LCA0ODgsICdcdTI1QjIgVFJJJywge1xuICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhIFBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxNHB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnIzIyZjJmZicsXG4gICAgICAgIHN0cm9rZTogJyMwNjA5MWEnLFxuICAgICAgICBzdHJva2VUaGlja25lc3M6IDQsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpXG4gICAgICAuc2V0RGVwdGgoMjApO1xuXG4gICAgLy8gRmxvYXRpbmcgcm91bmQgaW50cm8gYmFubmVyIGluc2lkZSBjYW52YXNcbiAgICB0aGlzLnJvdW5kQmFubmVyVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dChXT1JMRF9XSURUSCAqIDAuNSwgMTE4LCAnJywge1xuICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhIFBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcyMHB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnI2VlZjRmZicsXG4gICAgICAgIHN0cm9rZTogJyMwNjA5MWEnLFxuICAgICAgICBzdHJva2VUaGlja25lc3M6IDUsXG4gICAgICAgIGFsaWduOiAnY2VudGVyJyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgIC5zZXREZXB0aCgzNSlcbiAgICAgIC5zZXRBbHBoYSgwKTtcblxuICAgIC8vIEFtYmllbnQgYmlvbHVtaW5lc2NlbnQgcGFydGljbGVzXG4gICAgdGhpcy5pbml0RGVwdGhQYXJ0aWNsZXMoKTtcblxuICAgIC8vIExvYWQgcm91bmQgMSBpbW1lZGlhdGVseSBiZWhpbmQgdGhlIHRpdGxlIHNjcmVlbiBzbyB0aGUgd29ybGQgaXMgYWxpdmUgb24gbG9hZFxuICAgIHRoaXMubG9hZFJvdW5kKDAsIGZhbHNlKTtcblxuICAgIC8vIExvYWQgcGVyc2lzdGVudCBoaWdoIHNjb3JlXG4gICAgdm9pZCBsb2FkU3RhdGU8bnVtYmVyPignbmVvbl9waGFnZV9oaWdoX3Njb3JlJywgMCkudGhlbigodmFsKSA9PiB7XG4gICAgICBpZiAoTnVtYmVyLmlzRmluaXRlKHZhbCkgJiYgdmFsID4gdGhpcy5oaWdoU2NvcmUpIHtcbiAgICAgICAgdGhpcy5oaWdoU2NvcmUgPSB2YWw7XG4gICAgICAgIHRoaXMuZW1pdEh1ZCgpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgLy8gSW5wdXQgJiBjYW1lcmEgc2V0dXBcbiAgICB0aGlzLnNldHVwSW5wdXQoKTtcbiAgICB0aGlzLnVwZGF0ZUNhbWVyYUxheW91dCgpO1xuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIHRoaXMucmVzaXplSGFuZGxlcik7XG4gICAgdGhpcy5ldmVudHMub25jZSgnc2h1dGRvd24nLCAoKSA9PiB7XG4gICAgICB0aGlzLnNjYWxlLm9mZigncmVzaXplJywgdGhpcy5yZXNpemVIYW5kbGVyKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnVzLmVtaXQoJ3JlYWR5Jyk7XG4gICAgdGhpcy5lbWl0SHVkKCk7XG4gIH1cblxuICBwcml2YXRlIGluaXREZXB0aFBhcnRpY2xlcygpOiB2b2lkIHtcbiAgICB0aGlzLmRlcHRoUGFydGljbGVzID0gW107XG4gICAgY29uc3QgcGFsZXR0ZSA9IFsweDIyZjJmZiwgMHhhODU1ZjcsIDB4MzRmNWI1LCAweGZmM2RmMF07XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA0MjsgaSsrKSB7XG4gICAgICB0aGlzLmRlcHRoUGFydGljbGVzLnB1c2goe1xuICAgICAgICB4OiBNYXRoLnJhbmRvbSgpICogV09STERfV0lEVEgsXG4gICAgICAgIHk6IE1hdGgucmFuZG9tKCkgKiBXT1JMRF9IRUlHSFQsXG4gICAgICAgIHZ4OiA4ICsgTWF0aC5yYW5kb20oKSAqIDE4LFxuICAgICAgICB2eTogKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMTQsXG4gICAgICAgIHI6IDEuNSArIE1hdGgucmFuZG9tKCkgKiAzLjIsXG4gICAgICAgIGNvbG9yOiBwYWxldHRlW2kgJSBwYWxldHRlLmxlbmd0aF0sXG4gICAgICAgIGFscGhhOiAwLjE2ICsgTWF0aC5yYW5kb20oKSAqIDAuMzQsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNldHVwSW5wdXQoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuaW5wdXQua2V5Ym9hcmQpIHtcbiAgICAgIHRoaXMuY3Vyc29ycyA9IHRoaXMuaW5wdXQua2V5Ym9hcmQuY3JlYXRlQ3Vyc29yS2V5cygpO1xuICAgICAgdGhpcy5rZXlzID0ge1xuICAgICAgICB3OiB0aGlzLmlucHV0LmtleWJvYXJkLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuVyksXG4gICAgICAgIHM6IHRoaXMuaW5wdXQua2V5Ym9hcmQuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5TKSxcbiAgICAgICAgYTogdGhpcy5pbnB1dC5rZXlib2FyZC5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLkEpLFxuICAgICAgICBkOiB0aGlzLmlucHV0LmtleWJvYXJkLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuRCksXG4gICAgICAgIHE6IHRoaXMuaW5wdXQua2V5Ym9hcmQuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5RKSxcbiAgICAgICAgZTogdGhpcy5pbnB1dC5rZXlib2FyZC5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLkUpLFxuICAgICAgICBmOiB0aGlzLmlucHV0LmtleWJvYXJkLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuRiksXG4gICAgICAgIHI6IHRoaXMuaW5wdXQua2V5Ym9hcmQuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5SKSxcbiAgICAgICAgb25lOiB0aGlzLmlucHV0LmtleWJvYXJkLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuT05FKSxcbiAgICAgICAgdHdvOiB0aGlzLmlucHV0LmtleWJvYXJkLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuVFdPKSxcbiAgICAgICAgdGhyZWU6IHRoaXMuaW5wdXQua2V5Ym9hcmQuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5USFJFRSksXG4gICAgICAgIHNwYWNlOiB0aGlzLmlucHV0LmtleWJvYXJkLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuU1BBQ0UpLFxuICAgICAgICBlbnRlcjogdGhpcy5pbnB1dC5rZXlib2FyZC5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLkVOVEVSKSxcbiAgICAgICAgc2hpZnQ6IHRoaXMuaW5wdXQua2V5Ym9hcmQuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5TSElGVCksXG4gICAgICB9O1xuXG4gICAgICB0aGlzLmtleXMub25lLm9uKCdkb3duJywgKCkgPT4gdGhpcy5zZWxlY3RSZWNlcHRvcigndHJpYW5nbGUnKSk7XG4gICAgICB0aGlzLmtleXMudHdvLm9uKCdkb3duJywgKCkgPT4gdGhpcy5zZWxlY3RSZWNlcHRvcignc3F1YXJlJykpO1xuICAgICAgdGhpcy5rZXlzLnRocmVlLm9uKCdkb3duJywgKCkgPT4gdGhpcy5zZWxlY3RSZWNlcHRvcignaGV4YWdvbicpKTtcbiAgICAgIHRoaXMua2V5cy5xLm9uKCdkb3duJywgKCkgPT4gdGhpcy5jeWNsZVJlY2VwdG9yKC0xKSk7XG4gICAgICB0aGlzLmtleXMuZS5vbignZG93bicsICgpID0+IHRoaXMuY3ljbGVSZWNlcHRvcigxKSk7XG4gICAgICB0aGlzLmtleXMuZi5vbignZG93bicsICgpID0+IHRoaXMudHJpZ2dlckFudGliaW90aWMoKSk7XG4gICAgICB0aGlzLmtleXMuc2hpZnQub24oJ2Rvd24nLCAoKSA9PiB0aGlzLnRyaWdnZXJBbnRpYmlvdGljKCkpO1xuICAgICAgdGhpcy5rZXlzLnNwYWNlLm9uKCdkb3duJywgKCkgPT4ge1xuICAgICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykgdGhpcy5sYXVuY2hDdXJyZW50UGhhZ2UoKTtcbiAgICAgIH0pO1xuICAgICAgdGhpcy5rZXlzLmVudGVyLm9uKCdkb3duJywgKCkgPT4ge1xuICAgICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykgdGhpcy5sYXVuY2hDdXJyZW50UGhhZ2UoKTtcbiAgICAgIH0pO1xuICAgICAgdGhpcy5rZXlzLnIub24oJ2Rvd24nLCAoKSA9PiB7XG4gICAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB0aGlzLnJlc3RhcnRDdXJyZW50Um91bmQoKTtcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIC8vIE1vdXNlIHdoZWVsIGN5Y2xlcyByZWNlcHRvclxuICAgIHRoaXMuaW5wdXQub24oJ3doZWVsJywgKF9wb2ludGVyOiBQaGFzZXIuSW5wdXQuUG9pbnRlciwgX2dvczogdW5rbm93biwgX2R4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgICB0aGlzLmN5Y2xlUmVjZXB0b3IoZHkgPiAwID8gMSA6IC0xKTtcbiAgICB9KTtcblxuICAgIC8vIFBvaW50ZXIgZHJhZy10by1haW0gJiByZWxlYXNlLXRvLWxhdW5jaFxuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJkb3duJywgKHBvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICBnYW1lQXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuaXNQYXVzZWQpIHJldHVybjtcbiAgICAgIC8vIElnbm9yZSBjbGlja3Mgb24gSFRNTCBidXR0b25zXG4gICAgICBjb25zdCB0YXJnZXQgPSBwb2ludGVyLmV2ZW50Py50YXJnZXQgYXMgSFRNTEVsZW1lbnQgfCBudWxsO1xuICAgICAgaWYgKHRhcmdldCAmJiB0YXJnZXQgIT09IHRoaXMuZ2FtZS5jYW52YXMpIHJldHVybjtcbiAgICAgIHRoaXMuaXNEcmFnZ2luZyA9IHRydWU7XG4gICAgICB0aGlzLnVwZGF0ZUFpbUZyb21Qb2ludGVyKHBvaW50ZXIpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcm1vdmUnLCAocG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgIGlmICghdGhpcy5pc0RyYWdnaW5nIHx8IHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5pc1BhdXNlZCkgcmV0dXJuO1xuICAgICAgdGhpcy51cGRhdGVBaW1Gcm9tUG9pbnRlcihwb2ludGVyKTtcbiAgICB9KTtcblxuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJ1cCcsIChwb2ludGVyOiBQaGFzZXIuSW5wdXQuUG9pbnRlcikgPT4ge1xuICAgICAgaWYgKCF0aGlzLmlzRHJhZ2dpbmcpIHJldHVybjtcbiAgICAgIHRoaXMuaXNEcmFnZ2luZyA9IGZhbHNlO1xuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5pc1BhdXNlZCkgcmV0dXJuO1xuICAgICAgdGhpcy51cGRhdGVBaW1Gcm9tUG9pbnRlcihwb2ludGVyKTtcbiAgICAgIHRoaXMubGF1bmNoQ3VycmVudFBoYWdlKCk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUFpbUZyb21Qb2ludGVyKHBvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKTogdm9pZCB7XG4gICAgY29uc3Qgd29ybGRQdCA9IHRoaXMuY2FtZXJhcy5tYWluLmdldFdvcmxkUG9pbnQocG9pbnRlci54LCBwb2ludGVyLnkpO1xuICAgIGNvbnN0IGR4ID0gd29ybGRQdC54IC0gdGhpcy5sZXZlbC5sYXVuY2hlclg7XG4gICAgY29uc3QgZHkgPSB3b3JsZFB0LnkgLSB0aGlzLmxldmVsLmxhdW5jaGVyWTtcbiAgICBjb25zdCBkaXN0ID0gTWF0aC5oeXBvdChkeCwgZHkpO1xuXG4gICAgaWYgKGRpc3QgPiAxNCkge1xuICAgICAgbGV0IGFuZ2xlID0gTWF0aC5hdGFuMihkeSwgZHgpO1xuICAgICAgLy8gQ2xhbXAgZmlyaW5nIGFyYyB0byBmb3J3YXJkIGhlbWlzcGhlcmUgKC04MCBkZWcgdG8gKzgwIGRlZylcbiAgICAgIGNvbnN0IG1heEFyYyA9IFBoYXNlci5NYXRoLkRlZ1RvUmFkKDgwKTtcbiAgICAgIGFuZ2xlID0gUGhhc2VyLk1hdGguQ2xhbXAoYW5nbGUsIC1tYXhBcmMsIG1heEFyYyk7XG4gICAgICB0aGlzLmFpbUFuZ2xlID0gYW5nbGU7XG4gICAgICB0aGlzLmFpbVBvd2VyID0gUGhhc2VyLk1hdGguQ2xhbXAoKGRpc3QgLSA0MCkgLyA0MjAsIDAuMTgsIDEuMCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHVwZGF0ZUNhbWVyYUxheW91dCgpOiB2b2lkIHtcbiAgICBjb25zdCB3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG4gICAgaWYgKCF3IHx8ICFoIHx8ICF0aGlzLmNhbWVyYXM/Lm1haW4pIHJldHVybjtcblxuICAgIGNvbnN0IHpvb21YID0gdyAvIFdPUkxEX1dJRFRIO1xuICAgIGNvbnN0IHpvb21ZID0gaCAvIFdPUkxEX0hFSUdIVDtcbiAgICBjb25zdCB6b29tID0gTWF0aC5taW4oem9vbVgsIHpvb21ZKTtcbiAgICB0aGlzLmNhbWVyYXMubWFpbi5zZXRab29tKHpvb20pO1xuICAgIHRoaXMuY2FtZXJhcy5tYWluLmNlbnRlck9uKFdPUkxEX1dJRFRIICogMC41LCBXT1JMRF9IRUlHSFQgKiAwLjUpO1xuICB9XG5cbiAgcHVibGljIHN0YXJ0TmV3R2FtZSgpOiB2b2lkIHtcbiAgICBnYW1lQXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLnNjb3JlID0gMDtcbiAgICB0aGlzLmlzVmljdG9yeSA9IGZhbHNlO1xuICAgIHRoaXMuY3VycmVudFJvdW5kSW5kZXggPSAwO1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMubG9hZFJvdW5kKDAsIHRydWUpO1xuICAgIHRoaXMuZW1pdEh1ZCgpO1xuICB9XG5cbiAgcHVibGljIHN0YXJ0TmV4dFJvdW5kKCk6IHZvaWQge1xuICAgIGdhbWVBdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIGlmICh0aGlzLmlzVmljdG9yeSB8fCB0aGlzLmN1cnJlbnRSb3VuZEluZGV4ID49IExFVkVMUy5sZW5ndGggLSAxKSB7XG4gICAgICB0aGlzLnN0YXJ0TmV3R2FtZSgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICB0aGlzLmN1cnJlbnRSb3VuZEluZGV4ICs9IDE7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5sb2FkUm91bmQodGhpcy5jdXJyZW50Um91bmRJbmRleCwgdHJ1ZSk7XG4gICAgdGhpcy5lbWl0SHVkKCk7XG4gIH1cblxuICBwdWJsaWMgcmVzdGFydEN1cnJlbnRSb3VuZCgpOiB2b2lkIHtcbiAgICBnYW1lQXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLmxvYWRSb3VuZCh0aGlzLmN1cnJlbnRSb3VuZEluZGV4LCB0cnVlKTtcbiAgICB0aGlzLmVtaXRIdWQoKTtcbiAgfVxuXG4gIHB1YmxpYyByZXR1cm5Ub1RpdGxlKCk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ3RpdGxlJztcbiAgICB0aGlzLmxvYWRSb3VuZCgwLCBmYWxzZSk7XG4gICAgdGhpcy5lbWl0SHVkKCk7XG4gIH1cblxuICBwdWJsaWMgc2VsZWN0UmVjZXB0b3IodHlwZTogUmVjZXB0b3JUeXBlKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2VsZWN0ZWRSZWNlcHRvciA9PT0gdHlwZSkgcmV0dXJuO1xuICAgIHRoaXMuc2VsZWN0ZWRSZWNlcHRvciA9IHR5cGU7XG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIGdhbWVBdWRpby5wbGF5KCdzZWxlY3QnLCB7IHZvbHVtZTogMC41NSB9KTtcbiAgICB9XG4gICAgdGhpcy51cGRhdGVMYXVuY2hlckJhZGdlKCk7XG4gICAgdGhpcy5lbWl0SHVkKCk7XG4gIH1cblxuICBwdWJsaWMgY3ljbGVSZWNlcHRvcihkaXI6IDEgfCAtMSk6IHZvaWQge1xuICAgIGNvbnN0IGlkeCA9IFJFQ0VQVE9SX09SREVSLmluZGV4T2YodGhpcy5zZWxlY3RlZFJlY2VwdG9yKTtcbiAgICBjb25zdCBuZXh0ID0gKGlkeCArIGRpciArIFJFQ0VQVE9SX09SREVSLmxlbmd0aCkgJSBSRUNFUFRPUl9PUkRFUi5sZW5ndGg7XG4gICAgdGhpcy5zZWxlY3RSZWNlcHRvcihSRUNFUFRPUl9PUkRFUltuZXh0XSk7XG4gIH1cblxuICBwcml2YXRlIGNsZWFyRW50aXRpZXMoKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMucGhhZ2VzKSB7XG4gICAgICBwLnNwcml0ZS5kZXN0cm95KCk7XG4gICAgICBwLnJpbmcuZGVzdHJveSgpO1xuICAgIH1cbiAgICB0aGlzLnBoYWdlcyA9IFtdO1xuXG4gICAgZm9yIChjb25zdCBiIG9mIHRoaXMuc3VwZXJidWdzKSB7XG4gICAgICBiLnNwcml0ZS5kZXN0cm95KCk7XG4gICAgICBiLmJhZGdlQ29udGFpbmVyLmRlc3Ryb3koKTtcbiAgICB9XG4gICAgdGhpcy5zdXBlcmJ1Z3MgPSBbXTtcblxuICAgIGZvciAoY29uc3QgYyBvZiB0aGlzLmhlYWx0aHlDZWxscykge1xuICAgICAgYy5zcHJpdGUuZGVzdHJveSgpO1xuICAgIH1cbiAgICB0aGlzLmhlYWx0aHlDZWxscyA9IFtdO1xuXG4gICAgdGhpcy5wYXJ0aWNsZXMgPSBbXTtcbiAgICB0aGlzLnNob2Nrd2F2ZXMgPSBbXTtcbiAgfVxuXG4gIHByaXZhdGUgbG9hZFJvdW5kKGluZGV4OiBudW1iZXIsIHNob3dCYW5uZXI6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmNsZWFyRW50aXRpZXMoKTtcbiAgICB0aGlzLmxldmVsID0gTEVWRUxTW1BoYXNlci5NYXRoLkNsYW1wKGluZGV4LCAwLCBMRVZFTFMubGVuZ3RoIC0gMSldO1xuICAgIHRoaXMuZmxvcmFNYXhUaW1lID0gdGhpcy5sZXZlbC5mbG9yYVRpbWU7XG4gICAgdGhpcy5mbG9yYVRpbWUgPSB0aGlzLmxldmVsLmZsb3JhVGltZTtcbiAgICB0aGlzLmFudGliaW90aWNDaGFyZ2UgPSB0aGlzLmxldmVsLnN0YXJ0aW5nQW50aWJpb3RpY0NoYXJnZTtcbiAgICB0aGlzLmxhdW5jaENvb2xkb3duID0gMDtcbiAgICB0aGlzLndhcm5pbmdUaW1lciA9IDA7XG4gICAgdGhpcy5pc0RyYWdnaW5nID0gZmFsc2U7XG5cbiAgICAvLyBQb3NpdGlvbiBsYXVuY2hlclxuICAgIHRoaXMubGF1bmNoZXJTcHJpdGUuc2V0UG9zaXRpb24odGhpcy5sZXZlbC5sYXVuY2hlclgsIHRoaXMubGV2ZWwubGF1bmNoZXJZKTtcbiAgICB0aGlzLmxhdW5jaGVyQmFkZ2Uuc2V0UG9zaXRpb24odGhpcy5sZXZlbC5sYXVuY2hlclgsIHRoaXMubGV2ZWwubGF1bmNoZXJZICsgNjIpO1xuICAgIHRoaXMuYWltQW5nbGUgPSAtMC40MjtcbiAgICB0aGlzLmFpbVBvd2VyID0gMC43MjtcblxuICAgIC8vIERlZmF1bHQgc2VsZWN0ZWQgcmVjZXB0b3IgdG8gZmlyc3Qgc3VwZXJidWcncyByZWNlcHRvciBmb3IgaW5zdGFudCBjbGFyaXR5XG4gICAgaWYgKHRoaXMubGV2ZWwuc3VwZXJidWdzLmxlbmd0aCA+IDApIHtcbiAgICAgIHRoaXMuc2VsZWN0ZWRSZWNlcHRvciA9IHRoaXMubGV2ZWwuc3VwZXJidWdzWzBdLnJlY2VwdG9yO1xuICAgIH1cbiAgICB0aGlzLnVwZGF0ZUxhdW5jaGVyQmFkZ2UoKTtcblxuICAgIC8vIFNwYXduIGhlYWx0aHkgZmxvcmEgY2VsbHNcbiAgICBmb3IgKGNvbnN0IHNwZWMgb2YgdGhpcy5sZXZlbC5oZWFsdGh5Q2VsbHMpIHtcbiAgICAgIGNvbnN0IHNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKHNwZWMueCwgc3BlYy55LCAnaGVhbHRoeV9jZWxsJykuc2V0RGVwdGgoMTApO1xuICAgICAgY29uc3QgZGlzcGxheVNpemUgPSBzcGVjLnJhZGl1cyAqIDIuMTU7XG4gICAgICBzcHJpdGUuc2V0RGlzcGxheVNpemUoZGlzcGxheVNpemUsIGRpc3BsYXlTaXplKTtcbiAgICAgIHNwcml0ZS5zZXRBbHBoYSgwLjkyKTtcbiAgICAgIHRoaXMuaGVhbHRoeUNlbGxzLnB1c2goe1xuICAgICAgICBiYXNlWDogc3BlYy54LFxuICAgICAgICBiYXNlWTogc3BlYy55LFxuICAgICAgICB4OiBzcGVjLngsXG4gICAgICAgIHk6IHNwZWMueSxcbiAgICAgICAgcmFkaXVzOiBzcGVjLnJhZGl1cyxcbiAgICAgICAgZHJpZnRZOiBzcGVjLmRyaWZ0WSA/PyAxMCxcbiAgICAgICAgcGhhc2U6IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMixcbiAgICAgICAgc3ByaXRlLFxuICAgICAgICBwdWxzZVRpbWVyOiAwLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgLy8gU3Bhd24gc3VwZXJidWdzXG4gICAgZm9yIChjb25zdCBzcGVjIG9mIHRoaXMubGV2ZWwuc3VwZXJidWdzKSB7XG4gICAgICBjb25zdCBtZXRhID0gUkVDRVBUT1JTW3NwZWMucmVjZXB0b3JdO1xuICAgICAgY29uc3Qgc3ByaXRlID0gdGhpcy5hZGQuaW1hZ2Uoc3BlYy54LCBzcGVjLnksIG1ldGEuc3ByaXRlS2V5KS5zZXREZXB0aCgxMik7XG4gICAgICBpZiAoc3BlYy5yZWNlcHRvciA9PT0gJ3RyaWFuZ2xlJykge1xuICAgICAgICAvLyBidWdfY3lhbiBpcyAyNTZ4MTI4ICgyOjEgcm9kKVxuICAgICAgICBzcHJpdGUuc2V0RGlzcGxheVNpemUoMTA4LCA1NCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBzcHJpdGUuc2V0RGlzcGxheVNpemUoODYsIDg2KTtcbiAgICAgIH1cblxuICAgICAgY29uc3QgYmFkZ2VHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgICAgY29uc3QgYmFkZ2VMYWJlbCA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KDAsIDAsIG1ldGEuc3ltYm9sLCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYSBQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICAgICAgZm9udFNpemU6ICcxNXB4JyxcbiAgICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgICBjb2xvcjogbWV0YS5jb2xvckhleCxcbiAgICAgICAgICBzdHJva2U6ICcjMDYwOTFhJyxcbiAgICAgICAgICBzdHJva2VUaGlja25lc3M6IDMsXG4gICAgICAgIH0pXG4gICAgICAgIC5zZXRPcmlnaW4oMC41KTtcblxuICAgICAgY29uc3QgYmFkZ2VDb250YWluZXIgPSB0aGlzLmFkZC5jb250YWluZXIoc3BlYy54LCBzcGVjLnkgLSA1NCwgW2JhZGdlR2Z4LCBiYWRnZUxhYmVsXSkuc2V0RGVwdGgoMjIpO1xuXG4gICAgICBjb25zdCBidWc6IEFjdGl2ZVN1cGVyYnVnID0ge1xuICAgICAgICBpZDogdGhpcy5uZXh0RW50aXR5SWQrKyxcbiAgICAgICAgYmFzZVg6IHNwZWMueCxcbiAgICAgICAgYmFzZVk6IHNwZWMueSxcbiAgICAgICAgeDogc3BlYy54LFxuICAgICAgICB5OiBzcGVjLnksXG4gICAgICAgIHJhZGl1czogc3BlYy5yZWNlcHRvciA9PT0gJ3RyaWFuZ2xlJyA/IDQyIDogNDAsXG4gICAgICAgIHJlY2VwdG9yOiBzcGVjLnJlY2VwdG9yLFxuICAgICAgICBhZGFwdGl2ZTogQm9vbGVhbihzcGVjLmFkYXB0aXZlKSxcbiAgICAgICAgbWlzbWF0Y2hIaXRzOiAwLFxuICAgICAgICBldm9sdmVkOiBmYWxzZSxcbiAgICAgICAgYWxpdmU6IHRydWUsXG4gICAgICAgIGluZmVjdGVkOiBmYWxzZSxcbiAgICAgICAgZHJpZnRZOiBzcGVjLmRyaWZ0WSA/PyAxNCxcbiAgICAgICAgZHJpZnRTcGVlZDogc3BlYy5kcmlmdFNwZWVkID8/IDEuNCxcbiAgICAgICAgcGhhc2U6IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMixcbiAgICAgICAgc3ByaXRlLFxuICAgICAgICBiYWRnZUNvbnRhaW5lcixcbiAgICAgICAgYmFkZ2VHcmFwaGljczogYmFkZ2VHZngsXG4gICAgICAgIGJhZGdlTGFiZWwsXG4gICAgICAgIGZsYXNoVGltZXI6IDAsXG4gICAgICB9O1xuICAgICAgdGhpcy5yZWRyYXdCdWdCYWRnZShidWcpO1xuICAgICAgdGhpcy5zdXBlcmJ1Z3MucHVzaChidWcpO1xuICAgIH1cblxuICAgIGlmIChzaG93QmFubmVyKSB7XG4gICAgICB0aGlzLnNob3dSb3VuZEJhbm5lcihgUk9VTkQgJHt0aGlzLmxldmVsLmlkfTogJHt0aGlzLmxldmVsLm5hbWUudG9VcHBlckNhc2UoKX1cXG4ke3RoaXMubGV2ZWwuc3VidGl0bGV9YCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMucm91bmRCYW5uZXJUZXh0LnNldEFscGhhKDApO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc2hvd1JvdW5kQmFubmVyKG1zZzogc3RyaW5nKTogdm9pZCB7XG4gICAgdGhpcy50d2VlbnMua2lsbFR3ZWVuc09mKHRoaXMucm91bmRCYW5uZXJUZXh0KTtcbiAgICB0aGlzLnJvdW5kQmFubmVyVGV4dC5zZXRUZXh0KG1zZyk7XG4gICAgdGhpcy5yb3VuZEJhbm5lclRleHQuc2V0QWxwaGEoMSk7XG4gICAgdGhpcy5yb3VuZEJhbm5lclRleHQuc2V0WSgxNTYpO1xuICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICB0YXJnZXRzOiB0aGlzLnJvdW5kQmFubmVyVGV4dCxcbiAgICAgIGFscGhhOiAwLFxuICAgICAgeTogMTQyLFxuICAgICAgZGVsYXk6IDI2MDAsXG4gICAgICBkdXJhdGlvbjogNjAwLFxuICAgICAgZWFzZTogJ0N1YmljLmVhc2VPdXQnLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSByZWRyYXdCdWdCYWRnZShidWc6IEFjdGl2ZVN1cGVyYnVnKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IGJ1Zy5iYWRnZUdyYXBoaWNzO1xuICAgIGcuY2xlYXIoKTtcbiAgICBpZiAoYnVnLmV2b2x2ZWQpIHtcbiAgICAgIGcuZmlsbFN0eWxlKDB4MjIxNDA2LCAwLjkyKTtcbiAgICAgIGcubGluZVN0eWxlKDIuNSwgMHhmZmI4MmUsIDEpO1xuICAgICAgZy5maWxsUm91bmRlZFJlY3QoLTU0LCAtMTQsIDEwOCwgMjgsIDgpO1xuICAgICAgZy5zdHJva2VSb3VuZGVkUmVjdCgtNTQsIC0xNCwgMTA4LCAyOCwgOCk7XG4gICAgICBidWcuYmFkZ2VMYWJlbC5zZXRUZXh0KCdcdTI2QTEgVlVMTkVSQUJMRScpO1xuICAgICAgYnVnLmJhZGdlTGFiZWwuc2V0Q29sb3IoJyNmZmQ0NjYnKTtcbiAgICAgIGJ1Zy5iYWRnZUxhYmVsLnNldEZvbnRTaXplKCcxMnB4Jyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IG1ldGEgPSBSRUNFUFRPUlNbYnVnLnJlY2VwdG9yXTtcbiAgICAgIGcuZmlsbFN0eWxlKDB4MDkwZTI2LCAwLjkpO1xuICAgICAgZy5saW5lU3R5bGUoMiwgbWV0YS5jb2xvck51bSwgMC45NSk7XG4gICAgICBjb25zdCB3ID0gYnVnLmFkYXB0aXZlID8gNzYgOiA0MjtcbiAgICAgIGcuZmlsbFJvdW5kZWRSZWN0KC13ICogMC41LCAtMTMsIHcsIDI2LCA4KTtcbiAgICAgIGcuc3Ryb2tlUm91bmRlZFJlY3QoLXcgKiAwLjUsIC0xMywgdywgMjYsIDgpO1xuICAgICAgYnVnLmJhZGdlTGFiZWwuc2V0VGV4dChidWcuYWRhcHRpdmUgPyBgJHttZXRhLnN5bWJvbH0gQURBUFRgIDogbWV0YS5zeW1ib2wpO1xuICAgICAgYnVnLmJhZGdlTGFiZWwuc2V0Q29sb3IobWV0YS5jb2xvckhleCk7XG4gICAgICBidWcuYmFkZ2VMYWJlbC5zZXRGb250U2l6ZShidWcuYWRhcHRpdmUgPyAnMTJweCcgOiAnMTVweCcpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlTGF1bmNoZXJCYWRnZSgpOiB2b2lkIHtcbiAgICBjb25zdCBtZXRhID0gUkVDRVBUT1JTW3RoaXMuc2VsZWN0ZWRSZWNlcHRvcl07XG4gICAgdGhpcy5sYXVuY2hlckJhZGdlLnNldFRleHQoYCR7bWV0YS5zeW1ib2x9ICR7bWV0YS5sYWJlbC50b1VwcGVyQ2FzZSgpfWApO1xuICAgIHRoaXMubGF1bmNoZXJCYWRnZS5zZXRDb2xvcihtZXRhLmNvbG9ySGV4KTtcbiAgfVxuXG4gIHB1YmxpYyBsYXVuY2hBdChhbmdsZVJhZDogbnVtYmVyLCBwb3dlclJhdGlvID0gMC43OCk6IHZvaWQge1xuICAgIHRoaXMuYWltQW5nbGUgPSBQaGFzZXIuTWF0aC5DbGFtcChhbmdsZVJhZCwgLVBoYXNlci5NYXRoLkRlZ1RvUmFkKDgwKSwgUGhhc2VyLk1hdGguRGVnVG9SYWQoODApKTtcbiAgICB0aGlzLmFpbVBvd2VyID0gUGhhc2VyLk1hdGguQ2xhbXAocG93ZXJSYXRpbywgMC4xOCwgMS4wKTtcbiAgICB0aGlzLmxhdW5jaEN1cnJlbnRQaGFnZSgpO1xuICB9XG5cbiAgcHVibGljIGxhdW5jaEN1cnJlbnRQaGFnZSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLmlzUGF1c2VkKSByZXR1cm47XG4gICAgaWYgKHRoaXMubGF1bmNoQ29vbGRvd24gPiAwKSByZXR1cm47XG5cbiAgICAvLyBMaW1pdCBhY3RpdmUgZmx5aW5nIHBoYWdlcyB0byA1IHNvIHNjcmVlbiBzdGF5cyBjbGVhblxuICAgIGNvbnN0IGFjdGl2ZUNvdW50ID0gdGhpcy5waGFnZXMuZmlsdGVyKChwKSA9PiBwLnN0YXRlID09PSAnZmx5aW5nJykubGVuZ3RoO1xuICAgIGlmIChhY3RpdmVDb3VudCA+PSA1KSByZXR1cm47XG5cbiAgICBjb25zdCBzcGVlZCA9IFBoYXNlci5NYXRoLkxpbmVhcihNSU5fTEFVTkNIX1NQRUVELCBNQVhfTEFVTkNIX1NQRUVELCB0aGlzLmFpbVBvd2VyKTtcbiAgICBjb25zdCBub3p6bGVEaXN0ID0gNDg7XG4gICAgY29uc3Qgc3RhcnRYID0gdGhpcy5sZXZlbC5sYXVuY2hlclggKyBNYXRoLmNvcyh0aGlzLmFpbUFuZ2xlKSAqIG5venpsZURpc3Q7XG4gICAgY29uc3Qgc3RhcnRZID0gdGhpcy5sZXZlbC5sYXVuY2hlclkgKyBNYXRoLnNpbih0aGlzLmFpbUFuZ2xlKSAqIG5venpsZURpc3Q7XG4gICAgY29uc3QgdnggPSBNYXRoLmNvcyh0aGlzLmFpbUFuZ2xlKSAqIHNwZWVkO1xuICAgIGNvbnN0IHZ5ID0gTWF0aC5zaW4odGhpcy5haW1BbmdsZSkgKiBzcGVlZDtcblxuICAgIGNvbnN0IHNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKHN0YXJ0WCwgc3RhcnRZLCAncGhhZ2VfYmFzZScpLnNldERlcHRoKDE3KTtcbiAgICBzcHJpdGUuc2V0RGlzcGxheVNpemUoNTQsIDU0KTtcbiAgICBzcHJpdGUuc2V0Um90YXRpb24odGhpcy5haW1BbmdsZSArIE1hdGguUEkgKiAwLjUpO1xuXG4gICAgY29uc3QgcmluZyA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMTYpO1xuXG4gICAgdGhpcy5waGFnZXMucHVzaCh7XG4gICAgICBpZDogdGhpcy5uZXh0RW50aXR5SWQrKyxcbiAgICAgIHg6IHN0YXJ0WCxcbiAgICAgIHk6IHN0YXJ0WSxcbiAgICAgIHZ4LFxuICAgICAgdnksXG4gICAgICByZWNlcHRvcjogdGhpcy5zZWxlY3RlZFJlY2VwdG9yLFxuICAgICAgc3ByaXRlLFxuICAgICAgcmluZyxcbiAgICAgIHRyYWlsOiBbeyB4OiBzdGFydFgsIHk6IHN0YXJ0WSB9XSxcbiAgICAgIGJvdW5jZXM6IDAsXG4gICAgICBhZ2U6IDAsXG4gICAgICBzdGF0ZTogJ2ZseWluZycsXG4gICAgICBkb2NrVGltZXI6IDAsXG4gICAgICBkb2NrT2Zmc2V0WDogMCxcbiAgICAgIGRvY2tPZmZzZXRZOiAwLFxuICAgICAgZG9ja0FuZ2xlOiAwLFxuICAgIH0pO1xuXG4gICAgdGhpcy5sYXVuY2hDb29sZG93biA9IDAuMzI7XG4gICAgZ2FtZUF1ZGlvLnBsYXkoJ2xhdW5jaCcsIHsgdm9sdW1lOiAwLjcyIH0pO1xuXG4gICAgLy8gTGF1bmNoZXIgcmVjb2lsIGtpY2tcbiAgICB0aGlzLnR3ZWVucy5raWxsVHdlZW5zT2YodGhpcy5sYXVuY2hlclNwcml0ZSk7XG4gICAgdGhpcy5sYXVuY2hlclNwcml0ZS5zZXRQb3NpdGlvbihcbiAgICAgIHRoaXMubGV2ZWwubGF1bmNoZXJYIC0gTWF0aC5jb3ModGhpcy5haW1BbmdsZSkgKiA5LFxuICAgICAgdGhpcy5sZXZlbC5sYXVuY2hlclkgLSBNYXRoLnNpbih0aGlzLmFpbUFuZ2xlKSAqIDksXG4gICAgKTtcbiAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgdGFyZ2V0czogdGhpcy5sYXVuY2hlclNwcml0ZSxcbiAgICAgIHg6IHRoaXMubGV2ZWwubGF1bmNoZXJYLFxuICAgICAgeTogdGhpcy5sZXZlbC5sYXVuY2hlclksXG4gICAgICBkdXJhdGlvbjogMTgwLFxuICAgICAgZWFzZTogJ0JhY2suZWFzZU91dCcsXG4gICAgfSk7XG5cbiAgICAvLyBNdXp6bGUgYnVyc3QgcGFydGljbGVzXG4gICAgdGhpcy5zcGF3bkJ1cnN0KHN0YXJ0WCwgc3RhcnRZLCBSRUNFUFRPUlNbdGhpcy5zZWxlY3RlZFJlY2VwdG9yXS5jb2xvck51bSwgNywgMTUwKTtcbiAgfVxuXG4gIHB1YmxpYyB0cmlnZ2VyQW50aWJpb3RpYygpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLmlzUGF1c2VkKSByZXR1cm47XG4gICAgaWYgKHRoaXMuYW50aWJpb3RpY0NoYXJnZSA8IDEwMCkgcmV0dXJuO1xuXG4gICAgdGhpcy5hbnRpYmlvdGljQ2hhcmdlID0gMDtcbiAgICBnYW1lQXVkaW8ucGxheSgnYW50aWJpb3RpYycsIHsgdm9sdW1lOiAwLjg1IH0pO1xuICAgIHRoaXMuY2FtZXJhcy5tYWluLnNoYWtlKDIyMCwgMC4wMDYpO1xuXG4gICAgdGhpcy5zaG9ja3dhdmVzLnB1c2goe1xuICAgICAgeDogdGhpcy5sZXZlbC5sYXVuY2hlclgsXG4gICAgICB5OiB0aGlzLmxldmVsLmxhdW5jaGVyWSxcbiAgICAgIHJhZGl1czogMjQsXG4gICAgICBtYXhSYWRpdXM6IDEzODAsXG4gICAgICBjb2xvcjogMHhmZmM4M2QsXG4gICAgICBhbHBoYTogMC45NSxcbiAgICAgIGxpbmVXaWR0aDogMTAsXG4gICAgICBpc0FudGliaW90aWM6IHRydWUsXG4gICAgICBoaXRCdWdJZHM6IG5ldyBTZXQ8bnVtYmVyPigpLFxuICAgIH0pO1xuXG4gICAgdGhpcy5zcGF3bkZsb2F0aW5nVGV4dCh0aGlzLmxldmVsLmxhdW5jaGVyWCArIDkwLCB0aGlzLmxldmVsLmxhdW5jaGVyWSAtIDU2LCAnXHUyNkExIEFOVElCSU9USUMgUFVMU0UhJywgJyNmZmQ0NjYnKTtcbiAgICB0aGlzLmVtaXRIdWQoKTtcbiAgfVxuXG4gIHB1YmxpYyBwYXVzZUdhbWUoKTogdm9pZCB7XG4gICAgdGhpcy5pc1BhdXNlZCA9IHRydWU7XG4gIH1cblxuICBwdWJsaWMgcmVzdW1lR2FtZSgpOiB2b2lkIHtcbiAgICB0aGlzLmlzUGF1c2VkID0gZmFsc2U7XG4gIH1cblxuICBwdWJsaWMgc2ltKHNlY29uZHM6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGNsYW1wZWQgPSBQaGFzZXIuTWF0aC5DbGFtcChzZWNvbmRzLCAwLCAxNSk7XG4gICAgY29uc3Qgc3RlcCA9IDEgLyA2MDtcbiAgICBsZXQgcmVtYWluaW5nID0gY2xhbXBlZDtcbiAgICB3aGlsZSAocmVtYWluaW5nID4gMC4wMDAxKSB7XG4gICAgICBjb25zdCBkdCA9IE1hdGgubWluKHN0ZXAsIHJlbWFpbmluZyk7XG4gICAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgICAgIHJlbWFpbmluZyAtPSBkdDtcbiAgICB9XG4gICAgdGhpcy5yZW5kZXJEeW5hbWljTGF5ZXJzKCk7XG4gICAgdGhpcy5lbWl0SHVkKCk7XG4gIH1cblxuICB1cGRhdGUoX3RpbWU6IG51bWJlciwgZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oZGVsdGEgLyAxMDAwLCAwLjA1KTtcbiAgICBpZiAoIXRoaXMuaXNQYXVzZWQpIHtcbiAgICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgIH1cbiAgICB0aGlzLnJlbmRlckR5bmFtaWNMYXllcnMoKTtcbiAgfVxuXG4gIHByaXZhdGUgcG9sbEtleWJvYXJkQW5kR2FtZXBhZChkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcblxuICAgIC8vIEtleWJvYXJkIGFpbSBhZGp1c3RtZW50c1xuICAgIGNvbnN0IHJvdFNwZWVkID0gMS42NTtcbiAgICBjb25zdCBwd3JTcGVlZCA9IDAuNztcbiAgICBpZiAodGhpcy5jdXJzb3JzPy51cC5pc0Rvd24gfHwgdGhpcy5rZXlzPy53LmlzRG93bikge1xuICAgICAgdGhpcy5haW1BbmdsZSA9IE1hdGgubWF4KC1QaGFzZXIuTWF0aC5EZWdUb1JhZCg4MCksIHRoaXMuYWltQW5nbGUgLSByb3RTcGVlZCAqIGR0KTtcbiAgICB9XG4gICAgaWYgKHRoaXMuY3Vyc29ycz8uZG93bi5pc0Rvd24gfHwgdGhpcy5rZXlzPy5zLmlzRG93bikge1xuICAgICAgdGhpcy5haW1BbmdsZSA9IE1hdGgubWluKFBoYXNlci5NYXRoLkRlZ1RvUmFkKDgwKSwgdGhpcy5haW1BbmdsZSArIHJvdFNwZWVkICogZHQpO1xuICAgIH1cbiAgICBpZiAodGhpcy5jdXJzb3JzPy5yaWdodC5pc0Rvd24gfHwgdGhpcy5rZXlzPy5kLmlzRG93bikge1xuICAgICAgdGhpcy5haW1Qb3dlciA9IE1hdGgubWluKDEuMCwgdGhpcy5haW1Qb3dlciArIHB3clNwZWVkICogZHQpO1xuICAgIH1cbiAgICBpZiAodGhpcy5jdXJzb3JzPy5sZWZ0LmlzRG93biB8fCB0aGlzLmtleXM/LmEuaXNEb3duKSB7XG4gICAgICB0aGlzLmFpbVBvd2VyID0gTWF0aC5tYXgoMC4xOCwgdGhpcy5haW1Qb3dlciAtIHB3clNwZWVkICogZHQpO1xuICAgIH1cblxuICAgIC8vIEhhcmR3YXJlIGdhbWVwYWQgc3VwcG9ydFxuICAgIGNvbnN0IHBhZHMgPSBuYXZpZ2F0b3IuZ2V0R2FtZXBhZHMgPyBuYXZpZ2F0b3IuZ2V0R2FtZXBhZHMoKSA6IFtdO1xuICAgIGNvbnN0IHBhZCA9IHBhZHMgJiYgcGFkc1swXTtcbiAgICBpZiAocGFkKSB7XG4gICAgICBjb25zdCBheCA9IHBhZC5heGVzWzBdID8/IDA7XG4gICAgICBjb25zdCBheSA9IHBhZC5heGVzWzFdID8/IDA7XG4gICAgICBpZiAoTWF0aC5hYnMoYXkpID4gMC4yKSB7XG4gICAgICAgIHRoaXMuYWltQW5nbGUgPSBQaGFzZXIuTWF0aC5DbGFtcChcbiAgICAgICAgICB0aGlzLmFpbUFuZ2xlICsgYXkgKiByb3RTcGVlZCAqIGR0LFxuICAgICAgICAgIC1QaGFzZXIuTWF0aC5EZWdUb1JhZCg4MCksXG4gICAgICAgICAgUGhhc2VyLk1hdGguRGVnVG9SYWQoODApLFxuICAgICAgICApO1xuICAgICAgfVxuICAgICAgaWYgKE1hdGguYWJzKGF4KSA+IDAuMikge1xuICAgICAgICB0aGlzLmFpbVBvd2VyID0gUGhhc2VyLk1hdGguQ2xhbXAodGhpcy5haW1Qb3dlciArIGF4ICogcHdyU3BlZWQgKiBkdCwgMC4xOCwgMS4wKTtcbiAgICAgIH1cbiAgICAgIGNvbnN0IGZpcmVEb3duID0gQm9vbGVhbihwYWQuYnV0dG9uc1swXT8ucHJlc3NlZCB8fCBwYWQuYnV0dG9uc1s3XT8ucHJlc3NlZCk7XG4gICAgICBpZiAoZmlyZURvd24gJiYgIXRoaXMucGFkUHJldkZpcmUpIHRoaXMubGF1bmNoQ3VycmVudFBoYWdlKCk7XG4gICAgICB0aGlzLnBhZFByZXZGaXJlID0gZmlyZURvd247XG5cbiAgICAgIGNvbnN0IGxiRG93biA9IEJvb2xlYW4ocGFkLmJ1dHRvbnNbNF0/LnByZXNzZWQpO1xuICAgICAgaWYgKGxiRG93biAmJiAhdGhpcy5wYWRQcmV2TGIpIHRoaXMuY3ljbGVSZWNlcHRvcigtMSk7XG4gICAgICB0aGlzLnBhZFByZXZMYiA9IGxiRG93bjtcblxuICAgICAgY29uc3QgcmJEb3duID0gQm9vbGVhbihwYWQuYnV0dG9uc1s1XT8ucHJlc3NlZCk7XG4gICAgICBpZiAocmJEb3duICYmICF0aGlzLnBhZFByZXZSYikgdGhpcy5jeWNsZVJlY2VwdG9yKDEpO1xuICAgICAgdGhpcy5wYWRQcmV2UmIgPSByYkRvd247XG5cbiAgICAgIGNvbnN0IGFiRG93biA9IEJvb2xlYW4ocGFkLmJ1dHRvbnNbMl0/LnByZXNzZWQgfHwgcGFkLmJ1dHRvbnNbM10/LnByZXNzZWQpO1xuICAgICAgaWYgKGFiRG93biAmJiAhdGhpcy5wYWRQcmV2QWIpIHRoaXMudHJpZ2dlckFudGliaW90aWMoKTtcbiAgICAgIHRoaXMucGFkUHJldkFiID0gYWJEb3duO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3RlcFNpbXVsYXRpb24oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuc2ltVGltZSArPSBkdDtcbiAgICBpZiAodGhpcy5sYXVuY2hDb29sZG93biA+IDApIHRoaXMubGF1bmNoQ29vbGRvd24gPSBNYXRoLm1heCgwLCB0aGlzLmxhdW5jaENvb2xkb3duIC0gZHQpO1xuXG4gICAgdGhpcy5wb2xsS2V5Ym9hcmRBbmRHYW1lcGFkKGR0KTtcblxuICAgIC8vIEFtYmllbnQgZGVwdGggcGFydGljbGVzXG4gICAgZm9yIChjb25zdCBkcCBvZiB0aGlzLmRlcHRoUGFydGljbGVzKSB7XG4gICAgICBkcC54ICs9IGRwLnZ4ICogZHQ7XG4gICAgICBkcC55ICs9IGRwLnZ5ICogZHQgKyBNYXRoLnNpbih0aGlzLnNpbVRpbWUgKiAwLjggKyBkcC54ICogMC4wMSkgKiA0ICogZHQ7XG4gICAgICBpZiAoZHAueCA+IFdPUkxEX1dJRFRIICsgMTApIGRwLnggPSAtMTA7XG4gICAgICBpZiAoZHAueSA8IC0xMCkgZHAueSA9IFdPUkxEX0hFSUdIVCArIDEwO1xuICAgICAgaWYgKGRwLnkgPiBXT1JMRF9IRUlHSFQgKyAxMCkgZHAueSA9IC0xMDtcbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgaGVhbHRoeSBmbG9yYSBjZWxscyAoZ2VudGxlIGZsb2F0aW5nKVxuICAgIGZvciAoY29uc3QgY2VsbCBvZiB0aGlzLmhlYWx0aHlDZWxscykge1xuICAgICAgY2VsbC55ID0gY2VsbC5iYXNlWSArIE1hdGguc2luKHRoaXMuc2ltVGltZSAqIDEuMSArIGNlbGwucGhhc2UpICogY2VsbC5kcmlmdFk7XG4gICAgICBjZWxsLnNwcml0ZS5zZXRQb3NpdGlvbihjZWxsLngsIGNlbGwueSk7XG4gICAgICBpZiAoY2VsbC5wdWxzZVRpbWVyID4gMCkge1xuICAgICAgICBjZWxsLnB1bHNlVGltZXIgPSBNYXRoLm1heCgwLCBjZWxsLnB1bHNlVGltZXIgLSBkdCk7XG4gICAgICAgIGNvbnN0IHMgPSAxICsgTWF0aC5zaW4oY2VsbC5wdWxzZVRpbWVyICogTWF0aC5QSSAqIDQpICogMC4wODtcbiAgICAgICAgY2VsbC5zcHJpdGUuc2V0RGlzcGxheVNpemUoY2VsbC5yYWRpdXMgKiAyLjE1ICogcywgY2VsbC5yYWRpdXMgKiAyLjE1ICogcyk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIHN1cGVyYnVnc1xuICAgIGZvciAoY29uc3QgYnVnIG9mIHRoaXMuc3VwZXJidWdzKSB7XG4gICAgICBpZiAoIWJ1Zy5hbGl2ZSkgY29udGludWU7XG4gICAgICBidWcueSA9IGJ1Zy5iYXNlWSArIE1hdGguc2luKHRoaXMuc2ltVGltZSAqIGJ1Zy5kcmlmdFNwZWVkICsgYnVnLnBoYXNlKSAqIGJ1Zy5kcmlmdFk7XG4gICAgICBidWcuc3ByaXRlLnNldFBvc2l0aW9uKGJ1Zy54LCBidWcueSk7XG4gICAgICBidWcuYmFkZ2VDb250YWluZXIuc2V0UG9zaXRpb24oYnVnLngsIGJ1Zy55IC0gKGJ1Zy5yZWNlcHRvciA9PT0gJ3RyaWFuZ2xlJyA/IDQ0IDogNTUpKTtcblxuICAgICAgaWYgKGJ1Zy5mbGFzaFRpbWVyID4gMCkge1xuICAgICAgICBidWcuZmxhc2hUaW1lciA9IE1hdGgubWF4KDAsIGJ1Zy5mbGFzaFRpbWVyIC0gZHQpO1xuICAgICAgICBpZiAoYnVnLmZsYXNoVGltZXIgPD0gMCkge1xuICAgICAgICAgIGlmIChidWcuZXZvbHZlZCkge1xuICAgICAgICAgICAgYnVnLnNwcml0ZS5zZXRUaW50KDB4ZmZjOTRkKS5zZXRUaW50TW9kZShQaGFzZXIuVGludE1vZGVzLk1VTFRJUExZKTtcbiAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgYnVnLnNwcml0ZS5jbGVhclRpbnQoKS5zZXRUaW50TW9kZShQaGFzZXIuVGludE1vZGVzLk1VTFRJUExZKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBMYXVuY2hlciByb3RhdGlvblxuICAgIHRoaXMubGF1bmNoZXJTcHJpdGUuc2V0Um90YXRpb24odGhpcy5haW1BbmdsZSk7XG5cbiAgICAvLyBVcGRhdGUgcGhhZ2VzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMucGhhZ2VzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5waGFnZXNbaV07XG4gICAgICBwLmFnZSArPSBkdDtcblxuICAgICAgaWYgKHAuc3RhdGUgPT09ICdmbHlpbmcnKSB7XG4gICAgICAgIGNvbnN0IHBvcyA9IHsgeDogcC54LCB5OiBwLnkgfTtcbiAgICAgICAgY29uc3QgdmVsID0geyB4OiBwLnZ4LCB5OiBwLnZ5IH07XG4gICAgICAgIGNvbnN0IHdhbGxCb3VuY2UgPSBzdGVwUGhhZ2VLaW5lbWF0aWNzKHBvcywgdmVsLCBkdCwgdGhpcy5sZXZlbC5jdXJyZW50cyk7XG4gICAgICAgIHAueCA9IHBvcy54O1xuICAgICAgICBwLnkgPSBwb3MueTtcbiAgICAgICAgcC52eCA9IHZlbC54O1xuICAgICAgICBwLnZ5ID0gdmVsLnk7XG5cbiAgICAgICAgaWYgKHdhbGxCb3VuY2UpIHtcbiAgICAgICAgICBwLmJvdW5jZXMgKz0gMTtcbiAgICAgICAgICBnYW1lQXVkaW8ucGxheSgnYm91bmNlJywgeyB2b2x1bWU6IDAuMzUsIHJhdGU6IDEuMTUgfSk7XG4gICAgICAgICAgdGhpcy5zcGF3bkJ1cnN0KHAueCwgcC55LCAweDhiNWNmNiwgNSwgMTEwKTtcbiAgICAgICAgfVxuXG4gICAgICAgIHAuc3ByaXRlLnNldFBvc2l0aW9uKHAueCwgcC55KTtcbiAgICAgICAgY29uc3QgaGVhZGluZyA9IE1hdGguYXRhbjIocC52eSwgcC52eCk7XG4gICAgICAgIHAuc3ByaXRlLnNldFJvdGF0aW9uKGhlYWRpbmcgKyBNYXRoLlBJICogMC41KTtcblxuICAgICAgICBwLnRyYWlsLnB1c2goeyB4OiBwLngsIHk6IHAueSB9KTtcbiAgICAgICAgaWYgKHAudHJhaWwubGVuZ3RoID4gMjIpIHAudHJhaWwuc2hpZnQoKTtcblxuICAgICAgICAvLyBDaGVjayBjb2xsaXNpb24gd2l0aCBoZWFsdGh5IGZsb3JhIGNlbGxzIChoYXJtbGVzcyBlbGFzdGljIGJvdW5jZSEpXG4gICAgICAgIGZvciAoY29uc3QgY2VsbCBvZiB0aGlzLmhlYWx0aHlDZWxscykge1xuICAgICAgICAgIGNvbnN0IGR4ID0gcC54IC0gY2VsbC54O1xuICAgICAgICAgIGNvbnN0IGR5ID0gcC55IC0gY2VsbC55O1xuICAgICAgICAgIGNvbnN0IG1pbkRpc3QgPSBjZWxsLnJhZGl1cyArIDIwO1xuICAgICAgICAgIGNvbnN0IGRpc3RTcSA9IGR4ICogZHggKyBkeSAqIGR5O1xuICAgICAgICAgIGlmIChkaXN0U3EgPCBtaW5EaXN0ICogbWluRGlzdCAmJiBkaXN0U3EgPiAwLjAxKSB7XG4gICAgICAgICAgICBjb25zdCBkaXN0ID0gTWF0aC5zcXJ0KGRpc3RTcSk7XG4gICAgICAgICAgICBjb25zdCBueCA9IGR4IC8gZGlzdDtcbiAgICAgICAgICAgIGNvbnN0IG55ID0gZHkgLyBkaXN0O1xuICAgICAgICAgICAgcC54ID0gY2VsbC54ICsgbnggKiAobWluRGlzdCArIDIpO1xuICAgICAgICAgICAgcC55ID0gY2VsbC55ICsgbnkgKiAobWluRGlzdCArIDIpO1xuICAgICAgICAgICAgY29uc3QgZG90ID0gcC52eCAqIG54ICsgcC52eSAqIG55O1xuICAgICAgICAgICAgaWYgKGRvdCA8IDApIHtcbiAgICAgICAgICAgICAgcC52eCA9IChwLnZ4IC0gMiAqIGRvdCAqIG54KSAqIDAuOTI7XG4gICAgICAgICAgICAgIHAudnkgPSAocC52eSAtIDIgKiBkb3QgKiBueSkgKiAwLjkyO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgY2VsbC5wdWxzZVRpbWVyID0gMC4zNTtcbiAgICAgICAgICAgIHAuYm91bmNlcyArPSAxO1xuICAgICAgICAgICAgZ2FtZUF1ZGlvLnBsYXkoJ2JvdW5jZScsIHsgdm9sdW1lOiAwLjQ1LCByYXRlOiAxLjMgfSk7XG4gICAgICAgICAgICB0aGlzLnNob2Nrd2F2ZXMucHVzaCh7XG4gICAgICAgICAgICAgIHg6IGNlbGwueCxcbiAgICAgICAgICAgICAgeTogY2VsbC55LFxuICAgICAgICAgICAgICByYWRpdXM6IGNlbGwucmFkaXVzICogMC45LFxuICAgICAgICAgICAgICBtYXhSYWRpdXM6IGNlbGwucmFkaXVzICsgMzIsXG4gICAgICAgICAgICAgIGNvbG9yOiAweDM0ZjViNSxcbiAgICAgICAgICAgICAgYWxwaGE6IDAuNzUsXG4gICAgICAgICAgICAgIGxpbmVXaWR0aDogMyxcbiAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgdGhpcy5zcGF3bkZsb2F0aW5nVGV4dChjZWxsLngsIGNlbGwueSAtIGNlbGwucmFkaXVzIC0gMTIsICdGTE9SQSBTQUZFJywgJyMzNGY1YjUnLCAxMik7XG4gICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgLy8gQ2hlY2sgY29sbGlzaW9uIHdpdGggc3VwZXJidWdzXG4gICAgICAgIGZvciAoY29uc3QgYnVnIG9mIHRoaXMuc3VwZXJidWdzKSB7XG4gICAgICAgICAgaWYgKCFidWcuYWxpdmUpIGNvbnRpbnVlO1xuICAgICAgICAgIGNvbnN0IGR4ID0gcC54IC0gYnVnLng7XG4gICAgICAgICAgY29uc3QgZHkgPSBwLnkgLSBidWcueTtcbiAgICAgICAgICBjb25zdCBoaXREaXN0ID0gYnVnLnJhZGl1cyArIDIwO1xuICAgICAgICAgIGlmIChkeCAqIGR4ICsgZHkgKiBkeSA8PSBoaXREaXN0ICogaGl0RGlzdCkge1xuICAgICAgICAgICAgdGhpcy5oYW5kbGVQaGFnZUhpdEJ1ZyhwLCBidWcpO1xuICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgLy8gRXhwaXJlIG9sZCBvciBvdmVyLWJvdW5jZWQgcGhhZ2VzXG4gICAgICAgIGlmIChwLmFnZSA+IDUuMiB8fCBwLmJvdW5jZXMgPiA0KSB7XG4gICAgICAgICAgdGhpcy5zcGF3bkJ1cnN0KHAueCwgcC55LCAweGE4NTVmNywgNiwgOTApO1xuICAgICAgICAgIHAuc3RhdGUgPSAnZG9uZSc7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAocC5zdGF0ZSA9PT0gJ2RvY2tpbmcnICYmIHAuZG9ja1RhcmdldCkge1xuICAgICAgICBwLmRvY2tUaW1lciArPSBkdDtcbiAgICAgICAgY29uc3QgYnVnID0gcC5kb2NrVGFyZ2V0O1xuICAgICAgICBpZiAoIWJ1Zy5hbGl2ZSkge1xuICAgICAgICAgIHAuc3RhdGUgPSAnZG9uZSc7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgLy8gU3RheSBsb2NrZWQgb250byBzdXBlcmJ1ZyBzdXJmYWNlIHdoaWxlIGluamVjdGluZyBETkFcbiAgICAgICAgICBwLnggPSBidWcueCArIHAuZG9ja09mZnNldFg7XG4gICAgICAgICAgcC55ID0gYnVnLnkgKyBwLmRvY2tPZmZzZXRZO1xuICAgICAgICAgIHAuc3ByaXRlLnNldFBvc2l0aW9uKHAueCwgcC55KTtcbiAgICAgICAgICBwLnNwcml0ZS5zZXRSb3RhdGlvbihwLmRvY2tBbmdsZSk7XG4gICAgICAgICAgLy8gU2xpZ2h0IGNvbnRyYWN0aWxlIHB1bHNlXG4gICAgICAgICAgY29uc3QgcHVsc2UgPSAxICsgTWF0aC5zaW4ocC5kb2NrVGltZXIgKiAzNikgKiAwLjA4O1xuICAgICAgICAgIHAuc3ByaXRlLnNldERpc3BsYXlTaXplKDU0ICogcHVsc2UsIDU0ICogKDIgLSBwdWxzZSkpO1xuXG4gICAgICAgICAgaWYgKHAuZG9ja1RpbWVyID49IDAuNDYpIHtcbiAgICAgICAgICAgIHRoaXMubHlzZVN1cGVyYnVnKGJ1ZywgJ3BoYWdlJyk7XG4gICAgICAgICAgICBwLnN0YXRlID0gJ2RvbmUnO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBpZiAocC5zdGF0ZSA9PT0gJ2RvbmUnKSB7XG4gICAgICAgIHAuc3ByaXRlLmRlc3Ryb3koKTtcbiAgICAgICAgcC5yaW5nLmRlc3Ryb3koKTtcbiAgICAgICAgdGhpcy5waGFnZXMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBzaG9ja3dhdmVzIChpbmNsdWRpbmcgQW50aWJpb3RpYyBQdWxzZSB3YXZlKVxuICAgIGZvciAobGV0IGkgPSB0aGlzLnNob2Nrd2F2ZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHN3ID0gdGhpcy5zaG9ja3dhdmVzW2ldO1xuICAgICAgY29uc3Qgc3BlZWQgPSBzdy5pc0FudGliaW90aWMgPyAxNDUwIDogMjgwO1xuICAgICAgc3cucmFkaXVzICs9IHNwZWVkICogZHQ7XG4gICAgICBjb25zdCB0ID0gc3cucmFkaXVzIC8gc3cubWF4UmFkaXVzO1xuICAgICAgc3cuYWxwaGEgPSBNYXRoLm1heCgwLCAxIC0gdCk7XG5cbiAgICAgIGlmIChzdy5pc0FudGliaW90aWMgJiYgc3cuaGl0QnVnSWRzKSB7XG4gICAgICAgIGZvciAoY29uc3QgYnVnIG9mIHRoaXMuc3VwZXJidWdzKSB7XG4gICAgICAgICAgaWYgKCFidWcuYWxpdmUgfHwgIWJ1Zy5ldm9sdmVkIHx8IHN3LmhpdEJ1Z0lkcy5oYXMoYnVnLmlkKSkgY29udGludWU7XG4gICAgICAgICAgY29uc3QgZGlzdCA9IE1hdGguaHlwb3QoYnVnLnggLSBzdy54LCBidWcueSAtIHN3LnkpO1xuICAgICAgICAgIGlmIChkaXN0IDw9IHN3LnJhZGl1cyArIGJ1Zy5yYWRpdXMgKiAwLjUpIHtcbiAgICAgICAgICAgIHN3LmhpdEJ1Z0lkcy5hZGQoYnVnLmlkKTtcbiAgICAgICAgICAgIHRoaXMubHlzZVN1cGVyYnVnKGJ1ZywgJ2FudGliaW90aWMnKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgaWYgKHN3LnJhZGl1cyA+PSBzdy5tYXhSYWRpdXMpIHtcbiAgICAgICAgdGhpcy5zaG9ja3dhdmVzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgYnVyc3QgcGFydGljbGVzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMucGFydGljbGVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBwdCA9IHRoaXMucGFydGljbGVzW2ldO1xuICAgICAgcHQubGlmZSArPSBkdDtcbiAgICAgIHB0LnggKz0gcHQudnggKiBkdDtcbiAgICAgIHB0LnkgKz0gcHQudnkgKiBkdDtcbiAgICAgIHB0LnZ4ICo9IDAuOTY7XG4gICAgICBwdC52eSAqPSAwLjk2O1xuICAgICAgcHQucm90ICs9IHB0LnZyb3QgKiBkdDtcbiAgICAgIHB0LmFscGhhID0gTWF0aC5tYXgoMCwgMSAtIHB0LmxpZmUgLyBwdC5tYXhMaWZlKTtcbiAgICAgIGlmIChwdC5saWZlID49IHB0Lm1heExpZmUpIHtcbiAgICAgICAgdGhpcy5wYXJ0aWNsZXMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIEdhbWVwbGF5IHRpbWVyICYgcGFzc2l2ZSBhbnRpYmlvdGljIHRyaWNrbGUgKHByZXZlbnRzIHNvZnRsb2NrIGlmIGFsbCByZW1haW5pbmcgYnVncyBldm9sdmVkKVxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICB0aGlzLmZsb3JhVGltZSA9IE1hdGgubWF4KDAsIHRoaXMuZmxvcmFUaW1lIC0gZHQpO1xuXG4gICAgICAvLyBHZW50bGUgcGFzc2l2ZSBhbnRpYmlvdGljIGNoYXJnZSB0cmlja2xlLCBib29zdGVkIHdoZW4gdnVsbmVyYWJsZSBidWdzIGV4aXN0XG4gICAgICBjb25zdCBoYXNWdWxuZXJhYmxlID0gdGhpcy5zdXBlcmJ1Z3Muc29tZSgoYikgPT4gYi5hbGl2ZSAmJiBiLmV2b2x2ZWQpO1xuICAgICAgY29uc3QgdHJpY2tsZVJhdGUgPSBoYXNWdWxuZXJhYmxlID8gMTQgOiAzLjU7XG4gICAgICBpZiAodGhpcy5hbnRpYmlvdGljQ2hhcmdlIDwgMTAwKSB7XG4gICAgICAgIHRoaXMuYW50aWJpb3RpY0NoYXJnZSA9IE1hdGgubWluKDEwMCwgdGhpcy5hbnRpYmlvdGljQ2hhcmdlICsgdHJpY2tsZVJhdGUgKiBkdCk7XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLmZsb3JhVGltZSA8PSAxMCAmJiB0aGlzLmZsb3JhVGltZSA+IDApIHtcbiAgICAgICAgdGhpcy53YXJuaW5nVGltZXIgLT0gZHQ7XG4gICAgICAgIGlmICh0aGlzLndhcm5pbmdUaW1lciA8PSAwKSB7XG4gICAgICAgICAgdGhpcy53YXJuaW5nVGltZXIgPSAxLjA7XG4gICAgICAgICAgZ2FtZUF1ZGlvLnBsYXkoJ3dhcm5pbmcnLCB7IHZvbHVtZTogMC40IH0pO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLmZsb3JhVGltZSA8PSAwKSB7XG4gICAgICAgIHRoaXMudHJpZ2dlckdhbWVPdmVyKCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjb25zdCBhbGl2ZUNvdW50ID0gdGhpcy5zdXBlcmJ1Z3MuZmlsdGVyKChiKSA9PiBiLmFsaXZlKS5sZW5ndGg7XG4gICAgICAgIGlmIChhbGl2ZUNvdW50ID09PSAwKSB7XG4gICAgICAgICAgdGhpcy50cmlnZ2VyUm91bmRDbGVhcigpO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIHRoaXMuaHVkU3luY1RpbWVyICs9IGR0O1xuICAgICAgaWYgKHRoaXMuaHVkU3luY1RpbWVyID49IDAuMDgpIHtcbiAgICAgICAgdGhpcy5odWRTeW5jVGltZXIgPSAwO1xuICAgICAgICB0aGlzLmVtaXRIdWQoKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVBoYWdlSGl0QnVnKHA6IEFjdGl2ZVBoYWdlLCBidWc6IEFjdGl2ZVN1cGVyYnVnKTogdm9pZCB7XG4gICAgLy8gQWxyZWFkeSBpbmZlY3RlZCBvciBldm9sdmVkIChwaGFnZS1yZXNpc3RhbnQpXG4gICAgaWYgKGJ1Zy5ldm9sdmVkKSB7XG4gICAgICAvLyBCb3VuY2Ugb2ZmIGV2b2x2ZWQgYnVnIGFuZCByZW1pbmQgcGxheWVyIHRvIHVzZSBBbnRpYmlvdGljIFB1bHNlXG4gICAgICB0aGlzLmRlZmxlY3RQaGFnZU9mZkJ1ZyhwLCBidWcpO1xuICAgICAgZ2FtZUF1ZGlvLnBsYXkoJ2JvdW5jZScsIHsgdm9sdW1lOiAwLjU1LCByYXRlOiAwLjg1IH0pO1xuICAgICAgdGhpcy5zcGF3bkZsb2F0aW5nVGV4dChidWcueCwgYnVnLnkgLSAzNiwgJ1JFU0lTVEFOVCEgVVNFIFx1MjZBMSBQVUxTRScsICcjZmZkNDY2JywgMTMpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICghYnVnLmluZmVjdGVkICYmIHAucmVjZXB0b3IgPT09IGJ1Zy5yZWNlcHRvcikge1xuICAgICAgLy8gTUFUQ0ghIERvY2sgdGFpbCBmaWJlcnMgYW5kIGluaXRpYXRlIEROQSBpbmplY3Rpb25cbiAgICAgIGJ1Zy5pbmZlY3RlZCA9IHRydWU7XG4gICAgICBwLnN0YXRlID0gJ2RvY2tpbmcnO1xuICAgICAgcC5kb2NrVGFyZ2V0ID0gYnVnO1xuICAgICAgcC5kb2NrVGltZXIgPSAwO1xuICAgICAgY29uc3QgYW5nbGUgPSBNYXRoLmF0YW4yKHAueSAtIGJ1Zy55LCBwLnggLSBidWcueCk7XG4gICAgICBjb25zdCBkb2NrRGlzdCA9IGJ1Zy5yYWRpdXMgKyAxNDtcbiAgICAgIHAuZG9ja09mZnNldFggPSBNYXRoLmNvcyhhbmdsZSkgKiBkb2NrRGlzdDtcbiAgICAgIHAuZG9ja09mZnNldFkgPSBNYXRoLnNpbihhbmdsZSkgKiBkb2NrRGlzdDtcbiAgICAgIHAuZG9ja0FuZ2xlID0gYW5nbGUgLSBNYXRoLlBJICogMC41O1xuICAgICAgcC52eCA9IDA7XG4gICAgICBwLnZ5ID0gMDtcblxuICAgICAgYnVnLmZsYXNoVGltZXIgPSAwLjE0O1xuICAgICAgYnVnLnNwcml0ZS5zZXRUaW50KDB4ZDhiNGZlKS5zZXRUaW50TW9kZShQaGFzZXIuVGludE1vZGVzLkZJTEwpO1xuXG4gICAgICBnYW1lQXVkaW8ucGxheSgnbG9jaycsIHsgdm9sdW1lOiAwLjcyIH0pO1xuICAgICAgZ2FtZUF1ZGlvLnBsYXkoJ2luamVjdCcsIHsgdm9sdW1lOiAwLjY1IH0pO1xuICAgICAgdGhpcy5zcGF3bkZsb2F0aW5nVGV4dChidWcueCwgYnVnLnkgLSAzOCwgJ0ROQSBJTkpFQ1RJTkcuLi4nLCAnI2Q4YjRmZScsIDEzKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBNSVNNQVRDSCEgQm91bmNlIG9mZiBhbmQgcG9zc2libHkgdHJpZ2dlciBFdm9sdXRpb25hcnkgVHJhZGUtT2ZmXG4gICAgdGhpcy5kZWZsZWN0UGhhZ2VPZmZCdWcocCwgYnVnKTtcbiAgICBidWcubWlzbWF0Y2hIaXRzICs9IDE7XG4gICAgYnVnLmZsYXNoVGltZXIgPSAwLjEyO1xuICAgIGJ1Zy5zcHJpdGUuc2V0VGludCgweGZmNmI4MSkuc2V0VGludE1vZGUoUGhhc2VyLlRpbnRNb2Rlcy5GSUxMKTtcblxuICAgIGNvbnN0IHNob3VsZEV2b2x2ZSA9IGJ1Zy5hZGFwdGl2ZSB8fCBidWcubWlzbWF0Y2hIaXRzID49IDI7XG4gICAgaWYgKHNob3VsZEV2b2x2ZSAmJiAhYnVnLmV2b2x2ZWQgJiYgIWJ1Zy5pbmZlY3RlZCkge1xuICAgICAgYnVnLmV2b2x2ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5yZWRyYXdCdWdCYWRnZShidWcpO1xuICAgICAgYnVnLnNwcml0ZS5zZXRUaW50KDB4ZmZjOTRkKS5zZXRUaW50TW9kZShQaGFzZXIuVGludE1vZGVzLk1VTFRJUExZKTtcbiAgICAgIGdhbWVBdWRpby5wbGF5KCdldm9sdmUnLCB7IHZvbHVtZTogMC43OCB9KTtcbiAgICAgIHRoaXMuc2hvY2t3YXZlcy5wdXNoKHtcbiAgICAgICAgeDogYnVnLngsXG4gICAgICAgIHk6IGJ1Zy55LFxuICAgICAgICByYWRpdXM6IDE2LFxuICAgICAgICBtYXhSYWRpdXM6IDk1LFxuICAgICAgICBjb2xvcjogMHhmZmI4MmUsXG4gICAgICAgIGFscGhhOiAwLjksXG4gICAgICAgIGxpbmVXaWR0aDogNCxcbiAgICAgIH0pO1xuICAgICAgdGhpcy5zcGF3bkZsb2F0aW5nVGV4dChidWcueCwgYnVnLnkgLSA0NCwgJ0VWT0xWRUQhIFx1MjZBMSBWVUxORVJBQkxFJywgJyNmZmQ0NjYnLCAxNCk7XG4gICAgICAvLyBHcmFudCBhIGJ1cnN0IG9mIGFudGliaW90aWMgY2hhcmdlIHNvIHBsYXllcnMgY2FuIGNhcGl0YWxpemUgb24gdGhlIHRyYWRlLW9mZlxuICAgICAgdGhpcy5hbnRpYmlvdGljQ2hhcmdlID0gTWF0aC5taW4oMTAwLCB0aGlzLmFudGliaW90aWNDaGFyZ2UgKyAzMCk7XG4gICAgICB0aGlzLmVtaXRIdWQoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgZ2FtZUF1ZGlvLnBsYXkoJ2JvdW5jZScsIHsgdm9sdW1lOiAwLjUyLCByYXRlOiAwLjk1IH0pO1xuICAgICAgY29uc3QgbmVlZFN5bSA9IFJFQ0VQVE9SU1tidWcucmVjZXB0b3JdLnN5bWJvbDtcbiAgICAgIHRoaXMuc3Bhd25GbG9hdGluZ1RleHQoYnVnLngsIGJ1Zy55IC0gMzYsIGBNSVNNQVRDSCBcdTAwQjcgTkVFRCAke25lZWRTeW19YCwgJyNmZjhkYTEnLCAxMyk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkZWZsZWN0UGhhZ2VPZmZCdWcocDogQWN0aXZlUGhhZ2UsIGJ1ZzogQWN0aXZlU3VwZXJidWcpOiB2b2lkIHtcbiAgICBjb25zdCBkeCA9IHAueCAtIGJ1Zy54O1xuICAgIGNvbnN0IGR5ID0gcC55IC0gYnVnLnk7XG4gICAgY29uc3QgZGlzdCA9IE1hdGgubWF4KDEsIE1hdGguaHlwb3QoZHgsIGR5KSk7XG4gICAgY29uc3QgbnggPSBkeCAvIGRpc3Q7XG4gICAgY29uc3QgbnkgPSBkeSAvIGRpc3Q7XG4gICAgcC54ID0gYnVnLnggKyBueCAqIChidWcucmFkaXVzICsgMjQpO1xuICAgIHAueSA9IGJ1Zy55ICsgbnkgKiAoYnVnLnJhZGl1cyArIDI0KTtcbiAgICBjb25zdCBkb3QgPSBwLnZ4ICogbnggKyBwLnZ5ICogbnk7XG4gICAgaWYgKGRvdCA8IDApIHtcbiAgICAgIHAudnggPSAocC52eCAtIDIgKiBkb3QgKiBueCkgKiAwLjg0O1xuICAgICAgcC52eSA9IChwLnZ5IC0gMiAqIGRvdCAqIG55KSAqIDAuODQ7XG4gICAgfVxuICAgIHAuYm91bmNlcyArPSAxO1xuICAgIHRoaXMuc3Bhd25CdXJzdChwLngsIHAueSwgMHhmZjZiODEsIDYsIDEzMCk7XG4gIH1cblxuICBwcml2YXRlIGx5c2VTdXBlcmJ1ZyhidWc6IEFjdGl2ZVN1cGVyYnVnLCBzb3VyY2U6ICdwaGFnZScgfCAnYW50aWJpb3RpYycpOiB2b2lkIHtcbiAgICBpZiAoIWJ1Zy5hbGl2ZSkgcmV0dXJuO1xuICAgIGJ1Zy5hbGl2ZSA9IGZhbHNlO1xuICAgIGJ1Zy5zcHJpdGUuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgYnVnLmJhZGdlQ29udGFpbmVyLnNldFZpc2libGUoZmFsc2UpO1xuXG4gICAgY29uc3QgcHRzID0gc291cmNlID09PSAnYW50aWJpb3RpYycgPyAyNTAgOiAxNTA7XG4gICAgdGhpcy5zY29yZSArPSBwdHM7XG4gICAgaWYgKHRoaXMuc2NvcmUgPiB0aGlzLmhpZ2hTY29yZSkge1xuICAgICAgdGhpcy5oaWdoU2NvcmUgPSB0aGlzLnNjb3JlO1xuICAgICAgdm9pZCBzYXZlU3RhdGUoJ25lb25fcGhhZ2VfaGlnaF9zY29yZScsIHRoaXMuaGlnaFNjb3JlKTtcbiAgICB9XG5cbiAgICBpZiAoc291cmNlID09PSAncGhhZ2UnKSB7XG4gICAgICB0aGlzLmFudGliaW90aWNDaGFyZ2UgPSBNYXRoLm1pbigxMDAsIHRoaXMuYW50aWJpb3RpY0NoYXJnZSArIDM1KTtcbiAgICB9XG5cbiAgICBjb25zdCBidXJzdENvbG9yID0gc291cmNlID09PSAnYW50aWJpb3RpYycgPyAweGZmYzgzZCA6IFJFQ0VQVE9SU1tidWcucmVjZXB0b3JdLmNvbG9yTnVtO1xuICAgIHRoaXMuc3Bhd25CdXJzdChidWcueCwgYnVnLnksIGJ1cnN0Q29sb3IsIDIwLCAyNjApO1xuICAgIHRoaXMuc3Bhd25CdXJzdChidWcueCwgYnVnLnksIDB4ZDhiNGZlLCAxMCwgMTgwKTtcbiAgICB0aGlzLnNob2Nrd2F2ZXMucHVzaCh7XG4gICAgICB4OiBidWcueCxcbiAgICAgIHk6IGJ1Zy55LFxuICAgICAgcmFkaXVzOiAxNCxcbiAgICAgIG1heFJhZGl1czogMTIwLFxuICAgICAgY29sb3I6IGJ1cnN0Q29sb3IsXG4gICAgICBhbHBoYTogMC45NSxcbiAgICAgIGxpbmVXaWR0aDogNSxcbiAgICB9KTtcblxuICAgIGdhbWVBdWRpby5wbGF5KCdidXJzdCcsIHsgdm9sdW1lOiAwLjc4IH0pO1xuICAgIHRoaXMuY2FtZXJhcy5tYWluLnNoYWtlKDEyMCwgMC4wMDQ1KTtcblxuICAgIGNvbnN0IGxhYmVsID0gc291cmNlID09PSAnYW50aWJpb3RpYycgPyBgVFJBREUtT0ZGICske3B0c31gIDogYExZU0lTICske3B0c31gO1xuICAgIHRoaXMuc3Bhd25GbG9hdGluZ1RleHQoYnVnLngsIGJ1Zy55IC0gMTIsIGxhYmVsLCBzb3VyY2UgPT09ICdhbnRpYmlvdGljJyA/ICcjZmZkNDY2JyA6ICcjMjJmMmZmJywgMTcpO1xuXG4gICAgdGhpcy5lbWl0SHVkKCk7XG4gIH1cblxuICBwcml2YXRlIHNwYXduQnVyc3QoeDogbnVtYmVyLCB5OiBudW1iZXIsIGNvbG9yOiBudW1iZXIsIGNvdW50OiBudW1iZXIsIG1heFNwZWVkOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBzaGFwZXM6IEJ1cnN0UGFydGljbGVbJ3NoYXBlJ11bXSA9IFsndHJpJywgJ3NxJywgJ2hleCcsICdkb3QnXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IGEgPSBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDI7XG4gICAgICBjb25zdCBzcGQgPSA0NSArIE1hdGgucmFuZG9tKCkgKiBtYXhTcGVlZDtcbiAgICAgIHRoaXMucGFydGljbGVzLnB1c2goe1xuICAgICAgICB4LFxuICAgICAgICB5LFxuICAgICAgICB2eDogTWF0aC5jb3MoYSkgKiBzcGQsXG4gICAgICAgIHZ5OiBNYXRoLnNpbihhKSAqIHNwZCxcbiAgICAgICAgc2l6ZTogMy41ICsgTWF0aC5yYW5kb20oKSAqIDYsXG4gICAgICAgIGNvbG9yLFxuICAgICAgICBhbHBoYTogMSxcbiAgICAgICAgbGlmZTogMCxcbiAgICAgICAgbWF4TGlmZTogMC4zNiArIE1hdGgucmFuZG9tKCkgKiAwLjM0LFxuICAgICAgICByb3Q6IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMixcbiAgICAgICAgdnJvdDogKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMTAsXG4gICAgICAgIHNoYXBlOiBzaGFwZXNbaSAlIHNoYXBlcy5sZW5ndGhdLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bkZsb2F0aW5nVGV4dCh4OiBudW1iZXIsIHk6IG51bWJlciwgdGV4dDogc3RyaW5nLCBjb2xvcjogc3RyaW5nLCBzaXplID0gMTUpOiB2b2lkIHtcbiAgICBjb25zdCB0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KHgsIHksIHRleHQsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYSBQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiBgJHtzaXplfXB4YCxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yLFxuICAgICAgICBzdHJva2U6ICcjMDYwOTFhJyxcbiAgICAgICAgc3Ryb2tlVGhpY2tuZXNzOiA0LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgLnNldERlcHRoKDM0KTtcblxuICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICB0YXJnZXRzOiB0LFxuICAgICAgeTogeSAtIDQyLFxuICAgICAgYWxwaGE6IDAsXG4gICAgICBkdXJhdGlvbjogOTAwLFxuICAgICAgZWFzZTogJ0N1YmljLmVhc2VPdXQnLFxuICAgICAgb25Db21wbGV0ZTogKCkgPT4gdC5kZXN0cm95KCksXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHRyaWdnZXJSb3VuZENsZWFyKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgdGhpcy5zY3JlZW4gPSAncm91bmRjbGVhcic7XG4gICAgdGhpcy5pc0RyYWdnaW5nID0gZmFsc2U7XG4gICAgdGhpcy5sYXN0U3BlZWRCb251cyA9IE1hdGgucm91bmQodGhpcy5mbG9yYVRpbWUgKiAxNSk7XG4gICAgdGhpcy5zY29yZSArPSB0aGlzLmxhc3RTcGVlZEJvbnVzO1xuICAgIGlmICh0aGlzLnNjb3JlID4gdGhpcy5oaWdoU2NvcmUpIHtcbiAgICAgIHRoaXMuaGlnaFNjb3JlID0gdGhpcy5zY29yZTtcbiAgICAgIHZvaWQgc2F2ZVN0YXRlKCduZW9uX3BoYWdlX2hpZ2hfc2NvcmUnLCB0aGlzLmhpZ2hTY29yZSk7XG4gICAgfVxuICAgIHRoaXMuaXNWaWN0b3J5ID0gdGhpcy5jdXJyZW50Um91bmRJbmRleCA+PSBMRVZFTFMubGVuZ3RoIC0gMTtcbiAgICBnYW1lQXVkaW8ucGxheSgncm91bmRfY2xlYXInLCB7IHZvbHVtZTogMC44NSB9KTtcbiAgICB0aGlzLmVtaXRIdWQoKTtcbiAgfVxuXG4gIHByaXZhdGUgdHJpZ2dlckdhbWVPdmVyKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgIHRoaXMuaXNEcmFnZ2luZyA9IGZhbHNlO1xuICAgIGlmICh0aGlzLnNjb3JlID4gdGhpcy5oaWdoU2NvcmUpIHtcbiAgICAgIHRoaXMuaGlnaFNjb3JlID0gdGhpcy5zY29yZTtcbiAgICAgIHZvaWQgc2F2ZVN0YXRlKCduZW9uX3BoYWdlX2hpZ2hfc2NvcmUnLCB0aGlzLmhpZ2hTY29yZSk7XG4gICAgfVxuICAgIGdhbWVBdWRpby5wbGF5KCdnYW1lb3ZlcicsIHsgdm9sdW1lOiAwLjggfSk7XG4gICAgdGhpcy5lbWl0SHVkKCk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckR5bmFtaWNMYXllcnMoKTogdm9pZCB7XG4gICAgLy8gMS4gRGVwdGggcGFydGljbGVzXG4gICAgdGhpcy5kZXB0aEdmeC5jbGVhcigpO1xuICAgIGZvciAoY29uc3QgZHAgb2YgdGhpcy5kZXB0aFBhcnRpY2xlcykge1xuICAgICAgdGhpcy5kZXB0aEdmeC5maWxsU3R5bGUoZHAuY29sb3IsIGRwLmFscGhhKTtcbiAgICAgIHRoaXMuZGVwdGhHZnguZmlsbENpcmNsZShkcC54LCBkcC55LCBkcC5yKTtcbiAgICB9XG5cbiAgICAvLyAyLiBCbG9vZHN0cmVhbSBGbG93IEN1cnJlbnRzXG4gICAgdGhpcy5jdXJyZW50R2Z4LmNsZWFyKCk7XG4gICAgZm9yIChjb25zdCBjIG9mIHRoaXMubGV2ZWwuY3VycmVudHMpIHtcbiAgICAgIHRoaXMuZHJhd0N1cnJlbnRab25lKHRoaXMuY3VycmVudEdmeCwgYyk7XG4gICAgfVxuXG4gICAgLy8gMy4gTGF1bmNoZXIgbW91bnQgJiBwb3dlciByaW5nXG4gICAgdGhpcy5sYXVuY2hlckJhc2UuY2xlYXIoKTtcbiAgICBjb25zdCBseCA9IHRoaXMubGV2ZWwubGF1bmNoZXJYO1xuICAgIGNvbnN0IGx5ID0gdGhpcy5sZXZlbC5sYXVuY2hlclk7XG4gICAgY29uc3QgcmVjQ29sb3IgPSBSRUNFUFRPUlNbdGhpcy5zZWxlY3RlZFJlY2VwdG9yXS5jb2xvck51bTtcbiAgICB0aGlzLmxhdW5jaGVyQmFzZS5maWxsU3R5bGUoMHgwYjEyMzAsIDAuODIpO1xuICAgIHRoaXMubGF1bmNoZXJCYXNlLmxpbmVTdHlsZSgyLCByZWNDb2xvciwgMC43NSk7XG4gICAgdGhpcy5sYXVuY2hlckJhc2UuZmlsbENpcmNsZShseCwgbHksIDQyKTtcbiAgICB0aGlzLmxhdW5jaGVyQmFzZS5zdHJva2VDaXJjbGUobHgsIGx5LCA0Mik7XG5cbiAgICAvLyBQb3dlciBhcmMgYXJvdW5kIGxhdW5jaGVyXG4gICAgdGhpcy5sYXVuY2hlckJhc2UubGluZVN0eWxlKDQsIHJlY0NvbG9yLCAwLjkpO1xuICAgIHRoaXMubGF1bmNoZXJCYXNlLmJlZ2luUGF0aCgpO1xuICAgIHRoaXMubGF1bmNoZXJCYXNlLmFyYyhseCwgbHksIDUwLCAtTWF0aC5QSSAqIDAuNSwgLU1hdGguUEkgKiAwLjUgKyBNYXRoLlBJICogMiAqIHRoaXMuYWltUG93ZXIpO1xuICAgIHRoaXMubGF1bmNoZXJCYXNlLnN0cm9rZVBhdGgoKTtcblxuICAgIC8vIDQuIFRyYWplY3RvcnkgcHJldmlldyBhcmMgKHZpc2libGUgZHVyaW5nIHBsYXlpbmcpXG4gICAgdGhpcy5haW1HZnguY2xlYXIoKTtcbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgY29uc3Qgc3BlZWQgPSBQaGFzZXIuTWF0aC5MaW5lYXIoTUlOX0xBVU5DSF9TUEVFRCwgTUFYX0xBVU5DSF9TUEVFRCwgdGhpcy5haW1Qb3dlcik7XG4gICAgICBjb25zdCBzdGFydFggPSBseCArIE1hdGguY29zKHRoaXMuYWltQW5nbGUpICogNDg7XG4gICAgICBjb25zdCBzdGFydFkgPSBseSArIE1hdGguc2luKHRoaXMuYWltQW5nbGUpICogNDg7XG4gICAgICBjb25zdCBwdHMgPSBzaW11bGF0ZVRyYWplY3RvcnkoXG4gICAgICAgIHN0YXJ0WCxcbiAgICAgICAgc3RhcnRZLFxuICAgICAgICBNYXRoLmNvcyh0aGlzLmFpbUFuZ2xlKSAqIHNwZWVkLFxuICAgICAgICBNYXRoLnNpbih0aGlzLmFpbUFuZ2xlKSAqIHNwZWVkLFxuICAgICAgICB0aGlzLmxldmVsLmN1cnJlbnRzLFxuICAgICAgICB0aGlzLmhlYWx0aHlDZWxscyxcbiAgICAgICAgMzYsXG4gICAgICAgIDAuMDM1LFxuICAgICAgKTtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgcHRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIGNvbnN0IGZyYWMgPSAxIC0gaSAvIHB0cy5sZW5ndGg7XG4gICAgICAgIGNvbnN0IHIgPSAyLjQgKyBmcmFjICogMy4yO1xuICAgICAgICBjb25zdCBhbHBoYSA9ICh0aGlzLmlzRHJhZ2dpbmcgPyAwLjkyIDogMC41MikgKiBmcmFjO1xuICAgICAgICB0aGlzLmFpbUdmeC5maWxsU3R5bGUocmVjQ29sb3IsIGFscGhhKTtcbiAgICAgICAgdGhpcy5haW1HZnguZmlsbENpcmNsZShwdHNbaV0ueCwgcHRzW2ldLnksIHIpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDUuIFBoYWdlIHRyYWlscywgcmVjZXB0b3IgcmluZ3MgJiBETkEgaW5qZWN0aW9uIGJlYW1zXG4gICAgdGhpcy50cmFpbEdmeC5jbGVhcigpO1xuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLnBoYWdlcykge1xuICAgICAgY29uc3QgY29sID0gUkVDRVBUT1JTW3AucmVjZXB0b3JdLmNvbG9yTnVtO1xuICAgICAgLy8gVHJhaWxcbiAgICAgIGlmIChwLnRyYWlsLmxlbmd0aCA+IDEpIHtcbiAgICAgICAgZm9yIChsZXQgaSA9IDE7IGkgPCBwLnRyYWlsLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgY29uc3QgZnJhYyA9IGkgLyBwLnRyYWlsLmxlbmd0aDtcbiAgICAgICAgICB0aGlzLnRyYWlsR2Z4LmxpbmVTdHlsZSgxLjUgKyBmcmFjICogMy41LCBjb2wsIGZyYWMgKiAwLjU1KTtcbiAgICAgICAgICB0aGlzLnRyYWlsR2Z4LmxpbmVCZXR3ZWVuKHAudHJhaWxbaSAtIDFdLngsIHAudHJhaWxbaSAtIDFdLnksIHAudHJhaWxbaV0ueCwgcC50cmFpbFtpXS55KTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICAvLyBQaGFnZSByZWNlcHRvciBoYWxvXG4gICAgICBwLnJpbmcuY2xlYXIoKTtcbiAgICAgIHAucmluZy5saW5lU3R5bGUoMi41LCBjb2wsIDAuOSk7XG4gICAgICBwLnJpbmcuc3Ryb2tlQ2lyY2xlKHAueCwgcC55LCAyNCk7XG5cbiAgICAgIC8vIEROQSBpbmplY3Rpb24gaGVsaXggYmVhbSB3aGlsZSBkb2NraW5nXG4gICAgICBpZiAocC5zdGF0ZSA9PT0gJ2RvY2tpbmcnICYmIHAuZG9ja1RhcmdldCAmJiBwLmRvY2tUYXJnZXQuYWxpdmUpIHtcbiAgICAgICAgY29uc3QgYnggPSBwLmRvY2tUYXJnZXQueDtcbiAgICAgICAgY29uc3QgYnkgPSBwLmRvY2tUYXJnZXQueTtcbiAgICAgICAgdGhpcy50cmFpbEdmeC5saW5lU3R5bGUoNCwgMHhkOGI0ZmUsIDAuOTUpO1xuICAgICAgICB0aGlzLnRyYWlsR2Z4LmxpbmVCZXR3ZWVuKHAueCwgcC55LCBieCwgYnkpO1xuICAgICAgICB0aGlzLnRyYWlsR2Z4LmxpbmVTdHlsZSgyLCAweDIyZjJmZiwgMC45KTtcbiAgICAgICAgY29uc3Qgc2VncyA9IDc7XG4gICAgICAgIGZvciAobGV0IHMgPSAwOyBzIDwgc2VnczsgcysrKSB7XG4gICAgICAgICAgY29uc3QgdDAgPSBzIC8gc2VncztcbiAgICAgICAgICBjb25zdCB0MSA9IChzICsgMSkgLyBzZWdzO1xuICAgICAgICAgIGNvbnN0IG14ID0gUGhhc2VyLk1hdGguTGluZWFyKHAueCwgYngsIHQwKTtcbiAgICAgICAgICBjb25zdCBteSA9IFBoYXNlci5NYXRoLkxpbmVhcihwLnksIGJ5LCB0MCk7XG4gICAgICAgICAgY29uc3QgbnggPSBQaGFzZXIuTWF0aC5MaW5lYXIocC54LCBieCwgdDEpO1xuICAgICAgICAgIGNvbnN0IG55ID0gUGhhc2VyLk1hdGguTGluZWFyKHAueSwgYnksIHQxKTtcbiAgICAgICAgICBjb25zdCB3YXZlID0gTWF0aC5zaW4odGhpcy5zaW1UaW1lICogMzUgKyBzICogMS42KSAqIDc7XG4gICAgICAgICAgdGhpcy50cmFpbEdmeC5saW5lQmV0d2VlbihteCwgbXkgKyB3YXZlLCBueCwgbnkgLSB3YXZlKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDYuIFN1cGVyYnVnIHNwZWNpYWwgcmluZ3MgKGFkYXB0aXZlIC8gZXZvbHZlZCkgKyBzaG9ja3dhdmVzICsgYnVyc3QgcGFydGljbGVzXG4gICAgdGhpcy5meEdmeC5jbGVhcigpO1xuICAgIGZvciAoY29uc3QgYnVnIG9mIHRoaXMuc3VwZXJidWdzKSB7XG4gICAgICBpZiAoIWJ1Zy5hbGl2ZSkgY29udGludWU7XG4gICAgICBpZiAoYnVnLmV2b2x2ZWQpIHtcbiAgICAgICAgY29uc3QgcHVsc2UgPSAwLjY1ICsgMC4zNSAqIE1hdGguc2luKHRoaXMuc2ltVGltZSAqIDgpO1xuICAgICAgICB0aGlzLmZ4R2Z4LmxpbmVTdHlsZSgzLCAweGZmYzgzZCwgcHVsc2UpO1xuICAgICAgICB0aGlzLmZ4R2Z4LnN0cm9rZUNpcmNsZShidWcueCwgYnVnLnksIGJ1Zy5yYWRpdXMgKyA5KTtcbiAgICAgICAgLy8gQ3Jvc3NoYWlyIHRpY2tzXG4gICAgICAgIGNvbnN0IHIxID0gYnVnLnJhZGl1cyArIDQ7XG4gICAgICAgIGNvbnN0IHIyID0gYnVnLnJhZGl1cyArIDE2O1xuICAgICAgICBmb3IgKGxldCBrID0gMDsgayA8IDQ7IGsrKykge1xuICAgICAgICAgIGNvbnN0IGEgPSAoayAqIE1hdGguUEkpIC8gMiArIHRoaXMuc2ltVGltZSAqIDEuNDtcbiAgICAgICAgICB0aGlzLmZ4R2Z4LmxpbmVCZXR3ZWVuKFxuICAgICAgICAgICAgYnVnLnggKyBNYXRoLmNvcyhhKSAqIHIxLFxuICAgICAgICAgICAgYnVnLnkgKyBNYXRoLnNpbihhKSAqIHIxLFxuICAgICAgICAgICAgYnVnLnggKyBNYXRoLmNvcyhhKSAqIHIyLFxuICAgICAgICAgICAgYnVnLnkgKyBNYXRoLnNpbihhKSAqIHIyLFxuICAgICAgICAgICk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAoYnVnLmFkYXB0aXZlKSB7XG4gICAgICAgIHRoaXMuZnhHZngubGluZVN0eWxlKDIsIDB4ZmZiODJlLCAwLjQ1KTtcbiAgICAgICAgdGhpcy5meEdmeC5zdHJva2VDaXJjbGUoYnVnLngsIGJ1Zy55LCBidWcucmFkaXVzICsgNyk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgZm9yIChjb25zdCBzdyBvZiB0aGlzLnNob2Nrd2F2ZXMpIHtcbiAgICAgIHRoaXMuZnhHZngubGluZVN0eWxlKHN3LmxpbmVXaWR0aCwgc3cuY29sb3IsIHN3LmFscGhhKTtcbiAgICAgIHRoaXMuZnhHZnguc3Ryb2tlQ2lyY2xlKHN3LngsIHN3LnksIHN3LnJhZGl1cyk7XG4gICAgICBpZiAoc3cuaXNBbnRpYmlvdGljKSB7XG4gICAgICAgIHRoaXMuZnhHZngubGluZVN0eWxlKDMsIDB4MjJmMmZmLCBzdy5hbHBoYSAqIDAuNzUpO1xuICAgICAgICB0aGlzLmZ4R2Z4LnN0cm9rZUNpcmNsZShzdy54LCBzdy55LCBNYXRoLm1heCg0LCBzdy5yYWRpdXMgLSAxOCkpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGZvciAoY29uc3QgcHQgb2YgdGhpcy5wYXJ0aWNsZXMpIHtcbiAgICAgIHRoaXMuZnhHZnguZmlsbFN0eWxlKHB0LmNvbG9yLCBwdC5hbHBoYSk7XG4gICAgICBpZiAocHQuc2hhcGUgPT09ICdkb3QnKSB7XG4gICAgICAgIHRoaXMuZnhHZnguZmlsbENpcmNsZShwdC54LCBwdC55LCBwdC5zaXplICogMC43KTtcbiAgICAgIH0gZWxzZSBpZiAocHQuc2hhcGUgPT09ICdzcScpIHtcbiAgICAgICAgdGhpcy5meEdmeC5maWxsUmVjdChwdC54IC0gcHQuc2l6ZSAqIDAuNSwgcHQueSAtIHB0LnNpemUgKiAwLjUsIHB0LnNpemUsIHB0LnNpemUpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY29uc3Qgc2lkZXMgPSBwdC5zaGFwZSA9PT0gJ3RyaScgPyAzIDogNjtcbiAgICAgICAgdGhpcy5meEdmeC5iZWdpblBhdGgoKTtcbiAgICAgICAgZm9yIChsZXQgcyA9IDA7IHMgPCBzaWRlczsgcysrKSB7XG4gICAgICAgICAgY29uc3QgYSA9IHB0LnJvdCArIChzICogTWF0aC5QSSAqIDIpIC8gc2lkZXM7XG4gICAgICAgICAgY29uc3QgcHggPSBwdC54ICsgTWF0aC5jb3MoYSkgKiBwdC5zaXplO1xuICAgICAgICAgIGNvbnN0IHB5ID0gcHQueSArIE1hdGguc2luKGEpICogcHQuc2l6ZTtcbiAgICAgICAgICBpZiAocyA9PT0gMCkgdGhpcy5meEdmeC5tb3ZlVG8ocHgsIHB5KTtcbiAgICAgICAgICBlbHNlIHRoaXMuZnhHZngubGluZVRvKHB4LCBweSk7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5meEdmeC5jbG9zZVBhdGgoKTtcbiAgICAgICAgdGhpcy5meEdmeC5maWxsUGF0aCgpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd0N1cnJlbnRab25lKGc6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcywgYzogQ3VycmVudFpvbmUpOiB2b2lkIHtcbiAgICBpZiAoYy5raW5kID09PSAnc3RyZWFtJykge1xuICAgICAgY29uc3QgbGVmdCA9IGMueCAtIGMud2lkdGggKiAwLjU7XG4gICAgICBjb25zdCB0b3AgPSBjLnkgLSBjLmhlaWdodCAqIDAuNTtcbiAgICAgIGcuZmlsbFN0eWxlKDB4MTY0ZTdhLCAwLjIyKTtcbiAgICAgIGcubGluZVN0eWxlKDEuNSwgMHgyMmYyZmYsIDAuMzIpO1xuICAgICAgZy5maWxsUm91bmRlZFJlY3QobGVmdCwgdG9wLCBjLndpZHRoLCBjLmhlaWdodCwgMjApO1xuICAgICAgZy5zdHJva2VSb3VuZGVkUmVjdChsZWZ0LCB0b3AsIGMud2lkdGgsIGMuaGVpZ2h0LCAyMCk7XG5cbiAgICAgIC8vIEFuaW1hdGVkIGRpcmVjdGlvbmFsIGNoZXZyb25zIGFsb25nIGZsb3cgdmVjdG9yXG4gICAgICBjb25zdCBtYWcgPSBNYXRoLm1heCgxLCBNYXRoLmh5cG90KGMuYXgsIGMuYXkpKTtcbiAgICAgIGNvbnN0IHV4ID0gYy5heCAvIG1hZztcbiAgICAgIGNvbnN0IHV5ID0gYy5heSAvIG1hZztcbiAgICAgIGNvbnN0IHB4ID0gLXV5O1xuICAgICAgY29uc3QgcHkgPSB1eDtcblxuICAgICAgY29uc3QgY29scyA9IE1hdGgubWF4KDIsIE1hdGguZmxvb3IoYy53aWR0aCAvIDc1KSk7XG4gICAgICBjb25zdCByb3dzID0gTWF0aC5tYXgoMiwgTWF0aC5mbG9vcihjLmhlaWdodCAvIDc1KSk7XG4gICAgICBjb25zdCBmbG93U2hpZnQgPSAodGhpcy5zaW1UaW1lICogNzIpICUgNjQ7XG5cbiAgICAgIGcubGluZVN0eWxlKDIsIDB4MjJmMmZmLCAwLjU1KTtcbiAgICAgIGZvciAobGV0IGl4ID0gMDsgaXggPCBjb2xzOyBpeCsrKSB7XG4gICAgICAgIGZvciAobGV0IGl5ID0gMDsgaXkgPCByb3dzOyBpeSsrKSB7XG4gICAgICAgICAgY29uc3QgYnggPSBsZWZ0ICsgKChpeCArIDAuNSkgLyBjb2xzKSAqIGMud2lkdGg7XG4gICAgICAgICAgY29uc3QgYnkgPSB0b3AgKyAoKGl5ICsgMC41KSAvIHJvd3MpICogYy5oZWlnaHQ7XG4gICAgICAgICAgY29uc3Qgb2Zmc2V0ID0gKChmbG93U2hpZnQgKyAoaXggKyBpeSkgKiAxOSkgJSA2NCkgLSAzMjtcbiAgICAgICAgICBjb25zdCBjeCA9IGJ4ICsgdXggKiBvZmZzZXQ7XG4gICAgICAgICAgY29uc3QgY3kgPSBieSArIHV5ICogb2Zmc2V0O1xuICAgICAgICAgIGlmIChjeCA8IGxlZnQgKyAxMiB8fCBjeCA+IGxlZnQgKyBjLndpZHRoIC0gMTIgfHwgY3kgPCB0b3AgKyAxMiB8fCBjeSA+IHRvcCArIGMuaGVpZ2h0IC0gMTIpIGNvbnRpbnVlO1xuXG4gICAgICAgICAgLy8gRHJhdyBjaGV2cm9uXG4gICAgICAgICAgY29uc3QgdGlwWCA9IGN4ICsgdXggKiA4O1xuICAgICAgICAgIGNvbnN0IHRpcFkgPSBjeSArIHV5ICogODtcbiAgICAgICAgICBjb25zdCB3MVggPSBjeCAtIHV4ICogNSArIHB4ICogNztcbiAgICAgICAgICBjb25zdCB3MVkgPSBjeSAtIHV5ICogNSArIHB5ICogNztcbiAgICAgICAgICBjb25zdCB3MlggPSBjeCAtIHV4ICogNSAtIHB4ICogNztcbiAgICAgICAgICBjb25zdCB3MlkgPSBjeSAtIHV5ICogNSAtIHB5ICogNztcbiAgICAgICAgICBnLmxpbmVCZXR3ZWVuKHcxWCwgdzFZLCB0aXBYLCB0aXBZKTtcbiAgICAgICAgICBnLmxpbmVCZXR3ZWVuKHcyWCwgdzJZLCB0aXBYLCB0aXBZKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICAvLyBWb3J0ZXggc3dpcmwgem9uZVxuICAgICAgZy5maWxsU3R5bGUoMHgyZTEwNjUsIDAuMjIpO1xuICAgICAgZy5saW5lU3R5bGUoMS41LCAweGE4NTVmNywgMC4zNik7XG4gICAgICBnLmZpbGxDaXJjbGUoYy54LCBjLnksIGMucmFkaXVzKTtcbiAgICAgIGcuc3Ryb2tlQ2lyY2xlKGMueCwgYy55LCBjLnJhZGl1cyk7XG5cbiAgICAgIGNvbnN0IGRpciA9IGMuc3dpcmwgPj0gMCA/IDEgOiAtMTtcbiAgICAgIGNvbnN0IGJhc2VSb3QgPSB0aGlzLnNpbVRpbWUgKiAxLjcgKiBkaXI7XG4gICAgICBmb3IgKGxldCByaW5nID0gMTsgcmluZyA8PSAzOyByaW5nKyspIHtcbiAgICAgICAgY29uc3QgcnIgPSAoYy5yYWRpdXMgKiByaW5nKSAvIDMuNDtcbiAgICAgICAgY29uc3QgYWxwaGEgPSAwLjI1ICsgKHJpbmcgLyAzKSAqIDAuMzU7XG4gICAgICAgIGcubGluZVN0eWxlKDIsIHJpbmcgJSAyID09PSAwID8gMHgyMmYyZmYgOiAweGMwODRmYywgYWxwaGEpO1xuICAgICAgICBmb3IgKGxldCBhcm0gPSAwOyBhcm0gPCAzOyBhcm0rKykge1xuICAgICAgICAgIGNvbnN0IHN0YXJ0QSA9IGJhc2VSb3QgKyBhcm0gKiAoKE1hdGguUEkgKiAyKSAvIDMpICsgcmluZyAqIDAuNTtcbiAgICAgICAgICBjb25zdCBlbmRBID0gc3RhcnRBICsgMC45ICogZGlyO1xuICAgICAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICAgICAgZy5hcmMoYy54LCBjLnksIHJyLCBNYXRoLm1pbihzdGFydEEsIGVuZEEpLCBNYXRoLm1heChzdGFydEEsIGVuZEEpKTtcbiAgICAgICAgICBnLnN0cm9rZVBhdGgoKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBnZXRIdWRTbmFwc2hvdCgpOiBIdWRTbmFwc2hvdCB7XG4gICAgY29uc3QgYWxpdmVCdWdzID0gdGhpcy5zdXBlcmJ1Z3MuZmlsdGVyKChiKSA9PiBiLmFsaXZlKTtcbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIHJvdW5kOiB0aGlzLmN1cnJlbnRSb3VuZEluZGV4ICsgMSxcbiAgICAgIHRvdGFsUm91bmRzOiBMRVZFTFMubGVuZ3RoLFxuICAgICAgcm91bmROYW1lOiB0aGlzLmxldmVsPy5uYW1lID8/ICdWYXNjdWxhciBFbnRyeScsXG4gICAgICBidWdzUmVtYWluaW5nOiBhbGl2ZUJ1Z3MubGVuZ3RoLFxuICAgICAgdnVsbmVyYWJsZUJ1Z3M6IGFsaXZlQnVncy5maWx0ZXIoKGIpID0+IGIuZXZvbHZlZCkubGVuZ3RoLFxuICAgICAgZmxvcmFUaW1lOiB0aGlzLmZsb3JhVGltZSxcbiAgICAgIGZsb3JhTWF4VGltZTogdGhpcy5mbG9yYU1heFRpbWUsXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIGhpZ2hTY29yZTogdGhpcy5oaWdoU2NvcmUsXG4gICAgICBzZWxlY3RlZFJlY2VwdG9yOiB0aGlzLnNlbGVjdGVkUmVjZXB0b3IsXG4gICAgICBhbnRpYmlvdGljQ2hhcmdlOiB0aGlzLmFudGliaW90aWNDaGFyZ2UsXG4gICAgICBsYXN0U3BlZWRCb251czogdGhpcy5sYXN0U3BlZWRCb251cyxcbiAgICAgIGlzVmljdG9yeTogdGhpcy5pc1ZpY3RvcnksXG4gICAgICBtdXRlZDogZ2FtZUF1ZGlvLmlzTXV0ZWQoKSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBlbWl0SHVkKCk6IHZvaWQge1xuICAgIHRoaXMuYnVzLmVtaXQoJ2h1ZCcsIHRoaXMuZ2V0SHVkU25hcHNob3QoKSk7XG4gIH1cbn1cbiIsICJpbXBvcnQgRXZlbnRFbWl0dGVyIGZyb20gJy4vaW5kZXguanMnXG5cbmV4cG9ydCB7IEV2ZW50RW1pdHRlciB9XG5leHBvcnQgZGVmYXVsdCBFdmVudEVtaXR0ZXJcbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICJleHBvcnQgdHlwZSBSZWNlcHRvclR5cGUgPSAndHJpYW5nbGUnIHwgJ3NxdWFyZScgfCAnaGV4YWdvbic7XG5cbmV4cG9ydCB0eXBlIEdhbWVTY3JlZW4gPSAndGl0bGUnIHwgJ3BsYXlpbmcnIHwgJ3JvdW5kY2xlYXInIHwgJ2dhbWVvdmVyJztcblxuZXhwb3J0IGludGVyZmFjZSBSZWNlcHRvck1ldGEge1xuICB0eXBlOiBSZWNlcHRvclR5cGU7XG4gIGxhYmVsOiBzdHJpbmc7XG4gIHN5bWJvbDogc3RyaW5nO1xuICBjb2xvckhleDogc3RyaW5nO1xuICBjb2xvck51bTogbnVtYmVyO1xuICBzcHJpdGVLZXk6IHN0cmluZztcbn1cblxuZXhwb3J0IGNvbnN0IFJFQ0VQVE9SUzogUmVjb3JkPFJlY2VwdG9yVHlwZSwgUmVjZXB0b3JNZXRhPiA9IHtcbiAgdHJpYW5nbGU6IHtcbiAgICB0eXBlOiAndHJpYW5nbGUnLFxuICAgIGxhYmVsOiAnVHJpJyxcbiAgICBzeW1ib2w6ICdcdTI1QjInLFxuICAgIGNvbG9ySGV4OiAnIzIyZjJmZicsXG4gICAgY29sb3JOdW06IDB4MjJmMmZmLFxuICAgIHNwcml0ZUtleTogJ2J1Z19jeWFuJyxcbiAgfSxcbiAgc3F1YXJlOiB7XG4gICAgdHlwZTogJ3NxdWFyZScsXG4gICAgbGFiZWw6ICdTcXInLFxuICAgIHN5bWJvbDogJ1x1MjVBMCcsXG4gICAgY29sb3JIZXg6ICcjZmYzZGYwJyxcbiAgICBjb2xvck51bTogMHhmZjNkZjAsXG4gICAgc3ByaXRlS2V5OiAnYnVnX21hZ2VudGEnLFxuICB9LFxuICBoZXhhZ29uOiB7XG4gICAgdHlwZTogJ2hleGFnb24nLFxuICAgIGxhYmVsOiAnSGV4JyxcbiAgICBzeW1ib2w6ICdcdTJCMjInLFxuICAgIGNvbG9ySGV4OiAnI2ZmYjgyZScsXG4gICAgY29sb3JOdW06IDB4ZmZiODJlLFxuICAgIHNwcml0ZUtleTogJ2J1Z19hbWJlcicsXG4gIH0sXG59O1xuXG5leHBvcnQgY29uc3QgUkVDRVBUT1JfT1JERVI6IFJlY2VwdG9yVHlwZVtdID0gWyd0cmlhbmdsZScsICdzcXVhcmUnLCAnaGV4YWdvbiddO1xuXG5leHBvcnQgaW50ZXJmYWNlIFN0cmVhbUN1cnJlbnQge1xuICBraW5kOiAnc3RyZWFtJztcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHdpZHRoOiBudW1iZXI7XG4gIGhlaWdodDogbnVtYmVyO1xuICAvKiogQWNjZWxlcmF0aW9uIHZlY3RvciBpbiBweC9zXjIgKi9cbiAgYXg6IG51bWJlcjtcbiAgYXk6IG51bWJlcjtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBWb3J0ZXhDdXJyZW50IHtcbiAga2luZDogJ3ZvcnRleCc7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICByYWRpdXM6IG51bWJlcjtcbiAgLyoqIFRhbmdlbnRpYWwgYWNjZWxlcmF0aW9uIGluIHB4L3NeMiAocG9zaXRpdmUgPSBjbG9ja3dpc2UsIG5lZ2F0aXZlID0gY291bnRlci1jbG9ja3dpc2UpICovXG4gIHN3aXJsOiBudW1iZXI7XG4gIC8qKiBHZW50bGUgaW53YXJkIHJhZGlhbCBwdWxsIGluIHB4L3NeMiAqL1xuICBwdWxsOiBudW1iZXI7XG59XG5cbmV4cG9ydCB0eXBlIEN1cnJlbnRab25lID0gU3RyZWFtQ3VycmVudCB8IFZvcnRleEN1cnJlbnQ7XG5cbmV4cG9ydCBpbnRlcmZhY2UgU3VwZXJidWdTcGVjIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHJlY2VwdG9yOiBSZWNlcHRvclR5cGU7XG4gIC8qKiBJZiB0cnVlLCBmaXJzdCBtaXNtYXRjaGVkIGhpdCBpbW1lZGlhdGVseSB0cmlnZ2VycyBwaGFnZS1yZXNpc3RhbnQgKGFudGliaW90aWMtdnVsbmVyYWJsZSkgZXZvbHV0aW9uICovXG4gIGFkYXB0aXZlPzogYm9vbGVhbjtcbiAgLyoqIE9wdGlvbmFsIHN1YnRsZSBwYXRyb2wgZHJpZnQgYW1wbGl0dWRlICovXG4gIGRyaWZ0WT86IG51bWJlcjtcbiAgZHJpZnRTcGVlZD86IG51bWJlcjtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBIZWFsdGh5Q2VsbFNwZWMge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgcmFkaXVzOiBudW1iZXI7XG4gIGRyaWZ0WT86IG51bWJlcjtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBMZXZlbERlZiB7XG4gIGlkOiBudW1iZXI7XG4gIG5hbWU6IHN0cmluZztcbiAgc3VidGl0bGU6IHN0cmluZztcbiAgZmxvcmFUaW1lOiBudW1iZXI7XG4gIGxhdW5jaGVyWDogbnVtYmVyO1xuICBsYXVuY2hlclk6IG51bWJlcjtcbiAgc3RhcnRpbmdBbnRpYmlvdGljQ2hhcmdlOiBudW1iZXI7XG4gIGN1cnJlbnRzOiBDdXJyZW50Wm9uZVtdO1xuICBzdXBlcmJ1Z3M6IFN1cGVyYnVnU3BlY1tdO1xuICBoZWFsdGh5Q2VsbHM6IEhlYWx0aHlDZWxsU3BlY1tdO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIEh1ZFNuYXBzaG90IHtcbiAgc2NyZWVuOiBHYW1lU2NyZWVuO1xuICByb3VuZDogbnVtYmVyO1xuICB0b3RhbFJvdW5kczogbnVtYmVyO1xuICByb3VuZE5hbWU6IHN0cmluZztcbiAgYnVnc1JlbWFpbmluZzogbnVtYmVyO1xuICB2dWxuZXJhYmxlQnVnczogbnVtYmVyO1xuICBmbG9yYVRpbWU6IG51bWJlcjtcbiAgZmxvcmFNYXhUaW1lOiBudW1iZXI7XG4gIHNjb3JlOiBudW1iZXI7XG4gIGhpZ2hTY29yZTogbnVtYmVyO1xuICBzZWxlY3RlZFJlY2VwdG9yOiBSZWNlcHRvclR5cGU7XG4gIGFudGliaW90aWNDaGFyZ2U6IG51bWJlcjtcbiAgbGFzdFNwZWVkQm9udXM6IG51bWJlcjtcbiAgaXNWaWN0b3J5OiBib29sZWFuO1xuICBtdXRlZDogYm9vbGVhbjtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBHYW1lSGFuZGxlIHtcbiAgc3RhdGU6IHtcbiAgICBzY3JlZW46IEdhbWVTY3JlZW47XG4gICAgc2NvcmU6IG51bWJlcjtcbiAgICBsaXZlczogbnVtYmVyO1xuICAgIHJvdW5kOiBudW1iZXI7XG4gICAgYnVnc1JlbWFpbmluZzogbnVtYmVyO1xuICAgIGZsb3JhVGltZTogbnVtYmVyO1xuICAgIHNlbGVjdGVkUmVjZXB0b3I6IFJlY2VwdG9yVHlwZTtcbiAgICBhbnRpYmlvdGljQ2hhcmdlOiBudW1iZXI7XG4gICAgcGxheWVyOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyOyBhaW1BbmdsZTogbnVtYmVyOyBhaW1Qb3dlcjogbnVtYmVyIH07XG4gICAgW2tleTogc3RyaW5nXTogdW5rbm93bjtcbiAgfTtcbiAgc2ltKHNlY29uZHM6IG51bWJlcik6IHZvaWQ7XG4gIHBhdXNlKCk6IHZvaWQ7XG4gIHJlc3VtZSgpOiB2b2lkO1xuICBzdGFydEdhbWUoKTogdm9pZDtcbiAgc2VsZWN0UmVjZXB0b3IodHlwZTogUmVjZXB0b3JUeXBlKTogdm9pZDtcbiAgdHJpZ2dlckFudGliaW90aWMoKTogdm9pZDtcbiAgbGF1bmNoQXQoYW5nbGVSYWQ6IG51bWJlciwgcG93ZXJSYXRpbz86IG51bWJlcik6IHZvaWQ7XG59XG5cbmRlY2xhcmUgZ2xvYmFsIHtcbiAgaW50ZXJmYWNlIFdpbmRvdyB7XG4gICAgZ2FtZT86IEdhbWVIYW5kbGU7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBMZXZlbERlZiB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgV09STERfV0lEVEggPSAxMjgwO1xuZXhwb3J0IGNvbnN0IFdPUkxEX0hFSUdIVCA9IDcyMDtcblxuZXhwb3J0IGNvbnN0IExFVkVMUzogTGV2ZWxEZWZbXSA9IFtcbiAge1xuICAgIGlkOiAxLFxuICAgIG5hbWU6ICdWYXNjdWxhciBFbnRyeScsXG4gICAgc3VidGl0bGU6ICdNYXRjaCBwaGFnZSB0YWlsLWZpYmVycyB0byBzdXBlcmJ1ZyByZWNlcHRvcnMgYW5kIGN1cnZlIHRocm91Z2ggdGhlIHVwd2FyZCBzdHJlYW0uJyxcbiAgICBmbG9yYVRpbWU6IDQ4LFxuICAgIGxhdW5jaGVyWDogMTM1LFxuICAgIGxhdW5jaGVyWTogNDMwLFxuICAgIHN0YXJ0aW5nQW50aWJpb3RpY0NoYXJnZTogMjUsXG4gICAgY3VycmVudHM6IFtcbiAgICAgIHtcbiAgICAgICAga2luZDogJ3N0cmVhbScsXG4gICAgICAgIHg6IDU2MCxcbiAgICAgICAgeTogMzcwLFxuICAgICAgICB3aWR0aDogMjQwLFxuICAgICAgICBoZWlnaHQ6IDQxMCxcbiAgICAgICAgYXg6IDcwLFxuICAgICAgICBheTogLTM0MCxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBoZWFsdGh5Q2VsbHM6IFtcbiAgICAgIHsgeDogNDIwLCB5OiAzOTAsIHJhZGl1czogNTIsIGRyaWZ0WTogMTAgfSxcbiAgICAgIHsgeDogNzg1LCB5OiA0NzAsIHJhZGl1czogNTYsIGRyaWZ0WTogMTIgfSxcbiAgICBdLFxuICAgIHN1cGVyYnVnczogW1xuICAgICAgeyB4OiA3NTAsIHk6IDIyNSwgcmVjZXB0b3I6ICd0cmlhbmdsZScsIGRyaWZ0WTogMTQsIGRyaWZ0U3BlZWQ6IDEuNCB9LFxuICAgICAgeyB4OiA5NjUsIHk6IDM0MCwgcmVjZXB0b3I6ICdzcXVhcmUnLCBkcmlmdFk6IDE2LCBkcmlmdFNwZWVkOiAxLjIgfSxcbiAgICAgIHsgeDogMTA2MCwgeTogNTA1LCByZWNlcHRvcjogJ3RyaWFuZ2xlJywgZHJpZnRZOiAxMiwgZHJpZnRTcGVlZDogMS42IH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAyLFxuICAgIG5hbWU6ICdEdWFsIFN0cmVhbScsXG4gICAgc3VidGl0bGU6ICdSaWRlIG9wcG9zaW5nIGN1cnJlbnRzIHRvIHdlYXZlIGFyb3VuZCBoZWFsdGh5IGd1dCBmbG9yYSBhbmQgdW5sb2NrIEhleGFnb24gbG9ja3MuJyxcbiAgICBmbG9yYVRpbWU6IDU0LFxuICAgIGxhdW5jaGVyWDogMTMwLFxuICAgIGxhdW5jaGVyWTogMzgwLFxuICAgIHN0YXJ0aW5nQW50aWJpb3RpY0NoYXJnZTogMzUsXG4gICAgY3VycmVudHM6IFtcbiAgICAgIHtcbiAgICAgICAga2luZDogJ3N0cmVhbScsXG4gICAgICAgIHg6IDQ3MCxcbiAgICAgICAgeTogMjMwLFxuICAgICAgICB3aWR0aDogMjcwLFxuICAgICAgICBoZWlnaHQ6IDE3MCxcbiAgICAgICAgYXg6IDI4MCxcbiAgICAgICAgYXk6IDE0MCxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGtpbmQ6ICdzdHJlYW0nLFxuICAgICAgICB4OiA3NjAsXG4gICAgICAgIHk6IDUwMCxcbiAgICAgICAgd2lkdGg6IDI5MCxcbiAgICAgICAgaGVpZ2h0OiAxNzUsXG4gICAgICAgIGF4OiAyNDAsXG4gICAgICAgIGF5OiAtMjkwLFxuICAgICAgfSxcbiAgICBdLFxuICAgIGhlYWx0aHlDZWxsczogW1xuICAgICAgeyB4OiA0MzAsIHk6IDQ1NSwgcmFkaXVzOiA1NCwgZHJpZnRZOiAxMiB9LFxuICAgICAgeyB4OiA2NjAsIHk6IDM1NSwgcmFkaXVzOiA1MCwgZHJpZnRZOiAxNCB9LFxuICAgICAgeyB4OiA5MzAsIHk6IDIzMCwgcmFkaXVzOiA1MiwgZHJpZnRZOiAxMCB9LFxuICAgIF0sXG4gICAgc3VwZXJidWdzOiBbXG4gICAgICB7IHg6IDgwMCwgeTogMjEwLCByZWNlcHRvcjogJ3NxdWFyZScsIGRyaWZ0WTogMTYsIGRyaWZ0U3BlZWQ6IDEuNSB9LFxuICAgICAgeyB4OiA5ODUsIHk6IDM2NSwgcmVjZXB0b3I6ICdoZXhhZ29uJywgZHJpZnRZOiAxOCwgZHJpZnRTcGVlZDogMS4zIH0sXG4gICAgICB7IHg6IDEwOTAsIHk6IDUxNSwgcmVjZXB0b3I6ICd0cmlhbmdsZScsIGRyaWZ0WTogMTQsIGRyaWZ0U3BlZWQ6IDEuNiB9LFxuICAgICAgeyB4OiAxMTIwLCB5OiAyMzUsIHJlY2VwdG9yOiAnaGV4YWdvbicsIGRyaWZ0WTogMTQsIGRyaWZ0U3BlZWQ6IDEuNCB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogMyxcbiAgICBuYW1lOiAnQWRhcHRpdmUgTXV0YXRpb24nLFxuICAgIHN1YnRpdGxlOiAnQWRhcHRpdmUgc3VwZXJidWdzIGV2b2x2ZSBwaGFnZSByZXNpc3RhbmNlIG9uIG1pc21hdGNoXHUyMDE0c2hhdHRlciB0aGVtIHdpdGggQW50aWJpb3RpYyBQdWxzZSEnLFxuICAgIGZsb3JhVGltZTogNTgsXG4gICAgbGF1bmNoZXJYOiAxMzAsXG4gICAgbGF1bmNoZXJZOiA0NDAsXG4gICAgc3RhcnRpbmdBbnRpYmlvdGljQ2hhcmdlOiA2NSxcbiAgICBjdXJyZW50czogW1xuICAgICAge1xuICAgICAgICBraW5kOiAndm9ydGV4JyxcbiAgICAgICAgeDogNTkwLFxuICAgICAgICB5OiAzNTUsXG4gICAgICAgIHJhZGl1czogMTU1LFxuICAgICAgICBzd2lybDogNDIwLFxuICAgICAgICBwdWxsOiA4NSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGtpbmQ6ICdzdHJlYW0nLFxuICAgICAgICB4OiA5MTAsXG4gICAgICAgIHk6IDIyNSxcbiAgICAgICAgd2lkdGg6IDI4MCxcbiAgICAgICAgaGVpZ2h0OiAxNDAsXG4gICAgICAgIGF4OiAtMTQwLFxuICAgICAgICBheTogMjMwLFxuICAgICAgfSxcbiAgICBdLFxuICAgIGhlYWx0aHlDZWxsczogW1xuICAgICAgeyB4OiAzNzUsIHk6IDMyNSwgcmFkaXVzOiA0OCwgZHJpZnRZOiAxMiB9LFxuICAgICAgeyB4OiA4MTAsIHk6IDQ2NSwgcmFkaXVzOiA1NCwgZHJpZnRZOiAxNCB9LFxuICAgIF0sXG4gICAgc3VwZXJidWdzOiBbXG4gICAgICB7IHg6IDc2MCwgeTogMTk1LCByZWNlcHRvcjogJ3RyaWFuZ2xlJywgZHJpZnRZOiAxNCwgZHJpZnRTcGVlZDogMS42IH0sXG4gICAgICB7IHg6IDkzMCwgeTogMzYwLCByZWNlcHRvcjogJ2hleGFnb24nLCBhZGFwdGl2ZTogdHJ1ZSwgZHJpZnRZOiAxOCwgZHJpZnRTcGVlZDogMS40IH0sXG4gICAgICB7IHg6IDEwOTUsIHk6IDI2NSwgcmVjZXB0b3I6ICdzcXVhcmUnLCBhZGFwdGl2ZTogdHJ1ZSwgZHJpZnRZOiAxNiwgZHJpZnRTcGVlZDogMS41IH0sXG4gICAgICB7IHg6IDEwNjAsIHk6IDUyNSwgcmVjZXB0b3I6ICd0cmlhbmdsZScsIGRyaWZ0WTogMTQsIGRyaWZ0U3BlZWQ6IDEuNyB9LFxuICAgICAgeyB4OiA2NDAsIHk6IDU1MCwgcmVjZXB0b3I6ICdzcXVhcmUnLCBkcmlmdFk6IDEwLCBkcmlmdFNwZWVkOiAxLjQgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6IDQsXG4gICAgbmFtZTogJ0Jpb2ZpbG0gQ29ycmlkb3InLFxuICAgIHN1YnRpdGxlOiAnQmFuayBzaG90cyBvZmYgaGVhbHRoeSBmbG9yYSBjZWxscyBhbmQgdGhyZWFkIHR3aW4gY3Jvc3MtY3VycmVudHMgaW50byB0aGUgYmlvZmlsbS4nLFxuICAgIGZsb3JhVGltZTogNjIsXG4gICAgbGF1bmNoZXJYOiAxMzAsXG4gICAgbGF1bmNoZXJZOiAzNjAsXG4gICAgc3RhcnRpbmdBbnRpYmlvdGljQ2hhcmdlOiA1NSxcbiAgICBjdXJyZW50czogW1xuICAgICAge1xuICAgICAgICBraW5kOiAnc3RyZWFtJyxcbiAgICAgICAgeDogNDcwLFxuICAgICAgICB5OiAzNjAsXG4gICAgICAgIHdpZHRoOiAxNzAsXG4gICAgICAgIGhlaWdodDogNDQwLFxuICAgICAgICBheDogOTAsXG4gICAgICAgIGF5OiAzMTAsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBraW5kOiAnc3RyZWFtJyxcbiAgICAgICAgeDogNzYwLFxuICAgICAgICB5OiAzNjAsXG4gICAgICAgIHdpZHRoOiAxNzAsXG4gICAgICAgIGhlaWdodDogNDQwLFxuICAgICAgICBheDogMTEwLFxuICAgICAgICBheTogLTM0MCxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBoZWFsdGh5Q2VsbHM6IFtcbiAgICAgIHsgeDogMzUwLCB5OiAyNDUsIHJhZGl1czogNDgsIGRyaWZ0WTogMTAgfSxcbiAgICAgIHsgeDogMzUwLCB5OiA0ODUsIHJhZGl1czogNDgsIGRyaWZ0WTogMTAgfSxcbiAgICAgIHsgeDogNjE1LCB5OiAzNjUsIHJhZGl1czogNTYsIGRyaWZ0WTogMTYgfSxcbiAgICAgIHsgeDogOTE1LCB5OiAzNjUsIHJhZGl1czogNTAsIGRyaWZ0WTogMTQgfSxcbiAgICBdLFxuICAgIHN1cGVyYnVnczogW1xuICAgICAgeyB4OiA2MjUsIHk6IDE4NSwgcmVjZXB0b3I6ICd0cmlhbmdsZScsIGRyaWZ0WTogMTIsIGRyaWZ0U3BlZWQ6IDEuNiB9LFxuICAgICAgeyB4OiA2MjUsIHk6IDU0MCwgcmVjZXB0b3I6ICdzcXVhcmUnLCBkcmlmdFk6IDEyLCBkcmlmdFNwZWVkOiAxLjUgfSxcbiAgICAgIHsgeDogOTQwLCB5OiAxOTUsIHJlY2VwdG9yOiAnaGV4YWdvbicsIGFkYXB0aXZlOiB0cnVlLCBkcmlmdFk6IDE2LCBkcmlmdFNwZWVkOiAxLjQgfSxcbiAgICAgIHsgeDogMTExMCwgeTogMjcwLCByZWNlcHRvcjogJ3RyaWFuZ2xlJywgZHJpZnRZOiAxOCwgZHJpZnRTcGVlZDogMS43IH0sXG4gICAgICB7IHg6IDExMTUsIHk6IDQ1NSwgcmVjZXB0b3I6ICdzcXVhcmUnLCBhZGFwdGl2ZTogdHJ1ZSwgZHJpZnRZOiAxOCwgZHJpZnRTcGVlZDogMS41IH0sXG4gICAgICB7IHg6IDk1MCwgeTogNTQwLCByZWNlcHRvcjogJ2hleGFnb24nLCBkcmlmdFk6IDE0LCBkcmlmdFNwZWVkOiAxLjQgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6IDUsXG4gICAgbmFtZTogJ1N1cGVyYnVnIE91dGJyZWFrJyxcbiAgICBzdWJ0aXRsZTogJ01hc3RlciB2b3J0ZXggdHJhamVjdG9yaWVzLCByYXBpZCByZWNlcHRvciBzd2l0Y2hpbmcsIGFuZCB0aGUgZXZvbHV0aW9uYXJ5IHRyYWRlLW9mZiEnLFxuICAgIGZsb3JhVGltZTogNzAsXG4gICAgbGF1bmNoZXJYOiAxMjgsXG4gICAgbGF1bmNoZXJZOiA0MjAsXG4gICAgc3RhcnRpbmdBbnRpYmlvdGljQ2hhcmdlOiA2NSxcbiAgICBjdXJyZW50czogW1xuICAgICAge1xuICAgICAgICBraW5kOiAndm9ydGV4JyxcbiAgICAgICAgeDogNTIwLFxuICAgICAgICB5OiAyODAsXG4gICAgICAgIHJhZGl1czogMTQwLFxuICAgICAgICBzd2lybDogLTQzMCxcbiAgICAgICAgcHVsbDogODAsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBraW5kOiAndm9ydGV4JyxcbiAgICAgICAgeDogODI1LFxuICAgICAgICB5OiA0NTUsXG4gICAgICAgIHJhZGl1czogMTQ1LFxuICAgICAgICBzd2lybDogNDUwLFxuICAgICAgICBwdWxsOiA5MCxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGtpbmQ6ICdzdHJlYW0nLFxuICAgICAgICB4OiA2NzUsXG4gICAgICAgIHk6IDE2NSxcbiAgICAgICAgd2lkdGg6IDMwMCxcbiAgICAgICAgaGVpZ2h0OiAxMTAsXG4gICAgICAgIGF4OiAzMjAsXG4gICAgICAgIGF5OiA2MCxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBoZWFsdGh5Q2VsbHM6IFtcbiAgICAgIHsgeDogMzU1LCB5OiA0NjUsIHJhZGl1czogNDgsIGRyaWZ0WTogMTIgfSxcbiAgICAgIHsgeDogNjcwLCB5OiAzNTUsIHJhZGl1czogNTIsIGRyaWZ0WTogMTQgfSxcbiAgICAgIHsgeDogOTg1LCB5OiAzMzUsIHJhZGl1czogNDgsIGRyaWZ0WTogMTIgfSxcbiAgICBdLFxuICAgIHN1cGVyYnVnczogW1xuICAgICAgeyB4OiA1MjUsIHk6IDUzNSwgcmVjZXB0b3I6ICd0cmlhbmdsZScsIGRyaWZ0WTogMTQsIGRyaWZ0U3BlZWQ6IDEuNyB9LFxuICAgICAgeyB4OiA3NTUsIHk6IDIyNSwgcmVjZXB0b3I6ICdzcXVhcmUnLCBhZGFwdGl2ZTogdHJ1ZSwgZHJpZnRZOiAxNiwgZHJpZnRTcGVlZDogMS42IH0sXG4gICAgICB7IHg6IDk2NSwgeTogMTg1LCByZWNlcHRvcjogJ2hleGFnb24nLCBkcmlmdFk6IDE0LCBkcmlmdFNwZWVkOiAxLjUgfSxcbiAgICAgIHsgeDogMTEzMCwgeTogMjQ1LCByZWNlcHRvcjogJ3RyaWFuZ2xlJywgYWRhcHRpdmU6IHRydWUsIGRyaWZ0WTogMTgsIGRyaWZ0U3BlZWQ6IDEuOCB9LFxuICAgICAgeyB4OiAxMTQwLCB5OiA0MDUsIHJlY2VwdG9yOiAnc3F1YXJlJywgZHJpZnRZOiAxNiwgZHJpZnRTcGVlZDogMS42IH0sXG4gICAgICB7IHg6IDEwODUsIHk6IDU1NSwgcmVjZXB0b3I6ICdoZXhhZ29uJywgYWRhcHRpdmU6IHRydWUsIGRyaWZ0WTogMTQsIGRyaWZ0U3BlZWQ6IDEuNSB9LFxuICAgICAgeyB4OiA4NzUsIHk6IDU3NSwgcmVjZXB0b3I6ICd0cmlhbmdsZScsIGRyaWZ0WTogMTIsIGRyaWZ0U3BlZWQ6IDEuNyB9LFxuICAgIF0sXG4gIH0sXG5dO1xuIiwgImltcG9ydCB7IEN1cnJlbnRab25lIH0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQgeyBXT1JMRF9IRUlHSFQsIFdPUkxEX1dJRFRIIH0gZnJvbSAnLi9sZXZlbHMnO1xuXG5leHBvcnQgY29uc3QgUEhBR0VfR1JBVklUWSA9IDEzNTsgLy8gZ2VudGxlIG1pY3JvLWVudmlyb25tZW50IGJ1b3lhbmN5L2dyYXZpdHlcbmV4cG9ydCBjb25zdCBQSEFHRV9EUkFHID0gMC4wODsgLy8gc2xpZ2h0IGZsdWlkIGRyYWdcbmV4cG9ydCBjb25zdCBNSU5fTEFVTkNIX1NQRUVEID0gNDIwO1xuZXhwb3J0IGNvbnN0IE1BWF9MQVVOQ0hfU1BFRUQgPSA5NjA7XG5cbmV4cG9ydCBpbnRlcmZhY2UgVmVjMiB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xufVxuXG4vKipcbiAqIENvbXB1dGVzIGNvbWJpbmVkIGFjY2VsZXJhdGlvbiAocHgvc14yKSBmcm9tIGFsbCBibG9vZHN0cmVhbSBjdXJyZW50IHpvbmVzIGF0ICh4LCB5KS5cbiAqIFVzZWQgaWRlbnRpY2FsbHkgYnkgYm90aCB0aGUgbGl2ZSB0cmFqZWN0b3J5IHByZXZpZXcgYXJjIGFuZCBhY3RpdmUgcGhhZ2VzIGluIGZsaWdodC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNhbXBsZUN1cnJlbnRGb3JjZSh4OiBudW1iZXIsIHk6IG51bWJlciwgY3VycmVudHM6IEN1cnJlbnRab25lW10pOiBWZWMyIHtcbiAgbGV0IGF4ID0gMDtcbiAgbGV0IGF5ID0gUEhBR0VfR1JBVklUWTtcblxuICBmb3IgKGxldCBpID0gMDsgaSA8IGN1cnJlbnRzLmxlbmd0aDsgaSsrKSB7XG4gICAgY29uc3QgYyA9IGN1cnJlbnRzW2ldO1xuICAgIGlmIChjLmtpbmQgPT09ICdzdHJlYW0nKSB7XG4gICAgICBjb25zdCBoYWxmVyA9IGMud2lkdGggKiAwLjU7XG4gICAgICBjb25zdCBoYWxmSCA9IGMuaGVpZ2h0ICogMC41O1xuICAgICAgY29uc3QgZHggPSBNYXRoLmFicyh4IC0gYy54KTtcbiAgICAgIGNvbnN0IGR5ID0gTWF0aC5hYnMoeSAtIGMueSk7XG4gICAgICBpZiAoZHggPD0gaGFsZlcgJiYgZHkgPD0gaGFsZkgpIHtcbiAgICAgICAgLy8gU21vb3RoIGVkZ2UgZmVhdGhlcmluZyBvdmVyIG91dGVyIDE4JSBvZiB6b25lIGZvciBvcmdhbmljIGZlZWxcbiAgICAgICAgY29uc3QgZnggPSBkeCA+IGhhbGZXICogMC44MiA/IE1hdGgubWF4KDAsIDEgLSAoZHggLSBoYWxmVyAqIDAuODIpIC8gKGhhbGZXICogMC4xOCkpIDogMTtcbiAgICAgICAgY29uc3QgZnkgPSBkeSA+IGhhbGZIICogMC44MiA/IE1hdGgubWF4KDAsIDEgLSAoZHkgLSBoYWxmSCAqIDAuODIpIC8gKGhhbGZIICogMC4xOCkpIDogMTtcbiAgICAgICAgY29uc3Qgd2VpZ2h0ID0gZnggKiBmeTtcbiAgICAgICAgYXggKz0gYy5heCAqIHdlaWdodDtcbiAgICAgICAgYXkgKz0gYy5heSAqIHdlaWdodDtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgY29uc3QgZHggPSB4IC0gYy54O1xuICAgICAgY29uc3QgZHkgPSB5IC0gYy55O1xuICAgICAgY29uc3QgZGlzdFNxID0gZHggKiBkeCArIGR5ICogZHk7XG4gICAgICBpZiAoZGlzdFNxIDwgYy5yYWRpdXMgKiBjLnJhZGl1cyAmJiBkaXN0U3EgPiA0KSB7XG4gICAgICAgIGNvbnN0IGRpc3QgPSBNYXRoLnNxcnQoZGlzdFNxKTtcbiAgICAgICAgY29uc3Qgbm9ybSA9IDEgLSBkaXN0IC8gYy5yYWRpdXM7XG4gICAgICAgIGNvbnN0IHdlaWdodCA9IDAuMzUgKyAwLjY1ICogbm9ybTtcbiAgICAgICAgLy8gVGFuZ2VudCB1bml0IHZlY3RvciAoY2xvY2t3aXNlIHdoZW4gc3dpcmwgPiAwKVxuICAgICAgICBjb25zdCB0eCA9IC1keSAvIGRpc3Q7XG4gICAgICAgIGNvbnN0IHR5ID0gZHggLyBkaXN0O1xuICAgICAgICBheCArPSB0eCAqIGMuc3dpcmwgKiB3ZWlnaHQgLSAoZHggLyBkaXN0KSAqIGMucHVsbCAqIHdlaWdodDtcbiAgICAgICAgYXkgKz0gdHkgKiBjLnN3aXJsICogd2VpZ2h0IC0gKGR5IC8gZGlzdCkgKiBjLnB1bGwgKiB3ZWlnaHQ7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcmV0dXJuIHsgeDogYXgsIHk6IGF5IH07XG59XG5cbi8qKlxuICogSW50ZWdyYXRlcyBvbmUgZml4ZWQgcGh5c2ljcyBzdGVwIGZvciBhIHBoYWdlIHBhcnRpY2xlLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc3RlcFBoYWdlS2luZW1hdGljcyhcbiAgcG9zOiBWZWMyLFxuICB2ZWw6IFZlYzIsXG4gIGR0OiBudW1iZXIsXG4gIGN1cnJlbnRzOiBDdXJyZW50Wm9uZVtdLFxuKTogYm9vbGVhbiB7XG4gIGNvbnN0IGZvcmNlID0gc2FtcGxlQ3VycmVudEZvcmNlKHBvcy54LCBwb3MueSwgY3VycmVudHMpO1xuICBjb25zdCBkYW1waW5nID0gTWF0aC5tYXgoMCwgMSAtIFBIQUdFX0RSQUcgKiBkdCk7XG4gIHZlbC54ID0gKHZlbC54ICsgZm9yY2UueCAqIGR0KSAqIGRhbXBpbmc7XG4gIHZlbC55ID0gKHZlbC55ICsgZm9yY2UueSAqIGR0KSAqIGRhbXBpbmc7XG4gIHBvcy54ICs9IHZlbC54ICogZHQ7XG4gIHBvcy55ICs9IHZlbC55ICogZHQ7XG5cbiAgbGV0IGJvdW5jZWQgPSBmYWxzZTtcbiAgY29uc3QgcGFkID0gMjY7XG4gIGlmIChwb3MueSA8IHBhZCkge1xuICAgIHBvcy55ID0gcGFkO1xuICAgIHZlbC55ID0gTWF0aC5hYnModmVsLnkpICogMC43ODtcbiAgICBib3VuY2VkID0gdHJ1ZTtcbiAgfSBlbHNlIGlmIChwb3MueSA+IFdPUkxEX0hFSUdIVCAtIHBhZCkge1xuICAgIHBvcy55ID0gV09STERfSEVJR0hUIC0gcGFkO1xuICAgIHZlbC55ID0gLU1hdGguYWJzKHZlbC55KSAqIDAuNzg7XG4gICAgYm91bmNlZCA9IHRydWU7XG4gIH1cbiAgaWYgKHBvcy54ID4gV09STERfV0lEVEggLSBwYWQpIHtcbiAgICBwb3MueCA9IFdPUkxEX1dJRFRIIC0gcGFkO1xuICAgIHZlbC54ID0gLU1hdGguYWJzKHZlbC54KSAqIDAuNzY7XG4gICAgYm91bmNlZCA9IHRydWU7XG4gIH0gZWxzZSBpZiAocG9zLnggPCBwYWQpIHtcbiAgICBwb3MueCA9IHBhZDtcbiAgICB2ZWwueCA9IE1hdGguYWJzKHZlbC54KSAqIDAuNzY7XG4gICAgYm91bmNlZCA9IHRydWU7XG4gIH1cbiAgcmV0dXJuIGJvdW5jZWQ7XG59XG5cbi8qKlxuICogU2ltdWxhdGVzIGEgZG90dGVkIHByZXZpZXcgYXJjIG1hdGNoaW5nIGFjdHVhbCBwaGFnZSBraW5lbWF0aWNzIGFuZCBoZWFsdGh5LWNlbGwgYm91bmNlcy5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNpbXVsYXRlVHJhamVjdG9yeShcbiAgc3RhcnRYOiBudW1iZXIsXG4gIHN0YXJ0WTogbnVtYmVyLFxuICB2eDogbnVtYmVyLFxuICB2eTogbnVtYmVyLFxuICBjdXJyZW50czogQ3VycmVudFpvbmVbXSxcbiAgaGVhbHRoeUNlbGxzOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyOyByYWRpdXM6IG51bWJlciB9W10gPSBbXSxcbiAgc3RlcHMgPSA0NCxcbiAgc3RlcER0ID0gMC4wMzYsXG4pOiBWZWMyW10ge1xuICBjb25zdCBwdHM6IFZlYzJbXSA9IFtdO1xuICBjb25zdCBwb3MgPSB7IHg6IHN0YXJ0WCwgeTogc3RhcnRZIH07XG4gIGNvbnN0IHZlbCA9IHsgeDogdngsIHk6IHZ5IH07XG5cbiAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgc3RlcFBoYWdlS2luZW1hdGljcyhwb3MsIHZlbCwgc3RlcER0LCBjdXJyZW50cyk7XG4gICAgZm9yIChsZXQgYyA9IDA7IGMgPCBoZWFsdGh5Q2VsbHMubGVuZ3RoOyBjKyspIHtcbiAgICAgIGNvbnN0IGNlbGwgPSBoZWFsdGh5Q2VsbHNbY107XG4gICAgICBjb25zdCBkeCA9IHBvcy54IC0gY2VsbC54O1xuICAgICAgY29uc3QgZHkgPSBwb3MueSAtIGNlbGwueTtcbiAgICAgIGNvbnN0IG1pbkRpc3QgPSBjZWxsLnJhZGl1cyArIDIwO1xuICAgICAgY29uc3QgZGlzdFNxID0gZHggKiBkeCArIGR5ICogZHk7XG4gICAgICBpZiAoZGlzdFNxIDwgbWluRGlzdCAqIG1pbkRpc3QgJiYgZGlzdFNxID4gMC4wMSkge1xuICAgICAgICBjb25zdCBkaXN0ID0gTWF0aC5zcXJ0KGRpc3RTcSk7XG4gICAgICAgIGNvbnN0IG54ID0gZHggLyBkaXN0O1xuICAgICAgICBjb25zdCBueSA9IGR5IC8gZGlzdDtcbiAgICAgICAgcG9zLnggPSBjZWxsLnggKyBueCAqIChtaW5EaXN0ICsgMik7XG4gICAgICAgIHBvcy55ID0gY2VsbC55ICsgbnkgKiAobWluRGlzdCArIDIpO1xuICAgICAgICBjb25zdCBkb3QgPSB2ZWwueCAqIG54ICsgdmVsLnkgKiBueTtcbiAgICAgICAgaWYgKGRvdCA8IDApIHtcbiAgICAgICAgICB2ZWwueCA9ICh2ZWwueCAtIDIgKiBkb3QgKiBueCkgKiAwLjkyO1xuICAgICAgICAgIHZlbC55ID0gKHZlbC55IC0gMiAqIGRvdCAqIG55KSAqIDAuOTI7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gICAgcHRzLnB1c2goeyB4OiBwb3MueCwgeTogcG9zLnkgfSk7XG4gIH1cbiAgcmV0dXJuIHB0cztcbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCB0eXBlIFNmeEtleSA9XG4gIHwgJ2xhdW5jaCdcbiAgfCAnc2VsZWN0J1xuICB8ICdsb2NrJ1xuICB8ICdpbmplY3QnXG4gIHwgJ2J1cnN0J1xuICB8ICdib3VuY2UnXG4gIHwgJ2V2b2x2ZSdcbiAgfCAnYW50aWJpb3RpYydcbiAgfCAncm91bmRfY2xlYXInXG4gIHwgJ3dhcm5pbmcnXG4gIHwgJ2dhbWVvdmVyJztcblxuY2xhc3MgR2FtZUF1ZGlvIHtcbiAgcHJpdmF0ZSBtZ3I6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5tZ3IgPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzYsXG4gICAgICBzZnhWb2x1bWU6IDAuNjUsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ25lb25fcGhhZ2VfaHVudGVyX211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNDUsXG4gICAgfSk7XG4gIH1cblxuICBhc3luYyBpbml0KCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgdGhpcy5tZ3IubG9hZCh7XG4gICAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby9iZ21fbWljcm9fbGFiLm1wMycsXG4gICAgICAgIGxhdW5jaDogJ2Fzc2V0cy9hdWRpby9zZnhfbGF1bmNoLndhdicsXG4gICAgICAgIHNlbGVjdDogJ2Fzc2V0cy9hdWRpby9zZnhfc2VsZWN0LndhdicsXG4gICAgICAgIGxvY2s6ICdhc3NldHMvYXVkaW8vc2Z4X2xvY2sud2F2JyxcbiAgICAgICAgaW5qZWN0OiAnYXNzZXRzL2F1ZGlvL3NmeF9pbmplY3Qud2F2JyxcbiAgICAgICAgYnVyc3Q6ICdhc3NldHMvYXVkaW8vc2Z4X2J1cnN0LndhdicsXG4gICAgICAgIGJvdW5jZTogJ2Fzc2V0cy9hdWRpby9zZnhfYm91bmNlLndhdicsXG4gICAgICAgIGV2b2x2ZTogJ2Fzc2V0cy9hdWRpby9zZnhfZXZvbHZlLndhdicsXG4gICAgICAgIGFudGliaW90aWM6ICdhc3NldHMvYXVkaW8vc2Z4X2FudGliaW90aWMud2F2JyxcbiAgICAgICAgcm91bmRfY2xlYXI6ICdhc3NldHMvYXVkaW8vc2Z4X3JvdW5kX2NsZWFyLndhdicsXG4gICAgICAgIHdhcm5pbmc6ICdhc3NldHMvYXVkaW8vc2Z4X3dhcm5pbmcud2F2JyxcbiAgICAgICAgZ2FtZW92ZXI6ICdhc3NldHMvYXVkaW8vc2Z4X2dhbWVvdmVyLndhdicsXG4gICAgICB9KTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIE5vbi1mYXRhbCBpbiBoZWFkbGVzcyBlbnZpcm9ubWVudHMgd2l0aG91dCBhdWRpbyBjb2RlY3NcbiAgICB9XG4gIH1cblxuICB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLm1nci51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMubWdyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM2LCBmYWRlTXM6IDYwMCB9KTtcbiAgICB9XG4gIH1cblxuICBwbGF5KGtleTogU2Z4S2V5LCBvcHRzPzogeyB2b2x1bWU/OiBudW1iZXI7IHJhdGU/OiBudW1iZXI7IGppdHRlcj86IG51bWJlciB9KTogdm9pZCB7XG4gICAgdGhpcy5tZ3IucGxheVNmeChrZXksIHtcbiAgICAgIHZvbHVtZTogb3B0cz8udm9sdW1lID8/IDAuNzIsXG4gICAgICByYXRlOiBvcHRzPy5yYXRlID8/IDEuMCxcbiAgICAgIGppdHRlcjogb3B0cz8uaml0dGVyID8/IDAuMDQsXG4gICAgfSk7XG4gIH1cblxuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHRoaXMubWdyLnRvZ2dsZU11dGUoKTtcbiAgICByZXR1cm4gdGhpcy5tZ3IuaXNNdXRlZCgpO1xuICB9XG5cbiAgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tZ3IuaXNNdXRlZCgpO1xuICB9XG59XG5cbmV4cG9ydCBjb25zdCBnYW1lQXVkaW8gPSBuZXcgR2FtZUF1ZGlvKCk7XG4iLCAiaW1wb3J0IHsgR2FtZVNjZW5lIH0gZnJvbSAnLi9zY2VuZXMvR2FtZVNjZW5lJztcbmltcG9ydCB7IEh1ZFNuYXBzaG90LCBSZWNlcHRvclR5cGUgfSBmcm9tICcuL3R5cGVzJztcbmltcG9ydCB7IGdhbWVBdWRpbyB9IGZyb20gJy4vYXVkaW8nO1xuXG5leHBvcnQgZnVuY3Rpb24gYmluZEh1ZEFuZE92ZXJsYXlzKHNjZW5lOiBHYW1lU2NlbmUpOiB2b2lkIHtcbiAgY29uc3QgdWlMYXllciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd1aS1sYXllcicpITtcbiAgY29uc3QgdGl0bGVPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW92ZXJsYXknKSE7XG4gIGNvbnN0IHJvdW5kT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyb3VuZC1vdmVybGF5JykhO1xuICBjb25zdCBnYW1lb3Zlck92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2FtZW92ZXItb3ZlcmxheScpITtcblxuICBjb25zdCBidG5QbGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1wbGF5JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIGNvbnN0IGJ0bk5leHRSb3VuZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbmV4dC1yb3VuZCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBjb25zdCBidG5SZXBsYXlSb3VuZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmVwbGF5LXJvdW5kJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIGNvbnN0IGJ0blJldHJ5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXRyeScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBjb25zdCBidG5UaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tdGl0bGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgY29uc3QgYnRuTXV0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBjb25zdCBidG5SZXN0YXJ0SHVkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXN0YXJ0LWh1ZCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBjb25zdCBidG5BbnRpYmlvdGljID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1hbnRpYmlvdGljJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgY29uc3QgaHVkUm91bmQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXJvdW5kJykhO1xuICBjb25zdCBodWRCdWdzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1idWdzJykhO1xuICBjb25zdCBodWRUaW1lciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtdGltZXInKSE7XG4gIGNvbnN0IGh1ZEZsb3JhQmFyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1mbG9yYS1iYXInKSE7XG4gIGNvbnN0IGh1ZFNjb3JlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zY29yZScpITtcbiAgY29uc3QgdGl0bGVIaWdoc2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtaGlnaHNjb3JlJykhO1xuICBjb25zdCBjb250cm9sSGludCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb250cm9sLWhpbnQnKSE7XG4gIGNvbnN0IGFiQnRuVGV4dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdhYi1idG4tdGV4dCcpITtcbiAgY29uc3QgYWJGaWxsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2FiLWZpbGwnKSE7XG5cbiAgY29uc3Qgcm91bmRLaWNrZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncm91bmQta2lja2VyJykhO1xuICBjb25zdCByb3VuZFRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3JvdW5kLXRpdGxlJykhO1xuICBjb25zdCByb3VuZERlc2MgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncm91bmQtZGVzYycpITtcbiAgY29uc3Qgcm91bmRCb251cyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyb3VuZC1ib251cycpITtcbiAgY29uc3Qgcm91bmRTY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyb3VuZC1zY29yZScpITtcbiAgY29uc3Qgcm91bmRCZXN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3JvdW5kLWJlc3QnKSE7XG5cbiAgY29uc3QgZ29Sb3VuZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnby1yb3VuZCcpITtcbiAgY29uc3QgZ29TY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnby1zY29yZScpITtcbiAgY29uc3QgZ29CZXN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dvLWJlc3QnKSE7XG5cbiAgY29uc3QgcmVjQnV0dG9ucyA9IEFycmF5LmZyb20oZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJy5yZWNlcHRvci1idG4nKSk7XG5cbiAgLy8gRGV2aWNlLWF3YXJlIGNvbnRyb2wgaGludFxuICBpZiAod2luZG93Lm1hdGNoTWVkaWEgJiYgd2luZG93Lm1hdGNoTWVkaWEoJyhwb2ludGVyOiBjb2Fyc2UpJykubWF0Y2hlcykge1xuICAgIGNvbnRyb2xIaW50LnRleHRDb250ZW50ID0gJ0RyYWcgdG8gYWltICYgcmVsZWFzZSB0byBsYXVuY2ggXHUwMEI3IFRhcCBsb2NrcyAmIFB1bHNlJztcbiAgfVxuXG4gIC8vIEVuYWJsZSBQbGF5IGJ1dHRvbiBvbmNlIHNjZW5lIGlzIHJlYWR5XG4gIHNjZW5lLmJ1cy5vbigncmVhZHknLCAoKSA9PiB7XG4gICAgYnRuUGxheS5kaXNhYmxlZCA9IGZhbHNlO1xuICAgIGJ0blBsYXkudGV4dENvbnRlbnQgPSAnUGxheSc7XG4gIH0pO1xuXG4gIC8vIEJ1dHRvbiBsaXN0ZW5lcnNcbiAgYnRuUGxheS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHNjZW5lLnN0YXJ0TmV3R2FtZSgpKTtcbiAgYnRuTmV4dFJvdW5kLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gc2NlbmUuc3RhcnROZXh0Um91bmQoKSk7XG4gIGJ0blJlcGxheVJvdW5kLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gc2NlbmUucmVzdGFydEN1cnJlbnRSb3VuZCgpKTtcbiAgYnRuUmV0cnkuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiBzY2VuZS5yZXN0YXJ0Q3VycmVudFJvdW5kKCkpO1xuICBidG5UaXRsZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHNjZW5lLnJldHVyblRvVGl0bGUoKSk7XG4gIGJ0blJlc3RhcnRIdWQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiBzY2VuZS5yZXN0YXJ0Q3VycmVudFJvdW5kKCkpO1xuICBidG5BbnRpYmlvdGljLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gc2NlbmUudHJpZ2dlckFudGliaW90aWMoKSk7XG5cbiAgYnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICBjb25zdCBtdXRlZCA9IGdhbWVBdWRpby50b2dnbGVNdXRlKCk7XG4gICAgYnRuTXV0ZS50ZXh0Q29udGVudCA9IG11dGVkID8gJ01VVEUnIDogJ1NGWCc7XG4gIH0pO1xuXG4gIGZvciAoY29uc3QgYnRuIG9mIHJlY0J1dHRvbnMpIHtcbiAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBjb25zdCB0eXBlID0gYnRuLmRhdGFzZXQudHlwZSBhcyBSZWNlcHRvclR5cGUgfCB1bmRlZmluZWQ7XG4gICAgICBpZiAodHlwZSkgc2NlbmUuc2VsZWN0UmVjZXB0b3IodHlwZSk7XG4gICAgfSk7XG4gIH1cblxuICBjb25zdCB1cGRhdGVVSSA9IChzbmFwOiBIdWRTbmFwc2hvdCkgPT4ge1xuICAgIC8vIFRvZ2dsZSBzY3JlZW4gbGF5ZXJzXG4gICAgdGl0bGVPdmVybGF5LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHNuYXAuc2NyZWVuICE9PSAndGl0bGUnKTtcbiAgICByb3VuZE92ZXJsYXkuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgc25hcC5zY3JlZW4gIT09ICdyb3VuZGNsZWFyJyk7XG4gICAgZ2FtZW92ZXJPdmVybGF5LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHNuYXAuc2NyZWVuICE9PSAnZ2FtZW92ZXInKTtcbiAgICB1aUxheWVyLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHNuYXAuc2NyZWVuICE9PSAncGxheWluZycpO1xuXG4gICAgdGl0bGVIaWdoc2NvcmUudGV4dENvbnRlbnQgPSBgQmVzdCBTY29yZTogJHtzbmFwLmhpZ2hTY29yZS50b0xvY2FsZVN0cmluZygpfWA7XG4gICAgYnRuTXV0ZS50ZXh0Q29udGVudCA9IHNuYXAubXV0ZWQgPyAnTVVURScgOiAnU0ZYJztcblxuICAgIC8vIFRvcCBIVURcbiAgICBodWRSb3VuZC50ZXh0Q29udGVudCA9IGAke3NuYXAucm91bmR9IC8gJHtzbmFwLnRvdGFsUm91bmRzfWA7XG4gICAgaHVkQnVncy50ZXh0Q29udGVudCA9IGAke3NuYXAuYnVnc1JlbWFpbmluZ31gO1xuICAgIGh1ZFNjb3JlLnRleHRDb250ZW50ID0gc25hcC5zY29yZS50b0xvY2FsZVN0cmluZygpO1xuXG4gICAgY29uc3QgcGN0ID0gc25hcC5mbG9yYU1heFRpbWUgPiAwID8gTWF0aC5tYXgoMCwgKHNuYXAuZmxvcmFUaW1lIC8gc25hcC5mbG9yYU1heFRpbWUpICogMTAwKSA6IDA7XG4gICAgaHVkVGltZXIudGV4dENvbnRlbnQgPSBgJHtzbmFwLmZsb3JhVGltZS50b0ZpeGVkKDEpfXNgO1xuICAgIGh1ZEZsb3JhQmFyLnN0eWxlLndpZHRoID0gYCR7cGN0LnRvRml4ZWQoMSl9JWA7XG4gICAgY29uc3QgaXNXYXJuID0gc25hcC5mbG9yYVRpbWUgPD0gMTA7XG4gICAgaHVkRmxvcmFCYXIuY2xhc3NMaXN0LnRvZ2dsZSgnd2FybmluZycsIGlzV2Fybik7XG4gICAgaHVkVGltZXIuc3R5bGUuY29sb3IgPSBpc1dhcm4gPyAnI2ZmNDc2OScgOiAnIzM0ZjViNSc7XG5cbiAgICAvLyBSZWNlcHRvciBhY3RpdmUgc3RhdGVcbiAgICBmb3IgKGNvbnN0IGJ0biBvZiByZWNCdXR0b25zKSB7XG4gICAgICBidG4uY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgYnRuLmRhdGFzZXQudHlwZSA9PT0gc25hcC5zZWxlY3RlZFJlY2VwdG9yKTtcbiAgICB9XG5cbiAgICAvLyBBbnRpYmlvdGljIFB1bHNlIGJ1dHRvblxuICAgIGNvbnN0IGFiUGN0ID0gTWF0aC5yb3VuZChzbmFwLmFudGliaW90aWNDaGFyZ2UpO1xuICAgIGNvbnN0IGFiUmVhZHkgPSBhYlBjdCA+PSAxMDA7XG4gICAgYWJGaWxsLnN0eWxlLndpZHRoID0gYCR7YWJQY3R9JWA7XG4gICAgYnRuQW50aWJpb3RpYy5kaXNhYmxlZCA9ICFhYlJlYWR5O1xuICAgIGJ0bkFudGliaW90aWMuY2xhc3NMaXN0LnRvZ2dsZSgncmVhZHknLCBhYlJlYWR5KTtcbiAgICBhYkJ0blRleHQudGV4dENvbnRlbnQgPSBhYlJlYWR5XG4gICAgICA/IHNuYXAudnVsbmVyYWJsZUJ1Z3MgPiAwXG4gICAgICAgID8gYFx1MjZBMSBGSVJFIFBVTFNFICgke3NuYXAudnVsbmVyYWJsZUJ1Z3N9KWBcbiAgICAgICAgOiAnXHUyNkExIFBVTFNFIFJFQURZIFtGXSdcbiAgICAgIDogYFx1MjZBMSBBbnRpYmlvdGljICR7YWJQY3R9JWA7XG5cbiAgICAvLyBSb3VuZCBDbGVhciBPdmVybGF5XG4gICAgaWYgKHNuYXAuc2NyZWVuID09PSAncm91bmRjbGVhcicpIHtcbiAgICAgIHJvdW5kS2lja2VyLnRleHRDb250ZW50ID0gc25hcC5pc1ZpY3RvcnkgPyAnTWljcm9iaW9tZSBSZXN0b3JlZCcgOiAnU2VjdG9yIFN0ZXJpbGl6ZWQnO1xuICAgICAgcm91bmRUaXRsZS50ZXh0Q29udGVudCA9IHNuYXAuaXNWaWN0b3J5ID8gJ0FMTCBTRUNUT1JTIENMRUFSRUQhJyA6IGBST1VORCAke3NuYXAucm91bmR9IENMRUFSRURgO1xuICAgICAgcm91bmREZXNjLnRleHRDb250ZW50ID0gc25hcC5pc1ZpY3RvcnlcbiAgICAgICAgPyAnT3V0c3RhbmRpbmcgYmlvZW5naW5lZXJpbmchIEV2ZXJ5IHN1cGVyYnVnIG91dGJyZWFrIHdhcyBuZXV0cmFsaXplZCB3aGlsZSBoZWFsdGh5IGd1dCBmbG9yYSB0aHJpdmVkLidcbiAgICAgICAgOiBgJHtzbmFwLnJvdW5kTmFtZX0gc2FuaXRpemVkIGFoZWFkIG9mIHRoZSBmbG9yYSB0aW1lci5gO1xuICAgICAgcm91bmRCb251cy50ZXh0Q29udGVudCA9IGArJHtzbmFwLmxhc3RTcGVlZEJvbnVzLnRvTG9jYWxlU3RyaW5nKCl9YDtcbiAgICAgIHJvdW5kU2NvcmUudGV4dENvbnRlbnQgPSBzbmFwLnNjb3JlLnRvTG9jYWxlU3RyaW5nKCk7XG4gICAgICByb3VuZEJlc3QudGV4dENvbnRlbnQgPSBzbmFwLmhpZ2hTY29yZS50b0xvY2FsZVN0cmluZygpO1xuICAgICAgYnRuTmV4dFJvdW5kLnRleHRDb250ZW50ID0gc25hcC5pc1ZpY3RvcnkgPyAnUGxheSBBZ2FpbicgOiAnTmV4dCBSb3VuZCc7XG4gICAgfVxuXG4gICAgLy8gR2FtZSBPdmVyIE92ZXJsYXlcbiAgICBpZiAoc25hcC5zY3JlZW4gPT09ICdnYW1lb3ZlcicpIHtcbiAgICAgIGdvUm91bmQudGV4dENvbnRlbnQgPSBgJHtzbmFwLnJvdW5kfSAvICR7c25hcC50b3RhbFJvdW5kc31gO1xuICAgICAgZ29TY29yZS50ZXh0Q29udGVudCA9IHNuYXAuc2NvcmUudG9Mb2NhbGVTdHJpbmcoKTtcbiAgICAgIGdvQmVzdC50ZXh0Q29udGVudCA9IHNuYXAuaGlnaFNjb3JlLnRvTG9jYWxlU3RyaW5nKCk7XG4gICAgfVxuICB9O1xuXG4gIHNjZW5lLmJ1cy5vbignaHVkJywgdXBkYXRlVUkpO1xufVxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUEsYUFBTyxVQUFVLFdBQVc7QUFBQTtBQUFBOzs7QUNBNUI7QUFBQTtBQUFBO0FBRUEsVUFBSSxNQUFNLE9BQU8sVUFBVTtBQUEzQixVQUNJLFNBQVM7QUFTYixlQUFTLFNBQVM7QUFBQSxNQUFDO0FBU25CLFVBQUksT0FBTyxRQUFRO0FBQ2pCLGVBQU8sWUFBWSx1QkFBTyxPQUFPLElBQUk7QUFNckMsWUFBSSxDQUFDLElBQUksT0FBTyxFQUFFLFVBQVcsVUFBUztBQUFBLE1BQ3hDO0FBV0EsZUFBUyxHQUFHLElBQUksU0FBUyxNQUFNO0FBQzdCLGFBQUssS0FBSztBQUNWLGFBQUssVUFBVTtBQUNmLGFBQUssT0FBTyxRQUFRO0FBQUEsTUFDdEI7QUFhQSxlQUFTLFlBQVksU0FBUyxPQUFPLElBQUksU0FBUyxNQUFNO0FBQ3RELFlBQUksT0FBTyxPQUFPLFlBQVk7QUFDNUIsZ0JBQU0sSUFBSSxVQUFVLGlDQUFpQztBQUFBLFFBQ3ZEO0FBRUEsWUFBSSxXQUFXLElBQUksR0FBRyxJQUFJLFdBQVcsU0FBUyxJQUFJLEdBQzlDLE1BQU0sU0FBUyxTQUFTLFFBQVE7QUFFcEMsWUFBSSxDQUFDLFFBQVEsUUFBUSxHQUFHLEVBQUcsU0FBUSxRQUFRLEdBQUcsSUFBSSxVQUFVLFFBQVE7QUFBQSxpQkFDM0QsQ0FBQyxRQUFRLFFBQVEsR0FBRyxFQUFFLEdBQUksU0FBUSxRQUFRLEdBQUcsRUFBRSxLQUFLLFFBQVE7QUFBQSxZQUNoRSxTQUFRLFFBQVEsR0FBRyxJQUFJLENBQUMsUUFBUSxRQUFRLEdBQUcsR0FBRyxRQUFRO0FBRTNELGVBQU87QUFBQSxNQUNUO0FBU0EsZUFBUyxXQUFXLFNBQVMsS0FBSztBQUNoQyxZQUFJLEVBQUUsUUFBUSxpQkFBaUIsRUFBRyxTQUFRLFVBQVUsSUFBSSxPQUFPO0FBQUEsWUFDMUQsUUFBTyxRQUFRLFFBQVEsR0FBRztBQUFBLE1BQ2pDO0FBU0EsZUFBU0EsZ0JBQWU7QUFDdEIsYUFBSyxVQUFVLElBQUksT0FBTztBQUMxQixhQUFLLGVBQWU7QUFBQSxNQUN0QjtBQVNBLE1BQUFBLGNBQWEsVUFBVSxhQUFhLFNBQVMsYUFBYTtBQUN4RCxZQUFJLFFBQVEsQ0FBQyxHQUNULFFBQ0E7QUFFSixZQUFJLEtBQUssaUJBQWlCLEVBQUcsUUFBTztBQUVwQyxhQUFLLFFBQVMsU0FBUyxLQUFLLFNBQVU7QUFDcEMsY0FBSSxJQUFJLEtBQUssUUFBUSxJQUFJLEVBQUcsT0FBTSxLQUFLLFNBQVMsS0FBSyxNQUFNLENBQUMsSUFBSSxJQUFJO0FBQUEsUUFDdEU7QUFFQSxZQUFJLE9BQU8sdUJBQXVCO0FBQ2hDLGlCQUFPLE1BQU0sT0FBTyxPQUFPLHNCQUFzQixNQUFNLENBQUM7QUFBQSxRQUMxRDtBQUVBLGVBQU87QUFBQSxNQUNUO0FBU0EsTUFBQUEsY0FBYSxVQUFVLFlBQVksU0FBUyxVQUFVLE9BQU87QUFDM0QsWUFBSSxNQUFNLFNBQVMsU0FBUyxRQUFRLE9BQ2hDLFdBQVcsS0FBSyxRQUFRLEdBQUc7QUFFL0IsWUFBSSxDQUFDLFNBQVUsUUFBTyxDQUFDO0FBQ3ZCLFlBQUksU0FBUyxHQUFJLFFBQU8sQ0FBQyxTQUFTLEVBQUU7QUFFcEMsaUJBQVMsSUFBSSxHQUFHLElBQUksU0FBUyxRQUFRLEtBQUssSUFBSSxNQUFNLENBQUMsR0FBRyxJQUFJLEdBQUcsS0FBSztBQUNsRSxhQUFHLENBQUMsSUFBSSxTQUFTLENBQUMsRUFBRTtBQUFBLFFBQ3RCO0FBRUEsZUFBTztBQUFBLE1BQ1Q7QUFTQSxNQUFBQSxjQUFhLFVBQVUsZ0JBQWdCLFNBQVMsY0FBYyxPQUFPO0FBQ25FLFlBQUksTUFBTSxTQUFTLFNBQVMsUUFBUSxPQUNoQyxZQUFZLEtBQUssUUFBUSxHQUFHO0FBRWhDLFlBQUksQ0FBQyxVQUFXLFFBQU87QUFDdkIsWUFBSSxVQUFVLEdBQUksUUFBTztBQUN6QixlQUFPLFVBQVU7QUFBQSxNQUNuQjtBQVNBLE1BQUFBLGNBQWEsVUFBVSxPQUFPLFNBQVMsS0FBSyxPQUFPLElBQUksSUFBSSxJQUFJLElBQUksSUFBSTtBQUNyRSxZQUFJLE1BQU0sU0FBUyxTQUFTLFFBQVE7QUFFcEMsWUFBSSxDQUFDLEtBQUssUUFBUSxHQUFHLEVBQUcsUUFBTztBQUUvQixZQUFJLFlBQVksS0FBSyxRQUFRLEdBQUcsR0FDNUIsTUFBTSxVQUFVLFFBQ2hCLE1BQ0E7QUFFSixZQUFJLFVBQVUsSUFBSTtBQUNoQixjQUFJLFVBQVUsS0FBTSxNQUFLLGVBQWUsT0FBTyxVQUFVLElBQUksUUFBVyxJQUFJO0FBRTVFLGtCQUFRLEtBQUs7QUFBQSxZQUNYLEtBQUs7QUFBRyxxQkFBTyxVQUFVLEdBQUcsS0FBSyxVQUFVLE9BQU8sR0FBRztBQUFBLFlBQ3JELEtBQUs7QUFBRyxxQkFBTyxVQUFVLEdBQUcsS0FBSyxVQUFVLFNBQVMsRUFBRSxHQUFHO0FBQUEsWUFDekQsS0FBSztBQUFHLHFCQUFPLFVBQVUsR0FBRyxLQUFLLFVBQVUsU0FBUyxJQUFJLEVBQUUsR0FBRztBQUFBLFlBQzdELEtBQUs7QUFBRyxxQkFBTyxVQUFVLEdBQUcsS0FBSyxVQUFVLFNBQVMsSUFBSSxJQUFJLEVBQUUsR0FBRztBQUFBLFlBQ2pFLEtBQUs7QUFBRyxxQkFBTyxVQUFVLEdBQUcsS0FBSyxVQUFVLFNBQVMsSUFBSSxJQUFJLElBQUksRUFBRSxHQUFHO0FBQUEsWUFDckUsS0FBSztBQUFHLHFCQUFPLFVBQVUsR0FBRyxLQUFLLFVBQVUsU0FBUyxJQUFJLElBQUksSUFBSSxJQUFJLEVBQUUsR0FBRztBQUFBLFVBQzNFO0FBRUEsZUFBSyxJQUFJLEdBQUcsT0FBTyxJQUFJLE1BQU0sTUFBSyxDQUFDLEdBQUcsSUFBSSxLQUFLLEtBQUs7QUFDbEQsaUJBQUssSUFBSSxDQUFDLElBQUksVUFBVSxDQUFDO0FBQUEsVUFDM0I7QUFFQSxvQkFBVSxHQUFHLE1BQU0sVUFBVSxTQUFTLElBQUk7QUFBQSxRQUM1QyxPQUFPO0FBQ0wsY0FBSSxTQUFTLFVBQVUsUUFDbkI7QUFFSixlQUFLLElBQUksR0FBRyxJQUFJLFFBQVEsS0FBSztBQUMzQixnQkFBSSxVQUFVLENBQUMsRUFBRSxLQUFNLE1BQUssZUFBZSxPQUFPLFVBQVUsQ0FBQyxFQUFFLElBQUksUUFBVyxJQUFJO0FBRWxGLG9CQUFRLEtBQUs7QUFBQSxjQUNYLEtBQUs7QUFBRywwQkFBVSxDQUFDLEVBQUUsR0FBRyxLQUFLLFVBQVUsQ0FBQyxFQUFFLE9BQU87QUFBRztBQUFBLGNBQ3BELEtBQUs7QUFBRywwQkFBVSxDQUFDLEVBQUUsR0FBRyxLQUFLLFVBQVUsQ0FBQyxFQUFFLFNBQVMsRUFBRTtBQUFHO0FBQUEsY0FDeEQsS0FBSztBQUFHLDBCQUFVLENBQUMsRUFBRSxHQUFHLEtBQUssVUFBVSxDQUFDLEVBQUUsU0FBUyxJQUFJLEVBQUU7QUFBRztBQUFBLGNBQzVELEtBQUs7QUFBRywwQkFBVSxDQUFDLEVBQUUsR0FBRyxLQUFLLFVBQVUsQ0FBQyxFQUFFLFNBQVMsSUFBSSxJQUFJLEVBQUU7QUFBRztBQUFBLGNBQ2hFO0FBQ0Usb0JBQUksQ0FBQyxLQUFNLE1BQUssSUFBSSxHQUFHLE9BQU8sSUFBSSxNQUFNLE1BQUssQ0FBQyxHQUFHLElBQUksS0FBSyxLQUFLO0FBQzdELHVCQUFLLElBQUksQ0FBQyxJQUFJLFVBQVUsQ0FBQztBQUFBLGdCQUMzQjtBQUVBLDBCQUFVLENBQUMsRUFBRSxHQUFHLE1BQU0sVUFBVSxDQUFDLEVBQUUsU0FBUyxJQUFJO0FBQUEsWUFDcEQ7QUFBQSxVQUNGO0FBQUEsUUFDRjtBQUVBLGVBQU87QUFBQSxNQUNUO0FBV0EsTUFBQUEsY0FBYSxVQUFVLEtBQUssU0FBUyxHQUFHLE9BQU8sSUFBSSxTQUFTO0FBQzFELGVBQU8sWUFBWSxNQUFNLE9BQU8sSUFBSSxTQUFTLEtBQUs7QUFBQSxNQUNwRDtBQVdBLE1BQUFBLGNBQWEsVUFBVSxPQUFPLFNBQVMsS0FBSyxPQUFPLElBQUksU0FBUztBQUM5RCxlQUFPLFlBQVksTUFBTSxPQUFPLElBQUksU0FBUyxJQUFJO0FBQUEsTUFDbkQ7QUFZQSxNQUFBQSxjQUFhLFVBQVUsaUJBQWlCLFNBQVMsZUFBZSxPQUFPLElBQUksU0FBUyxNQUFNO0FBQ3hGLFlBQUksTUFBTSxTQUFTLFNBQVMsUUFBUTtBQUVwQyxZQUFJLENBQUMsS0FBSyxRQUFRLEdBQUcsRUFBRyxRQUFPO0FBQy9CLFlBQUksQ0FBQyxJQUFJO0FBQ1AscUJBQVcsTUFBTSxHQUFHO0FBQ3BCLGlCQUFPO0FBQUEsUUFDVDtBQUVBLFlBQUksWUFBWSxLQUFLLFFBQVEsR0FBRztBQUVoQyxZQUFJLFVBQVUsSUFBSTtBQUNoQixjQUNFLFVBQVUsT0FBTyxPQUNoQixDQUFDLFFBQVEsVUFBVSxVQUNuQixDQUFDLFdBQVcsVUFBVSxZQUFZLFVBQ25DO0FBQ0EsdUJBQVcsTUFBTSxHQUFHO0FBQUEsVUFDdEI7QUFBQSxRQUNGLE9BQU87QUFDTCxtQkFBUyxJQUFJLEdBQUcsU0FBUyxDQUFDLEdBQUcsU0FBUyxVQUFVLFFBQVEsSUFBSSxRQUFRLEtBQUs7QUFDdkUsZ0JBQ0UsVUFBVSxDQUFDLEVBQUUsT0FBTyxNQUNuQixRQUFRLENBQUMsVUFBVSxDQUFDLEVBQUUsUUFDdEIsV0FBVyxVQUFVLENBQUMsRUFBRSxZQUFZLFNBQ3JDO0FBQ0EscUJBQU8sS0FBSyxVQUFVLENBQUMsQ0FBQztBQUFBLFlBQzFCO0FBQUEsVUFDRjtBQUtBLGNBQUksT0FBTyxPQUFRLE1BQUssUUFBUSxHQUFHLElBQUksT0FBTyxXQUFXLElBQUksT0FBTyxDQUFDLElBQUk7QUFBQSxjQUNwRSxZQUFXLE1BQU0sR0FBRztBQUFBLFFBQzNCO0FBRUEsZUFBTztBQUFBLE1BQ1Q7QUFTQSxNQUFBQSxjQUFhLFVBQVUscUJBQXFCLFNBQVMsbUJBQW1CLE9BQU87QUFDN0UsWUFBSTtBQUVKLFlBQUksT0FBTztBQUNULGdCQUFNLFNBQVMsU0FBUyxRQUFRO0FBQ2hDLGNBQUksS0FBSyxRQUFRLEdBQUcsRUFBRyxZQUFXLE1BQU0sR0FBRztBQUFBLFFBQzdDLE9BQU87QUFDTCxlQUFLLFVBQVUsSUFBSSxPQUFPO0FBQzFCLGVBQUssZUFBZTtBQUFBLFFBQ3RCO0FBRUEsZUFBTztBQUFBLE1BQ1Q7QUFLQSxNQUFBQSxjQUFhLFVBQVUsTUFBTUEsY0FBYSxVQUFVO0FBQ3BELE1BQUFBLGNBQWEsVUFBVSxjQUFjQSxjQUFhLFVBQVU7QUFLNUQsTUFBQUEsY0FBYSxXQUFXO0FBS3hCLE1BQUFBLGNBQWEsZUFBZUE7QUFLNUIsVUFBSSxnQkFBZ0IsT0FBTyxRQUFRO0FBQ2pDLGVBQU8sVUFBVUE7QUFBQSxNQUNuQjtBQUFBO0FBQUE7OztBQy9VQSxNQUFBQyxpQkFBbUI7OztBQ0FuQixzQkFBbUI7OztBQ0FuQixxQkFBeUI7QUFHekIsTUFBTyx3QkFBUSxhQUFBQzs7O0FDeURmLE1BQU0sMEJBQTBCO0FBR2hDLE1BQU0sbUJBQW1CLG9CQUFJLFFBQTJCO0FBRXhELFdBQVMsZ0JBQThDO0FBQ3JELFdBQVEsV0FBK0M7QUFBQSxFQUN6RDtBQUVBLFdBQVMsZ0JBQ1AsU0FDQSxJQUNZO0FBQ1osUUFBSSxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDakMsYUFBTyxRQUFRLE9BQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsSUFDM0Q7QUFDQSxXQUFPLElBQUksUUFBVyxDQUFDLFNBQVMsV0FBVztBQUN6QyxVQUFJLFVBQVU7QUFDZCxZQUFNLFFBQVEsV0FBVyxNQUFNO0FBQzdCLFlBQUksUUFBUztBQUNiLGtCQUFVO0FBQ1YseUJBQWlCLElBQUksT0FBTztBQUM1QixnQkFBUTtBQUFBLFVBQ047QUFBQSxRQUNGO0FBQ0EsZUFBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxNQUM1QyxHQUFHLHVCQUF1QjtBQUUxQixjQUFRLFFBQVEsRUFDYixLQUFLLEVBQUUsRUFDUDtBQUFBLFFBQ0MsQ0FBQyxVQUFVO0FBQ1QsdUJBQWEsS0FBSztBQUNsQixjQUFJLENBQUMsU0FBUztBQUNaLHNCQUFVO0FBQ1Ysb0JBQVEsS0FBSztBQUFBLFVBQ2Y7QUFBQSxRQUNGO0FBQUEsUUFDQSxDQUFDLFFBQVE7QUFDUCx1QkFBYSxLQUFLO0FBQ2xCLGNBQUksQ0FBQyxTQUFTO0FBQ1osc0JBQVU7QUFDVixtQkFBTyxHQUFHO0FBQUEsVUFDWjtBQUFBLFFBQ0Y7QUFBQSxNQUNGO0FBQUEsSUFDSixDQUFDO0FBQUEsRUFDSDtBQUVBLFdBQVMsaUJBQW9CLEtBQWEsY0FBb0I7QUFDNUQsUUFBSTtBQUNGLFlBQU0sTUFBTSxXQUFXLGNBQWMsUUFBUSxHQUFHO0FBQ2hELFVBQUksUUFBUSxRQUFRLFFBQVEsT0FBVyxRQUFPO0FBQzlDLGFBQU8sS0FBSyxNQUFNLEdBQUc7QUFBQSxJQUN2QixRQUFRO0FBQ04sYUFBTztBQUFBLElBQ1Q7QUFBQSxFQUNGO0FBRUEsV0FBUyxrQkFBa0IsS0FBYSxPQUFzQjtBQUM1RCxRQUFJO0FBQ0YsVUFBSSxVQUFVLFFBQVc7QUFDdkIsbUJBQVcsY0FBYyxXQUFXLEdBQUc7QUFDdkM7QUFBQSxNQUNGO0FBQ0EsWUFBTSxhQUFhLEtBQUssVUFBVSxLQUFLO0FBQ3ZDLFVBQUksZUFBZSxRQUFXO0FBQzVCLG1CQUFXLGNBQWMsUUFBUSxLQUFLLFVBQVU7QUFBQSxNQUNsRDtBQUFBLElBQ0YsUUFBUTtBQUFBLElBRVI7QUFBQSxFQUNGO0FBTUEsaUJBQXNCLFVBQWEsS0FBYSxjQUE2QjtBQUMzRSxVQUFNLFVBQVUsY0FBYyxHQUFHO0FBQ2pDLFFBQUksU0FBUyxLQUFLO0FBQ2hCLFVBQUk7QUFDRixjQUFNLFFBQVEsTUFBTTtBQUFBLFVBQWdCO0FBQUEsVUFBUyxNQUMzQyxRQUFRLElBQU8sS0FBSyxZQUFZO0FBQUEsUUFDbEM7QUFDQSxlQUFPLFVBQVUsUUFBUSxVQUFVLFNBQVksZUFBZTtBQUFBLE1BQ2hFLFFBQVE7QUFBQSxNQUVSO0FBQUEsSUFDRjtBQUNBLFdBQU8saUJBQWlCLEtBQUssWUFBWTtBQUFBLEVBQzNDO0FBTUEsaUJBQXNCLFVBQWEsS0FBYSxPQUFzQjtBQUNwRSxVQUFNLFVBQVUsY0FBYyxHQUFHO0FBQ2pDLFFBQUksU0FBUyxLQUFLO0FBQ2hCLFVBQUk7QUFDRixlQUFPLE1BQU0sZ0JBQWdCLFNBQVMsTUFBTSxRQUFRLElBQUksS0FBSyxLQUFLLENBQUM7QUFBQSxNQUNyRSxRQUFRO0FBQUEsTUFFUjtBQUFBLElBQ0Y7QUFDQSxzQkFBa0IsS0FBSyxLQUFLO0FBQzVCLFdBQU87QUFBQSxFQUNUOzs7QUMzSk8sTUFBTSxZQUFnRDtBQUFBLElBQzNELFVBQVU7QUFBQSxNQUNSLE1BQU07QUFBQSxNQUNOLE9BQU87QUFBQSxNQUNQLFFBQVE7QUFBQSxNQUNSLFVBQVU7QUFBQSxNQUNWLFVBQVU7QUFBQSxNQUNWLFdBQVc7QUFBQSxJQUNiO0FBQUEsSUFDQSxRQUFRO0FBQUEsTUFDTixNQUFNO0FBQUEsTUFDTixPQUFPO0FBQUEsTUFDUCxRQUFRO0FBQUEsTUFDUixVQUFVO0FBQUEsTUFDVixVQUFVO0FBQUEsTUFDVixXQUFXO0FBQUEsSUFDYjtBQUFBLElBQ0EsU0FBUztBQUFBLE1BQ1AsTUFBTTtBQUFBLE1BQ04sT0FBTztBQUFBLE1BQ1AsUUFBUTtBQUFBLE1BQ1IsVUFBVTtBQUFBLE1BQ1YsVUFBVTtBQUFBLE1BQ1YsV0FBVztBQUFBLElBQ2I7QUFBQSxFQUNGO0FBRU8sTUFBTSxpQkFBaUMsQ0FBQyxZQUFZLFVBQVUsU0FBUzs7O0FDdEN2RSxNQUFNLGNBQWM7QUFDcEIsTUFBTSxlQUFlO0FBRXJCLE1BQU0sU0FBcUI7QUFBQSxJQUNoQztBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sVUFBVTtBQUFBLE1BQ1YsV0FBVztBQUFBLE1BQ1gsV0FBVztBQUFBLE1BQ1gsV0FBVztBQUFBLE1BQ1gsMEJBQTBCO0FBQUEsTUFDMUIsVUFBVTtBQUFBLFFBQ1I7QUFBQSxVQUNFLE1BQU07QUFBQSxVQUNOLEdBQUc7QUFBQSxVQUNILEdBQUc7QUFBQSxVQUNILE9BQU87QUFBQSxVQUNQLFFBQVE7QUFBQSxVQUNSLElBQUk7QUFBQSxVQUNKLElBQUk7QUFBQSxRQUNOO0FBQUEsTUFDRjtBQUFBLE1BQ0EsY0FBYztBQUFBLFFBQ1osRUFBRSxHQUFHLEtBQUssR0FBRyxLQUFLLFFBQVEsSUFBSSxRQUFRLEdBQUc7QUFBQSxRQUN6QyxFQUFFLEdBQUcsS0FBSyxHQUFHLEtBQUssUUFBUSxJQUFJLFFBQVEsR0FBRztBQUFBLE1BQzNDO0FBQUEsTUFDQSxXQUFXO0FBQUEsUUFDVCxFQUFFLEdBQUcsS0FBSyxHQUFHLEtBQUssVUFBVSxZQUFZLFFBQVEsSUFBSSxZQUFZLElBQUk7QUFBQSxRQUNwRSxFQUFFLEdBQUcsS0FBSyxHQUFHLEtBQUssVUFBVSxVQUFVLFFBQVEsSUFBSSxZQUFZLElBQUk7QUFBQSxRQUNsRSxFQUFFLEdBQUcsTUFBTSxHQUFHLEtBQUssVUFBVSxZQUFZLFFBQVEsSUFBSSxZQUFZLElBQUk7QUFBQSxNQUN2RTtBQUFBLElBQ0Y7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixXQUFXO0FBQUEsTUFDWCxXQUFXO0FBQUEsTUFDWCxXQUFXO0FBQUEsTUFDWCwwQkFBMEI7QUFBQSxNQUMxQixVQUFVO0FBQUEsUUFDUjtBQUFBLFVBQ0UsTUFBTTtBQUFBLFVBQ04sR0FBRztBQUFBLFVBQ0gsR0FBRztBQUFBLFVBQ0gsT0FBTztBQUFBLFVBQ1AsUUFBUTtBQUFBLFVBQ1IsSUFBSTtBQUFBLFVBQ0osSUFBSTtBQUFBLFFBQ047QUFBQSxRQUNBO0FBQUEsVUFDRSxNQUFNO0FBQUEsVUFDTixHQUFHO0FBQUEsVUFDSCxHQUFHO0FBQUEsVUFDSCxPQUFPO0FBQUEsVUFDUCxRQUFRO0FBQUEsVUFDUixJQUFJO0FBQUEsVUFDSixJQUFJO0FBQUEsUUFDTjtBQUFBLE1BQ0Y7QUFBQSxNQUNBLGNBQWM7QUFBQSxRQUNaLEVBQUUsR0FBRyxLQUFLLEdBQUcsS0FBSyxRQUFRLElBQUksUUFBUSxHQUFHO0FBQUEsUUFDekMsRUFBRSxHQUFHLEtBQUssR0FBRyxLQUFLLFFBQVEsSUFBSSxRQUFRLEdBQUc7QUFBQSxRQUN6QyxFQUFFLEdBQUcsS0FBSyxHQUFHLEtBQUssUUFBUSxJQUFJLFFBQVEsR0FBRztBQUFBLE1BQzNDO0FBQUEsTUFDQSxXQUFXO0FBQUEsUUFDVCxFQUFFLEdBQUcsS0FBSyxHQUFHLEtBQUssVUFBVSxVQUFVLFFBQVEsSUFBSSxZQUFZLElBQUk7QUFBQSxRQUNsRSxFQUFFLEdBQUcsS0FBSyxHQUFHLEtBQUssVUFBVSxXQUFXLFFBQVEsSUFBSSxZQUFZLElBQUk7QUFBQSxRQUNuRSxFQUFFLEdBQUcsTUFBTSxHQUFHLEtBQUssVUFBVSxZQUFZLFFBQVEsSUFBSSxZQUFZLElBQUk7QUFBQSxRQUNyRSxFQUFFLEdBQUcsTUFBTSxHQUFHLEtBQUssVUFBVSxXQUFXLFFBQVEsSUFBSSxZQUFZLElBQUk7QUFBQSxNQUN0RTtBQUFBLElBQ0Y7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixXQUFXO0FBQUEsTUFDWCxXQUFXO0FBQUEsTUFDWCxXQUFXO0FBQUEsTUFDWCwwQkFBMEI7QUFBQSxNQUMxQixVQUFVO0FBQUEsUUFDUjtBQUFBLFVBQ0UsTUFBTTtBQUFBLFVBQ04sR0FBRztBQUFBLFVBQ0gsR0FBRztBQUFBLFVBQ0gsUUFBUTtBQUFBLFVBQ1IsT0FBTztBQUFBLFVBQ1AsTUFBTTtBQUFBLFFBQ1I7QUFBQSxRQUNBO0FBQUEsVUFDRSxNQUFNO0FBQUEsVUFDTixHQUFHO0FBQUEsVUFDSCxHQUFHO0FBQUEsVUFDSCxPQUFPO0FBQUEsVUFDUCxRQUFRO0FBQUEsVUFDUixJQUFJO0FBQUEsVUFDSixJQUFJO0FBQUEsUUFDTjtBQUFBLE1BQ0Y7QUFBQSxNQUNBLGNBQWM7QUFBQSxRQUNaLEVBQUUsR0FBRyxLQUFLLEdBQUcsS0FBSyxRQUFRLElBQUksUUFBUSxHQUFHO0FBQUEsUUFDekMsRUFBRSxHQUFHLEtBQUssR0FBRyxLQUFLLFFBQVEsSUFBSSxRQUFRLEdBQUc7QUFBQSxNQUMzQztBQUFBLE1BQ0EsV0FBVztBQUFBLFFBQ1QsRUFBRSxHQUFHLEtBQUssR0FBRyxLQUFLLFVBQVUsWUFBWSxRQUFRLElBQUksWUFBWSxJQUFJO0FBQUEsUUFDcEUsRUFBRSxHQUFHLEtBQUssR0FBRyxLQUFLLFVBQVUsV0FBVyxVQUFVLE1BQU0sUUFBUSxJQUFJLFlBQVksSUFBSTtBQUFBLFFBQ25GLEVBQUUsR0FBRyxNQUFNLEdBQUcsS0FBSyxVQUFVLFVBQVUsVUFBVSxNQUFNLFFBQVEsSUFBSSxZQUFZLElBQUk7QUFBQSxRQUNuRixFQUFFLEdBQUcsTUFBTSxHQUFHLEtBQUssVUFBVSxZQUFZLFFBQVEsSUFBSSxZQUFZLElBQUk7QUFBQSxRQUNyRSxFQUFFLEdBQUcsS0FBSyxHQUFHLEtBQUssVUFBVSxVQUFVLFFBQVEsSUFBSSxZQUFZLElBQUk7QUFBQSxNQUNwRTtBQUFBLElBQ0Y7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixXQUFXO0FBQUEsTUFDWCxXQUFXO0FBQUEsTUFDWCxXQUFXO0FBQUEsTUFDWCwwQkFBMEI7QUFBQSxNQUMxQixVQUFVO0FBQUEsUUFDUjtBQUFBLFVBQ0UsTUFBTTtBQUFBLFVBQ04sR0FBRztBQUFBLFVBQ0gsR0FBRztBQUFBLFVBQ0gsT0FBTztBQUFBLFVBQ1AsUUFBUTtBQUFBLFVBQ1IsSUFBSTtBQUFBLFVBQ0osSUFBSTtBQUFBLFFBQ047QUFBQSxRQUNBO0FBQUEsVUFDRSxNQUFNO0FBQUEsVUFDTixHQUFHO0FBQUEsVUFDSCxHQUFHO0FBQUEsVUFDSCxPQUFPO0FBQUEsVUFDUCxRQUFRO0FBQUEsVUFDUixJQUFJO0FBQUEsVUFDSixJQUFJO0FBQUEsUUFDTjtBQUFBLE1BQ0Y7QUFBQSxNQUNBLGNBQWM7QUFBQSxRQUNaLEVBQUUsR0FBRyxLQUFLLEdBQUcsS0FBSyxRQUFRLElBQUksUUFBUSxHQUFHO0FBQUEsUUFDekMsRUFBRSxHQUFHLEtBQUssR0FBRyxLQUFLLFFBQVEsSUFBSSxRQUFRLEdBQUc7QUFBQSxRQUN6QyxFQUFFLEdBQUcsS0FBSyxHQUFHLEtBQUssUUFBUSxJQUFJLFFBQVEsR0FBRztBQUFBLFFBQ3pDLEVBQUUsR0FBRyxLQUFLLEdBQUcsS0FBSyxRQUFRLElBQUksUUFBUSxHQUFHO0FBQUEsTUFDM0M7QUFBQSxNQUNBLFdBQVc7QUFBQSxRQUNULEVBQUUsR0FBRyxLQUFLLEdBQUcsS0FBSyxVQUFVLFlBQVksUUFBUSxJQUFJLFlBQVksSUFBSTtBQUFBLFFBQ3BFLEVBQUUsR0FBRyxLQUFLLEdBQUcsS0FBSyxVQUFVLFVBQVUsUUFBUSxJQUFJLFlBQVksSUFBSTtBQUFBLFFBQ2xFLEVBQUUsR0FBRyxLQUFLLEdBQUcsS0FBSyxVQUFVLFdBQVcsVUFBVSxNQUFNLFFBQVEsSUFBSSxZQUFZLElBQUk7QUFBQSxRQUNuRixFQUFFLEdBQUcsTUFBTSxHQUFHLEtBQUssVUFBVSxZQUFZLFFBQVEsSUFBSSxZQUFZLElBQUk7QUFBQSxRQUNyRSxFQUFFLEdBQUcsTUFBTSxHQUFHLEtBQUssVUFBVSxVQUFVLFVBQVUsTUFBTSxRQUFRLElBQUksWUFBWSxJQUFJO0FBQUEsUUFDbkYsRUFBRSxHQUFHLEtBQUssR0FBRyxLQUFLLFVBQVUsV0FBVyxRQUFRLElBQUksWUFBWSxJQUFJO0FBQUEsTUFDckU7QUFBQSxJQUNGO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sVUFBVTtBQUFBLE1BQ1YsV0FBVztBQUFBLE1BQ1gsV0FBVztBQUFBLE1BQ1gsV0FBVztBQUFBLE1BQ1gsMEJBQTBCO0FBQUEsTUFDMUIsVUFBVTtBQUFBLFFBQ1I7QUFBQSxVQUNFLE1BQU07QUFBQSxVQUNOLEdBQUc7QUFBQSxVQUNILEdBQUc7QUFBQSxVQUNILFFBQVE7QUFBQSxVQUNSLE9BQU87QUFBQSxVQUNQLE1BQU07QUFBQSxRQUNSO0FBQUEsUUFDQTtBQUFBLFVBQ0UsTUFBTTtBQUFBLFVBQ04sR0FBRztBQUFBLFVBQ0gsR0FBRztBQUFBLFVBQ0gsUUFBUTtBQUFBLFVBQ1IsT0FBTztBQUFBLFVBQ1AsTUFBTTtBQUFBLFFBQ1I7QUFBQSxRQUNBO0FBQUEsVUFDRSxNQUFNO0FBQUEsVUFDTixHQUFHO0FBQUEsVUFDSCxHQUFHO0FBQUEsVUFDSCxPQUFPO0FBQUEsVUFDUCxRQUFRO0FBQUEsVUFDUixJQUFJO0FBQUEsVUFDSixJQUFJO0FBQUEsUUFDTjtBQUFBLE1BQ0Y7QUFBQSxNQUNBLGNBQWM7QUFBQSxRQUNaLEVBQUUsR0FBRyxLQUFLLEdBQUcsS0FBSyxRQUFRLElBQUksUUFBUSxHQUFHO0FBQUEsUUFDekMsRUFBRSxHQUFHLEtBQUssR0FBRyxLQUFLLFFBQVEsSUFBSSxRQUFRLEdBQUc7QUFBQSxRQUN6QyxFQUFFLEdBQUcsS0FBSyxHQUFHLEtBQUssUUFBUSxJQUFJLFFBQVEsR0FBRztBQUFBLE1BQzNDO0FBQUEsTUFDQSxXQUFXO0FBQUEsUUFDVCxFQUFFLEdBQUcsS0FBSyxHQUFHLEtBQUssVUFBVSxZQUFZLFFBQVEsSUFBSSxZQUFZLElBQUk7QUFBQSxRQUNwRSxFQUFFLEdBQUcsS0FBSyxHQUFHLEtBQUssVUFBVSxVQUFVLFVBQVUsTUFBTSxRQUFRLElBQUksWUFBWSxJQUFJO0FBQUEsUUFDbEYsRUFBRSxHQUFHLEtBQUssR0FBRyxLQUFLLFVBQVUsV0FBVyxRQUFRLElBQUksWUFBWSxJQUFJO0FBQUEsUUFDbkUsRUFBRSxHQUFHLE1BQU0sR0FBRyxLQUFLLFVBQVUsWUFBWSxVQUFVLE1BQU0sUUFBUSxJQUFJLFlBQVksSUFBSTtBQUFBLFFBQ3JGLEVBQUUsR0FBRyxNQUFNLEdBQUcsS0FBSyxVQUFVLFVBQVUsUUFBUSxJQUFJLFlBQVksSUFBSTtBQUFBLFFBQ25FLEVBQUUsR0FBRyxNQUFNLEdBQUcsS0FBSyxVQUFVLFdBQVcsVUFBVSxNQUFNLFFBQVEsSUFBSSxZQUFZLElBQUk7QUFBQSxRQUNwRixFQUFFLEdBQUcsS0FBSyxHQUFHLEtBQUssVUFBVSxZQUFZLFFBQVEsSUFBSSxZQUFZLElBQUk7QUFBQSxNQUN0RTtBQUFBLElBQ0Y7QUFBQSxFQUNGOzs7QUM1TU8sTUFBTSxnQkFBZ0I7QUFDdEIsTUFBTSxhQUFhO0FBQ25CLE1BQU0sbUJBQW1CO0FBQ3pCLE1BQU0sbUJBQW1CO0FBV3pCLFdBQVMsbUJBQW1CLEdBQVcsR0FBVyxVQUErQjtBQUN0RixRQUFJLEtBQUs7QUFDVCxRQUFJLEtBQUs7QUFFVCxhQUFTLElBQUksR0FBRyxJQUFJLFNBQVMsUUFBUSxLQUFLO0FBQ3hDLFlBQU0sSUFBSSxTQUFTLENBQUM7QUFDcEIsVUFBSSxFQUFFLFNBQVMsVUFBVTtBQUN2QixjQUFNLFFBQVEsRUFBRSxRQUFRO0FBQ3hCLGNBQU0sUUFBUSxFQUFFLFNBQVM7QUFDekIsY0FBTSxLQUFLLEtBQUssSUFBSSxJQUFJLEVBQUUsQ0FBQztBQUMzQixjQUFNLEtBQUssS0FBSyxJQUFJLElBQUksRUFBRSxDQUFDO0FBQzNCLFlBQUksTUFBTSxTQUFTLE1BQU0sT0FBTztBQUU5QixnQkFBTSxLQUFLLEtBQUssUUFBUSxPQUFPLEtBQUssSUFBSSxHQUFHLEtBQUssS0FBSyxRQUFRLFNBQVMsUUFBUSxLQUFLLElBQUk7QUFDdkYsZ0JBQU0sS0FBSyxLQUFLLFFBQVEsT0FBTyxLQUFLLElBQUksR0FBRyxLQUFLLEtBQUssUUFBUSxTQUFTLFFBQVEsS0FBSyxJQUFJO0FBQ3ZGLGdCQUFNLFNBQVMsS0FBSztBQUNwQixnQkFBTSxFQUFFLEtBQUs7QUFDYixnQkFBTSxFQUFFLEtBQUs7QUFBQSxRQUNmO0FBQUEsTUFDRixPQUFPO0FBQ0wsY0FBTSxLQUFLLElBQUksRUFBRTtBQUNqQixjQUFNLEtBQUssSUFBSSxFQUFFO0FBQ2pCLGNBQU0sU0FBUyxLQUFLLEtBQUssS0FBSztBQUM5QixZQUFJLFNBQVMsRUFBRSxTQUFTLEVBQUUsVUFBVSxTQUFTLEdBQUc7QUFDOUMsZ0JBQU0sT0FBTyxLQUFLLEtBQUssTUFBTTtBQUM3QixnQkFBTSxPQUFPLElBQUksT0FBTyxFQUFFO0FBQzFCLGdCQUFNLFNBQVMsT0FBTyxPQUFPO0FBRTdCLGdCQUFNLEtBQUssQ0FBQyxLQUFLO0FBQ2pCLGdCQUFNLEtBQUssS0FBSztBQUNoQixnQkFBTSxLQUFLLEVBQUUsUUFBUSxTQUFVLEtBQUssT0FBUSxFQUFFLE9BQU87QUFDckQsZ0JBQU0sS0FBSyxFQUFFLFFBQVEsU0FBVSxLQUFLLE9BQVEsRUFBRSxPQUFPO0FBQUEsUUFDdkQ7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUVBLFdBQU8sRUFBRSxHQUFHLElBQUksR0FBRyxHQUFHO0FBQUEsRUFDeEI7QUFLTyxXQUFTLG9CQUNkLEtBQ0EsS0FDQSxJQUNBLFVBQ1M7QUFDVCxVQUFNLFFBQVEsbUJBQW1CLElBQUksR0FBRyxJQUFJLEdBQUcsUUFBUTtBQUN2RCxVQUFNLFVBQVUsS0FBSyxJQUFJLEdBQUcsSUFBSSxhQUFhLEVBQUU7QUFDL0MsUUFBSSxLQUFLLElBQUksSUFBSSxNQUFNLElBQUksTUFBTTtBQUNqQyxRQUFJLEtBQUssSUFBSSxJQUFJLE1BQU0sSUFBSSxNQUFNO0FBQ2pDLFFBQUksS0FBSyxJQUFJLElBQUk7QUFDakIsUUFBSSxLQUFLLElBQUksSUFBSTtBQUVqQixRQUFJLFVBQVU7QUFDZCxVQUFNLE1BQU07QUFDWixRQUFJLElBQUksSUFBSSxLQUFLO0FBQ2YsVUFBSSxJQUFJO0FBQ1IsVUFBSSxJQUFJLEtBQUssSUFBSSxJQUFJLENBQUMsSUFBSTtBQUMxQixnQkFBVTtBQUFBLElBQ1osV0FBVyxJQUFJLElBQUksZUFBZSxLQUFLO0FBQ3JDLFVBQUksSUFBSSxlQUFlO0FBQ3ZCLFVBQUksSUFBSSxDQUFDLEtBQUssSUFBSSxJQUFJLENBQUMsSUFBSTtBQUMzQixnQkFBVTtBQUFBLElBQ1o7QUFDQSxRQUFJLElBQUksSUFBSSxjQUFjLEtBQUs7QUFDN0IsVUFBSSxJQUFJLGNBQWM7QUFDdEIsVUFBSSxJQUFJLENBQUMsS0FBSyxJQUFJLElBQUksQ0FBQyxJQUFJO0FBQzNCLGdCQUFVO0FBQUEsSUFDWixXQUFXLElBQUksSUFBSSxLQUFLO0FBQ3RCLFVBQUksSUFBSTtBQUNSLFVBQUksSUFBSSxLQUFLLElBQUksSUFBSSxDQUFDLElBQUk7QUFDMUIsZ0JBQVU7QUFBQSxJQUNaO0FBQ0EsV0FBTztBQUFBLEVBQ1Q7QUFLTyxXQUFTLG1CQUNkLFFBQ0EsUUFDQSxJQUNBLElBQ0EsVUFDQSxlQUEyRCxDQUFDLEdBQzVELFFBQVEsSUFDUixTQUFTLE9BQ0Q7QUFDUixVQUFNLE1BQWMsQ0FBQztBQUNyQixVQUFNLE1BQU0sRUFBRSxHQUFHLFFBQVEsR0FBRyxPQUFPO0FBQ25DLFVBQU0sTUFBTSxFQUFFLEdBQUcsSUFBSSxHQUFHLEdBQUc7QUFFM0IsYUFBUyxJQUFJLEdBQUcsSUFBSSxPQUFPLEtBQUs7QUFDOUIsMEJBQW9CLEtBQUssS0FBSyxRQUFRLFFBQVE7QUFDOUMsZUFBUyxJQUFJLEdBQUcsSUFBSSxhQUFhLFFBQVEsS0FBSztBQUM1QyxjQUFNLE9BQU8sYUFBYSxDQUFDO0FBQzNCLGNBQU0sS0FBSyxJQUFJLElBQUksS0FBSztBQUN4QixjQUFNLEtBQUssSUFBSSxJQUFJLEtBQUs7QUFDeEIsY0FBTSxVQUFVLEtBQUssU0FBUztBQUM5QixjQUFNLFNBQVMsS0FBSyxLQUFLLEtBQUs7QUFDOUIsWUFBSSxTQUFTLFVBQVUsV0FBVyxTQUFTLE1BQU07QUFDL0MsZ0JBQU0sT0FBTyxLQUFLLEtBQUssTUFBTTtBQUM3QixnQkFBTSxLQUFLLEtBQUs7QUFDaEIsZ0JBQU0sS0FBSyxLQUFLO0FBQ2hCLGNBQUksSUFBSSxLQUFLLElBQUksTUFBTSxVQUFVO0FBQ2pDLGNBQUksSUFBSSxLQUFLLElBQUksTUFBTSxVQUFVO0FBQ2pDLGdCQUFNLE1BQU0sSUFBSSxJQUFJLEtBQUssSUFBSSxJQUFJO0FBQ2pDLGNBQUksTUFBTSxHQUFHO0FBQ1gsZ0JBQUksS0FBSyxJQUFJLElBQUksSUFBSSxNQUFNLE1BQU07QUFDakMsZ0JBQUksS0FBSyxJQUFJLElBQUksSUFBSSxNQUFNLE1BQU07QUFBQSxVQUNuQztBQUFBLFFBQ0Y7QUFBQSxNQUNGO0FBQ0EsVUFBSSxLQUFLLEVBQUUsR0FBRyxJQUFJLEdBQUcsR0FBRyxJQUFJLEVBQUUsQ0FBQztBQUFBLElBQ2pDO0FBQ0EsV0FBTztBQUFBLEVBQ1Q7OztBQ3hEQSxXQUFTLFFBQVEsR0FBbUI7QUFDbEMsV0FBTyxPQUFPLFNBQVMsQ0FBQyxJQUFJLEtBQUssSUFBSSxHQUFHLEtBQUssSUFBSSxHQUFHLENBQUMsQ0FBQyxJQUFJO0FBQUEsRUFDNUQ7QUFFQSxpQkFBZSxjQUFjLEtBQXNDO0FBQ2pFLFVBQU0sTUFBTSxNQUFNLFVBQTBCLEtBQUssSUFBSTtBQUNyRCxXQUFPLE9BQU8sUUFBUSxZQUFZLE1BQU07QUFBQSxFQUMxQztBQUVBLFdBQVMsZUFBZSxLQUFhLE9BQXNCO0FBQ3pELFNBQUssVUFBVSxLQUFLLEtBQUs7QUFBQSxFQUMzQjtBQUdPLFdBQVMsWUFBWSxVQUF3QixDQUFDLEdBQWlCO0FBQ3BFLFFBQUksWUFBWSxRQUFRLFFBQVEsYUFBYSxHQUFHO0FBQ2hELFFBQUksWUFBWSxRQUFRLFFBQVEsYUFBYSxHQUFHO0FBQ2hELFFBQUksUUFBUSxRQUFRLFFBQVEsU0FBUyxLQUFLO0FBQzFDLFVBQU0saUJBQWlCLFFBQVE7QUFDL0IsVUFBTSxxQkFBcUIsS0FBSyxJQUFJLEdBQUcsUUFBUSxzQkFBc0IsRUFBRTtBQUN2RSxVQUFNLE1BQU0sUUFBUSxRQUFRLE1BQU0sWUFBWSxJQUFJO0FBRWxELFFBQUksTUFBMkI7QUFDL0IsUUFBSSxhQUE4QjtBQUNsQyxRQUFJLFVBQTJCO0FBQy9CLFFBQUksVUFBMkI7QUFDL0IsUUFBSSxXQUFXO0FBQ2YsUUFBSSxvQkFBb0I7QUFFeEIsVUFBTSxXQUFXLG9CQUFJLElBQXlCO0FBQzlDLFVBQU0sVUFBVSxvQkFBSSxJQUF5QjtBQUM3QyxVQUFNLGVBQWUsb0JBQUksSUFBMkI7QUFDcEQsVUFBTSxpQkFBaUIsb0JBQUksSUFBWTtBQUN2QyxVQUFNLGlCQUFpQixvQkFBSSxJQUF5QztBQUNwRSxVQUFNLFlBQVksb0JBQUksSUFBb0I7QUFFMUMsUUFBSSxhQUlPO0FBQ1gsUUFBSSxhQUF5RDtBQUM3RCxRQUFJLGdCQUErQjtBQUNuQyxRQUFJLGdCQUFnQjtBQUVwQixRQUFJLGdCQUFnQjtBQUNsQixXQUFLLGNBQWMsY0FBYyxFQUFFLEtBQUssQ0FBQyxVQUFVO0FBQ2pELFlBQUksQ0FBQyxZQUFZLENBQUMscUJBQXFCLFVBQVUsTUFBTTtBQUNyRCxrQkFBUTtBQUNSLG9CQUFVO0FBQUEsUUFDWjtBQUFBLE1BQ0YsQ0FBQztBQUFBLElBQ0g7QUFFQSxhQUFTLFlBQWtCO0FBQ3pCLFVBQUksV0FBWSxZQUFXLEtBQUssUUFBUSxRQUFRLElBQUk7QUFDcEQsVUFBSSxRQUFTLFNBQVEsS0FBSyxRQUFRO0FBQ2xDLFVBQUksUUFBUyxTQUFRLEtBQUssUUFBUTtBQUFBLElBQ3BDO0FBRUEsYUFBUyxnQkFBcUM7QUFDNUMsVUFBSSxTQUFVLFFBQU87QUFDckIsVUFBSSxJQUFLLFFBQU87QUFDaEIsWUFBTSxPQUNKLFFBQVEsa0JBQ1AsTUFBTTtBQUNMLGNBQU0sV0FDSixXQUFXLGdCQUNWLFdBQ0U7QUFDTCxZQUFJLENBQUMsU0FBVSxPQUFNLElBQUksTUFBTSwwQkFBMEI7QUFDekQsZUFBTyxJQUFJLFNBQVM7QUFBQSxNQUN0QjtBQUNGLFVBQUk7QUFDRixjQUFNLEtBQUs7QUFDWCxxQkFBYSxJQUFJLFdBQVc7QUFDNUIsa0JBQVUsSUFBSSxXQUFXO0FBQ3pCLGtCQUFVLElBQUksV0FBVztBQUN6QixnQkFBUSxRQUFRLFVBQVU7QUFDMUIsZ0JBQVEsUUFBUSxVQUFVO0FBQzFCLG1CQUFXLFFBQVEsSUFBSSxXQUFXO0FBQ2xDLGtCQUFVO0FBQ1YsZUFBTztBQUFBLE1BQ1QsUUFBUTtBQUNOLGNBQU07QUFDTixlQUFPO0FBQUEsTUFDVDtBQUFBLElBQ0Y7QUFFQSxtQkFBZSxXQUFXLEtBQWdEO0FBQ3hFLFVBQUk7QUFFRixjQUFNLE1BQU0sTUFBTSxNQUFNLE9BQU8sR0FBRyxDQUFDO0FBQ25DLFlBQUksQ0FBQyxJQUFJLEdBQUksUUFBTztBQUNwQixlQUFPLE1BQU0sSUFBSSxZQUFZO0FBQUEsTUFDL0IsUUFBUTtBQUNOLGVBQU87QUFBQSxNQUNUO0FBQUEsSUFDRjtBQUVBLG1CQUFlLGNBQWMsVUFBK0M7QUFDMUUsVUFBSSxTQUFVLFFBQU87QUFDckIsWUFBTSxTQUFTLFFBQVEsSUFBSSxRQUFRO0FBQ25DLFVBQUksT0FBUSxRQUFPO0FBQ25CLFlBQU0sV0FBVyxlQUFlLElBQUksUUFBUTtBQUM1QyxVQUFJLFNBQVUsUUFBTztBQUVyQixZQUFNLFFBQVEsWUFBWTtBQUN4QixZQUFJO0FBQ0YsZ0JBQU0sY0FBYyxhQUFhLElBQUksUUFBUTtBQUM3QyxjQUFJLGFBQWE7QUFDZixrQkFBTTtBQUNOLGdCQUFJLFNBQVUsUUFBTztBQUNyQixrQkFBTSxZQUFZLFFBQVEsSUFBSSxRQUFRO0FBQ3RDLGdCQUFJLFVBQVcsUUFBTztBQUFBLFVBQ3hCO0FBQ0EsZ0JBQU0sV0FBVyxjQUFjO0FBQy9CLGNBQUksQ0FBQyxTQUFVLFFBQU87QUFDdEIsY0FBSSxRQUFRLFNBQVMsSUFBSSxRQUFRO0FBQ2pDLGNBQUksQ0FBQyxPQUFPO0FBQ1YsZ0JBQUksZUFBZSxJQUFJLFFBQVEsRUFBRyxRQUFPO0FBQ3pDLGtCQUFNLFVBQVUsTUFBTSxXQUFXLFFBQVE7QUFDekMsZ0JBQUksQ0FBQyxXQUFXLFNBQVUsUUFBTztBQUNqQyxvQkFBUTtBQUFBLFVBQ1Y7QUFFQSxnQkFBTSxNQUFNLE1BQU0sU0FBUyxnQkFBZ0IsTUFBTSxNQUFNLENBQUMsQ0FBQztBQUN6RCxjQUFJLFNBQVUsUUFBTztBQUNyQixtQkFBUyxPQUFPLFFBQVE7QUFDeEIsa0JBQVEsSUFBSSxVQUFVLEdBQUc7QUFDekIsaUJBQU87QUFBQSxRQUNULFFBQVE7QUFDTixtQkFBUyxPQUFPLFFBQVE7QUFDeEIsaUJBQU87QUFBQSxRQUNULFVBQUU7QUFDQSx5QkFBZSxPQUFPLFFBQVE7QUFBQSxRQUNoQztBQUFBLE1BQ0YsR0FBRztBQUNILHFCQUFlLElBQUksVUFBVSxJQUFJO0FBQ2pDLGFBQU87QUFBQSxJQUNUO0FBRUEsYUFBUyxRQUFRLFNBQVMsR0FBUztBQUNqQztBQUNBLG1CQUFhO0FBQ2Isc0JBQWdCO0FBQ2hCLFVBQUksQ0FBQyxXQUFZO0FBQ2pCLFlBQU0sU0FBUztBQUNmLG1CQUFhO0FBQ2IsVUFBSTtBQUNGLFlBQUksU0FBUyxLQUFLLE9BQU8sT0FBTyxLQUFLLEtBQUsseUJBQXlCO0FBQ2pFLGdCQUFNLElBQUksSUFBSTtBQUNkLGlCQUFPLEtBQUssS0FBSyx3QkFBd0IsQ0FBQztBQUMxQyxpQkFBTyxLQUFLLEtBQUssaUJBQWlCLE9BQU8sS0FBSyxLQUFLLE9BQU8sQ0FBQztBQUMzRCxpQkFBTyxLQUFLLEtBQUssd0JBQXdCLEdBQUcsSUFBSSxTQUFTLEdBQUk7QUFDN0QsaUJBQU8sT0FBTyxLQUFLLElBQUksU0FBUyxHQUFJO0FBQUEsUUFDdEMsT0FBTztBQUNMLGlCQUFPLE9BQU8sS0FBSztBQUFBLFFBQ3JCO0FBQUEsTUFDRixRQUFRO0FBQUEsTUFFUjtBQUFBLElBQ0Y7QUFFQSxhQUFTLFlBQVksS0FBYSxNQUFzQixLQUFtQjtBQUN6RSxzQkFBZ0I7QUFDaEIsV0FBSyxjQUFjLEdBQUcsRUFBRSxLQUFLLENBQUMsV0FBVztBQUN2QyxZQUFJLFFBQVEsaUJBQWlCLGtCQUFrQixLQUFLO0FBQ2xELDBCQUFnQjtBQUFBLFFBQ2xCO0FBQ0EsWUFBSSxZQUFZLFFBQVEsaUJBQWlCLENBQUMsVUFBVSxDQUFDLE9BQU8sQ0FBQyxTQUFTO0FBQ3BFO0FBQUEsUUFDRjtBQUNBLFlBQUksSUFBSSxVQUFVLGFBQWE7QUFDN0IsdUJBQWEsRUFBQyxLQUFLLEtBQUk7QUFDdkI7QUFBQSxRQUNGO0FBQ0EsY0FBTSxTQUFTLElBQUksbUJBQW1CO0FBQ3RDLGNBQU0sT0FBTyxJQUFJLFdBQVc7QUFDNUIsY0FBTSxZQUFZLFFBQVEsS0FBSyxVQUFVLENBQUM7QUFDMUMsZUFBTyxTQUFTO0FBQ2hCLGVBQU8sT0FBTyxLQUFLLFFBQVE7QUFDM0IsZUFBTyxRQUFRLElBQUk7QUFDbkIsYUFBSyxRQUFRLE9BQU87QUFDcEIsY0FBTSxTQUFTLEtBQUssSUFBSSxHQUFHLEtBQUssVUFBVSxDQUFDO0FBQzNDLFlBQUksU0FBUyxLQUFLLEtBQUssS0FBSyx5QkFBeUI7QUFDbkQsZ0JBQU0sSUFBSSxJQUFJO0FBQ2QsZUFBSyxLQUFLLGlCQUFpQixHQUFHLENBQUM7QUFDL0IsZUFBSyxLQUFLLHdCQUF3QixXQUFXLElBQUksU0FBUyxHQUFJO0FBQUEsUUFDaEUsT0FBTztBQUNMLGVBQUssS0FBSyxRQUFRO0FBQUEsUUFDcEI7QUFDQSxlQUFPLFVBQVUsTUFBTTtBQUNyQixjQUFJLFlBQVksV0FBVyxRQUFRO0FBQ2pDLHlCQUFhO0FBQUEsVUFDZjtBQUFBLFFBQ0Y7QUFDQSxlQUFPLE1BQU07QUFDYixxQkFBYSxFQUFDLEtBQUssUUFBUSxLQUFJO0FBQUEsTUFDakMsQ0FBQztBQUFBLElBQ0g7QUFFQSxhQUFTLFFBQVEsVUFBa0IsT0FBdUIsQ0FBQyxHQUFTO0FBQ2xFLFVBQUksU0FBVTtBQUNkLFVBQUksWUFBWSxRQUFRLFlBQVksa0JBQWtCLFNBQVU7QUFDaEUsY0FBUSxLQUFLLFVBQVUsQ0FBQztBQUN4QixZQUFNLE1BQU0sRUFBRTtBQUNkLFlBQU0sV0FBVyxjQUFjO0FBQy9CLFVBQUksQ0FBQyxZQUFZLFNBQVMsVUFBVSxhQUFhO0FBQy9DLHFCQUFhLEVBQUMsS0FBSyxVQUFVLEtBQUk7QUFDakM7QUFBQSxNQUNGO0FBQ0Esa0JBQVksVUFBVSxNQUFNLEdBQUc7QUFBQSxJQUNqQztBQUVBLG1CQUFlLFNBQXdCO0FBQ3JDLFVBQUksU0FBVTtBQUNkLFlBQU0sV0FBVyxjQUFjO0FBQy9CLFVBQUksQ0FBQyxTQUFVO0FBQ2YsVUFBSSxTQUFTLFVBQVUsYUFBYTtBQUNsQyxZQUFJO0FBQ0YsZ0JBQU0sU0FBUyxPQUFPO0FBQUEsUUFDeEIsUUFBUTtBQUNOO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFDQSxVQUFJLFNBQVMsVUFBVSxXQUFXO0FBQ2hDLGNBQU0sTUFBTTtBQUNaLFlBQUksY0FBYyxDQUFDLFVBQVU7QUFDM0IsZ0JBQU0sRUFBQyxLQUFLLEtBQUksSUFBSTtBQUNwQix1QkFBYTtBQUNiLHNCQUFZLEtBQUssTUFBTSxhQUFhO0FBQUEsUUFDdEM7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUVBLFVBQU0sUUFBUSxJQUFJLGdCQUFnQjtBQUNsQyxVQUFNLE1BQU8sV0FBaUM7QUFDOUMsUUFBSSxLQUFLLGtCQUFrQjtBQUN6QixZQUFNLFlBQVksTUFBTTtBQUN0QixhQUFLLE9BQU87QUFBQSxNQUNkO0FBQ0EsVUFBSSxpQkFBaUIsZUFBZSxXQUFXLEVBQUMsUUFBUSxNQUFNLE9BQU0sQ0FBQztBQUNyRSxVQUFJLGlCQUFpQixXQUFXLFdBQVcsRUFBQyxRQUFRLE1BQU0sT0FBTSxDQUFDO0FBQUEsSUFDbkU7QUFFQSxXQUFPO0FBQUEsTUFDTCxJQUFJLFVBQVU7QUFDWixlQUFPO0FBQUEsTUFDVDtBQUFBLE1BQ0EsSUFBSSxVQUFVO0FBQ1osZUFBTztBQUFBLE1BQ1Q7QUFBQSxNQUNBLElBQUksVUFBVTtBQUNaLGVBQU87QUFBQSxNQUNUO0FBQUEsTUFDQTtBQUFBLE1BQ0EsTUFBTSxLQUFLLFFBQVE7QUFDakIsWUFBSSxTQUFVLFFBQU8sRUFBQyxRQUFRLENBQUMsR0FBRyxRQUFRLE9BQU8sS0FBSyxNQUFNLEVBQUM7QUFDN0QsY0FBTSxTQUFtQixDQUFDO0FBQzFCLGNBQU0sU0FBbUIsQ0FBQztBQUMxQixjQUFNLFFBQVE7QUFBQSxVQUNaLE9BQU8sUUFBUSxNQUFNLEVBQUUsSUFBSSxDQUFDLENBQUMsS0FBSyxHQUFHLE1BQU07QUFDekMsMkJBQWUsSUFBSSxHQUFHO0FBQ3RCLGtCQUFNLFFBQVEsWUFBWTtBQUN4QixvQkFBTSxRQUFRLE1BQU0sV0FBVyxHQUFHO0FBQ2xDLGtCQUFJLENBQUMsU0FBUyxVQUFVO0FBQ3RCLHVCQUFPLEtBQUssR0FBRztBQUNmO0FBQUEsY0FDRjtBQUNBLGtCQUFJLEtBQUs7QUFDUCxvQkFBSTtBQUNGLHdCQUFNLE1BQU0sTUFBTSxJQUFJLGdCQUFnQixNQUFNLE1BQU0sQ0FBQyxDQUFDO0FBQ3BELHNCQUFJLFVBQVU7QUFDWiwyQkFBTyxLQUFLLEdBQUc7QUFDZjtBQUFBLGtCQUNGO0FBQ0EsMEJBQVEsSUFBSSxLQUFLLEdBQUc7QUFDcEIseUJBQU8sS0FBSyxHQUFHO0FBQ2Y7QUFBQSxnQkFDRixRQUFRO0FBQ04seUJBQU8sS0FBSyxHQUFHO0FBQ2Y7QUFBQSxnQkFDRjtBQUFBLGNBQ0Y7QUFDQSx1QkFBUyxJQUFJLEtBQUssS0FBSztBQUN2QixxQkFBTyxLQUFLLEdBQUc7QUFBQSxZQUNqQixHQUFHO0FBQ0gsa0JBQU0sVUFBVSxLQUFLLFFBQVEsTUFBTTtBQUNqQyxrQkFBSSxhQUFhLElBQUksR0FBRyxNQUFNLFNBQVM7QUFDckMsNkJBQWEsT0FBTyxHQUFHO0FBQUEsY0FDekI7QUFBQSxZQUNGLENBQUM7QUFDRCx5QkFBYSxJQUFJLEtBQUssT0FBTztBQUM3QixtQkFBTztBQUFBLFVBQ1QsQ0FBQztBQUFBLFFBQ0g7QUFDQSxlQUFPLEVBQUMsUUFBUSxPQUFNO0FBQUEsTUFDeEI7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLE1BQ0EsUUFBUSxVQUFVLE9BQU8sQ0FBQyxHQUFHO0FBQzNCLFlBQUksWUFBWSxNQUFPO0FBQ3ZCLGNBQU0sV0FBVyxjQUFjO0FBQy9CLFlBQUksQ0FBQyxZQUFZLFNBQVMsVUFBVSxlQUFlLENBQUMsUUFBUztBQUM3RCxjQUFNLFNBQVMsS0FBSyxZQUFZO0FBQ2hDLGNBQU0sSUFBSSxJQUFJO0FBQ2QsY0FBTSxPQUFPLFVBQVUsSUFBSSxRQUFRO0FBQ25DLFlBQUksU0FBUyxLQUFLLFNBQVMsVUFBYSxJQUFJLE9BQU8sT0FBUTtBQUMzRCxrQkFBVSxJQUFJLFVBQVUsQ0FBQztBQUV6QixhQUFLLGNBQWMsUUFBUSxFQUFFLEtBQUssQ0FBQyxXQUFXO0FBQzVDLGNBQUksWUFBWSxTQUFTLENBQUMsVUFBVSxDQUFDLE9BQU8sQ0FBQyxRQUFTO0FBQ3RELGdCQUFNLFNBQVMsSUFBSSxtQkFBbUI7QUFDdEMsZ0JBQU0sT0FBTyxJQUFJLFdBQVc7QUFDNUIsaUJBQU8sU0FBUztBQUNoQixnQkFBTSxXQUFXLEtBQUssUUFBUTtBQUM5QixnQkFBTSxTQUFTLEtBQUssVUFBVTtBQUM5QixjQUFJLE9BQU8sY0FBYztBQUN2QixtQkFBTyxhQUFhLFFBQ2xCLFNBQVMsSUFDTCxLQUFLLElBQUksTUFBTSxZQUFZLEtBQUssT0FBTyxJQUFJLElBQUksS0FBSyxNQUFNLElBQzFEO0FBQUEsVUFDUjtBQUNBLGVBQUssS0FBSyxRQUFRLFFBQVEsS0FBSyxVQUFVLENBQUM7QUFDMUMsaUJBQU8sUUFBUSxJQUFJO0FBQ25CLGVBQUssUUFBUSxPQUFPO0FBQ3BCLGlCQUFPLE1BQU07QUFBQSxRQUNmLENBQUM7QUFBQSxNQUNIO0FBQUEsTUFDQSxTQUFTLE1BQU07QUFDYiw0QkFBb0I7QUFDcEIsZ0JBQVEsUUFBUSxJQUFJO0FBQ3BCLGtCQUFVO0FBQ1YsWUFBSSxlQUFnQixnQkFBZSxnQkFBZ0IsS0FBSztBQUFBLE1BQzFEO0FBQUEsTUFDQSxhQUFhO0FBQ1gsNEJBQW9CO0FBQ3BCLGdCQUFRLENBQUM7QUFDVCxrQkFBVTtBQUNWLFlBQUksZUFBZ0IsZ0JBQWUsZ0JBQWdCLEtBQUs7QUFDeEQsZUFBTztBQUFBLE1BQ1Q7QUFBQSxNQUNBLFNBQVMsTUFBTTtBQUFBLE1BQ2YsYUFBYSxRQUFRO0FBQ25CLG9CQUFZLFFBQVEsTUFBTTtBQUMxQixrQkFBVTtBQUFBLE1BQ1o7QUFBQSxNQUNBLGFBQWEsUUFBUTtBQUNuQixvQkFBWSxRQUFRLE1BQU07QUFDMUIsa0JBQVU7QUFBQSxNQUNaO0FBQUEsTUFDQSxVQUFVO0FBQ1IsbUJBQVc7QUFDWCxnQkFBUTtBQUNSLGNBQU0sTUFBTTtBQUNaLGNBQU0sVUFBVTtBQUNoQixjQUFNO0FBQ04scUJBQWE7QUFDYixrQkFBVTtBQUNWLGtCQUFVO0FBQ1YsYUFBSyxTQUFTLFFBQVEsRUFBRSxNQUFNLE1BQU07QUFBQSxRQUFDLENBQUM7QUFBQSxNQUN4QztBQUFBLElBQ0Y7QUFBQSxFQUNGOzs7QUM3YUEsTUFBTSxZQUFOLE1BQWdCO0FBQUEsSUFDTjtBQUFBLElBQ0EsU0FBUztBQUFBLElBQ1QsYUFBYTtBQUFBLElBRXJCLGNBQWM7QUFDWixXQUFLLE1BQU0sWUFBWTtBQUFBLFFBQ3JCLFdBQVc7QUFBQSxRQUNYLFdBQVc7QUFBQSxRQUNYLGdCQUFnQjtBQUFBLFFBQ2hCLG9CQUFvQjtBQUFBLE1BQ3RCLENBQUM7QUFBQSxJQUNIO0FBQUEsSUFFQSxNQUFNLE9BQXNCO0FBQzFCLFVBQUksS0FBSyxPQUFRO0FBQ2pCLFdBQUssU0FBUztBQUNkLFVBQUk7QUFDRixjQUFNLEtBQUssSUFBSSxLQUFLO0FBQUEsVUFDbEIsS0FBSztBQUFBLFVBQ0wsUUFBUTtBQUFBLFVBQ1IsUUFBUTtBQUFBLFVBQ1IsTUFBTTtBQUFBLFVBQ04sUUFBUTtBQUFBLFVBQ1IsT0FBTztBQUFBLFVBQ1AsUUFBUTtBQUFBLFVBQ1IsUUFBUTtBQUFBLFVBQ1IsWUFBWTtBQUFBLFVBQ1osYUFBYTtBQUFBLFVBQ2IsU0FBUztBQUFBLFVBQ1QsVUFBVTtBQUFBLFFBQ1osQ0FBQztBQUFBLE1BQ0gsUUFBUTtBQUFBLE1BRVI7QUFBQSxJQUNGO0FBQUEsSUFFQSxvQkFBMEI7QUFDeEIsV0FBSyxJQUFJLE9BQU87QUFDaEIsVUFBSSxDQUFDLEtBQUssWUFBWTtBQUNwQixhQUFLLGFBQWE7QUFDbEIsYUFBSyxJQUFJLFFBQVEsT0FBTyxFQUFFLE1BQU0sTUFBTSxRQUFRLE1BQU0sUUFBUSxJQUFJLENBQUM7QUFBQSxNQUNuRTtBQUFBLElBQ0Y7QUFBQSxJQUVBLEtBQUssS0FBYSxNQUFrRTtBQUNsRixXQUFLLElBQUksUUFBUSxLQUFLO0FBQUEsUUFDcEIsUUFBUSxNQUFNLFVBQVU7QUFBQSxRQUN4QixNQUFNLE1BQU0sUUFBUTtBQUFBLFFBQ3BCLFFBQVEsTUFBTSxVQUFVO0FBQUEsTUFDMUIsQ0FBQztBQUFBLElBQ0g7QUFBQSxJQUVBLGFBQXNCO0FBQ3BCLFdBQUssSUFBSSxXQUFXO0FBQ3BCLGFBQU8sS0FBSyxJQUFJLFFBQVE7QUFBQSxJQUMxQjtBQUFBLElBRUEsVUFBbUI7QUFDakIsYUFBTyxLQUFLLElBQUksUUFBUTtBQUFBLElBQzFCO0FBQUEsRUFDRjtBQUVPLE1BQU0sWUFBWSxJQUFJLFVBQVU7OztBUG1DaEMsTUFBTSxZQUFOLGNBQXdCLGNBQUFDLFFBQU8sTUFBTTtBQUFBLElBQzFCLE1BQU0sSUFBSSxzQkFBYTtBQUFBLElBRWhDLFNBQXFCO0FBQUEsSUFDckIsb0JBQW9CO0FBQUEsSUFDcEIsUUFBUTtBQUFBLElBQ1IsWUFBWTtBQUFBLElBQ1osaUJBQWlCO0FBQUEsSUFDakIsWUFBWTtBQUFBLElBQ1osbUJBQWlDO0FBQUEsSUFDakMsbUJBQW1CO0FBQUEsSUFDbkIsWUFBWTtBQUFBLElBQ1osZUFBZTtBQUFBLElBRWYsV0FBVztBQUFBLElBQ1gsV0FBVztBQUFBO0FBQUEsSUFFVjtBQUFBLElBQ0EsYUFBYTtBQUFBLElBQ2IsaUJBQWlCO0FBQUEsSUFDakIsZUFBZTtBQUFBLElBQ2YsVUFBVTtBQUFBLElBQ1YsZUFBZTtBQUFBLElBQ2YsZUFBZTtBQUFBLElBQ2YsV0FBVztBQUFBLElBQ1gsY0FBYztBQUFBLElBQ2QsWUFBWTtBQUFBLElBQ1osWUFBWTtBQUFBLElBQ1osWUFBWTtBQUFBO0FBQUEsSUFHWjtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBO0FBQUEsSUFHQSxpQkFBa0MsQ0FBQztBQUFBLElBQ25DLFNBQXdCLENBQUM7QUFBQSxJQUN6QixZQUE4QixDQUFDO0FBQUEsSUFDL0IsZUFBb0MsQ0FBQztBQUFBLElBQ3JDLFlBQTZCLENBQUM7QUFBQSxJQUM5QixhQUEwQixDQUFDO0FBQUE7QUFBQSxJQUczQjtBQUFBLElBQ0E7QUFBQSxJQWlCQSxnQkFBZ0IsTUFBTSxLQUFLLG1CQUFtQjtBQUFBLElBRXRELGNBQWM7QUFDWixZQUFNLEVBQUUsS0FBSyxZQUFZLENBQUM7QUFBQSxJQUM1QjtBQUFBLElBRUEsVUFBZ0I7QUFDZCxXQUFLLEtBQUssTUFBTSxZQUFZLGtDQUFrQztBQUM5RCxXQUFLLEtBQUssTUFBTSxjQUFjLCtCQUErQjtBQUM3RCxXQUFLLEtBQUssTUFBTSxZQUFZLDZCQUE2QjtBQUN6RCxXQUFLLEtBQUssTUFBTSxlQUFlLGdDQUFnQztBQUMvRCxXQUFLLEtBQUssTUFBTSxhQUFhLDhCQUE4QjtBQUMzRCxXQUFLLEtBQUssTUFBTSxnQkFBZ0IsaUNBQWlDO0FBQ2pFLFdBQUssS0FBSyxNQUFNLFlBQVksNkJBQTZCO0FBQUEsSUFDM0Q7QUFBQSxJQUVBLFNBQWU7QUFFYixXQUFLLFNBQVM7QUFDZCxXQUFLLG9CQUFvQjtBQUN6QixXQUFLLFFBQVE7QUFDYixXQUFLLGlCQUFpQjtBQUN0QixXQUFLLFlBQVk7QUFDakIsV0FBSyxtQkFBbUI7QUFDeEIsV0FBSyxtQkFBbUI7QUFDeEIsV0FBSyxhQUFhO0FBQ2xCLFdBQUssaUJBQWlCO0FBQ3RCLFdBQUssVUFBVTtBQUNmLFdBQUssZUFBZTtBQUNwQixXQUFLLFdBQVc7QUFFaEIsV0FBSyxRQUFRLEtBQUssbUJBQW1CLFNBQVM7QUFHOUMsV0FBSyxVQUFVLEtBQUssSUFBSSxNQUFNLGNBQWMsS0FBSyxlQUFlLEtBQUssVUFBVTtBQUMvRSxXQUFLLFFBQVEsZUFBZSxjQUFjLEtBQUssZUFBZSxFQUFFO0FBQ2hFLFdBQUssUUFBUSxTQUFTLENBQUM7QUFHdkIsV0FBSyxXQUFXLEtBQUssSUFBSSxTQUFTLEVBQUUsU0FBUyxDQUFDO0FBQzlDLFdBQUssYUFBYSxLQUFLLElBQUksU0FBUyxFQUFFLFNBQVMsQ0FBQztBQUNoRCxXQUFLLFdBQVcsS0FBSyxJQUFJLFNBQVMsRUFBRSxTQUFTLEVBQUU7QUFDL0MsV0FBSyxTQUFTLEtBQUssSUFBSSxTQUFTLEVBQUUsU0FBUyxFQUFFO0FBQzdDLFdBQUssZUFBZSxLQUFLLElBQUksU0FBUyxFQUFFLFNBQVMsRUFBRTtBQUNuRCxXQUFLLFFBQVEsS0FBSyxJQUFJLFNBQVMsRUFBRSxTQUFTLEVBQUU7QUFHNUMsV0FBSyxpQkFBaUIsS0FBSyxJQUFJLE1BQU0sS0FBSyxLQUFLLFVBQVUsRUFBRSxTQUFTLEVBQUU7QUFDdEUsV0FBSyxlQUFlLFNBQVMsSUFBSTtBQUNqQyxXQUFLLGVBQWUsVUFBVSxNQUFNLElBQUk7QUFFeEMsV0FBSyxnQkFBZ0IsS0FBSyxJQUN2QixLQUFLLEtBQUssS0FBSyxjQUFTO0FBQUEsUUFDdkIsWUFBWTtBQUFBLFFBQ1osVUFBVTtBQUFBLFFBQ1YsV0FBVztBQUFBLFFBQ1gsT0FBTztBQUFBLFFBQ1AsUUFBUTtBQUFBLFFBQ1IsaUJBQWlCO0FBQUEsTUFDbkIsQ0FBQyxFQUNBLFVBQVUsR0FBRyxFQUNiLFNBQVMsRUFBRTtBQUdkLFdBQUssa0JBQWtCLEtBQUssSUFDekIsS0FBSyxjQUFjLEtBQUssS0FBSyxJQUFJO0FBQUEsUUFDaEMsWUFBWTtBQUFBLFFBQ1osVUFBVTtBQUFBLFFBQ1YsV0FBVztBQUFBLFFBQ1gsT0FBTztBQUFBLFFBQ1AsUUFBUTtBQUFBLFFBQ1IsaUJBQWlCO0FBQUEsUUFDakIsT0FBTztBQUFBLE1BQ1QsQ0FBQyxFQUNBLFVBQVUsR0FBRyxFQUNiLFNBQVMsRUFBRSxFQUNYLFNBQVMsQ0FBQztBQUdiLFdBQUssbUJBQW1CO0FBR3hCLFdBQUssVUFBVSxHQUFHLEtBQUs7QUFHdkIsV0FBSyxVQUFrQix5QkFBeUIsQ0FBQyxFQUFFLEtBQUssQ0FBQyxRQUFRO0FBQy9ELFlBQUksT0FBTyxTQUFTLEdBQUcsS0FBSyxNQUFNLEtBQUssV0FBVztBQUNoRCxlQUFLLFlBQVk7QUFDakIsZUFBSyxRQUFRO0FBQUEsUUFDZjtBQUFBLE1BQ0YsQ0FBQztBQUdELFdBQUssV0FBVztBQUNoQixXQUFLLG1CQUFtQjtBQUN4QixXQUFLLE1BQU0sR0FBRyxVQUFVLEtBQUssYUFBYTtBQUMxQyxXQUFLLE9BQU8sS0FBSyxZQUFZLE1BQU07QUFDakMsYUFBSyxNQUFNLElBQUksVUFBVSxLQUFLLGFBQWE7QUFBQSxNQUM3QyxDQUFDO0FBRUQsV0FBSyxJQUFJLEtBQUssT0FBTztBQUNyQixXQUFLLFFBQVE7QUFBQSxJQUNmO0FBQUEsSUFFUSxxQkFBMkI7QUFDakMsV0FBSyxpQkFBaUIsQ0FBQztBQUN2QixZQUFNLFVBQVUsQ0FBQyxTQUFVLFVBQVUsU0FBVSxRQUFRO0FBQ3ZELGVBQVMsSUFBSSxHQUFHLElBQUksSUFBSSxLQUFLO0FBQzNCLGFBQUssZUFBZSxLQUFLO0FBQUEsVUFDdkIsR0FBRyxLQUFLLE9BQU8sSUFBSTtBQUFBLFVBQ25CLEdBQUcsS0FBSyxPQUFPLElBQUk7QUFBQSxVQUNuQixJQUFJLElBQUksS0FBSyxPQUFPLElBQUk7QUFBQSxVQUN4QixLQUFLLEtBQUssT0FBTyxJQUFJLE9BQU87QUFBQSxVQUM1QixHQUFHLE1BQU0sS0FBSyxPQUFPLElBQUk7QUFBQSxVQUN6QixPQUFPLFFBQVEsSUFBSSxRQUFRLE1BQU07QUFBQSxVQUNqQyxPQUFPLE9BQU8sS0FBSyxPQUFPLElBQUk7QUFBQSxRQUNoQyxDQUFDO0FBQUEsTUFDSDtBQUFBLElBQ0Y7QUFBQSxJQUVRLGFBQW1CO0FBQ3pCLFVBQUksS0FBSyxNQUFNLFVBQVU7QUFDdkIsYUFBSyxVQUFVLEtBQUssTUFBTSxTQUFTLGlCQUFpQjtBQUNwRCxhQUFLLE9BQU87QUFBQSxVQUNWLEdBQUcsS0FBSyxNQUFNLFNBQVMsT0FBTyxjQUFBQSxRQUFPLE1BQU0sU0FBUyxTQUFTLENBQUM7QUFBQSxVQUM5RCxHQUFHLEtBQUssTUFBTSxTQUFTLE9BQU8sY0FBQUEsUUFBTyxNQUFNLFNBQVMsU0FBUyxDQUFDO0FBQUEsVUFDOUQsR0FBRyxLQUFLLE1BQU0sU0FBUyxPQUFPLGNBQUFBLFFBQU8sTUFBTSxTQUFTLFNBQVMsQ0FBQztBQUFBLFVBQzlELEdBQUcsS0FBSyxNQUFNLFNBQVMsT0FBTyxjQUFBQSxRQUFPLE1BQU0sU0FBUyxTQUFTLENBQUM7QUFBQSxVQUM5RCxHQUFHLEtBQUssTUFBTSxTQUFTLE9BQU8sY0FBQUEsUUFBTyxNQUFNLFNBQVMsU0FBUyxDQUFDO0FBQUEsVUFDOUQsR0FBRyxLQUFLLE1BQU0sU0FBUyxPQUFPLGNBQUFBLFFBQU8sTUFBTSxTQUFTLFNBQVMsQ0FBQztBQUFBLFVBQzlELEdBQUcsS0FBSyxNQUFNLFNBQVMsT0FBTyxjQUFBQSxRQUFPLE1BQU0sU0FBUyxTQUFTLENBQUM7QUFBQSxVQUM5RCxHQUFHLEtBQUssTUFBTSxTQUFTLE9BQU8sY0FBQUEsUUFBTyxNQUFNLFNBQVMsU0FBUyxDQUFDO0FBQUEsVUFDOUQsS0FBSyxLQUFLLE1BQU0sU0FBUyxPQUFPLGNBQUFBLFFBQU8sTUFBTSxTQUFTLFNBQVMsR0FBRztBQUFBLFVBQ2xFLEtBQUssS0FBSyxNQUFNLFNBQVMsT0FBTyxjQUFBQSxRQUFPLE1BQU0sU0FBUyxTQUFTLEdBQUc7QUFBQSxVQUNsRSxPQUFPLEtBQUssTUFBTSxTQUFTLE9BQU8sY0FBQUEsUUFBTyxNQUFNLFNBQVMsU0FBUyxLQUFLO0FBQUEsVUFDdEUsT0FBTyxLQUFLLE1BQU0sU0FBUyxPQUFPLGNBQUFBLFFBQU8sTUFBTSxTQUFTLFNBQVMsS0FBSztBQUFBLFVBQ3RFLE9BQU8sS0FBSyxNQUFNLFNBQVMsT0FBTyxjQUFBQSxRQUFPLE1BQU0sU0FBUyxTQUFTLEtBQUs7QUFBQSxVQUN0RSxPQUFPLEtBQUssTUFBTSxTQUFTLE9BQU8sY0FBQUEsUUFBTyxNQUFNLFNBQVMsU0FBUyxLQUFLO0FBQUEsUUFDeEU7QUFFQSxhQUFLLEtBQUssSUFBSSxHQUFHLFFBQVEsTUFBTSxLQUFLLGVBQWUsVUFBVSxDQUFDO0FBQzlELGFBQUssS0FBSyxJQUFJLEdBQUcsUUFBUSxNQUFNLEtBQUssZUFBZSxRQUFRLENBQUM7QUFDNUQsYUFBSyxLQUFLLE1BQU0sR0FBRyxRQUFRLE1BQU0sS0FBSyxlQUFlLFNBQVMsQ0FBQztBQUMvRCxhQUFLLEtBQUssRUFBRSxHQUFHLFFBQVEsTUFBTSxLQUFLLGNBQWMsRUFBRSxDQUFDO0FBQ25ELGFBQUssS0FBSyxFQUFFLEdBQUcsUUFBUSxNQUFNLEtBQUssY0FBYyxDQUFDLENBQUM7QUFDbEQsYUFBSyxLQUFLLEVBQUUsR0FBRyxRQUFRLE1BQU0sS0FBSyxrQkFBa0IsQ0FBQztBQUNyRCxhQUFLLEtBQUssTUFBTSxHQUFHLFFBQVEsTUFBTSxLQUFLLGtCQUFrQixDQUFDO0FBQ3pELGFBQUssS0FBSyxNQUFNLEdBQUcsUUFBUSxNQUFNO0FBQy9CLGNBQUksS0FBSyxXQUFXLFVBQVcsTUFBSyxtQkFBbUI7QUFBQSxRQUN6RCxDQUFDO0FBQ0QsYUFBSyxLQUFLLE1BQU0sR0FBRyxRQUFRLE1BQU07QUFDL0IsY0FBSSxLQUFLLFdBQVcsVUFBVyxNQUFLLG1CQUFtQjtBQUFBLFFBQ3pELENBQUM7QUFDRCxhQUFLLEtBQUssRUFBRSxHQUFHLFFBQVEsTUFBTTtBQUMzQixjQUFJLEtBQUssV0FBVyxVQUFXLE1BQUssb0JBQW9CO0FBQUEsUUFDMUQsQ0FBQztBQUFBLE1BQ0g7QUFHQSxXQUFLLE1BQU0sR0FBRyxTQUFTLENBQUMsVUFBZ0MsTUFBZSxLQUFhLE9BQWU7QUFDakcsWUFBSSxLQUFLLFdBQVcsVUFBVztBQUMvQixhQUFLLGNBQWMsS0FBSyxJQUFJLElBQUksRUFBRTtBQUFBLE1BQ3BDLENBQUM7QUFHRCxXQUFLLE1BQU0sR0FBRyxlQUFlLENBQUMsWUFBa0M7QUFDOUQsa0JBQVUsa0JBQWtCO0FBQzVCLFlBQUksS0FBSyxXQUFXLGFBQWEsS0FBSyxTQUFVO0FBRWhELGNBQU0sU0FBUyxRQUFRLE9BQU87QUFDOUIsWUFBSSxVQUFVLFdBQVcsS0FBSyxLQUFLLE9BQVE7QUFDM0MsYUFBSyxhQUFhO0FBQ2xCLGFBQUsscUJBQXFCLE9BQU87QUFBQSxNQUNuQyxDQUFDO0FBRUQsV0FBSyxNQUFNLEdBQUcsZUFBZSxDQUFDLFlBQWtDO0FBQzlELFlBQUksQ0FBQyxLQUFLLGNBQWMsS0FBSyxXQUFXLGFBQWEsS0FBSyxTQUFVO0FBQ3BFLGFBQUsscUJBQXFCLE9BQU87QUFBQSxNQUNuQyxDQUFDO0FBRUQsV0FBSyxNQUFNLEdBQUcsYUFBYSxDQUFDLFlBQWtDO0FBQzVELFlBQUksQ0FBQyxLQUFLLFdBQVk7QUFDdEIsYUFBSyxhQUFhO0FBQ2xCLFlBQUksS0FBSyxXQUFXLGFBQWEsS0FBSyxTQUFVO0FBQ2hELGFBQUsscUJBQXFCLE9BQU87QUFDakMsYUFBSyxtQkFBbUI7QUFBQSxNQUMxQixDQUFDO0FBQUEsSUFDSDtBQUFBLElBRVEscUJBQXFCLFNBQXFDO0FBQ2hFLFlBQU0sVUFBVSxLQUFLLFFBQVEsS0FBSyxjQUFjLFFBQVEsR0FBRyxRQUFRLENBQUM7QUFDcEUsWUFBTSxLQUFLLFFBQVEsSUFBSSxLQUFLLE1BQU07QUFDbEMsWUFBTSxLQUFLLFFBQVEsSUFBSSxLQUFLLE1BQU07QUFDbEMsWUFBTSxPQUFPLEtBQUssTUFBTSxJQUFJLEVBQUU7QUFFOUIsVUFBSSxPQUFPLElBQUk7QUFDYixZQUFJLFFBQVEsS0FBSyxNQUFNLElBQUksRUFBRTtBQUU3QixjQUFNLFNBQVMsY0FBQUEsUUFBTyxLQUFLLFNBQVMsRUFBRTtBQUN0QyxnQkFBUSxjQUFBQSxRQUFPLEtBQUssTUFBTSxPQUFPLENBQUMsUUFBUSxNQUFNO0FBQ2hELGFBQUssV0FBVztBQUNoQixhQUFLLFdBQVcsY0FBQUEsUUFBTyxLQUFLLE9BQU8sT0FBTyxNQUFNLEtBQUssTUFBTSxDQUFHO0FBQUEsTUFDaEU7QUFBQSxJQUNGO0FBQUEsSUFFTyxxQkFBMkI7QUFDaEMsWUFBTSxJQUFJLEtBQUssTUFBTTtBQUNyQixZQUFNLElBQUksS0FBSyxNQUFNO0FBQ3JCLFVBQUksQ0FBQyxLQUFLLENBQUMsS0FBSyxDQUFDLEtBQUssU0FBUyxLQUFNO0FBRXJDLFlBQU0sUUFBUSxJQUFJO0FBQ2xCLFlBQU0sUUFBUSxJQUFJO0FBQ2xCLFlBQU0sT0FBTyxLQUFLLElBQUksT0FBTyxLQUFLO0FBQ2xDLFdBQUssUUFBUSxLQUFLLFFBQVEsSUFBSTtBQUM5QixXQUFLLFFBQVEsS0FBSyxTQUFTLGNBQWMsS0FBSyxlQUFlLEdBQUc7QUFBQSxJQUNsRTtBQUFBLElBRU8sZUFBcUI7QUFDMUIsZ0JBQVUsa0JBQWtCO0FBQzVCLFdBQUssUUFBUTtBQUNiLFdBQUssWUFBWTtBQUNqQixXQUFLLG9CQUFvQjtBQUN6QixXQUFLLFNBQVM7QUFDZCxXQUFLLFVBQVUsR0FBRyxJQUFJO0FBQ3RCLFdBQUssUUFBUTtBQUFBLElBQ2Y7QUFBQSxJQUVPLGlCQUF1QjtBQUM1QixnQkFBVSxrQkFBa0I7QUFDNUIsVUFBSSxLQUFLLGFBQWEsS0FBSyxxQkFBcUIsT0FBTyxTQUFTLEdBQUc7QUFDakUsYUFBSyxhQUFhO0FBQ2xCO0FBQUEsTUFDRjtBQUNBLFdBQUsscUJBQXFCO0FBQzFCLFdBQUssU0FBUztBQUNkLFdBQUssVUFBVSxLQUFLLG1CQUFtQixJQUFJO0FBQzNDLFdBQUssUUFBUTtBQUFBLElBQ2Y7QUFBQSxJQUVPLHNCQUE0QjtBQUNqQyxnQkFBVSxrQkFBa0I7QUFDNUIsV0FBSyxTQUFTO0FBQ2QsV0FBSyxVQUFVLEtBQUssbUJBQW1CLElBQUk7QUFDM0MsV0FBSyxRQUFRO0FBQUEsSUFDZjtBQUFBLElBRU8sZ0JBQXNCO0FBQzNCLFdBQUssU0FBUztBQUNkLFdBQUssVUFBVSxHQUFHLEtBQUs7QUFDdkIsV0FBSyxRQUFRO0FBQUEsSUFDZjtBQUFBLElBRU8sZUFBZSxNQUEwQjtBQUM5QyxVQUFJLEtBQUsscUJBQXFCLEtBQU07QUFDcEMsV0FBSyxtQkFBbUI7QUFDeEIsVUFBSSxLQUFLLFdBQVcsV0FBVztBQUM3QixrQkFBVSxLQUFLLFVBQVUsRUFBRSxRQUFRLEtBQUssQ0FBQztBQUFBLE1BQzNDO0FBQ0EsV0FBSyxvQkFBb0I7QUFDekIsV0FBSyxRQUFRO0FBQUEsSUFDZjtBQUFBLElBRU8sY0FBYyxLQUFtQjtBQUN0QyxZQUFNLE1BQU0sZUFBZSxRQUFRLEtBQUssZ0JBQWdCO0FBQ3hELFlBQU0sUUFBUSxNQUFNLE1BQU0sZUFBZSxVQUFVLGVBQWU7QUFDbEUsV0FBSyxlQUFlLGVBQWUsSUFBSSxDQUFDO0FBQUEsSUFDMUM7QUFBQSxJQUVRLGdCQUFzQjtBQUM1QixpQkFBVyxLQUFLLEtBQUssUUFBUTtBQUMzQixVQUFFLE9BQU8sUUFBUTtBQUNqQixVQUFFLEtBQUssUUFBUTtBQUFBLE1BQ2pCO0FBQ0EsV0FBSyxTQUFTLENBQUM7QUFFZixpQkFBVyxLQUFLLEtBQUssV0FBVztBQUM5QixVQUFFLE9BQU8sUUFBUTtBQUNqQixVQUFFLGVBQWUsUUFBUTtBQUFBLE1BQzNCO0FBQ0EsV0FBSyxZQUFZLENBQUM7QUFFbEIsaUJBQVcsS0FBSyxLQUFLLGNBQWM7QUFDakMsVUFBRSxPQUFPLFFBQVE7QUFBQSxNQUNuQjtBQUNBLFdBQUssZUFBZSxDQUFDO0FBRXJCLFdBQUssWUFBWSxDQUFDO0FBQ2xCLFdBQUssYUFBYSxDQUFDO0FBQUEsSUFDckI7QUFBQSxJQUVRLFVBQVUsT0FBZSxZQUEyQjtBQUMxRCxXQUFLLGNBQWM7QUFDbkIsV0FBSyxRQUFRLE9BQU8sY0FBQUEsUUFBTyxLQUFLLE1BQU0sT0FBTyxHQUFHLE9BQU8sU0FBUyxDQUFDLENBQUM7QUFDbEUsV0FBSyxlQUFlLEtBQUssTUFBTTtBQUMvQixXQUFLLFlBQVksS0FBSyxNQUFNO0FBQzVCLFdBQUssbUJBQW1CLEtBQUssTUFBTTtBQUNuQyxXQUFLLGlCQUFpQjtBQUN0QixXQUFLLGVBQWU7QUFDcEIsV0FBSyxhQUFhO0FBR2xCLFdBQUssZUFBZSxZQUFZLEtBQUssTUFBTSxXQUFXLEtBQUssTUFBTSxTQUFTO0FBQzFFLFdBQUssY0FBYyxZQUFZLEtBQUssTUFBTSxXQUFXLEtBQUssTUFBTSxZQUFZLEVBQUU7QUFDOUUsV0FBSyxXQUFXO0FBQ2hCLFdBQUssV0FBVztBQUdoQixVQUFJLEtBQUssTUFBTSxVQUFVLFNBQVMsR0FBRztBQUNuQyxhQUFLLG1CQUFtQixLQUFLLE1BQU0sVUFBVSxDQUFDLEVBQUU7QUFBQSxNQUNsRDtBQUNBLFdBQUssb0JBQW9CO0FBR3pCLGlCQUFXLFFBQVEsS0FBSyxNQUFNLGNBQWM7QUFDMUMsY0FBTSxTQUFTLEtBQUssSUFBSSxNQUFNLEtBQUssR0FBRyxLQUFLLEdBQUcsY0FBYyxFQUFFLFNBQVMsRUFBRTtBQUN6RSxjQUFNLGNBQWMsS0FBSyxTQUFTO0FBQ2xDLGVBQU8sZUFBZSxhQUFhLFdBQVc7QUFDOUMsZUFBTyxTQUFTLElBQUk7QUFDcEIsYUFBSyxhQUFhLEtBQUs7QUFBQSxVQUNyQixPQUFPLEtBQUs7QUFBQSxVQUNaLE9BQU8sS0FBSztBQUFBLFVBQ1osR0FBRyxLQUFLO0FBQUEsVUFDUixHQUFHLEtBQUs7QUFBQSxVQUNSLFFBQVEsS0FBSztBQUFBLFVBQ2IsUUFBUSxLQUFLLFVBQVU7QUFBQSxVQUN2QixPQUFPLEtBQUssT0FBTyxJQUFJLEtBQUssS0FBSztBQUFBLFVBQ2pDO0FBQUEsVUFDQSxZQUFZO0FBQUEsUUFDZCxDQUFDO0FBQUEsTUFDSDtBQUdBLGlCQUFXLFFBQVEsS0FBSyxNQUFNLFdBQVc7QUFDdkMsY0FBTSxPQUFPLFVBQVUsS0FBSyxRQUFRO0FBQ3BDLGNBQU0sU0FBUyxLQUFLLElBQUksTUFBTSxLQUFLLEdBQUcsS0FBSyxHQUFHLEtBQUssU0FBUyxFQUFFLFNBQVMsRUFBRTtBQUN6RSxZQUFJLEtBQUssYUFBYSxZQUFZO0FBRWhDLGlCQUFPLGVBQWUsS0FBSyxFQUFFO0FBQUEsUUFDL0IsT0FBTztBQUNMLGlCQUFPLGVBQWUsSUFBSSxFQUFFO0FBQUEsUUFDOUI7QUFFQSxjQUFNLFdBQVcsS0FBSyxJQUFJLFNBQVM7QUFDbkMsY0FBTSxhQUFhLEtBQUssSUFDckIsS0FBSyxHQUFHLEdBQUcsS0FBSyxRQUFRO0FBQUEsVUFDdkIsWUFBWTtBQUFBLFVBQ1osVUFBVTtBQUFBLFVBQ1YsV0FBVztBQUFBLFVBQ1gsT0FBTyxLQUFLO0FBQUEsVUFDWixRQUFRO0FBQUEsVUFDUixpQkFBaUI7QUFBQSxRQUNuQixDQUFDLEVBQ0EsVUFBVSxHQUFHO0FBRWhCLGNBQU0saUJBQWlCLEtBQUssSUFBSSxVQUFVLEtBQUssR0FBRyxLQUFLLElBQUksSUFBSSxDQUFDLFVBQVUsVUFBVSxDQUFDLEVBQUUsU0FBUyxFQUFFO0FBRWxHLGNBQU0sTUFBc0I7QUFBQSxVQUMxQixJQUFJLEtBQUs7QUFBQSxVQUNULE9BQU8sS0FBSztBQUFBLFVBQ1osT0FBTyxLQUFLO0FBQUEsVUFDWixHQUFHLEtBQUs7QUFBQSxVQUNSLEdBQUcsS0FBSztBQUFBLFVBQ1IsUUFBUSxLQUFLLGFBQWEsYUFBYSxLQUFLO0FBQUEsVUFDNUMsVUFBVSxLQUFLO0FBQUEsVUFDZixVQUFVLFFBQVEsS0FBSyxRQUFRO0FBQUEsVUFDL0IsY0FBYztBQUFBLFVBQ2QsU0FBUztBQUFBLFVBQ1QsT0FBTztBQUFBLFVBQ1AsVUFBVTtBQUFBLFVBQ1YsUUFBUSxLQUFLLFVBQVU7QUFBQSxVQUN2QixZQUFZLEtBQUssY0FBYztBQUFBLFVBQy9CLE9BQU8sS0FBSyxPQUFPLElBQUksS0FBSyxLQUFLO0FBQUEsVUFDakM7QUFBQSxVQUNBO0FBQUEsVUFDQSxlQUFlO0FBQUEsVUFDZjtBQUFBLFVBQ0EsWUFBWTtBQUFBLFFBQ2Q7QUFDQSxhQUFLLGVBQWUsR0FBRztBQUN2QixhQUFLLFVBQVUsS0FBSyxHQUFHO0FBQUEsTUFDekI7QUFFQSxVQUFJLFlBQVk7QUFDZCxhQUFLLGdCQUFnQixTQUFTLEtBQUssTUFBTSxFQUFFLEtBQUssS0FBSyxNQUFNLEtBQUssWUFBWSxDQUFDO0FBQUEsRUFBSyxLQUFLLE1BQU0sUUFBUSxFQUFFO0FBQUEsTUFDekcsT0FBTztBQUNMLGFBQUssZ0JBQWdCLFNBQVMsQ0FBQztBQUFBLE1BQ2pDO0FBQUEsSUFDRjtBQUFBLElBRVEsZ0JBQWdCLEtBQW1CO0FBQ3pDLFdBQUssT0FBTyxhQUFhLEtBQUssZUFBZTtBQUM3QyxXQUFLLGdCQUFnQixRQUFRLEdBQUc7QUFDaEMsV0FBSyxnQkFBZ0IsU0FBUyxDQUFDO0FBQy9CLFdBQUssZ0JBQWdCLEtBQUssR0FBRztBQUM3QixXQUFLLE9BQU8sSUFBSTtBQUFBLFFBQ2QsU0FBUyxLQUFLO0FBQUEsUUFDZCxPQUFPO0FBQUEsUUFDUCxHQUFHO0FBQUEsUUFDSCxPQUFPO0FBQUEsUUFDUCxVQUFVO0FBQUEsUUFDVixNQUFNO0FBQUEsTUFDUixDQUFDO0FBQUEsSUFDSDtBQUFBLElBRVEsZUFBZSxLQUEyQjtBQUNoRCxZQUFNLElBQUksSUFBSTtBQUNkLFFBQUUsTUFBTTtBQUNSLFVBQUksSUFBSSxTQUFTO0FBQ2YsVUFBRSxVQUFVLFNBQVUsSUFBSTtBQUMxQixVQUFFLFVBQVUsS0FBSyxVQUFVLENBQUM7QUFDNUIsVUFBRSxnQkFBZ0IsS0FBSyxLQUFLLEtBQUssSUFBSSxDQUFDO0FBQ3RDLFVBQUUsa0JBQWtCLEtBQUssS0FBSyxLQUFLLElBQUksQ0FBQztBQUN4QyxZQUFJLFdBQVcsUUFBUSxtQkFBYztBQUNyQyxZQUFJLFdBQVcsU0FBUyxTQUFTO0FBQ2pDLFlBQUksV0FBVyxZQUFZLE1BQU07QUFBQSxNQUNuQyxPQUFPO0FBQ0wsY0FBTSxPQUFPLFVBQVUsSUFBSSxRQUFRO0FBQ25DLFVBQUUsVUFBVSxRQUFVLEdBQUc7QUFDekIsVUFBRSxVQUFVLEdBQUcsS0FBSyxVQUFVLElBQUk7QUFDbEMsY0FBTSxJQUFJLElBQUksV0FBVyxLQUFLO0FBQzlCLFVBQUUsZ0JBQWdCLENBQUMsSUFBSSxLQUFLLEtBQUssR0FBRyxJQUFJLENBQUM7QUFDekMsVUFBRSxrQkFBa0IsQ0FBQyxJQUFJLEtBQUssS0FBSyxHQUFHLElBQUksQ0FBQztBQUMzQyxZQUFJLFdBQVcsUUFBUSxJQUFJLFdBQVcsR0FBRyxLQUFLLE1BQU0sV0FBVyxLQUFLLE1BQU07QUFDMUUsWUFBSSxXQUFXLFNBQVMsS0FBSyxRQUFRO0FBQ3JDLFlBQUksV0FBVyxZQUFZLElBQUksV0FBVyxTQUFTLE1BQU07QUFBQSxNQUMzRDtBQUFBLElBQ0Y7QUFBQSxJQUVRLHNCQUE0QjtBQUNsQyxZQUFNLE9BQU8sVUFBVSxLQUFLLGdCQUFnQjtBQUM1QyxXQUFLLGNBQWMsUUFBUSxHQUFHLEtBQUssTUFBTSxJQUFJLEtBQUssTUFBTSxZQUFZLENBQUMsRUFBRTtBQUN2RSxXQUFLLGNBQWMsU0FBUyxLQUFLLFFBQVE7QUFBQSxJQUMzQztBQUFBLElBRU8sU0FBUyxVQUFrQixhQUFhLE1BQVk7QUFDekQsV0FBSyxXQUFXLGNBQUFBLFFBQU8sS0FBSyxNQUFNLFVBQVUsQ0FBQyxjQUFBQSxRQUFPLEtBQUssU0FBUyxFQUFFLEdBQUcsY0FBQUEsUUFBTyxLQUFLLFNBQVMsRUFBRSxDQUFDO0FBQy9GLFdBQUssV0FBVyxjQUFBQSxRQUFPLEtBQUssTUFBTSxZQUFZLE1BQU0sQ0FBRztBQUN2RCxXQUFLLG1CQUFtQjtBQUFBLElBQzFCO0FBQUEsSUFFTyxxQkFBMkI7QUFDaEMsVUFBSSxLQUFLLFdBQVcsYUFBYSxLQUFLLFNBQVU7QUFDaEQsVUFBSSxLQUFLLGlCQUFpQixFQUFHO0FBRzdCLFlBQU0sY0FBYyxLQUFLLE9BQU8sT0FBTyxDQUFDLE1BQU0sRUFBRSxVQUFVLFFBQVEsRUFBRTtBQUNwRSxVQUFJLGVBQWUsRUFBRztBQUV0QixZQUFNLFFBQVEsY0FBQUEsUUFBTyxLQUFLLE9BQU8sa0JBQWtCLGtCQUFrQixLQUFLLFFBQVE7QUFDbEYsWUFBTSxhQUFhO0FBQ25CLFlBQU0sU0FBUyxLQUFLLE1BQU0sWUFBWSxLQUFLLElBQUksS0FBSyxRQUFRLElBQUk7QUFDaEUsWUFBTSxTQUFTLEtBQUssTUFBTSxZQUFZLEtBQUssSUFBSSxLQUFLLFFBQVEsSUFBSTtBQUNoRSxZQUFNLEtBQUssS0FBSyxJQUFJLEtBQUssUUFBUSxJQUFJO0FBQ3JDLFlBQU0sS0FBSyxLQUFLLElBQUksS0FBSyxRQUFRLElBQUk7QUFFckMsWUFBTSxTQUFTLEtBQUssSUFBSSxNQUFNLFFBQVEsUUFBUSxZQUFZLEVBQUUsU0FBUyxFQUFFO0FBQ3ZFLGFBQU8sZUFBZSxJQUFJLEVBQUU7QUFDNUIsYUFBTyxZQUFZLEtBQUssV0FBVyxLQUFLLEtBQUssR0FBRztBQUVoRCxZQUFNLE9BQU8sS0FBSyxJQUFJLFNBQVMsRUFBRSxTQUFTLEVBQUU7QUFFNUMsV0FBSyxPQUFPLEtBQUs7QUFBQSxRQUNmLElBQUksS0FBSztBQUFBLFFBQ1QsR0FBRztBQUFBLFFBQ0gsR0FBRztBQUFBLFFBQ0g7QUFBQSxRQUNBO0FBQUEsUUFDQSxVQUFVLEtBQUs7QUFBQSxRQUNmO0FBQUEsUUFDQTtBQUFBLFFBQ0EsT0FBTyxDQUFDLEVBQUUsR0FBRyxRQUFRLEdBQUcsT0FBTyxDQUFDO0FBQUEsUUFDaEMsU0FBUztBQUFBLFFBQ1QsS0FBSztBQUFBLFFBQ0wsT0FBTztBQUFBLFFBQ1AsV0FBVztBQUFBLFFBQ1gsYUFBYTtBQUFBLFFBQ2IsYUFBYTtBQUFBLFFBQ2IsV0FBVztBQUFBLE1BQ2IsQ0FBQztBQUVELFdBQUssaUJBQWlCO0FBQ3RCLGdCQUFVLEtBQUssVUFBVSxFQUFFLFFBQVEsS0FBSyxDQUFDO0FBR3pDLFdBQUssT0FBTyxhQUFhLEtBQUssY0FBYztBQUM1QyxXQUFLLGVBQWU7QUFBQSxRQUNsQixLQUFLLE1BQU0sWUFBWSxLQUFLLElBQUksS0FBSyxRQUFRLElBQUk7QUFBQSxRQUNqRCxLQUFLLE1BQU0sWUFBWSxLQUFLLElBQUksS0FBSyxRQUFRLElBQUk7QUFBQSxNQUNuRDtBQUNBLFdBQUssT0FBTyxJQUFJO0FBQUEsUUFDZCxTQUFTLEtBQUs7QUFBQSxRQUNkLEdBQUcsS0FBSyxNQUFNO0FBQUEsUUFDZCxHQUFHLEtBQUssTUFBTTtBQUFBLFFBQ2QsVUFBVTtBQUFBLFFBQ1YsTUFBTTtBQUFBLE1BQ1IsQ0FBQztBQUdELFdBQUssV0FBVyxRQUFRLFFBQVEsVUFBVSxLQUFLLGdCQUFnQixFQUFFLFVBQVUsR0FBRyxHQUFHO0FBQUEsSUFDbkY7QUFBQSxJQUVPLG9CQUEwQjtBQUMvQixVQUFJLEtBQUssV0FBVyxhQUFhLEtBQUssU0FBVTtBQUNoRCxVQUFJLEtBQUssbUJBQW1CLElBQUs7QUFFakMsV0FBSyxtQkFBbUI7QUFDeEIsZ0JBQVUsS0FBSyxjQUFjLEVBQUUsUUFBUSxLQUFLLENBQUM7QUFDN0MsV0FBSyxRQUFRLEtBQUssTUFBTSxLQUFLLElBQUs7QUFFbEMsV0FBSyxXQUFXLEtBQUs7QUFBQSxRQUNuQixHQUFHLEtBQUssTUFBTTtBQUFBLFFBQ2QsR0FBRyxLQUFLLE1BQU07QUFBQSxRQUNkLFFBQVE7QUFBQSxRQUNSLFdBQVc7QUFBQSxRQUNYLE9BQU87QUFBQSxRQUNQLE9BQU87QUFBQSxRQUNQLFdBQVc7QUFBQSxRQUNYLGNBQWM7QUFBQSxRQUNkLFdBQVcsb0JBQUksSUFBWTtBQUFBLE1BQzdCLENBQUM7QUFFRCxXQUFLLGtCQUFrQixLQUFLLE1BQU0sWUFBWSxJQUFJLEtBQUssTUFBTSxZQUFZLElBQUksNEJBQXVCLFNBQVM7QUFDN0csV0FBSyxRQUFRO0FBQUEsSUFDZjtBQUFBLElBRU8sWUFBa0I7QUFDdkIsV0FBSyxXQUFXO0FBQUEsSUFDbEI7QUFBQSxJQUVPLGFBQW1CO0FBQ3hCLFdBQUssV0FBVztBQUFBLElBQ2xCO0FBQUEsSUFFTyxJQUFJLFNBQXVCO0FBQ2hDLFlBQU0sVUFBVSxjQUFBQSxRQUFPLEtBQUssTUFBTSxTQUFTLEdBQUcsRUFBRTtBQUNoRCxZQUFNLE9BQU8sSUFBSTtBQUNqQixVQUFJLFlBQVk7QUFDaEIsYUFBTyxZQUFZLE1BQVE7QUFDekIsY0FBTSxLQUFLLEtBQUssSUFBSSxNQUFNLFNBQVM7QUFDbkMsYUFBSyxlQUFlLEVBQUU7QUFDdEIscUJBQWE7QUFBQSxNQUNmO0FBQ0EsV0FBSyxvQkFBb0I7QUFDekIsV0FBSyxRQUFRO0FBQUEsSUFDZjtBQUFBLElBRUEsT0FBTyxPQUFlLE9BQXFCO0FBQ3pDLFlBQU0sS0FBSyxLQUFLLElBQUksUUFBUSxLQUFNLElBQUk7QUFDdEMsVUFBSSxDQUFDLEtBQUssVUFBVTtBQUNsQixhQUFLLGVBQWUsRUFBRTtBQUFBLE1BQ3hCO0FBQ0EsV0FBSyxvQkFBb0I7QUFBQSxJQUMzQjtBQUFBLElBRVEsdUJBQXVCLElBQWtCO0FBQy9DLFVBQUksS0FBSyxXQUFXLFVBQVc7QUFHL0IsWUFBTSxXQUFXO0FBQ2pCLFlBQU0sV0FBVztBQUNqQixVQUFJLEtBQUssU0FBUyxHQUFHLFVBQVUsS0FBSyxNQUFNLEVBQUUsUUFBUTtBQUNsRCxhQUFLLFdBQVcsS0FBSyxJQUFJLENBQUMsY0FBQUEsUUFBTyxLQUFLLFNBQVMsRUFBRSxHQUFHLEtBQUssV0FBVyxXQUFXLEVBQUU7QUFBQSxNQUNuRjtBQUNBLFVBQUksS0FBSyxTQUFTLEtBQUssVUFBVSxLQUFLLE1BQU0sRUFBRSxRQUFRO0FBQ3BELGFBQUssV0FBVyxLQUFLLElBQUksY0FBQUEsUUFBTyxLQUFLLFNBQVMsRUFBRSxHQUFHLEtBQUssV0FBVyxXQUFXLEVBQUU7QUFBQSxNQUNsRjtBQUNBLFVBQUksS0FBSyxTQUFTLE1BQU0sVUFBVSxLQUFLLE1BQU0sRUFBRSxRQUFRO0FBQ3JELGFBQUssV0FBVyxLQUFLLElBQUksR0FBSyxLQUFLLFdBQVcsV0FBVyxFQUFFO0FBQUEsTUFDN0Q7QUFDQSxVQUFJLEtBQUssU0FBUyxLQUFLLFVBQVUsS0FBSyxNQUFNLEVBQUUsUUFBUTtBQUNwRCxhQUFLLFdBQVcsS0FBSyxJQUFJLE1BQU0sS0FBSyxXQUFXLFdBQVcsRUFBRTtBQUFBLE1BQzlEO0FBR0EsWUFBTSxPQUFPLFVBQVUsY0FBYyxVQUFVLFlBQVksSUFBSSxDQUFDO0FBQ2hFLFlBQU0sTUFBTSxRQUFRLEtBQUssQ0FBQztBQUMxQixVQUFJLEtBQUs7QUFDUCxjQUFNLEtBQUssSUFBSSxLQUFLLENBQUMsS0FBSztBQUMxQixjQUFNLEtBQUssSUFBSSxLQUFLLENBQUMsS0FBSztBQUMxQixZQUFJLEtBQUssSUFBSSxFQUFFLElBQUksS0FBSztBQUN0QixlQUFLLFdBQVcsY0FBQUEsUUFBTyxLQUFLO0FBQUEsWUFDMUIsS0FBSyxXQUFXLEtBQUssV0FBVztBQUFBLFlBQ2hDLENBQUMsY0FBQUEsUUFBTyxLQUFLLFNBQVMsRUFBRTtBQUFBLFlBQ3hCLGNBQUFBLFFBQU8sS0FBSyxTQUFTLEVBQUU7QUFBQSxVQUN6QjtBQUFBLFFBQ0Y7QUFDQSxZQUFJLEtBQUssSUFBSSxFQUFFLElBQUksS0FBSztBQUN0QixlQUFLLFdBQVcsY0FBQUEsUUFBTyxLQUFLLE1BQU0sS0FBSyxXQUFXLEtBQUssV0FBVyxJQUFJLE1BQU0sQ0FBRztBQUFBLFFBQ2pGO0FBQ0EsY0FBTSxXQUFXLFFBQVEsSUFBSSxRQUFRLENBQUMsR0FBRyxXQUFXLElBQUksUUFBUSxDQUFDLEdBQUcsT0FBTztBQUMzRSxZQUFJLFlBQVksQ0FBQyxLQUFLLFlBQWEsTUFBSyxtQkFBbUI7QUFDM0QsYUFBSyxjQUFjO0FBRW5CLGNBQU0sU0FBUyxRQUFRLElBQUksUUFBUSxDQUFDLEdBQUcsT0FBTztBQUM5QyxZQUFJLFVBQVUsQ0FBQyxLQUFLLFVBQVcsTUFBSyxjQUFjLEVBQUU7QUFDcEQsYUFBSyxZQUFZO0FBRWpCLGNBQU0sU0FBUyxRQUFRLElBQUksUUFBUSxDQUFDLEdBQUcsT0FBTztBQUM5QyxZQUFJLFVBQVUsQ0FBQyxLQUFLLFVBQVcsTUFBSyxjQUFjLENBQUM7QUFDbkQsYUFBSyxZQUFZO0FBRWpCLGNBQU0sU0FBUyxRQUFRLElBQUksUUFBUSxDQUFDLEdBQUcsV0FBVyxJQUFJLFFBQVEsQ0FBQyxHQUFHLE9BQU87QUFDekUsWUFBSSxVQUFVLENBQUMsS0FBSyxVQUFXLE1BQUssa0JBQWtCO0FBQ3RELGFBQUssWUFBWTtBQUFBLE1BQ25CO0FBQUEsSUFDRjtBQUFBLElBRVEsZUFBZSxJQUFrQjtBQUN2QyxXQUFLLFdBQVc7QUFDaEIsVUFBSSxLQUFLLGlCQUFpQixFQUFHLE1BQUssaUJBQWlCLEtBQUssSUFBSSxHQUFHLEtBQUssaUJBQWlCLEVBQUU7QUFFdkYsV0FBSyx1QkFBdUIsRUFBRTtBQUc5QixpQkFBVyxNQUFNLEtBQUssZ0JBQWdCO0FBQ3BDLFdBQUcsS0FBSyxHQUFHLEtBQUs7QUFDaEIsV0FBRyxLQUFLLEdBQUcsS0FBSyxLQUFLLEtBQUssSUFBSSxLQUFLLFVBQVUsTUFBTSxHQUFHLElBQUksSUFBSSxJQUFJLElBQUk7QUFDdEUsWUFBSSxHQUFHLElBQUksY0FBYyxHQUFJLElBQUcsSUFBSTtBQUNwQyxZQUFJLEdBQUcsSUFBSSxJQUFLLElBQUcsSUFBSSxlQUFlO0FBQ3RDLFlBQUksR0FBRyxJQUFJLGVBQWUsR0FBSSxJQUFHLElBQUk7QUFBQSxNQUN2QztBQUdBLGlCQUFXLFFBQVEsS0FBSyxjQUFjO0FBQ3BDLGFBQUssSUFBSSxLQUFLLFFBQVEsS0FBSyxJQUFJLEtBQUssVUFBVSxNQUFNLEtBQUssS0FBSyxJQUFJLEtBQUs7QUFDdkUsYUFBSyxPQUFPLFlBQVksS0FBSyxHQUFHLEtBQUssQ0FBQztBQUN0QyxZQUFJLEtBQUssYUFBYSxHQUFHO0FBQ3ZCLGVBQUssYUFBYSxLQUFLLElBQUksR0FBRyxLQUFLLGFBQWEsRUFBRTtBQUNsRCxnQkFBTSxJQUFJLElBQUksS0FBSyxJQUFJLEtBQUssYUFBYSxLQUFLLEtBQUssQ0FBQyxJQUFJO0FBQ3hELGVBQUssT0FBTyxlQUFlLEtBQUssU0FBUyxPQUFPLEdBQUcsS0FBSyxTQUFTLE9BQU8sQ0FBQztBQUFBLFFBQzNFO0FBQUEsTUFDRjtBQUdBLGlCQUFXLE9BQU8sS0FBSyxXQUFXO0FBQ2hDLFlBQUksQ0FBQyxJQUFJLE1BQU87QUFDaEIsWUFBSSxJQUFJLElBQUksUUFBUSxLQUFLLElBQUksS0FBSyxVQUFVLElBQUksYUFBYSxJQUFJLEtBQUssSUFBSSxJQUFJO0FBQzlFLFlBQUksT0FBTyxZQUFZLElBQUksR0FBRyxJQUFJLENBQUM7QUFDbkMsWUFBSSxlQUFlLFlBQVksSUFBSSxHQUFHLElBQUksS0FBSyxJQUFJLGFBQWEsYUFBYSxLQUFLLEdBQUc7QUFFckYsWUFBSSxJQUFJLGFBQWEsR0FBRztBQUN0QixjQUFJLGFBQWEsS0FBSyxJQUFJLEdBQUcsSUFBSSxhQUFhLEVBQUU7QUFDaEQsY0FBSSxJQUFJLGNBQWMsR0FBRztBQUN2QixnQkFBSSxJQUFJLFNBQVM7QUFDZixrQkFBSSxPQUFPLFFBQVEsUUFBUSxFQUFFLFlBQVksY0FBQUEsUUFBTyxVQUFVLFFBQVE7QUFBQSxZQUNwRSxPQUFPO0FBQ0wsa0JBQUksT0FBTyxVQUFVLEVBQUUsWUFBWSxjQUFBQSxRQUFPLFVBQVUsUUFBUTtBQUFBLFlBQzlEO0FBQUEsVUFDRjtBQUFBLFFBQ0Y7QUFBQSxNQUNGO0FBR0EsV0FBSyxlQUFlLFlBQVksS0FBSyxRQUFRO0FBRzdDLGVBQVMsSUFBSSxLQUFLLE9BQU8sU0FBUyxHQUFHLEtBQUssR0FBRyxLQUFLO0FBQ2hELGNBQU0sSUFBSSxLQUFLLE9BQU8sQ0FBQztBQUN2QixVQUFFLE9BQU87QUFFVCxZQUFJLEVBQUUsVUFBVSxVQUFVO0FBQ3hCLGdCQUFNLE1BQU0sRUFBRSxHQUFHLEVBQUUsR0FBRyxHQUFHLEVBQUUsRUFBRTtBQUM3QixnQkFBTSxNQUFNLEVBQUUsR0FBRyxFQUFFLElBQUksR0FBRyxFQUFFLEdBQUc7QUFDL0IsZ0JBQU0sYUFBYSxvQkFBb0IsS0FBSyxLQUFLLElBQUksS0FBSyxNQUFNLFFBQVE7QUFDeEUsWUFBRSxJQUFJLElBQUk7QUFDVixZQUFFLElBQUksSUFBSTtBQUNWLFlBQUUsS0FBSyxJQUFJO0FBQ1gsWUFBRSxLQUFLLElBQUk7QUFFWCxjQUFJLFlBQVk7QUFDZCxjQUFFLFdBQVc7QUFDYixzQkFBVSxLQUFLLFVBQVUsRUFBRSxRQUFRLE1BQU0sTUFBTSxLQUFLLENBQUM7QUFDckQsaUJBQUssV0FBVyxFQUFFLEdBQUcsRUFBRSxHQUFHLFNBQVUsR0FBRyxHQUFHO0FBQUEsVUFDNUM7QUFFQSxZQUFFLE9BQU8sWUFBWSxFQUFFLEdBQUcsRUFBRSxDQUFDO0FBQzdCLGdCQUFNLFVBQVUsS0FBSyxNQUFNLEVBQUUsSUFBSSxFQUFFLEVBQUU7QUFDckMsWUFBRSxPQUFPLFlBQVksVUFBVSxLQUFLLEtBQUssR0FBRztBQUU1QyxZQUFFLE1BQU0sS0FBSyxFQUFFLEdBQUcsRUFBRSxHQUFHLEdBQUcsRUFBRSxFQUFFLENBQUM7QUFDL0IsY0FBSSxFQUFFLE1BQU0sU0FBUyxHQUFJLEdBQUUsTUFBTSxNQUFNO0FBR3ZDLHFCQUFXLFFBQVEsS0FBSyxjQUFjO0FBQ3BDLGtCQUFNLEtBQUssRUFBRSxJQUFJLEtBQUs7QUFDdEIsa0JBQU0sS0FBSyxFQUFFLElBQUksS0FBSztBQUN0QixrQkFBTSxVQUFVLEtBQUssU0FBUztBQUM5QixrQkFBTSxTQUFTLEtBQUssS0FBSyxLQUFLO0FBQzlCLGdCQUFJLFNBQVMsVUFBVSxXQUFXLFNBQVMsTUFBTTtBQUMvQyxvQkFBTSxPQUFPLEtBQUssS0FBSyxNQUFNO0FBQzdCLG9CQUFNLEtBQUssS0FBSztBQUNoQixvQkFBTSxLQUFLLEtBQUs7QUFDaEIsZ0JBQUUsSUFBSSxLQUFLLElBQUksTUFBTSxVQUFVO0FBQy9CLGdCQUFFLElBQUksS0FBSyxJQUFJLE1BQU0sVUFBVTtBQUMvQixvQkFBTSxNQUFNLEVBQUUsS0FBSyxLQUFLLEVBQUUsS0FBSztBQUMvQixrQkFBSSxNQUFNLEdBQUc7QUFDWCxrQkFBRSxNQUFNLEVBQUUsS0FBSyxJQUFJLE1BQU0sTUFBTTtBQUMvQixrQkFBRSxNQUFNLEVBQUUsS0FBSyxJQUFJLE1BQU0sTUFBTTtBQUFBLGNBQ2pDO0FBQ0EsbUJBQUssYUFBYTtBQUNsQixnQkFBRSxXQUFXO0FBQ2Isd0JBQVUsS0FBSyxVQUFVLEVBQUUsUUFBUSxNQUFNLE1BQU0sSUFBSSxDQUFDO0FBQ3BELG1CQUFLLFdBQVcsS0FBSztBQUFBLGdCQUNuQixHQUFHLEtBQUs7QUFBQSxnQkFDUixHQUFHLEtBQUs7QUFBQSxnQkFDUixRQUFRLEtBQUssU0FBUztBQUFBLGdCQUN0QixXQUFXLEtBQUssU0FBUztBQUFBLGdCQUN6QixPQUFPO0FBQUEsZ0JBQ1AsT0FBTztBQUFBLGdCQUNQLFdBQVc7QUFBQSxjQUNiLENBQUM7QUFDRCxtQkFBSyxrQkFBa0IsS0FBSyxHQUFHLEtBQUssSUFBSSxLQUFLLFNBQVMsSUFBSSxjQUFjLFdBQVcsRUFBRTtBQUFBLFlBQ3ZGO0FBQUEsVUFDRjtBQUdBLHFCQUFXLE9BQU8sS0FBSyxXQUFXO0FBQ2hDLGdCQUFJLENBQUMsSUFBSSxNQUFPO0FBQ2hCLGtCQUFNLEtBQUssRUFBRSxJQUFJLElBQUk7QUFDckIsa0JBQU0sS0FBSyxFQUFFLElBQUksSUFBSTtBQUNyQixrQkFBTSxVQUFVLElBQUksU0FBUztBQUM3QixnQkFBSSxLQUFLLEtBQUssS0FBSyxNQUFNLFVBQVUsU0FBUztBQUMxQyxtQkFBSyxrQkFBa0IsR0FBRyxHQUFHO0FBQzdCO0FBQUEsWUFDRjtBQUFBLFVBQ0Y7QUFHQSxjQUFJLEVBQUUsTUFBTSxPQUFPLEVBQUUsVUFBVSxHQUFHO0FBQ2hDLGlCQUFLLFdBQVcsRUFBRSxHQUFHLEVBQUUsR0FBRyxVQUFVLEdBQUcsRUFBRTtBQUN6QyxjQUFFLFFBQVE7QUFBQSxVQUNaO0FBQUEsUUFDRixXQUFXLEVBQUUsVUFBVSxhQUFhLEVBQUUsWUFBWTtBQUNoRCxZQUFFLGFBQWE7QUFDZixnQkFBTSxNQUFNLEVBQUU7QUFDZCxjQUFJLENBQUMsSUFBSSxPQUFPO0FBQ2QsY0FBRSxRQUFRO0FBQUEsVUFDWixPQUFPO0FBRUwsY0FBRSxJQUFJLElBQUksSUFBSSxFQUFFO0FBQ2hCLGNBQUUsSUFBSSxJQUFJLElBQUksRUFBRTtBQUNoQixjQUFFLE9BQU8sWUFBWSxFQUFFLEdBQUcsRUFBRSxDQUFDO0FBQzdCLGNBQUUsT0FBTyxZQUFZLEVBQUUsU0FBUztBQUVoQyxrQkFBTSxRQUFRLElBQUksS0FBSyxJQUFJLEVBQUUsWUFBWSxFQUFFLElBQUk7QUFDL0MsY0FBRSxPQUFPLGVBQWUsS0FBSyxPQUFPLE1BQU0sSUFBSSxNQUFNO0FBRXBELGdCQUFJLEVBQUUsYUFBYSxNQUFNO0FBQ3ZCLG1CQUFLLGFBQWEsS0FBSyxPQUFPO0FBQzlCLGdCQUFFLFFBQVE7QUFBQSxZQUNaO0FBQUEsVUFDRjtBQUFBLFFBQ0Y7QUFFQSxZQUFJLEVBQUUsVUFBVSxRQUFRO0FBQ3RCLFlBQUUsT0FBTyxRQUFRO0FBQ2pCLFlBQUUsS0FBSyxRQUFRO0FBQ2YsZUFBSyxPQUFPLE9BQU8sR0FBRyxDQUFDO0FBQUEsUUFDekI7QUFBQSxNQUNGO0FBR0EsZUFBUyxJQUFJLEtBQUssV0FBVyxTQUFTLEdBQUcsS0FBSyxHQUFHLEtBQUs7QUFDcEQsY0FBTSxLQUFLLEtBQUssV0FBVyxDQUFDO0FBQzVCLGNBQU0sUUFBUSxHQUFHLGVBQWUsT0FBTztBQUN2QyxXQUFHLFVBQVUsUUFBUTtBQUNyQixjQUFNLElBQUksR0FBRyxTQUFTLEdBQUc7QUFDekIsV0FBRyxRQUFRLEtBQUssSUFBSSxHQUFHLElBQUksQ0FBQztBQUU1QixZQUFJLEdBQUcsZ0JBQWdCLEdBQUcsV0FBVztBQUNuQyxxQkFBVyxPQUFPLEtBQUssV0FBVztBQUNoQyxnQkFBSSxDQUFDLElBQUksU0FBUyxDQUFDLElBQUksV0FBVyxHQUFHLFVBQVUsSUFBSSxJQUFJLEVBQUUsRUFBRztBQUM1RCxrQkFBTSxPQUFPLEtBQUssTUFBTSxJQUFJLElBQUksR0FBRyxHQUFHLElBQUksSUFBSSxHQUFHLENBQUM7QUFDbEQsZ0JBQUksUUFBUSxHQUFHLFNBQVMsSUFBSSxTQUFTLEtBQUs7QUFDeEMsaUJBQUcsVUFBVSxJQUFJLElBQUksRUFBRTtBQUN2QixtQkFBSyxhQUFhLEtBQUssWUFBWTtBQUFBLFlBQ3JDO0FBQUEsVUFDRjtBQUFBLFFBQ0Y7QUFFQSxZQUFJLEdBQUcsVUFBVSxHQUFHLFdBQVc7QUFDN0IsZUFBSyxXQUFXLE9BQU8sR0FBRyxDQUFDO0FBQUEsUUFDN0I7QUFBQSxNQUNGO0FBR0EsZUFBUyxJQUFJLEtBQUssVUFBVSxTQUFTLEdBQUcsS0FBSyxHQUFHLEtBQUs7QUFDbkQsY0FBTSxLQUFLLEtBQUssVUFBVSxDQUFDO0FBQzNCLFdBQUcsUUFBUTtBQUNYLFdBQUcsS0FBSyxHQUFHLEtBQUs7QUFDaEIsV0FBRyxLQUFLLEdBQUcsS0FBSztBQUNoQixXQUFHLE1BQU07QUFDVCxXQUFHLE1BQU07QUFDVCxXQUFHLE9BQU8sR0FBRyxPQUFPO0FBQ3BCLFdBQUcsUUFBUSxLQUFLLElBQUksR0FBRyxJQUFJLEdBQUcsT0FBTyxHQUFHLE9BQU87QUFDL0MsWUFBSSxHQUFHLFFBQVEsR0FBRyxTQUFTO0FBQ3pCLGVBQUssVUFBVSxPQUFPLEdBQUcsQ0FBQztBQUFBLFFBQzVCO0FBQUEsTUFDRjtBQUdBLFVBQUksS0FBSyxXQUFXLFdBQVc7QUFDN0IsYUFBSyxZQUFZLEtBQUssSUFBSSxHQUFHLEtBQUssWUFBWSxFQUFFO0FBR2hELGNBQU0sZ0JBQWdCLEtBQUssVUFBVSxLQUFLLENBQUMsTUFBTSxFQUFFLFNBQVMsRUFBRSxPQUFPO0FBQ3JFLGNBQU0sY0FBYyxnQkFBZ0IsS0FBSztBQUN6QyxZQUFJLEtBQUssbUJBQW1CLEtBQUs7QUFDL0IsZUFBSyxtQkFBbUIsS0FBSyxJQUFJLEtBQUssS0FBSyxtQkFBbUIsY0FBYyxFQUFFO0FBQUEsUUFDaEY7QUFFQSxZQUFJLEtBQUssYUFBYSxNQUFNLEtBQUssWUFBWSxHQUFHO0FBQzlDLGVBQUssZ0JBQWdCO0FBQ3JCLGNBQUksS0FBSyxnQkFBZ0IsR0FBRztBQUMxQixpQkFBSyxlQUFlO0FBQ3BCLHNCQUFVLEtBQUssV0FBVyxFQUFFLFFBQVEsSUFBSSxDQUFDO0FBQUEsVUFDM0M7QUFBQSxRQUNGO0FBRUEsWUFBSSxLQUFLLGFBQWEsR0FBRztBQUN2QixlQUFLLGdCQUFnQjtBQUFBLFFBQ3ZCLE9BQU87QUFDTCxnQkFBTSxhQUFhLEtBQUssVUFBVSxPQUFPLENBQUMsTUFBTSxFQUFFLEtBQUssRUFBRTtBQUN6RCxjQUFJLGVBQWUsR0FBRztBQUNwQixpQkFBSyxrQkFBa0I7QUFBQSxVQUN6QjtBQUFBLFFBQ0Y7QUFFQSxhQUFLLGdCQUFnQjtBQUNyQixZQUFJLEtBQUssZ0JBQWdCLE1BQU07QUFDN0IsZUFBSyxlQUFlO0FBQ3BCLGVBQUssUUFBUTtBQUFBLFFBQ2Y7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUFBLElBRVEsa0JBQWtCLEdBQWdCLEtBQTJCO0FBRW5FLFVBQUksSUFBSSxTQUFTO0FBRWYsYUFBSyxtQkFBbUIsR0FBRyxHQUFHO0FBQzlCLGtCQUFVLEtBQUssVUFBVSxFQUFFLFFBQVEsTUFBTSxNQUFNLEtBQUssQ0FBQztBQUNyRCxhQUFLLGtCQUFrQixJQUFJLEdBQUcsSUFBSSxJQUFJLElBQUksK0JBQTBCLFdBQVcsRUFBRTtBQUNqRjtBQUFBLE1BQ0Y7QUFFQSxVQUFJLENBQUMsSUFBSSxZQUFZLEVBQUUsYUFBYSxJQUFJLFVBQVU7QUFFaEQsWUFBSSxXQUFXO0FBQ2YsVUFBRSxRQUFRO0FBQ1YsVUFBRSxhQUFhO0FBQ2YsVUFBRSxZQUFZO0FBQ2QsY0FBTSxRQUFRLEtBQUssTUFBTSxFQUFFLElBQUksSUFBSSxHQUFHLEVBQUUsSUFBSSxJQUFJLENBQUM7QUFDakQsY0FBTSxXQUFXLElBQUksU0FBUztBQUM5QixVQUFFLGNBQWMsS0FBSyxJQUFJLEtBQUssSUFBSTtBQUNsQyxVQUFFLGNBQWMsS0FBSyxJQUFJLEtBQUssSUFBSTtBQUNsQyxVQUFFLFlBQVksUUFBUSxLQUFLLEtBQUs7QUFDaEMsVUFBRSxLQUFLO0FBQ1AsVUFBRSxLQUFLO0FBRVAsWUFBSSxhQUFhO0FBQ2pCLFlBQUksT0FBTyxRQUFRLFFBQVEsRUFBRSxZQUFZLGNBQUFBLFFBQU8sVUFBVSxJQUFJO0FBRTlELGtCQUFVLEtBQUssUUFBUSxFQUFFLFFBQVEsS0FBSyxDQUFDO0FBQ3ZDLGtCQUFVLEtBQUssVUFBVSxFQUFFLFFBQVEsS0FBSyxDQUFDO0FBQ3pDLGFBQUssa0JBQWtCLElBQUksR0FBRyxJQUFJLElBQUksSUFBSSxvQkFBb0IsV0FBVyxFQUFFO0FBQzNFO0FBQUEsTUFDRjtBQUdBLFdBQUssbUJBQW1CLEdBQUcsR0FBRztBQUM5QixVQUFJLGdCQUFnQjtBQUNwQixVQUFJLGFBQWE7QUFDakIsVUFBSSxPQUFPLFFBQVEsUUFBUSxFQUFFLFlBQVksY0FBQUEsUUFBTyxVQUFVLElBQUk7QUFFOUQsWUFBTSxlQUFlLElBQUksWUFBWSxJQUFJLGdCQUFnQjtBQUN6RCxVQUFJLGdCQUFnQixDQUFDLElBQUksV0FBVyxDQUFDLElBQUksVUFBVTtBQUNqRCxZQUFJLFVBQVU7QUFDZCxhQUFLLGVBQWUsR0FBRztBQUN2QixZQUFJLE9BQU8sUUFBUSxRQUFRLEVBQUUsWUFBWSxjQUFBQSxRQUFPLFVBQVUsUUFBUTtBQUNsRSxrQkFBVSxLQUFLLFVBQVUsRUFBRSxRQUFRLEtBQUssQ0FBQztBQUN6QyxhQUFLLFdBQVcsS0FBSztBQUFBLFVBQ25CLEdBQUcsSUFBSTtBQUFBLFVBQ1AsR0FBRyxJQUFJO0FBQUEsVUFDUCxRQUFRO0FBQUEsVUFDUixXQUFXO0FBQUEsVUFDWCxPQUFPO0FBQUEsVUFDUCxPQUFPO0FBQUEsVUFDUCxXQUFXO0FBQUEsUUFDYixDQUFDO0FBQ0QsYUFBSyxrQkFBa0IsSUFBSSxHQUFHLElBQUksSUFBSSxJQUFJLDhCQUF5QixXQUFXLEVBQUU7QUFFaEYsYUFBSyxtQkFBbUIsS0FBSyxJQUFJLEtBQUssS0FBSyxtQkFBbUIsRUFBRTtBQUNoRSxhQUFLLFFBQVE7QUFBQSxNQUNmLE9BQU87QUFDTCxrQkFBVSxLQUFLLFVBQVUsRUFBRSxRQUFRLE1BQU0sTUFBTSxLQUFLLENBQUM7QUFDckQsY0FBTSxVQUFVLFVBQVUsSUFBSSxRQUFRLEVBQUU7QUFDeEMsYUFBSyxrQkFBa0IsSUFBSSxHQUFHLElBQUksSUFBSSxJQUFJLHNCQUFtQixPQUFPLElBQUksV0FBVyxFQUFFO0FBQUEsTUFDdkY7QUFBQSxJQUNGO0FBQUEsSUFFUSxtQkFBbUIsR0FBZ0IsS0FBMkI7QUFDcEUsWUFBTSxLQUFLLEVBQUUsSUFBSSxJQUFJO0FBQ3JCLFlBQU0sS0FBSyxFQUFFLElBQUksSUFBSTtBQUNyQixZQUFNLE9BQU8sS0FBSyxJQUFJLEdBQUcsS0FBSyxNQUFNLElBQUksRUFBRSxDQUFDO0FBQzNDLFlBQU0sS0FBSyxLQUFLO0FBQ2hCLFlBQU0sS0FBSyxLQUFLO0FBQ2hCLFFBQUUsSUFBSSxJQUFJLElBQUksTUFBTSxJQUFJLFNBQVM7QUFDakMsUUFBRSxJQUFJLElBQUksSUFBSSxNQUFNLElBQUksU0FBUztBQUNqQyxZQUFNLE1BQU0sRUFBRSxLQUFLLEtBQUssRUFBRSxLQUFLO0FBQy9CLFVBQUksTUFBTSxHQUFHO0FBQ1gsVUFBRSxNQUFNLEVBQUUsS0FBSyxJQUFJLE1BQU0sTUFBTTtBQUMvQixVQUFFLE1BQU0sRUFBRSxLQUFLLElBQUksTUFBTSxNQUFNO0FBQUEsTUFDakM7QUFDQSxRQUFFLFdBQVc7QUFDYixXQUFLLFdBQVcsRUFBRSxHQUFHLEVBQUUsR0FBRyxVQUFVLEdBQUcsR0FBRztBQUFBLElBQzVDO0FBQUEsSUFFUSxhQUFhLEtBQXFCLFFBQXNDO0FBQzlFLFVBQUksQ0FBQyxJQUFJLE1BQU87QUFDaEIsVUFBSSxRQUFRO0FBQ1osVUFBSSxPQUFPLFdBQVcsS0FBSztBQUMzQixVQUFJLGVBQWUsV0FBVyxLQUFLO0FBRW5DLFlBQU0sTUFBTSxXQUFXLGVBQWUsTUFBTTtBQUM1QyxXQUFLLFNBQVM7QUFDZCxVQUFJLEtBQUssUUFBUSxLQUFLLFdBQVc7QUFDL0IsYUFBSyxZQUFZLEtBQUs7QUFDdEIsYUFBSyxVQUFVLHlCQUF5QixLQUFLLFNBQVM7QUFBQSxNQUN4RDtBQUVBLFVBQUksV0FBVyxTQUFTO0FBQ3RCLGFBQUssbUJBQW1CLEtBQUssSUFBSSxLQUFLLEtBQUssbUJBQW1CLEVBQUU7QUFBQSxNQUNsRTtBQUVBLFlBQU0sYUFBYSxXQUFXLGVBQWUsV0FBVyxVQUFVLElBQUksUUFBUSxFQUFFO0FBQ2hGLFdBQUssV0FBVyxJQUFJLEdBQUcsSUFBSSxHQUFHLFlBQVksSUFBSSxHQUFHO0FBQ2pELFdBQUssV0FBVyxJQUFJLEdBQUcsSUFBSSxHQUFHLFVBQVUsSUFBSSxHQUFHO0FBQy9DLFdBQUssV0FBVyxLQUFLO0FBQUEsUUFDbkIsR0FBRyxJQUFJO0FBQUEsUUFDUCxHQUFHLElBQUk7QUFBQSxRQUNQLFFBQVE7QUFBQSxRQUNSLFdBQVc7QUFBQSxRQUNYLE9BQU87QUFBQSxRQUNQLE9BQU87QUFBQSxRQUNQLFdBQVc7QUFBQSxNQUNiLENBQUM7QUFFRCxnQkFBVSxLQUFLLFNBQVMsRUFBRSxRQUFRLEtBQUssQ0FBQztBQUN4QyxXQUFLLFFBQVEsS0FBSyxNQUFNLEtBQUssS0FBTTtBQUVuQyxZQUFNLFFBQVEsV0FBVyxlQUFlLGNBQWMsR0FBRyxLQUFLLFVBQVUsR0FBRztBQUMzRSxXQUFLLGtCQUFrQixJQUFJLEdBQUcsSUFBSSxJQUFJLElBQUksT0FBTyxXQUFXLGVBQWUsWUFBWSxXQUFXLEVBQUU7QUFFcEcsV0FBSyxRQUFRO0FBQUEsSUFDZjtBQUFBLElBRVEsV0FBVyxHQUFXLEdBQVcsT0FBZSxPQUFlLFVBQXdCO0FBQzdGLFlBQU0sU0FBbUMsQ0FBQyxPQUFPLE1BQU0sT0FBTyxLQUFLO0FBQ25FLGVBQVMsSUFBSSxHQUFHLElBQUksT0FBTyxLQUFLO0FBQzlCLGNBQU0sSUFBSSxLQUFLLE9BQU8sSUFBSSxLQUFLLEtBQUs7QUFDcEMsY0FBTSxNQUFNLEtBQUssS0FBSyxPQUFPLElBQUk7QUFDakMsYUFBSyxVQUFVLEtBQUs7QUFBQSxVQUNsQjtBQUFBLFVBQ0E7QUFBQSxVQUNBLElBQUksS0FBSyxJQUFJLENBQUMsSUFBSTtBQUFBLFVBQ2xCLElBQUksS0FBSyxJQUFJLENBQUMsSUFBSTtBQUFBLFVBQ2xCLE1BQU0sTUFBTSxLQUFLLE9BQU8sSUFBSTtBQUFBLFVBQzVCO0FBQUEsVUFDQSxPQUFPO0FBQUEsVUFDUCxNQUFNO0FBQUEsVUFDTixTQUFTLE9BQU8sS0FBSyxPQUFPLElBQUk7QUFBQSxVQUNoQyxLQUFLLEtBQUssT0FBTyxJQUFJLEtBQUssS0FBSztBQUFBLFVBQy9CLE9BQU8sS0FBSyxPQUFPLElBQUksT0FBTztBQUFBLFVBQzlCLE9BQU8sT0FBTyxJQUFJLE9BQU8sTUFBTTtBQUFBLFFBQ2pDLENBQUM7QUFBQSxNQUNIO0FBQUEsSUFDRjtBQUFBLElBRVEsa0JBQWtCLEdBQVcsR0FBVyxNQUFjLE9BQWUsT0FBTyxJQUFVO0FBQzVGLFlBQU0sSUFBSSxLQUFLLElBQ1osS0FBSyxHQUFHLEdBQUcsTUFBTTtBQUFBLFFBQ2hCLFlBQVk7QUFBQSxRQUNaLFVBQVUsR0FBRyxJQUFJO0FBQUEsUUFDakIsV0FBVztBQUFBLFFBQ1g7QUFBQSxRQUNBLFFBQVE7QUFBQSxRQUNSLGlCQUFpQjtBQUFBLE1BQ25CLENBQUMsRUFDQSxVQUFVLEdBQUcsRUFDYixTQUFTLEVBQUU7QUFFZCxXQUFLLE9BQU8sSUFBSTtBQUFBLFFBQ2QsU0FBUztBQUFBLFFBQ1QsR0FBRyxJQUFJO0FBQUEsUUFDUCxPQUFPO0FBQUEsUUFDUCxVQUFVO0FBQUEsUUFDVixNQUFNO0FBQUEsUUFDTixZQUFZLE1BQU0sRUFBRSxRQUFRO0FBQUEsTUFDOUIsQ0FBQztBQUFBLElBQ0g7QUFBQSxJQUVRLG9CQUEwQjtBQUNoQyxVQUFJLEtBQUssV0FBVyxVQUFXO0FBQy9CLFdBQUssU0FBUztBQUNkLFdBQUssYUFBYTtBQUNsQixXQUFLLGlCQUFpQixLQUFLLE1BQU0sS0FBSyxZQUFZLEVBQUU7QUFDcEQsV0FBSyxTQUFTLEtBQUs7QUFDbkIsVUFBSSxLQUFLLFFBQVEsS0FBSyxXQUFXO0FBQy9CLGFBQUssWUFBWSxLQUFLO0FBQ3RCLGFBQUssVUFBVSx5QkFBeUIsS0FBSyxTQUFTO0FBQUEsTUFDeEQ7QUFDQSxXQUFLLFlBQVksS0FBSyxxQkFBcUIsT0FBTyxTQUFTO0FBQzNELGdCQUFVLEtBQUssZUFBZSxFQUFFLFFBQVEsS0FBSyxDQUFDO0FBQzlDLFdBQUssUUFBUTtBQUFBLElBQ2Y7QUFBQSxJQUVRLGtCQUF3QjtBQUM5QixVQUFJLEtBQUssV0FBVyxVQUFXO0FBQy9CLFdBQUssU0FBUztBQUNkLFdBQUssYUFBYTtBQUNsQixVQUFJLEtBQUssUUFBUSxLQUFLLFdBQVc7QUFDL0IsYUFBSyxZQUFZLEtBQUs7QUFDdEIsYUFBSyxVQUFVLHlCQUF5QixLQUFLLFNBQVM7QUFBQSxNQUN4RDtBQUNBLGdCQUFVLEtBQUssWUFBWSxFQUFFLFFBQVEsSUFBSSxDQUFDO0FBQzFDLFdBQUssUUFBUTtBQUFBLElBQ2Y7QUFBQSxJQUVRLHNCQUE0QjtBQUVsQyxXQUFLLFNBQVMsTUFBTTtBQUNwQixpQkFBVyxNQUFNLEtBQUssZ0JBQWdCO0FBQ3BDLGFBQUssU0FBUyxVQUFVLEdBQUcsT0FBTyxHQUFHLEtBQUs7QUFDMUMsYUFBSyxTQUFTLFdBQVcsR0FBRyxHQUFHLEdBQUcsR0FBRyxHQUFHLENBQUM7QUFBQSxNQUMzQztBQUdBLFdBQUssV0FBVyxNQUFNO0FBQ3RCLGlCQUFXLEtBQUssS0FBSyxNQUFNLFVBQVU7QUFDbkMsYUFBSyxnQkFBZ0IsS0FBSyxZQUFZLENBQUM7QUFBQSxNQUN6QztBQUdBLFdBQUssYUFBYSxNQUFNO0FBQ3hCLFlBQU0sS0FBSyxLQUFLLE1BQU07QUFDdEIsWUFBTSxLQUFLLEtBQUssTUFBTTtBQUN0QixZQUFNLFdBQVcsVUFBVSxLQUFLLGdCQUFnQixFQUFFO0FBQ2xELFdBQUssYUFBYSxVQUFVLFFBQVUsSUFBSTtBQUMxQyxXQUFLLGFBQWEsVUFBVSxHQUFHLFVBQVUsSUFBSTtBQUM3QyxXQUFLLGFBQWEsV0FBVyxJQUFJLElBQUksRUFBRTtBQUN2QyxXQUFLLGFBQWEsYUFBYSxJQUFJLElBQUksRUFBRTtBQUd6QyxXQUFLLGFBQWEsVUFBVSxHQUFHLFVBQVUsR0FBRztBQUM1QyxXQUFLLGFBQWEsVUFBVTtBQUM1QixXQUFLLGFBQWEsSUFBSSxJQUFJLElBQUksSUFBSSxDQUFDLEtBQUssS0FBSyxLQUFLLENBQUMsS0FBSyxLQUFLLE1BQU0sS0FBSyxLQUFLLElBQUksS0FBSyxRQUFRO0FBQzlGLFdBQUssYUFBYSxXQUFXO0FBRzdCLFdBQUssT0FBTyxNQUFNO0FBQ2xCLFVBQUksS0FBSyxXQUFXLFdBQVc7QUFDN0IsY0FBTSxRQUFRLGNBQUFBLFFBQU8sS0FBSyxPQUFPLGtCQUFrQixrQkFBa0IsS0FBSyxRQUFRO0FBQ2xGLGNBQU0sU0FBUyxLQUFLLEtBQUssSUFBSSxLQUFLLFFBQVEsSUFBSTtBQUM5QyxjQUFNLFNBQVMsS0FBSyxLQUFLLElBQUksS0FBSyxRQUFRLElBQUk7QUFDOUMsY0FBTSxNQUFNO0FBQUEsVUFDVjtBQUFBLFVBQ0E7QUFBQSxVQUNBLEtBQUssSUFBSSxLQUFLLFFBQVEsSUFBSTtBQUFBLFVBQzFCLEtBQUssSUFBSSxLQUFLLFFBQVEsSUFBSTtBQUFBLFVBQzFCLEtBQUssTUFBTTtBQUFBLFVBQ1gsS0FBSztBQUFBLFVBQ0w7QUFBQSxVQUNBO0FBQUEsUUFDRjtBQUNBLGlCQUFTLElBQUksR0FBRyxJQUFJLElBQUksUUFBUSxLQUFLO0FBQ25DLGdCQUFNLE9BQU8sSUFBSSxJQUFJLElBQUk7QUFDekIsZ0JBQU0sSUFBSSxNQUFNLE9BQU87QUFDdkIsZ0JBQU0sU0FBUyxLQUFLLGFBQWEsT0FBTyxRQUFRO0FBQ2hELGVBQUssT0FBTyxVQUFVLFVBQVUsS0FBSztBQUNyQyxlQUFLLE9BQU8sV0FBVyxJQUFJLENBQUMsRUFBRSxHQUFHLElBQUksQ0FBQyxFQUFFLEdBQUcsQ0FBQztBQUFBLFFBQzlDO0FBQUEsTUFDRjtBQUdBLFdBQUssU0FBUyxNQUFNO0FBQ3BCLGlCQUFXLEtBQUssS0FBSyxRQUFRO0FBQzNCLGNBQU0sTUFBTSxVQUFVLEVBQUUsUUFBUSxFQUFFO0FBRWxDLFlBQUksRUFBRSxNQUFNLFNBQVMsR0FBRztBQUN0QixtQkFBUyxJQUFJLEdBQUcsSUFBSSxFQUFFLE1BQU0sUUFBUSxLQUFLO0FBQ3ZDLGtCQUFNLE9BQU8sSUFBSSxFQUFFLE1BQU07QUFDekIsaUJBQUssU0FBUyxVQUFVLE1BQU0sT0FBTyxLQUFLLEtBQUssT0FBTyxJQUFJO0FBQzFELGlCQUFLLFNBQVMsWUFBWSxFQUFFLE1BQU0sSUFBSSxDQUFDLEVBQUUsR0FBRyxFQUFFLE1BQU0sSUFBSSxDQUFDLEVBQUUsR0FBRyxFQUFFLE1BQU0sQ0FBQyxFQUFFLEdBQUcsRUFBRSxNQUFNLENBQUMsRUFBRSxDQUFDO0FBQUEsVUFDMUY7QUFBQSxRQUNGO0FBR0EsVUFBRSxLQUFLLE1BQU07QUFDYixVQUFFLEtBQUssVUFBVSxLQUFLLEtBQUssR0FBRztBQUM5QixVQUFFLEtBQUssYUFBYSxFQUFFLEdBQUcsRUFBRSxHQUFHLEVBQUU7QUFHaEMsWUFBSSxFQUFFLFVBQVUsYUFBYSxFQUFFLGNBQWMsRUFBRSxXQUFXLE9BQU87QUFDL0QsZ0JBQU0sS0FBSyxFQUFFLFdBQVc7QUFDeEIsZ0JBQU0sS0FBSyxFQUFFLFdBQVc7QUFDeEIsZUFBSyxTQUFTLFVBQVUsR0FBRyxVQUFVLElBQUk7QUFDekMsZUFBSyxTQUFTLFlBQVksRUFBRSxHQUFHLEVBQUUsR0FBRyxJQUFJLEVBQUU7QUFDMUMsZUFBSyxTQUFTLFVBQVUsR0FBRyxTQUFVLEdBQUc7QUFDeEMsZ0JBQU0sT0FBTztBQUNiLG1CQUFTLElBQUksR0FBRyxJQUFJLE1BQU0sS0FBSztBQUM3QixrQkFBTSxLQUFLLElBQUk7QUFDZixrQkFBTSxNQUFNLElBQUksS0FBSztBQUNyQixrQkFBTSxLQUFLLGNBQUFBLFFBQU8sS0FBSyxPQUFPLEVBQUUsR0FBRyxJQUFJLEVBQUU7QUFDekMsa0JBQU0sS0FBSyxjQUFBQSxRQUFPLEtBQUssT0FBTyxFQUFFLEdBQUcsSUFBSSxFQUFFO0FBQ3pDLGtCQUFNLEtBQUssY0FBQUEsUUFBTyxLQUFLLE9BQU8sRUFBRSxHQUFHLElBQUksRUFBRTtBQUN6QyxrQkFBTSxLQUFLLGNBQUFBLFFBQU8sS0FBSyxPQUFPLEVBQUUsR0FBRyxJQUFJLEVBQUU7QUFDekMsa0JBQU0sT0FBTyxLQUFLLElBQUksS0FBSyxVQUFVLEtBQUssSUFBSSxHQUFHLElBQUk7QUFDckQsaUJBQUssU0FBUyxZQUFZLElBQUksS0FBSyxNQUFNLElBQUksS0FBSyxJQUFJO0FBQUEsVUFDeEQ7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUdBLFdBQUssTUFBTSxNQUFNO0FBQ2pCLGlCQUFXLE9BQU8sS0FBSyxXQUFXO0FBQ2hDLFlBQUksQ0FBQyxJQUFJLE1BQU87QUFDaEIsWUFBSSxJQUFJLFNBQVM7QUFDZixnQkFBTSxRQUFRLE9BQU8sT0FBTyxLQUFLLElBQUksS0FBSyxVQUFVLENBQUM7QUFDckQsZUFBSyxNQUFNLFVBQVUsR0FBRyxVQUFVLEtBQUs7QUFDdkMsZUFBSyxNQUFNLGFBQWEsSUFBSSxHQUFHLElBQUksR0FBRyxJQUFJLFNBQVMsQ0FBQztBQUVwRCxnQkFBTSxLQUFLLElBQUksU0FBUztBQUN4QixnQkFBTSxLQUFLLElBQUksU0FBUztBQUN4QixtQkFBUyxJQUFJLEdBQUcsSUFBSSxHQUFHLEtBQUs7QUFDMUIsa0JBQU0sSUFBSyxJQUFJLEtBQUssS0FBTSxJQUFJLEtBQUssVUFBVTtBQUM3QyxpQkFBSyxNQUFNO0FBQUEsY0FDVCxJQUFJLElBQUksS0FBSyxJQUFJLENBQUMsSUFBSTtBQUFBLGNBQ3RCLElBQUksSUFBSSxLQUFLLElBQUksQ0FBQyxJQUFJO0FBQUEsY0FDdEIsSUFBSSxJQUFJLEtBQUssSUFBSSxDQUFDLElBQUk7QUFBQSxjQUN0QixJQUFJLElBQUksS0FBSyxJQUFJLENBQUMsSUFBSTtBQUFBLFlBQ3hCO0FBQUEsVUFDRjtBQUFBLFFBQ0YsV0FBVyxJQUFJLFVBQVU7QUFDdkIsZUFBSyxNQUFNLFVBQVUsR0FBRyxVQUFVLElBQUk7QUFDdEMsZUFBSyxNQUFNLGFBQWEsSUFBSSxHQUFHLElBQUksR0FBRyxJQUFJLFNBQVMsQ0FBQztBQUFBLFFBQ3REO0FBQUEsTUFDRjtBQUVBLGlCQUFXLE1BQU0sS0FBSyxZQUFZO0FBQ2hDLGFBQUssTUFBTSxVQUFVLEdBQUcsV0FBVyxHQUFHLE9BQU8sR0FBRyxLQUFLO0FBQ3JELGFBQUssTUFBTSxhQUFhLEdBQUcsR0FBRyxHQUFHLEdBQUcsR0FBRyxNQUFNO0FBQzdDLFlBQUksR0FBRyxjQUFjO0FBQ25CLGVBQUssTUFBTSxVQUFVLEdBQUcsU0FBVSxHQUFHLFFBQVEsSUFBSTtBQUNqRCxlQUFLLE1BQU0sYUFBYSxHQUFHLEdBQUcsR0FBRyxHQUFHLEtBQUssSUFBSSxHQUFHLEdBQUcsU0FBUyxFQUFFLENBQUM7QUFBQSxRQUNqRTtBQUFBLE1BQ0Y7QUFFQSxpQkFBVyxNQUFNLEtBQUssV0FBVztBQUMvQixhQUFLLE1BQU0sVUFBVSxHQUFHLE9BQU8sR0FBRyxLQUFLO0FBQ3ZDLFlBQUksR0FBRyxVQUFVLE9BQU87QUFDdEIsZUFBSyxNQUFNLFdBQVcsR0FBRyxHQUFHLEdBQUcsR0FBRyxHQUFHLE9BQU8sR0FBRztBQUFBLFFBQ2pELFdBQVcsR0FBRyxVQUFVLE1BQU07QUFDNUIsZUFBSyxNQUFNLFNBQVMsR0FBRyxJQUFJLEdBQUcsT0FBTyxLQUFLLEdBQUcsSUFBSSxHQUFHLE9BQU8sS0FBSyxHQUFHLE1BQU0sR0FBRyxJQUFJO0FBQUEsUUFDbEYsT0FBTztBQUNMLGdCQUFNLFFBQVEsR0FBRyxVQUFVLFFBQVEsSUFBSTtBQUN2QyxlQUFLLE1BQU0sVUFBVTtBQUNyQixtQkFBUyxJQUFJLEdBQUcsSUFBSSxPQUFPLEtBQUs7QUFDOUIsa0JBQU0sSUFBSSxHQUFHLE1BQU8sSUFBSSxLQUFLLEtBQUssSUFBSztBQUN2QyxrQkFBTSxLQUFLLEdBQUcsSUFBSSxLQUFLLElBQUksQ0FBQyxJQUFJLEdBQUc7QUFDbkMsa0JBQU0sS0FBSyxHQUFHLElBQUksS0FBSyxJQUFJLENBQUMsSUFBSSxHQUFHO0FBQ25DLGdCQUFJLE1BQU0sRUFBRyxNQUFLLE1BQU0sT0FBTyxJQUFJLEVBQUU7QUFBQSxnQkFDaEMsTUFBSyxNQUFNLE9BQU8sSUFBSSxFQUFFO0FBQUEsVUFDL0I7QUFDQSxlQUFLLE1BQU0sVUFBVTtBQUNyQixlQUFLLE1BQU0sU0FBUztBQUFBLFFBQ3RCO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFBQSxJQUVRLGdCQUFnQixHQUFnQyxHQUFzQjtBQUM1RSxVQUFJLEVBQUUsU0FBUyxVQUFVO0FBQ3ZCLGNBQU0sT0FBTyxFQUFFLElBQUksRUFBRSxRQUFRO0FBQzdCLGNBQU0sTUFBTSxFQUFFLElBQUksRUFBRSxTQUFTO0FBQzdCLFVBQUUsVUFBVSxTQUFVLElBQUk7QUFDMUIsVUFBRSxVQUFVLEtBQUssU0FBVSxJQUFJO0FBQy9CLFVBQUUsZ0JBQWdCLE1BQU0sS0FBSyxFQUFFLE9BQU8sRUFBRSxRQUFRLEVBQUU7QUFDbEQsVUFBRSxrQkFBa0IsTUFBTSxLQUFLLEVBQUUsT0FBTyxFQUFFLFFBQVEsRUFBRTtBQUdwRCxjQUFNLE1BQU0sS0FBSyxJQUFJLEdBQUcsS0FBSyxNQUFNLEVBQUUsSUFBSSxFQUFFLEVBQUUsQ0FBQztBQUM5QyxjQUFNLEtBQUssRUFBRSxLQUFLO0FBQ2xCLGNBQU0sS0FBSyxFQUFFLEtBQUs7QUFDbEIsY0FBTSxLQUFLLENBQUM7QUFDWixjQUFNLEtBQUs7QUFFWCxjQUFNLE9BQU8sS0FBSyxJQUFJLEdBQUcsS0FBSyxNQUFNLEVBQUUsUUFBUSxFQUFFLENBQUM7QUFDakQsY0FBTSxPQUFPLEtBQUssSUFBSSxHQUFHLEtBQUssTUFBTSxFQUFFLFNBQVMsRUFBRSxDQUFDO0FBQ2xELGNBQU0sWUFBYSxLQUFLLFVBQVUsS0FBTTtBQUV4QyxVQUFFLFVBQVUsR0FBRyxTQUFVLElBQUk7QUFDN0IsaUJBQVMsS0FBSyxHQUFHLEtBQUssTUFBTSxNQUFNO0FBQ2hDLG1CQUFTLEtBQUssR0FBRyxLQUFLLE1BQU0sTUFBTTtBQUNoQyxrQkFBTSxLQUFLLFFBQVMsS0FBSyxPQUFPLE9BQVEsRUFBRTtBQUMxQyxrQkFBTSxLQUFLLE9BQVEsS0FBSyxPQUFPLE9BQVEsRUFBRTtBQUN6QyxrQkFBTSxVQUFXLGFBQWEsS0FBSyxNQUFNLE1BQU0sS0FBTTtBQUNyRCxrQkFBTSxLQUFLLEtBQUssS0FBSztBQUNyQixrQkFBTSxLQUFLLEtBQUssS0FBSztBQUNyQixnQkFBSSxLQUFLLE9BQU8sTUFBTSxLQUFLLE9BQU8sRUFBRSxRQUFRLE1BQU0sS0FBSyxNQUFNLE1BQU0sS0FBSyxNQUFNLEVBQUUsU0FBUyxHQUFJO0FBRzdGLGtCQUFNLE9BQU8sS0FBSyxLQUFLO0FBQ3ZCLGtCQUFNLE9BQU8sS0FBSyxLQUFLO0FBQ3ZCLGtCQUFNLE1BQU0sS0FBSyxLQUFLLElBQUksS0FBSztBQUMvQixrQkFBTSxNQUFNLEtBQUssS0FBSyxJQUFJLEtBQUs7QUFDL0Isa0JBQU0sTUFBTSxLQUFLLEtBQUssSUFBSSxLQUFLO0FBQy9CLGtCQUFNLE1BQU0sS0FBSyxLQUFLLElBQUksS0FBSztBQUMvQixjQUFFLFlBQVksS0FBSyxLQUFLLE1BQU0sSUFBSTtBQUNsQyxjQUFFLFlBQVksS0FBSyxLQUFLLE1BQU0sSUFBSTtBQUFBLFVBQ3BDO0FBQUEsUUFDRjtBQUFBLE1BQ0YsT0FBTztBQUVMLFVBQUUsVUFBVSxTQUFVLElBQUk7QUFDMUIsVUFBRSxVQUFVLEtBQUssVUFBVSxJQUFJO0FBQy9CLFVBQUUsV0FBVyxFQUFFLEdBQUcsRUFBRSxHQUFHLEVBQUUsTUFBTTtBQUMvQixVQUFFLGFBQWEsRUFBRSxHQUFHLEVBQUUsR0FBRyxFQUFFLE1BQU07QUFFakMsY0FBTSxNQUFNLEVBQUUsU0FBUyxJQUFJLElBQUk7QUFDL0IsY0FBTSxVQUFVLEtBQUssVUFBVSxNQUFNO0FBQ3JDLGlCQUFTLE9BQU8sR0FBRyxRQUFRLEdBQUcsUUFBUTtBQUNwQyxnQkFBTSxLQUFNLEVBQUUsU0FBUyxPQUFRO0FBQy9CLGdCQUFNLFFBQVEsT0FBUSxPQUFPLElBQUs7QUFDbEMsWUFBRSxVQUFVLEdBQUcsT0FBTyxNQUFNLElBQUksVUFBVyxVQUFVLEtBQUs7QUFDMUQsbUJBQVMsTUFBTSxHQUFHLE1BQU0sR0FBRyxPQUFPO0FBQ2hDLGtCQUFNLFNBQVMsVUFBVSxPQUFRLEtBQUssS0FBSyxJQUFLLEtBQUssT0FBTztBQUM1RCxrQkFBTSxPQUFPLFNBQVMsTUFBTTtBQUM1QixjQUFFLFVBQVU7QUFDWixjQUFFLElBQUksRUFBRSxHQUFHLEVBQUUsR0FBRyxJQUFJLEtBQUssSUFBSSxRQUFRLElBQUksR0FBRyxLQUFLLElBQUksUUFBUSxJQUFJLENBQUM7QUFDbEUsY0FBRSxXQUFXO0FBQUEsVUFDZjtBQUFBLFFBQ0Y7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUFBLElBRU8saUJBQThCO0FBQ25DLFlBQU0sWUFBWSxLQUFLLFVBQVUsT0FBTyxDQUFDLE1BQU0sRUFBRSxLQUFLO0FBQ3RELGFBQU87QUFBQSxRQUNMLFFBQVEsS0FBSztBQUFBLFFBQ2IsT0FBTyxLQUFLLG9CQUFvQjtBQUFBLFFBQ2hDLGFBQWEsT0FBTztBQUFBLFFBQ3BCLFdBQVcsS0FBSyxPQUFPLFFBQVE7QUFBQSxRQUMvQixlQUFlLFVBQVU7QUFBQSxRQUN6QixnQkFBZ0IsVUFBVSxPQUFPLENBQUMsTUFBTSxFQUFFLE9BQU8sRUFBRTtBQUFBLFFBQ25ELFdBQVcsS0FBSztBQUFBLFFBQ2hCLGNBQWMsS0FBSztBQUFBLFFBQ25CLE9BQU8sS0FBSztBQUFBLFFBQ1osV0FBVyxLQUFLO0FBQUEsUUFDaEIsa0JBQWtCLEtBQUs7QUFBQSxRQUN2QixrQkFBa0IsS0FBSztBQUFBLFFBQ3ZCLGdCQUFnQixLQUFLO0FBQUEsUUFDckIsV0FBVyxLQUFLO0FBQUEsUUFDaEIsT0FBTyxVQUFVLFFBQVE7QUFBQSxNQUMzQjtBQUFBLElBQ0Y7QUFBQSxJQUVRLFVBQWdCO0FBQ3RCLFdBQUssSUFBSSxLQUFLLE9BQU8sS0FBSyxlQUFlLENBQUM7QUFBQSxJQUM1QztBQUFBLEVBQ0Y7OztBUXY2Q08sV0FBUyxtQkFBbUIsT0FBd0I7QUFDekQsVUFBTSxVQUFVLFNBQVMsZUFBZSxVQUFVO0FBQ2xELFVBQU0sZUFBZSxTQUFTLGVBQWUsZUFBZTtBQUM1RCxVQUFNLGVBQWUsU0FBUyxlQUFlLGVBQWU7QUFDNUQsVUFBTSxrQkFBa0IsU0FBUyxlQUFlLGtCQUFrQjtBQUVsRSxVQUFNLFVBQVUsU0FBUyxlQUFlLFVBQVU7QUFDbEQsVUFBTSxlQUFlLFNBQVMsZUFBZSxnQkFBZ0I7QUFDN0QsVUFBTSxpQkFBaUIsU0FBUyxlQUFlLGtCQUFrQjtBQUNqRSxVQUFNLFdBQVcsU0FBUyxlQUFlLFdBQVc7QUFDcEQsVUFBTSxXQUFXLFNBQVMsZUFBZSxXQUFXO0FBQ3BELFVBQU0sVUFBVSxTQUFTLGVBQWUsVUFBVTtBQUNsRCxVQUFNLGdCQUFnQixTQUFTLGVBQWUsaUJBQWlCO0FBQy9ELFVBQU0sZ0JBQWdCLFNBQVMsZUFBZSxnQkFBZ0I7QUFFOUQsVUFBTSxXQUFXLFNBQVMsZUFBZSxXQUFXO0FBQ3BELFVBQU0sVUFBVSxTQUFTLGVBQWUsVUFBVTtBQUNsRCxVQUFNLFdBQVcsU0FBUyxlQUFlLFdBQVc7QUFDcEQsVUFBTSxjQUFjLFNBQVMsZUFBZSxlQUFlO0FBQzNELFVBQU0sV0FBVyxTQUFTLGVBQWUsV0FBVztBQUNwRCxVQUFNLGlCQUFpQixTQUFTLGVBQWUsaUJBQWlCO0FBQ2hFLFVBQU0sY0FBYyxTQUFTLGVBQWUsY0FBYztBQUMxRCxVQUFNLFlBQVksU0FBUyxlQUFlLGFBQWE7QUFDdkQsVUFBTSxTQUFTLFNBQVMsZUFBZSxTQUFTO0FBRWhELFVBQU0sY0FBYyxTQUFTLGVBQWUsY0FBYztBQUMxRCxVQUFNLGFBQWEsU0FBUyxlQUFlLGFBQWE7QUFDeEQsVUFBTSxZQUFZLFNBQVMsZUFBZSxZQUFZO0FBQ3RELFVBQU0sYUFBYSxTQUFTLGVBQWUsYUFBYTtBQUN4RCxVQUFNLGFBQWEsU0FBUyxlQUFlLGFBQWE7QUFDeEQsVUFBTSxZQUFZLFNBQVMsZUFBZSxZQUFZO0FBRXRELFVBQU0sVUFBVSxTQUFTLGVBQWUsVUFBVTtBQUNsRCxVQUFNLFVBQVUsU0FBUyxlQUFlLFVBQVU7QUFDbEQsVUFBTSxTQUFTLFNBQVMsZUFBZSxTQUFTO0FBRWhELFVBQU0sYUFBYSxNQUFNLEtBQUssU0FBUyxpQkFBb0MsZUFBZSxDQUFDO0FBRzNGLFFBQUksT0FBTyxjQUFjLE9BQU8sV0FBVyxtQkFBbUIsRUFBRSxTQUFTO0FBQ3ZFLGtCQUFZLGNBQWM7QUFBQSxJQUM1QjtBQUdBLFVBQU0sSUFBSSxHQUFHLFNBQVMsTUFBTTtBQUMxQixjQUFRLFdBQVc7QUFDbkIsY0FBUSxjQUFjO0FBQUEsSUFDeEIsQ0FBQztBQUdELFlBQVEsaUJBQWlCLFNBQVMsTUFBTSxNQUFNLGFBQWEsQ0FBQztBQUM1RCxpQkFBYSxpQkFBaUIsU0FBUyxNQUFNLE1BQU0sZUFBZSxDQUFDO0FBQ25FLG1CQUFlLGlCQUFpQixTQUFTLE1BQU0sTUFBTSxvQkFBb0IsQ0FBQztBQUMxRSxhQUFTLGlCQUFpQixTQUFTLE1BQU0sTUFBTSxvQkFBb0IsQ0FBQztBQUNwRSxhQUFTLGlCQUFpQixTQUFTLE1BQU0sTUFBTSxjQUFjLENBQUM7QUFDOUQsa0JBQWMsaUJBQWlCLFNBQVMsTUFBTSxNQUFNLG9CQUFvQixDQUFDO0FBQ3pFLGtCQUFjLGlCQUFpQixTQUFTLE1BQU0sTUFBTSxrQkFBa0IsQ0FBQztBQUV2RSxZQUFRLGlCQUFpQixTQUFTLE1BQU07QUFDdEMsWUFBTSxRQUFRLFVBQVUsV0FBVztBQUNuQyxjQUFRLGNBQWMsUUFBUSxTQUFTO0FBQUEsSUFDekMsQ0FBQztBQUVELGVBQVcsT0FBTyxZQUFZO0FBQzVCLFVBQUksaUJBQWlCLFNBQVMsTUFBTTtBQUNsQyxjQUFNLE9BQU8sSUFBSSxRQUFRO0FBQ3pCLFlBQUksS0FBTSxPQUFNLGVBQWUsSUFBSTtBQUFBLE1BQ3JDLENBQUM7QUFBQSxJQUNIO0FBRUEsVUFBTSxXQUFXLENBQUMsU0FBc0I7QUFFdEMsbUJBQWEsVUFBVSxPQUFPLFVBQVUsS0FBSyxXQUFXLE9BQU87QUFDL0QsbUJBQWEsVUFBVSxPQUFPLFVBQVUsS0FBSyxXQUFXLFlBQVk7QUFDcEUsc0JBQWdCLFVBQVUsT0FBTyxVQUFVLEtBQUssV0FBVyxVQUFVO0FBQ3JFLGNBQVEsVUFBVSxPQUFPLFVBQVUsS0FBSyxXQUFXLFNBQVM7QUFFNUQscUJBQWUsY0FBYyxlQUFlLEtBQUssVUFBVSxlQUFlLENBQUM7QUFDM0UsY0FBUSxjQUFjLEtBQUssUUFBUSxTQUFTO0FBRzVDLGVBQVMsY0FBYyxHQUFHLEtBQUssS0FBSyxNQUFNLEtBQUssV0FBVztBQUMxRCxjQUFRLGNBQWMsR0FBRyxLQUFLLGFBQWE7QUFDM0MsZUFBUyxjQUFjLEtBQUssTUFBTSxlQUFlO0FBRWpELFlBQU0sTUFBTSxLQUFLLGVBQWUsSUFBSSxLQUFLLElBQUksR0FBSSxLQUFLLFlBQVksS0FBSyxlQUFnQixHQUFHLElBQUk7QUFDOUYsZUFBUyxjQUFjLEdBQUcsS0FBSyxVQUFVLFFBQVEsQ0FBQyxDQUFDO0FBQ25ELGtCQUFZLE1BQU0sUUFBUSxHQUFHLElBQUksUUFBUSxDQUFDLENBQUM7QUFDM0MsWUFBTSxTQUFTLEtBQUssYUFBYTtBQUNqQyxrQkFBWSxVQUFVLE9BQU8sV0FBVyxNQUFNO0FBQzlDLGVBQVMsTUFBTSxRQUFRLFNBQVMsWUFBWTtBQUc1QyxpQkFBVyxPQUFPLFlBQVk7QUFDNUIsWUFBSSxVQUFVLE9BQU8sVUFBVSxJQUFJLFFBQVEsU0FBUyxLQUFLLGdCQUFnQjtBQUFBLE1BQzNFO0FBR0EsWUFBTSxRQUFRLEtBQUssTUFBTSxLQUFLLGdCQUFnQjtBQUM5QyxZQUFNLFVBQVUsU0FBUztBQUN6QixhQUFPLE1BQU0sUUFBUSxHQUFHLEtBQUs7QUFDN0Isb0JBQWMsV0FBVyxDQUFDO0FBQzFCLG9CQUFjLFVBQVUsT0FBTyxTQUFTLE9BQU87QUFDL0MsZ0JBQVUsY0FBYyxVQUNwQixLQUFLLGlCQUFpQixJQUNwQixzQkFBaUIsS0FBSyxjQUFjLE1BQ3BDLDJCQUNGLHFCQUFnQixLQUFLO0FBR3pCLFVBQUksS0FBSyxXQUFXLGNBQWM7QUFDaEMsb0JBQVksY0FBYyxLQUFLLFlBQVksd0JBQXdCO0FBQ25FLG1CQUFXLGNBQWMsS0FBSyxZQUFZLHlCQUF5QixTQUFTLEtBQUssS0FBSztBQUN0RixrQkFBVSxjQUFjLEtBQUssWUFDekIseUdBQ0EsR0FBRyxLQUFLLFNBQVM7QUFDckIsbUJBQVcsY0FBYyxJQUFJLEtBQUssZUFBZSxlQUFlLENBQUM7QUFDakUsbUJBQVcsY0FBYyxLQUFLLE1BQU0sZUFBZTtBQUNuRCxrQkFBVSxjQUFjLEtBQUssVUFBVSxlQUFlO0FBQ3RELHFCQUFhLGNBQWMsS0FBSyxZQUFZLGVBQWU7QUFBQSxNQUM3RDtBQUdBLFVBQUksS0FBSyxXQUFXLFlBQVk7QUFDOUIsZ0JBQVEsY0FBYyxHQUFHLEtBQUssS0FBSyxNQUFNLEtBQUssV0FBVztBQUN6RCxnQkFBUSxjQUFjLEtBQUssTUFBTSxlQUFlO0FBQ2hELGVBQU8sY0FBYyxLQUFLLFVBQVUsZUFBZTtBQUFBLE1BQ3JEO0FBQUEsSUFDRjtBQUVBLFVBQU0sSUFBSSxHQUFHLE9BQU8sUUFBUTtBQUFBLEVBQzlCOzs7QVRqSUEsaUJBQWUsT0FBc0I7QUFFbkMsUUFBSSxTQUFTLFNBQVMsU0FBUyxNQUFNLE9BQU87QUFDMUMsVUFBSTtBQUNGLGNBQU0sU0FBUyxNQUFNO0FBQUEsTUFDdkIsUUFBUTtBQUFBLE1BRVI7QUFBQSxJQUNGO0FBR0EsU0FBSyxVQUFVLEtBQUs7QUFFcEIsVUFBTSxZQUFZLElBQUksVUFBVTtBQUNoQyx1QkFBbUIsU0FBUztBQUU1QixVQUFNLFNBQXVDO0FBQUEsTUFDM0MsTUFBTSxlQUFBQyxRQUFPO0FBQUEsTUFDYixRQUFRO0FBQUEsTUFDUixPQUFPLE9BQU87QUFBQSxNQUNkLFFBQVEsT0FBTztBQUFBLE1BQ2YsaUJBQWlCO0FBQUEsTUFDakIsT0FBTztBQUFBLFFBQ0wsTUFBTSxlQUFBQSxRQUFPLE1BQU07QUFBQSxRQUNuQixZQUFZLGVBQUFBLFFBQU8sTUFBTTtBQUFBLE1BQzNCO0FBQUEsTUFDQSxRQUFRO0FBQUEsUUFDTixXQUFXO0FBQUEsUUFDWCxjQUFjO0FBQUEsTUFDaEI7QUFBQSxNQUNBLE9BQU8sQ0FBQyxTQUFTO0FBQUEsSUFDbkI7QUFFQSxVQUFNLE9BQU8sSUFBSSxlQUFBQSxRQUFPLEtBQUssTUFBTTtBQUduQyxTQUFLLE9BQU8sS0FBSyxTQUFTLE1BQU07QUFDOUIsWUFBTSxTQUFTLEtBQUs7QUFDcEIsVUFBSSxRQUFRO0FBQ1YsZUFBTyxpQkFBaUIsb0JBQW9CLENBQUMsT0FBTztBQUNsRCxhQUFHLGVBQWU7QUFDbEIsb0JBQVUsVUFBVTtBQUFBLFFBQ3RCLENBQUM7QUFDRCxlQUFPLGlCQUFpQix3QkFBd0IsTUFBTTtBQUNwRCxvQkFBVSxXQUFXO0FBQUEsUUFDdkIsQ0FBQztBQUFBLE1BQ0g7QUFBQSxJQUNGLENBQUM7QUFHRCxXQUFPLE9BQU87QUFBQSxNQUNaLElBQUksUUFBUTtBQUNWLGNBQU0sT0FBTyxVQUFVLGVBQWU7QUFDdEMsZUFBTztBQUFBLFVBQ0wsUUFBUSxLQUFLO0FBQUEsVUFDYixPQUFPLEtBQUs7QUFBQSxVQUNaLE9BQU8sS0FBSyxZQUFZLElBQUksSUFBSTtBQUFBLFVBQ2hDLE9BQU8sS0FBSztBQUFBLFVBQ1osZUFBZSxLQUFLO0FBQUEsVUFDcEIsV0FBVyxLQUFLLE1BQU0sS0FBSyxZQUFZLEVBQUUsSUFBSTtBQUFBLFVBQzdDLGtCQUFrQixLQUFLO0FBQUEsVUFDdkIsa0JBQWtCLEtBQUssTUFBTSxLQUFLLGdCQUFnQjtBQUFBLFVBQ2xELFFBQVE7QUFBQSxZQUNOLEdBQUc7QUFBQSxZQUNILEdBQUc7QUFBQSxZQUNILFVBQVUsS0FBSyxNQUFNLFVBQVUsV0FBVyxHQUFHLElBQUk7QUFBQSxZQUNqRCxVQUFVLEtBQUssTUFBTSxVQUFVLFdBQVcsR0FBRyxJQUFJO0FBQUEsVUFDbkQ7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUFBLE1BQ0EsSUFBSSxTQUFpQjtBQUNuQixrQkFBVSxJQUFJLE9BQU87QUFBQSxNQUN2QjtBQUFBLE1BQ0EsUUFBUTtBQUNOLGtCQUFVLFVBQVU7QUFBQSxNQUN0QjtBQUFBLE1BQ0EsU0FBUztBQUNQLGtCQUFVLFdBQVc7QUFBQSxNQUN2QjtBQUFBLE1BQ0EsWUFBWTtBQUNWLGtCQUFVLGFBQWE7QUFBQSxNQUN6QjtBQUFBLE1BQ0EsZUFBZSxNQUFvQjtBQUNqQyxrQkFBVSxlQUFlLElBQUk7QUFBQSxNQUMvQjtBQUFBLE1BQ0Esb0JBQW9CO0FBQ2xCLGtCQUFVLGtCQUFrQjtBQUFBLE1BQzlCO0FBQUEsTUFDQSxTQUFTLFVBQWtCLFlBQXFCO0FBQzlDLGtCQUFVLFNBQVMsVUFBVSxVQUFVO0FBQUEsTUFDekM7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUVBLE9BQUssS0FBSzsiLAogICJuYW1lcyI6IFsiRXZlbnRFbWl0dGVyIiwgImltcG9ydF9waGFzZXIiLCAiRXZlbnRFbWl0dGVyIiwgIlBoYXNlciIsICJQaGFzZXIiXQp9Cg==
