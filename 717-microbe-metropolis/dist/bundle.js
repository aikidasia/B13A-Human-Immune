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

  // ../tmp/pf-build-phaser-shim-AY4jLM/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-AY4jLM/phaser-global-shim.cjs"(exports, module) {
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

  // src/scenes/MetropolisScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/config.ts
  var WORLD_W = 1280;
  var WORLD_H = 760;
  var LAGOON_CX = 640;
  var LAGOON_CY = 385;
  var TRENCH_RX = 515;
  var TRENCH_RY = 258;
  var TRENCH_SEGMENTS = 8;
  var MAX_DAYS = 7;
  var DAY_DURATION_SEC = 28;
  var MUCUS_SURGE_COST = 30;
  var MUCUS_SURGE_DURATION = 5.5;
  var FIBER_CONFIG = {
    greens: {
      label: "Leafy Greens",
      cost: 12,
      frame: 0,
      preferredBy: "bifido",
      fiberValue: 20,
      scfaYield: 10,
      sugarBuffer: 4,
      color: 5104848
    },
    roots: {
      label: "Root Prebiotics",
      cost: 14,
      frame: 1,
      preferredBy: "lacto",
      fiberValue: 22,
      scfaYield: 13,
      sugarBuffer: 14,
      color: 16765286
    },
    berries: {
      label: "Berry Polyphenols",
      cost: 16,
      frame: 2,
      preferredBy: "akker",
      fiberValue: 18,
      scfaYield: 12,
      sugarBuffer: 8,
      color: 13073919
    }
  };
  var HUB_CONFIG = {
    bifido: {
      name: "Bifido Bloom",
      shortDesc: "Repairs mucus trench fast \xB7 Loves Leafy Greens",
      buildCost: 30,
      upgradeCosts: [45, 75],
      spriteKey: "microbe_bifido",
      accentColor: 5104848,
      preferredFiber: "greens",
      mucusPerSec: 1.5,
      scfaPerSec: 0.7,
      immuneBonus: 0
    },
    lacto: {
      name: "Lacto Spire",
      shortDesc: "High SCFA mood & calms sugar \xB7 Loves Roots",
      buildCost: 35,
      upgradeCosts: [50, 80],
      spriteKey: "microbe_lacto",
      accentColor: 16765286,
      preferredFiber: "roots",
      mucusPerSec: 0.5,
      scfaPerSec: 1.5,
      immuneBonus: 0
    },
    akker: {
      name: "Akkermansia Reef",
      shortDesc: "Trains Immune Patrols \xB7 Loves Berry Polyphenols",
      buildCost: 40,
      upgradeCosts: [55, 85],
      spriteKey: "microbe_akker",
      accentColor: 13073919,
      preferredFiber: "berries",
      mucusPerSec: 0.9,
      scfaPerSec: 0.9,
      immuneBonus: 2
    }
  };
  var CORAL_PADS = [
    { x: 430, y: 270 },
    { x: 640, y: 230 },
    { x: 850, y: 270 },
    { x: 430, y: 500 },
    { x: 640, y: 540 },
    { x: 850, y: 500 }
  ];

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
    bgm_reef: "assets/audio/bgm_reef.mp3",
    fiber_drop: "assets/audio/sfx_fiber_drop.wav",
    microbe_bounce: "assets/audio/sfx_microbe_bounce.wav",
    mucus_surge: "assets/audio/sfx_mucus_surge.wav",
    pathogen_alert: "assets/audio/sfx_pathogen_alert.wav",
    hub_build: "assets/audio/sfx_hub_build.wav",
    zap_pop: "assets/audio/sfx_zap_pop.wav",
    ui_click: "assets/audio/sfx_ui_click.wav",
    sugar_crash: "assets/audio/sfx_sugar_crash.wav"
  };
  var SoundController = class {
    audio;
    loaded = false;
    loadingPromise = null;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.62,
        muteStorageKey: "microbe_metropolis_muted",
        defaultSfxMinGapMs: 55
      });
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (!this.loadingPromise) {
        this.loadingPromise = this.audio.load(TRACKS).then(() => {
          this.loaded = true;
          if (!this.bgmStarted) {
            this.bgmStarted = true;
            this.audio.playBgm("bgm_reef", { loop: true, fadeMs: 600 });
          }
        }).catch(() => {
        });
      } else if (this.loaded && !this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm_reef", { loop: true, fadeMs: 400 });
      }
    }
    playSfx(key, opts) {
      if (!this.loaded) return;
      this.audio.playSfx(key, {
        volume: opts?.volume ?? 0.85,
        jitter: opts?.jitter ?? 0.08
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
  var sound = new SoundController();

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/events.ts
  var gameBus = new eventemitter3_default();

  // src/scenes/MetropolisScene.ts
  var MetropolisScene = class extends import_phaser.default.Scene {
    screen = "title";
    paused = false;
    speedMultiplier = 1;
    selectedFiber = "greens";
    // Core sim numbers
    day = 1;
    dayElapsed = 0;
    scfa = 45;
    totalScfa = 45;
    energy = 70;
    maxEnergy = 100;
    fiberSupply = 68;
    sugarLoad = 8;
    trenchSegments = [];
    pathogensCleared = 0;
    outcomeReason = "";
    // Dynamic event timers
    mucusSurgeTimer = 0;
    sugarCrashTimer = 0;
    junkShiftTimer = 0;
    junkShiftTriggeredForDay = 0;
    sugarSpawnTimer = 2.5;
    pathogenSpawnTimer = 4.5;
    famineDecayTimer = 0;
    simTime = 0;
    hudEmitAccum = 0;
    nextEntityId = 1;
    // Persistent lifetime records synced from main.ts
    bestDay = 1;
    bestScfa = 0;
    onRecordUpdated;
    // World graphics & entity collections
    bgImage;
    currentGraphics;
    trenchGraphics;
    hazeOverlay;
    hubStates = [];
    hubVisuals = [];
    microbes = [];
    immuneCells = [];
    pathogens = [];
    fibers = [];
    sugars = [];
    surgeOrbs = [];
    sparkles = [];
    floatLabels = [];
    resizeHandler;
    constructor() {
      super("MetropolisScene");
    }
    preload() {
      this.load.image("gut_reef_bg", "assets/backgrounds/gut_reef_bg.png");
      this.load.image("microbe_bifido", "assets/sprites/microbe_bifido.png");
      this.load.image("microbe_lacto", "assets/sprites/microbe_lacto.png");
      this.load.image("microbe_akker", "assets/sprites/microbe_akker.png");
      this.load.image("immune_cell", "assets/sprites/immune_cell.png");
      this.load.image("pathogen", "assets/sprites/pathogen.png");
      this.load.image("hub_coral", "assets/sprites/hub_coral.png");
      this.load.spritesheet("diet_items", "assets/sprites/diet_items_4x1.png", {
        frameWidth: 512,
        frameHeight: 512
      });
    }
    create() {
      this.ensureSparkleTexture();
      this.resetCollections();
      this.bgImage = this.add.image(LAGOON_CX, LAGOON_CY, "gut_reef_bg").setDepth(0);
      this.bgImage.setDisplaySize(WORLD_W + 40, WORLD_H + 40);
      this.currentGraphics = this.add.graphics().setDepth(2);
      this.trenchGraphics = this.add.graphics().setDepth(4);
      this.hazeOverlay = this.add.rectangle(LAGOON_CX, LAGOON_CY, WORLD_W + 80, WORLD_H + 80, 10166822, 0).setDepth(25);
      this.createCoralPads();
      this.initializeRunState("title");
      this.input.on("pointerdown", (pointer) => {
        if (this.screen !== "playing" || this.paused) return;
        sound.unlockAndStartBgm();
        const wx = pointer.worldX;
        const wy = pointer.worldY;
        this.handleLagoonTap(wx, wy);
      });
      this.bindBusEvents();
      this.updateCameraLayout(this.scale.width, this.scale.height);
      this.resizeHandler = (gameSize) => {
        this.updateCameraLayout(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.resizeHandler);
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
        }
        this.unbindBusEvents();
      });
      this.emitHudSnapshot();
    }
    ensureSparkleTexture() {
      if (this.textures.exists("sparkle_dot")) return;
      const canvasTex = this.textures.createCanvas("sparkle_dot", 32, 32);
      if (!canvasTex) return;
      const ctx = canvasTex.getContext();
      ctx.clearRect(0, 0, 32, 32);
      const grad = ctx.createRadialGradient(16, 16, 1, 16, 16, 15);
      grad.addColorStop(0, "rgba(255,255,255,1)");
      grad.addColorStop(0.45, "rgba(255,255,255,0.85)");
      grad.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(16, 16, 15, 0, Math.PI * 2);
      ctx.fill();
      canvasTex.refresh();
    }
    resetCollections() {
      this.microbes = [];
      this.immuneCells = [];
      this.pathogens = [];
      this.fibers = [];
      this.sugars = [];
      this.surgeOrbs = [];
      this.sparkles = [];
      this.floatLabels = [];
      this.hubStates = [];
      this.hubVisuals = [];
    }
    clearDynamicEntities() {
      for (const m of this.microbes) m.sprite.destroy();
      for (const ic of this.immuneCells) ic.sprite.destroy();
      for (const p of this.pathogens) p.sprite.destroy();
      for (const f of this.fibers) f.sprite.destroy();
      for (const s of this.sugars) s.sprite.destroy();
      for (const o of this.surgeOrbs) o.sprite.destroy();
      for (const sp of this.sparkles) sp.sprite.destroy();
      for (const fl of this.floatLabels) fl.text.destroy();
      this.microbes = [];
      this.immuneCells = [];
      this.pathogens = [];
      this.fibers = [];
      this.sugars = [];
      this.surgeOrbs = [];
      this.sparkles = [];
      this.floatLabels = [];
    }
    createCoralPads() {
      CORAL_PADS.forEach((pad, idx) => {
        const aura = this.add.circle(pad.x, pad.y, 64, 5104848, 0.08).setDepth(5);
        const padRing = this.add.circle(pad.x, pad.y, 46, 2364721, 0.32).setStrokeStyle(3, 16765363, 0.7).setDepth(6);
        const plusText = this.add.text(pad.x, pad.y, "+", {
          fontFamily: '"Lilita One", sans-serif',
          fontSize: "30px",
          color: "#fff6ec"
        }).setOrigin(0.5).setDepth(7);
        const levelText = this.add.text(pad.x, pad.y + 46, "", {
          fontFamily: '"Lilita One", sans-serif',
          fontSize: "15px",
          color: "#ffd166",
          stroke: "#241531",
          strokeThickness: 4
        }).setOrigin(0.5).setDepth(12);
        const hitZone = this.add.zone(pad.x, pad.y, 96, 96).setInteractive({ useHandCursor: true }).setDepth(14);
        hitZone.on("pointerdown", (_pointer, _lx, _ly, event) => {
          if (this.screen !== "playing" || this.paused) return;
          event.stopPropagation();
          sound.unlockAndStartBgm();
          sound.playSfx("ui_click", { volume: 0.65 });
          gameBus.emit("padSelected", { ...this.hubStates[idx] }, Math.floor(this.scfa));
        });
        this.hubStates.push({
          padIndex: idx,
          kind: null,
          level: 0,
          x: pad.x,
          y: pad.y
        });
        this.hubVisuals.push({
          padIndex: idx,
          padRing,
          plusText,
          sprite: null,
          levelText,
          aura,
          hitZone
        });
      });
    }
    initializeRunState(targetScreen) {
      this.clearDynamicEntities();
      this.screen = targetScreen;
      this.paused = false;
      this.speedMultiplier = 1;
      this.selectedFiber = "greens";
      this.day = 1;
      this.dayElapsed = 0;
      this.scfa = 45;
      this.totalScfa = 45;
      this.energy = 72;
      this.fiberSupply = 68;
      this.sugarLoad = 8;
      this.pathogensCleared = 0;
      this.outcomeReason = "";
      this.mucusSurgeTimer = 0;
      this.sugarCrashTimer = 0;
      this.junkShiftTimer = 0;
      this.junkShiftTriggeredForDay = 0;
      this.sugarSpawnTimer = 2.8;
      this.pathogenSpawnTimer = 4.5;
      this.famineDecayTimer = 0;
      this.trenchSegments = new Array(TRENCH_SEGMENTS).fill(88);
      for (let i = 0; i < this.hubStates.length; i++) {
        this.hubStates[i].kind = null;
        this.hubStates[i].level = 0;
        const vis = this.hubVisuals[i];
        if (vis.sprite) {
          vis.sprite.destroy();
          vis.sprite = null;
        }
        vis.plusText.setVisible(true);
        vis.levelText.setText("");
        vis.padRing.setStrokeStyle(3, 16765363, 0.7);
        vis.aura.setFillStyle(5104848, 0.08);
      }
      this.applyHubBuild(0, "bifido", true);
      this.applyHubBuild(2, "lacto", true);
      this.syncImmuneCells();
      this.spawnFiberToken("greens", 520, 355);
      this.spawnFiberToken("roots", 760, 385);
      this.drawLumenCurrents();
      this.drawMucusTrench();
      this.emitHudSnapshot();
    }
    bindBusEvents() {
      gameBus.on("requestStart", this.handleStart, this);
      gameBus.on("requestRestart", this.handleRestart, this);
      gameBus.on("requestSelectFiber", this.handleSelectFiber, this);
      gameBus.on("requestQuickDrop", this.handleQuickDrop, this);
      gameBus.on("requestMucusSurge", this.handleMucusSurge, this);
      gameBus.on("requestBuildHub", this.handleBuildHub, this);
      gameBus.on("requestUpgradeHub", this.handleUpgradeHub, this);
      gameBus.on("requestTogglePause", this.handleTogglePause, this);
      gameBus.on("requestToggleSpeed", this.handleToggleSpeed, this);
      gameBus.on("requestToggleMute", this.handleToggleMute, this);
    }
    unbindBusEvents() {
      gameBus.off("requestStart", this.handleStart, this);
      gameBus.off("requestRestart", this.handleRestart, this);
      gameBus.off("requestSelectFiber", this.handleSelectFiber, this);
      gameBus.off("requestQuickDrop", this.handleQuickDrop, this);
      gameBus.off("requestMucusSurge", this.handleMucusSurge, this);
      gameBus.off("requestBuildHub", this.handleBuildHub, this);
      gameBus.off("requestUpgradeHub", this.handleUpgradeHub, this);
      gameBus.off("requestTogglePause", this.handleTogglePause, this);
      gameBus.off("requestToggleSpeed", this.handleToggleSpeed, this);
      gameBus.off("requestToggleMute", this.handleToggleMute, this);
    }
    startGame() {
      this.handleStart();
    }
    restartGame() {
      this.handleRestart();
    }
    setPaused(val) {
      this.paused = val;
      this.emitHudSnapshot();
    }
    handleStart() {
      sound.unlockAndStartBgm();
      sound.playSfx("hub_build", { volume: 0.7 });
      this.initializeRunState("playing");
    }
    handleRestart() {
      sound.unlockAndStartBgm();
      sound.playSfx("ui_click", { volume: 0.7 });
      gameBus.emit("closePadModal");
      this.initializeRunState("playing");
    }
    handleSelectFiber(kind) {
      this.selectedFiber = kind;
      sound.playSfx("ui_click", { volume: 0.55 });
      this.emitHudSnapshot();
    }
    handleQuickDrop(kind) {
      this.selectedFiber = kind;
      if (this.screen !== "playing" || this.paused) return;
      const matchingHub = this.hubStates.find((h) => h.kind === FIBER_CONFIG[kind].preferredBy);
      const baseX = matchingHub ? matchingHub.x : LAGOON_CX;
      const baseY = matchingHub ? matchingHub.y : LAGOON_CY;
      const angle = Math.random() * Math.PI * 2;
      const dist = 55 + Math.random() * 45;
      this.deployFiber(kind, baseX + Math.cos(angle) * dist, baseY + Math.sin(angle) * dist);
    }
    handleMucusSurge() {
      this.triggerMucusSurge();
    }
    handleBuildHub(padIndex, kind) {
      this.buildOrUpgradeHub(padIndex, kind);
    }
    handleUpgradeHub(padIndex) {
      this.buildOrUpgradeHub(padIndex);
    }
    handleTogglePause() {
      if (this.screen !== "playing") return;
      this.paused = !this.paused;
      sound.playSfx("ui_click", { volume: 0.55 });
      this.emitHudSnapshot();
    }
    handleToggleSpeed() {
      if (this.screen !== "playing") return;
      this.speedMultiplier = this.speedMultiplier === 1 ? 2 : 1;
      sound.playSfx("ui_click", { volume: 0.55 });
      this.emitHudSnapshot();
    }
    handleToggleMute() {
      sound.toggleMute();
      this.emitHudSnapshot();
    }
    updateCameraLayout(viewW, viewH) {
      const cam = this.cameras.main;
      if (!cam) return;
      cam.setViewport(0, 0, viewW, viewH);
      const zoomX = viewW / WORLD_W;
      const zoomY = viewH / WORLD_H;
      const zoom = Math.max(0.32, Math.min(zoomX, zoomY) * 1.02);
      cam.setZoom(zoom);
      cam.centerOn(LAGOON_CX, LAGOON_CY);
    }
    // ===== PLAYER ACTIONS =====
    handleLagoonTap(wx, wy) {
      for (let i = this.pathogens.length - 1; i >= 0; i--) {
        const p = this.pathogens[i];
        if (import_phaser.default.Math.Distance.Between(wx, wy, p.x, p.y) < 42) {
          this.damagePathogen(p, 24);
          sound.playSfx("zap_pop", { volume: 0.75 });
          this.spawnSparkleBurst(p.x, p.y, 6551522, 7);
          return;
        }
      }
      for (let i = this.sugars.length - 1; i >= 0; i--) {
        const s = this.sugars[i];
        if (import_phaser.default.Math.Distance.Between(wx, wy, s.x, s.y) < 42) {
          this.spawnSparkleBurst(s.x, s.y, 16748459, 9);
          this.spawnFloatingLabel(s.x, s.y - 10, "Sugar Cleared! +3 SCFA", "#7ef9e8");
          s.sprite.destroy();
          this.sugars.splice(i, 1);
          this.scfa += 3;
          this.totalScfa += 3;
          this.sugarLoad = Math.max(0, this.sugarLoad - 5);
          sound.playSfx("zap_pop", { volume: 0.7 });
          this.emitHudSnapshot();
          return;
        }
      }
      const nx = (wx - LAGOON_CX) / (TRENCH_RX - 25);
      const ny = (wy - LAGOON_CY) / (TRENCH_RY - 25);
      if (nx * nx + ny * ny <= 1.05) {
        this.deployFiber(this.selectedFiber, wx, wy);
      }
    }
    deployFiber(kind = this.selectedFiber, x, y) {
      if (this.screen !== "playing") return false;
      const cfg = FIBER_CONFIG[kind];
      if (this.energy < cfg.cost) {
        this.spawnFloatingLabel(x ?? LAGOON_CX, y ?? LAGOON_CY, "Low Energy!", "#ff8fab");
        return false;
      }
      const tx = import_phaser.default.Math.Clamp(x ?? LAGOON_CX + (Math.random() - 0.5) * 260, LAGOON_CX - 390, LAGOON_CX + 390);
      const ty = import_phaser.default.Math.Clamp(y ?? LAGOON_CY + (Math.random() - 0.5) * 160, LAGOON_CY - 190, LAGOON_CY + 190);
      this.energy = Math.max(0, this.energy - cfg.cost);
      this.fiberSupply = Math.min(100, this.fiberSupply + cfg.fiberValue * 0.55);
      this.sugarLoad = Math.max(0, this.sugarLoad - cfg.sugarBuffer * 0.65);
      this.spawnFiberToken(kind, tx, ty);
      this.spawnSparkleBurst(tx, ty, cfg.color, 6);
      sound.playSfx("fiber_drop", { volume: 0.78 });
      this.emitHudSnapshot();
      return true;
    }
    triggerMucusSurge() {
      if (this.screen !== "playing") return false;
      if (this.scfa < MUCUS_SURGE_COST) {
        this.spawnFloatingLabel(LAGOON_CX, LAGOON_CY - 40, "Need 30 SCFA!", "#ffd166");
        return false;
      }
      this.scfa -= MUCUS_SURGE_COST;
      this.mucusSurgeTimer = MUCUS_SURGE_DURATION;
      this.sugarLoad = Math.max(0, this.sugarLoad - 14);
      sound.playSfx("mucus_surge", { volume: 0.9 });
      for (let i = 0; i < 20; i++) {
        const angle = i / 20 * Math.PI * 2;
        const ox = LAGOON_CX + Math.cos(angle) * TRENCH_RX;
        const oy = LAGOON_CY + Math.sin(angle) * TRENCH_RY;
        const orb = this.add.circle(ox, oy, 11, 8321512, 0.92).setDepth(13);
        this.surgeOrbs.push({
          angle,
          speed: 1.45,
          sprite: orb,
          life: MUCUS_SURGE_DURATION
        });
      }
      for (let i = 0; i < this.trenchSegments.length; i++) {
        this.trenchSegments[i] = Math.min(100, this.trenchSegments[i] + 22);
      }
      for (let i = this.pathogens.length - 1; i >= 0; i--) {
        const p = this.pathogens[i];
        const ang = Math.atan2(p.y - LAGOON_CY, p.x - LAGOON_CX);
        p.x += Math.cos(ang) * 55;
        p.y += Math.sin(ang) * 40;
        this.damagePathogen(p, 18);
      }
      this.spawnFloatingLabel(LAGOON_CX, LAGOON_CY - 70, "MUCUS SURGE!", "#63f7e2");
      this.emitHudSnapshot();
      return true;
    }
    buildOrUpgradeHub(padIndex, kind) {
      if (this.screen !== "playing") return false;
      const hub = this.hubStates[padIndex];
      if (!hub) return false;
      if (!hub.kind) {
        if (!kind) return false;
        const cost = HUB_CONFIG[kind].buildCost;
        if (this.scfa < cost) return false;
        this.scfa -= cost;
        this.applyHubBuild(padIndex, kind, false);
        gameBus.emit("closePadModal");
        this.emitHudSnapshot();
        return true;
      }
      if (hub.level >= 3) return false;
      const upCost = HUB_CONFIG[hub.kind].upgradeCosts[hub.level - 1];
      if (this.scfa < upCost) return false;
      this.scfa -= upCost;
      hub.level += 1;
      const vis = this.hubVisuals[padIndex];
      vis.levelText.setText("\u2605".repeat(hub.level));
      if (vis.sprite) {
        const targetScale = 0.4 + (hub.level - 1) * 0.05;
        this.tweens.add({
          targets: vis.sprite,
          scaleX: targetScale * 1.15,
          scaleY: targetScale * 1.15,
          duration: 140,
          yoyo: true,
          onComplete: () => vis.sprite?.setScale(targetScale)
        });
      }
      this.spawnMicrobesForHub(padIndex, 2);
      this.syncImmuneCells();
      this.spawnSparkleBurst(hub.x, hub.y, HUB_CONFIG[hub.kind].accentColor, 14);
      this.spawnFloatingLabel(hub.x, hub.y - 45, `Upgraded Lv.${hub.level}!`, "#ffd166");
      sound.playSfx("hub_build", { volume: 0.85 });
      gameBus.emit("closePadModal");
      this.emitHudSnapshot();
      return true;
    }
    applyHubBuild(padIndex, kind, isStarter) {
      const hub = this.hubStates[padIndex];
      const vis = this.hubVisuals[padIndex];
      const cfg = HUB_CONFIG[kind];
      hub.kind = kind;
      hub.level = 1;
      vis.plusText.setVisible(false);
      vis.padRing.setStrokeStyle(4, cfg.accentColor, 0.95);
      vis.aura.setFillStyle(cfg.accentColor, 0.16);
      vis.levelText.setText("\u2605");
      if (vis.sprite) vis.sprite.destroy();
      const sprite = this.add.image(hub.x, hub.y, "hub_coral").setDepth(8).setScale(0.4);
      vis.sprite = sprite;
      if (!isStarter) {
        sprite.setScale(0.15);
        this.tweens.add({
          targets: sprite,
          scaleX: 0.4,
          scaleY: 0.4,
          duration: 280,
          ease: "Back.easeOut"
        });
        this.spawnSparkleBurst(hub.x, hub.y, cfg.accentColor, 14);
        this.spawnFloatingLabel(hub.x, hub.y - 45, `${cfg.name} Built!`, "#fff6ec");
        sound.playSfx("hub_build", { volume: 0.85 });
      }
      this.spawnMicrobesForHub(padIndex, 4);
      this.syncImmuneCells();
    }
    spawnMicrobesForHub(padIndex, count) {
      const hub = this.hubStates[padIndex];
      if (!hub.kind) return;
      const cfg = HUB_CONFIG[hub.kind];
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const dist = 34 + Math.random() * 44;
        const mx = hub.x + Math.cos(ang) * dist;
        const my = hub.y + Math.sin(ang) * dist;
        const sprite = this.add.image(mx, my, cfg.spriteKey).setDepth(11);
        const baseScale = 44 / sprite.height;
        sprite.setScale(baseScale);
        this.microbes.push({
          id: this.nextEntityId++,
          kind: hub.kind,
          hubIndex: padIndex,
          sprite,
          x: mx,
          y: my,
          vx: (Math.random() - 0.5) * 35,
          vy: (Math.random() - 0.5) * 35,
          baseScale,
          phase: Math.random() * Math.PI * 2,
          celebrateTimer: 0,
          eatCooldown: 0,
          targetFiberId: null
        });
      }
    }
    syncImmuneCells() {
      let desired = 2;
      for (const h of this.hubStates) {
        if (h.kind === "akker") {
          desired += HUB_CONFIG.akker.immuneBonus + (h.level - 1);
        }
      }
      while (this.immuneCells.length < desired) {
        const angle = this.immuneCells.length / Math.max(1, desired) * Math.PI * 2;
        const ix = LAGOON_CX + Math.cos(angle) * (TRENCH_RX - 52);
        const iy = LAGOON_CY + Math.sin(angle) * (TRENCH_RY - 44);
        const sprite = this.add.image(ix, iy, "immune_cell").setDepth(12);
        sprite.setScale(48 / sprite.height);
        this.immuneCells.push({
          id: this.nextEntityId++,
          sprite,
          x: ix,
          y: iy,
          angle,
          orbitSpeed: 0.42 + (this.immuneCells.length % 2 === 0 ? 0.08 : -0.06),
          attackCooldown: 0
        });
      }
    }
    spawnFiberToken(kind, x, y) {
      const cfg = FIBER_CONFIG[kind];
      const sprite = this.add.image(x, y, "diet_items", cfg.frame).setDepth(9);
      const targetScale = 88 / sprite.height;
      sprite.setScale(targetScale * 0.25);
      this.tweens.add({
        targets: sprite,
        scaleX: targetScale,
        scaleY: targetScale,
        duration: 220,
        ease: "Back.easeOut"
      });
      this.fibers.push({
        id: this.nextEntityId++,
        kind,
        sprite,
        x,
        y,
        bitesLeft: 3,
        age: 0
      });
    }
    spawnSugarCube() {
      const fromLeft = Math.random() < 0.5;
      const x = fromLeft ? LAGOON_CX - TRENCH_RX + 35 : LAGOON_CX + TRENCH_RX - 35;
      const y = LAGOON_CY + (Math.random() - 0.5) * 320;
      const sprite = this.add.image(x, y, "diet_items", 3).setDepth(10);
      sprite.setScale(92 / sprite.height);
      this.sugars.push({
        id: this.nextEntityId++,
        sprite,
        x,
        y,
        vx: (fromLeft ? 1 : -1) * (34 + Math.random() * 20),
        vy: (Math.random() - 0.5) * 18,
        age: 0,
        maxAge: 9.5
      });
    }
    spawnPathogen() {
      const segIdx = Math.floor(Math.random() * TRENCH_SEGMENTS);
      const segAngle = (segIdx + 0.5) / TRENCH_SEGMENTS * Math.PI * 2;
      const startRx = TRENCH_RX + 75;
      const startRy = TRENCH_RY + 58;
      const x = LAGOON_CX + Math.cos(segAngle) * startRx;
      const y = LAGOON_CY + Math.sin(segAngle) * startRy;
      const sprite = this.add.image(x, y, "pathogen").setDepth(12);
      sprite.setScale(48 / sprite.height);
      const hp = 26 + this.day * 4;
      this.pathogens.push({
        id: this.nextEntityId++,
        sprite,
        x,
        y,
        hp,
        maxHp: hp,
        targetSegment: segIdx,
        speed: 26 + this.day * 2.5 + (this.sugarCrashTimer > 0 ? 12 : 0),
        attackTimer: 0,
        flashTimer: 0
      });
    }
    damagePathogen(p, amount) {
      p.hp -= amount;
      p.flashTimer = 0.14;
      p.sprite.setTint(16777215).setTintMode(import_phaser.default.TintModes.FILL);
      if (p.hp <= 0) {
        const idx = this.pathogens.indexOf(p);
        if (idx !== -1) this.pathogens.splice(idx, 1);
        this.spawnSparkleBurst(p.x, p.y, 16739211, 10);
        this.spawnFloatingLabel(p.x, p.y - 12, "+4 SCFA", "#ffd166");
        p.sprite.destroy();
        this.pathogensCleared += 1;
        this.scfa += 4;
        this.totalScfa += 4;
      }
    }
    // ===== MAIN UPDATE & DETERMINISTIC SIM =====
    update(_time, delta) {
      const rawDt = Math.min(delta / 1e3, 0.05);
      if (this.screen === "title") {
        this.stepAmbientTitle(rawDt);
        return;
      }
      if (this.screen !== "playing" || this.paused) {
        this.updateVisualParticles(rawDt);
        return;
      }
      const scaledDt = rawDt * this.speedMultiplier;
      this.stepSimulation(scaledDt);
    }
    sim(seconds) {
      const step = 1 / 60;
      let remaining = Math.max(0, seconds);
      while (remaining > 1e-4) {
        const dt = Math.min(step, remaining);
        if (this.screen === "playing" && !this.paused) {
          this.stepSimulation(dt);
        } else {
          this.stepAmbientTitle(dt);
        }
        remaining -= dt;
      }
      this.emitHudSnapshot();
    }
    stepAmbientTitle(dt) {
      this.simTime += dt;
      this.updateMicrobes(dt, true);
      this.updateImmuneCells(dt);
      this.updateVisualParticles(dt);
      this.drawLumenCurrents();
      this.drawMucusTrench();
    }
    stepSimulation(dt) {
      this.simTime += dt;
      this.dayElapsed += dt;
      if (this.dayElapsed >= DAY_DURATION_SEC) {
        this.dayElapsed -= DAY_DURATION_SEC;
        if (this.day >= MAX_DAYS) {
          this.finishRun("victory", "Your diverse gut metropolis thrived through all 7 days with a fortified mucus barrier!");
          return;
        }
        this.day += 1;
        this.energy = Math.min(this.maxEnergy, this.energy + 22);
        this.spawnFloatingLabel(LAGOON_CX, LAGOON_CY - 90, `DAY ${this.day} BEGINS!`, "#ffd166");
        sound.playSfx("hub_build", { volume: 0.7 });
        this.persistRecordIfHigher();
      }
      if ((this.day === 2 || this.day === 4 || this.day === 6) && this.dayElapsed > 10 && this.junkShiftTriggeredForDay < this.day) {
        this.junkShiftTriggeredForDay = this.day;
        this.junkShiftTimer = 9.5;
        sound.playSfx("pathogen_alert", { volume: 0.85 });
        this.spawnFloatingLabel(LAGOON_CX, LAGOON_CY - 65, "JUNK FOOD SHIFT!", "#ff6b8b");
        for (let i = 0; i < 3; i++) this.spawnSugarCube();
        this.spawnPathogen();
        this.spawnPathogen();
      }
      if (this.mucusSurgeTimer > 0) this.mucusSurgeTimer = Math.max(0, this.mucusSurgeTimer - dt);
      if (this.sugarCrashTimer > 0) this.sugarCrashTimer = Math.max(0, this.sugarCrashTimer - dt);
      if (this.junkShiftTimer > 0) this.junkShiftTimer = Math.max(0, this.junkShiftTimer - dt);
      const diversity = this.getDiversityCount();
      const energyRegen = 6.2 + diversity * 1.1;
      this.energy = Math.min(this.maxEnergy, this.energy + energyRegen * dt);
      const activeHubs = this.hubStates.filter((h) => h.kind !== null);
      const fiberDrain = (1.6 + activeHubs.length * 0.42) * dt;
      this.fiberSupply = Math.max(0, this.fiberSupply - fiberDrain);
      const isSugarCrash = this.sugarCrashTimer > 0;
      const isFamine = this.fiberSupply < 15;
      let mucusRepairTotal = this.mucusSurgeTimer > 0 ? 5.5 : 0;
      let scfaGainRate = 0;
      let sugarCalmRate = 1.6;
      for (const h of activeHubs) {
        if (!h.kind) continue;
        const cfg = HUB_CONFIG[h.kind];
        const levelMult = 1 + (h.level - 1) * 0.55;
        const stateMult = isSugarCrash ? 0.35 : isFamine ? 0.45 : 1;
        mucusRepairTotal += cfg.mucusPerSec * levelMult * stateMult;
        scfaGainRate += cfg.scfaPerSec * levelMult * stateMult;
        if (h.kind === "lacto") sugarCalmRate += 1.3 * levelMult;
      }
      if (diversity === 3 && !isSugarCrash && !isFamine) {
        scfaGainRate *= 1.3;
      }
      const scfaDelta = scfaGainRate * dt;
      this.scfa += scfaDelta;
      this.totalScfa += scfaDelta;
      this.sugarLoad = Math.max(0, this.sugarLoad - sugarCalmRate * dt);
      if (mucusRepairTotal > 0) {
        for (let i = 0; i < this.trenchSegments.length; i++) {
          this.trenchSegments[i] = Math.min(100, this.trenchSegments[i] + mucusRepairTotal / TRENCH_SEGMENTS * dt * 2.2);
        }
      }
      if (this.sugarLoad >= 75 && this.sugarCrashTimer <= 0) {
        this.sugarCrashTimer = 8;
        sound.playSfx("sugar_crash", { volume: 0.85 });
        this.spawnFloatingLabel(LAGOON_CX, LAGOON_CY - 65, "SUGAR CRASH!", "#ff4d6d");
        this.spawnPathogen();
        this.spawnPathogen();
      }
      if (isFamine) {
        this.famineDecayTimer += dt;
        if (this.famineDecayTimer >= 3.2 && this.microbes.length > 0) {
          this.famineDecayTimer = 0;
          const lost = this.microbes.pop();
          if (lost) {
            this.spawnSparkleBurst(lost.x, lost.y, 12348453, 6);
            lost.sprite.destroy();
          }
        }
      } else {
        this.famineDecayTimer = 0;
        if (!isSugarCrash && this.fiberSupply > 35) {
          for (const h of activeHubs) {
            const cap = 4 + (h.level - 1) * 2;
            const current = this.microbes.filter((m) => m.hubIndex === h.padIndex).length;
            if (current < cap && Math.random() < dt * 0.25) {
              this.spawnMicrobesForHub(h.padIndex, 1);
            }
          }
        }
      }
      const sugarInterval = this.junkShiftTimer > 0 ? 1.55 : Math.max(2.4, 5.2 - this.day * 0.35);
      this.sugarSpawnTimer -= dt;
      if (this.sugarSpawnTimer <= 0) {
        this.sugarSpawnTimer = sugarInterval;
        this.spawnSugarCube();
      }
      const pathogenInterval = isSugarCrash || this.junkShiftTimer > 0 ? Math.max(1.8, 3.6 - this.day * 0.22) : Math.max(3.2, 6.8 - this.day * 0.45);
      this.pathogenSpawnTimer -= dt;
      if (this.pathogenSpawnTimer <= 0) {
        this.pathogenSpawnTimer = pathogenInterval;
        this.spawnPathogen();
      }
      this.updateFibers(dt);
      this.updateSugars(dt);
      this.updateMicrobes(dt, false);
      this.updateImmuneCells(dt);
      this.updatePathogens(dt);
      this.updateSurgeOrbs(dt);
      this.updateVisualParticles(dt);
      this.drawLumenCurrents();
      this.drawMucusTrench();
      this.updateAtmosphereHaze();
      const avgMucus = this.getAverageMucus();
      if (avgMucus <= 0.5) {
        this.finishRun("gameover", "The outer mucus barrier was breached by opportunistic pathogens!");
        return;
      }
      if (this.microbes.length === 0) {
        this.finishRun("gameover", "Famine depleted all friendly gut colonies! Feed diverse plant fibers earlier.");
        return;
      }
      this.hudEmitAccum += dt;
      if (this.hudEmitAccum >= 0.08) {
        this.hudEmitAccum = 0;
        this.emitHudSnapshot();
      }
    }
    updateFibers(dt) {
      for (let i = this.fibers.length - 1; i >= 0; i--) {
        const f = this.fibers[i];
        f.age += dt;
        f.sprite.y = f.y + Math.sin(this.simTime * 3.2 + f.id) * 3;
        if (f.age > 24 || f.bitesLeft <= 0) {
          f.sprite.destroy();
          this.fibers.splice(i, 1);
        }
      }
    }
    updateSugars(dt) {
      for (let i = this.sugars.length - 1; i >= 0; i--) {
        const s = this.sugars[i];
        s.age += dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt + Math.sin(this.simTime * 3 + s.id) * 14 * dt;
        s.sprite.setPosition(s.x, s.y);
        s.sprite.rotation = Math.sin(this.simTime * 2.5 + s.id) * 0.14;
        if (s.age >= s.maxAge) {
          this.sugarLoad = Math.min(100, this.sugarLoad + 14);
          this.spawnSparkleBurst(s.x, s.y, 16731501, 6);
          this.spawnFloatingLabel(s.x, s.y - 10, "+Sugar Spike!", "#ff8fab");
          s.sprite.destroy();
          this.sugars.splice(i, 1);
        }
      }
    }
    updateMicrobes(dt, ambientOnly) {
      const isSugarCrash = this.sugarCrashTimer > 0;
      const isFamine = this.fiberSupply < 15;
      const speedMult = isSugarCrash ? 0.45 : isFamine ? 0.55 : 1;
      for (const m of this.microbes) {
        m.phase += dt * 4.2;
        m.eatCooldown = Math.max(0, m.eatCooldown - dt);
        const hub = this.hubStates[m.hubIndex];
        let targetFiber = null;
        if (!ambientOnly && m.eatCooldown <= 0 && this.fibers.length > 0) {
          let bestScore = Infinity;
          for (const f of this.fibers) {
            if (f.bitesLeft <= 0) continue;
            const d = import_phaser.default.Math.Distance.Between(m.x, m.y, f.x, f.y);
            const prefBonus = FIBER_CONFIG[f.kind].preferredBy === m.kind ? 0.55 : 1;
            const score = d * prefBonus;
            if (score < bestScore && d < 320) {
              bestScore = score;
              targetFiber = f;
            }
          }
        }
        if (targetFiber) {
          const ang = Math.atan2(targetFiber.y - m.y, targetFiber.x - m.x);
          const speed = 115 * speedMult;
          m.vx = import_phaser.default.Math.Linear(m.vx, Math.cos(ang) * speed, Math.min(1, dt * 6));
          m.vy = import_phaser.default.Math.Linear(m.vy, Math.sin(ang) * speed, Math.min(1, dt * 6));
          if (import_phaser.default.Math.Distance.Between(m.x, m.y, targetFiber.x, targetFiber.y) < 30 && targetFiber.bitesLeft > 0) {
            this.onMicrobeEatFiber(m, targetFiber);
          }
        } else if (hub) {
          const orbitAngle = m.phase * 0.45 + m.id;
          const desiredX = hub.x + Math.cos(orbitAngle) * 58;
          const desiredY = hub.y + Math.sin(orbitAngle) * 48;
          m.vx = import_phaser.default.Math.Linear(m.vx, (desiredX - m.x) * 1.8 * speedMult, Math.min(1, dt * 4));
          m.vy = import_phaser.default.Math.Linear(m.vy, (desiredY - m.y) * 1.8 * speedMult, Math.min(1, dt * 4));
        }
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        let bounceOffsetY = 0;
        let sx = m.baseScale;
        let sy = m.baseScale;
        if (m.celebrateTimer > 0) {
          m.celebrateTimer = Math.max(0, m.celebrateTimer - dt);
          const t = 1 - m.celebrateTimer / 0.65;
          const jump = Math.abs(Math.sin(t * Math.PI * 2));
          bounceOffsetY = -jump * 18;
          sx = m.baseScale * (1 + (1 - jump) * 0.18 - jump * 0.08);
          sy = m.baseScale * (1 + jump * 0.2 - (1 - jump) * 0.12);
        } else {
          const bob = Math.sin(m.phase) * 0.05;
          sx = m.baseScale * (1 + bob);
          sy = m.baseScale * (1 - bob);
        }
        m.sprite.setPosition(m.x, m.y + bounceOffsetY);
        m.sprite.setScale(sx, sy);
        m.sprite.rotation = Math.sin(m.phase * 0.7) * 0.08;
      }
    }
    onMicrobeEatFiber(m, fiber) {
      const cfg = FIBER_CONFIG[fiber.kind];
      const isFavorite = cfg.preferredBy === m.kind;
      const scfaBonus = Math.round(cfg.scfaYield * (isFavorite ? 1.45 : 0.85));
      m.eatCooldown = 0.75;
      fiber.bitesLeft -= 1;
      this.scfa += scfaBonus;
      this.totalScfa += scfaBonus;
      this.fiberSupply = Math.min(100, this.fiberSupply + (isFavorite ? 9 : 5));
      this.sugarLoad = Math.max(0, this.sugarLoad - (isFavorite ? cfg.sugarBuffer * 0.5 : 2));
      if (m.kind === "bifido") {
        const weakestIdx = this.getWeakestSegmentIndex();
        this.trenchSegments[weakestIdx] = Math.min(100, this.trenchSegments[weakestIdx] + 6);
      }
      m.celebrateTimer = 0.65;
      this.spawnSparkleBurst(m.x, m.y, cfg.color, isFavorite ? 12 : 7);
      if (isFavorite) {
        this.spawnSparkleBurst(m.x, m.y, 16765286, 6);
      }
      this.spawnFloatingLabel(
        m.x,
        m.y - 24,
        isFavorite ? `+${scfaBonus} SCFA!` : `+${scfaBonus} SCFA`,
        isFavorite ? "#7ef9e8" : "#ffd166"
      );
      sound.playSfx("microbe_bounce", { volume: 0.72 });
    }
    updateImmuneCells(dt) {
      for (const ic of this.immuneCells) {
        ic.attackCooldown = Math.max(0, ic.attackCooldown - dt);
        let nearest = null;
        let bestDist = 260;
        for (const p of this.pathogens) {
          const d = import_phaser.default.Math.Distance.Between(ic.x, ic.y, p.x, p.y);
          if (d < bestDist) {
            bestDist = d;
            nearest = p;
          }
        }
        if (nearest) {
          const ang = Math.atan2(nearest.y - ic.y, nearest.x - ic.x);
          ic.x += Math.cos(ang) * 140 * dt;
          ic.y += Math.sin(ang) * 140 * dt;
          if (bestDist < 34 && ic.attackCooldown <= 0) {
            ic.attackCooldown = 0.65;
            this.damagePathogen(nearest, 16);
            this.spawnSparkleBurst(nearest.x, nearest.y, 6551522, 6);
            sound.playSfx("zap_pop", { volume: 0.45 });
          }
        } else {
          ic.angle += ic.orbitSpeed * dt;
          const targetX = LAGOON_CX + Math.cos(ic.angle) * (TRENCH_RX - 52);
          const targetY = LAGOON_CY + Math.sin(ic.angle) * (TRENCH_RY - 44);
          ic.x = import_phaser.default.Math.Linear(ic.x, targetX, Math.min(1, dt * 4));
          ic.y = import_phaser.default.Math.Linear(ic.y, targetY, Math.min(1, dt * 4));
        }
        ic.sprite.setPosition(ic.x, ic.y + Math.sin(this.simTime * 4 + ic.id) * 2.5);
      }
    }
    updatePathogens(dt) {
      for (const p of this.pathogens) {
        if (p.flashTimer > 0) {
          p.flashTimer -= dt;
          if (p.flashTimer <= 0) {
            p.sprite.clearTint().setTintMode(import_phaser.default.TintModes.MULTIPLY);
          }
        }
        const segAngle = (p.targetSegment + 0.5) / TRENCH_SEGMENTS * Math.PI * 2;
        const targetX = LAGOON_CX + Math.cos(segAngle) * (TRENCH_RX + 6);
        const targetY = LAGOON_CY + Math.sin(segAngle) * (TRENCH_RY + 6);
        const dist = import_phaser.default.Math.Distance.Between(p.x, p.y, targetX, targetY);
        if (dist > 14) {
          const ang = Math.atan2(targetY - p.y, targetX - p.x);
          p.x += Math.cos(ang) * p.speed * dt;
          p.y += Math.sin(ang) * p.speed * dt;
        } else {
          p.attackTimer += dt;
          if (p.attackTimer >= 0.85) {
            p.attackTimer = 0;
            const dmg = this.mucusSurgeTimer > 0 ? 1.8 : 4.5 + this.day * 0.45;
            this.trenchSegments[p.targetSegment] = Math.max(0, this.trenchSegments[p.targetSegment] - dmg);
            this.spawnSparkleBurst(targetX, targetY, 16731501, 4);
          }
        }
        p.sprite.setPosition(p.x, p.y);
        p.sprite.rotation = Math.sin(this.simTime * 7 + p.id) * 0.16;
      }
    }
    updateSurgeOrbs(dt) {
      for (let i = this.surgeOrbs.length - 1; i >= 0; i--) {
        const o = this.surgeOrbs[i];
        o.life -= dt;
        o.angle += o.speed * dt;
        const ox = LAGOON_CX + Math.cos(o.angle) * TRENCH_RX;
        const oy = LAGOON_CY + Math.sin(o.angle) * TRENCH_RY;
        o.sprite.setPosition(ox, oy);
        o.sprite.setAlpha(Math.min(0.95, o.life / 1));
        if (o.life <= 0) {
          o.sprite.destroy();
          this.surgeOrbs.splice(i, 1);
        }
      }
    }
    updateVisualParticles(dt) {
      for (let i = this.sparkles.length - 1; i >= 0; i--) {
        const sp = this.sparkles[i];
        sp.life -= dt;
        sp.sprite.x += sp.vx * dt;
        sp.sprite.y += sp.vy * dt;
        sp.vx *= 0.94;
        sp.vy *= 0.94;
        const ratio = Math.max(0, sp.life / sp.maxLife);
        sp.sprite.setAlpha(ratio);
        sp.sprite.setScale(sp.startScale * (0.4 + ratio * 0.8));
        if (sp.life <= 0) {
          sp.sprite.destroy();
          this.sparkles.splice(i, 1);
        }
      }
      for (let i = this.floatLabels.length - 1; i >= 0; i--) {
        const fl = this.floatLabels[i];
        fl.life -= dt;
        fl.text.y += fl.vy * dt;
        fl.text.setAlpha(Math.max(0, fl.life / fl.maxLife));
        if (fl.life <= 0) {
          fl.text.destroy();
          this.floatLabels.splice(i, 1);
        }
      }
    }
    // ===== GRAPHICS & VFX =====
    drawLumenCurrents() {
      const g = this.currentGraphics;
      g.clear();
      g.lineStyle(5, 11075572, 0.18);
      for (let lane = -1; lane <= 1; lane++) {
        const baseY = LAGOON_CY + lane * 115;
        g.beginPath();
        for (let step = 0; step <= 24; step++) {
          const px = LAGOON_CX - 420 + step * 35;
          const py = baseY + Math.sin(step * 0.45 - this.simTime * 1.9 + lane * 1.4) * 16;
          if (step === 0) g.moveTo(px, py);
          else g.lineTo(px, py);
        }
        g.strokePath();
      }
    }
    drawMucusTrench() {
      const g = this.trenchGraphics;
      g.clear();
      const segArc = Math.PI * 2 / TRENCH_SEGMENTS;
      const isSurging = this.mucusSurgeTimer > 0;
      for (let i = 0; i < TRENCH_SEGMENTS; i++) {
        const hp = this.trenchSegments[i];
        const startA = i * segArc + 0.04;
        const endA = (i + 1) * segArc - 0.04;
        const color = isSurging ? 8321512 : hp > 62 ? 5104848 : hp > 30 ? 16765286 : 16731501;
        const thickness = isSurging ? 18 : 7 + hp / 100 * 10;
        const alpha = isSurging ? 0.92 : 0.32 + hp / 100 * 0.58;
        g.lineStyle(thickness + 8, color, alpha * 0.28);
        this.strokeEllipseArc(g, LAGOON_CX, LAGOON_CY, TRENCH_RX, TRENCH_RY, startA, endA);
        g.lineStyle(thickness, color, alpha);
        this.strokeEllipseArc(g, LAGOON_CX, LAGOON_CY, TRENCH_RX, TRENCH_RY, startA, endA);
      }
    }
    strokeEllipseArc(g, cx, cy, rx, ry, startA, endA) {
      const steps = 14;
      g.beginPath();
      for (let s = 0; s <= steps; s++) {
        const a = startA + (endA - startA) * s / steps;
        const x = cx + Math.cos(a) * rx;
        const y = cy + Math.sin(a) * ry;
        if (s === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.strokePath();
    }
    updateAtmosphereHaze() {
      if (this.sugarCrashTimer > 0) {
        this.hazeOverlay.setFillStyle(10295117, 0.14 + Math.sin(this.simTime * 5) * 0.04);
      } else if (this.fiberSupply < 15) {
        this.hazeOverlay.setFillStyle(10105874, 0.12 + Math.sin(this.simTime * 4) * 0.04);
      } else if (this.mucusSurgeTimer > 0) {
        this.hazeOverlay.setFillStyle(3065014, 0.08);
      } else {
        this.hazeOverlay.setFillStyle(0, 0);
      }
    }
    spawnSparkleBurst(x, y, color, count) {
      if (this.sparkles.length > 90) return;
      for (let i = 0; i < count; i++) {
        const ang = Math.PI * 2 * i / count + (Math.random() - 0.5) * 0.4;
        const spd = 45 + Math.random() * 95;
        const sp = this.add.image(x, y, "sparkle_dot").setDepth(20).setTint(color);
        const startScale = 0.45 + Math.random() * 0.45;
        sp.setScale(startScale);
        this.sparkles.push({
          sprite: sp,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0.45 + Math.random() * 0.25,
          maxLife: 0.7,
          startScale
        });
      }
    }
    spawnFloatingLabel(x, y, label, color) {
      if (this.floatLabels.length > 18) return;
      const text = this.add.text(x, y, label, {
        fontFamily: '"Lilita One", sans-serif',
        fontSize: "18px",
        color,
        stroke: "#241531",
        strokeThickness: 4
      }).setOrigin(0.5).setDepth(24);
      this.floatLabels.push({
        text,
        vy: -36,
        life: 1.05,
        maxLife: 1.05
      });
    }
    // ===== HELPERS & STATE SNAPSHOT =====
    getAverageMucus() {
      if (this.trenchSegments.length === 0) return 100;
      const sum = this.trenchSegments.reduce((acc, v) => acc + v, 0);
      return sum / this.trenchSegments.length;
    }
    getWeakestSegmentIndex() {
      let idx = 0;
      for (let i = 1; i < this.trenchSegments.length; i++) {
        if (this.trenchSegments[i] < this.trenchSegments[idx]) idx = i;
      }
      return idx;
    }
    getSpeciesPresent() {
      const present = { bifido: false, lacto: false, akker: false };
      for (const m of this.microbes) present[m.kind] = true;
      return present;
    }
    getDiversityCount() {
      const sp = this.getSpeciesPresent();
      return (sp.bifido ? 1 : 0) + (sp.lacto ? 1 : 0) + (sp.akker ? 1 : 0);
    }
    getActiveAlert() {
      if (this.mucusSurgeTimer > 0) return "mucus_surge";
      if (this.sugarCrashTimer > 0) return "sugar_crash";
      if (this.fiberSupply < 15) return "famine";
      if (this.junkShiftTimer > 0) return "junk_shift";
      return "none";
    }
    persistRecordIfHigher() {
      const total = Math.round(this.totalScfa);
      if (this.day > this.bestDay || total > this.bestScfa) {
        this.bestDay = Math.max(this.bestDay, this.day);
        this.bestScfa = Math.max(this.bestScfa, total);
        this.onRecordUpdated?.(this.bestDay, this.bestScfa);
      }
    }
    finishRun(outcome, reason) {
      this.screen = outcome;
      this.outcomeReason = reason;
      this.persistRecordIfHigher();
      gameBus.emit("closePadModal");
      sound.playSfx(outcome === "victory" ? "mucus_surge" : "sugar_crash", { volume: 0.85 });
      this.emitHudSnapshot();
    }
    getSnapshot() {
      const speciesPresent = this.getSpeciesPresent();
      return {
        screen: this.screen,
        day: this.day,
        maxDays: MAX_DAYS,
        dayProgress: import_phaser.default.Math.Clamp(this.dayElapsed / DAY_DURATION_SEC, 0, 1),
        scfa: Math.floor(this.scfa),
        totalScfa: Math.floor(this.totalScfa),
        energy: Math.floor(this.energy),
        maxEnergy: this.maxEnergy,
        mucusIntegrity: Math.round(this.getAverageMucus()),
        fiberSupply: Math.round(this.fiberSupply),
        sugarLoad: Math.round(this.sugarLoad),
        diversityCount: this.getDiversityCount(),
        speciesPresent,
        microbeCount: this.microbes.length,
        immuneCount: this.immuneCells.length,
        pathogenCount: this.pathogens.length,
        pathogensCleared: this.pathogensCleared,
        selectedFiber: this.selectedFiber,
        alert: this.getActiveAlert(),
        paused: this.paused,
        speedMultiplier: this.speedMultiplier,
        muted: sound.isMuted(),
        outcomeReason: this.outcomeReason,
        bestDay: this.bestDay,
        bestScfa: this.bestScfa
      };
    }
    emitHudSnapshot() {
      gameBus.emit("hudUpdate", this.getSnapshot());
    }
  };

  // src/ui.ts
  function initUI() {
    const hudTop = document.getElementById("hud-top");
    const hudBottom = document.getElementById("hud-bottom");
    const titleOverlay = document.getElementById("title-overlay");
    const summaryOverlay = document.getElementById("summary-overlay");
    const padModal = document.getElementById("pad-modal");
    const padModalTitle = document.getElementById("pad-modal-title");
    const padOptions = document.getElementById("pad-options");
    const elDay = document.getElementById("hud-day");
    const barDay = document.getElementById("bar-day");
    const elScfa = document.getElementById("hud-scfa");
    const elMucus = document.getElementById("hud-mucus");
    const barMucus = document.getElementById("bar-mucus");
    const elFiber = document.getElementById("hud-fiber");
    const barFiber = document.getElementById("bar-fiber");
    const elSugar = document.getElementById("hud-sugar");
    const barSugar = document.getElementById("bar-sugar");
    const elPop = document.getElementById("hud-pop");
    const dotBifido = document.getElementById("dot-bifido");
    const dotLacto = document.getElementById("dot-lacto");
    const dotAkker = document.getElementById("dot-akker");
    const elEnergy = document.getElementById("hud-energy");
    const barEnergy = document.getElementById("energy-fill");
    const elActionHint = document.getElementById("action-hint");
    const elEventBanner = document.getElementById("event-banner");
    const elEventTitle = document.getElementById("event-title");
    const elEventSub = document.getElementById("event-sub");
    const btnStart = document.getElementById("btn-start");
    const btnRestart = document.getElementById("btn-restart");
    const btnPause = document.getElementById("btn-pause");
    const btnSpeed = document.getElementById("btn-speed");
    const btnMute = document.getElementById("btn-mute");
    const btnClosePad = document.getElementById("btn-close-pad");
    const btnSurge = document.getElementById("btn-surge");
    const fiberButtons = {
      greens: document.getElementById("btn-greens"),
      roots: document.getElementById("btn-roots"),
      berries: document.getElementById("btn-berries")
    };
    const elTitleBest = document.getElementById("title-best");
    const elSumBadge = document.getElementById("summary-badge");
    const elSumTitle = document.getElementById("summary-title");
    const elSumDesc = document.getElementById("summary-desc");
    const elSumDays = document.getElementById("sum-days");
    const elSumScfa = document.getElementById("sum-scfa");
    const elSumDiv = document.getElementById("sum-div");
    const elSumCleared = document.getElementById("sum-cleared");
    const isTouch = window.matchMedia?.("(pointer: coarse)").matches;
    elActionHint.textContent = isTouch ? "Tap lagoon to drop fiber \xB7 Tap pads to build \xB7 Tap sugar to clear" : "Click lagoon to drop fiber \xB7 Click pads to build \xB7 Click sugar to clear";
    let lastSelectedFiber = "greens";
    btnStart.addEventListener("click", () => gameBus.emit("requestStart"));
    btnRestart.addEventListener("click", () => gameBus.emit("requestRestart"));
    btnPause.addEventListener("click", () => gameBus.emit("requestTogglePause"));
    btnSpeed.addEventListener("click", () => gameBus.emit("requestToggleSpeed"));
    btnMute.addEventListener("click", () => gameBus.emit("requestToggleMute"));
    btnSurge.addEventListener("click", () => gameBus.emit("requestMucusSurge"));
    btnClosePad.addEventListener("click", () => padModal.classList.add("hidden"));
    padModal.addEventListener("click", (e) => {
      if (e.target === padModal) padModal.classList.add("hidden");
    });
    ["greens", "roots", "berries"].forEach((kind) => {
      fiberButtons[kind].addEventListener("click", () => {
        if (lastSelectedFiber === kind) {
          gameBus.emit("requestQuickDrop", kind);
        } else {
          gameBus.emit("requestSelectFiber", kind);
        }
      });
    });
    window.addEventListener("keydown", (e) => {
      if (e.key === "1") gameBus.emit("requestSelectFiber", "greens");
      else if (e.key === "2") gameBus.emit("requestSelectFiber", "roots");
      else if (e.key === "3") gameBus.emit("requestSelectFiber", "berries");
      else if (e.key === "4") gameBus.emit("requestMucusSurge");
      else if (e.key === " ") {
        if (!titleOverlay.classList.contains("hidden")) {
          e.preventDefault();
          gameBus.emit("requestStart");
        }
      } else if (e.key === "p" || e.key === "P") {
        if (titleOverlay.classList.contains("hidden") && summaryOverlay.classList.contains("hidden")) {
          e.preventDefault();
          gameBus.emit("requestTogglePause");
        }
      } else if (e.key === "m" || e.key === "M") {
        gameBus.emit("requestToggleMute");
      } else if (e.key === "Escape") {
        padModal.classList.add("hidden");
      }
    });
    gameBus.on("padSelected", (pad, scfa) => {
      padOptions.innerHTML = "";
      if (!pad.kind) {
        padModalTitle.textContent = `Build Colony Hub (SCFA: ${scfa})`;
        ["bifido", "lacto", "akker"].forEach((kind) => {
          const cfg = HUB_CONFIG[kind];
          const canAfford = scfa >= cfg.buildCost;
          const btn = document.createElement("button");
          btn.className = `hub-choice${canAfford ? "" : " disabled"}`;
          btn.innerHTML = `
          <img src="assets/sprites/${cfg.spriteKey}.png" alt="${cfg.name}" />
          <span class="hub-choice-name">${cfg.name}</span>
          <span class="hub-choice-desc">${cfg.shortDesc}</span>
          <span class="hub-choice-cost">${cfg.buildCost} SCFA</span>
        `;
          btn.addEventListener("click", () => {
            if (canAfford) gameBus.emit("requestBuildHub", pad.padIndex, kind);
          });
          padOptions.appendChild(btn);
        });
      } else {
        const cfg = HUB_CONFIG[pad.kind];
        padModalTitle.textContent = `${cfg.name} \xB7 Lv.${pad.level}`;
        const isMax = pad.level >= 3;
        const upCost = isMax ? 0 : cfg.upgradeCosts[pad.level - 1];
        const canAfford = !isMax && scfa >= upCost;
        const btn = document.createElement("button");
        btn.className = `hub-choice${canAfford ? "" : " disabled"}`;
        btn.style.gridColumn = "1 / -1";
        btn.innerHTML = `
        <img src="assets/sprites/${cfg.spriteKey}.png" alt="${cfg.name}" />
        <span class="hub-choice-name">${isMax ? "Max Level Reached!" : `Upgrade to Level ${pad.level + 1}`}</span>
        <span class="hub-choice-desc">${isMax ? "This coral colony is at peak microbiome harmony." : "Adds +2 friendly microbes and boosts SCFA & barrier output by 55%."}</span>
        <span class="hub-choice-cost">${isMax ? "MAX" : `${upCost} SCFA`}</span>
      `;
        if (canAfford) {
          btn.addEventListener("click", () => gameBus.emit("requestUpgradeHub", pad.padIndex));
        }
        padOptions.appendChild(btn);
      }
      padModal.classList.remove("hidden");
    });
    gameBus.on("closePadModal", () => {
      padModal.classList.add("hidden");
    });
    gameBus.on("hudUpdate", (s) => {
      lastSelectedFiber = s.selectedFiber;
      const isTitle = s.screen === "title";
      const isPlaying = s.screen === "playing";
      const isEnd = s.screen === "gameover" || s.screen === "victory";
      titleOverlay.classList.toggle("hidden", !isTitle);
      hudTop.classList.toggle("hidden", !isPlaying);
      hudBottom.classList.toggle("hidden", !isPlaying);
      summaryOverlay.classList.toggle("hidden", !isEnd);
      elTitleBest.textContent = `Best Record: Day ${s.bestDay} \xB7 ${s.bestScfa} SCFA`;
      if (isEnd) {
        const won = s.screen === "victory";
        elSumBadge.textContent = won ? "7-Day Harmony Achieved" : "Colony Disrupted";
        elSumTitle.textContent = won ? "METROPOLIS HARMONY!" : "MICROBIOME COLLAPSE";
        elSumDesc.textContent = s.outcomeReason;
        elSumDays.textContent = `${s.day} / ${s.maxDays}`;
        elSumScfa.textContent = `${s.totalScfa}`;
        elSumDiv.textContent = `${s.diversityCount} / 3`;
        elSumCleared.textContent = `${s.pathogensCleared}`;
        elEventBanner.classList.add("hidden");
        return;
      }
      if (!isPlaying) return;
      elDay.textContent = `Day ${s.day} / ${s.maxDays}`;
      barDay.style.width = `${Math.round(s.dayProgress * 100)}%`;
      elScfa.textContent = `${s.scfa}`;
      elMucus.textContent = `${s.mucusIntegrity}%`;
      barMucus.style.width = `${s.mucusIntegrity}%`;
      barMucus.className = `mini-bar-fill ${s.mucusIntegrity > 60 ? "fill-aqua" : s.mucusIntegrity > 30 ? "fill-gold" : "fill-rose"}`;
      elFiber.textContent = `${s.fiberSupply}%`;
      barFiber.style.width = `${s.fiberSupply}%`;
      barFiber.className = `mini-bar-fill ${s.fiberSupply >= 25 ? "fill-green" : "fill-rose"}`;
      elSugar.textContent = `${s.sugarLoad}%`;
      barSugar.style.width = `${s.sugarLoad}%`;
      dotBifido.className = `div-dot${s.speciesPresent.bifido ? " active-bifido" : ""}`;
      dotLacto.className = `div-dot${s.speciesPresent.lacto ? " active-lacto" : ""}`;
      dotAkker.className = `div-dot${s.speciesPresent.akker ? " active-akker" : ""}`;
      elPop.textContent = `${s.microbeCount}`;
      btnPause.textContent = s.paused ? "PLAY" : "II";
      btnPause.classList.toggle("active", s.paused);
      btnSpeed.textContent = `${s.speedMultiplier}x`;
      btnSpeed.classList.toggle("active", s.speedMultiplier > 1);
      btnMute.textContent = s.muted ? "MUTE" : "SFX";
      btnMute.classList.toggle("active", s.muted);
      elEnergy.textContent = `${s.energy}`;
      barEnergy.style.width = `${Math.round(s.energy / s.maxEnergy * 100)}%`;
      ["greens", "roots", "berries"].forEach((kind) => {
        const btn = fiberButtons[kind];
        btn.classList.toggle("selected", s.selectedFiber === kind);
        btn.classList.toggle("disabled", s.energy < FIBER_CONFIG[kind].cost);
      });
      const canSurge = s.scfa >= MUCUS_SURGE_COST;
      btnSurge.classList.toggle("surge-ready", canSurge);
      btnSurge.classList.toggle("disabled", !canSurge);
      if (s.alert === "none") {
        elEventBanner.classList.add("hidden");
      } else {
        elEventBanner.classList.remove("hidden");
        if (s.alert === "mucus_surge") {
          elEventBanner.className = "banner-surge";
          elEventTitle.textContent = "MUCUS SURGE ACTIVE!";
          elEventSub.textContent = "Protective coating agents are fortifying the outer trench!";
        } else if (s.alert === "sugar_crash") {
          elEventBanner.className = "banner-sugar";
          elEventTitle.textContent = "SUGAR CRASH!";
          elEventSub.textContent = "Colony growth stalled & pathogens multiplying \u2014 drop Root Prebiotics!";
        } else if (s.alert === "famine") {
          elEventBanner.className = "banner-famine";
          elEventTitle.textContent = "FAMINE ALERT!";
          elEventSub.textContent = "Plant fibers running dry \u2014 feed colonies before populations plummet!";
        } else if (s.alert === "junk_shift") {
          elEventBanner.className = "banner-junk";
          elEventTitle.textContent = "JUNK FOOD SHIFT!";
          elEventSub.textContent = "Tap sugar cubes to clear & fortify the mucus trench!";
        }
      }
    });
  }

  // src/main.ts
  var DEFAULT_RECORD = { bestDay: 1, bestScfa: 0 };
  async function boot() {
    if (document.fonts?.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    initUI();
    const saved = await loadState("microbe_metropolis_record", DEFAULT_RECORD);
    const bestDay = Number.isFinite(saved?.bestDay) ? saved.bestDay : 1;
    const bestScfa = Number.isFinite(saved?.bestScfa) ? saved.bestScfa : 0;
    const scene = new MetropolisScene();
    scene.bestDay = bestDay;
    scene.bestScfa = bestScfa;
    scene.onRecordUpdated = (day, totalScfa) => {
      void saveState("microbe_metropolis_record", { bestDay: day, bestScfa: totalScfa });
    };
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#23172b",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [scene]
    });
    game.events.once("ready", () => {
      const canvas = game.canvas;
      if (canvas) {
        canvas.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
        });
      }
    });
    const syncWindowHandle = (snap) => {
      window.game = {
        state: {
          screen: snap.screen,
          score: snap.totalScfa,
          lives: snap.mucusIntegrity,
          day: snap.day,
          scfa: snap.scfa,
          mucusIntegrity: snap.mucusIntegrity,
          fiberSupply: snap.fiberSupply,
          sugarLoad: snap.sugarLoad,
          diversityCount: snap.diversityCount,
          microbeCount: snap.microbeCount,
          pathogenCount: snap.pathogenCount,
          alert: snap.alert,
          player: { x: 640, y: 385 }
        },
        sim: (seconds) => scene.sim(seconds),
        pause: () => scene.setPaused(true),
        resume: () => scene.setPaused(false),
        start: () => scene.startGame(),
        restart: () => scene.restartGame(),
        deployFiber: (kind, x, y) => scene.deployFiber(kind, x, y),
        triggerMucusSurge: () => scene.triggerMucusSurge(),
        buildOrUpgradeHub: (padIndex, kind) => scene.buildOrUpgradeHub(padIndex, kind)
      };
    };
    gameBus.on("hudUpdate", syncWindowHandle);
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLUFZNGpMTS9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uL3NyYy9zY2VuZXMvTWV0cm9wb2xpc1NjZW5lLnRzIiwgIi4uL3NyYy9jb25maWcudHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy9ldmVudGVtaXR0ZXIzL2luZGV4Lm1qcyIsICIuLi9zcmMvZXZlbnRzLnRzIiwgIi4uL3NyYy91aS50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICIndXNlIHN0cmljdCc7XG5cbnZhciBoYXMgPSBPYmplY3QucHJvdG90eXBlLmhhc093blByb3BlcnR5XG4gICwgcHJlZml4ID0gJ34nO1xuXG4vKipcbiAqIENvbnN0cnVjdG9yIHRvIGNyZWF0ZSBhIHN0b3JhZ2UgZm9yIG91ciBgRUVgIG9iamVjdHMuXG4gKiBBbiBgRXZlbnRzYCBpbnN0YW5jZSBpcyBhIHBsYWluIG9iamVjdCB3aG9zZSBwcm9wZXJ0aWVzIGFyZSBldmVudCBuYW1lcy5cbiAqXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEV2ZW50cygpIHt9XG5cbi8vXG4vLyBXZSB0cnkgdG8gbm90IGluaGVyaXQgZnJvbSBgT2JqZWN0LnByb3RvdHlwZWAuIEluIHNvbWUgZW5naW5lcyBjcmVhdGluZyBhblxuLy8gaW5zdGFuY2UgaW4gdGhpcyB3YXkgaXMgZmFzdGVyIHRoYW4gY2FsbGluZyBgT2JqZWN0LmNyZWF0ZShudWxsKWAgZGlyZWN0bHkuXG4vLyBJZiBgT2JqZWN0LmNyZWF0ZShudWxsKWAgaXMgbm90IHN1cHBvcnRlZCB3ZSBwcmVmaXggdGhlIGV2ZW50IG5hbWVzIHdpdGggYVxuLy8gY2hhcmFjdGVyIHRvIG1ha2Ugc3VyZSB0aGF0IHRoZSBidWlsdC1pbiBvYmplY3QgcHJvcGVydGllcyBhcmUgbm90XG4vLyBvdmVycmlkZGVuIG9yIHVzZWQgYXMgYW4gYXR0YWNrIHZlY3Rvci5cbi8vXG5pZiAoT2JqZWN0LmNyZWF0ZSkge1xuICBFdmVudHMucHJvdG90eXBlID0gT2JqZWN0LmNyZWF0ZShudWxsKTtcblxuICAvL1xuICAvLyBUaGlzIGhhY2sgaXMgbmVlZGVkIGJlY2F1c2UgdGhlIGBfX3Byb3RvX19gIHByb3BlcnR5IGlzIHN0aWxsIGluaGVyaXRlZCBpblxuICAvLyBzb21lIG9sZCBicm93c2VycyBsaWtlIEFuZHJvaWQgNCwgaVBob25lIDUuMSwgT3BlcmEgMTEgYW5kIFNhZmFyaSA1LlxuICAvL1xuICBpZiAoIW5ldyBFdmVudHMoKS5fX3Byb3RvX18pIHByZWZpeCA9IGZhbHNlO1xufVxuXG4vKipcbiAqIFJlcHJlc2VudGF0aW9uIG9mIGEgc2luZ2xlIGV2ZW50IGxpc3RlbmVyLlxuICpcbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcGFyYW0ge0Jvb2xlYW59IFtvbmNlPWZhbHNlXSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBFRShmbiwgY29udGV4dCwgb25jZSkge1xuICB0aGlzLmZuID0gZm47XG4gIHRoaXMuY29udGV4dCA9IGNvbnRleHQ7XG4gIHRoaXMub25jZSA9IG9uY2UgfHwgZmFsc2U7XG59XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHtFdmVudEVtaXR0ZXJ9IGVtaXR0ZXIgUmVmZXJlbmNlIHRvIHRoZSBgRXZlbnRFbWl0dGVyYCBpbnN0YW5jZS5cbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcGFyYW0ge0Jvb2xlYW59IG9uY2UgU3BlY2lmeSBpZiB0aGUgbGlzdGVuZXIgaXMgYSBvbmUtdGltZSBsaXN0ZW5lci5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9XG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBhZGRMaXN0ZW5lcihlbWl0dGVyLCBldmVudCwgZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgaWYgKHR5cGVvZiBmbiAhPT0gJ2Z1bmN0aW9uJykge1xuICAgIHRocm93IG5ldyBUeXBlRXJyb3IoJ1RoZSBsaXN0ZW5lciBtdXN0IGJlIGEgZnVuY3Rpb24nKTtcbiAgfVxuXG4gIHZhciBsaXN0ZW5lciA9IG5ldyBFRShmbiwgY29udGV4dCB8fCBlbWl0dGVyLCBvbmNlKVxuICAgICwgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIWVtaXR0ZXIuX2V2ZW50c1tldnRdKSBlbWl0dGVyLl9ldmVudHNbZXZ0XSA9IGxpc3RlbmVyLCBlbWl0dGVyLl9ldmVudHNDb3VudCsrO1xuICBlbHNlIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0uZm4pIGVtaXR0ZXIuX2V2ZW50c1tldnRdLnB1c2gobGlzdGVuZXIpO1xuICBlbHNlIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gW2VtaXR0ZXIuX2V2ZW50c1tldnRdLCBsaXN0ZW5lcl07XG5cbiAgcmV0dXJuIGVtaXR0ZXI7XG59XG5cbi8qKlxuICogQ2xlYXIgZXZlbnQgYnkgbmFtZS5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2dCBUaGUgRXZlbnQgbmFtZS5cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGNsZWFyRXZlbnQoZW1pdHRlciwgZXZ0KSB7XG4gIGlmICgtLWVtaXR0ZXIuX2V2ZW50c0NvdW50ID09PSAwKSBlbWl0dGVyLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gIGVsc2UgZGVsZXRlIGVtaXR0ZXIuX2V2ZW50c1tldnRdO1xufVxuXG4vKipcbiAqIE1pbmltYWwgYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlIHRoYXQgaXMgbW9sZGVkIGFnYWluc3QgdGhlIE5vZGUuanNcbiAqIGBFdmVudEVtaXR0ZXJgIGludGVyZmFjZS5cbiAqXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwdWJsaWNcbiAqL1xuZnVuY3Rpb24gRXZlbnRFbWl0dGVyKCkge1xuICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gIHRoaXMuX2V2ZW50c0NvdW50ID0gMDtcbn1cblxuLyoqXG4gKiBSZXR1cm4gYW4gYXJyYXkgbGlzdGluZyB0aGUgZXZlbnRzIGZvciB3aGljaCB0aGUgZW1pdHRlciBoYXMgcmVnaXN0ZXJlZFxuICogbGlzdGVuZXJzLlxuICpcbiAqIEByZXR1cm5zIHtBcnJheX1cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5ldmVudE5hbWVzID0gZnVuY3Rpb24gZXZlbnROYW1lcygpIHtcbiAgdmFyIG5hbWVzID0gW11cbiAgICAsIGV2ZW50c1xuICAgICwgbmFtZTtcblxuICBpZiAodGhpcy5fZXZlbnRzQ291bnQgPT09IDApIHJldHVybiBuYW1lcztcblxuICBmb3IgKG5hbWUgaW4gKGV2ZW50cyA9IHRoaXMuX2V2ZW50cykpIHtcbiAgICBpZiAoaGFzLmNhbGwoZXZlbnRzLCBuYW1lKSkgbmFtZXMucHVzaChwcmVmaXggPyBuYW1lLnNsaWNlKDEpIDogbmFtZSk7XG4gIH1cblxuICBpZiAoT2JqZWN0LmdldE93blByb3BlcnR5U3ltYm9scykge1xuICAgIHJldHVybiBuYW1lcy5jb25jYXQoT2JqZWN0LmdldE93blByb3BlcnR5U3ltYm9scyhldmVudHMpKTtcbiAgfVxuXG4gIHJldHVybiBuYW1lcztcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBsaXN0ZW5lcnMgcmVnaXN0ZXJlZCBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7QXJyYXl9IFRoZSByZWdpc3RlcmVkIGxpc3RlbmVycy5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5saXN0ZW5lcnMgPSBmdW5jdGlvbiBsaXN0ZW5lcnMoZXZlbnQpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnRcbiAgICAsIGhhbmRsZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKCFoYW5kbGVycykgcmV0dXJuIFtdO1xuICBpZiAoaGFuZGxlcnMuZm4pIHJldHVybiBbaGFuZGxlcnMuZm5dO1xuXG4gIGZvciAodmFyIGkgPSAwLCBsID0gaGFuZGxlcnMubGVuZ3RoLCBlZSA9IG5ldyBBcnJheShsKTsgaSA8IGw7IGkrKykge1xuICAgIGVlW2ldID0gaGFuZGxlcnNbaV0uZm47XG4gIH1cblxuICByZXR1cm4gZWU7XG59O1xuXG4vKipcbiAqIFJldHVybiB0aGUgbnVtYmVyIG9mIGxpc3RlbmVycyBsaXN0ZW5pbmcgdG8gYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7TnVtYmVyfSBUaGUgbnVtYmVyIG9mIGxpc3RlbmVycy5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5saXN0ZW5lckNvdW50ID0gZnVuY3Rpb24gbGlzdGVuZXJDb3VudChldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKCFsaXN0ZW5lcnMpIHJldHVybiAwO1xuICBpZiAobGlzdGVuZXJzLmZuKSByZXR1cm4gMTtcbiAgcmV0dXJuIGxpc3RlbmVycy5sZW5ndGg7XG59O1xuXG4vKipcbiAqIENhbGxzIGVhY2ggb2YgdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtCb29sZWFufSBgdHJ1ZWAgaWYgdGhlIGV2ZW50IGhhZCBsaXN0ZW5lcnMsIGVsc2UgYGZhbHNlYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5lbWl0ID0gZnVuY3Rpb24gZW1pdChldmVudCwgYTEsIGEyLCBhMywgYTQsIGE1KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghdGhpcy5fZXZlbnRzW2V2dF0pIHJldHVybiBmYWxzZTtcblxuICB2YXIgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF1cbiAgICAsIGxlbiA9IGFyZ3VtZW50cy5sZW5ndGhcbiAgICAsIGFyZ3NcbiAgICAsIGk7XG5cbiAgaWYgKGxpc3RlbmVycy5mbikge1xuICAgIGlmIChsaXN0ZW5lcnMub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgc3dpdGNoIChsZW4pIHtcbiAgICAgIGNhc2UgMTogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgMjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSksIHRydWU7XG4gICAgICBjYXNlIDM6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyKSwgdHJ1ZTtcbiAgICAgIGNhc2UgNDogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzKSwgdHJ1ZTtcbiAgICAgIGNhc2UgNTogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCksIHRydWU7XG4gICAgICBjYXNlIDY6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMywgYTQsIGE1KSwgdHJ1ZTtcbiAgICB9XG5cbiAgICBmb3IgKGkgPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGkgPCBsZW47IGkrKykge1xuICAgICAgYXJnc1tpIC0gMV0gPSBhcmd1bWVudHNbaV07XG4gICAgfVxuXG4gICAgbGlzdGVuZXJzLmZuLmFwcGx5KGxpc3RlbmVycy5jb250ZXh0LCBhcmdzKTtcbiAgfSBlbHNlIHtcbiAgICB2YXIgbGVuZ3RoID0gbGlzdGVuZXJzLmxlbmd0aFxuICAgICAgLCBqO1xuXG4gICAgZm9yIChpID0gMDsgaSA8IGxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAobGlzdGVuZXJzW2ldLm9uY2UpIHRoaXMucmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGxpc3RlbmVyc1tpXS5mbiwgdW5kZWZpbmVkLCB0cnVlKTtcblxuICAgICAgc3dpdGNoIChsZW4pIHtcbiAgICAgICAgY2FzZSAxOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCk7IGJyZWFrO1xuICAgICAgICBjYXNlIDI6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSk7IGJyZWFrO1xuICAgICAgICBjYXNlIDM6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIpOyBicmVhaztcbiAgICAgICAgY2FzZSA0OiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEsIGEyLCBhMyk7IGJyZWFrO1xuICAgICAgICBkZWZhdWx0OlxuICAgICAgICAgIGlmICghYXJncykgZm9yIChqID0gMSwgYXJncyA9IG5ldyBBcnJheShsZW4gLTEpOyBqIDwgbGVuOyBqKyspIHtcbiAgICAgICAgICAgIGFyZ3NbaiAtIDFdID0gYXJndW1lbnRzW2pdO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIGxpc3RlbmVyc1tpXS5mbi5hcHBseShsaXN0ZW5lcnNbaV0uY29udGV4dCwgYXJncyk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcmV0dXJuIHRydWU7XG59O1xuXG4vKipcbiAqIEFkZCBhIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gW2NvbnRleHQ9dGhpc10gVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uID0gZnVuY3Rpb24gb24oZXZlbnQsIGZuLCBjb250ZXh0KSB7XG4gIHJldHVybiBhZGRMaXN0ZW5lcih0aGlzLCBldmVudCwgZm4sIGNvbnRleHQsIGZhbHNlKTtcbn07XG5cbi8qKlxuICogQWRkIGEgb25lLXRpbWUgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub25jZSA9IGZ1bmN0aW9uIG9uY2UoZXZlbnQsIGZuLCBjb250ZXh0KSB7XG4gIHJldHVybiBhZGRMaXN0ZW5lcih0aGlzLCBldmVudCwgZm4sIGNvbnRleHQsIHRydWUpO1xufTtcblxuLyoqXG4gKiBSZW1vdmUgdGhlIGxpc3RlbmVycyBvZiBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIE9ubHkgcmVtb3ZlIHRoZSBsaXN0ZW5lcnMgdGhhdCBtYXRjaCB0aGlzIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IE9ubHkgcmVtb3ZlIHRoZSBsaXN0ZW5lcnMgdGhhdCBoYXZlIHRoaXMgY29udGV4dC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBPbmx5IHJlbW92ZSBvbmUtdGltZSBsaXN0ZW5lcnMuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXIgPSBmdW5jdGlvbiByZW1vdmVMaXN0ZW5lcihldmVudCwgZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIHRoaXM7XG4gIGlmICghZm4pIHtcbiAgICBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gICAgcmV0dXJuIHRoaXM7XG4gIH1cblxuICB2YXIgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKGxpc3RlbmVycy5mbikge1xuICAgIGlmIChcbiAgICAgIGxpc3RlbmVycy5mbiA9PT0gZm4gJiZcbiAgICAgICghb25jZSB8fCBsaXN0ZW5lcnMub25jZSkgJiZcbiAgICAgICghY29udGV4dCB8fCBsaXN0ZW5lcnMuY29udGV4dCA9PT0gY29udGV4dClcbiAgICApIHtcbiAgICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICB9XG4gIH0gZWxzZSB7XG4gICAgZm9yICh2YXIgaSA9IDAsIGV2ZW50cyA9IFtdLCBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChcbiAgICAgICAgbGlzdGVuZXJzW2ldLmZuICE9PSBmbiB8fFxuICAgICAgICAob25jZSAmJiAhbGlzdGVuZXJzW2ldLm9uY2UpIHx8XG4gICAgICAgIChjb250ZXh0ICYmIGxpc3RlbmVyc1tpXS5jb250ZXh0ICE9PSBjb250ZXh0KVxuICAgICAgKSB7XG4gICAgICAgIGV2ZW50cy5wdXNoKGxpc3RlbmVyc1tpXSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy9cbiAgICAvLyBSZXNldCB0aGUgYXJyYXksIG9yIHJlbW92ZSBpdCBjb21wbGV0ZWx5IGlmIHdlIGhhdmUgbm8gbW9yZSBsaXN0ZW5lcnMuXG4gICAgLy9cbiAgICBpZiAoZXZlbnRzLmxlbmd0aCkgdGhpcy5fZXZlbnRzW2V2dF0gPSBldmVudHMubGVuZ3RoID09PSAxID8gZXZlbnRzWzBdIDogZXZlbnRzO1xuICAgIGVsc2UgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vKipcbiAqIFJlbW92ZSBhbGwgbGlzdGVuZXJzLCBvciB0aG9zZSBvZiB0aGUgc3BlY2lmaWVkIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBbZXZlbnRdIFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUFsbExpc3RlbmVycyA9IGZ1bmN0aW9uIHJlbW92ZUFsbExpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0O1xuXG4gIGlmIChldmVudCkge1xuICAgIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG4gICAgaWYgKHRoaXMuX2V2ZW50c1tldnRdKSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH0gZWxzZSB7XG4gICAgdGhpcy5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICAgIHRoaXMuX2V2ZW50c0NvdW50ID0gMDtcbiAgfVxuXG4gIHJldHVybiB0aGlzO1xufTtcblxuLy9cbi8vIEFsaWFzIG1ldGhvZHMgbmFtZXMgYmVjYXVzZSBwZW9wbGUgcm9sbCBsaWtlIHRoYXQuXG4vL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vZmYgPSBFdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUxpc3RlbmVyO1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5hZGRMaXN0ZW5lciA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUub247XG5cbi8vXG4vLyBFeHBvc2UgdGhlIHByZWZpeC5cbi8vXG5FdmVudEVtaXR0ZXIucHJlZml4ZWQgPSBwcmVmaXg7XG5cbi8vXG4vLyBBbGxvdyBgRXZlbnRFbWl0dGVyYCB0byBiZSBpbXBvcnRlZCBhcyBtb2R1bGUgbmFtZXNwYWNlLlxuLy9cbkV2ZW50RW1pdHRlci5FdmVudEVtaXR0ZXIgPSBFdmVudEVtaXR0ZXI7XG5cbi8vXG4vLyBFeHBvc2UgdGhlIG1vZHVsZS5cbi8vXG5pZiAoJ3VuZGVmaW5lZCcgIT09IHR5cGVvZiBtb2R1bGUpIHtcbiAgbW9kdWxlLmV4cG9ydHMgPSBFdmVudEVtaXR0ZXI7XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgbG9hZFN0YXRlLCBzYXZlU3RhdGUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IE1ldHJvcG9saXNTY2VuZSB9IGZyb20gJy4vc2NlbmVzL01ldHJvcG9saXNTY2VuZSc7XG5pbXBvcnQgeyBpbml0VUkgfSBmcm9tICcuL3VpJztcbmltcG9ydCB7IGdhbWVCdXMgfSBmcm9tICcuL2V2ZW50cyc7XG5pbXBvcnQgdHlwZSB7IEZpYmVyS2luZCwgSHVkU25hcHNob3QsIE1pY3JvYmVLaW5kLCBTYXZlUmVjb3JkIH0gZnJvbSAnLi90eXBlcyc7XG5cbmNvbnN0IERFRkFVTFRfUkVDT1JEOiBTYXZlUmVjb3JkID0geyBiZXN0RGF5OiAxLCBiZXN0U2NmYTogMCB9O1xuXG5hc3luYyBmdW5jdGlvbiBib290KCk6IFByb21pc2U8dm9pZD4ge1xuICAvLyBXYWl0IGZvciBvZmZsaW5lIE9GTCBmb250cyBiZWZvcmUgcmVuZGVyaW5nIGNhbnZhcyBsYWJlbHNcbiAgaWYgKGRvY3VtZW50LmZvbnRzPy5yZWFkeSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIElnbm9yZSBmb250IGxvYWQgcmVqZWN0aW9uc1xuICAgIH1cbiAgfVxuXG4gIGluaXRVSSgpO1xuXG4gIGNvbnN0IHNhdmVkID0gYXdhaXQgbG9hZFN0YXRlPFNhdmVSZWNvcmQ+KCdtaWNyb2JlX21ldHJvcG9saXNfcmVjb3JkJywgREVGQVVMVF9SRUNPUkQpO1xuICBjb25zdCBiZXN0RGF5ID0gTnVtYmVyLmlzRmluaXRlKHNhdmVkPy5iZXN0RGF5KSA/IHNhdmVkLmJlc3REYXkgOiAxO1xuICBjb25zdCBiZXN0U2NmYSA9IE51bWJlci5pc0Zpbml0ZShzYXZlZD8uYmVzdFNjZmEpID8gc2F2ZWQuYmVzdFNjZmEgOiAwO1xuXG4gIGNvbnN0IHNjZW5lID0gbmV3IE1ldHJvcG9saXNTY2VuZSgpO1xuICBzY2VuZS5iZXN0RGF5ID0gYmVzdERheTtcbiAgc2NlbmUuYmVzdFNjZmEgPSBiZXN0U2NmYTtcbiAgc2NlbmUub25SZWNvcmRVcGRhdGVkID0gKGRheTogbnVtYmVyLCB0b3RhbFNjZmE6IG51bWJlcikgPT4ge1xuICAgIHZvaWQgc2F2ZVN0YXRlKCdtaWNyb2JlX21ldHJvcG9saXNfcmVjb3JkJywgeyBiZXN0RGF5OiBkYXksIGJlc3RTY2ZhOiB0b3RhbFNjZmEgfSk7XG4gIH07XG5cbiAgY29uc3QgZ2FtZSA9IG5ldyBQaGFzZXIuR2FtZSh7XG4gICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgcGFyZW50OiAnZ2FtZS1jb250YWluZXInLFxuICAgIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCxcbiAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMjMxNzJiJyxcbiAgICBzY2FsZToge1xuICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgIGF1dG9DZW50ZXI6IFBoYXNlci5TY2FsZS5OT19DRU5URVIsXG4gICAgfSxcbiAgICByZW5kZXI6IHtcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICB9LFxuICAgIHNjZW5lOiBbc2NlbmVdLFxuICB9KTtcblxuICAvLyBIYW5kbGUgV2ViR0wgY29udGV4dCBsb3NzIGdyYWNlZnVsbHlcbiAgZ2FtZS5ldmVudHMub25jZSgncmVhZHknLCAoKSA9PiB7XG4gICAgY29uc3QgY2FudmFzID0gZ2FtZS5jYW52YXM7XG4gICAgaWYgKGNhbnZhcykge1xuICAgICAgY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZSkgPT4ge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICB9KTtcbiAgICB9XG4gIH0pO1xuXG4gIC8vIEtlZXAgd2luZG93LmdhbWUgaGFuZGxlIHN5bmNlZCBmb3IgZGV0ZXJtaW5pc3RpYyBwbGF5dGVzdGluZ1xuICBjb25zdCBzeW5jV2luZG93SGFuZGxlID0gKHNuYXA6IEh1ZFNuYXBzaG90KSA9PiB7XG4gICAgd2luZG93LmdhbWUgPSB7XG4gICAgICBzdGF0ZToge1xuICAgICAgICBzY3JlZW46IHNuYXAuc2NyZWVuLFxuICAgICAgICBzY29yZTogc25hcC50b3RhbFNjZmEsXG4gICAgICAgIGxpdmVzOiBzbmFwLm11Y3VzSW50ZWdyaXR5LFxuICAgICAgICBkYXk6IHNuYXAuZGF5LFxuICAgICAgICBzY2ZhOiBzbmFwLnNjZmEsXG4gICAgICAgIG11Y3VzSW50ZWdyaXR5OiBzbmFwLm11Y3VzSW50ZWdyaXR5LFxuICAgICAgICBmaWJlclN1cHBseTogc25hcC5maWJlclN1cHBseSxcbiAgICAgICAgc3VnYXJMb2FkOiBzbmFwLnN1Z2FyTG9hZCxcbiAgICAgICAgZGl2ZXJzaXR5Q291bnQ6IHNuYXAuZGl2ZXJzaXR5Q291bnQsXG4gICAgICAgIG1pY3JvYmVDb3VudDogc25hcC5taWNyb2JlQ291bnQsXG4gICAgICAgIHBhdGhvZ2VuQ291bnQ6IHNuYXAucGF0aG9nZW5Db3VudCxcbiAgICAgICAgYWxlcnQ6IHNuYXAuYWxlcnQsXG4gICAgICAgIHBsYXllcjogeyB4OiA2NDAsIHk6IDM4NSB9LFxuICAgICAgfSxcbiAgICAgIHNpbTogKHNlY29uZHM6IG51bWJlcikgPT4gc2NlbmUuc2ltKHNlY29uZHMpLFxuICAgICAgcGF1c2U6ICgpID0+IHNjZW5lLnNldFBhdXNlZCh0cnVlKSxcbiAgICAgIHJlc3VtZTogKCkgPT4gc2NlbmUuc2V0UGF1c2VkKGZhbHNlKSxcbiAgICAgIHN0YXJ0OiAoKSA9PiBzY2VuZS5zdGFydEdhbWUoKSxcbiAgICAgIHJlc3RhcnQ6ICgpID0+IHNjZW5lLnJlc3RhcnRHYW1lKCksXG4gICAgICBkZXBsb3lGaWJlcjogKGtpbmQ/OiBGaWJlcktpbmQsIHg/OiBudW1iZXIsIHk/OiBudW1iZXIpID0+IHNjZW5lLmRlcGxveUZpYmVyKGtpbmQsIHgsIHkpLFxuICAgICAgdHJpZ2dlck11Y3VzU3VyZ2U6ICgpID0+IHNjZW5lLnRyaWdnZXJNdWN1c1N1cmdlKCksXG4gICAgICBidWlsZE9yVXBncmFkZUh1YjogKHBhZEluZGV4OiBudW1iZXIsIGtpbmQ/OiBNaWNyb2JlS2luZCkgPT4gc2NlbmUuYnVpbGRPclVwZ3JhZGVIdWIocGFkSW5kZXgsIGtpbmQpLFxuICAgIH07XG4gIH07XG5cbiAgZ2FtZUJ1cy5vbignaHVkVXBkYXRlJywgc3luY1dpbmRvd0hhbmRsZSk7XG59XG5cbnZvaWQgYm9vdCgpO1xuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7XG4gIENPUkFMX1BBRFMsXG4gIERBWV9EVVJBVElPTl9TRUMsXG4gIEZJQkVSX0NPTkZJRyxcbiAgSFVCX0NPTkZJRyxcbiAgTEFHT09OX0NYLFxuICBMQUdPT05fQ1ksXG4gIE1BWF9EQVlTLFxuICBNVUNVU19TVVJHRV9DT1NULFxuICBNVUNVU19TVVJHRV9EVVJBVElPTixcbiAgVFJFTkNIX1JYLFxuICBUUkVOQ0hfUlksXG4gIFRSRU5DSF9TRUdNRU5UUyxcbiAgV09STERfSCxcbiAgV09STERfVyxcbn0gZnJvbSAnLi4vY29uZmlnJztcbmltcG9ydCB7IHNvdW5kIH0gZnJvbSAnLi4vYXVkaW8nO1xuaW1wb3J0IHsgZ2FtZUJ1cyB9IGZyb20gJy4uL2V2ZW50cyc7XG5pbXBvcnQgdHlwZSB7IEFsZXJ0S2luZCwgRmliZXJLaW5kLCBIdWJTdGF0ZSwgSHVkU25hcHNob3QsIE1pY3JvYmVLaW5kLCBTY3JlZW5TdGF0ZSB9IGZyb20gJy4uL3R5cGVzJztcblxuaW50ZXJmYWNlIE1pY3JvYmVFbnRpdHkge1xuICBpZDogbnVtYmVyO1xuICBraW5kOiBNaWNyb2JlS2luZDtcbiAgaHViSW5kZXg6IG51bWJlcjtcbiAgc3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICBiYXNlU2NhbGU6IG51bWJlcjtcbiAgcGhhc2U6IG51bWJlcjtcbiAgY2VsZWJyYXRlVGltZXI6IG51bWJlcjtcbiAgZWF0Q29vbGRvd246IG51bWJlcjtcbiAgdGFyZ2V0RmliZXJJZDogbnVtYmVyIHwgbnVsbDtcbn1cblxuaW50ZXJmYWNlIEltbXVuZUVudGl0eSB7XG4gIGlkOiBudW1iZXI7XG4gIHNwcml0ZTogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgYW5nbGU6IG51bWJlcjtcbiAgb3JiaXRTcGVlZDogbnVtYmVyO1xuICBhdHRhY2tDb29sZG93bjogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgUGF0aG9nZW5FbnRpdHkge1xuICBpZDogbnVtYmVyO1xuICBzcHJpdGU6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIGhwOiBudW1iZXI7XG4gIG1heEhwOiBudW1iZXI7XG4gIHRhcmdldFNlZ21lbnQ6IG51bWJlcjtcbiAgc3BlZWQ6IG51bWJlcjtcbiAgYXR0YWNrVGltZXI6IG51bWJlcjtcbiAgZmxhc2hUaW1lcjogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgRmliZXJUb2tlbiB7XG4gIGlkOiBudW1iZXI7XG4gIGtpbmQ6IEZpYmVyS2luZDtcbiAgc3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICBiaXRlc0xlZnQ6IG51bWJlcjtcbiAgYWdlOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBTdWdhclRva2VuIHtcbiAgaWQ6IG51bWJlcjtcbiAgc3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICBhZ2U6IG51bWJlcjtcbiAgbWF4QWdlOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBTdXJnZU9yYiB7XG4gIGFuZ2xlOiBudW1iZXI7XG4gIHNwZWVkOiBudW1iZXI7XG4gIHNwcml0ZTogUGhhc2VyLkdhbWVPYmplY3RzLkFyYztcbiAgbGlmZTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgU3BhcmtsZVBhcnRpY2xlIHtcbiAgc3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xuICBzdGFydFNjYWxlOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBGbG9hdGluZ0xhYmVsIHtcbiAgdGV4dDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHZ5OiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgSHViVmlzdWFsIHtcbiAgcGFkSW5kZXg6IG51bWJlcjtcbiAgcGFkUmluZzogUGhhc2VyLkdhbWVPYmplY3RzLkFyYztcbiAgcGx1c1RleHQ6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBzcHJpdGU6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZSB8IG51bGw7XG4gIGxldmVsVGV4dDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIGF1cmE6IFBoYXNlci5HYW1lT2JqZWN0cy5BcmM7XG4gIGhpdFpvbmU6IFBoYXNlci5HYW1lT2JqZWN0cy5ab25lO1xufVxuXG5leHBvcnQgY2xhc3MgTWV0cm9wb2xpc1NjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHJpdmF0ZSBzY3JlZW46IFNjcmVlblN0YXRlID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBwYXVzZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBzcGVlZE11bHRpcGxpZXIgPSAxO1xuICBwcml2YXRlIHNlbGVjdGVkRmliZXI6IEZpYmVyS2luZCA9ICdncmVlbnMnO1xuXG4gIC8vIENvcmUgc2ltIG51bWJlcnNcbiAgcHJpdmF0ZSBkYXkgPSAxO1xuICBwcml2YXRlIGRheUVsYXBzZWQgPSAwO1xuICBwcml2YXRlIHNjZmEgPSA0NTtcbiAgcHJpdmF0ZSB0b3RhbFNjZmEgPSA0NTtcbiAgcHJpdmF0ZSBlbmVyZ3kgPSA3MDtcbiAgcHJpdmF0ZSByZWFkb25seSBtYXhFbmVyZ3kgPSAxMDA7XG4gIHByaXZhdGUgZmliZXJTdXBwbHkgPSA2ODtcbiAgcHJpdmF0ZSBzdWdhckxvYWQgPSA4O1xuICBwcml2YXRlIHRyZW5jaFNlZ21lbnRzOiBudW1iZXJbXSA9IFtdO1xuICBwcml2YXRlIHBhdGhvZ2Vuc0NsZWFyZWQgPSAwO1xuICBwcml2YXRlIG91dGNvbWVSZWFzb24gPSAnJztcblxuICAvLyBEeW5hbWljIGV2ZW50IHRpbWVyc1xuICBwcml2YXRlIG11Y3VzU3VyZ2VUaW1lciA9IDA7XG4gIHByaXZhdGUgc3VnYXJDcmFzaFRpbWVyID0gMDtcbiAgcHJpdmF0ZSBqdW5rU2hpZnRUaW1lciA9IDA7XG4gIHByaXZhdGUganVua1NoaWZ0VHJpZ2dlcmVkRm9yRGF5ID0gMDtcbiAgcHJpdmF0ZSBzdWdhclNwYXduVGltZXIgPSAyLjU7XG4gIHByaXZhdGUgcGF0aG9nZW5TcGF3blRpbWVyID0gNC41O1xuICBwcml2YXRlIGZhbWluZURlY2F5VGltZXIgPSAwO1xuICBwcml2YXRlIHNpbVRpbWUgPSAwO1xuICBwcml2YXRlIGh1ZEVtaXRBY2N1bSA9IDA7XG4gIHByaXZhdGUgbmV4dEVudGl0eUlkID0gMTtcblxuICAvLyBQZXJzaXN0ZW50IGxpZmV0aW1lIHJlY29yZHMgc3luY2VkIGZyb20gbWFpbi50c1xuICBwdWJsaWMgYmVzdERheSA9IDE7XG4gIHB1YmxpYyBiZXN0U2NmYSA9IDA7XG4gIHB1YmxpYyBvblJlY29yZFVwZGF0ZWQ/OiAoZGF5OiBudW1iZXIsIHRvdGFsU2NmYTogbnVtYmVyKSA9PiB2b2lkO1xuXG4gIC8vIFdvcmxkIGdyYXBoaWNzICYgZW50aXR5IGNvbGxlY3Rpb25zXG4gIHByaXZhdGUgYmdJbWFnZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBjdXJyZW50R3JhcGhpY3MhOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgdHJlbmNoR3JhcGhpY3MhOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgaGF6ZU92ZXJsYXkhOiBQaGFzZXIuR2FtZU9iamVjdHMuUmVjdGFuZ2xlO1xuICBwcml2YXRlIGh1YlN0YXRlczogSHViU3RhdGVbXSA9IFtdO1xuICBwcml2YXRlIGh1YlZpc3VhbHM6IEh1YlZpc3VhbFtdID0gW107XG4gIHByaXZhdGUgbWljcm9iZXM6IE1pY3JvYmVFbnRpdHlbXSA9IFtdO1xuICBwcml2YXRlIGltbXVuZUNlbGxzOiBJbW11bmVFbnRpdHlbXSA9IFtdO1xuICBwcml2YXRlIHBhdGhvZ2VuczogUGF0aG9nZW5FbnRpdHlbXSA9IFtdO1xuICBwcml2YXRlIGZpYmVyczogRmliZXJUb2tlbltdID0gW107XG4gIHByaXZhdGUgc3VnYXJzOiBTdWdhclRva2VuW10gPSBbXTtcbiAgcHJpdmF0ZSBzdXJnZU9yYnM6IFN1cmdlT3JiW10gPSBbXTtcbiAgcHJpdmF0ZSBzcGFya2xlczogU3BhcmtsZVBhcnRpY2xlW10gPSBbXTtcbiAgcHJpdmF0ZSBmbG9hdExhYmVsczogRmxvYXRpbmdMYWJlbFtdID0gW107XG5cbiAgcHJpdmF0ZSByZXNpemVIYW5kbGVyPzogKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB2b2lkO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKCdNZXRyb3BvbGlzU2NlbmUnKTtcbiAgfVxuXG4gIHB1YmxpYyBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgnZ3V0X3JlZWZfYmcnLCAnYXNzZXRzL2JhY2tncm91bmRzL2d1dF9yZWVmX2JnLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnbWljcm9iZV9iaWZpZG8nLCAnYXNzZXRzL3Nwcml0ZXMvbWljcm9iZV9iaWZpZG8ucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdtaWNyb2JlX2xhY3RvJywgJ2Fzc2V0cy9zcHJpdGVzL21pY3JvYmVfbGFjdG8ucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdtaWNyb2JlX2Fra2VyJywgJ2Fzc2V0cy9zcHJpdGVzL21pY3JvYmVfYWtrZXIucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdpbW11bmVfY2VsbCcsICdhc3NldHMvc3ByaXRlcy9pbW11bmVfY2VsbC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3BhdGhvZ2VuJywgJ2Fzc2V0cy9zcHJpdGVzL3BhdGhvZ2VuLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnaHViX2NvcmFsJywgJ2Fzc2V0cy9zcHJpdGVzL2h1Yl9jb3JhbC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuc3ByaXRlc2hlZXQoJ2RpZXRfaXRlbXMnLCAnYXNzZXRzL3Nwcml0ZXMvZGlldF9pdGVtc180eDEucG5nJywge1xuICAgICAgZnJhbWVXaWR0aDogNTEyLFxuICAgICAgZnJhbWVIZWlnaHQ6IDUxMixcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBjcmVhdGUoKTogdm9pZCB7XG4gICAgdGhpcy5lbnN1cmVTcGFya2xlVGV4dHVyZSgpO1xuICAgIHRoaXMucmVzZXRDb2xsZWN0aW9ucygpO1xuXG4gICAgLy8gQmFja2dyb3VuZCBjb3JhbC1yZWVmIGxhZ29vblxuICAgIHRoaXMuYmdJbWFnZSA9IHRoaXMuYWRkLmltYWdlKExBR09PTl9DWCwgTEFHT09OX0NZLCAnZ3V0X3JlZWZfYmcnKS5zZXREZXB0aCgwKTtcbiAgICB0aGlzLmJnSW1hZ2Uuc2V0RGlzcGxheVNpemUoV09STERfVyArIDQwLCBXT1JMRF9IICsgNDApO1xuXG4gICAgLy8gQW5pbWF0ZWQgbHVtZW4gY3VycmVudHMgbGF5ZXJcbiAgICB0aGlzLmN1cnJlbnRHcmFwaGljcyA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMik7XG5cbiAgICAvLyBPdXRlciBtdWN1cyBiYXJyaWVyIHRyZW5jaCBsYXllclxuICAgIHRoaXMudHJlbmNoR3JhcGhpY3MgPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDQpO1xuXG4gICAgLy8gU3VidGxlIGF0bW9zcGhlcmUgaGF6ZSBmb3IgU3VnYXIgQ3Jhc2ggLyBGYW1pbmVcbiAgICB0aGlzLmhhemVPdmVybGF5ID0gdGhpcy5hZGRcbiAgICAgIC5yZWN0YW5nbGUoTEFHT09OX0NYLCBMQUdPT05fQ1ksIFdPUkxEX1cgKyA4MCwgV09STERfSCArIDgwLCAweDliMjIyNiwgMClcbiAgICAgIC5zZXREZXB0aCgyNSk7XG5cbiAgICAvLyBCdWlsZCA2IGNvcmFsIHBhZCBzbG90c1xuICAgIHRoaXMuY3JlYXRlQ29yYWxQYWRzKCk7XG5cbiAgICAvLyBJbml0aWFsaXplIHdvcmxkIGZvciBsaXZlIHRpdGxlIGJhY2tncm91bmRcbiAgICB0aGlzLmluaXRpYWxpemVSdW5TdGF0ZSgndGl0bGUnKTtcblxuICAgIC8vIFBvaW50ZXIgaW5wdXQgZm9yIGRlcGxveWluZyBmaWJlcnMgb3IgemFwcGluZyBzdWdhci9wYXRob2dlbnNcbiAgICB0aGlzLmlucHV0Lm9uKCdwb2ludGVyZG93bicsIChwb2ludGVyOiBQaGFzZXIuSW5wdXQuUG9pbnRlcikgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5wYXVzZWQpIHJldHVybjtcbiAgICAgIHNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBjb25zdCB3eCA9IHBvaW50ZXIud29ybGRYO1xuICAgICAgY29uc3Qgd3kgPSBwb2ludGVyLndvcmxkWTtcbiAgICAgIHRoaXMuaGFuZGxlTGFnb29uVGFwKHd4LCB3eSk7XG4gICAgfSk7XG5cbiAgICAvLyBTdWJzY3JpYmUgdG8gVUkgZXZlbnQgYnVzXG4gICAgdGhpcy5iaW5kQnVzRXZlbnRzKCk7XG5cbiAgICAvLyBSZXNwb25zaXZlIGNhbWVyYSBsYXlvdXRcbiAgICB0aGlzLnVwZGF0ZUNhbWVyYUxheW91dCh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCk7XG4gICAgdGhpcy5yZXNpemVIYW5kbGVyID0gKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB7XG4gICAgICB0aGlzLnVwZGF0ZUNhbWVyYUxheW91dChnYW1lU2l6ZS53aWR0aCwgZ2FtZVNpemUuaGVpZ2h0KTtcbiAgICB9O1xuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIHRoaXMucmVzaXplSGFuZGxlcik7XG5cbiAgICB0aGlzLmV2ZW50cy5vbmNlKCdzaHV0ZG93bicsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLnJlc2l6ZUhhbmRsZXIpIHtcbiAgICAgICAgdGhpcy5zY2FsZS5vZmYoJ3Jlc2l6ZScsIHRoaXMucmVzaXplSGFuZGxlcik7XG4gICAgICB9XG4gICAgICB0aGlzLnVuYmluZEJ1c0V2ZW50cygpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5lbWl0SHVkU25hcHNob3QoKTtcbiAgfVxuXG4gIHByaXZhdGUgZW5zdXJlU3BhcmtsZVRleHR1cmUoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMudGV4dHVyZXMuZXhpc3RzKCdzcGFya2xlX2RvdCcpKSByZXR1cm47XG4gICAgY29uc3QgY2FudmFzVGV4ID0gdGhpcy50ZXh0dXJlcy5jcmVhdGVDYW52YXMoJ3NwYXJrbGVfZG90JywgMzIsIDMyKTtcbiAgICBpZiAoIWNhbnZhc1RleCkgcmV0dXJuO1xuICAgIGNvbnN0IGN0eCA9IGNhbnZhc1RleC5nZXRDb250ZXh0KCk7XG4gICAgY3R4LmNsZWFyUmVjdCgwLCAwLCAzMiwgMzIpO1xuICAgIC8vIFNvZnQgZ2xvd2luZyA0LXBvaW50IHN0YXIgc3BhcmtsZVxuICAgIGNvbnN0IGdyYWQgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoMTYsIDE2LCAxLCAxNiwgMTYsIDE1KTtcbiAgICBncmFkLmFkZENvbG9yU3RvcCgwLCAncmdiYSgyNTUsMjU1LDI1NSwxKScpO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAuNDUsICdyZ2JhKDI1NSwyNTUsMjU1LDAuODUpJyk7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMjU1LDI1NSwyNTUsMCknKTtcbiAgICBjdHguZmlsbFN0eWxlID0gZ3JhZDtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYygxNiwgMTYsIDE1LCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjYW52YXNUZXgucmVmcmVzaCgpO1xuICB9XG5cbiAgcHJpdmF0ZSByZXNldENvbGxlY3Rpb25zKCk6IHZvaWQge1xuICAgIHRoaXMubWljcm9iZXMgPSBbXTtcbiAgICB0aGlzLmltbXVuZUNlbGxzID0gW107XG4gICAgdGhpcy5wYXRob2dlbnMgPSBbXTtcbiAgICB0aGlzLmZpYmVycyA9IFtdO1xuICAgIHRoaXMuc3VnYXJzID0gW107XG4gICAgdGhpcy5zdXJnZU9yYnMgPSBbXTtcbiAgICB0aGlzLnNwYXJrbGVzID0gW107XG4gICAgdGhpcy5mbG9hdExhYmVscyA9IFtdO1xuICAgIHRoaXMuaHViU3RhdGVzID0gW107XG4gICAgdGhpcy5odWJWaXN1YWxzID0gW107XG4gIH1cblxuICBwcml2YXRlIGNsZWFyRHluYW1pY0VudGl0aWVzKCk6IHZvaWQge1xuICAgIGZvciAoY29uc3QgbSBvZiB0aGlzLm1pY3JvYmVzKSBtLnNwcml0ZS5kZXN0cm95KCk7XG4gICAgZm9yIChjb25zdCBpYyBvZiB0aGlzLmltbXVuZUNlbGxzKSBpYy5zcHJpdGUuZGVzdHJveSgpO1xuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLnBhdGhvZ2VucykgcC5zcHJpdGUuZGVzdHJveSgpO1xuICAgIGZvciAoY29uc3QgZiBvZiB0aGlzLmZpYmVycykgZi5zcHJpdGUuZGVzdHJveSgpO1xuICAgIGZvciAoY29uc3QgcyBvZiB0aGlzLnN1Z2Fycykgcy5zcHJpdGUuZGVzdHJveSgpO1xuICAgIGZvciAoY29uc3QgbyBvZiB0aGlzLnN1cmdlT3Jicykgby5zcHJpdGUuZGVzdHJveSgpO1xuICAgIGZvciAoY29uc3Qgc3Agb2YgdGhpcy5zcGFya2xlcykgc3Auc3ByaXRlLmRlc3Ryb3koKTtcbiAgICBmb3IgKGNvbnN0IGZsIG9mIHRoaXMuZmxvYXRMYWJlbHMpIGZsLnRleHQuZGVzdHJveSgpO1xuXG4gICAgdGhpcy5taWNyb2JlcyA9IFtdO1xuICAgIHRoaXMuaW1tdW5lQ2VsbHMgPSBbXTtcbiAgICB0aGlzLnBhdGhvZ2VucyA9IFtdO1xuICAgIHRoaXMuZmliZXJzID0gW107XG4gICAgdGhpcy5zdWdhcnMgPSBbXTtcbiAgICB0aGlzLnN1cmdlT3JicyA9IFtdO1xuICAgIHRoaXMuc3BhcmtsZXMgPSBbXTtcbiAgICB0aGlzLmZsb2F0TGFiZWxzID0gW107XG4gIH1cblxuICBwcml2YXRlIGNyZWF0ZUNvcmFsUGFkcygpOiB2b2lkIHtcbiAgICBDT1JBTF9QQURTLmZvckVhY2goKHBhZCwgaWR4KSA9PiB7XG4gICAgICBjb25zdCBhdXJhID0gdGhpcy5hZGRcbiAgICAgICAgLmNpcmNsZShwYWQueCwgcGFkLnksIDY0LCAweDRkZTRkMCwgMC4wOClcbiAgICAgICAgLnNldERlcHRoKDUpO1xuXG4gICAgICBjb25zdCBwYWRSaW5nID0gdGhpcy5hZGRcbiAgICAgICAgLmNpcmNsZShwYWQueCwgcGFkLnksIDQ2LCAweDI0MTUzMSwgMC4zMilcbiAgICAgICAgLnNldFN0cm9rZVN0eWxlKDMsIDB4ZmZkMWIzLCAwLjcpXG4gICAgICAgIC5zZXREZXB0aCg2KTtcblxuICAgICAgY29uc3QgcGx1c1RleHQgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dChwYWQueCwgcGFkLnksICcrJywge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdcIkxpbGl0YSBPbmVcIiwgc2Fucy1zZXJpZicsXG4gICAgICAgICAgZm9udFNpemU6ICczMHB4JyxcbiAgICAgICAgICBjb2xvcjogJyNmZmY2ZWMnLFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgICAgLnNldERlcHRoKDcpO1xuXG4gICAgICBjb25zdCBsZXZlbFRleHQgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dChwYWQueCwgcGFkLnkgKyA0NiwgJycsIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnXCJMaWxpdGEgT25lXCIsIHNhbnMtc2VyaWYnLFxuICAgICAgICAgIGZvbnRTaXplOiAnMTVweCcsXG4gICAgICAgICAgY29sb3I6ICcjZmZkMTY2JyxcbiAgICAgICAgICBzdHJva2U6ICcjMjQxNTMxJyxcbiAgICAgICAgICBzdHJva2VUaGlja25lc3M6IDQsXG4gICAgICAgIH0pXG4gICAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgICAuc2V0RGVwdGgoMTIpO1xuXG4gICAgICBjb25zdCBoaXRab25lID0gdGhpcy5hZGRcbiAgICAgICAgLnpvbmUocGFkLngsIHBhZC55LCA5NiwgOTYpXG4gICAgICAgIC5zZXRJbnRlcmFjdGl2ZSh7IHVzZUhhbmRDdXJzb3I6IHRydWUgfSlcbiAgICAgICAgLnNldERlcHRoKDE0KTtcblxuICAgICAgaGl0Wm9uZS5vbigncG9pbnRlcmRvd24nLCAoXG4gICAgICAgIF9wb2ludGVyOiBQaGFzZXIuSW5wdXQuUG9pbnRlcixcbiAgICAgICAgX2x4OiBudW1iZXIsXG4gICAgICAgIF9seTogbnVtYmVyLFxuICAgICAgICBldmVudDogUGhhc2VyLlR5cGVzLklucHV0LkV2ZW50RGF0YVxuICAgICAgKSA9PiB7XG4gICAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMucGF1c2VkKSByZXR1cm47XG4gICAgICAgIGV2ZW50LnN0b3BQcm9wYWdhdGlvbigpO1xuICAgICAgICBzb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICBzb3VuZC5wbGF5U2Z4KCd1aV9jbGljaycsIHsgdm9sdW1lOiAwLjY1IH0pO1xuICAgICAgICBnYW1lQnVzLmVtaXQoJ3BhZFNlbGVjdGVkJywgeyAuLi50aGlzLmh1YlN0YXRlc1tpZHhdIH0sIE1hdGguZmxvb3IodGhpcy5zY2ZhKSk7XG4gICAgICB9KTtcblxuICAgICAgdGhpcy5odWJTdGF0ZXMucHVzaCh7XG4gICAgICAgIHBhZEluZGV4OiBpZHgsXG4gICAgICAgIGtpbmQ6IG51bGwsXG4gICAgICAgIGxldmVsOiAwLFxuICAgICAgICB4OiBwYWQueCxcbiAgICAgICAgeTogcGFkLnksXG4gICAgICB9KTtcblxuICAgICAgdGhpcy5odWJWaXN1YWxzLnB1c2goe1xuICAgICAgICBwYWRJbmRleDogaWR4LFxuICAgICAgICBwYWRSaW5nLFxuICAgICAgICBwbHVzVGV4dCxcbiAgICAgICAgc3ByaXRlOiBudWxsLFxuICAgICAgICBsZXZlbFRleHQsXG4gICAgICAgIGF1cmEsXG4gICAgICAgIGhpdFpvbmUsXG4gICAgICB9KTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgaW5pdGlhbGl6ZVJ1blN0YXRlKHRhcmdldFNjcmVlbjogU2NyZWVuU3RhdGUpOiB2b2lkIHtcbiAgICB0aGlzLmNsZWFyRHluYW1pY0VudGl0aWVzKCk7XG4gICAgdGhpcy5zY3JlZW4gPSB0YXJnZXRTY3JlZW47XG4gICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICB0aGlzLnNwZWVkTXVsdGlwbGllciA9IDE7XG4gICAgdGhpcy5zZWxlY3RlZEZpYmVyID0gJ2dyZWVucyc7XG5cbiAgICB0aGlzLmRheSA9IDE7XG4gICAgdGhpcy5kYXlFbGFwc2VkID0gMDtcbiAgICB0aGlzLnNjZmEgPSA0NTtcbiAgICB0aGlzLnRvdGFsU2NmYSA9IDQ1O1xuICAgIHRoaXMuZW5lcmd5ID0gNzI7XG4gICAgdGhpcy5maWJlclN1cHBseSA9IDY4O1xuICAgIHRoaXMuc3VnYXJMb2FkID0gODtcbiAgICB0aGlzLnBhdGhvZ2Vuc0NsZWFyZWQgPSAwO1xuICAgIHRoaXMub3V0Y29tZVJlYXNvbiA9ICcnO1xuICAgIHRoaXMubXVjdXNTdXJnZVRpbWVyID0gMDtcbiAgICB0aGlzLnN1Z2FyQ3Jhc2hUaW1lciA9IDA7XG4gICAgdGhpcy5qdW5rU2hpZnRUaW1lciA9IDA7XG4gICAgdGhpcy5qdW5rU2hpZnRUcmlnZ2VyZWRGb3JEYXkgPSAwO1xuICAgIHRoaXMuc3VnYXJTcGF3blRpbWVyID0gMi44O1xuICAgIHRoaXMucGF0aG9nZW5TcGF3blRpbWVyID0gNC41O1xuICAgIHRoaXMuZmFtaW5lRGVjYXlUaW1lciA9IDA7XG5cbiAgICB0aGlzLnRyZW5jaFNlZ21lbnRzID0gbmV3IEFycmF5KFRSRU5DSF9TRUdNRU5UUykuZmlsbCg4OCk7XG5cbiAgICAvLyBSZXNldCBwYWRzXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLmh1YlN0YXRlcy5sZW5ndGg7IGkrKykge1xuICAgICAgdGhpcy5odWJTdGF0ZXNbaV0ua2luZCA9IG51bGw7XG4gICAgICB0aGlzLmh1YlN0YXRlc1tpXS5sZXZlbCA9IDA7XG4gICAgICBjb25zdCB2aXMgPSB0aGlzLmh1YlZpc3VhbHNbaV07XG4gICAgICBpZiAodmlzLnNwcml0ZSkge1xuICAgICAgICB2aXMuc3ByaXRlLmRlc3Ryb3koKTtcbiAgICAgICAgdmlzLnNwcml0ZSA9IG51bGw7XG4gICAgICB9XG4gICAgICB2aXMucGx1c1RleHQuc2V0VmlzaWJsZSh0cnVlKTtcbiAgICAgIHZpcy5sZXZlbFRleHQuc2V0VGV4dCgnJyk7XG4gICAgICB2aXMucGFkUmluZy5zZXRTdHJva2VTdHlsZSgzLCAweGZmZDFiMywgMC43KTtcbiAgICAgIHZpcy5hdXJhLnNldEZpbGxTdHlsZSgweDRkZTRkMCwgMC4wOCk7XG4gICAgfVxuXG4gICAgLy8gUGxhY2UgMiBzdGFydGVyIGh1YnMgc28gdGhlIGNpdHkgaXMgaW1tZWRpYXRlbHkgYnVzdGxpbmchXG4gICAgdGhpcy5hcHBseUh1YkJ1aWxkKDAsICdiaWZpZG8nLCB0cnVlKTtcbiAgICB0aGlzLmFwcGx5SHViQnVpbGQoMiwgJ2xhY3RvJywgdHJ1ZSk7XG5cbiAgICAvLyBCYXNlbGluZSAyIEltbXVuZSBQYXRyb2wgY2VsbHNcbiAgICB0aGlzLnN5bmNJbW11bmVDZWxscygpO1xuXG4gICAgLy8gU2VlZCBhIGNvdXBsZSBvZiB3ZWxjb21lIGZpYmVyIG1vdGVzXG4gICAgdGhpcy5zcGF3bkZpYmVyVG9rZW4oJ2dyZWVucycsIDUyMCwgMzU1KTtcbiAgICB0aGlzLnNwYXduRmliZXJUb2tlbigncm9vdHMnLCA3NjAsIDM4NSk7XG5cbiAgICB0aGlzLmRyYXdMdW1lbkN1cnJlbnRzKCk7XG4gICAgdGhpcy5kcmF3TXVjdXNUcmVuY2goKTtcbiAgICB0aGlzLmVtaXRIdWRTbmFwc2hvdCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kQnVzRXZlbnRzKCk6IHZvaWQge1xuICAgIGdhbWVCdXMub24oJ3JlcXVlc3RTdGFydCcsIHRoaXMuaGFuZGxlU3RhcnQsIHRoaXMpO1xuICAgIGdhbWVCdXMub24oJ3JlcXVlc3RSZXN0YXJ0JywgdGhpcy5oYW5kbGVSZXN0YXJ0LCB0aGlzKTtcbiAgICBnYW1lQnVzLm9uKCdyZXF1ZXN0U2VsZWN0RmliZXInLCB0aGlzLmhhbmRsZVNlbGVjdEZpYmVyLCB0aGlzKTtcbiAgICBnYW1lQnVzLm9uKCdyZXF1ZXN0UXVpY2tEcm9wJywgdGhpcy5oYW5kbGVRdWlja0Ryb3AsIHRoaXMpO1xuICAgIGdhbWVCdXMub24oJ3JlcXVlc3RNdWN1c1N1cmdlJywgdGhpcy5oYW5kbGVNdWN1c1N1cmdlLCB0aGlzKTtcbiAgICBnYW1lQnVzLm9uKCdyZXF1ZXN0QnVpbGRIdWInLCB0aGlzLmhhbmRsZUJ1aWxkSHViLCB0aGlzKTtcbiAgICBnYW1lQnVzLm9uKCdyZXF1ZXN0VXBncmFkZUh1YicsIHRoaXMuaGFuZGxlVXBncmFkZUh1YiwgdGhpcyk7XG4gICAgZ2FtZUJ1cy5vbigncmVxdWVzdFRvZ2dsZVBhdXNlJywgdGhpcy5oYW5kbGVUb2dnbGVQYXVzZSwgdGhpcyk7XG4gICAgZ2FtZUJ1cy5vbigncmVxdWVzdFRvZ2dsZVNwZWVkJywgdGhpcy5oYW5kbGVUb2dnbGVTcGVlZCwgdGhpcyk7XG4gICAgZ2FtZUJ1cy5vbigncmVxdWVzdFRvZ2dsZU11dGUnLCB0aGlzLmhhbmRsZVRvZ2dsZU11dGUsIHRoaXMpO1xuICB9XG5cbiAgcHJpdmF0ZSB1bmJpbmRCdXNFdmVudHMoKTogdm9pZCB7XG4gICAgZ2FtZUJ1cy5vZmYoJ3JlcXVlc3RTdGFydCcsIHRoaXMuaGFuZGxlU3RhcnQsIHRoaXMpO1xuICAgIGdhbWVCdXMub2ZmKCdyZXF1ZXN0UmVzdGFydCcsIHRoaXMuaGFuZGxlUmVzdGFydCwgdGhpcyk7XG4gICAgZ2FtZUJ1cy5vZmYoJ3JlcXVlc3RTZWxlY3RGaWJlcicsIHRoaXMuaGFuZGxlU2VsZWN0RmliZXIsIHRoaXMpO1xuICAgIGdhbWVCdXMub2ZmKCdyZXF1ZXN0UXVpY2tEcm9wJywgdGhpcy5oYW5kbGVRdWlja0Ryb3AsIHRoaXMpO1xuICAgIGdhbWVCdXMub2ZmKCdyZXF1ZXN0TXVjdXNTdXJnZScsIHRoaXMuaGFuZGxlTXVjdXNTdXJnZSwgdGhpcyk7XG4gICAgZ2FtZUJ1cy5vZmYoJ3JlcXVlc3RCdWlsZEh1YicsIHRoaXMuaGFuZGxlQnVpbGRIdWIsIHRoaXMpO1xuICAgIGdhbWVCdXMub2ZmKCdyZXF1ZXN0VXBncmFkZUh1YicsIHRoaXMuaGFuZGxlVXBncmFkZUh1YiwgdGhpcyk7XG4gICAgZ2FtZUJ1cy5vZmYoJ3JlcXVlc3RUb2dnbGVQYXVzZScsIHRoaXMuaGFuZGxlVG9nZ2xlUGF1c2UsIHRoaXMpO1xuICAgIGdhbWVCdXMub2ZmKCdyZXF1ZXN0VG9nZ2xlU3BlZWQnLCB0aGlzLmhhbmRsZVRvZ2dsZVNwZWVkLCB0aGlzKTtcbiAgICBnYW1lQnVzLm9mZigncmVxdWVzdFRvZ2dsZU11dGUnLCB0aGlzLmhhbmRsZVRvZ2dsZU11dGUsIHRoaXMpO1xuICB9XG5cbiAgcHVibGljIHN0YXJ0R2FtZSgpOiB2b2lkIHtcbiAgICB0aGlzLmhhbmRsZVN0YXJ0KCk7XG4gIH1cblxuICBwdWJsaWMgcmVzdGFydEdhbWUoKTogdm9pZCB7XG4gICAgdGhpcy5oYW5kbGVSZXN0YXJ0KCk7XG4gIH1cblxuICBwdWJsaWMgc2V0UGF1c2VkKHZhbDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMucGF1c2VkID0gdmFsO1xuICAgIHRoaXMuZW1pdEh1ZFNuYXBzaG90KCk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVN0YXJ0KCk6IHZvaWQge1xuICAgIHNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgc291bmQucGxheVNmeCgnaHViX2J1aWxkJywgeyB2b2x1bWU6IDAuNyB9KTtcbiAgICB0aGlzLmluaXRpYWxpemVSdW5TdGF0ZSgncGxheWluZycpO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVSZXN0YXJ0KCk6IHZvaWQge1xuICAgIHNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgc291bmQucGxheVNmeCgndWlfY2xpY2snLCB7IHZvbHVtZTogMC43IH0pO1xuICAgIGdhbWVCdXMuZW1pdCgnY2xvc2VQYWRNb2RhbCcpO1xuICAgIHRoaXMuaW5pdGlhbGl6ZVJ1blN0YXRlKCdwbGF5aW5nJyk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVNlbGVjdEZpYmVyKGtpbmQ6IEZpYmVyS2luZCk6IHZvaWQge1xuICAgIHRoaXMuc2VsZWN0ZWRGaWJlciA9IGtpbmQ7XG4gICAgc291bmQucGxheVNmeCgndWlfY2xpY2snLCB7IHZvbHVtZTogMC41NSB9KTtcbiAgICB0aGlzLmVtaXRIdWRTbmFwc2hvdCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVRdWlja0Ryb3Aoa2luZDogRmliZXJLaW5kKTogdm9pZCB7XG4gICAgdGhpcy5zZWxlY3RlZEZpYmVyID0ga2luZDtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnBhdXNlZCkgcmV0dXJuO1xuICAgIC8vIERyb3AgbmVhciBhIG1hdGNoaW5nIGh1YiBpZiBvbmUgZXhpc3RzLCBvdGhlcndpc2UgbmVhciBsYWdvb24gY2VudGVyXG4gICAgY29uc3QgbWF0Y2hpbmdIdWIgPSB0aGlzLmh1YlN0YXRlcy5maW5kKChoKSA9PiBoLmtpbmQgPT09IEZJQkVSX0NPTkZJR1traW5kXS5wcmVmZXJyZWRCeSk7XG4gICAgY29uc3QgYmFzZVggPSBtYXRjaGluZ0h1YiA/IG1hdGNoaW5nSHViLnggOiBMQUdPT05fQ1g7XG4gICAgY29uc3QgYmFzZVkgPSBtYXRjaGluZ0h1YiA/IG1hdGNoaW5nSHViLnkgOiBMQUdPT05fQ1k7XG4gICAgY29uc3QgYW5nbGUgPSBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDI7XG4gICAgY29uc3QgZGlzdCA9IDU1ICsgTWF0aC5yYW5kb20oKSAqIDQ1O1xuICAgIHRoaXMuZGVwbG95RmliZXIoa2luZCwgYmFzZVggKyBNYXRoLmNvcyhhbmdsZSkgKiBkaXN0LCBiYXNlWSArIE1hdGguc2luKGFuZ2xlKSAqIGRpc3QpO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVNdWN1c1N1cmdlKCk6IHZvaWQge1xuICAgIHRoaXMudHJpZ2dlck11Y3VzU3VyZ2UoKTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlQnVpbGRIdWIocGFkSW5kZXg6IG51bWJlciwga2luZDogTWljcm9iZUtpbmQpOiB2b2lkIHtcbiAgICB0aGlzLmJ1aWxkT3JVcGdyYWRlSHViKHBhZEluZGV4LCBraW5kKTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlVXBncmFkZUh1YihwYWRJbmRleDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5idWlsZE9yVXBncmFkZUh1YihwYWRJbmRleCk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVRvZ2dsZVBhdXNlKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgdGhpcy5wYXVzZWQgPSAhdGhpcy5wYXVzZWQ7XG4gICAgc291bmQucGxheVNmeCgndWlfY2xpY2snLCB7IHZvbHVtZTogMC41NSB9KTtcbiAgICB0aGlzLmVtaXRIdWRTbmFwc2hvdCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVUb2dnbGVTcGVlZCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIHRoaXMuc3BlZWRNdWx0aXBsaWVyID0gdGhpcy5zcGVlZE11bHRpcGxpZXIgPT09IDEgPyAyIDogMTtcbiAgICBzb3VuZC5wbGF5U2Z4KCd1aV9jbGljaycsIHsgdm9sdW1lOiAwLjU1IH0pO1xuICAgIHRoaXMuZW1pdEh1ZFNuYXBzaG90KCk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVRvZ2dsZU11dGUoKTogdm9pZCB7XG4gICAgc291bmQudG9nZ2xlTXV0ZSgpO1xuICAgIHRoaXMuZW1pdEh1ZFNuYXBzaG90KCk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUNhbWVyYUxheW91dCh2aWV3VzogbnVtYmVyLCB2aWV3SDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgY2FtID0gdGhpcy5jYW1lcmFzLm1haW47XG4gICAgaWYgKCFjYW0pIHJldHVybjtcbiAgICBjYW0uc2V0Vmlld3BvcnQoMCwgMCwgdmlld1csIHZpZXdIKTtcbiAgICBjb25zdCB6b29tWCA9IHZpZXdXIC8gV09STERfVztcbiAgICBjb25zdCB6b29tWSA9IHZpZXdIIC8gV09STERfSDtcbiAgICAvLyBTbGlnaHQgYnJlYXRoaW5nIHJvb20gc28gdGhlIGZ1bGwgY29yYWwtcmVlZiB0cmVuY2ggaXMgbmV2ZXIgY2xpcHBlZFxuICAgIGNvbnN0IHpvb20gPSBNYXRoLm1heCgwLjMyLCBNYXRoLm1pbih6b29tWCwgem9vbVkpICogMS4wMik7XG4gICAgY2FtLnNldFpvb20oem9vbSk7XG4gICAgY2FtLmNlbnRlck9uKExBR09PTl9DWCwgTEFHT09OX0NZKTtcbiAgfVxuXG4gIC8vID09PT09IFBMQVlFUiBBQ1RJT05TID09PT09XG5cbiAgcHJpdmF0ZSBoYW5kbGVMYWdvb25UYXAod3g6IG51bWJlciwgd3k6IG51bWJlcik6IHZvaWQge1xuICAgIC8vIDEuIENoZWNrIGlmIHBsYXllciB0YXBwZWQgYSBwYXRob2dlbiB0byB6YXAgaXRcbiAgICBmb3IgKGxldCBpID0gdGhpcy5wYXRob2dlbnMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLnBhdGhvZ2Vuc1tpXTtcbiAgICAgIGlmIChQaGFzZXIuTWF0aC5EaXN0YW5jZS5CZXR3ZWVuKHd4LCB3eSwgcC54LCBwLnkpIDwgNDIpIHtcbiAgICAgICAgdGhpcy5kYW1hZ2VQYXRob2dlbihwLCAyNCk7XG4gICAgICAgIHNvdW5kLnBsYXlTZngoJ3phcF9wb3AnLCB7IHZvbHVtZTogMC43NSB9KTtcbiAgICAgICAgdGhpcy5zcGF3blNwYXJrbGVCdXJzdChwLngsIHAueSwgMHg2M2Y3ZTIsIDcpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gMi4gQ2hlY2sgaWYgcGxheWVyIHRhcHBlZCBhbiB1bHRyYS1wcm9jZXNzZWQgc3VnYXIgY3ViZSB0byBjbGVhciBpdCFcbiAgICBmb3IgKGxldCBpID0gdGhpcy5zdWdhcnMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHMgPSB0aGlzLnN1Z2Fyc1tpXTtcbiAgICAgIGlmIChQaGFzZXIuTWF0aC5EaXN0YW5jZS5CZXR3ZWVuKHd4LCB3eSwgcy54LCBzLnkpIDwgNDIpIHtcbiAgICAgICAgdGhpcy5zcGF3blNwYXJrbGVCdXJzdChzLngsIHMueSwgMHhmZjhmYWIsIDkpO1xuICAgICAgICB0aGlzLnNwYXduRmxvYXRpbmdMYWJlbChzLngsIHMueSAtIDEwLCAnU3VnYXIgQ2xlYXJlZCEgKzMgU0NGQScsICcjN2VmOWU4Jyk7XG4gICAgICAgIHMuc3ByaXRlLmRlc3Ryb3koKTtcbiAgICAgICAgdGhpcy5zdWdhcnMuc3BsaWNlKGksIDEpO1xuICAgICAgICB0aGlzLnNjZmEgKz0gMztcbiAgICAgICAgdGhpcy50b3RhbFNjZmEgKz0gMztcbiAgICAgICAgdGhpcy5zdWdhckxvYWQgPSBNYXRoLm1heCgwLCB0aGlzLnN1Z2FyTG9hZCAtIDUpO1xuICAgICAgICBzb3VuZC5wbGF5U2Z4KCd6YXBfcG9wJywgeyB2b2x1bWU6IDAuNyB9KTtcbiAgICAgICAgdGhpcy5lbWl0SHVkU25hcHNob3QoKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDMuIERlcGxveSBjdXJyZW50bHkgc2VsZWN0ZWQgZmliZXIgaWYgaW5zaWRlIHRoZSBsYWdvb24gZWxsaXBzZVxuICAgIGNvbnN0IG54ID0gKHd4IC0gTEFHT09OX0NYKSAvIChUUkVOQ0hfUlggLSAyNSk7XG4gICAgY29uc3QgbnkgPSAod3kgLSBMQUdPT05fQ1kpIC8gKFRSRU5DSF9SWSAtIDI1KTtcbiAgICBpZiAobnggKiBueCArIG55ICogbnkgPD0gMS4wNSkge1xuICAgICAgdGhpcy5kZXBsb3lGaWJlcih0aGlzLnNlbGVjdGVkRmliZXIsIHd4LCB3eSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGRlcGxveUZpYmVyKGtpbmQ6IEZpYmVyS2luZCA9IHRoaXMuc2VsZWN0ZWRGaWJlciwgeD86IG51bWJlciwgeT86IG51bWJlcik6IGJvb2xlYW4ge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm4gZmFsc2U7XG4gICAgY29uc3QgY2ZnID0gRklCRVJfQ09ORklHW2tpbmRdO1xuICAgIGlmICh0aGlzLmVuZXJneSA8IGNmZy5jb3N0KSB7XG4gICAgICB0aGlzLnNwYXduRmxvYXRpbmdMYWJlbCh4ID8/IExBR09PTl9DWCwgeSA/PyBMQUdPT05fQ1ksICdMb3cgRW5lcmd5IScsICcjZmY4ZmFiJyk7XG4gICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuXG4gICAgY29uc3QgdHggPSBQaGFzZXIuTWF0aC5DbGFtcCh4ID8/IExBR09PTl9DWCArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDI2MCwgTEFHT09OX0NYIC0gMzkwLCBMQUdPT05fQ1ggKyAzOTApO1xuICAgIGNvbnN0IHR5ID0gUGhhc2VyLk1hdGguQ2xhbXAoeSA/PyBMQUdPT05fQ1kgKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAxNjAsIExBR09PTl9DWSAtIDE5MCwgTEFHT09OX0NZICsgMTkwKTtcblxuICAgIHRoaXMuZW5lcmd5ID0gTWF0aC5tYXgoMCwgdGhpcy5lbmVyZ3kgLSBjZmcuY29zdCk7XG4gICAgdGhpcy5maWJlclN1cHBseSA9IE1hdGgubWluKDEwMCwgdGhpcy5maWJlclN1cHBseSArIGNmZy5maWJlclZhbHVlICogMC41NSk7XG4gICAgdGhpcy5zdWdhckxvYWQgPSBNYXRoLm1heCgwLCB0aGlzLnN1Z2FyTG9hZCAtIGNmZy5zdWdhckJ1ZmZlciAqIDAuNjUpO1xuXG4gICAgdGhpcy5zcGF3bkZpYmVyVG9rZW4oa2luZCwgdHgsIHR5KTtcbiAgICB0aGlzLnNwYXduU3BhcmtsZUJ1cnN0KHR4LCB0eSwgY2ZnLmNvbG9yLCA2KTtcbiAgICBzb3VuZC5wbGF5U2Z4KCdmaWJlcl9kcm9wJywgeyB2b2x1bWU6IDAuNzggfSk7XG4gICAgdGhpcy5lbWl0SHVkU25hcHNob3QoKTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIHB1YmxpYyB0cmlnZ2VyTXVjdXNTdXJnZSgpOiBib29sZWFuIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuIGZhbHNlO1xuICAgIGlmICh0aGlzLnNjZmEgPCBNVUNVU19TVVJHRV9DT1NUKSB7XG4gICAgICB0aGlzLnNwYXduRmxvYXRpbmdMYWJlbChMQUdPT05fQ1gsIExBR09PTl9DWSAtIDQwLCAnTmVlZCAzMCBTQ0ZBIScsICcjZmZkMTY2Jyk7XG4gICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuXG4gICAgdGhpcy5zY2ZhIC09IE1VQ1VTX1NVUkdFX0NPU1Q7XG4gICAgdGhpcy5tdWN1c1N1cmdlVGltZXIgPSBNVUNVU19TVVJHRV9EVVJBVElPTjtcbiAgICB0aGlzLnN1Z2FyTG9hZCA9IE1hdGgubWF4KDAsIHRoaXMuc3VnYXJMb2FkIC0gMTQpO1xuICAgIHNvdW5kLnBsYXlTZngoJ211Y3VzX3N1cmdlJywgeyB2b2x1bWU6IDAuOSB9KTtcblxuICAgIC8vIEZsb29kIHRyZW5jaCBsaW5lIHdpdGggZ2xvd2luZyBwcm90ZWN0aXZlIGNvYXRpbmcgb3Jic1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMjA7IGkrKykge1xuICAgICAgY29uc3QgYW5nbGUgPSAoaSAvIDIwKSAqIE1hdGguUEkgKiAyO1xuICAgICAgY29uc3Qgb3ggPSBMQUdPT05fQ1ggKyBNYXRoLmNvcyhhbmdsZSkgKiBUUkVOQ0hfUlg7XG4gICAgICBjb25zdCBveSA9IExBR09PTl9DWSArIE1hdGguc2luKGFuZ2xlKSAqIFRSRU5DSF9SWTtcbiAgICAgIGNvbnN0IG9yYiA9IHRoaXMuYWRkLmNpcmNsZShveCwgb3ksIDExLCAweDdlZjllOCwgMC45Mikuc2V0RGVwdGgoMTMpO1xuICAgICAgdGhpcy5zdXJnZU9yYnMucHVzaCh7XG4gICAgICAgIGFuZ2xlLFxuICAgICAgICBzcGVlZDogMS40NSxcbiAgICAgICAgc3ByaXRlOiBvcmIsXG4gICAgICAgIGxpZmU6IE1VQ1VTX1NVUkdFX0RVUkFUSU9OLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgLy8gSW1tZWRpYXRlIGJhcnJpZXIgYm9vc3QgJiBwYXRob2dlbiBrbm9ja2JhY2tcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMudHJlbmNoU2VnbWVudHMubGVuZ3RoOyBpKyspIHtcbiAgICAgIHRoaXMudHJlbmNoU2VnbWVudHNbaV0gPSBNYXRoLm1pbigxMDAsIHRoaXMudHJlbmNoU2VnbWVudHNbaV0gKyAyMik7XG4gICAgfVxuICAgIGZvciAobGV0IGkgPSB0aGlzLnBhdGhvZ2Vucy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcCA9IHRoaXMucGF0aG9nZW5zW2ldO1xuICAgICAgY29uc3QgYW5nID0gTWF0aC5hdGFuMihwLnkgLSBMQUdPT05fQ1ksIHAueCAtIExBR09PTl9DWCk7XG4gICAgICBwLnggKz0gTWF0aC5jb3MoYW5nKSAqIDU1O1xuICAgICAgcC55ICs9IE1hdGguc2luKGFuZykgKiA0MDtcbiAgICAgIHRoaXMuZGFtYWdlUGF0aG9nZW4ocCwgMTgpO1xuICAgIH1cblxuICAgIHRoaXMuc3Bhd25GbG9hdGluZ0xhYmVsKExBR09PTl9DWCwgTEFHT09OX0NZIC0gNzAsICdNVUNVUyBTVVJHRSEnLCAnIzYzZjdlMicpO1xuICAgIHRoaXMuZW1pdEh1ZFNuYXBzaG90KCk7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICBwdWJsaWMgYnVpbGRPclVwZ3JhZGVIdWIocGFkSW5kZXg6IG51bWJlciwga2luZD86IE1pY3JvYmVLaW5kKTogYm9vbGVhbiB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybiBmYWxzZTtcbiAgICBjb25zdCBodWIgPSB0aGlzLmh1YlN0YXRlc1twYWRJbmRleF07XG4gICAgaWYgKCFodWIpIHJldHVybiBmYWxzZTtcblxuICAgIGlmICghaHViLmtpbmQpIHtcbiAgICAgIGlmICgha2luZCkgcmV0dXJuIGZhbHNlO1xuICAgICAgY29uc3QgY29zdCA9IEhVQl9DT05GSUdba2luZF0uYnVpbGRDb3N0O1xuICAgICAgaWYgKHRoaXMuc2NmYSA8IGNvc3QpIHJldHVybiBmYWxzZTtcbiAgICAgIHRoaXMuc2NmYSAtPSBjb3N0O1xuICAgICAgdGhpcy5hcHBseUh1YkJ1aWxkKHBhZEluZGV4LCBraW5kLCBmYWxzZSk7XG4gICAgICBnYW1lQnVzLmVtaXQoJ2Nsb3NlUGFkTW9kYWwnKTtcbiAgICAgIHRoaXMuZW1pdEh1ZFNuYXBzaG90KCk7XG4gICAgICByZXR1cm4gdHJ1ZTtcbiAgICB9XG5cbiAgICBpZiAoaHViLmxldmVsID49IDMpIHJldHVybiBmYWxzZTtcbiAgICBjb25zdCB1cENvc3QgPSBIVUJfQ09ORklHW2h1Yi5raW5kXS51cGdyYWRlQ29zdHNbaHViLmxldmVsIC0gMV07XG4gICAgaWYgKHRoaXMuc2NmYSA8IHVwQ29zdCkgcmV0dXJuIGZhbHNlO1xuICAgIHRoaXMuc2NmYSAtPSB1cENvc3Q7XG4gICAgaHViLmxldmVsICs9IDE7XG4gICAgY29uc3QgdmlzID0gdGhpcy5odWJWaXN1YWxzW3BhZEluZGV4XTtcbiAgICB2aXMubGV2ZWxUZXh0LnNldFRleHQoJ1x1MjYwNScucmVwZWF0KGh1Yi5sZXZlbCkpO1xuICAgIGlmICh2aXMuc3ByaXRlKSB7XG4gICAgICBjb25zdCB0YXJnZXRTY2FsZSA9IDAuNDAgKyAoaHViLmxldmVsIC0gMSkgKiAwLjA1O1xuICAgICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgICAgdGFyZ2V0czogdmlzLnNwcml0ZSxcbiAgICAgICAgc2NhbGVYOiB0YXJnZXRTY2FsZSAqIDEuMTUsXG4gICAgICAgIHNjYWxlWTogdGFyZ2V0U2NhbGUgKiAxLjE1LFxuICAgICAgICBkdXJhdGlvbjogMTQwLFxuICAgICAgICB5b3lvOiB0cnVlLFxuICAgICAgICBvbkNvbXBsZXRlOiAoKSA9PiB2aXMuc3ByaXRlPy5zZXRTY2FsZSh0YXJnZXRTY2FsZSksXG4gICAgICB9KTtcbiAgICB9XG4gICAgdGhpcy5zcGF3bk1pY3JvYmVzRm9ySHViKHBhZEluZGV4LCAyKTtcbiAgICB0aGlzLnN5bmNJbW11bmVDZWxscygpO1xuICAgIHRoaXMuc3Bhd25TcGFya2xlQnVyc3QoaHViLngsIGh1Yi55LCBIVUJfQ09ORklHW2h1Yi5raW5kXS5hY2NlbnRDb2xvciwgMTQpO1xuICAgIHRoaXMuc3Bhd25GbG9hdGluZ0xhYmVsKGh1Yi54LCBodWIueSAtIDQ1LCBgVXBncmFkZWQgTHYuJHtodWIubGV2ZWx9IWAsICcjZmZkMTY2Jyk7XG4gICAgc291bmQucGxheVNmeCgnaHViX2J1aWxkJywgeyB2b2x1bWU6IDAuODUgfSk7XG4gICAgZ2FtZUJ1cy5lbWl0KCdjbG9zZVBhZE1vZGFsJyk7XG4gICAgdGhpcy5lbWl0SHVkU25hcHNob3QoKTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIHByaXZhdGUgYXBwbHlIdWJCdWlsZChwYWRJbmRleDogbnVtYmVyLCBraW5kOiBNaWNyb2JlS2luZCwgaXNTdGFydGVyOiBib29sZWFuKTogdm9pZCB7XG4gICAgY29uc3QgaHViID0gdGhpcy5odWJTdGF0ZXNbcGFkSW5kZXhdO1xuICAgIGNvbnN0IHZpcyA9IHRoaXMuaHViVmlzdWFsc1twYWRJbmRleF07XG4gICAgY29uc3QgY2ZnID0gSFVCX0NPTkZJR1traW5kXTtcblxuICAgIGh1Yi5raW5kID0ga2luZDtcbiAgICBodWIubGV2ZWwgPSAxO1xuXG4gICAgdmlzLnBsdXNUZXh0LnNldFZpc2libGUoZmFsc2UpO1xuICAgIHZpcy5wYWRSaW5nLnNldFN0cm9rZVN0eWxlKDQsIGNmZy5hY2NlbnRDb2xvciwgMC45NSk7XG4gICAgdmlzLmF1cmEuc2V0RmlsbFN0eWxlKGNmZy5hY2NlbnRDb2xvciwgMC4xNik7XG4gICAgdmlzLmxldmVsVGV4dC5zZXRUZXh0KCdcdTI2MDUnKTtcblxuICAgIGlmICh2aXMuc3ByaXRlKSB2aXMuc3ByaXRlLmRlc3Ryb3koKTtcbiAgICBjb25zdCBzcHJpdGUgPSB0aGlzLmFkZC5pbWFnZShodWIueCwgaHViLnksICdodWJfY29yYWwnKS5zZXREZXB0aCg4KS5zZXRTY2FsZSgwLjQwKTtcbiAgICB2aXMuc3ByaXRlID0gc3ByaXRlO1xuXG4gICAgaWYgKCFpc1N0YXJ0ZXIpIHtcbiAgICAgIHNwcml0ZS5zZXRTY2FsZSgwLjE1KTtcbiAgICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICAgIHRhcmdldHM6IHNwcml0ZSxcbiAgICAgICAgc2NhbGVYOiAwLjQwLFxuICAgICAgICBzY2FsZVk6IDAuNDAsXG4gICAgICAgIGR1cmF0aW9uOiAyODAsXG4gICAgICAgIGVhc2U6ICdCYWNrLmVhc2VPdXQnLFxuICAgICAgfSk7XG4gICAgICB0aGlzLnNwYXduU3BhcmtsZUJ1cnN0KGh1Yi54LCBodWIueSwgY2ZnLmFjY2VudENvbG9yLCAxNCk7XG4gICAgICB0aGlzLnNwYXduRmxvYXRpbmdMYWJlbChodWIueCwgaHViLnkgLSA0NSwgYCR7Y2ZnLm5hbWV9IEJ1aWx0IWAsICcjZmZmNmVjJyk7XG4gICAgICBzb3VuZC5wbGF5U2Z4KCdodWJfYnVpbGQnLCB7IHZvbHVtZTogMC44NSB9KTtcbiAgICB9XG5cbiAgICB0aGlzLnNwYXduTWljcm9iZXNGb3JIdWIocGFkSW5kZXgsIDQpO1xuICAgIHRoaXMuc3luY0ltbXVuZUNlbGxzKCk7XG4gIH1cblxuICBwcml2YXRlIHNwYXduTWljcm9iZXNGb3JIdWIocGFkSW5kZXg6IG51bWJlciwgY291bnQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGh1YiA9IHRoaXMuaHViU3RhdGVzW3BhZEluZGV4XTtcbiAgICBpZiAoIWh1Yi5raW5kKSByZXR1cm47XG4gICAgY29uc3QgY2ZnID0gSFVCX0NPTkZJR1todWIua2luZF07XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBhbmcgPSBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDI7XG4gICAgICBjb25zdCBkaXN0ID0gMzQgKyBNYXRoLnJhbmRvbSgpICogNDQ7XG4gICAgICBjb25zdCBteCA9IGh1Yi54ICsgTWF0aC5jb3MoYW5nKSAqIGRpc3Q7XG4gICAgICBjb25zdCBteSA9IGh1Yi55ICsgTWF0aC5zaW4oYW5nKSAqIGRpc3Q7XG4gICAgICBjb25zdCBzcHJpdGUgPSB0aGlzLmFkZC5pbWFnZShteCwgbXksIGNmZy5zcHJpdGVLZXkpLnNldERlcHRoKDExKTtcbiAgICAgIC8vIFVuaWZvcm0gaGVpZ2h0LWJhc2VkIHNjYWxlIHNvIHBpbGwtc2hhcGVkIExhY3RvICgxMjh4MjU2KSBtYXRjaGVzIEJpZmlkby9Ba2tlciAoMjU2eDI1NilcbiAgICAgIGNvbnN0IGJhc2VTY2FsZSA9IDQ0IC8gc3ByaXRlLmhlaWdodDtcbiAgICAgIHNwcml0ZS5zZXRTY2FsZShiYXNlU2NhbGUpO1xuXG4gICAgICB0aGlzLm1pY3JvYmVzLnB1c2goe1xuICAgICAgICBpZDogdGhpcy5uZXh0RW50aXR5SWQrKyxcbiAgICAgICAga2luZDogaHViLmtpbmQsXG4gICAgICAgIGh1YkluZGV4OiBwYWRJbmRleCxcbiAgICAgICAgc3ByaXRlLFxuICAgICAgICB4OiBteCxcbiAgICAgICAgeTogbXksXG4gICAgICAgIHZ4OiAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAzNSxcbiAgICAgICAgdnk6IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDM1LFxuICAgICAgICBiYXNlU2NhbGUsXG4gICAgICAgIHBoYXNlOiBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDIsXG4gICAgICAgIGNlbGVicmF0ZVRpbWVyOiAwLFxuICAgICAgICBlYXRDb29sZG93bjogMCxcbiAgICAgICAgdGFyZ2V0RmliZXJJZDogbnVsbCxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3luY0ltbXVuZUNlbGxzKCk6IHZvaWQge1xuICAgIGxldCBkZXNpcmVkID0gMjtcbiAgICBmb3IgKGNvbnN0IGggb2YgdGhpcy5odWJTdGF0ZXMpIHtcbiAgICAgIGlmIChoLmtpbmQgPT09ICdha2tlcicpIHtcbiAgICAgICAgZGVzaXJlZCArPSBIVUJfQ09ORklHLmFra2VyLmltbXVuZUJvbnVzICsgKGgubGV2ZWwgLSAxKTtcbiAgICAgIH1cbiAgICB9XG4gICAgd2hpbGUgKHRoaXMuaW1tdW5lQ2VsbHMubGVuZ3RoIDwgZGVzaXJlZCkge1xuICAgICAgY29uc3QgYW5nbGUgPSAodGhpcy5pbW11bmVDZWxscy5sZW5ndGggLyBNYXRoLm1heCgxLCBkZXNpcmVkKSkgKiBNYXRoLlBJICogMjtcbiAgICAgIGNvbnN0IGl4ID0gTEFHT09OX0NYICsgTWF0aC5jb3MoYW5nbGUpICogKFRSRU5DSF9SWCAtIDUyKTtcbiAgICAgIGNvbnN0IGl5ID0gTEFHT09OX0NZICsgTWF0aC5zaW4oYW5nbGUpICogKFRSRU5DSF9SWSAtIDQ0KTtcbiAgICAgIGNvbnN0IHNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKGl4LCBpeSwgJ2ltbXVuZV9jZWxsJykuc2V0RGVwdGgoMTIpO1xuICAgICAgc3ByaXRlLnNldFNjYWxlKDQ4IC8gc3ByaXRlLmhlaWdodCk7XG4gICAgICB0aGlzLmltbXVuZUNlbGxzLnB1c2goe1xuICAgICAgICBpZDogdGhpcy5uZXh0RW50aXR5SWQrKyxcbiAgICAgICAgc3ByaXRlLFxuICAgICAgICB4OiBpeCxcbiAgICAgICAgeTogaXksXG4gICAgICAgIGFuZ2xlLFxuICAgICAgICBvcmJpdFNwZWVkOiAwLjQyICsgKHRoaXMuaW1tdW5lQ2VsbHMubGVuZ3RoICUgMiA9PT0gMCA/IDAuMDggOiAtMC4wNiksXG4gICAgICAgIGF0dGFja0Nvb2xkb3duOiAwLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bkZpYmVyVG9rZW4oa2luZDogRmliZXJLaW5kLCB4OiBudW1iZXIsIHk6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGNmZyA9IEZJQkVSX0NPTkZJR1traW5kXTtcbiAgICBjb25zdCBzcHJpdGUgPSB0aGlzLmFkZC5pbWFnZSh4LCB5LCAnZGlldF9pdGVtcycsIGNmZy5mcmFtZSkuc2V0RGVwdGgoOSk7XG4gICAgY29uc3QgdGFyZ2V0U2NhbGUgPSA4OCAvIHNwcml0ZS5oZWlnaHQ7XG4gICAgc3ByaXRlLnNldFNjYWxlKHRhcmdldFNjYWxlICogMC4yNSk7XG4gICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgIHRhcmdldHM6IHNwcml0ZSxcbiAgICAgIHNjYWxlWDogdGFyZ2V0U2NhbGUsXG4gICAgICBzY2FsZVk6IHRhcmdldFNjYWxlLFxuICAgICAgZHVyYXRpb246IDIyMCxcbiAgICAgIGVhc2U6ICdCYWNrLmVhc2VPdXQnLFxuICAgIH0pO1xuXG4gICAgdGhpcy5maWJlcnMucHVzaCh7XG4gICAgICBpZDogdGhpcy5uZXh0RW50aXR5SWQrKyxcbiAgICAgIGtpbmQsXG4gICAgICBzcHJpdGUsXG4gICAgICB4LFxuICAgICAgeSxcbiAgICAgIGJpdGVzTGVmdDogMyxcbiAgICAgIGFnZTogMCxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25TdWdhckN1YmUoKTogdm9pZCB7XG4gICAgY29uc3QgZnJvbUxlZnQgPSBNYXRoLnJhbmRvbSgpIDwgMC41O1xuICAgIGNvbnN0IHggPSBmcm9tTGVmdCA/IExBR09PTl9DWCAtIFRSRU5DSF9SWCArIDM1IDogTEFHT09OX0NYICsgVFJFTkNIX1JYIC0gMzU7XG4gICAgY29uc3QgeSA9IExBR09PTl9DWSArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDMyMDtcbiAgICBjb25zdCBzcHJpdGUgPSB0aGlzLmFkZC5pbWFnZSh4LCB5LCAnZGlldF9pdGVtcycsIDMpLnNldERlcHRoKDEwKTtcbiAgICBzcHJpdGUuc2V0U2NhbGUoOTIgLyBzcHJpdGUuaGVpZ2h0KTtcblxuICAgIHRoaXMuc3VnYXJzLnB1c2goe1xuICAgICAgaWQ6IHRoaXMubmV4dEVudGl0eUlkKyssXG4gICAgICBzcHJpdGUsXG4gICAgICB4LFxuICAgICAgeSxcbiAgICAgIHZ4OiAoZnJvbUxlZnQgPyAxIDogLTEpICogKDM0ICsgTWF0aC5yYW5kb20oKSAqIDIwKSxcbiAgICAgIHZ5OiAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAxOCxcbiAgICAgIGFnZTogMCxcbiAgICAgIG1heEFnZTogOS41LFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3blBhdGhvZ2VuKCk6IHZvaWQge1xuICAgIGNvbnN0IHNlZ0lkeCA9IE1hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIFRSRU5DSF9TRUdNRU5UUyk7XG4gICAgY29uc3Qgc2VnQW5nbGUgPSAoKHNlZ0lkeCArIDAuNSkgLyBUUkVOQ0hfU0VHTUVOVFMpICogTWF0aC5QSSAqIDI7XG4gICAgY29uc3Qgc3RhcnRSeCA9IFRSRU5DSF9SWCArIDc1O1xuICAgIGNvbnN0IHN0YXJ0UnkgPSBUUkVOQ0hfUlkgKyA1ODtcbiAgICBjb25zdCB4ID0gTEFHT09OX0NYICsgTWF0aC5jb3Moc2VnQW5nbGUpICogc3RhcnRSeDtcbiAgICBjb25zdCB5ID0gTEFHT09OX0NZICsgTWF0aC5zaW4oc2VnQW5nbGUpICogc3RhcnRSeTtcblxuICAgIGNvbnN0IHNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKHgsIHksICdwYXRob2dlbicpLnNldERlcHRoKDEyKTtcbiAgICBzcHJpdGUuc2V0U2NhbGUoNDggLyBzcHJpdGUuaGVpZ2h0KTtcblxuICAgIGNvbnN0IGhwID0gMjYgKyB0aGlzLmRheSAqIDQ7XG4gICAgdGhpcy5wYXRob2dlbnMucHVzaCh7XG4gICAgICBpZDogdGhpcy5uZXh0RW50aXR5SWQrKyxcbiAgICAgIHNwcml0ZSxcbiAgICAgIHgsXG4gICAgICB5LFxuICAgICAgaHAsXG4gICAgICBtYXhIcDogaHAsXG4gICAgICB0YXJnZXRTZWdtZW50OiBzZWdJZHgsXG4gICAgICBzcGVlZDogMjYgKyB0aGlzLmRheSAqIDIuNSArICh0aGlzLnN1Z2FyQ3Jhc2hUaW1lciA+IDAgPyAxMiA6IDApLFxuICAgICAgYXR0YWNrVGltZXI6IDAsXG4gICAgICBmbGFzaFRpbWVyOiAwLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBkYW1hZ2VQYXRob2dlbihwOiBQYXRob2dlbkVudGl0eSwgYW1vdW50OiBudW1iZXIpOiB2b2lkIHtcbiAgICBwLmhwIC09IGFtb3VudDtcbiAgICBwLmZsYXNoVGltZXIgPSAwLjE0O1xuICAgIHAuc3ByaXRlLnNldFRpbnQoMHhmZmZmZmYpLnNldFRpbnRNb2RlKFBoYXNlci5UaW50TW9kZXMuRklMTCk7XG4gICAgaWYgKHAuaHAgPD0gMCkge1xuICAgICAgY29uc3QgaWR4ID0gdGhpcy5wYXRob2dlbnMuaW5kZXhPZihwKTtcbiAgICAgIGlmIChpZHggIT09IC0xKSB0aGlzLnBhdGhvZ2Vucy5zcGxpY2UoaWR4LCAxKTtcbiAgICAgIHRoaXMuc3Bhd25TcGFya2xlQnVyc3QocC54LCBwLnksIDB4ZmY2YjhiLCAxMCk7XG4gICAgICB0aGlzLnNwYXduRmxvYXRpbmdMYWJlbChwLngsIHAueSAtIDEyLCAnKzQgU0NGQScsICcjZmZkMTY2Jyk7XG4gICAgICBwLnNwcml0ZS5kZXN0cm95KCk7XG4gICAgICB0aGlzLnBhdGhvZ2Vuc0NsZWFyZWQgKz0gMTtcbiAgICAgIHRoaXMuc2NmYSArPSA0O1xuICAgICAgdGhpcy50b3RhbFNjZmEgKz0gNDtcbiAgICB9XG4gIH1cblxuICAvLyA9PT09PSBNQUlOIFVQREFURSAmIERFVEVSTUlOSVNUSUMgU0lNID09PT09XG5cbiAgcHVibGljIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgcmF3RHQgPSBNYXRoLm1pbihkZWx0YSAvIDEwMDAsIDAuMDUpO1xuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy5zdGVwQW1iaWVudFRpdGxlKHJhd0R0KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5wYXVzZWQpIHtcbiAgICAgIHRoaXMudXBkYXRlVmlzdWFsUGFydGljbGVzKHJhd0R0KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBjb25zdCBzY2FsZWREdCA9IHJhd0R0ICogdGhpcy5zcGVlZE11bHRpcGxpZXI7XG4gICAgdGhpcy5zdGVwU2ltdWxhdGlvbihzY2FsZWREdCk7XG4gIH1cblxuICBwdWJsaWMgc2ltKHNlY29uZHM6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHN0ZXAgPSAxIC8gNjA7XG4gICAgbGV0IHJlbWFpbmluZyA9IE1hdGgubWF4KDAsIHNlY29uZHMpO1xuICAgIHdoaWxlIChyZW1haW5pbmcgPiAwLjAwMDEpIHtcbiAgICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oc3RlcCwgcmVtYWluaW5nKTtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmICF0aGlzLnBhdXNlZCkge1xuICAgICAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuc3RlcEFtYmllbnRUaXRsZShkdCk7XG4gICAgICB9XG4gICAgICByZW1haW5pbmcgLT0gZHQ7XG4gICAgfVxuICAgIHRoaXMuZW1pdEh1ZFNuYXBzaG90KCk7XG4gIH1cblxuICBwcml2YXRlIHN0ZXBBbWJpZW50VGl0bGUoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuc2ltVGltZSArPSBkdDtcbiAgICB0aGlzLnVwZGF0ZU1pY3JvYmVzKGR0LCB0cnVlKTtcbiAgICB0aGlzLnVwZGF0ZUltbXVuZUNlbGxzKGR0KTtcbiAgICB0aGlzLnVwZGF0ZVZpc3VhbFBhcnRpY2xlcyhkdCk7XG4gICAgdGhpcy5kcmF3THVtZW5DdXJyZW50cygpO1xuICAgIHRoaXMuZHJhd011Y3VzVHJlbmNoKCk7XG4gIH1cblxuICBwcml2YXRlIHN0ZXBTaW11bGF0aW9uKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnNpbVRpbWUgKz0gZHQ7XG5cbiAgICAvLyAxLiBEYXkgcHJvZ3Jlc3Npb25cbiAgICB0aGlzLmRheUVsYXBzZWQgKz0gZHQ7XG4gICAgaWYgKHRoaXMuZGF5RWxhcHNlZCA+PSBEQVlfRFVSQVRJT05fU0VDKSB7XG4gICAgICB0aGlzLmRheUVsYXBzZWQgLT0gREFZX0RVUkFUSU9OX1NFQztcbiAgICAgIGlmICh0aGlzLmRheSA+PSBNQVhfREFZUykge1xuICAgICAgICB0aGlzLmZpbmlzaFJ1bigndmljdG9yeScsICdZb3VyIGRpdmVyc2UgZ3V0IG1ldHJvcG9saXMgdGhyaXZlZCB0aHJvdWdoIGFsbCA3IGRheXMgd2l0aCBhIGZvcnRpZmllZCBtdWN1cyBiYXJyaWVyIScpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICB0aGlzLmRheSArPSAxO1xuICAgICAgdGhpcy5lbmVyZ3kgPSBNYXRoLm1pbih0aGlzLm1heEVuZXJneSwgdGhpcy5lbmVyZ3kgKyAyMik7XG4gICAgICB0aGlzLnNwYXduRmxvYXRpbmdMYWJlbChMQUdPT05fQ1gsIExBR09PTl9DWSAtIDkwLCBgREFZICR7dGhpcy5kYXl9IEJFR0lOUyFgLCAnI2ZmZDE2NicpO1xuICAgICAgc291bmQucGxheVNmeCgnaHViX2J1aWxkJywgeyB2b2x1bWU6IDAuNyB9KTtcbiAgICAgIHRoaXMucGVyc2lzdFJlY29yZElmSGlnaGVyKCk7XG4gICAgfVxuXG4gICAgLy8gMi4gSnVuayBGb29kIFNoaWZ0IHNjaGVkdWxlZCBvbiBEYXlzIDIsIDQsIDYgbWlkLWRheVxuICAgIGlmIChcbiAgICAgICh0aGlzLmRheSA9PT0gMiB8fCB0aGlzLmRheSA9PT0gNCB8fCB0aGlzLmRheSA9PT0gNikgJiZcbiAgICAgIHRoaXMuZGF5RWxhcHNlZCA+IDEwICYmXG4gICAgICB0aGlzLmp1bmtTaGlmdFRyaWdnZXJlZEZvckRheSA8IHRoaXMuZGF5XG4gICAgKSB7XG4gICAgICB0aGlzLmp1bmtTaGlmdFRyaWdnZXJlZEZvckRheSA9IHRoaXMuZGF5O1xuICAgICAgdGhpcy5qdW5rU2hpZnRUaW1lciA9IDkuNTtcbiAgICAgIHNvdW5kLnBsYXlTZngoJ3BhdGhvZ2VuX2FsZXJ0JywgeyB2b2x1bWU6IDAuODUgfSk7XG4gICAgICB0aGlzLnNwYXduRmxvYXRpbmdMYWJlbChMQUdPT05fQ1gsIExBR09PTl9DWSAtIDY1LCAnSlVOSyBGT09EIFNISUZUIScsICcjZmY2YjhiJyk7XG4gICAgICAvLyBJbW1lZGlhdGUgd2F2ZSBvZiBzdWdhciArIHBhdGhvZ2Vuc1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCAzOyBpKyspIHRoaXMuc3Bhd25TdWdhckN1YmUoKTtcbiAgICAgIHRoaXMuc3Bhd25QYXRob2dlbigpO1xuICAgICAgdGhpcy5zcGF3blBhdGhvZ2VuKCk7XG4gICAgfVxuXG4gICAgLy8gMy4gVGltZXJzICYgcGFzc2l2ZSByZXNvdXJjZXNcbiAgICBpZiAodGhpcy5tdWN1c1N1cmdlVGltZXIgPiAwKSB0aGlzLm11Y3VzU3VyZ2VUaW1lciA9IE1hdGgubWF4KDAsIHRoaXMubXVjdXNTdXJnZVRpbWVyIC0gZHQpO1xuICAgIGlmICh0aGlzLnN1Z2FyQ3Jhc2hUaW1lciA+IDApIHRoaXMuc3VnYXJDcmFzaFRpbWVyID0gTWF0aC5tYXgoMCwgdGhpcy5zdWdhckNyYXNoVGltZXIgLSBkdCk7XG4gICAgaWYgKHRoaXMuanVua1NoaWZ0VGltZXIgPiAwKSB0aGlzLmp1bmtTaGlmdFRpbWVyID0gTWF0aC5tYXgoMCwgdGhpcy5qdW5rU2hpZnRUaW1lciAtIGR0KTtcblxuICAgIGNvbnN0IGRpdmVyc2l0eSA9IHRoaXMuZ2V0RGl2ZXJzaXR5Q291bnQoKTtcbiAgICBjb25zdCBlbmVyZ3lSZWdlbiA9IDYuMiArIGRpdmVyc2l0eSAqIDEuMTtcbiAgICB0aGlzLmVuZXJneSA9IE1hdGgubWluKHRoaXMubWF4RW5lcmd5LCB0aGlzLmVuZXJneSArIGVuZXJneVJlZ2VuICogZHQpO1xuXG4gICAgLy8gUGFzc2l2ZSBmaWJlciBjb25zdW1wdGlvbiAmIGh1YiBvdXRwdXRzXG4gICAgY29uc3QgYWN0aXZlSHVicyA9IHRoaXMuaHViU3RhdGVzLmZpbHRlcigoaCkgPT4gaC5raW5kICE9PSBudWxsKTtcbiAgICBjb25zdCBmaWJlckRyYWluID0gKDEuNiArIGFjdGl2ZUh1YnMubGVuZ3RoICogMC40MikgKiBkdDtcbiAgICB0aGlzLmZpYmVyU3VwcGx5ID0gTWF0aC5tYXgoMCwgdGhpcy5maWJlclN1cHBseSAtIGZpYmVyRHJhaW4pO1xuXG4gICAgY29uc3QgaXNTdWdhckNyYXNoID0gdGhpcy5zdWdhckNyYXNoVGltZXIgPiAwO1xuICAgIGNvbnN0IGlzRmFtaW5lID0gdGhpcy5maWJlclN1cHBseSA8IDE1O1xuXG4gICAgLy8gSHViIHBhc3NpdmUgU0NGQSwgTXVjdXMgUmVwYWlyLCBhbmQgU3VnYXIgTmV1dHJhbGl6YXRpb25cbiAgICBsZXQgbXVjdXNSZXBhaXJUb3RhbCA9IHRoaXMubXVjdXNTdXJnZVRpbWVyID4gMCA/IDUuNSA6IDA7XG4gICAgbGV0IHNjZmFHYWluUmF0ZSA9IDA7XG4gICAgbGV0IHN1Z2FyQ2FsbVJhdGUgPSAxLjY7XG5cbiAgICBmb3IgKGNvbnN0IGggb2YgYWN0aXZlSHVicykge1xuICAgICAgaWYgKCFoLmtpbmQpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgY2ZnID0gSFVCX0NPTkZJR1toLmtpbmRdO1xuICAgICAgY29uc3QgbGV2ZWxNdWx0ID0gMSArIChoLmxldmVsIC0gMSkgKiAwLjU1O1xuICAgICAgY29uc3Qgc3RhdGVNdWx0ID0gaXNTdWdhckNyYXNoID8gMC4zNSA6IGlzRmFtaW5lID8gMC40NSA6IDEuMDtcbiAgICAgIG11Y3VzUmVwYWlyVG90YWwgKz0gY2ZnLm11Y3VzUGVyU2VjICogbGV2ZWxNdWx0ICogc3RhdGVNdWx0O1xuICAgICAgc2NmYUdhaW5SYXRlICs9IGNmZy5zY2ZhUGVyU2VjICogbGV2ZWxNdWx0ICogc3RhdGVNdWx0O1xuICAgICAgaWYgKGgua2luZCA9PT0gJ2xhY3RvJykgc3VnYXJDYWxtUmF0ZSArPSAxLjMgKiBsZXZlbE11bHQ7XG4gICAgfVxuXG4gICAgLy8gRGl2ZXJzaXR5IGJvbnVzIVxuICAgIGlmIChkaXZlcnNpdHkgPT09IDMgJiYgIWlzU3VnYXJDcmFzaCAmJiAhaXNGYW1pbmUpIHtcbiAgICAgIHNjZmFHYWluUmF0ZSAqPSAxLjM7XG4gICAgfVxuXG4gICAgY29uc3Qgc2NmYURlbHRhID0gc2NmYUdhaW5SYXRlICogZHQ7XG4gICAgdGhpcy5zY2ZhICs9IHNjZmFEZWx0YTtcbiAgICB0aGlzLnRvdGFsU2NmYSArPSBzY2ZhRGVsdGE7XG4gICAgdGhpcy5zdWdhckxvYWQgPSBNYXRoLm1heCgwLCB0aGlzLnN1Z2FyTG9hZCAtIHN1Z2FyQ2FsbVJhdGUgKiBkdCk7XG5cbiAgICAvLyBBcHBseSBtdWN1cyByZXBhaXIgdG8gd2Vha2VzdCB0cmVuY2ggc2VnbWVudHNcbiAgICBpZiAobXVjdXNSZXBhaXJUb3RhbCA+IDApIHtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy50cmVuY2hTZWdtZW50cy5sZW5ndGg7IGkrKykge1xuICAgICAgICB0aGlzLnRyZW5jaFNlZ21lbnRzW2ldID0gTWF0aC5taW4oMTAwLCB0aGlzLnRyZW5jaFNlZ21lbnRzW2ldICsgKG11Y3VzUmVwYWlyVG90YWwgLyBUUkVOQ0hfU0VHTUVOVFMpICogZHQgKiAyLjIpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFRyaWdnZXIgU3VnYXIgQ3Jhc2ggaWYgU3VnYXIgTG9hZCA+PSA3NSVcbiAgICBpZiAodGhpcy5zdWdhckxvYWQgPj0gNzUgJiYgdGhpcy5zdWdhckNyYXNoVGltZXIgPD0gMCkge1xuICAgICAgdGhpcy5zdWdhckNyYXNoVGltZXIgPSA4LjA7XG4gICAgICBzb3VuZC5wbGF5U2Z4KCdzdWdhcl9jcmFzaCcsIHsgdm9sdW1lOiAwLjg1IH0pO1xuICAgICAgdGhpcy5zcGF3bkZsb2F0aW5nTGFiZWwoTEFHT09OX0NYLCBMQUdPT05fQ1kgLSA2NSwgJ1NVR0FSIENSQVNIIScsICcjZmY0ZDZkJyk7XG4gICAgICB0aGlzLnNwYXduUGF0aG9nZW4oKTtcbiAgICAgIHRoaXMuc3Bhd25QYXRob2dlbigpO1xuICAgIH1cblxuICAgIC8vIEZhbWluZSBtaWNyb2JlIHBvcHVsYXRpb24gZGVjYXlcbiAgICBpZiAoaXNGYW1pbmUpIHtcbiAgICAgIHRoaXMuZmFtaW5lRGVjYXlUaW1lciArPSBkdDtcbiAgICAgIGlmICh0aGlzLmZhbWluZURlY2F5VGltZXIgPj0gMy4yICYmIHRoaXMubWljcm9iZXMubGVuZ3RoID4gMCkge1xuICAgICAgICB0aGlzLmZhbWluZURlY2F5VGltZXIgPSAwO1xuICAgICAgICBjb25zdCBsb3N0ID0gdGhpcy5taWNyb2Jlcy5wb3AoKTtcbiAgICAgICAgaWYgKGxvc3QpIHtcbiAgICAgICAgICB0aGlzLnNwYXduU3BhcmtsZUJ1cnN0KGxvc3QueCwgbG9zdC55LCAweGJjNmMyNSwgNik7XG4gICAgICAgICAgbG9zdC5zcHJpdGUuZGVzdHJveSgpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuZmFtaW5lRGVjYXlUaW1lciA9IDA7XG4gICAgICAvLyBSZWdyb3cgbWlzc2luZyBtaWNyb2JlcyBzbG93bHkgaWYgd2VsbC1mZWQgJiBub3QgaW4gU3VnYXIgQ3Jhc2hcbiAgICAgIGlmICghaXNTdWdhckNyYXNoICYmIHRoaXMuZmliZXJTdXBwbHkgPiAzNSkge1xuICAgICAgICBmb3IgKGNvbnN0IGggb2YgYWN0aXZlSHVicykge1xuICAgICAgICAgIGNvbnN0IGNhcCA9IDQgKyAoaC5sZXZlbCAtIDEpICogMjtcbiAgICAgICAgICBjb25zdCBjdXJyZW50ID0gdGhpcy5taWNyb2Jlcy5maWx0ZXIoKG0pID0+IG0uaHViSW5kZXggPT09IGgucGFkSW5kZXgpLmxlbmd0aDtcbiAgICAgICAgICBpZiAoY3VycmVudCA8IGNhcCAmJiBNYXRoLnJhbmRvbSgpIDwgZHQgKiAwLjI1KSB7XG4gICAgICAgICAgICB0aGlzLnNwYXduTWljcm9iZXNGb3JIdWIoaC5wYWRJbmRleCwgMSk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gNC4gU3Bhd24gaW5jb21pbmcgdWx0cmEtcHJvY2Vzc2VkIHN1Z2FyICYgcGF0aG9nZW5zXG4gICAgY29uc3Qgc3VnYXJJbnRlcnZhbCA9IHRoaXMuanVua1NoaWZ0VGltZXIgPiAwID8gMS41NSA6IE1hdGgubWF4KDIuNCwgNS4yIC0gdGhpcy5kYXkgKiAwLjM1KTtcbiAgICB0aGlzLnN1Z2FyU3Bhd25UaW1lciAtPSBkdDtcbiAgICBpZiAodGhpcy5zdWdhclNwYXduVGltZXIgPD0gMCkge1xuICAgICAgdGhpcy5zdWdhclNwYXduVGltZXIgPSBzdWdhckludGVydmFsO1xuICAgICAgdGhpcy5zcGF3blN1Z2FyQ3ViZSgpO1xuICAgIH1cblxuICAgIGNvbnN0IHBhdGhvZ2VuSW50ZXJ2YWwgPVxuICAgICAgaXNTdWdhckNyYXNoIHx8IHRoaXMuanVua1NoaWZ0VGltZXIgPiAwXG4gICAgICAgID8gTWF0aC5tYXgoMS44LCAzLjYgLSB0aGlzLmRheSAqIDAuMjIpXG4gICAgICAgIDogTWF0aC5tYXgoMy4yLCA2LjggLSB0aGlzLmRheSAqIDAuNDUpO1xuICAgIHRoaXMucGF0aG9nZW5TcGF3blRpbWVyIC09IGR0O1xuICAgIGlmICh0aGlzLnBhdGhvZ2VuU3Bhd25UaW1lciA8PSAwKSB7XG4gICAgICB0aGlzLnBhdGhvZ2VuU3Bhd25UaW1lciA9IHBhdGhvZ2VuSW50ZXJ2YWw7XG4gICAgICB0aGlzLnNwYXduUGF0aG9nZW4oKTtcbiAgICB9XG5cbiAgICAvLyA1LiBVcGRhdGUgZW50aXRpZXNcbiAgICB0aGlzLnVwZGF0ZUZpYmVycyhkdCk7XG4gICAgdGhpcy51cGRhdGVTdWdhcnMoZHQpO1xuICAgIHRoaXMudXBkYXRlTWljcm9iZXMoZHQsIGZhbHNlKTtcbiAgICB0aGlzLnVwZGF0ZUltbXVuZUNlbGxzKGR0KTtcbiAgICB0aGlzLnVwZGF0ZVBhdGhvZ2VucyhkdCk7XG4gICAgdGhpcy51cGRhdGVTdXJnZU9yYnMoZHQpO1xuICAgIHRoaXMudXBkYXRlVmlzdWFsUGFydGljbGVzKGR0KTtcblxuICAgIC8vIDYuIFZpc3VhbCBsYXllcnNcbiAgICB0aGlzLmRyYXdMdW1lbkN1cnJlbnRzKCk7XG4gICAgdGhpcy5kcmF3TXVjdXNUcmVuY2goKTtcbiAgICB0aGlzLnVwZGF0ZUF0bW9zcGhlcmVIYXplKCk7XG5cbiAgICAvLyA3LiBDaGVjayBMb3NzIENvbmRpdGlvbnNcbiAgICBjb25zdCBhdmdNdWN1cyA9IHRoaXMuZ2V0QXZlcmFnZU11Y3VzKCk7XG4gICAgaWYgKGF2Z011Y3VzIDw9IDAuNSkge1xuICAgICAgdGhpcy5maW5pc2hSdW4oJ2dhbWVvdmVyJywgJ1RoZSBvdXRlciBtdWN1cyBiYXJyaWVyIHdhcyBicmVhY2hlZCBieSBvcHBvcnR1bmlzdGljIHBhdGhvZ2VucyEnKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgaWYgKHRoaXMubWljcm9iZXMubGVuZ3RoID09PSAwKSB7XG4gICAgICB0aGlzLmZpbmlzaFJ1bignZ2FtZW92ZXInLCAnRmFtaW5lIGRlcGxldGVkIGFsbCBmcmllbmRseSBndXQgY29sb25pZXMhIEZlZWQgZGl2ZXJzZSBwbGFudCBmaWJlcnMgZWFybGllci4nKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyA4LiBUaHJvdHRsZWQgSFVEIHN5bmMgKH4xMiBIeilcbiAgICB0aGlzLmh1ZEVtaXRBY2N1bSArPSBkdDtcbiAgICBpZiAodGhpcy5odWRFbWl0QWNjdW0gPj0gMC4wOCkge1xuICAgICAgdGhpcy5odWRFbWl0QWNjdW0gPSAwO1xuICAgICAgdGhpcy5lbWl0SHVkU25hcHNob3QoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUZpYmVycyhkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IHRoaXMuZmliZXJzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBmID0gdGhpcy5maWJlcnNbaV07XG4gICAgICBmLmFnZSArPSBkdDtcbiAgICAgIGYuc3ByaXRlLnkgPSBmLnkgKyBNYXRoLnNpbih0aGlzLnNpbVRpbWUgKiAzLjIgKyBmLmlkKSAqIDM7XG4gICAgICBpZiAoZi5hZ2UgPiAyNCB8fCBmLmJpdGVzTGVmdCA8PSAwKSB7XG4gICAgICAgIGYuc3ByaXRlLmRlc3Ryb3koKTtcbiAgICAgICAgdGhpcy5maWJlcnMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlU3VnYXJzKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gdGhpcy5zdWdhcnMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHMgPSB0aGlzLnN1Z2Fyc1tpXTtcbiAgICAgIHMuYWdlICs9IGR0O1xuICAgICAgcy54ICs9IHMudnggKiBkdDtcbiAgICAgIHMueSArPSBzLnZ5ICogZHQgKyBNYXRoLnNpbih0aGlzLnNpbVRpbWUgKiAzICsgcy5pZCkgKiAxNCAqIGR0O1xuICAgICAgcy5zcHJpdGUuc2V0UG9zaXRpb24ocy54LCBzLnkpO1xuICAgICAgcy5zcHJpdGUucm90YXRpb24gPSBNYXRoLnNpbih0aGlzLnNpbVRpbWUgKiAyLjUgKyBzLmlkKSAqIDAuMTQ7XG5cbiAgICAgIGlmIChzLmFnZSA+PSBzLm1heEFnZSkge1xuICAgICAgICAvLyBTdWdhciBkaXNzb2x2ZXMgaW50byBsYWdvb24sIHJhaXNpbmcgU3VnYXIgTG9hZCFcbiAgICAgICAgdGhpcy5zdWdhckxvYWQgPSBNYXRoLm1pbigxMDAsIHRoaXMuc3VnYXJMb2FkICsgMTQpO1xuICAgICAgICB0aGlzLnNwYXduU3BhcmtsZUJ1cnN0KHMueCwgcy55LCAweGZmNGQ2ZCwgNik7XG4gICAgICAgIHRoaXMuc3Bhd25GbG9hdGluZ0xhYmVsKHMueCwgcy55IC0gMTAsICcrU3VnYXIgU3Bpa2UhJywgJyNmZjhmYWInKTtcbiAgICAgICAgcy5zcHJpdGUuZGVzdHJveSgpO1xuICAgICAgICB0aGlzLnN1Z2Fycy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVNaWNyb2JlcyhkdDogbnVtYmVyLCBhbWJpZW50T25seTogYm9vbGVhbik6IHZvaWQge1xuICAgIGNvbnN0IGlzU3VnYXJDcmFzaCA9IHRoaXMuc3VnYXJDcmFzaFRpbWVyID4gMDtcbiAgICBjb25zdCBpc0ZhbWluZSA9IHRoaXMuZmliZXJTdXBwbHkgPCAxNTtcbiAgICBjb25zdCBzcGVlZE11bHQgPSBpc1N1Z2FyQ3Jhc2ggPyAwLjQ1IDogaXNGYW1pbmUgPyAwLjU1IDogMS4wO1xuXG4gICAgZm9yIChjb25zdCBtIG9mIHRoaXMubWljcm9iZXMpIHtcbiAgICAgIG0ucGhhc2UgKz0gZHQgKiA0LjI7XG4gICAgICBtLmVhdENvb2xkb3duID0gTWF0aC5tYXgoMCwgbS5lYXRDb29sZG93biAtIGR0KTtcbiAgICAgIGNvbnN0IGh1YiA9IHRoaXMuaHViU3RhdGVzW20uaHViSW5kZXhdO1xuXG4gICAgICAvLyBGaW5kIG5lYXJlc3QgZmliZXIgdG9rZW4gdG8gZmVhc3Qgb25cbiAgICAgIGxldCB0YXJnZXRGaWJlcjogRmliZXJUb2tlbiB8IG51bGwgPSBudWxsO1xuICAgICAgaWYgKCFhbWJpZW50T25seSAmJiBtLmVhdENvb2xkb3duIDw9IDAgJiYgdGhpcy5maWJlcnMubGVuZ3RoID4gMCkge1xuICAgICAgICBsZXQgYmVzdFNjb3JlID0gSW5maW5pdHk7XG4gICAgICAgIGZvciAoY29uc3QgZiBvZiB0aGlzLmZpYmVycykge1xuICAgICAgICAgIGlmIChmLmJpdGVzTGVmdCA8PSAwKSBjb250aW51ZTtcbiAgICAgICAgICBjb25zdCBkID0gUGhhc2VyLk1hdGguRGlzdGFuY2UuQmV0d2VlbihtLngsIG0ueSwgZi54LCBmLnkpO1xuICAgICAgICAgIGNvbnN0IHByZWZCb251cyA9IEZJQkVSX0NPTkZJR1tmLmtpbmRdLnByZWZlcnJlZEJ5ID09PSBtLmtpbmQgPyAwLjU1IDogMS4wO1xuICAgICAgICAgIGNvbnN0IHNjb3JlID0gZCAqIHByZWZCb251cztcbiAgICAgICAgICBpZiAoc2NvcmUgPCBiZXN0U2NvcmUgJiYgZCA8IDMyMCkge1xuICAgICAgICAgICAgYmVzdFNjb3JlID0gc2NvcmU7XG4gICAgICAgICAgICB0YXJnZXRGaWJlciA9IGY7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIGlmICh0YXJnZXRGaWJlcikge1xuICAgICAgICBjb25zdCBhbmcgPSBNYXRoLmF0YW4yKHRhcmdldEZpYmVyLnkgLSBtLnksIHRhcmdldEZpYmVyLnggLSBtLngpO1xuICAgICAgICBjb25zdCBzcGVlZCA9IDExNSAqIHNwZWVkTXVsdDtcbiAgICAgICAgbS52eCA9IFBoYXNlci5NYXRoLkxpbmVhcihtLnZ4LCBNYXRoLmNvcyhhbmcpICogc3BlZWQsIE1hdGgubWluKDEsIGR0ICogNikpO1xuICAgICAgICBtLnZ5ID0gUGhhc2VyLk1hdGguTGluZWFyKG0udnksIE1hdGguc2luKGFuZykgKiBzcGVlZCwgTWF0aC5taW4oMSwgZHQgKiA2KSk7XG5cbiAgICAgICAgaWYgKFBoYXNlci5NYXRoLkRpc3RhbmNlLkJldHdlZW4obS54LCBtLnksIHRhcmdldEZpYmVyLngsIHRhcmdldEZpYmVyLnkpIDwgMzAgJiYgdGFyZ2V0RmliZXIuYml0ZXNMZWZ0ID4gMCkge1xuICAgICAgICAgIHRoaXMub25NaWNyb2JlRWF0RmliZXIobSwgdGFyZ2V0RmliZXIpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKGh1Yikge1xuICAgICAgICAvLyBDb3p5IG9yYml0IGFyb3VuZCBob21lIGNvcmFsIGh1YlxuICAgICAgICBjb25zdCBvcmJpdEFuZ2xlID0gbS5waGFzZSAqIDAuNDUgKyBtLmlkO1xuICAgICAgICBjb25zdCBkZXNpcmVkWCA9IGh1Yi54ICsgTWF0aC5jb3Mob3JiaXRBbmdsZSkgKiA1ODtcbiAgICAgICAgY29uc3QgZGVzaXJlZFkgPSBodWIueSArIE1hdGguc2luKG9yYml0QW5nbGUpICogNDg7XG4gICAgICAgIG0udnggPSBQaGFzZXIuTWF0aC5MaW5lYXIobS52eCwgKGRlc2lyZWRYIC0gbS54KSAqIDEuOCAqIHNwZWVkTXVsdCwgTWF0aC5taW4oMSwgZHQgKiA0KSk7XG4gICAgICAgIG0udnkgPSBQaGFzZXIuTWF0aC5MaW5lYXIobS52eSwgKGRlc2lyZWRZIC0gbS55KSAqIDEuOCAqIHNwZWVkTXVsdCwgTWF0aC5taW4oMSwgZHQgKiA0KSk7XG4gICAgICB9XG5cbiAgICAgIG0ueCArPSBtLnZ4ICogZHQ7XG4gICAgICBtLnkgKz0gbS52eSAqIGR0O1xuXG4gICAgICAvLyBDZWxlYnJhdGlvbiBoYXBweSBib3VuY2Ugc3F1YXNoLWFuZC1zdHJldGNoIVxuICAgICAgbGV0IGJvdW5jZU9mZnNldFkgPSAwO1xuICAgICAgbGV0IHN4ID0gbS5iYXNlU2NhbGU7XG4gICAgICBsZXQgc3kgPSBtLmJhc2VTY2FsZTtcbiAgICAgIGlmIChtLmNlbGVicmF0ZVRpbWVyID4gMCkge1xuICAgICAgICBtLmNlbGVicmF0ZVRpbWVyID0gTWF0aC5tYXgoMCwgbS5jZWxlYnJhdGVUaW1lciAtIGR0KTtcbiAgICAgICAgY29uc3QgdCA9IDEgLSBtLmNlbGVicmF0ZVRpbWVyIC8gMC42NTtcbiAgICAgICAgY29uc3QganVtcCA9IE1hdGguYWJzKE1hdGguc2luKHQgKiBNYXRoLlBJICogMikpO1xuICAgICAgICBib3VuY2VPZmZzZXRZID0gLWp1bXAgKiAxODtcbiAgICAgICAgc3ggPSBtLmJhc2VTY2FsZSAqICgxICsgKDEgLSBqdW1wKSAqIDAuMTggLSBqdW1wICogMC4wOCk7XG4gICAgICAgIHN5ID0gbS5iYXNlU2NhbGUgKiAoMSArIGp1bXAgKiAwLjIgLSAoMSAtIGp1bXApICogMC4xMik7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjb25zdCBib2IgPSBNYXRoLnNpbihtLnBoYXNlKSAqIDAuMDU7XG4gICAgICAgIHN4ID0gbS5iYXNlU2NhbGUgKiAoMSArIGJvYik7XG4gICAgICAgIHN5ID0gbS5iYXNlU2NhbGUgKiAoMSAtIGJvYik7XG4gICAgICB9XG5cbiAgICAgIG0uc3ByaXRlLnNldFBvc2l0aW9uKG0ueCwgbS55ICsgYm91bmNlT2Zmc2V0WSk7XG4gICAgICBtLnNwcml0ZS5zZXRTY2FsZShzeCwgc3kpO1xuICAgICAgbS5zcHJpdGUucm90YXRpb24gPSBNYXRoLnNpbihtLnBoYXNlICogMC43KSAqIDAuMDg7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBvbk1pY3JvYmVFYXRGaWJlcihtOiBNaWNyb2JlRW50aXR5LCBmaWJlcjogRmliZXJUb2tlbik6IHZvaWQge1xuICAgIGNvbnN0IGNmZyA9IEZJQkVSX0NPTkZJR1tmaWJlci5raW5kXTtcbiAgICBjb25zdCBpc0Zhdm9yaXRlID0gY2ZnLnByZWZlcnJlZEJ5ID09PSBtLmtpbmQ7XG4gICAgY29uc3Qgc2NmYUJvbnVzID0gTWF0aC5yb3VuZChjZmcuc2NmYVlpZWxkICogKGlzRmF2b3JpdGUgPyAxLjQ1IDogMC44NSkpO1xuXG4gICAgbS5lYXRDb29sZG93biA9IDAuNzU7XG4gICAgZmliZXIuYml0ZXNMZWZ0IC09IDE7XG4gICAgdGhpcy5zY2ZhICs9IHNjZmFCb251cztcbiAgICB0aGlzLnRvdGFsU2NmYSArPSBzY2ZhQm9udXM7XG4gICAgdGhpcy5maWJlclN1cHBseSA9IE1hdGgubWluKDEwMCwgdGhpcy5maWJlclN1cHBseSArIChpc0Zhdm9yaXRlID8gOSA6IDUpKTtcbiAgICB0aGlzLnN1Z2FyTG9hZCA9IE1hdGgubWF4KDAsIHRoaXMuc3VnYXJMb2FkIC0gKGlzRmF2b3JpdGUgPyBjZmcuc3VnYXJCdWZmZXIgKiAwLjUgOiAyKSk7XG5cbiAgICAvLyBCaWZpZG8gZmVhc3QgZ2l2ZXMgZGlyZWN0IG11Y3VzIGNvYXQgYm9vc3QhXG4gICAgaWYgKG0ua2luZCA9PT0gJ2JpZmlkbycpIHtcbiAgICAgIGNvbnN0IHdlYWtlc3RJZHggPSB0aGlzLmdldFdlYWtlc3RTZWdtZW50SW5kZXgoKTtcbiAgICAgIHRoaXMudHJlbmNoU2VnbWVudHNbd2Vha2VzdElkeF0gPSBNYXRoLm1pbigxMDAsIHRoaXMudHJlbmNoU2VnbWVudHNbd2Vha2VzdElkeF0gKyA2KTtcbiAgICB9XG5cbiAgICAvLyBDZWxlYnJhdGUgd2l0aCBoYXBweSBib3VuY2UgKyBjb2xvcmZ1bCBzcGFya2xlIGJ1cnN0IVxuICAgIG0uY2VsZWJyYXRlVGltZXIgPSAwLjY1O1xuICAgIHRoaXMuc3Bhd25TcGFya2xlQnVyc3QobS54LCBtLnksIGNmZy5jb2xvciwgaXNGYXZvcml0ZSA/IDEyIDogNyk7XG4gICAgaWYgKGlzRmF2b3JpdGUpIHtcbiAgICAgIHRoaXMuc3Bhd25TcGFya2xlQnVyc3QobS54LCBtLnksIDB4ZmZkMTY2LCA2KTtcbiAgICB9XG4gICAgdGhpcy5zcGF3bkZsb2F0aW5nTGFiZWwoXG4gICAgICBtLngsXG4gICAgICBtLnkgLSAyNCxcbiAgICAgIGlzRmF2b3JpdGUgPyBgKyR7c2NmYUJvbnVzfSBTQ0ZBIWAgOiBgKyR7c2NmYUJvbnVzfSBTQ0ZBYCxcbiAgICAgIGlzRmF2b3JpdGUgPyAnIzdlZjllOCcgOiAnI2ZmZDE2NidcbiAgICApO1xuICAgIHNvdW5kLnBsYXlTZngoJ21pY3JvYmVfYm91bmNlJywgeyB2b2x1bWU6IDAuNzIgfSk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUltbXVuZUNlbGxzKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IGljIG9mIHRoaXMuaW1tdW5lQ2VsbHMpIHtcbiAgICAgIGljLmF0dGFja0Nvb2xkb3duID0gTWF0aC5tYXgoMCwgaWMuYXR0YWNrQ29vbGRvd24gLSBkdCk7XG5cbiAgICAgIC8vIENoYXNlIG5lYXJlc3QgcGF0aG9nZW4gaWYgYW55IGlzIGNsb3NlXG4gICAgICBsZXQgbmVhcmVzdDogUGF0aG9nZW5FbnRpdHkgfCBudWxsID0gbnVsbDtcbiAgICAgIGxldCBiZXN0RGlzdCA9IDI2MDtcbiAgICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLnBhdGhvZ2Vucykge1xuICAgICAgICBjb25zdCBkID0gUGhhc2VyLk1hdGguRGlzdGFuY2UuQmV0d2VlbihpYy54LCBpYy55LCBwLngsIHAueSk7XG4gICAgICAgIGlmIChkIDwgYmVzdERpc3QpIHtcbiAgICAgICAgICBiZXN0RGlzdCA9IGQ7XG4gICAgICAgICAgbmVhcmVzdCA9IHA7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgaWYgKG5lYXJlc3QpIHtcbiAgICAgICAgY29uc3QgYW5nID0gTWF0aC5hdGFuMihuZWFyZXN0LnkgLSBpYy55LCBuZWFyZXN0LnggLSBpYy54KTtcbiAgICAgICAgaWMueCArPSBNYXRoLmNvcyhhbmcpICogMTQwICogZHQ7XG4gICAgICAgIGljLnkgKz0gTWF0aC5zaW4oYW5nKSAqIDE0MCAqIGR0O1xuICAgICAgICBpZiAoYmVzdERpc3QgPCAzNCAmJiBpYy5hdHRhY2tDb29sZG93biA8PSAwKSB7XG4gICAgICAgICAgaWMuYXR0YWNrQ29vbGRvd24gPSAwLjY1O1xuICAgICAgICAgIHRoaXMuZGFtYWdlUGF0aG9nZW4obmVhcmVzdCwgMTYpO1xuICAgICAgICAgIHRoaXMuc3Bhd25TcGFya2xlQnVyc3QobmVhcmVzdC54LCBuZWFyZXN0LnksIDB4NjNmN2UyLCA2KTtcbiAgICAgICAgICBzb3VuZC5wbGF5U2Z4KCd6YXBfcG9wJywgeyB2b2x1bWU6IDAuNDUgfSk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGljLmFuZ2xlICs9IGljLm9yYml0U3BlZWQgKiBkdDtcbiAgICAgICAgY29uc3QgdGFyZ2V0WCA9IExBR09PTl9DWCArIE1hdGguY29zKGljLmFuZ2xlKSAqIChUUkVOQ0hfUlggLSA1Mik7XG4gICAgICAgIGNvbnN0IHRhcmdldFkgPSBMQUdPT05fQ1kgKyBNYXRoLnNpbihpYy5hbmdsZSkgKiAoVFJFTkNIX1JZIC0gNDQpO1xuICAgICAgICBpYy54ID0gUGhhc2VyLk1hdGguTGluZWFyKGljLngsIHRhcmdldFgsIE1hdGgubWluKDEsIGR0ICogNCkpO1xuICAgICAgICBpYy55ID0gUGhhc2VyLk1hdGguTGluZWFyKGljLnksIHRhcmdldFksIE1hdGgubWluKDEsIGR0ICogNCkpO1xuICAgICAgfVxuXG4gICAgICBpYy5zcHJpdGUuc2V0UG9zaXRpb24oaWMueCwgaWMueSArIE1hdGguc2luKHRoaXMuc2ltVGltZSAqIDQgKyBpYy5pZCkgKiAyLjUpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlUGF0aG9nZW5zKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5wYXRob2dlbnMpIHtcbiAgICAgIGlmIChwLmZsYXNoVGltZXIgPiAwKSB7XG4gICAgICAgIHAuZmxhc2hUaW1lciAtPSBkdDtcbiAgICAgICAgaWYgKHAuZmxhc2hUaW1lciA8PSAwKSB7XG4gICAgICAgICAgcC5zcHJpdGUuY2xlYXJUaW50KCkuc2V0VGludE1vZGUoUGhhc2VyLlRpbnRNb2Rlcy5NVUxUSVBMWSk7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgY29uc3Qgc2VnQW5nbGUgPSAoKHAudGFyZ2V0U2VnbWVudCArIDAuNSkgLyBUUkVOQ0hfU0VHTUVOVFMpICogTWF0aC5QSSAqIDI7XG4gICAgICBjb25zdCB0YXJnZXRYID0gTEFHT09OX0NYICsgTWF0aC5jb3Moc2VnQW5nbGUpICogKFRSRU5DSF9SWCArIDYpO1xuICAgICAgY29uc3QgdGFyZ2V0WSA9IExBR09PTl9DWSArIE1hdGguc2luKHNlZ0FuZ2xlKSAqIChUUkVOQ0hfUlkgKyA2KTtcbiAgICAgIGNvbnN0IGRpc3QgPSBQaGFzZXIuTWF0aC5EaXN0YW5jZS5CZXR3ZWVuKHAueCwgcC55LCB0YXJnZXRYLCB0YXJnZXRZKTtcblxuICAgICAgaWYgKGRpc3QgPiAxNCkge1xuICAgICAgICBjb25zdCBhbmcgPSBNYXRoLmF0YW4yKHRhcmdldFkgLSBwLnksIHRhcmdldFggLSBwLngpO1xuICAgICAgICBwLnggKz0gTWF0aC5jb3MoYW5nKSAqIHAuc3BlZWQgKiBkdDtcbiAgICAgICAgcC55ICs9IE1hdGguc2luKGFuZykgKiBwLnNwZWVkICogZHQ7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICAvLyBHbmF3IGF0IHRoZSBvdXRlciBtdWN1cyBiYXJyaWVyIHNlZ21lbnQhXG4gICAgICAgIHAuYXR0YWNrVGltZXIgKz0gZHQ7XG4gICAgICAgIGlmIChwLmF0dGFja1RpbWVyID49IDAuODUpIHtcbiAgICAgICAgICBwLmF0dGFja1RpbWVyID0gMDtcbiAgICAgICAgICBjb25zdCBkbWcgPSB0aGlzLm11Y3VzU3VyZ2VUaW1lciA+IDAgPyAxLjggOiA0LjUgKyB0aGlzLmRheSAqIDAuNDU7XG4gICAgICAgICAgdGhpcy50cmVuY2hTZWdtZW50c1twLnRhcmdldFNlZ21lbnRdID0gTWF0aC5tYXgoMCwgdGhpcy50cmVuY2hTZWdtZW50c1twLnRhcmdldFNlZ21lbnRdIC0gZG1nKTtcbiAgICAgICAgICB0aGlzLnNwYXduU3BhcmtsZUJ1cnN0KHRhcmdldFgsIHRhcmdldFksIDB4ZmY0ZDZkLCA0KTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBwLnNwcml0ZS5zZXRQb3NpdGlvbihwLngsIHAueSk7XG4gICAgICBwLnNwcml0ZS5yb3RhdGlvbiA9IE1hdGguc2luKHRoaXMuc2ltVGltZSAqIDcgKyBwLmlkKSAqIDAuMTY7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVTdXJnZU9yYnMoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGZvciAobGV0IGkgPSB0aGlzLnN1cmdlT3Jicy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgbyA9IHRoaXMuc3VyZ2VPcmJzW2ldO1xuICAgICAgby5saWZlIC09IGR0O1xuICAgICAgby5hbmdsZSArPSBvLnNwZWVkICogZHQ7XG4gICAgICBjb25zdCBveCA9IExBR09PTl9DWCArIE1hdGguY29zKG8uYW5nbGUpICogVFJFTkNIX1JYO1xuICAgICAgY29uc3Qgb3kgPSBMQUdPT05fQ1kgKyBNYXRoLnNpbihvLmFuZ2xlKSAqIFRSRU5DSF9SWTtcbiAgICAgIG8uc3ByaXRlLnNldFBvc2l0aW9uKG94LCBveSk7XG4gICAgICBvLnNwcml0ZS5zZXRBbHBoYShNYXRoLm1pbigwLjk1LCBvLmxpZmUgLyAxLjApKTtcbiAgICAgIGlmIChvLmxpZmUgPD0gMCkge1xuICAgICAgICBvLnNwcml0ZS5kZXN0cm95KCk7XG4gICAgICAgIHRoaXMuc3VyZ2VPcmJzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVZpc3VhbFBhcnRpY2xlcyhkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IHRoaXMuc3BhcmtsZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHNwID0gdGhpcy5zcGFya2xlc1tpXTtcbiAgICAgIHNwLmxpZmUgLT0gZHQ7XG4gICAgICBzcC5zcHJpdGUueCArPSBzcC52eCAqIGR0O1xuICAgICAgc3Auc3ByaXRlLnkgKz0gc3AudnkgKiBkdDtcbiAgICAgIHNwLnZ4ICo9IDAuOTQ7XG4gICAgICBzcC52eSAqPSAwLjk0O1xuICAgICAgY29uc3QgcmF0aW8gPSBNYXRoLm1heCgwLCBzcC5saWZlIC8gc3AubWF4TGlmZSk7XG4gICAgICBzcC5zcHJpdGUuc2V0QWxwaGEocmF0aW8pO1xuICAgICAgc3Auc3ByaXRlLnNldFNjYWxlKHNwLnN0YXJ0U2NhbGUgKiAoMC40ICsgcmF0aW8gKiAwLjgpKTtcbiAgICAgIGlmIChzcC5saWZlIDw9IDApIHtcbiAgICAgICAgc3Auc3ByaXRlLmRlc3Ryb3koKTtcbiAgICAgICAgdGhpcy5zcGFya2xlcy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuZmxvYXRMYWJlbHMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IGZsID0gdGhpcy5mbG9hdExhYmVsc1tpXTtcbiAgICAgIGZsLmxpZmUgLT0gZHQ7XG4gICAgICBmbC50ZXh0LnkgKz0gZmwudnkgKiBkdDtcbiAgICAgIGZsLnRleHQuc2V0QWxwaGEoTWF0aC5tYXgoMCwgZmwubGlmZSAvIGZsLm1heExpZmUpKTtcbiAgICAgIGlmIChmbC5saWZlIDw9IDApIHtcbiAgICAgICAgZmwudGV4dC5kZXN0cm95KCk7XG4gICAgICAgIHRoaXMuZmxvYXRMYWJlbHMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIC8vID09PT09IEdSQVBISUNTICYgVkZYID09PT09XG5cbiAgcHJpdmF0ZSBkcmF3THVtZW5DdXJyZW50cygpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5jdXJyZW50R3JhcGhpY3M7XG4gICAgZy5jbGVhcigpO1xuICAgIGcubGluZVN0eWxlKDUsIDB4YThmZmY0LCAwLjE4KTtcblxuICAgIGZvciAobGV0IGxhbmUgPSAtMTsgbGFuZSA8PSAxOyBsYW5lKyspIHtcbiAgICAgIGNvbnN0IGJhc2VZID0gTEFHT09OX0NZICsgbGFuZSAqIDExNTtcbiAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICBmb3IgKGxldCBzdGVwID0gMDsgc3RlcCA8PSAyNDsgc3RlcCsrKSB7XG4gICAgICAgIGNvbnN0IHB4ID0gTEFHT09OX0NYIC0gNDIwICsgc3RlcCAqIDM1O1xuICAgICAgICBjb25zdCBweSA9IGJhc2VZICsgTWF0aC5zaW4oc3RlcCAqIDAuNDUgLSB0aGlzLnNpbVRpbWUgKiAxLjkgKyBsYW5lICogMS40KSAqIDE2O1xuICAgICAgICBpZiAoc3RlcCA9PT0gMCkgZy5tb3ZlVG8ocHgsIHB5KTtcbiAgICAgICAgZWxzZSBnLmxpbmVUbyhweCwgcHkpO1xuICAgICAgfVxuICAgICAgZy5zdHJva2VQYXRoKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3TXVjdXNUcmVuY2goKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMudHJlbmNoR3JhcGhpY3M7XG4gICAgZy5jbGVhcigpO1xuXG4gICAgY29uc3Qgc2VnQXJjID0gKE1hdGguUEkgKiAyKSAvIFRSRU5DSF9TRUdNRU5UUztcbiAgICBjb25zdCBpc1N1cmdpbmcgPSB0aGlzLm11Y3VzU3VyZ2VUaW1lciA+IDA7XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IFRSRU5DSF9TRUdNRU5UUzsgaSsrKSB7XG4gICAgICBjb25zdCBocCA9IHRoaXMudHJlbmNoU2VnbWVudHNbaV07XG4gICAgICBjb25zdCBzdGFydEEgPSBpICogc2VnQXJjICsgMC4wNDtcbiAgICAgIGNvbnN0IGVuZEEgPSAoaSArIDEpICogc2VnQXJjIC0gMC4wNDtcbiAgICAgIGNvbnN0IGNvbG9yID0gaXNTdXJnaW5nXG4gICAgICAgID8gMHg3ZWY5ZThcbiAgICAgICAgOiBocCA+IDYyXG4gICAgICAgICAgPyAweDRkZTRkMFxuICAgICAgICAgIDogaHAgPiAzMFxuICAgICAgICAgICAgPyAweGZmZDE2NlxuICAgICAgICAgICAgOiAweGZmNGQ2ZDtcbiAgICAgIGNvbnN0IHRoaWNrbmVzcyA9IGlzU3VyZ2luZyA/IDE4IDogNyArIChocCAvIDEwMCkgKiAxMDtcbiAgICAgIGNvbnN0IGFscGhhID0gaXNTdXJnaW5nID8gMC45MiA6IDAuMzIgKyAoaHAgLyAxMDApICogMC41ODtcblxuICAgICAgLy8gU29mdCBvdXRlciBnbG93IHN0cm9rZVxuICAgICAgZy5saW5lU3R5bGUodGhpY2tuZXNzICsgOCwgY29sb3IsIGFscGhhICogMC4yOCk7XG4gICAgICB0aGlzLnN0cm9rZUVsbGlwc2VBcmMoZywgTEFHT09OX0NYLCBMQUdPT05fQ1ksIFRSRU5DSF9SWCwgVFJFTkNIX1JZLCBzdGFydEEsIGVuZEEpO1xuXG4gICAgICAvLyBDcmlzcCBpbm5lciBtdWN1cyBjb2F0XG4gICAgICBnLmxpbmVTdHlsZSh0aGlja25lc3MsIGNvbG9yLCBhbHBoYSk7XG4gICAgICB0aGlzLnN0cm9rZUVsbGlwc2VBcmMoZywgTEFHT09OX0NYLCBMQUdPT05fQ1ksIFRSRU5DSF9SWCwgVFJFTkNIX1JZLCBzdGFydEEsIGVuZEEpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3Ryb2tlRWxsaXBzZUFyYyhcbiAgICBnOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3MsXG4gICAgY3g6IG51bWJlcixcbiAgICBjeTogbnVtYmVyLFxuICAgIHJ4OiBudW1iZXIsXG4gICAgcnk6IG51bWJlcixcbiAgICBzdGFydEE6IG51bWJlcixcbiAgICBlbmRBOiBudW1iZXJcbiAgKTogdm9pZCB7XG4gICAgY29uc3Qgc3RlcHMgPSAxNDtcbiAgICBnLmJlZ2luUGF0aCgpO1xuICAgIGZvciAobGV0IHMgPSAwOyBzIDw9IHN0ZXBzOyBzKyspIHtcbiAgICAgIGNvbnN0IGEgPSBzdGFydEEgKyAoKGVuZEEgLSBzdGFydEEpICogcykgLyBzdGVwcztcbiAgICAgIGNvbnN0IHggPSBjeCArIE1hdGguY29zKGEpICogcng7XG4gICAgICBjb25zdCB5ID0gY3kgKyBNYXRoLnNpbihhKSAqIHJ5O1xuICAgICAgaWYgKHMgPT09IDApIGcubW92ZVRvKHgsIHkpO1xuICAgICAgZWxzZSBnLmxpbmVUbyh4LCB5KTtcbiAgICB9XG4gICAgZy5zdHJva2VQYXRoKCk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUF0bW9zcGhlcmVIYXplKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnN1Z2FyQ3Jhc2hUaW1lciA+IDApIHtcbiAgICAgIHRoaXMuaGF6ZU92ZXJsYXkuc2V0RmlsbFN0eWxlKDB4OWQxNzRkLCAwLjE0ICsgTWF0aC5zaW4odGhpcy5zaW1UaW1lICogNSkgKiAwLjA0KTtcbiAgICB9IGVsc2UgaWYgKHRoaXMuZmliZXJTdXBwbHkgPCAxNSkge1xuICAgICAgdGhpcy5oYXplT3ZlcmxheS5zZXRGaWxsU3R5bGUoMHg5YTM0MTIsIDAuMTIgKyBNYXRoLnNpbih0aGlzLnNpbVRpbWUgKiA0KSAqIDAuMDQpO1xuICAgIH0gZWxzZSBpZiAodGhpcy5tdWN1c1N1cmdlVGltZXIgPiAwKSB7XG4gICAgICB0aGlzLmhhemVPdmVybGF5LnNldEZpbGxTdHlsZSgweDJlYzRiNiwgMC4wOCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuaGF6ZU92ZXJsYXkuc2V0RmlsbFN0eWxlKDB4MDAwMDAwLCAwKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNwYXduU3BhcmtsZUJ1cnN0KHg6IG51bWJlciwgeTogbnVtYmVyLCBjb2xvcjogbnVtYmVyLCBjb3VudDogbnVtYmVyKTogdm9pZCB7XG4gICAgLy8gQ2FwIGFjdGl2ZSBzcGFya2xlcyBmb3Igc21vb3RoIG1vYmlsZSBwZXJmb3JtYW5jZVxuICAgIGlmICh0aGlzLnNwYXJrbGVzLmxlbmd0aCA+IDkwKSByZXR1cm47XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBhbmcgPSAoTWF0aC5QSSAqIDIgKiBpKSAvIGNvdW50ICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMC40O1xuICAgICAgY29uc3Qgc3BkID0gNDUgKyBNYXRoLnJhbmRvbSgpICogOTU7XG4gICAgICBjb25zdCBzcCA9IHRoaXMuYWRkLmltYWdlKHgsIHksICdzcGFya2xlX2RvdCcpLnNldERlcHRoKDIwKS5zZXRUaW50KGNvbG9yKTtcbiAgICAgIGNvbnN0IHN0YXJ0U2NhbGUgPSAwLjQ1ICsgTWF0aC5yYW5kb20oKSAqIDAuNDU7XG4gICAgICBzcC5zZXRTY2FsZShzdGFydFNjYWxlKTtcbiAgICAgIHRoaXMuc3BhcmtsZXMucHVzaCh7XG4gICAgICAgIHNwcml0ZTogc3AsXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhbmcpICogc3BkLFxuICAgICAgICB2eTogTWF0aC5zaW4oYW5nKSAqIHNwZCxcbiAgICAgICAgbGlmZTogMC40NSArIE1hdGgucmFuZG9tKCkgKiAwLjI1LFxuICAgICAgICBtYXhMaWZlOiAwLjcsXG4gICAgICAgIHN0YXJ0U2NhbGUsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNwYXduRmxvYXRpbmdMYWJlbCh4OiBudW1iZXIsIHk6IG51bWJlciwgbGFiZWw6IHN0cmluZywgY29sb3I6IHN0cmluZyk6IHZvaWQge1xuICAgIGlmICh0aGlzLmZsb2F0TGFiZWxzLmxlbmd0aCA+IDE4KSByZXR1cm47XG4gICAgY29uc3QgdGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCh4LCB5LCBsYWJlbCwge1xuICAgICAgICBmb250RmFtaWx5OiAnXCJMaWxpdGEgT25lXCIsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzE4cHgnLFxuICAgICAgICBjb2xvcixcbiAgICAgICAgc3Ryb2tlOiAnIzI0MTUzMScsXG4gICAgICAgIHN0cm9rZVRoaWNrbmVzczogNCxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgIC5zZXREZXB0aCgyNCk7XG4gICAgdGhpcy5mbG9hdExhYmVscy5wdXNoKHtcbiAgICAgIHRleHQsXG4gICAgICB2eTogLTM2LFxuICAgICAgbGlmZTogMS4wNSxcbiAgICAgIG1heExpZmU6IDEuMDUsXG4gICAgfSk7XG4gIH1cblxuICAvLyA9PT09PSBIRUxQRVJTICYgU1RBVEUgU05BUFNIT1QgPT09PT1cblxuICBwcml2YXRlIGdldEF2ZXJhZ2VNdWN1cygpOiBudW1iZXIge1xuICAgIGlmICh0aGlzLnRyZW5jaFNlZ21lbnRzLmxlbmd0aCA9PT0gMCkgcmV0dXJuIDEwMDtcbiAgICBjb25zdCBzdW0gPSB0aGlzLnRyZW5jaFNlZ21lbnRzLnJlZHVjZSgoYWNjLCB2KSA9PiBhY2MgKyB2LCAwKTtcbiAgICByZXR1cm4gc3VtIC8gdGhpcy50cmVuY2hTZWdtZW50cy5sZW5ndGg7XG4gIH1cblxuICBwcml2YXRlIGdldFdlYWtlc3RTZWdtZW50SW5kZXgoKTogbnVtYmVyIHtcbiAgICBsZXQgaWR4ID0gMDtcbiAgICBmb3IgKGxldCBpID0gMTsgaSA8IHRoaXMudHJlbmNoU2VnbWVudHMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmICh0aGlzLnRyZW5jaFNlZ21lbnRzW2ldIDwgdGhpcy50cmVuY2hTZWdtZW50c1tpZHhdKSBpZHggPSBpO1xuICAgIH1cbiAgICByZXR1cm4gaWR4O1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRTcGVjaWVzUHJlc2VudCgpOiBSZWNvcmQ8TWljcm9iZUtpbmQsIGJvb2xlYW4+IHtcbiAgICBjb25zdCBwcmVzZW50OiBSZWNvcmQ8TWljcm9iZUtpbmQsIGJvb2xlYW4+ID0geyBiaWZpZG86IGZhbHNlLCBsYWN0bzogZmFsc2UsIGFra2VyOiBmYWxzZSB9O1xuICAgIGZvciAoY29uc3QgbSBvZiB0aGlzLm1pY3JvYmVzKSBwcmVzZW50W20ua2luZF0gPSB0cnVlO1xuICAgIHJldHVybiBwcmVzZW50O1xuICB9XG5cbiAgcHJpdmF0ZSBnZXREaXZlcnNpdHlDb3VudCgpOiBudW1iZXIge1xuICAgIGNvbnN0IHNwID0gdGhpcy5nZXRTcGVjaWVzUHJlc2VudCgpO1xuICAgIHJldHVybiAoc3AuYmlmaWRvID8gMSA6IDApICsgKHNwLmxhY3RvID8gMSA6IDApICsgKHNwLmFra2VyID8gMSA6IDApO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRBY3RpdmVBbGVydCgpOiBBbGVydEtpbmQge1xuICAgIGlmICh0aGlzLm11Y3VzU3VyZ2VUaW1lciA+IDApIHJldHVybiAnbXVjdXNfc3VyZ2UnO1xuICAgIGlmICh0aGlzLnN1Z2FyQ3Jhc2hUaW1lciA+IDApIHJldHVybiAnc3VnYXJfY3Jhc2gnO1xuICAgIGlmICh0aGlzLmZpYmVyU3VwcGx5IDwgMTUpIHJldHVybiAnZmFtaW5lJztcbiAgICBpZiAodGhpcy5qdW5rU2hpZnRUaW1lciA+IDApIHJldHVybiAnanVua19zaGlmdCc7XG4gICAgcmV0dXJuICdub25lJztcbiAgfVxuXG4gIHByaXZhdGUgcGVyc2lzdFJlY29yZElmSGlnaGVyKCk6IHZvaWQge1xuICAgIGNvbnN0IHRvdGFsID0gTWF0aC5yb3VuZCh0aGlzLnRvdGFsU2NmYSk7XG4gICAgaWYgKHRoaXMuZGF5ID4gdGhpcy5iZXN0RGF5IHx8IHRvdGFsID4gdGhpcy5iZXN0U2NmYSkge1xuICAgICAgdGhpcy5iZXN0RGF5ID0gTWF0aC5tYXgodGhpcy5iZXN0RGF5LCB0aGlzLmRheSk7XG4gICAgICB0aGlzLmJlc3RTY2ZhID0gTWF0aC5tYXgodGhpcy5iZXN0U2NmYSwgdG90YWwpO1xuICAgICAgdGhpcy5vblJlY29yZFVwZGF0ZWQ/Lih0aGlzLmJlc3REYXksIHRoaXMuYmVzdFNjZmEpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZmluaXNoUnVuKG91dGNvbWU6ICd2aWN0b3J5JyB8ICdnYW1lb3ZlcicsIHJlYXNvbjogc3RyaW5nKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSBvdXRjb21lO1xuICAgIHRoaXMub3V0Y29tZVJlYXNvbiA9IHJlYXNvbjtcbiAgICB0aGlzLnBlcnNpc3RSZWNvcmRJZkhpZ2hlcigpO1xuICAgIGdhbWVCdXMuZW1pdCgnY2xvc2VQYWRNb2RhbCcpO1xuICAgIHNvdW5kLnBsYXlTZngob3V0Y29tZSA9PT0gJ3ZpY3RvcnknID8gJ211Y3VzX3N1cmdlJyA6ICdzdWdhcl9jcmFzaCcsIHsgdm9sdW1lOiAwLjg1IH0pO1xuICAgIHRoaXMuZW1pdEh1ZFNuYXBzaG90KCk7XG4gIH1cblxuICBwdWJsaWMgZ2V0U25hcHNob3QoKTogSHVkU25hcHNob3Qge1xuICAgIGNvbnN0IHNwZWNpZXNQcmVzZW50ID0gdGhpcy5nZXRTcGVjaWVzUHJlc2VudCgpO1xuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgZGF5OiB0aGlzLmRheSxcbiAgICAgIG1heERheXM6IE1BWF9EQVlTLFxuICAgICAgZGF5UHJvZ3Jlc3M6IFBoYXNlci5NYXRoLkNsYW1wKHRoaXMuZGF5RWxhcHNlZCAvIERBWV9EVVJBVElPTl9TRUMsIDAsIDEpLFxuICAgICAgc2NmYTogTWF0aC5mbG9vcih0aGlzLnNjZmEpLFxuICAgICAgdG90YWxTY2ZhOiBNYXRoLmZsb29yKHRoaXMudG90YWxTY2ZhKSxcbiAgICAgIGVuZXJneTogTWF0aC5mbG9vcih0aGlzLmVuZXJneSksXG4gICAgICBtYXhFbmVyZ3k6IHRoaXMubWF4RW5lcmd5LFxuICAgICAgbXVjdXNJbnRlZ3JpdHk6IE1hdGgucm91bmQodGhpcy5nZXRBdmVyYWdlTXVjdXMoKSksXG4gICAgICBmaWJlclN1cHBseTogTWF0aC5yb3VuZCh0aGlzLmZpYmVyU3VwcGx5KSxcbiAgICAgIHN1Z2FyTG9hZDogTWF0aC5yb3VuZCh0aGlzLnN1Z2FyTG9hZCksXG4gICAgICBkaXZlcnNpdHlDb3VudDogdGhpcy5nZXREaXZlcnNpdHlDb3VudCgpLFxuICAgICAgc3BlY2llc1ByZXNlbnQsXG4gICAgICBtaWNyb2JlQ291bnQ6IHRoaXMubWljcm9iZXMubGVuZ3RoLFxuICAgICAgaW1tdW5lQ291bnQ6IHRoaXMuaW1tdW5lQ2VsbHMubGVuZ3RoLFxuICAgICAgcGF0aG9nZW5Db3VudDogdGhpcy5wYXRob2dlbnMubGVuZ3RoLFxuICAgICAgcGF0aG9nZW5zQ2xlYXJlZDogdGhpcy5wYXRob2dlbnNDbGVhcmVkLFxuICAgICAgc2VsZWN0ZWRGaWJlcjogdGhpcy5zZWxlY3RlZEZpYmVyLFxuICAgICAgYWxlcnQ6IHRoaXMuZ2V0QWN0aXZlQWxlcnQoKSxcbiAgICAgIHBhdXNlZDogdGhpcy5wYXVzZWQsXG4gICAgICBzcGVlZE11bHRpcGxpZXI6IHRoaXMuc3BlZWRNdWx0aXBsaWVyLFxuICAgICAgbXV0ZWQ6IHNvdW5kLmlzTXV0ZWQoKSxcbiAgICAgIG91dGNvbWVSZWFzb246IHRoaXMub3V0Y29tZVJlYXNvbixcbiAgICAgIGJlc3REYXk6IHRoaXMuYmVzdERheSxcbiAgICAgIGJlc3RTY2ZhOiB0aGlzLmJlc3RTY2ZhLFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIGVtaXRIdWRTbmFwc2hvdCgpOiB2b2lkIHtcbiAgICBnYW1lQnVzLmVtaXQoJ2h1ZFVwZGF0ZScsIHRoaXMuZ2V0U25hcHNob3QoKSk7XG4gIH1cbn1cbiIsICJpbXBvcnQgdHlwZSB7IEZpYmVyS2luZCwgTWljcm9iZUtpbmQgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IFdPUkxEX1cgPSAxMjgwO1xuZXhwb3J0IGNvbnN0IFdPUkxEX0ggPSA3NjA7XG5leHBvcnQgY29uc3QgTEFHT09OX0NYID0gNjQwO1xuZXhwb3J0IGNvbnN0IExBR09PTl9DWSA9IDM4NTtcbmV4cG9ydCBjb25zdCBUUkVOQ0hfUlggPSA1MTU7XG5leHBvcnQgY29uc3QgVFJFTkNIX1JZID0gMjU4O1xuZXhwb3J0IGNvbnN0IFRSRU5DSF9TRUdNRU5UUyA9IDg7XG5cbmV4cG9ydCBjb25zdCBNQVhfREFZUyA9IDc7XG5leHBvcnQgY29uc3QgREFZX0RVUkFUSU9OX1NFQyA9IDI4O1xuXG5leHBvcnQgY29uc3QgTVVDVVNfU1VSR0VfQ09TVCA9IDMwO1xuZXhwb3J0IGNvbnN0IE1VQ1VTX1NVUkdFX0RVUkFUSU9OID0gNS41O1xuXG5leHBvcnQgY29uc3QgRklCRVJfQ09ORklHOiBSZWNvcmQ8XG4gIEZpYmVyS2luZCxcbiAge1xuICAgIGxhYmVsOiBzdHJpbmc7XG4gICAgY29zdDogbnVtYmVyO1xuICAgIGZyYW1lOiBudW1iZXI7XG4gICAgcHJlZmVycmVkQnk6IE1pY3JvYmVLaW5kO1xuICAgIGZpYmVyVmFsdWU6IG51bWJlcjtcbiAgICBzY2ZhWWllbGQ6IG51bWJlcjtcbiAgICBzdWdhckJ1ZmZlcjogbnVtYmVyO1xuICAgIGNvbG9yOiBudW1iZXI7XG4gIH1cbj4gPSB7XG4gIGdyZWVuczoge1xuICAgIGxhYmVsOiAnTGVhZnkgR3JlZW5zJyxcbiAgICBjb3N0OiAxMixcbiAgICBmcmFtZTogMCxcbiAgICBwcmVmZXJyZWRCeTogJ2JpZmlkbycsXG4gICAgZmliZXJWYWx1ZTogMjAsXG4gICAgc2NmYVlpZWxkOiAxMCxcbiAgICBzdWdhckJ1ZmZlcjogNCxcbiAgICBjb2xvcjogMHg0ZGU0ZDAsXG4gIH0sXG4gIHJvb3RzOiB7XG4gICAgbGFiZWw6ICdSb290IFByZWJpb3RpY3MnLFxuICAgIGNvc3Q6IDE0LFxuICAgIGZyYW1lOiAxLFxuICAgIHByZWZlcnJlZEJ5OiAnbGFjdG8nLFxuICAgIGZpYmVyVmFsdWU6IDIyLFxuICAgIHNjZmFZaWVsZDogMTMsXG4gICAgc3VnYXJCdWZmZXI6IDE0LFxuICAgIGNvbG9yOiAweGZmZDE2NixcbiAgfSxcbiAgYmVycmllczoge1xuICAgIGxhYmVsOiAnQmVycnkgUG9seXBoZW5vbHMnLFxuICAgIGNvc3Q6IDE2LFxuICAgIGZyYW1lOiAyLFxuICAgIHByZWZlcnJlZEJ5OiAnYWtrZXInLFxuICAgIGZpYmVyVmFsdWU6IDE4LFxuICAgIHNjZmFZaWVsZDogMTIsXG4gICAgc3VnYXJCdWZmZXI6IDgsXG4gICAgY29sb3I6IDB4Yzc3ZGZmLFxuICB9LFxufTtcblxuZXhwb3J0IGNvbnN0IEhVQl9DT05GSUc6IFJlY29yZDxcbiAgTWljcm9iZUtpbmQsXG4gIHtcbiAgICBuYW1lOiBzdHJpbmc7XG4gICAgc2hvcnREZXNjOiBzdHJpbmc7XG4gICAgYnVpbGRDb3N0OiBudW1iZXI7XG4gICAgdXBncmFkZUNvc3RzOiBbbnVtYmVyLCBudW1iZXJdO1xuICAgIHNwcml0ZUtleTogc3RyaW5nO1xuICAgIGFjY2VudENvbG9yOiBudW1iZXI7XG4gICAgcHJlZmVycmVkRmliZXI6IEZpYmVyS2luZDtcbiAgICBtdWN1c1BlclNlYzogbnVtYmVyO1xuICAgIHNjZmFQZXJTZWM6IG51bWJlcjtcbiAgICBpbW11bmVCb251czogbnVtYmVyO1xuICB9XG4+ID0ge1xuICBiaWZpZG86IHtcbiAgICBuYW1lOiAnQmlmaWRvIEJsb29tJyxcbiAgICBzaG9ydERlc2M6ICdSZXBhaXJzIG11Y3VzIHRyZW5jaCBmYXN0IFx1MDBCNyBMb3ZlcyBMZWFmeSBHcmVlbnMnLFxuICAgIGJ1aWxkQ29zdDogMzAsXG4gICAgdXBncmFkZUNvc3RzOiBbNDUsIDc1XSxcbiAgICBzcHJpdGVLZXk6ICdtaWNyb2JlX2JpZmlkbycsXG4gICAgYWNjZW50Q29sb3I6IDB4NGRlNGQwLFxuICAgIHByZWZlcnJlZEZpYmVyOiAnZ3JlZW5zJyxcbiAgICBtdWN1c1BlclNlYzogMS41LFxuICAgIHNjZmFQZXJTZWM6IDAuNyxcbiAgICBpbW11bmVCb251czogMCxcbiAgfSxcbiAgbGFjdG86IHtcbiAgICBuYW1lOiAnTGFjdG8gU3BpcmUnLFxuICAgIHNob3J0RGVzYzogJ0hpZ2ggU0NGQSBtb29kICYgY2FsbXMgc3VnYXIgXHUwMEI3IExvdmVzIFJvb3RzJyxcbiAgICBidWlsZENvc3Q6IDM1LFxuICAgIHVwZ3JhZGVDb3N0czogWzUwLCA4MF0sXG4gICAgc3ByaXRlS2V5OiAnbWljcm9iZV9sYWN0bycsXG4gICAgYWNjZW50Q29sb3I6IDB4ZmZkMTY2LFxuICAgIHByZWZlcnJlZEZpYmVyOiAncm9vdHMnLFxuICAgIG11Y3VzUGVyU2VjOiAwLjUsXG4gICAgc2NmYVBlclNlYzogMS41LFxuICAgIGltbXVuZUJvbnVzOiAwLFxuICB9LFxuICBha2tlcjoge1xuICAgIG5hbWU6ICdBa2tlcm1hbnNpYSBSZWVmJyxcbiAgICBzaG9ydERlc2M6ICdUcmFpbnMgSW1tdW5lIFBhdHJvbHMgXHUwMEI3IExvdmVzIEJlcnJ5IFBvbHlwaGVub2xzJyxcbiAgICBidWlsZENvc3Q6IDQwLFxuICAgIHVwZ3JhZGVDb3N0czogWzU1LCA4NV0sXG4gICAgc3ByaXRlS2V5OiAnbWljcm9iZV9ha2tlcicsXG4gICAgYWNjZW50Q29sb3I6IDB4Yzc3ZGZmLFxuICAgIHByZWZlcnJlZEZpYmVyOiAnYmVycmllcycsXG4gICAgbXVjdXNQZXJTZWM6IDAuOSxcbiAgICBzY2ZhUGVyU2VjOiAwLjksXG4gICAgaW1tdW5lQm9udXM6IDIsXG4gIH0sXG59O1xuXG4vLyA2IGhhcm1vbmlvdXMgcmVlZiBwYWRzIGFycmFuZ2VkIGluc2lkZSB0aGUgY2VudHJhbCBsYWdvb25cbmV4cG9ydCBjb25zdCBDT1JBTF9QQURTOiBBcnJheTx7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0+ID0gW1xuICB7IHg6IDQzMCwgeTogMjcwIH0sXG4gIHsgeDogNjQwLCB5OiAyMzAgfSxcbiAgeyB4OiA4NTAsIHk6IDI3MCB9LFxuICB7IHg6IDQzMCwgeTogNTAwIH0sXG4gIHsgeDogNjQwLCB5OiA1NDAgfSxcbiAgeyB4OiA4NTAsIHk6IDUwMCB9LFxuXTtcbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmNvbnN0IFRSQUNLUzogUmVjb3JkPHN0cmluZywgc3RyaW5nPiA9IHtcbiAgYmdtX3JlZWY6ICdhc3NldHMvYXVkaW8vYmdtX3JlZWYubXAzJyxcbiAgZmliZXJfZHJvcDogJ2Fzc2V0cy9hdWRpby9zZnhfZmliZXJfZHJvcC53YXYnLFxuICBtaWNyb2JlX2JvdW5jZTogJ2Fzc2V0cy9hdWRpby9zZnhfbWljcm9iZV9ib3VuY2Uud2F2JyxcbiAgbXVjdXNfc3VyZ2U6ICdhc3NldHMvYXVkaW8vc2Z4X211Y3VzX3N1cmdlLndhdicsXG4gIHBhdGhvZ2VuX2FsZXJ0OiAnYXNzZXRzL2F1ZGlvL3NmeF9wYXRob2dlbl9hbGVydC53YXYnLFxuICBodWJfYnVpbGQ6ICdhc3NldHMvYXVkaW8vc2Z4X2h1Yl9idWlsZC53YXYnLFxuICB6YXBfcG9wOiAnYXNzZXRzL2F1ZGlvL3NmeF96YXBfcG9wLndhdicsXG4gIHVpX2NsaWNrOiAnYXNzZXRzL2F1ZGlvL3NmeF91aV9jbGljay53YXYnLFxuICBzdWdhcl9jcmFzaDogJ2Fzc2V0cy9hdWRpby9zZnhfc3VnYXJfY3Jhc2gud2F2Jyxcbn07XG5cbmNsYXNzIFNvdW5kQ29udHJvbGxlciB7XG4gIHByaXZhdGUgYXVkaW86IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBsb2FkaW5nUHJvbWlzZTogUHJvbWlzZTx2b2lkPiB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmF1ZGlvID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjM0LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjYyLFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdtaWNyb2JlX21ldHJvcG9saXNfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA1NSxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5sb2FkaW5nUHJvbWlzZSkge1xuICAgICAgdGhpcy5sb2FkaW5nUHJvbWlzZSA9IHRoaXMuYXVkaW8ubG9hZChUUkFDS1MpLnRoZW4oKCkgPT4ge1xuICAgICAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXlCZ20oJ2JnbV9yZWVmJywgeyBsb29wOiB0cnVlLCBmYWRlTXM6IDYwMCB9KTtcbiAgICAgICAgfVxuICAgICAgfSkuY2F0Y2goKCkgPT4ge1xuICAgICAgICAvLyBJZ25vcmUgYXVkaW8gbG9hZCBmYWlsdXJlcyBpbiBoZWFkbGVzcy9vZmZsaW5lIGVudmlyb25tZW50c1xuICAgICAgfSk7XG4gICAgfSBlbHNlIGlmICh0aGlzLmxvYWRlZCAmJiAhdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5hdWRpby5wbGF5QmdtKCdiZ21fcmVlZicsIHsgbG9vcDogdHJ1ZSwgZmFkZU1zOiA0MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHBsYXlTZngoXG4gICAga2V5OiAnZmliZXJfZHJvcCcgfCAnbWljcm9iZV9ib3VuY2UnIHwgJ211Y3VzX3N1cmdlJyB8ICdwYXRob2dlbl9hbGVydCcgfCAnaHViX2J1aWxkJyB8ICd6YXBfcG9wJyB8ICd1aV9jbGljaycgfCAnc3VnYXJfY3Jhc2gnLFxuICAgIG9wdHM/OiB7IHZvbHVtZT86IG51bWJlcjsgaml0dGVyPzogbnVtYmVyIH1cbiAgKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeChrZXksIHtcbiAgICAgIHZvbHVtZTogb3B0cz8udm9sdW1lID8/IDAuODUsXG4gICAgICBqaXR0ZXI6IG9wdHM/LmppdHRlciA/PyAwLjA4LFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICByZXR1cm4gbXV0ZWQ7XG4gIH1cblxuICBwdWJsaWMgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gIH1cbn1cblxuZXhwb3J0IGNvbnN0IHNvdW5kID0gbmV3IFNvdW5kQ29udHJvbGxlcigpO1xuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnLi9pbmRleC5qcydcblxuZXhwb3J0IHsgRXZlbnRFbWl0dGVyIH1cbmV4cG9ydCBkZWZhdWx0IEV2ZW50RW1pdHRlclxuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnZXZlbnRlbWl0dGVyMyc7XG5pbXBvcnQgdHlwZSB7IEZpYmVyS2luZCwgSHViU3RhdGUsIEh1ZFNuYXBzaG90LCBNaWNyb2JlS2luZCB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVFdmVudHMge1xuICBodWRVcGRhdGU6IChzbmFwc2hvdDogSHVkU25hcHNob3QpID0+IHZvaWQ7XG4gIHBhZFNlbGVjdGVkOiAocGFkOiBIdWJTdGF0ZSwgc2NmYTogbnVtYmVyKSA9PiB2b2lkO1xuICBjbG9zZVBhZE1vZGFsOiAoKSA9PiB2b2lkO1xuICByZXF1ZXN0U3RhcnQ6ICgpID0+IHZvaWQ7XG4gIHJlcXVlc3RSZXN0YXJ0OiAoKSA9PiB2b2lkO1xuICByZXF1ZXN0U2VsZWN0RmliZXI6IChraW5kOiBGaWJlcktpbmQpID0+IHZvaWQ7XG4gIHJlcXVlc3RRdWlja0Ryb3A6IChraW5kOiBGaWJlcktpbmQpID0+IHZvaWQ7XG4gIHJlcXVlc3RNdWN1c1N1cmdlOiAoKSA9PiB2b2lkO1xuICByZXF1ZXN0QnVpbGRIdWI6IChwYWRJbmRleDogbnVtYmVyLCBraW5kOiBNaWNyb2JlS2luZCkgPT4gdm9pZDtcbiAgcmVxdWVzdFVwZ3JhZGVIdWI6IChwYWRJbmRleDogbnVtYmVyKSA9PiB2b2lkO1xuICByZXF1ZXN0VG9nZ2xlUGF1c2U6ICgpID0+IHZvaWQ7XG4gIHJlcXVlc3RUb2dnbGVTcGVlZDogKCkgPT4gdm9pZDtcbiAgcmVxdWVzdFRvZ2dsZU11dGU6ICgpID0+IHZvaWQ7XG59XG5cbmV4cG9ydCBjb25zdCBnYW1lQnVzID0gbmV3IEV2ZW50RW1pdHRlcjxHYW1lRXZlbnRzPigpO1xuIiwgImltcG9ydCB7IEZJQkVSX0NPTkZJRywgSFVCX0NPTkZJRywgTVVDVVNfU1VSR0VfQ09TVCB9IGZyb20gJy4vY29uZmlnJztcbmltcG9ydCB7IGdhbWVCdXMgfSBmcm9tICcuL2V2ZW50cyc7XG5pbXBvcnQgdHlwZSB7IEZpYmVyS2luZCwgSHViU3RhdGUsIEh1ZFNuYXBzaG90LCBNaWNyb2JlS2luZCB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgZnVuY3Rpb24gaW5pdFVJKCk6IHZvaWQge1xuICBjb25zdCBodWRUb3AgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXRvcCcpITtcbiAgY29uc3QgaHVkQm90dG9tID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1ib3R0b20nKSE7XG4gIGNvbnN0IHRpdGxlT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1vdmVybGF5JykhO1xuICBjb25zdCBzdW1tYXJ5T3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW1tYXJ5LW92ZXJsYXknKSE7XG4gIGNvbnN0IHBhZE1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3BhZC1tb2RhbCcpITtcbiAgY29uc3QgcGFkTW9kYWxUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwYWQtbW9kYWwtdGl0bGUnKSE7XG4gIGNvbnN0IHBhZE9wdGlvbnMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncGFkLW9wdGlvbnMnKSE7XG5cbiAgY29uc3QgZWxEYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWRheScpITtcbiAgY29uc3QgYmFyRGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Jhci1kYXknKSE7XG4gIGNvbnN0IGVsU2NmYSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc2NmYScpITtcbiAgY29uc3QgZWxNdWN1cyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtbXVjdXMnKSE7XG4gIGNvbnN0IGJhck11Y3VzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Jhci1tdWN1cycpITtcbiAgY29uc3QgZWxGaWJlciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtZmliZXInKSE7XG4gIGNvbnN0IGJhckZpYmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Jhci1maWJlcicpITtcbiAgY29uc3QgZWxTdWdhciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc3VnYXInKSE7XG4gIGNvbnN0IGJhclN1Z2FyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Jhci1zdWdhcicpITtcbiAgY29uc3QgZWxQb3AgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXBvcCcpITtcbiAgY29uc3QgZG90QmlmaWRvID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2RvdC1iaWZpZG8nKSE7XG4gIGNvbnN0IGRvdExhY3RvID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2RvdC1sYWN0bycpITtcbiAgY29uc3QgZG90QWtrZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZG90LWFra2VyJykhO1xuICBjb25zdCBlbEVuZXJneSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtZW5lcmd5JykhO1xuICBjb25zdCBiYXJFbmVyZ3kgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZW5lcmd5LWZpbGwnKSE7XG4gIGNvbnN0IGVsQWN0aW9uSGludCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdhY3Rpb24taGludCcpITtcblxuICBjb25zdCBlbEV2ZW50QmFubmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2V2ZW50LWJhbm5lcicpITtcbiAgY29uc3QgZWxFdmVudFRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2V2ZW50LXRpdGxlJykhO1xuICBjb25zdCBlbEV2ZW50U3ViID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2V2ZW50LXN1YicpITtcblxuICBjb25zdCBidG5TdGFydCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQnKSE7XG4gIGNvbnN0IGJ0blJlc3RhcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlc3RhcnQnKSE7XG4gIGNvbnN0IGJ0blBhdXNlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1wYXVzZScpITtcbiAgY29uc3QgYnRuU3BlZWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXNwZWVkJykhO1xuICBjb25zdCBidG5NdXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykhO1xuICBjb25zdCBidG5DbG9zZVBhZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY2xvc2UtcGFkJykhO1xuICBjb25zdCBidG5TdXJnZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3VyZ2UnKSE7XG5cbiAgY29uc3QgZmliZXJCdXR0b25zOiBSZWNvcmQ8RmliZXJLaW5kLCBIVE1MRWxlbWVudD4gPSB7XG4gICAgZ3JlZW5zOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWdyZWVucycpISxcbiAgICByb290czogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yb290cycpISxcbiAgICBiZXJyaWVzOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWJlcnJpZXMnKSEsXG4gIH07XG5cbiAgY29uc3QgZWxUaXRsZUJlc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtYmVzdCcpITtcbiAgY29uc3QgZWxTdW1CYWRnZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW1tYXJ5LWJhZGdlJykhO1xuICBjb25zdCBlbFN1bVRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bW1hcnktdGl0bGUnKSE7XG4gIGNvbnN0IGVsU3VtRGVzYyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW1tYXJ5LWRlc2MnKSE7XG4gIGNvbnN0IGVsU3VtRGF5cyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW0tZGF5cycpITtcbiAgY29uc3QgZWxTdW1TY2ZhID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bS1zY2ZhJykhO1xuICBjb25zdCBlbFN1bURpdiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW0tZGl2JykhO1xuICBjb25zdCBlbFN1bUNsZWFyZWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtLWNsZWFyZWQnKSE7XG5cbiAgLy8gRGV2aWNlLWF3YXJlIGNvbnRyb2wgaGludFxuICBjb25zdCBpc1RvdWNoID0gd2luZG93Lm1hdGNoTWVkaWE/LignKHBvaW50ZXI6IGNvYXJzZSknKS5tYXRjaGVzO1xuICBlbEFjdGlvbkhpbnQudGV4dENvbnRlbnQgPSBpc1RvdWNoXG4gICAgPyAnVGFwIGxhZ29vbiB0byBkcm9wIGZpYmVyIFx1MDBCNyBUYXAgcGFkcyB0byBidWlsZCBcdTAwQjcgVGFwIHN1Z2FyIHRvIGNsZWFyJ1xuICAgIDogJ0NsaWNrIGxhZ29vbiB0byBkcm9wIGZpYmVyIFx1MDBCNyBDbGljayBwYWRzIHRvIGJ1aWxkIFx1MDBCNyBDbGljayBzdWdhciB0byBjbGVhcic7XG5cbiAgbGV0IGxhc3RTZWxlY3RlZEZpYmVyOiBGaWJlcktpbmQgPSAnZ3JlZW5zJztcblxuICAvLyBXaXJlIGJ1dHRvbnNcbiAgYnRuU3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiBnYW1lQnVzLmVtaXQoJ3JlcXVlc3RTdGFydCcpKTtcbiAgYnRuUmVzdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IGdhbWVCdXMuZW1pdCgncmVxdWVzdFJlc3RhcnQnKSk7XG4gIGJ0blBhdXNlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gZ2FtZUJ1cy5lbWl0KCdyZXF1ZXN0VG9nZ2xlUGF1c2UnKSk7XG4gIGJ0blNwZWVkLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gZ2FtZUJ1cy5lbWl0KCdyZXF1ZXN0VG9nZ2xlU3BlZWQnKSk7XG4gIGJ0bk11dGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiBnYW1lQnVzLmVtaXQoJ3JlcXVlc3RUb2dnbGVNdXRlJykpO1xuICBidG5TdXJnZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IGdhbWVCdXMuZW1pdCgncmVxdWVzdE11Y3VzU3VyZ2UnKSk7XG4gIGJ0bkNsb3NlUGFkLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gcGFkTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJykpO1xuXG4gIHBhZE1vZGFsLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGUpID0+IHtcbiAgICBpZiAoZS50YXJnZXQgPT09IHBhZE1vZGFsKSBwYWRNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgfSk7XG5cbiAgKFsnZ3JlZW5zJywgJ3Jvb3RzJywgJ2JlcnJpZXMnXSBhcyBGaWJlcktpbmRbXSkuZm9yRWFjaCgoa2luZCkgPT4ge1xuICAgIGZpYmVyQnV0dG9uc1traW5kXS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGlmIChsYXN0U2VsZWN0ZWRGaWJlciA9PT0ga2luZCkge1xuICAgICAgICAvLyBTZWNvbmQgdGFwL2NsaWNrIG9uIGFscmVhZHktc2VsZWN0ZWQgZmliZXIgaW1tZWRpYXRlbHkgZHJvcHMgYSBjbHVzdGVyIVxuICAgICAgICBnYW1lQnVzLmVtaXQoJ3JlcXVlc3RRdWlja0Ryb3AnLCBraW5kKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhbWVCdXMuZW1pdCgncmVxdWVzdFNlbGVjdEZpYmVyJywga2luZCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH0pO1xuXG4gIC8vIEtleWJvYXJkIHNob3J0Y3V0c1xuICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgaWYgKGUua2V5ID09PSAnMScpIGdhbWVCdXMuZW1pdCgncmVxdWVzdFNlbGVjdEZpYmVyJywgJ2dyZWVucycpO1xuICAgIGVsc2UgaWYgKGUua2V5ID09PSAnMicpIGdhbWVCdXMuZW1pdCgncmVxdWVzdFNlbGVjdEZpYmVyJywgJ3Jvb3RzJyk7XG4gICAgZWxzZSBpZiAoZS5rZXkgPT09ICczJykgZ2FtZUJ1cy5lbWl0KCdyZXF1ZXN0U2VsZWN0RmliZXInLCAnYmVycmllcycpO1xuICAgIGVsc2UgaWYgKGUua2V5ID09PSAnNCcpIGdhbWVCdXMuZW1pdCgncmVxdWVzdE11Y3VzU3VyZ2UnKTtcbiAgICBlbHNlIGlmIChlLmtleSA9PT0gJyAnKSB7XG4gICAgICBpZiAoIXRpdGxlT3ZlcmxheS5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgZ2FtZUJ1cy5lbWl0KCdyZXF1ZXN0U3RhcnQnKTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAncCcgfHwgZS5rZXkgPT09ICdQJykge1xuICAgICAgaWYgKHRpdGxlT3ZlcmxheS5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpICYmIHN1bW1hcnlPdmVybGF5LmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICBnYW1lQnVzLmVtaXQoJ3JlcXVlc3RUb2dnbGVQYXVzZScpO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdtJyB8fCBlLmtleSA9PT0gJ00nKSB7XG4gICAgICBnYW1lQnVzLmVtaXQoJ3JlcXVlc3RUb2dnbGVNdXRlJyk7XG4gICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ0VzY2FwZScpIHtcbiAgICAgIHBhZE1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH1cbiAgfSk7XG5cbiAgLy8gQnVpbGQgLyBVcGdyYWRlIG1vZGFsIHJlbmRlcmVyXG4gIGdhbWVCdXMub24oJ3BhZFNlbGVjdGVkJywgKHBhZDogSHViU3RhdGUsIHNjZmE6IG51bWJlcikgPT4ge1xuICAgIHBhZE9wdGlvbnMuaW5uZXJIVE1MID0gJyc7XG4gICAgaWYgKCFwYWQua2luZCkge1xuICAgICAgcGFkTW9kYWxUaXRsZS50ZXh0Q29udGVudCA9IGBCdWlsZCBDb2xvbnkgSHViIChTQ0ZBOiAke3NjZmF9KWA7XG4gICAgICAoWydiaWZpZG8nLCAnbGFjdG8nLCAnYWtrZXInXSBhcyBNaWNyb2JlS2luZFtdKS5mb3JFYWNoKChraW5kKSA9PiB7XG4gICAgICAgIGNvbnN0IGNmZyA9IEhVQl9DT05GSUdba2luZF07XG4gICAgICAgIGNvbnN0IGNhbkFmZm9yZCA9IHNjZmEgPj0gY2ZnLmJ1aWxkQ29zdDtcbiAgICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICAgIGJ0bi5jbGFzc05hbWUgPSBgaHViLWNob2ljZSR7Y2FuQWZmb3JkID8gJycgOiAnIGRpc2FibGVkJ31gO1xuICAgICAgICBidG4uaW5uZXJIVE1MID0gYFxuICAgICAgICAgIDxpbWcgc3JjPVwiYXNzZXRzL3Nwcml0ZXMvJHtjZmcuc3ByaXRlS2V5fS5wbmdcIiBhbHQ9XCIke2NmZy5uYW1lfVwiIC8+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJodWItY2hvaWNlLW5hbWVcIj4ke2NmZy5uYW1lfTwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImh1Yi1jaG9pY2UtZGVzY1wiPiR7Y2ZnLnNob3J0RGVzY308L3NwYW4+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJodWItY2hvaWNlLWNvc3RcIj4ke2NmZy5idWlsZENvc3R9IFNDRkE8L3NwYW4+XG4gICAgICAgIGA7XG4gICAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgICBpZiAoY2FuQWZmb3JkKSBnYW1lQnVzLmVtaXQoJ3JlcXVlc3RCdWlsZEh1YicsIHBhZC5wYWRJbmRleCwga2luZCk7XG4gICAgICAgIH0pO1xuICAgICAgICBwYWRPcHRpb25zLmFwcGVuZENoaWxkKGJ0bik7XG4gICAgICB9KTtcbiAgICB9IGVsc2Uge1xuICAgICAgY29uc3QgY2ZnID0gSFVCX0NPTkZJR1twYWQua2luZF07XG4gICAgICBwYWRNb2RhbFRpdGxlLnRleHRDb250ZW50ID0gYCR7Y2ZnLm5hbWV9IFx1MDBCNyBMdi4ke3BhZC5sZXZlbH1gO1xuICAgICAgY29uc3QgaXNNYXggPSBwYWQubGV2ZWwgPj0gMztcbiAgICAgIGNvbnN0IHVwQ29zdCA9IGlzTWF4ID8gMCA6IGNmZy51cGdyYWRlQ29zdHNbcGFkLmxldmVsIC0gMV07XG4gICAgICBjb25zdCBjYW5BZmZvcmQgPSAhaXNNYXggJiYgc2NmYSA+PSB1cENvc3Q7XG4gICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGJ0bi5jbGFzc05hbWUgPSBgaHViLWNob2ljZSR7Y2FuQWZmb3JkID8gJycgOiAnIGRpc2FibGVkJ31gO1xuICAgICAgYnRuLnN0eWxlLmdyaWRDb2x1bW4gPSAnMSAvIC0xJztcbiAgICAgIGJ0bi5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxpbWcgc3JjPVwiYXNzZXRzL3Nwcml0ZXMvJHtjZmcuc3ByaXRlS2V5fS5wbmdcIiBhbHQ9XCIke2NmZy5uYW1lfVwiIC8+XG4gICAgICAgIDxzcGFuIGNsYXNzPVwiaHViLWNob2ljZS1uYW1lXCI+JHtpc01heCA/ICdNYXggTGV2ZWwgUmVhY2hlZCEnIDogYFVwZ3JhZGUgdG8gTGV2ZWwgJHtwYWQubGV2ZWwgKyAxfWB9PC9zcGFuPlxuICAgICAgICA8c3BhbiBjbGFzcz1cImh1Yi1jaG9pY2UtZGVzY1wiPiR7aXNNYXggPyAnVGhpcyBjb3JhbCBjb2xvbnkgaXMgYXQgcGVhayBtaWNyb2Jpb21lIGhhcm1vbnkuJyA6ICdBZGRzICsyIGZyaWVuZGx5IG1pY3JvYmVzIGFuZCBib29zdHMgU0NGQSAmIGJhcnJpZXIgb3V0cHV0IGJ5IDU1JS4nfTwvc3Bhbj5cbiAgICAgICAgPHNwYW4gY2xhc3M9XCJodWItY2hvaWNlLWNvc3RcIj4ke2lzTWF4ID8gJ01BWCcgOiBgJHt1cENvc3R9IFNDRkFgfTwvc3Bhbj5cbiAgICAgIGA7XG4gICAgICBpZiAoY2FuQWZmb3JkKSB7XG4gICAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IGdhbWVCdXMuZW1pdCgncmVxdWVzdFVwZ3JhZGVIdWInLCBwYWQucGFkSW5kZXgpKTtcbiAgICAgIH1cbiAgICAgIHBhZE9wdGlvbnMuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICB9XG4gICAgcGFkTW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH0pO1xuXG4gIGdhbWVCdXMub24oJ2Nsb3NlUGFkTW9kYWwnLCAoKSA9PiB7XG4gICAgcGFkTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gIH0pO1xuXG4gIC8vIE1haW4gSFVEIHVwZGF0ZSBsaXN0ZW5lclxuICBnYW1lQnVzLm9uKCdodWRVcGRhdGUnLCAoczogSHVkU25hcHNob3QpID0+IHtcbiAgICBsYXN0U2VsZWN0ZWRGaWJlciA9IHMuc2VsZWN0ZWRGaWJlcjtcblxuICAgIC8vIFNjcmVlbiB2aXNpYmlsaXR5XG4gICAgY29uc3QgaXNUaXRsZSA9IHMuc2NyZWVuID09PSAndGl0bGUnO1xuICAgIGNvbnN0IGlzUGxheWluZyA9IHMuc2NyZWVuID09PSAncGxheWluZyc7XG4gICAgY29uc3QgaXNFbmQgPSBzLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJyB8fCBzLnNjcmVlbiA9PT0gJ3ZpY3RvcnknO1xuXG4gICAgdGl0bGVPdmVybGF5LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFpc1RpdGxlKTtcbiAgICBodWRUb3AuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIWlzUGxheWluZyk7XG4gICAgaHVkQm90dG9tLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFpc1BsYXlpbmcpO1xuICAgIHN1bW1hcnlPdmVybGF5LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFpc0VuZCk7XG5cbiAgICBlbFRpdGxlQmVzdC50ZXh0Q29udGVudCA9IGBCZXN0IFJlY29yZDogRGF5ICR7cy5iZXN0RGF5fSBcdTAwQjcgJHtzLmJlc3RTY2ZhfSBTQ0ZBYDtcblxuICAgIGlmIChpc0VuZCkge1xuICAgICAgY29uc3Qgd29uID0gcy5zY3JlZW4gPT09ICd2aWN0b3J5JztcbiAgICAgIGVsU3VtQmFkZ2UudGV4dENvbnRlbnQgPSB3b24gPyAnNy1EYXkgSGFybW9ueSBBY2hpZXZlZCcgOiAnQ29sb255IERpc3J1cHRlZCc7XG4gICAgICBlbFN1bVRpdGxlLnRleHRDb250ZW50ID0gd29uID8gJ01FVFJPUE9MSVMgSEFSTU9OWSEnIDogJ01JQ1JPQklPTUUgQ09MTEFQU0UnO1xuICAgICAgZWxTdW1EZXNjLnRleHRDb250ZW50ID0gcy5vdXRjb21lUmVhc29uO1xuICAgICAgZWxTdW1EYXlzLnRleHRDb250ZW50ID0gYCR7cy5kYXl9IC8gJHtzLm1heERheXN9YDtcbiAgICAgIGVsU3VtU2NmYS50ZXh0Q29udGVudCA9IGAke3MudG90YWxTY2ZhfWA7XG4gICAgICBlbFN1bURpdi50ZXh0Q29udGVudCA9IGAke3MuZGl2ZXJzaXR5Q291bnR9IC8gM2A7XG4gICAgICBlbFN1bUNsZWFyZWQudGV4dENvbnRlbnQgPSBgJHtzLnBhdGhvZ2Vuc0NsZWFyZWR9YDtcbiAgICAgIGVsRXZlbnRCYW5uZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKCFpc1BsYXlpbmcpIHJldHVybjtcblxuICAgIC8vIFRvcCBzdGF0c1xuICAgIGVsRGF5LnRleHRDb250ZW50ID0gYERheSAke3MuZGF5fSAvICR7cy5tYXhEYXlzfWA7XG4gICAgYmFyRGF5LnN0eWxlLndpZHRoID0gYCR7TWF0aC5yb3VuZChzLmRheVByb2dyZXNzICogMTAwKX0lYDtcbiAgICBlbFNjZmEudGV4dENvbnRlbnQgPSBgJHtzLnNjZmF9YDtcbiAgICBlbE11Y3VzLnRleHRDb250ZW50ID0gYCR7cy5tdWN1c0ludGVncml0eX0lYDtcbiAgICBiYXJNdWN1cy5zdHlsZS53aWR0aCA9IGAke3MubXVjdXNJbnRlZ3JpdHl9JWA7XG4gICAgYmFyTXVjdXMuY2xhc3NOYW1lID0gYG1pbmktYmFyLWZpbGwgJHtzLm11Y3VzSW50ZWdyaXR5ID4gNjAgPyAnZmlsbC1hcXVhJyA6IHMubXVjdXNJbnRlZ3JpdHkgPiAzMCA/ICdmaWxsLWdvbGQnIDogJ2ZpbGwtcm9zZSd9YDtcblxuICAgIGVsRmliZXIudGV4dENvbnRlbnQgPSBgJHtzLmZpYmVyU3VwcGx5fSVgO1xuICAgIGJhckZpYmVyLnN0eWxlLndpZHRoID0gYCR7cy5maWJlclN1cHBseX0lYDtcbiAgICBiYXJGaWJlci5jbGFzc05hbWUgPSBgbWluaS1iYXItZmlsbCAke3MuZmliZXJTdXBwbHkgPj0gMjUgPyAnZmlsbC1ncmVlbicgOiAnZmlsbC1yb3NlJ31gO1xuXG4gICAgZWxTdWdhci50ZXh0Q29udGVudCA9IGAke3Muc3VnYXJMb2FkfSVgO1xuICAgIGJhclN1Z2FyLnN0eWxlLndpZHRoID0gYCR7cy5zdWdhckxvYWR9JWA7XG5cbiAgICBkb3RCaWZpZG8uY2xhc3NOYW1lID0gYGRpdi1kb3Qke3Muc3BlY2llc1ByZXNlbnQuYmlmaWRvID8gJyBhY3RpdmUtYmlmaWRvJyA6ICcnfWA7XG4gICAgZG90TGFjdG8uY2xhc3NOYW1lID0gYGRpdi1kb3Qke3Muc3BlY2llc1ByZXNlbnQubGFjdG8gPyAnIGFjdGl2ZS1sYWN0bycgOiAnJ31gO1xuICAgIGRvdEFra2VyLmNsYXNzTmFtZSA9IGBkaXYtZG90JHtzLnNwZWNpZXNQcmVzZW50LmFra2VyID8gJyBhY3RpdmUtYWtrZXInIDogJyd9YDtcbiAgICBlbFBvcC50ZXh0Q29udGVudCA9IGAke3MubWljcm9iZUNvdW50fWA7XG5cbiAgICAvLyBDb250cm9sc1xuICAgIGJ0blBhdXNlLnRleHRDb250ZW50ID0gcy5wYXVzZWQgPyAnUExBWScgOiAnSUknO1xuICAgIGJ0blBhdXNlLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIHMucGF1c2VkKTtcbiAgICBidG5TcGVlZC50ZXh0Q29udGVudCA9IGAke3Muc3BlZWRNdWx0aXBsaWVyfXhgO1xuICAgIGJ0blNwZWVkLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIHMuc3BlZWRNdWx0aXBsaWVyID4gMSk7XG4gICAgYnRuTXV0ZS50ZXh0Q29udGVudCA9IHMubXV0ZWQgPyAnTVVURScgOiAnU0ZYJztcbiAgICBidG5NdXRlLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIHMubXV0ZWQpO1xuXG4gICAgLy8gRW5lcmd5ICYgZG9jayBidXR0b25zXG4gICAgZWxFbmVyZ3kudGV4dENvbnRlbnQgPSBgJHtzLmVuZXJneX1gO1xuICAgIGJhckVuZXJneS5zdHlsZS53aWR0aCA9IGAke01hdGgucm91bmQoKHMuZW5lcmd5IC8gcy5tYXhFbmVyZ3kpICogMTAwKX0lYDtcblxuICAgIChbJ2dyZWVucycsICdyb290cycsICdiZXJyaWVzJ10gYXMgRmliZXJLaW5kW10pLmZvckVhY2goKGtpbmQpID0+IHtcbiAgICAgIGNvbnN0IGJ0biA9IGZpYmVyQnV0dG9uc1traW5kXTtcbiAgICAgIGJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdzZWxlY3RlZCcsIHMuc2VsZWN0ZWRGaWJlciA9PT0ga2luZCk7XG4gICAgICBidG4uY2xhc3NMaXN0LnRvZ2dsZSgnZGlzYWJsZWQnLCBzLmVuZXJneSA8IEZJQkVSX0NPTkZJR1traW5kXS5jb3N0KTtcbiAgICB9KTtcblxuICAgIGNvbnN0IGNhblN1cmdlID0gcy5zY2ZhID49IE1VQ1VTX1NVUkdFX0NPU1Q7XG4gICAgYnRuU3VyZ2UuY2xhc3NMaXN0LnRvZ2dsZSgnc3VyZ2UtcmVhZHknLCBjYW5TdXJnZSk7XG4gICAgYnRuU3VyZ2UuY2xhc3NMaXN0LnRvZ2dsZSgnZGlzYWJsZWQnLCAhY2FuU3VyZ2UpO1xuXG4gICAgLy8gRXZlbnQgYmFubmVyXG4gICAgaWYgKHMuYWxlcnQgPT09ICdub25lJykge1xuICAgICAgZWxFdmVudEJhbm5lci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9IGVsc2Uge1xuICAgICAgZWxFdmVudEJhbm5lci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIGlmIChzLmFsZXJ0ID09PSAnbXVjdXNfc3VyZ2UnKSB7XG4gICAgICAgIGVsRXZlbnRCYW5uZXIuY2xhc3NOYW1lID0gJ2Jhbm5lci1zdXJnZSc7XG4gICAgICAgIGVsRXZlbnRUaXRsZS50ZXh0Q29udGVudCA9ICdNVUNVUyBTVVJHRSBBQ1RJVkUhJztcbiAgICAgICAgZWxFdmVudFN1Yi50ZXh0Q29udGVudCA9ICdQcm90ZWN0aXZlIGNvYXRpbmcgYWdlbnRzIGFyZSBmb3J0aWZ5aW5nIHRoZSBvdXRlciB0cmVuY2ghJztcbiAgICAgIH0gZWxzZSBpZiAocy5hbGVydCA9PT0gJ3N1Z2FyX2NyYXNoJykge1xuICAgICAgICBlbEV2ZW50QmFubmVyLmNsYXNzTmFtZSA9ICdiYW5uZXItc3VnYXInO1xuICAgICAgICBlbEV2ZW50VGl0bGUudGV4dENvbnRlbnQgPSAnU1VHQVIgQ1JBU0ghJztcbiAgICAgICAgZWxFdmVudFN1Yi50ZXh0Q29udGVudCA9ICdDb2xvbnkgZ3Jvd3RoIHN0YWxsZWQgJiBwYXRob2dlbnMgbXVsdGlwbHlpbmcgXHUyMDE0IGRyb3AgUm9vdCBQcmViaW90aWNzISc7XG4gICAgICB9IGVsc2UgaWYgKHMuYWxlcnQgPT09ICdmYW1pbmUnKSB7XG4gICAgICAgIGVsRXZlbnRCYW5uZXIuY2xhc3NOYW1lID0gJ2Jhbm5lci1mYW1pbmUnO1xuICAgICAgICBlbEV2ZW50VGl0bGUudGV4dENvbnRlbnQgPSAnRkFNSU5FIEFMRVJUISc7XG4gICAgICAgIGVsRXZlbnRTdWIudGV4dENvbnRlbnQgPSAnUGxhbnQgZmliZXJzIHJ1bm5pbmcgZHJ5IFx1MjAxNCBmZWVkIGNvbG9uaWVzIGJlZm9yZSBwb3B1bGF0aW9ucyBwbHVtbWV0ISc7XG4gICAgICB9IGVsc2UgaWYgKHMuYWxlcnQgPT09ICdqdW5rX3NoaWZ0Jykge1xuICAgICAgICBlbEV2ZW50QmFubmVyLmNsYXNzTmFtZSA9ICdiYW5uZXItanVuayc7XG4gICAgICAgIGVsRXZlbnRUaXRsZS50ZXh0Q29udGVudCA9ICdKVU5LIEZPT0QgU0hJRlQhJztcbiAgICAgICAgZWxFdmVudFN1Yi50ZXh0Q29udGVudCA9ICdUYXAgc3VnYXIgY3ViZXMgdG8gY2xlYXIgJiBmb3J0aWZ5IHRoZSBtdWN1cyB0cmVuY2ghJztcbiAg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
