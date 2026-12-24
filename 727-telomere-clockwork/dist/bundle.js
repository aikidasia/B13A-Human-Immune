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

  // ../tmp/pf-build-phaser-shim-slRfpT/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-slRfpT/phaser-global-shim.cjs"(exports, module) {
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
  var AudioSystem = class {
    manager;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "telomere_clockwork_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      try {
        await this.manager.load({
          bgm: "assets/audio/bgm_clockwork.mp3",
          repair: "assets/audio/sfx_repair.wav",
          autophagy: "assets/audio/sfx_autophagy.wav",
          senolytic: "assets/audio/sfx_senolytic.wav",
          burst: "assets/audio/sfx_burst.wav",
          rogueAlert: "assets/audio/sfx_rogue_alert.wav",
          probeZap: "assets/audio/sfx_probe_zap.wav",
          decade: "assets/audio/sfx_decade.wav",
          click: "assets/audio/sfx_click.wav"
        });
      } catch {
      }
    }
    unlockAndStartBgm() {
      this.manager.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    }
    play(name, opts) {
      this.manager.playSfx(name, {
        volume: opts?.volume ?? 0.85,
        jitter: opts?.jitter ?? 0.06
      });
    }
    toggleMute() {
      return this.manager.toggleMute();
    }
    isMuted() {
      return this.manager.isMuted();
    }
    dispose() {
      this.manager.dispose();
    }
  };

  // src/scenes/LabScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/config.ts
  var CONFIG = {
    /** Hex grid radius 3 -> 37 cells (1 + 6 + 12 + 18) */
    HEX_RADIUS: 3,
    /** Simulation pacing */
    DECADE_DURATION_SEC: 22,
    START_AGE: 20,
    YEARS_PER_DECADE: 10,
    /** Division clockwork cadence */
    BASE_DIVISION_INTERVAL: 5.5,
    MIN_DIVISION_INTERVAL: 3.1,
    BASE_TELOMERE_LOSS_PER_DIVISION: 14,
    /** Resources */
    START_ENERGY: 65,
    BASE_MAX_ENERGY: 100,
    BASE_ENERGY_REGEN_PER_HEALTHY: 0.16,
    PASSIVE_ENERGY_REGEN: 1.8,
    START_STABILITY: 100,
    STABILITY_RECOVERY_MAX: 1.1,
    STABILITY_DRAIN_PER_SENESCENT: 0.55,
    STABILITY_DRAIN_PER_ROGUE: 1.85,
    /** Tool costs & effects */
    REPAIR_COST: 10,
    REPAIR_TELOMERE_AMOUNT: 46,
    REPAIR_INFLAMMATION_REDUCE: 30,
    AUTOPHAGY_GAIN: 18,
    AUTOPHAGY_TELOMERE_THRESHOLD: 72,
    AUTOPHAGY_COOLDOWN: 4.5,
    SENOLYTIC_COST: 22,
    SENOLYTIC_HEALTHY_STABILITY_PENALTY: 2.5,
    BURST_COOLDOWN: 15,
    BURST_STASIS_DURATION: 6.5,
    BURST_BONUS_ENERGY: 15,
    /** Senescence & Rogue escalation */
    INFLAMMATION_LEAK_RATE: 7.5,
    INFLAMMATION_DECAY_RATE: 3.2,
    ROGUE_SPREAD_BASE_INTERVAL: 4.8,
    ROGUE_MIN_SPREAD_INTERVAL: 2.3,
    /** Micro-Probes */
    MAX_PROBES: 5,
    PROBE_BASE_FIRE_INTERVAL: 2.8,
    /** Palette */
    COLORS: {
      teal: 3074261,
      tealDim: 1202787,
      amber: 16758832,
      amberDim: 12876332,
      crimson: 16726891,
      stasis: 6484735,
      bgDark: 397847
    }
  };

  // src/scenes/LabScene.ts
  var LabScene = class extends import_phaser.default.Scene {
    sim;
    onReadyCallback;
    backdrop;
    conduitGfx;
    auraGfx;
    telomereGfx;
    vfxGfx;
    cellSprites = [];
    probeSprites = /* @__PURE__ */ new Map();
    cellPositions = [];
    centerX = 640;
    centerY = 360;
    hexSize = 36;
    latticeRadiusPx = 220;
    hoveredCellId = null;
    isPointerDown = false;
    lastDraggedCellId = null;
    shockwaves = [];
    lasers = [];
    divisionPulseAge = -1;
    elapsedVisual = 0;
    boundOnVfx;
    boundOnResize;
    constructor() {
      super({ key: "LabScene" });
    }
    init(data) {
      this.sim = data.sim;
      this.onReadyCallback = data.onReady;
      this.cellSprites = [];
      this.probeSprites = /* @__PURE__ */ new Map();
      this.shockwaves = [];
      this.lasers = [];
      this.hoveredCellId = null;
      this.isPointerDown = false;
      this.lastDraggedCellId = null;
    }
    preload() {
      this.load.image("lab_backdrop", "assets/backgrounds/lab_backdrop.png");
      this.load.spritesheet("cell_states", "assets/sprites/cell_states_4x1.png", {
        frameWidth: 512,
        frameHeight: 512
      });
      this.load.image("micro_probe", "assets/sprites/micro_probe.png");
    }
    create() {
      this.backdrop = this.add.image(0, 0, "lab_backdrop").setOrigin(0.5).setDepth(0);
      this.conduitGfx = this.add.graphics().setDepth(1);
      this.auraGfx = this.add.graphics().setDepth(2);
      this.cellSprites = this.sim.cells.map((cell) => {
        const sp = this.add.sprite(0, 0, "cell_states", 0);
        sp.setOrigin(0.5);
        sp.setDepth(3);
        sp.setData("cellId", cell.id);
        return sp;
      });
      this.telomereGfx = this.add.graphics().setDepth(4);
      this.vfxGfx = this.add.graphics().setDepth(6);
      this.input.on("pointermove", (pointer) => {
        const hitId = this.findNearestCell(pointer.x, pointer.y);
        this.hoveredCellId = hitId;
        if (this.isPointerDown && hitId !== null && hitId !== this.lastDraggedCellId) {
          if (this.sim.selectedTool === "repair" || this.sim.selectedTool === "autophagy") {
            this.lastDraggedCellId = hitId;
            this.sim.useToolAtCell(hitId);
          }
        }
      });
      this.input.on("pointerdown", (pointer) => {
        this.isPointerDown = true;
        const hitId = this.findNearestCell(pointer.x, pointer.y);
        this.hoveredCellId = hitId;
        this.lastDraggedCellId = hitId;
        if (hitId !== null) {
          this.sim.useToolAtCell(hitId);
        }
      });
      this.input.on("pointerup", () => {
        this.isPointerDown = false;
        this.lastDraggedCellId = null;
      });
      this.boundOnVfx = (ev) => this.handleVfx(ev);
      this.sim.on("vfx", this.boundOnVfx);
      this.boundOnResize = (gameSize) => {
        this.layout(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.boundOnResize);
      this.events.once(import_phaser.default.Scenes.Events.SHUTDOWN, () => {
        this.sim.off("vfx", this.boundOnVfx);
        this.scale.off("resize", this.boundOnResize);
      });
      this.layout(this.scale.width, this.scale.height);
      if (this.onReadyCallback) {
        this.onReadyCallback();
      }
    }
    layout(width, height) {
      const w = Math.max(320, width);
      const h = Math.max(240, height);
      this.backdrop.setPosition(w * 0.5, h * 0.5);
      const bgScale = Math.max(w / this.backdrop.width, h / this.backdrop.height);
      this.backdrop.setScale(bgScale);
      const topReserve = h < 460 ? 58 : 78;
      const bottomReserve = h < 460 ? 66 : 104;
      const availH = Math.max(180, h - topReserve - bottomReserve);
      const availW = Math.max(240, w - 40);
      this.centerX = w * 0.5;
      this.centerY = topReserve + availH * 0.5;
      const maxHexByH = availH / 12.2;
      const maxHexByW = availW / 13.4;
      this.hexSize = import_phaser.default.Math.Clamp(Math.min(maxHexByH, maxHexByW), 18, 46);
      this.latticeRadiusPx = this.hexSize * (CONFIG.HEX_RADIUS * 1.85 + 0.8);
      const spacing = this.hexSize * 1.06;
      this.cellPositions = this.sim.cells.map((c) => {
        const x = this.centerX + spacing * Math.sqrt(3) * (c.q + c.r / 2);
        const y = this.centerY + spacing * 1.5 * c.r;
        return { x, y };
      });
      const targetBodyDiameter = this.hexSize * 1.46;
      const baseCellScale = targetBodyDiameter / 236;
      for (let i = 0; i < this.cellSprites.length; i++) {
        const pos = this.cellPositions[i];
        this.cellSprites[i].setPosition(pos.x, pos.y);
        this.cellSprites[i].setData("baseScale", baseCellScale);
      }
    }
    findNearestCell(px, py) {
      const maxDistSq = (this.hexSize * 0.92) ** 2;
      let bestId = null;
      let bestDistSq = maxDistSq;
      for (let i = 0; i < this.cellPositions.length; i++) {
        const pos = this.cellPositions[i];
        const dx = px - pos.x;
        const dy = py - pos.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < bestDistSq) {
          bestDistSq = d2;
          bestId = i;
        }
      }
      return bestId;
    }
    handleVfx(ev) {
      const pos = ev.cellId !== void 0 ? this.cellPositions[ev.cellId] : void 0;
      if (ev.type === "repair" && pos) {
        this.shockwaves.push({
          x: pos.x,
          y: pos.y,
          maxRadius: this.hexSize * 1.2,
          age: 0,
          duration: 0.36,
          color: CONFIG.COLORS.teal,
          lineWidth: 3
        });
      } else if (ev.type === "autophagy" && pos) {
        this.shockwaves.push({
          x: pos.x,
          y: pos.y,
          maxRadius: this.hexSize * 1.25,
          age: 0,
          duration: 0.38,
          color: 7139496,
          lineWidth: 3
        });
      } else if (ev.type === "senolytic" && pos) {
        this.shockwaves.push({
          x: pos.x,
          y: pos.y,
          maxRadius: this.hexSize * 2.9,
          age: 0,
          duration: 0.48,
          color: CONFIG.COLORS.amber,
          lineWidth: 4.5
        });
      } else if (ev.type === "burst" && pos) {
        this.shockwaves.push({
          x: pos.x,
          y: pos.y,
          maxRadius: this.hexSize * 4.7,
          age: 0,
          duration: 0.65,
          color: CONFIG.COLORS.stasis,
          lineWidth: 5
        });
      } else if (ev.type === "rogueSpawn" && pos) {
        this.shockwaves.push({
          x: pos.x,
          y: pos.y,
          maxRadius: this.hexSize * 2.1,
          age: 0,
          duration: 0.45,
          color: CONFIG.COLORS.crimson,
          lineWidth: 4
        });
      } else if (ev.type === "probeZap" && pos) {
        this.lasers.push({
          fromX: ev.fromX ?? this.centerX,
          fromY: ev.fromY ?? this.centerY,
          toX: pos.x,
          toY: pos.y,
          age: 0,
          duration: 0.26
        });
        this.shockwaves.push({
          x: pos.x,
          y: pos.y,
          maxRadius: this.hexSize * 1.15,
          age: 0,
          duration: 0.3,
          color: CONFIG.COLORS.amber,
          lineWidth: 2.5
        });
      } else if (ev.type === "divisionWave") {
        this.divisionPulseAge = 0;
      } else if (ev.type === "floatingText" && pos && ev.text) {
        const txt = this.add.text(pos.x, pos.y - this.hexSize * 0.45, ev.text, {
          fontFamily: '"Chakra Petch", sans-serif',
          fontSize: `${Math.max(12, Math.round(this.hexSize * 0.38))}px`,
          fontStyle: "bold",
          color: ev.color ?? "#2ee8d5",
          stroke: "#041014",
          strokeThickness: 4
        }).setOrigin(0.5).setDepth(8);
        this.tweens.add({
          targets: txt,
          y: txt.y - 26,
          alpha: 0,
          duration: 850,
          ease: "Cubic.easeOut",
          onComplete: () => txt.destroy()
        });
      }
    }
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.1);
      this.elapsedVisual += dt;
      this.sim.step(dt);
      this.renderConduits();
      this.renderCellsAndTelomeres();
      this.renderProbes();
      this.renderVfx(dt);
    }
    renderConduits() {
      const g = this.conduitGfx;
      g.clear();
      const ringR = this.latticeRadiusPx * 1.02;
      g.lineStyle(1.5, CONFIG.COLORS.amber, 0.22);
      g.strokeCircle(this.centerX, this.centerY, ringR);
      g.lineStyle(1, CONFIG.COLORS.teal, 0.16);
      g.strokeCircle(this.centerX, this.centerY, ringR + 10);
      if (this.divisionPulseAge >= 0) {
        const frac = this.divisionPulseAge / 0.85;
        if (frac >= 1) {
          this.divisionPulseAge = -1;
        } else {
          g.lineStyle(2.5, CONFIG.COLORS.amber, (1 - frac) * 0.42);
          g.strokeCircle(this.centerX, this.centerY, ringR * frac);
        }
      }
      for (const cell of this.sim.cells) {
        const p1 = this.cellPositions[cell.id];
        for (const nid of cell.neighbors) {
          if (nid <= cell.id) continue;
          const nb = this.sim.cells[nid];
          const p2 = this.cellPositions[nid];
          let color = CONFIG.COLORS.tealDim;
          let alpha = 0.34;
          let lw = 1.4;
          if (cell.kind === "rogue" || nb.kind === "rogue") {
            color = CONFIG.COLORS.crimson;
            alpha = 0.45 + 0.3 * Math.sin(this.elapsedVisual * 14 + cell.id);
            lw = 2.2;
          } else if (cell.kind === "senescent" || nb.kind === "senescent") {
            color = CONFIG.COLORS.amberDim;
            alpha = 0.48 + 0.18 * Math.sin(this.elapsedVisual * 4 + cell.id);
            lw = 2;
          }
          g.lineStyle(lw, color, alpha);
          g.beginPath();
          g.moveTo(p1.x, p1.y);
          g.lineTo(p2.x, p2.y);
          g.strokePath();
        }
      }
    }
    renderCellsAndTelomeres() {
      const aura = this.auraGfx;
      const telo = this.telomereGfx;
      aura.clear();
      telo.clear();
      const t = this.elapsedVisual;
      for (let i = 0; i < this.sim.cells.length; i++) {
        const cell = this.sim.cells[i];
        const pos = this.cellPositions[i];
        const sp = this.cellSprites[i];
        const baseScale = sp.getData("baseScale") || 0.22;
        const breath = 1 + 0.032 * Math.sin(t * 2.2 + cell.phase);
        if (cell.kind === "healthy") {
          sp.setFrame(0);
          sp.setVisible(true);
          sp.setAlpha(1);
          sp.setPosition(pos.x, pos.y);
          sp.setScale(baseScale * breath);
          if (cell.inflammation > 22) {
            sp.setTint(16768934);
          } else {
            sp.clearTint();
          }
          const telFrac = import_phaser.default.Math.Clamp(cell.telomere / 100, 0, 1);
          const capR = this.hexSize * 0.78;
          const segments = 6;
          const maxArc = Math.PI * 2 / segments - 0.16;
          const arcLen = Math.max(0.06, maxArc * telFrac);
          const capColor = telFrac < 0.3 ? 16739133 : CONFIG.COLORS.amber;
          const capAlpha = telFrac < 0.3 ? 0.55 + 0.35 * Math.sin(t * 10 + cell.phase) : 0.88;
          telo.lineStyle(Math.max(2, this.hexSize * 0.09), capColor, capAlpha);
          for (let s = 0; s < segments; s++) {
            const midAngle = s * Math.PI * 2 / segments + t * 0.12;
            telo.beginPath();
            telo.arc(pos.x, pos.y, capR, midAngle - arcLen * 0.5, midAngle + arcLen * 0.5, false);
            telo.strokePath();
          }
          if (cell.inflammation > 18) {
            const infAlpha = import_phaser.default.Math.Clamp(cell.inflammation / 100, 0, 0.75) * 0.5;
            aura.fillStyle(CONFIG.COLORS.amberDim, infAlpha);
            aura.fillCircle(pos.x, pos.y, this.hexSize * 0.9);
          }
        } else if (cell.kind === "senescent") {
          sp.setFrame(1);
          sp.setVisible(true);
          sp.clearTint();
          sp.setAlpha(0.98);
          sp.setPosition(pos.x, pos.y);
          sp.setScale(baseScale * (1 + 0.04 * Math.sin(t * 3.4 + cell.phase)));
          const pulse = 0.88 + 0.14 * Math.sin(t * 3.6 + cell.phase);
          aura.fillStyle(CONFIG.COLORS.amberDim, 0.24);
          aura.fillCircle(pos.x, pos.y, this.hexSize * 1.18 * pulse);
          aura.lineStyle(2, 16749099, 0.55);
          aura.strokeCircle(pos.x, pos.y, this.hexSize * 0.92 * pulse);
        } else if (cell.kind === "rogue") {
          sp.setFrame(2);
          sp.setVisible(true);
          sp.clearTint();
          const glitchTick = Math.floor(t * 16 + cell.glitchSeed);
          const jitterX = Math.sin(glitchTick * 12.9898) * 43758.5453 % 1 * 4.5 - 2.25;
          const jitterY = Math.sin(glitchTick * 78.233) * 19341.23 % 1 * 4.5 - 2.25;
          const flickerAlpha = glitchTick % 7 === 0 ? 0.68 : 1;
          const distortX = 1 + 0.12 * Math.sin(t * 21 + cell.id);
          const distortY = 1 - 0.09 * Math.cos(t * 19 + cell.id);
          sp.setPosition(pos.x + jitterX, pos.y + jitterY);
          sp.setScale(baseScale * 1.06 * distortX, baseScale * 1.06 * distortY);
          sp.setAlpha(flickerAlpha);
          aura.fillStyle(CONFIG.COLORS.crimson, 0.26 + 0.12 * Math.sin(t * 12));
          aura.fillCircle(pos.x, pos.y, this.hexSize * 1.16);
          const r = this.hexSize * 0.85;
          telo.lineStyle(2.2, CONFIG.COLORS.crimson, 0.85);
          telo.strokeCircle(pos.x + jitterX * 0.6, pos.y + jitterY * 0.6, r);
          const barY1 = pos.y + Math.sin(t * 24 + cell.id) * r * 0.7;
          const barY2 = pos.y + Math.cos(t * 19 + cell.id * 2) * r * 0.65;
          telo.fillStyle(3074261, 0.55);
          telo.fillRect(pos.x - r * 0.9 + jitterX, barY1, r * 1.8, 2.5);
          telo.fillStyle(16726891, 0.75);
          telo.fillRect(pos.x - r * 0.75 - jitterX, barY2, r * 1.5, 3);
        } else if (cell.kind === "regenerating") {
          sp.setFrame(0);
          sp.setVisible(true);
          sp.setTint(3074261);
          const grow = 0.35 + 0.65 * cell.regenProgress;
          sp.setAlpha(0.25 + 0.55 * cell.regenProgress);
          sp.setPosition(pos.x, pos.y);
          sp.setScale(baseScale * grow);
          telo.lineStyle(2, CONFIG.COLORS.teal, 0.65);
          telo.beginPath();
          telo.arc(
            pos.x,
            pos.y,
            this.hexSize * 0.72,
            -Math.PI / 2,
            -Math.PI / 2 + Math.PI * 2 * cell.regenProgress,
            false
          );
          telo.strokePath();
        }
        if (cell.stasisTimer > 0) {
          telo.lineStyle(2.2, CONFIG.COLORS.stasis, 0.85);
          telo.strokeCircle(pos.x, pos.y, this.hexSize * 0.94);
        }
      }
      if (this.hoveredCellId !== null && this.sim.screen === "playing") {
        const tool = this.sim.selectedTool;
        const radius = tool === "burst" ? 2 : tool === "senolytic" ? 1 : 0;
        const affected = this.sim.getCellsInRadius(this.hoveredCellId, radius);
        const reticleColor = tool === "repair" ? CONFIG.COLORS.teal : tool === "autophagy" ? 7139496 : tool === "senolytic" ? CONFIG.COLORS.amber : CONFIG.COLORS.stasis;
        telo.lineStyle(2, reticleColor, 0.8);
        for (const id of affected) {
          const p = this.cellPositions[id];
          telo.strokeCircle(p.x, p.y, this.hexSize * 0.96);
        }
      }
    }
    renderProbes() {
      const activeIds = /* @__PURE__ */ new Set();
      const probeScale = this.hexSize * 0.95 / 144;
      for (const p of this.sim.probes) {
        activeIds.add(p.id);
        let sp = this.probeSprites.get(p.id);
        if (!sp) {
          sp = this.add.image(this.centerX, this.centerY, "micro_probe").setOrigin(0.5).setDepth(5);
          this.probeSprites.set(p.id, sp);
        }
        const orbitR = this.latticeRadiusPx * p.orbitRadiusFactor;
        p.x = this.centerX + Math.cos(p.angle) * orbitR;
        p.y = this.centerY + Math.sin(p.angle) * orbitR;
        sp.setPosition(p.x, p.y);
        sp.setScale(probeScale);
        if (p.beamTimer > 0 && p.targetCellId !== null && this.cellPositions[p.targetCellId]) {
          const tp = this.cellPositions[p.targetCellId];
          const aimAngle = Math.atan2(tp.y - p.y, tp.x - p.x);
          sp.setRotation(aimAngle + Math.PI / 2);
        } else {
          sp.setRotation(p.angle + (p.speed >= 0 ? Math.PI : 0));
        }
      }
      for (const [id, sp] of this.probeSprites.entries()) {
        if (!activeIds.has(id)) {
          sp.destroy();
          this.probeSprites.delete(id);
        }
      }
    }
    renderVfx(dt) {
      const g = this.vfxGfx;
      g.clear();
      if (this.divisionPulseAge >= 0) {
        this.divisionPulseAge += dt;
      }
      for (let i = this.shockwaves.length - 1; i >= 0; i--) {
        const sw = this.shockwaves[i];
        sw.age += dt;
        if (sw.age >= sw.duration) {
          this.shockwaves.splice(i, 1);
          continue;
        }
        const frac = sw.age / sw.duration;
        const eased = 1 - (1 - frac) * (1 - frac);
        g.lineStyle(sw.lineWidth * (1 - frac * 0.5), sw.color, (1 - frac) * 0.9);
        g.strokeCircle(sw.x, sw.y, sw.maxRadius * eased);
      }
      for (let i = this.lasers.length - 1; i >= 0; i--) {
        const l = this.lasers[i];
        l.age += dt;
        if (l.age >= l.duration) {
          this.lasers.splice(i, 1);
          continue;
        }
        const alpha = 1 - l.age / l.duration;
        g.lineStyle(4, CONFIG.COLORS.teal, alpha * 0.5);
        g.beginPath();
        g.moveTo(l.fromX, l.fromY);
        g.lineTo(l.toX, l.toY);
        g.strokePath();
        g.lineStyle(1.8, CONFIG.COLORS.amber, alpha);
        g.beginPath();
        g.moveTo(l.fromX, l.fromY);
        g.lineTo(l.toX, l.toY);
        g.strokePath();
      }
    }
  };

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/simulation.ts
  var HEX_DIRS = [
    [1, 0],
    [1, -1],
    [0, -1],
    [-1, 0],
    [-1, 1],
    [0, 1]
  ];
  var TissueSimulation = class extends eventemitter3_default {
    cells = [];
    probes = [];
    screen = "title";
    decade = 1;
    decadeElapsed = 0;
    totalAge = CONFIG.START_AGE;
    energy = CONFIG.START_ENERGY;
    maxEnergy = CONFIG.BASE_MAX_ENERGY;
    stability = CONFIG.START_STABILITY;
    selectedTool = "repair";
    burstCooldown = 0;
    paused = false;
    speed = 1;
    score = 0;
    purgedCount = 0;
    repairedCount = 0;
    recycledCount = 0;
    alertMessage = null;
    alertTimer = 0;
    divisionTimer = 0;
    rogueEscalationTimer = 0;
    simTime = 0;
    hudEmitAccum = 0;
    rngState = 133742;
    // Upgradeable modifiers
    telomereLossMult = 1;
    energyRegenBonus = 0;
    senolyticCostDiscount = 0;
    probeFireMult = 1;
    autophagyBonus = 0;
    constructor() {
      super();
      this.buildHexLattice();
      this.seedTitleState();
    }
    rand() {
      this.rngState = this.rngState + 1831565813 | 0;
      let t = Math.imul(this.rngState ^ this.rngState >>> 15, 1 | this.rngState);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    }
    buildHexLattice() {
      this.cells = [];
      const coordToId = /* @__PURE__ */ new Map();
      const R = CONFIG.HEX_RADIUS;
      let id = 0;
      for (let q = -R; q <= R; q++) {
        const r1 = Math.max(-R, -q - R);
        const r2 = Math.min(R, -q + R);
        for (let r = r1; r <= r2; r++) {
          coordToId.set(`${q},${r}`, id);
          this.cells.push({
            id,
            q,
            r,
            neighbors: [],
            kind: "healthy",
            telomere: 100,
            inflammation: 0,
            regenProgress: 0,
            stasisTimer: 0,
            autophagyCooldown: 0,
            spreadTimer: 0,
            hp: 1,
            phase: id * 0.618 % (Math.PI * 2),
            glitchSeed: id * 17.3
          });
          id++;
        }
      }
      for (const cell of this.cells) {
        for (const [dq, dr] of HEX_DIRS) {
          const nid = coordToId.get(`${cell.q + dq},${cell.r + dr}`);
          if (nid !== void 0) {
            cell.neighbors.push(nid);
          }
        }
      }
    }
    seedTitleState() {
      this.screen = "title";
      this.probes = [];
      for (const cell of this.cells) {
        cell.kind = "healthy";
        cell.telomere = 70 + this.rand() * 30;
        cell.inflammation = 0;
        cell.regenProgress = 0;
        cell.stasisTimer = 0;
        cell.autophagyCooldown = 0;
        cell.spreadTimer = 0;
        cell.hp = 1;
      }
      if (this.cells.length > 20) {
        this.cells[4].kind = "senescent";
        this.cells[4].telomere = 0;
        this.cells[4].inflammation = 75;
        this.cells[31].kind = "senescent";
        this.cells[31].telomere = 0;
        this.cells[31].inflammation = 65;
      }
      this.addProbe();
    }
    startNewRun() {
      this.rngState = 133742 + Math.floor(Date.now() % 1e4);
      this.screen = "playing";
      this.decade = 1;
      this.decadeElapsed = 0;
      this.totalAge = CONFIG.START_AGE;
      this.maxEnergy = CONFIG.BASE_MAX_ENERGY;
      this.energy = CONFIG.START_ENERGY;
      this.stability = CONFIG.START_STABILITY;
      this.selectedTool = "repair";
      this.burstCooldown = 0;
      this.paused = false;
      this.speed = 1;
      this.score = 0;
      this.purgedCount = 0;
      this.repairedCount = 0;
      this.recycledCount = 0;
      this.alertMessage = null;
      this.alertTimer = 0;
      this.divisionTimer = 3.2;
      this.rogueEscalationTimer = 9.5;
      this.simTime = 0;
      this.telomereLossMult = 1;
      this.energyRegenBonus = 0;
      this.senolyticCostDiscount = 0;
      this.probeFireMult = 1;
      this.autophagyBonus = 0;
      this.probes = [];
      for (const cell of this.cells) {
        cell.kind = "healthy";
        cell.telomere = 66 + this.rand() * 34;
        cell.inflammation = 0;
        cell.regenProgress = 0;
        cell.stasisTimer = 0;
        cell.autophagyCooldown = 0;
        cell.spreadTimer = 0;
        cell.hp = 1;
      }
      const frayedIndices = [6, 14, 24, 29];
      for (const idx of frayedIndices) {
        if (this.cells[idx]) {
          this.cells[idx].telomere = 36 + this.rand() * 14;
        }
      }
      if (this.cells[2]) {
        this.cells[2].kind = "senescent";
        this.cells[2].telomere = 0;
        this.cells[2].inflammation = 55;
        this.cells[2].hp = 1;
      }
      this.emitHud();
    }
    addProbe() {
      if (this.probes.length >= CONFIG.MAX_PROBES) return;
      const idx = this.probes.length;
      this.probes.push({
        id: idx,
        angle: idx * Math.PI * 2 / Math.max(1, idx + 1),
        orbitRadiusFactor: 0.92 + idx % 2 * 0.14,
        speed: (idx % 2 === 0 ? 1 : -1) * (0.48 + idx * 0.05),
        fireCooldown: 1 + idx * 0.4,
        x: 0,
        y: 0,
        targetCellId: null,
        beamTimer: 0,
        beamTargetX: 0,
        beamTargetY: 0
      });
    }
    getRepairCost() {
      return CONFIG.REPAIR_COST;
    }
    getSenolyticCost() {
      return Math.max(12, CONFIG.SENOLYTIC_COST - this.senolyticCostDiscount);
    }
    getAutophagyGain() {
      return CONFIG.AUTOPHAGY_GAIN + this.autophagyBonus;
    }
    selectTool(tool) {
      if (this.selectedTool === tool) return;
      this.selectedTool = tool;
      this.emit("sfx", "click");
      this.emitHud();
    }
    togglePause() {
      if (this.screen !== "playing") return;
      this.paused = !this.paused;
      this.emit("sfx", "click");
      this.emitHud();
    }
    setPaused(p) {
      this.paused = p;
      this.emitHud();
    }
    toggleSpeed() {
      if (this.screen !== "playing") return;
      this.speed = this.speed === 1 ? 2 : 1;
      this.emit("sfx", "click");
      this.emitHud();
    }
    getCellsInRadius(centerId, radius) {
      const center = this.cells[centerId];
      if (!center) return [];
      const result = [];
      for (const c of this.cells) {
        const dq = c.q - center.q;
        const dr = c.r - center.r;
        const dist = (Math.abs(dq) + Math.abs(dq + dr) + Math.abs(dr)) / 2;
        if (dist <= radius) {
          result.push(c.id);
        }
      }
      return result;
    }
    useToolAtCell(cellId) {
      if (this.screen !== "playing" || this.paused) return false;
      const cell = this.cells[cellId];
      if (!cell) return false;
      if (this.selectedTool === "repair") {
        const cost = this.getRepairCost();
        if (cell.kind !== "healthy") return false;
        if (cell.telomere >= 98 && cell.inflammation < 5) return false;
        if (this.energy < cost) return false;
        this.energy -= cost;
        cell.telomere = Math.min(100, cell.telomere + CONFIG.REPAIR_TELOMERE_AMOUNT);
        cell.inflammation = Math.max(0, cell.inflammation - CONFIG.REPAIR_INFLAMMATION_REDUCE);
        this.repairedCount++;
        this.score += 15;
        this.emit("sfx", "repair");
        this.emit("vfx", { type: "repair", cellId });
        this.emit("vfx", { type: "floatingText", cellId, text: "REPAIRED", color: "#2ee8d5" });
        this.emitHud();
        return true;
      }
      if (this.selectedTool === "autophagy") {
        if (cell.autophagyCooldown > 0) return false;
        const gain = this.getAutophagyGain();
        if (cell.kind === "healthy" && (cell.telomere <= CONFIG.AUTOPHAGY_TELOMERE_THRESHOLD || cell.inflammation >= 18)) {
          cell.telomere = Math.min(100, cell.telomere + 34);
          cell.inflammation = 0;
          cell.autophagyCooldown = CONFIG.AUTOPHAGY_COOLDOWN;
          this.energy = Math.min(this.maxEnergy, this.energy + gain);
          this.recycledCount++;
          this.score += 20;
          this.emit("sfx", "autophagy");
          this.emit("vfx", { type: "autophagy", cellId });
          this.emit("vfx", { type: "floatingText", cellId, text: `+${gain} ATP`, color: "#6cf0a8" });
          this.emitHud();
          return true;
        }
        if (cell.kind === "senescent") {
          cell.inflammation = Math.max(0, cell.inflammation - 50);
          cell.autophagyCooldown = CONFIG.AUTOPHAGY_COOLDOWN;
          const partialGain = Math.round(gain * 0.6);
          this.energy = Math.min(this.maxEnergy, this.energy + partialGain);
          cell.hp -= 1;
          if (cell.hp <= 0) {
            this.clearCellToRegenerate(cell);
            this.purgedCount++;
            this.score += 35;
            this.emit("vfx", { type: "floatingText", cellId, text: `RECYCLED +${partialGain}`, color: "#6cf0a8" });
          } else {
            this.emit("vfx", { type: "floatingText", cellId, text: `GOO CLEARED +${partialGain}`, color: "#ffb830" });
          }
          this.emit("sfx", "autophagy");
          this.emit("vfx", { type: "autophagy", cellId });
          this.emitHud();
          return true;
        }
        return false;
      }
      if (this.selectedTool === "senolytic") {
        const cost = this.getSenolyticCost();
        if (this.energy < cost) return false;
        const affected = this.getCellsInRadius(cellId, 1);
        let clearedAny = 0;
        let hitHealthyOnly = true;
        for (const id of affected) {
          const c = this.cells[id];
          if (c.kind === "senescent" || c.kind === "rogue") {
            hitHealthyOnly = false;
            const wasRogue = c.kind === "rogue";
            this.clearCellToRegenerate(c);
            clearedAny++;
            this.purgedCount++;
            this.score += wasRogue ? 75 : 40;
          } else if (c.kind === "healthy") {
            c.inflammation = Math.max(0, c.inflammation - 45);
          }
        }
        this.energy -= cost;
        if (hitHealthyOnly) {
          this.stability = Math.max(0, this.stability - CONFIG.SENOLYTIC_HEALTHY_STABILITY_PENALTY);
          this.emit("vfx", { type: "floatingText", cellId, text: "HEALTHY HIT -3%", color: "#ff8a65" });
        } else {
          this.emit("vfx", {
            type: "floatingText",
            cellId,
            text: clearedAny > 1 ? `PURGED x${clearedAny}` : "PURGED",
            color: "#ffb830"
          });
        }
        this.emit("sfx", "senolytic");
        this.emit("vfx", { type: "senolytic", cellId, radiusCells: 1 });
        this.emitHud();
        return true;
      }
      if (this.selectedTool === "burst") {
        if (this.burstCooldown > 0) return false;
        this.burstCooldown = CONFIG.BURST_COOLDOWN;
        this.energy = Math.min(this.maxEnergy, this.energy + CONFIG.BURST_BONUS_ENERGY);
        const affected = this.getCellsInRadius(cellId, 2);
        for (const id of affected) {
          const c = this.cells[id];
          c.stasisTimer = Math.max(c.stasisTimer, CONFIG.BURST_STASIS_DURATION);
          c.inflammation = Math.max(0, c.inflammation - 35);
        }
        this.score += 30;
        this.emit("sfx", "burst");
        this.emit("vfx", { type: "burst", cellId, radiusCells: 2 });
        this.emit("vfx", {
          type: "floatingText",
          cellId,
          text: `STASIS +${CONFIG.BURST_BONUS_ENERGY} ATP`,
          color: "#62f2ff"
        });
        this.emitHud();
        return true;
      }
      return false;
    }
    clearCellToRegenerate(cell) {
      cell.kind = "regenerating";
      cell.telomere = 0;
      cell.inflammation = 0;
      cell.regenProgress = 0;
      cell.spreadTimer = 0;
      cell.hp = 1;
    }
    step(rawDt) {
      const dt = Math.min(rawDt, 0.1);
      this.simTime += dt;
      if (this.screen === "title") {
        this.updateProbesVisualOnly(dt);
        return;
      }
      if (this.screen !== "playing" || this.paused) {
        return;
      }
      const scaledDt = dt * this.speed;
      if (this.alertTimer > 0) {
        this.alertTimer = Math.max(0, this.alertTimer - dt);
        if (this.alertTimer === 0) {
          this.alertMessage = null;
        }
      }
      if (this.burstCooldown > 0) {
        this.burstCooldown = Math.max(0, this.burstCooldown - scaledDt);
      }
      this.decadeElapsed += scaledDt;
      const decadeFrac = Math.min(1, this.decadeElapsed / CONFIG.DECADE_DURATION_SEC);
      this.totalAge = CONFIG.START_AGE + (this.decade - 1 + decadeFrac) * CONFIG.YEARS_PER_DECADE;
      const divInterval = Math.max(
        CONFIG.MIN_DIVISION_INTERVAL,
        CONFIG.BASE_DIVISION_INTERVAL - (this.decade - 1) * 0.35
      );
      this.divisionTimer -= scaledDt;
      if (this.divisionTimer <= 0) {
        this.divisionTimer += divInterval;
        this.runDivisionCycle();
      }
      this.rogueEscalationTimer -= scaledDt;
      if (this.rogueEscalationTimer <= 0) {
        const nextCheck = Math.max(4, 9.5 - (this.decade - 1) * 0.9);
        this.rogueEscalationTimer = nextCheck;
        this.tryEscalateRogue();
      }
      let healthyCount = 0;
      let senescentCount = 0;
      let rogueCount = 0;
      const spreadInterval = Math.max(
        CONFIG.ROGUE_MIN_SPREAD_INTERVAL,
        CONFIG.ROGUE_SPREAD_BASE_INTERVAL - (this.decade - 1) * 0.32
      );
      for (const cell of this.cells) {
        if (cell.stasisTimer > 0) {
          cell.stasisTimer = Math.max(0, cell.stasisTimer - scaledDt);
        }
        if (cell.autophagyCooldown > 0) {
          cell.autophagyCooldown = Math.max(0, cell.autophagyCooldown - scaledDt);
        }
        const stasisMult = cell.stasisTimer > 0 ? 0.25 : 1;
        if (cell.kind === "healthy") {
          healthyCount++;
          const inflWear = cell.inflammation / 100 * 5.2;
          cell.telomere = Math.max(0, cell.telomere - (0.55 + inflWear) * this.telomereLossMult * stasisMult * scaledDt);
          cell.inflammation = Math.max(0, cell.inflammation - CONFIG.INFLAMMATION_DECAY_RATE * scaledDt);
          if (cell.telomere <= 0) {
            cell.kind = "senescent";
            cell.inflammation = 45;
            cell.hp = this.decade >= 3 ? 2 : 1;
          }
        } else if (cell.kind === "senescent") {
          senescentCount++;
          cell.inflammation = Math.min(100, cell.inflammation + 4.5 * stasisMult * scaledDt);
          for (const nid of cell.neighbors) {
            const nb = this.cells[nid];
            if (nb.kind === "healthy") {
              nb.inflammation = Math.min(100, nb.inflammation + CONFIG.INFLAMMATION_LEAK_RATE * stasisMult * scaledDt);
            }
          }
        } else if (cell.kind === "rogue") {
          rogueCount++;
          cell.inflammation = 100;
          cell.spreadTimer += scaledDt * stasisMult;
          if (cell.spreadTimer >= spreadInterval) {
            cell.spreadTimer = 0;
            this.spreadRogueFrom(cell);
          }
        } else if (cell.kind === "regenerating") {
          let healthyNeighbors = 0;
          for (const nid of cell.neighbors) {
            if (this.cells[nid].kind === "healthy") healthyNeighbors++;
          }
          const regenSpeed = 0.24 + healthyNeighbors * 0.08;
          cell.regenProgress += regenSpeed * scaledDt;
          if (cell.regenProgress >= 1) {
            cell.kind = "healthy";
            cell.telomere = 84 + this.rand() * 14;
            cell.inflammation = 0;
            cell.regenProgress = 0;
            cell.hp = 1;
          }
        }
      }
      this.updateProbes(scaledDt);
      const energyGain = (CONFIG.PASSIVE_ENERGY_REGEN + healthyCount * CONFIG.BASE_ENERGY_REGEN_PER_HEALTHY + this.energyRegenBonus) * scaledDt;
      this.energy = Math.min(this.maxEnergy, this.energy + energyGain);
      const drain = senescentCount * CONFIG.STABILITY_DRAIN_PER_SENESCENT + rogueCount * CONFIG.STABILITY_DRAIN_PER_ROGUE;
      const healthyRatio = healthyCount / this.cells.length;
      const recovery = rogueCount === 0 && healthyRatio > 0.65 ? CONFIG.STABILITY_RECOVERY_MAX * healthyRatio : 0;
      this.stability = Math.max(0, Math.min(100, this.stability + (recovery - drain) * scaledDt));
      this.score += healthyCount * 0.15 * scaledDt;
      if (this.stability <= 0 || healthyCount === 0 && senescentCount + rogueCount > 0) {
        this.stability = 0;
        this.screen = "gameover";
        const reason = rogueCount >= 3 ? "Fast-spreading rogue mutations destabilized the tissue matrix." : "Senescent inflammatory cascades overwhelmed cellular renewal.";
        this.emitHud();
        this.emit("gameOver", {
          age: Math.floor(this.totalAge),
          decades: this.decade,
          purged: this.purgedCount,
          reason
        });
        return;
      }
      if (this.decadeElapsed >= CONFIG.DECADE_DURATION_SEC) {
        this.completeDecade();
        return;
      }
      this.hudEmitAccum += dt;
      if (this.hudEmitAccum >= 0.08) {
        this.hudEmitAccum = 0;
        this.emitHud();
      }
    }
    runDivisionCycle() {
      const baseLoss = (CONFIG.BASE_TELOMERE_LOSS_PER_DIVISION + (this.decade - 1) * 1.4) * this.telomereLossMult;
      this.emit("vfx", { type: "divisionWave" });
      for (const cell of this.cells) {
        if (cell.kind !== "healthy") continue;
        const stasisMult = cell.stasisTimer > 0 ? 0.25 : 1;
        const loss = baseLoss * (0.8 + this.rand() * 0.4) * stasisMult;
        cell.telomere = Math.max(0, cell.telomere - loss);
        if (cell.telomere <= 12 && this.rand() < 0.55) {
          cell.kind = "senescent";
          cell.telomere = 0;
          cell.inflammation = 45;
          cell.hp = this.decade >= 3 ? 2 : 1;
        }
      }
    }
    tryEscalateRogue() {
      let candidate = null;
      for (const c of this.cells) {
        if (c.kind === "senescent" && c.stasisTimer <= 0) {
          if (!candidate || c.inflammation > candidate.inflammation) {
            candidate = c;
          }
        }
      }
      if (candidate && (candidate.inflammation >= 72 || this.decade >= 2)) {
        candidate.kind = "rogue";
        candidate.hp = this.decade >= 3 ? 2 : 1;
        candidate.spreadTimer = 0;
        this.triggerAlert("ROGUE NODE MUTATION DETECTED");
        this.emit("sfx", "rogueAlert");
        this.emit("vfx", { type: "rogueSpawn", cellId: candidate.id });
      }
    }
    spreadRogueFrom(source) {
      const targets = source.neighbors.map((id) => this.cells[id]).filter((c) => (c.kind === "healthy" || c.kind === "senescent") && c.stasisTimer <= 0);
      if (targets.length === 0) return;
      const chosen = targets[Math.floor(this.rand() * targets.length)];
      if (chosen.kind === "healthy" && chosen.telomere > 55) {
        chosen.kind = "senescent";
        chosen.telomere = 0;
        chosen.inflammation = 80;
      } else {
        chosen.kind = "rogue";
        chosen.telomere = 0;
        chosen.inflammation = 100;
        chosen.spreadTimer = 0;
        chosen.hp = 1;
        this.triggerAlert("ROGUE CLUSTER SPREADING");
        this.emit("sfx", "rogueAlert");
        this.emit("vfx", { type: "rogueSpawn", cellId: chosen.id });
      }
    }
    updateProbesVisualOnly(dt) {
      for (const p of this.probes) {
        p.angle += p.speed * dt;
        if (p.beamTimer > 0) p.beamTimer = Math.max(0, p.beamTimer - dt);
      }
    }
    updateProbes(dt) {
      const fireInterval = Math.max(1.1, CONFIG.PROBE_BASE_FIRE_INTERVAL * this.probeFireMult);
      for (const p of this.probes) {
        p.angle += p.speed * dt;
        if (p.beamTimer > 0) {
          p.beamTimer = Math.max(0, p.beamTimer - dt);
        }
        p.fireCooldown -= dt;
        if (p.fireCooldown <= 0) {
          const target = this.pickProbeTarget();
          if (target) {
            p.fireCooldown = fireInterval;
            p.targetCellId = target.id;
            p.beamTimer = 0.28;
            const wasRogue = target.kind === "rogue";
            target.hp -= 1;
            if (target.hp <= 0) {
              this.clearCellToRegenerate(target);
              this.purgedCount++;
              this.score += wasRogue ? 60 : 30;
              this.emit("vfx", {
                type: "floatingText",
                cellId: target.id,
                text: "PROBE PURGE",
                color: "#ffb830"
              });
            } else {
              target.inflammation = Math.max(0, target.inflammation - 35);
            }
            this.emit("sfx", "probeZap");
            this.emit("vfx", {
              type: "probeZap",
              cellId: target.id,
              fromX: p.x,
              fromY: p.y
            });
          } else {
            p.fireCooldown = 0.4;
          }
        }
      }
    }
    pickProbeTarget() {
      let bestRogue = null;
      for (const c of this.cells) {
        if (c.kind === "rogue") {
          if (!bestRogue || c.spreadTimer > bestRogue.spreadTimer) {
            bestRogue = c;
          }
        }
      }
      if (bestRogue) return bestRogue;
      let bestSenescent = null;
      for (const c of this.cells) {
        if (c.kind === "senescent") {
          if (!bestSenescent || c.inflammation > bestSenescent.inflammation) {
            bestSenescent = c;
          }
        }
      }
      return bestSenescent;
    }
    completeDecade() {
      if (this.screen !== "playing") return;
      this.screen = "upgrade";
      this.decadeElapsed = CONFIG.DECADE_DURATION_SEC;
      this.totalAge = CONFIG.START_AGE + this.decade * CONFIG.YEARS_PER_DECADE;
      this.score += 150 * this.decade;
      this.emit("sfx", "decade");
      const options = this.buildUpgradeOptions();
      this.emitHud();
      this.emit("decadeComplete", this.decade, options);
    }
    buildUpgradeOptions() {
      const options = [];
      if (this.probes.length < CONFIG.MAX_PROBES) {
        options.push({
          id: "deploy_probe",
          tag: `Automated Drone (${this.probes.length}/${CONFIG.MAX_PROBES})`,
          title: "Deploy Micro-Probe",
          description: "Launch an orbiting clockwork probe that automatically targets and clears stubborn rogue nodes and senescent cells.",
          cta: "Deploy Probe",
          apply: () => {
            this.addProbe();
          }
        });
      } else {
        options.push({
          id: "overclock_probes",
          tag: "Probe Fleet",
          title: "Overclock Micro-Probes",
          description: "Boost all active micro-probe targeting cadence by 25% for faster rogue suppression.",
          cta: "Overclock",
          apply: () => {
            this.probeFireMult *= 0.78;
          }
        });
      }
      const pool = [
        {
          id: "telomerase_shield",
          tag: "DNA Resilience",
          title: "Telomerase Stabilizer",
          description: "Reduces telomere cap fraying during cellular divisions by 18% and restores +15% Tissue Stability.",
          cta: "Install",
          apply: () => {
            this.telomereLossMult *= 0.82;
            this.stability = Math.min(100, this.stability + 15);
          }
        },
        {
          id: "atp_capacitor",
          tag: "Metabolic Reserve",
          title: "ATP Flux Capacitor",
          description: "Increases max Repair Energy by +25, boosts passive regeneration, and refills +35 ATP immediately.",
          cta: "Upgrade",
          apply: () => {
            this.maxEnergy += 25;
            this.energyRegenBonus += 1.6;
            this.energy = Math.min(this.maxEnergy, this.energy + 35);
          }
        },
        {
          id: "senolytic_precision",
          tag: "Targeted Cleanup",
          title: "Senolytic Tuning",
          description: "Reduces Senolytic Pulse energy cost by 4 ATP and boosts Autophagy recycle yield by +6 ATP.",
          cta: "Calibrate",
          apply: () => {
            this.senolyticCostDiscount += 4;
            this.autophagyBonus += 6;
          }
        },
        {
          id: "probe_overclock_alt",
          tag: "Automation",
          title: "Probe Resonator",
          description: "Increases micro-probe fire rate by 22% (and deploys 1 probe if none are active yet).",
          cta: "Enhance",
          apply: () => {
            if (this.probes.length === 0) this.addProbe();
            this.probeFireMult *= 0.8;
          }
        }
      ];
      const startIdx = this.decade % pool.length;
      options.push(pool[startIdx]);
      options.push(pool[(startIdx + 1) % pool.length]);
      return options;
    }
    chooseUpgrade(option) {
      if (this.screen !== "upgrade") return;
      option.apply();
      this.decade += 1;
      this.decadeElapsed = 0;
      this.screen = "playing";
      this.divisionTimer = 3;
      this.rogueEscalationTimer = Math.max(4, 7.5 - this.decade * 0.5);
      this.burstCooldown = Math.max(0, this.burstCooldown - 5);
      this.emit("sfx", "click");
      this.emitHud();
    }
    triggerAlert(msg) {
      this.alertMessage = msg;
      this.alertTimer = 3.4;
    }
    getSnapshot() {
      let healthyCount = 0;
      let senescentCount = 0;
      let rogueCount = 0;
      for (const c of this.cells) {
        if (c.kind === "healthy") healthyCount++;
        else if (c.kind === "senescent") senescentCount++;
        else if (c.kind === "rogue") rogueCount++;
      }
      return {
        screen: this.screen,
        decade: this.decade,
        age: Math.floor(this.totalAge),
        decadeProgress: Math.min(1, this.decadeElapsed / CONFIG.DECADE_DURATION_SEC),
        energy: Math.floor(this.energy),
        maxEnergy: this.maxEnergy,
        stability: Math.round(this.stability),
        healthyCount,
        senescentCount,
        rogueCount,
        probeCount: this.probes.length,
        purgedCount: this.purgedCount,
        score: Math.floor(this.score),
        selectedTool: this.selectedTool,
        burstCooldown: this.burstCooldown,
        burstMaxCooldown: CONFIG.BURST_COOLDOWN,
        repairCost: this.getRepairCost(),
        senolyticCost: this.getSenolyticCost(),
        autophagyGain: this.getAutophagyGain(),
        paused: this.paused,
        speed: this.speed,
        alertMessage: this.alertMessage
      };
    }
    emitHud() {
      this.emit("hud", this.getSnapshot());
    }
  };

  // src/ui.ts
  var HudController = class {
    sim;
    audio;
    topHud = document.getElementById("top-hud");
    bottomHud = document.getElementById("bottom-hud");
    alertBanner = document.getElementById("alert-banner");
    decadeLabel = document.getElementById("hud-decade-label");
    ageVal = document.getElementById("hud-age-val");
    decadeBar = document.getElementById("hud-decade-bar");
    atpVal = document.getElementById("hud-atp-val");
    atpBar = document.getElementById("hud-atp-bar");
    stabVal = document.getElementById("hud-stab-val");
    stabBar = document.getElementById("hud-stab-bar");
    cntHealthy = document.getElementById("cnt-healthy");
    cntSenescent = document.getElementById("cnt-senescent");
    cntRogue = document.getElementById("cnt-rogue");
    cntProbes = document.getElementById("cnt-probes");
    btnSpeed = document.getElementById("btn-speed");
    btnPause = document.getElementById("btn-pause");
    btnMute = document.getElementById("btn-mute");
    costRepair = document.getElementById("cost-repair");
    costAutophagy = document.getElementById("cost-autophagy");
    costSenolytic = document.getElementById("cost-senolytic");
    costBurst = document.getElementById("cost-burst");
    cdBurst = document.getElementById("cd-burst");
    toolButtons = [];
    titleModal = document.getElementById("title-modal");
    btnStart = document.getElementById("btn-start");
    controlsHint = document.getElementById("controls-hint");
    upgradeModal = document.getElementById("upgrade-modal");
    upgradeEyebrow = document.getElementById("upgrade-eyebrow");
    upgradeGrid = document.getElementById("upgrade-grid");
    gameoverModal = document.getElementById("gameover-modal");
    gameoverReason = document.getElementById("gameover-reason");
    sumAge = document.getElementById("sum-age");
    sumDecades = document.getElementById("sum-decades");
    sumPurged = document.getElementById("sum-purged");
    btnRestart = document.getElementById("btn-restart");
    constructor(sim, audio) {
      this.sim = sim;
      this.audio = audio;
      const isTouch = window.matchMedia?.("(pointer: coarse)").matches;
      if (isTouch) {
        this.controlsHint.textContent = "Tap a tool below, then tap or drag across cells to repair, recycle, and purge.";
      }
      this.toolButtons = Array.from(document.querySelectorAll(".tool-btn"));
      for (const btn of this.toolButtons) {
        btn.addEventListener("click", () => {
          const tool = btn.dataset.tool;
          if (tool) this.sim.selectTool(tool);
        });
      }
      this.btnStart.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.play("click");
        this.sim.startNewRun();
      });
      this.btnRestart.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.play("click");
        this.sim.startNewRun();
      });
      this.btnSpeed.addEventListener("click", () => this.sim.toggleSpeed());
      this.btnPause.addEventListener("click", () => this.sim.togglePause());
      this.btnMute.addEventListener("click", () => {
        const muted = this.audio.toggleMute();
        this.updateMuteButton(muted);
      });
      this.sim.on("hud", (snap) => this.render(snap));
      this.sim.on("decadeComplete", (decade, options) => this.showUpgradeModal(decade, options));
      this.sim.on("gameOver", (summary) => this.showGameOverModal(summary));
      this.updateMuteButton(this.audio.isMuted());
    }
    markSceneReady() {
      this.btnStart.disabled = false;
      this.btnStart.textContent = "Start Simulation";
    }
    updateMuteButton(muted) {
      this.btnMute.textContent = muted ? "MUTE" : "SFX";
      this.btnMute.classList.toggle("active", muted);
    }
    render(snap) {
      const showGameplayHud = snap.screen === "playing" || snap.screen === "upgrade";
      this.topHud.classList.toggle("hidden", !showGameplayHud);
      this.bottomHud.classList.toggle("hidden", !showGameplayHud);
      this.titleModal.classList.toggle("hidden", snap.screen !== "title");
      this.upgradeModal.classList.toggle("hidden", snap.screen !== "upgrade");
      this.gameoverModal.classList.toggle("hidden", snap.screen !== "gameover");
      this.decadeLabel.textContent = `DECADE ${snap.decade}`;
      this.ageVal.textContent = `AGE ${snap.age}y`;
      this.decadeBar.style.width = `${Math.round(snap.decadeProgress * 100)}%`;
      this.atpVal.textContent = `${snap.energy} / ${snap.maxEnergy}`;
      this.atpBar.style.width = `${Math.min(100, Math.round(snap.energy / snap.maxEnergy * 100))}%`;
      this.stabVal.textContent = `${snap.stability}%`;
      this.stabBar.style.width = `${Math.min(100, snap.stability)}%`;
      this.stabBar.classList.toggle("danger", snap.stability < 35);
      this.cntHealthy.textContent = String(snap.healthyCount);
      this.cntSenescent.textContent = String(snap.senescentCount);
      this.cntRogue.textContent = String(snap.rogueCount);
      this.cntProbes.textContent = String(snap.probeCount);
      this.btnSpeed.textContent = `${snap.speed}x`;
      this.btnSpeed.classList.toggle("active", snap.speed === 2);
      this.btnPause.textContent = snap.paused ? "\u25B6" : "II";
      this.btnPause.classList.toggle("active", snap.paused);
      if (snap.alertMessage && snap.screen === "playing") {
        this.alertBanner.textContent = snap.alertMessage;
        this.alertBanner.classList.remove("hidden");
      } else {
        this.alertBanner.classList.add("hidden");
      }
      this.costRepair.textContent = `${snap.repairCost} ATP`;
      this.costAutophagy.textContent = `+${snap.autophagyGain} ATP`;
      this.costSenolytic.textContent = `${snap.senolyticCost} ATP`;
      if (snap.burstCooldown > 0) {
        this.costBurst.textContent = `${Math.ceil(snap.burstCooldown)}s`;
        const pct = Math.min(100, snap.burstCooldown / snap.burstMaxCooldown * 100);
        this.cdBurst.style.width = `${pct}%`;
      } else {
        this.costBurst.textContent = "READY";
        this.cdBurst.style.width = "0%";
      }
      for (const btn of this.toolButtons) {
        const t = btn.dataset.tool;
        btn.classList.toggle("selected", t === snap.selectedTool);
        const unavailable = t === "repair" && snap.energy < snap.repairCost || t === "senolytic" && snap.energy < snap.senolyticCost || t === "burst" && snap.burstCooldown > 0;
        btn.classList.toggle("unavailable", unavailable);
      }
    }
    showUpgradeModal(decade, options) {
      this.upgradeEyebrow.textContent = `Decade ${decade} Complete \xB7 Age ${20 + decade * 10}y Reached`;
      this.upgradeGrid.innerHTML = "";
      for (const opt of options) {
        const card = document.createElement("button");
        card.className = "upgrade-card";
        card.innerHTML = `
        <div>
          <div class="upgrade-tag">${opt.tag}</div>
          <h3 class="upgrade-title">${opt.title}</h3>
          <p class="upgrade-desc">${opt.description}</p>
        </div>
        <div class="upgrade-cta">${opt.cta} \u2192</div>
      `;
        card.addEventListener("click", () => {
          this.sim.chooseUpgrade(opt);
        });
        this.upgradeGrid.appendChild(card);
      }
    }
    showGameOverModal(summary) {
      this.gameoverReason.textContent = summary.reason;
      this.sumAge.textContent = `${summary.age}y`;
      this.sumDecades.textContent = String(summary.decades);
      this.sumPurged.textContent = String(summary.purged);
    }
  };

  // src/main.ts
  async function boot() {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
    const audio = new AudioSystem();
    void audio.preload();
    const sim = new TissueSimulation();
    sim.on("sfx", (name) => audio.play(name));
    const hud = new HudController(sim, audio);
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      backgroundColor: "#061217",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER,
        width: window.innerWidth,
        height: window.innerHeight
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [LabScene]
    });
    game.scene.start("LabScene", {
      sim,
      onReady: () => {
        hud.markSceneReady();
        sim.emitHud();
      }
    });
    const unlockOnce = () => {
      audio.unlockAndStartBgm();
      window.removeEventListener("pointerdown", unlockOnce);
      window.removeEventListener("keydown", unlockOnce);
    };
    window.addEventListener("pointerdown", unlockOnce, { passive: true });
    window.addEventListener("keydown", unlockOnce, { passive: true });
    window.addEventListener("keydown", (e) => {
      if (e.repeat) return;
      if (e.key === "1") sim.selectTool("repair");
      else if (e.key === "2") sim.selectTool("autophagy");
      else if (e.key === "3") sim.selectTool("senolytic");
      else if (e.key === "4") sim.selectTool("burst");
      else if (e.code === "Space") {
        if (sim.screen === "playing") {
          e.preventDefault();
          sim.togglePause();
        }
      } else if (e.key === "f" || e.key === "F") {
        sim.toggleSpeed();
      } else if (e.key === "m" || e.key === "M") {
        audio.toggleMute();
      }
    });
    game.canvas?.addEventListener("webglcontextlost", (ev) => {
      ev.preventDefault();
      sim.setPaused(true);
    });
    const handle = {
      get state() {
        const snap = sim.getSnapshot();
        return {
          screen: snap.screen,
          score: snap.score,
          lives: snap.stability,
          decade: snap.decade,
          age: snap.age,
          energy: snap.energy,
          stability: snap.stability,
          healthyCount: snap.healthyCount,
          senescentCount: snap.senescentCount,
          rogueCount: snap.rogueCount,
          probeCount: snap.probeCount,
          selectedTool: snap.selectedTool,
          paused: snap.paused,
          player: { x: Math.round(window.innerWidth * 0.5), y: Math.round(window.innerHeight * 0.5) }
        };
      },
      sim(seconds) {
        const stepSize = 1 / 60;
        const steps = Math.max(1, Math.round(seconds / stepSize));
        for (let i = 0; i < steps; i++) {
          sim.step(stepSize);
        }
        sim.emitHud();
      },
      pause() {
        sim.setPaused(true);
      },
      resume() {
        sim.setPaused(false);
      },
      start() {
        sim.startNewRun();
      },
      restart() {
        sim.startNewRun();
      },
      selectTool(tool) {
        sim.selectTool(tool);
      },
      useToolAtCell(cellId) {
        return sim.useToolAtCell(cellId);
      },
      triggerDecadeEnd() {
        sim.completeDecade();
      }
    };
    window.game = handle;
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLXNsUmZwVC9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvLnRzIiwgIi4uL3NyYy9zY2VuZXMvTGFiU2NlbmUudHMiLCAiLi4vc3JjL2NvbmZpZy50cyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL2V2ZW50ZW1pdHRlcjMvaW5kZXgubWpzIiwgIi4uL3NyYy9zaW11bGF0aW9uLnRzIiwgIi4uL3NyYy91aS50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICIndXNlIHN0cmljdCc7XG5cbnZhciBoYXMgPSBPYmplY3QucHJvdG90eXBlLmhhc093blByb3BlcnR5XG4gICwgcHJlZml4ID0gJ34nO1xuXG4vKipcbiAqIENvbnN0cnVjdG9yIHRvIGNyZWF0ZSBhIHN0b3JhZ2UgZm9yIG91ciBgRUVgIG9iamVjdHMuXG4gKiBBbiBgRXZlbnRzYCBpbnN0YW5jZSBpcyBhIHBsYWluIG9iamVjdCB3aG9zZSBwcm9wZXJ0aWVzIGFyZSBldmVudCBuYW1lcy5cbiAqXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEV2ZW50cygpIHt9XG5cbi8vXG4vLyBXZSB0cnkgdG8gbm90IGluaGVyaXQgZnJvbSBgT2JqZWN0LnByb3RvdHlwZWAuIEluIHNvbWUgZW5naW5lcyBjcmVhdGluZyBhblxuLy8gaW5zdGFuY2UgaW4gdGhpcyB3YXkgaXMgZmFzdGVyIHRoYW4gY2FsbGluZyBgT2JqZWN0LmNyZWF0ZShudWxsKWAgZGlyZWN0bHkuXG4vLyBJZiBgT2JqZWN0LmNyZWF0ZShudWxsKWAgaXMgbm90IHN1cHBvcnRlZCB3ZSBwcmVmaXggdGhlIGV2ZW50IG5hbWVzIHdpdGggYVxuLy8gY2hhcmFjdGVyIHRvIG1ha2Ugc3VyZSB0aGF0IHRoZSBidWlsdC1pbiBvYmplY3QgcHJvcGVydGllcyBhcmUgbm90XG4vLyBvdmVycmlkZGVuIG9yIHVzZWQgYXMgYW4gYXR0YWNrIHZlY3Rvci5cbi8vXG5pZiAoT2JqZWN0LmNyZWF0ZSkge1xuICBFdmVudHMucHJvdG90eXBlID0gT2JqZWN0LmNyZWF0ZShudWxsKTtcblxuICAvL1xuICAvLyBUaGlzIGhhY2sgaXMgbmVlZGVkIGJlY2F1c2UgdGhlIGBfX3Byb3RvX19gIHByb3BlcnR5IGlzIHN0aWxsIGluaGVyaXRlZCBpblxuICAvLyBzb21lIG9sZCBicm93c2VycyBsaWtlIEFuZHJvaWQgNCwgaVBob25lIDUuMSwgT3BlcmEgMTEgYW5kIFNhZmFyaSA1LlxuICAvL1xuICBpZiAoIW5ldyBFdmVudHMoKS5fX3Byb3RvX18pIHByZWZpeCA9IGZhbHNlO1xufVxuXG4vKipcbiAqIFJlcHJlc2VudGF0aW9uIG9mIGEgc2luZ2xlIGV2ZW50IGxpc3RlbmVyLlxuICpcbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcGFyYW0ge0Jvb2xlYW59IFtvbmNlPWZhbHNlXSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBFRShmbiwgY29udGV4dCwgb25jZSkge1xuICB0aGlzLmZuID0gZm47XG4gIHRoaXMuY29udGV4dCA9IGNvbnRleHQ7XG4gIHRoaXMub25jZSA9IG9uY2UgfHwgZmFsc2U7XG59XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHtFdmVudEVtaXR0ZXJ9IGVtaXR0ZXIgUmVmZXJlbmNlIHRvIHRoZSBgRXZlbnRFbWl0dGVyYCBpbnN0YW5jZS5cbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcGFyYW0ge0Jvb2xlYW59IG9uY2UgU3BlY2lmeSBpZiB0aGUgbGlzdGVuZXIgaXMgYSBvbmUtdGltZSBsaXN0ZW5lci5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9XG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBhZGRMaXN0ZW5lcihlbWl0dGVyLCBldmVudCwgZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgaWYgKHR5cGVvZiBmbiAhPT0gJ2Z1bmN0aW9uJykge1xuICAgIHRocm93IG5ldyBUeXBlRXJyb3IoJ1RoZSBsaXN0ZW5lciBtdXN0IGJlIGEgZnVuY3Rpb24nKTtcbiAgfVxuXG4gIHZhciBsaXN0ZW5lciA9IG5ldyBFRShmbiwgY29udGV4dCB8fCBlbWl0dGVyLCBvbmNlKVxuICAgICwgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIWVtaXR0ZXIuX2V2ZW50c1tldnRdKSBlbWl0dGVyLl9ldmVudHNbZXZ0XSA9IGxpc3RlbmVyLCBlbWl0dGVyLl9ldmVudHNDb3VudCsrO1xuICBlbHNlIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0uZm4pIGVtaXR0ZXIuX2V2ZW50c1tldnRdLnB1c2gobGlzdGVuZXIpO1xuICBlbHNlIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gW2VtaXR0ZXIuX2V2ZW50c1tldnRdLCBsaXN0ZW5lcl07XG5cbiAgcmV0dXJuIGVtaXR0ZXI7XG59XG5cbi8qKlxuICogQ2xlYXIgZXZlbnQgYnkgbmFtZS5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2dCBUaGUgRXZlbnQgbmFtZS5cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGNsZWFyRXZlbnQoZW1pdHRlciwgZXZ0KSB7XG4gIGlmICgtLWVtaXR0ZXIuX2V2ZW50c0NvdW50ID09PSAwKSBlbWl0dGVyLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gIGVsc2UgZGVsZXRlIGVtaXR0ZXIuX2V2ZW50c1tldnRdO1xufVxuXG4vKipcbiAqIE1pbmltYWwgYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlIHRoYXQgaXMgbW9sZGVkIGFnYWluc3QgdGhlIE5vZGUuanNcbiAqIGBFdmVudEVtaXR0ZXJgIGludGVyZmFjZS5cbiAqXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwdWJsaWNcbiAqL1xuZnVuY3Rpb24gRXZlbnRFbWl0dGVyKCkge1xuICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gIHRoaXMuX2V2ZW50c0NvdW50ID0gMDtcbn1cblxuLyoqXG4gKiBSZXR1cm4gYW4gYXJyYXkgbGlzdGluZyB0aGUgZXZlbnRzIGZvciB3aGljaCB0aGUgZW1pdHRlciBoYXMgcmVnaXN0ZXJlZFxuICogbGlzdGVuZXJzLlxuICpcbiAqIEByZXR1cm5zIHtBcnJheX1cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5ldmVudE5hbWVzID0gZnVuY3Rpb24gZXZlbnROYW1lcygpIHtcbiAgdmFyIG5hbWVzID0gW11cbiAgICAsIGV2ZW50c1xuICAgICwgbmFtZTtcblxuICBpZiAodGhpcy5fZXZlbnRzQ291bnQgPT09IDApIHJldHVybiBuYW1lcztcblxuICBmb3IgKG5hbWUgaW4gKGV2ZW50cyA9IHRoaXMuX2V2ZW50cykpIHtcbiAgICBpZiAoaGFzLmNhbGwoZXZlbnRzLCBuYW1lKSkgbmFtZXMucHVzaChwcmVmaXggPyBuYW1lLnNsaWNlKDEpIDogbmFtZSk7XG4gIH1cblxuICBpZiAoT2JqZWN0LmdldE93blByb3BlcnR5U3ltYm9scykge1xuICAgIHJldHVybiBuYW1lcy5jb25jYXQoT2JqZWN0LmdldE93blByb3BlcnR5U3ltYm9scyhldmVudHMpKTtcbiAgfVxuXG4gIHJldHVybiBuYW1lcztcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBsaXN0ZW5lcnMgcmVnaXN0ZXJlZCBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7QXJyYXl9IFRoZSByZWdpc3RlcmVkIGxpc3RlbmVycy5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5saXN0ZW5lcnMgPSBmdW5jdGlvbiBsaXN0ZW5lcnMoZXZlbnQpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnRcbiAgICAsIGhhbmRsZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKCFoYW5kbGVycykgcmV0dXJuIFtdO1xuICBpZiAoaGFuZGxlcnMuZm4pIHJldHVybiBbaGFuZGxlcnMuZm5dO1xuXG4gIGZvciAodmFyIGkgPSAwLCBsID0gaGFuZGxlcnMubGVuZ3RoLCBlZSA9IG5ldyBBcnJheShsKTsgaSA8IGw7IGkrKykge1xuICAgIGVlW2ldID0gaGFuZGxlcnNbaV0uZm47XG4gIH1cblxuICByZXR1cm4gZWU7XG59O1xuXG4vKipcbiAqIFJldHVybiB0aGUgbnVtYmVyIG9mIGxpc3RlbmVycyBsaXN0ZW5pbmcgdG8gYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7TnVtYmVyfSBUaGUgbnVtYmVyIG9mIGxpc3RlbmVycy5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5saXN0ZW5lckNvdW50ID0gZnVuY3Rpb24gbGlzdGVuZXJDb3VudChldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKCFsaXN0ZW5lcnMpIHJldHVybiAwO1xuICBpZiAobGlzdGVuZXJzLmZuKSByZXR1cm4gMTtcbiAgcmV0dXJuIGxpc3RlbmVycy5sZW5ndGg7XG59O1xuXG4vKipcbiAqIENhbGxzIGVhY2ggb2YgdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtCb29sZWFufSBgdHJ1ZWAgaWYgdGhlIGV2ZW50IGhhZCBsaXN0ZW5lcnMsIGVsc2UgYGZhbHNlYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5lbWl0ID0gZnVuY3Rpb24gZW1pdChldmVudCwgYTEsIGEyLCBhMywgYTQsIGE1KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghdGhpcy5fZXZlbnRzW2V2dF0pIHJldHVybiBmYWxzZTtcblxuICB2YXIgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF1cbiAgICAsIGxlbiA9IGFyZ3VtZW50cy5sZW5ndGhcbiAgICAsIGFyZ3NcbiAgICAsIGk7XG5cbiAgaWYgKGxpc3RlbmVycy5mbikge1xuICAgIGlmIChsaXN0ZW5lcnMub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgc3dpdGNoIChsZW4pIHtcbiAgICAgIGNhc2UgMTogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgMjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSksIHRydWU7XG4gICAgICBjYXNlIDM6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyKSwgdHJ1ZTtcbiAgICAgIGNhc2UgNDogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzKSwgdHJ1ZTtcbiAgICAgIGNhc2UgNTogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCksIHRydWU7XG4gICAgICBjYXNlIDY6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMywgYTQsIGE1KSwgdHJ1ZTtcbiAgICB9XG5cbiAgICBmb3IgKGkgPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGkgPCBsZW47IGkrKykge1xuICAgICAgYXJnc1tpIC0gMV0gPSBhcmd1bWVudHNbaV07XG4gICAgfVxuXG4gICAgbGlzdGVuZXJzLmZuLmFwcGx5KGxpc3RlbmVycy5jb250ZXh0LCBhcmdzKTtcbiAgfSBlbHNlIHtcbiAgICB2YXIgbGVuZ3RoID0gbGlzdGVuZXJzLmxlbmd0aFxuICAgICAgLCBqO1xuXG4gICAgZm9yIChpID0gMDsgaSA8IGxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAobGlzdGVuZXJzW2ldLm9uY2UpIHRoaXMucmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGxpc3RlbmVyc1tpXS5mbiwgdW5kZWZpbmVkLCB0cnVlKTtcblxuICAgICAgc3dpdGNoIChsZW4pIHtcbiAgICAgICAgY2FzZSAxOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCk7IGJyZWFrO1xuICAgICAgICBjYXNlIDI6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSk7IGJyZWFrO1xuICAgICAgICBjYXNlIDM6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIpOyBicmVhaztcbiAgICAgICAgY2FzZSA0OiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEsIGEyLCBhMyk7IGJyZWFrO1xuICAgICAgICBkZWZhdWx0OlxuICAgICAgICAgIGlmICghYXJncykgZm9yIChqID0gMSwgYXJncyA9IG5ldyBBcnJheShsZW4gLTEpOyBqIDwgbGVuOyBqKyspIHtcbiAgICAgICAgICAgIGFyZ3NbaiAtIDFdID0gYXJndW1lbnRzW2pdO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIGxpc3RlbmVyc1tpXS5mbi5hcHBseShsaXN0ZW5lcnNbaV0uY29udGV4dCwgYXJncyk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcmV0dXJuIHRydWU7XG59O1xuXG4vKipcbiAqIEFkZCBhIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gW2NvbnRleHQ9dGhpc10gVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uID0gZnVuY3Rpb24gb24oZXZlbnQsIGZuLCBjb250ZXh0KSB7XG4gIHJldHVybiBhZGRMaXN0ZW5lcih0aGlzLCBldmVudCwgZm4sIGNvbnRleHQsIGZhbHNlKTtcbn07XG5cbi8qKlxuICogQWRkIGEgb25lLXRpbWUgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub25jZSA9IGZ1bmN0aW9uIG9uY2UoZXZlbnQsIGZuLCBjb250ZXh0KSB7XG4gIHJldHVybiBhZGRMaXN0ZW5lcih0aGlzLCBldmVudCwgZm4sIGNvbnRleHQsIHRydWUpO1xufTtcblxuLyoqXG4gKiBSZW1vdmUgdGhlIGxpc3RlbmVycyBvZiBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIE9ubHkgcmVtb3ZlIHRoZSBsaXN0ZW5lcnMgdGhhdCBtYXRjaCB0aGlzIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IE9ubHkgcmVtb3ZlIHRoZSBsaXN0ZW5lcnMgdGhhdCBoYXZlIHRoaXMgY29udGV4dC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBPbmx5IHJlbW92ZSBvbmUtdGltZSBsaXN0ZW5lcnMuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXIgPSBmdW5jdGlvbiByZW1vdmVMaXN0ZW5lcihldmVudCwgZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIHRoaXM7XG4gIGlmICghZm4pIHtcbiAgICBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gICAgcmV0dXJuIHRoaXM7XG4gIH1cblxuICB2YXIgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKGxpc3RlbmVycy5mbikge1xuICAgIGlmIChcbiAgICAgIGxpc3RlbmVycy5mbiA9PT0gZm4gJiZcbiAgICAgICghb25jZSB8fCBsaXN0ZW5lcnMub25jZSkgJiZcbiAgICAgICghY29udGV4dCB8fCBsaXN0ZW5lcnMuY29udGV4dCA9PT0gY29udGV4dClcbiAgICApIHtcbiAgICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICB9XG4gIH0gZWxzZSB7XG4gICAgZm9yICh2YXIgaSA9IDAsIGV2ZW50cyA9IFtdLCBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChcbiAgICAgICAgbGlzdGVuZXJzW2ldLmZuICE9PSBmbiB8fFxuICAgICAgICAob25jZSAmJiAhbGlzdGVuZXJzW2ldLm9uY2UpIHx8XG4gICAgICAgIChjb250ZXh0ICYmIGxpc3RlbmVyc1tpXS5jb250ZXh0ICE9PSBjb250ZXh0KVxuICAgICAgKSB7XG4gICAgICAgIGV2ZW50cy5wdXNoKGxpc3RlbmVyc1tpXSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy9cbiAgICAvLyBSZXNldCB0aGUgYXJyYXksIG9yIHJlbW92ZSBpdCBjb21wbGV0ZWx5IGlmIHdlIGhhdmUgbm8gbW9yZSBsaXN0ZW5lcnMuXG4gICAgLy9cbiAgICBpZiAoZXZlbnRzLmxlbmd0aCkgdGhpcy5fZXZlbnRzW2V2dF0gPSBldmVudHMubGVuZ3RoID09PSAxID8gZXZlbnRzWzBdIDogZXZlbnRzO1xuICAgIGVsc2UgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vKipcbiAqIFJlbW92ZSBhbGwgbGlzdGVuZXJzLCBvciB0aG9zZSBvZiB0aGUgc3BlY2lmaWVkIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBbZXZlbnRdIFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUFsbExpc3RlbmVycyA9IGZ1bmN0aW9uIHJlbW92ZUFsbExpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0O1xuXG4gIGlmIChldmVudCkge1xuICAgIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG4gICAgaWYgKHRoaXMuX2V2ZW50c1tldnRdKSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH0gZWxzZSB7XG4gICAgdGhpcy5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICAgIHRoaXMuX2V2ZW50c0NvdW50ID0gMDtcbiAgfVxuXG4gIHJldHVybiB0aGlzO1xufTtcblxuLy9cbi8vIEFsaWFzIG1ldGhvZHMgbmFtZXMgYmVjYXVzZSBwZW9wbGUgcm9sbCBsaWtlIHRoYXQuXG4vL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vZmYgPSBFdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUxpc3RlbmVyO1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5hZGRMaXN0ZW5lciA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUub247XG5cbi8vXG4vLyBFeHBvc2UgdGhlIHByZWZpeC5cbi8vXG5FdmVudEVtaXR0ZXIucHJlZml4ZWQgPSBwcmVmaXg7XG5cbi8vXG4vLyBBbGxvdyBgRXZlbnRFbWl0dGVyYCB0byBiZSBpbXBvcnRlZCBhcyBtb2R1bGUgbmFtZXNwYWNlLlxuLy9cbkV2ZW50RW1pdHRlci5FdmVudEVtaXR0ZXIgPSBFdmVudEVtaXR0ZXI7XG5cbi8vXG4vLyBFeHBvc2UgdGhlIG1vZHVsZS5cbi8vXG5pZiAoJ3VuZGVmaW5lZCcgIT09IHR5cGVvZiBtb2R1bGUpIHtcbiAgbW9kdWxlLmV4cG9ydHMgPSBFdmVudEVtaXR0ZXI7XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgQXVkaW9TeXN0ZW0gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IExhYlNjZW5lIH0gZnJvbSAnLi9zY2VuZXMvTGFiU2NlbmUnO1xuaW1wb3J0IHsgVGlzc3VlU2ltdWxhdGlvbiB9IGZyb20gJy4vc2ltdWxhdGlvbic7XG5pbXBvcnQgdHlwZSB7IEdhbWVIYW5kbGUsIFRvb2xJZCB9IGZyb20gJy4vdHlwZXMnO1xuaW1wb3J0IHsgSHVkQ29udHJvbGxlciB9IGZyb20gJy4vdWknO1xuXG5hc3luYyBmdW5jdGlvbiBib290KCk6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZG9jdW1lbnQuZm9udHMgJiYgZG9jdW1lbnQuZm9udHMucmVhZHkpIHtcbiAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgfVxuXG4gIGNvbnN0IGF1ZGlvID0gbmV3IEF1ZGlvU3lzdGVtKCk7XG4gIHZvaWQgYXVkaW8ucHJlbG9hZCgpO1xuXG4gIGNvbnN0IHNpbSA9IG5ldyBUaXNzdWVTaW11bGF0aW9uKCk7XG4gIHNpbS5vbignc2Z4JywgKG5hbWUpID0+IGF1ZGlvLnBsYXkobmFtZSkpO1xuXG4gIGNvbnN0IGh1ZCA9IG5ldyBIdWRDb250cm9sbGVyKHNpbSwgYXVkaW8pO1xuXG4gIGNvbnN0IGdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoe1xuICAgIHR5cGU6IFBoYXNlci5BVVRPLFxuICAgIHBhcmVudDogJ2dhbWUtY29udGFpbmVyJyxcbiAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMDYxMjE3JyxcbiAgICBzY2FsZToge1xuICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgIGF1dG9DZW50ZXI6IFBoYXNlci5TY2FsZS5OT19DRU5URVIsXG4gICAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGgsXG4gICAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICB9LFxuICAgIHJlbmRlcjoge1xuICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgICAgbWlwbWFwRmlsdGVyOiAnTElORUFSX01JUE1BUF9MSU5FQVInLFxuICAgIH0sXG4gICAgc2NlbmU6IFtMYWJTY2VuZV0sXG4gIH0pO1xuXG4gIC8vIFBhc3Mgc2ltdWxhdGlvbiBpbnN0YW5jZSBpbnRvIExhYlNjZW5lIGNsZWFubHkgb25jZSBib290ZWRcbiAgZ2FtZS5zY2VuZS5zdGFydCgnTGFiU2NlbmUnLCB7XG4gICAgc2ltLFxuICAgIG9uUmVhZHk6ICgpID0+IHtcbiAgICAgIGh1ZC5tYXJrU2NlbmVSZWFkeSgpO1xuICAgICAgc2ltLmVtaXRIdWQoKTtcbiAgICB9LFxuICB9KTtcblxuICAvLyBGaXJzdC1nZXN0dXJlIGF1ZGlvIHVubG9jayBvbiBjYW52YXMvZG9jdW1lbnRcbiAgY29uc3QgdW5sb2NrT25jZSA9ICgpOiB2b2lkID0+IHtcbiAgICBhdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHdpbmRvdy5yZW1vdmVFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIHVubG9ja09uY2UpO1xuICAgIHdpbmRvdy5yZW1vdmVFdmVudExpc3RlbmVyKCdrZXlkb3duJywgdW5sb2NrT25jZSk7XG4gIH07XG4gIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIHVubG9ja09uY2UsIHsgcGFzc2l2ZTogdHJ1ZSB9KTtcbiAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCB1bmxvY2tPbmNlLCB7IHBhc3NpdmU6IHRydWUgfSk7XG5cbiAgLy8gS2V5Ym9hcmQgc2hvcnRjdXRzXG4gIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGU6IEtleWJvYXJkRXZlbnQpID0+IHtcbiAgICBpZiAoZS5yZXBlYXQpIHJldHVybjtcbiAgICBpZiAoZS5rZXkgPT09ICcxJykgc2ltLnNlbGVjdFRvb2woJ3JlcGFpcicpO1xuICAgIGVsc2UgaWYgKGUua2V5ID09PSAnMicpIHNpbS5zZWxlY3RUb29sKCdhdXRvcGhhZ3knKTtcbiAgICBlbHNlIGlmIChlLmtleSA9PT0gJzMnKSBzaW0uc2VsZWN0VG9vbCgnc2Vub2x5dGljJyk7XG4gICAgZWxzZSBpZiAoZS5rZXkgPT09ICc0Jykgc2ltLnNlbGVjdFRvb2woJ2J1cnN0Jyk7XG4gICAgZWxzZSBpZiAoZS5jb2RlID09PSAnU3BhY2UnKSB7XG4gICAgICBpZiAoc2ltLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgc2ltLnRvZ2dsZVBhdXNlKCk7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ2YnIHx8IGUua2V5ID09PSAnRicpIHtcbiAgICAgIHNpbS50b2dnbGVTcGVlZCgpO1xuICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdtJyB8fCBlLmtleSA9PT0gJ00nKSB7XG4gICAgICBhdWRpby50b2dnbGVNdXRlKCk7XG4gICAgfVxuICB9KTtcblxuICAvLyBIYW5kbGUgV2ViR0wgY29udGV4dCBsb3NzIGdyYWNlZnVsbHlcbiAgZ2FtZS5jYW52YXM/LmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZXYpID0+IHtcbiAgICBldi5wcmV2ZW50RGVmYXVsdCgpO1xuICAgIHNpbS5zZXRQYXVzZWQodHJ1ZSk7XG4gIH0pO1xuXG4gIC8vIEV4cG9zZSBkZXRlcm1pbmlzdGljIHdpbmRvdy5nYW1lIGRlYnVnICYgcGxheXRlc3QgaGFuZGxlXG4gIGNvbnN0IGhhbmRsZTogR2FtZUhhbmRsZSA9IHtcbiAgICBnZXQgc3RhdGUoKSB7XG4gICAgICBjb25zdCBzbmFwID0gc2ltLmdldFNuYXBzaG90KCk7XG4gICAgICByZXR1cm4ge1xuICAgICAgICBzY3JlZW46IHNuYXAuc2NyZWVuLFxuICAgICAgICBzY29yZTogc25hcC5zY29yZSxcbiAgICAgICAgbGl2ZXM6IHNuYXAuc3RhYmlsaXR5LFxuICAgICAgICBkZWNhZGU6IHNuYXAuZGVjYWRlLFxuICAgICAgICBhZ2U6IHNuYXAuYWdlLFxuICAgICAgICBlbmVyZ3k6IHNuYXAuZW5lcmd5LFxuICAgICAgICBzdGFiaWxpdHk6IHNuYXAuc3RhYmlsaXR5LFxuICAgICAgICBoZWFsdGh5Q291bnQ6IHNuYXAuaGVhbHRoeUNvdW50LFxuICAgICAgICBzZW5lc2NlbnRDb3VudDogc25hcC5zZW5lc2NlbnRDb3VudCxcbiAgICAgICAgcm9ndWVDb3VudDogc25hcC5yb2d1ZUNvdW50LFxuICAgICAgICBwcm9iZUNvdW50OiBzbmFwLnByb2JlQ291bnQsXG4gICAgICAgIHNlbGVjdGVkVG9vbDogc25hcC5zZWxlY3RlZFRvb2wsXG4gICAgICAgIHBhdXNlZDogc25hcC5wYXVzZWQsXG4gICAgICAgIHBsYXllcjogeyB4OiBNYXRoLnJvdW5kKHdpbmRvdy5pbm5lcldpZHRoICogMC41KSwgeTogTWF0aC5yb3VuZCh3aW5kb3cuaW5uZXJIZWlnaHQgKiAwLjUpIH0sXG4gICAgICB9O1xuICAgIH0sXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcik6IHZvaWQge1xuICAgICAgY29uc3Qgc3RlcFNpemUgPSAxIC8gNjA7XG4gICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc2Vjb25kcyAvIHN0ZXBTaXplKSk7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgc2ltLnN0ZXAoc3RlcFNpemUpO1xuICAgICAgfVxuICAgICAgc2ltLmVtaXRIdWQoKTtcbiAgICB9LFxuICAgIHBhdXNlKCk6IHZvaWQge1xuICAgICAgc2ltLnNldFBhdXNlZCh0cnVlKTtcbiAgICB9LFxuICAgIHJlc3VtZSgpOiB2b2lkIHtcbiAgICAgIHNpbS5zZXRQYXVzZWQoZmFsc2UpO1xuICAgIH0sXG4gICAgc3RhcnQoKTogdm9pZCB7XG4gICAgICBzaW0uc3RhcnROZXdSdW4oKTtcbiAgICB9LFxuICAgIHJlc3RhcnQoKTogdm9pZCB7XG4gICAgICBzaW0uc3RhcnROZXdSdW4oKTtcbiAgICB9LFxuICAgIHNlbGVjdFRvb2wodG9vbDogVG9vbElkKTogdm9pZCB7XG4gICAgICBzaW0uc2VsZWN0VG9vbCh0b29sKTtcbiAgICB9LFxuICAgIHVzZVRvb2xBdENlbGwoY2VsbElkOiBudW1iZXIpOiBib29sZWFuIHtcbiAgICAgIHJldHVybiBzaW0udXNlVG9vbEF0Q2VsbChjZWxsSWQpO1xuICAgIH0sXG4gICAgdHJpZ2dlckRlY2FkZUVuZCgpOiB2b2lkIHtcbiAgICAgIHNpbS5jb21wbGV0ZURlY2FkZSgpO1xuICAgIH0sXG4gIH07XG5cbiAgd2luZG93LmdhbWUgPSBoYW5kbGU7XG59XG5cbnZvaWQgYm9vdCgpO1xuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IHR5cGUgU2Z4TmFtZSA9XG4gIHwgJ3JlcGFpcidcbiAgfCAnYXV0b3BoYWd5J1xuICB8ICdzZW5vbHl0aWMnXG4gIHwgJ2J1cnN0J1xuICB8ICdyb2d1ZUFsZXJ0J1xuICB8ICdwcm9iZVphcCdcbiAgfCAnZGVjYWRlJ1xuICB8ICdjbGljayc7XG5cbmV4cG9ydCBjbGFzcyBBdWRpb1N5c3RlbSB7XG4gIHByaXZhdGUgbWFuYWdlcjogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLm1hbmFnZXIgPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzQsXG4gICAgICBzZnhWb2x1bWU6IDAuNzIsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ3RlbG9tZXJlX2Nsb2Nrd29ya19tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDQ1LFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIGFzeW5jIHByZWxvYWQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKHRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCB0aGlzLm1hbmFnZXIubG9hZCh7XG4gICAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby9iZ21fY2xvY2t3b3JrLm1wMycsXG4gICAgICAgIHJlcGFpcjogJ2Fzc2V0cy9hdWRpby9zZnhfcmVwYWlyLndhdicsXG4gICAgICAgIGF1dG9waGFneTogJ2Fzc2V0cy9hdWRpby9zZnhfYXV0b3BoYWd5LndhdicsXG4gICAgICAgIHNlbm9seXRpYzogJ2Fzc2V0cy9hdWRpby9zZnhfc2Vub2x5dGljLndhdicsXG4gICAgICAgIGJ1cnN0OiAnYXNzZXRzL2F1ZGlvL3NmeF9idXJzdC53YXYnLFxuICAgICAgICByb2d1ZUFsZXJ0OiAnYXNzZXRzL2F1ZGlvL3NmeF9yb2d1ZV9hbGVydC53YXYnLFxuICAgICAgICBwcm9iZVphcDogJ2Fzc2V0cy9hdWRpby9zZnhfcHJvYmVfemFwLndhdicsXG4gICAgICAgIGRlY2FkZTogJ2Fzc2V0cy9hdWRpby9zZnhfZGVjYWRlLndhdicsXG4gICAgICAgIGNsaWNrOiAnYXNzZXRzL2F1ZGlvL3NmeF9jbGljay53YXYnLFxuICAgICAgfSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBBdWRpbyBkZWNvZGUgbWF5IGZhaWwgaW4gaGVhZGxlc3MgZW52aXJvbm1lbnRzIHdpdGhvdXQgYXVkaW8gZGV2aWNlOyBzdGF5IHNpbGVudCBzYWZlbHkuXG4gICAgfVxuICB9XG5cbiAgcHVibGljIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMubWFuYWdlci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiA2MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHBsYXkobmFtZTogU2Z4TmFtZSwgb3B0cz86IHsgdm9sdW1lPzogbnVtYmVyOyBqaXR0ZXI/OiBudW1iZXIgfSk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KG5hbWUsIHtcbiAgICAgIHZvbHVtZTogb3B0cz8udm9sdW1lID8/IDAuODUsXG4gICAgICBqaXR0ZXI6IG9wdHM/LmppdHRlciA/PyAwLjA2LFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubWFuYWdlci50b2dnbGVNdXRlKCk7XG4gIH1cblxuICBwdWJsaWMgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tYW5hZ2VyLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIHB1YmxpYyBkaXNwb3NlKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci5kaXNwb3NlKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBDT05GSUcgfSBmcm9tICcuLi9jb25maWcnO1xuaW1wb3J0IHR5cGUgeyBUaXNzdWVTaW11bGF0aW9uIH0gZnJvbSAnLi4vc2ltdWxhdGlvbic7XG5pbXBvcnQgdHlwZSB7IFZmeEV2ZW50IH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgU2hvY2t3YXZlIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIG1heFJhZGl1czogbnVtYmVyO1xuICBhZ2U6IG51bWJlcjtcbiAgZHVyYXRpb246IG51bWJlcjtcbiAgY29sb3I6IG51bWJlcjtcbiAgbGluZVdpZHRoOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBQcm9iZUxhc2VyIHtcbiAgZnJvbVg6IG51bWJlcjtcbiAgZnJvbVk6IG51bWJlcjtcbiAgdG9YOiBudW1iZXI7XG4gIHRvWTogbnVtYmVyO1xuICBhZ2U6IG51bWJlcjtcbiAgZHVyYXRpb246IG51bWJlcjtcbn1cblxuZXhwb3J0IGNsYXNzIExhYlNjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHJpdmF0ZSBzaW0hOiBUaXNzdWVTaW11bGF0aW9uO1xuICBwcml2YXRlIG9uUmVhZHlDYWxsYmFjaz86ICgpID0+IHZvaWQ7XG5cbiAgcHJpdmF0ZSBiYWNrZHJvcCE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBjb25kdWl0R2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGF1cmFHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgdGVsb21lcmVHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgdmZ4R2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuXG4gIHByaXZhdGUgY2VsbFNwcml0ZXM6IFBoYXNlci5HYW1lT2JqZWN0cy5TcHJpdGVbXSA9IFtdO1xuICBwcml2YXRlIHByb2JlU3ByaXRlczogTWFwPG51bWJlciwgUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlPiA9IG5ldyBNYXAoKTtcblxuICBwcml2YXRlIGNlbGxQb3NpdGlvbnM6IEFycmF5PHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfT4gPSBbXTtcbiAgcHJpdmF0ZSBjZW50ZXJYID0gNjQwO1xuICBwcml2YXRlIGNlbnRlclkgPSAzNjA7XG4gIHByaXZhdGUgaGV4U2l6ZSA9IDM2O1xuICBwcml2YXRlIGxhdHRpY2VSYWRpdXNQeCA9IDIyMDtcblxuICBwcml2YXRlIGhvdmVyZWRDZWxsSWQ6IG51bWJlciB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGlzUG9pbnRlckRvd24gPSBmYWxzZTtcbiAgcHJpdmF0ZSBsYXN0RHJhZ2dlZENlbGxJZDogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG5cbiAgcHJpdmF0ZSBzaG9ja3dhdmVzOiBTaG9ja3dhdmVbXSA9IFtdO1xuICBwcml2YXRlIGxhc2VyczogUHJvYmVMYXNlcltdID0gW107XG4gIHByaXZhdGUgZGl2aXNpb25QdWxzZUFnZSA9IC0xO1xuICBwcml2YXRlIGVsYXBzZWRWaXN1YWwgPSAwO1xuXG4gIHByaXZhdGUgYm91bmRPblZmeCE6IChldjogVmZ4RXZlbnQpID0+IHZvaWQ7XG4gIHByaXZhdGUgYm91bmRPblJlc2l6ZSE6IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4gdm9pZDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcih7IGtleTogJ0xhYlNjZW5lJyB9KTtcbiAgfVxuXG4gIHB1YmxpYyBpbml0KGRhdGE6IHsgc2ltOiBUaXNzdWVTaW11bGF0aW9uOyBvblJlYWR5PzogKCkgPT4gdm9pZCB9KTogdm9pZCB7XG4gICAgdGhpcy5zaW0gPSBkYXRhLnNpbTtcbiAgICB0aGlzLm9uUmVhZHlDYWxsYmFjayA9IGRhdGEub25SZWFkeTtcbiAgICB0aGlzLmNlbGxTcHJpdGVzID0gW107XG4gICAgdGhpcy5wcm9iZVNwcml0ZXMgPSBuZXcgTWFwKCk7XG4gICAgdGhpcy5zaG9ja3dhdmVzID0gW107XG4gICAgdGhpcy5sYXNlcnMgPSBbXTtcbiAgICB0aGlzLmhvdmVyZWRDZWxsSWQgPSBudWxsO1xuICAgIHRoaXMuaXNQb2ludGVyRG93biA9IGZhbHNlO1xuICAgIHRoaXMubGFzdERyYWdnZWRDZWxsSWQgPSBudWxsO1xuICB9XG5cbiAgcHVibGljIHByZWxvYWQoKTogdm9pZCB7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdsYWJfYmFja2Ryb3AnLCAnYXNzZXRzL2JhY2tncm91bmRzL2xhYl9iYWNrZHJvcC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuc3ByaXRlc2hlZXQoJ2NlbGxfc3RhdGVzJywgJ2Fzc2V0cy9zcHJpdGVzL2NlbGxfc3RhdGVzXzR4MS5wbmcnLCB7XG4gICAgICBmcmFtZVdpZHRoOiA1MTIsXG4gICAgICBmcmFtZUhlaWdodDogNTEyLFxuICAgIH0pO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnbWljcm9fcHJvYmUnLCAnYXNzZXRzL3Nwcml0ZXMvbWljcm9fcHJvYmUucG5nJyk7XG4gIH1cblxuICBwdWJsaWMgY3JlYXRlKCk6IHZvaWQge1xuICAgIHRoaXMuYmFja2Ryb3AgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnbGFiX2JhY2tkcm9wJykuc2V0T3JpZ2luKDAuNSkuc2V0RGVwdGgoMCk7XG4gICAgdGhpcy5jb25kdWl0R2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgxKTtcbiAgICB0aGlzLmF1cmFHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDIpO1xuXG4gICAgLy8gQ3JlYXRlIDM3IGNlbGwgc3ByaXRlc1xuICAgIHRoaXMuY2VsbFNwcml0ZXMgPSB0aGlzLnNpbS5jZWxscy5tYXAoKGNlbGwpID0+IHtcbiAgICAgIGNvbnN0IHNwID0gdGhpcy5hZGQuc3ByaXRlKDAsIDAsICdjZWxsX3N0YXRlcycsIDApO1xuICAgICAgc3Auc2V0T3JpZ2luKDAuNSk7XG4gICAgICBzcC5zZXREZXB0aCgzKTtcbiAgICAgIHNwLnNldERhdGEoJ2NlbGxJZCcsIGNlbGwuaWQpO1xuICAgICAgcmV0dXJuIHNwO1xuICAgIH0pO1xuXG4gICAgdGhpcy50ZWxvbWVyZUdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNCk7XG4gICAgdGhpcy52ZnhHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDYpO1xuXG4gICAgLy8gSW5wdXQgaGFuZGxlcnMgZm9yIGRpcmVjdCBjbGljayAmIGRyYWcgcGFpbnRpbmdcbiAgICB0aGlzLmlucHV0Lm9uKCdwb2ludGVybW92ZScsIChwb2ludGVyOiBQaGFzZXIuSW5wdXQuUG9pbnRlcikgPT4ge1xuICAgICAgY29uc3QgaGl0SWQgPSB0aGlzLmZpbmROZWFyZXN0Q2VsbChwb2ludGVyLngsIHBvaW50ZXIueSk7XG4gICAgICB0aGlzLmhvdmVyZWRDZWxsSWQgPSBoaXRJZDtcbiAgICAgIGlmICh0aGlzLmlzUG9pbnRlckRvd24gJiYgaGl0SWQgIT09IG51bGwgJiYgaGl0SWQgIT09IHRoaXMubGFzdERyYWdnZWRDZWxsSWQpIHtcbiAgICAgICAgaWYgKHRoaXMuc2ltLnNlbGVjdGVkVG9vbCA9PT0gJ3JlcGFpcicgfHwgdGhpcy5zaW0uc2VsZWN0ZWRUb29sID09PSAnYXV0b3BoYWd5Jykge1xuICAgICAgICAgIHRoaXMubGFzdERyYWdnZWRDZWxsSWQgPSBoaXRJZDtcbiAgICAgICAgICB0aGlzLnNpbS51c2VUb29sQXRDZWxsKGhpdElkKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcmRvd24nLCAocG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgIHRoaXMuaXNQb2ludGVyRG93biA9IHRydWU7XG4gICAgICBjb25zdCBoaXRJZCA9IHRoaXMuZmluZE5lYXJlc3RDZWxsKHBvaW50ZXIueCwgcG9pbnRlci55KTtcbiAgICAgIHRoaXMuaG92ZXJlZENlbGxJZCA9IGhpdElkO1xuICAgICAgdGhpcy5sYXN0RHJhZ2dlZENlbGxJZCA9IGhpdElkO1xuICAgICAgaWYgKGhpdElkICE9PSBudWxsKSB7XG4gICAgICAgIHRoaXMuc2ltLnVzZVRvb2xBdENlbGwoaGl0SWQpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcnVwJywgKCkgPT4ge1xuICAgICAgdGhpcy5pc1BvaW50ZXJEb3duID0gZmFsc2U7XG4gICAgICB0aGlzLmxhc3REcmFnZ2VkQ2VsbElkID0gbnVsbDtcbiAgICB9KTtcblxuICAgIHRoaXMuYm91bmRPblZmeCA9IChldjogVmZ4RXZlbnQpID0+IHRoaXMuaGFuZGxlVmZ4KGV2KTtcbiAgICB0aGlzLnNpbS5vbigndmZ4JywgdGhpcy5ib3VuZE9uVmZ4KTtcblxuICAgIHRoaXMuYm91bmRPblJlc2l6ZSA9IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4ge1xuICAgICAgdGhpcy5sYXlvdXQoZ2FtZVNpemUud2lkdGgsIGdhbWVTaXplLmhlaWdodCk7XG4gICAgfTtcbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCB0aGlzLmJvdW5kT25SZXNpemUpO1xuXG4gICAgdGhpcy5ldmVudHMub25jZShQaGFzZXIuU2NlbmVzLkV2ZW50cy5TSFVURE9XTiwgKCkgPT4ge1xuICAgICAgdGhpcy5zaW0ub2ZmKCd2ZngnLCB0aGlzLmJvdW5kT25WZngpO1xuICAgICAgdGhpcy5zY2FsZS5vZmYoJ3Jlc2l6ZScsIHRoaXMuYm91bmRPblJlc2l6ZSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmxheW91dCh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCk7XG5cbiAgICBpZiAodGhpcy5vblJlYWR5Q2FsbGJhY2spIHtcbiAgICAgIHRoaXMub25SZWFkeUNhbGxiYWNrKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBsYXlvdXQod2lkdGg6IG51bWJlciwgaGVpZ2h0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCB3ID0gTWF0aC5tYXgoMzIwLCB3aWR0aCk7XG4gICAgY29uc3QgaCA9IE1hdGgubWF4KDI0MCwgaGVpZ2h0KTtcblxuICAgIC8vIENvdmVyIHZpZXdwb3J0IHdpdGggYmFja2Ryb3BcbiAgICB0aGlzLmJhY2tkcm9wLnNldFBvc2l0aW9uKHcgKiAwLjUsIGggKiAwLjUpO1xuICAgIGNvbnN0IGJnU2NhbGUgPSBNYXRoLm1heCh3IC8gdGhpcy5iYWNrZHJvcC53aWR0aCwgaCAvIHRoaXMuYmFja2Ryb3AuaGVpZ2h0KTtcbiAgICB0aGlzLmJhY2tkcm9wLnNldFNjYWxlKGJnU2NhbGUpO1xuXG4gICAgLy8gUmVzZXJ2ZSBzYWZlIHRvcCAmIGJvdHRvbSBtYXJnaW5zIGZvciBIVUQgKyBUb29sYmVsdFxuICAgIGNvbnN0IHRvcFJlc2VydmUgPSBoIDwgNDYwID8gNTggOiA3ODtcbiAgICBjb25zdCBib3R0b21SZXNlcnZlID0gaCA8IDQ2MCA/IDY2IDogMTA0O1xuICAgIGNvbnN0IGF2YWlsSCA9IE1hdGgubWF4KDE4MCwgaCAtIHRvcFJlc2VydmUgLSBib3R0b21SZXNlcnZlKTtcbiAgICBjb25zdCBhdmFpbFcgPSBNYXRoLm1heCgyNDAsIHcgLSA0MCk7XG5cbiAgICB0aGlzLmNlbnRlclggPSB3ICogMC41O1xuICAgIHRoaXMuY2VudGVyWSA9IHRvcFJlc2VydmUgKyBhdmFpbEggKiAwLjU7XG5cbiAgICAvLyA3IGhleCBjb2x1bW5zL3Jvd3Mgc3BhbiBhY3Jvc3MgZGlhbWV0ZXIgKHJhZGl1cyAzKVxuICAgIGNvbnN0IG1heEhleEJ5SCA9IGF2YWlsSCAvIDEyLjI7XG4gICAgY29uc3QgbWF4SGV4QnlXID0gYXZhaWxXIC8gMTMuNDtcbiAgICB0aGlzLmhleFNpemUgPSBQaGFzZXIuTWF0aC5DbGFtcChNYXRoLm1pbihtYXhIZXhCeUgsIG1heEhleEJ5VyksIDE4LCA0Nik7XG4gICAgdGhpcy5sYXR0aWNlUmFkaXVzUHggPSB0aGlzLmhleFNpemUgKiAoQ09ORklHLkhFWF9SQURJVVMgKiAxLjg1ICsgMC44KTtcblxuICAgIC8vIFBvaW50eS10b3AgYXhpYWwgaGV4IC0+IHBpeGVsIHBvc2l0aW9uc1xuICAgIGNvbnN0IHNwYWNpbmcgPSB0aGlzLmhleFNpemUgKiAxLjA2O1xuICAgIHRoaXMuY2VsbFBvc2l0aW9ucyA9IHRoaXMuc2ltLmNlbGxzLm1hcCgoYykgPT4ge1xuICAgICAgY29uc3QgeCA9IHRoaXMuY2VudGVyWCArIHNwYWNpbmcgKiBNYXRoLnNxcnQoMykgKiAoYy5xICsgYy5yIC8gMik7XG4gICAgICBjb25zdCB5ID0gdGhpcy5jZW50ZXJZICsgc3BhY2luZyAqIDEuNSAqIGMucjtcbiAgICAgIHJldHVybiB7IHgsIHkgfTtcbiAgICB9KTtcblxuICAgIC8vIENlbGwgYm9keSBpbnNpZGUgNTEyeDUxMiBmcmFtZSBpcyB+MjM2cHggZGlhbWV0ZXJcbiAgICBjb25zdCB0YXJnZXRCb2R5RGlhbWV0ZXIgPSB0aGlzLmhleFNpemUgKiAxLjQ2O1xuICAgIGNvbnN0IGJhc2VDZWxsU2NhbGUgPSB0YXJnZXRCb2R5RGlhbWV0ZXIgLyAyMzY7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLmNlbGxTcHJpdGVzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBwb3MgPSB0aGlzLmNlbGxQb3NpdGlvbnNbaV07XG4gICAgICB0aGlzLmNlbGxTcHJpdGVzW2ldLnNldFBvc2l0aW9uKHBvcy54LCBwb3MueSk7XG4gICAgICB0aGlzLmNlbGxTcHJpdGVzW2ldLnNldERhdGEoJ2Jhc2VTY2FsZScsIGJhc2VDZWxsU2NhbGUpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZmluZE5lYXJlc3RDZWxsKHB4OiBudW1iZXIsIHB5OiBudW1iZXIpOiBudW1iZXIgfCBudWxsIHtcbiAgICBjb25zdCBtYXhEaXN0U3EgPSAodGhpcy5oZXhTaXplICogMC45MikgKiogMjtcbiAgICBsZXQgYmVzdElkOiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgICBsZXQgYmVzdERpc3RTcSA9IG1heERpc3RTcTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMuY2VsbFBvc2l0aW9ucy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3QgcG9zID0gdGhpcy5jZWxsUG9zaXRpb25zW2ldO1xuICAgICAgY29uc3QgZHggPSBweCAtIHBvcy54O1xuICAgICAgY29uc3QgZHkgPSBweSAtIHBvcy55O1xuICAgICAgY29uc3QgZDIgPSBkeCAqIGR4ICsgZHkgKiBkeTtcbiAgICAgIGlmIChkMiA8IGJlc3REaXN0U3EpIHtcbiAgICAgICAgYmVzdERpc3RTcSA9IGQyO1xuICAgICAgICBiZXN0SWQgPSBpO1xuICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gYmVzdElkO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVWZngoZXY6IFZmeEV2ZW50KTogdm9pZCB7XG4gICAgY29uc3QgcG9zID0gZXYuY2VsbElkICE9PSB1bmRlZmluZWQgPyB0aGlzLmNlbGxQb3NpdGlvbnNbZXYuY2VsbElkXSA6IHVuZGVmaW5lZDtcblxuICAgIGlmIChldi50eXBlID09PSAncmVwYWlyJyAmJiBwb3MpIHtcbiAgICAgIHRoaXMuc2hvY2t3YXZlcy5wdXNoKHtcbiAgICAgICAgeDogcG9zLngsXG4gICAgICAgIHk6IHBvcy55LFxuICAgICAgICBtYXhSYWRpdXM6IHRoaXMuaGV4U2l6ZSAqIDEuMixcbiAgICAgICAgYWdlOiAwLFxuICAgICAgICBkdXJhdGlvbjogMC4zNixcbiAgICAgICAgY29sb3I6IENPTkZJRy5DT0xPUlMudGVhbCxcbiAgICAgICAgbGluZVdpZHRoOiAzLFxuICAgICAgfSk7XG4gICAgfSBlbHNlIGlmIChldi50eXBlID09PSAnYXV0b3BoYWd5JyAmJiBwb3MpIHtcbiAgICAgIHRoaXMuc2hvY2t3YXZlcy5wdXNoKHtcbiAgICAgICAgeDogcG9zLngsXG4gICAgICAgIHk6IHBvcy55LFxuICAgICAgICBtYXhSYWRpdXM6IHRoaXMuaGV4U2l6ZSAqIDEuMjUsXG4gICAgICAgIGFnZTogMCxcbiAgICAgICAgZHVyYXRpb246IDAuMzgsXG4gICAgICAgIGNvbG9yOiAweDZjZjBhOCxcbiAgICAgICAgbGluZVdpZHRoOiAzLFxuICAgICAgfSk7XG4gICAgfSBlbHNlIGlmIChldi50eXBlID09PSAnc2Vub2x5dGljJyAmJiBwb3MpIHtcbiAgICAgIHRoaXMuc2hvY2t3YXZlcy5wdXNoKHtcbiAgICAgICAgeDogcG9zLngsXG4gICAgICAgIHk6IHBvcy55LFxuICAgICAgICBtYXhSYWRpdXM6IHRoaXMuaGV4U2l6ZSAqIDIuOSxcbiAgICAgICAgYWdlOiAwLFxuICAgICAgICBkdXJhdGlvbjogMC40OCxcbiAgICAgICAgY29sb3I6IENPTkZJRy5DT0xPUlMuYW1iZXIsXG4gICAgICAgIGxpbmVXaWR0aDogNC41LFxuICAgICAgfSk7XG4gICAgfSBlbHNlIGlmIChldi50eXBlID09PSAnYnVyc3QnICYmIHBvcykge1xuICAgICAgdGhpcy5zaG9ja3dhdmVzLnB1c2goe1xuICAgICAgICB4OiBwb3MueCxcbiAgICAgICAgeTogcG9zLnksXG4gICAgICAgIG1heFJhZGl1czogdGhpcy5oZXhTaXplICogNC43LFxuICAgICAgICBhZ2U6IDAsXG4gICAgICAgIGR1cmF0aW9uOiAwLjY1LFxuICAgICAgICBjb2xvcjogQ09ORklHLkNPTE9SUy5zdGFzaXMsXG4gICAgICAgIGxpbmVXaWR0aDogNSxcbiAgICAgIH0pO1xuICAgIH0gZWxzZSBpZiAoZXYudHlwZSA9PT0gJ3JvZ3VlU3Bhd24nICYmIHBvcykge1xuICAgICAgdGhpcy5zaG9ja3dhdmVzLnB1c2goe1xuICAgICAgICB4OiBwb3MueCxcbiAgICAgICAgeTogcG9zLnksXG4gICAgICAgIG1heFJhZGl1czogdGhpcy5oZXhTaXplICogMi4xLFxuICAgICAgICBhZ2U6IDAsXG4gICAgICAgIGR1cmF0aW9uOiAwLjQ1LFxuICAgICAgICBjb2xvcjogQ09ORklHLkNPTE9SUy5jcmltc29uLFxuICAgICAgICBsaW5lV2lkdGg6IDQsXG4gICAgICB9KTtcbiAgICB9IGVsc2UgaWYgKGV2LnR5cGUgPT09ICdwcm9iZVphcCcgJiYgcG9zKSB7XG4gICAgICB0aGlzLmxhc2Vycy5wdXNoKHtcbiAgICAgICAgZnJvbVg6IGV2LmZyb21YID8/IHRoaXMuY2VudGVyWCxcbiAgICAgICAgZnJvbVk6IGV2LmZyb21ZID8/IHRoaXMuY2VudGVyWSxcbiAgICAgICAgdG9YOiBwb3MueCxcbiAgICAgICAgdG9ZOiBwb3MueSxcbiAgICAgICAgYWdlOiAwLFxuICAgICAgICBkdXJhdGlvbjogMC4yNixcbiAgICAgIH0pO1xuICAgICAgdGhpcy5zaG9ja3dhdmVzLnB1c2goe1xuICAgICAgICB4OiBwb3MueCxcbiAgICAgICAgeTogcG9zLnksXG4gICAgICAgIG1heFJhZGl1czogdGhpcy5oZXhTaXplICogMS4xNSxcbiAgICAgICAgYWdlOiAwLFxuICAgICAgICBkdXJhdGlvbjogMC4zLFxuICAgICAgICBjb2xvcjogQ09ORklHLkNPTE9SUy5hbWJlcixcbiAgICAgICAgbGluZVdpZHRoOiAyLjUsXG4gICAgICB9KTtcbiAgICB9IGVsc2UgaWYgKGV2LnR5cGUgPT09ICdkaXZpc2lvbldhdmUnKSB7XG4gICAgICB0aGlzLmRpdmlzaW9uUHVsc2VBZ2UgPSAwO1xuICAgIH0gZWxzZSBpZiAoZXYudHlwZSA9PT0gJ2Zsb2F0aW5nVGV4dCcgJiYgcG9zICYmIGV2LnRleHQpIHtcbiAgICAgIGNvbnN0IHR4dCA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KHBvcy54LCBwb3MueSAtIHRoaXMuaGV4U2l6ZSAqIDAuNDUsIGV2LnRleHQsIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZicsXG4gICAgICAgICAgZm9udFNpemU6IGAke01hdGgubWF4KDEyLCBNYXRoLnJvdW5kKHRoaXMuaGV4U2l6ZSAqIDAuMzgpKX1weGAsXG4gICAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgICAgY29sb3I6IGV2LmNvbG9yID8/ICcjMmVlOGQ1JyxcbiAgICAgICAgICBzdHJva2U6ICcjMDQxMDE0JyxcbiAgICAgICAgICBzdHJva2VUaGlja25lc3M6IDQsXG4gICAgICAgIH0pXG4gICAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgICAuc2V0RGVwdGgoOCk7XG5cbiAgICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICAgIHRhcmdldHM6IHR4dCxcbiAgICAgICAgeTogdHh0LnkgLSAyNixcbiAgICAgICAgYWxwaGE6IDAsXG4gICAgICAgIGR1cmF0aW9uOiA4NTAsXG4gICAgICAgIGVhc2U6ICdDdWJpYy5lYXNlT3V0JyxcbiAgICAgICAgb25Db21wbGV0ZTogKCkgPT4gdHh0LmRlc3Ryb3koKSxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGUoX3RpbWU6IG51bWJlciwgZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oZGVsdGEgLyAxMDAwLCAwLjEpO1xuICAgIHRoaXMuZWxhcHNlZFZpc3VhbCArPSBkdDtcbiAgICB0aGlzLnNpbS5zdGVwKGR0KTtcblxuICAgIHRoaXMucmVuZGVyQ29uZHVpdHMoKTtcbiAgICB0aGlzLnJlbmRlckNlbGxzQW5kVGVsb21lcmVzKCk7XG4gICAgdGhpcy5yZW5kZXJQcm9iZXMoKTtcbiAgICB0aGlzLnJlbmRlclZmeChkdCk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckNvbmR1aXRzKCk6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLmNvbmR1aXRHZng7XG4gICAgZy5jbGVhcigpO1xuXG4gICAgLy8gU3VidGxlIG91dGVyIGNsb2Nrd29yayBjYWxpYnJhdGlvbiByaW5nIGFyb3VuZCB0aXNzdWUgbGF0dGljZVxuICAgIGNvbnN0IHJpbmdSID0gdGhpcy5sYXR0aWNlUmFkaXVzUHggKiAxLjAyO1xuICAgIGcubGluZVN0eWxlKDEuNSwgQ09ORklHLkNPTE9SUy5hbWJlciwgMC4yMik7XG4gICAgZy5zdHJva2VDaXJjbGUodGhpcy5jZW50ZXJYLCB0aGlzLmNlbnRlclksIHJpbmdSKTtcbiAgICBnLmxpbmVTdHlsZSgxLCBDT05GSUcuQ09MT1JTLnRlYWwsIDAuMTYpO1xuICAgIGcuc3Ryb2tlQ2lyY2xlKHRoaXMuY2VudGVyWCwgdGhpcy5jZW50ZXJZLCByaW5nUiArIDEwKTtcblxuICAgIC8vIERpdmlzaW9uIHdhdmUgZXhwYW5kaW5nIHN3ZWVwIHJpbmdcbiAgICBpZiAodGhpcy5kaXZpc2lvblB1bHNlQWdlID49IDApIHtcbiAgICAgIGNvbnN0IGZyYWMgPSB0aGlzLmRpdmlzaW9uUHVsc2VBZ2UgLyAwLjg1O1xuICAgICAgaWYgKGZyYWMgPj0gMSkge1xuICAgICAgICB0aGlzLmRpdmlzaW9uUHVsc2VBZ2UgPSAtMTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGcubGluZVN0eWxlKDIuNSwgQ09ORklHLkNPTE9SUy5hbWJlciwgKDEgLSBmcmFjKSAqIDAuNDIpO1xuICAgICAgICBnLnN0cm9rZUNpcmNsZSh0aGlzLmNlbnRlclgsIHRoaXMuY2VudGVyWSwgcmluZ1IgKiBmcmFjKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBJbnRlci1jZWxsdWxhciBiaW8tY29uZHVpdCBicmlkZ2VzXG4gICAgZm9yIChjb25zdCBjZWxsIG9mIHRoaXMuc2ltLmNlbGxzKSB7XG4gICAgICBjb25zdCBwMSA9IHRoaXMuY2VsbFBvc2l0aW9uc1tjZWxsLmlkXTtcbiAgICAgIGZvciAoY29uc3QgbmlkIG9mIGNlbGwubmVpZ2hib3JzKSB7XG4gICAgICAgIGlmIChuaWQgPD0gY2VsbC5pZCkgY29udGludWU7XG4gICAgICAgIGNvbnN0IG5iID0gdGhpcy5zaW0uY2VsbHNbbmlkXTtcbiAgICAgICAgY29uc3QgcDIgPSB0aGlzLmNlbGxQb3NpdGlvbnNbbmlkXTtcblxuICAgICAgICBsZXQgY29sb3I6IG51bWJlciA9IENPTkZJRy5DT0xPUlMudGVhbERpbTtcbiAgICAgICAgbGV0IGFscGhhID0gMC4zNDtcbiAgICAgICAgbGV0IGx3ID0gMS40O1xuXG4gICAgICAgIGlmIChjZWxsLmtpbmQgPT09ICdyb2d1ZScgfHwgbmIua2luZCA9PT0gJ3JvZ3VlJykge1xuICAgICAgICAgIGNvbG9yID0gQ09ORklHLkNPTE9SUy5jcmltc29uO1xuICAgICAgICAgIGFscGhhID0gMC40NSArIDAuMyAqIE1hdGguc2luKHRoaXMuZWxhcHNlZFZpc3VhbCAqIDE0ICsgY2VsbC5pZCk7XG4gICAgICAgICAgbHcgPSAyLjI7XG4gICAgICAgIH0gZWxzZSBpZiAoY2VsbC5raW5kID09PSAnc2VuZXNjZW50JyB8fCBuYi5raW5kID09PSAnc2VuZXNjZW50Jykge1xuICAgICAgICAgIGNvbG9yID0gQ09ORklHLkNPTE9SUy5hbWJlckRpbTtcbiAgICAgICAgICBhbHBoYSA9IDAuNDggKyAwLjE4ICogTWF0aC5zaW4odGhpcy5lbGFwc2VkVmlzdWFsICogNCArIGNlbGwuaWQpO1xuICAgICAgICAgIGx3ID0gMi4wO1xuICAgICAgICB9XG5cbiAgICAgICAgZy5saW5lU3R5bGUobHcsIGNvbG9yLCBhbHBoYSk7XG4gICAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICAgIGcubW92ZVRvKHAxLngsIHAxLnkpO1xuICAgICAgICBnLmxpbmVUbyhwMi54LCBwMi55KTtcbiAgICAgICAgZy5zdHJva2VQYXRoKCk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJDZWxsc0FuZFRlbG9tZXJlcygpOiB2b2lkIHtcbiAgICBjb25zdCBhdXJhID0gdGhpcy5hdXJhR2Z4O1xuICAgIGNvbnN0IHRlbG8gPSB0aGlzLnRlbG9tZXJlR2Z4O1xuICAgIGF1cmEuY2xlYXIoKTtcbiAgICB0ZWxvLmNsZWFyKCk7XG5cbiAgICBjb25zdCB0ID0gdGhpcy5lbGFwc2VkVmlzdWFsO1xuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLnNpbS5jZWxscy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3QgY2VsbCA9IHRoaXMuc2ltLmNlbGxzW2ldO1xuICAgICAgY29uc3QgcG9zID0gdGhpcy5jZWxsUG9zaXRpb25zW2ldO1xuICAgICAgY29uc3Qgc3AgPSB0aGlzLmNlbGxTcHJpdGVzW2ldO1xuICAgICAgY29uc3QgYmFzZVNjYWxlID0gKHNwLmdldERhdGEoJ2Jhc2VTY2FsZScpIGFzIG51bWJlcikgfHwgMC4yMjtcblxuICAgICAgY29uc3QgYnJlYXRoID0gMSArIDAuMDMyICogTWF0aC5zaW4odCAqIDIuMiArIGNlbGwucGhhc2UpO1xuXG4gICAgICBpZiAoY2VsbC5raW5kID09PSAnaGVhbHRoeScpIHtcbiAgICAgICAgc3Auc2V0RnJhbWUoMCk7XG4gICAgICAgIHNwLnNldFZpc2libGUodHJ1ZSk7XG4gICAgICAgIHNwLnNldEFscGhhKDEpO1xuICAgICAgICBzcC5zZXRQb3NpdGlvbihwb3MueCwgcG9zLnkpO1xuICAgICAgICBzcC5zZXRTY2FsZShiYXNlU2NhbGUgKiBicmVhdGgpO1xuXG4gICAgICAgIC8vIFN1YnRsZSB3YXJtIHRpbnQgc2hpZnQgaWYgaW5mbGFtbWF0aW9uIGlzIGNyZWVwaW5nIGluXG4gICAgICAgIGlmIChjZWxsLmluZmxhbW1hdGlvbiA+IDIyKSB7XG4gICAgICAgICAgc3Auc2V0VGludCgweGZmZGZhNik7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgc3AuY2xlYXJUaW50KCk7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBHbG93aW5nIGFtYmVyIHRlbG9tZXJlIGNhcHMgKDYgc2VnbWVudGVkIGNsb2Nrd29yayBhcmNzIGFyb3VuZCBwZXJpbWV0ZXIpXG4gICAgICAgIGNvbnN0IHRlbEZyYWMgPSBQaGFzZXIuTWF0aC5DbGFtcChjZWxsLnRlbG9tZXJlIC8gMTAwLCAwLCAxKTtcbiAgICAgICAgY29uc3QgY2FwUiA9IHRoaXMuaGV4U2l6ZSAqIDAuNzg7XG4gICAgICAgIGNvbnN0IHNlZ21lbnRzID0gNjtcbiAgICAgICAgY29uc3QgbWF4QXJjID0gKE1hdGguUEkgKiAyKSAvIHNlZ21lbnRzIC0gMC4xNjtcbiAgICAgICAgY29uc3QgYXJjTGVuID0gTWF0aC5tYXgoMC4wNiwgbWF4QXJjICogdGVsRnJhYyk7XG4gICAgICAgIGNvbnN0IGNhcENvbG9yID0gdGVsRnJhYyA8IDAuMyA/IDB4ZmY2YjNkIDogQ09ORklHLkNPTE9SUy5hbWJlcjtcbiAgICAgICAgY29uc3QgY2FwQWxwaGEgPSB0ZWxGcmFjIDwgMC4zID8gMC41NSArIDAuMzUgKiBNYXRoLnNpbih0ICogMTAgKyBjZWxsLnBoYXNlKSA6IDAuODg7XG5cbiAgICAgICAgdGVsby5saW5lU3R5bGUoTWF0aC5tYXgoMiwgdGhpcy5oZXhTaXplICogMC4wOSksIGNhcENvbG9yLCBjYXBBbHBoYSk7XG4gICAgICAgIGZvciAobGV0IHMgPSAwOyBzIDwgc2VnbWVudHM7IHMrKykge1xuICAgICAgICAgIGNvbnN0IG1pZEFuZ2xlID0gKHMgKiBNYXRoLlBJICogMikgLyBzZWdtZW50cyArIHQgKiAwLjEyO1xuICAgICAgICAgIHRlbG8uYmVnaW5QYXRoKCk7XG4gICAgICAgICAgdGVsby5hcmMocG9zLngsIHBvcy55LCBjYXBSLCBtaWRBbmdsZSAtIGFyY0xlbiAqIDAuNSwgbWlkQW5nbGUgKyBhcmNMZW4gKiAwLjUsIGZhbHNlKTtcbiAgICAgICAgICB0ZWxvLnN0cm9rZVBhdGgoKTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIExvY2FsIGluZmxhbW1hdG9yeSBnb28gd2FybmluZyB0aW50IHJpbmdcbiAgICAgICAgaWYgKGNlbGwuaW5mbGFtbWF0aW9uID4gMTgpIHtcbiAgICAgICAgICBjb25zdCBpbmZBbHBoYSA9IFBoYXNlci5NYXRoLkNsYW1wKGNlbGwuaW5mbGFtbWF0aW9uIC8gMTAwLCAwLCAwLjc1KSAqIDAuNTtcbiAgICAgICAgICBhdXJhLmZpbGxTdHlsZShDT05GSUcuQ09MT1JTLmFtYmVyRGltLCBpbmZBbHBoYSk7XG4gICAgICAgICAgYXVyYS5maWxsQ2lyY2xlKHBvcy54LCBwb3MueSwgdGhpcy5oZXhTaXplICogMC45KTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChjZWxsLmtpbmQgPT09ICdzZW5lc2NlbnQnKSB7XG4gICAgICAgIHNwLnNldEZyYW1lKDEpO1xuICAgICAgICBzcC5zZXRWaXNpYmxlKHRydWUpO1xuICAgICAgICBzcC5jbGVhclRpbnQoKTtcbiAgICAgICAgc3Auc2V0QWxwaGEoMC45OCk7XG4gICAgICAgIHNwLnNldFBvc2l0aW9uKHBvcy54LCBwb3MueSk7XG4gICAgICAgIHNwLnNldFNjYWxlKGJhc2VTY2FsZSAqICgxICsgMC4wNCAqIE1hdGguc2luKHQgKiAzLjQgKyBjZWxsLnBoYXNlKSkpO1xuXG4gICAgICAgIC8vIFB1bHNpbmcgaW5mbGFtbWF0b3J5IGdvbyBoYXphcmQgYXVyYVxuICAgICAgICBjb25zdCBwdWxzZSA9IDAuODggKyAwLjE0ICogTWF0aC5zaW4odCAqIDMuNiArIGNlbGwucGhhc2UpO1xuICAgICAgICBhdXJhLmZpbGxTdHlsZShDT05GSUcuQ09MT1JTLmFtYmVyRGltLCAwLjI0KTtcbiAgICAgICAgYXVyYS5maWxsQ2lyY2xlKHBvcy54LCBwb3MueSwgdGhpcy5oZXhTaXplICogMS4xOCAqIHB1bHNlKTtcbiAgICAgICAgYXVyYS5saW5lU3R5bGUoMiwgMHhmZjkyMmIsIDAuNTUpO1xuICAgICAgICBhdXJhLnN0cm9rZUNpcmNsZShwb3MueCwgcG9zLnksIHRoaXMuaGV4U2l6ZSAqIDAuOTIgKiBwdWxzZSk7XG4gICAgICB9IGVsc2UgaWYgKGNlbGwua2luZCA9PT0gJ3JvZ3VlJykge1xuICAgICAgICBzcC5zZXRGcmFtZSgyKTtcbiAgICAgICAgc3Auc2V0VmlzaWJsZSh0cnVlKTtcbiAgICAgICAgc3AuY2xlYXJUaW50KCk7XG5cbiAgICAgICAgLy8gR2xpdGNoeSBkaXN0b3J0aW9uLCBmbGlja2VyICYgY2VsbC13YWxsIGluc3RhYmlsaXR5IVxuICAgICAgICBjb25zdCBnbGl0Y2hUaWNrID0gTWF0aC5mbG9vcih0ICogMTYgKyBjZWxsLmdsaXRjaFNlZWQpO1xuICAgICAgICBjb25zdCBqaXR0ZXJYID0gKE1hdGguc2luKGdsaXRjaFRpY2sgKiAxMi45ODk4KSAqIDQzNzU4LjU0NTMgJSAxKSAqIDQuNSAtIDIuMjU7XG4gICAgICAgIGNvbnN0IGppdHRlclkgPSAoTWF0aC5zaW4oZ2xpdGNoVGljayAqIDc4LjIzMykgKiAxOTM0MS4yMyAlIDEpICogNC41IC0gMi4yNTtcbiAgICAgICAgY29uc3QgZmxpY2tlckFscGhhID0gZ2xpdGNoVGljayAlIDcgPT09IDAgPyAwLjY4IDogMS4wO1xuICAgICAgICBjb25zdCBkaXN0b3J0WCA9IDEgKyAwLjEyICogTWF0aC5zaW4odCAqIDIxICsgY2VsbC5pZCk7XG4gICAgICAgIGNvbnN0IGRpc3RvcnRZID0gMSAtIDAuMDkgKiBNYXRoLmNvcyh0ICogMTkgKyBjZWxsLmlkKTtcblxuICAgICAgICBzcC5zZXRQb3NpdGlvbihwb3MueCArIGppdHRlclgsIHBvcy55ICsgaml0dGVyWSk7XG4gICAgICAgIHNwLnNldFNjYWxlKGJhc2VTY2FsZSAqIDEuMDYgKiBkaXN0b3J0WCwgYmFzZVNjYWxlICogMS4wNiAqIGRpc3RvcnRZKTtcbiAgICAgICAgc3Auc2V0QWxwaGEoZmxpY2tlckFscGhhKTtcblxuICAgICAgICAvLyBDb3JydXB0ZWQgY3JpbXNvbiBoYXphcmQgYXVyYSArIGdsaXRjaCBzY2FubGluZSBiYXJzXG4gICAgICAgIGF1cmEuZmlsbFN0eWxlKENPTkZJRy5DT0xPUlMuY3JpbXNvbiwgMC4yNiArIDAuMTIgKiBNYXRoLnNpbih0ICogMTIpKTtcbiAgICAgICAgYXVyYS5maWxsQ2lyY2xlKHBvcy54LCBwb3MueSwgdGhpcy5oZXhTaXplICogMS4xNik7XG5cbiAgICAgICAgY29uc3QgciA9IHRoaXMuaGV4U2l6ZSAqIDAuODU7XG4gICAgICAgIHRlbG8ubGluZVN0eWxlKDIuMiwgQ09ORklHLkNPTE9SUy5jcmltc29uLCAwLjg1KTtcbiAgICAgICAgdGVsby5zdHJva2VDaXJjbGUocG9zLnggKyBqaXR0ZXJYICogMC42LCBwb3MueSArIGppdHRlclkgKiAwLjYsIHIpO1xuXG4gICAgICAgIC8vIEhvcml6b250YWwgZ2xpdGNoIHdhbGwgc2xpY2VzXG4gICAgICAgIGNvbnN0IGJhclkxID0gcG9zLnkgKyBNYXRoLnNpbih0ICogMjQgKyBjZWxsLmlkKSAqIHIgKiAwLjc7XG4gICAgICAgIGNvbnN0IGJhclkyID0gcG9zLnkgKyBNYXRoLmNvcyh0ICogMTkgKyBjZWxsLmlkICogMikgKiByICogMC42NTtcbiAgICAgICAgdGVsby5maWxsU3R5bGUoMHgyZWU4ZDUsIDAuNTUpO1xuICAgICAgICB0ZWxvLmZpbGxSZWN0KHBvcy54IC0gciAqIDAuOSArIGppdHRlclgsIGJhclkxLCByICogMS44LCAyLjUpO1xuICAgICAgICB0ZWxvLmZpbGxTdHlsZSgweGZmM2I2YiwgMC43NSk7XG4gICAgICAgIHRlbG8uZmlsbFJlY3QocG9zLnggLSByICogMC43NSAtIGppdHRlclgsIGJhclkyLCByICogMS41LCAzKTtcbiAgICAgIH0gZWxzZSBpZiAoY2VsbC5raW5kID09PSAncmVnZW5lcmF0aW5nJykge1xuICAgICAgICBzcC5zZXRGcmFtZSgwKTtcbiAgICAgICAgc3Auc2V0VmlzaWJsZSh0cnVlKTtcbiAgICAgICAgc3Auc2V0VGludCgweDJlZThkNSk7XG4gICAgICAgIGNvbnN0IGdyb3cgPSAwLjM1ICsgMC42NSAqIGNlbGwucmVnZW5Qcm9ncmVzcztcbiAgICAgICAgc3Auc2V0QWxwaGEoMC4yNSArIDAuNTUgKiBjZWxsLnJlZ2VuUHJvZ3Jlc3MpO1xuICAgICAgICBzcC5zZXRQb3NpdGlvbihwb3MueCwgcG9zLnkpO1xuICAgICAgICBzcC5zZXRTY2FsZShiYXNlU2NhbGUgKiBncm93KTtcblxuICAgICAgICB0ZWxvLmxpbmVTdHlsZSgyLCBDT05GSUcuQ09MT1JTLnRlYWwsIDAuNjUpO1xuICAgICAgICB0ZWxvLmJlZ2luUGF0aCgpO1xuICAgICAgICB0ZWxvLmFyYyhcbiAgICAgICAgICBwb3MueCxcbiAgICAgICAgICBwb3MueSxcbiAgICAgICAgICB0aGlzLmhleFNpemUgKiAwLjcyLFxuICAgICAgICAgIC1NYXRoLlBJIC8gMixcbiAgICAgICAgICAtTWF0aC5QSSAvIDIgKyBNYXRoLlBJICogMiAqIGNlbGwucmVnZW5Qcm9ncmVzcyxcbiAgICAgICAgICBmYWxzZVxuICAgICAgICApO1xuICAgICAgICB0ZWxvLnN0cm9rZVBhdGgoKTtcbiAgICAgIH1cblxuICAgICAgLy8gU3Rhc2lzIGZpZWxkIGZyZWV6ZSBpbmRpY2F0b3JcbiAgICAgIGlmIChjZWxsLnN0YXNpc1RpbWVyID4gMCkge1xuICAgICAgICB0ZWxvLmxpbmVTdHlsZSgyLjIsIENPTkZJRy5DT0xPUlMuc3Rhc2lzLCAwLjg1KTtcbiAgICAgICAgdGVsby5zdHJva2VDaXJjbGUocG9zLngsIHBvcy55LCB0aGlzLmhleFNpemUgKiAwLjk0KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBIb3ZlciAvIHRhcmdldCByZXRpY2xlIHByZXZpZXcgZm9yIGFjdGl2ZSB0b29sXG4gICAgaWYgKHRoaXMuaG92ZXJlZENlbGxJZCAhPT0gbnVsbCAmJiB0aGlzLnNpbS5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgY29uc3QgdG9vbCA9IHRoaXMuc2ltLnNlbGVjdGVkVG9vbDtcbiAgICAgIGNvbnN0IHJhZGl1cyA9IHRvb2wgPT09ICdidXJzdCcgPyAyIDogdG9vbCA9PT0gJ3Nlbm9seXRpYycgPyAxIDogMDtcbiAgICAgIGNvbnN0IGFmZmVjdGVkID0gdGhpcy5zaW0uZ2V0Q2VsbHNJblJhZGl1cyh0aGlzLmhvdmVyZWRDZWxsSWQsIHJhZGl1cyk7XG4gICAgICBjb25zdCByZXRpY2xlQ29sb3IgPVxuICAgICAgICB0b29sID09PSAncmVwYWlyJ1xuICAgICAgICAgID8gQ09ORklHLkNPTE9SUy50ZWFsXG4gICAgICAgICAgOiB0b29sID09PSAnYXV0b3BoYWd5J1xuICAgICAgICAgID8gMHg2Y2YwYThcbiAgICAgICAgICA6IHRvb2wgPT09ICdzZW5vbHl0aWMnXG4gICAgICAgICAgPyBDT05GSUcuQ09MT1JTLmFtYmVyXG4gICAgICAgICAgOiBDT05GSUcuQ09MT1JTLnN0YXNpcztcblxuICAgICAgdGVsby5saW5lU3R5bGUoMiwgcmV0aWNsZUNvbG9yLCAwLjgpO1xuICAgICAgZm9yIChjb25zdCBpZCBvZiBhZmZlY3RlZCkge1xuICAgICAgICBjb25zdCBwID0gdGhpcy5jZWxsUG9zaXRpb25zW2lkXTtcbiAgICAgICAgdGVsby5zdHJva2VDaXJjbGUocC54LCBwLnksIHRoaXMuaGV4U2l6ZSAqIDAuOTYpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyUHJvYmVzKCk6IHZvaWQge1xuICAgIGNvbnN0IGFjdGl2ZUlkcyA9IG5ldyBTZXQ8bnVtYmVyPigpO1xuICAgIGNvbnN0IHByb2JlU2NhbGUgPSAodGhpcy5oZXhTaXplICogMC45NSkgLyAxNDQ7XG5cbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5zaW0ucHJvYmVzKSB7XG4gICAgICBhY3RpdmVJZHMuYWRkKHAuaWQpO1xuICAgICAgbGV0IHNwID0gdGhpcy5wcm9iZVNwcml0ZXMuZ2V0KHAuaWQpO1xuICAgICAgaWYgKCFzcCkge1xuICAgICAgICBzcCA9IHRoaXMuYWRkLmltYWdlKHRoaXMuY2VudGVyWCwgdGhpcy5jZW50ZXJZLCAnbWljcm9fcHJvYmUnKS5zZXRPcmlnaW4oMC41KS5zZXREZXB0aCg1KTtcbiAgICAgICAgdGhpcy5wcm9iZVNwcml0ZXMuc2V0KHAuaWQsIHNwKTtcbiAgICAgIH1cblxuICAgICAgY29uc3Qgb3JiaXRSID0gdGhpcy5sYXR0aWNlUmFkaXVzUHggKiBwLm9yYml0UmFkaXVzRmFjdG9yO1xuICAgICAgcC54ID0gdGhpcy5jZW50ZXJYICsgTWF0aC5jb3MocC5hbmdsZSkgKiBvcmJpdFI7XG4gICAgICBwLnkgPSB0aGlzLmNlbnRlclkgKyBNYXRoLnNpbihwLmFuZ2xlKSAqIG9yYml0UjtcbiAgICAgIHNwLnNldFBvc2l0aW9uKHAueCwgcC55KTtcbiAgICAgIHNwLnNldFNjYWxlKHByb2JlU2NhbGUpO1xuXG4gICAgICAvLyBQb2ludCBwcm9iZSBub3p6bGUgdG93YXJkIGN1cnJlbnQgdGFyZ2V0IGlmIGZpcmluZywgb3RoZXJ3aXNlIHRhbmdlbnQgdG8gb3JiaXRcbiAgICAgIGlmIChwLmJlYW1UaW1lciA+IDAgJiYgcC50YXJnZXRDZWxsSWQgIT09IG51bGwgJiYgdGhpcy5jZWxsUG9zaXRpb25zW3AudGFyZ2V0Q2VsbElkXSkge1xuICAgICAgICBjb25zdCB0cCA9IHRoaXMuY2VsbFBvc2l0aW9uc1twLnRhcmdldENlbGxJZF07XG4gICAgICAgIGNvbnN0IGFpbUFuZ2xlID0gTWF0aC5hdGFuMih0cC55IC0gcC55LCB0cC54IC0gcC54KTtcbiAgICAgICAgc3Auc2V0Um90YXRpb24oYWltQW5nbGUgKyBNYXRoLlBJIC8gMik7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBzcC5zZXRSb3RhdGlvbihwLmFuZ2xlICsgKHAuc3BlZWQgPj0gMCA/IE1hdGguUEkgOiAwKSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gUmVtb3ZlIHN0YWxlIHByb2JlIHNwcml0ZXMgb24gcmVzdGFydFxuICAgIGZvciAoY29uc3QgW2lkLCBzcF0gb2YgdGhpcy5wcm9iZVNwcml0ZXMuZW50cmllcygpKSB7XG4gICAgICBpZiAoIWFjdGl2ZUlkcy5oYXMoaWQpKSB7XG4gICAgICAgIHNwLmRlc3Ryb3koKTtcbiAgICAgICAgdGhpcy5wcm9iZVNwcml0ZXMuZGVsZXRlKGlkKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclZmeChkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMudmZ4R2Z4O1xuICAgIGcuY2xlYXIoKTtcblxuICAgIGlmICh0aGlzLmRpdmlzaW9uUHVsc2VBZ2UgPj0gMCkge1xuICAgICAgdGhpcy5kaXZpc2lvblB1bHNlQWdlICs9IGR0O1xuICAgIH1cblxuICAgIC8vIEV4cGFuZGluZyBzaG9ja3dhdmVzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuc2hvY2t3YXZlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3Qgc3cgPSB0aGlzLnNob2Nrd2F2ZXNbaV07XG4gICAgICBzdy5hZ2UgKz0gZHQ7XG4gICAgICBpZiAoc3cuYWdlID49IHN3LmR1cmF0aW9uKSB7XG4gICAgICAgIHRoaXMuc2hvY2t3YXZlcy5zcGxpY2UoaSwgMSk7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuICAgICAgY29uc3QgZnJhYyA9IHN3LmFnZSAvIHN3LmR1cmF0aW9uO1xuICAgICAgY29uc3QgZWFzZWQgPSAxIC0gKDEgLSBmcmFjKSAqICgxIC0gZnJhYyk7XG4gICAgICBnLmxpbmVTdHlsZShzdy5saW5lV2lkdGggKiAoMSAtIGZyYWMgKiAwLjUpLCBzdy5jb2xvciwgKDEgLSBmcmFjKSAqIDAuOSk7XG4gICAgICBnLnN0cm9rZUNpcmNsZShzdy54LCBzdy55LCBzdy5tYXhSYWRpdXMgKiBlYXNlZCk7XG4gICAgfVxuXG4gICAgLy8gTWljcm8tcHJvYmUgcHJlY2lzaW9uIGJlYW1zXG4gICAgZm9yIChsZXQgaSA9IHRoaXMubGFzZXJzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBsID0gdGhpcy5sYXNlcnNbaV07XG4gICAgICBsLmFnZSArPSBkdDtcbiAgICAgIGlmIChsLmFnZSA+PSBsLmR1cmF0aW9uKSB7XG4gICAgICAgIHRoaXMubGFzZXJzLnNwbGljZShpLCAxKTtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG4gICAgICBjb25zdCBhbHBoYSA9IDEgLSBsLmFnZSAvIGwuZHVyYXRpb247XG4gICAgICBnLmxpbmVTdHlsZSg0LCBDT05GSUcuQ09MT1JTLnRlYWwsIGFscGhhICogMC41KTtcbiAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICBnLm1vdmVUbyhsLmZyb21YLCBsLmZyb21ZKTtcbiAgICAgIGcubGluZVRvKGwudG9YLCBsLnRvWSk7XG4gICAgICBnLnN0cm9rZVBhdGgoKTtcblxuICAgICAgZy5saW5lU3R5bGUoMS44LCBDT05GSUcuQ09MT1JTLmFtYmVyLCBhbHBoYSk7XG4gICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgZy5tb3ZlVG8obC5mcm9tWCwgbC5mcm9tWSk7XG4gICAgICBnLmxpbmVUbyhsLnRvWCwgbC50b1kpO1xuICAgICAgZy5zdHJva2VQYXRoKCk7XG4gICAgfVxuICB9XG59XG4iLCAiZXhwb3J0IGNvbnN0IENPTkZJRyA9IHtcbiAgLyoqIEhleCBncmlkIHJhZGl1cyAzIC0+IDM3IGNlbGxzICgxICsgNiArIDEyICsgMTgpICovXG4gIEhFWF9SQURJVVM6IDMsXG5cbiAgLyoqIFNpbXVsYXRpb24gcGFjaW5nICovXG4gIERFQ0FERV9EVVJBVElPTl9TRUM6IDIyLFxuICBTVEFSVF9BR0U6IDIwLFxuICBZRUFSU19QRVJfREVDQURFOiAxMCxcblxuICAvKiogRGl2aXNpb24gY2xvY2t3b3JrIGNhZGVuY2UgKi9cbiAgQkFTRV9ESVZJU0lPTl9JTlRFUlZBTDogNS41LFxuICBNSU5fRElWSVNJT05fSU5URVJWQUw6IDMuMSxcbiAgQkFTRV9URUxPTUVSRV9MT1NTX1BFUl9ESVZJU0lPTjogMTQsXG5cbiAgLyoqIFJlc291cmNlcyAqL1xuICBTVEFSVF9FTkVSR1k6IDY1LFxuICBCQVNFX01BWF9FTkVSR1k6IDEwMCxcbiAgQkFTRV9FTkVSR1lfUkVHRU5fUEVSX0hFQUxUSFk6IDAuMTYsXG4gIFBBU1NJVkVfRU5FUkdZX1JFR0VOOiAxLjgsXG5cbiAgU1RBUlRfU1RBQklMSVRZOiAxMDAsXG4gIFNUQUJJTElUWV9SRUNPVkVSWV9NQVg6IDEuMSxcbiAgU1RBQklMSVRZX0RSQUlOX1BFUl9TRU5FU0NFTlQ6IDAuNTUsXG4gIFNUQUJJTElUWV9EUkFJTl9QRVJfUk9HVUU6IDEuODUsXG5cbiAgLyoqIFRvb2wgY29zdHMgJiBlZmZlY3RzICovXG4gIFJFUEFJUl9DT1NUOiAxMCxcbiAgUkVQQUlSX1RFTE9NRVJFX0FNT1VOVDogNDYsXG4gIFJFUEFJUl9JTkZMQU1NQVRJT05fUkVEVUNFOiAzMCxcblxuICBBVVRPUEhBR1lfR0FJTjogMTgsXG4gIEFVVE9QSEFHWV9URUxPTUVSRV9USFJFU0hPTEQ6IDcyLFxuICBBVVRPUEhBR1lfQ09PTERPV046IDQuNSxcblxuICBTRU5PTFlUSUNfQ09TVDogMjIsXG4gIFNFTk9MWVRJQ19IRUFMVEhZX1NUQUJJTElUWV9QRU5BTFRZOiAyLjUsXG5cbiAgQlVSU1RfQ09PTERPV046IDE1LFxuICBCVVJTVF9TVEFTSVNfRFVSQVRJT046IDYuNSxcbiAgQlVSU1RfQk9OVVNfRU5FUkdZOiAxNSxcblxuICAvKiogU2VuZXNjZW5jZSAmIFJvZ3VlIGVzY2FsYXRpb24gKi9cbiAgSU5GTEFNTUFUSU9OX0xFQUtfUkFURTogNy41LFxuICBJTkZMQU1NQVRJT05fREVDQVlfUkFURTogMy4yLFxuICBST0dVRV9TUFJFQURfQkFTRV9JTlRFUlZBTDogNC44LFxuICBST0dVRV9NSU5fU1BSRUFEX0lOVEVSVkFMOiAyLjMsXG5cbiAgLyoqIE1pY3JvLVByb2JlcyAqL1xuICBNQVhfUFJPQkVTOiA1LFxuICBQUk9CRV9CQVNFX0ZJUkVfSU5URVJWQUw6IDIuOCxcblxuICAvKiogUGFsZXR0ZSAqL1xuICBDT0xPUlM6IHtcbiAgICB0ZWFsOiAweDJlZThkNSxcbiAgICB0ZWFsRGltOiAweDEyNWE2MyxcbiAgICBhbWJlcjogMHhmZmI4MzAsXG4gICAgYW1iZXJEaW06IDB4YzQ3YTJjLFxuICAgIGNyaW1zb246IDB4ZmYzYjZiLFxuICAgIHN0YXNpczogMHg2MmYyZmYsXG4gICAgYmdEYXJrOiAweDA2MTIxNyxcbiAgfSxcbn0gYXMgY29uc3Q7XG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICcuL2luZGV4LmpzJ1xuXG5leHBvcnQgeyBFdmVudEVtaXR0ZXIgfVxuZXhwb3J0IGRlZmF1bHQgRXZlbnRFbWl0dGVyXG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICdldmVudGVtaXR0ZXIzJztcbmltcG9ydCB7IENPTkZJRyB9IGZyb20gJy4vY29uZmlnJztcbmltcG9ydCB0eXBlIHsgU2Z4TmFtZSB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHR5cGUge1xuICBDZWxsTm9kZSxcbiAgR2FtZVNjcmVlbixcbiAgSHVkU25hcHNob3QsXG4gIE1pY3JvUHJvYmUsXG4gIFRvb2xJZCxcbiAgVXBncmFkZU9wdGlvbixcbiAgVmZ4RXZlbnQsXG59IGZyb20gJy4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgU2ltRXZlbnRzIHtcbiAgdmZ4OiAoZXY6IFZmeEV2ZW50KSA9PiB2b2lkO1xuICBzZng6IChuYW1lOiBTZnhOYW1lKSA9PiB2b2lkO1xuICBodWQ6IChzbmFwc2hvdDogSHVkU25hcHNob3QpID0+IHZvaWQ7XG4gIGRlY2FkZUNvbXBsZXRlOiAoZGVjYWRlOiBudW1iZXIsIG9wdGlvbnM6IFVwZ3JhZGVPcHRpb25bXSkgPT4gdm9pZDtcbiAgZ2FtZU92ZXI6IChzdW1tYXJ5OiB7IGFnZTogbnVtYmVyOyBkZWNhZGVzOiBudW1iZXI7IHB1cmdlZDogbnVtYmVyOyByZWFzb246IHN0cmluZyB9KSA9PiB2b2lkO1xufVxuXG5jb25zdCBIRVhfRElSUzogUmVhZG9ubHlBcnJheTxbbnVtYmVyLCBudW1iZXJdPiA9IFtcbiAgWzEsIDBdLFxuICBbMSwgLTFdLFxuICBbMCwgLTFdLFxuICBbLTEsIDBdLFxuICBbLTEsIDFdLFxuICBbMCwgMV0sXG5dO1xuXG5leHBvcnQgY2xhc3MgVGlzc3VlU2ltdWxhdGlvbiBleHRlbmRzIEV2ZW50RW1pdHRlcjxTaW1FdmVudHM+IHtcbiAgcHVibGljIGNlbGxzOiBDZWxsTm9kZVtdID0gW107XG4gIHB1YmxpYyBwcm9iZXM6IE1pY3JvUHJvYmVbXSA9IFtdO1xuXG4gIHB1YmxpYyBzY3JlZW46IEdhbWVTY3JlZW4gPSAndGl0bGUnO1xuICBwdWJsaWMgZGVjYWRlID0gMTtcbiAgcHVibGljIGRlY2FkZUVsYXBzZWQgPSAwO1xuICBwdWJsaWMgdG90YWxBZ2U6IG51bWJlciA9IENPTkZJRy5TVEFSVF9BR0U7XG4gIHB1YmxpYyBlbmVyZ3k6IG51bWJlciA9IENPTkZJRy5TVEFSVF9FTkVSR1k7XG4gIHB1YmxpYyBtYXhFbmVyZ3k6IG51bWJlciA9IENPTkZJRy5CQVNFX01BWF9FTkVSR1k7XG4gIHB1YmxpYyBzdGFiaWxpdHk6IG51bWJlciA9IENPTkZJRy5TVEFSVF9TVEFCSUxJVFk7XG5cbiAgcHVibGljIHNlbGVjdGVkVG9vbDogVG9vbElkID0gJ3JlcGFpcic7XG4gIHB1YmxpYyBidXJzdENvb2xkb3duID0gMDtcbiAgcHVibGljIHBhdXNlZCA9IGZhbHNlO1xuICBwdWJsaWMgc3BlZWQ6IDEgfCAyID0gMTtcblxuICBwdWJsaWMgc2NvcmUgPSAwO1xuICBwdWJsaWMgcHVyZ2VkQ291bnQgPSAwO1xuICBwdWJsaWMgcmVwYWlyZWRDb3VudCA9IDA7XG4gIHB1YmxpYyByZWN5Y2xlZENvdW50ID0gMDtcbiAgcHVibGljIGFsZXJ0TWVzc2FnZTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgYWxlcnRUaW1lciA9IDA7XG5cbiAgcHJpdmF0ZSBkaXZpc2lvblRpbWVyID0gMDtcbiAgcHJpdmF0ZSByb2d1ZUVzY2FsYXRpb25UaW1lciA9IDA7XG4gIHByaXZhdGUgc2ltVGltZSA9IDA7XG4gIHByaXZhdGUgaHVkRW1pdEFjY3VtID0gMDtcbiAgcHJpdmF0ZSBybmdTdGF0ZSA9IDEzMzc0MjtcblxuICAvLyBVcGdyYWRlYWJsZSBtb2RpZmllcnNcbiAgcHJpdmF0ZSB0ZWxvbWVyZUxvc3NNdWx0ID0gMS4wO1xuICBwcml2YXRlIGVuZXJneVJlZ2VuQm9udXMgPSAwO1xuICBwcml2YXRlIHNlbm9seXRpY0Nvc3REaXNjb3VudCA9IDA7XG4gIHByaXZhdGUgcHJvYmVGaXJlTXVsdCA9IDEuMDtcbiAgcHJpdmF0ZSBhdXRvcGhhZ3lCb251cyA9IDA7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoKTtcbiAgICB0aGlzLmJ1aWxkSGV4TGF0dGljZSgpO1xuICAgIHRoaXMuc2VlZFRpdGxlU3RhdGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmFuZCgpOiBudW1iZXIge1xuICAgIC8vIERldGVybWluaXN0aWMgbXVsYmVycnkzMi1zdHlsZSBQUk5HIGZvciByZXBlYXRhYmxlIHNpbShzZWNvbmRzKVxuICAgIHRoaXMucm5nU3RhdGUgPSAodGhpcy5ybmdTdGF0ZSArIDB4NmQyYjc5ZjUpIHwgMDtcbiAgICBsZXQgdCA9IE1hdGguaW11bCh0aGlzLnJuZ1N0YXRlIF4gKHRoaXMucm5nU3RhdGUgPj4+IDE1KSwgMSB8IHRoaXMucm5nU3RhdGUpO1xuICAgIHQgPSAodCArIE1hdGguaW11bCh0IF4gKHQgPj4+IDcpLCA2MSB8IHQpKSBeIHQ7XG4gICAgcmV0dXJuICgodCBeICh0ID4+PiAxNCkpID4+PiAwKSAvIDQyOTQ5NjcyOTY7XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkSGV4TGF0dGljZSgpOiB2b2lkIHtcbiAgICB0aGlzLmNlbGxzID0gW107XG4gICAgY29uc3QgY29vcmRUb0lkID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcbiAgICBjb25zdCBSID0gQ09ORklHLkhFWF9SQURJVVM7XG5cbiAgICBsZXQgaWQgPSAwO1xuICAgIGZvciAobGV0IHEgPSAtUjsgcSA8PSBSOyBxKyspIHtcbiAgICAgIGNvbnN0IHIxID0gTWF0aC5tYXgoLVIsIC1xIC0gUik7XG4gICAgICBjb25zdCByMiA9IE1hdGgubWluKFIsIC1xICsgUik7XG4gICAgICBmb3IgKGxldCByID0gcjE7IHIgPD0gcjI7IHIrKykge1xuICAgICAgICBjb29yZFRvSWQuc2V0KGAke3F9LCR7cn1gLCBpZCk7XG4gICAgICAgIHRoaXMuY2VsbHMucHVzaCh7XG4gICAgICAgICAgaWQsXG4gICAgICAgICAgcSxcbiAgICAgICAgICByLFxuICAgICAgICAgIG5laWdoYm9yczogW10sXG4gICAgICAgICAga2luZDogJ2hlYWx0aHknLFxuICAgICAgICAgIHRlbG9tZXJlOiAxMDAsXG4gICAgICAgICAgaW5mbGFtbWF0aW9uOiAwLFxuICAgICAgICAgIHJlZ2VuUHJvZ3Jlc3M6IDAsXG4gICAgICAgICAgc3Rhc2lzVGltZXI6IDAsXG4gICAgICAgICAgYXV0b3BoYWd5Q29vbGRvd246IDAsXG4gICAgICAgICAgc3ByZWFkVGltZXI6IDAsXG4gICAgICAgICAgaHA6IDEsXG4gICAgICAgICAgcGhhc2U6IChpZCAqIDAuNjE4KSAlIChNYXRoLlBJICogMiksXG4gICAgICAgICAgZ2xpdGNoU2VlZDogaWQgKiAxNy4zLFxuICAgICAgICB9KTtcbiAgICAgICAgaWQrKztcbiAgICAgIH1cbiAgICB9XG5cbiAgICBmb3IgKGNvbnN0IGNlbGwgb2YgdGhpcy5jZWxscykge1xuICAgICAgZm9yIChjb25zdCBbZHEsIGRyXSBvZiBIRVhfRElSUykge1xuICAgICAgICBjb25zdCBuaWQgPSBjb29yZFRvSWQuZ2V0KGAke2NlbGwucSArIGRxfSwke2NlbGwuciArIGRyfWApO1xuICAgICAgICBpZiAobmlkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgICAgICBjZWxsLm5laWdoYm9ycy5wdXNoKG5pZCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNlZWRUaXRsZVN0YXRlKCk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ3RpdGxlJztcbiAgICB0aGlzLnByb2JlcyA9IFtdO1xuICAgIGZvciAoY29uc3QgY2VsbCBvZiB0aGlzLmNlbGxzKSB7XG4gICAgICBjZWxsLmtpbmQgPSAnaGVhbHRoeSc7XG4gICAgICBjZWxsLnRlbG9tZXJlID0gNzAgKyB0aGlzLnJhbmQoKSAqIDMwO1xuICAgICAgY2VsbC5pbmZsYW1tYXRpb24gPSAwO1xuICAgICAgY2VsbC5yZWdlblByb2dyZXNzID0gMDtcbiAgICAgIGNlbGwuc3Rhc2lzVGltZXIgPSAwO1xuICAgICAgY2VsbC5hdXRvcGhhZ3lDb29sZG93biA9IDA7XG4gICAgICBjZWxsLnNwcmVhZFRpbWVyID0gMDtcbiAgICAgIGNlbGwuaHAgPSAxO1xuICAgIH1cbiAgICAvLyBBZGQgMiBpbGx1c3RyYXRpdmUgc2VuZXNjZW50IGNlbGxzIG9uIHRoZSB0aXRsZSBiYWNrZHJvcCBzbyB0aGUgYWVzdGhldGljIHJlYWRzIGltbWVkaWF0ZWx5XG4gICAgaWYgKHRoaXMuY2VsbHMubGVuZ3RoID4gMjApIHtcbiAgICAgIHRoaXMuY2VsbHNbNF0ua2luZCA9ICdzZW5lc2NlbnQnO1xuICAgICAgdGhpcy5jZWxsc1s0XS50ZWxvbWVyZSA9IDA7XG4gICAgICB0aGlzLmNlbGxzWzRdLmluZmxhbW1hdGlvbiA9IDc1O1xuICAgICAgdGhpcy5jZWxsc1szMV0ua2luZCA9ICdzZW5lc2NlbnQnO1xuICAgICAgdGhpcy5jZWxsc1szMV0udGVsb21lcmUgPSAwO1xuICAgICAgdGhpcy5jZWxsc1szMV0uaW5mbGFtbWF0aW9uID0gNjU7XG4gICAgfVxuICAgIHRoaXMuYWRkUHJvYmUoKTtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydE5ld1J1bigpOiB2b2lkIHtcbiAgICB0aGlzLnJuZ1N0YXRlID0gMTMzNzQyICsgTWF0aC5mbG9vcihEYXRlLm5vdygpICUgMTAwMDApO1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMuZGVjYWRlID0gMTtcbiAgICB0aGlzLmRlY2FkZUVsYXBzZWQgPSAwO1xuICAgIHRoaXMudG90YWxBZ2UgPSBDT05GSUcuU1RBUlRfQUdFO1xuICAgIHRoaXMubWF4RW5lcmd5ID0gQ09ORklHLkJBU0VfTUFYX0VORVJHWTtcbiAgICB0aGlzLmVuZXJneSA9IENPTkZJRy5TVEFSVF9FTkVSR1k7XG4gICAgdGhpcy5zdGFiaWxpdHkgPSBDT05GSUcuU1RBUlRfU1RBQklMSVRZO1xuICAgIHRoaXMuc2VsZWN0ZWRUb29sID0gJ3JlcGFpcic7XG4gICAgdGhpcy5idXJzdENvb2xkb3duID0gMDtcbiAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgIHRoaXMuc3BlZWQgPSAxO1xuICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIHRoaXMucHVyZ2VkQ291bnQgPSAwO1xuICAgIHRoaXMucmVwYWlyZWRDb3VudCA9IDA7XG4gICAgdGhpcy5yZWN5Y2xlZENvdW50ID0gMDtcbiAgICB0aGlzLmFsZXJ0TWVzc2FnZSA9IG51bGw7XG4gICAgdGhpcy5hbGVydFRpbWVyID0gMDtcbiAgICB0aGlzLmRpdmlzaW9uVGltZXIgPSAzLjI7XG4gICAgdGhpcy5yb2d1ZUVzY2FsYXRpb25UaW1lciA9IDkuNTtcbiAgICB0aGlzLnNpbVRpbWUgPSAwO1xuXG4gICAgdGhpcy50ZWxvbWVyZUxvc3NNdWx0ID0gMS4wO1xuICAgIHRoaXMuZW5lcmd5UmVnZW5Cb251cyA9IDA7XG4gICAgdGhpcy5zZW5vbHl0aWNDb3N0RGlzY291bnQgPSAwO1xuICAgIHRoaXMucHJvYmVGaXJlTXVsdCA9IDEuMDtcbiAgICB0aGlzLmF1dG9waGFneUJvbnVzID0gMDtcblxuICAgIHRoaXMucHJvYmVzID0gW107XG5cbiAgICBmb3IgKGNvbnN0IGNlbGwgb2YgdGhpcy5jZWxscykge1xuICAgICAgY2VsbC5raW5kID0gJ2hlYWx0aHknO1xuICAgICAgY2VsbC50ZWxvbWVyZSA9IDY2ICsgdGhpcy5yYW5kKCkgKiAzNDtcbiAgICAgIGNlbGwuaW5mbGFtbWF0aW9uID0gMDtcbiAgICAgIGNlbGwucmVnZW5Qcm9ncmVzcyA9IDA7XG4gICAgICBjZWxsLnN0YXNpc1RpbWVyID0gMDtcbiAgICAgIGNlbGwuYXV0b3BoYWd5Q29vbGRvd24gPSAwO1xuICAgICAgY2VsbC5zcHJlYWRUaW1lciA9IDA7XG4gICAgICBjZWxsLmhwID0gMTtcbiAgICB9XG5cbiAgICAvLyBTZWVkIGEgY291cGxlIG9mIGZyYXllZCBjZWxscyAmIDEgZWFybHkgc2VuZXNjZW50IGNlbGwgc28gdGhlIHBsYXllciBjYW4gYWN0IHJpZ2h0IGF3YXlcbiAgICBjb25zdCBmcmF5ZWRJbmRpY2VzID0gWzYsIDE0LCAyNCwgMjldO1xuICAgIGZvciAoY29uc3QgaWR4IG9mIGZyYXllZEluZGljZXMpIHtcbiAgICAgIGlmICh0aGlzLmNlbGxzW2lkeF0pIHtcbiAgICAgICAgdGhpcy5jZWxsc1tpZHhdLnRlbG9tZXJlID0gMzYgKyB0aGlzLnJhbmQoKSAqIDE0O1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAodGhpcy5jZWxsc1syXSkge1xuICAgICAgdGhpcy5jZWxsc1syXS5raW5kID0gJ3NlbmVzY2VudCc7XG4gICAgICB0aGlzLmNlbGxzWzJdLnRlbG9tZXJlID0gMDtcbiAgICAgIHRoaXMuY2VsbHNbMl0uaW5mbGFtbWF0aW9uID0gNTU7XG4gICAgICB0aGlzLmNlbGxzWzJdLmhwID0gMTtcbiAgICB9XG5cbiAgICB0aGlzLmVtaXRIdWQoKTtcbiAgfVxuXG4gIHB1YmxpYyBhZGRQcm9iZSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5wcm9iZXMubGVuZ3RoID49IENPTkZJRy5NQVhfUFJPQkVTKSByZXR1cm47XG4gICAgY29uc3QgaWR4ID0gdGhpcy5wcm9iZXMubGVuZ3RoO1xuICAgIHRoaXMucHJvYmVzLnB1c2goe1xuICAgICAgaWQ6IGlkeCxcbiAgICAgIGFuZ2xlOiAoaWR4ICogTWF0aC5QSSAqIDIpIC8gTWF0aC5tYXgoMSwgaWR4ICsgMSksXG4gICAgICBvcmJpdFJhZGl1c0ZhY3RvcjogMC45MiArIChpZHggJSAyKSAqIDAuMTQsXG4gICAgICBzcGVlZDogKGlkeCAlIDIgPT09IDAgPyAxIDogLTEpICogKDAuNDggKyBpZHggKiAwLjA1KSxcbiAgICAgIGZpcmVDb29sZG93bjogMS4wICsgaWR4ICogMC40LFxuICAgICAgeDogMCxcbiAgICAgIHk6IDAsXG4gICAgICB0YXJnZXRDZWxsSWQ6IG51bGwsXG4gICAgICBiZWFtVGltZXI6IDAsXG4gICAgICBiZWFtVGFyZ2V0WDogMCxcbiAgICAgIGJlYW1UYXJnZXRZOiAwLFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIGdldFJlcGFpckNvc3QoKTogbnVtYmVyIHtcbiAgICByZXR1cm4gQ09ORklHLlJFUEFJUl9DT1NUO1xuICB9XG5cbiAgcHVibGljIGdldFNlbm9seXRpY0Nvc3QoKTogbnVtYmVyIHtcbiAgICByZXR1cm4gTWF0aC5tYXgoMTIsIENPTkZJRy5TRU5PTFlUSUNfQ09TVCAtIHRoaXMuc2Vub2x5dGljQ29zdERpc2NvdW50KTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRBdXRvcGhhZ3lHYWluKCk6IG51bWJlciB7XG4gICAgcmV0dXJuIENPTkZJRy5BVVRPUEhBR1lfR0FJTiArIHRoaXMuYXV0b3BoYWd5Qm9udXM7XG4gIH1cblxuICBwdWJsaWMgc2VsZWN0VG9vbCh0b29sOiBUb29sSWQpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zZWxlY3RlZFRvb2wgPT09IHRvb2wpIHJldHVybjtcbiAgICB0aGlzLnNlbGVjdGVkVG9vbCA9IHRvb2w7XG4gICAgdGhpcy5lbWl0KCdzZngnLCAnY2xpY2snKTtcbiAgICB0aGlzLmVtaXRIdWQoKTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVQYXVzZSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIHRoaXMucGF1c2VkID0gIXRoaXMucGF1c2VkO1xuICAgIHRoaXMuZW1pdCgnc2Z4JywgJ2NsaWNrJyk7XG4gICAgdGhpcy5lbWl0SHVkKCk7XG4gIH1cblxuICBwdWJsaWMgc2V0UGF1c2VkKHA6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnBhdXNlZCA9IHA7XG4gICAgdGhpcy5lbWl0SHVkKCk7XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlU3BlZWQoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICB0aGlzLnNwZWVkID0gdGhpcy5zcGVlZCA9PT0gMSA/IDIgOiAxO1xuICAgIHRoaXMuZW1pdCgnc2Z4JywgJ2NsaWNrJyk7XG4gICAgdGhpcy5lbWl0SHVkKCk7XG4gIH1cblxuICBwdWJsaWMgZ2V0Q2VsbHNJblJhZGl1cyhjZW50ZXJJZDogbnVtYmVyLCByYWRpdXM6IG51bWJlcik6IG51bWJlcltdIHtcbiAgICBjb25zdCBjZW50ZXIgPSB0aGlzLmNlbGxzW2NlbnRlcklkXTtcbiAgICBpZiAoIWNlbnRlcikgcmV0dXJuIFtdO1xuICAgIGNvbnN0IHJlc3VsdDogbnVtYmVyW10gPSBbXTtcbiAgICBmb3IgKGNvbnN0IGMgb2YgdGhpcy5jZWxscykge1xuICAgICAgY29uc3QgZHEgPSBjLnEgLSBjZW50ZXIucTtcbiAgICAgIGNvbnN0IGRyID0gYy5yIC0gY2VudGVyLnI7XG4gICAgICBjb25zdCBkaXN0ID0gKE1hdGguYWJzKGRxKSArIE1hdGguYWJzKGRxICsgZHIpICsgTWF0aC5hYnMoZHIpKSAvIDI7XG4gICAgICBpZiAoZGlzdCA8PSByYWRpdXMpIHtcbiAgICAgICAgcmVzdWx0LnB1c2goYy5pZCk7XG4gICAgICB9XG4gICAgfVxuICAgIHJldHVybiByZXN1bHQ7XG4gIH1cblxuICBwdWJsaWMgdXNlVG9vbEF0Q2VsbChjZWxsSWQ6IG51bWJlcik6IGJvb2xlYW4ge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMucGF1c2VkKSByZXR1cm4gZmFsc2U7XG4gICAgY29uc3QgY2VsbCA9IHRoaXMuY2VsbHNbY2VsbElkXTtcbiAgICBpZiAoIWNlbGwpIHJldHVybiBmYWxzZTtcblxuICAgIGlmICh0aGlzLnNlbGVjdGVkVG9vbCA9PT0gJ3JlcGFpcicpIHtcbiAgICAgIGNvbnN0IGNvc3QgPSB0aGlzLmdldFJlcGFpckNvc3QoKTtcbiAgICAgIGlmIChjZWxsLmtpbmQgIT09ICdoZWFsdGh5JykgcmV0dXJuIGZhbHNlO1xuICAgICAgaWYgKGNlbGwudGVsb21lcmUgPj0gOTggJiYgY2VsbC5pbmZsYW1tYXRpb24gPCA1KSByZXR1cm4gZmFsc2U7XG4gICAgICBpZiAodGhpcy5lbmVyZ3kgPCBjb3N0KSByZXR1cm4gZmFsc2U7XG5cbiAgICAgIHRoaXMuZW5lcmd5IC09IGNvc3Q7XG4gICAgICBjZWxsLnRlbG9tZXJlID0gTWF0aC5taW4oMTAwLCBjZWxsLnRlbG9tZXJlICsgQ09ORklHLlJFUEFJUl9URUxPTUVSRV9BTU9VTlQpO1xuICAgICAgY2VsbC5pbmZsYW1tYXRpb24gPSBNYXRoLm1heCgwLCBjZWxsLmluZmxhbW1hdGlvbiAtIENPTkZJRy5SRVBBSVJfSU5GTEFNTUFUSU9OX1JFRFVDRSk7XG4gICAgICB0aGlzLnJlcGFpcmVkQ291bnQrKztcbiAgICAgIHRoaXMuc2NvcmUgKz0gMTU7XG4gICAgICB0aGlzLmVtaXQoJ3NmeCcsICdyZXBhaXInKTtcbiAgICAgIHRoaXMuZW1pdCgndmZ4JywgeyB0eXBlOiAncmVwYWlyJywgY2VsbElkIH0pO1xuICAgICAgdGhpcy5lbWl0KCd2ZngnLCB7IHR5cGU6ICdmbG9hdGluZ1RleHQnLCBjZWxsSWQsIHRleHQ6ICdSRVBBSVJFRCcsIGNvbG9yOiAnIzJlZThkNScgfSk7XG4gICAgICB0aGlzLmVtaXRIdWQoKTtcbiAgICAgIHJldHVybiB0cnVlO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnNlbGVjdGVkVG9vbCA9PT0gJ2F1dG9waGFneScpIHtcbiAgICAgIGlmIChjZWxsLmF1dG9waGFneUNvb2xkb3duID4gMCkgcmV0dXJuIGZhbHNlO1xuICAgICAgY29uc3QgZ2FpbiA9IHRoaXMuZ2V0QXV0b3BoYWd5R2FpbigpO1xuXG4gICAgICBpZiAoY2VsbC5raW5kID09PSAnaGVhbHRoeScgJiYgKGNlbGwudGVsb21lcmUgPD0gQ09ORklHLkFVVE9QSEFHWV9URUxPTUVSRV9USFJFU0hPTEQgfHwgY2VsbC5pbmZsYW1tYXRpb24gPj0gMTgpKSB7XG4gICAgICAgIGNlbGwudGVsb21lcmUgPSBNYXRoLm1pbigxMDAsIGNlbGwudGVsb21lcmUgKyAzNCk7XG4gICAgICAgIGNlbGwuaW5mbGFtbWF0aW9uID0gMDtcbiAgICAgICAgY2VsbC5hdXRvcGhhZ3lDb29sZG93biA9IENPTkZJRy5BVVRPUEhBR1lfQ09PTERPV047XG4gICAgICAgIHRoaXMuZW5lcmd5ID0gTWF0aC5taW4odGhpcy5tYXhFbmVyZ3ksIHRoaXMuZW5lcmd5ICsgZ2Fpbik7XG4gICAgICAgIHRoaXMucmVjeWNsZWRDb3VudCsrO1xuICAgICAgICB0aGlzLnNjb3JlICs9IDIwO1xuICAgICAgICB0aGlzLmVtaXQoJ3NmeCcsICdhdXRvcGhhZ3knKTtcbiAgICAgICAgdGhpcy5lbWl0KCd2ZngnLCB7IHR5cGU6ICdhdXRvcGhhZ3knLCBjZWxsSWQgfSk7XG4gICAgICAgIHRoaXMuZW1pdCgndmZ4JywgeyB0eXBlOiAnZmxvYXRpbmdUZXh0JywgY2VsbElkLCB0ZXh0OiBgKyR7Z2Fpbn0gQVRQYCwgY29sb3I6ICcjNmNmMGE4JyB9KTtcbiAgICAgICAgdGhpcy5lbWl0SHVkKCk7XG4gICAgICAgIHJldHVybiB0cnVlO1xuICAgICAgfVxuXG4gICAgICBpZiAoY2VsbC5raW5kID09PSAnc2VuZXNjZW50Jykge1xuICAgICAgICAvLyBTdHJpcHMgaW5mbGFtbWF0b3J5IGdvbyBhbmQgeWllbGRzIHBhcnRpYWwgQVRQOyB3ZWFrZW5zIHN0dWJib3JuIHpvbWJpZVxuICAgICAgICBjZWxsLmluZmxhbW1hdGlvbiA9IE1hdGgubWF4KDAsIGNlbGwuaW5mbGFtbWF0aW9uIC0gNTApO1xuICAgICAgICBjZWxsLmF1dG9waGFneUNvb2xkb3duID0gQ09ORklHLkFVVE9QSEFHWV9DT09MRE9XTjtcbiAgICAgICAgY29uc3QgcGFydGlhbEdhaW4gPSBNYXRoLnJvdW5kKGdhaW4gKiAwLjYpO1xuICAgICAgICB0aGlzLmVuZXJneSA9IE1hdGgubWluKHRoaXMubWF4RW5lcmd5LCB0aGlzLmVuZXJneSArIHBhcnRpYWxHYWluKTtcbiAgICAgICAgY2VsbC5ocCAtPSAxO1xuICAgICAgICBpZiAoY2VsbC5ocCA8PSAwKSB7XG4gICAgICAgICAgdGhpcy5jbGVhckNlbGxUb1JlZ2VuZXJhdGUoY2VsbCk7XG4gICAgICAgICAgdGhpcy5wdXJnZWRDb3VudCsrO1xuICAgICAgICAgIHRoaXMuc2NvcmUgKz0gMzU7XG4gICAgICAgICAgdGhpcy5lbWl0KCd2ZngnLCB7IHR5cGU6ICdmbG9hdGluZ1RleHQnLCBjZWxsSWQsIHRleHQ6IGBSRUNZQ0xFRCArJHtwYXJ0aWFsR2Fpbn1gLCBjb2xvcjogJyM2Y2YwYTgnIH0pO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMuZW1pdCgndmZ4JywgeyB0eXBlOiAnZmxvYXRpbmdUZXh0JywgY2VsbElkLCB0ZXh0OiBgR09PIENMRUFSRUQgKyR7cGFydGlhbEdhaW59YCwgY29sb3I6ICcjZmZiODMwJyB9KTtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLmVtaXQoJ3NmeCcsICdhdXRvcGhhZ3knKTtcbiAgICAgICAgdGhpcy5lbWl0KCd2ZngnLCB7IHR5cGU6ICdhdXRvcGhhZ3knLCBjZWxsSWQgfSk7XG4gICAgICAgIHRoaXMuZW1pdEh1ZCgpO1xuICAgICAgICByZXR1cm4gdHJ1ZTtcbiAgICAgIH1cblxuICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnNlbGVjdGVkVG9vbCA9PT0gJ3Nlbm9seXRpYycpIHtcbiAgICAgIGNvbnN0IGNvc3QgPSB0aGlzLmdldFNlbm9seXRpY0Nvc3QoKTtcbiAgICAgIGlmICh0aGlzLmVuZXJneSA8IGNvc3QpIHJldHVybiBmYWxzZTtcblxuICAgICAgY29uc3QgYWZmZWN0ZWQgPSB0aGlzLmdldENlbGxzSW5SYWRpdXMoY2VsbElkLCAxKTtcbiAgICAgIGxldCBjbGVhcmVkQW55ID0gMDtcbiAgICAgIGxldCBoaXRIZWFsdGh5T25seSA9IHRydWU7XG5cbiAgICAgIGZvciAoY29uc3QgaWQgb2YgYWZmZWN0ZWQpIHtcbiAgICAgICAgY29uc3QgYyA9IHRoaXMuY2VsbHNbaWRdO1xuICAgICAgICBpZiAoYy5raW5kID09PSAnc2VuZXNjZW50JyB8fCBjLmtpbmQgPT09ICdyb2d1ZScpIHtcbiAgICAgICAgICBoaXRIZWFsdGh5T25seSA9IGZhbHNlO1xuICAgICAgICAgIGNvbnN0IHdhc1JvZ3VlID0gYy5raW5kID09PSAncm9ndWUnO1xuICAgICAgICAgIHRoaXMuY2xlYXJDZWxsVG9SZWdlbmVyYXRlKGMpO1xuICAgICAgICAgIGNsZWFyZWRBbnkrKztcbiAgICAgICAgICB0aGlzLnB1cmdlZENvdW50Kys7XG4gICAgICAgICAgdGhpcy5zY29yZSArPSB3YXNSb2d1ZSA/IDc1IDogNDA7XG4gICAgICAgIH0gZWxzZSBpZiAoYy5raW5kID09PSAnaGVhbHRoeScpIHtcbiAgICAgICAgICBjLmluZmxhbW1hdGlvbiA9IE1hdGgubWF4KDAsIGMuaW5mbGFtbWF0aW9uIC0gNDUpO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIHRoaXMuZW5lcmd5IC09IGNvc3Q7XG4gICAgICBpZiAoaGl0SGVhbHRoeU9ubHkpIHtcbiAgICAgICAgdGhpcy5zdGFiaWxpdHkgPSBNYXRoLm1heCgwLCB0aGlzLnN0YWJpbGl0eSAtIENPTkZJRy5TRU5PTFlUSUNfSEVBTFRIWV9TVEFCSUxJVFlfUEVOQUxUWSk7XG4gICAgICAgIHRoaXMuZW1pdCgndmZ4JywgeyB0eXBlOiAnZmxvYXRpbmdUZXh0JywgY2VsbElkLCB0ZXh0OiAnSEVBTFRIWSBISVQgLTMlJywgY29sb3I6ICcjZmY4YTY1JyB9KTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuZW1pdCgndmZ4Jywge1xuICAgICAgICAgIHR5cGU6ICdmbG9hdGluZ1RleHQnLFxuICAgICAgICAgIGNlbGxJZCxcbiAgICAgICAgICB0ZXh0OiBjbGVhcmVkQW55ID4gMSA/IGBQVVJHRUQgeCR7Y2xlYXJlZEFueX1gIDogJ1BVUkdFRCcsXG4gICAgICAgICAgY29sb3I6ICcjZmZiODMwJyxcbiAgICAgICAgfSk7XG4gICAgICB9XG5cbiAgICAgIHRoaXMuZW1pdCgnc2Z4JywgJ3Nlbm9seXRpYycpO1xuICAgICAgdGhpcy5lbWl0KCd2ZngnLCB7IHR5cGU6ICdzZW5vbHl0aWMnLCBjZWxsSWQsIHJhZGl1c0NlbGxzOiAxIH0pO1xuICAgICAgdGhpcy5lbWl0SHVkKCk7XG4gICAgICByZXR1cm4gdHJ1ZTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zZWxlY3RlZFRvb2wgPT09ICdidXJzdCcpIHtcbiAgICAgIGlmICh0aGlzLmJ1cnN0Q29vbGRvd24gPiAwKSByZXR1cm4gZmFsc2U7XG4gICAgICB0aGlzLmJ1cnN0Q29vbGRvd24gPSBDT05GSUcuQlVSU1RfQ09PTERPV047XG4gICAgICB0aGlzLmVuZXJneSA9IE1hdGgubWluKHRoaXMubWF4RW5lcmd5LCB0aGlzLmVuZXJneSArIENPTkZJRy5CVVJTVF9CT05VU19FTkVSR1kpO1xuXG4gICAgICBjb25zdCBhZmZlY3RlZCA9IHRoaXMuZ2V0Q2VsbHNJblJhZGl1cyhjZWxsSWQsIDIpO1xuICAgICAgZm9yIChjb25zdCBpZCBvZiBhZmZlY3RlZCkge1xuICAgICAgICBjb25zdCBjID0gdGhpcy5jZWxsc1tpZF07XG4gICAgICAgIGMuc3Rhc2lzVGltZXIgPSBNYXRoLm1heChjLnN0YXNpc1RpbWVyLCBDT05GSUcuQlVSU1RfU1RBU0lTX0RVUkFUSU9OKTtcbiAgICAgICAgYy5pbmZsYW1tYXRpb24gPSBNYXRoLm1heCgwLCBjLmluZmxhbW1hdGlvbiAtIDM1KTtcbiAgICAgIH1cblxuICAgICAgdGhpcy5zY29yZSArPSAzMDtcbiAgICAgIHRoaXMuZW1pdCgnc2Z4JywgJ2J1cnN0Jyk7XG4gICAgICB0aGlzLmVtaXQoJ3ZmeCcsIHsgdHlwZTogJ2J1cnN0JywgY2VsbElkLCByYWRpdXNDZWxsczogMiB9KTtcbiAgICAgIHRoaXMuZW1pdCgndmZ4Jywge1xuICAgICAgICB0eXBlOiAnZmxvYXRpbmdUZXh0JyxcbiAgICAgICAgY2VsbElkLFxuICAgICAgICB0ZXh0OiBgU1RBU0lTICske0NPTkZJRy5CVVJTVF9CT05VU19FTkVSR1l9IEFUUGAsXG4gICAgICAgIGNvbG9yOiAnIzYyZjJmZicsXG4gICAgICB9KTtcbiAgICAgIHRoaXMuZW1pdEh1ZCgpO1xuICAgICAgcmV0dXJuIHRydWU7XG4gICAgfVxuXG4gICAgcmV0dXJuIGZhbHNlO1xuICB9XG5cbiAgcHJpdmF0ZSBjbGVhckNlbGxUb1JlZ2VuZXJhdGUoY2VsbDogQ2VsbE5vZGUpOiB2b2lkIHtcbiAgICBjZWxsLmtpbmQgPSAncmVnZW5lcmF0aW5nJztcbiAgICBjZWxsLnRlbG9tZXJlID0gMDtcbiAgICBjZWxsLmluZmxhbW1hdGlvbiA9IDA7XG4gICAgY2VsbC5yZWdlblByb2dyZXNzID0gMDtcbiAgICBjZWxsLnNwcmVhZFRpbWVyID0gMDtcbiAgICBjZWxsLmhwID0gMTtcbiAgfVxuXG4gIHB1YmxpYyBzdGVwKHJhd0R0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKHJhd0R0LCAwLjEpO1xuICAgIHRoaXMuc2ltVGltZSArPSBkdDtcblxuICAgIC8vIE9uIHRpdGxlIHNjcmVlbiwgYW5pbWF0ZSBnZW50bGUgYW1iaWVudCBicmVhdGhpbmcgKyBwcm9iZSBvcmJpdCBvbmx5XG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICB0aGlzLnVwZGF0ZVByb2Jlc1Zpc3VhbE9ubHkoZHQpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMucGF1c2VkKSB7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgY29uc3Qgc2NhbGVkRHQgPSBkdCAqIHRoaXMuc3BlZWQ7XG5cbiAgICAvLyBBbGVydCBiYW5uZXIgZmFkZVxuICAgIGlmICh0aGlzLmFsZXJ0VGltZXIgPiAwKSB7XG4gICAgICB0aGlzLmFsZXJ0VGltZXIgPSBNYXRoLm1heCgwLCB0aGlzLmFsZXJ0VGltZXIgLSBkdCk7XG4gICAgICBpZiAodGhpcy5hbGVydFRpbWVyID09PSAwKSB7XG4gICAgICAgIHRoaXMuYWxlcnRNZXNzYWdlID0gbnVsbDtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBDb29sZG93bnNcbiAgICBpZiAodGhpcy5idXJzdENvb2xkb3duID4gMCkge1xuICAgICAgdGhpcy5idXJzdENvb2xkb3duID0gTWF0aC5tYXgoMCwgdGhpcy5idXJzdENvb2xkb3duIC0gc2NhbGVkRHQpO1xuICAgIH1cblxuICAgIC8vIERlY2FkZSBwcm9ncmVzc2lvblxuICAgIHRoaXMuZGVjYWRlRWxhcHNlZCArPSBzY2FsZWREdDtcbiAgICBjb25zdCBkZWNhZGVGcmFjID0gTWF0aC5taW4oMSwgdGhpcy5kZWNhZGVFbGFwc2VkIC8gQ09ORklHLkRFQ0FERV9EVVJBVElPTl9TRUMpO1xuICAgIHRoaXMudG90YWxBZ2UgPSBDT05GSUcuU1RBUlRfQUdFICsgKHRoaXMuZGVjYWRlIC0gMSArIGRlY2FkZUZyYWMpICogQ09ORklHLllFQVJTX1BFUl9ERUNBREU7XG5cbiAgICAvLyBEaXZpc2lvbiBjbG9ja3dvcmsgd2F2ZVxuICAgIGNvbnN0IGRpdkludGVydmFsID0gTWF0aC5tYXgoXG4gICAgICBDT05GSUcuTUlOX0RJVklTSU9OX0lOVEVSVkFMLFxuICAgICAgQ09ORklHLkJBU0VfRElWSVNJT05fSU5URVJWQUwgLSAodGhpcy5kZWNhZGUgLSAxKSAqIDAuMzVcbiAgICApO1xuICAgIHRoaXMuZGl2aXNpb25UaW1lciAtPSBzY2FsZWREdDtcbiAgICBpZiAodGhpcy5kaXZpc2lvblRpbWVyIDw9IDApIHtcbiAgICAgIHRoaXMuZGl2aXNpb25UaW1lciArPSBkaXZJbnRlcnZhbDtcbiAgICAgIHRoaXMucnVuRGl2aXNpb25DeWNsZSgpO1xuICAgIH1cblxuICAgIC8vIEVzY2FsYXRpbmcgcm9ndWUgbm9kZSBwcmVzc3VyZVxuICAgIHRoaXMucm9ndWVFc2NhbGF0aW9uVGltZXIgLT0gc2NhbGVkRHQ7XG4gICAgaWYgKHRoaXMucm9ndWVFc2NhbGF0aW9uVGltZXIgPD0gMCkge1xuICAgICAgY29uc3QgbmV4dENoZWNrID0gTWF0aC5tYXgoNC4wLCA5LjUgLSAodGhpcy5kZWNhZGUgLSAxKSAqIDAuOSk7XG4gICAgICB0aGlzLnJvZ3VlRXNjYWxhdGlvblRpbWVyID0gbmV4dENoZWNrO1xuICAgICAgdGhpcy50cnlFc2NhbGF0ZVJvZ3VlKCk7XG4gICAgfVxuXG4gICAgLy8gUGVyLWNlbGwgc2ltdWxhdGlvblxuICAgIGxldCBoZWFsdGh5Q291bnQgPSAwO1xuICAgIGxldCBzZW5lc2NlbnRDb3VudCA9IDA7XG4gICAgbGV0IHJvZ3VlQ291bnQgPSAwO1xuXG4gICAgY29uc3Qgc3ByZWFkSW50ZXJ2YWwgPSBNYXRoLm1heChcbiAgICAgIENPTkZJRy5ST0dVRV9NSU5fU1BSRUFEX0lOVEVSVkFMLFxuICAgICAgQ09ORklHLlJPR1VFX1NQUkVBRF9CQVNFX0lOVEVSVkFMIC0gKHRoaXMuZGVjYWRlIC0gMSkgKiAwLjMyXG4gICAgKTtcblxuICAgIGZvciAoY29uc3QgY2VsbCBvZiB0aGlzLmNlbGxzKSB7XG4gICAgICBpZiAoY2VsbC5zdGFzaXNUaW1lciA+IDApIHtcbiAgICAgICAgY2VsbC5zdGFzaXNUaW1lciA9IE1hdGgubWF4KDAsIGNlbGwuc3Rhc2lzVGltZXIgLSBzY2FsZWREdCk7XG4gICAgICB9XG4gICAgICBpZiAoY2VsbC5hdXRvcGhhZ3lDb29sZG93biA+IDApIHtcbiAgICAgICAgY2VsbC5hdXRvcGhhZ3lDb29sZG93biA9IE1hdGgubWF4KDAsIGNlbGwuYXV0b3BoYWd5Q29vbGRvd24gLSBzY2FsZWREdCk7XG4gICAgICB9XG5cbiAgICAgIGNvbnN0IHN0YXNpc011bHQgPSBjZWxsLnN0YXNpc1RpbWVyID4gMCA/IDAuMjUgOiAxLjA7XG5cbiAgICAgIGlmIChjZWxsLmtpbmQgPT09ICdoZWFsdGh5Jykge1xuICAgICAgICBoZWFsdGh5Q291bnQrKztcbiAgICAgICAgLy8gTmF0dXJhbCBzbG93IHRlbG9tZXJlIHdlYXIgYWNjZWxlcmF0ZWQgYnkgbG9jYWwgaW5mbGFtbWF0aW9uXG4gICAgICAgIGNvbnN0IGluZmxXZWFyID0gKGNlbGwuaW5mbGFtbWF0aW9uIC8gMTAwKSAqIDUuMjtcbiAgICAgICAgY2VsbC50ZWxvbWVyZSA9IE1hdGgubWF4KDAsIGNlbGwudGVsb21lcmUgLSAoMC41NSArIGluZmxXZWFyKSAqIHRoaXMudGVsb21lcmVMb3NzTXVsdCAqIHN0YXNpc011bHQgKiBzY2FsZWREdCk7XG4gICAgICAgIGNlbGwuaW5mbGFtbWF0aW9uID0gTWF0aC5tYXgoMCwgY2VsbC5pbmZsYW1tYXRpb24gLSBDT05GSUcuSU5GTEFNTUFUSU9OX0RFQ0FZX1JBVEUgKiBzY2FsZWREdCk7XG5cbiAgICAgICAgaWYgKGNlbGwudGVsb21lcmUgPD0gMCkge1xuICAgICAgICAgIGNlbGwua2luZCA9ICdzZW5lc2NlbnQnO1xuICAgICAgICAgIGNlbGwuaW5mbGFtbWF0aW9uID0gNDU7XG4gICAgICAgICAgY2VsbC5ocCA9IHRoaXMuZGVjYWRlID49IDMgPyAyIDogMTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChjZWxsLmtpbmQgPT09ICdzZW5lc2NlbnQnKSB7XG4gICAgICAgIHNlbmVzY2VudENvdW50Kys7XG4gICAgICAgIGNlbGwuaW5mbGFtbWF0aW9uID0gTWF0aC5taW4oMTAwLCBjZWxsLmluZmxhbW1hdGlvbiArIDQuNSAqIHN0YXNpc011bHQgKiBzY2FsZWREdCk7XG5cbiAgICAgICAgLy8gTGVhayBpbmZsYW1tYXRvcnkgZ29vIG9udG8gYWxsIG5laWdoYm9yc1xuICAgICAgICBmb3IgKGNvbnN0IG5pZCBvZiBjZWxsLm5laWdoYm9ycykge1xuICAgICAgICAgIGNvbnN0IG5iID0gdGhpcy5jZWxsc1tuaWRdO1xuICAgICAgICAgIGlmIChuYi5raW5kID09PSAnaGVhbHRoeScpIHtcbiAgICAgICAgICAgIG5iLmluZmxhbW1hdGlvbiA9IE1hdGgubWluKDEwMCwgbmIuaW5mbGFtbWF0aW9uICsgQ09ORklHLklORkxBTU1BVElPTl9MRUFLX1JBVEUgKiBzdGFzaXNNdWx0ICogc2NhbGVkRHQpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChjZWxsLmtpbmQgPT09ICdyb2d1ZScpIHtcbiAgICAgICAgcm9ndWVDb3VudCsrO1xuICAgICAgICBjZWxsLmluZmxhbW1hdGlvbiA9IDEwMDtcbiAgICAgICAgY2VsbC5zcHJlYWRUaW1lciArPSBzY2FsZWREdCAqIHN0YXNpc011bHQ7XG5cbiAgICAgICAgaWYgKGNlbGwuc3ByZWFkVGltZXIgPj0gc3ByZWFkSW50ZXJ2YWwpIHtcbiAgICAgICAgICBjZWxsLnNwcmVhZFRpbWVyID0gMDtcbiAgICAgICAgICB0aGlzLnNwcmVhZFJvZ3VlRnJvbShjZWxsKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChjZWxsLmtpbmQgPT09ICdyZWdlbmVyYXRpbmcnKSB7XG4gICAgICAgIC8vIFJlZ2VuZXJhdGUgZmFzdGVyIHdoZW4gc3Vycm91bmRlZCBieSBoZWFsdGh5IG5laWdoYm9yc1xuICAgICAgICBsZXQgaGVhbHRoeU5laWdoYm9ycyA9IDA7XG4gICAgICAgIGZvciAoY29uc3QgbmlkIG9mIGNlbGwubmVpZ2hib3JzKSB7XG4gICAgICAgICAgaWYgKHRoaXMuY2VsbHNbbmlkXS5raW5kID09PSAnaGVhbHRoeScpIGhlYWx0aHlOZWlnaGJvcnMrKztcbiAgICAgICAgfVxuICAgICAgICBjb25zdCByZWdlblNwZWVkID0gMC4yNCArIGhlYWx0aHlOZWlnaGJvcnMgKiAwLjA4O1xuICAgICAgICBjZWxsLnJlZ2VuUHJvZ3Jlc3MgKz0gcmVnZW5TcGVlZCAqIHNjYWxlZER0O1xuICAgICAgICBpZiAoY2VsbC5yZWdlblByb2dyZXNzID49IDEpIHtcbiAgICAgICAgICBjZWxsLmtpbmQgPSAnaGVhbHRoeSc7XG4gICAgICAgICAgY2VsbC50ZWxvbWVyZSA9IDg0ICsgdGhpcy5yYW5kKCkgKiAxNDtcbiAgICAgICAgICBjZWxsLmluZmxhbW1hdGlvbiA9IDA7XG4gICAgICAgICAgY2VsbC5yZWdlblByb2dyZXNzID0gMDtcbiAgICAgICAgICBjZWxsLmhwID0gMTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBhdXRvbWF0ZWQgbWljcm8tcHJvYmVzXG4gICAgdGhpcy51cGRhdGVQcm9iZXMoc2NhbGVkRHQpO1xuXG4gICAgLy8gRW5lcmd5IHJlZ2VuZXJhdGlvblxuICAgIGNvbnN0IGVuZXJneUdhaW4gPVxuICAgICAgKENPTkZJRy5QQVNTSVZFX0VORVJHWV9SRUdFTiArXG4gICAgICAgIGhlYWx0aHlDb3VudCAqIENPTkZJRy5CQVNFX0VORVJHWV9SRUdFTl9QRVJfSEVBTFRIWSArXG4gICAgICAgIHRoaXMuZW5lcmd5UmVnZW5Cb251cykgKlxuICAgICAgc2NhbGVkRHQ7XG4gICAgdGhpcy5lbmVyZ3kgPSBNYXRoLm1pbih0aGlzLm1heEVuZXJneSwgdGhpcy5lbmVyZ3kgKyBlbmVyZ3lHYWluKTtcblxuICAgIC8vIFRpc3N1ZSBzdGFiaWxpdHkgYmFsYW5jZVxuICAgIGNvbnN0IGRyYWluID1cbiAgICAgIHNlbmVzY2VudENvdW50ICogQ09ORklHLlNUQUJJTElUWV9EUkFJTl9QRVJfU0VORVNDRU5UICtcbiAgICAgIHJvZ3VlQ291bnQgKiBDT05GSUcuU1RBQklMSVRZX0RSQUlOX1BFUl9ST0dVRTtcbiAgICBjb25zdCBoZWFsdGh5UmF0aW8gPSBoZWFsdGh5Q291bnQgLyB0aGlzLmNlbGxzLmxlbmd0aDtcbiAgICBjb25zdCByZWNvdmVyeSA9IHJvZ3VlQ291bnQgPT09IDAgJiYgaGVhbHRoeVJhdGlvID4gMC42NSA/IENPTkZJRy5TVEFCSUxJVFlfUkVDT1ZFUllfTUFYICogaGVhbHRoeVJhdGlvIDogMDtcbiAgICB0aGlzLnN0YWJpbGl0eSA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEwMCwgdGhpcy5zdGFiaWxpdHkgKyAocmVjb3ZlcnkgLSBkcmFpbikgKiBzY2FsZWREdCkpO1xuXG4gICAgLy8gU2NvcmUgcGFzc2l2ZWx5IGNsaW1icyB3aXRoIGhlYWx0aHkgY2VsbHNcbiAgICB0aGlzLnNjb3JlICs9IGhlYWx0aHlDb3VudCAqIDAuMTUgKiBzY2FsZWREdDtcblxuICAgIC8vIENoZWNrIGdhbWUgb3ZlclxuICAgIGlmICh0aGlzLnN0YWJpbGl0eSA8PSAwIHx8IChoZWFsdGh5Q291bnQgPT09IDAgJiYgc2VuZXNjZW50Q291bnQgKyByb2d1ZUNvdW50ID4gMCkpIHtcbiAgICAgIHRoaXMuc3RhYmlsaXR5ID0gMDtcbiAgICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICAgIGNvbnN0IHJlYXNvbiA9XG4gICAgICAgIHJvZ3VlQ291bnQgPj0gM1xuICAgICAgICAgID8gJ0Zhc3Qtc3ByZWFkaW5nIHJvZ3VlIG11dGF0aW9ucyBkZXN0YWJpbGl6ZWQgdGhlIHRpc3N1ZSBtYXRyaXguJ1xuICAgICAgICAgIDogJ1NlbmVzY2VudCBpbmZsYW1tYXRvcnkgY2FzY2FkZXMgb3ZlcndoZWxtZWQgY2VsbHVsYXIgcmVuZXdhbC4nO1xuICAgICAgdGhpcy5lbWl0SHVkKCk7XG4gICAgICB0aGlzLmVtaXQoJ2dhbWVPdmVyJywge1xuICAgICAgICBhZ2U6IE1hdGguZmxvb3IodGhpcy50b3RhbEFnZSksXG4gICAgICAgIGRlY2FkZXM6IHRoaXMuZGVjYWRlLFxuICAgICAgICBwdXJnZWQ6IHRoaXMucHVyZ2VkQ291bnQsXG4gICAgICAgIHJlYXNvbixcbiAgICAgIH0pO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIENoZWNrIGRlY2FkZSBjb21wbGV0aW9uXG4gICAgaWYgKHRoaXMuZGVjYWRlRWxhcHNlZCA+PSBDT05GSUcuREVDQURFX0RVUkFUSU9OX1NFQykge1xuICAgICAgdGhpcy5jb21wbGV0ZURlY2FkZSgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMuaHVkRW1pdEFjY3VtICs9IGR0O1xuICAgIGlmICh0aGlzLmh1ZEVtaXRBY2N1bSA+PSAwLjA4KSB7XG4gICAgICB0aGlzLmh1ZEVtaXRBY2N1bSA9IDA7XG4gICAgICB0aGlzLmVtaXRIdWQoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJ1bkRpdmlzaW9uQ3ljbGUoKTogdm9pZCB7XG4gICAgY29uc3QgYmFzZUxvc3MgPSAoQ09ORklHLkJBU0VfVEVMT01FUkVfTE9TU19QRVJfRElWSVNJT04gKyAodGhpcy5kZWNhZGUgLSAxKSAqIDEuNCkgKiB0aGlzLnRlbG9tZXJlTG9zc011bHQ7XG4gICAgdGhpcy5lbWl0KCd2ZngnLCB7IHR5cGU6ICdkaXZpc2lvbldhdmUnIH0pO1xuXG4gICAgZm9yIChjb25zdCBjZWxsIG9mIHRoaXMuY2VsbHMpIHtcbiAgICAgIGlmIChjZWxsLmtpbmQgIT09ICdoZWFsdGh5JykgY29udGludWU7XG4gICAgICBjb25zdCBzdGFzaXNNdWx0ID0gY2VsbC5zdGFzaXNUaW1lciA+IDAgPyAwLjI1IDogMS4wO1xuICAgICAgY29uc3QgbG9zcyA9IGJhc2VMb3NzICogKDAuOCArIHRoaXMucmFuZCgpICogMC40KSAqIHN0YXNpc011bHQ7XG4gICAgICBjZWxsLnRlbG9tZXJlID0gTWF0aC5tYXgoMCwgY2VsbC50ZWxvbWVyZSAtIGxvc3MpO1xuXG4gICAgICBpZiAoY2VsbC50ZWxvbWVyZSA8PSAxMiAmJiB0aGlzLnJhbmQoKSA8IDAuNTUpIHtcbiAgICAgICAgY2VsbC5raW5kID0gJ3NlbmVzY2VudCc7XG4gICAgICAgIGNlbGwudGVsb21lcmUgPSAwO1xuICAgICAgICBjZWxsLmluZmxhbW1hdGlvbiA9IDQ1O1xuICAgICAgICBjZWxsLmhwID0gdGhpcy5kZWNhZGUgPj0gMyA/IDIgOiAxO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdHJ5RXNjYWxhdGVSb2d1ZSgpOiB2b2lkIHtcbiAgICAvLyBQaWNrIHRoZSBtb3N0IGluZmxhbWVkIHNlbmVzY2VudCBjZWxsIChvciBpbiBEZWNhZGUgMisgYSBoZWF2aWx5IGZyYXllZCBjZWxsIGlmIG5vbmUpXG4gICAgbGV0IGNhbmRpZGF0ZTogQ2VsbE5vZGUgfCBudWxsID0gbnVsbDtcbiAgICBmb3IgKGNvbnN0IGMgb2YgdGhpcy5jZWxscykge1xuICAgICAgaWYgKGMua2luZCA9PT0gJ3NlbmVzY2VudCcgJiYgYy5zdGFzaXNUaW1lciA8PSAwKSB7XG4gICAgICAgIGlmICghY2FuZGlkYXRlIHx8IGMuaW5mbGFtbWF0aW9uID4gY2FuZGlkYXRlLmluZmxhbW1hdGlvbikge1xuICAgICAgICAgIGNhbmRpZGF0ZSA9IGM7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAoY2FuZGlkYXRlICYmIChjYW5kaWRhdGUuaW5mbGFtbWF0aW9uID49IDcyIHx8IHRoaXMuZGVjYWRlID49IDIpKSB7XG4gICAgICBjYW5kaWRhdGUua2luZCA9ICdyb2d1ZSc7XG4gICAgICBjYW5kaWRhdGUuaHAgPSB0aGlzLmRlY2FkZSA+PSAzID8gMiA6IDE7XG4gICAgICBjYW5kaWRhdGUuc3ByZWFkVGltZXIgPSAwO1xuICAgICAgdGhpcy50cmlnZ2VyQWxlcnQoJ1JPR1VFIE5PREUgTVVUQVRJT04gREVURUNURUQnKTtcbiAgICAgIHRoaXMuZW1pdCgnc2Z4JywgJ3JvZ3VlQWxlcnQnKTtcbiAgICAgIHRoaXMuZW1pdCgndmZ4JywgeyB0eXBlOiAncm9ndWVTcGF3bicsIGNlbGxJZDogY2FuZGlkYXRlLmlkIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3ByZWFkUm9ndWVGcm9tKHNvdXJjZTogQ2VsbE5vZGUpOiB2b2lkIHtcbiAgICAvLyBQcmVmZXIgaGVhbHRoeSBvciBzZW5lc2NlbnQgbmVpZ2hib3JzIG5vdCBpbiBzdGFzaXNcbiAgICBjb25zdCB0YXJnZXRzID0gc291cmNlLm5laWdoYm9yc1xuICAgICAgLm1hcCgoaWQpID0+IHRoaXMuY2VsbHNbaWRdKVxuICAgICAgLmZpbHRlcigoYykgPT4gKGMua2luZCA9PT0gJ2hlYWx0aHknIHx8IGMua2luZCA9PT0gJ3NlbmVzY2VudCcpICYmIGMuc3Rhc2lzVGltZXIgPD0gMCk7XG5cbiAgICBpZiAodGFyZ2V0cy5sZW5ndGggPT09IDApIHJldHVybjtcbiAgICBjb25zdCBjaG9zZW4gPSB0YXJnZXRzW01hdGguZmxvb3IodGhpcy5yYW5kKCkgKiB0YXJnZXRzLmxlbmd0aCldO1xuICAgIGlmIChjaG9zZW4ua2luZCA9PT0gJ2hlYWx0aHknICYmIGNob3Nlbi50ZWxvbWVyZSA+IDU1KSB7XG4gICAgICAvLyBIaWdoIHRlbG9tZXJlIGNhcHMgcmVzaXN0IGRpcmVjdCByb2d1ZSBjb252ZXJzaW9uIG9uY2UsIHR1cm5pbmcgc2VuZXNjZW50IGluc3RlYWRcbiAgICAgIGNob3Nlbi5raW5kID0gJ3NlbmVzY2VudCc7XG4gICAgICBjaG9zZW4udGVsb21lcmUgPSAwO1xuICAgICAgY2hvc2VuLmluZmxhbW1hdGlvbiA9IDgwO1xuICAgIH0gZWxzZSB7XG4gICAgICBjaG9zZW4ua2luZCA9ICdyb2d1ZSc7XG4gICAgICBjaG9zZW4udGVsb21lcmUgPSAwO1xuICAgICAgY2hvc2VuLmluZmxhbW1hdGlvbiA9IDEwMDtcbiAgICAgIGNob3Nlbi5zcHJlYWRUaW1lciA9IDA7XG4gICAgICBjaG9zZW4uaHAgPSAxO1xuICAgICAgdGhpcy50cmlnZ2VyQWxlcnQoJ1JPR1VFIENMVVNURVIgU1BSRUFESU5HJyk7XG4gICAgICB0aGlzLmVtaXQoJ3NmeCcsICdyb2d1ZUFsZXJ0Jyk7XG4gICAgICB0aGlzLmVtaXQoJ3ZmeCcsIHsgdHlwZTogJ3JvZ3VlU3Bhd24nLCBjZWxsSWQ6IGNob3Nlbi5pZCB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVByb2Jlc1Zpc3VhbE9ubHkoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLnByb2Jlcykge1xuICAgICAgcC5hbmdsZSArPSBwLnNwZWVkICogZHQ7XG4gICAgICBpZiAocC5iZWFtVGltZXIgPiAwKSBwLmJlYW1UaW1lciA9IE1hdGgubWF4KDAsIHAuYmVhbVRpbWVyIC0gZHQpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlUHJvYmVzKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBmaXJlSW50ZXJ2YWwgPSBNYXRoLm1heCgxLjEsIENPTkZJRy5QUk9CRV9CQVNFX0ZJUkVfSU5URVJWQUwgKiB0aGlzLnByb2JlRmlyZU11bHQpO1xuXG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMucHJvYmVzKSB7XG4gICAgICBwLmFuZ2xlICs9IHAuc3BlZWQgKiBkdDtcbiAgICAgIGlmIChwLmJlYW1UaW1lciA+IDApIHtcbiAgICAgICAgcC5iZWFtVGltZXIgPSBNYXRoLm1heCgwLCBwLmJlYW1UaW1lciAtIGR0KTtcbiAgICAgIH1cblxuICAgICAgcC5maXJlQ29vbGRvd24gLT0gZHQ7XG4gICAgICBpZiAocC5maXJlQ29vbGRvd24gPD0gMCkge1xuICAgICAgICBjb25zdCB0YXJnZXQgPSB0aGlzLnBpY2tQcm9iZVRhcmdldCgpO1xuICAgICAgICBpZiAodGFyZ2V0KSB7XG4gICAgICAgICAgcC5maXJlQ29vbGRvd24gPSBmaXJlSW50ZXJ2YWw7XG4gICAgICAgICAgcC50YXJnZXRDZWxsSWQgPSB0YXJnZXQuaWQ7XG4gICAgICAgICAgcC5iZWFtVGltZXIgPSAwLjI4O1xuXG4gICAgICAgICAgY29uc3Qgd2FzUm9ndWUgPSB0YXJnZXQua2luZCA9PT0gJ3JvZ3VlJztcbiAgICAgICAgICB0YXJnZXQuaHAgLT0gMTtcbiAgICAgICAgICBpZiAodGFyZ2V0LmhwIDw9IDApIHtcbiAgICAgICAgICAgIHRoaXMuY2xlYXJDZWxsVG9SZWdlbmVyYXRlKHRhcmdldCk7XG4gICAgICAgICAgICB0aGlzLnB1cmdlZENvdW50Kys7XG4gICAgICAgICAgICB0aGlzLnNjb3JlICs9IHdhc1JvZ3VlID8gNjAgOiAzMDtcbiAgICAgICAgICAgIHRoaXMuZW1pdCgndmZ4Jywge1xuICAgICAgICAgICAgICB0eXBlOiAnZmxvYXRpbmdUZXh0JyxcbiAgICAgICAgICAgICAgY2VsbElkOiB0YXJnZXQuaWQsXG4gICAgICAgICAgICAgIHRleHQ6ICdQUk9CRSBQVVJHRScsXG4gICAgICAgICAgICAgIGNvbG9yOiAnI2ZmYjgzMCcsXG4gICAgICAgICAgICB9KTtcbiAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgdGFyZ2V0LmluZmxhbW1hdGlvbiA9IE1hdGgubWF4KDAsIHRhcmdldC5pbmZsYW1tYXRpb24gLSAzNSk7XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgdGhpcy5lbWl0KCdzZngnLCAncHJvYmVaYXAnKTtcbiAgICAgICAgICB0aGlzLmVtaXQoJ3ZmeCcsIHtcbiAgICAgICAgICAgIHR5cGU6ICdwcm9iZVphcCcsXG4gICAgICAgICAgICBjZWxsSWQ6IHRhcmdldC5pZCxcbiAgICAgICAgICAgIGZyb21YOiBwLngsXG4gICAgICAgICAgICBmcm9tWTogcC55LFxuICAgICAgICAgIH0pO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHAuZmlyZUNvb2xkb3duID0gMC40O1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBwaWNrUHJvYmVUYXJnZXQoKTogQ2VsbE5vZGUgfCBudWxsIHtcbiAgICAvLyBQcmlvcml0eSAxOiBSb2d1ZSBub2RlcyAobW9zdCBkYW5nZXJvdXMgLyBzdHViYm9ybilcbiAgICBsZXQgYmVzdFJvZ3VlOiBDZWxsTm9kZSB8IG51bGwgPSBudWxsO1xuICAgIGZvciAoY29uc3QgYyBvZiB0aGlzLmNlbGxzKSB7XG4gICAgICBpZiAoYy5raW5kID09PSAncm9ndWUnKSB7XG4gICAgICAgIGlmICghYmVzdFJvZ3VlIHx8IGMuc3ByZWFkVGltZXIgPiBiZXN0Um9ndWUuc3ByZWFkVGltZXIpIHtcbiAgICAgICAgICBiZXN0Um9ndWUgPSBjO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChiZXN0Um9ndWUpIHJldHVybiBiZXN0Um9ndWU7XG5cbiAgICAvLyBQcmlvcml0eSAyOiBNb3N0IGluZmxhbWVkIHNlbmVzY2VudCBjZWxsXG4gICAgbGV0IGJlc3RTZW5lc2NlbnQ6IENlbGxOb2RlIHwgbnVsbCA9IG51bGw7XG4gICAgZm9yIChjb25zdCBjIG9mIHRoaXMuY2VsbHMpIHtcbiAgICAgIGlmIChjLmtpbmQgPT09ICdzZW5lc2NlbnQnKSB7XG4gICAgICAgIGlmICghYmVzdFNlbmVzY2VudCB8fCBjLmluZmxhbW1hdGlvbiA+IGJlc3RTZW5lc2NlbnQuaW5mbGFtbWF0aW9uKSB7XG4gICAgICAgICAgYmVzdFNlbmVzY2VudCA9IGM7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIGJlc3RTZW5lc2NlbnQ7XG4gIH1cblxuICBwdWJsaWMgY29tcGxldGVEZWNhZGUoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICB0aGlzLnNjcmVlbiA9ICd1cGdyYWRlJztcbiAgICB0aGlzLmRlY2FkZUVsYXBzZWQgPSBDT05GSUcuREVDQURFX0RVUkFUSU9OX1NFQztcbiAgICB0aGlzLnRvdGFsQWdlID0gQ09ORklHLlNUQVJUX0FHRSArIHRoaXMuZGVjYWRlICogQ09ORklHLllFQVJTX1BFUl9ERUNBREU7XG4gICAgdGhpcy5zY29yZSArPSAxNTAgKiB0aGlzLmRlY2FkZTtcbiAgICB0aGlzLmVtaXQoJ3NmeCcsICdkZWNhZGUnKTtcblxuICAgIGNvbnN0IG9wdGlvbnMgPSB0aGlzLmJ1aWxkVXBncmFkZU9wdGlvbnMoKTtcbiAgICB0aGlzLmVtaXRIdWQoKTtcbiAgICB0aGlzLmVtaXQoJ2RlY2FkZUNvbXBsZXRlJywgdGhpcy5kZWNhZGUsIG9wdGlvbnMpO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZFVwZ3JhZGVPcHRpb25zKCk6IFVwZ3JhZGVPcHRpb25bXSB7XG4gICAgY29uc3Qgb3B0aW9uczogVXBncmFkZU9wdGlvbltdID0gW107XG5cbiAgICBpZiAodGhpcy5wcm9iZXMubGVuZ3RoIDwgQ09ORklHLk1BWF9QUk9CRVMpIHtcbiAgICAgIG9wdGlvbnMucHVzaCh7XG4gICAgICAgIGlkOiAnZGVwbG95X3Byb2JlJyxcbiAgICAgICAgdGFnOiBgQXV0b21hdGVkIERyb25lICgke3RoaXMucHJvYmVzLmxlbmd0aH0vJHtDT05GSUcuTUFYX1BST0JFU30pYCxcbiAgICAgICAgdGl0bGU6ICdEZXBsb3kgTWljcm8tUHJvYmUnLFxuICAgICAgICBkZXNjcmlwdGlvbjpcbiAgICAgICAgICAnTGF1bmNoIGFuIG9yYml0aW5nIGNsb2Nrd29yayBwcm9iZSB0aGF0IGF1dG9tYXRpY2FsbHkgdGFyZ2V0cyBhbmQgY2xlYXJzIHN0dWJib3JuIHJvZ3VlIG5vZGVzIGFuZCBzZW5lc2NlbnQgY2VsbHMuJyxcbiAgICAgICAgY3RhOiAnRGVwbG95IFByb2JlJyxcbiAgICAgICAgYXBwbHk6ICgpID0+IHtcbiAgICAgICAgICB0aGlzLmFkZFByb2JlKCk7XG4gICAgICAgIH0sXG4gICAgICB9KTtcbiAgICB9IGVsc2Uge1xuICAgICAgb3B0aW9ucy5wdXNoKHtcbiAgICAgICAgaWQ6ICdvdmVyY2xvY2tfcHJvYmVzJyxcbiAgICAgICAgdGFnOiAnUHJvYmUgRmxlZXQnLFxuICAgICAgICB0aXRsZTogJ092ZXJjbG9jayBNaWNyby1Qcm9iZXMnLFxuICAgICAgICBkZXNjcmlwdGlvbjogJ0Jvb3N0IGFsbCBhY3RpdmUgbWljcm8tcHJvYmUgdGFyZ2V0aW5nIGNhZGVuY2UgYnkgMjUlIGZvciBmYXN0ZXIgcm9ndWUgc3VwcHJlc3Npb24uJyxcbiAgICAgICAgY3RhOiAnT3ZlcmNsb2NrJyxcbiAgICAgICAgYXBwbHk6ICgpID0+IHtcbiAgICAgICAgICB0aGlzLnByb2JlRmlyZU11bHQgKj0gMC43ODtcbiAgICAgICAgfSxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIGNvbnN0IHBvb2w6IFVwZ3JhZGVPcHRpb25bXSA9IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0ZWxvbWVyYXNlX3NoaWVsZCcsXG4gICAgICAgIHRhZzogJ0ROQSBSZXNpbGllbmNlJyxcbiAgICAgICAgdGl0bGU6ICdUZWxvbWVyYXNlIFN0YWJpbGl6ZXInLFxuICAgICAgICBkZXNjcmlwdGlvbjogJ1JlZHVjZXMgdGVsb21lcmUgY2FwIGZyYXlpbmcgZHVyaW5nIGNlbGx1bGFyIGRpdmlzaW9ucyBieSAxOCUgYW5kIHJlc3RvcmVzICsxNSUgVGlzc3VlIFN0YWJpbGl0eS4nLFxuICAgICAgICBjdGE6ICdJbnN0YWxsJyxcbiAgICAgICAgYXBwbHk6ICgpID0+IHtcbiAgICAgICAgICB0aGlzLnRlbG9tZXJlTG9zc011bHQgKj0gMC44MjtcbiAgICAgICAgICB0aGlzLnN0YWJpbGl0eSA9IE1hdGgubWluKDEwMCwgdGhpcy5zdGFiaWxpdHkgKyAxNSk7XG4gICAgICAgIH0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2F0cF9jYXBhY2l0b3InLFxuICAgICAgICB0YWc6ICdNZXRhYm9saWMgUmVzZXJ2ZScsXG4gICAgICAgIHRpdGxlOiAnQVRQIEZsdXggQ2FwYWNpdG9yJyxcbiAgICAgICAgZGVzY3JpcHRpb246ICdJbmNyZWFzZXMgbWF4IFJlcGFpciBFbmVyZ3kgYnkgKzI1LCBib29zdHMgcGFzc2l2ZSByZWdlbmVyYXRpb24sIGFuZCByZWZpbGxzICszNSBBVFAgaW1tZWRpYXRlbHkuJyxcbiAgICAgICAgY3RhOiAnVXBncmFkZScsXG4gICAgICAgIGFwcGx5OiAoKSA9PiB7XG4gICAgICAgICAgdGhpcy5tYXhFbmVyZ3kgKz0gMjU7XG4gICAgICAgICAgdGhpcy5lbmVyZ3lSZWdlbkJvbnVzICs9IDEuNjtcbiAgICAgICAgICB0aGlzLmVuZXJneSA9IE1hdGgubWluKHRoaXMubWF4RW5lcmd5LCB0aGlzLmVuZXJneSArIDM1KTtcbiAgICAgICAgfSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnc2Vub2x5dGljX3ByZWNpc2lvbicsXG4gICAgICAgIHRhZzogJ1RhcmdldGVkIENsZWFudXAnLFxuICAgICAgICB0aXRsZTogJ1Nlbm9seXRpYyBUdW5pbmcnLFxuICAgICAgICBkZXNjcmlwdGlvbjogJ1JlZHVjZXMgU2Vub2x5dGljIFB1bHNlIGVuZXJneSBjb3N0IGJ5IDQgQVRQIGFuZCBib29zdHMgQXV0b3BoYWd5IHJlY3ljbGUgeWllbGQgYnkgKzYgQVRQLicsXG4gICAgICAgIGN0YTogJ0NhbGlicmF0ZScsXG4gICAgICAgIGFwcGx5OiAoKSA9PiB7XG4gICAgICAgICAgdGhpcy5zZW5vbHl0aWNDb3N0RGlzY291bnQgKz0gNDtcbiAgICAgICAgICB0aGlzLmF1dG9waGFneUJvbnVzICs9IDY7XG4gICAgICAgIH0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3Byb2JlX292ZXJjbG9ja19hbHQnLFxuICAgICAgICB0YWc6ICdBdXRvbWF0aW9uJyxcbiAgICAgICAgdGl0bGU6ICdQcm9iZSBSZXNvbmF0b3InLFxuICAgICAgICBkZXNjcmlwdGlvbjogJ0luY3JlYXNlcyBtaWNyby1wcm9iZSBmaXJlIHJhdGUgYnkgMjIlIChhbmQgZGVwbG95cyAxIHByb2JlIGlmIG5vbmUgYXJlIGFjdGl2ZSB5ZXQpLicsXG4gICAgICAgIGN0YTogJ0VuaGFuY2UnLFxuICAgICAgICBhcHBseTogKCkgPT4ge1xuICAgICAgICAgIGlmICh0aGlzLnByb2Jlcy5sZW5ndGggPT09IDApIHRoaXMuYWRkUHJvYmUoKTtcbiAgICAgICAgICB0aGlzLnByb2JlRmlyZU11bHQgKj0gMC44O1xuICAgICAgICB9LFxuICAgICAgfSxcbiAgICBdO1xuXG4gICAgLy8gUGljayAyIGRpc3RpbmN0IHVwZ3JhZGVzIGZyb20gcG9vbFxuICAgIGNvbnN0IHN0YXJ0SWR4ID0gdGhpcy5kZWNhZGUgJSBwb29sLmxlbmd0aDtcbiAgICBvcHRpb25zLnB1c2gocG9vbFtzdGFydElkeF0pO1xuICAgIG9wdGlvbnMucHVzaChwb29sWyhzdGFydElkeCArIDEpICUgcG9vbC5sZW5ndGhdKTtcbiAgICByZXR1cm4gb3B0aW9ucztcbiAgfVxuXG4gIHB1YmxpYyBjaG9vc2VVcGdyYWRlKG9wdGlvbjogVXBncmFkZU9wdGlvbik6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3VwZ3JhZGUnKSByZXR1cm47XG4gICAgb3B0aW9uLmFwcGx5KCk7XG4gICAgdGhpcy5kZWNhZGUgKz0gMTtcbiAgICB0aGlzLmRlY2FkZUVsYXBzZWQgPSAwO1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMuZGl2aXNpb25UaW1lciA9IDMuMDtcbiAgICB0aGlzLnJvZ3VlRXNjYWxhdGlvblRpbWVyID0gTWF0aC5tYXgoNC4wLCA3LjUgLSB0aGlzLmRlY2FkZSAqIDAuNSk7XG4gICAgdGhpcy5idXJzdENvb2xkb3duID0gTWF0aC5tYXgoMCwgdGhpcy5idXJzdENvb2xkb3duIC0gNSk7XG4gICAgdGhpcy5lbWl0KCdzZngnLCAnY2xpY2snKTtcbiAgICB0aGlzLmVtaXRIdWQoKTtcbiAgfVxuXG4gIHByaXZhdGUgdHJpZ2dlckFsZXJ0KG1zZzogc3RyaW5nKTogdm9pZCB7XG4gICAgdGhpcy5hbGVydE1lc3NhZ2UgPSBtc2c7XG4gICAgdGhpcy5hbGVydFRpbWVyID0gMy40O1xuICB9XG5cbiAgcHVibGljIGdldFNuYXBzaG90KCk6IEh1ZFNuYXBzaG90IHtcbiAgICBsZXQgaGVhbHRoeUNvdW50ID0gMDtcbiAgICBsZXQgc2VuZXNjZW50Q291bnQgPSAwO1xuICAgIGxldCByb2d1ZUNvdW50ID0gMDtcbiAgICBmb3IgKGNvbnN0IGMgb2YgdGhpcy5jZWxscykge1xuICAgICAgaWYgKGMua2luZCA9PT0gJ2hlYWx0aHknKSBoZWFsdGh5Q291bnQrKztcbiAgICAgIGVsc2UgaWYgKGMua2luZCA9PT0gJ3NlbmVzY2VudCcpIHNlbmVzY2VudENvdW50Kys7XG4gICAgICBlbHNlIGlmIChjLmtpbmQgPT09ICdyb2d1ZScpIHJvZ3VlQ291bnQrKztcbiAgICB9XG5cbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIGRlY2FkZTogdGhpcy5kZWNhZGUsXG4gICAgICBhZ2U6IE1hdGguZmxvb3IodGhpcy50b3RhbEFnZSksXG4gICAgICBkZWNhZGVQcm9ncmVzczogTWF0aC5taW4oMSwgdGhpcy5kZWNhZGVFbGFwc2VkIC8gQ09ORklHLkRFQ0FERV9EVVJBVElPTl9TRUMpLFxuICAgICAgZW5lcmd5OiBNYXRoLmZsb29yKHRoaXMuZW5lcmd5KSxcbiAgICAgIG1heEVuZXJneTogdGhpcy5tYXhFbmVyZ3ksXG4gICAgICBzdGFiaWxpdHk6IE1hdGgucm91bmQodGhpcy5zdGFiaWxpdHkpLFxuICAgICAgaGVhbHRoeUNvdW50LFxuICAgICAgc2VuZXNjZW50Q291bnQsXG4gICAgICByb2d1ZUNvdW50LFxuICAgICAgcHJvYmVDb3VudDogdGhpcy5wcm9iZXMubGVuZ3RoLFxuICAgICAgcHVyZ2VkQ291bnQ6IHRoaXMucHVyZ2VkQ291bnQsXG4gICAgICBzY29yZTogTWF0aC5mbG9vcih0aGlzLnNjb3JlKSxcbiAgICAgIHNlbGVjdGVkVG9vbDogdGhpcy5zZWxlY3RlZFRvb2wsXG4gICAgICBidXJzdENvb2xkb3duOiB0aGlzLmJ1cnN0Q29vbGRvd24sXG4gICAgICBidXJzdE1heENvb2xkb3duOiBDT05GSUcuQlVSU1RfQ09PTERPV04sXG4gICAgICByZXBhaXJDb3N0OiB0aGlzLmdldFJlcGFpckNvc3QoKSxcbiAgICAgIHNlbm9seXRpY0Nvc3Q6IHRoaXMuZ2V0U2Vub2x5dGljQ29zdCgpLFxuICAgICAgYXV0b3BoYWd5R2FpbjogdGhpcy5nZXRBdXRvcGhhZ3lHYWluKCksXG4gICAgICBwYXVzZWQ6IHRoaXMucGF1c2VkLFxuICAgICAgc3BlZWQ6IHRoaXMuc3BlZWQsXG4gICAgICBhbGVydE1lc3NhZ2U6IHRoaXMuYWxlcnRNZXNzYWdlLFxuICAgIH07XG4gIH1cblxuICBwdWJsaWMgZW1pdEh1ZCgpOiB2b2lkIHtcbiAgICB0aGlzLmVtaXQoJ2h1ZCcsIHRoaXMuZ2V0U25hcHNob3QoKSk7XG4gIH1cbn1cbiIsICJpbXBvcnQgdHlwZSB7IEF1ZGlvU3lzdGVtIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgdHlwZSB7IFRpc3N1ZVNpbXVsYXRpb24gfSBmcm9tICcuL3NpbXVsYXRpb24nO1xuaW1wb3J0IHR5cGUgeyBIdWRTbmFwc2hvdCwgVG9vbElkLCBVcGdyYWRlT3B0aW9uIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjbGFzcyBIdWRDb250cm9sbGVyIHtcbiAgcHJpdmF0ZSBzaW06IFRpc3N1ZVNpbXVsYXRpb247XG4gIHByaXZhdGUgYXVkaW86IEF1ZGlvU3lzdGVtO1xuXG4gIHByaXZhdGUgdG9wSHVkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RvcC1odWQnKSE7XG4gIHByaXZhdGUgYm90dG9tSHVkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2JvdHRvbS1odWQnKSE7XG4gIHByaXZhdGUgYWxlcnRCYW5uZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYWxlcnQtYmFubmVyJykhO1xuXG4gIHByaXZhdGUgZGVjYWRlTGFiZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWRlY2FkZS1sYWJlbCcpITtcbiAgcHJpdmF0ZSBhZ2VWYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWFnZS12YWwnKSE7XG4gIHByaXZhdGUgZGVjYWRlQmFyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1kZWNhZGUtYmFyJykhO1xuXG4gIHByaXZhdGUgYXRwVmFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1hdHAtdmFsJykhO1xuICBwcml2YXRlIGF0cEJhciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtYXRwLWJhcicpITtcbiAgcHJpdmF0ZSBzdGFiVmFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zdGFiLXZhbCcpITtcbiAgcHJpdmF0ZSBzdGFiQmFyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zdGFiLWJhcicpITtcblxuICBwcml2YXRlIGNudEhlYWx0aHkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY250LWhlYWx0aHknKSE7XG4gIHByaXZhdGUgY250U2VuZXNjZW50ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NudC1zZW5lc2NlbnQnKSE7XG4gIHByaXZhdGUgY250Um9ndWUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY250LXJvZ3VlJykhO1xuICBwcml2YXRlIGNudFByb2JlcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjbnQtcHJvYmVzJykhO1xuXG4gIHByaXZhdGUgYnRuU3BlZWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXNwZWVkJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuUGF1c2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXBhdXNlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuTXV0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgY29zdFJlcGFpciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb3N0LXJlcGFpcicpITtcbiAgcHJpdmF0ZSBjb3N0QXV0b3BoYWd5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Nvc3QtYXV0b3BoYWd5JykhO1xuICBwcml2YXRlIGNvc3RTZW5vbHl0aWMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29zdC1zZW5vbHl0aWMnKSE7XG4gIHByaXZhdGUgY29zdEJ1cnN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Nvc3QtYnVyc3QnKSE7XG4gIHByaXZhdGUgY2RCdXJzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjZC1idXJzdCcpITtcblxuICBwcml2YXRlIHRvb2xCdXR0b25zOiBIVE1MQnV0dG9uRWxlbWVudFtdID0gW107XG5cbiAgcHJpdmF0ZSB0aXRsZU1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW1vZGFsJykhO1xuICBwcml2YXRlIGJ0blN0YXJ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFydCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGNvbnRyb2xzSGludCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb250cm9scy1oaW50JykhO1xuXG4gIHByaXZhdGUgdXBncmFkZU1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3VwZ3JhZGUtbW9kYWwnKSE7XG4gIHByaXZhdGUgdXBncmFkZUV5ZWJyb3cgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndXBncmFkZS1leWVicm93JykhO1xuICBwcml2YXRlIHVwZ3JhZGVHcmlkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3VwZ3JhZGUtZ3JpZCcpITtcblxuICBwcml2YXRlIGdhbWVvdmVyTW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2FtZW92ZXItbW9kYWwnKSE7XG4gIHByaXZhdGUgZ2FtZW92ZXJSZWFzb24gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2FtZW92ZXItcmVhc29uJykhO1xuICBwcml2YXRlIHN1bUFnZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW0tYWdlJykhO1xuICBwcml2YXRlIHN1bURlY2FkZXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtLWRlY2FkZXMnKSE7XG4gIHByaXZhdGUgc3VtUHVyZ2VkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bS1wdXJnZWQnKSE7XG4gIHByaXZhdGUgYnRuUmVzdGFydCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmVzdGFydCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIGNvbnN0cnVjdG9yKHNpbTogVGlzc3VlU2ltdWxhdGlvbiwgYXVkaW86IEF1ZGlvU3lzdGVtKSB7XG4gICAgdGhpcy5zaW0gPSBzaW07XG4gICAgdGhpcy5hdWRpbyA9IGF1ZGlvO1xuXG4gICAgLy8gRGV2aWNlLWF3YXJlIGNvbnRyb2wgcHJvbXB0XG4gICAgY29uc3QgaXNUb3VjaCA9IHdpbmRvdy5tYXRjaE1lZGlhPy4oJyhwb2ludGVyOiBjb2Fyc2UpJykubWF0Y2hlcztcbiAgICBpZiAoaXNUb3VjaCkge1xuICAgICAgdGhpcy5jb250cm9sc0hpbnQudGV4dENvbnRlbnQgPVxuICAgICAgICAnVGFwIGEgdG9vbCBiZWxvdywgdGhlbiB0YXAgb3IgZHJhZyBhY3Jvc3MgY2VsbHMgdG8gcmVwYWlyLCByZWN5Y2xlLCBhbmQgcHVyZ2UuJztcbiAgICB9XG5cbiAgICB0aGlzLnRvb2xCdXR0b25zID0gQXJyYXkuZnJvbShkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignLnRvb2wtYnRuJykpO1xuICAgIGZvciAoY29uc3QgYnRuIG9mIHRoaXMudG9vbEJ1dHRvbnMpIHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgY29uc3QgdG9vbCA9IGJ0bi5kYXRhc2V0LnRvb2wgYXMgVG9vbElkO1xuICAgICAgICBpZiAodG9vbCkgdGhpcy5zaW0uc2VsZWN0VG9vbCh0b29sKTtcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIHRoaXMuYnRuU3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgICB0aGlzLnNpbS5zdGFydE5ld1J1bigpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5SZXN0YXJ0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgdGhpcy5zaW0uc3RhcnROZXdSdW4oKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuU3BlZWQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLnNpbS50b2dnbGVTcGVlZCgpKTtcbiAgICB0aGlzLmJ0blBhdXNlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5zaW0udG9nZ2xlUGF1c2UoKSk7XG4gICAgdGhpcy5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMudXBkYXRlTXV0ZUJ1dHRvbihtdXRlZCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnNpbS5vbignaHVkJywgKHNuYXApID0+IHRoaXMucmVuZGVyKHNuYXApKTtcbiAgICB0aGlzLnNpbS5vbignZGVjYWRlQ29tcGxldGUnLCAoZGVjYWRlLCBvcHRpb25zKSA9PiB0aGlzLnNob3dVcGdyYWRlTW9kYWwoZGVjYWRlLCBvcHRpb25zKSk7XG4gICAgdGhpcy5zaW0ub24oJ2dhbWVPdmVyJywgKHN1bW1hcnkpID0+IHRoaXMuc2hvd0dhbWVPdmVyTW9kYWwoc3VtbWFyeSkpO1xuXG4gICAgdGhpcy51cGRhdGVNdXRlQnV0dG9uKHRoaXMuYXVkaW8uaXNNdXRlZCgpKTtcbiAgfVxuXG4gIHB1YmxpYyBtYXJrU2NlbmVSZWFkeSgpOiB2b2lkIHtcbiAgICB0aGlzLmJ0blN0YXJ0LmRpc2FibGVkID0gZmFsc2U7XG4gICAgdGhpcy5idG5TdGFydC50ZXh0Q29udGVudCA9ICdTdGFydCBTaW11bGF0aW9uJztcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlTXV0ZUJ1dHRvbihtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuYnRuTXV0ZS50ZXh0Q29udGVudCA9IG11dGVkID8gJ01VVEUnIDogJ1NGWCc7XG4gICAgdGhpcy5idG5NdXRlLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIG11dGVkKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyKHNuYXA6IEh1ZFNuYXBzaG90KTogdm9pZCB7XG4gICAgY29uc3Qgc2hvd0dhbWVwbGF5SHVkID0gc25hcC5zY3JlZW4gPT09ICdwbGF5aW5nJyB8fCBzbmFwLnNjcmVlbiA9PT0gJ3VwZ3JhZGUnO1xuICAgIHRoaXMudG9wSHVkLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFzaG93R2FtZXBsYXlIdWQpO1xuICAgIHRoaXMuYm90dG9tSHVkLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFzaG93R2FtZXBsYXlIdWQpO1xuXG4gICAgdGhpcy50aXRsZU1vZGFsLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHNuYXAuc2NyZWVuICE9PSAndGl0bGUnKTtcbiAgICB0aGlzLnVwZ3JhZGVNb2RhbC5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBzbmFwLnNjcmVlbiAhPT0gJ3VwZ3JhZGUnKTtcbiAgICB0aGlzLmdhbWVvdmVyTW9kYWwuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgc25hcC5zY3JlZW4gIT09ICdnYW1lb3ZlcicpO1xuXG4gICAgdGhpcy5kZWNhZGVMYWJlbC50ZXh0Q29udGVudCA9IGBERUNBREUgJHtzbmFwLmRlY2FkZX1gO1xuICAgIHRoaXMuYWdlVmFsLnRleHRDb250ZW50ID0gYEFHRSAke3NuYXAuYWdlfXlgO1xuICAgIHRoaXMuZGVjYWRlQmFyLnN0eWxlLndpZHRoID0gYCR7TWF0aC5yb3VuZChzbmFwLmRlY2FkZVByb2dyZXNzICogMTAwKX0lYDtcblxuICAgIHRoaXMuYXRwVmFsLnRleHRDb250ZW50ID0gYCR7c25hcC5lbmVyZ3l9IC8gJHtzbmFwLm1heEVuZXJneX1gO1xuICAgIHRoaXMuYXRwQmFyLnN0eWxlLndpZHRoID0gYCR7TWF0aC5taW4oMTAwLCBNYXRoLnJvdW5kKChzbmFwLmVuZXJneSAvIHNuYXAubWF4RW5lcmd5KSAqIDEwMCkpfSVgO1xuXG4gICAgdGhpcy5zdGFiVmFsLnRleHRDb250ZW50ID0gYCR7c25hcC5zdGFiaWxpdHl9JWA7XG4gICAgdGhpcy5zdGFiQmFyLnN0eWxlLndpZHRoID0gYCR7TWF0aC5taW4oMTAwLCBzbmFwLnN0YWJpbGl0eSl9JWA7XG4gICAgdGhpcy5zdGFiQmFyLmNsYXNzTGlzdC50b2dnbGUoJ2RhbmdlcicsIHNuYXAuc3RhYmlsaXR5IDwgMzUpO1xuXG4gICAgdGhpcy5jbnRIZWFsdGh5LnRleHRDb250ZW50ID0gU3RyaW5nKHNuYXAuaGVhbHRoeUNvdW50KTtcbiAgICB0aGlzLmNudFNlbmVzY2VudC50ZXh0Q29udGVudCA9IFN0cmluZyhzbmFwLnNlbmVzY2VudENvdW50KTtcbiAgICB0aGlzLmNudFJvZ3VlLnRleHRDb250ZW50ID0gU3RyaW5nKHNuYXAucm9ndWVDb3VudCk7XG4gICAgdGhpcy5jbnRQcm9iZXMudGV4dENvbnRlbnQgPSBTdHJpbmcoc25hcC5wcm9iZUNvdW50KTtcblxuICAgIHRoaXMuYnRuU3BlZWQudGV4dENvbnRlbnQgPSBgJHtzbmFwLnNwZWVkfXhgO1xuICAgIHRoaXMuYnRuU3BlZWQuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgc25hcC5zcGVlZCA9PT0gMik7XG4gICAgdGhpcy5idG5QYXVzZS50ZXh0Q29udGVudCA9IHNuYXAucGF1c2VkID8gJ1x1MjVCNicgOiAnSUknO1xuICAgIHRoaXMuYnRuUGF1c2UuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgc25hcC5wYXVzZWQpO1xuXG4gICAgLy8gQWxlcnQgYmFubmVyXG4gICAgaWYgKHNuYXAuYWxlcnRNZXNzYWdlICYmIHNuYXAuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIHRoaXMuYWxlcnRCYW5uZXIudGV4dENvbnRlbnQgPSBzbmFwLmFsZXJ0TWVzc2FnZTtcbiAgICAgIHRoaXMuYWxlcnRCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYWxlcnRCYW5uZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfVxuXG4gICAgLy8gVG9vbCBjb3N0cyAmIHN0YXRlc1xuICAgIHRoaXMuY29zdFJlcGFpci50ZXh0Q29udGVudCA9IGAke3NuYXAucmVwYWlyQ29zdH0gQVRQYDtcbiAgICB0aGlzLmNvc3RBdXRvcGhhZ3kudGV4dENvbnRlbnQgPSBgKyR7c25hcC5hdXRvcGhhZ3lHYWlufSBBVFBgO1xuICAgIHRoaXMuY29zdFNlbm9seXRpYy50ZXh0Q29udGVudCA9IGAke3NuYXAuc2Vub2x5dGljQ29zdH0gQVRQYDtcblxuICAgIGlmIChzbmFwLmJ1cnN0Q29vbGRvd24gPiAwKSB7XG4gICAgICB0aGlzLmNvc3RCdXJzdC50ZXh0Q29udGVudCA9IGAke01hdGguY2VpbChzbmFwLmJ1cnN0Q29vbGRvd24pfXNgO1xuICAgICAgY29uc3QgcGN0ID0gTWF0aC5taW4oMTAwLCAoc25hcC5idXJzdENvb2xkb3duIC8gc25hcC5idXJzdE1heENvb2xkb3duKSAqIDEwMCk7XG4gICAgICB0aGlzLmNkQnVyc3Quc3R5bGUud2lkdGggPSBgJHtwY3R9JWA7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuY29zdEJ1cnN0LnRleHRDb250ZW50ID0gJ1JFQURZJztcbiAgICAgIHRoaXMuY2RCdXJzdC5zdHlsZS53aWR0aCA9ICcwJSc7XG4gICAgfVxuXG4gICAgZm9yIChjb25zdCBidG4gb2YgdGhpcy50b29sQnV0dG9ucykge1xuICAgICAgY29uc3QgdCA9IGJ0bi5kYXRhc2V0LnRvb2wgYXMgVG9vbElkO1xuICAgICAgYnRuLmNsYXNzTGlzdC50b2dnbGUoJ3NlbGVjdGVkJywgdCA9PT0gc25hcC5zZWxlY3RlZFRvb2wpO1xuICAgICAgY29uc3QgdW5hdmFpbGFibGUgPVxuICAgICAgICAodCA9PT0gJ3JlcGFpcicgJiYgc25hcC5lbmVyZ3kgPCBzbmFwLnJlcGFpckNvc3QpIHx8XG4gICAgICAgICh0ID09PSAnc2Vub2x5dGljJyAmJiBzbmFwLmVuZXJneSA8IHNuYXAuc2Vub2x5dGljQ29zdCkgfHxcbiAgICAgICAgKHQgPT09ICdidXJzdCcgJiYgc25hcC5idXJzdENvb2xkb3duID4gMCk7XG4gICAgICBidG4uY2xhc3NMaXN0LnRvZ2dsZSgndW5hdmFpbGFibGUnLCB1bmF2YWlsYWJsZSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzaG93VXBncmFkZU1vZGFsKGRlY2FkZTogbnVtYmVyLCBvcHRpb25zOiBVcGdyYWRlT3B0aW9uW10pOiB2b2lkIHtcbiAgICB0aGlzLnVwZ3JhZGVFeWVicm93LnRleHRDb250ZW50ID0gYERlY2FkZSAke2RlY2FkZX0gQ29tcGxldGUgXHUwMEI3IEFnZSAkezIwICsgZGVjYWRlICogMTB9eSBSZWFjaGVkYDtcbiAgICB0aGlzLnVwZ3JhZGVHcmlkLmlubmVySFRNTCA9ICcnO1xuXG4gICAgZm9yIChjb25zdCBvcHQgb2Ygb3B0aW9ucykge1xuICAgICAgY29uc3QgY2FyZCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgY2FyZC5jbGFzc05hbWUgPSAndXBncmFkZS1jYXJkJztcbiAgICAgIGNhcmQuaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ1cGdyYWRlLXRhZ1wiPiR7b3B0LnRhZ308L2Rpdj5cbiAgICAgICAgICA8aDMgY2xhc3M9XCJ1cGdyYWRlLXRpdGxlXCI+JHtvcHQudGl0bGV9PC9oMz5cbiAgICAgICAgICA8cCBjbGFzcz1cInVwZ3JhZGUtZGVzY1wiPiR7b3B0LmRlc2NyaXB0aW9ufTwvcD5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJ1cGdyYWRlLWN0YVwiPiR7b3B0LmN0YX0gXHUyMTkyPC9kaXY+XG4gICAgICBgO1xuICAgICAgY2FyZC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5zaW0uY2hvb3NlVXBncmFkZShvcHQpO1xuICAgICAgfSk7XG4gICAgICB0aGlzLnVwZ3JhZGVHcmlkLmFwcGVuZENoaWxkKGNhcmQpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc2hvd0dhbWVPdmVyTW9kYWwoc3VtbWFyeToge1xuICAgIGFnZTogbnVtYmVyO1xuICAgIGRlY2FkZXM6IG51bWJlcjtcbiAgICBwdXJnZWQ6IG51bWJlcjtcbiAgICByZWFzb246IHN0cmluZztcbiAgfSk6IHZvaWQge1xuICAgIHRoaXMuZ2FtZW92ZXJSZWFzb24udGV4dENvbnRlbnQgPSBzdW1tYXJ5LnJlYXNvbjtcbiAgICB0aGlzLnN1bUFnZS50ZXh0Q29udGVudCA9IGAke3N1bW1hcnkuYWdlfXlgO1xuICAgIHRoaXMuc3VtRGVjYWRlcy50ZXh0Q29udGVudCA9IFN0cmluZyhzdW1tYXJ5LmRlY2FkZXMpO1xuICAgIHRoaXMuc3VtUHVyZ2VkLnRleHRDb250ZW50ID0gU3RyaW5nKHN1bW1hcnkucHVyZ2VkKTtcbiAgfVxufVxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUEsYUFBTyxVQUFVLFdBQVc7QUFBQTtBQUFBOzs7QUNBNUI7QUFBQTtBQUFBO0FBRUEsVUFBSSxNQUFNLE9BQU8sVUFBVTtBQUEzQixVQUNJLFNBQVM7QUFTYixlQUFTLFNBQVM7QUFBQSxNQUFDO0FBU25CLFVBQUksT0FBTyxRQUFRO0FBQ2pCLGVBQU8sWUFBWSx1QkFBTyxPQUFPLElBQUk7QUFNckMsWUFBSSxDQUFDLElBQUksT0FBTyxFQUFFLFVBQVcsVUFBUztBQUFBLE1BQ3hDO0FBV0EsZUFBUyxHQUFHLElBQUksU0FBUyxNQUFNO0FBQzdCLGFBQUssS0FBSztBQUNWLGFBQUssVUFBVTtBQUNmLGFBQUssT0FBTyxRQUFRO0FBQUEsTUFDdEI7QUFhQSxlQUFTLFlBQVksU0FBUyxPQUFPLElBQUksU0FBUyxNQUFNO0FBQ3RELFlBQUksT0FBTyxPQUFPLFlBQVk7QUFDNUIsZ0JBQU0sSUFBSSxVQUFVLGlDQUFpQztBQUFBLFFBQ3ZEO0FBRUEsWUFBSSxXQUFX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V0FBVyxFQUFFLFFBQVEsT0FBTyxFQUFFLFFBQVEsS0FBSztBQUN6QyxjQUFNLFdBQVc7QUFBQSxNQUNuQjtBQUFBLElBQ0YsQ0FBQztBQUdELFNBQUssUUFBUSxpQkFBaUIsb0JBQW9CLENBQUMsT0FBTztBQUN4RCxTQUFHLGVBQWU7QUFDbEIsVUFBSSxVQUFVLElBQUk7QUFBQSxJQUNwQixDQUFDO0FBR0QsVUFBTSxTQUFxQjtBQUFBLE1BQ3pCLElBQUksUUFBUTtBQUNWLGNBQU0sT0FBTyxJQUFJLFlBQVk7QUFDN0IsZUFBTztBQUFBLFVBQ0wsUUFBUSxLQUFLO0FBQUEsVUFDYixPQUFPLEtBQUs7QUFBQSxVQUNaLE9BQU8sS0FBSztBQUFBLFVBQ1osUUFBUSxLQUFLO0FBQUEsVUFDYixLQUFLLEtBQUs7QUFBQSxVQUNWLFFBQVEsS0FBSztBQUFBLFVBQ2IsV0FBVyxLQUFLO0FBQUEsVUFDaEIsY0FBYyxLQUFLO0FBQUEsVUFDbkIsZ0JBQWdCLEtBQUs7QUFBQSxVQUNyQixZQUFZLEtBQUs7QUFBQSxVQUNqQixZQUFZLEtBQUs7QUFBQSxVQUNqQixjQUFjLEtBQUs7QUFBQSxVQUNuQixRQUFRLEtBQUs7QUFBQSxVQUNiLFFBQVEsRUFBRSxHQUFHLEtBQUssTUFBTSxPQUFPLGFBQWEsR0FBRyxHQUFHLEdBQUcsS0FBSyxNQUFNLE9BQU8sY0FBYyxHQUFHLEVBQUU7QUFBQSxRQUM1RjtBQUFBLE1BQ0Y7QUFBQSxNQUNBLElBQUksU0FBdUI7QUFDekIsY0FBTSxXQUFXLElBQUk7QUFDckIsY0FBTSxRQUFRLEtBQUssSUFBSSxHQUFHLEtBQUssTUFBTSxVQUFVLFFBQVEsQ0FBQztBQUN4RCxpQkFBUyxJQUFJLEdBQUcsSUFBSSxPQUFPLEtBQUs7QUFDOUIsY0FBSSxLQUFLLFFBQVE7QUFBQSxRQUNuQjtBQUNBLFlBQUksUUFBUTtBQUFBLE1BQ2Q7QUFBQSxNQUNBLFFBQWM7QUFDWixZQUFJLFVBQVUsSUFBSTtBQUFBLE1BQ3BCO0FBQUEsTUFDQSxTQUFlO0FBQ2IsWUFBSSxVQUFVLEtBQUs7QUFBQSxNQUNyQjtBQUFBLE1BQ0EsUUFBYztBQUNaLFlBQUksWUFBWTtBQUFBLE1BQ2xCO0FBQUEsTUFDQSxVQUFnQjtBQUNkLFlBQUksWUFBWTtBQUFBLE1BQ2xCO0FBQUEsTUFDQSxXQUFXLE1BQW9CO0FBQzdCLFlBQUksV0FBVyxJQUFJO0FBQUEsTUFDckI7QUFBQSxNQUNBLGNBQWMsUUFBeUI7QUFDckMsZUFBTyxJQUFJLGNBQWMsTUFBTTtBQUFBLE1BQ2pDO0FBQUEsTUFDQSxtQkFBeUI7QUFDdkIsWUFBSSxlQUFlO0FBQUEsTUFDckI7QUFBQSxJQUNGO0FBRUEsV0FBTyxPQUFPO0FBQUEsRUFDaEI7QUFFQSxPQUFLLEtBQUs7IiwKICAibmFtZXMiOiBbIkV2ZW50RW1pdHRlciIsICJpbXBvcnRfcGhhc2VyIiwgIlBoYXNlciIsICJFdmVudEVtaXR0ZXIiLCAiUGhhc2VyIl0KfQo=
