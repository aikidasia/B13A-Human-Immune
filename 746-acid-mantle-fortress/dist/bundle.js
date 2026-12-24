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

  // ../tmp/pf-build-phaser-shim-4TBiaU/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-4TBiaU/phaser-global-shim.cjs"(exports, module) {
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

  // src/scenes/FortressScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/config.ts
  var BIOME_ORDER = ["forearm", "palm", "scalp"];
  var BIOME_CONFIGS = {
    forearm: {
      id: "forearm",
      name: "Forearm",
      subtitle: "Dry Salty Desert",
      idealPhMin: 4.5,
      idealPhMax: 5.5,
      basePhDrift: 0.015,
      sebumDecayRate: 1.55,
      uvMultiplier: 1.45,
      humidityMultiplier: 0.85,
      washMultiplier: 1,
      maxSentinels: 6,
      energyMultiplier: 1,
      armorFactor: 1,
      palette: {
        farHill: 14261074,
        midHill: 13139259,
        frontHill: 11888170,
        crestStroke: 16041851,
        accent: 15774282,
        hexAccent: "#f0b24a"
      }
    },
    palm: {
      id: "palm",
      name: "Palm",
      subtitle: "Thick Sweat Ridges",
      idealPhMin: 4.5,
      idealPhMax: 5.5,
      basePhDrift: 0.028,
      sebumDecayRate: 1.15,
      uvMultiplier: 0.9,
      humidityMultiplier: 1.45,
      washMultiplier: 1.35,
      maxSentinels: 6,
      energyMultiplier: 0.95,
      armorFactor: 1.25,
      palette: {
        farHill: 13204308,
        midHill: 11689788,
        frontHill: 10045996,
        crestStroke: 15772038,
        accent: 15235930,
        hexAccent: "#e87b5a"
      }
    },
    scalp: {
      id: "scalp",
      name: "Scalp",
      subtitle: "Rich Follicle Oasis",
      idealPhMin: 4.5,
      idealPhMax: 5.4,
      basePhDrift: 0.032,
      sebumDecayRate: 0.95,
      uvMultiplier: 1.05,
      humidityMultiplier: 1.35,
      washMultiplier: 1.15,
      maxSentinels: 7,
      energyMultiplier: 1.35,
      armorFactor: 0.9,
      palette: {
        farHill: 12417600,
        midHill: 10443305,
        frontHill: 8405531,
        crestStroke: 15909227,
        accent: 14393403,
        hexAccent: "#dba03b"
      }
    }
  };
  var BASE_ACTION_COSTS = {
    sentinel: 20,
    lipid: 24,
    ph: 14,
    shield: 34
  };
  var WEATHER_META = {
    clear: {
      label: "Warm Acid-Mantle Calm",
      hint: "Steady dermal balance \u2014 grow sentinels and reinforce lipids.",
      color: "#f2c16b",
      tint: 16770229
    },
    uv_heat: {
      label: "Intense UV Heat Wave",
      hint: "Sebum moisture evaporates rapidly! Apply Lipid Barriers.",
      color: "#ff9642",
      tint: 16752704
    },
    humidity_downpour: {
      label: "Sweaty Humidity Downpour",
      hint: "Sweat shifts pH alkaline & feeds fungi! Balance pH now.",
      color: "#5cc4b8",
      tint: 6079672
    },
    wash_tide: {
      label: "Chemical Wash Tide",
      hint: "Harsh scrubbing strips lipids! Raise Enzyme Shields or Lipid Barriers.",
      color: "#9ee7f5",
      tint: 10414069
    }
  };
  var ROUNDS = [
    {
      round: 1,
      title: "Dawn on the Epidermis",
      duration: 36,
      spawnInterval: 4.3,
      fungusWeight: 0.45,
      invaderHpScale: 1,
      invaderSpeedScale: 1,
      weatherSchedule: [{ at: 14, type: "uv_heat", duration: 12 }]
    },
    {
      round: 2,
      title: "Humid Afternoon",
      duration: 40,
      spawnInterval: 3.6,
      fungusWeight: 0.58,
      invaderHpScale: 1.15,
      invaderSpeedScale: 1.08,
      weatherSchedule: [
        { at: 10, type: "humidity_downpour", duration: 13 },
        { at: 27, type: "uv_heat", duration: 9 }
      ]
    },
    {
      round: 3,
      title: "The Harsh Scrubbing",
      duration: 42,
      spawnInterval: 3.1,
      fungusWeight: 0.48,
      invaderHpScale: 1.28,
      invaderSpeedScale: 1.14,
      weatherSchedule: [
        { at: 9, type: "wash_tide", duration: 11 },
        { at: 25, type: "humidity_downpour", duration: 12 }
      ]
    },
    {
      round: 4,
      title: "Fungal Monsoon",
      duration: 45,
      spawnInterval: 2.65,
      fungusWeight: 0.55,
      invaderHpScale: 1.42,
      invaderSpeedScale: 1.2,
      weatherSchedule: [
        { at: 7, type: "uv_heat", duration: 11 },
        { at: 21, type: "wash_tide", duration: 11 },
        { at: 34, type: "humidity_downpour", duration: 10 }
      ]
    },
    {
      round: 5,
      title: "Tempest of the Acid Mantle",
      duration: 48,
      spawnInterval: 2.25,
      fungusWeight: 0.5,
      invaderHpScale: 1.6,
      invaderSpeedScale: 1.28,
      weatherSchedule: [
        { at: 6, type: "humidity_downpour", duration: 11 },
        { at: 19, type: "wash_tide", duration: 11 },
        { at: 33, type: "uv_heat", duration: 12 }
      ]
    }
  ];
  var UPGRADES = {
    lipid_formulas: {
      id: "lipid_formulas",
      name: "Specialized Lipid Formulas",
      badge: "BARRIER +",
      description: "Lipid patches restore +35% more Sebum & Barrier, resist Chemical Wash Tides, and slow UV drying.",
      maxLevel: 3,
      accentColor: "#f5b841"
    },
    sentinel_flagella: {
      id: "sentinel_flagella",
      name: "Sentinel Flagella",
      badge: "FLORA +",
      description: "S. epidermidis patrol 30% faster, deal +30% crowd-out damage, and gain strong knockback resistance.",
      maxLevel: 3,
      accentColor: "#f08c4b"
    },
    enzyme_shields: {
      id: "enzyme_shields",
      name: "Temporary Enzyme Shields",
      badge: "SHIELD +",
      description: "Enzyme Shields last +2.5s longer, cost less Bio-Energy, and actively zap invaders inside the dome.",
      maxLevel: 3,
      accentColor: "#56c7b8"
    },
    peptide_surge: {
      id: "peptide_surge",
      name: "Acidic Peptide Surge",
      badge: "pH +",
      description: "Balance pH stabilizes biomes longer and radiates an acidic pulse that weakens nearby pathogens.",
      maxLevel: 3,
      accentColor: "#e26a5a"
    },
    follicle_nursery: {
      id: "follicle_nursery",
      name: "Follicle Nursery",
      badge: "BIO +",
      description: "+1 max sentinel capacity per biome and +22% passive Bio-Energy harvest from healthy flora.",
      maxLevel: 3,
      accentColor: "#d4a648"
    }
  };
  function getRoundConfig(round) {
    if (round <= ROUNDS.length) {
      return ROUNDS[round - 1];
    }
    const extra = round - ROUNDS.length;
    return {
      round,
      title: `Endless Storm ${round}`,
      duration: 48 + Math.min(12, extra * 3),
      spawnInterval: Math.max(1.4, 2.25 - extra * 0.14),
      fungusWeight: 0.5,
      invaderHpScale: 1.6 + extra * 0.22,
      invaderSpeedScale: 1.28 + extra * 0.05,
      weatherSchedule: [
        { at: 6, type: "wash_tide", duration: 11 },
        { at: 20, type: "humidity_downpour", duration: 12 },
        { at: 35, type: "uv_heat", duration: 11 }
      ]
    };
  }

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/events.ts
  var gameEvents = new eventemitter3_default();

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
  var FortressAudio = class {
    manager;
    loaded = false;
    loadingPromise = null;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.36,
        sfxVolume: 0.65,
        muteStorageKey: "acid_mantle_fortress_muted",
        defaultSfxMinGapMs: 55
      });
      gameEvents.on("sfx:play", (key) => {
        this.playSfx(key);
      });
    }
    unlockAndStartBgm() {
      this.manager.unlock();
      void this.ensureLoaded().then(() => {
        if (!this.bgmStarted) {
          this.bgmStarted = true;
          this.manager.playBgm("bgm", { loop: true, volume: 0.36, fadeMs: 600 });
        }
      });
    }
    async ensureLoaded() {
      if (this.loaded) return;
      if (!this.loadingPromise) {
        this.loadingPromise = this.manager.load({
          bgm: "assets/audio/bgm_dermal_pulse.mp3",
          deploy: "assets/audio/sfx_deploy.wav",
          lipid: "assets/audio/sfx_lipid.wav",
          ph: "assets/audio/sfx_ph.wav",
          shield: "assets/audio/sfx_shield.wav",
          breach: "assets/audio/sfx_breach.wav",
          defeat: "assets/audio/sfx_defeat.wav",
          weather: "assets/audio/sfx_weather.wav",
          round_win: "assets/audio/sfx_round_win.wav",
          click: "assets/audio/sfx_click.wav"
        }).then(() => {
          this.loaded = true;
        });
      }
      return this.loadingPromise;
    }
    playSfx(key) {
      if (!this.loaded) return;
      this.manager.playSfx(key, { jitter: 0.06 });
    }
    toggleMute() {
      this.manager.unlock();
      this.manager.toggleMute();
      return this.manager.isMuted();
    }
    isMuted() {
      return this.manager.isMuted();
    }
  };
  var fortressAudio = new FortressAudio();

  // src/scenes/FortressScene.ts
  var FortressScene = class extends import_phaser.default.Scene {
    screen = "title";
    paused = false;
    round = 1;
    endless = false;
    roundElapsed = 0;
    roundDuration = ROUNDS[0].duration;
    score = 0;
    integrity = 100;
    bioEnergy = 65;
    bioIncomePerSec = 4.5;
    selectedBiome = "forearm";
    breachesSuffered = 0;
    invadersRepelled = 0;
    shieldCooldown = 0;
    biomes;
    upgrades;
    upgradeChoices = [];
    weather = {
      type: "clear",
      label: WEATHER_META.clear.label,
      hint: WEATHER_META.clear.hint,
      remaining: 0,
      duration: 0
    };
    weatherTriggered = /* @__PURE__ */ new Set();
    sentinels = [];
    invaders = [];
    floaters = [];
    rings = [];
    weatherParticles = [];
    nextEntityId = 1;
    spawnTimer = 2.2;
    snapshotAccum = 0;
    worldTime = 0;
    // Display objects
    bgTile;
    terrainGfx;
    overlayGfx;
    weatherGfx;
    biomeLabels;
    lipidIcons;
    enzymeOrbs;
    // Cached viewport dimensions
    viewW = 1280;
    viewH = 720;
    // Gamepad edge-trigger memory
    prevPadButtons = [];
    prevPadAxis = 0;
    // Bound event listeners for clean shutdown
    onUiStart = () => this.startGame();
    onUiRestart = () => this.restartGame();
    onUiTogglePause = () => this.togglePause();
    onUiSelectBiome = (id) => this.selectBiome(id);
    onUiAction = (action, biomeId) => this.performAction(action, biomeId);
    onUiChooseUpgrade = (id) => this.chooseUpgrade(id);
    onUiContinueEndless = () => this.continueEndless();
    onScaleResize = (gameSize) => {
      this.layoutScene(gameSize.width, gameSize.height);
    };
    constructor() {
      super("FortressScene");
      this.upgrades = {
        lipid_formulas: 0,
        sentinel_flagella: 0,
        enzyme_shields: 0,
        peptide_surge: 0,
        follicle_nursery: 0
      };
      this.biomes = {
        forearm: this.createInitialBiome("forearm", 5, 76, 56, 55),
        palm: this.createInitialBiome("palm", 5.1, 72, 54, 55),
        scalp: this.createInitialBiome("scalp", 5, 82, 58, 55)
      };
    }
    preload() {
      this.load.image("bg_dermal_horizon", "assets/backgrounds/bg_dermal_horizon.png");
      this.load.image("sentinel_staph", "assets/sprites/sentinel_staph.png");
      this.load.image("invader_fungus", "assets/sprites/invader_fungus.png");
      this.load.image("invader_bacteria", "assets/sprites/invader_bacteria.png");
      this.load.image("lipid_shield", "assets/sprites/lipid_shield.png");
      this.load.image("enzyme_orb", "assets/sprites/enzyme_orb.png");
    }
    create() {
      this.viewW = Math.max(320, this.scale.width || window.innerWidth);
      this.viewH = Math.max(240, this.scale.height || window.innerHeight);
      this.sentinels = [];
      this.invaders = [];
      this.floaters = [];
      this.rings = [];
      this.weatherParticles = [];
      this.prevPadButtons = [];
      this.prevPadAxis = 0;
      this.bgTile = this.add.tileSprite(0, 0, this.viewW, this.viewH, "bg_dermal_horizon");
      this.bgTile.setOrigin(0, 0);
      this.bgTile.setDepth(0);
      this.terrainGfx = this.add.graphics().setDepth(5);
      this.overlayGfx = this.add.graphics().setDepth(22);
      this.weatherGfx = this.add.graphics().setDepth(30);
      this.biomeLabels = {};
      this.lipidIcons = {};
      this.enzymeOrbs = {};
      for (const id of BIOME_ORDER) {
        const cfg = BIOME_CONFIGS[id];
        const lbl = this.add.text(0, 0, `${cfg.name.toUpperCase()} \xB7 ${cfg.subtitle}`, {
          fontFamily: '"Lilita One", sans-serif',
          fontSize: "15px",
          color: "#fff4df",
          stroke: "#36170a",
          strokeThickness: 4
        }).setOrigin(0.5, 0.5).setDepth(24);
        this.biomeLabels[id] = lbl;
        const lipidImg = this.add.image(0, 0, "lipid_shield").setDepth(12).setAlpha(0.85).setScale(0.18);
        this.lipidIcons[id] = lipidImg;
        const orbImg = this.add.image(0, 0, "enzyme_orb").setDepth(26).setAlpha(0).setScale(0.32);
        this.enzymeOrbs[id] = orbImg;
      }
      this.resetRunState("title");
      this.layoutScene(this.viewW, this.viewH);
      this.input.on("pointerdown", (pointer) => {
        if (this.screen !== "playing" || this.paused) return;
        fortressAudio.unlockAndStartBgm();
        const idx = Math.min(2, Math.max(0, Math.floor(pointer.x / Math.max(1, this.viewW) * 3)));
        const clickedBiome = BIOME_ORDER[idx];
        if (clickedBiome !== this.selectedBiome) {
          this.selectBiome(clickedBiome);
          gameEvents.emit("sfx:play", "click");
        } else {
          this.spawnRing(pointer.x, pointer.y, 16172115, 38, 0.35);
        }
      });
      this.input.keyboard?.on("keydown", (ev) => {
        if (this.screen === "title" && (ev.code === "Enter" || ev.code === "Space")) {
          fortressAudio.unlockAndStartBgm();
          this.startGame();
          return;
        }
        if (this.screen !== "playing") return;
        if (ev.code === "KeyP" || ev.code === "Escape") {
          this.togglePause();
          return;
        }
        if (this.paused) return;
        if (ev.code === "KeyQ") this.selectBiome("forearm");
        else if (ev.code === "KeyW") this.selectBiome("palm");
        else if (ev.code === "KeyE") this.selectBiome("scalp");
        else if (ev.code === "ArrowLeft" || ev.code === "KeyA") this.cycleBiome(-1);
        else if (ev.code === "ArrowRight" || ev.code === "KeyD") this.cycleBiome(1);
        else if (ev.code === "Digit1") this.performAction("sentinel");
        else if (ev.code === "Digit2") this.performAction("lipid");
        else if (ev.code === "Digit3") this.performAction("ph");
        else if (ev.code === "Digit4" || ev.code === "Space") this.performAction("shield");
      });
      gameEvents.on("ui:start", this.onUiStart);
      gameEvents.on("ui:restart", this.onUiRestart);
      gameEvents.on("ui:toggle-pause", this.onUiTogglePause);
      gameEvents.on("ui:select-biome", this.onUiSelectBiome);
      gameEvents.on("ui:action", this.onUiAction);
      gameEvents.on("ui:choose-upgrade", this.onUiChooseUpgrade);
      gameEvents.on("ui:continue-endless", this.onUiContinueEndless);
      this.scale.on("resize", this.onScaleResize);
      this.events.once(import_phaser.default.Scenes.Events.SHUTDOWN, () => {
        gameEvents.off("ui:start", this.onUiStart);
        gameEvents.off("ui:restart", this.onUiRestart);
        gameEvents.off("ui:toggle-pause", this.onUiTogglePause);
        gameEvents.off("ui:select-biome", this.onUiSelectBiome);
        gameEvents.off("ui:action", this.onUiAction);
        gameEvents.off("ui:choose-upgrade", this.onUiChooseUpgrade);
        gameEvents.off("ui:continue-endless", this.onUiContinueEndless);
        this.scale.off("resize", this.onScaleResize);
      });
      this.emitSnapshot();
    }
    resetRunState(targetScreen) {
      for (const s of this.sentinels) {
        s.sprite.destroy();
        s.aura.destroy();
      }
      this.sentinels = [];
      for (const inv of this.invaders) {
        inv.sprite.destroy();
        inv.hpBarBg.destroy();
        inv.hpBarFill.destroy();
      }
      this.invaders = [];
      for (const f of this.floaters) f.text.destroy();
      this.floaters = [];
      for (const r of this.rings) r.ring.destroy();
      this.rings = [];
      this.screen = targetScreen;
      this.paused = false;
      this.round = 1;
      this.endless = false;
      this.roundElapsed = 0;
      this.roundDuration = getRoundConfig(1).duration;
      this.score = 0;
      this.integrity = 100;
      this.bioEnergy = 65;
      this.selectedBiome = "forearm";
      this.breachesSuffered = 0;
      this.invadersRepelled = 0;
      this.shieldCooldown = 0;
      this.spawnTimer = 2;
      this.weatherTriggered.clear();
      this.setWeather("clear", 0);
      this.upgrades = {
        lipid_formulas: 0,
        sentinel_flagella: 0,
        enzyme_shields: 0,
        peptide_surge: 0,
        follicle_nursery: 0
      };
      this.upgradeChoices = [];
      this.biomes = {
        forearm: this.createInitialBiome("forearm", 5, 76, 56, 55),
        palm: this.createInitialBiome("palm", 5.1, 72, 54, 55),
        scalp: this.createInitialBiome("scalp", 5, 82, 58, 55)
      };
      for (const id of BIOME_ORDER) {
        this.spawnSentinel(id, 0.34);
        this.spawnSentinel(id, 0.66);
        this.recomputeBiomeStats(id);
      }
      this.initWeatherParticles();
      this.emitSnapshot();
    }
    createInitialBiome(id, ph, sebum, flora, lipidBarrier) {
      const cfg = BIOME_CONFIGS[id];
      return {
        id,
        name: cfg.name,
        subtitle: cfg.subtitle,
        ph,
        sebum,
        flora,
        lipidBarrier,
        acidMantle: 80,
        enzymeShieldTimer: 0,
        sentinelCount: 0,
        maxSentinels: cfg.maxSentinels,
        invaderCount: 0,
        breachFlash: 0,
        underAttack: false
      };
    }
    initWeatherParticles() {
      this.weatherParticles = [];
      for (let i = 0; i < 42; i++) {
        this.weatherParticles.push({
          x: Math.random() * this.viewW,
          y: Math.random() * this.viewH,
          vx: -15 - Math.random() * 20,
          vy: 120 + Math.random() * 140,
          size: 2 + Math.random() * 3,
          alpha: 0.25 + Math.random() * 0.45
        });
      }
    }
    // Public API for HUD & window.game
    startGame() {
      if (this.screen === "title") {
        this.screen = "playing";
        this.paused = false;
        this.roundElapsed = 0;
        this.spawnTimer = 1.6;
        this.emitSnapshot();
      }
    }
    restartGame() {
      this.resetRunState("playing");
    }
    togglePause() {
      if (this.screen !== "playing") return;
      this.paused = !this.paused;
      this.emitSnapshot();
    }
    pause() {
      if (this.screen === "playing") {
        this.paused = true;
        this.emitSnapshot();
      }
    }
    resume() {
      if (this.screen === "playing") {
        this.paused = false;
        this.emitSnapshot();
      }
    }
    selectBiome(id) {
      this.selectedBiome = id;
      const center = this.getBiomeCenter(id);
      this.spawnRing(center.x, center.y - 18, BIOME_CONFIGS[id].palette.accent, 44, 0.35);
      this.emitSnapshot();
    }
    cycleBiome(delta) {
      const idx = BIOME_ORDER.indexOf(this.selectedBiome);
      const next = BIOME_ORDER[(idx + delta + BIOME_ORDER.length) % BIOME_ORDER.length];
      this.selectBiome(next);
      gameEvents.emit("sfx:play", "click");
    }
    getActionCosts() {
      const shieldDiscount = this.upgrades.enzyme_shields * 4;
      return {
        sentinel: BASE_ACTION_COSTS.sentinel,
        lipid: BASE_ACTION_COSTS.lipid,
        ph: BASE_ACTION_COSTS.ph,
        shield: Math.max(18, BASE_ACTION_COSTS.shield - shieldDiscount)
      };
    }
    performAction(action, biomeId) {
      if (this.screen !== "playing" || this.paused) return false;
      const targetId = biomeId ?? this.selectedBiome;
      const biome = this.biomes[targetId];
      const costs = this.getActionCosts();
      const cost = costs[action];
      if (this.bioEnergy < cost) return false;
      const pos = this.getBiomeCenter(targetId);
      if (action === "sentinel") {
        if (biome.sentinelCount >= biome.maxSentinels) return false;
        this.bioEnergy -= cost;
        this.spawnSentinel(targetId, 0.2 + Math.random() * 0.6);
        biome.flora = Math.min(100, biome.flora + 10);
        this.spawnFloatingText(pos.x, pos.y - 54, "+S. epidermidis", "#ffe699");
        this.spawnRing(pos.x, pos.y - 16, 16172115, 56, 0.45);
        gameEvents.emit("sfx:play", "deploy");
      } else if (action === "lipid") {
        this.bioEnergy -= cost;
        const bonus = 1 + this.upgrades.lipid_formulas * 0.35;
        biome.sebum = Math.min(100, biome.sebum + 28 * bonus);
        biome.lipidBarrier = Math.min(100, biome.lipidBarrier + 38 * bonus);
        this.spawnFloatingText(pos.x, pos.y - 54, "+Lipid Barrier", "#f5b841");
        this.spawnRing(pos.x, pos.y - 14, 16103489, 72, 0.55);
        gameEvents.emit("sfx:play", "lipid");
      } else if (action === "ph") {
        this.bioEnergy -= cost;
        biome.ph = biome.ph + (5 - biome.ph) * 0.85;
        if (Math.abs(biome.ph - 5) < 0.25) biome.ph = 5;
        if (this.upgrades.peptide_surge > 0) {
          const dmg = 16 * this.upgrades.peptide_surge;
          for (const inv of this.invaders) {
            if (inv.biome === targetId) {
              inv.hp -= dmg;
              inv.hitFlash = 0.25;
            }
          }
        }
        this.spawnFloatingText(pos.x, pos.y - 54, "pH Balanced 5.0", "#7bd67c");
        this.spawnRing(pos.x, pos.y - 16, 8115836, 64, 0.48);
        gameEvents.emit("sfx:play", "ph");
      } else if (action === "shield") {
        if (this.shieldCooldown > 0.05) return false;
        this.bioEnergy -= cost;
        const duration = 6.5 + this.upgrades.enzyme_shields * 2.5;
        biome.enzymeShieldTimer = Math.max(biome.enzymeShieldTimer, duration);
        this.shieldCooldown = Math.max(4.5, 9 - this.upgrades.enzyme_shields * 1.2);
        this.spawnFloatingText(pos.x, pos.y - 60, "Enzyme Shield!", "#58c9b9");
        this.spawnRing(pos.x, pos.y - 24, 5818809, 92, 0.65);
        gameEvents.emit("sfx:play", "shield");
      }
      this.recomputeBiomeStats(targetId);
      this.emitSnapshot();
      return true;
    }
    chooseUpgrade(id) {
      if (this.screen !== "upgrade") return;
      const def = UPGRADES[id];
      if (this.upgrades[id] < def.maxLevel) {
        this.upgrades[id] += 1;
      }
      for (const bid of BIOME_ORDER) {
        const cfg = BIOME_CONFIGS[bid];
        this.biomes[bid].maxSentinels = cfg.maxSentinels + this.upgrades.follicle_nursery;
        this.biomes[bid].sebum = Math.min(100, this.biomes[bid].sebum + 14);
        this.biomes[bid].lipidBarrier = Math.min(100, this.biomes[bid].lipidBarrier + 18);
        this.biomes[bid].ph = this.biomes[bid].ph + (5 - this.biomes[bid].ph) * 0.45;
        this.recomputeBiomeStats(bid);
      }
      this.integrity = Math.min(100, this.integrity + 15);
      this.bioEnergy += 25;
      this.startNextRound();
    }
    continueEndless() {
      if (this.screen !== "victory") return;
      this.endless = true;
      this.startNextRound();
    }
    startNextRound() {
      this.round += 1;
      const cfg = getRoundConfig(this.round);
      this.roundElapsed = 0;
      this.roundDuration = cfg.duration;
      this.weatherTriggered.clear();
      this.setWeather("clear", 0);
      this.spawnTimer = 1.8;
      this.screen = "playing";
      this.paused = false;
      this.emitSnapshot();
    }
    // Deterministic simulation stepper for window.game.sim(seconds)
    sim(seconds) {
      const step = 1 / 60;
      let remaining = Math.max(0, seconds);
      while (remaining > 1e-6) {
        const dt = Math.min(step, remaining);
        this.stepSimulation(dt);
        remaining -= dt;
      }
      this.renderWorld();
      this.emitSnapshot();
    }
    update(_time, delta) {
      const dt = Math.min(0.05, Math.max(0, delta / 1e3));
      this.pollHardwareGamepad();
      this.stepSimulation(dt);
      this.renderWorld();
      this.snapshotAccum += dt;
      if (this.snapshotAccum >= 0.1) {
        this.snapshotAccum = 0;
        this.emitSnapshot();
      }
    }
    pollHardwareGamepad() {
      if (this.screen !== "playing" || this.paused) return;
      const pads = navigator.getGamepads?.();
      if (!pads) return;
      const pad = Array.from(pads).find((p) => p && p.connected);
      if (!pad) return;
      const ax = pad.axes[0] ?? 0;
      const dLeft = pad.buttons[14]?.pressed ?? false;
      const dRight = pad.buttons[15]?.pressed ?? false;
      const dir = dLeft || ax < -0.5 ? -1 : dRight || ax > 0.5 ? 1 : 0;
      if (dir !== 0 && this.prevPadAxis === 0) {
        this.cycleBiome(dir);
      }
      this.prevPadAxis = dir;
      const pressed = [
        pad.buttons[0]?.pressed ?? false,
        // A -> sentinel
        pad.buttons[1]?.pressed ?? false,
        // B -> lipid
        pad.buttons[2]?.pressed ?? false,
        // X -> ph
        pad.buttons[3]?.pressed ?? false
        // Y -> shield
      ];
      const actions = ["sentinel", "lipid", "ph", "shield"];
      for (let i = 0; i < 4; i++) {
        if (pressed[i] && !this.prevPadButtons[i]) {
          this.performAction(actions[i]);
        }
      }
      this.prevPadButtons = pressed;
    }
    stepSimulation(dt) {
      this.worldTime += dt;
      if (this.bgTile) {
        this.bgTile.tilePositionX += dt * 7;
      }
      this.updateVfx(dt);
      if (this.screen === "title") {
        this.updateSentinels(dt, false);
        return;
      }
      if (this.screen !== "playing" || this.paused) {
        return;
      }
      const rCfg = getRoundConfig(this.round);
      this.roundElapsed += dt;
      this.shieldCooldown = Math.max(0, this.shieldCooldown - dt);
      for (let i = 0; i < rCfg.weatherSchedule.length; i++) {
        const ev = rCfg.weatherSchedule[i];
        if (!this.weatherTriggered.has(i) && this.roundElapsed >= ev.at) {
          this.weatherTriggered.add(i);
          this.setWeather(ev.type, ev.duration);
          gameEvents.emit("sfx:play", "weather");
        }
      }
      if (this.weather.type !== "clear") {
        this.weather.remaining -= dt;
        if (this.weather.remaining <= 0) {
          this.setWeather("clear", 0);
        }
      }
      let totalIncome = 1.6;
      let integrityDrain = 0;
      const lipidResist = 1 - Math.min(0.6, this.upgrades.lipid_formulas * 0.2);
      const phResist = 1 - Math.min(0.5, this.upgrades.peptide_surge * 0.16);
      const nurseryMult = 1 + this.upgrades.follicle_nursery * 0.22;
      for (const id of BIOME_ORDER) {
        const cfg = BIOME_CONFIGS[id];
        const b = this.biomes[id];
        b.breachFlash = Math.max(0, b.breachFlash - dt * 1.6);
        if (b.enzymeShieldTimer > 0) {
          b.enzymeShieldTimer = Math.max(0, b.enzymeShieldTimer - dt);
        }
        const shielded = b.enzymeShieldTimer > 0;
        let sebumLoss = cfg.sebumDecayRate * lipidResist;
        let phDrift = cfg.basePhDrift * phResist;
        let barrierLoss = 0.9 * lipidResist;
        if (this.weather.type === "uv_heat") {
          sebumLoss += (shielded ? 1.2 : 5.4) * cfg.uvMultiplier * lipidResist;
          if (b.sebum < 35) b.flora = Math.max(0, b.flora - 2.6 * dt);
        } else if (this.weather.type === "humidity_downpour") {
          phDrift += (shielded ? 0.04 : 0.14) * cfg.humidityMultiplier * phResist;
          sebumLoss *= 0.6;
        } else if (this.weather.type === "wash_tide") {
          if (!shielded) {
            const washFactor = cfg.washMultiplier * lipidResist;
            if (b.lipidBarrier > 8) {
              barrierLoss += 11.5 * washFactor;
              sebumLoss += 3.2 * washFactor;
            } else {
              sebumLoss += 7.5 * washFactor;
              b.flora = Math.max(0, b.flora - 4.2 * dt);
              phDrift += 0.11 * washFactor;
            }
          }
        }
        b.sebum = import_phaser.default.Math.Clamp(b.sebum - sebumLoss * dt, 0, 100);
        b.lipidBarrier = import_phaser.default.Math.Clamp(b.lipidBarrier - barrierLoss * dt, 0, 100);
        b.ph = import_phaser.default.Math.Clamp(b.ph + phDrift * dt, 3.6, 8);
        const phOptimality = this.getPhScore(b.ph, cfg.idealPhMin, cfg.idealPhMax);
        const targetFlora = Math.min(100, b.sentinelCount * 17 + 12);
        const growthRate = (b.sebum > 25 ? 2.4 : 0.6) * (0.4 + 0.6 * phOptimality) * (shielded ? 1.4 : 1);
        if (b.flora < targetFlora) {
          b.flora = Math.min(targetFlora, b.flora + growthRate * dt);
        } else {
          b.flora = Math.max(0, b.flora - 0.8 * dt);
        }
        if (b.sentinelCount >= 3 && b.ph > 5.2 && this.weather.type !== "humidity_downpour") {
          b.ph = Math.max(5, b.ph - 0.025 * dt);
        }
        this.recomputeBiomeStats(id);
        totalIncome += b.flora / 100 * 1.9 * cfg.energyMultiplier * nurseryMult;
        if (b.acidMantle < 25) {
          integrityDrain += (25 - b.acidMantle) / 25 * 2.2;
        }
      }
      this.bioIncomePerSec = totalIncome;
      this.bioEnergy = Math.min(250, this.bioEnergy + totalIncome * dt);
      this.score += dt * (2 + this.getAvgAcidMantle() / 100 * 6);
      if (integrityDrain > 0) {
        this.integrity = Math.max(0, this.integrity - integrityDrain * dt);
      } else if (this.getAvgAcidMantle() > 70) {
        this.integrity = Math.min(100, this.integrity + 0.35 * dt);
      }
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0 && this.roundElapsed < this.roundDuration - 2.5) {
        this.spawnInvader(rCfg.fungusWeight, rCfg.invaderHpScale, rCfg.invaderSpeedScale);
        const weatherSpeedup = this.weather.type === "humidity_downpour" ? 0.82 : 1;
        this.spawnTimer = rCfg.spawnInterval * weatherSpeedup * (0.85 + Math.random() * 0.3);
      }
      this.updateSentinels(dt, true);
      this.updateInvaders(dt);
      this.updateWeatherParticles(dt);
      if (this.integrity <= 0) {
        this.integrity = 0;
        this.screen = "gameover";
        gameEvents.emit("sfx:play", "breach");
        this.emitSnapshot();
        return;
      }
      if (this.roundElapsed >= this.roundDuration && this.invaders.length === 0) {
        this.score += 150 * this.round;
        gameEvents.emit("sfx:play", "round_win");
        if (!this.endless && this.round >= ROUNDS.length) {
          this.screen = "victory";
        } else {
          this.screen = "upgrade";
          this.upgradeChoices = this.pickUpgradeChoices();
        }
        this.emitSnapshot();
      }
    }
    pickUpgradeChoices() {
      const priority = [
        "lipid_formulas",
        "sentinel_flagella",
        "enzyme_shields",
        "peptide_surge",
        "follicle_nursery"
      ];
      const available = priority.filter((id) => this.upgrades[id] < UPGRADES[id].maxLevel);
      if (available.length <= 3) {
        return available.length > 0 ? available : ["lipid_formulas", "sentinel_flagella", "enzyme_shields"];
      }
      if (this.round === 1) {
        return ["lipid_formulas", "sentinel_flagella", "enzyme_shields"];
      }
      const shuffled = [...available].sort(() => Math.random() - 0.5);
      return shuffled.slice(0, 3);
    }
    setWeather(type, duration) {
      const meta = WEATHER_META[type];
      this.weather = {
        type,
        label: meta.label,
        hint: meta.hint,
        remaining: duration,
        duration
      };
      gameEvents.emit("weather:changed", type);
    }
    getPhScore(ph, minIdeal, maxIdeal) {
      if (ph >= minIdeal && ph <= maxIdeal) return 1;
      const dist = ph < minIdeal ? minIdeal - ph : ph - maxIdeal;
      return import_phaser.default.Math.Clamp(1 - dist / 2.2, 0, 1);
    }
    recomputeBiomeStats(id) {
      const cfg = BIOME_CONFIGS[id];
      const b = this.biomes[id];
      b.sentinelCount = this.sentinels.filter((s) => s.biome === id).length;
      b.invaderCount = this.invaders.filter((inv) => inv.biome === id).length;
      b.underAttack = b.invaderCount > 0;
      const phScore = this.getPhScore(b.ph, cfg.idealPhMin, cfg.idealPhMax) * 100;
      const shieldBonus = b.enzymeShieldTimer > 0 ? 18 : 0;
      const raw = phScore * 0.32 + b.sebum * 0.24 + b.flora * 0.28 + b.lipidBarrier * 0.16 + shieldBonus;
      b.acidMantle = import_phaser.default.Math.Clamp(raw, 0, 100);
    }
    spawnSentinel(biome, u) {
      const sprite = this.add.image(0, 0, "sentinel_staph").setDepth(16);
      const aura = this.add.circle(0, 0, 22, 16172115, 0.14).setStrokeStyle(1.5, 16770206, 0.45).setDepth(15);
      this.sentinels.push({
        id: this.nextEntityId++,
        biome,
        u: import_phaser.default.Math.Clamp(u, 0.1, 0.9),
        vu: 0,
        dir: Math.random() < 0.5 ? -1 : 1,
        knockbackY: 0,
        vy: 0,
        stunTimer: 0,
        bobPhase: Math.random() * Math.PI * 2,
        attackCooldown: 0,
        sprite,
        aura
      });
    }
    spawnInvader(fungusWeight, hpScale, speedScale) {
      const weights = BIOME_ORDER.map((id) => {
        const b2 = this.biomes[id];
        const weakness = 1.2 + (100 - b2.acidMantle) / 55 + (b2.ph > 5.7 ? 0.8 : 0);
        return weakness;
      });
      const sum = weights.reduce((a, b2) => a + b2, 0);
      let r = Math.random() * sum;
      let biome = "forearm";
      for (let i = 0; i < BIOME_ORDER.length; i++) {
        r -= weights[i];
        if (r <= 0) {
          biome = BIOME_ORDER[i];
          break;
        }
      }
      const b = this.biomes[biome];
      const extraFungus = this.weather.type === "humidity_downpour" || b.ph > 5.8 ? 0.2 : 0;
      const kind = Math.random() < fungusWeight + extraFungus ? "fungus" : "bacteria";
      const texKey = kind === "fungus" ? "invader_fungus" : "invader_bacteria";
      const maxHp = (kind === "fungus" ? 42 : 34) * hpScale;
      const speed = (kind === "fungus" ? 0.095 : 0.125) * speedScale;
      const sprite = this.add.image(0, 0, texKey).setDepth(18);
      const hpBarBg = this.add.rectangle(0, 0, 36, 5, 2756372, 0.85).setDepth(20);
      const hpBarFill = this.add.rectangle(0, 0, 34, 3, kind === "fungus" ? 14240906 : 15751781, 1).setOrigin(0, 0.5).setDepth(21);
      this.invaders.push({
        id: this.nextEntityId++,
        kind,
        biome,
        u: 0.16 + Math.random() * 0.68,
        altitude: 1,
        speed,
        wobblePhase: Math.random() * Math.PI * 2,
        hp: maxHp,
        maxHp,
        hitFlash: 0,
        sprite,
        hpBarBg,
        hpBarFill
      });
    }
    updateSentinels(dt, canFight) {
      const flagellaMult = 1 + this.upgrades.sentinel_flagella * 0.3;
      const baseSpeed = 0.22 * flagellaMult;
      for (const s of this.sentinels) {
        s.bobPhase += dt * (3.2 * flagellaMult);
        s.attackCooldown = Math.max(0, s.attackCooldown - dt);
        if (s.stunTimer > 0) {
          s.stunTimer = Math.max(0, s.stunTimer - dt);
        }
        if (Math.abs(s.vu) > 1e-3) {
          s.u += s.vu * dt;
          s.vu *= Math.pow(0.06, dt);
        }
        if (s.knockbackY < 0 || s.vy !== 0) {
          s.vy += 420 * dt;
          s.knockbackY += s.vy * dt;
          if (s.knockbackY >= 0) {
            s.knockbackY = 0;
            s.vy = 0;
          }
        }
        if (s.stunTimer <= 0) {
          let targetInv = null;
          if (canFight) {
            for (const inv of this.invaders) {
              if (inv.biome === s.biome && inv.altitude < 0.62) {
                if (!targetInv || inv.altitude < targetInv.altitude) {
                  targetInv = inv;
                }
              }
            }
          }
          if (targetInv) {
            const diff = targetInv.u - s.u;
            if (Math.abs(diff) > 0.03) {
              s.dir = Math.sign(diff);
              s.u += s.dir * baseSpeed * 1.25 * dt;
            }
            if (Math.abs(diff) < 0.16 && targetInv.altitude < 0.36 && s.attackCooldown <= 0) {
              const b = this.biomes[s.biome];
              const mantleBoost = 0.7 + b.acidMantle / 100 * 0.65;
              const dmg = 11.5 * flagellaMult * mantleBoost;
              targetInv.hp -= dmg;
              targetInv.hitFlash = 0.18;
              s.attackCooldown = 0.55;
              const p = this.getBiomePoint(s.biome, s.u);
              this.spawnRing(p.x, p.y - 24, 16770206, 32, 0.25);
            }
          } else {
            s.u += s.dir * baseSpeed * 0.65 * dt;
            if (s.u <= 0.1) {
              s.u = 0.1;
              s.dir = 1;
            } else if (s.u >= 0.9) {
              s.u = 0.9;
              s.dir = -1;
            }
          }
        }
        s.u = import_phaser.default.Math.Clamp(s.u, 0.08, 0.92);
      }
    }
    updateInvaders(dt) {
      const alive = [];
      for (const inv of this.invaders) {
        inv.wobblePhase += dt * 4.2;
        inv.hitFlash = Math.max(0, inv.hitFlash - dt);
        const biome = this.biomes[inv.biome];
        if (biome.enzymeShieldTimer > 0 && inv.altitude < 0.45) {
          const zapDps = 26 + this.upgrades.enzyme_shields * 14;
          inv.hp -= zapDps * dt;
          inv.hitFlash = 0.15;
          inv.altitude += 0.06 * dt;
        } else {
          const slowFactor = 1 - biome.acidMantle / 100 * 0.28;
          inv.altitude -= inv.speed * slowFactor * dt;
        }
        if (inv.hp <= 0) {
          const p = this.getInvaderWorldPos(inv);
          this.invadersRepelled += 1;
          this.score += 35;
          this.bioEnergy = Math.min(250, this.bioEnergy + 8);
          this.spawnFloatingText(p.x, p.y - 12, "+8 Bio", "#f6c453");
          this.spawnRing(p.x, p.y, 16172115, 38, 0.32);
          gameEvents.emit("sfx:play", "defeat");
          inv.sprite.destroy();
          inv.hpBarBg.destroy();
          inv.hpBarFill.destroy();
          continue;
        }
        if (inv.altitude <= 0) {
          this.triggerBreach(inv);
          inv.sprite.destroy();
          inv.hpBarBg.destroy();
          inv.hpBarFill.destroy();
          continue;
        }
        alive.push(inv);
      }
      this.invaders = alive;
    }
    triggerBreach(inv) {
      const biome = this.biomes[inv.biome];
      const cfg = BIOME_CONFIGS[inv.biome];
      const impact = this.getBiomePoint(inv.biome, inv.u);
      if (biome.enzymeShieldTimer > 0) {
        this.spawnFloatingText(impact.x, impact.y - 34, "Shield Blocked!", "#58c9b9");
        this.spawnRing(impact.x, impact.y - 16, 5818809, 68, 0.42);
        gameEvents.emit("sfx:play", "shield");
        return;
      }
      this.breachesSuffered += 1;
      biome.breachFlash = 1;
      const kbResist = Math.max(0.28, 1 - this.upgrades.sentinel_flagella * 0.24);
      for (const s of this.sentinels) {
        if (s.biome === inv.biome) {
          const dist = s.u - inv.u;
          if (Math.abs(dist) < 0.42) {
            const pushDir = dist === 0 ? Math.random() < 0.5 ? -1 : 1 : Math.sign(dist);
            s.vu += pushDir * 1.15 * kbResist;
            s.vy = -165 * kbResist;
            s.knockbackY = -4;
            s.stunTimer = 1.15 * kbResist;
          }
        }
      }
      const armorMitigation = 1 / cfg.armorFactor;
      const barrierAbsorb = biome.lipidBarrier > 15 ? 0.65 : 1;
      biome.lipidBarrier = Math.max(0, biome.lipidBarrier - 24 * armorMitigation);
      biome.flora = Math.max(0, biome.flora - 18 * barrierAbsorb * armorMitigation);
      biome.sebum = Math.max(0, biome.sebum - 12 * barrierAbsorb);
      biome.ph = import_phaser.default.Math.Clamp(biome.ph + (inv.kind === "fungus" ? 0.45 : 0.28), 3.6, 8);
      this.recomputeBiomeStats(inv.biome);
      const integrityLoss = (inv.kind === "bacteria" ? 11 : 9) * barrierAbsorb * armorMitigation;
      this.integrity = Math.max(0, this.integrity - integrityLoss);
      this.spawnFloatingText(impact.x, impact.y - 44, "BREACH! -Mantle", "#ff6b78");
      this.spawnRing(impact.x, impact.y - 8, 14699354, 96, 0.55);
      this.cameras.main.shake(180, 5e-3);
      gameEvents.emit("sfx:play", "breach");
    }
    updateWeatherParticles(dt) {
      for (const p of this.weatherParticles) {
        if (this.weather.type === "humidity_downpour") {
          p.x += p.vx * dt * 2.2;
          p.y += p.vy * dt * 2.2;
        } else if (this.weather.type === "uv_heat") {
          p.y -= 28 * dt;
          p.x += Math.sin(this.worldTime * 2 + p.y * 0.02) * 14 * dt;
        } else if (this.weather.type === "wash_tide") {
          p.x += 180 * dt;
          p.y += Math.sin(this.worldTime * 4 + p.x * 0.03) * 18 * dt;
        } else {
          p.x += 12 * dt;
          p.y -= 8 * dt;
        }
        if (p.y > this.viewH + 10) p.y = -10;
        if (p.y < -10) p.y = this.viewH + 10;
        if (p.x > this.viewW + 10) p.x = -10;
        if (p.x < -10) p.x = this.viewW + 10;
      }
    }
    updateVfx(dt) {
      const keepFloaters = [];
      for (const f of this.floaters) {
        f.life += dt;
        f.text.y += f.vy * dt;
        f.text.setAlpha(Math.max(0, 1 - f.life / f.maxLife));
        if (f.life >= f.maxLife) {
          f.text.destroy();
        } else {
          keepFloaters.push(f);
        }
      }
      this.floaters = keepFloaters;
      const keepRings = [];
      for (const r of this.rings) {
        r.life += dt;
        const t = Math.min(1, r.life / r.maxLife);
        r.ring.setRadius(10 + t * r.maxRadius);
        r.ring.setAlpha((1 - t) * 0.85);
        if (r.life >= r.maxLife) {
          r.ring.destroy();
        } else {
          keepRings.push(r);
        }
      }
      this.rings = keepRings;
    }
    spawnFloatingText(x, y, label, color) {
      const text = this.add.text(x, y, label, {
        fontFamily: '"Lilita One", sans-serif',
        fontSize: "18px",
        color,
        stroke: "#2b1207",
        strokeThickness: 4
      }).setOrigin(0.5, 0.5).setDepth(35);
      this.floaters.push({ text, vy: -38, life: 0, maxLife: 1.15 });
    }
    spawnRing(x, y, color, maxRadius, maxLife) {
      const ring = this.add.circle(x, y, 10, color, 0).setStrokeStyle(3, color, 0.85).setDepth(28);
      this.rings.push({ ring, life: 0, maxLife, maxRadius });
    }
    // Geometry helpers for 3 simultaneous biome sectors
    getGroundBaseY() {
      return this.viewH < 460 ? this.viewH * 0.62 : this.viewH * 0.66;
    }
    getSkyTopY() {
      return this.viewH < 460 ? 52 : 76;
    }
    getBiomeBounds(id) {
      const idx = BIOME_ORDER.indexOf(id);
      const w = this.viewW / 3;
      return { x0: idx * w, x1: (idx + 1) * w, width: w };
    }
    getBiomeSurfaceY(id, u) {
      const base = this.getGroundBaseY();
      const amp = Math.min(24, this.viewH * 0.032);
      if (id === "forearm") {
        return base + Math.sin(u * Math.PI) * -amp * 0.75 + Math.cos(u * Math.PI * 2) * 5;
      }
      if (id === "palm") {
        return base + Math.sin(u * Math.PI * 3) * -amp * 0.55 - 4;
      }
      return base + Math.sin(u * Math.PI) * -amp * 1.05;
    }
    getBiomePoint(id, u) {
      const { x0, width } = this.getBiomeBounds(id);
      return { x: x0 + u * width, y: this.getBiomeSurfaceY(id, u) };
    }
    getBiomeCenter(id) {
      return this.getBiomePoint(id, 0.5);
    }
    getInvaderWorldPos(inv) {
      const surface = this.getBiomePoint(inv.biome, inv.u);
      const skyY = this.getSkyTopY();
      const sway = Math.sin(inv.wobblePhase) * 10;
      return {
        x: surface.x + sway,
        y: skyY + (1 - inv.altitude) * (surface.y - 20 - skyY)
      };
    }
    layoutScene(width, height) {
      this.viewW = Math.max(320, width);
      this.viewH = Math.max(240, height);
      if (this.bgTile) {
        this.bgTile.setSize(this.viewW, this.viewH);
        const scaleY = this.viewH / 1024;
        this.bgTile.setTileScale(scaleY, scaleY);
      }
      this.renderWorld();
    }
    renderWorld() {
      if (!this.terrainGfx) return;
      const g = this.terrainGfx;
      const ov = this.overlayGfx;
      const wg = this.weatherGfx;
      g.clear();
      ov.clear();
      wg.clear();
      const base = this.getGroundBaseY();
      const spriteScale = import_phaser.default.Math.Clamp(Math.min(this.viewW / 1280, this.viewH / 720), 0.55, 1);
      for (const id of BIOME_ORDER) {
        const cfg = BIOME_CONFIGS[id];
        const b = this.biomes[id];
        const { x0, x1, width } = this.getBiomeBounds(id);
        const isSelected = this.selectedBiome === id && this.screen === "playing";
        if (isSelected) {
          const cx = x0 + width * 0.5;
          const cy = this.getBiomeSurfaceY(id, 0.5) - 6;
          g.fillStyle(cfg.palette.accent, 0.14);
          g.fillEllipse(cx, cy, width * 0.88, 92 * spriteScale);
          g.lineStyle(2.5, 16172115, 0.72);
          g.strokeEllipse(cx, cy + 4, width * 0.84, 72 * spriteScale);
        }
        g.fillStyle(cfg.palette.farHill, 0.72);
        g.beginPath();
        g.moveTo(x0, this.viewH);
        for (let i = 0; i <= 14; i++) {
          const u = i / 14;
          const px = x0 + u * width;
          const py = this.getBiomeSurfaceY(id, u) - 24 - Math.sin(u * Math.PI * 1.5 + 0.6) * 12;
          g.lineTo(px, py);
        }
        g.lineTo(x1, this.viewH);
        g.closePath();
        g.fillPath();
        g.fillStyle(cfg.palette.midHill, 0.9);
        g.beginPath();
        g.moveTo(x0, this.viewH);
        for (let i = 0; i <= 16; i++) {
          const u = i / 16;
          const px = x0 + u * width;
          const py = this.getBiomeSurfaceY(id, u) - 6;
          g.lineTo(px, py);
        }
        g.lineTo(x1, this.viewH);
        g.closePath();
        g.fillPath();
        g.fillStyle(cfg.palette.frontHill, 1);
        g.beginPath();
        g.moveTo(x0, this.viewH);
        for (let i = 0; i <= 16; i++) {
          const u = i / 16;
          const px = x0 + u * width;
          const py = this.getBiomeSurfaceY(id, u) + 18;
          g.lineTo(px, py);
        }
        g.lineTo(x1, this.viewH);
        g.closePath();
        g.fillPath();
        if (id === "forearm") {
          for (const u of [0.22, 0.55, 0.8]) {
            const pt = this.getBiomePoint(id, u);
            g.lineStyle(3, 8208152, 0.85);
            g.beginPath();
            g.moveTo(pt.x, pt.y + 4);
            g.lineTo(pt.x + 8, pt.y - 34 * spriteScale);
            g.strokePath();
          }
          for (const u of [0.34, 0.68]) {
            const pt = this.getBiomePoint(id, u);
            g.fillStyle(16773590, 0.8);
            g.fillTriangle(pt.x - 5, pt.y + 6, pt.x, pt.y - 4, pt.x + 5, pt.y + 6);
          }
        } else if (id === "palm") {
          g.lineStyle(2.5, cfg.palette.crestStroke, 0.32);
          for (let r = 0; r < 3; r++) {
            g.beginPath();
            for (let i = 0; i <= 16; i++) {
              const u = i / 16;
              const px = x0 + u * width;
              const py = this.getBiomeSurfaceY(id, u) + 26 + r * 14;
              if (i === 0) g.moveTo(px, py);
              else g.lineTo(px, py);
            }
            g.strokePath();
          }
        } else {
          for (const u of [0.18, 0.38, 0.62, 0.84]) {
            const pt = this.getBiomePoint(id, u);
            const sway = Math.sin(this.worldTime * 1.8 + u * 6) * 5;
            g.lineStyle(4, 6040336, 0.9);
            g.beginPath();
            g.moveTo(pt.x, pt.y + 8);
            g.lineTo(pt.x + sway, pt.y - 46 * spriteScale);
            g.strokePath();
            g.fillStyle(16172115, 0.72);
            g.fillCircle(pt.x, pt.y + 4, 5 * spriteScale);
          }
        }
        const barrierAlpha = import_phaser.default.Math.Clamp(b.lipidBarrier / 100, 0.1, 0.95);
        g.lineStyle(3 + barrierAlpha * 4, 16172115, barrierAlpha * 0.85);
        g.beginPath();
        for (let i = 0; i <= 16; i++) {
          const u = i / 16;
          const px = x0 + u * width;
          const py = this.getBiomeSurfaceY(id, u) - 6;
          if (i === 0) g.moveTo(px, py);
          else g.lineTo(px, py);
        }
        g.strokePath();
        if (b.breachFlash > 0.02) {
          ov.fillStyle(14699354, b.breachFlash * 0.28);
          ov.fillRect(x0, this.getSkyTopY(), width, this.viewH - this.getSkyTopY());
        }
        if (id !== "forearm") {
          g.lineStyle(1.5, 16770229, 0.2);
          g.lineBetween(x0, this.getSkyTopY() + 10, x0, base + 90);
        }
        const center = this.getBiomeCenter(id);
        const lbl = this.biomeLabels[id];
        lbl.setPosition(center.x, base + 28 * spriteScale);
        lbl.setFontSize(this.viewH < 460 ? "12px" : "15px");
        lbl.setColor(isSelected ? "#f6c453" : "#fff4df");
        const lipidIcon = this.lipidIcons[id];
        lipidIcon.setPosition(x0 + 26 * spriteScale, this.getBiomeSurfaceY(id, 0.1) + 26 * spriteScale);
        lipidIcon.setScale(0.14 * spriteScale * (0.7 + 0.3 * barrierAlpha));
        lipidIcon.setAlpha(b.lipidBarrier > 12 ? 0.35 + barrierAlpha * 0.65 : 0.12);
        const orb = this.enzymeOrbs[id];
        if (b.enzymeShieldTimer > 0) {
          const domeR = Math.min(width * 0.44, 155 * spriteScale);
          const pulse = 0.88 + Math.sin(this.worldTime * 5) * 0.12;
          ov.fillStyle(5818809, 0.16 * pulse);
          ov.fillCircle(center.x, center.y - 12, domeR);
          ov.lineStyle(3, 9368291, 0.72 * pulse);
          ov.strokeCircle(center.x, center.y - 12, domeR);
          orb.setPosition(center.x, center.y - domeR * 0.65);
          orb.setScale(0.24 * spriteScale);
          orb.setAlpha(0.92);
          orb.setRotation(this.worldTime * 1.1);
        } else {
          orb.setAlpha(0);
        }
      }
      for (const s of this.sentinels) {
        const pt = this.getBiomePoint(s.biome, s.u);
        const bob = Math.sin(s.bobPhase) * 4;
        const sx = pt.x;
        const sy = pt.y - 22 * spriteScale + bob + s.knockbackY;
        s.sprite.setPosition(sx, sy);
        s.sprite.setScale(0.21 * spriteScale);
        s.sprite.setFlipX(s.dir < 0);
        s.sprite.setAngle(s.stunTimer > 0 ? Math.sin(this.worldTime * 28) * 18 : Math.sin(s.bobPhase) * 4);
        if (s.stunTimer > 0) {
          s.sprite.setTint(16751515);
        } else {
          s.sprite.clearTint();
        }
        s.aura.setPosition(sx, sy);
        s.aura.setRadius((24 + Math.sin(s.bobPhase) * 2.5) * spriteScale);
        s.aura.setAlpha(s.stunTimer > 0 ? 0.04 : 0.18);
      }
      for (const inv of this.invaders) {
        const p = this.getInvaderWorldPos(inv);
        inv.sprite.setPosition(p.x, p.y);
        inv.sprite.setScale((inv.kind === "fungus" ? 0.22 : 0.21) * spriteScale);
        inv.sprite.setAngle(Math.sin(inv.wobblePhase) * 10);
        if (inv.hitFlash > 0) {
          inv.sprite.setTint(16777215).setTintMode(import_phaser.default.TintModes.FILL);
        } else {
          inv.sprite.clearTint().setTintMode(import_phaser.default.TintModes.MULTIPLY);
        }
        const barW = 34 * spriteScale;
        const barY = p.y - 28 * spriteScale;
        inv.hpBarBg.setPosition(p.x, barY).setSize(barW + 2, 5);
        inv.hpBarFill.setPosition(p.x - barW / 2, barY).setSize(Math.max(1, barW * (inv.hp / Math.max(1, inv.maxHp))), 3);
      }
      if (this.weather.type === "uv_heat") {
        const pulse = 0.1 + Math.sin(this.worldTime * 3.5) * 0.04;
        wg.fillStyle(16751164, pulse);
        wg.fillRect(0, 0, this.viewW, this.viewH);
        wg.fillStyle(16769436, 0.11);
        for (let i = 0; i < 4; i++) {
          const bx = (i * 0.28 + 0.08) * this.viewW + Math.sin(this.worldTime + i) * 18;
          wg.fillTriangle(bx, 0, bx + 95, 0, bx - 120, this.viewH);
        }
        wg.fillStyle(16765565, 0.45);
        for (const p of this.weatherParticles) {
          wg.fillCircle(p.x, p.y, p.size);
        }
      } else if (this.weather.type === "humidity_downpour") {
        wg.fillStyle(3839114, 0.14);
        wg.fillRect(0, 0, this.viewW, this.viewH);
        wg.lineStyle(2, 10416358, 0.48);
        for (const p of this.weatherParticles) {
          wg.lineBetween(p.x, p.y, p.x - 5, p.y + 16);
        }
      } else if (this.weather.type === "wash_tide") {
        const waveY = base - 16 + Math.sin(this.worldTime * 6) * 8;
        wg.fillStyle(10414069, 0.2);
        wg.fillRect(0, waveY - 26, this.viewW, 74);
        wg.lineStyle(4, 15268863, 0.65);
        wg.beginPath();
        for (let x = 0; x <= this.viewW; x += 24) {
          const y = waveY - 22 + Math.sin(x * 0.03 + this.worldTime * 8) * 7;
          if (x === 0) wg.moveTo(x, y);
          else wg.lineTo(x, y);
        }
        wg.strokePath();
        wg.fillStyle(16777215, 0.55);
        for (const p of this.weatherParticles) {
          wg.fillCircle(p.x, waveY + p.y % 40 - 18, p.size * 1.4);
        }
      }
    }
    getAvgAcidMantle() {
      return (this.biomes.forearm.acidMantle + this.biomes.palm.acidMantle + this.biomes.scalp.acidMantle) / 3;
    }
    getSnapshot() {
      const f = this.biomes.forearm;
      const p = this.biomes.palm;
      const s = this.biomes.scalp;
      return {
        screen: this.screen,
        paused: this.paused,
        round: this.round,
        maxRounds: ROUNDS.length,
        endless: this.endless,
        roundElapsed: this.roundElapsed,
        roundDuration: this.roundDuration,
        score: Math.floor(this.score),
        lives: Math.round(this.integrity),
        integrity: this.integrity,
        bioEnergy: this.bioEnergy,
        bioIncomePerSec: this.bioIncomePerSec,
        selectedBiome: this.selectedBiome,
        avgPh: (f.ph + p.ph + s.ph) / 3,
        avgSebum: (f.sebum + p.sebum + s.sebum) / 3,
        avgFlora: (f.flora + p.flora + s.flora) / 3,
        avgAcidMantle: this.getAvgAcidMantle(),
        breachesSuffered: this.breachesSuffered,
        invadersRepelled: this.invadersRepelled,
        weather: { ...this.weather },
        biomes: {
          forearm: { ...f },
          palm: { ...p },
          scalp: { ...s }
        },
        upgrades: { ...this.upgrades },
        upgradeChoices: [...this.upgradeChoices],
        shieldCooldown: this.shieldCooldown,
        actionCosts: this.getActionCosts(),
        player: {
          selectedBiome: this.selectedBiome,
          bioEnergy: Math.floor(this.bioEnergy),
          sentinelsTotal: this.sentinels.length
        }
      };
    }
    emitSnapshot() {
      const snap = this.getSnapshot();
      if (window.game) {
        window.game.state = snap;
      }
      gameEvents.emit("snapshot", snap);
    }
  };

  // src/hud.ts
  var HudController = class {
    hudTop;
    hudBottom;
    modalTitle;
    modalUpgrade;
    modalEnd;
    elIntegrity;
    elIntegrityFill;
    elEnergy;
    elIncome;
    elScore;
    elWaveTitle;
    elWaveTime;
    elWaveFill;
    elWeatherBanner;
    elWeatherDot;
    elWeatherName;
    elWeatherHint;
    btnPause;
    btnMute;
    btnStart;
    btnRestart;
    btnEndless;
    upgradeKicker;
    upgradeGrid;
    endKicker;
    endHeading;
    endDesc;
    endScore;
    endRepelled;
    endRounds;
    biomeCards;
    actionButtons;
    actionCostLabels;
    lastUpgradeSignature = "";
    lastScreen = "";
    constructor() {
      this.hudTop = this.must("hud-top");
      this.hudBottom = this.must("hud-bottom");
      this.modalTitle = this.must("modal-title");
      this.modalUpgrade = this.must("modal-upgrade");
      this.modalEnd = this.must("modal-end");
      this.elIntegrity = this.must("hud-integrity");
      this.elIntegrityFill = this.must("hud-integrity-fill");
      this.elEnergy = this.must("hud-energy");
      this.elIncome = this.must("hud-income");
      this.elScore = this.must("hud-score");
      this.elWaveTitle = this.must("hud-wave-title");
      this.elWaveTime = this.must("hud-wave-time");
      this.elWaveFill = this.must("hud-wave-fill");
      this.elWeatherBanner = this.must("weather-banner");
      this.elWeatherDot = this.must("weather-dot");
      this.elWeatherName = this.must("weather-name");
      this.elWeatherHint = this.must("weather-hint");
      this.btnPause = this.must("btn-pause");
      this.btnMute = this.must("btn-mute");
      this.btnStart = this.must("btn-start");
      this.btnRestart = this.must("btn-restart");
      this.btnEndless = this.must("btn-endless");
      this.upgradeKicker = this.must("upgrade-kicker");
      this.upgradeGrid = this.must("upgrade-grid");
      this.endKicker = this.must("end-kicker");
      this.endHeading = this.must("end-heading");
      this.endDesc = this.must("end-desc");
      this.endScore = this.must("end-score");
      this.endRepelled = this.must("end-repelled");
      this.endRounds = this.must("end-rounds");
      this.biomeCards = {
        forearm: document.querySelector('.biome-card[data-biome="forearm"]'),
        palm: document.querySelector('.biome-card[data-biome="palm"]'),
        scalp: document.querySelector('.biome-card[data-biome="scalp"]')
      };
      this.actionButtons = {
        sentinel: this.must("act-sentinel"),
        lipid: this.must("act-lipid"),
        ph: this.must("act-ph"),
        shield: this.must("act-shield")
      };
      this.actionCostLabels = {
        sentinel: this.must("cost-sentinel"),
        lipid: this.must("cost-lipid"),
        ph: this.must("cost-ph"),
        shield: this.must("cost-shield")
      };
      this.adaptControlHint();
      this.bindEvents();
      this.syncMuteLabel();
      gameEvents.on("snapshot", (snap) => this.render(snap));
    }
    must(id) {
      const el = document.getElementById(id);
      if (!el) throw new Error(`Missing DOM element #${id}`);
      return el;
    }
    adaptControlHint() {
      const hint = document.getElementById("title-control-hint");
      if (!hint) return;
      const isCoarse = window.matchMedia?.("(pointer: coarse)").matches;
      hint.textContent = isCoarse ? "Tap a biome to select, then tap actions below to defend" : "Click a biome (or Q / W / E) & deploy treatments (1\u20134, Space for Shield)";
    }
    bindEvents() {
      this.btnStart.addEventListener("click", () => {
        fortressAudio.unlockAndStartBgm();
        gameEvents.emit("sfx:play", "click");
        gameEvents.emit("ui:start");
      });
      this.btnRestart.addEventListener("click", () => {
        fortressAudio.unlockAndStartBgm();
        gameEvents.emit("sfx:play", "click");
        gameEvents.emit("ui:restart");
      });
      this.btnEndless.addEventListener("click", () => {
        fortressAudio.unlockAndStartBgm();
        gameEvents.emit("sfx:play", "click");
        gameEvents.emit("ui:continue-endless");
      });
      this.btnPause.addEventListener("click", () => {
        fortressAudio.unlockAndStartBgm();
        gameEvents.emit("sfx:play", "click");
        gameEvents.emit("ui:toggle-pause");
      });
      this.btnMute.addEventListener("click", () => {
        fortressAudio.toggleMute();
        this.syncMuteLabel();
      });
      for (const biomeId of BIOME_ORDER) {
        this.biomeCards[biomeId].addEventListener("click", () => {
          fortressAudio.unlockAndStartBgm();
          gameEvents.emit("sfx:play", "click");
          gameEvents.emit("ui:select-biome", biomeId);
        });
      }
      Object.keys(this.actionButtons).forEach((action) => {
        this.actionButtons[action].addEventListener("click", () => {
          fortressAudio.unlockAndStartBgm();
          gameEvents.emit("ui:action", action);
        });
      });
    }
    syncMuteLabel() {
      this.btnMute.textContent = fortressAudio.isMuted() ? "Muted" : "SFX On";
    }
    render(snap) {
      const inPlay = snap.screen === "playing" || snap.screen === "upgrade";
      this.hudTop.classList.toggle("hidden", !inPlay);
      this.hudBottom.classList.toggle("hidden", !inPlay);
      this.modalTitle.classList.toggle("hidden", snap.screen !== "title");
      this.modalUpgrade.classList.toggle("hidden", snap.screen !== "upgrade");
      this.modalEnd.classList.toggle(
        "hidden",
        snap.screen !== "gameover" && snap.screen !== "victory"
      );
      const integrityPct = Math.max(0, Math.min(100, Math.round(snap.integrity)));
      this.elIntegrity.textContent = `${integrityPct}%`;
      this.elIntegrity.className = "hud-val " + (integrityPct >= 60 ? "good" : integrityPct >= 30 ? "warn" : "bad");
      this.elIntegrityFill.style.width = `${integrityPct}%`;
      this.elEnergy.textContent = `${Math.floor(snap.bioEnergy)}`;
      this.elIncome.textContent = `+${snap.bioIncomePerSec.toFixed(1)}/s`;
      this.elScore.textContent = `${Math.floor(snap.score)}`;
      const remaining = Math.max(0, Math.ceil(snap.roundDuration - snap.roundElapsed));
      const mins = Math.floor(remaining / 60);
      const secs = remaining % 60;
      this.elWaveTitle.textContent = snap.endless ? `Endless R${snap.round}` : `Round ${snap.round} / ${snap.maxRounds}`;
      this.elWaveTime.textContent = `${mins}:${secs.toString().padStart(2, "0")}`;
      const pct = Math.max(0, Math.min(100, snap.roundElapsed / Math.max(1, snap.roundDuration) * 100));
      this.elWaveFill.style.width = `${pct}%`;
      this.btnPause.textContent = snap.paused ? "Resume" : "Pause";
      const showWeather = snap.screen === "playing" && snap.weather.type !== "clear";
      this.elWeatherBanner.classList.toggle("active", showWeather);
      if (showWeather) {
        const meta = WEATHER_META[snap.weather.type];
        this.elWeatherBanner.style.borderColor = meta.color;
        this.elWeatherDot.style.backgroundColor = meta.color;
        this.elWeatherDot.style.color = meta.color;
        this.elWeatherName.textContent = `${meta.label} (${Math.ceil(snap.weather.remaining)}s)`;
        this.elWeatherName.style.color = meta.color;
        this.elWeatherHint.textContent = meta.hint;
      }
      for (const biomeId of BIOME_ORDER) {
        const b = snap.biomes[biomeId];
        const card = this.biomeCards[biomeId];
        card.classList.toggle("selected", snap.selectedBiome === biomeId);
        card.classList.toggle("danger", b.acidMantle < 35 || b.breachFlash > 0.15);
        const sentEl = card.querySelector('[data-field="sentinels"]');
        if (sentEl) {
          sentEl.textContent = b.enzymeShieldTimer > 0 ? `Shield ${Math.ceil(b.enzymeShieldTimer)}s` : `${b.sentinelCount}/${b.maxSentinels} Flora`;
        }
        const phEl = card.querySelector('[data-field="ph"]');
        if (phEl) {
          phEl.textContent = b.ph.toFixed(1);
          const phGood = b.ph >= 4.5 && b.ph <= 5.5;
          const phWarn = b.ph >= 4.1 && b.ph <= 6.1;
          phEl.style.color = phGood ? "#7bd67c" : phWarn ? "#f5b841" : "#f05a65";
        }
        const sebumVal = Math.round(b.sebum);
        const floraVal = Math.round(b.flora);
        const mantleVal = Math.round(b.acidMantle);
        const setMetric = (key, val) => {
          const vEl = card.querySelector(`[data-field="${key}"]`);
          if (vEl) vEl.textContent = `${val}%`;
          const barEl = card.querySelector(`[data-bar="${key}"]`);
          if (barEl) barEl.style.width = `${Math.max(0, Math.min(100, val))}%`;
        };
        setMetric("sebum", sebumVal);
        setMetric("flora", floraVal);
        setMetric("mantle", mantleVal);
      }
      const selBiome = snap.biomes[snap.selectedBiome];
      const sentinelFull = selBiome.sentinelCount >= selBiome.maxSentinels;
      Object.keys(this.actionButtons).forEach((act) => {
        const btn = this.actionButtons[act];
        const cost = snap.actionCosts[act];
        const costEl = this.actionCostLabels[act];
        if (act === "shield" && snap.shieldCooldown > 0.1) {
          costEl.textContent = `${Math.ceil(snap.shieldCooldown)}s`;
          btn.disabled = true;
        } else if (act === "sentinel" && sentinelFull) {
          costEl.textContent = "Full";
          btn.disabled = true;
        } else {
          costEl.textContent = `${cost} Bio`;
          btn.disabled = snap.screen !== "playing" || snap.paused || snap.bioEnergy < cost;
        }
      });
      if (snap.screen === "upgrade") {
        const sig = `${snap.round}:${snap.upgradeChoices.join(",")}`;
        if (sig !== this.lastUpgradeSignature) {
          this.lastUpgradeSignature = sig;
          this.upgradeKicker.textContent = `Round ${snap.round} Survived!`;
          this.renderUpgradeCards(snap);
        }
      }
      if ((snap.screen === "gameover" || snap.screen === "victory") && snap.screen !== this.lastScreen) {
        const won = snap.screen === "victory";
        this.endKicker.textContent = won ? "Living Armor Secured" : "Acid Mantle Collapsed";
        this.endHeading.innerHTML = won ? "Fortress <span>Thriving!</span>" : "Barrier <span>Breached</span>";
        this.endDesc.textContent = won ? "Your Staphylococcus epidermidis sentinels, golden lipid barrier, and balanced pH repelled every storm across Forearm, Palm, and Scalp!" : "Harsh weather shifts and invading pathogens stripped the acid mantle. Keep pH near 5.0 and shield against Chemical Wash Tides!";
        this.endScore.textContent = `${Math.floor(snap.score)}`;
        this.endRepelled.textContent = `${snap.invadersRepelled}`;
        this.endRounds.textContent = `${won ? snap.round : Math.max(0, snap.round - 1)}`;
        this.btnEndless.style.display = won ? "inline-block" : "none";
      }
      this.lastScreen = snap.screen;
    }
    renderUpgradeCards(snap) {
      this.upgradeGrid.innerHTML = "";
      snap.upgradeChoices.forEach((uid) => {
        const def = UPGRADES[uid];
        const curLv = snap.upgrades[uid];
        const card = document.createElement("button");
        card.type = "button";
        card.className = "upgrade-card";
        card.innerHTML = `
        <div>
          <span class="upgrade-badge" style="color:${def.accentColor};">${def.badge} &middot; LV ${curLv + 1}/${def.maxLevel}</span>
          <div class="upgrade-name" style="margin-top:6px;">${def.name}</div>
          <div class="upgrade-desc" style="margin-top:4px;">${def.description}</div>
        </div>
        <div class="upgrade-cta">Select Adaptation &rarr;</div>
      `;
        card.addEventListener("click", () => {
          fortressAudio.unlockAndStartBgm();
          gameEvents.emit("sfx:play", "click");
          gameEvents.emit("ui:choose-upgrade", uid);
        });
        this.upgradeGrid.appendChild(card);
      });
    }
  };

  // src/main.ts
  function enableTileSpriteHardwareRepeat(game) {
    const nodes = game.renderer?.renderNodes;
    const submitter = nodes?.getNode?.("SubmitterTileSprite");
    const texturer = nodes?.getNode?.("TexturerTileSprite");
    if (!submitter || !texturer || texturer._hwRepeatPatched) return;
    texturer._hwRepeatPatched = true;
    const origRun = texturer.run;
    texturer.run = function(ctx, go, el) {
      origRun.call(this, ctx, go, el);
      const f = this.frame;
      const glTex = f?.source?.glTexture;
      const hwRepeat = !go.isCropped && glTex?.wrapS === import_phaser2.default.Textures.WrapMode.REPEAT && glTex?.wrapT === import_phaser2.default.Textures.WrapMode.REPEAT && f.u0 === 0 && f.v0 === 1 && f.u1 === 1 && f.v1 === 0;
      submitter._renderOptions.wrapFrame = !hwRepeat;
      if (hwRepeat) {
        const q = this.uvMatrix.quad;
        q[1] = 1 - q[1];
        q[3] = 1 - q[3];
        q[5] = 1 - q[5];
        q[7] = 1 - q[7];
      }
    };
  }
  async function boot() {
    if (document.fonts?.ready) {
      await document.fonts.ready;
    }
    new HudController();
    const scene = new FortressScene();
    const config = {
      type: import_phaser2.default.AUTO,
      parent: "game-root",
      width: window.innerWidth || 1280,
      height: window.innerHeight || 720,
      backgroundColor: "#3a1c0f",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      callbacks: {
        postBoot: (game) => {
          enableTileSpriteHardwareRepeat(game);
          const canvas = game.canvas;
          if (canvas) {
            canvas.addEventListener("webglcontextlost", (e) => {
              e.preventDefault();
            });
          }
        }
      },
      scene: [scene]
    };
    new import_phaser2.default.Game(config);
    window.game = {
      state: scene.getSnapshot(),
      sim(seconds) {
        scene.sim(seconds);
      },
      pause() {
        scene.pause();
      },
      resume() {
        scene.resume();
      },
      startGame() {
        scene.startGame();
      },
      restartGame() {
        scene.restartGame();
      },
      selectBiome(id) {
        scene.selectBiome(id);
      },
      performAction(action, biomeId) {
        return scene.performAction(action, biomeId);
      },
      chooseUpgrade(id) {
        scene.chooseUpgrade(id);
      },
      continueEndless() {
        scene.continueEndless();
      }
    };
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLTRUQmlhVS9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi9zcmMvc2NlbmVzL0ZvcnRyZXNzU2NlbmUudHMiLCAiLi4vc3JjL2NvbmZpZy50cyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL2V2ZW50ZW1pdHRlcjMvaW5kZXgubWpzIiwgIi4uL3NyYy9ldmVudHMudHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvaHVkLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgIid1c2Ugc3RyaWN0JztcblxudmFyIGhhcyA9IE9iamVjdC5wcm90b3R5cGUuaGFzT3duUHJvcGVydHlcbiAgLCBwcmVmaXggPSAnfic7XG5cbi8qKlxuICogQ29uc3RydWN0b3IgdG8gY3JlYXRlIGEgc3RvcmFnZSBmb3Igb3VyIGBFRWAgb2JqZWN0cy5cbiAqIEFuIGBFdmVudHNgIGluc3RhbmNlIGlzIGEgcGxhaW4gb2JqZWN0IHdob3NlIHByb3BlcnRpZXMgYXJlIGV2ZW50IG5hbWVzLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRXZlbnRzKCkge31cblxuLy9cbi8vIFdlIHRyeSB0byBub3QgaW5oZXJpdCBmcm9tIGBPYmplY3QucHJvdG90eXBlYC4gSW4gc29tZSBlbmdpbmVzIGNyZWF0aW5nIGFuXG4vLyBpbnN0YW5jZSBpbiB0aGlzIHdheSBpcyBmYXN0ZXIgdGhhbiBjYWxsaW5nIGBPYmplY3QuY3JlYXRlKG51bGwpYCBkaXJlY3RseS5cbi8vIElmIGBPYmplY3QuY3JlYXRlKG51bGwpYCBpcyBub3Qgc3VwcG9ydGVkIHdlIHByZWZpeCB0aGUgZXZlbnQgbmFtZXMgd2l0aCBhXG4vLyBjaGFyYWN0ZXIgdG8gbWFrZSBzdXJlIHRoYXQgdGhlIGJ1aWx0LWluIG9iamVjdCBwcm9wZXJ0aWVzIGFyZSBub3Rcbi8vIG92ZXJyaWRkZW4gb3IgdXNlZCBhcyBhbiBhdHRhY2sgdmVjdG9yLlxuLy9cbmlmIChPYmplY3QuY3JlYXRlKSB7XG4gIEV2ZW50cy5wcm90b3R5cGUgPSBPYmplY3QuY3JlYXRlKG51bGwpO1xuXG4gIC8vXG4gIC8vIFRoaXMgaGFjayBpcyBuZWVkZWQgYmVjYXVzZSB0aGUgYF9fcHJvdG9fX2AgcHJvcGVydHkgaXMgc3RpbGwgaW5oZXJpdGVkIGluXG4gIC8vIHNvbWUgb2xkIGJyb3dzZXJzIGxpa2UgQW5kcm9pZCA0LCBpUGhvbmUgNS4xLCBPcGVyYSAxMSBhbmQgU2FmYXJpIDUuXG4gIC8vXG4gIGlmICghbmV3IEV2ZW50cygpLl9fcHJvdG9fXykgcHJlZml4ID0gZmFsc2U7XG59XG5cbi8qKlxuICogUmVwcmVzZW50YXRpb24gb2YgYSBzaW5nbGUgZXZlbnQgbGlzdGVuZXIuXG4gKlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gW29uY2U9ZmFsc2VdIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEVFKGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHRoaXMuZm4gPSBmbjtcbiAgdGhpcy5jb250ZXh0ID0gY29udGV4dDtcbiAgdGhpcy5vbmNlID0gb25jZSB8fCBmYWxzZTtcbn1cblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn1cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGFkZExpc3RlbmVyKGVtaXR0ZXIsIGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICBpZiAodHlwZW9mIGZuICE9PSAnZnVuY3Rpb24nKSB7XG4gICAgdGhyb3cgbmV3IFR5cGVFcnJvcignVGhlIGxpc3RlbmVyIG11c3QgYmUgYSBmdW5jdGlvbicpO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVyID0gbmV3IEVFKGZuLCBjb250ZXh0IHx8IGVtaXR0ZXIsIG9uY2UpXG4gICAgLCBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0pIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gbGlzdGVuZXIsIGVtaXR0ZXIuX2V2ZW50c0NvdW50Kys7XG4gIGVsc2UgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XS5mbikgZW1pdHRlci5fZXZlbnRzW2V2dF0ucHVzaChsaXN0ZW5lcik7XG4gIGVsc2UgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBbZW1pdHRlci5fZXZlbnRzW2V2dF0sIGxpc3RlbmVyXTtcblxuICByZXR1cm4gZW1pdHRlcjtcbn1cblxuLyoqXG4gKiBDbGVhciBldmVudCBieSBuYW1lLlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZ0IFRoZSBFdmVudCBuYW1lLlxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gY2xlYXJFdmVudChlbWl0dGVyLCBldnQpIHtcbiAgaWYgKC0tZW1pdHRlci5fZXZlbnRzQ291bnQgPT09IDApIGVtaXR0ZXIuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgZWxzZSBkZWxldGUgZW1pdHRlci5fZXZlbnRzW2V2dF07XG59XG5cbi8qKlxuICogTWluaW1hbCBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UgdGhhdCBpcyBtb2xkZWQgYWdhaW5zdCB0aGUgTm9kZS5qc1xuICogYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHB1YmxpY1xuICovXG5mdW5jdGlvbiBFdmVudEVtaXR0ZXIoKSB7XG4gIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xufVxuXG4vKipcbiAqIFJldHVybiBhbiBhcnJheSBsaXN0aW5nIHRoZSBldmVudHMgZm9yIHdoaWNoIHRoZSBlbWl0dGVyIGhhcyByZWdpc3RlcmVkXG4gKiBsaXN0ZW5lcnMuXG4gKlxuICogQHJldHVybnMge0FycmF5fVxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmV2ZW50TmFtZXMgPSBmdW5jdGlvbiBldmVudE5hbWVzKCkge1xuICB2YXIgbmFtZXMgPSBbXVxuICAgICwgZXZlbnRzXG4gICAgLCBuYW1lO1xuXG4gIGlmICh0aGlzLl9ldmVudHNDb3VudCA9PT0gMCkgcmV0dXJuIG5hbWVzO1xuXG4gIGZvciAobmFtZSBpbiAoZXZlbnRzID0gdGhpcy5fZXZlbnRzKSkge1xuICAgIGlmIChoYXMuY2FsbChldmVudHMsIG5hbWUpKSBuYW1lcy5wdXNoKHByZWZpeCA/IG5hbWUuc2xpY2UoMSkgOiBuYW1lKTtcbiAgfVxuXG4gIGlmIChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKSB7XG4gICAgcmV0dXJuIG5hbWVzLmNvbmNhdChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKGV2ZW50cykpO1xuICB9XG5cbiAgcmV0dXJuIG5hbWVzO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtBcnJheX0gVGhlIHJlZ2lzdGVyZWQgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVycyA9IGZ1bmN0aW9uIGxpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgaGFuZGxlcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWhhbmRsZXJzKSByZXR1cm4gW107XG4gIGlmIChoYW5kbGVycy5mbikgcmV0dXJuIFtoYW5kbGVycy5mbl07XG5cbiAgZm9yICh2YXIgaSA9IDAsIGwgPSBoYW5kbGVycy5sZW5ndGgsIGVlID0gbmV3IEFycmF5KGwpOyBpIDwgbDsgaSsrKSB7XG4gICAgZWVbaV0gPSBoYW5kbGVyc1tpXS5mbjtcbiAgfVxuXG4gIHJldHVybiBlZTtcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBudW1iZXIgb2YgbGlzdGVuZXJzIGxpc3RlbmluZyB0byBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtOdW1iZXJ9IFRoZSBudW1iZXIgb2YgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVyQ291bnQgPSBmdW5jdGlvbiBsaXN0ZW5lckNvdW50KGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWxpc3RlbmVycykgcmV0dXJuIDA7XG4gIGlmIChsaXN0ZW5lcnMuZm4pIHJldHVybiAxO1xuICByZXR1cm4gbGlzdGVuZXJzLmxlbmd0aDtcbn07XG5cbi8qKlxuICogQ2FsbHMgZWFjaCBvZiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0Jvb2xlYW59IGB0cnVlYCBpZiB0aGUgZXZlbnQgaGFkIGxpc3RlbmVycywgZWxzZSBgZmFsc2VgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmVtaXQgPSBmdW5jdGlvbiBlbWl0KGV2ZW50LCBhMSwgYTIsIGEzLCBhNCwgYTUpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIGZhbHNlO1xuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XVxuICAgICwgbGVuID0gYXJndW1lbnRzLmxlbmd0aFxuICAgICwgYXJnc1xuICAgICwgaTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKGxpc3RlbmVycy5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnMuZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgY2FzZSAxOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQpLCB0cnVlO1xuICAgICAgY2FzZSAyOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExKSwgdHJ1ZTtcbiAgICAgIGNhc2UgMzogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIpLCB0cnVlO1xuICAgICAgY2FzZSA0OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMpLCB0cnVlO1xuICAgICAgY2FzZSA1OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgNjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCwgYTUpLCB0cnVlO1xuICAgIH1cblxuICAgIGZvciAoaSA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaSA8IGxlbjsgaSsrKSB7XG4gICAgICBhcmdzW2kgLSAxXSA9IGFyZ3VtZW50c1tpXTtcbiAgICB9XG5cbiAgICBsaXN0ZW5lcnMuZm4uYXBwbHkobGlzdGVuZXJzLmNvbnRleHQsIGFyZ3MpO1xuICB9IGVsc2Uge1xuICAgIHZhciBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoXG4gICAgICAsIGo7XG5cbiAgICBmb3IgKGkgPSAwOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChsaXN0ZW5lcnNbaV0ub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzW2ldLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgICBjYXNlIDE6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0KTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMjogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMzogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMik7IGJyZWFrO1xuICAgICAgICBjYXNlIDQ6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIsIGEzKTsgYnJlYWs7XG4gICAgICAgIGRlZmF1bHQ6XG4gICAgICAgICAgaWYgKCFhcmdzKSBmb3IgKGogPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGogPCBsZW47IGorKykge1xuICAgICAgICAgICAgYXJnc1tqIC0gMV0gPSBhcmd1bWVudHNbal07XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgbGlzdGVuZXJzW2ldLmZuLmFwcGx5KGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhcmdzKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICByZXR1cm4gdHJ1ZTtcbn07XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub24gPSBmdW5jdGlvbiBvbihldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgZmFsc2UpO1xufTtcblxuLyoqXG4gKiBBZGQgYSBvbmUtdGltZSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbmNlID0gZnVuY3Rpb24gb25jZShldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgdHJ1ZSk7XG59O1xuXG4vKipcbiAqIFJlbW92ZSB0aGUgbGlzdGVuZXJzIG9mIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IG1hdGNoIHRoaXMgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IGhhdmUgdGhpcyBjb250ZXh0LlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIE9ubHkgcmVtb3ZlIG9uZS10aW1lIGxpc3RlbmVycy5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lciA9IGZ1bmN0aW9uIHJlbW92ZUxpc3RlbmVyKGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gdGhpcztcbiAgaWYgKCFmbikge1xuICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICByZXR1cm4gdGhpcztcbiAgfVxuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKFxuICAgICAgbGlzdGVuZXJzLmZuID09PSBmbiAmJlxuICAgICAgKCFvbmNlIHx8IGxpc3RlbmVycy5vbmNlKSAmJlxuICAgICAgKCFjb250ZXh0IHx8IGxpc3RlbmVycy5jb250ZXh0ID09PSBjb250ZXh0KVxuICAgICkge1xuICAgICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIH1cbiAgfSBlbHNlIHtcbiAgICBmb3IgKHZhciBpID0gMCwgZXZlbnRzID0gW10sIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGg7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKFxuICAgICAgICBsaXN0ZW5lcnNbaV0uZm4gIT09IGZuIHx8XG4gICAgICAgIChvbmNlICYmICFsaXN0ZW5lcnNbaV0ub25jZSkgfHxcbiAgICAgICAgKGNvbnRleHQgJiYgbGlzdGVuZXJzW2ldLmNvbnRleHQgIT09IGNvbnRleHQpXG4gICAgICApIHtcbiAgICAgICAgZXZlbnRzLnB1c2gobGlzdGVuZXJzW2ldKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvL1xuICAgIC8vIFJlc2V0IHRoZSBhcnJheSwgb3IgcmVtb3ZlIGl0IGNvbXBsZXRlbHkgaWYgd2UgaGF2ZSBubyBtb3JlIGxpc3RlbmVycy5cbiAgICAvL1xuICAgIGlmIChldmVudHMubGVuZ3RoKSB0aGlzLl9ldmVudHNbZXZ0XSA9IGV2ZW50cy5sZW5ndGggPT09IDEgPyBldmVudHNbMF0gOiBldmVudHM7XG4gICAgZWxzZSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8qKlxuICogUmVtb3ZlIGFsbCBsaXN0ZW5lcnMsIG9yIHRob3NlIG9mIHRoZSBzcGVjaWZpZWQgZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IFtldmVudF0gVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlQWxsTGlzdGVuZXJzID0gZnVuY3Rpb24gcmVtb3ZlQWxsTGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQ7XG5cbiAgaWYgKGV2ZW50KSB7XG4gICAgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcbiAgICBpZiAodGhpcy5fZXZlbnRzW2V2dF0pIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfSBlbHNlIHtcbiAgICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gICAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vL1xuLy8gQWxpYXMgbWV0aG9kcyBuYW1lcyBiZWNhdXNlIHBlb3BsZSByb2xsIGxpa2UgdGhhdC5cbi8vXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9mZiA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXI7XG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmFkZExpc3RlbmVyID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgcHJlZml4LlxuLy9cbkV2ZW50RW1pdHRlci5wcmVmaXhlZCA9IHByZWZpeDtcblxuLy9cbi8vIEFsbG93IGBFdmVudEVtaXR0ZXJgIHRvIGJlIGltcG9ydGVkIGFzIG1vZHVsZSBuYW1lc3BhY2UuXG4vL1xuRXZlbnRFbWl0dGVyLkV2ZW50RW1pdHRlciA9IEV2ZW50RW1pdHRlcjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgbW9kdWxlLlxuLy9cbmlmICgndW5kZWZpbmVkJyAhPT0gdHlwZW9mIG1vZHVsZSkge1xuICBtb2R1bGUuZXhwb3J0cyA9IEV2ZW50RW1pdHRlcjtcbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBGb3J0cmVzc1NjZW5lIH0gZnJvbSAnLi9zY2VuZXMvRm9ydHJlc3NTY2VuZSc7XG5pbXBvcnQgeyBIdWRDb250cm9sbGVyIH0gZnJvbSAnLi9odWQnO1xuaW1wb3J0IHR5cGUgeyBBY3Rpb25JZCwgQmlvbWVJZCwgVXBncmFkZUlkIH0gZnJvbSAnLi90eXBlcyc7XG5cbmZ1bmN0aW9uIGVuYWJsZVRpbGVTcHJpdGVIYXJkd2FyZVJlcGVhdChnYW1lOiBQaGFzZXIuR2FtZSk6IHZvaWQge1xuICBjb25zdCBub2RlcyA9IChnYW1lLnJlbmRlcmVyIGFzIGFueSk/LnJlbmRlck5vZGVzO1xuICBjb25zdCBzdWJtaXR0ZXIgPSBub2Rlcz8uZ2V0Tm9kZT8uKCdTdWJtaXR0ZXJUaWxlU3ByaXRlJyk7XG4gIGNvbnN0IHRleHR1cmVyID0gbm9kZXM/LmdldE5vZGU/LignVGV4dHVyZXJUaWxlU3ByaXRlJyk7XG4gIGlmICghc3VibWl0dGVyIHx8ICF0ZXh0dXJlciB8fCB0ZXh0dXJlci5faHdSZXBlYXRQYXRjaGVkKSByZXR1cm47XG4gIHRleHR1cmVyLl9od1JlcGVhdFBhdGNoZWQgPSB0cnVlO1xuICBjb25zdCBvcmlnUnVuID0gdGV4dHVyZXIucnVuO1xuICB0ZXh0dXJlci5ydW4gPSBmdW5jdGlvbiAodGhpczogYW55LCBjdHg6IGFueSwgZ286IGFueSwgZWw6IGFueSkge1xuICAgIG9yaWdSdW4uY2FsbCh0aGlzLCBjdHgsIGdvLCBlbCk7XG4gICAgY29uc3QgZiA9IHRoaXMuZnJhbWU7XG4gICAgY29uc3QgZ2xUZXggPSBmPy5zb3VyY2U/LmdsVGV4dHVyZTtcbiAgICBjb25zdCBod1JlcGVhdCA9XG4gICAgICAhZ28uaXNDcm9wcGVkICYmXG4gICAgICBnbFRleD8ud3JhcFMgPT09IFBoYXNlci5UZXh0dXJlcy5XcmFwTW9kZS5SRVBFQVQgJiZcbiAgICAgIGdsVGV4Py53cmFwVCA9PT0gUGhhc2VyLlRleHR1cmVzLldyYXBNb2RlLlJFUEVBVCAmJlxuICAgICAgZi51MCA9PT0gMCAmJlxuICAgICAgZi52MCA9PT0gMSAmJlxuICAgICAgZi51MSA9PT0gMSAmJlxuICAgICAgZi52MSA9PT0gMDtcbiAgICBzdWJtaXR0ZXIuX3JlbmRlck9wdGlvbnMud3JhcEZyYW1lID0gIWh3UmVwZWF0O1xuICAgIGlmIChod1JlcGVhdCkge1xuICAgICAgY29uc3QgcSA9IHRoaXMudXZNYXRyaXgucXVhZDtcbiAgICAgIHFbMV0gPSAxIC0gcVsxXTtcbiAgICAgIHFbM10gPSAxIC0gcVszXTtcbiAgICAgIHFbNV0gPSAxIC0gcVs1XTtcbiAgICAgIHFbN10gPSAxIC0gcVs3XTtcbiAgICB9XG4gIH07XG59XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3QoKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkb2N1bWVudC5mb250cz8ucmVhZHkpIHtcbiAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgfVxuXG4gIC8vIEluaXRpYWxpemUgRE9NIEhVRCBjb250cm9sbGVyXG4gIG5ldyBIdWRDb250cm9sbGVyKCk7XG5cbiAgY29uc3Qgc2NlbmUgPSBuZXcgRm9ydHJlc3NTY2VuZSgpO1xuXG4gIGNvbnN0IGNvbmZpZzogUGhhc2VyLlR5cGVzLkNvcmUuR2FtZUNvbmZpZyA9IHtcbiAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICBwYXJlbnQ6ICdnYW1lLXJvb3QnLFxuICAgIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCB8fCAxMjgwLFxuICAgIGhlaWdodDogd2luZG93LmlubmVySGVpZ2h0IHx8IDcyMCxcbiAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjM2ExYzBmJyxcbiAgICBzY2FsZToge1xuICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgIGF1dG9DZW50ZXI6IFBoYXNlci5TY2FsZS5OT19DRU5URVIsXG4gICAgfSxcbiAgICByZW5kZXI6IHtcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICB9LFxuICAgIGNhbGxiYWNrczoge1xuICAgICAgcG9zdEJvb3Q6IChnYW1lOiBQaGFzZXIuR2FtZSkgPT4ge1xuICAgICAgICBlbmFibGVUaWxlU3ByaXRlSGFyZHdhcmVSZXBlYXQoZ2FtZSk7XG4gICAgICAgIGNvbnN0IGNhbnZhcyA9IGdhbWUuY2FudmFzO1xuICAgICAgICBpZiAoY2FudmFzKSB7XG4gICAgICAgICAgY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZSkgPT4ge1xuICAgICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIH0pO1xuICAgICAgICB9XG4gICAgICB9LFxuICAgIH0sXG4gICAgc2NlbmU6IFtzY2VuZV0sXG4gIH07XG5cbiAgbmV3IFBoYXNlci5HYW1lKGNvbmZpZyk7XG5cbiAgLy8gUmVnaXN0ZXIgZGV0ZXJtaW5pc3RpYyB3aW5kb3cuZ2FtZSBoYW5kbGVcbiAgd2luZG93LmdhbWUgPSB7XG4gICAgc3RhdGU6IHNjZW5lLmdldFNuYXBzaG90KCksXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgc2NlbmUuc2ltKHNlY29uZHMpO1xuICAgIH0sXG4gICAgcGF1c2UoKSB7XG4gICAgICBzY2VuZS5wYXVzZSgpO1xuICAgIH0sXG4gICAgcmVzdW1lKCkge1xuICAgICAgc2NlbmUucmVzdW1lKCk7XG4gICAgfSxcbiAgICBzdGFydEdhbWUoKSB7XG4gICAgICBzY2VuZS5zdGFydEdhbWUoKTtcbiAgICB9LFxuICAgIHJlc3RhcnRHYW1lKCkge1xuICAgICAgc2NlbmUucmVzdGFydEdhbWUoKTtcbiAgICB9LFxuICAgIHNlbGVjdEJpb21lKGlkOiBCaW9tZUlkKSB7XG4gICAgICBzY2VuZS5zZWxlY3RCaW9tZShpZCk7XG4gICAgfSxcbiAgICBwZXJmb3JtQWN0aW9uKGFjdGlvbjogQWN0aW9uSWQsIGJpb21lSWQ/OiBCaW9tZUlkKSB7XG4gICAgICByZXR1cm4gc2NlbmUucGVyZm9ybUFjdGlvbihhY3Rpb24sIGJpb21lSWQpO1xuICAgIH0sXG4gICAgY2hvb3NlVXBncmFkZShpZDogVXBncmFkZUlkKSB7XG4gICAgICBzY2VuZS5jaG9vc2VVcGdyYWRlKGlkKTtcbiAgICB9LFxuICAgIGNvbnRpbnVlRW5kbGVzcygpIHtcbiAgICAgIHNjZW5lLmNvbnRpbnVlRW5kbGVzcygpO1xuICAgIH0sXG4gIH07XG59XG5cbnZvaWQgYm9vdCgpO1xuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7XG4gIEJBU0VfQUNUSU9OX0NPU1RTLFxuICBCSU9NRV9DT05GSUdTLFxuICBCSU9NRV9PUkRFUixcbiAgUk9VTkRTLFxuICBVUEdSQURFUyxcbiAgV0VBVEhFUl9NRVRBLFxuICBnZXRSb3VuZENvbmZpZyxcbn0gZnJvbSAnLi4vY29uZmlnJztcbmltcG9ydCB7IGdhbWVFdmVudHMgfSBmcm9tICcuLi9ldmVudHMnO1xuaW1wb3J0IHsgZm9ydHJlc3NBdWRpbyB9IGZyb20gJy4uL2F1ZGlvJztcbmltcG9ydCB0eXBlIHtcbiAgQWN0aW9uSWQsXG4gIEJpb21lSWQsXG4gIEJpb21lU3RhdGUsXG4gIEdhbWVTY3JlZW4sXG4gIEdhbWVTbmFwc2hvdCxcbiAgSW52YWRlcktpbmQsXG4gIFVwZ3JhZGVJZCxcbiAgVXBncmFkZUxldmVscyxcbiAgV2VhdGhlclN0YXRlLFxuICBXZWF0aGVyVHlwZSxcbn0gZnJvbSAnLi4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgU2VudGluZWxFbnRpdHkge1xuICBpZDogbnVtYmVyO1xuICBiaW9tZTogQmlvbWVJZDtcbiAgdTogbnVtYmVyOyAvLyBub3JtYWxpemVkIFswLjA4IC4uIDAuOTJdIGFjcm9zcyBiaW9tZSBzZWN0b3JcbiAgdnU6IG51bWJlcjtcbiAgZGlyOiBudW1iZXI7XG4gIGtub2NrYmFja1k6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgc3R1blRpbWVyOiBudW1iZXI7XG4gIGJvYlBoYXNlOiBudW1iZXI7XG4gIGF0dGFja0Nvb2xkb3duOiBudW1iZXI7XG4gIHNwcml0ZTogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBhdXJhOiBQaGFzZXIuR2FtZU9iamVjdHMuQXJjO1xufVxuXG5pbnRlcmZhY2UgSW52YWRlckVudGl0eSB7XG4gIGlkOiBudW1iZXI7XG4gIGtpbmQ6IEludmFkZXJLaW5kO1xuICBiaW9tZTogQmlvbWVJZDtcbiAgdTogbnVtYmVyOyAvLyBub3JtYWxpemVkIGFjcm9zcyBiaW9tZSBzZWN0b3JcbiAgYWx0aXR1ZGU6IG51bWJlcjsgLy8gMS4wID0gdG9wIHNreSwgMC4wID0gc2tpbiBzdXJmYWNlXG4gIHNwZWVkOiBudW1iZXI7XG4gIHdvYmJsZVBoYXNlOiBudW1iZXI7XG4gIGhwOiBudW1iZXI7XG4gIG1heEhwOiBudW1iZXI7XG4gIGhpdEZsYXNoOiBudW1iZXI7XG4gIHNwcml0ZTogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBocEJhckJnOiBQaGFzZXIuR2FtZU9iamVjdHMuUmVjdGFuZ2xlO1xuICBocEJhckZpbGw6IFBoYXNlci5HYW1lT2JqZWN0cy5SZWN0YW5nbGU7XG59XG5cbmludGVyZmFjZSBGbG9hdGluZ1RleHRJdGVtIHtcbiAgdGV4dDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHZ5OiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgUmluZ1ZmeCB7XG4gIHJpbmc6IFBoYXNlci5HYW1lT2JqZWN0cy5BcmM7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xuICBtYXhSYWRpdXM6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIFdlYXRoZXJQYXJ0aWNsZSB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICBzaXplOiBudW1iZXI7XG4gIGFscGhhOiBudW1iZXI7XG59XG5cbmV4cG9ydCBjbGFzcyBGb3J0cmVzc1NjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHJpdmF0ZSBzY3JlZW46IEdhbWVTY3JlZW4gPSAndGl0bGUnO1xuICBwcml2YXRlIHBhdXNlZCA9IGZhbHNlO1xuICBwcml2YXRlIHJvdW5kID0gMTtcbiAgcHJpdmF0ZSBlbmRsZXNzID0gZmFsc2U7XG4gIHByaXZhdGUgcm91bmRFbGFwc2VkID0gMDtcbiAgcHJpdmF0ZSByb3VuZER1cmF0aW9uID0gUk9VTkRTWzBdLmR1cmF0aW9uO1xuICBwcml2YXRlIHNjb3JlID0gMDtcbiAgcHJpdmF0ZSBpbnRlZ3JpdHkgPSAxMDA7XG4gIHByaXZhdGUgYmlvRW5lcmd5ID0gNjU7XG4gIHByaXZhdGUgYmlvSW5jb21lUGVyU2VjID0gNC41O1xuICBwcml2YXRlIHNlbGVjdGVkQmlvbWU6IEJpb21lSWQgPSAnZm9yZWFybSc7XG4gIHByaXZhdGUgYnJlYWNoZXNTdWZmZXJlZCA9IDA7XG4gIHByaXZhdGUgaW52YWRlcnNSZXBlbGxlZCA9IDA7XG4gIHByaXZhdGUgc2hpZWxkQ29vbGRvd24gPSAwO1xuXG4gIHByaXZhdGUgYmlvbWVzITogUmVjb3JkPEJpb21lSWQsIEJpb21lU3RhdGU+O1xuICBwcml2YXRlIHVwZ3JhZGVzITogVXBncmFkZUxldmVscztcbiAgcHJpdmF0ZSB1cGdyYWRlQ2hvaWNlczogVXBncmFkZUlkW10gPSBbXTtcbiAgcHJpdmF0ZSB3ZWF0aGVyOiBXZWF0aGVyU3RhdGUgPSB7XG4gICAgdHlwZTogJ2NsZWFyJyxcbiAgICBsYWJlbDogV0VBVEhFUl9NRVRBLmNsZWFyLmxhYmVsLFxuICAgIGhpbnQ6IFdFQVRIRVJfTUVUQS5jbGVhci5oaW50LFxuICAgIHJlbWFpbmluZzogMCxcbiAgICBkdXJhdGlvbjogMCxcbiAgfTtcbiAgcHJpdmF0ZSB3ZWF0aGVyVHJpZ2dlcmVkID0gbmV3IFNldDxudW1iZXI+KCk7XG5cbiAgcHJpdmF0ZSBzZW50aW5lbHM6IFNlbnRpbmVsRW50aXR5W10gPSBbXTtcbiAgcHJpdmF0ZSBpbnZhZGVyczogSW52YWRlckVudGl0eVtdID0gW107XG4gIHByaXZhdGUgZmxvYXRlcnM6IEZsb2F0aW5nVGV4dEl0ZW1bXSA9IFtdO1xuICBwcml2YXRlIHJpbmdzOiBSaW5nVmZ4W10gPSBbXTtcbiAgcHJpdmF0ZSB3ZWF0aGVyUGFydGljbGVzOiBXZWF0aGVyUGFydGljbGVbXSA9IFtdO1xuXG4gIHByaXZhdGUgbmV4dEVudGl0eUlkID0gMTtcbiAgcHJpdmF0ZSBzcGF3blRpbWVyID0gMi4yO1xuICBwcml2YXRlIHNuYXBzaG90QWNjdW0gPSAwO1xuICBwcml2YXRlIHdvcmxkVGltZSA9IDA7XG5cbiAgLy8gRGlzcGxheSBvYmplY3RzXG4gIHByaXZhdGUgYmdUaWxlITogUGhhc2VyLkdhbWVPYmplY3RzLlRpbGVTcHJpdGU7XG4gIHByaXZhdGUgdGVycmFpbkdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBvdmVybGF5R2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHdlYXRoZXJHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgYmlvbWVMYWJlbHMhOiBSZWNvcmQ8QmlvbWVJZCwgUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ+O1xuICBwcml2YXRlIGxpcGlkSWNvbnMhOiBSZWNvcmQ8QmlvbWVJZCwgUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlPjtcbiAgcHJpdmF0ZSBlbnp5bWVPcmJzITogUmVjb3JkPEJpb21lSWQsIFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZT47XG5cbiAgLy8gQ2FjaGVkIHZpZXdwb3J0IGRpbWVuc2lvbnNcbiAgcHJpdmF0ZSB2aWV3VyA9IDEyODA7XG4gIHByaXZhdGUgdmlld0ggPSA3MjA7XG5cbiAgLy8gR2FtZXBhZCBlZGdlLXRyaWdnZXIgbWVtb3J5XG4gIHByaXZhdGUgcHJldlBhZEJ1dHRvbnM6IGJvb2xlYW5bXSA9IFtdO1xuICBwcml2YXRlIHByZXZQYWRBeGlzID0gMDtcblxuICAvLyBCb3VuZCBldmVudCBsaXN0ZW5lcnMgZm9yIGNsZWFuIHNodXRkb3duXG4gIHByaXZhdGUgb25VaVN0YXJ0ID0gKCkgPT4gdGhpcy5zdGFydEdhbWUoKTtcbiAgcHJpdmF0ZSBvblVpUmVzdGFydCA9ICgpID0+IHRoaXMucmVzdGFydEdhbWUoKTtcbiAgcHJpdmF0ZSBvblVpVG9nZ2xlUGF1c2UgPSAoKSA9PiB0aGlzLnRvZ2dsZVBhdXNlKCk7XG4gIHByaXZhdGUgb25VaVNlbGVjdEJpb21lID0gKGlkOiBCaW9tZUlkKSA9PiB0aGlzLnNlbGVjdEJpb21lKGlkKTtcbiAgcHJpdmF0ZSBvblVpQWN0aW9uID0gKGFjdGlvbjogQWN0aW9uSWQsIGJpb21lSWQ/OiBCaW9tZUlkKSA9PiB0aGlzLnBlcmZvcm1BY3Rpb24oYWN0aW9uLCBiaW9tZUlkKTtcbiAgcHJpdmF0ZSBvblVpQ2hvb3NlVXBncmFkZSA9IChpZDogVXBncmFkZUlkKSA9PiB0aGlzLmNob29zZVVwZ3JhZGUoaWQpO1xuICBwcml2YXRlIG9uVWlDb250aW51ZUVuZGxlc3MgPSAoKSA9PiB0aGlzLmNvbnRpbnVlRW5kbGVzcygpO1xuICBwcml2YXRlIG9uU2NhbGVSZXNpemUgPSAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHtcbiAgICB0aGlzLmxheW91dFNjZW5lKGdhbWVTaXplLndpZHRoLCBnYW1lU2l6ZS5oZWlnaHQpO1xuICB9O1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKCdGb3J0cmVzc1NjZW5lJyk7XG4gICAgdGhpcy51cGdyYWRlcyA9IHtcbiAgICAgIGxpcGlkX2Zvcm11bGFzOiAwLFxuICAgICAgc2VudGluZWxfZmxhZ2VsbGE6IDAsXG4gICAgICBlbnp5bWVfc2hpZWxkczogMCxcbiAgICAgIHBlcHRpZGVfc3VyZ2U6IDAsXG4gICAgICBmb2xsaWNsZV9udXJzZXJ5OiAwLFxuICAgIH07XG4gICAgdGhpcy5iaW9tZXMgPSB7XG4gICAgICBmb3JlYXJtOiB0aGlzLmNyZWF0ZUluaXRpYWxCaW9tZSgnZm9yZWFybScsIDUuMCwgNzYsIDU2LCA1NSksXG4gICAgICBwYWxtOiB0aGlzLmNyZWF0ZUluaXRpYWxCaW9tZSgncGFsbScsIDUuMSwgNzIsIDU0LCA1NSksXG4gICAgICBzY2FscDogdGhpcy5jcmVhdGVJbml0aWFsQmlvbWUoJ3NjYWxwJywgNS4wLCA4MiwgNTgsIDU1KSxcbiAgICB9O1xuICB9XG5cbiAgcHVibGljIHByZWxvYWQoKTogdm9pZCB7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdiZ19kZXJtYWxfaG9yaXpvbicsICdhc3NldHMvYmFja2dyb3VuZHMvYmdfZGVybWFsX2hvcml6b24ucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdzZW50aW5lbF9zdGFwaCcsICdhc3NldHMvc3ByaXRlcy9zZW50aW5lbF9zdGFwaC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2ludmFkZXJfZnVuZ3VzJywgJ2Fzc2V0cy9zcHJpdGVzL2ludmFkZXJfZnVuZ3VzLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnaW52YWRlcl9iYWN0ZXJpYScsICdhc3NldHMvc3ByaXRlcy9pbnZhZGVyX2JhY3RlcmlhLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnbGlwaWRfc2hpZWxkJywgJ2Fzc2V0cy9zcHJpdGVzL2xpcGlkX3NoaWVsZC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2VuenltZV9vcmInLCAnYXNzZXRzL3Nwcml0ZXMvZW56eW1lX29yYi5wbmcnKTtcbiAgfVxuXG4gIHB1YmxpYyBjcmVhdGUoKTogdm9pZCB7XG4gICAgdGhpcy52aWV3VyA9IE1hdGgubWF4KDMyMCwgdGhpcy5zY2FsZS53aWR0aCB8fCB3aW5kb3cuaW5uZXJXaWR0aCk7XG4gICAgdGhpcy52aWV3SCA9IE1hdGgubWF4KDI0MCwgdGhpcy5zY2FsZS5oZWlnaHQgfHwgd2luZG93LmlubmVySGVpZ2h0KTtcblxuICAgIHRoaXMuc2VudGluZWxzID0gW107XG4gICAgdGhpcy5pbnZhZGVycyA9IFtdO1xuICAgIHRoaXMuZmxvYXRlcnMgPSBbXTtcbiAgICB0aGlzLnJpbmdzID0gW107XG4gICAgdGhpcy53ZWF0aGVyUGFydGljbGVzID0gW107XG4gICAgdGhpcy5wcmV2UGFkQnV0dG9ucyA9IFtdO1xuICAgIHRoaXMucHJldlBhZEF4aXMgPSAwO1xuXG4gICAgLy8gQmFja2dyb3VuZCBUaWxlU3ByaXRlIChzZWFtbGVzcyBob3Jpem9udGFsIGhvcml6b24pXG4gICAgdGhpcy5iZ1RpbGUgPSB0aGlzLmFkZC50aWxlU3ByaXRlKDAsIDAsIHRoaXMudmlld1csIHRoaXMudmlld0gsICdiZ19kZXJtYWxfaG9yaXpvbicpO1xuICAgIHRoaXMuYmdUaWxlLnNldE9yaWdpbigwLCAwKTtcbiAgICB0aGlzLmJnVGlsZS5zZXREZXB0aCgwKTtcblxuICAgIC8vIExheWVyZWQgdGVycmFpbiBncmFwaGljc1xuICAgIHRoaXMudGVycmFpbkdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNSk7XG4gICAgdGhpcy5vdmVybGF5R2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgyMik7XG4gICAgdGhpcy53ZWF0aGVyR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgzMCk7XG5cbiAgICAvLyBQZXItYmlvbWUgbGFiZWxzICYgc2hpZWxkIHNwcml0ZXNcbiAgICB0aGlzLmJpb21lTGFiZWxzID0ge30gYXMgUmVjb3JkPEJpb21lSWQsIFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0PjtcbiAgICB0aGlzLmxpcGlkSWNvbnMgPSB7fSBhcyBSZWNvcmQ8QmlvbWVJZCwgUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlPjtcbiAgICB0aGlzLmVuenltZU9yYnMgPSB7fSBhcyBSZWNvcmQ8QmlvbWVJZCwgUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlPjtcblxuICAgIGZvciAoY29uc3QgaWQgb2YgQklPTUVfT1JERVIpIHtcbiAgICAgIGNvbnN0IGNmZyA9IEJJT01FX0NPTkZJR1NbaWRdO1xuICAgICAgY29uc3QgbGJsID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQoMCwgMCwgYCR7Y2ZnLm5hbWUudG9VcHBlckNhc2UoKX0gXHUwMEI3ICR7Y2ZnLnN1YnRpdGxlfWAsIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnXCJMaWxpdGEgT25lXCIsIHNhbnMtc2VyaWYnLFxuICAgICAgICAgIGZvbnRTaXplOiAnMTVweCcsXG4gICAgICAgICAgY29sb3I6ICcjZmZmNGRmJyxcbiAgICAgICAgICBzdHJva2U6ICcjMzYxNzBhJyxcbiAgICAgICAgICBzdHJva2VUaGlja25lc3M6IDQsXG4gICAgICAgIH0pXG4gICAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAgIC5zZXREZXB0aCgyNCk7XG4gICAgICB0aGlzLmJpb21lTGFiZWxzW2lkXSA9IGxibDtcblxuICAgICAgY29uc3QgbGlwaWRJbWcgPSB0aGlzLmFkZFxuICAgICAgICAuaW1hZ2UoMCwgMCwgJ2xpcGlkX3NoaWVsZCcpXG4gICAgICAgIC5zZXREZXB0aCgxMilcbiAgICAgICAgLnNldEFscGhhKDAuODUpXG4gICAgICAgIC5zZXRTY2FsZSgwLjE4KTtcbiAgICAgIHRoaXMubGlwaWRJY29uc1tpZF0gPSBsaXBpZEltZztcblxuICAgICAgY29uc3Qgb3JiSW1nID0gdGhpcy5hZGRcbiAgICAgICAgLmltYWdlKDAsIDAsICdlbnp5bWVfb3JiJylcbiAgICAgICAgLnNldERlcHRoKDI2KVxuICAgICAgICAuc2V0QWxwaGEoMClcbiAgICAgICAgLnNldFNjYWxlKDAuMzIpO1xuICAgICAgdGhpcy5lbnp5bWVPcmJzW2lkXSA9IG9yYkltZztcbiAgICB9XG5cbiAgICAvLyBJbml0aWFsaXplIHNpbXVsYXRpb24gc3RhdGUgKHN0YXlzIGxpdmUgJiBhbmltYXRlZCBvbiB0aXRsZSBzY3JlZW4hKVxuICAgIHRoaXMucmVzZXRSdW5TdGF0ZSgndGl0bGUnKTtcbiAgICB0aGlzLmxheW91dFNjZW5lKHRoaXMudmlld1csIHRoaXMudmlld0gpO1xuXG4gICAgLy8gUG9pbnRlciBpbnRlcmFjdGlvbiBvbiB0aGUgY2FudmFzOiBjbGljay90YXAgYW55IGJpb21lIHNlY3RvciB0byBzZWxlY3QgaXRcbiAgICB0aGlzLmlucHV0Lm9uKCdwb2ludGVyZG93bicsIChwb2ludGVyOiBQaGFzZXIuSW5wdXQuUG9pbnRlcikgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5wYXVzZWQpIHJldHVybjtcbiAgICAgIGZvcnRyZXNzQXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIGNvbnN0IGlkeCA9IE1hdGgubWluKDIsIE1hdGgubWF4KDAsIE1hdGguZmxvb3IoKHBvaW50ZXIueCAvIE1hdGgubWF4KDEsIHRoaXMudmlld1cpKSAqIDMpKSk7XG4gICAgICBjb25zdCBjbGlja2VkQmlvbWUgPSBCSU9NRV9PUkRFUltpZHhdO1xuICAgICAgaWYgKGNsaWNrZWRCaW9tZSAhPT0gdGhpcy5zZWxlY3RlZEJpb21lKSB7XG4gICAgICAgIHRoaXMuc2VsZWN0QmlvbWUoY2xpY2tlZEJpb21lKTtcbiAgICAgICAgZ2FtZUV2ZW50cy5lbWl0KCdzZng6cGxheScsICdjbGljaycpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgLy8gQ2xpY2tpbmcgZGlyZWN0bHkgb24gYW4gYWxyZWFkeS1zZWxlY3RlZCBiaW9tZSBuZWFyIGFuIGludmFkZXIgYm9vc3RzIHNlbnRpbmVsIGZvY3VzXG4gICAgICAgIHRoaXMuc3Bhd25SaW5nKHBvaW50ZXIueCwgcG9pbnRlci55LCAweGY2YzQ1MywgMzgsIDAuMzUpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgLy8gS2V5Ym9hcmQgc2hvcnRjdXRzXG4gICAgdGhpcy5pbnB1dC5rZXlib2FyZD8ub24oJ2tleWRvd24nLCAoZXY6IEtleWJvYXJkRXZlbnQpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJyAmJiAoZXYuY29kZSA9PT0gJ0VudGVyJyB8fCBldi5jb2RlID09PSAnU3BhY2UnKSkge1xuICAgICAgICBmb3J0cmVzc0F1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIHRoaXMuc3RhcnRHYW1lKCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG5cbiAgICAgIGlmIChldi5jb2RlID09PSAnS2V5UCcgfHwgZXYuY29kZSA9PT0gJ0VzY2FwZScpIHtcbiAgICAgICAgdGhpcy50b2dnbGVQYXVzZSgpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5wYXVzZWQpIHJldHVybjtcblxuICAgICAgaWYgKGV2LmNvZGUgPT09ICdLZXlRJykgdGhpcy5zZWxlY3RCaW9tZSgnZm9yZWFybScpO1xuICAgICAgZWxzZSBpZiAoZXYuY29kZSA9PT0gJ0tleVcnKSB0aGlzLnNlbGVjdEJpb21lKCdwYWxtJyk7XG4gICAgICBlbHNlIGlmIChldi5jb2RlID09PSAnS2V5RScpIHRoaXMuc2VsZWN0QmlvbWUoJ3NjYWxwJyk7XG4gICAgICBlbHNlIGlmIChldi5jb2RlID09PSAnQXJyb3dMZWZ0JyB8fCBldi5jb2RlID09PSAnS2V5QScpIHRoaXMuY3ljbGVCaW9tZSgtMSk7XG4gICAgICBlbHNlIGlmIChldi5jb2RlID09PSAnQXJyb3dSaWdodCcgfHwgZXYuY29kZSA9PT0gJ0tleUQnKSB0aGlzLmN5Y2xlQmlvbWUoMSk7XG4gICAgICBlbHNlIGlmIChldi5jb2RlID09PSAnRGlnaXQxJykgdGhpcy5wZXJmb3JtQWN0aW9uKCdzZW50aW5lbCcpO1xuICAgICAgZWxzZSBpZiAoZXYuY29kZSA9PT0gJ0RpZ2l0MicpIHRoaXMucGVyZm9ybUFjdGlvbignbGlwaWQnKTtcbiAgICAgIGVsc2UgaWYgKGV2LmNvZGUgPT09ICdEaWdpdDMnKSB0aGlzLnBlcmZvcm1BY3Rpb24oJ3BoJyk7XG4gICAgICBlbHNlIGlmIChldi5jb2RlID09PSAnRGlnaXQ0JyB8fCBldi5jb2RlID09PSAnU3BhY2UnKSB0aGlzLnBlcmZvcm1BY3Rpb24oJ3NoaWVsZCcpO1xuICAgIH0pO1xuXG4gICAgLy8gQmluZCBVSSBldmVudHMgJiByZXNpemVcbiAgICBnYW1lRXZlbnRzLm9uKCd1aTpzdGFydCcsIHRoaXMub25VaVN0YXJ0KTtcbiAgICBnYW1lRXZlbnRzLm9uKCd1aTpyZXN0YXJ0JywgdGhpcy5vblVpUmVzdGFydCk7XG4gICAgZ2FtZUV2ZW50cy5vbigndWk6dG9nZ2xlLXBhdXNlJywgdGhpcy5vblVpVG9nZ2xlUGF1c2UpO1xuICAgIGdhbWVFdmVudHMub24oJ3VpOnNlbGVjdC1iaW9tZScsIHRoaXMub25VaVNlbGVjdEJpb21lKTtcbiAgICBnYW1lRXZlbnRzLm9uKCd1aTphY3Rpb24nLCB0aGlzLm9uVWlBY3Rpb24pO1xuICAgIGdhbWVFdmVudHMub24oJ3VpOmNob29zZS11cGdyYWRlJywgdGhpcy5vblVpQ2hvb3NlVXBncmFkZSk7XG4gICAgZ2FtZUV2ZW50cy5vbigndWk6Y29udGludWUtZW5kbGVzcycsIHRoaXMub25VaUNvbnRpbnVlRW5kbGVzcyk7XG4gICAgdGhpcy5zY2FsZS5vbigncmVzaXplJywgdGhpcy5vblNjYWxlUmVzaXplKTtcblxuICAgIHRoaXMuZXZlbnRzLm9uY2UoUGhhc2VyLlNjZW5lcy5FdmVudHMuU0hVVERPV04sICgpID0+IHtcbiAgICAgIGdhbWVFdmVudHMub2ZmKCd1aTpzdGFydCcsIHRoaXMub25VaVN0YXJ0KTtcbiAgICAgIGdhbWVFdmVudHMub2ZmKCd1aTpyZXN0YXJ0JywgdGhpcy5vblVpUmVzdGFydCk7XG4gICAgICBnYW1lRXZlbnRzLm9mZigndWk6dG9nZ2xlLXBhdXNlJywgdGhpcy5vblVpVG9nZ2xlUGF1c2UpO1xuICAgICAgZ2FtZUV2ZW50cy5vZmYoJ3VpOnNlbGVjdC1iaW9tZScsIHRoaXMub25VaVNlbGVjdEJpb21lKTtcbiAgICAgIGdhbWVFdmVudHMub2ZmKCd1aTphY3Rpb24nLCB0aGlzLm9uVWlBY3Rpb24pO1xuICAgICAgZ2FtZUV2ZW50cy5vZmYoJ3VpOmNob29zZS11cGdyYWRlJywgdGhpcy5vblVpQ2hvb3NlVXBncmFkZSk7XG4gICAgICBnYW1lRXZlbnRzLm9mZigndWk6Y29udGludWUtZW5kbGVzcycsIHRoaXMub25VaUNvbnRpbnVlRW5kbGVzcyk7XG4gICAgICB0aGlzLnNjYWxlLm9mZigncmVzaXplJywgdGhpcy5vblNjYWxlUmVzaXplKTtcbiAgICB9KTtcblxuICAgIHRoaXMuZW1pdFNuYXBzaG90KCk7XG4gIH1cblxuICBwcml2YXRlIHJlc2V0UnVuU3RhdGUodGFyZ2V0U2NyZWVuOiBHYW1lU2NyZWVuKTogdm9pZCB7XG4gICAgLy8gQ2xlYXIgZXhpc3RpbmcgZW50aXRpZXNcbiAgICBmb3IgKGNvbnN0IHMgb2YgdGhpcy5zZW50aW5lbHMpIHtcbiAgICAgIHMuc3ByaXRlLmRlc3Ryb3koKTtcbiAgICAgIHMuYXVyYS5kZXN0cm95KCk7XG4gICAgfVxuICAgIHRoaXMuc2VudGluZWxzID0gW107XG5cbiAgICBmb3IgKGNvbnN0IGludiBvZiB0aGlzLmludmFkZXJzKSB7XG4gICAgICBpbnYuc3ByaXRlLmRlc3Ryb3koKTtcbiAgICAgIGludi5ocEJhckJnLmRlc3Ryb3koKTtcbiAgICAgIGludi5ocEJhckZpbGwuZGVzdHJveSgpO1xuICAgIH1cbiAgICB0aGlzLmludmFkZXJzID0gW107XG5cbiAgICBmb3IgKGNvbnN0IGYgb2YgdGhpcy5mbG9hdGVycykgZi50ZXh0LmRlc3Ryb3koKTtcbiAgICB0aGlzLmZsb2F0ZXJzID0gW107XG5cbiAgICBmb3IgKGNvbnN0IHIgb2YgdGhpcy5yaW5ncykgci5yaW5nLmRlc3Ryb3koKTtcbiAgICB0aGlzLnJpbmdzID0gW107XG5cbiAgICB0aGlzLnNjcmVlbiA9IHRhcmdldFNjcmVlbjtcbiAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgIHRoaXMucm91bmQgPSAxO1xuICAgIHRoaXMuZW5kbGVzcyA9IGZhbHNlO1xuICAgIHRoaXMucm91bmRFbGFwc2VkID0gMDtcbiAgICB0aGlzLnJvdW5kRHVyYXRpb24gPSBnZXRSb3VuZENvbmZpZygxKS5kdXJhdGlvbjtcbiAgICB0aGlzLnNjb3JlID0gMDtcbiAgICB0aGlzLmludGVncml0eSA9IDEwMDtcbiAgICB0aGlzLmJpb0VuZXJneSA9IDY1O1xuICAgIHRoaXMuc2VsZWN0ZWRCaW9tZSA9ICdmb3JlYXJtJztcbiAgICB0aGlzLmJyZWFjaGVzU3VmZmVyZWQgPSAwO1xuICAgIHRoaXMuaW52YWRlcnNSZXBlbGxlZCA9IDA7XG4gICAgdGhpcy5zaGllbGRDb29sZG93biA9IDA7XG4gICAgdGhpcy5zcGF3blRpbWVyID0gMi4wO1xuICAgIHRoaXMud2VhdGhlclRyaWdnZXJlZC5jbGVhcigpO1xuICAgIHRoaXMuc2V0V2VhdGhlcignY2xlYXInLCAwKTtcblxuICAgIHRoaXMudXBncmFkZXMgPSB7XG4gICAgICBsaXBpZF9mb3JtdWxhczogMCxcbiAgICAgIHNlbnRpbmVsX2ZsYWdlbGxhOiAwLFxuICAgICAgZW56eW1lX3NoaWVsZHM6IDAsXG4gICAgICBwZXB0aWRlX3N1cmdlOiAwLFxuICAgICAgZm9sbGljbGVfbnVyc2VyeTogMCxcbiAgICB9O1xuICAgIHRoaXMudXBncmFkZUNob2ljZXMgPSBbXTtcblxuICAgIHRoaXMuYmlvbWVzID0ge1xuICAgICAgZm9yZWFybTogdGhpcy5jcmVhdGVJbml0aWFsQmlvbWUoJ2ZvcmVhcm0nLCA1LjAsIDc2LCA1NiwgNTUpLFxuICAgICAgcGFsbTogdGhpcy5jcmVhdGVJbml0aWFsQmlvbWUoJ3BhbG0nLCA1LjEsIDcyLCA1NCwgNTUpLFxuICAgICAgc2NhbHA6IHRoaXMuY3JlYXRlSW5pdGlhbEJpb21lKCdzY2FscCcsIDUuMCwgODIsIDU4LCA1NSksXG4gICAgfTtcblxuICAgIC8vIFNlZWQgMiBmcmllbmRseSBTLiBlcGlkZXJtaWRpcyBzZW50aW5lbHMgaW4gZWFjaCBiaW9tZSBzbyB0aGUgbGl2aW5nIGxhbmRzY2FwZSBmZWVscyBhbGl2ZSBpbW1lZGlhdGVseVxuICAgIGZvciAoY29uc3QgaWQgb2YgQklPTUVfT1JERVIpIHtcbiAgICAgIHRoaXMuc3Bhd25TZW50aW5lbChpZCwgMC4zNCk7XG4gICAgICB0aGlzLnNwYXduU2VudGluZWwoaWQsIDAuNjYpO1xuICAgICAgdGhpcy5yZWNvbXB1dGVCaW9tZVN0YXRzKGlkKTtcbiAgICB9XG5cbiAgICB0aGlzLmluaXRXZWF0aGVyUGFydGljbGVzKCk7XG4gICAgdGhpcy5lbWl0U25hcHNob3QoKTtcbiAgfVxuXG4gIHByaXZhdGUgY3JlYXRlSW5pdGlhbEJpb21lKFxuICAgIGlkOiBCaW9tZUlkLFxuICAgIHBoOiBudW1iZXIsXG4gICAgc2VidW06IG51bWJlcixcbiAgICBmbG9yYTogbnVtYmVyLFxuICAgIGxpcGlkQmFycmllcjogbnVtYmVyLFxuICApOiBCaW9tZVN0YXRlIHtcbiAgICBjb25zdCBjZmcgPSBCSU9NRV9DT05GSUdTW2lkXTtcbiAgICByZXR1cm4ge1xuICAgICAgaWQsXG4gICAgICBuYW1lOiBjZmcubmFtZSxcbiAgICAgIHN1YnRpdGxlOiBjZmcuc3VidGl0bGUsXG4gICAgICBwaCxcbiAgICAgIHNlYnVtLFxuICAgICAgZmxvcmEsXG4gICAgICBsaXBpZEJhcnJpZXIsXG4gICAgICBhY2lkTWFudGxlOiA4MCxcbiAgICAgIGVuenltZVNoaWVsZFRpbWVyOiAwLFxuICAgICAgc2VudGluZWxDb3VudDogMCxcbiAgICAgIG1heFNlbnRpbmVsczogY2ZnLm1heFNlbnRpbmVscyxcbiAgICAgIGludmFkZXJDb3VudDogMCxcbiAgICAgIGJyZWFjaEZsYXNoOiAwLFxuICAgICAgdW5kZXJBdHRhY2s6IGZhbHNlLFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIGluaXRXZWF0aGVyUGFydGljbGVzKCk6IHZvaWQge1xuICAgIHRoaXMud2VhdGhlclBhcnRpY2xlcyA9IFtdO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNDI7IGkrKykge1xuICAgICAgdGhpcy53ZWF0aGVyUGFydGljbGVzLnB1c2goe1xuICAgICAgICB4OiBNYXRoLnJhbmRvbSgpICogdGhpcy52aWV3VyxcbiAgICAgICAgeTogTWF0aC5yYW5kb20oKSAqIHRoaXMudmlld0gsXG4gICAgICAgIHZ4OiAtMTUgLSBNYXRoLnJhbmRvbSgpICogMjAsXG4gICAgICAgIHZ5OiAxMjAgKyBNYXRoLnJhbmRvbSgpICogMTQwLFxuICAgICAgICBzaXplOiAyICsgTWF0aC5yYW5kb20oKSAqIDMsXG4gICAgICAgIGFscGhhOiAwLjI1ICsgTWF0aC5yYW5kb20oKSAqIDAuNDUsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICAvLyBQdWJsaWMgQVBJIGZvciBIVUQgJiB3aW5kb3cuZ2FtZVxuICBwdWJsaWMgc3RhcnRHYW1lKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgICAgdGhpcy5yb3VuZEVsYXBzZWQgPSAwO1xuICAgICAgdGhpcy5zcGF3blRpbWVyID0gMS42O1xuICAgICAgdGhpcy5lbWl0U25hcHNob3QoKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcmVzdGFydEdhbWUoKTogdm9pZCB7XG4gICAgdGhpcy5yZXNldFJ1blN0YXRlKCdwbGF5aW5nJyk7XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlUGF1c2UoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICB0aGlzLnBhdXNlZCA9ICF0aGlzLnBhdXNlZDtcbiAgICB0aGlzLmVtaXRTbmFwc2hvdCgpO1xuICB9XG5cbiAgcHVibGljIHBhdXNlKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICB0aGlzLnBhdXNlZCA9IHRydWU7XG4gICAgICB0aGlzLmVtaXRTbmFwc2hvdCgpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyByZXN1bWUoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIHRoaXMucGF1c2VkID0gZmFsc2U7XG4gICAgICB0aGlzLmVtaXRTbmFwc2hvdCgpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzZWxlY3RCaW9tZShpZDogQmlvbWVJZCk6IHZvaWQge1xuICAgIHRoaXMuc2VsZWN0ZWRCaW9tZSA9IGlkO1xuICAgIGNvbnN0IGNlbnRlciA9IHRoaXMuZ2V0QmlvbWVDZW50ZXIoaWQpO1xuICAgIHRoaXMuc3Bhd25SaW5nKGNlbnRlci54LCBjZW50ZXIueSAtIDE4LCBCSU9NRV9DT05GSUdTW2lkXS5wYWxldHRlLmFjY2VudCwgNDQsIDAuMzUpO1xuICAgIHRoaXMuZW1pdFNuYXBzaG90KCk7XG4gIH1cblxuICBwcml2YXRlIGN5Y2xlQmlvbWUoZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGlkeCA9IEJJT01FX09SREVSLmluZGV4T2YodGhpcy5zZWxlY3RlZEJpb21lKTtcbiAgICBjb25zdCBuZXh0ID0gQklPTUVfT1JERVJbKGlkeCArIGRlbHRhICsgQklPTUVfT1JERVIubGVuZ3RoKSAlIEJJT01FX09SREVSLmxlbmd0aF07XG4gICAgdGhpcy5zZWxlY3RCaW9tZShuZXh0KTtcbiAgICBnYW1lRXZlbnRzLmVtaXQoJ3NmeDpwbGF5JywgJ2NsaWNrJyk7XG4gIH1cblxuICBwdWJsaWMgZ2V0QWN0aW9uQ29zdHMoKTogUmVjb3JkPEFjdGlvbklkLCBudW1iZXI+IHtcbiAgICBjb25zdCBzaGllbGREaXNjb3VudCA9IHRoaXMudXBncmFkZXMuZW56eW1lX3NoaWVsZHMgKiA0O1xuICAgIHJldHVybiB7XG4gICAgICBzZW50aW5lbDogQkFTRV9BQ1RJT05fQ09TVFMuc2VudGluZWwsXG4gICAgICBsaXBpZDogQkFTRV9BQ1RJT05fQ09TVFMubGlwaWQsXG4gICAgICBwaDogQkFTRV9BQ1RJT05fQ09TVFMucGgsXG4gICAgICBzaGllbGQ6IE1hdGgubWF4KDE4LCBCQVNFX0FDVElPTl9DT1NUUy5zaGllbGQgLSBzaGllbGREaXNjb3VudCksXG4gICAgfTtcbiAgfVxuXG4gIHB1YmxpYyBwZXJmb3JtQWN0aW9uKGFjdGlvbjogQWN0aW9uSWQsIGJpb21lSWQ/OiBCaW9tZUlkKTogYm9vbGVhbiB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5wYXVzZWQpIHJldHVybiBmYWxzZTtcbiAgICBjb25zdCB0YXJnZXRJZCA9IGJpb21lSWQgPz8gdGhpcy5zZWxlY3RlZEJpb21lO1xuICAgIGNvbnN0IGJpb21lID0gdGhpcy5iaW9tZXNbdGFyZ2V0SWRdO1xuICAgIGNvbnN0IGNvc3RzID0gdGhpcy5nZXRBY3Rpb25Db3N0cygpO1xuICAgIGNvbnN0IGNvc3QgPSBjb3N0c1thY3Rpb25dO1xuXG4gICAgaWYgKHRoaXMuYmlvRW5lcmd5IDwgY29zdCkgcmV0dXJuIGZhbHNlO1xuXG4gICAgY29uc3QgcG9zID0gdGhpcy5nZXRCaW9tZUNlbnRlcih0YXJnZXRJZCk7XG5cbiAgICBpZiAoYWN0aW9uID09PSAnc2VudGluZWwnKSB7XG4gICAgICBpZiAoYmlvbWUuc2VudGluZWxDb3VudCA+PSBiaW9tZS5tYXhTZW50aW5lbHMpIHJldHVybiBmYWxzZTtcbiAgICAgIHRoaXMuYmlvRW5lcmd5IC09IGNvc3Q7XG4gICAgICB0aGlzLnNwYXduU2VudGluZWwodGFyZ2V0SWQsIDAuMiArIE1hdGgucmFuZG9tKCkgKiAwLjYpO1xuICAgICAgYmlvbWUuZmxvcmEgPSBNYXRoLm1pbigxMDAsIGJpb21lLmZsb3JhICsgMTApO1xuICAgICAgdGhpcy5zcGF3bkZsb2F0aW5nVGV4dChwb3MueCwgcG9zLnkgLSA1NCwgJytTLiBlcGlkZXJtaWRpcycsICcjZmZlNjk5Jyk7XG4gICAgICB0aGlzLnNwYXduUmluZyhwb3MueCwgcG9zLnkgLSAxNiwgMHhmNmM0NTMsIDU2LCAwLjQ1KTtcbiAgICAgIGdhbWVFdmVudHMuZW1pdCgnc2Z4OnBsYXknLCAnZGVwbG95Jyk7XG4gICAgfSBlbHNlIGlmIChhY3Rpb24gPT09ICdsaXBpZCcpIHtcbiAgICAgIHRoaXMuYmlvRW5lcmd5IC09IGNvc3Q7XG4gICAgICBjb25zdCBib251cyA9IDEgKyB0aGlzLnVwZ3JhZGVzLmxpcGlkX2Zvcm11bGFzICogMC4zNTtcbiAgICAgIGJpb21lLnNlYnVtID0gTWF0aC5taW4oMTAwLCBiaW9tZS5zZWJ1bSArIDI4ICogYm9udXMpO1xuICAgICAgYmlvbWUubGlwaWRCYXJyaWVyID0gTWF0aC5taW4oMTAwLCBiaW9tZS5saXBpZEJhcnJpZXIgKyAzOCAqIGJvbnVzKTtcbiAgICAgIHRoaXMuc3Bhd25GbG9hdGluZ1RleHQocG9zLngsIHBvcy55IC0gNTQsICcrTGlwaWQgQmFycmllcicsICcjZjViODQxJyk7XG4gICAgICB0aGlzLnNwYXduUmluZyhwb3MueCwgcG9zLnkgLSAxNCwgMHhmNWI4NDEsIDcyLCAwLjU1KTtcbiAgICAgIGdhbWVFdmVudHMuZW1pdCgnc2Z4OnBsYXknLCAnbGlwaWQnKTtcbiAgICB9IGVsc2UgaWYgKGFjdGlvbiA9PT0gJ3BoJykge1xuICAgICAgdGhpcy5iaW9FbmVyZ3kgLT0gY29zdDtcbiAgICAgIGJpb21lLnBoID0gYmlvbWUucGggKyAoNS4wIC0gYmlvbWUucGgpICogMC44NTtcbiAgICAgIGlmIChNYXRoLmFicyhiaW9tZS5waCAtIDUuMCkgPCAwLjI1KSBiaW9tZS5waCA9IDUuMDtcbiAgICAgIC8vIEFjaWRpYyBQZXB0aWRlIFN1cmdlIHVwZ3JhZGUgd2Vha2VucyBpbnZhZGVycyBpbiB0aGUgYmlvbWUhXG4gICAgICBpZiAodGhpcy51cGdyYWRlcy5wZXB0aWRlX3N1cmdlID4gMCkge1xuICAgICAgICBjb25zdCBkbWcgPSAxNiAqIHRoaXMudXBncmFkZXMucGVwdGlkZV9zdXJnZTtcbiAgICAgICAgZm9yIChjb25zdCBpbnYgb2YgdGhpcy5pbnZhZGVycykge1xuICAgICAgICAgIGlmIChpbnYuYmlvbWUgPT09IHRhcmdldElkKSB7XG4gICAgICAgICAgICBpbnYuaHAgLT0gZG1nO1xuICAgICAgICAgICAgaW52LmhpdEZsYXNoID0gMC4yNTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIHRoaXMuc3Bhd25GbG9hdGluZ1RleHQocG9zLngsIHBvcy55IC0gNTQsICdwSCBCYWxhbmNlZCA1LjAnLCAnIzdiZDY3YycpO1xuICAgICAgdGhpcy5zcGF3blJpbmcocG9zLngsIHBvcy55IC0gMTYsIDB4N2JkNjdjLCA2NCwgMC40OCk7XG4gICAgICBnYW1lRXZlbnRzLmVtaXQoJ3NmeDpwbGF5JywgJ3BoJyk7XG4gICAgfSBlbHNlIGlmIChhY3Rpb24gPT09ICdzaGllbGQnKSB7XG4gICAgICBpZiAodGhpcy5zaGllbGRDb29sZG93biA+IDAuMDUpIHJldHVybiBmYWxzZTtcbiAgICAgIHRoaXMuYmlvRW5lcmd5IC09IGNvc3Q7XG4gICAgICBjb25zdCBkdXJhdGlvbiA9IDYuNSArIHRoaXMudXBncmFkZXMuZW56eW1lX3NoaWVsZHMgKiAyLjU7XG4gICAgICBiaW9tZS5lbnp5bWVTaGllbGRUaW1lciA9IE1hdGgubWF4KGJpb21lLmVuenltZVNoaWVsZFRpbWVyLCBkdXJhdGlvbik7XG4gICAgICB0aGlzLnNoaWVsZENvb2xkb3duID0gTWF0aC5tYXgoNC41LCA5LjAgLSB0aGlzLnVwZ3JhZGVzLmVuenltZV9zaGllbGRzICogMS4yKTtcbiAgICAgIHRoaXMuc3Bhd25GbG9hdGluZ1RleHQocG9zLngsIHBvcy55IC0gNjAsICdFbnp5bWUgU2hpZWxkIScsICcjNThjOWI5Jyk7XG4gICAgICB0aGlzLnNwYXduUmluZyhwb3MueCwgcG9zLnkgLSAyNCwgMHg1OGM5YjksIDkyLCAwLjY1KTtcbiAgICAgIGdhbWVFdmVudHMuZW1pdCgnc2Z4OnBsYXknLCAnc2hpZWxkJyk7XG4gICAgfVxuXG4gICAgdGhpcy5yZWNvbXB1dGVCaW9tZVN0YXRzKHRhcmdldElkKTtcbiAgICB0aGlzLmVtaXRTbmFwc2hvdCgpO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHVibGljIGNob29zZVVwZ3JhZGUoaWQ6IFVwZ3JhZGVJZCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3VwZ3JhZGUnKSByZXR1cm47XG4gICAgY29uc3QgZGVmID0gVVBHUkFERVNbaWRdO1xuICAgIGlmICh0aGlzLnVwZ3JhZGVzW2lkXSA8IGRlZi5tYXhMZXZlbCkge1xuICAgICAgdGhpcy51cGdyYWRlc1tpZF0gKz0gMTtcbiAgICB9XG5cbiAgICAvLyBBcHBseSBpbW1lZGlhdGUgY2FwYWNpdHkvcmVjb3ZlcnkgcGVya3NcbiAgICBmb3IgKGNvbnN0IGJpZCBvZiBCSU9NRV9PUkRFUikge1xuICAgICAgY29uc3QgY2ZnID0gQklPTUVfQ09ORklHU1tiaWRdO1xuICAgICAgdGhpcy5iaW9tZXNbYmlkXS5tYXhTZW50aW5lbHMgPSBjZmcubWF4U2VudGluZWxzICsgdGhpcy51cGdyYWRlcy5mb2xsaWNsZV9udXJzZXJ5O1xuICAgICAgdGhpcy5iaW9tZXNbYmlkXS5zZWJ1bSA9IE1hdGgubWluKDEwMCwgdGhpcy5iaW9tZXNbYmlkXS5zZWJ1bSArIDE0KTtcbiAgICAgIHRoaXMuYmlvbWVzW2JpZF0ubGlwaWRCYXJyaWVyID0gTWF0aC5taW4oMTAwLCB0aGlzLmJpb21lc1tiaWRdLmxpcGlkQmFycmllciArIDE4KTtcbiAgICAgIHRoaXMuYmlvbWVzW2JpZF0ucGggPSB0aGlzLmJpb21lc1tiaWRdLnBoICsgKDUuMCAtIHRoaXMuYmlvbWVzW2JpZF0ucGgpICogMC40NTtcbiAgICAgIHRoaXMucmVjb21wdXRlQmlvbWVTdGF0cyhiaWQpO1xuICAgIH1cblxuICAgIHRoaXMuaW50ZWdyaXR5ID0gTWF0aC5taW4oMTAwLCB0aGlzLmludGVncml0eSArIDE1KTtcbiAgICB0aGlzLmJpb0VuZXJneSArPSAyNTtcbiAgICB0aGlzLnN0YXJ0TmV4dFJvdW5kKCk7XG4gIH1cblxuICBwdWJsaWMgY29udGludWVFbmRsZXNzKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3ZpY3RvcnknKSByZXR1cm47XG4gICAgdGhpcy5lbmRsZXNzID0gdHJ1ZTtcbiAgICB0aGlzLnN0YXJ0TmV4dFJvdW5kKCk7XG4gIH1cblxuICBwcml2YXRlIHN0YXJ0TmV4dFJvdW5kKCk6IHZvaWQge1xuICAgIHRoaXMucm91bmQgKz0gMTtcbiAgICBjb25zdCBjZmcgPSBnZXRSb3VuZENvbmZpZyh0aGlzLnJvdW5kKTtcbiAgICB0aGlzLnJvdW5kRWxhcHNlZCA9IDA7XG4gICAgdGhpcy5yb3VuZER1cmF0aW9uID0gY2ZnLmR1cmF0aW9uO1xuICAgIHRoaXMud2VhdGhlclRyaWdnZXJlZC5jbGVhcigpO1xuICAgIHRoaXMuc2V0V2VhdGhlcignY2xlYXInLCAwKTtcbiAgICB0aGlzLnNwYXduVGltZXIgPSAxLjg7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICB0aGlzLmVtaXRTbmFwc2hvdCgpO1xuICB9XG5cbiAgLy8gRGV0ZXJtaW5pc3RpYyBzaW11bGF0aW9uIHN0ZXBwZXIgZm9yIHdpbmRvdy5nYW1lLnNpbShzZWNvbmRzKVxuICBwdWJsaWMgc2ltKHNlY29uZHM6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHN0ZXAgPSAxIC8gNjA7XG4gICAgbGV0IHJlbWFpbmluZyA9IE1hdGgubWF4KDAsIHNlY29uZHMpO1xuICAgIHdoaWxlIChyZW1haW5pbmcgPiAxZS02KSB7XG4gICAgICBjb25zdCBkdCA9IE1hdGgubWluKHN0ZXAsIHJlbWFpbmluZyk7XG4gICAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgICAgIHJlbWFpbmluZyAtPSBkdDtcbiAgICB9XG4gICAgdGhpcy5yZW5kZXJXb3JsZCgpO1xuICAgIHRoaXMuZW1pdFNuYXBzaG90KCk7XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKDAuMDUsIE1hdGgubWF4KDAsIGRlbHRhIC8gMTAwMCkpO1xuICAgIHRoaXMucG9sbEhhcmR3YXJlR2FtZXBhZCgpO1xuICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgIHRoaXMucmVuZGVyV29ybGQoKTtcblxuICAgIHRoaXMuc25hcHNob3RBY2N1bSArPSBkdDtcbiAgICBpZiAodGhpcy5zbmFwc2hvdEFjY3VtID49IDAuMSkge1xuICAgICAgdGhpcy5zbmFwc2hvdEFjY3VtID0gMDtcbiAgICAgIHRoaXMuZW1pdFNuYXBzaG90KCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBwb2xsSGFyZHdhcmVHYW1lcGFkKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMucGF1c2VkKSByZXR1cm47XG4gICAgY29uc3QgcGFkcyA9IG5hdmlnYXRvci5nZXRHYW1lcGFkcz8uKCk7XG4gICAgaWYgKCFwYWRzKSByZXR1cm47XG4gICAgY29uc3QgcGFkID0gQXJyYXkuZnJvbShwYWRzKS5maW5kKChwKSA9PiBwICYmIHAuY29ubmVjdGVkKTtcbiAgICBpZiAoIXBhZCkgcmV0dXJuO1xuXG4gICAgY29uc3QgYXggPSBwYWQuYXhlc1swXSA/PyAwO1xuICAgIGNvbnN0IGRMZWZ0ID0gcGFkLmJ1dHRvbnNbMTRdPy5wcmVzc2VkID8/IGZhbHNlO1xuICAgIGNvbnN0IGRSaWdodCA9IHBhZC5idXR0b25zWzE1XT8ucHJlc3NlZCA/PyBmYWxzZTtcbiAgICBjb25zdCBkaXIgPSBkTGVmdCB8fCBheCA8IC0wLjUgPyAtMSA6IGRSaWdodCB8fCBheCA+IDAuNSA/IDEgOiAwO1xuICAgIGlmIChkaXIgIT09IDAgJiYgdGhpcy5wcmV2UGFkQXhpcyA9PT0gMCkge1xuICAgICAgdGhpcy5jeWNsZUJpb21lKGRpcik7XG4gICAgfVxuICAgIHRoaXMucHJldlBhZEF4aXMgPSBkaXI7XG5cbiAgICBjb25zdCBwcmVzc2VkID0gW1xuICAgICAgcGFkLmJ1dHRvbnNbMF0/LnByZXNzZWQgPz8gZmFsc2UsIC8vIEEgLT4gc2VudGluZWxcbiAgICAgIHBhZC5idXR0b25zWzFdPy5wcmVzc2VkID8/IGZhbHNlLCAvLyBCIC0+IGxpcGlkXG4gICAgICBwYWQuYnV0dG9uc1syXT8ucHJlc3NlZCA/PyBmYWxzZSwgLy8gWCAtPiBwaFxuICAgICAgcGFkLmJ1dHRvbnNbM10/LnByZXNzZWQgPz8gZmFsc2UsIC8vIFkgLT4gc2hpZWxkXG4gICAgXTtcbiAgICBjb25zdCBhY3Rpb25zOiBBY3Rpb25JZFtdID0gWydzZW50aW5lbCcsICdsaXBpZCcsICdwaCcsICdzaGllbGQnXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDQ7IGkrKykge1xuICAgICAgaWYgKHByZXNzZWRbaV0gJiYgIXRoaXMucHJldlBhZEJ1dHRvbnNbaV0pIHtcbiAgICAgICAgdGhpcy5wZXJmb3JtQWN0aW9uKGFjdGlvbnNbaV0pO1xuICAgICAgfVxuICAgIH1cbiAgICB0aGlzLnByZXZQYWRCdXR0b25zID0gcHJlc3NlZDtcbiAgfVxuXG4gIHByaXZhdGUgc3RlcFNpbXVsYXRpb24oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMud29ybGRUaW1lICs9IGR0O1xuICAgIGlmICh0aGlzLmJnVGlsZSkge1xuICAgICAgdGhpcy5iZ1RpbGUudGlsZVBvc2l0aW9uWCArPSBkdCAqIDc7XG4gICAgfVxuXG4gICAgLy8gQWx3YXlzIGFuaW1hdGUgZmxvYXRlcnMgJiByaW5ncyBzbW9vdGhseVxuICAgIHRoaXMudXBkYXRlVmZ4KGR0KTtcblxuICAgIC8vIE9uIHRpdGxlIHNjcmVlbiwgZ2VudGx5IHBhdHJvbCBzZW50aW5lbHMgZm9yIGEgbGl2ZWx5IGJhY2tkcm9wXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICB0aGlzLnVwZGF0ZVNlbnRpbmVscyhkdCwgZmFsc2UpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMucGF1c2VkKSB7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgY29uc3QgckNmZyA9IGdldFJvdW5kQ29uZmlnKHRoaXMucm91bmQpO1xuICAgIHRoaXMucm91bmRFbGFwc2VkICs9IGR0O1xuICAgIHRoaXMuc2hpZWxkQ29vbGRvd24gPSBNYXRoLm1heCgwLCB0aGlzLnNoaWVsZENvb2xkb3duIC0gZHQpO1xuXG4gICAgLy8gV2VhdGhlciBzY2hlZHVsZVxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgckNmZy53ZWF0aGVyU2NoZWR1bGUubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IGV2ID0gckNmZy53ZWF0aGVyU2NoZWR1bGVbaV07XG4gICAgICBpZiAoIXRoaXMud2VhdGhlclRyaWdnZXJlZC5oYXMoaSkgJiYgdGhpcy5yb3VuZEVsYXBzZWQgPj0gZXYuYXQpIHtcbiAgICAgICAgdGhpcy53ZWF0aGVyVHJpZ2dlcmVkLmFkZChpKTtcbiAgICAgICAgdGhpcy5zZXRXZWF0aGVyKGV2LnR5cGUsIGV2LmR1cmF0aW9uKTtcbiAgICAgICAgZ2FtZUV2ZW50cy5lbWl0KCdzZng6cGxheScsICd3ZWF0aGVyJyk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKHRoaXMud2VhdGhlci50eXBlICE9PSAnY2xlYXInKSB7XG4gICAgICB0aGlzLndlYXRoZXIucmVtYWluaW5nIC09IGR0O1xuICAgICAgaWYgKHRoaXMud2VhdGhlci5yZW1haW5pbmcgPD0gMCkge1xuICAgICAgICB0aGlzLnNldFdlYXRoZXIoJ2NsZWFyJywgMCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIGJpb21lIGVjb2xvZ3kgJiBwYXNzaXZlIEJpby1FbmVyZ3kgaW5jb21lXG4gICAgbGV0IHRvdGFsSW5jb21lID0gMS42O1xuICAgIGxldCBpbnRlZ3JpdHlEcmFpbiA9IDA7XG4gICAgY29uc3QgbGlwaWRSZXNpc3QgPSAxIC0gTWF0aC5taW4oMC42LCB0aGlzLnVwZ3JhZGVzLmxpcGlkX2Zvcm11bGFzICogMC4yKTtcbiAgICBjb25zdCBwaFJlc2lzdCA9IDEgLSBNYXRoLm1pbigwLjUsIHRoaXMudXBncmFkZXMucGVwdGlkZV9zdXJnZSAqIDAuMTYpO1xuICAgIGNvbnN0IG51cnNlcnlNdWx0ID0gMSArIHRoaXMudXBncmFkZXMuZm9sbGljbGVfbnVyc2VyeSAqIDAuMjI7XG5cbiAgICBmb3IgKGNvbnN0IGlkIG9mIEJJT01FX09SREVSKSB7XG4gICAgICBjb25zdCBjZmcgPSBCSU9NRV9DT05GSUdTW2lkXTtcbiAgICAgIGNvbnN0IGIgPSB0aGlzLmJpb21lc1tpZF07XG5cbiAgICAgIGIuYnJlYWNoRmxhc2ggPSBNYXRoLm1heCgwLCBiLmJyZWFjaEZsYXNoIC0gZHQgKiAxLjYpO1xuICAgICAgaWYgKGIuZW56eW1lU2hpZWxkVGltZXIgPiAwKSB7XG4gICAgICAgIGIuZW56eW1lU2hpZWxkVGltZXIgPSBNYXRoLm1heCgwLCBiLmVuenltZVNoaWVsZFRpbWVyIC0gZHQpO1xuICAgICAgfVxuXG4gICAgICBjb25zdCBzaGllbGRlZCA9IGIuZW56eW1lU2hpZWxkVGltZXIgPiAwO1xuXG4gICAgICAvLyBTZWJ1bSBldmFwb3JhdGlvbiAmIExpcGlkIEJhcnJpZXIgd2VhclxuICAgICAgbGV0IHNlYnVtTG9zcyA9IGNmZy5zZWJ1bURlY2F5UmF0ZSAqIGxpcGlkUmVzaXN0O1xuICAgICAgbGV0IHBoRHJpZnQgPSBjZmcuYmFzZVBoRHJpZnQgKiBwaFJlc2lzdDtcbiAgICAgIGxldCBiYXJyaWVyTG9zcyA9IDAuOSAqIGxpcGlkUmVzaXN0O1xuXG4gICAgICBpZiAodGhpcy53ZWF0aGVyLnR5cGUgPT09ICd1dl9oZWF0Jykge1xuICAgICAgICBzZWJ1bUxvc3MgKz0gKHNoaWVsZGVkID8gMS4yIDogNS40KSAqIGNmZy51dk11bHRpcGxpZXIgKiBsaXBpZFJlc2lzdDtcbiAgICAgICAgaWYgKGIuc2VidW0gPCAzNSkgYi5mbG9yYSA9IE1hdGgubWF4KDAsIGIuZmxvcmEgLSAyLjYgKiBkdCk7XG4gICAgICB9IGVsc2UgaWYgKHRoaXMud2VhdGhlci50eXBlID09PSAnaHVtaWRpdHlfZG93bnBvdXInKSB7XG4gICAgICAgIHBoRHJpZnQgKz0gKHNoaWVsZGVkID8gMC4wNCA6IDAuMTQpICogY2ZnLmh1bWlkaXR5TXVsdGlwbGllciAqIHBoUmVzaXN0O1xuICAgICAgICBzZWJ1bUxvc3MgKj0gMC42O1xuICAgICAgfSBlbHNlIGlmICh0aGlzLndlYXRoZXIudHlwZSA9PT0gJ3dhc2hfdGlkZScpIHtcbiAgICAgICAgaWYgKCFzaGllbGRlZCkge1xuICAgICAgICAgIGNvbnN0IHdhc2hGYWN0b3IgPSBjZmcud2FzaE11bHRpcGxpZXIgKiBsaXBpZFJlc2lzdDtcbiAgICAgICAgICBpZiAoYi5saXBpZEJhcnJpZXIgPiA4KSB7XG4gICAgICAgICAgICBiYXJyaWVyTG9zcyArPSAxMS41ICogd2FzaEZhY3RvcjtcbiAgICAgICAgICAgIHNlYnVtTG9zcyArPSAzLjIgKiB3YXNoRmFjdG9yO1xuICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAvLyBVbnNoaWVsZGVkIGhhcnNoIHNjcnViYmluZyBzdHJpcHMgbGlwaWRzICYgaHVydHMgZmxvcmEhXG4gICAgICAgICAgICBzZWJ1bUxvc3MgKz0gNy41ICogd2FzaEZhY3RvcjtcbiAgICAgICAgICAgIGIuZmxvcmEgPSBNYXRoLm1heCgwLCBiLmZsb3JhIC0gNC4yICogZHQpO1xuICAgICAgICAgICAgcGhEcmlmdCArPSAwLjExICogd2FzaEZhY3RvcjtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgYi5zZWJ1bSA9IFBoYXNlci5NYXRoLkNsYW1wKGIuc2VidW0gLSBzZWJ1bUxvc3MgKiBkdCwgMCwgMTAwKTtcbiAgICAgIGIubGlwaWRCYXJyaWVyID0gUGhhc2VyLk1hdGguQ2xhbXAoYi5saXBpZEJhcnJpZXIgLSBiYXJyaWVyTG9zcyAqIGR0LCAwLCAxMDApO1xuICAgICAgYi5waCA9IFBoYXNlci5NYXRoLkNsYW1wKGIucGggKyBwaERyaWZ0ICogZHQsIDMuNiwgOC4wKTtcblxuICAgICAgLy8gRnJpZW5kbHkgc2VudGluZWxzIGdyb3cgZmxvcmEgdGVycml0b3J5IHdoZW4gaHlkcmF0ZWQgJiBwSC1oZWFsdGh5XG4gICAgICBjb25zdCBwaE9wdGltYWxpdHkgPSB0aGlzLmdldFBoU2NvcmUoYi5waCwgY2ZnLmlkZWFsUGhNaW4sIGNmZy5pZGVhbFBoTWF4KTtcbiAgICAgIGNvbnN0IHRhcmdldEZsb3JhID0gTWF0aC5taW4oMTAwLCBiLnNlbnRpbmVsQ291bnQgKiAxNyArIDEyKTtcbiAgICAgIGNvbnN0IGdyb3d0aFJhdGUgPVxuICAgICAgICAoYi5zZWJ1bSA+IDI1ID8gMi40IDogMC42KSAqICgwLjQgKyAwLjYgKiBwaE9wdGltYWxpdHkpICogKHNoaWVsZGVkID8gMS40IDogMS4wKTtcbiAgICAgIGlmIChiLmZsb3JhIDwgdGFyZ2V0RmxvcmEpIHtcbiAgICAgICAgYi5mbG9yYSA9IE1hdGgubWluKHRhcmdldEZsb3JhLCBiLmZsb3JhICsgZ3Jvd3RoUmF0ZSAqIGR0KTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGIuZmxvcmEgPSBNYXRoLm1heCgwLCBiLmZsb3JhIC0gMC44ICogZHQpO1xuICAgICAgfVxuXG4gICAgICAvLyBQYXNzaXZlIHBIIGdlbnRsZSBzZWxmLWFjaWRpZmljYXRpb24gZnJvbSBhYnVuZGFudCBoZWFsdGh5IFMuIGVwaWRlcm1pZGlzXG4gICAgICBpZiAoYi5zZW50aW5lbENvdW50ID49IDMgJiYgYi5waCA+IDUuMiAmJiB0aGlzLndlYXRoZXIudHlwZSAhPT0gJ2h1bWlkaXR5X2Rvd25wb3VyJykge1xuICAgICAgICBiLnBoID0gTWF0aC5tYXgoNS4wLCBiLnBoIC0gMC4wMjUgKiBkdCk7XG4gICAgICB9XG5cbiAgICAgIHRoaXMucmVjb21wdXRlQmlvbWVTdGF0cyhpZCk7XG5cbiAgICAgIC8vIEhlYWx0aHkgZmxvcmEgZ2VuZXJhdGVzIEJpby1FbmVyZ3lcbiAgICAgIHRvdGFsSW5jb21lICs9IChiLmZsb3JhIC8gMTAwKSAqIDEuOSAqIGNmZy5lbmVyZ3lNdWx0aXBsaWVyICogbnVyc2VyeU11bHQ7XG5cbiAgICAgIC8vIENyaXRpY2FsIGFjaWQgbWFudGxlIGNvbGxhcHNlIGRyYWlucyBvdmVyYWxsIEZvcnRyZXNzIEludGVncml0eVxuICAgICAgaWYgKGIuYWNpZE1hbnRsZSA8IDI1KSB7XG4gICAgICAgIGludGVncml0eURyYWluICs9ICgoMjUgLSBiLmFjaWRNYW50bGUpIC8gMjUpICogMi4yO1xuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMuYmlvSW5jb21lUGVyU2VjID0gdG90YWxJbmNvbWU7XG4gICAgdGhpcy5iaW9FbmVyZ3kgPSBNYXRoLm1pbigyNTAsIHRoaXMuYmlvRW5lcmd5ICsgdG90YWxJbmNvbWUgKiBkdCk7XG4gICAgdGhpcy5zY29yZSArPSBkdCAqICgyICsgKHRoaXMuZ2V0QXZnQWNpZE1hbnRsZSgpIC8gMTAwKSAqIDYpO1xuXG4gICAgaWYgKGludGVncml0eURyYWluID4gMCkge1xuICAgICAgdGhpcy5pbnRlZ3JpdHkgPSBNYXRoLm1heCgwLCB0aGlzLmludGVncml0eSAtIGludGVncml0eURyYWluICogZHQpO1xuICAgIH0gZWxzZSBpZiAodGhpcy5nZXRBdmdBY2lkTWFudGxlKCkgPiA3MCkge1xuICAgICAgdGhpcy5pbnRlZ3JpdHkgPSBNYXRoLm1pbigxMDAsIHRoaXMuaW50ZWdyaXR5ICsgMC4zNSAqIGR0KTtcbiAgICB9XG5cbiAgICAvLyBJbnZhZGVyIHNwYXduaW5nXG4gICAgdGhpcy5zcGF3blRpbWVyIC09IGR0O1xuICAgIGlmICh0aGlzLnNwYXduVGltZXIgPD0gMCAmJiB0aGlzLnJvdW5kRWxhcHNlZCA8IHRoaXMucm91bmREdXJhdGlvbiAtIDIuNSkge1xuICAgICAgdGhpcy5zcGF3bkludmFkZXIockNmZy5mdW5ndXNXZWlnaHQsIHJDZmcuaW52YWRlckhwU2NhbGUsIHJDZmcuaW52YWRlclNwZWVkU2NhbGUpO1xuICAgICAgY29uc3Qgd2VhdGhlclNwZWVkdXAgPSB0aGlzLndlYXRoZXIudHlwZSA9PT0gJ2h1bWlkaXR5X2Rvd25wb3VyJyA/IDAuODIgOiAxLjA7XG4gICAgICB0aGlzLnNwYXduVGltZXIgPSByQ2ZnLnNwYXduSW50ZXJ2YWwgKiB3ZWF0aGVyU3BlZWR1cCAqICgwLjg1ICsgTWF0aC5yYW5kb20oKSAqIDAuMyk7XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIFNlbnRpbmVscyAmIEludmFkZXJzXG4gICAgdGhpcy51cGRhdGVTZW50aW5lbHMoZHQsIHRydWUpO1xuICAgIHRoaXMudXBkYXRlSW52YWRlcnMoZHQpO1xuICAgIHRoaXMudXBkYXRlV2VhdGhlclBhcnRpY2xlcyhkdCk7XG5cbiAgICAvLyBDaGVjayBHYW1lIE92ZXJcbiAgICBpZiAodGhpcy5pbnRlZ3JpdHkgPD0gMCkge1xuICAgICAgdGhpcy5pbnRlZ3JpdHkgPSAwO1xuICAgICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgICAgZ2FtZUV2ZW50cy5lbWl0KCdzZng6cGxheScsICdicmVhY2gnKTtcbiAgICAgIHRoaXMuZW1pdFNuYXBzaG90KCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gQ2hlY2sgUm91bmQgQ29tcGxldGVcbiAgICBpZiAodGhpcy5yb3VuZEVsYXBzZWQgPj0gdGhpcy5yb3VuZER1cmF0aW9uICYmIHRoaXMuaW52YWRlcnMubGVuZ3RoID09PSAwKSB7XG4gICAgICB0aGlzLnNjb3JlICs9IDE1MCAqIHRoaXMucm91bmQ7XG4gICAgICBnYW1lRXZlbnRzLmVtaXQoJ3NmeDpwbGF5JywgJ3JvdW5kX3dpbicpO1xuXG4gICAgICBpZiAoIXRoaXMuZW5kbGVzcyAmJiB0aGlzLnJvdW5kID49IFJPVU5EUy5sZW5ndGgpIHtcbiAgICAgICAgdGhpcy5zY3JlZW4gPSAndmljdG9yeSc7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnNjcmVlbiA9ICd1cGdyYWRlJztcbiAgICAgICAgdGhpcy51cGdyYWRlQ2hvaWNlcyA9IHRoaXMucGlja1VwZ3JhZGVDaG9pY2VzKCk7XG4gICAgICB9XG4gICAgICB0aGlzLmVtaXRTbmFwc2hvdCgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcGlja1VwZ3JhZGVDaG9pY2VzKCk6IFVwZ3JhZGVJZFtdIHtcbiAgICBjb25zdCBwcmlvcml0eTogVXBncmFkZUlkW10gPSBbXG4gICAgICAnbGlwaWRfZm9ybXVsYXMnLFxuICAgICAgJ3NlbnRpbmVsX2ZsYWdlbGxhJyxcbiAgICAgICdlbnp5bWVfc2hpZWxkcycsXG4gICAgICAncGVwdGlkZV9zdXJnZScsXG4gICAgICAnZm9sbGljbGVfbnVyc2VyeScsXG4gICAgXTtcbiAgICBjb25zdCBhdmFpbGFibGUgPSBwcmlvcml0eS5maWx0ZXIoKGlkKSA9PiB0aGlzLnVwZ3JhZGVzW2lkXSA8IFVQR1JBREVTW2lkXS5tYXhMZXZlbCk7XG4gICAgaWYgKGF2YWlsYWJsZS5sZW5ndGggPD0gMykge1xuICAgICAgcmV0dXJuIGF2YWlsYWJsZS5sZW5ndGggPiAwID8gYXZhaWxhYmxlIDogWydsaXBpZF9mb3JtdWxhcycsICdzZW50aW5lbF9mbGFnZWxsYScsICdlbnp5bWVfc2hpZWxkcyddO1xuICAgIH1cbiAgICAvLyBBbHdheXMgaW5jbHVkZSB0aGUgY29yZSAzIGluIHJvdW5kIDEsIHRoZW4gbWl4IGluIHNwZWNpYWxpemVkIHVwZ3JhZGVzXG4gICAgaWYgKHRoaXMucm91bmQgPT09IDEpIHtcbiAgICAgIHJldHVybiBbJ2xpcGlkX2Zvcm11bGFzJywgJ3NlbnRpbmVsX2ZsYWdlbGxhJywgJ2VuenltZV9zaGllbGRzJ107XG4gICAgfVxuICAgIGNvbnN0IHNodWZmbGVkID0gWy4uLmF2YWlsYWJsZV0uc29ydCgoKSA9PiBNYXRoLnJhbmRvbSgpIC0gMC41KTtcbiAgICByZXR1cm4gc2h1ZmZsZWQuc2xpY2UoMCwgMyk7XG4gIH1cblxuICBwcml2YXRlIHNldFdlYXRoZXIodHlwZTogV2VhdGhlclR5cGUsIGR1cmF0aW9uOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBtZXRhID0gV0VBVEhFUl9NRVRBW3R5cGVdO1xuICAgIHRoaXMud2VhdGhlciA9IHtcbiAgICAgIHR5cGUsXG4gICAgICBsYWJlbDogbWV0YS5sYWJlbCxcbiAgICAgIGhpbnQ6IG1ldGEuaGludCxcbiAgICAgIHJlbWFpbmluZzogZHVyYXRpb24sXG4gICAgICBkdXJhdGlvbixcbiAgICB9O1xuICAgIGdhbWVFdmVudHMuZW1pdCgnd2VhdGhlcjpjaGFuZ2VkJywgdHlwZSk7XG4gIH1cblxuICBwcml2YXRlIGdldFBoU2NvcmUocGg6IG51bWJlciwgbWluSWRlYWw6IG51bWJlciwgbWF4SWRlYWw6IG51bWJlcik6IG51bWJlciB7XG4gICAgaWYgKHBoID49IG1pbklkZWFsICYmIHBoIDw9IG1heElkZWFsKSByZXR1cm4gMTtcbiAgICBjb25zdCBkaXN0ID0gcGggPCBtaW5JZGVhbCA/IG1pbklkZWFsIC0gcGggOiBwaCAtIG1heElkZWFsO1xuICAgIHJldHVybiBQaGFzZXIuTWF0aC5DbGFtcCgxIC0gZGlzdCAvIDIuMiwgMCwgMSk7XG4gIH1cblxuICBwcml2YXRlIHJlY29tcHV0ZUJpb21lU3RhdHMoaWQ6IEJpb21lSWQpOiB2b2lkIHtcbiAgICBjb25zdCBjZmcgPSBCSU9NRV9DT05GSUdTW2lkXTtcbiAgICBjb25zdCBiID0gdGhpcy5iaW9tZXNbaWRdO1xuICAgIGIuc2VudGluZWxDb3VudCA9IHRoaXMuc2VudGluZWxzLmZpbHRlcigocykgPT4gcy5iaW9tZSA9PT0gaWQpLmxlbmd0aDtcbiAgICBiLmludmFkZXJDb3VudCA9IHRoaXMuaW52YWRlcnMuZmlsdGVyKChpbnYpID0+IGludi5iaW9tZSA9PT0gaWQpLmxlbmd0aDtcbiAgICBiLnVuZGVyQXR0YWNrID0gYi5pbnZhZGVyQ291bnQgPiAwO1xuXG4gICAgY29uc3QgcGhTY29yZSA9IHRoaXMuZ2V0UGhTY29yZShiLnBoLCBjZmcuaWRlYWxQaE1pbiwgY2ZnLmlkZWFsUGhNYXgpICogMTAwO1xuICAgIGNvbnN0IHNoaWVsZEJvbnVzID0gYi5lbnp5bWVTaGllbGRUaW1lciA+IDAgPyAxOCA6IDA7XG4gICAgY29uc3QgcmF3ID1cbiAgICAgIHBoU2NvcmUgKiAwLjMyICsgYi5zZWJ1bSAqIDAuMjQgKyBiLmZsb3JhICogMC4yOCArIGIubGlwaWRCYXJyaWVyICogMC4xNiArIHNoaWVsZEJvbnVzO1xuICAgIGIuYWNpZE1hbnRsZSA9IFBoYXNlci5NYXRoLkNsYW1wKHJhdywgMCwgMTAwKTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25TZW50aW5lbChiaW9tZTogQmlvbWVJZCwgdTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3Qgc3ByaXRlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ3NlbnRpbmVsX3N0YXBoJykuc2V0RGVwdGgoMTYpO1xuICAgIGNvbnN0IGF1cmEgPSB0aGlzLmFkZFxuICAgICAgLmNpcmNsZSgwLCAwLCAyMiwgMHhmNmM0NTMsIDAuMTQpXG4gICAgICAuc2V0U3Ryb2tlU3R5bGUoMS41LCAweGZmZTQ5ZSwgMC40NSlcbiAgICAgIC5zZXREZXB0aCgxNSk7XG5cbiAgICB0aGlzLnNlbnRpbmVscy5wdXNoKHtcbiAgICAgIGlkOiB0aGlzLm5leHRFbnRpdHlJZCsrLFxuICAgICAgYmlvbWUsXG4gICAgICB1OiBQaGFzZXIuTWF0aC5DbGFtcCh1LCAwLjEsIDAuOSksXG4gICAgICB2dTogMCxcbiAgICAgIGRpcjogTWF0aC5yYW5kb20oKSA8IDAuNSA/IC0xIDogMSxcbiAgICAgIGtub2NrYmFja1k6IDAsXG4gICAgICB2eTogMCxcbiAgICAgIHN0dW5UaW1lcjogMCxcbiAgICAgIGJvYlBoYXNlOiBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDIsXG4gICAgICBhdHRhY2tDb29sZG93bjogMCxcbiAgICAgIHNwcml0ZSxcbiAgICAgIGF1cmEsXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHNwYXduSW52YWRlcihmdW5ndXNXZWlnaHQ6IG51bWJlciwgaHBTY2FsZTogbnVtYmVyLCBzcGVlZFNjYWxlOiBudW1iZXIpOiB2b2lkIHtcbiAgICAvLyBPcHBvcnR1bmlzdGljIHRhcmdldGluZzogcHJlZmVyIGJpb21lcyB3aXRoIHdlYWtlciBhY2lkIG1hbnRsZSBvciBhbGthbGluZSBwSFxuICAgIGNvbnN0IHdlaWdodHMgPSBCSU9NRV9PUkRFUi5tYXAoKGlkKSA9PiB7XG4gICAgICBjb25zdCBiID0gdGhpcy5iaW9tZXNbaWRdO1xuICAgICAgY29uc3Qgd2Vha25lc3MgPSAxLjIgKyAoMTAwIC0gYi5hY2lkTWFudGxlKSAvIDU1ICsgKGIucGggPiA1LjcgPyAwLjggOiAwKTtcbiAgICAgIHJldHVybiB3ZWFrbmVzcztcbiAgICB9KTtcbiAgICBjb25zdCBzdW0gPSB3ZWlnaHRzLnJlZHVjZSgoYSwgYikgPT4gYSArIGIsIDApO1xuICAgIGxldCByID0gTWF0aC5yYW5kb20oKSAqIHN1bTtcbiAgICBsZXQgYmlvbWU6IEJpb21lSWQgPSAnZm9yZWFybSc7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBCSU9NRV9PUkRFUi5sZW5ndGg7IGkrKykge1xuICAgICAgciAtPSB3ZWlnaHRzW2ldO1xuICAgICAgaWYgKHIgPD0gMCkge1xuICAgICAgICBiaW9tZSA9IEJJT01FX09SREVSW2ldO1xuICAgICAgICBicmVhaztcbiAgICAgIH1cbiAgICB9XG5cbiAgICBjb25zdCBiID0gdGhpcy5iaW9tZXNbYmlvbWVdO1xuICAgIGNvbnN0IGV4dHJhRnVuZ3VzID0gdGhpcy53ZWF0aGVyLnR5cGUgPT09ICdodW1pZGl0eV9kb3ducG91cicgfHwgYi5waCA+IDUuOCA/IDAuMiA6IDA7XG4gICAgY29uc3Qga2luZDogSW52YWRlcktpbmQgPSBNYXRoLnJhbmRvbSgpIDwgZnVuZ3VzV2VpZ2h0ICsgZXh0cmFGdW5ndXMgPyAnZnVuZ3VzJyA6ICdiYWN0ZXJpYSc7XG4gICAgY29uc3QgdGV4S2V5ID0ga2luZCA9PT0gJ2Z1bmd1cycgPyAnaW52YWRlcl9mdW5ndXMnIDogJ2ludmFkZXJfYmFjdGVyaWEnO1xuICAgIGNvbnN0IG1heEhwID0gKGtpbmQgPT09ICdmdW5ndXMnID8gNDIgOiAzNCkgKiBocFNjYWxlO1xuICAgIGNvbnN0IHNwZWVkID0gKGtpbmQgPT09ICdmdW5ndXMnID8gMC4wOTUgOiAwLjEyNSkgKiBzcGVlZFNjYWxlO1xuXG4gICAgY29uc3Qgc3ByaXRlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgdGV4S2V5KS5zZXREZXB0aCgxOCk7XG4gICAgY29uc3QgaHBCYXJCZyA9IHRoaXMuYWRkLnJlY3RhbmdsZSgwLCAwLCAzNiwgNSwgMHgyYTBmMTQsIDAuODUpLnNldERlcHRoKDIwKTtcbiAgICBjb25zdCBocEJhckZpbGwgPSB0aGlzLmFkZFxuICAgICAgLnJlY3RhbmdsZSgwLCAwLCAzNCwgMywga2luZCA9PT0gJ2Z1bmd1cycgPyAweGQ5NGM4YSA6IDB4ZjA1YTY1LCAxKVxuICAgICAgLnNldE9yaWdpbigwLCAwLjUpXG4gICAgICAuc2V0RGVwdGgoMjEpO1xuXG4gICAgdGhpcy5pbnZhZGVycy5wdXNoKHtcbiAgICAgIGlkOiB0aGlzLm5leHRFbnRpdHlJZCsrLFxuICAgICAga2luZCxcbiAgICAgIGJpb21lLFxuICAgICAgdTogMC4xNiArIE1hdGgucmFuZG9tKCkgKiAwLjY4LFxuICAgICAgYWx0aXR1ZGU6IDEuMCxcbiAgICAgIHNwZWVkLFxuICAgICAgd29iYmxlUGhhc2U6IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMixcbiAgICAgIGhwOiBtYXhIcCxcbiAgICAgIG1heEhwLFxuICAgICAgaGl0Rmxhc2g6IDAsXG4gICAgICBzcHJpdGUsXG4gICAgICBocEJhckJnLFxuICAgICAgaHBCYXJGaWxsLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVTZW50aW5lbHMoZHQ6IG51bWJlciwgY2FuRmlnaHQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCBmbGFnZWxsYU11bHQgPSAxICsgdGhpcy51cGdyYWRlcy5zZW50aW5lbF9mbGFnZWxsYSAqIDAuMztcbiAgICBjb25zdCBiYXNlU3BlZWQgPSAwLjIyICogZmxhZ2VsbGFNdWx0O1xuXG4gICAgZm9yIChjb25zdCBzIG9mIHRoaXMuc2VudGluZWxzKSB7XG4gICAgICBzLmJvYlBoYXNlICs9IGR0ICogKDMuMiAqIGZsYWdlbGxhTXVsdCk7XG4gICAgICBzLmF0dGFja0Nvb2xkb3duID0gTWF0aC5tYXgoMCwgcy5hdHRhY2tDb29sZG93biAtIGR0KTtcblxuICAgICAgLy8gUGh5c2ljcyByZWNvdmVyeSBmcm9tIGJyZWFjaCBrbm9ja2JhY2tcbiAgICAgIGlmIChzLnN0dW5UaW1lciA+IDApIHtcbiAgICAgICAgcy5zdHVuVGltZXIgPSBNYXRoLm1heCgwLCBzLnN0dW5UaW1lciAtIGR0KTtcbiAgICAgIH1cbiAgICAgIGlmIChNYXRoLmFicyhzLnZ1KSA+IDAuMDAxKSB7XG4gICAgICAgIHMudSArPSBzLnZ1ICogZHQ7XG4gICAgICAgIHMudnUgKj0gTWF0aC5wb3coMC4wNiwgZHQpO1xuICAgICAgfVxuICAgICAgaWYgKHMua25vY2tiYWNrWSA8IDAgfHwgcy52eSAhPT0gMCkge1xuICAgICAgICBzLnZ5ICs9IDQyMCAqIGR0O1xuICAgICAgICBzLmtub2NrYmFja1kgKz0gcy52eSAqIGR0O1xuICAgICAgICBpZiAocy5rbm9ja2JhY2tZID49IDApIHtcbiAgICAgICAgICBzLmtub2NrYmFja1kgPSAwO1xuICAgICAgICAgIHMudnkgPSAwO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIGlmIChzLnN0dW5UaW1lciA8PSAwKSB7XG4gICAgICAgIC8vIEludGVyY2VwdCBsb3dlc3QgaW52YWRlciBpbiBzYW1lIGJpb21lIGlmIGZpZ2h0aW5nXG4gICAgICAgIGxldCB0YXJnZXRJbnY6IEludmFkZXJFbnRpdHkgfCBudWxsID0gbnVsbDtcbiAgICAgICAgaWYgKGNhbkZpZ2h0KSB7XG4gICAgICAgICAgZm9yIChjb25zdCBpbnYgb2YgdGhpcy5pbnZhZGVycykge1xuICAgICAgICAgICAgaWYgKGludi5iaW9tZSA9PT0gcy5iaW9tZSAmJiBpbnYuYWx0aXR1ZGUgPCAwLjYyKSB7XG4gICAgICAgICAgICAgIGlmICghdGFyZ2V0SW52IHx8IGludi5hbHRpdHVkZSA8IHRhcmdldEludi5hbHRpdHVkZSkge1xuICAgICAgICAgICAgICAgIHRhcmdldEludiA9IGludjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIGlmICh0YXJnZXRJbnYpIHtcbiAgICAgICAgICBjb25zdCBkaWZmID0gdGFyZ2V0SW52LnUgLSBzLnU7XG4gICAgICAgICAgaWYgKE1hdGguYWJzKGRpZmYpID4gMC4wMykge1xuICAgICAgICAgICAgcy5kaXIgPSBNYXRoLnNpZ24oZGlmZik7XG4gICAgICAgICAgICBzLnUgKz0gcy5kaXIgKiBiYXNlU3BlZWQgKiAxLjI1ICogZHQ7XG4gICAgICAgICAgfVxuICAgICAgICAgIC8vIENyb3dkLW91dCBhdHRhY2sgd2hlbiBjbG9zZSB0byBpbnZhZGVyXG4gICAgICAgICAgaWYgKE1hdGguYWJzKGRpZmYpIDwgMC4xNiAmJiB0YXJnZXRJbnYuYWx0aXR1ZGUgPCAwLjM2ICYmIHMuYXR0YWNrQ29vbGRvd24gPD0gMCkge1xuICAgICAgICAgICAgY29uc3QgYiA9IHRoaXMuYmlvbWVzW3MuYmlvbWVdO1xuICAgICAgICAgICAgY29uc3QgbWFudGxlQm9vc3QgPSAwLjcgKyAoYi5hY2lkTWFudGxlIC8gMTAwKSAqIDAuNjU7XG4gICAgICAgICAgICBjb25zdCBkbWcgPSAxMS41ICogZmxhZ2VsbGFNdWx0ICogbWFudGxlQm9vc3Q7XG4gICAgICAgICAgICB0YXJnZXRJbnYuaHAgLT0gZG1nO1xuICAgICAgICAgICAgdGFyZ2V0SW52LmhpdEZsYXNoID0gMC4xODtcbiAgICAgICAgICAgIHMuYXR0YWNrQ29vbGRvd24gPSAwLjU1O1xuICAgICAgICAgICAgY29uc3QgcCA9IHRoaXMuZ2V0QmlvbWVQb2ludChzLmJpb21lLCBzLnUpO1xuICAgICAgICAgICAgdGhpcy5zcGF3blJpbmcocC54LCBwLnkgLSAyNCwgMHhmZmU0OWUsIDMyLCAwLjI1KTtcbiAgICAgICAgICB9XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgLy8gR2VudGxlIHBhdHJvbFxuICAgICAgICAgIHMudSArPSBzLmRpciAqIGJhc2VTcGVlZCAqIDAuNjUgKiBkdDtcbiAgICAgICAgICBpZiAocy51IDw9IDAuMSkge1xuICAgICAgICAgICAgcy51ID0gMC4xO1xuICAgICAgICAgICAgcy5kaXIgPSAxO1xuICAgICAgICAgIH0gZWxzZSBpZiAocy51ID49IDAuOSkge1xuICAgICAgICAgICAgcy51ID0gMC45O1xuICAgICAgICAgICAgcy5kaXIgPSAtMTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgcy51ID0gUGhhc2VyLk1hdGguQ2xhbXAocy51LCAwLjA4LCAwLjkyKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUludmFkZXJzKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBhbGl2ZTogSW52YWRlckVudGl0eVtdID0gW107XG5cbiAgICBmb3IgKGNvbnN0IGludiBvZiB0aGlzLmludmFkZXJzKSB7XG4gICAgICBpbnYud29iYmxlUGhhc2UgKz0gZHQgKiA0LjI7XG4gICAgICBpbnYuaGl0Rmxhc2ggPSBNYXRoLm1heCgwLCBpbnYuaGl0Rmxhc2ggLSBkdCk7XG5cbiAgICAgIGNvbnN0IGJpb21lID0gdGhpcy5iaW9tZXNbaW52LmJpb21lXTtcblxuICAgICAgLy8gRW56eW1lIFNoaWVsZCBhY3RpdmVseSByZXBlbHMgJiB6YXBzIGludmFkZXJzIVxuICAgICAgaWYgKGJpb21lLmVuenltZVNoaWVsZFRpbWVyID4gMCAmJiBpbnYuYWx0aXR1ZGUgPCAwLjQ1KSB7XG4gICAgICAgIGNvbnN0IHphcERwcyA9IDI2ICsgdGhpcy51cGdyYWRlcy5lbnp5bWVfc2hpZWxkcyAqIDE0O1xuICAgICAgICBpbnYuaHAgLT0gemFwRHBzICogZHQ7XG4gICAgICAgIGludi5oaXRGbGFzaCA9IDAuMTU7XG4gICAgICAgIGludi5hbHRpdHVkZSArPSAwLjA2ICogZHQ7IC8vIFB1c2ggYmFjayBnZW50bHlcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIC8vIEFjaWQgTWFudGxlIHNsb3dzIGRlc2NlbnQgc2xpZ2h0bHkgd2hlbiBoZWFsdGh5XG4gICAgICAgIGNvbnN0IHNsb3dGYWN0b3IgPSAxIC0gKGJpb21lLmFjaWRNYW50bGUgLyAxMDApICogMC4yODtcbiAgICAgICAgaW52LmFsdGl0dWRlIC09IGludi5zcGVlZCAqIHNsb3dGYWN0b3IgKiBkdDtcbiAgICAgIH1cblxuICAgICAgaWYgKGludi5ocCA8PSAwKSB7XG4gICAgICAgIC8vIEludmFkZXIgY3Jvd2RlZCBvdXQgLyBkZWZlYXRlZCFcbiAgICAgICAgY29uc3QgcCA9IHRoaXMuZ2V0SW52YWRlcldvcmxkUG9zKGludik7XG4gICAgICAgIHRoaXMuaW52YWRlcnNSZXBlbGxlZCArPSAxO1xuICAgICAgICB0aGlzLnNjb3JlICs9IDM1O1xuICAgICAgICB0aGlzLmJpb0VuZXJneSA9IE1hdGgubWluKDI1MCwgdGhpcy5iaW9FbmVyZ3kgKyA4KTtcbiAgICAgICAgdGhpcy5zcGF3bkZsb2F0aW5nVGV4dChwLngsIHAueSAtIDEyLCAnKzggQmlvJywgJyNmNmM0NTMnKTtcbiAgICAgICAgdGhpcy5zcGF3blJpbmcocC54LCBwLnksIDB4ZjZjNDUzLCAzOCwgMC4zMik7XG4gICAgICAgIGdhbWVFdmVudHMuZW1pdCgnc2Z4OnBsYXknLCAnZGVmZWF0Jyk7XG4gICAgICAgIGludi5zcHJpdGUuZGVzdHJveSgpO1xuICAgICAgICBpbnYuaHBCYXJCZy5kZXN0cm95KCk7XG4gICAgICAgIGludi5ocEJhckZpbGwuZGVzdHJveSgpO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cblxuICAgICAgaWYgKGludi5hbHRpdHVkZSA8PSAwKSB7XG4gICAgICAgIC8vIEJSRUFDSCFcbiAgICAgICAgdGhpcy50cmlnZ2VyQnJlYWNoKGludik7XG4gICAgICAgIGludi5zcHJpdGUuZGVzdHJveSgpO1xuICAgICAgICBpbnYuaHBCYXJCZy5kZXN0cm95KCk7XG4gICAgICAgIGludi5ocEJhckZpbGwuZGVzdHJveSgpO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cblxuICAgICAgYWxpdmUucHVzaChpbnYpO1xuICAgIH1cblxuICAgIHRoaXMuaW52YWRlcnMgPSBhbGl2ZTtcbiAgfVxuXG4gIHByaXZhdGUgdHJpZ2dlckJyZWFjaChpbnY6IEludmFkZXJFbnRpdHkpOiB2b2lkIHtcbiAgICBjb25zdCBiaW9tZSA9IHRoaXMuYmlvbWVzW2ludi5iaW9tZV07XG4gICAgY29uc3QgY2ZnID0gQklPTUVfQ09ORklHU1tpbnYuYmlvbWVdO1xuICAgIGNvbnN0IGltcGFjdCA9IHRoaXMuZ2V0QmlvbWVQb2ludChpbnYuYmlvbWUsIGludi51KTtcblxuICAgIC8vIElmIEVuenltZSBTaGllbGQgaXMgYWN0aXZlLCBkZWZsZWN0IGNsZWFubHkhXG4gICAgaWYgKGJpb21lLmVuenltZVNoaWVsZFRpbWVyID4gMCkge1xuICAgICAgdGhpcy5zcGF3bkZsb2F0aW5nVGV4dChpbXBhY3QueCwgaW1wYWN0LnkgLSAzNCwgJ1NoaWVsZCBCbG9ja2VkIScsICcjNThjOWI5Jyk7XG4gICAgICB0aGlzLnNwYXduUmluZyhpbXBhY3QueCwgaW1wYWN0LnkgLSAxNiwgMHg1OGM5YjksIDY4LCAwLjQyKTtcbiAgICAgIGdhbWVFdmVudHMuZW1pdCgnc2Z4OnBsYXknLCAnc2hpZWxkJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdGhpcy5icmVhY2hlc1N1ZmZlcmVkICs9IDE7XG4gICAgYmlvbWUuYnJlYWNoRmxhc2ggPSAxLjA7XG5cbiAgICAvLyBLbm9jayBiYWNrIG5lYXJieSBmcmllbmRseSBTLiBlcGlkZXJtaWRpcyBzZW50aW5lbHMhXG4gICAgY29uc3Qga2JSZXNpc3QgPSBNYXRoLm1heCgwLjI4LCAxIC0gdGhpcy51cGdyYWRlcy5zZW50aW5lbF9mbGFnZWxsYSAqIDAuMjQpO1xuICAgIGZvciAoY29uc3QgcyBvZiB0aGlzLnNlbnRpbmVscykge1xuICAgICAgaWYgKHMuYmlvbWUgPT09IGludi5iaW9tZSkge1xuICAgICAgICBjb25zdCBkaXN0ID0gcy51IC0gaW52LnU7XG4gICAgICAgIGlmIChNYXRoLmFicyhkaXN0KSA8IDAuNDIpIHtcbiAgICAgICAgICBjb25zdCBwdXNoRGlyID0gZGlzdCA9PT0gMCA/IChNYXRoLnJhbmRvbSgpIDwgMC41ID8gLTEgOiAxKSA6IE1hdGguc2lnbihkaXN0KTtcbiAgICAgICAgICBzLnZ1ICs9IHB1c2hEaXIgKiAxLjE1ICoga2JSZXNpc3Q7XG4gICAgICAgICAgcy52eSA9IC0xNjUgKiBrYlJlc2lzdDtcbiAgICAgICAgICBzLmtub2NrYmFja1kgPSAtNDtcbiAgICAgICAgICBzLnN0dW5UaW1lciA9IDEuMTUgKiBrYlJlc2lzdDtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFRlcnJpdG9yeSBleHBvc2VkICYgbG9jYWwgQWNpZCBNYW50bGUgcGx1bW1ldHMgYWNyb3NzIHRoZSBhZmZlY3RlZCBiaW9tZVxuICAgIGNvbnN0IGFybW9yTWl0aWdhdGlvbiA9IDEgLyBjZmcuYXJtb3JGYWN0b3I7XG4gICAgY29uc3QgYmFycmllckFic29yYiA9IGJpb21lLmxpcGlkQmFycmllciA+IDE1ID8gMC42NSA6IDEuMDtcbiAgICBiaW9tZS5saXBpZEJhcnJpZXIgPSBNYXRoLm1heCgwLCBiaW9tZS5saXBpZEJhcnJpZXIgLSAyNCAqIGFybW9yTWl0aWdhdGlvbik7XG4gICAgYmlvbWUuZmxvcmEgPSBNYXRoLm1heCgwLCBiaW9tZS5mbG9yYSAtIDE4ICogYmFycmllckFic29yYiAqIGFybW9yTWl0aWdhdGlvbik7XG4gICAgYmlvbWUuc2VidW0gPSBNYXRoLm1heCgwLCBiaW9tZS5zZWJ1bSAtIDEyICogYmFycmllckFic29yYik7XG4gICAgYmlvbWUucGggPSBQaGFzZXIuTWF0aC5DbGFtcChiaW9tZS5waCArIChpbnYua2luZCA9PT0gJ2Z1bmd1cycgPyAwLjQ1IDogMC4yOCksIDMuNiwgOC4wKTtcbiAgICB0aGlzLnJlY29tcHV0ZUJpb21lU3RhdHMoaW52LmJpb21lKTtcblxuICAgIC8vIEZvcnRyZXNzIGludGVncml0eSBkYW1hZ2VcbiAgICBjb25zdCBpbnRlZ3JpdHlMb3NzID0gKGludi5raW5kID09PSAnYmFjdGVyaWEnID8gMTEgOiA5KSAqIGJhcnJpZXJBYnNvcmIgKiBhcm1vck1pdGlnYXRpb247XG4gICAgdGhpcy5pbnRlZ3JpdHkgPSBNYXRoLm1heCgwLCB0aGlzLmludGVncml0eSAtIGludGVncml0eUxvc3MpO1xuXG4gICAgdGhpcy5zcGF3bkZsb2F0aW5nVGV4dChpbXBhY3QueCwgaW1wYWN0LnkgLSA0NCwgJ0JSRUFDSCEgLU1hbnRsZScsICcjZmY2Yjc4Jyk7XG4gICAgdGhpcy5zcGF3blJpbmcoaW1wYWN0LngsIGltcGFjdC55IC0gOCwgMHhlMDRiNWEsIDk2LCAwLjU1KTtcbiAgICB0aGlzLmNhbWVyYXMubWFpbi5zaGFrZSgxODAsIDAuMDA1KTtcbiAgICBnYW1lRXZlbnRzLmVtaXQoJ3NmeDpwbGF5JywgJ2JyZWFjaCcpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVXZWF0aGVyUGFydGljbGVzKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy53ZWF0aGVyUGFydGljbGVzKSB7XG4gICAgICBpZiAodGhpcy53ZWF0aGVyLnR5cGUgPT09ICdodW1pZGl0eV9kb3ducG91cicpIHtcbiAgICAgICAgcC54ICs9IHAudnggKiBkdCAqIDIuMjtcbiAgICAgICAgcC55ICs9IHAudnkgKiBkdCAqIDIuMjtcbiAgICAgIH0gZWxzZSBpZiAodGhpcy53ZWF0aGVyLnR5cGUgPT09ICd1dl9oZWF0Jykge1xuICAgICAgICBwLnkgLT0gMjggKiBkdDtcbiAgICAgICAgcC54ICs9IE1hdGguc2luKHRoaXMud29ybGRUaW1lICogMiArIHAueSAqIDAuMDIpICogMTQgKiBkdDtcbiAgICAgIH0gZWxzZSBpZiAodGhpcy53ZWF0aGVyLnR5cGUgPT09ICd3YXNoX3RpZGUnKSB7XG4gICAgICAgIHAueCArPSAxODAgKiBkdDtcbiAgICAgICAgcC55ICs9IE1hdGguc2luKHRoaXMud29ybGRUaW1lICogNCArIHAueCAqIDAuMDMpICogMTggKiBkdDtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHAueCArPSAxMiAqIGR0O1xuICAgICAgICBwLnkgLT0gOCAqIGR0O1xuICAgICAgfVxuXG4gICAgICBpZiAocC55ID4gdGhpcy52aWV3SCArIDEwKSBwLnkgPSAtMTA7XG4gICAgICBpZiAocC55IDwgLTEwKSBwLnkgPSB0aGlzLnZpZXdIICsgMTA7XG4gICAgICBpZiAocC54ID4gdGhpcy52aWV3VyArIDEwKSBwLnggPSAtMTA7XG4gICAgICBpZiAocC54IDwgLTEwKSBwLnggPSB0aGlzLnZpZXdXICsgMTA7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVWZngoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGtlZXBGbG9hdGVyczogRmxvYXRpbmdUZXh0SXRlbVtdID0gW107XG4gICAgZm9yIChjb25zdCBmIG9mIHRoaXMuZmxvYXRlcnMpIHtcbiAgICAgIGYubGlmZSArPSBkdDtcbiAgICAgIGYudGV4dC55ICs9IGYudnkgKiBkdDtcbiAgICAgIGYudGV4dC5zZXRBbHBoYShNYXRoLm1heCgwLCAxIC0gZi5saWZlIC8gZi5tYXhMaWZlKSk7XG4gICAgICBpZiAoZi5saWZlID49IGYubWF4TGlmZSkge1xuICAgICAgICBmLnRleHQuZGVzdHJveSgpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAga2VlcEZsb2F0ZXJzLnB1c2goZik7XG4gICAgICB9XG4gICAgfVxuICAgIHRoaXMuZmxvYXRlcnMgPSBrZWVwRmxvYXRlcnM7XG5cbiAgICBjb25zdCBrZWVwUmluZ3M6IFJpbmdWZnhbXSA9IFtdO1xuICAgIGZvciAoY29uc3QgciBvZiB0aGlzLnJpbmdzKSB7XG4gICAgICByLmxpZmUgKz0gZHQ7XG4gICAgICBjb25zdCB0ID0gTWF0aC5taW4oMSwgci5saWZlIC8gci5tYXhMaWZlKTtcbiAgICAgIHIucmluZy5zZXRSYWRpdXMoMTAgKyB0ICogci5tYXhSYWRpdXMpO1xuICAgICAgci5yaW5nLnNldEFscGhhKCgxIC0gdCkgKiAwLjg1KTtcbiAgICAgIGlmIChyLmxpZmUgPj0gci5tYXhMaWZlKSB7XG4gICAgICAgIHIucmluZy5kZXN0cm95KCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBrZWVwUmluZ3MucHVzaChyKTtcbiAgICAgIH1cbiAgICB9XG4gICAgdGhpcy5yaW5ncyA9IGtlZXBSaW5ncztcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25GbG9hdGluZ1RleHQoeDogbnVtYmVyLCB5OiBudW1iZXIsIGxhYmVsOiBzdHJpbmcsIGNvbG9yOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBjb25zdCB0ZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KHgsIHksIGxhYmVsLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdcIkxpbGl0YSBPbmVcIiwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMThweCcsXG4gICAgICAgIGNvbG9yLFxuICAgICAgICBzdHJva2U6ICcjMmIxMjA3JyxcbiAgICAgICAgc3Ryb2tlVGhpY2tuZXNzOiA0LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAuc2V0RGVwdGgoMzUpO1xuICAgIHRoaXMuZmxvYXRlcnMucHVzaCh7IHRleHQsIHZ5OiAtMzgsIGxpZmU6IDAsIG1heExpZmU6IDEuMTUgfSk7XG4gIH1cblxuICBwcml2YXRlIHNwYXduUmluZyh4OiBudW1iZXIsIHk6IG51bWJlciwgY29sb3I6IG51bWJlciwgbWF4UmFkaXVzOiBudW1iZXIsIG1heExpZmU6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHJpbmcgPSB0aGlzLmFkZFxuICAgICAgLmNpcmNsZSh4LCB5LCAxMCwgY29sb3IsIDApXG4gICAgICAuc2V0U3Ryb2tlU3R5bGUoMywgY29sb3IsIDAuODUpXG4gICAgICAuc2V0RGVwdGgoMjgpO1xuICAgIHRoaXMucmluZ3MucHVzaCh7IHJpbmcsIGxpZmU6IDAsIG1heExpZmUsIG1heFJhZGl1cyB9KTtcbiAgfVxuXG4gIC8vIEdlb21ldHJ5IGhlbHBlcnMgZm9yIDMgc2ltdWx0YW5lb3VzIGJpb21lIHNlY3RvcnNcbiAgcHJpdmF0ZSBnZXRHcm91bmRCYXNlWSgpOiBudW1iZXIge1xuICAgIC8vIEtlZXAgdGVycmFpbiBjcmVzdCBjb21mb3J0YWJseSBhYm92ZSB0aGUgYm90dG9tIGJpb21lL2FjdGlvbiBIVUQgZG9ja1xuICAgIHJldHVybiB0aGlzLnZpZXdIIDwgNDYwID8gdGhpcy52aWV3SCAqIDAuNjIgOiB0aGlzLnZpZXdIICogMC42NjtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0U2t5VG9wWSgpOiBudW1iZXIge1xuICAgIHJldHVybiB0aGlzLnZpZXdIIDwgNDYwID8gNTIgOiA3NjtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0QmlvbWVCb3VuZHMoaWQ6IEJpb21lSWQpOiB7IHgwOiBudW1iZXI7IHgxOiBudW1iZXI7IHdpZHRoOiBudW1iZXIgfSB7XG4gICAgY29uc3QgaWR4ID0gQklPTUVfT1JERVIuaW5kZXhPZihpZCk7XG4gICAgY29uc3QgdyA9IHRoaXMudmlld1cgLyAzO1xuICAgIHJldHVybiB7IHgwOiBpZHggKiB3LCB4MTogKGlkeCArIDEpICogdywgd2lkdGg6IHcgfTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0QmlvbWVTdXJmYWNlWShpZDogQmlvbWVJZCwgdTogbnVtYmVyKTogbnVtYmVyIHtcbiAgICBjb25zdCBiYXNlID0gdGhpcy5nZXRHcm91bmRCYXNlWSgpO1xuICAgIGNvbnN0IGFtcCA9IE1hdGgubWluKDI0LCB0aGlzLnZpZXdIICogMC4wMzIpO1xuICAgIGlmIChpZCA9PT0gJ2ZvcmVhcm0nKSB7XG4gICAgICByZXR1cm4gYmFzZSArIE1hdGguc2luKHUgKiBNYXRoLlBJKSAqIC1hbXAgKiAwLjc1ICsgTWF0aC5jb3ModSAqIE1hdGguUEkgKiAyKSAqIDU7XG4gICAgfVxuICAgIGlmIChpZCA9PT0gJ3BhbG0nKSB7XG4gICAgICByZXR1cm4gYmFzZSArIE1hdGguc2luKHUgKiBNYXRoLlBJICogMykgKiAtYW1wICogMC41NSAtIDQ7XG4gICAgfVxuICAgIC8vIHNjYWxwXG4gICAgcmV0dXJuIGJhc2UgKyBNYXRoLnNpbih1ICogTWF0aC5QSSkgKiAtYW1wICogMS4wNTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0QmlvbWVQb2ludChpZDogQmlvbWVJZCwgdTogbnVtYmVyKTogeyB4OiBudW1iZXI7IHk6IG51bWJlciB9IHtcbiAgICBjb25zdCB7IHgwLCB3aWR0aCB9ID0gdGhpcy5nZXRCaW9tZUJvdW5kcyhpZCk7XG4gICAgcmV0dXJuIHsgeDogeDAgKyB1ICogd2lkdGgsIHk6IHRoaXMuZ2V0QmlvbWVTdXJmYWNlWShpZCwgdSkgfTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0QmlvbWVDZW50ZXIoaWQ6IEJpb21lSWQpOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0ge1xuICAgIHJldHVybiB0aGlzLmdldEJpb21lUG9pbnQoaWQsIDAuNSk7XG4gIH1cblxuICBwcml2YXRlIGdldEludmFkZXJXb3JsZFBvcyhpbnY6IEludmFkZXJFbnRpdHkpOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0ge1xuICAgIGNvbnN0IHN1cmZhY2UgPSB0aGlzLmdldEJpb21lUG9pbnQoaW52LmJpb21lLCBpbnYudSk7XG4gICAgY29uc3Qgc2t5WSA9IHRoaXMuZ2V0U2t5VG9wWSgpO1xuICAgIGNvbnN0IHN3YXkgPSBNYXRoLnNpbihpbnYud29iYmxlUGhhc2UpICogMTA7XG4gICAgcmV0dXJuIHtcbiAgICAgIHg6IHN1cmZhY2UueCArIHN3YXksXG4gICAgICB5OiBza3lZICsgKDEgLSBpbnYuYWx0aXR1ZGUpICogKHN1cmZhY2UueSAtIDIwIC0gc2t5WSksXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgbGF5b3V0U2NlbmUod2lkdGg6IG51bWJlciwgaGVpZ2h0OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnZpZXdXID0gTWF0aC5tYXgoMzIwLCB3aWR0aCk7XG4gICAgdGhpcy52aWV3SCA9IE1hdGgubWF4KDI0MCwgaGVpZ2h0KTtcblxuICAgIGlmICh0aGlzLmJnVGlsZSkge1xuICAgICAgdGhpcy5iZ1RpbGUuc2V0U2l6ZSh0aGlzLnZpZXdXLCB0aGlzLnZpZXdIKTtcbiAgICAgIGNvbnN0IHNjYWxlWSA9IHRoaXMudmlld0ggLyAxMDI0O1xuICAgICAgdGhpcy5iZ1RpbGUuc2V0VGlsZVNjYWxlKHNjYWxlWSwgc2NhbGVZKTtcbiAgICB9XG5cbiAgICB0aGlzLnJlbmRlcldvcmxkKCk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlcldvcmxkKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy50ZXJyYWluR2Z4KSByZXR1cm47XG5cbiAgICBjb25zdCBnID0gdGhpcy50ZXJyYWluR2Z4O1xuICAgIGNvbnN0IG92ID0gdGhpcy5vdmVybGF5R2Z4O1xuICAgIGNvbnN0IHdnID0gdGhpcy53ZWF0aGVyR2Z4O1xuICAgIGcuY2xlYXIoKTtcbiAgICBvdi5jbGVhcigpO1xuICAgIHdnLmNsZWFyKCk7XG5cbiAgICBjb25zdCBiYXNlID0gdGhpcy5nZXRHcm91bmRCYXNlWSgpO1xuICAgIGNvbnN0IHNwcml0ZVNjYWxlID0gUGhhc2VyLk1hdGguQ2xhbXAoTWF0aC5taW4odGhpcy52aWV3VyAvIDEyODAsIHRoaXMudmlld0ggLyA3MjApLCAwLjU1LCAxLjApO1xuXG4gICAgLy8gRHJhdyBlYWNoIGJpb21lJ3Mgd2FybSBsYXllcmVkLWxhbmRzY2FwZSB2ZWN0b3Igc2lsaG91ZXR0ZVxuICAgIGZvciAoY29uc3QgaWQgb2YgQklPTUVfT1JERVIpIHtcbiAgICAgIGNvbnN0IGNmZyA9IEJJT01FX0NPTkZJR1NbaWRdO1xuICAgICAgY29uc3QgYiA9IHRoaXMuYmlvbWVzW2lkXTtcbiAgICAgIGNvbnN0IHsgeDAsIHgxLCB3aWR0aCB9ID0gdGhpcy5nZXRCaW9tZUJvdW5kcyhpZCk7XG4gICAgICBjb25zdCBpc1NlbGVjdGVkID0gdGhpcy5zZWxlY3RlZEJpb21lID09PSBpZCAmJiB0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnO1xuXG4gICAgICAvLyBTZWxlY3RlZCBiaW9tZSB3YXJtIGdvbGRlbiBnbG93IGFyY2ggYWxvbmcgdGhlIGNyZXN0IChzZWFtbGVzcyBob3Jpem9uISlcbiAgICAgIGlmIChpc1NlbGVjdGVkKSB7XG4gICAgICAgIGNvbnN0IGN4ID0geDAgKyB3aWR0aCAqIDAuNTtcbiAgICAgICAgY29uc3QgY3kgPSB0aGlzLmdldEJpb21lU3VyZmFjZVkoaWQsIDAuNSkgLSA2O1xuICAgICAgICBnLmZpbGxTdHlsZShjZmcucGFsZXR0ZS5hY2NlbnQsIDAuMTQpO1xuICAgICAgICBnLmZpbGxFbGxpcHNlKGN4LCBjeSwgd2lkdGggKiAwLjg4LCA5MiAqIHNwcml0ZVNjYWxlKTtcbiAgICAgICAgZy5saW5lU3R5bGUoMi41LCAweGY2YzQ1MywgMC43Mik7XG4gICAgICAgIGcuc3Ryb2tlRWxsaXBzZShjeCwgY3kgKyA0LCB3aWR0aCAqIDAuODQsIDcyICogc3ByaXRlU2NhbGUpO1xuICAgICAgfVxuXG4gICAgICAvLyBGYXIgcmlkZ2Ugc2lsaG91ZXR0ZVxuICAgICAgZy5maWxsU3R5bGUoY2ZnLnBhbGV0dGUuZmFySGlsbCwgMC43Mik7XG4gICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgZy5tb3ZlVG8oeDAsIHRoaXMudmlld0gpO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPD0gMTQ7IGkrKykge1xuICAgICAgICBjb25zdCB1ID0gaSAvIDE0O1xuICAgICAgICBjb25zdCBweCA9IHgwICsgdSAqIHdpZHRoO1xuICAgICAgICBjb25zdCBweSA9IHRoaXMuZ2V0QmlvbWVTdXJmYWNlWShpZCwgdSkgLSAyNCAtIE1hdGguc2luKHUgKiBNYXRoLlBJICogMS41ICsgMC42KSAqIDEyO1xuICAgICAgICBnLmxpbmVUbyhweCwgcHkpO1xuICAgICAgfVxuICAgICAgZy5saW5lVG8oeDEsIHRoaXMudmlld0gpO1xuICAgICAgZy5jbG9zZVBhdGgoKTtcbiAgICAgIGcuZmlsbFBhdGgoKTtcblxuICAgICAgLy8gTWlkIGRlcm1hbCBoaWxsXG4gICAgICBnLmZpbGxTdHlsZShjZmcucGFsZXR0ZS5taWRIaWxsLCAwLjkpO1xuICAgICAgZy5iZWdpblBhdGgoKTtcbiAgICAgIGcubW92ZVRvKHgwLCB0aGlzLnZpZXdIKTtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDw9IDE2OyBpKyspIHtcbiAgICAgICAgY29uc3QgdSA9IGkgLyAxNjtcbiAgICAgICAgY29uc3QgcHggPSB4MCArIHUgKiB3aWR0aDtcbiAgICAgICAgY29uc3QgcHkgPSB0aGlzLmdldEJpb21lU3VyZmFjZVkoaWQsIHUpIC0gNjtcbiAgICAgICAgZy5saW5lVG8ocHgsIHB5KTtcbiAgICAgIH1cbiAgICAgIGcubGluZVRvKHgxLCB0aGlzLnZpZXdIKTtcbiAgICAgIGcuY2xvc2VQYXRoKCk7XG4gICAgICBnLmZpbGxQYXRoKCk7XG5cbiAgICAgIC8vIEZyb250IGVwaWRlcm1pcyBsYXllclxuICAgICAgZy5maWxsU3R5bGUoY2ZnLnBhbGV0dGUuZnJvbnRIaWxsLCAxKTtcbiAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICBnLm1vdmVUbyh4MCwgdGhpcy52aWV3SCk7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8PSAxNjsgaSsrKSB7XG4gICAgICAgIGNvbnN0IHUgPSBpIC8gMTY7XG4gICAgICAgIGNvbnN0IHB4ID0geDAgKyB1ICogd2lkdGg7XG4gICAgICAgIGNvbnN0IHB5ID0gdGhpcy5nZXRCaW9tZVN1cmZhY2VZKGlkLCB1KSArIDE4O1xuICAgICAgICBnLmxpbmVUbyhweCwgcHkpO1xuICAgICAgfVxuICAgICAgZy5saW5lVG8oeDEsIHRoaXMudmlld0gpO1xuICAgICAgZy5jbG9zZVBhdGgoKTtcbiAgICAgIGcuZmlsbFBhdGgoKTtcblxuICAgICAgLy8gQmlvbWUtc3BlY2lmaWMgdmVjdG9yIGxhbmRtYXJrcyFcbiAgICAgIGlmIChpZCA9PT0gJ2ZvcmVhcm0nKSB7XG4gICAgICAgIC8vIFNwYXJzZSBnb2xkZW4tYW1iZXIgaGFpciBzcGlyZXMgJiB0aW55IHNhbHQgY3J5c3RhbHNcbiAgICAgICAgZm9yIChjb25zdCB1IG9mIFswLjIyLCAwLjU1LCAwLjhdKSB7XG4gICAgICAgICAgY29uc3QgcHQgPSB0aGlzLmdldEJpb21lUG9pbnQoaWQsIHUpO1xuICAgICAgICAgIGcubGluZVN0eWxlKDMsIDB4N2QzZjE4LCAwLjg1KTtcbiAgICAgICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgICAgIGcubW92ZVRvKHB0LngsIHB0LnkgKyA0KTtcbiAgICAgICAgICBnLmxpbmVUbyhwdC54ICsgOCwgcHQueSAtIDM0ICogc3ByaXRlU2NhbGUpO1xuICAgICAgICAgIGcuc3Ryb2tlUGF0aCgpO1xuICAgICAgICB9XG4gICAgICAgIGZvciAoY29uc3QgdSBvZiBbMC4zNCwgMC42OF0pIHtcbiAgICAgICAgICBjb25zdCBwdCA9IHRoaXMuZ2V0QmlvbWVQb2ludChpZCwgdSk7XG4gICAgICAgICAgZy5maWxsU3R5bGUoMHhmZmYxZDYsIDAuOCk7XG4gICAgICAgICAgZy5maWxsVHJpYW5nbGUocHQueCAtIDUsIHB0LnkgKyA2LCBwdC54LCBwdC55IC0gNCwgcHQueCArIDUsIHB0LnkgKyA2KTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChpZCA9PT0gJ3BhbG0nKSB7XG4gICAgICAgIC8vIExheWVyZWQgZmluZ2VycHJpbnQgZGVybWFsIHJpZGdlc1xuICAgICAgICBnLmxpbmVTdHlsZSgyLjUsIGNmZy5wYWxldHRlLmNyZXN0U3Ryb2tlLCAwLjMyKTtcbiAgICAgICAgZm9yIChsZXQgciA9IDA7IHIgPCAzOyByKyspIHtcbiAgICAgICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDw9IDE2OyBpKyspIHtcbiAgICAgICAgICAgIGNvbnN0IHUgPSBpIC8gMTY7XG4gICAgICAgICAgICBjb25zdCBweCA9IHgwICsgdSAqIHdpZHRoO1xuICAgICAgICAgICAgY29uc3QgcHkgPSB0aGlzLmdldEJpb21lU3VyZmFjZVkoaWQsIHUpICsgMjYgKyByICogMTQ7XG4gICAgICAgICAgICBpZiAoaSA9PT0gMCkgZy5tb3ZlVG8ocHgsIHB5KTtcbiAgICAgICAgICAgIGVsc2UgZy5saW5lVG8ocHgsIHB5KTtcbiAgICAgICAgICB9XG4gICAgICAgICAgZy5zdHJva2VQYXRoKCk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIC8vIFNjYWxwOiBsdXNoIGdvbGRlbi1hbWJlciBmb2xsaWNsZXMgJiByaWNoIHNlYnVtIHBvb2xzXG4gICAgICAgIGZvciAoY29uc3QgdSBvZiBbMC4xOCwgMC4zOCwgMC42MiwgMC44NF0pIHtcbiAgICAgICAgICBjb25zdCBwdCA9IHRoaXMuZ2V0QmlvbWVQb2ludChpZCwgdSk7XG4gICAgICAgICAgY29uc3Qgc3dheSA9IE1hdGguc2luKHRoaXMud29ybGRUaW1lICogMS44ICsgdSAqIDYpICogNTtcbiAgICAgICAgICBnLmxpbmVTdHlsZSg0LCAweDVjMmIxMCwgMC45KTtcbiAgICAgICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgICAgIGcubW92ZVRvKHB0LngsIHB0LnkgKyA4KTtcbiAgICAgICAgICBnLmxpbmVUbyhwdC54ICsgc3dheSwgcHQueSAtIDQ2ICogc3ByaXRlU2NhbGUpO1xuICAgICAgICAgIGcuc3Ryb2tlUGF0aCgpO1xuICAgICAgICAgIC8vIEdvbGRlbiBzZWJ1bSBkcm9wbGV0IGF0IGZvbGxpY2xlIGJhc2VcbiAgICAgICAgICBnLmZpbGxTdHlsZSgweGY2YzQ1MywgMC43Mik7XG4gICAgICAgICAgZy5maWxsQ2lyY2xlKHB0LngsIHB0LnkgKyA0LCA1ICogc3ByaXRlU2NhbGUpO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIC8vIFNoaW1tZXJpbmcgTGlwaWQgQmFycmllciBjcmVzdCBnbG93IHByb3BvcnRpb25hbCB0byBsaXBpZEJhcnJpZXIgJVxuICAgICAgY29uc3QgYmFycmllckFscGhhID0gUGhhc2VyLk1hdGguQ2xhbXAoYi5saXBpZEJhcnJpZXIgLyAxMDAsIDAuMSwgMC45NSk7XG4gICAgICBnLmxpbmVTdHlsZSgzICsgYmFycmllckFscGhhICogNCwgMHhmNmM0NTMsIGJhcnJpZXJBbHBoYSAqIDAuODUpO1xuICAgICAgZy5iZWdpblBhdGgoKTtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDw9IDE2OyBpKyspIHtcbiAgICAgICAgY29uc3QgdSA9IGkgLyAxNjtcbiAgICAgICAgY29uc3QgcHggPSB4MCArIHUgKiB3aWR0aDtcbiAgICAgICAgY29uc3QgcHkgPSB0aGlzLmdldEJpb21lU3VyZmFjZVkoaWQsIHUpIC0gNjtcbiAgICAgICAgaWYgKGkgPT09IDApIGcubW92ZVRvKHB4LCBweSk7XG4gICAgICAgIGVsc2UgZy5saW5lVG8ocHgsIHB5KTtcbiAgICAgIH1cbiAgICAgIGcuc3Ryb2tlUGF0aCgpO1xuXG4gICAgICAvLyBCcmVhY2ggcmVkIGZsYXNoIG92ZXJsYXkgb24gYWZmZWN0ZWQgYmlvbWVcbiAgICAgIGlmIChiLmJyZWFjaEZsYXNoID4gMC4wMikge1xuICAgICAgICBvdi5maWxsU3R5bGUoMHhlMDRiNWEsIGIuYnJlYWNoRmxhc2ggKiAwLjI4KTtcbiAgICAgICAgb3YuZmlsbFJlY3QoeDAsIHRoaXMuZ2V0U2t5VG9wWSgpLCB3aWR0aCwgdGhpcy52aWV3SCAtIHRoaXMuZ2V0U2t5VG9wWSgpKTtcbiAgICAgIH1cblxuICAgICAgLy8gU2VjdG9yIGRpdmlkZXIgbGluZVxuICAgICAgaWYgKGlkICE9PSAnZm9yZWFybScpIHtcbiAgICAgICAgZy5saW5lU3R5bGUoMS41LCAweGZmZTRiNSwgMC4yKTtcbiAgICAgICAgZy5saW5lQmV0d2Vlbih4MCwgdGhpcy5nZXRTa3lUb3BZKCkgKyAxMCwgeDAsIGJhc2UgKyA5MCk7XG4gICAgICB9XG5cbiAgICAgIC8vIEJpb21lIHdvcmxkIGxhYmVsICYgTGlwaWQgc2hpZWxkIGVtYmxlbVxuICAgICAgY29uc3QgY2VudGVyID0gdGhpcy5nZXRCaW9tZUNlbnRlcihpZCk7XG4gICAgICBjb25zdCBsYmwgPSB0aGlzLmJpb21lTGFiZWxzW2lkXTtcbiAgICAgIGxibC5zZXRQb3NpdGlvbihjZW50ZXIueCwgYmFzZSArIDI4ICogc3ByaXRlU2NhbGUpO1xuICAgICAgbGJsLnNldEZvbnRTaXplKHRoaXMudmlld0ggPCA0NjAgPyAnMTJweCcgOiAnMTVweCcpO1xuICAgICAgbGJsLnNldENvbG9yKGlzU2VsZWN0ZWQgPyAnI2Y2YzQ1MycgOiAnI2ZmZjRkZicpO1xuXG4gICAgICBjb25zdCBsaXBpZEljb24gPSB0aGlzLmxpcGlkSWNvbnNbaWRdO1xuICAgICAgbGlwaWRJY29uLnNldFBvc2l0aW9uKHgwICsgMjYgKiBzcHJpdGVTY2FsZSwgdGhpcy5nZXRCaW9tZVN1cmZhY2VZKGlkLCAwLjEpICsgMjYgKiBzcHJpdGVTY2FsZSk7XG4gICAgICBsaXBpZEljb24uc2V0U2NhbGUoMC4xNCAqIHNwcml0ZVNjYWxlICogKDAuNyArIDAuMyAqIGJhcnJpZXJBbHBoYSkpO1xuICAgICAgbGlwaWRJY29uLnNldEFscGhhKGIubGlwaWRCYXJyaWVyID4gMTIgPyAwLjM1ICsgYmFycmllckFscGhhICogMC42NSA6IDAuMTIpO1xuXG4gICAgICAvLyBFbnp5bWUgU2hpZWxkIERvbWUgJiBPcmJcbiAgICAgIGNvbnN0IG9yYiA9IHRoaXMuZW56eW1lT3Jic1tpZF07XG4gICAgICBpZiAoYi5lbnp5bWVTaGllbGRUaW1lciA+IDApIHtcbiAgICAgICAgY29uc3QgZG9tZVIgPSBNYXRoLm1pbih3aWR0aCAqIDAuNDQsIDE1NSAqIHNwcml0ZVNjYWxlKTtcbiAgICAgICAgY29uc3QgcHVsc2UgPSAwLjg4ICsgTWF0aC5zaW4odGhpcy53b3JsZFRpbWUgKiA1KSAqIDAuMTI7XG4gICAgICAgIG92LmZpbGxTdHlsZSgweDU4YzliOSwgMC4xNiAqIHB1bHNlKTtcbiAgICAgICAgb3YuZmlsbENpcmNsZShjZW50ZXIueCwgY2VudGVyLnkgLSAxMiwgZG9tZVIpO1xuICAgICAgICBvdi5saW5lU3R5bGUoMywgMHg4ZWYyZTMsIDAuNzIgKiBwdWxzZSk7XG4gICAgICAgIG92LnN0cm9rZUNpcmNsZShjZW50ZXIueCwgY2VudGVyLnkgLSAxMiwgZG9tZVIpO1xuXG4gICAgICAgIG9yYi5zZXRQb3NpdGlvbihjZW50ZXIueCwgY2VudGVyLnkgLSBkb21lUiAqIDAuNjUpO1xuICAgICAgICBvcmIuc2V0U2NhbGUoMC4yNCAqIHNwcml0ZVNjYWxlKTtcbiAgICAgICAgb3JiLnNldEFscGhhKDAuOTIpO1xuICAgICAgICBvcmIuc2V0Um90YXRpb24odGhpcy53b3JsZFRpbWUgKiAxLjEpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgb3JiLnNldEFscGhhKDApO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFBvc2l0aW9uICYgZHJhdyBTZW50aW5lbHNcbiAgICBmb3IgKGNvbnN0IHMgb2YgdGhpcy5zZW50aW5lbHMpIHtcbiAgICAgIGNvbnN0IHB0ID0gdGhpcy5nZXRCaW9tZVBvaW50KHMuYmlvbWUsIHMudSk7XG4gICAgICBjb25zdCBib2IgPSBNYXRoLnNpbihzLmJvYlBoYXNlKSAqIDQ7XG4gICAgICBjb25zdCBzeCA9IHB0Lng7XG4gICAgICBjb25zdCBzeSA9IHB0LnkgLSAyMiAqIHNwcml0ZVNjYWxlICsgYm9iICsgcy5rbm9ja2JhY2tZO1xuICAgICAgcy5zcHJpdGUuc2V0UG9zaXRpb24oc3gsIHN5KTtcbiAgICAgIHMuc3ByaXRlLnNldFNjYWxlKDAuMjEgKiBzcHJpdGVTY2FsZSk7XG4gICAgICBzLnNwcml0ZS5zZXRGbGlwWChzLmRpciA8IDApO1xuICAgICAgcy5zcHJpdGUuc2V0QW5nbGUocy5zdHVuVGltZXIgPiAwID8gTWF0aC5zaW4odGhpcy53b3JsZFRpbWUgKiAyOCkgKiAxOCA6IE1hdGguc2luKHMuYm9iUGhhc2UpICogNCk7XG5cbiAgICAgIGlmIChzLnN0dW5UaW1lciA+IDApIHtcbiAgICAgICAgcy5zcHJpdGUuc2V0VGludCgweGZmOWI5Yik7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBzLnNwcml0ZS5jbGVhclRpbnQoKTtcbiAgICAgIH1cblxuICAgICAgcy5hdXJhLnNldFBvc2l0aW9uKHN4LCBzeSk7XG4gICAgICBzLmF1cmEuc2V0UmFkaXVzKCgyNCArIE1hdGguc2luKHMuYm9iUGhhc2UpICogMi41KSAqIHNwcml0ZVNjYWxlKTtcbiAgICAgIHMuYXVyYS5zZXRBbHBoYShzLnN0dW5UaW1lciA+IDAgPyAwLjA0IDogMC4xOCk7XG4gICAgfVxuXG4gICAgLy8gUG9zaXRpb24gJiBkcmF3IEludmFkZXJzXG4gICAgZm9yIChjb25zdCBpbnYgb2YgdGhpcy5pbnZhZGVycykge1xuICAgICAgY29uc3QgcCA9IHRoaXMuZ2V0SW52YWRlcldvcmxkUG9zKGludik7XG4gICAgICBpbnYuc3ByaXRlLnNldFBvc2l0aW9uKHAueCwgcC55KTtcbiAgICAgIGludi5zcHJpdGUuc2V0U2NhbGUoKGludi5raW5kID09PSAnZnVuZ3VzJyA/IDAuMjIgOiAwLjIxKSAqIHNwcml0ZVNjYWxlKTtcbiAgICAgIGludi5zcHJpdGUuc2V0QW5nbGUoTWF0aC5zaW4oaW52LndvYmJsZVBoYXNlKSAqIDEwKTtcblxuICAgICAgaWYgKGludi5oaXRGbGFzaCA+IDApIHtcbiAgICAgICAgaW52LnNwcml0ZS5zZXRUaW50KDB4ZmZmZmZmKS5zZXRUaW50TW9kZShQaGFzZXIuVGludE1vZGVzLkZJTEwpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgaW52LnNwcml0ZS5jbGVhclRpbnQoKS5zZXRUaW50TW9kZShQaGFzZXIuVGludE1vZGVzLk1VTFRJUExZKTtcbiAgICAgIH1cblxuICAgICAgY29uc3QgYmFyVyA9IDM0ICogc3ByaXRlU2NhbGU7XG4gICAgICBjb25zdCBiYXJZID0gcC55IC0gMjggKiBzcHJpdGVTY2FsZTtcbiAgICAgIGludi5ocEJhckJnLnNldFBvc2l0aW9uKHAueCwgYmFyWSkuc2V0U2l6ZShiYXJXICsgMiwgNSk7XG4gICAgICBpbnYuaHBCYXJGaWxsXG4gICAgICAgIC5zZXRQb3NpdGlvbihwLnggLSBiYXJXIC8gMiwgYmFyWSlcbiAgICAgICAgLnNldFNpemUoTWF0aC5tYXgoMSwgYmFyVyAqIChpbnYuaHAgLyBNYXRoLm1heCgxLCBpbnYubWF4SHApKSksIDMpO1xuICAgIH1cblxuICAgIC8vIFdlYXRoZXIgdmlzdWFsIG92ZXJsYXlzXG4gICAgaWYgKHRoaXMud2VhdGhlci50eXBlID09PSAndXZfaGVhdCcpIHtcbiAgICAgIGNvbnN0IHB1bHNlID0gMC4xICsgTWF0aC5zaW4odGhpcy53b3JsZFRpbWUgKiAzLjUpICogMC4wNDtcbiAgICAgIHdnLmZpbGxTdHlsZSgweGZmOWEzYywgcHVsc2UpO1xuICAgICAgd2cuZmlsbFJlY3QoMCwgMCwgdGhpcy52aWV3VywgdGhpcy52aWV3SCk7XG4gICAgICAvLyBEaWFnb25hbCB3YXJtIHN1bmJlYW1zXG4gICAgICB3Zy5maWxsU3R5bGUoMHhmZmUxOWMsIDAuMTEpO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCA0OyBpKyspIHtcbiAgICAgICAgY29uc3QgYnggPSAoKGkgKiAwLjI4ICsgMC4wOCkgKiB0aGlzLnZpZXdXKSArIE1hdGguc2luKHRoaXMud29ybGRUaW1lICsgaSkgKiAxODtcbiAgICAgICAgd2cuZmlsbFRyaWFuZ2xlKGJ4LCAwLCBieCArIDk1LCAwLCBieCAtIDEyMCwgdGhpcy52aWV3SCk7XG4gICAgICB9XG4gICAgICB3Zy5maWxsU3R5bGUoMHhmZmQyN2QsIDAuNDUpO1xuICAgICAgZm9yIChjb25zdCBwIG9mIHRoaXMud2VhdGhlclBhcnRpY2xlcykge1xuICAgICAgICB3Zy5maWxsQ2lyY2xlKHAueCwgcC55LCBwLnNpemUpO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAodGhpcy53ZWF0aGVyLnR5cGUgPT09ICdodW1pZGl0eV9kb3ducG91cicpIHtcbiAgICAgIHdnLmZpbGxTdHlsZSgweDNhOTQ4YSwgMC4xNCk7XG4gICAgICB3Zy5maWxsUmVjdCgwLCAwLCB0aGlzLnZpZXdXLCB0aGlzLnZpZXdIKTtcbiAgICAgIHdnLmxpbmVTdHlsZSgyLCAweDllZjBlNiwgMC40OCk7XG4gICAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy53ZWF0aGVyUGFydGljbGVzKSB7XG4gICAgICAgIHdnLmxpbmVCZXR3ZWVuKHAueCwgcC55LCBwLnggLSA1LCBwLnkgKyAxNik7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmICh0aGlzLndlYXRoZXIudHlwZSA9PT0gJ3dhc2hfdGlkZScpIHtcbiAgICAgIGNvbnN0IHdhdmVZID0gYmFzZSAtIDE2ICsgTWF0aC5zaW4odGhpcy53b3JsZFRpbWUgKiA2KSAqIDg7XG4gICAgICB3Zy5maWxsU3R5bGUoMHg5ZWU3ZjUsIDAuMik7XG4gICAgICB3Zy5maWxsUmVjdCgwLCB3YXZlWSAtIDI2LCB0aGlzLnZpZXdXLCA3NCk7XG4gICAgICB3Zy5saW5lU3R5bGUoNCwgMHhlOGZiZmYsIDAuNjUpO1xuICAgICAgd2cuYmVnaW5QYXRoKCk7XG4gICAgICBmb3IgKGxldCB4ID0gMDsgeCA8PSB0aGlzLnZpZXdXOyB4ICs9IDI0KSB7XG4gICAgICAgIGNvbnN0IHkgPSB3YXZlWSAtIDIyICsgTWF0aC5zaW4oeCAqIDAuMDMgKyB0aGlzLndvcmxkVGltZSAqIDgpICogNztcbiAgICAgICAgaWYgKHggPT09IDApIHdnLm1vdmVUbyh4LCB5KTtcbiAgICAgICAgZWxzZSB3Zy5saW5lVG8oeCwgeSk7XG4gICAgICB9XG4gICAgICB3Zy5zdHJva2VQYXRoKCk7XG4gICAgICB3Zy5maWxsU3R5bGUoMHhmZmZmZmYsIDAuNTUpO1xuICAgICAgZm9yIChjb25zdCBwIG9mIHRoaXMud2VhdGhlclBhcnRpY2xlcykge1xuICAgICAgICB3Zy5maWxsQ2lyY2xlKHAueCwgd2F2ZVkgKyAocC55ICUgNDApIC0gMTgsIHAuc2l6ZSAqIDEuNCk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBnZXRBdmdBY2lkTWFudGxlKCk6IG51bWJlciB7XG4gICAgcmV0dXJuIChcbiAgICAgICh0aGlzLmJpb21lcy5mb3JlYXJtLmFjaWRNYW50bGUgK1xuICAgICAgICB0aGlzLmJpb21lcy5wYWxtLmFjaWRNYW50bGUgK1xuICAgICAgICB0aGlzLmJpb21lcy5zY2FscC5hY2lkTWFudGxlKSAvXG4gICAgICAzXG4gICAgKTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRTbmFwc2hvdCgpOiBHYW1lU25hcHNob3Qge1xuICAgIGNvbnN0IGYgPSB0aGlzLmJpb21lcy5mb3JlYXJtO1xuICAgIGNvbnN0IHAgPSB0aGlzLmJpb21lcy5wYWxtO1xuICAgIGNvbnN0IHMgPSB0aGlzLmJpb21lcy5zY2FscDtcblxuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgcGF1c2VkOiB0aGlzLnBhdXNlZCxcbiAgICAgIHJvdW5kOiB0aGlzLnJvdW5kLFxuICAgICAgbWF4Um91bmRzOiBST1VORFMubGVuZ3RoLFxuICAgICAgZW5kbGVzczogdGhpcy5lbmRsZXNzLFxuICAgICAgcm91bmRFbGFwc2VkOiB0aGlzLnJvdW5kRWxhcHNlZCxcbiAgICAgIHJvdW5kRHVyYXRpb246IHRoaXMucm91bmREdXJhdGlvbixcbiAgICAgIHNjb3JlOiBNYXRoLmZsb29yKHRoaXMuc2NvcmUpLFxuICAgICAgbGl2ZXM6IE1hdGgucm91bmQodGhpcy5pbnRlZ3JpdHkpLFxuICAgICAgaW50ZWdyaXR5OiB0aGlzLmludGVncml0eSxcbiAgICAgIGJpb0VuZXJneTogdGhpcy5iaW9FbmVyZ3ksXG4gICAgICBiaW9JbmNvbWVQZXJTZWM6IHRoaXMuYmlvSW5jb21lUGVyU2VjLFxuICAgICAgc2VsZWN0ZWRCaW9tZTogdGhpcy5zZWxlY3RlZEJpb21lLFxuICAgICAgYXZnUGg6IChmLnBoICsgcC5waCArIHMucGgpIC8gMyxcbiAgICAgIGF2Z1NlYnVtOiAoZi5zZWJ1bSArIHAuc2VidW0gKyBzLnNlYnVtKSAvIDMsXG4gICAgICBhdmdGbG9yYTogKGYuZmxvcmEgKyBwLmZsb3JhICsgcy5mbG9yYSkgLyAzLFxuICAgICAgYXZnQWNpZE1hbnRsZTogdGhpcy5nZXRBdmdBY2lkTWFudGxlKCksXG4gICAgICBicmVhY2hlc1N1ZmZlcmVkOiB0aGlzLmJyZWFjaGVzU3VmZmVyZWQsXG4gICAgICBpbnZhZGVyc1JlcGVsbGVkOiB0aGlzLmludmFkZXJzUmVwZWxsZWQsXG4gICAgICB3ZWF0aGVyOiB7IC4uLnRoaXMud2VhdGhlciB9LFxuICAgICAgYmlvbWVzOiB7XG4gICAgICAgIGZvcmVhcm06IHsgLi4uZiB9LFxuICAgICAgICBwYWxtOiB7IC4uLnAgfSxcbiAgICAgICAgc2NhbHA6IHsgLi4ucyB9LFxuICAgICAgfSxcbiAgICAgIHVwZ3JhZGVzOiB7IC4uLnRoaXMudXBncmFkZXMgfSxcbiAgICAgIHVwZ3JhZGVDaG9pY2VzOiBbLi4udGhpcy51cGdyYWRlQ2hvaWNlc10sXG4gICAgICBzaGllbGRDb29sZG93bjogdGhpcy5zaGllbGRDb29sZG93bixcbiAgICAgIGFjdGlvbkNvc3RzOiB0aGlzLmdldEFjdGlvbkNvc3RzKCksXG4gICAgICBwbGF5ZXI6IHtcbiAgICAgICAgc2VsZWN0ZWRCaW9tZTogdGhpcy5zZWxlY3RlZEJpb21lLFxuICAgICAgICBiaW9FbmVyZ3k6IE1hdGguZmxvb3IodGhpcy5iaW9FbmVyZ3kpLFxuICAgICAgICBzZW50aW5lbHNUb3RhbDogdGhpcy5zZW50aW5lbHMubGVuZ3RoLFxuICAgICAgfSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBlbWl0U25hcHNob3QoKTogdm9pZCB7XG4gICAgY29uc3Qgc25hcCA9IHRoaXMuZ2V0U25hcHNob3QoKTtcbiAgICBpZiAod2luZG93LmdhbWUpIHtcbiAgICAgIHdpbmRvdy5nYW1lLnN0YXRlID0gc25hcDtcbiAgICB9XG4gICAgZ2FtZUV2ZW50cy5lbWl0KCdzbmFwc2hvdCcsIHNuYXApO1xuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBBY3Rpb25JZCwgQmlvbWVDb25maWcsIEJpb21lSWQsIFVwZ3JhZGVEZWYsIFVwZ3JhZGVJZCwgV2VhdGhlclR5cGUgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IEJJT01FX09SREVSOiBCaW9tZUlkW10gPSBbJ2ZvcmVhcm0nLCAncGFsbScsICdzY2FscCddO1xuXG5leHBvcnQgY29uc3QgQklPTUVfQ09ORklHUzogUmVjb3JkPEJpb21lSWQsIEJpb21lQ29uZmlnPiA9IHtcbiAgZm9yZWFybToge1xuICAgIGlkOiAnZm9yZWFybScsXG4gICAgbmFtZTogJ0ZvcmVhcm0nLFxuICAgIHN1YnRpdGxlOiAnRHJ5IFNhbHR5IERlc2VydCcsXG4gICAgaWRlYWxQaE1pbjogNC41LFxuICAgIGlkZWFsUGhNYXg6IDUuNSxcbiAgICBiYXNlUGhEcmlmdDogMC4wMTUsXG4gICAgc2VidW1EZWNheVJhdGU6IDEuNTUsXG4gICAgdXZNdWx0aXBsaWVyOiAxLjQ1LFxuICAgIGh1bWlkaXR5TXVsdGlwbGllcjogMC44NSxcbiAgICB3YXNoTXVsdGlwbGllcjogMS4wLFxuICAgIG1heFNlbnRpbmVsczogNixcbiAgICBlbmVyZ3lNdWx0aXBsaWVyOiAxLjAsXG4gICAgYXJtb3JGYWN0b3I6IDEuMCxcbiAgICBwYWxldHRlOiB7XG4gICAgICBmYXJIaWxsOiAweGQ5OWI1MixcbiAgICAgIG1pZEhpbGw6IDB4Yzg3ZDNiLFxuICAgICAgZnJvbnRIaWxsOiAweGI1NjYyYSxcbiAgICAgIGNyZXN0U3Ryb2tlOiAweGY0Yzc3YixcbiAgICAgIGFjY2VudDogMHhmMGIyNGEsXG4gICAgICBoZXhBY2NlbnQ6ICcjZjBiMjRhJyxcbiAgICB9LFxuICB9LFxuICBwYWxtOiB7XG4gICAgaWQ6ICdwYWxtJyxcbiAgICBuYW1lOiAnUGFsbScsXG4gICAgc3VidGl0bGU6ICdUaGljayBTd2VhdCBSaWRnZXMnLFxuICAgIGlkZWFsUGhNaW46IDQuNSxcbiAgICBpZGVhbFBoTWF4OiA1LjUsXG4gICAgYmFzZVBoRHJpZnQ6IDAuMDI4LFxuICAgIHNlYnVtRGVjYXlSYXRlOiAxLjE1LFxuICAgIHV2TXVsdGlwbGllcjogMC45LFxuICAgIGh1bWlkaXR5TXVsdGlwbGllcjogMS40NSxcbiAgICB3YXNoTXVsdGlwbGllcjogMS4zNSxcbiAgICBtYXhTZW50aW5lbHM6IDYsXG4gICAgZW5lcmd5TXVsdGlwbGllcjogMC45NSxcbiAgICBhcm1vckZhY3RvcjogMS4yNSxcbiAgICBwYWxldHRlOiB7XG4gICAgICBmYXJIaWxsOiAweGM5N2I1NCxcbiAgICAgIG1pZEhpbGw6IDB4YjI1ZjNjLFxuICAgICAgZnJvbnRIaWxsOiAweDk5NGEyYyxcbiAgICAgIGNyZXN0U3Ryb2tlOiAweGYwYTk4NixcbiAgICAgIGFjY2VudDogMHhlODdiNWEsXG4gICAgICBoZXhBY2NlbnQ6ICcjZTg3YjVhJyxcbiAgICB9LFxuICB9LFxuICBzY2FscDoge1xuICAgIGlkOiAnc2NhbHAnLFxuICAgIG5hbWU6ICdTY2FscCcsXG4gICAgc3VidGl0bGU6ICdSaWNoIEZvbGxpY2xlIE9hc2lzJyxcbiAgICBpZGVhbFBoTWluOiA0LjUsXG4gICAgaWRlYWxQaE1heDogNS40LFxuICAgIGJhc2VQaERyaWZ0OiAwLjAzMixcbiAgICBzZWJ1bURlY2F5UmF0ZTogMC45NSxcbiAgICB1dk11bHRpcGxpZXI6IDEuMDUsXG4gICAgaHVtaWRpdHlNdWx0aXBsaWVyOiAxLjM1LFxuICAgIHdhc2hNdWx0aXBsaWVyOiAxLjE1LFxuICAgIG1heFNlbnRpbmVsczogNyxcbiAgICBlbmVyZ3lNdWx0aXBsaWVyOiAxLjM1LFxuICAgIGFybW9yRmFjdG9yOiAwLjksXG4gICAgcGFsZXR0ZToge1xuICAgICAgZmFySGlsbDogMHhiZDdhNDAsXG4gICAgICBtaWRIaWxsOiAweDlmNWEyOSxcbiAgICAgIGZyb250SGlsbDogMHg4MDQyMWIsXG4gICAgICBjcmVzdFN0cm9rZTogMHhmMmMxNmIsXG4gICAgICBhY2NlbnQ6IDB4ZGJhMDNiLFxuICAgICAgaGV4QWNjZW50OiAnI2RiYTAzYicsXG4gICAgfSxcbiAgfSxcbn07XG5cbmV4cG9ydCBjb25zdCBCQVNFX0FDVElPTl9DT1NUUzogUmVjb3JkPEFjdGlvbklkLCBudW1iZXI+ID0ge1xuICBzZW50aW5lbDogMjAsXG4gIGxpcGlkOiAyNCxcbiAgcGg6IDE0LFxuICBzaGllbGQ6IDM0LFxufTtcblxuZXhwb3J0IGNvbnN0IFdFQVRIRVJfTUVUQTogUmVjb3JkPFxuICBXZWF0aGVyVHlwZSxcbiAgeyBsYWJlbDogc3RyaW5nOyBoaW50OiBzdHJpbmc7IGNvbG9yOiBzdHJpbmc7IHRpbnQ6IG51bWJlciB9XG4+ID0ge1xuICBjbGVhcjoge1xuICAgIGxhYmVsOiAnV2FybSBBY2lkLU1hbnRsZSBDYWxtJyxcbiAgICBoaW50OiAnU3RlYWR5IGRlcm1hbCBiYWxhbmNlIFx1MjAxNCBncm93IHNlbnRpbmVscyBhbmQgcmVpbmZvcmNlIGxpcGlkcy4nLFxuICAgIGNvbG9yOiAnI2YyYzE2YicsXG4gICAgdGludDogMHhmZmU0YjUsXG4gIH0sXG4gIHV2X2hlYXQ6IHtcbiAgICBsYWJlbDogJ0ludGVuc2UgVVYgSGVhdCBXYXZlJyxcbiAgICBoaW50OiAnU2VidW0gbW9pc3R1cmUgZXZhcG9yYXRlcyByYXBpZGx5ISBBcHBseSBMaXBpZCBCYXJyaWVycy4nLFxuICAgIGNvbG9yOiAnI2ZmOTY0MicsXG4gICAgdGludDogMHhmZmEwNDAsXG4gIH0sXG4gIGh1bWlkaXR5X2Rvd25wb3VyOiB7XG4gICAgbGFiZWw6ICdTd2VhdHkgSHVtaWRpdHkgRG93bnBvdXInLFxuICAgIGhpbnQ6ICdTd2VhdCBzaGlmdHMgcEggYWxrYWxpbmUgJiBmZWVkcyBmdW5naSEgQmFsYW5jZSBwSCBub3cuJyxcbiAgICBjb2xvcjogJyM1Y2M0YjgnLFxuICAgIHRpbnQ6IDB4NWNjNGI4LFxuICB9LFxuICB3YXNoX3RpZGU6IHtcbiAgICBsYWJlbDogJ0NoZW1pY2FsIFdhc2ggVGlkZScsXG4gICAgaGludDogJ0hhcnNoIHNjcnViYmluZyBzdHJpcHMgbGlwaWRzISBSYWlzZSBFbnp5bWUgU2hpZWxkcyBvciBMaXBpZCBCYXJyaWVycy4nLFxuICAgIGNvbG9yOiAnIzllZTdmNScsXG4gICAgdGludDogMHg5ZWU3ZjUsXG4gIH0sXG59O1xuXG5leHBvcnQgaW50ZXJmYWNlIFJvdW5kQ29uZmlnIHtcbiAgcm91bmQ6IG51bWJlcjtcbiAgdGl0bGU6IHN0cmluZztcbiAgZHVyYXRpb246IG51bWJlcjtcbiAgc3Bhd25JbnRlcnZhbDogbnVtYmVyO1xuICBmdW5ndXNXZWlnaHQ6IG51bWJlcjtcbiAgaW52YWRlckhwU2NhbGU6IG51bWJlcjtcbiAgaW52YWRlclNwZWVkU2NhbGU6IG51bWJlcjtcbiAgd2VhdGhlclNjaGVkdWxlOiBBcnJheTx7IGF0OiBudW1iZXI7IHR5cGU6IFdlYXRoZXJUeXBlOyBkdXJhdGlvbjogbnVtYmVyIH0+O1xufVxuXG5leHBvcnQgY29uc3QgUk9VTkRTOiBSb3VuZENvbmZpZ1tdID0gW1xuICB7XG4gICAgcm91bmQ6IDEsXG4gICAgdGl0bGU6ICdEYXduIG9uIHRoZSBFcGlkZXJtaXMnLFxuICAgIGR1cmF0aW9uOiAzNixcbiAgICBzcGF3bkludGVydmFsOiA0LjMsXG4gICAgZnVuZ3VzV2VpZ2h0OiAwLjQ1LFxuICAgIGludmFkZXJIcFNjYWxlOiAxLjAsXG4gICAgaW52YWRlclNwZWVkU2NhbGU6IDEuMCxcbiAgICB3ZWF0aGVyU2NoZWR1bGU6IFt7IGF0OiAxNCwgdHlwZTogJ3V2X2hlYXQnLCBkdXJhdGlvbjogMTIgfV0sXG4gIH0sXG4gIHtcbiAgICByb3VuZDogMixcbiAgICB0aXRsZTogJ0h1bWlkIEFmdGVybm9vbicsXG4gICAgZHVyYXRpb246IDQwLFxuICAgIHNwYXduSW50ZXJ2YWw6IDMuNixcbiAgICBmdW5ndXNXZWlnaHQ6IDAuNTgsXG4gICAgaW52YWRlckhwU2NhbGU6IDEuMTUsXG4gICAgaW52YWRlclNwZWVkU2NhbGU6IDEuMDgsXG4gICAgd2VhdGhlclNjaGVkdWxlOiBbXG4gICAgICB7IGF0OiAxMCwgdHlwZTogJ2h1bWlkaXR5X2Rvd25wb3VyJywgZHVyYXRpb246IDEzIH0sXG4gICAgICB7IGF0OiAyNywgdHlwZTogJ3V2X2hlYXQnLCBkdXJhdGlvbjogOSB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICByb3VuZDogMyxcbiAgICB0aXRsZTogJ1RoZSBIYXJzaCBTY3J1YmJpbmcnLFxuICAgIGR1cmF0aW9uOiA0MixcbiAgICBzcGF3bkludGVydmFsOiAzLjEsXG4gICAgZnVuZ3VzV2VpZ2h0OiAwLjQ4LFxuICAgIGludmFkZXJIcFNjYWxlOiAxLjI4LFxuICAgIGludmFkZXJTcGVlZFNjYWxlOiAxLjE0LFxuICAgIHdlYXRoZXJTY2hlZHVsZTogW1xuICAgICAgeyBhdDogOSwgdHlwZTogJ3dhc2hfdGlkZScsIGR1cmF0aW9uOiAxMSB9LFxuICAgICAgeyBhdDogMjUsIHR5cGU6ICdodW1pZGl0eV9kb3ducG91cicsIGR1cmF0aW9uOiAxMiB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICByb3VuZDogNCxcbiAgICB0aXRsZTogJ0Z1bmdhbCBNb25zb29uJyxcbiAgICBkdXJhdGlvbjogNDUsXG4gICAgc3Bhd25JbnRlcnZhbDogMi42NSxcbiAgICBmdW5ndXNXZWlnaHQ6IDAuNTUsXG4gICAgaW52YWRlckhwU2NhbGU6IDEuNDIsXG4gICAgaW52YWRlclNwZWVkU2NhbGU6IDEuMixcbiAgICB3ZWF0aGVyU2NoZWR1bGU6IFtcbiAgICAgIHsgYXQ6IDcsIHR5cGU6ICd1dl9oZWF0JywgZHVyYXRpb246IDExIH0sXG4gICAgICB7IGF0OiAyMSwgdHlwZTogJ3dhc2hfdGlkZScsIGR1cmF0aW9uOiAxMSB9LFxuICAgICAgeyBhdDogMzQsIHR5cGU6ICdodW1pZGl0eV9kb3ducG91cicsIGR1cmF0aW9uOiAxMCB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICByb3VuZDogNSxcbiAgICB0aXRsZTogJ1RlbXBlc3Qgb2YgdGhlIEFjaWQgTWFudGxlJyxcbiAgICBkdXJhdGlvbjogNDgsXG4gICAgc3Bhd25JbnRlcnZhbDogMi4yNSxcbiAgICBmdW5ndXNXZWlnaHQ6IDAuNSxcbiAgICBpbnZhZGVySHBTY2FsZTogMS42LFxuICAgIGludmFkZXJTcGVlZFNjYWxlOiAxLjI4LFxuICAgIHdlYXRoZXJTY2hlZHVsZTogW1xuICAgICAgeyBhdDogNiwgdHlwZTogJ2h1bWlkaXR5X2Rvd25wb3VyJywgZHVyYXRpb246IDExIH0sXG4gICAgICB7IGF0OiAxOSwgdHlwZTogJ3dhc2hfdGlkZScsIGR1cmF0aW9uOiAxMSB9LFxuICAgICAgeyBhdDogMzMsIHR5cGU6ICd1dl9oZWF0JywgZHVyYXRpb246IDEyIH0sXG4gICAgXSxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBVUEdSQURFUzogUmVjb3JkPFVwZ3JhZGVJZCwgVXBncmFkZURlZj4gPSB7XG4gIGxpcGlkX2Zvcm11bGFzOiB7XG4gICAgaWQ6ICdsaXBpZF9mb3JtdWxhcycsXG4gICAgbmFtZTogJ1NwZWNpYWxpemVkIExpcGlkIEZvcm11bGFzJyxcbiAgICBiYWRnZTogJ0JBUlJJRVIgKycsXG4gICAgZGVzY3JpcHRpb246XG4gICAgICAnTGlwaWQgcGF0Y2hlcyByZXN0b3JlICszNSUgbW9yZSBTZWJ1bSAmIEJhcnJpZXIsIHJlc2lzdCBDaGVtaWNhbCBXYXNoIFRpZGVzLCBhbmQgc2xvdyBVViBkcnlpbmcuJyxcbiAgICBtYXhMZXZlbDogMyxcbiAgICBhY2NlbnRDb2xvcjogJyNmNWI4NDEnLFxuICB9LFxuICBzZW50aW5lbF9mbGFnZWxsYToge1xuICAgIGlkOiAnc2VudGluZWxfZmxhZ2VsbGEnLFxuICAgIG5hbWU6ICdTZW50aW5lbCBGbGFnZWxsYScsXG4gICAgYmFkZ2U6ICdGTE9SQSArJyxcbiAgICBkZXNjcmlwdGlvbjpcbiAgICAgICdTLiBlcGlkZXJtaWRpcyBwYXRyb2wgMzAlIGZhc3RlciwgZGVhbCArMzAlIGNyb3dkLW91dCBkYW1hZ2UsIGFuZCBnYWluIHN0cm9uZyBrbm9ja2JhY2sgcmVzaXN0YW5jZS4nLFxuICAgIG1heExldmVsOiAzLFxuICAgIGFjY2VudENvbG9yOiAnI2YwOGM0YicsXG4gIH0sXG4gIGVuenltZV9zaGllbGRzOiB7XG4gICAgaWQ6ICdlbnp5bWVfc2hpZWxkcycsXG4gICAgbmFtZTogJ1RlbXBvcmFyeSBFbnp5bWUgU2hpZWxkcycsXG4gICAgYmFkZ2U6ICdTSElFTEQgKycsXG4gICAgZGVzY3JpcHRpb246XG4gICAgICAnRW56eW1lIFNoaWVsZHMgbGFzdCArMi41cyBsb25nZXIsIGNvc3QgbGVzcyBCaW8tRW5lcmd5LCBhbmQgYWN0aXZlbHkgemFwIGludmFkZXJzIGluc2lkZSB0aGUgZG9tZS4nLFxuICAgIG1heExldmVsOiAzLFxuICAgIGFjY2VudENvbG9yOiAnIzU2YzdiOCcsXG4gIH0sXG4gIHBlcHRpZGVfc3VyZ2U6IHtcbiAgICBpZDogJ3BlcHRpZGVfc3VyZ2UnLFxuICAgIG5hbWU6ICdBY2lkaWMgUGVwdGlkZSBTdXJnZScsXG4gICAgYmFkZ2U6ICdwSCArJyxcbiAgICBkZXNjcmlwdGlvbjpcbiAgICAgICdCYWxhbmNlIHBIIHN0YWJpbGl6ZXMgYmlvbWVzIGxvbmdlciBhbmQgcmFkaWF0ZXMgYW4gYWNpZGljIHB1bHNlIHRoYXQgd2Vha2VucyBuZWFyYnkgcGF0aG9nZW5zLicsXG4gICAgbWF4TGV2ZWw6IDMsXG4gICAgYWNjZW50Q29sb3I6ICcjZTI2YTVhJyxcbiAgfSxcbiAgZm9sbGljbGVfbnVyc2VyeToge1xuICAgIGlkOiAnZm9sbGljbGVfbnVyc2VyeScsXG4gICAgbmFtZTogJ0ZvbGxpY2xlIE51cnNlcnknLFxuICAgIGJhZGdlOiAnQklPICsnLFxuICAgIGRlc2NyaXB0aW9uOlxuICAgICAgJysxIG1heCBzZW50aW5lbCBjYXBhY2l0eSBwZXIgYmlvbWUgYW5kICsyMiUgcGFzc2l2ZSBCaW8tRW5lcmd5IGhhcnZlc3QgZnJvbSBoZWFsdGh5IGZsb3JhLicsXG4gICAgbWF4TGV2ZWw6IDMsXG4gICAgYWNjZW50Q29sb3I6ICcjZDRhNjQ4JyxcbiAgfSxcbn07XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXRSb3VuZENvbmZpZyhyb3VuZDogbnVtYmVyKTogUm91bmRDb25maWcge1xuICBpZiAocm91bmQgPD0gUk9VTkRTLmxlbmd0aCkge1xuICAgIHJldHVybiBST1VORFNbcm91bmQgLSAxXTtcbiAgfVxuICBjb25zdCBleHRyYSA9IHJvdW5kIC0gUk9VTkRTLmxlbmd0aDtcbiAgcmV0dXJuIHtcbiAgICByb3VuZCxcbiAgICB0aXRsZTogYEVuZGxlc3MgU3Rvcm0gJHtyb3VuZH1gLFxuICAgIGR1cmF0aW9uOiA0OCArIE1hdGgubWluKDEyLCBleHRyYSAqIDMpLFxuICAgIHNwYXduSW50ZXJ2YWw6IE1hdGgubWF4KDEuNCwgMi4yNSAtIGV4dHJhICogMC4xNCksXG4gICAgZnVuZ3VzV2VpZ2h0OiAwLjUsXG4gICAgaW52YWRlckhwU2NhbGU6IDEuNiArIGV4dHJhICogMC4yMixcbiAgICBpbnZhZGVyU3BlZWRTY2FsZTogMS4yOCArIGV4dHJhICogMC4wNSxcbiAgICB3ZWF0aGVyU2NoZWR1bGU6IFtcbiAgICAgIHsgYXQ6IDYsIHR5cGU6ICd3YXNoX3RpZGUnLCBkdXJhdGlvbjogMTEgfSxcbiAgICAgIHsgYXQ6IDIwLCB0eXBlOiAnaHVtaWRpdHlfZG93bnBvdXInLCBkdXJhdGlvbjogMTIgfSxcbiAgICAgIHsgYXQ6IDM1LCB0eXBlOiAndXZfaGVhdCcsIGR1cmF0aW9uOiAxMSB9LFxuICAgIF0sXG4gIH07XG59XG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICcuL2luZGV4LmpzJ1xuXG5leHBvcnQgeyBFdmVudEVtaXR0ZXIgfVxuZXhwb3J0IGRlZmF1bHQgRXZlbnRFbWl0dGVyXG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICdldmVudGVtaXR0ZXIzJztcbmltcG9ydCB0eXBlIHsgQWN0aW9uSWQsIEJpb21lSWQsIEdhbWVTbmFwc2hvdCwgVXBncmFkZUlkLCBXZWF0aGVyVHlwZSB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVFdmVudHMge1xuICBzbmFwc2hvdDogKHNuYXBzaG90OiBHYW1lU25hcHNob3QpID0+IHZvaWQ7XG4gICd1aTpzdGFydCc6ICgpID0+IHZvaWQ7XG4gICd1aTpyZXN0YXJ0JzogKCkgPT4gdm9pZDtcbiAgJ3VpOnRvZ2dsZS1wYXVzZSc6ICgpID0+IHZvaWQ7XG4gICd1aTpzZWxlY3QtYmlvbWUnOiAoYmlvbWVJZDogQmlvbWVJZCkgPT4gdm9pZDtcbiAgJ3VpOmFjdGlvbic6IChhY3Rpb246IEFjdGlvbklkLCBiaW9tZUlkPzogQmlvbWVJZCkgPT4gdm9pZDtcbiAgJ3VpOmNob29zZS11cGdyYWRlJzogKHVwZ3JhZGVJZDogVXBncmFkZUlkKSA9PiB2b2lkO1xuICAndWk6Y29udGludWUtZW5kbGVzcyc6ICgpID0+IHZvaWQ7XG4gICdzZng6cGxheSc6IChcbiAgICBrZXk6XG4gICAgICB8ICdkZXBsb3knXG4gICAgICB8ICdsaXBpZCdcbiAgICAgIHwgJ3BoJ1xuICAgICAgfCAnc2hpZWxkJ1xuICAgICAgfCAnYnJlYWNoJ1xuICAgICAgfCAnZGVmZWF0J1xuICAgICAgfCAnd2VhdGhlcidcbiAgICAgIHwgJ3JvdW5kX3dpbidcbiAgICAgIHwgJ2NsaWNrJyxcbiAgKSA9PiB2b2lkO1xuICAnd2VhdGhlcjpjaGFuZ2VkJzogKHdlYXRoZXI6IFdlYXRoZXJUeXBlKSA9PiB2b2lkO1xufVxuXG5leHBvcnQgY29uc3QgZ2FtZUV2ZW50cyA9IG5ldyBFdmVudEVtaXR0ZXI8R2FtZUV2ZW50cz4oKTtcbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5pbXBvcnQgeyBnYW1lRXZlbnRzIH0gZnJvbSAnLi9ldmVudHMnO1xuXG5jbGFzcyBGb3J0cmVzc0F1ZGlvIHtcbiAgcHJpdmF0ZSBtYW5hZ2VyOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgbG9hZGluZ1Byb21pc2U6IFByb21pc2U8dm9pZD4gfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5tYW5hZ2VyID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjM2LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjY1LFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdhY2lkX21hbnRsZV9mb3J0cmVzc19tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDU1LFxuICAgIH0pO1xuXG4gICAgZ2FtZUV2ZW50cy5vbignc2Z4OnBsYXknLCAoa2V5KSA9PiB7XG4gICAgICB0aGlzLnBsYXlTZngoa2V5KTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIudW5sb2NrKCk7XG4gICAgdm9pZCB0aGlzLmVuc3VyZUxvYWRlZCgpLnRoZW4oKCkgPT4ge1xuICAgICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5tYW5hZ2VyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM2LCBmYWRlTXM6IDYwMCB9KTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBhc3luYyBlbnN1cmVMb2FkZWQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKHRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgaWYgKCF0aGlzLmxvYWRpbmdQcm9taXNlKSB7XG4gICAgICB0aGlzLmxvYWRpbmdQcm9taXNlID0gdGhpcy5tYW5hZ2VyXG4gICAgICAgIC5sb2FkKHtcbiAgICAgICAgICBiZ206ICdhc3NldHMvYXVkaW8vYmdtX2Rlcm1hbF9wdWxzZS5tcDMnLFxuICAgICAgICAgIGRlcGxveTogJ2Fzc2V0cy9hdWRpby9zZnhfZGVwbG95LndhdicsXG4gICAgICAgICAgbGlwaWQ6ICdhc3NldHMvYXVkaW8vc2Z4X2xpcGlkLndhdicsXG4gICAgICAgICAgcGg6ICdhc3NldHMvYXVkaW8vc2Z4X3BoLndhdicsXG4gICAgICAgICAgc2hpZWxkOiAnYXNzZXRzL2F1ZGlvL3NmeF9zaGllbGQud2F2JyxcbiAgICAgICAgICBicmVhY2g6ICdhc3NldHMvYXVkaW8vc2Z4X2JyZWFjaC53YXYnLFxuICAgICAgICAgIGRlZmVhdDogJ2Fzc2V0cy9hdWRpby9zZnhfZGVmZWF0LndhdicsXG4gICAgICAgICAgd2VhdGhlcjogJ2Fzc2V0cy9hdWRpby9zZnhfd2VhdGhlci53YXYnLFxuICAgICAgICAgIHJvdW5kX3dpbjogJ2Fzc2V0cy9hdWRpby9zZnhfcm91bmRfd2luLndhdicsXG4gICAgICAgICAgY2xpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X2NsaWNrLndhdicsXG4gICAgICAgIH0pXG4gICAgICAgIC50aGVuKCgpID0+IHtcbiAgICAgICAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgICAgIH0pO1xuICAgIH1cbiAgICByZXR1cm4gdGhpcy5sb2FkaW5nUHJvbWlzZTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5U2Z4KGtleTogc3RyaW5nKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KGtleSwgeyBqaXR0ZXI6IDAuMDYgfSk7XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICB0aGlzLm1hbmFnZXIudW5sb2NrKCk7XG4gICAgdGhpcy5tYW5hZ2VyLnRvZ2dsZU11dGUoKTtcbiAgICByZXR1cm4gdGhpcy5tYW5hZ2VyLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIHB1YmxpYyBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1hbmFnZXIuaXNNdXRlZCgpO1xuICB9XG59XG5cbmV4cG9ydCBjb25zdCBmb3J0cmVzc0F1ZGlvID0gbmV3IEZvcnRyZXNzQXVkaW8oKTtcbiIsICJpbXBvcnQgeyBCSU9NRV9PUkRFUiwgVVBHUkFERVMsIFdFQVRIRVJfTUVUQSB9IGZyb20gJy4vY29uZmlnJztcbmltcG9ydCB7IGdhbWVFdmVudHMgfSBmcm9tICcuL2V2ZW50cyc7XG5pbXBvcnQgeyBmb3J0cmVzc0F1ZGlvIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgdHlwZSB7IEFjdGlvbklkLCBCaW9tZUlkLCBHYW1lU25hcHNob3QsIFVwZ3JhZGVJZCB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY2xhc3MgSHVkQ29udHJvbGxlciB7XG4gIHByaXZhdGUgaHVkVG9wOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRCb3R0b206IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIG1vZGFsVGl0bGU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIG1vZGFsVXBncmFkZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbW9kYWxFbmQ6IEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgZWxJbnRlZ3JpdHk6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsSW50ZWdyaXR5RmlsbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxFbmVyZ3k6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsSW5jb21lOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFNjb3JlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFdhdmVUaXRsZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxXYXZlVGltZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxXYXZlRmlsbDogSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBlbFdlYXRoZXJCYW5uZXI6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsV2VhdGhlckRvdDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxXZWF0aGVyTmFtZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxXZWF0aGVySGludDogSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBidG5QYXVzZTogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuTXV0ZTogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuU3RhcnQ6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0blJlc3RhcnQ6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bkVuZGxlc3M6IEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgdXBncmFkZUtpY2tlcjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdXBncmFkZUdyaWQ6IEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgZW5kS2lja2VyOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbmRIZWFkaW5nOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbmREZXNjOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbmRTY29yZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZW5kUmVwZWxsZWQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVuZFJvdW5kczogSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBiaW9tZUNhcmRzOiBSZWNvcmQ8QmlvbWVJZCwgSFRNTEJ1dHRvbkVsZW1lbnQ+O1xuICBwcml2YXRlIGFjdGlvbkJ1dHRvbnM6IFJlY29yZDxBY3Rpb25JZCwgSFRNTEJ1dHRvbkVsZW1lbnQ+O1xuICBwcml2YXRlIGFjdGlvbkNvc3RMYWJlbHM6IFJlY29yZDxBY3Rpb25JZCwgSFRNTEVsZW1lbnQ+O1xuXG4gIHByaXZhdGUgbGFzdFVwZ3JhZGVTaWduYXR1cmUgPSAnJztcbiAgcHJpdmF0ZSBsYXN0U2NyZWVuID0gJyc7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5odWRUb3AgPSB0aGlzLm11c3QoJ2h1ZC10b3AnKTtcbiAgICB0aGlzLmh1ZEJvdHRvbSA9IHRoaXMubXVzdCgnaHVkLWJvdHRvbScpO1xuICAgIHRoaXMubW9kYWxUaXRsZSA9IHRoaXMubXVzdCgnbW9kYWwtdGl0bGUnKTtcbiAgICB0aGlzLm1vZGFsVXBncmFkZSA9IHRoaXMubXVzdCgnbW9kYWwtdXBncmFkZScpO1xuICAgIHRoaXMubW9kYWxFbmQgPSB0aGlzLm11c3QoJ21vZGFsLWVuZCcpO1xuXG4gICAgdGhpcy5lbEludGVncml0eSA9IHRoaXMubXVzdCgnaHVkLWludGVncml0eScpO1xuICAgIHRoaXMuZWxJbnRlZ3JpdHlGaWxsID0gdGhpcy5tdXN0KCdodWQtaW50ZWdyaXR5LWZpbGwnKTtcbiAgICB0aGlzLmVsRW5lcmd5ID0gdGhpcy5tdXN0KCdodWQtZW5lcmd5Jyk7XG4gICAgdGhpcy5lbEluY29tZSA9IHRoaXMubXVzdCgnaHVkLWluY29tZScpO1xuICAgIHRoaXMuZWxTY29yZSA9IHRoaXMubXVzdCgnaHVkLXNjb3JlJyk7XG4gICAgdGhpcy5lbFdhdmVUaXRsZSA9IHRoaXMubXVzdCgnaHVkLXdhdmUtdGl0bGUnKTtcbiAgICB0aGlzLmVsV2F2ZVRpbWUgPSB0aGlzLm11c3QoJ2h1ZC13YXZlLXRpbWUnKTtcbiAgICB0aGlzLmVsV2F2ZUZpbGwgPSB0aGlzLm11c3QoJ2h1ZC13YXZlLWZpbGwnKTtcblxuICAgIHRoaXMuZWxXZWF0aGVyQmFubmVyID0gdGhpcy5tdXN0KCd3ZWF0aGVyLWJhbm5lcicpO1xuICAgIHRoaXMuZWxXZWF0aGVyRG90ID0gdGhpcy5tdXN0KCd3ZWF0aGVyLWRvdCcpO1xuICAgIHRoaXMuZWxXZWF0aGVyTmFtZSA9IHRoaXMubXVzdCgnd2VhdGhlci1uYW1lJyk7XG4gICAgdGhpcy5lbFdlYXRoZXJIaW50ID0gdGhpcy5tdXN0KCd3ZWF0aGVyLWhpbnQnKTtcblxuICAgIHRoaXMuYnRuUGF1c2UgPSB0aGlzLm11c3QoJ2J0bi1wYXVzZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuYnRuTXV0ZSA9IHRoaXMubXVzdCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmJ0blN0YXJ0ID0gdGhpcy5tdXN0KCdidG4tc3RhcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmJ0blJlc3RhcnQgPSB0aGlzLm11c3QoJ2J0bi1yZXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5idG5FbmRsZXNzID0gdGhpcy5tdXN0KCdidG4tZW5kbGVzcycpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgdGhpcy51cGdyYWRlS2lja2VyID0gdGhpcy5tdXN0KCd1cGdyYWRlLWtpY2tlcicpO1xuICAgIHRoaXMudXBncmFkZUdyaWQgPSB0aGlzLm11c3QoJ3VwZ3JhZGUtZ3JpZCcpO1xuXG4gICAgdGhpcy5lbmRLaWNrZXIgPSB0aGlzLm11c3QoJ2VuZC1raWNrZXInKTtcbiAgICB0aGlzLmVuZEhlYWRpbmcgPSB0aGlzLm11c3QoJ2VuZC1oZWFkaW5nJyk7XG4gICAgdGhpcy5lbmREZXNjID0gdGhpcy5tdXN0KCdlbmQtZGVzYycpO1xuICAgIHRoaXMuZW5kU2NvcmUgPSB0aGlzLm11c3QoJ2VuZC1zY29yZScpO1xuICAgIHRoaXMuZW5kUmVwZWxsZWQgPSB0aGlzLm11c3QoJ2VuZC1yZXBlbGxlZCcpO1xuICAgIHRoaXMuZW5kUm91bmRzID0gdGhpcy5tdXN0KCdlbmQtcm91bmRzJyk7XG5cbiAgICB0aGlzLmJpb21lQ2FyZHMgPSB7XG4gICAgICBmb3JlYXJtOiBkb2N1bWVudC5xdWVyeVNlbGVjdG9yKCcuYmlvbWUtY2FyZFtkYXRhLWJpb21lPVwiZm9yZWFybVwiXScpIGFzIEhUTUxCdXR0b25FbGVtZW50LFxuICAgICAgcGFsbTogZG9jdW1lbnQucXVlcnlTZWxlY3RvcignLmJpb21lLWNhcmRbZGF0YS1iaW9tZT1cInBhbG1cIl0nKSBhcyBIVE1MQnV0dG9uRWxlbWVudCxcbiAgICAgIHNjYWxwOiBkb2N1bWVudC5xdWVyeVNlbGVjdG9yKCcuYmlvbWUtY2FyZFtkYXRhLWJpb21lPVwic2NhbHBcIl0nKSBhcyBIVE1MQnV0dG9uRWxlbWVudCxcbiAgICB9O1xuXG4gICAgdGhpcy5hY3Rpb25CdXR0b25zID0ge1xuICAgICAgc2VudGluZWw6IHRoaXMubXVzdCgnYWN0LXNlbnRpbmVsJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQsXG4gICAgICBsaXBpZDogdGhpcy5tdXN0KCdhY3QtbGlwaWQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudCxcbiAgICAgIHBoOiB0aGlzLm11c3QoJ2FjdC1waCcpIGFzIEhUTUxCdXR0b25FbGVtZW50LFxuICAgICAgc2hpZWxkOiB0aGlzLm11c3QoJ2FjdC1zaGllbGQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudCxcbiAgICB9O1xuXG4gICAgdGhpcy5hY3Rpb25Db3N0TGFiZWxzID0ge1xuICAgICAgc2VudGluZWw6IHRoaXMubXVzdCgnY29zdC1zZW50aW5lbCcpLFxuICAgICAgbGlwaWQ6IHRoaXMubXVzdCgnY29zdC1saXBpZCcpLFxuICAgICAgcGg6IHRoaXMubXVzdCgnY29zdC1waCcpLFxuICAgICAgc2hpZWxkOiB0aGlzLm11c3QoJ2Nvc3Qtc2hpZWxkJyksXG4gICAgfTtcblxuICAgIHRoaXMuYWRhcHRDb250cm9sSGludCgpO1xuICAgIHRoaXMuYmluZEV2ZW50cygpO1xuICAgIHRoaXMuc3luY011dGVMYWJlbCgpO1xuXG4gICAgZ2FtZUV2ZW50cy5vbignc25hcHNob3QnLCAoc25hcCkgPT4gdGhpcy5yZW5kZXIoc25hcCkpO1xuICB9XG5cbiAgcHJpdmF0ZSBtdXN0KGlkOiBzdHJpbmcpOiBIVE1MRWxlbWVudCB7XG4gICAgY29uc3QgZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZChpZCk7XG4gICAgaWYgKCFlbCkgdGhyb3cgbmV3IEVycm9yKGBNaXNzaW5nIERPTSBlbGVtZW50ICMke2lkfWApO1xuICAgIHJldHVybiBlbDtcbiAgfVxuXG4gIHByaXZhdGUgYWRhcHRDb250cm9sSGludCgpOiB2b2lkIHtcbiAgICBjb25zdCBoaW50ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLWNvbnRyb2wtaGludCcpO1xuICAgIGlmICghaGludCkgcmV0dXJuO1xuICAgIGNvbnN0IGlzQ29hcnNlID0gd2luZG93Lm1hdGNoTWVkaWE/LignKHBvaW50ZXI6IGNvYXJzZSknKS5tYXRjaGVzO1xuICAgIGhpbnQudGV4dENvbnRlbnQgPSBpc0NvYXJzZVxuICAgICAgPyAnVGFwIGEgYmlvbWUgdG8gc2VsZWN0LCB0aGVuIHRhcCBhY3Rpb25zIGJlbG93IHRvIGRlZmVuZCdcbiAgICAgIDogJ0NsaWNrIGEgYmlvbWUgKG9yIFEgLyBXIC8gRSkgJiBkZXBsb3kgdHJlYXRtZW50cyAoMVx1MjAxMzQsIFNwYWNlIGZvciBTaGllbGQpJztcbiAgfVxuXG4gIHByaXZhdGUgYmluZEV2ZW50cygpOiB2b2lkIHtcbiAgICB0aGlzLmJ0blN0YXJ0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgZm9ydHJlc3NBdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgZ2FtZUV2ZW50cy5lbWl0KCdzZng6cGxheScsICdjbGljaycpO1xuICAgICAgZ2FtZUV2ZW50cy5lbWl0KCd1aTpzdGFydCcpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5SZXN0YXJ0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgZm9ydHJlc3NBdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgZ2FtZUV2ZW50cy5lbWl0KCdzZng6cGxheScsICdjbGljaycpO1xuICAgICAgZ2FtZUV2ZW50cy5lbWl0KCd1aTpyZXN0YXJ0Jyk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bkVuZGxlc3MuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBmb3J0cmVzc0F1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBnYW1lRXZlbnRzLmVtaXQoJ3NmeDpwbGF5JywgJ2NsaWNrJyk7XG4gICAgICBnYW1lRXZlbnRzLmVtaXQoJ3VpOmNvbnRpbnVlLWVuZGxlc3MnKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuUGF1c2UuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBmb3J0cmVzc0F1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBnYW1lRXZlbnRzLmVtaXQoJ3NmeDpwbGF5JywgJ2NsaWNrJyk7XG4gICAgICBnYW1lRXZlbnRzLmVtaXQoJ3VpOnRvZ2dsZS1wYXVzZScpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgZm9ydHJlc3NBdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLnN5bmNNdXRlTGFiZWwoKTtcbiAgICB9KTtcblxuICAgIGZvciAoY29uc3QgYmlvbWVJZCBvZiBCSU9NRV9PUkRFUikge1xuICAgICAgdGhpcy5iaW9tZUNhcmRzW2Jpb21lSWRdLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBmb3J0cmVzc0F1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIGdhbWVFdmVudHMuZW1pdCgnc2Z4OnBsYXknLCAnY2xpY2snKTtcbiAgICAgICAgZ2FtZUV2ZW50cy5lbWl0KCd1aTpzZWxlY3QtYmlvbWUnLCBiaW9tZUlkKTtcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIChPYmplY3Qua2V5cyh0aGlzLmFjdGlvbkJ1dHRvbnMpIGFzIEFjdGlvbklkW10pLmZvckVhY2goKGFjdGlvbikgPT4ge1xuICAgICAgdGhpcy5hY3Rpb25CdXR0b25zW2FjdGlvbl0uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGZvcnRyZXNzQXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgZ2FtZUV2ZW50cy5lbWl0KCd1aTphY3Rpb24nLCBhY3Rpb24pO1xuICAgICAgfSk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHN5bmNNdXRlTGFiZWwoKTogdm9pZCB7XG4gICAgdGhpcy5idG5NdXRlLnRleHRDb250ZW50ID0gZm9ydHJlc3NBdWRpby5pc011dGVkKCkgPyAnTXV0ZWQnIDogJ1NGWCBPbic7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlcihzbmFwOiBHYW1lU25hcHNob3QpOiB2b2lkIHtcbiAgICBjb25zdCBpblBsYXkgPSBzbmFwLnNjcmVlbiA9PT0gJ3BsYXlpbmcnIHx8IHNuYXAuc2NyZWVuID09PSAndXBncmFkZSc7XG4gICAgdGhpcy5odWRUb3AuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIWluUGxheSk7XG4gICAgdGhpcy5odWRCb3R0b20uY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIWluUGxheSk7XG5cbiAgICB0aGlzLm1vZGFsVGl0bGUuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgc25hcC5zY3JlZW4gIT09ICd0aXRsZScpO1xuICAgIHRoaXMubW9kYWxVcGdyYWRlLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHNuYXAuc2NyZWVuICE9PSAndXBncmFkZScpO1xuICAgIHRoaXMubW9kYWxFbmQuY2xhc3NMaXN0LnRvZ2dsZShcbiAgICAgICdoaWRkZW4nLFxuICAgICAgc25hcC5zY3JlZW4gIT09ICdnYW1lb3ZlcicgJiYgc25hcC5zY3JlZW4gIT09ICd2aWN0b3J5JyxcbiAgICApO1xuXG4gICAgLy8gVG9wIHN0YXRzXG4gICAgY29uc3QgaW50ZWdyaXR5UGN0ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCBNYXRoLnJvdW5kKHNuYXAuaW50ZWdyaXR5KSkpO1xuICAgIHRoaXMuZWxJbnRlZ3JpdHkudGV4dENvbnRlbnQgPSBgJHtpbnRlZ3JpdHlQY3R9JWA7XG4gICAgdGhpcy5lbEludGVncml0eS5jbGFzc05hbWUgPVxuICAgICAgJ2h1ZC12YWwgJyArIChpbnRlZ3JpdHlQY3QgPj0gNjAgPyAnZ29vZCcgOiBpbnRlZ3JpdHlQY3QgPj0gMzAgPyAnd2FybicgOiAnYmFkJyk7XG4gICAgdGhpcy5lbEludGVncml0eUZpbGwuc3R5bGUud2lkdGggPSBgJHtpbnRlZ3JpdHlQY3R9JWA7XG5cbiAgICB0aGlzLmVsRW5lcmd5LnRleHRDb250ZW50ID0gYCR7TWF0aC5mbG9vcihzbmFwLmJpb0VuZXJneSl9YDtcbiAgICB0aGlzLmVsSW5jb21lLnRleHRDb250ZW50ID0gYCske3NuYXAuYmlvSW5jb21lUGVyU2VjLnRvRml4ZWQoMSl9L3NgO1xuICAgIHRoaXMuZWxTY29yZS50ZXh0Q29udGVudCA9IGAke01hdGguZmxvb3Ioc25hcC5zY29yZSl9YDtcblxuICAgIGNvbnN0IHJlbWFpbmluZyA9IE1hdGgubWF4KDAsIE1hdGguY2VpbChzbmFwLnJvdW5kRHVyYXRpb24gLSBzbmFwLnJvdW5kRWxhcHNlZCkpO1xuICAgIGNvbnN0IG1pbnMgPSBNYXRoLmZsb29yKHJlbWFpbmluZyAvIDYwKTtcbiAgICBjb25zdCBzZWNzID0gcmVtYWluaW5nICUgNjA7XG4gICAgdGhpcy5lbFdhdmVUaXRsZS50ZXh0Q29udGVudCA9IHNuYXAuZW5kbGVzc1xuICAgICAgPyBgRW5kbGVzcyBSJHtzbmFwLnJvdW5kfWBcbiAgICAgIDogYFJvdW5kICR7c25hcC5yb3VuZH0gLyAke3NuYXAubWF4Um91bmRzfWA7XG4gICAgdGhpcy5lbFdhdmVUaW1lLnRleHRDb250ZW50ID0gYCR7bWluc306JHtzZWNzLnRvU3RyaW5nKCkucGFkU3RhcnQoMiwgJzAnKX1gO1xuICAgIGNvbnN0IHBjdCA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEwMCwgKHNuYXAucm91bmRFbGFwc2VkIC8gTWF0aC5tYXgoMSwgc25hcC5yb3VuZER1cmF0aW9uKSkgKiAxMDApKTtcbiAgICB0aGlzLmVsV2F2ZUZpbGwuc3R5bGUud2lkdGggPSBgJHtwY3R9JWA7XG5cbiAgICB0aGlzLmJ0blBhdXNlLnRleHRDb250ZW50ID0gc25hcC5wYXVzZWQgPyAnUmVzdW1lJyA6ICdQYXVzZSc7XG5cbiAgICAvLyBXZWF0aGVyIGJhbm5lclxuICAgIGNvbnN0IHNob3dXZWF0aGVyID0gc25hcC5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiBzbmFwLndlYXRoZXIudHlwZSAhPT0gJ2NsZWFyJztcbiAgICB0aGlzLmVsV2VhdGhlckJhbm5lci5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBzaG93V2VhdGhlcik7XG4gICAgaWYgKHNob3dXZWF0aGVyKSB7XG4gICAgICBjb25zdCBtZXRhID0gV0VBVEhFUl9NRVRBW3NuYXAud2VhdGhlci50eXBlXTtcbiAgICAgIHRoaXMuZWxXZWF0aGVyQmFubmVyLnN0eWxlLmJvcmRlckNvbG9yID0gbWV0YS5jb2xvcjtcbiAgICAgIHRoaXMuZWxXZWF0aGVyRG90LnN0eWxlLmJhY2tncm91bmRDb2xvciA9IG1ldGEuY29sb3I7XG4gICAgICB0aGlzLmVsV2VhdGhlckRvdC5zdHlsZS5jb2xvciA9IG1ldGEuY29sb3I7XG4gICAgICB0aGlzLmVsV2VhdGhlck5hbWUudGV4dENvbnRlbnQgPSBgJHttZXRhLmxhYmVsfSAoJHtNYXRoLmNlaWwoc25hcC53ZWF0aGVyLnJlbWFpbmluZyl9cylgO1xuICAgICAgdGhpcy5lbFdlYXRoZXJOYW1lLnN0eWxlLmNvbG9yID0gbWV0YS5jb2xvcjtcbiAgICAgIHRoaXMuZWxXZWF0aGVySGludC50ZXh0Q29udGVudCA9IG1ldGEuaGludDtcbiAgICB9XG5cbiAgICAvLyBCaW9tZSBjYXJkc1xuICAgIGZvciAoY29uc3QgYmlvbWVJZCBvZiBCSU9NRV9PUkRFUikge1xuICAgICAgY29uc3QgYiA9IHNuYXAuYmlvbWVzW2Jpb21lSWRdO1xuICAgICAgY29uc3QgY2FyZCA9IHRoaXMuYmlvbWVDYXJkc1tiaW9tZUlkXTtcbiAgICAgIGNhcmQuY2xhc3NMaXN0LnRvZ2dsZSgnc2VsZWN0ZWQnLCBzbmFwLnNlbGVjdGVkQmlvbWUgPT09IGJpb21lSWQpO1xuICAgICAgY2FyZC5jbGFzc0xpc3QudG9nZ2xlKCdkYW5nZXInLCBiLmFjaWRNYW50bGUgPCAzNSB8fCBiLmJyZWFjaEZsYXNoID4gMC4xNSk7XG5cbiAgICAgIGNvbnN0IHNlbnRFbCA9IGNhcmQucXVlcnlTZWxlY3RvcignW2RhdGEtZmllbGQ9XCJzZW50aW5lbHNcIl0nKTtcbiAgICAgIGlmIChzZW50RWwpIHtcbiAgICAgICAgc2VudEVsLnRleHRDb250ZW50ID1cbiAgICAgICAgICBiLmVuenltZVNoaWVsZFRpbWVyID4gMFxuICAgICAgICAgICAgPyBgU2hpZWxkICR7TWF0aC5jZWlsKGIuZW56eW1lU2hpZWxkVGltZXIpfXNgXG4gICAgICAgICAgICA6IGAke2Iuc2VudGluZWxDb3VudH0vJHtiLm1heFNlbnRpbmVsc30gRmxvcmFgO1xuICAgICAgfVxuXG4gICAgICBjb25zdCBwaEVsID0gY2FyZC5xdWVyeVNlbGVjdG9yKCdbZGF0YS1maWVsZD1cInBoXCJdJykgYXMgSFRNTEVsZW1lbnQgfCBudWxsO1xuICAgICAgaWYgKHBoRWwpIHtcbiAgICAgICAgcGhFbC50ZXh0Q29udGVudCA9IGIucGgudG9GaXhlZCgxKTtcbiAgICAgICAgY29uc3QgcGhHb29kID0gYi5waCA+PSA0LjUgJiYgYi5waCA8PSA1LjU7XG4gICAgICAgIGNvbnN0IHBoV2FybiA9IGIucGggPj0gNC4xICYmIGIucGggPD0gNi4xO1xuICAgICAgICBwaEVsLnN0eWxlLmNvbG9yID0gcGhHb29kID8gJyM3YmQ2N2MnIDogcGhXYXJuID8gJyNmNWI4NDEnIDogJyNmMDVhNjUnO1xuICAgICAgfVxuXG4gICAgICBjb25zdCBzZWJ1bVZhbCA9IE1hdGgucm91bmQoYi5zZWJ1bSk7XG4gICAgICBjb25zdCBmbG9yYVZhbCA9IE1hdGgucm91bmQoYi5mbG9yYSk7XG4gICAgICBjb25zdCBtYW50bGVWYWwgPSBNYXRoLnJvdW5kKGIuYWNpZE1hbnRsZSk7XG5cbiAgICAgIGNvbnN0IHNldE1ldHJpYyA9IChrZXk6IHN0cmluZywgdmFsOiBudW1iZXIpID0+IHtcbiAgICAgICAgY29uc3QgdkVsID0gY2FyZC5xdWVyeVNlbGVjdG9yKGBbZGF0YS1maWVsZD1cIiR7a2V5fVwiXWApIGFzIEhUTUxFbGVtZW50IHwgbnVsbDtcbiAgICAgICAgaWYgKHZFbCkgdkVsLnRleHRDb250ZW50ID0gYCR7dmFsfSVgO1xuICAgICAgICBjb25zdCBiYXJFbCA9IGNhcmQucXVlcnlTZWxlY3RvcihgW2RhdGEtYmFyPVwiJHtrZXl9XCJdYCkgYXMgSFRNTEVsZW1lbnQgfCBudWxsO1xuICAgICAgICBpZiAoYmFyRWwpIGJhckVsLnN0eWxlLndpZHRoID0gYCR7TWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCB2YWwpKX0lYDtcbiAgICAgIH07XG4gICAgICBzZXRNZXRyaWMoJ3NlYnVtJywgc2VidW1WYWwpO1xuICAgICAgc2V0TWV0cmljKCdmbG9yYScsIGZsb3JhVmFsKTtcbiAgICAgIHNldE1ldHJpYygnbWFudGxlJywgbWFudGxlVmFsKTtcbiAgICB9XG5cbiAgICAvLyBBY3Rpb24gYmFyXG4gICAgY29uc3Qgc2VsQmlvbWUgPSBzbmFwLmJpb21lc1tzbmFwLnNlbGVjdGVkQmlvbWVdO1xuICAgIGNvbnN0IHNlbnRpbmVsRnVsbCA9IHNlbEJpb21lLnNlbnRpbmVsQ291bnQgPj0gc2VsQmlvbWUubWF4U2VudGluZWxzO1xuXG4gICAgKE9iamVjdC5rZXlzKHRoaXMuYWN0aW9uQnV0dG9ucykgYXMgQWN0aW9uSWRbXSkuZm9yRWFjaCgoYWN0KSA9PiB7XG4gICAgICBjb25zdCBidG4gPSB0aGlzLmFjdGlvbkJ1dHRvbnNbYWN0XTtcbiAgICAgIGNvbnN0IGNvc3QgPSBzbmFwLmFjdGlvbkNvc3RzW2FjdF07XG4gICAgICBjb25zdCBjb3N0RWwgPSB0aGlzLmFjdGlvbkNvc3RMYWJlbHNbYWN0XTtcblxuICAgICAgaWYgKGFjdCA9PT0gJ3NoaWVsZCcgJiYgc25hcC5zaGllbGRDb29sZG93biA+IDAuMSkge1xuICAgICAgICBjb3N0RWwudGV4dENvbnRlbnQgPSBgJHtNYXRoLmNlaWwoc25hcC5zaGllbGRDb29sZG93bil9c2A7XG4gICAgICAgIGJ0bi5kaXNhYmxlZCA9IHRydWU7XG4gICAgICB9IGVsc2UgaWYgKGFjdCA9PT0gJ3NlbnRpbmVsJyAmJiBzZW50aW5lbEZ1bGwpIHtcbiAgICAgICAgY29zdEVsLnRleHRDb250ZW50ID0gJ0Z1bGwnO1xuICAgICAgICBidG4uZGlzYWJsZWQgPSB0cnVlO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY29zdEVsLnRleHRDb250ZW50ID0gYCR7Y29zdH0gQmlvYDtcbiAgICAgICAgYnRuLmRpc2FibGVkID0gc25hcC5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCBzbmFwLnBhdXNlZCB8fCBzbmFwLmJpb0VuZXJneSA8IGNvc3Q7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICAvLyBCZXR3ZWVuLXJvdW5kIHVwZ3JhZGVzIG1vZGFsXG4gICAgaWYgKHNuYXAuc2NyZWVuID09PSAndXBncmFkZScpIHtcbiAgICAgIGNvbnN0IHNpZyA9IGAke3NuYXAucm91bmR9OiR7c25hcC51cGdyYWRlQ2hvaWNlcy5qb2luKCcsJyl9YDtcbiAgICAgIGlmIChzaWcgIT09IHRoaXMubGFzdFVwZ3JhZGVTaWduYXR1cmUpIHtcbiAgICAgICAgdGhpcy5sYXN0VXBncmFkZVNpZ25hdHVyZSA9IHNpZztcbiAgICAgICAgdGhpcy51cGdyYWRlS2lja2VyLnRleHRDb250ZW50ID0gYFJvdW5kICR7c25hcC5yb3VuZH0gU3Vydml2ZWQhYDtcbiAgICAgICAgdGhpcy5yZW5kZXJVcGdyYWRlQ2FyZHMoc25hcCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gRW5kIG1vZGFsXG4gICAgaWYgKChzbmFwLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJyB8fCBzbmFwLnNjcmVlbiA9PT0gJ3ZpY3RvcnknKSAmJiBzbmFwLnNjcmVlbiAhPT0gdGhpcy5sYXN0U2NyZWVuKSB7XG4gICAgICBjb25zdCB3b24gPSBzbmFwLnNjcmVlbiA9PT0gJ3ZpY3RvcnknO1xuICAgICAgdGhpcy5lbmRLaWNrZXIudGV4dENvbnRlbnQgPSB3b24gPyAnTGl2aW5nIEFybW9yIFNlY3VyZWQnIDogJ0FjaWQgTWFudGxlIENvbGxhcHNlZCc7XG4gICAgICB0aGlzLmVuZEhlYWRpbmcuaW5uZXJIVE1MID0gd29uXG4gICAgICAgID8gJ0ZvcnRyZXNzIDxzcGFuPlRocml2aW5nITwvc3Bhbj4nXG4gICAgICAgIDogJ0JhcnJpZXIgPHNwYW4+QnJlYWNoZWQ8L3NwYW4+JztcbiAgICAgIHRoaXMuZW5kRGVzYy50ZXh0Q29udGVudCA9IHdvblxuICAgICAgICA/ICdZb3VyIFN0YXBoeWxvY29jY3VzIGVwaWRlcm1pZGlzIHNlbnRpbmVscywgZ29sZGVuIGxpcGlkIGJhcnJpZXIsIGFuZCBiYWxhbmNlZCBwSCByZXBlbGxlZCBldmVyeSBzdG9ybSBhY3Jvc3MgRm9yZWFybSwgUGFsbSwgYW5kIFNjYWxwISdcbiAgICAgICAgOiAnSGFyc2ggd2VhdGhlciBzaGlmdHMgYW5kIGludmFkaW5nIHBhdGhvZ2VucyBzdHJpcHBlZCB0aGUgYWNpZCBtYW50bGUuIEtlZXAgcEggbmVhciA1LjAgYW5kIHNoaWVsZCBhZ2FpbnN0IENoZW1pY2FsIFdhc2ggVGlkZXMhJztcbiAgICAgIHRoaXMuZW5kU2NvcmUudGV4dENvbnRlbnQgPSBgJHtNYXRoLmZsb29yKHNuYXAuc2NvcmUpfWA7XG4gICAgICB0aGlzLmVuZFJlcGVsbGVkLnRleHRDb250ZW50ID0gYCR7c25hcC5pbnZhZGVyc1JlcGVsbGVkfWA7XG4gICAgICB0aGlzLmVuZFJvdW5kcy50ZXh0Q29udGVudCA9IGAke3dvbiA/IHNuYXAucm91bmQgOiBNYXRoLm1heCgwLCBzbmFwLnJvdW5kIC0gMSl9YDtcbiAgICAgIHRoaXMuYnRuRW5kbGVzcy5zdHlsZS5kaXNwbGF5ID0gd29uID8gJ2lubGluZS1ibG9jaycgOiAnbm9uZSc7XG4gICAgfVxuXG4gICAgdGhpcy5sYXN0U2NyZWVuID0gc25hcC5zY3JlZW47XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclVwZ3JhZGVDYXJkcyhzbmFwOiBHYW1lU25hcHNob3QpOiB2b2lkIHtcbiAgICB0aGlzLnVwZ3JhZGVHcmlkLmlubmVySFRNTCA9ICcnO1xuICAgIHNuYXAudXBncmFkZUNob2ljZXMuZm9yRWFjaCgodWlkOiBVcGdyYWRlSWQpID0+IHtcbiAgICAgIGNvbnN0IGRlZiA9IFVQR1JBREVTW3VpZF07XG4gICAgICBjb25zdCBjdXJMdiA9IHNuYXAudXBncmFkZXNbdWlkXTtcbiAgICAgIGNvbnN0IGNhcmQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGNhcmQudHlwZSA9ICdidXR0b24nO1xuICAgICAgY2FyZC5jbGFzc05hbWUgPSAndXBncmFkZS1jYXJkJztcbiAgICAgIGNhcmQuaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2PlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwidXBncmFkZS1iYWRnZVwiIHN0eWxlPVwiY29sb3I6JHtkZWYuYWNjZW50Q29sb3J9O1wiPiR7ZGVmLmJhZGdlfSAmbWlkZG90OyBMViAke2N1ckx2ICsgMX0vJHtkZWYubWF4TGV2ZWx9PC9zcGFuPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ1cGdyYWRlLW5hbWVcIiBzdHlsZT1cIm1hcmdpbi10b3A6NnB4O1wiPiR7ZGVmLm5hbWV9PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInVwZ3JhZGUtZGVzY1wiIHN0eWxlPVwibWFyZ2luLXRvcDo0cHg7XCI+JHtkZWYuZGVzY3JpcHRpb259PC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwidXBncmFkZS1jdGFcIj5TZWxlY3QgQWRhcHRhdGlvbiAmcmFycjs8L2Rpdj5cbiAgICAgIGA7XG4gICAgICBjYXJkLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBmb3J0cmVzc0F1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIGdhbWVFdmVudHMuZW1pdCgnc2Z4OnBsYXknLCAnY2xpY2snKTtcbiAgICAgICAgZ2FtZUV2ZW50cy5lbWl0KCd1aTpjaG9vc2UtdXBncmFkZScsIHVpZCk7XG4gICAgICB9KTtcbiAgICAgIHRoaXMudXBncmFkZUdyaWQuYXBwZW5kQ2hpbGQoY2FyZCk7XG4gICAgfSk7XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FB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QU8sT0FBTztBQUFBLE1BQ1osT0FBTyxNQUFNLFlBQVk7QUFBQSxNQUN6QixJQUFJLFNBQWlCO0FBQ25CLGNBQU0sSUFBSSxPQUFPO0FBQUEsTUFDbkI7QUFBQSxNQUNBLFFBQVE7QUFDTixjQUFNLE1BQU07QUFBQSxNQUNkO0FBQUEsTUFDQSxTQUFTO0FBQ1AsY0FBTSxPQUFPO0FBQUEsTUFDZjtBQUFBLE1BQ0EsWUFBWTtBQUNWLGNBQU0sVUFBVTtBQUFBLE1BQ2xCO0FBQUEsTUFDQSxjQUFjO0FBQ1osY0FBTSxZQUFZO0FBQUEsTUFDcEI7QUFBQSxNQUNBLFlBQVksSUFBYTtBQUN2QixjQUFNLFlBQVksRUFBRTtBQUFBLE1BQ3RCO0FBQUEsTUFDQSxjQUFjLFFBQWtCLFNBQW1CO0FBQ2pELGVBQU8sTUFBTSxjQUFjLFFBQVEsT0FBTztBQUFBLE1BQzVDO0FBQUEsTUFDQSxjQUFjLElBQWU7QUFDM0IsY0FBTSxjQUFjLEVBQUU7QUFBQSxNQUN4QjtBQUFBLE1BQ0Esa0JBQWtCO0FBQ2hCLGNBQU0sZ0JBQWdCO0FBQUEsTUFDeEI7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUVBLE9BQUssS0FBSzsiLAogICJuYW1lcyI6IFsiRXZlbnRFbWl0dGVyIiwgImltcG9ydF9waGFzZXIiLCAiRXZlbnRFbWl0dGVyIiwgIlBoYXNlciIsICJiIiwgIlBoYXNlciJdCn0K
