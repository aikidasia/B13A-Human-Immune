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

  // ../tmp/pf-build-phaser-shim-uy23qp/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-uy23qp/phaser-global-shim.cjs"(exports, module) {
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

  // src/levels.ts
  var GRID_COLS = 11;
  var GRID_ROWS = 9;
  var ROOT_GX = 5;
  var ROOT_GY = 4;
  var TOOL_COSTS = {
    bronchiole: 10,
    alveoli: 25,
    strut: 30,
    prune: 0
  };
  var UPGRADE_META = {
    elastic: {
      name: "Elastic Tissue",
      baseCost: 60,
      costStep: 50,
      maxLevel: 3,
      desc: "+22% Alveoli surface yield & pulse amplitude"
    },
    enzyme: {
      name: "Enzyme Boost",
      baseCost: 75,
      costStep: 55,
      maxLevel: 3,
      desc: "+30% O2/CO2 exchange rate & ATP generation"
    },
    scaffolding: {
      name: "Scaffolding",
      baseCost: 80,
      costStep: 60,
      maxLevel: 3,
      desc: "Resists bubble fractures & auto-repairs walls"
    }
  };
  var LEVELS = [
    {
      id: 0,
      name: "Zone 1: Sea Level",
      shortName: "1. Sea Level",
      subtitle: "Baseline 21% ambient O2 \u2022 Full thoracic volume",
      ambientO2: 1,
      metabolicDemand: 145,
      targetO2: 85,
      sustainSeconds: 5,
      startingAtp: 150,
      baseInset: 0,
      pressurePulse: false,
      pressureInterval: 0,
      bubbleSpawnInterval: 0,
      maxBubbles: 0
    },
    {
      id: 1,
      name: "Zone 2: High-Altitude Peak",
      shortName: "2. High-Altitude",
      subtitle: "Thin 8,000m air (58% O2) \u2022 Optimize fractal SA:V ratio",
      ambientO2: 0.58,
      metabolicDemand: 170,
      targetO2: 90,
      sustainSeconds: 6,
      startingAtp: 190,
      baseInset: 0,
      pressurePulse: false,
      pressureInterval: 0,
      bubbleSpawnInterval: 0,
      maxBubbles: 0
    },
    {
      id: 2,
      name: "Zone 3: Deep-Sea Dive",
      shortName: "3. Deep-Sea Dive",
      subtitle: "Hydrostatic compression & erratic Nitrogen Bubbles",
      ambientO2: 0.8,
      metabolicDemand: 155,
      targetO2: 92,
      sustainSeconds: 7.5,
      startingAtp: 240,
      baseInset: 1,
      pressurePulse: true,
      pressureInterval: 11,
      bubbleSpawnInterval: 4.8,
      maxBubbles: 3
    }
  ];

  // src/scenes/LungScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var LungScene = class extends import_phaser.default.Scene {
    sim;
    audio;
    onHudSync;
    bgImage;
    gridGfx;
    tubeGfx;
    fxGfx;
    overlayGfx;
    hoverText;
    cellSprites = /* @__PURE__ */ new Map();
    bubbleSprites = /* @__PURE__ */ new Map();
    particles = [];
    floatingLabels = [];
    cellSize = 56;
    boardX = 0;
    boardY = 0;
    boardW = 0;
    boardH = 0;
    hoverCell = null;
    breathTime = 0;
    particleAccum = 0;
    hudSyncAccum = 0;
    resizeHandler;
    simCleanupFns = [];
    padCooldown = 0;
    constructor() {
      super({ key: "LungScene" });
    }
    bindRuntime(sim, audio, onHudSync) {
      this.sim = sim;
      this.audio = audio;
      this.onHudSync = onHudSync;
    }
    preload() {
      this.load.image("chest_bg", "assets/backgrounds/chest_cavity_bg.png");
      this.load.image("trachea_root", "assets/sprites/trachea_root.png");
      this.load.image("alveoli_sac", "assets/sprites/alveoli_sac.png");
      this.load.image("strut_scaffold", "assets/sprites/strut_scaffold.png");
      this.load.image("nitrogen_bubble", "assets/sprites/nitrogen_bubble.png");
    }
    create() {
      this.cellSprites.clear();
      this.bubbleSprites.clear();
      this.particles = [];
      this.floatingLabels = [];
      this.hoverCell = null;
      this.padCooldown = 0;
      this.cleanupSimEvents();
      this.bgImage = this.add.image(0, 0, "chest_bg").setOrigin(0.5, 0.5).setDepth(0);
      this.gridGfx = this.add.graphics().setDepth(2);
      this.tubeGfx = this.add.graphics().setDepth(4);
      this.fxGfx = this.add.graphics().setDepth(14);
      this.overlayGfx = this.add.graphics().setDepth(16);
      this.hoverText = this.add.text(0, 0, "", {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: "14px",
        fontStyle: "bold",
        color: "#fff0e6",
        backgroundColor: "rgba(14, 8, 25, 0.88)",
        padding: { left: 7, right: 7, top: 3, bottom: 3 }
      }).setOrigin(0.5, 1).setDepth(20).setVisible(false);
      this.input.mouse?.disableContextMenu();
      this.input.on("pointermove", (pointer) => {
        this.hoverCell = this.screenToGrid(pointer.x, pointer.y);
      });
      this.input.on("pointerdown", (pointer) => {
        this.audio.unlock();
        if (this.sim.screen !== "playing") return;
        const cell = this.screenToGrid(pointer.x, pointer.y);
        if (!cell) return;
        this.hoverCell = cell;
        if (pointer.rightButtonDown()) {
          this.sim.applyToolAt(cell.gx, cell.gy, "prune");
        } else {
          this.sim.applyToolAt(cell.gx, cell.gy, this.sim.selectedTool);
        }
      });
      this.input.on("gameout", () => {
        this.hoverCell = null;
      });
      this.bindSimEvents();
      this.computeLayout(this.scale.width, this.scale.height);
      this.rebuildSpritesFromGrid();
      this.resizeHandler = (gameSize) => {
        this.computeLayout(gameSize.width, gameSize.height);
        this.repositionAllSprites();
      };
      this.scale.on("resize", this.resizeHandler);
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
        }
        this.cleanupSimEvents();
      });
    }
    cleanupSimEvents() {
      for (const fn of this.simCleanupFns) {
        fn();
      }
      this.simCleanupFns = [];
    }
    onSim(event, handler) {
      this.sim.on(event, handler);
      this.simCleanupFns.push(() => {
        this.sim.off(event, handler);
      });
    }
    bindSimEvents() {
      this.onSim("placed", (cell, kind) => {
        this.rebuildSpritesFromGrid();
        const pos = this.gridToScreen(cell.gx, cell.gy);
        const color = kind === "alveoli" ? 16724821 : kind === "strut" ? 3003583 : 16743305;
        this.spawnBurst(pos.x, pos.y, color, 12);
        if (kind === "alveoli") {
          this.audio.playSfx("place_alveoli", { jitter: 0.06 });
          this.spawnFloatLabel(pos.x, pos.y - 12, `+${Math.round(cell.surfaceArea)} m\xB2`, "#ff9aa6");
        } else if (kind === "strut") {
          this.audio.playSfx("place_strut", { jitter: 0.05 });
          this.spawnFloatLabel(pos.x, pos.y - 12, "SHIELD 3\xD73", "#2dd4bf");
        } else {
          this.audio.playSfx("place_branch", { jitter: 0.08 });
        }
        navigator.vibrate?.(12);
      });
      this.onSim("pruned", (cell, refund) => {
        this.rebuildSpritesFromGrid();
        const pos = this.gridToScreen(cell.gx, cell.gy);
        this.spawnBurst(pos.x, pos.y, 3718648, 8);
        this.audio.playSfx("prune", { jitter: 0.06 });
        if (refund > 0) {
          this.spawnFloatLabel(pos.x, pos.y - 10, `+${refund} ATP`, "#fbbf24");
        }
      });
      this.onSim("repaired", (cell) => {
        this.rebuildSpritesFromGrid();
        const pos = this.gridToScreen(cell.gx, cell.gy);
        this.spawnBurst(pos.x, pos.y, 3003583, 10);
        this.audio.playSfx("place_strut", { rate: 1.15 });
        this.spawnFloatLabel(pos.x, pos.y - 10, "REPAIRED", "#2dd4bf");
      });
      this.onSim("bubbleSpawn", () => {
        this.audio.playSfx("bubble_warn", { volume: 0.65 });
      });
      this.onSim("bubblePop", (gxFloat, gyFloat, fractured, deflected) => {
        const px = this.boardX + gxFloat * this.cellSize;
        const py = this.boardY + gyFloat * this.cellSize;
        this.spawnBurst(px, py, fractured.length > 0 ? 16724821 : 16498468, 18);
        this.audio.playSfx("bubble_pop", { volume: 0.85 });
        if (fractured.length > 0) {
          this.cameras.main.shake(180, 4e-3);
          navigator.vibrate?.(25);
        } else if (deflected) {
          this.spawnFloatLabel(px, py - 12, "DEFLECTED", "#2dd4bf");
        }
      });
      this.onSim("pressureShift", (compressed) => {
        this.rebuildSpritesFromGrid();
        this.cameras.main.shake(140, compressed ? 3e-3 : 15e-4);
      });
      this.onSim("upgradeBought", () => {
        this.audio.playSfx("upgrade");
      });
      this.onSim("levelWon", () => {
        this.audio.playSfx("win");
      });
      this.onSim("stateChanged", () => {
        this.rebuildSpritesFromGrid();
      });
    }
    computeLayout(width, height) {
      const shortLandscape = height < 460;
      const compact = height < 560 || width < 860;
      const topMargin = shortLandscape ? 54 : compact ? 76 : 96;
      const bottomMargin = shortLandscape ? 58 : compact ? 70 : 86;
      const sideMargin = shortLandscape ? 14 : compact ? 16 : 36;
      const availW = Math.max(200, width - sideMargin * 2);
      const availH = Math.max(160, height - topMargin - bottomMargin);
      this.cellSize = Math.floor(Math.min(availW / GRID_COLS, availH / GRID_ROWS));
      this.cellSize = Math.max(24, Math.min(76, this.cellSize));
      this.boardW = this.cellSize * GRID_COLS;
      this.boardH = this.cellSize * GRID_ROWS;
      this.boardX = Math.floor((width - this.boardW) * 0.5);
      this.boardY = Math.floor(topMargin + (availH - this.boardH) * 0.5);
      if (this.bgImage) {
        this.bgImage.setPosition(width * 0.5, height * 0.5);
        const scaleX = width / this.bgImage.width;
        const scaleY = height / this.bgImage.height;
        this.bgImage.setScale(Math.max(scaleX, scaleY));
      }
    }
    gridToScreen(gx, gy) {
      return {
        x: this.boardX + (gx + 0.5) * this.cellSize,
        y: this.boardY + (gy + 0.5) * this.cellSize
      };
    }
    screenToGrid(px, py) {
      const gx = Math.floor((px - this.boardX) / this.cellSize);
      const gy = Math.floor((py - this.boardY) / this.cellSize);
      if (gx < 0 || gx >= GRID_COLS || gy < 0 || gy >= GRID_ROWS) return null;
      return { gx, gy };
    }
    rebuildSpritesFromGrid() {
      if (!this.scene || !this.scene.isActive()) return;
      const neededKeys = /* @__PURE__ */ new Set();
      for (let y = 0; y < GRID_ROWS; y++) {
        for (let x = 0; x < GRID_COLS; x++) {
          const cell = this.sim.grid[y][x];
          let texKey = null;
          if (cell.type === "root") texKey = "trachea_root";
          else if (cell.type === "alveoli") texKey = "alveoli_sac";
          else if (cell.type === "strut") texKey = "strut_scaffold";
          const key = `${x},${y}`;
          if (!texKey) continue;
          neededKeys.add(key);
          let img = this.cellSprites.get(key);
          if (img && img.texture.key !== texKey) {
            img.destroy();
            img = void 0;
          }
          if (!img) {
            const pos = this.gridToScreen(x, y);
            img = this.add.image(pos.x, pos.y, texKey).setDepth(cell.type === "root" ? 10 : 8);
            this.cellSprites.set(key, img);
          }
        }
      }
      for (const [k, img] of this.cellSprites.entries()) {
        if (!neededKeys.has(k)) {
          img.destroy();
          this.cellSprites.delete(k);
        }
      }
      this.repositionAllSprites();
    }
    repositionAllSprites() {
      for (const [k, img] of this.cellSprites.entries()) {
        const [gxStr, gyStr] = k.split(",");
        const gx = Number(gxStr);
        const gy = Number(gyStr);
        const pos = this.gridToScreen(gx, gy);
        img.setPosition(pos.x, pos.y);
        const cell = this.sim.getCell(gx, gy);
        const factor = cell?.type === "root" ? 1.06 : cell?.type === "alveoli" ? 0.96 : 0.92;
        const scale = this.cellSize * factor / 256;
        img.setScale(scale);
      }
    }
    spawnBurst(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const ang = Math.PI * 2 * i / count + Math.random() * 0.4;
        const spd = 28 + Math.random() * 68;
        this.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.35,
          radius: 2 + Math.random() * 2.5,
          color
        });
      }
    }
    spawnFloatLabel(x, y, label, color) {
      const txt = this.add.text(x, y, label, {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: "13px",
        fontStyle: "bold",
        color,
        stroke: "#0e0819",
        strokeThickness: 3
      }).setOrigin(0.5, 0.5).setDepth(22);
      this.floatingLabels.push({
        text: txt,
        vy: -26,
        life: 0,
        maxLife: 1.05
      });
    }
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.08);
      this.breathTime += dt;
      this.pollGamepad(dt);
      this.sim.step(dt);
      this.particleAccum += dt;
      const rate = 0.24 / (1 + this.sim.upgrades.enzyme * 0.3);
      if (this.particleAccum >= rate) {
        this.particleAccum = 0;
        this.emitGasExchangeParticles();
      }
      this.updateParticlesAndLabels(dt);
      this.syncBubbleSprites();
      this.animateCellSprites();
      this.drawBoardAndTubes();
      this.drawHoverPreview();
      this.hudSyncAccum += dt;
      if (this.hudSyncAccum >= 0.08) {
        this.hudSyncAccum = 0;
        this.onHudSync();
      }
    }
    pollGamepad(dt) {
      if (this.sim.screen !== "playing") return;
      const pads = navigator.getGamepads?.();
      if (!pads) return;
      const pad = Array.from(pads).find((p) => p && p.connected);
      if (!pad) return;
      this.padCooldown = Math.max(0, this.padCooldown - dt);
      if (this.padCooldown > 0) return;
      const ax = pad.axes[0] ?? 0;
      const ay = pad.axes[1] ?? 0;
      let dx = 0;
      let dy = 0;
      if (ax < -0.5 || pad.buttons[14]?.pressed) dx = -1;
      else if (ax > 0.5 || pad.buttons[15]?.pressed) dx = 1;
      if (ay < -0.5 || pad.buttons[12]?.pressed) dy = -1;
      else if (ay > 0.5 || pad.buttons[13]?.pressed) dy = 1;
      if (dx !== 0 || dy !== 0) {
        const cur = this.hoverCell ?? { gx: ROOT_GX, gy: ROOT_GY };
        this.hoverCell = {
          gx: Math.max(0, Math.min(GRID_COLS - 1, cur.gx + dx)),
          gy: Math.max(0, Math.min(GRID_ROWS - 1, cur.gy + dy))
        };
        this.padCooldown = 0.16;
        return;
      }
      const tools = ["bronchiole", "alveoli", "strut", "prune"];
      if (pad.buttons[4]?.pressed) {
        const idx = (tools.indexOf(this.sim.selectedTool) + tools.length - 1) % tools.length;
        this.sim.selectedTool = tools[idx];
        this.onHudSync();
        this.padCooldown = 0.22;
      } else if (pad.buttons[5]?.pressed) {
        const idx = (tools.indexOf(this.sim.selectedTool) + 1) % tools.length;
        this.sim.selectedTool = tools[idx];
        this.onHudSync();
        this.padCooldown = 0.22;
      } else if (pad.buttons[0]?.pressed && this.hoverCell) {
        this.audio.unlock();
        this.sim.applyToolAt(this.hoverCell.gx, this.hoverCell.gy, this.sim.selectedTool);
        this.padCooldown = 0.22;
      } else if (pad.buttons[1]?.pressed && this.hoverCell) {
        this.audio.unlock();
        this.sim.applyToolAt(this.hoverCell.gx, this.hoverCell.gy, "prune");
        this.padCooldown = 0.22;
      }
    }
    emitGasExchangeParticles() {
      if (this.particles.length > 90) return;
      for (let y = 0; y < GRID_ROWS; y++) {
        for (let x = 0; x < GRID_COLS; x++) {
          const c = this.sim.grid[y][x];
          if (c.type !== "alveoli" || !c.ventilated || c.fractured) continue;
          if (Math.random() > 0.32) continue;
          const pos = this.gridToScreen(x, y);
          const isO2 = Math.random() < 0.62;
          this.particles.push({
            x: pos.x + (Math.random() - 0.5) * this.cellSize * 0.55,
            y: pos.y + (Math.random() - 0.5) * this.cellSize * 0.55,
            vx: (Math.random() - 0.5) * 14,
            vy: -14 - Math.random() * 18,
            life: 0,
            maxLife: 0.9 + Math.random() * 0.6,
            radius: isO2 ? 2.6 : 2.1,
            color: isO2 ? 16729961 : 3718648
          });
        }
      }
    }
    updateParticlesAndLabels(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          this.particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.96;
        p.vy *= 0.96;
      }
      for (let i = this.floatingLabels.length - 1; i >= 0; i--) {
        const fl = this.floatingLabels[i];
        fl.life += dt;
        if (fl.life >= fl.maxLife) {
          fl.text.destroy();
          this.floatingLabels.splice(i, 1);
          continue;
        }
        fl.text.y += fl.vy * dt;
        fl.text.setAlpha(1 - fl.life / fl.maxLife);
      }
    }
    syncBubbleSprites() {
      const activeIds = /* @__PURE__ */ new Set();
      for (const b of this.sim.bubbles) {
        activeIds.add(b.id);
        let img = this.bubbleSprites.get(b.id);
        if (!img) {
          img = this.add.image(0, 0, "nitrogen_bubble").setDepth(15);
          this.bubbleSprites.set(b.id, img);
        }
        const px = this.boardX + b.x * this.cellSize;
        const py = this.boardY + b.y * this.cellSize;
        const urgency = b.life / b.maxLife;
        const wobble = 1 + Math.sin(this.breathTime * (6 + urgency * 14)) * (0.05 + urgency * 0.08);
        img.setPosition(px, py);
        img.setScale(this.cellSize * 0.85 / 256 * wobble);
        img.setRotation(this.breathTime * 0.8 + b.id);
        if (urgency > 0.72) {
          img.setTint(16739179);
        } else {
          img.clearTint();
        }
      }
      for (const [id, img] of this.bubbleSprites.entries()) {
        if (!activeIds.has(id)) {
          img.destroy();
          this.bubbleSprites.delete(id);
        }
      }
    }
    animateCellSprites() {
      const elasticAmp = 0.045 + this.sim.upgrades.elastic * 0.018;
      for (const [k, img] of this.cellSprites.entries()) {
        const [gxStr, gyStr] = k.split(",");
        const cell = this.sim.getCell(Number(gxStr), Number(gyStr));
        if (!cell) continue;
        const baseFactor = cell.type === "root" ? 1.06 : cell.type === "alveoli" ? 0.96 : 0.92;
        const baseScale = this.cellSize * baseFactor / 256;
        if (cell.fractured) {
          img.setTint(8330525);
          img.setScale(baseScale * 0.9);
        } else if (!cell.ventilated) {
          img.setTint(6583435);
          img.setScale(baseScale * 0.92);
        } else if (cell.type === "alveoli") {
          const wave = Math.sin(this.breathTime * 2.8 + cell.pulsePhase);
          img.setScale(baseScale * (1 + wave * elasticAmp));
          if (wave > 0.2) {
            img.clearTint();
          } else {
            img.setTint(14412542);
          }
        } else if (cell.type === "root") {
          const wave = Math.sin(this.breathTime * 2.2);
          img.setScale(baseScale * (1 + wave * 0.04));
          img.clearTint();
        } else {
          img.clearTint();
          img.setScale(baseScale);
        }
      }
    }
    drawBoardAndTubes() {
      this.gridGfx.clear();
      this.tubeGfx.clear();
      this.fxGfx.clear();
      const cs = this.cellSize;
      const pad = 8;
      this.gridGfx.fillStyle(722453, 0.56);
      this.gridGfx.fillRoundedRect(
        this.boardX - pad,
        this.boardY - pad,
        this.boardW + pad * 2,
        this.boardH + pad * 2,
        18
      );
      this.gridGfx.lineStyle(2, 16743305, 0.32);
      this.gridGfx.strokeRoundedRect(
        this.boardX - pad,
        this.boardY - pad,
        this.boardW + pad * 2,
        this.boardH + pad * 2,
        18
      );
      const pulse = 0.5 + 0.5 * Math.sin(this.breathTime * 3);
      for (let y = 0; y < GRID_ROWS; y++) {
        for (let x = 0; x < GRID_COLS; x++) {
          const c = this.sim.grid[y][x];
          const rx = this.boardX + x * cs;
          const ry = this.boardY + y * cs;
          if (c.type === "compressed") {
            this.gridGfx.fillStyle(1976635, 0.58 + pulse * 0.14);
            this.gridGfx.fillRoundedRect(rx + 2, ry + 2, cs - 4, cs - 4, 6);
            this.gridGfx.lineStyle(1.5, 3718648, 0.35 + pulse * 0.25);
            this.gridGfx.strokeRoundedRect(rx + 3, ry + 3, cs - 6, cs - 6, 6);
            this.gridGfx.lineStyle(1, 3718648, 0.22);
            this.gridGfx.lineBetween(rx + 6, ry + cs - 6, rx + cs - 6, ry + 6);
            continue;
          }
          this.gridGfx.lineStyle(1, 16743305, 0.11);
          this.gridGfx.strokeRoundedRect(rx + 2, ry + 2, cs - 4, cs - 4, 6);
          if (c.shielded) {
            this.gridGfx.fillStyle(3003583, 0.08);
            this.gridGfx.fillRoundedRect(rx + 3, ry + 3, cs - 6, cs - 6, 6);
            this.gridGfx.lineStyle(1, 3003583, 0.26);
            this.gridGfx.strokeRoundedRect(rx + 3, ry + 3, cs - 6, cs - 6, 6);
          }
          if (this.sim.screen === "playing" && this.sim.selectedTool !== "prune" && c.type === "empty") {
            const check = this.sim.canPlaceAt(x, y, this.sim.selectedTool);
            if (check.ok) {
              this.gridGfx.fillStyle(16743305, 0.06 + pulse * 0.05);
              this.gridGfx.fillRoundedRect(rx + 4, ry + 4, cs - 8, cs - 8, 6);
            }
          }
        }
      }
      for (let y = 0; y < GRID_ROWS; y++) {
        for (let x = 0; x < GRID_COLS; x++) {
          const c = this.sim.grid[y][x];
          if (c.type === "empty" || c.type === "compressed") continue;
          const p1 = this.gridToScreen(x, y);
          const distFromRoot = Math.hypot(x - ROOT_GX, y - ROOT_GY);
          const taper = Math.max(0.55, 1.05 - distFromRoot * 0.08);
          const neighbors = [
            [x + 1, y],
            [x, y + 1]
          ];
          for (const [nx, ny] of neighbors) {
            const nb = this.sim.getCell(nx, ny);
            if (!nb || nb.type === "empty" || nb.type === "compressed") continue;
            const p2 = this.gridToScreen(nx, ny);
            const bothVent = c.ventilated && nb.ventilated && !c.fractured && !nb.fractured;
            const outerColor = bothVent ? 16743305 : 4674921;
            const innerColor = bothVent ? 16770278 : 9741240;
            const coreColor = bothVent ? 16724821 : 3718648;
            const baseW = Math.max(6, cs * 0.24 * taper);
            this.tubeGfx.lineStyle(baseW + 6, outerColor, bothVent ? 0.24 : 0.14);
            this.tubeGfx.lineBetween(p1.x, p1.y, p2.x, p2.y);
            this.tubeGfx.lineStyle(baseW, outerColor, 0.92);
            this.tubeGfx.lineBetween(p1.x, p1.y, p2.x, p2.y);
            this.tubeGfx.lineStyle(baseW * 0.48, innerColor, 0.85);
            this.tubeGfx.lineBetween(p1.x, p1.y, p2.x, p2.y);
            this.tubeGfx.lineStyle(baseW * 0.22, coreColor, 0.55 + pulse * 0.35);
            this.tubeGfx.lineBetween(p1.x, p1.y, p2.x, p2.y);
          }
          if (c.type === "bronchiole") {
            const nodeR = Math.max(6, cs * 0.22 * taper);
            const nodeCol = c.fractured ? 10033947 : c.ventilated ? 16748451 : 4674921;
            const innerCol = c.fractured ? 16557477 : c.ventilated ? 16773350 : 9741240;
            this.tubeGfx.fillStyle(nodeCol, 0.28);
            this.tubeGfx.fillCircle(p1.x, p1.y, nodeR + 4);
            this.tubeGfx.fillStyle(nodeCol, 0.95);
            this.tubeGfx.fillCircle(p1.x, p1.y, nodeR);
            this.tubeGfx.fillStyle(innerCol, 0.85);
            this.tubeGfx.fillCircle(p1.x, p1.y, nodeR * 0.45);
          }
          if (c.fractured) {
            this.fxGfx.lineStyle(2.5, 16724821, 0.95);
            const r = cs * 0.32;
            this.fxGfx.lineBetween(p1.x - r, p1.y - r * 0.6, p1.x + r * 0.2, p1.y + r * 0.1);
            this.fxGfx.lineBetween(p1.x + r * 0.2, p1.y + r * 0.1, p1.x - r * 0.3, p1.y + r * 0.8);
            this.fxGfx.lineBetween(p1.x + r * 0.8, p1.y - r * 0.5, p1.x - r * 0.1, p1.y + r * 0.2);
            this.fxGfx.lineStyle(2, 16498468, 0.45 + pulse * 0.5);
            this.fxGfx.strokeCircle(p1.x, p1.y, cs * 0.38);
          }
        }
      }
      for (const b of this.sim.bubbles) {
        const px = this.boardX + b.x * cs;
        const py = this.boardY + b.y * cs;
        const pct = Math.min(1, b.life / b.maxLife);
        const blastR = b.radius * cs;
        this.fxGfx.lineStyle(1.5, pct > 0.7 ? 16724821 : 16498468, 0.25 + pct * 0.5);
        this.fxGfx.strokeCircle(px, py, blastR * (0.4 + pct * 0.6));
      }
      for (const p of this.particles) {
        const alpha = Math.max(0, 1 - p.life / p.maxLife);
        this.fxGfx.fillStyle(p.color, alpha * 0.9);
        this.fxGfx.fillCircle(p.x, p.y, p.radius);
      }
    }
    drawHoverPreview() {
      this.overlayGfx.clear();
      if (this.sim.screen !== "playing" || !this.hoverCell) {
        this.hoverText.setVisible(false);
        return;
      }
      const { gx, gy } = this.hoverCell;
      const cell = this.sim.getCell(gx, gy);
      if (!cell) {
        this.hoverText.setVisible(false);
        return;
      }
      const cs = this.cellSize;
      const rx = this.boardX + gx * cs;
      const ry = this.boardY + gy * cs;
      const check = this.sim.canPlaceAt(gx, gy, this.sim.selectedTool);
      const strokeColor = this.sim.selectedTool === "prune" ? check.ok ? 3718648 : 6583435 : check.ok ? 3003583 : 16724821;
      this.overlayGfx.lineStyle(2.5, strokeColor, 0.92);
      this.overlayGfx.strokeRoundedRect(rx + 2, ry + 2, cs - 4, cs - 4, 8);
      this.overlayGfx.fillStyle(strokeColor, 0.14);
      this.overlayGfx.fillRoundedRect(rx + 2, ry + 2, cs - 4, cs - 4, 8);
      if (this.sim.selectedTool === "strut" && check.ok) {
        this.overlayGfx.lineStyle(1.5, 3003583, 0.55);
        const sx = Math.max(0, gx - 1);
        const sy = Math.max(0, gy - 1);
        const ex = Math.min(GRID_COLS - 1, gx + 1);
        const ey = Math.min(GRID_ROWS - 1, gy + 1);
        this.overlayGfx.strokeRoundedRect(
          this.boardX + sx * cs + 2,
          this.boardY + sy * cs + 2,
          (ex - sx + 1) * cs - 4,
          (ey - sy + 1) * cs - 4,
          10
        );
      }
      let label = "";
      if (cell.fractured && this.sim.selectedTool !== "prune") {
        label = "Click to Repair (10 ATP)";
      } else if (check.ok && this.sim.selectedTool !== "prune") {
        const delta = this.sim.previewSurfaceDelta(gx, gy, this.sim.selectedTool);
        label = delta > 0 ? `+${delta} m\xB2` : "Place";
      } else if (this.sim.selectedTool === "prune" && check.ok) {
        label = "Prune (+50% ATP)";
      }
      if (label) {
        this.hoverText.setText(label);
        this.hoverText.setPosition(rx + cs * 0.5, Math.max(24, ry - 4));
        this.hoverText.setVisible(true);
      } else {
        this.hoverText.setVisible(false);
      }
    }
  };

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/sim/LungSim.ts
  var CARDINAL_DIRS = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1]
  ];
  var LungSim = class extends eventemitter3_default {
    cols = GRID_COLS;
    rows = GRID_ROWS;
    grid = [];
    bubbles = [];
    screen = "title";
    levelIndex = 0;
    selectedTool = "bronchiole";
    atp = 150;
    oxygenation = 18;
    peakOxygenation = 18;
    sustainTimer = 0;
    hypoxiaTimer = 0;
    surfaceArea = 0;
    volumeUsed = 0;
    volumeAvailable = 98;
    saToVRatio = 0;
    fracturedCount = 0;
    elapsed = 0;
    paused = false;
    upgrades = { elastic: 0, enzyme: 0, scaffolding: 0 };
    pressurePhase = 0;
    // 0 = base inset, 1 = extra corner pinch
    pressureTimer = 0;
    bubbleSpawnTimer = 2.5;
    nextBubbleId = 1;
    rngState = 1337;
    constructor() {
      super();
      this.loadLevel(0, "title");
    }
    get level() {
      return LEVELS[this.levelIndex] ?? LEVELS[0];
    }
    rand() {
      this.rngState = Math.imul(1664525, this.rngState) + 1013904223 >>> 0;
      return this.rngState / 4294967296;
    }
    loadLevel(idx, nextScreen = "playing") {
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
        const row = [];
        for (let x = 0; x < this.cols; x++) {
          const isRoot = x === ROOT_GX && y === ROOT_GY;
          const isCompressed = this.isCellCompressed(x, y, cfg.baseInset, 0);
          row.push({
            gx: x,
            gy: y,
            type: isRoot ? "root" : isCompressed ? "compressed" : "empty",
            ventilated: isRoot,
            fractured: false,
            shielded: false,
            surfaceArea: 0,
            openNeighbors: 0,
            pulsePhase: (x * 0.55 + y * 0.73) % (Math.PI * 2),
            repairProgress: 0
          });
        }
        this.grid.push(row);
      }
      this.grid[ROOT_GY][ROOT_GX - 1].type = "bronchiole";
      this.grid[ROOT_GY][ROOT_GX + 1].type = "bronchiole";
      this.recomputeTopology();
      this.emit("stateChanged");
    }
    isInBounds(gx, gy) {
      return gx >= 0 && gx < this.cols && gy >= 0 && gy < this.rows;
    }
    getCell(gx, gy) {
      if (!this.isInBounds(gx, gy)) return null;
      return this.grid[gy][gx];
    }
    isCellCompressed(gx, gy, baseInset, phase) {
      if (gx === ROOT_GX && gy === ROOT_GY) return false;
      if (baseInset > 0) {
        if (gx < baseInset || gx >= this.cols - baseInset || gy < baseInset || gy >= this.rows - baseInset) {
          return true;
        }
      }
      if (phase > 0) {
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
    isConductive(cell) {
      if (!cell || cell.fractured) return false;
      return cell.type === "root" || cell.type === "bronchiole" || cell.type === "alveoli" || cell.type === "strut";
    }
    canPlaceAt(gx, gy, tool) {
      const cell = this.getCell(gx, gy);
      if (!cell) return { ok: false, reason: "Out of bounds" };
      if (tool === "prune") {
        if (cell.type === "root") return { ok: false, reason: "Cannot prune trachea root" };
        if (cell.type === "empty" || cell.type === "compressed") {
          return { ok: false, reason: "Nothing to prune" };
        }
        return { ok: true };
      }
      if (cell.type === "compressed") {
        return { ok: false, reason: "Compressed by hydrostatic pressure" };
      }
      if (cell.fractured) {
        if (this.atp < 10) return { ok: false, reason: "Need 10 ATP to repair fracture" };
        return { ok: true };
      }
      if (cell.type !== "empty") {
        return { ok: false, reason: "Cell occupied (use Prune to clear)" };
      }
      const cost = TOOL_COSTS[tool];
      if (this.atp < cost) {
        return { ok: false, reason: `Need ${cost} ATP` };
      }
      let hasNeighborAirway = false;
      for (const [dx, dy] of CARDINAL_DIRS) {
        const nb = this.getCell(gx + dx, gy + dy);
        if (nb && (nb.type === "root" || nb.type === "bronchiole" || nb.type === "strut" || nb.type === "alveoli")) {
          hasNeighborAirway = true;
          break;
        }
      }
      if (!hasNeighborAirway) {
        return { ok: false, reason: "Must connect to an adjacent airway" };
      }
      return { ok: true };
    }
    /** Preview the Surface Area delta if placing `tool` at (gx, gy). */
    previewSurfaceDelta(gx, gy, tool) {
      if (tool === "prune") return 0;
      const cell = this.getCell(gx, gy);
      if (!cell || cell.type !== "empty") return 0;
      const elasticMult = 1 + this.upgrades.elastic * 0.22;
      let open = 0;
      for (const [dx, dy] of CARDINAL_DIRS) {
        const nb = this.getCell(gx + dx, gy + dy);
        if (nb && nb.type === "empty") open++;
      }
      if (tool === "bronchiole") return Math.round(2.5 * elasticMult);
      if (tool === "strut") return Math.round(4 * elasticMult);
      if (tool === "alveoli") {
        return Math.round((14 + open * 5) * elasticMult);
      }
      return 0;
    }
    applyToolAt(gx, gy, tool = this.selectedTool) {
      if (this.screen !== "playing") return false;
      const check = this.canPlaceAt(gx, gy, tool);
      if (!check.ok) {
        if (check.reason && tool !== "prune") {
          this.emit("alert", check.reason, "warn");
        }
        return false;
      }
      const cell = this.grid[gy][gx];
      if (tool === "prune") {
        const prev = cell.type;
        const baseCost = prev === "bronchiole" ? TOOL_COSTS.bronchiole : prev === "alveoli" ? TOOL_COSTS.alveoli : prev === "strut" ? TOOL_COSTS.strut : 0;
        const refund = Math.round(baseCost * 0.5);
        cell.type = "empty";
        cell.fractured = false;
        cell.repairProgress = 0;
        this.atp += refund;
        this.recomputeTopology();
        this.emit("pruned", cell, refund);
        this.emit("stateChanged");
        return true;
      }
      if (cell.fractured) {
        this.atp -= 10;
        cell.fractured = false;
        cell.repairProgress = 0;
        this.recomputeTopology();
        this.emit("repaired", cell);
        this.emit("stateChanged");
        return true;
      }
      const cost = TOOL_COSTS[tool];
      this.atp -= cost;
      cell.type = tool;
      cell.fractured = false;
      cell.repairProgress = 0;
      this.recomputeTopology();
      this.emit("placed", cell, tool);
      this.emit("stateChanged");
      return true;
    }
    getUpgradeCost(id) {
      const meta = UPGRADE_META[id];
      const lvl = this.upgrades[id];
      return meta.baseCost + lvl * meta.costStep;
    }
    buyUpgrade(id) {
      if (this.screen !== "playing") return false;
      const meta = UPGRADE_META[id];
      const cur = this.upgrades[id];
      if (cur >= meta.maxLevel) return false;
      const cost = this.getUpgradeCost(id);
      if (this.atp < cost) {
        this.emit("alert", `Need ${cost} ATP for ${meta.name}`, "warn");
        return false;
      }
      this.atp -= cost;
      this.upgrades[id] = cur + 1;
      this.recomputeTopology();
      this.emit("upgradeBought", id, this.upgrades[id]);
      this.emit("alert", `${meta.name} Lv.${this.upgrades[id]} activated!`, "info");
      this.emit("stateChanged");
      return true;
    }
    recomputeTopology() {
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
          if (c.type !== "compressed" && c.type !== "root") volAvail++;
          if (c.type === "bronchiole" || c.type === "alveoli" || c.type === "strut") volUsed++;
          if (c.fractured) fractured++;
        }
      }
      for (let y = 0; y < this.rows; y++) {
        for (let x = 0; x < this.cols; x++) {
          const c = this.grid[y][x];
          if (c.type === "strut" && !c.fractured) {
            for (let dy = -1; dy <= 1; dy++) {
              for (let dx = -1; dx <= 1; dx++) {
                const nb = this.getCell(x + dx, y + dy);
                if (nb) nb.shielded = true;
              }
            }
          }
        }
      }
      const root = this.grid[ROOT_GY][ROOT_GX];
      root.ventilated = true;
      const queue = [root];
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
      const elasticMult = 1 + this.upgrades.elastic * 0.22;
      let totalSa = 0;
      for (let y = 0; y < this.rows; y++) {
        for (let x = 0; x < this.cols; x++) {
          const c = this.grid[y][x];
          if (!c.ventilated || c.fractured) continue;
          let open = 0;
          for (const [dx, dy] of CARDINAL_DIRS) {
            const nb = this.getCell(x + dx, y + dy);
            if (nb && nb.type === "empty") open++;
          }
          c.openNeighbors = open;
          if (c.type === "root") {
            c.surfaceArea = 6;
          } else if (c.type === "bronchiole") {
            c.surfaceArea = 2.5 * elasticMult;
          } else if (c.type === "strut") {
            c.surfaceArea = 4 * elasticMult;
          } else if (c.type === "alveoli") {
            const tipBonus = open * 5;
            const shieldBonus = c.shielded ? 2 : 0;
            c.surfaceArea = (14 + tipBonus + shieldBonus) * elasticMult;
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
    step(dt) {
      if (this.paused) return;
      const clampedDt = Math.min(dt, 0.1);
      this.elapsed += clampedDt;
      if (this.screen !== "playing") return;
      const cfg = this.level;
      const enzymeMult = 1 + this.upgrades.enzyme * 0.3;
      const ratioBonus = 1 + Math.min(0.28, Math.max(0, (this.saToVRatio - 8) * 0.018));
      const effectiveExchange = this.surfaceArea * cfg.ambientO2 * (1 + this.upgrades.enzyme * 0.14) * ratioBonus;
      const targetEq = Math.min(100, effectiveExchange / cfg.metabolicDemand * 100);
      const approachRate = 1.6 * enzymeMult;
      this.oxygenation += (targetEq - this.oxygenation) * Math.min(1, approachRate * clampedDt);
      this.oxygenation = Math.max(0, Math.min(100, this.oxygenation));
      if (this.oxygenation > this.peakOxygenation) {
        this.peakOxygenation = this.oxygenation;
      }
      const atpPerSec = (2.8 + this.surfaceArea * 0.042) * enzymeMult;
      this.atp = Math.min(999, this.atp + atpPerSec * clampedDt);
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
                this.emit("repaired", c);
              }
            }
          }
        }
        if (anyRepaired) this.recomputeTopology();
      }
      if (cfg.pressurePulse && cfg.pressureInterval > 0) {
        this.pressureTimer -= clampedDt;
        if (this.pressureTimer <= 0) {
          this.pressureTimer = cfg.pressureInterval;
          this.pressurePhase = this.pressurePhase === 0 ? 1 : 0;
          this.applyPressurePhase();
        }
      }
      if (cfg.bubbleSpawnInterval > 0) {
        this.bubbleSpawnTimer -= clampedDt;
        if (this.bubbleSpawnTimer <= 0 && this.bubbles.length < cfg.maxBubbles) {
          this.bubbleSpawnTimer = cfg.bubbleSpawnInterval;
          this.spawnNitrogenBubble();
        }
        this.updateBubbles(clampedDt);
      }
      if (this.oxygenation >= cfg.targetO2 - 0.1) {
        this.sustainTimer += clampedDt;
        this.hypoxiaTimer = Math.max(0, this.hypoxiaTimer - clampedDt * 2);
        if (this.sustainTimer >= cfg.sustainSeconds) {
          this.sustainTimer = cfg.sustainSeconds;
          this.screen = "win";
          this.emit("levelWon", this.levelIndex);
          this.emit("stateChanged");
          return;
        }
      } else {
        this.sustainTimer = Math.max(0, this.sustainTimer - clampedDt * 0.65);
      }
      if (cfg.bubbleSpawnInterval > 0 && this.fracturedCount >= 2 && this.oxygenation < 25) {
        this.hypoxiaTimer += clampedDt;
        if (this.hypoxiaTimer >= 12) {
          this.screen = "gameover";
          this.emit("levelLost", this.levelIndex);
          this.emit("stateChanged");
          return;
        }
      } else {
        this.hypoxiaTimer = Math.max(0, this.hypoxiaTimer - clampedDt);
      }
    }
    applyPressurePhase() {
      const cfg = this.level;
      let crushedCount = 0;
      for (let y = 0; y < this.rows; y++) {
        for (let x = 0; x < this.cols; x++) {
          const c = this.grid[y][x];
          const shouldCompress = this.isCellCompressed(x, y, cfg.baseInset, this.pressurePhase);
          if (shouldCompress && c.type !== "compressed") {
            if (c.type === "bronchiole" || c.type === "alveoli" || c.type === "strut") {
              this.atp += 15;
              crushedCount++;
            }
            c.type = "compressed";
            c.fractured = false;
          } else if (!shouldCompress && c.type === "compressed") {
            c.type = "empty";
          }
        }
      }
      this.recomputeTopology();
      this.emit("pressureShift", this.pressurePhase === 1);
      if (this.pressurePhase === 1) {
        this.emit(
          "alert",
          crushedCount > 0 ? `Hydrostatic surge compressed ${crushedCount} outer cell(s)!` : "Hydrostatic pressure surge: cavity corners constricted!",
          "warn"
        );
      } else {
        this.emit("alert", "Hydrostatic pressure eased slightly.", "info");
      }
    }
    spawnNitrogenBubble() {
      const inset = this.level.baseInset;
      const minX = inset + 0.6;
      const maxX = this.cols - inset - 0.6;
      const minY = inset + 0.6;
      const maxY = this.rows - inset - 0.6;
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
      const bubble = {
        id: this.nextBubbleId++,
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0,
        maxLife: 4.2 + this.rand() * 1.8,
        radius: 1.15,
        warningPlayed: false
      };
      this.bubbles.push(bubble);
      this.emit("bubbleSpawn", bubble);
    }
    updateBubbles(dt) {
      const inset = this.level.baseInset;
      const minX = inset + 0.5;
      const maxX = this.cols - inset - 0.5;
      const minY = inset + 0.5;
      const maxY = this.rows - inset - 0.5;
      for (let i = this.bubbles.length - 1; i >= 0; i--) {
        const b = this.bubbles[i];
        b.life += dt;
        b.vx += (this.rand() - 0.5) * 1.6 * dt;
        b.vy += (this.rand() - 0.5) * 1.6 * dt;
        const spd = Math.hypot(b.vx, b.vy);
        if (spd > 1.25) {
          b.vx = b.vx / spd * 1.25;
          b.vy = b.vy / spd * 1.25;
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
    popBubble(b) {
      const fractured = [];
      let deflected = false;
      const resistChance = this.upgrades.scaffolding * 0.25;
      for (let y = 0; y < this.rows; y++) {
        for (let x = 0; x < this.cols; x++) {
          const c = this.grid[y][x];
          if (c.type !== "bronchiole" && c.type !== "alveoli") continue;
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
          "alert",
          `Nitrogen bubble fractured ${fractured.length} airway cell(s)! Click to repair.`,
          "danger"
        );
      } else if (deflected) {
        this.emit("alert", "Reinforced Scaffolding deflected Nitrogen Bubble!", "info");
      }
      this.emit("bubblePop", b.x, b.y, fractured, deflected);
      this.emit("stateChanged");
    }
    getSnapshot() {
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
        player: { x: ROOT_GX, y: ROOT_GY }
      };
    }
  };

  // src/ui/HudController.ts
  var HudController = class {
    sim;
    cb;
    alertTimeout = null;
    hudTop;
    hudBottom;
    titleOverlay;
    helpModal;
    winModal;
    lossModal;
    alertBanner;
    zoneStrip;
    o2Val;
    o2Target;
    o2BarFill;
    o2TargetMarker;
    sustainFill;
    metricSa;
    metricVol;
    metricRatio;
    metricAtp;
    btnMute;
    toolButtons;
    upgradeButtons;
    unlockedLevel = 0;
    constructor(sim, callbacks) {
      this.sim = sim;
      this.cb = callbacks;
      this.hudTop = document.getElementById("hud-top");
      this.hudBottom = document.getElementById("hud-bottom");
      this.titleOverlay = document.getElementById("title-overlay");
      this.helpModal = document.getElementById("help-modal");
      this.winModal = document.getElementById("win-modal");
      this.lossModal = document.getElementById("loss-modal");
      this.alertBanner = document.getElementById("alert-banner");
      this.zoneStrip = document.getElementById("zone-strip");
      this.o2Val = document.getElementById("o2-val");
      this.o2Target = document.getElementById("o2-target");
      this.o2BarFill = document.getElementById("o2-bar-fill");
      this.o2TargetMarker = document.getElementById("o2-target-marker");
      this.sustainFill = document.getElementById("sustain-fill");
      this.metricSa = document.getElementById("metric-sa");
      this.metricVol = document.getElementById("metric-vol");
      this.metricRatio = document.getElementById("metric-ratio");
      this.metricAtp = document.getElementById("metric-atp");
      this.btnMute = document.getElementById("btn-mute");
      this.toolButtons = Array.from(document.querySelectorAll("#tool-dock .tool-btn"));
      this.upgradeButtons = Array.from(document.querySelectorAll("#upgrade-dock .upg-btn"));
      this.adaptControlCopy();
      this.buildZoneButtons();
      this.bindControls();
      this.sync();
    }
    adaptControlCopy() {
      const hint = document.getElementById("control-hint");
      if (!hint) return;
      const isCoarse = window.matchMedia?.("(pointer: coarse)")?.matches;
      if (isCoarse) {
        hint.textContent = "Tap adjacent cells to build \u2022 Select Prune to reclaim space";
      }
    }
    buildZoneButtons() {
      this.zoneStrip.innerHTML = "";
      LEVELS.forEach((lvl, idx) => {
        const btn = document.createElement("button");
        btn.className = "zone-btn";
        btn.dataset.level = String(idx);
        btn.textContent = lvl.shortName;
        btn.addEventListener("click", () => {
          this.cb.onClickSound();
          this.cb.onSelectLevel(idx);
        });
        this.zoneStrip.appendChild(btn);
      });
    }
    bindControls() {
      document.getElementById("btn-start")?.addEventListener("click", () => {
        this.cb.onClickSound();
        this.cb.onStart();
      });
      document.getElementById("btn-help")?.addEventListener("click", () => {
        this.cb.onClickSound();
        this.helpModal.classList.remove("hidden");
      });
      document.getElementById("btn-close-help")?.addEventListener("click", () => {
        this.cb.onClickSound();
        this.helpModal.classList.add("hidden");
      });
      document.getElementById("btn-reset")?.addEventListener("click", () => {
        this.cb.onClickSound();
        this.cb.onReset();
      });
      this.btnMute.addEventListener("click", () => {
        const muted = this.cb.onToggleMute();
        this.setMutedVisual(muted);
      });
      document.getElementById("btn-win-replay")?.addEventListener("click", () => {
        this.cb.onClickSound();
        this.winModal.classList.add("hidden");
        this.cb.onSelectLevel(this.sim.levelIndex);
      });
      document.getElementById("btn-win-next")?.addEventListener("click", () => {
        this.cb.onClickSound();
        this.winModal.classList.add("hidden");
        const nextIdx = (this.sim.levelIndex + 1) % LEVELS.length;
        this.cb.onSelectLevel(nextIdx);
      });
      document.getElementById("btn-loss-retry")?.addEventListener("click", () => {
        this.cb.onClickSound();
        this.lossModal.classList.add("hidden");
        this.cb.onReset();
      });
      this.toolButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
          const tool = btn.dataset.tool;
          if (!tool) return;
          this.cb.onClickSound();
          this.cb.onSelectTool(tool);
        });
      });
      this.upgradeButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.dataset.upgrade;
          if (!id) return;
          this.cb.onBuyUpgrade(id);
        });
      });
    }
    setUnlockedLevel(level) {
      this.unlockedLevel = Math.max(this.unlockedLevel, level);
      this.syncZoneButtons();
    }
    hydrateProgress(progress) {
      this.unlockedLevel = Math.max(0, Math.min(LEVELS.length - 1, progress.unlockedLevel));
      this.syncZoneButtons();
    }
    setMutedVisual(muted) {
      this.btnMute.textContent = muted ? "MUTE" : "SFX";
      this.btnMute.style.opacity = muted ? "0.6" : "1";
    }
    showAlert(text, tone = "info") {
      this.alertBanner.textContent = text;
      this.alertBanner.className = `visible ${tone}`;
      if (this.alertTimeout !== null) {
        window.clearTimeout(this.alertTimeout);
      }
      this.alertTimeout = window.setTimeout(() => {
        this.alertBanner.classList.remove("visible");
      }, 3400);
    }
    showWinModal() {
      const lvl = this.sim.level;
      const isFinal = this.sim.levelIndex >= LEVELS.length - 1;
      document.getElementById("win-eyebrow").textContent = lvl.name;
      document.getElementById("win-title").textContent = isFinal ? "Master Bio-Engineer!" : "Oxygenation Sustained!";
      document.getElementById("win-desc").textContent = isFinal ? "You conquered Sea Level, High-Altitude Peak, and Deep-Sea Dive pressure!" : `${lvl.name} stabilized for ${lvl.sustainSeconds.toFixed(0)}s. Ready for the next environment!`;
      document.getElementById("win-sa").textContent = `${Math.round(this.sim.surfaceArea)} m\xB2`;
      document.getElementById("win-ratio").textContent = `${this.sim.saToVRatio.toFixed(1)}`;
      document.getElementById("win-o2").textContent = `${Math.round(this.sim.peakOxygenation)}%`;
      const nextBtn = document.getElementById("btn-win-next");
      nextBtn.textContent = isFinal ? "Play Zone 1 Again" : "Next Zone \u2192";
      this.winModal.classList.remove("hidden");
    }
    showLossModal() {
      this.lossModal.classList.remove("hidden");
    }
    hideAllModals() {
      this.helpModal.classList.add("hidden");
      this.winModal.classList.add("hidden");
      this.lossModal.classList.add("hidden");
    }
    toggleHelp() {
      this.helpModal.classList.toggle("hidden");
    }
    syncZoneButtons() {
      const btns = Array.from(this.zoneStrip.querySelectorAll(".zone-btn"));
      btns.forEach((btn) => {
        const idx = Number(btn.dataset.level);
        btn.classList.toggle("active", idx === this.sim.levelIndex);
        btn.disabled = idx > this.unlockedLevel;
      });
    }
    sync() {
      const screen = this.sim.screen;
      const isTitle = screen === "title";
      this.titleOverlay.classList.toggle("hidden", !isTitle);
      this.hudTop.classList.toggle("hidden", isTitle);
      this.hudBottom.classList.toggle("hidden", isTitle);
      const lvl = this.sim.level;
      const o2 = Math.round(this.sim.oxygenation);
      const onTarget = this.sim.oxygenation >= lvl.targetO2 - 0.1;
      this.o2Val.textContent = `${o2}%`;
      this.o2Val.classList.toggle("on-target", onTarget);
      this.o2Target.textContent = `${lvl.targetO2}%`;
      this.o2BarFill.style.width = `${Math.max(0, Math.min(100, this.sim.oxygenation))}%`;
      this.o2TargetMarker.style.left = `${lvl.targetO2}%`;
      const sustainPct = Math.min(100, this.sim.sustainTimer / lvl.sustainSeconds * 100);
      this.sustainFill.style.width = `${sustainPct}%`;
      this.metricSa.textContent = `${Math.round(this.sim.surfaceArea)} m\xB2`;
      this.metricVol.textContent = `${this.sim.volumeUsed}/${this.sim.volumeAvailable}`;
      this.metricRatio.textContent = this.sim.saToVRatio.toFixed(1);
      this.metricAtp.textContent = `${Math.floor(this.sim.atp)}`;
      this.syncZoneButtons();
      this.toolButtons.forEach((btn) => {
        const tool = btn.dataset.tool;
        btn.classList.toggle("active", tool === this.sim.selectedTool);
      });
      ["elastic", "enzyme", "scaffolding"].forEach((id) => {
        const cur = this.sim.upgrades[id];
        const meta = UPGRADE_META[id];
        const cost = this.sim.getUpgradeCost(id);
        const costEl = document.getElementById(`cost-${id}`);
        const pipsEl = document.getElementById(`pips-${id}`);
        const btn = this.upgradeButtons.find((b) => b.dataset.upgrade === id);
        if (costEl) {
          costEl.textContent = cur >= meta.maxLevel ? "MAX" : `${cost} ATP`;
        }
        if (pipsEl) {
          const pips = Array.from(pipsEl.querySelectorAll(".upg-pip"));
          pips.forEach((pip, i) => pip.classList.toggle("filled", i < cur));
        }
        if (btn) {
          btn.disabled = cur >= meta.maxLevel || this.sim.atp < cost;
        }
      });
    }
  };

  // src/main.ts
  var SAVE_KEY = "alveoli_architect_progress_v1";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    unlockedLevel: 0,
    bestRatioByLevel: {},
    bestSaByLevel: {}
  };
  async function boot() {
    if (document.fonts?.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    const sim = new LungSim();
    const audio = createAudio({
      bgmVolume: 0.36,
      sfxVolume: 0.72,
      muteStorageKey: "alveoli_architect_mute",
      defaultSfxMinGapMs: 45
    });
    void audio.load({
      bgm: "assets/audio/bgm_bio_ambient.mp3",
      place_branch: "assets/audio/sfx_place_branch.wav",
      place_alveoli: "assets/audio/sfx_place_alveoli.wav",
      place_strut: "assets/audio/sfx_place_strut.wav",
      prune: "assets/audio/sfx_prune.wav",
      pulse: "assets/audio/sfx_pulse.wav",
      bubble_warn: "assets/audio/sfx_bubble_warn.wav",
      bubble_pop: "assets/audio/sfx_bubble_pop.wav",
      upgrade: "assets/audio/sfx_upgrade.wav",
      win: "assets/audio/sfx_win.wav",
      click: "assets/audio/sfx_click.wav"
    });
    let bgmStarted = false;
    const ensureAudioStarted = () => {
      audio.unlock();
      if (!bgmStarted) {
        bgmStarted = true;
        audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    };
    let progress = { ...DEFAULT_SAVE };
    const hud = new HudController(sim, {
      onStart: () => {
        ensureAudioStarted();
        sim.loadLevel(sim.levelIndex, "playing");
        hud.hideAllModals();
        hud.sync();
        hud.showAlert(sim.level.subtitle, "info");
      },
      onSelectLevel: (idx) => {
        ensureAudioStarted();
        if (idx > progress.unlockedLevel) return;
        sim.loadLevel(idx, "playing");
        hud.hideAllModals();
        hud.sync();
        hud.showAlert(sim.level.subtitle, "info");
      },
      onSelectTool: (tool) => {
        ensureAudioStarted();
        sim.selectedTool = tool;
        hud.sync();
      },
      onBuyUpgrade: (id) => {
        ensureAudioStarted();
        sim.buyUpgrade(id);
        hud.sync();
      },
      onToggleMute: () => {
        audio.unlock();
        return audio.toggleMute();
      },
      onReset: () => {
        ensureAudioStarted();
        sim.loadLevel(sim.levelIndex, "playing");
        hud.hideAllModals();
        hud.sync();
        hud.showAlert("Thoracic cavity cleared. Ready to redesign.", "info");
      },
      onClickSound: () => {
        audio.unlock();
        audio.playSfx("click", { volume: 0.55 });
      }
    });
    hud.setMutedVisual(audio.isMuted());
    const rawSaved = await loadState(SAVE_KEY, DEFAULT_SAVE);
    if (rawSaved && typeof rawSaved === "object") {
      progress = {
        schemaVersion: 1,
        unlockedLevel: Number.isFinite(rawSaved.unlockedLevel) ? Math.max(0, Math.min(LEVELS.length - 1, Number(rawSaved.unlockedLevel))) : 0,
        bestRatioByLevel: rawSaved.bestRatioByLevel && typeof rawSaved.bestRatioByLevel === "object" ? { ...rawSaved.bestRatioByLevel } : {},
        bestSaByLevel: rawSaved.bestSaByLevel && typeof rawSaved.bestSaByLevel === "object" ? { ...rawSaved.bestSaByLevel } : {}
      };
    }
    hud.hydrateProgress(progress);
    sim.on("alert", (text, tone) => {
      hud.showAlert(text, tone);
    });
    sim.on("levelWon", (lvlIdx) => {
      const nextUnlocked = Math.min(LEVELS.length - 1, Math.max(progress.unlockedLevel, lvlIdx + 1));
      progress.unlockedLevel = nextUnlocked;
      progress.bestRatioByLevel[lvlIdx] = Math.max(
        progress.bestRatioByLevel[lvlIdx] ?? 0,
        Math.round(sim.saToVRatio * 10) / 10
      );
      progress.bestSaByLevel[lvlIdx] = Math.max(
        progress.bestSaByLevel[lvlIdx] ?? 0,
        Math.round(sim.surfaceArea)
      );
      hud.setUnlockedLevel(nextUnlocked);
      hud.sync();
      hud.showWinModal();
      void saveState(SAVE_KEY, progress);
    });
    sim.on("levelLost", () => {
      hud.sync();
      hud.showLossModal();
    });
    sim.on("stateChanged", () => {
      hud.sync();
    });
    registerAutoSave(() => ({ [SAVE_KEY]: progress }), { intervalMs: 15e3 });
    window.addEventListener("keydown", (ev) => {
      if (ev.key === "1") {
        sim.selectedTool = "bronchiole";
        hud.sync();
      } else if (ev.key === "2") {
        sim.selectedTool = "alveoli";
        hud.sync();
      } else if (ev.key === "3") {
        sim.selectedTool = "strut";
        hud.sync();
      } else if (ev.key === "4" || ev.key === "Backspace" || ev.key === "Delete") {
        sim.selectedTool = "prune";
        hud.sync();
      } else if (ev.key === "m" || ev.key === "M") {
        audio.unlock();
        hud.setMutedVisual(audio.toggleMute());
      } else if (ev.key === "h" || ev.key === "H") {
        if (sim.screen === "playing") hud.toggleHelp();
      } else if (ev.key === "Enter" && sim.screen === "title") {
        ensureAudioStarted();
        sim.loadLevel(sim.levelIndex, "playing");
        hud.hideAllModals();
        hud.sync();
      }
    });
    const lungScene = new LungScene();
    lungScene.bindRuntime(sim, audio, () => hud.sync());
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      backgroundColor: "#0e0819",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        width: window.innerWidth,
        height: window.innerHeight
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [lungScene]
    });
    game.canvas?.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
    });
    window.game = {
      get state() {
        return sim.getSnapshot();
      },
      sim(seconds) {
        const steps = Math.max(1, Math.ceil(seconds / 0.05));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          sim.step(dt);
        }
        lungScene.rebuildSpritesFromGrid();
        hud.sync();
      },
      pause() {
        sim.paused = true;
      },
      resume() {
        sim.paused = false;
      },
      startGame() {
        ensureAudioStarted();
        sim.loadLevel(sim.levelIndex, "playing");
        hud.hideAllModals();
        hud.sync();
      },
      selectLevel(idx) {
        progress.unlockedLevel = Math.max(progress.unlockedLevel, idx);
        hud.setUnlockedLevel(progress.unlockedLevel);
        sim.loadLevel(idx, "playing");
        hud.hideAllModals();
        hud.sync();
      },
      selectTool(tool) {
        sim.selectedTool = tool;
        hud.sync();
      },
      placeAt(gx, gy) {
        const ok = sim.applyToolAt(gx, gy, sim.selectedTool);
        hud.sync();
        return ok;
      },
      buyUpgrade(id) {
        const ok = sim.buyUpgrade(id);
        hud.sync();
        return ok;
      }
    };
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLXV5MjNxcC9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2xldmVscy50cyIsICIuLi9zcmMvc2NlbmVzL0x1bmdTY2VuZS50cyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL2V2ZW50ZW1pdHRlcjMvaW5kZXgubWpzIiwgIi4uL3NyYy9zaW0vTHVuZ1NpbS50cyIsICIuLi9zcmMvdWkvSHVkQ29udHJvbGxlci50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICIndXNlIHN0cmljdCc7XG5cbnZhciBoYXMgPSBPYmplY3QucHJvdG90eXBlLmhhc093blByb3BlcnR5XG4gICwgcHJlZml4ID0gJ34nO1xuXG4vKipcbiAqIENvbnN0cnVjdG9yIHRvIGNyZWF0ZSBhIHN0b3JhZ2UgZm9yIG91ciBgRUVgIG9iamVjdHMuXG4gKiBBbiBgRXZlbnRzYCBpbnN0YW5jZSBpcyBhIHBsYWluIG9iamVjdCB3aG9zZSBwcm9wZXJ0aWVzIGFyZSBldmVudCBuYW1lcy5cbiAqXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEV2ZW50cygpIHt9XG5cbi8vXG4vLyBXZSB0cnkgdG8gbm90IGluaGVyaXQgZnJvbSBgT2JqZWN0LnByb3RvdHlwZWAuIEluIHNvbWUgZW5naW5lcyBjcmVhdGluZyBhblxuLy8gaW5zdGFuY2UgaW4gdGhpcyB3YXkgaXMgZmFzdGVyIHRoYW4gY2FsbGluZyBgT2JqZWN0LmNyZWF0ZShudWxsKWAgZGlyZWN0bHkuXG4vLyBJZiBgT2JqZWN0LmNyZWF0ZShudWxsKWAgaXMgbm90IHN1cHBvcnRlZCB3ZSBwcmVmaXggdGhlIGV2ZW50IG5hbWVzIHdpdGggYVxuLy8gY2hhcmFjdGVyIHRvIG1ha2Ugc3VyZSB0aGF0IHRoZSBidWlsdC1pbiBvYmplY3QgcHJvcGVydGllcyBhcmUgbm90XG4vLyBvdmVycmlkZGVuIG9yIHVzZWQgYXMgYW4gYXR0YWNrIHZlY3Rvci5cbi8vXG5pZiAoT2JqZWN0LmNyZWF0ZSkge1xuICBFdmVudHMucHJvdG90eXBlID0gT2JqZWN0LmNyZWF0ZShudWxsKTtcblxuICAvL1xuICAvLyBUaGlzIGhhY2sgaXMgbmVlZGVkIGJlY2F1c2UgdGhlIGBfX3Byb3RvX19gIHByb3BlcnR5IGlzIHN0aWxsIGluaGVyaXRlZCBpblxuICAvLyBzb21lIG9sZCBicm93c2VycyBsaWtlIEFuZHJvaWQgNCwgaVBob25lIDUuMSwgT3BlcmEgMTEgYW5kIFNhZmFyaSA1LlxuICAvL1xuICBpZiAoIW5ldyBFdmVudHMoKS5fX3Byb3RvX18pIHByZWZpeCA9IGZhbHNlO1xufVxuXG4vKipcbiAqIFJlcHJlc2VudGF0aW9uIG9mIGEgc2luZ2xlIGV2ZW50IGxpc3RlbmVyLlxuICpcbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcGFyYW0ge0Jvb2xlYW59IFtvbmNlPWZhbHNlXSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBFRShmbiwgY29udGV4dCwgb25jZSkge1xuICB0aGlzLmZuID0gZm47XG4gIHRoaXMuY29udGV4dCA9IGNvbnRleHQ7XG4gIHRoaXMub25jZSA9IG9uY2UgfHwgZmFsc2U7XG59XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHtFdmVudEVtaXR0ZXJ9IGVtaXR0ZXIgUmVmZXJlbmNlIHRvIHRoZSBgRXZlbnRFbWl0dGVyYCBpbnN0YW5jZS5cbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcGFyYW0ge0Jvb2xlYW59IG9uY2UgU3BlY2lmeSBpZiB0aGUgbGlzdGVuZXIgaXMgYSBvbmUtdGltZSBsaXN0ZW5lci5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9XG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBhZGRMaXN0ZW5lcihlbWl0dGVyLCBldmVudCwgZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgaWYgKHR5cGVvZiBmbiAhPT0gJ2Z1bmN0aW9uJykge1xuICAgIHRocm93IG5ldyBUeXBlRXJyb3IoJ1RoZSBsaXN0ZW5lciBtdXN0IGJlIGEgZnVuY3Rpb24nKTtcbiAgfVxuXG4gIHZhciBsaXN0ZW5lciA9IG5ldyBFRShmbiwgY29udGV4dCB8fCBlbWl0dGVyLCBvbmNlKVxuICAgICwgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIWVtaXR0ZXIuX2V2ZW50c1tldnRdKSBlbWl0dGVyLl9ldmVudHNbZXZ0XSA9IGxpc3RlbmVyLCBlbWl0dGVyLl9ldmVudHNDb3VudCsrO1xuICBlbHNlIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0uZm4pIGVtaXR0ZXIuX2V2ZW50c1tldnRdLnB1c2gobGlzdGVuZXIpO1xuICBlbHNlIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gW2VtaXR0ZXIuX2V2ZW50c1tldnRdLCBsaXN0ZW5lcl07XG5cbiAgcmV0dXJuIGVtaXR0ZXI7XG59XG5cbi8qKlxuICogQ2xlYXIgZXZlbnQgYnkgbmFtZS5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2dCBUaGUgRXZlbnQgbmFtZS5cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGNsZWFyRXZlbnQoZW1pdHRlciwgZXZ0KSB7XG4gIGlmICgtLWVtaXR0ZXIuX2V2ZW50c0NvdW50ID09PSAwKSBlbWl0dGVyLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gIGVsc2UgZGVsZXRlIGVtaXR0ZXIuX2V2ZW50c1tldnRdO1xufVxuXG4vKipcbiAqIE1pbmltYWwgYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlIHRoYXQgaXMgbW9sZGVkIGFnYWluc3QgdGhlIE5vZGUuanNcbiAqIGBFdmVudEVtaXR0ZXJgIGludGVyZmFjZS5cbiAqXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwdWJsaWNcbiAqL1xuZnVuY3Rpb24gRXZlbnRFbWl0dGVyKCkge1xuICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gIHRoaXMuX2V2ZW50c0NvdW50ID0gMDtcbn1cblxuLyoqXG4gKiBSZXR1cm4gYW4gYXJyYXkgbGlzdGluZyB0aGUgZXZlbnRzIGZvciB3aGljaCB0aGUgZW1pdHRlciBoYXMgcmVnaXN0ZXJlZFxuICogbGlzdGVuZXJzLlxuICpcbiAqIEByZXR1cm5zIHtBcnJheX1cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5ldmVudE5hbWVzID0gZnVuY3Rpb24gZXZlbnROYW1lcygpIHtcbiAgdmFyIG5hbWVzID0gW11cbiAgICAsIGV2ZW50c1xuICAgICwgbmFtZTtcblxuICBpZiAodGhpcy5fZXZlbnRzQ291bnQgPT09IDApIHJldHVybiBuYW1lcztcblxuICBmb3IgKG5hbWUgaW4gKGV2ZW50cyA9IHRoaXMuX2V2ZW50cykpIHtcbiAgICBpZiAoaGFzLmNhbGwoZXZlbnRzLCBuYW1lKSkgbmFtZXMucHVzaChwcmVmaXggPyBuYW1lLnNsaWNlKDEpIDogbmFtZSk7XG4gIH1cblxuICBpZiAoT2JqZWN0LmdldE93blByb3BlcnR5U3ltYm9scykge1xuICAgIHJldHVybiBuYW1lcy5jb25jYXQoT2JqZWN0LmdldE93blByb3BlcnR5U3ltYm9scyhldmVudHMpKTtcbiAgfVxuXG4gIHJldHVybiBuYW1lcztcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBsaXN0ZW5lcnMgcmVnaXN0ZXJlZCBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7QXJyYXl9IFRoZSByZWdpc3RlcmVkIGxpc3RlbmVycy5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5saXN0ZW5lcnMgPSBmdW5jdGlvbiBsaXN0ZW5lcnMoZXZlbnQpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnRcbiAgICAsIGhhbmRsZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKCFoYW5kbGVycykgcmV0dXJuIFtdO1xuICBpZiAoaGFuZGxlcnMuZm4pIHJldHVybiBbaGFuZGxlcnMuZm5dO1xuXG4gIGZvciAodmFyIGkgPSAwLCBsID0gaGFuZGxlcnMubGVuZ3RoLCBlZSA9IG5ldyBBcnJheShsKTsgaSA8IGw7IGkrKykge1xuICAgIGVlW2ldID0gaGFuZGxlcnNbaV0uZm47XG4gIH1cblxuICByZXR1cm4gZWU7XG59O1xuXG4vKipcbiAqIFJldHVybiB0aGUgbnVtYmVyIG9mIGxpc3RlbmVycyBsaXN0ZW5pbmcgdG8gYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7TnVtYmVyfSBUaGUgbnVtYmVyIG9mIGxpc3RlbmVycy5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5saXN0ZW5lckNvdW50ID0gZnVuY3Rpb24gbGlzdGVuZXJDb3VudChldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKCFsaXN0ZW5lcnMpIHJldHVybiAwO1xuICBpZiAobGlzdGVuZXJzLmZuKSByZXR1cm4gMTtcbiAgcmV0dXJuIGxpc3RlbmVycy5sZW5ndGg7XG59O1xuXG4vKipcbiAqIENhbGxzIGVhY2ggb2YgdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtCb29sZWFufSBgdHJ1ZWAgaWYgdGhlIGV2ZW50IGhhZCBsaXN0ZW5lcnMsIGVsc2UgYGZhbHNlYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5lbWl0ID0gZnVuY3Rpb24gZW1pdChldmVudCwgYTEsIGEyLCBhMywgYTQsIGE1KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghdGhpcy5fZXZlbnRzW2V2dF0pIHJldHVybiBmYWxzZTtcblxuICB2YXIgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF1cbiAgICAsIGxlbiA9IGFyZ3VtZW50cy5sZW5ndGhcbiAgICAsIGFyZ3NcbiAgICAsIGk7XG5cbiAgaWYgKGxpc3RlbmVycy5mbikge1xuICAgIGlmIChsaXN0ZW5lcnMub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgc3dpdGNoIChsZW4pIHtcbiAgICAgIGNhc2UgMTogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgMjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSksIHRydWU7XG4gICAgICBjYXNlIDM6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyKSwgdHJ1ZTtcbiAgICAgIGNhc2UgNDogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzKSwgdHJ1ZTtcbiAgICAgIGNhc2UgNTogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCksIHRydWU7XG4gICAgICBjYXNlIDY6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMywgYTQsIGE1KSwgdHJ1ZTtcbiAgICB9XG5cbiAgICBmb3IgKGkgPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGkgPCBsZW47IGkrKykge1xuICAgICAgYXJnc1tpIC0gMV0gPSBhcmd1bWVudHNbaV07XG4gICAgfVxuXG4gICAgbGlzdGVuZXJzLmZuLmFwcGx5KGxpc3RlbmVycy5jb250ZXh0LCBhcmdzKTtcbiAgfSBlbHNlIHtcbiAgICB2YXIgbGVuZ3RoID0gbGlzdGVuZXJzLmxlbmd0aFxuICAgICAgLCBqO1xuXG4gICAgZm9yIChpID0gMDsgaSA8IGxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAobGlzdGVuZXJzW2ldLm9uY2UpIHRoaXMucmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGxpc3RlbmVyc1tpXS5mbiwgdW5kZWZpbmVkLCB0cnVlKTtcblxuICAgICAgc3dpdGNoIChsZW4pIHtcbiAgICAgICAgY2FzZSAxOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCk7IGJyZWFrO1xuICAgICAgICBjYXNlIDI6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSk7IGJyZWFrO1xuICAgICAgICBjYXNlIDM6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIpOyBicmVhaztcbiAgICAgICAgY2FzZSA0OiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEsIGEyLCBhMyk7IGJyZWFrO1xuICAgICAgICBkZWZhdWx0OlxuICAgICAgICAgIGlmICghYXJncykgZm9yIChqID0gMSwgYXJncyA9IG5ldyBBcnJheShsZW4gLTEpOyBqIDwgbGVuOyBqKyspIHtcbiAgICAgICAgICAgIGFyZ3NbaiAtIDFdID0gYXJndW1lbnRzW2pdO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIGxpc3RlbmVyc1tpXS5mbi5hcHBseShsaXN0ZW5lcnNbaV0uY29udGV4dCwgYXJncyk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcmV0dXJuIHRydWU7XG59O1xuXG4vKipcbiAqIEFkZCBhIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gW2NvbnRleHQ9dGhpc10gVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uID0gZnVuY3Rpb24gb24oZXZlbnQsIGZuLCBjb250ZXh0KSB7XG4gIHJldHVybiBhZGRMaXN0ZW5lcih0aGlzLCBldmVudCwgZm4sIGNvbnRleHQsIGZhbHNlKTtcbn07XG5cbi8qKlxuICogQWRkIGEgb25lLXRpbWUgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub25jZSA9IGZ1bmN0aW9uIG9uY2UoZXZlbnQsIGZuLCBjb250ZXh0KSB7XG4gIHJldHVybiBhZGRMaXN0ZW5lcih0aGlzLCBldmVudCwgZm4sIGNvbnRleHQsIHRydWUpO1xufTtcblxuLyoqXG4gKiBSZW1vdmUgdGhlIGxpc3RlbmVycyBvZiBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIE9ubHkgcmVtb3ZlIHRoZSBsaXN0ZW5lcnMgdGhhdCBtYXRjaCB0aGlzIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IE9ubHkgcmVtb3ZlIHRoZSBsaXN0ZW5lcnMgdGhhdCBoYXZlIHRoaXMgY29udGV4dC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBPbmx5IHJlbW92ZSBvbmUtdGltZSBsaXN0ZW5lcnMuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXIgPSBmdW5jdGlvbiByZW1vdmVMaXN0ZW5lcihldmVudCwgZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIHRoaXM7XG4gIGlmICghZm4pIHtcbiAgICBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gICAgcmV0dXJuIHRoaXM7XG4gIH1cblxuICB2YXIgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKGxpc3RlbmVycy5mbikge1xuICAgIGlmIChcbiAgICAgIGxpc3RlbmVycy5mbiA9PT0gZm4gJiZcbiAgICAgICghb25jZSB8fCBsaXN0ZW5lcnMub25jZSkgJiZcbiAgICAgICghY29udGV4dCB8fCBsaXN0ZW5lcnMuY29udGV4dCA9PT0gY29udGV4dClcbiAgICApIHtcbiAgICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICB9XG4gIH0gZWxzZSB7XG4gICAgZm9yICh2YXIgaSA9IDAsIGV2ZW50cyA9IFtdLCBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChcbiAgICAgICAgbGlzdGVuZXJzW2ldLmZuICE9PSBmbiB8fFxuICAgICAgICAob25jZSAmJiAhbGlzdGVuZXJzW2ldLm9uY2UpIHx8XG4gICAgICAgIChjb250ZXh0ICYmIGxpc3RlbmVyc1tpXS5jb250ZXh0ICE9PSBjb250ZXh0KVxuICAgICAgKSB7XG4gICAgICAgIGV2ZW50cy5wdXNoKGxpc3RlbmVyc1tpXSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy9cbiAgICAvLyBSZXNldCB0aGUgYXJyYXksIG9yIHJlbW92ZSBpdCBjb21wbGV0ZWx5IGlmIHdlIGhhdmUgbm8gbW9yZSBsaXN0ZW5lcnMuXG4gICAgLy9cbiAgICBpZiAoZXZlbnRzLmxlbmd0aCkgdGhpcy5fZXZlbnRzW2V2dF0gPSBldmVudHMubGVuZ3RoID09PSAxID8gZXZlbnRzWzBdIDogZXZlbnRzO1xuICAgIGVsc2UgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vKipcbiAqIFJlbW92ZSBhbGwgbGlzdGVuZXJzLCBvciB0aG9zZSBvZiB0aGUgc3BlY2lmaWVkIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBbZXZlbnRdIFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUFsbExpc3RlbmVycyA9IGZ1bmN0aW9uIHJlbW92ZUFsbExpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0O1xuXG4gIGlmIChldmVudCkge1xuICAgIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG4gICAgaWYgKHRoaXMuX2V2ZW50c1tldnRdKSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH0gZWxzZSB7XG4gICAgdGhpcy5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICAgIHRoaXMuX2V2ZW50c0NvdW50ID0gMDtcbiAgfVxuXG4gIHJldHVybiB0aGlzO1xufTtcblxuLy9cbi8vIEFsaWFzIG1ldGhvZHMgbmFtZXMgYmVjYXVzZSBwZW9wbGUgcm9sbCBsaWtlIHRoYXQuXG4vL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vZmYgPSBFdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUxpc3RlbmVyO1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5hZGRMaXN0ZW5lciA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUub247XG5cbi8vXG4vLyBFeHBvc2UgdGhlIHByZWZpeC5cbi8vXG5FdmVudEVtaXR0ZXIucHJlZml4ZWQgPSBwcmVmaXg7XG5cbi8vXG4vLyBBbGxvdyBgRXZlbnRFbWl0dGVyYCB0byBiZSBpbXBvcnRlZCBhcyBtb2R1bGUgbmFtZXNwYWNlLlxuLy9cbkV2ZW50RW1pdHRlci5FdmVudEVtaXR0ZXIgPSBFdmVudEVtaXR0ZXI7XG5cbi8vXG4vLyBFeHBvc2UgdGhlIG1vZHVsZS5cbi8vXG5pZiAoJ3VuZGVmaW5lZCcgIT09IHR5cGVvZiBtb2R1bGUpIHtcbiAgbW9kdWxlLmV4cG9ydHMgPSBFdmVudEVtaXR0ZXI7XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgY3JlYXRlQXVkaW8gfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcbmltcG9ydCB7IGxvYWRTdGF0ZSwgcmVnaXN0ZXJBdXRvU2F2ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBMRVZFTFMgfSBmcm9tICcuL2xldmVscyc7XG5pbXBvcnQgeyBMdW5nU2NlbmUgfSBmcm9tICcuL3NjZW5lcy9MdW5nU2NlbmUnO1xuaW1wb3J0IHsgTHVuZ1NpbSB9IGZyb20gJy4vc2ltL0x1bmdTaW0nO1xuaW1wb3J0IHR5cGUgeyBTYXZlUHJvZ3Jlc3MsIFRvb2xJZCwgVXBncmFkZUlkIH0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQgeyBIdWRDb250cm9sbGVyIH0gZnJvbSAnLi91aS9IdWRDb250cm9sbGVyJztcblxuY29uc3QgU0FWRV9LRVkgPSAnYWx2ZW9saV9hcmNoaXRlY3RfcHJvZ3Jlc3NfdjEnO1xuXG5jb25zdCBERUZBVUxUX1NBVkU6IFNhdmVQcm9ncmVzcyA9IHtcbiAgc2NoZW1hVmVyc2lvbjogMSxcbiAgdW5sb2NrZWRMZXZlbDogMCxcbiAgYmVzdFJhdGlvQnlMZXZlbDoge30sXG4gIGJlc3RTYUJ5TGV2ZWw6IHt9LFxufTtcblxuYXN5bmMgZnVuY3Rpb24gYm9vdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgLy8gV2FpdCBmb3IgYnVuZGxlZCBvZmZsaW5lIENoYWtyYSBQZXRjaCBmb250cyBzbyBjYW52YXMgJiBET00gdHlwb2dyYXBoeSByZW5kZXIgY3Jpc3BseVxuICBpZiAoZG9jdW1lbnQuZm9udHM/LnJlYWR5KSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5O1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbGJhY2sgc2FmZWx5IGlmIGZvbnQgQVBJIHJlamVjdHNcbiAgICB9XG4gIH1cblxuICBjb25zdCBzaW0gPSBuZXcgTHVuZ1NpbSgpO1xuICBjb25zdCBhdWRpbyA9IGNyZWF0ZUF1ZGlvKHtcbiAgICBiZ21Wb2x1bWU6IDAuMzYsXG4gICAgc2Z4Vm9sdW1lOiAwLjcyLFxuICAgIG11dGVTdG9yYWdlS2V5OiAnYWx2ZW9saV9hcmNoaXRlY3RfbXV0ZScsXG4gICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0NSxcbiAgfSk7XG5cbiAgLy8gTG9hZCBhdWRpbyBhc3NldHMgYXN5bmNocm9ub3VzbHkgKHBsYXlhYmxlIGFmdGVyIGZpcnN0IHVzZXIgZ2VzdHVyZSlcbiAgdm9pZCBhdWRpby5sb2FkKHtcbiAgICBiZ206ICdhc3NldHMvYXVkaW8vYmdtX2Jpb19hbWJpZW50Lm1wMycsXG4gICAgcGxhY2VfYnJhbmNoOiAnYXNzZXRzL2F1ZGlvL3NmeF9wbGFjZV9icmFuY2gud2F2JyxcbiAgICBwbGFjZV9hbHZlb2xpOiAnYXNzZXRzL2F1ZGlvL3NmeF9wbGFjZV9hbHZlb2xpLndhdicsXG4gICAgcGxhY2Vfc3RydXQ6ICdhc3NldHMvYXVkaW8vc2Z4X3BsYWNlX3N0cnV0LndhdicsXG4gICAgcHJ1bmU6ICdhc3NldHMvYXVkaW8vc2Z4X3BydW5lLndhdicsXG4gICAgcHVsc2U6ICdhc3NldHMvYXVkaW8vc2Z4X3B1bHNlLndhdicsXG4gICAgYnViYmxlX3dhcm46ICdhc3NldHMvYXVkaW8vc2Z4X2J1YmJsZV93YXJuLndhdicsXG4gICAgYnViYmxlX3BvcDogJ2Fzc2V0cy9hdWRpby9zZnhfYnViYmxlX3BvcC53YXYnLFxuICAgIHVwZ3JhZGU6ICdhc3NldHMvYXVkaW8vc2Z4X3VwZ3JhZGUud2F2JyxcbiAgICB3aW46ICdhc3NldHMvYXVkaW8vc2Z4X3dpbi53YXYnLFxuICAgIGNsaWNrOiAnYXNzZXRzL2F1ZGlvL3NmeF9jbGljay53YXYnLFxuICB9KTtcblxuICBsZXQgYmdtU3RhcnRlZCA9IGZhbHNlO1xuICBjb25zdCBlbnN1cmVBdWRpb1N0YXJ0ZWQgPSAoKTogdm9pZCA9PiB7XG4gICAgYXVkaW8udW5sb2NrKCk7XG4gICAgaWYgKCFiZ21TdGFydGVkKSB7XG4gICAgICBiZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIGF1ZGlvLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM0LCBmYWRlTXM6IDYwMCB9KTtcbiAgICB9XG4gIH07XG5cbiAgbGV0IHByb2dyZXNzOiBTYXZlUHJvZ3Jlc3MgPSB7IC4uLkRFRkFVTFRfU0FWRSB9O1xuXG4gIGNvbnN0IGh1ZCA9IG5ldyBIdWRDb250cm9sbGVyKHNpbSwge1xuICAgIG9uU3RhcnQ6ICgpID0+IHtcbiAgICAgIGVuc3VyZUF1ZGlvU3RhcnRlZCgpO1xuICAgICAgc2ltLmxvYWRMZXZlbChzaW0ubGV2ZWxJbmRleCwgJ3BsYXlpbmcnKTtcbiAgICAgIGh1ZC5oaWRlQWxsTW9kYWxzKCk7XG4gICAgICBodWQuc3luYygpO1xuICAgICAgaHVkLnNob3dBbGVydChzaW0ubGV2ZWwuc3VidGl0bGUsICdpbmZvJyk7XG4gICAgfSxcbiAgICBvblNlbGVjdExldmVsOiAoaWR4OiBudW1iZXIpID0+IHtcbiAgICAgIGVuc3VyZUF1ZGlvU3RhcnRlZCgpO1xuICAgICAgaWYgKGlkeCA+IHByb2dyZXNzLnVubG9ja2VkTGV2ZWwpIHJldHVybjtcbiAgICAgIHNpbS5sb2FkTGV2ZWwoaWR4LCAncGxheWluZycpO1xuICAgICAgaHVkLmhpZGVBbGxNb2RhbHMoKTtcbiAgICAgIGh1ZC5zeW5jKCk7XG4gICAgICBodWQuc2hvd0FsZXJ0KHNpbS5sZXZlbC5zdWJ0aXRsZSwgJ2luZm8nKTtcbiAgICB9LFxuICAgIG9uU2VsZWN0VG9vbDogKHRvb2w6IFRvb2xJZCkgPT4ge1xuICAgICAgZW5zdXJlQXVkaW9TdGFydGVkKCk7XG4gICAgICBzaW0uc2VsZWN0ZWRUb29sID0gdG9vbDtcbiAgICAgIGh1ZC5zeW5jKCk7XG4gICAgfSxcbiAgICBvbkJ1eVVwZ3JhZGU6IChpZDogVXBncmFkZUlkKSA9PiB7XG4gICAgICBlbnN1cmVBdWRpb1N0YXJ0ZWQoKTtcbiAgICAgIHNpbS5idXlVcGdyYWRlKGlkKTtcbiAgICAgIGh1ZC5zeW5jKCk7XG4gICAgfSxcbiAgICBvblRvZ2dsZU11dGU6ICgpID0+IHtcbiAgICAgIGF1ZGlvLnVubG9jaygpO1xuICAgICAgcmV0dXJuIGF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICB9LFxuICAgIG9uUmVzZXQ6ICgpID0+IHtcbiAgICAgIGVuc3VyZUF1ZGlvU3RhcnRlZCgpO1xuICAgICAgc2ltLmxvYWRMZXZlbChzaW0ubGV2ZWxJbmRleCwgJ3BsYXlpbmcnKTtcbiAgICAgIGh1ZC5oaWRlQWxsTW9kYWxzKCk7XG4gICAgICBodWQuc3luYygpO1xuICAgICAgaHVkLnNob3dBbGVydCgnVGhvcmFjaWMgY2F2aXR5IGNsZWFyZWQuIFJlYWR5IHRvIHJlZGVzaWduLicsICdpbmZvJyk7XG4gICAgfSxcbiAgICBvbkNsaWNrU291bmQ6ICgpID0+IHtcbiAgICAgIGF1ZGlvLnVubG9jaygpO1xuICAgICAgYXVkaW8ucGxheVNmeCgnY2xpY2snLCB7IHZvbHVtZTogMC41NSB9KTtcbiAgICB9LFxuICB9KTtcblxuICBodWQuc2V0TXV0ZWRWaXN1YWwoYXVkaW8uaXNNdXRlZCgpKTtcblxuICAvLyBIeWRyYXRlIHBlcnNpc3RlbnQgcHJvZ3Jlc3MgZGVmZW5zaXZlbHlcbiAgY29uc3QgcmF3U2F2ZWQgPSBhd2FpdCBsb2FkU3RhdGU8UGFydGlhbDxTYXZlUHJvZ3Jlc3M+PihTQVZFX0tFWSwgREVGQVVMVF9TQVZFKTtcbiAgaWYgKHJhd1NhdmVkICYmIHR5cGVvZiByYXdTYXZlZCA9PT0gJ29iamVjdCcpIHtcbiAgICBwcm9ncmVzcyA9IHtcbiAgICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgICB1bmxvY2tlZExldmVsOiBOdW1iZXIuaXNGaW5pdGUocmF3U2F2ZWQudW5sb2NrZWRMZXZlbClcbiAgICAgICAgPyBNYXRoLm1heCgwLCBNYXRoLm1pbihMRVZFTFMubGVuZ3RoIC0gMSwgTnVtYmVyKHJhd1NhdmVkLnVubG9ja2VkTGV2ZWwpKSlcbiAgICAgICAgOiAwLFxuICAgICAgYmVzdFJhdGlvQnlMZXZlbDpcbiAgICAgICAgcmF3U2F2ZWQuYmVzdFJhdGlvQnlMZXZlbCAmJiB0eXBlb2YgcmF3U2F2ZWQuYmVzdFJhdGlvQnlMZXZlbCA9PT0gJ29iamVjdCdcbiAgICAgICAgICA/IHsgLi4ucmF3U2F2ZWQuYmVzdFJhdGlvQnlMZXZlbCB9XG4gICAgICAgICAgOiB7fSxcbiAgICAgIGJlc3RTYUJ5TGV2ZWw6XG4gICAgICAgIHJhd1NhdmVkLmJlc3RTYUJ5TGV2ZWwgJiYgdHlwZW9mIHJhd1NhdmVkLmJlc3RTYUJ5TGV2ZWwgPT09ICdvYmplY3QnXG4gICAgICAgICAgPyB7IC4uLnJhd1NhdmVkLmJlc3RTYUJ5TGV2ZWwgfVxuICAgICAgICAgIDoge30sXG4gICAgfTtcbiAgfVxuICBodWQuaHlkcmF0ZVByb2dyZXNzKHByb2dyZXNzKTtcblxuICBzaW0ub24oJ2FsZXJ0JywgKHRleHQsIHRvbmUpID0+IHtcbiAgICBodWQuc2hvd0FsZXJ0KHRleHQsIHRvbmUpO1xuICB9KTtcblxuICBzaW0ub24oJ2xldmVsV29uJywgKGx2bElkeCkgPT4ge1xuICAgIGNvbnN0IG5leHRVbmxvY2tlZCA9IE1hdGgubWluKExFVkVMUy5sZW5ndGggLSAxLCBNYXRoLm1heChwcm9ncmVzcy51bmxvY2tlZExldmVsLCBsdmxJZHggKyAxKSk7XG4gICAgcHJvZ3Jlc3MudW5sb2NrZWRMZXZlbCA9IG5leHRVbmxvY2tlZDtcbiAgICBwcm9ncmVzcy5iZXN0UmF0aW9CeUxldmVsW2x2bElkeF0gPSBNYXRoLm1heChcbiAgICAgIHByb2dyZXNzLmJlc3RSYXRpb0J5TGV2ZWxbbHZsSWR4XSA/PyAwLFxuICAgICAgTWF0aC5yb3VuZChzaW0uc2FUb1ZSYXRpbyAqIDEwKSAvIDEwLFxuICAgICk7XG4gICAgcHJvZ3Jlc3MuYmVzdFNhQnlMZXZlbFtsdmxJZHhdID0gTWF0aC5tYXgoXG4gICAgICBwcm9ncmVzcy5iZXN0U2FCeUxldmVsW2x2bElkeF0gPz8gMCxcbiAgICAgIE1hdGgucm91bmQoc2ltLnN1cmZhY2VBcmVhKSxcbiAgICApO1xuICAgIGh1ZC5zZXRVbmxvY2tlZExldmVsKG5leHRVbmxvY2tlZCk7XG4gICAgaHVkLnN5bmMoKTtcbiAgICBodWQuc2hvd1dpbk1vZGFsKCk7XG4gICAgdm9pZCBzYXZlU3RhdGUoU0FWRV9LRVksIHByb2dyZXNzKTtcbiAgfSk7XG5cbiAgc2ltLm9uKCdsZXZlbExvc3QnLCAoKSA9PiB7XG4gICAgaHVkLnN5bmMoKTtcbiAgICBodWQuc2hvd0xvc3NNb2RhbCgpO1xuICB9KTtcblxuICBzaW0ub24oJ3N0YXRlQ2hhbmdlZCcsICgpID0+IHtcbiAgICBodWQuc3luYygpO1xuICB9KTtcblxuICByZWdpc3RlckF1dG9TYXZlKCgpID0+ICh7IFtTQVZFX0tFWV06IHByb2dyZXNzIH0pLCB7IGludGVydmFsTXM6IDE1MDAwIH0pO1xuXG4gIC8vIEtleWJvYXJkIHNob3J0Y3V0c1xuICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChldikgPT4ge1xuICAgIGlmIChldi5rZXkgPT09ICcxJykge1xuICAgICAgc2ltLnNlbGVjdGVkVG9vbCA9ICdicm9uY2hpb2xlJztcbiAgICAgIGh1ZC5zeW5jKCk7XG4gICAgfSBlbHNlIGlmIChldi5rZXkgPT09ICcyJykge1xuICAgICAgc2ltLnNlbGVjdGVkVG9vbCA9ICdhbHZlb2xpJztcbiAgICAgIGh1ZC5zeW5jKCk7XG4gICAgfSBlbHNlIGlmIChldi5rZXkgPT09ICczJykge1xuICAgICAgc2ltLnNlbGVjdGVkVG9vbCA9ICdzdHJ1dCc7XG4gICAgICBodWQuc3luYygpO1xuICAgIH0gZWxzZSBpZiAoZXYua2V5ID09PSAnNCcgfHwgZXYua2V5ID09PSAnQmFja3NwYWNlJyB8fCBldi5rZXkgPT09ICdEZWxldGUnKSB7XG4gICAgICBzaW0uc2VsZWN0ZWRUb29sID0gJ3BydW5lJztcbiAgICAgIGh1ZC5zeW5jKCk7XG4gICAgfSBlbHNlIGlmIChldi5rZXkgPT09ICdtJyB8fCBldi5rZXkgPT09ICdNJykge1xuICAgICAgYXVkaW8udW5sb2NrKCk7XG4gICAgICBodWQuc2V0TXV0ZWRWaXN1YWwoYXVkaW8udG9nZ2xlTXV0ZSgpKTtcbiAgICB9IGVsc2UgaWYgKGV2LmtleSA9PT0gJ2gnIHx8IGV2LmtleSA9PT0gJ0gnKSB7XG4gICAgICBpZiAoc2ltLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSBodWQudG9nZ2xlSGVscCgpO1xuICAgIH0gZWxzZSBpZiAoZXYua2V5ID09PSAnRW50ZXInICYmIHNpbS5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIGVuc3VyZUF1ZGlvU3RhcnRlZCgpO1xuICAgICAgc2ltLmxvYWRMZXZlbChzaW0ubGV2ZWxJbmRleCwgJ3BsYXlpbmcnKTtcbiAgICAgIGh1ZC5oaWRlQWxsTW9kYWxzKCk7XG4gICAgICBodWQuc3luYygpO1xuICAgIH1cbiAgfSk7XG5cbiAgLy8gTW91bnQgUGhhc2VyIDQgc2NlbmVcbiAgY29uc3QgbHVuZ1NjZW5lID0gbmV3IEx1bmdTY2VuZSgpO1xuICBsdW5nU2NlbmUuYmluZFJ1bnRpbWUoc2ltLCBhdWRpbywgKCkgPT4gaHVkLnN5bmMoKSk7XG5cbiAgY29uc3QgZ2FtZSA9IG5ldyBQaGFzZXIuR2FtZSh7XG4gICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgcGFyZW50OiAnZ2FtZS1jb250YWluZXInLFxuICAgIGJhY2tncm91bmRDb2xvcjogJyMwZTA4MTknLFxuICAgIHNjYWxlOiB7XG4gICAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoLFxuICAgICAgaGVpZ2h0OiB3aW5kb3cuaW5uZXJIZWlnaHQsXG4gICAgfSxcbiAgICByZW5kZXI6IHtcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICB9LFxuICAgIHNjZW5lOiBbbHVuZ1NjZW5lXSxcbiAgfSk7XG5cbiAgLy8gV2ViR0wgY29udGV4dCBsb3NzIHJlc2lsaWVuY2VcbiAgZ2FtZS5jYW52YXM/LmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZSkgPT4ge1xuICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgfSk7XG5cbiAgLy8gRXhwb3NlIGRldGVybWluaXN0aWMgd2luZG93LmdhbWUgaGFuZGxlIGZvciBwbGF5dGVzdGluZyAmIGluc3BlY3Rpb25cbiAgd2luZG93LmdhbWUgPSB7XG4gICAgZ2V0IHN0YXRlKCkge1xuICAgICAgcmV0dXJuIHNpbS5nZXRTbmFwc2hvdCgpO1xuICAgIH0sXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLmNlaWwoc2Vjb25kcyAvIDAuMDUpKTtcbiAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgIHNpbS5zdGVwKGR0KTtcbiAgICAgIH1cbiAgICAgIGx1bmdTY2VuZS5yZWJ1aWxkU3ByaXRlc0Zyb21HcmlkKCk7XG4gICAgICBodWQuc3luYygpO1xuICAgIH0sXG4gICAgcGF1c2UoKSB7XG4gICAgICBzaW0ucGF1c2VkID0gdHJ1ZTtcbiAgICB9LFxuICAgIHJlc3VtZSgpIHtcbiAgICAgIHNpbS5wYXVzZWQgPSBmYWxzZTtcbiAgICB9LFxuICAgIHN0YXJ0R2FtZSgpIHtcbiAgICAgIGVuc3VyZUF1ZGlvU3RhcnRlZCgpO1xuICAgICAgc2ltLmxvYWRMZXZlbChzaW0ubGV2ZWxJbmRleCwgJ3BsYXlpbmcnKTtcbiAgICAgIGh1ZC5oaWRlQWxsTW9kYWxzKCk7XG4gICAgICBodWQuc3luYygpO1xuICAgIH0sXG4gICAgc2VsZWN0TGV2ZWwoaWR4OiBudW1iZXIpIHtcbiAgICAgIHByb2dyZXNzLnVubG9ja2VkTGV2ZWwgPSBNYXRoLm1heChwcm9ncmVzcy51bmxvY2tlZExldmVsLCBpZHgpO1xuICAgICAgaHVkLnNldFVubG9ja2VkTGV2ZWwocHJvZ3Jlc3MudW5sb2NrZWRMZXZlbCk7XG4gICAgICBzaW0ubG9hZExldmVsKGlkeCwgJ3BsYXlpbmcnKTtcbiAgICAgIGh1ZC5oaWRlQWxsTW9kYWxzKCk7XG4gICAgICBodWQuc3luYygpO1xuICAgIH0sXG4gICAgc2VsZWN0VG9vbCh0b29sOiBUb29sSWQpIHtcbiAgICAgIHNpbS5zZWxlY3RlZFRvb2wgPSB0b29sO1xuICAgICAgaHVkLnN5bmMoKTtcbiAgICB9LFxuICAgIHBsYWNlQXQoZ3g6IG51bWJlciwgZ3k6IG51bWJlcikge1xuICAgICAgY29uc3Qgb2sgPSBzaW0uYXBwbHlUb29sQXQoZ3gsIGd5LCBzaW0uc2VsZWN0ZWRUb29sKTtcbiAgICAgIGh1ZC5zeW5jKCk7XG4gICAgICByZXR1cm4gb2s7XG4gICAgfSxcbiAgICBidXlVcGdyYWRlKGlkOiBVcGdyYWRlSWQpIHtcbiAgICAgIGNvbnN0IG9rID0gc2ltLmJ1eVVwZ3JhZGUoaWQpO1xuICAgICAgaHVkLnN5bmMoKTtcbiAgICAgIHJldHVybiBvaztcbiAgICB9LFxuICB9O1xufVxuXG52b2lkIGJvb3QoKTtcbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBMZXZlbENvbmZpZywgVG9vbElkLCBVcGdyYWRlSWQgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IEdSSURfQ09MUyA9IDExO1xuZXhwb3J0IGNvbnN0IEdSSURfUk9XUyA9IDk7XG5leHBvcnQgY29uc3QgUk9PVF9HWCA9IDU7XG5leHBvcnQgY29uc3QgUk9PVF9HWSA9IDQ7XG5cbmV4cG9ydCBjb25zdCBUT09MX0NPU1RTOiBSZWNvcmQ8VG9vbElkLCBudW1iZXI+ID0ge1xuICBicm9uY2hpb2xlOiAxMCxcbiAgYWx2ZW9saTogMjUsXG4gIHN0cnV0OiAzMCxcbiAgcHJ1bmU6IDAsXG59O1xuXG5leHBvcnQgY29uc3QgVVBHUkFERV9NRVRBOiBSZWNvcmQ8XG4gIFVwZ3JhZGVJZCxcbiAgeyBuYW1lOiBzdHJpbmc7IGJhc2VDb3N0OiBudW1iZXI7IGNvc3RTdGVwOiBudW1iZXI7IG1heExldmVsOiBudW1iZXI7IGRlc2M6IHN0cmluZyB9XG4+ID0ge1xuICBlbGFzdGljOiB7XG4gICAgbmFtZTogJ0VsYXN0aWMgVGlzc3VlJyxcbiAgICBiYXNlQ29zdDogNjAsXG4gICAgY29zdFN0ZXA6IDUwLFxuICAgIG1heExldmVsOiAzLFxuICAgIGRlc2M6ICcrMjIlIEFsdmVvbGkgc3VyZmFjZSB5aWVsZCAmIHB1bHNlIGFtcGxpdHVkZScsXG4gIH0sXG4gIGVuenltZToge1xuICAgIG5hbWU6ICdFbnp5bWUgQm9vc3QnLFxuICAgIGJhc2VDb3N0OiA3NSxcbiAgICBjb3N0U3RlcDogNTUsXG4gICAgbWF4TGV2ZWw6IDMsXG4gICAgZGVzYzogJyszMCUgTzIvQ08yIGV4Y2hhbmdlIHJhdGUgJiBBVFAgZ2VuZXJhdGlvbicsXG4gIH0sXG4gIHNjYWZmb2xkaW5nOiB7XG4gICAgbmFtZTogJ1NjYWZmb2xkaW5nJyxcbiAgICBiYXNlQ29zdDogODAsXG4gICAgY29zdFN0ZXA6IDYwLFxuICAgIG1heExldmVsOiAzLFxuICAgIGRlc2M6ICdSZXNpc3RzIGJ1YmJsZSBmcmFjdHVyZXMgJiBhdXRvLXJlcGFpcnMgd2FsbHMnLFxuICB9LFxufTtcblxuZXhwb3J0IGNvbnN0IExFVkVMUzogTGV2ZWxDb25maWdbXSA9IFtcbiAge1xuICAgIGlkOiAwLFxuICAgIG5hbWU6ICdab25lIDE6IFNlYSBMZXZlbCcsXG4gICAgc2hvcnROYW1lOiAnMS4gU2VhIExldmVsJyxcbiAgICBzdWJ0aXRsZTogJ0Jhc2VsaW5lIDIxJSBhbWJpZW50IE8yIFx1MjAyMiBGdWxsIHRob3JhY2ljIHZvbHVtZScsXG4gICAgYW1iaWVudE8yOiAxLjAsXG4gICAgbWV0YWJvbGljRGVtYW5kOiAxNDUsXG4gICAgdGFyZ2V0TzI6IDg1LFxuICAgIHN1c3RhaW5TZWNvbmRzOiA1LjAsXG4gICAgc3RhcnRpbmdBdHA6IDE1MCxcbiAgICBiYXNlSW5zZXQ6IDAsXG4gICAgcHJlc3N1cmVQdWxzZTogZmFsc2UsXG4gICAgcHJlc3N1cmVJbnRlcnZhbDogMCxcbiAgICBidWJibGVTcGF3bkludGVydmFsOiAwLFxuICAgIG1heEJ1YmJsZXM6IDAsXG4gIH0sXG4gIHtcbiAgICBpZDogMSxcbiAgICBuYW1lOiAnWm9uZSAyOiBIaWdoLUFsdGl0dWRlIFBlYWsnLFxuICAgIHNob3J0TmFtZTogJzIuIEhpZ2gtQWx0aXR1ZGUnLFxuICAgIHN1YnRpdGxlOiAnVGhpbiA4LDAwMG0gYWlyICg1OCUgTzIpIFx1MjAyMiBPcHRpbWl6ZSBmcmFjdGFsIFNBOlYgcmF0aW8nLFxuICAgIGFtYmllbnRPMjogMC41OCxcbiAgICBtZXRhYm9saWNEZW1hbmQ6IDE3MCxcbiAgICB0YXJnZXRPMjogOTAsXG4gICAgc3VzdGFpblNlY29uZHM6IDYuMCxcbiAgICBzdGFydGluZ0F0cDogMTkwLFxuICAgIGJhc2VJbnNldDogMCxcbiAgICBwcmVzc3VyZVB1bHNlOiBmYWxzZSxcbiAgICBwcmVzc3VyZUludGVydmFsOiAwLFxuICAgIGJ1YmJsZVNwYXduSW50ZXJ2YWw6IDAsXG4gICAgbWF4QnViYmxlczogMCxcbiAgfSxcbiAge1xuICAgIGlkOiAyLFxuICAgIG5hbWU6ICdab25lIDM6IERlZXAtU2VhIERpdmUnLFxuICAgIHNob3J0TmFtZTogJzMuIERlZXAtU2VhIERpdmUnLFxuICAgIHN1YnRpdGxlOiAnSHlkcm9zdGF0aWMgY29tcHJlc3Npb24gJiBlcnJhdGljIE5pdHJvZ2VuIEJ1YmJsZXMnLFxuICAgIGFtYmllbnRPMjogMC44LFxuICAgIG1ldGFib2xpY0RlbWFuZDogMTU1LFxuICAgIHRhcmdldE8yOiA5MixcbiAgICBzdXN0YWluU2Vjb25kczogNy41LFxuICAgIHN0YXJ0aW5nQXRwOiAyNDAsXG4gICAgYmFzZUluc2V0OiAxLFxuICAgIHByZXNzdXJlUHVsc2U6IHRydWUsXG4gICAgcHJlc3N1cmVJbnRlcnZhbDogMTEuMCxcbiAgICBidWJibGVTcGF3bkludGVydmFsOiA0LjgsXG4gICAgbWF4QnViYmxlczogMyxcbiAgfSxcbl07XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHR5cGUgeyBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcbmltcG9ydCB7IEdSSURfQ09MUywgR1JJRF9ST1dTLCBST09UX0dYLCBST09UX0dZIH0gZnJvbSAnLi4vbGV2ZWxzJztcbmltcG9ydCB0eXBlIHsgTHVuZ1NpbSB9IGZyb20gJy4uL3NpbS9MdW5nU2ltJztcbmltcG9ydCB0eXBlIHsgR3JpZENlbGwgfSBmcm9tICcuLi90eXBlcyc7XG5cbmludGVyZmFjZSBQYXJ0aWNsZURvdCB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICBsaWZlOiBudW1iZXI7XG4gIG1heExpZmU6IG51bWJlcjtcbiAgcmFkaXVzOiBudW1iZXI7XG4gIGNvbG9yOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBGbG9hdGluZ0xhYmVsIHtcbiAgdGV4dDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHZ5OiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xufVxuXG5leHBvcnQgY2xhc3MgTHVuZ1NjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHJpdmF0ZSBzaW0hOiBMdW5nU2ltO1xuICBwcml2YXRlIGF1ZGlvITogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIG9uSHVkU3luYyE6ICgpID0+IHZvaWQ7XG5cbiAgcHJpdmF0ZSBiZ0ltYWdlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGdyaWRHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgdHViZUdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBmeEdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBvdmVybGF5R2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGhvdmVyVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuXG4gIHByaXZhdGUgY2VsbFNwcml0ZXMgPSBuZXcgTWFwPHN0cmluZywgUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlPigpO1xuICBwcml2YXRlIGJ1YmJsZVNwcml0ZXMgPSBuZXcgTWFwPG51bWJlciwgUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlPigpO1xuICBwcml2YXRlIHBhcnRpY2xlczogUGFydGljbGVEb3RbXSA9IFtdO1xuICBwcml2YXRlIGZsb2F0aW5nTGFiZWxzOiBGbG9hdGluZ0xhYmVsW10gPSBbXTtcblxuICBwcml2YXRlIGNlbGxTaXplID0gNTY7XG4gIHByaXZhdGUgYm9hcmRYID0gMDtcbiAgcHJpdmF0ZSBib2FyZFkgPSAwO1xuICBwcml2YXRlIGJvYXJkVyA9IDA7XG4gIHByaXZhdGUgYm9hcmRIID0gMDtcblxuICBwcml2YXRlIGhvdmVyQ2VsbDogeyBneDogbnVtYmVyOyBneTogbnVtYmVyIH0gfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBicmVhdGhUaW1lID0gMDtcbiAgcHJpdmF0ZSBwYXJ0aWNsZUFjY3VtID0gMDtcbiAgcHJpdmF0ZSBodWRTeW5jQWNjdW0gPSAwO1xuICBwcml2YXRlIHJlc2l6ZUhhbmRsZXI/OiAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHZvaWQ7XG4gIHByaXZhdGUgc2ltQ2xlYW51cEZuczogQXJyYXk8KCkgPT4gdm9pZD4gPSBbXTtcbiAgcHJpdmF0ZSBwYWRDb29sZG93biA9IDA7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoeyBrZXk6ICdMdW5nU2NlbmUnIH0pO1xuICB9XG5cbiAgcHVibGljIGJpbmRSdW50aW1lKHNpbTogTHVuZ1NpbSwgYXVkaW86IEF1ZGlvTWFuYWdlciwgb25IdWRTeW5jOiAoKSA9PiB2b2lkKTogdm9pZCB7XG4gICAgdGhpcy5zaW0gPSBzaW07XG4gICAgdGhpcy5hdWRpbyA9IGF1ZGlvO1xuICAgIHRoaXMub25IdWRTeW5jID0gb25IdWRTeW5jO1xuICB9XG5cbiAgcHVibGljIHByZWxvYWQoKTogdm9pZCB7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdjaGVzdF9iZycsICdhc3NldHMvYmFja2dyb3VuZHMvY2hlc3RfY2F2aXR5X2JnLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgndHJhY2hlYV9yb290JywgJ2Fzc2V0cy9zcHJpdGVzL3RyYWNoZWFfcm9vdC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2FsdmVvbGlfc2FjJywgJ2Fzc2V0cy9zcHJpdGVzL2FsdmVvbGlfc2FjLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnc3RydXRfc2NhZmZvbGQnLCAnYXNzZXRzL3Nwcml0ZXMvc3RydXRfc2NhZmZvbGQucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCduaXRyb2dlbl9idWJibGUnLCAnYXNzZXRzL3Nwcml0ZXMvbml0cm9nZW5fYnViYmxlLnBuZycpO1xuICB9XG5cbiAgcHVibGljIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmNlbGxTcHJpdGVzLmNsZWFyKCk7XG4gICAgdGhpcy5idWJibGVTcHJpdGVzLmNsZWFyKCk7XG4gICAgdGhpcy5wYXJ0aWNsZXMgPSBbXTtcbiAgICB0aGlzLmZsb2F0aW5nTGFiZWxzID0gW107XG4gICAgdGhpcy5ob3ZlckNlbGwgPSBudWxsO1xuICAgIHRoaXMucGFkQ29vbGRvd24gPSAwO1xuICAgIHRoaXMuY2xlYW51cFNpbUV2ZW50cygpO1xuXG4gICAgLy8gQmFja2dyb3VuZFxuICAgIHRoaXMuYmdJbWFnZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdjaGVzdF9iZycpLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoMCk7XG5cbiAgICAvLyBMYXllcmVkIGdyYXBoaWNzXG4gICAgdGhpcy5ncmlkR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgyKTtcbiAgICB0aGlzLnR1YmVHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDQpO1xuICAgIHRoaXMuZnhHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDE0KTtcbiAgICB0aGlzLm92ZXJsYXlHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDE2KTtcblxuICAgIHRoaXMuaG92ZXJUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICcnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxNHB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnI2ZmZjBlNicsXG4gICAgICAgIGJhY2tncm91bmRDb2xvcjogJ3JnYmEoMTQsIDgsIDI1LCAwLjg4KScsXG4gICAgICAgIHBhZGRpbmc6IHsgbGVmdDogNywgcmlnaHQ6IDcsIHRvcDogMywgYm90dG9tOiAzIH0sXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDEpXG4gICAgICAuc2V0RGVwdGgoMjApXG4gICAgICAuc2V0VmlzaWJsZShmYWxzZSk7XG5cbiAgICAvLyBEaXNhYmxlIGJyb3dzZXIgY29udGV4dCBtZW51IG9uIGNhbnZhcyBmb3IgcmlnaHQtY2xpY2sgcHJ1bmVcbiAgICB0aGlzLmlucHV0Lm1vdXNlPy5kaXNhYmxlQ29udGV4dE1lbnUoKTtcblxuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJtb3ZlJywgKHBvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICB0aGlzLmhvdmVyQ2VsbCA9IHRoaXMuc2NyZWVuVG9HcmlkKHBvaW50ZXIueCwgcG9pbnRlci55KTtcbiAgICB9KTtcblxuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJkb3duJywgKHBvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgICAgaWYgKHRoaXMuc2ltLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgICBjb25zdCBjZWxsID0gdGhpcy5zY3JlZW5Ub0dyaWQocG9pbnRlci54LCBwb2ludGVyLnkpO1xuICAgICAgaWYgKCFjZWxsKSByZXR1cm47XG4gICAgICB0aGlzLmhvdmVyQ2VsbCA9IGNlbGw7XG4gICAgICBpZiAocG9pbnRlci5yaWdodEJ1dHRvbkRvd24oKSkge1xuICAgICAgICB0aGlzLnNpbS5hcHBseVRvb2xBdChjZWxsLmd4LCBjZWxsLmd5LCAncHJ1bmUnKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuc2ltLmFwcGx5VG9vbEF0KGNlbGwuZ3gsIGNlbGwuZ3ksIHRoaXMuc2ltLnNlbGVjdGVkVG9vbCk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmlucHV0Lm9uKCdnYW1lb3V0JywgKCkgPT4ge1xuICAgICAgdGhpcy5ob3ZlckNlbGwgPSBudWxsO1xuICAgIH0pO1xuXG4gICAgdGhpcy5iaW5kU2ltRXZlbnRzKCk7XG5cbiAgICB0aGlzLmNvbXB1dGVMYXlvdXQodGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQpO1xuICAgIHRoaXMucmVidWlsZFNwcml0ZXNGcm9tR3JpZCgpO1xuXG4gICAgdGhpcy5yZXNpemVIYW5kbGVyID0gKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB7XG4gICAgICB0aGlzLmNvbXB1dGVMYXlvdXQoZ2FtZVNpemUud2lkdGgsIGdhbWVTaXplLmhlaWdodCk7XG4gICAgICB0aGlzLnJlcG9zaXRpb25BbGxTcHJpdGVzKCk7XG4gICAgfTtcbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCB0aGlzLnJlc2l6ZUhhbmRsZXIpO1xuXG4gICAgdGhpcy5ldmVudHMub25jZSgnc2h1dGRvd24nLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5yZXNpemVIYW5kbGVyKSB7XG4gICAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCB0aGlzLnJlc2l6ZUhhbmRsZXIpO1xuICAgICAgfVxuICAgICAgdGhpcy5jbGVhbnVwU2ltRXZlbnRzKCk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGNsZWFudXBTaW1FdmVudHMoKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBmbiBvZiB0aGlzLnNpbUNsZWFudXBGbnMpIHtcbiAgICAgIGZuKCk7XG4gICAgfVxuICAgIHRoaXMuc2ltQ2xlYW51cEZucyA9IFtdO1xuICB9XG5cbiAgcHJpdmF0ZSBvblNpbTxLIGV4dGVuZHMga2V5b2YgaW1wb3J0KCcuLi9zaW0vTHVuZ1NpbScpLlNpbUV2ZW50cz4oXG4gICAgZXZlbnQ6IEssXG4gICAgaGFuZGxlcjogaW1wb3J0KCcuLi9zaW0vTHVuZ1NpbScpLlNpbUV2ZW50c1tLXSxcbiAgKTogdm9pZCB7XG4gICAgdGhpcy5zaW0ub24oZXZlbnQsIGhhbmRsZXIgYXMgbmV2ZXIpO1xuICAgIHRoaXMuc2ltQ2xlYW51cEZucy5wdXNoKCgpID0+IHtcbiAgICAgIHRoaXMuc2ltLm9mZihldmVudCwgaGFuZGxlciBhcyBuZXZlcik7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRTaW1FdmVudHMoKTogdm9pZCB7XG4gICAgdGhpcy5vblNpbSgncGxhY2VkJywgKGNlbGwsIGtpbmQpID0+IHtcbiAgICAgIHRoaXMucmVidWlsZFNwcml0ZXNGcm9tR3JpZCgpO1xuICAgICAgY29uc3QgcG9zID0gdGhpcy5ncmlkVG9TY3JlZW4oY2VsbC5neCwgY2VsbC5neSk7XG4gICAgICBjb25zdCBjb2xvciA9IGtpbmQgPT09ICdhbHZlb2xpJyA/IDB4ZmYzMzU1IDoga2luZCA9PT0gJ3N0cnV0JyA/IDB4MmRkNGJmIDogMHhmZjdiODk7XG4gICAgICB0aGlzLnNwYXduQnVyc3QocG9zLngsIHBvcy55LCBjb2xvciwgMTIpO1xuICAgICAgaWYgKGtpbmQgPT09ICdhbHZlb2xpJykge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3BsYWNlX2FsdmVvbGknLCB7IGppdHRlcjogMC4wNiB9KTtcbiAgICAgICAgdGhpcy5zcGF3bkZsb2F0TGFiZWwocG9zLngsIHBvcy55IC0gMTIsIGArJHtNYXRoLnJvdW5kKGNlbGwuc3VyZmFjZUFyZWEpfSBtXHUwMEIyYCwgJyNmZjlhYTYnKTtcbiAgICAgIH0gZWxzZSBpZiAoa2luZCA9PT0gJ3N0cnV0Jykge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3BsYWNlX3N0cnV0JywgeyBqaXR0ZXI6IDAuMDUgfSk7XG4gICAgICAgIHRoaXMuc3Bhd25GbG9hdExhYmVsKHBvcy54LCBwb3MueSAtIDEyLCAnU0hJRUxEIDNcdTAwRDczJywgJyMyZGQ0YmYnKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgncGxhY2VfYnJhbmNoJywgeyBqaXR0ZXI6IDAuMDggfSk7XG4gICAgICB9XG4gICAgICBuYXZpZ2F0b3IudmlicmF0ZT8uKDEyKTtcbiAgICB9KTtcblxuICAgIHRoaXMub25TaW0oJ3BydW5lZCcsIChjZWxsLCByZWZ1bmQpID0+IHtcbiAgICAgIHRoaXMucmVidWlsZFNwcml0ZXNGcm9tR3JpZCgpO1xuICAgICAgY29uc3QgcG9zID0gdGhpcy5ncmlkVG9TY3JlZW4oY2VsbC5neCwgY2VsbC5neSk7XG4gICAgICB0aGlzLnNwYXduQnVyc3QocG9zLngsIHBvcy55LCAweDM4YmRmOCwgOCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3BydW5lJywgeyBqaXR0ZXI6IDAuMDYgfSk7XG4gICAgICBpZiAocmVmdW5kID4gMCkge1xuICAgICAgICB0aGlzLnNwYXduRmxvYXRMYWJlbChwb3MueCwgcG9zLnkgLSAxMCwgYCske3JlZnVuZH0gQVRQYCwgJyNmYmJmMjQnKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMub25TaW0oJ3JlcGFpcmVkJywgKGNlbGwpID0+IHtcbiAgICAgIHRoaXMucmVidWlsZFNwcml0ZXNGcm9tR3JpZCgpO1xuICAgICAgY29uc3QgcG9zID0gdGhpcy5ncmlkVG9TY3JlZW4oY2VsbC5neCwgY2VsbC5neSk7XG4gICAgICB0aGlzLnNwYXduQnVyc3QocG9zLngsIHBvcy55LCAweDJkZDRiZiwgMTApO1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdwbGFjZV9zdHJ1dCcsIHsgcmF0ZTogMS4xNSB9KTtcbiAgICAgIHRoaXMuc3Bhd25GbG9hdExhYmVsKHBvcy54LCBwb3MueSAtIDEwLCAnUkVQQUlSRUQnLCAnIzJkZDRiZicpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5vblNpbSgnYnViYmxlU3Bhd24nLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2J1YmJsZV93YXJuJywgeyB2b2x1bWU6IDAuNjUgfSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLm9uU2ltKCdidWJibGVQb3AnLCAoZ3hGbG9hdCwgZ3lGbG9hdCwgZnJhY3R1cmVkLCBkZWZsZWN0ZWQpID0+IHtcbiAgICAgIGNvbnN0IHB4ID0gdGhpcy5ib2FyZFggKyBneEZsb2F0ICogdGhpcy5jZWxsU2l6ZTtcbiAgICAgIGNvbnN0IHB5ID0gdGhpcy5ib2FyZFkgKyBneUZsb2F0ICogdGhpcy5jZWxsU2l6ZTtcbiAgICAgIHRoaXMuc3Bhd25CdXJzdChweCwgcHksIGZyYWN0dXJlZC5sZW5ndGggPiAwID8gMHhmZjMzNTUgOiAweGZiYmYyNCwgMTgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdidWJibGVfcG9wJywgeyB2b2x1bWU6IDAuODUgfSk7XG4gICAgICBpZiAoZnJhY3R1cmVkLmxlbmd0aCA+IDApIHtcbiAgICAgICAgdGhpcy5jYW1lcmFzLm1haW4uc2hha2UoMTgwLCAwLjAwNCk7XG4gICAgICAgIG5hdmlnYXRvci52aWJyYXRlPy4oMjUpO1xuICAgICAgfSBlbHNlIGlmIChkZWZsZWN0ZWQpIHtcbiAgICAgICAgdGhpcy5zcGF3bkZsb2F0TGFiZWwocHgsIHB5IC0gMTIsICdERUZMRUNURUQnLCAnIzJkZDRiZicpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5vblNpbSgncHJlc3N1cmVTaGlmdCcsIChjb21wcmVzc2VkKSA9PiB7XG4gICAgICB0aGlzLnJlYnVpbGRTcHJpdGVzRnJvbUdyaWQoKTtcbiAgICAgIHRoaXMuY2FtZXJhcy5tYWluLnNoYWtlKDE0MCwgY29tcHJlc3NlZCA/IDAuMDAzIDogMC4wMDE1KTtcbiAgICB9KTtcblxuICAgIHRoaXMub25TaW0oJ3VwZ3JhZGVCb3VnaHQnLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3VwZ3JhZGUnKTtcbiAgICB9KTtcblxuICAgIHRoaXMub25TaW0oJ2xldmVsV29uJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCd3aW4nKTtcbiAgICB9KTtcblxuICAgIHRoaXMub25TaW0oJ3N0YXRlQ2hhbmdlZCcsICgpID0+IHtcbiAgICAgIHRoaXMucmVidWlsZFNwcml0ZXNGcm9tR3JpZCgpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBjb21wdXRlTGF5b3V0KHdpZHRoOiBudW1iZXIsIGhlaWdodDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3Qgc2hvcnRMYW5kc2NhcGUgPSBoZWlnaHQgPCA0NjA7XG4gICAgY29uc3QgY29tcGFjdCA9IGhlaWdodCA8IDU2MCB8fCB3aWR0aCA8IDg2MDtcbiAgICBjb25zdCB0b3BNYXJnaW4gPSBzaG9ydExhbmRzY2FwZSA/IDU0IDogY29tcGFjdCA/IDc2IDogOTY7XG4gICAgY29uc3QgYm90dG9tTWFyZ2luID0gc2hvcnRMYW5kc2NhcGUgPyA1OCA6IGNvbXBhY3QgPyA3MCA6IDg2O1xuICAgIGNvbnN0IHNpZGVNYXJnaW4gPSBzaG9ydExhbmRzY2FwZSA/IDE0IDogY29tcGFjdCA/IDE2IDogMzY7XG5cbiAgICBjb25zdCBhdmFpbFcgPSBNYXRoLm1heCgyMDAsIHdpZHRoIC0gc2lkZU1hcmdpbiAqIDIpO1xuICAgIGNvbnN0IGF2YWlsSCA9IE1hdGgubWF4KDE2MCwgaGVpZ2h0IC0gdG9wTWFyZ2luIC0gYm90dG9tTWFyZ2luKTtcblxuICAgIHRoaXMuY2VsbFNpemUgPSBNYXRoLmZsb29yKE1hdGgubWluKGF2YWlsVyAvIEdSSURfQ09MUywgYXZhaWxIIC8gR1JJRF9ST1dTKSk7XG4gICAgdGhpcy5jZWxsU2l6ZSA9IE1hdGgubWF4KDI0LCBNYXRoLm1pbig3NiwgdGhpcy5jZWxsU2l6ZSkpO1xuXG4gICAgdGhpcy5ib2FyZFcgPSB0aGlzLmNlbGxTaXplICogR1JJRF9DT0xTO1xuICAgIHRoaXMuYm9hcmRIID0gdGhpcy5jZWxsU2l6ZSAqIEdSSURfUk9XUztcbiAgICB0aGlzLmJvYXJkWCA9IE1hdGguZmxvb3IoKHdpZHRoIC0gdGhpcy5ib2FyZFcpICogMC41KTtcbiAgICB0aGlzLmJvYXJkWSA9IE1hdGguZmxvb3IodG9wTWFyZ2luICsgKGF2YWlsSCAtIHRoaXMuYm9hcmRIKSAqIDAuNSk7XG5cbiAgICBpZiAodGhpcy5iZ0ltYWdlKSB7XG4gICAgICB0aGlzLmJnSW1hZ2Uuc2V0UG9zaXRpb24od2lkdGggKiAwLjUsIGhlaWdodCAqIDAuNSk7XG4gICAgICBjb25zdCBzY2FsZVggPSB3aWR0aCAvIHRoaXMuYmdJbWFnZS53aWR0aDtcbiAgICAgIGNvbnN0IHNjYWxlWSA9IGhlaWdodCAvIHRoaXMuYmdJbWFnZS5oZWlnaHQ7XG4gICAgICB0aGlzLmJnSW1hZ2Uuc2V0U2NhbGUoTWF0aC5tYXgoc2NhbGVYLCBzY2FsZVkpKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGdyaWRUb1NjcmVlbihneDogbnVtYmVyLCBneTogbnVtYmVyKTogeyB4OiBudW1iZXI7IHk6IG51bWJlciB9IHtcbiAgICByZXR1cm4ge1xuICAgICAgeDogdGhpcy5ib2FyZFggKyAoZ3ggKyAwLjUpICogdGhpcy5jZWxsU2l6ZSxcbiAgICAgIHk6IHRoaXMuYm9hcmRZICsgKGd5ICsgMC41KSAqIHRoaXMuY2VsbFNpemUsXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgc2NyZWVuVG9HcmlkKHB4OiBudW1iZXIsIHB5OiBudW1iZXIpOiB7IGd4OiBudW1iZXI7IGd5OiBudW1iZXIgfSB8IG51bGwge1xuICAgIGNvbnN0IGd4ID0gTWF0aC5mbG9vcigocHggLSB0aGlzLmJvYXJkWCkgLyB0aGlzLmNlbGxTaXplKTtcbiAgICBjb25zdCBneSA9IE1hdGguZmxvb3IoKHB5IC0gdGhpcy5ib2FyZFkpIC8gdGhpcy5jZWxsU2l6ZSk7XG4gICAgaWYgKGd4IDwgMCB8fCBneCA+PSBHUklEX0NPTFMgfHwgZ3kgPCAwIHx8IGd5ID49IEdSSURfUk9XUykgcmV0dXJuIG51bGw7XG4gICAgcmV0dXJuIHsgZ3gsIGd5IH07XG4gIH1cblxuICBwdWJsaWMgcmVidWlsZFNwcml0ZXNGcm9tR3JpZCgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuc2NlbmUgfHwgIXRoaXMuc2NlbmUuaXNBY3RpdmUoKSkgcmV0dXJuO1xuICAgIGNvbnN0IG5lZWRlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcblxuICAgIGZvciAobGV0IHkgPSAwOyB5IDwgR1JJRF9ST1dTOyB5KyspIHtcbiAgICAgIGZvciAobGV0IHggPSAwOyB4IDwgR1JJRF9DT0xTOyB4KyspIHtcbiAgICAgICAgY29uc3QgY2VsbCA9IHRoaXMuc2ltLmdyaWRbeV1beF07XG4gICAgICAgIGxldCB0ZXhLZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICAgICAgICBpZiAoY2VsbC50eXBlID09PSAncm9vdCcpIHRleEtleSA9ICd0cmFjaGVhX3Jvb3QnO1xuICAgICAgICBlbHNlIGlmIChjZWxsLnR5cGUgPT09ICdhbHZlb2xpJykgdGV4S2V5ID0gJ2FsdmVvbGlfc2FjJztcbiAgICAgICAgZWxzZSBpZiAoY2VsbC50eXBlID09PSAnc3RydXQnKSB0ZXhLZXkgPSAnc3RydXRfc2NhZmZvbGQnO1xuXG4gICAgICAgIGNvbnN0IGtleSA9IGAke3h9LCR7eX1gO1xuICAgICAgICBpZiAoIXRleEtleSkgY29udGludWU7XG4gICAgICAgIG5lZWRlZEtleXMuYWRkKGtleSk7XG5cbiAgICAgICAgbGV0IGltZyA9IHRoaXMuY2VsbFNwcml0ZXMuZ2V0KGtleSk7XG4gICAgICAgIGlmIChpbWcgJiYgaW1nLnRleHR1cmUua2V5ICE9PSB0ZXhLZXkpIHtcbiAgICAgICAgICBpbWcuZGVzdHJveSgpO1xuICAgICAgICAgIGltZyA9IHVuZGVmaW5lZDtcbiAgICAgICAgfVxuICAgICAgICBpZiAoIWltZykge1xuICAgICAgICAgIGNvbnN0IHBvcyA9IHRoaXMuZ3JpZFRvU2NyZWVuKHgsIHkpO1xuICAgICAgICAgIGltZyA9IHRoaXMuYWRkLmltYWdlKHBvcy54LCBwb3MueSwgdGV4S2V5KS5zZXREZXB0aChjZWxsLnR5cGUgPT09ICdyb290JyA/IDEwIDogOCk7XG4gICAgICAgICAgdGhpcy5jZWxsU3ByaXRlcy5zZXQoa2V5LCBpbWcpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgZm9yIChjb25zdCBbaywgaW1nXSBvZiB0aGlzLmNlbGxTcHJpdGVzLmVudHJpZXMoKSkge1xuICAgICAgaWYgKCFuZWVkZWRLZXlzLmhhcyhrKSkge1xuICAgICAgICBpbWcuZGVzdHJveSgpO1xuICAgICAgICB0aGlzLmNlbGxTcHJpdGVzLmRlbGV0ZShrKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLnJlcG9zaXRpb25BbGxTcHJpdGVzKCk7XG4gIH1cblxuICBwcml2YXRlIHJlcG9zaXRpb25BbGxTcHJpdGVzKCk6IHZvaWQge1xuICAgIGZvciAoY29uc3QgW2ssIGltZ10gb2YgdGhpcy5jZWxsU3ByaXRlcy5lbnRyaWVzKCkpIHtcbiAgICAgIGNvbnN0IFtneFN0ciwgZ3lTdHJdID0gay5zcGxpdCgnLCcpO1xuICAgICAgY29uc3QgZ3ggPSBOdW1iZXIoZ3hTdHIpO1xuICAgICAgY29uc3QgZ3kgPSBOdW1iZXIoZ3lTdHIpO1xuICAgICAgY29uc3QgcG9zID0gdGhpcy5ncmlkVG9TY3JlZW4oZ3gsIGd5KTtcbiAgICAgIGltZy5zZXRQb3NpdGlvbihwb3MueCwgcG9zLnkpO1xuICAgICAgY29uc3QgY2VsbCA9IHRoaXMuc2ltLmdldENlbGwoZ3gsIGd5KTtcbiAgICAgIGNvbnN0IGZhY3RvciA9IGNlbGw/LnR5cGUgPT09ICdyb290JyA/IDEuMDYgOiBjZWxsPy50eXBlID09PSAnYWx2ZW9saScgPyAwLjk2IDogMC45MjtcbiAgICAgIGNvbnN0IHNjYWxlID0gKHRoaXMuY2VsbFNpemUgKiBmYWN0b3IpIC8gMjU2O1xuICAgICAgaW1nLnNldFNjYWxlKHNjYWxlKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNwYXduQnVyc3QoeDogbnVtYmVyLCB5OiBudW1iZXIsIGNvbG9yOiBudW1iZXIsIGNvdW50OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IGFuZyA9IChNYXRoLlBJICogMiAqIGkpIC8gY291bnQgKyBNYXRoLnJhbmRvbSgpICogMC40O1xuICAgICAgY29uc3Qgc3BkID0gMjggKyBNYXRoLnJhbmRvbSgpICogNjg7XG4gICAgICB0aGlzLnBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgeCxcbiAgICAgICAgeSxcbiAgICAgICAgdng6IE1hdGguY29zKGFuZykgKiBzcGQsXG4gICAgICAgIHZ5OiBNYXRoLnNpbihhbmcpICogc3BkLFxuICAgICAgICBsaWZlOiAwLFxuICAgICAgICBtYXhMaWZlOiAwLjQ1ICsgTWF0aC5yYW5kb20oKSAqIDAuMzUsXG4gICAgICAgIHJhZGl1czogMiArIE1hdGgucmFuZG9tKCkgKiAyLjUsXG4gICAgICAgIGNvbG9yLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bkZsb2F0TGFiZWwoeDogbnVtYmVyLCB5OiBudW1iZXIsIGxhYmVsOiBzdHJpbmcsIGNvbG9yOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBjb25zdCB0eHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoeCwgeSwgbGFiZWwsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1wiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzEzcHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3IsXG4gICAgICAgIHN0cm9rZTogJyMwZTA4MTknLFxuICAgICAgICBzdHJva2VUaGlja25lc3M6IDMsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgIC5zZXREZXB0aCgyMik7XG5cbiAgICB0aGlzLmZsb2F0aW5nTGFiZWxzLnB1c2goe1xuICAgICAgdGV4dDogdHh0LFxuICAgICAgdnk6IC0yNixcbiAgICAgIGxpZmU6IDAsXG4gICAgICBtYXhMaWZlOiAxLjA1LFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbihkZWx0YSAvIDEwMDAsIDAuMDgpO1xuICAgIHRoaXMuYnJlYXRoVGltZSArPSBkdDtcblxuICAgIHRoaXMucG9sbEdhbWVwYWQoZHQpO1xuICAgIHRoaXMuc2ltLnN0ZXAoZHQpO1xuXG4gICAgLy8gUGVyaW9kaWMgZ2FzLWV4Y2hhbmdlIG1pY3JvLXBhcnRpY2xlcyBmcm9tIHZlbnRpbGF0ZWQgYWx2ZW9saVxuICAgIHRoaXMucGFydGljbGVBY2N1bSArPSBkdDtcbiAgICBjb25zdCByYXRlID0gMC4yNCAvICgxICsgdGhpcy5zaW0udXBncmFkZXMuZW56eW1lICogMC4zKTtcbiAgICBpZiAodGhpcy5wYXJ0aWNsZUFjY3VtID49IHJhdGUpIHtcbiAgICAgIHRoaXMucGFydGljbGVBY2N1bSA9IDA7XG4gICAgICB0aGlzLmVtaXRHYXNFeGNoYW5nZVBhcnRpY2xlcygpO1xuICAgIH1cblxuICAgIHRoaXMudXBkYXRlUGFydGljbGVzQW5kTGFiZWxzKGR0KTtcbiAgICB0aGlzLnN5bmNCdWJibGVTcHJpdGVzKCk7XG4gICAgdGhpcy5hbmltYXRlQ2VsbFNwcml0ZXMoKTtcbiAgICB0aGlzLmRyYXdCb2FyZEFuZFR1YmVzKCk7XG4gICAgdGhpcy5kcmF3SG92ZXJQcmV2aWV3KCk7XG5cbiAgICB0aGlzLmh1ZFN5bmNBY2N1bSArPSBkdDtcbiAgICBpZiAodGhpcy5odWRTeW5jQWNjdW0gPj0gMC4wOCkge1xuICAgICAgdGhpcy5odWRTeW5jQWNjdW0gPSAwO1xuICAgICAgdGhpcy5vbkh1ZFN5bmMoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHBvbGxHYW1lcGFkKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zaW0uc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICBjb25zdCBwYWRzID0gbmF2aWdhdG9yLmdldEdhbWVwYWRzPy4oKTtcbiAgICBpZiAoIXBhZHMpIHJldHVybjtcbiAgICBjb25zdCBwYWQgPSBBcnJheS5mcm9tKHBhZHMpLmZpbmQoKHApID0+IHAgJiYgcC5jb25uZWN0ZWQpO1xuICAgIGlmICghcGFkKSByZXR1cm47XG5cbiAgICB0aGlzLnBhZENvb2xkb3duID0gTWF0aC5tYXgoMCwgdGhpcy5wYWRDb29sZG93biAtIGR0KTtcbiAgICBpZiAodGhpcy5wYWRDb29sZG93biA+IDApIHJldHVybjtcblxuICAgIGNvbnN0IGF4ID0gcGFkLmF4ZXNbMF0gPz8gMDtcbiAgICBjb25zdCBheSA9IHBhZC5heGVzWzFdID8/IDA7XG4gICAgbGV0IGR4ID0gMDtcbiAgICBsZXQgZHkgPSAwO1xuICAgIGlmIChheCA8IC0wLjUgfHwgcGFkLmJ1dHRvbnNbMTRdPy5wcmVzc2VkKSBkeCA9IC0xO1xuICAgIGVsc2UgaWYgKGF4ID4gMC41IHx8IHBhZC5idXR0b25zWzE1XT8ucHJlc3NlZCkgZHggPSAxO1xuICAgIGlmIChheSA8IC0wLjUgfHwgcGFkLmJ1dHRvbnNbMTJdPy5wcmVzc2VkKSBkeSA9IC0xO1xuICAgIGVsc2UgaWYgKGF5ID4gMC41IHx8IHBhZC5idXR0b25zWzEzXT8ucHJlc3NlZCkgZHkgPSAxO1xuXG4gICAgaWYgKGR4ICE9PSAwIHx8IGR5ICE9PSAwKSB7XG4gICAgICBjb25zdCBjdXIgPSB0aGlzLmhvdmVyQ2VsbCA/PyB7IGd4OiBST09UX0dYLCBneTogUk9PVF9HWSB9O1xuICAgICAgdGhpcy5ob3ZlckNlbGwgPSB7XG4gICAgICAgIGd4OiBNYXRoLm1heCgwLCBNYXRoLm1pbihHUklEX0NPTFMgLSAxLCBjdXIuZ3ggKyBkeCkpLFxuICAgICAgICBneTogTWF0aC5tYXgoMCwgTWF0aC5taW4oR1JJRF9ST1dTIC0gMSwgY3VyLmd5ICsgZHkpKSxcbiAgICAgIH07XG4gICAgICB0aGlzLnBhZENvb2xkb3duID0gMC4xNjtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBjb25zdCB0b29sczogQXJyYXk8aW1wb3J0KCcuLi90eXBlcycpLlRvb2xJZD4gPSBbJ2Jyb25jaGlvbGUnLCAnYWx2ZW9saScsICdzdHJ1dCcsICdwcnVuZSddO1xuICAgIGlmIChwYWQuYnV0dG9uc1s0XT8ucHJlc3NlZCkge1xuICAgICAgY29uc3QgaWR4ID0gKHRvb2xzLmluZGV4T2YodGhpcy5zaW0uc2VsZWN0ZWRUb29sKSArIHRvb2xzLmxlbmd0aCAtIDEpICUgdG9vbHMubGVuZ3RoO1xuICAgICAgdGhpcy5zaW0uc2VsZWN0ZWRUb29sID0gdG9vbHNbaWR4XTtcbiAgICAgIHRoaXMub25IdWRTeW5jKCk7XG4gICAgICB0aGlzLnBhZENvb2xkb3duID0gMC4yMjtcbiAgICB9IGVsc2UgaWYgKHBhZC5idXR0b25zWzVdPy5wcmVzc2VkKSB7XG4gICAgICBjb25zdCBpZHggPSAodG9vbHMuaW5kZXhPZih0aGlzLnNpbS5zZWxlY3RlZFRvb2wpICsgMSkgJSB0b29scy5sZW5ndGg7XG4gICAgICB0aGlzLnNpbS5zZWxlY3RlZFRvb2wgPSB0b29sc1tpZHhdO1xuICAgICAgdGhpcy5vbkh1ZFN5bmMoKTtcbiAgICAgIHRoaXMucGFkQ29vbGRvd24gPSAwLjIyO1xuICAgIH0gZWxzZSBpZiAocGFkLmJ1dHRvbnNbMF0/LnByZXNzZWQgJiYgdGhpcy5ob3ZlckNlbGwpIHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgICB0aGlzLnNpbS5hcHBseVRvb2xBdCh0aGlzLmhvdmVyQ2VsbC5neCwgdGhpcy5ob3ZlckNlbGwuZ3ksIHRoaXMuc2ltLnNlbGVjdGVkVG9vbCk7XG4gICAgICB0aGlzLnBhZENvb2xkb3duID0gMC4yMjtcbiAgICB9IGVsc2UgaWYgKHBhZC5idXR0b25zWzFdPy5wcmVzc2VkICYmIHRoaXMuaG92ZXJDZWxsKSB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgICAgdGhpcy5zaW0uYXBwbHlUb29sQXQodGhpcy5ob3ZlckNlbGwuZ3gsIHRoaXMuaG92ZXJDZWxsLmd5LCAncHJ1bmUnKTtcbiAgICAgIHRoaXMucGFkQ29vbGRvd24gPSAwLjIyO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZW1pdEdhc0V4Y2hhbmdlUGFydGljbGVzKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnBhcnRpY2xlcy5sZW5ndGggPiA5MCkgcmV0dXJuO1xuICAgIGZvciAobGV0IHkgPSAwOyB5IDwgR1JJRF9ST1dTOyB5KyspIHtcbiAgICAgIGZvciAobGV0IHggPSAwOyB4IDwgR1JJRF9DT0xTOyB4KyspIHtcbiAgICAgICAgY29uc3QgYyA9IHRoaXMuc2ltLmdyaWRbeV1beF07XG4gICAgICAgIGlmIChjLnR5cGUgIT09ICdhbHZlb2xpJyB8fCAhYy52ZW50aWxhdGVkIHx8IGMuZnJhY3R1cmVkKSBjb250aW51ZTtcbiAgICAgICAgaWYgKE1hdGgucmFuZG9tKCkgPiAwLjMyKSBjb250aW51ZTtcbiAgICAgICAgY29uc3QgcG9zID0gdGhpcy5ncmlkVG9TY3JlZW4oeCwgeSk7XG4gICAgICAgIGNvbnN0IGlzTzIgPSBNYXRoLnJhbmRvbSgpIDwgMC42MjtcbiAgICAgICAgdGhpcy5wYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgICAgeDogcG9zLnggKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiB0aGlzLmNlbGxTaXplICogMC41NSxcbiAgICAgICAgICB5OiBwb3MueSArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIHRoaXMuY2VsbFNpemUgKiAwLjU1LFxuICAgICAgICAgIHZ4OiAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAxNCxcbiAgICAgICAgICB2eTogLTE0IC0gTWF0aC5yYW5kb20oKSAqIDE4LFxuICAgICAgICAgIGxpZmU6IDAsXG4gICAgICAgICAgbWF4TGlmZTogMC45ICsgTWF0aC5yYW5kb20oKSAqIDAuNixcbiAgICAgICAgICByYWRpdXM6IGlzTzIgPyAyLjYgOiAyLjEsXG4gICAgICAgICAgY29sb3I6IGlzTzIgPyAweGZmNDc2OSA6IDB4MzhiZGY4LFxuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVBhcnRpY2xlc0FuZExhYmVscyhkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IHRoaXMucGFydGljbGVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5wYXJ0aWNsZXNbaV07XG4gICAgICBwLmxpZmUgKz0gZHQ7XG4gICAgICBpZiAocC5saWZlID49IHAubWF4TGlmZSkge1xuICAgICAgICB0aGlzLnBhcnRpY2xlcy5zcGxpY2UoaSwgMSk7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuICAgICAgcC54ICs9IHAudnggKiBkdDtcbiAgICAgIHAueSArPSBwLnZ5ICogZHQ7XG4gICAgICBwLnZ4ICo9IDAuOTY7XG4gICAgICBwLnZ5ICo9IDAuOTY7XG4gICAgfVxuXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuZmxvYXRpbmdMYWJlbHMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IGZsID0gdGhpcy5mbG9hdGluZ0xhYmVsc1tpXTtcbiAgICAgIGZsLmxpZmUgKz0gZHQ7XG4gICAgICBpZiAoZmwubGlmZSA+PSBmbC5tYXhMaWZlKSB7XG4gICAgICAgIGZsLnRleHQuZGVzdHJveSgpO1xuICAgICAgICB0aGlzLmZsb2F0aW5nTGFiZWxzLnNwbGljZShpLCAxKTtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG4gICAgICBmbC50ZXh0LnkgKz0gZmwudnkgKiBkdDtcbiAgICAgIGZsLnRleHQuc2V0QWxwaGEoMSAtIGZsLmxpZmUgLyBmbC5tYXhMaWZlKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHN5bmNCdWJibGVTcHJpdGVzKCk6IHZvaWQge1xuICAgIGNvbnN0IGFjdGl2ZUlkcyA9IG5ldyBTZXQ8bnVtYmVyPigpO1xuICAgIGZvciAoY29uc3QgYiBvZiB0aGlzLnNpbS5idWJibGVzKSB7XG4gICAgICBhY3RpdmVJZHMuYWRkKGIuaWQpO1xuICAgICAgbGV0IGltZyA9IHRoaXMuYnViYmxlU3ByaXRlcy5nZXQoYi5pZCk7XG4gICAgICBpZiAoIWltZykge1xuICAgICAgICBpbWcgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnbml0cm9nZW5fYnViYmxlJykuc2V0RGVwdGgoMTUpO1xuICAgICAgICB0aGlzLmJ1YmJsZVNwcml0ZXMuc2V0KGIuaWQsIGltZyk7XG4gICAgICB9XG4gICAgICBjb25zdCBweCA9IHRoaXMuYm9hcmRYICsgYi54ICogdGhpcy5jZWxsU2l6ZTtcbiAgICAgIGNvbnN0IHB5ID0gdGhpcy5ib2FyZFkgKyBiLnkgKiB0aGlzLmNlbGxTaXplO1xuICAgICAgY29uc3QgdXJnZW5jeSA9IGIubGlmZSAvIGIubWF4TGlmZTtcbiAgICAgIGNvbnN0IHdvYmJsZSA9IDEgKyBNYXRoLnNpbih0aGlzLmJyZWF0aFRpbWUgKiAoNiArIHVyZ2VuY3kgKiAxNCkpICogKDAuMDUgKyB1cmdlbmN5ICogMC4wOCk7XG4gICAgICBpbWcuc2V0UG9zaXRpb24ocHgsIHB5KTtcbiAgICAgIGltZy5zZXRTY2FsZSgoKHRoaXMuY2VsbFNpemUgKiAwLjg1KSAvIDI1NikgKiB3b2JibGUpO1xuICAgICAgaW1nLnNldFJvdGF0aW9uKHRoaXMuYnJlYXRoVGltZSAqIDAuOCArIGIuaWQpO1xuICAgICAgaWYgKHVyZ2VuY3kgPiAwLjcyKSB7XG4gICAgICAgIGltZy5zZXRUaW50KDB4ZmY2YjZiKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGltZy5jbGVhclRpbnQoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBmb3IgKGNvbnN0IFtpZCwgaW1nXSBvZiB0aGlzLmJ1YmJsZVNwcml0ZXMuZW50cmllcygpKSB7XG4gICAgICBpZiAoIWFjdGl2ZUlkcy5oYXMoaWQpKSB7XG4gICAgICAgIGltZy5kZXN0cm95KCk7XG4gICAgICAgIHRoaXMuYnViYmxlU3ByaXRlcy5kZWxldGUoaWQpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYW5pbWF0ZUNlbGxTcHJpdGVzKCk6IHZvaWQge1xuICAgIGNvbnN0IGVsYXN0aWNBbXAgPSAwLjA0NSArIHRoaXMuc2ltLnVwZ3JhZGVzLmVsYXN0aWMgKiAwLjAxODtcbiAgICBmb3IgKGNvbnN0IFtrLCBpbWddIG9mIHRoaXMuY2VsbFNwcml0ZXMuZW50cmllcygpKSB7XG4gICAgICBjb25zdCBbZ3hTdHIsIGd5U3RyXSA9IGsuc3BsaXQoJywnKTtcbiAgICAgIGNvbnN0IGNlbGwgPSB0aGlzLnNpbS5nZXRDZWxsKE51bWJlcihneFN0ciksIE51bWJlcihneVN0cikpO1xuICAgICAgaWYgKCFjZWxsKSBjb250aW51ZTtcblxuICAgICAgY29uc3QgYmFzZUZhY3RvciA9IGNlbGwudHlwZSA9PT0gJ3Jvb3QnID8gMS4wNiA6IGNlbGwudHlwZSA9PT0gJ2FsdmVvbGknID8gMC45NiA6IDAuOTI7XG4gICAgICBjb25zdCBiYXNlU2NhbGUgPSAodGhpcy5jZWxsU2l6ZSAqIGJhc2VGYWN0b3IpIC8gMjU2O1xuXG4gICAgICBpZiAoY2VsbC5mcmFjdHVyZWQpIHtcbiAgICAgICAgaW1nLnNldFRpbnQoMHg3ZjFkMWQpO1xuICAgICAgICBpbWcuc2V0U2NhbGUoYmFzZVNjYWxlICogMC45KTtcbiAgICAgIH0gZWxzZSBpZiAoIWNlbGwudmVudGlsYXRlZCkge1xuICAgICAgICBpbWcuc2V0VGludCgweDY0NzQ4Yik7XG4gICAgICAgIGltZy5zZXRTY2FsZShiYXNlU2NhbGUgKiAwLjkyKTtcbiAgICAgIH0gZWxzZSBpZiAoY2VsbC50eXBlID09PSAnYWx2ZW9saScpIHtcbiAgICAgICAgY29uc3Qgd2F2ZSA9IE1hdGguc2luKHRoaXMuYnJlYXRoVGltZSAqIDIuOCArIGNlbGwucHVsc2VQaGFzZSk7XG4gICAgICAgIGltZy5zZXRTY2FsZShiYXNlU2NhbGUgKiAoMSArIHdhdmUgKiBlbGFzdGljQW1wKSk7XG4gICAgICAgIC8vIFN1YnRsZSBjcmltc29uIDwtPiBjb29sIGJsdWUgZ2FzIGV4Y2hhbmdlIHB1bHNlXG4gICAgICAgIGlmICh3YXZlID4gMC4yKSB7XG4gICAgICAgICAgaW1nLmNsZWFyVGludCgpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIGltZy5zZXRUaW50KDB4ZGJlYWZlKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChjZWxsLnR5cGUgPT09ICdyb290Jykge1xuICAgICAgICBjb25zdCB3YXZlID0gTWF0aC5zaW4odGhpcy5icmVhdGhUaW1lICogMi4yKTtcbiAgICAgICAgaW1nLnNldFNjYWxlKGJhc2VTY2FsZSAqICgxICsgd2F2ZSAqIDAuMDQpKTtcbiAgICAgICAgaW1nLmNsZWFyVGludCgpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgaW1nLmNsZWFyVGludCgpO1xuICAgICAgICBpbWcuc2V0U2NhbGUoYmFzZVNjYWxlKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdCb2FyZEFuZFR1YmVzKCk6IHZvaWQge1xuICAgIHRoaXMuZ3JpZEdmeC5jbGVhcigpO1xuICAgIHRoaXMudHViZUdmeC5jbGVhcigpO1xuICAgIHRoaXMuZnhHZnguY2xlYXIoKTtcblxuICAgIGNvbnN0IGNzID0gdGhpcy5jZWxsU2l6ZTtcbiAgICBjb25zdCBwYWQgPSA4O1xuXG4gICAgLy8gT3V0ZXIgdGhvcmFjaWMgY2F2aXR5IGJvcmRlciBmcmFtZVxuICAgIHRoaXMuZ3JpZEdmeC5maWxsU3R5bGUoMHgwYjA2MTUsIDAuNTYpO1xuICAgIHRoaXMuZ3JpZEdmeC5maWxsUm91bmRlZFJlY3QoXG4gICAgICB0aGlzLmJvYXJkWCAtIHBhZCxcbiAgICAgIHRoaXMuYm9hcmRZIC0gcGFkLFxuICAgICAgdGhpcy5ib2FyZFcgKyBwYWQgKiAyLFxuICAgICAgdGhpcy5ib2FyZEggKyBwYWQgKiAyLFxuICAgICAgMTgsXG4gICAgKTtcbiAgICB0aGlzLmdyaWRHZngubGluZVN0eWxlKDIsIDB4ZmY3Yjg5LCAwLjMyKTtcbiAgICB0aGlzLmdyaWRHZnguc3Ryb2tlUm91bmRlZFJlY3QoXG4gICAgICB0aGlzLmJvYXJkWCAtIHBhZCxcbiAgICAgIHRoaXMuYm9hcmRZIC0gcGFkLFxuICAgICAgdGhpcy5ib2FyZFcgKyBwYWQgKiAyLFxuICAgICAgdGhpcy5ib2FyZEggKyBwYWQgKiAyLFxuICAgICAgMTgsXG4gICAgKTtcblxuICAgIGNvbnN0IHB1bHNlID0gMC41ICsgMC41ICogTWF0aC5zaW4odGhpcy5icmVhdGhUaW1lICogMy4wKTtcblxuICAgIC8vIERyYXcgZ3JpZCBjZWxscywgcHJlc3N1cmUgem9uZXMsIHNoaWVsZGVkIGF1cmEsIGFuZCB2YWxpZCBwbGFjZW1lbnQgaGludHNcbiAgICBmb3IgKGxldCB5ID0gMDsgeSA8IEdSSURfUk9XUzsgeSsrKSB7XG4gICAgICBmb3IgKGxldCB4ID0gMDsgeCA8IEdSSURfQ09MUzsgeCsrKSB7XG4gICAgICAgIGNvbnN0IGMgPSB0aGlzLnNpbS5ncmlkW3ldW3hdO1xuICAgICAgICBjb25zdCByeCA9IHRoaXMuYm9hcmRYICsgeCAqIGNzO1xuICAgICAgICBjb25zdCByeSA9IHRoaXMuYm9hcmRZICsgeSAqIGNzO1xuXG4gICAgICAgIGlmIChjLnR5cGUgPT09ICdjb21wcmVzc2VkJykge1xuICAgICAgICAgIHRoaXMuZ3JpZEdmeC5maWxsU3R5bGUoMHgxZTI5M2IsIDAuNTggKyBwdWxzZSAqIDAuMTQpO1xuICAgICAgICAgIHRoaXMuZ3JpZEdmeC5maWxsUm91bmRlZFJlY3QocnggKyAyLCByeSArIDIsIGNzIC0gNCwgY3MgLSA0LCA2KTtcbiAgICAgICAgICB0aGlzLmdyaWRHZngubGluZVN0eWxlKDEuNSwgMHgzOGJkZjgsIDAuMzUgKyBwdWxzZSAqIDAuMjUpO1xuICAgICAgICAgIHRoaXMuZ3JpZEdmeC5zdHJva2VSb3VuZGVkUmVjdChyeCArIDMsIHJ5ICsgMywgY3MgLSA2LCBjcyAtIDYsIDYpO1xuICAgICAgICAgIC8vIERpYWdvbmFsIHByZXNzdXJlIGhhdGNoXG4gICAgICAgICAgdGhpcy5ncmlkR2Z4LmxpbmVTdHlsZSgxLCAweDM4YmRmOCwgMC4yMik7XG4gICAgICAgICAgdGhpcy5ncmlkR2Z4LmxpbmVCZXR3ZWVuKHJ4ICsgNiwgcnkgKyBjcyAtIDYsIHJ4ICsgY3MgLSA2LCByeSArIDYpO1xuICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gU3RhbmRhcmQgZ3JpZCBjZWxsXG4gICAgICAgIHRoaXMuZ3JpZEdmeC5saW5lU3R5bGUoMSwgMHhmZjdiODksIDAuMTEpO1xuICAgICAgICB0aGlzLmdyaWRHZnguc3Ryb2tlUm91bmRlZFJlY3QocnggKyAyLCByeSArIDIsIGNzIC0gNCwgY3MgLSA0LCA2KTtcblxuICAgICAgICAvLyBTaGllbGRlZCAzeDMgYXVyYVxuICAgICAgICBpZiAoYy5zaGllbGRlZCkge1xuICAgICAgICAgIHRoaXMuZ3JpZEdmeC5maWxsU3R5bGUoMHgyZGQ0YmYsIDAuMDgpO1xuICAgICAgICAgIHRoaXMuZ3JpZEdmeC5maWxsUm91bmRlZFJlY3QocnggKyAzLCByeSArIDMsIGNzIC0gNiwgY3MgLSA2LCA2KTtcbiAgICAgICAgICB0aGlzLmdyaWRHZngubGluZVN0eWxlKDEsIDB4MmRkNGJmLCAwLjI2KTtcbiAgICAgICAgICB0aGlzLmdyaWRHZnguc3Ryb2tlUm91bmRlZFJlY3QocnggKyAzLCByeSArIDMsIGNzIC0gNiwgY3MgLSA2LCA2KTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIFZhbGlkIGFkamFjZW50IHBsYWNlbWVudCBzdWJ0bGUgZ2xvdyB3aGVuIHBsYXlpbmdcbiAgICAgICAgaWYgKFxuICAgICAgICAgIHRoaXMuc2ltLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmXG4gICAgICAgICAgdGhpcy5zaW0uc2VsZWN0ZWRUb29sICE9PSAncHJ1bmUnICYmXG4gICAgICAgICAgYy50eXBlID09PSAnZW1wdHknXG4gICAgICAgICkge1xuICAgICAgICAgIGNvbnN0IGNoZWNrID0gdGhpcy5zaW0uY2FuUGxhY2VBdCh4LCB5LCB0aGlzLnNpbS5zZWxlY3RlZFRvb2wpO1xuICAgICAgICAgIGlmIChjaGVjay5vaykge1xuICAgICAgICAgICAgdGhpcy5ncmlkR2Z4LmZpbGxTdHlsZSgweGZmN2I4OSwgMC4wNiArIHB1bHNlICogMC4wNSk7XG4gICAgICAgICAgICB0aGlzLmdyaWRHZnguZmlsbFJvdW5kZWRSZWN0KHJ4ICsgNCwgcnkgKyA0LCBjcyAtIDgsIGNzIC0gOCwgNik7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gRHJhdyBvcmdhbmljIGZyYWN0YWwgY29yYWwgYnJvbmNoaW9sZSBjb25uZWN0aW9ucyBiZXR3ZWVuIGFkamFjZW50IGFpcndheXNcbiAgICBmb3IgKGxldCB5ID0gMDsgeSA8IEdSSURfUk9XUzsgeSsrKSB7XG4gICAgICBmb3IgKGxldCB4ID0gMDsgeCA8IEdSSURfQ09MUzsgeCsrKSB7XG4gICAgICAgIGNvbnN0IGMgPSB0aGlzLnNpbS5ncmlkW3ldW3hdO1xuICAgICAgICBpZiAoYy50eXBlID09PSAnZW1wdHknIHx8IGMudHlwZSA9PT0gJ2NvbXByZXNzZWQnKSBjb250aW51ZTtcblxuICAgICAgICBjb25zdCBwMSA9IHRoaXMuZ3JpZFRvU2NyZWVuKHgsIHkpO1xuICAgICAgICBjb25zdCBkaXN0RnJvbVJvb3QgPSBNYXRoLmh5cG90KHggLSBST09UX0dYLCB5IC0gUk9PVF9HWSk7XG4gICAgICAgIGNvbnN0IHRhcGVyID0gTWF0aC5tYXgoMC41NSwgMS4wNSAtIGRpc3RGcm9tUm9vdCAqIDAuMDgpO1xuXG4gICAgICAgIC8vIERyYXcgbGlua3MgdG8gcmlnaHQgYW5kIGJvdHRvbSBuZWlnaGJvcnMgKGF2b2lkcyBkb3VibGUtZHJhd2luZylcbiAgICAgICAgY29uc3QgbmVpZ2hib3JzOiBbbnVtYmVyLCBudW1iZXJdW10gPSBbXG4gICAgICAgICAgW3ggKyAxLCB5XSxcbiAgICAgICAgICBbeCwgeSArIDFdLFxuICAgICAgICBdO1xuICAgICAgICBmb3IgKGNvbnN0IFtueCwgbnldIG9mIG5laWdoYm9ycykge1xuICAgICAgICAgIGNvbnN0IG5iID0gdGhpcy5zaW0uZ2V0Q2VsbChueCwgbnkpO1xuICAgICAgICAgIGlmICghbmIgfHwgbmIudHlwZSA9PT0gJ2VtcHR5JyB8fCBuYi50eXBlID09PSAnY29tcHJlc3NlZCcpIGNvbnRpbnVlO1xuICAgICAgICAgIGNvbnN0IHAyID0gdGhpcy5ncmlkVG9TY3JlZW4obngsIG55KTtcbiAgICAgICAgICBjb25zdCBib3RoVmVudCA9IGMudmVudGlsYXRlZCAmJiBuYi52ZW50aWxhdGVkICYmICFjLmZyYWN0dXJlZCAmJiAhbmIuZnJhY3R1cmVkO1xuICAgICAgICAgIGNvbnN0IG91dGVyQ29sb3IgPSBib3RoVmVudCA/IDB4ZmY3Yjg5IDogMHg0NzU1Njk7XG4gICAgICAgICAgY29uc3QgaW5uZXJDb2xvciA9IGJvdGhWZW50ID8gMHhmZmU0ZTYgOiAweDk0YTNiODtcbiAgICAgICAgICBjb25zdCBjb3JlQ29sb3IgPSBib3RoVmVudCA/IDB4ZmYzMzU1IDogMHgzOGJkZjg7XG5cbiAgICAgICAgICBjb25zdCBiYXNlVyA9IE1hdGgubWF4KDYsIGNzICogMC4yNCAqIHRhcGVyKTtcbiAgICAgICAgICAvLyBPdXRlciBzb2Z0IGNvcmFsIGdsb3dcbiAgICAgICAgICB0aGlzLnR1YmVHZngubGluZVN0eWxlKGJhc2VXICsgNiwgb3V0ZXJDb2xvciwgYm90aFZlbnQgPyAwLjI0IDogMC4xNCk7XG4gICAgICAgICAgdGhpcy50dWJlR2Z4LmxpbmVCZXR3ZWVuKHAxLngsIHAxLnksIHAyLngsIHAyLnkpO1xuICAgICAgICAgIC8vIE1haW4gb3JnYW5pYyB3YWxsXG4gICAgICAgICAgdGhpcy50dWJlR2Z4LmxpbmVTdHlsZShiYXNlVywgb3V0ZXJDb2xvciwgMC45Mik7XG4gICAgICAgICAgdGhpcy50dWJlR2Z4LmxpbmVCZXR3ZWVuKHAxLngsIHAxLnksIHAyLngsIHAyLnkpO1xuICAgICAgICAgIC8vIElubmVyIGx1bWVuIGhpZ2hsaWdodFxuICAgICAgICAgIHRoaXMudHViZUdmeC5saW5lU3R5bGUoYmFzZVcgKiAwLjQ4LCBpbm5lckNvbG9yLCAwLjg1KTtcbiAgICAgICAgICB0aGlzLnR1YmVHZngubGluZUJldHdlZW4ocDEueCwgcDEueSwgcDIueCwgcDIueSk7XG4gICAgICAgICAgLy8gUHVsc2luZyBveHlnZW5hdGVkIGNvcmVcbiAgICAgICAgICB0aGlzLnR1YmVHZngubGluZVN0eWxlKGJhc2VXICogMC4yMiwgY29yZUNvbG9yLCAwLjU1ICsgcHVsc2UgKiAwLjM1KTtcbiAgICAgICAgICB0aGlzLnR1YmVHZngubGluZUJldHdlZW4ocDEueCwgcDEueSwgcDIueCwgcDIueSk7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBEcmF3IGJyb25jaGlvbGUgbm9kZSBjYXAgKGZvciBwdXJlIGJyb25jaGlvbGUgY2VsbHMpXG4gICAgICAgIGlmIChjLnR5cGUgPT09ICdicm9uY2hpb2xlJykge1xuICAgICAgICAgIGNvbnN0IG5vZGVSID0gTWF0aC5tYXgoNiwgY3MgKiAwLjIyICogdGFwZXIpO1xuICAgICAgICAgIGNvbnN0IG5vZGVDb2wgPSBjLmZyYWN0dXJlZCA/IDB4OTkxYjFiIDogYy52ZW50aWxhdGVkID8gMHhmZjhmYTMgOiAweDQ3NTU2OTtcbiAgICAgICAgICBjb25zdCBpbm5lckNvbCA9IGMuZnJhY3R1cmVkID8gMHhmY2E1YTUgOiBjLnZlbnRpbGF0ZWQgPyAweGZmZjBlNiA6IDB4OTRhM2I4O1xuXG4gICAgICAgICAgdGhpcy50dWJlR2Z4LmZpbGxTdHlsZShub2RlQ29sLCAwLjI4KTtcbiAgICAgICAgICB0aGlzLnR1YmVHZnguZmlsbENpcmNsZShwMS54LCBwMS55LCBub2RlUiArIDQpO1xuICAgICAgICAgIHRoaXMudHViZUdmeC5maWxsU3R5bGUobm9kZUNvbCwgMC45NSk7XG4gICAgICAgICAgdGhpcy50dWJlR2Z4LmZpbGxDaXJjbGUocDEueCwgcDEueSwgbm9kZVIpO1xuICAgICAgICAgIHRoaXMudHViZUdmeC5maWxsU3R5bGUoaW5uZXJDb2wsIDAuODUpO1xuICAgICAgICAgIHRoaXMudHViZUdmeC5maWxsQ2lyY2xlKHAxLngsIHAxLnksIG5vZGVSICogMC40NSk7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBEcmF3IGZyYWN0dXJlIGNyYWNrcyBpZiBmcmFjdHVyZWRcbiAgICAgICAgaWYgKGMuZnJhY3R1cmVkKSB7XG4gICAgICAgICAgdGhpcy5meEdmeC5saW5lU3R5bGUoMi41LCAweGZmMzM1NSwgMC45NSk7XG4gICAgICAgICAgY29uc3QgciA9IGNzICogMC4zMjtcbiAgICAgICAgICB0aGlzLmZ4R2Z4LmxpbmVCZXR3ZWVuKHAxLnggLSByLCBwMS55IC0gciAqIDAuNiwgcDEueCArIHIgKiAwLjIsIHAxLnkgKyByICogMC4xKTtcbiAgICAgICAgICB0aGlzLmZ4R2Z4LmxpbmVCZXR3ZWVuKHAxLnggKyByICogMC4yLCBwMS55ICsgciAqIDAuMSwgcDEueCAtIHIgKiAwLjMsIHAxLnkgKyByICogMC44KTtcbiAgICAgICAgICB0aGlzLmZ4R2Z4LmxpbmVCZXR3ZWVuKHAxLnggKyByICogMC44LCBwMS55IC0gciAqIDAuNSwgcDEueCAtIHIgKiAwLjEsIHAxLnkgKyByICogMC4yKTtcblxuICAgICAgICAgIC8vIFB1bHNpbmcgcmVwYWlyIHJpbmdcbiAgICAgICAgICB0aGlzLmZ4R2Z4LmxpbmVTdHlsZSgyLCAweGZiYmYyNCwgMC40NSArIHB1bHNlICogMC41KTtcbiAgICAgICAgICB0aGlzLmZ4R2Z4LnN0cm9rZUNpcmNsZShwMS54LCBwMS55LCBjcyAqIDAuMzgpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gRHJhdyBOaXRyb2dlbiBCdWJibGUgd2FybmluZyBibGFzdCByaW5nc1xuICAgIGZvciAoY29uc3QgYiBvZiB0aGlzLnNpbS5idWJibGVzKSB7XG4gICAgICBjb25zdCBweCA9IHRoaXMuYm9hcmRYICsgYi54ICogY3M7XG4gICAgICBjb25zdCBweSA9IHRoaXMuYm9hcmRZICsgYi55ICogY3M7XG4gICAgICBjb25zdCBwY3QgPSBNYXRoLm1pbigxLCBiLmxpZmUgLyBiLm1heExpZmUpO1xuICAgICAgY29uc3QgYmxhc3RSID0gYi5yYWRpdXMgKiBjcztcblxuICAgICAgdGhpcy5meEdmeC5saW5lU3R5bGUoMS41LCBwY3QgPiAwLjcgPyAweGZmMzM1NSA6IDB4ZmJiZjI0LCAwLjI1ICsgcGN0ICogMC41KTtcbiAgICAgIHRoaXMuZnhHZnguc3Ryb2tlQ2lyY2xlKHB4LCBweSwgYmxhc3RSICogKDAuNCArIHBjdCAqIDAuNikpO1xuICAgIH1cblxuICAgIC8vIERyYXcgZmxvYXRpbmcgTzIvQ08yICYgYnVyc3QgcGFydGljbGVzXG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMucGFydGljbGVzKSB7XG4gICAgICBjb25zdCBhbHBoYSA9IE1hdGgubWF4KDAsIDEgLSBwLmxpZmUgLyBwLm1heExpZmUpO1xuICAgICAgdGhpcy5meEdmeC5maWxsU3R5bGUocC5jb2xvciwgYWxwaGEgKiAwLjkpO1xuICAgICAgdGhpcy5meEdmeC5maWxsQ2lyY2xlKHAueCwgcC55LCBwLnJhZGl1cyk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3SG92ZXJQcmV2aWV3KCk6IHZvaWQge1xuICAgIHRoaXMub3ZlcmxheUdmeC5jbGVhcigpO1xuICAgIGlmICh0aGlzLnNpbS5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCAhdGhpcy5ob3ZlckNlbGwpIHtcbiAgICAgIHRoaXMuaG92ZXJUZXh0LnNldFZpc2libGUoZmFsc2UpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IHsgZ3gsIGd5IH0gPSB0aGlzLmhvdmVyQ2VsbDtcbiAgICBjb25zdCBjZWxsOiBHcmlkQ2VsbCB8IG51bGwgPSB0aGlzLnNpbS5nZXRDZWxsKGd4LCBneSk7XG4gICAgaWYgKCFjZWxsKSB7XG4gICAgICB0aGlzLmhvdmVyVGV4dC5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBjb25zdCBjcyA9IHRoaXMuY2VsbFNpemU7XG4gICAgY29uc3QgcnggPSB0aGlzLmJvYXJkWCArIGd4ICogY3M7XG4gICAgY29uc3QgcnkgPSB0aGlzLmJvYXJkWSArIGd5ICogY3M7XG4gICAgY29uc3QgY2hlY2sgPSB0aGlzLnNpbS5jYW5QbGFjZUF0KGd4LCBneSwgdGhpcy5zaW0uc2VsZWN0ZWRUb29sKTtcblxuICAgIGNvbnN0IHN0cm9rZUNvbG9yID1cbiAgICAgIHRoaXMuc2ltLnNlbGVjdGVkVG9vbCA9PT0gJ3BydW5lJ1xuICAgICAgICA/IGNoZWNrLm9rXG4gICAgICAgICAgPyAweDM4YmRmOFxuICAgICAgICAgIDogMHg2NDc0OGJcbiAgICAgICAgOiBjaGVjay5va1xuICAgICAgICAgID8gMHgyZGQ0YmZcbiAgICAgICAgICA6IDB4ZmYzMzU1O1xuXG4gICAgdGhpcy5vdmVybGF5R2Z4LmxpbmVTdHlsZSgyLjUsIHN0cm9rZUNvbG9yLCAwLjkyKTtcbiAgICB0aGlzLm92ZXJsYXlHZnguc3Ryb2tlUm91bmRlZFJlY3QocnggKyAyLCByeSArIDIsIGNzIC0gNCwgY3MgLSA0LCA4KTtcbiAgICB0aGlzLm92ZXJsYXlHZnguZmlsbFN0eWxlKHN0cm9rZUNvbG9yLCAwLjE0KTtcbiAgICB0aGlzLm92ZXJsYXlHZnguZmlsbFJvdW5kZWRSZWN0KHJ4ICsgMiwgcnkgKyAyLCBjcyAtIDQsIGNzIC0gNCwgOCk7XG5cbiAgICAvLyBTaG93IDN4MyBzaGllbGQgcHJldmlldyB3aGVuIHBsYWNpbmcgYSBTdHJ1dFxuICAgIGlmICh0aGlzLnNpbS5zZWxlY3RlZFRvb2wgPT09ICdzdHJ1dCcgJiYgY2hlY2sub2spIHtcbiAgICAgIHRoaXMub3ZlcmxheUdmeC5saW5lU3R5bGUoMS41LCAweDJkZDRiZiwgMC41NSk7XG4gICAgICBjb25zdCBzeCA9IE1hdGgubWF4KDAsIGd4IC0gMSk7XG4gICAgICBjb25zdCBzeSA9IE1hdGgubWF4KDAsIGd5IC0gMSk7XG4gICAgICBjb25zdCBleCA9IE1hdGgubWluKEdSSURfQ09MUyAtIDEsIGd4ICsgMSk7XG4gICAgICBjb25zdCBleSA9IE1hdGgubWluKEdSSURfUk9XUyAtIDEsIGd5ICsgMSk7XG4gICAgICB0aGlzLm92ZXJsYXlHZnguc3Ryb2tlUm91bmRlZFJlY3QoXG4gICAgICAgIHRoaXMuYm9hcmRYICsgc3ggKiBjcyArIDIsXG4gICAgICAgIHRoaXMuYm9hcmRZICsgc3kgKiBjcyArIDIsXG4gICAgICAgIChleCAtIHN4ICsgMSkgKiBjcyAtIDQsXG4gICAgICAgIChleSAtIHN5ICsgMSkgKiBjcyAtIDQsXG4gICAgICAgIDEwLFxuICAgICAgKTtcbiAgICB9XG5cbiAgICAvLyBGbG9hdGluZyBwcmV2aWV3IGJhZGdlXG4gICAgbGV0IGxhYmVsID0gJyc7XG4gICAgaWYgKGNlbGwuZnJhY3R1cmVkICYmIHRoaXMuc2ltLnNlbGVjdGVkVG9vbCAhPT0gJ3BydW5lJykge1xuICAgICAgbGFiZWwgPSAnQ2xpY2sgdG8gUmVwYWlyICgxMCBBVFApJztcbiAgICB9IGVsc2UgaWYgKGNoZWNrLm9rICYmIHRoaXMuc2ltLnNlbGVjdGVkVG9vbCAhPT0gJ3BydW5lJykge1xuICAgICAgY29uc3QgZGVsdGEgPSB0aGlzLnNpbS5wcmV2aWV3U3VyZmFjZURlbHRhKGd4LCBneSwgdGhpcy5zaW0uc2VsZWN0ZWRUb29sKTtcbiAgICAgIGxhYmVsID0gZGVsdGEgPiAwID8gYCske2RlbHRhfSBtXHUwMEIyYCA6ICdQbGFjZSc7XG4gICAgfSBlbHNlIGlmICh0aGlzLnNpbS5zZWxlY3RlZFRvb2wgPT09ICdwcnVuZScgJiYgY2hlY2sub2spIHtcbiAgICAgIGxhYmVsID0gJ1BydW5lICgrNTAlIEFUUCknO1xuICAgIH1cblxuICAgIGlmIChsYWJlbCkge1xuICAgICAgdGhpcy5ob3ZlclRleHQuc2V0VGV4dChsYWJlbCk7XG4gICAgICB0aGlzLmhvdmVyVGV4dC5zZXRQb3NpdGlvbihyeCArIGNzICogMC41LCBNYXRoLm1heCgyNCwgcnkgLSA0KSk7XG4gICAgICB0aGlzLmhvdmVyVGV4dC5zZXRWaXNpYmxlKHRydWUpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmhvdmVyVGV4dC5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICB9XG4gIH1cbn1cbiIsICJpbXBvcnQgRXZlbnRFbWl0dGVyIGZyb20gJy4vaW5kZXguanMnXG5cbmV4cG9ydCB7IEV2ZW50RW1pdHRlciB9XG5leHBvcnQgZGVmYXVsdCBFdmVudEVtaXR0ZXJcbiIsICJpbXBvcnQgRXZlbnRFbWl0dGVyIGZyb20gJ2V2ZW50ZW1pdHRlcjMnO1xuaW1wb3J0IHtcbiAgR1JJRF9DT0xTLFxuICBHUklEX1JPV1MsXG4gIExFVkVMUyxcbiAgUk9PVF9HWCxcbiAgUk9PVF9HWSxcbiAgVE9PTF9DT1NUUyxcbiAgVVBHUkFERV9NRVRBLFxufSBmcm9tICcuLi9sZXZlbHMnO1xuaW1wb3J0IHR5cGUge1xuICBDZWxsVHlwZSxcbiAgR2FtZVNjcmVlbixcbiAgR3JpZENlbGwsXG4gIExldmVsQ29uZmlnLFxuICBOaXRyb2dlbkJ1YmJsZSxcbiAgU2ltU25hcHNob3QsXG4gIFRvb2xJZCxcbiAgVXBncmFkZUlkLFxuICBVcGdyYWRlc1N0YXRlLFxufSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgU2ltRXZlbnRzIHtcbiAgcGxhY2VkOiAoY2VsbDogR3JpZENlbGwsIGtpbmQ6IENlbGxUeXBlKSA9PiB2b2lkO1xuICBwcnVuZWQ6IChjZWxsOiBHcmlkQ2VsbCwgcmVmdW5kOiBudW1iZXIpID0+IHZvaWQ7XG4gIHJlcGFpcmVkOiAoY2VsbDogR3JpZENlbGwpID0+IHZvaWQ7XG4gIGJ1YmJsZVNwYXduOiAoYnViYmxlOiBOaXRyb2dlbkJ1YmJsZSkgPT4gdm9pZDtcbiAgYnViYmxlUG9wOiAoeDogbnVtYmVyLCB5OiBudW1iZXIsIGZyYWN0dXJlZENlbGxzOiBHcmlkQ2VsbFtdLCBkZWZsZWN0ZWQ6IGJvb2xlYW4pID0+IHZvaWQ7XG4gIHByZXNzdXJlU2hpZnQ6IChjb21wcmVzc2VkOiBib29sZWFuKSA9PiB2b2lkO1xuICB1cGdyYWRlQm91Z2h0OiAoaWQ6IFVwZ3JhZGVJZCwgbGV2ZWw6IG51bWJlcikgPT4gdm9pZDtcbiAgbGV2ZWxXb246IChsZXZlbEluZGV4OiBudW1iZXIpID0+IHZvaWQ7XG4gIGxldmVsTG9zdDogKGxldmVsSW5kZXg6IG51bWJlcikgPT4gdm9pZDtcbiAgYWxlcnQ6ICh0ZXh0OiBzdHJpbmcsIHRvbmU6ICdpbmZvJyB8ICd3YXJuJyB8ICdkYW5nZXInKSA9PiB2b2lkO1xuICBzdGF0ZUNoYW5nZWQ6ICgpID0+IHZvaWQ7XG59XG5cbmNvbnN0IENBUkRJTkFMX0RJUlMgPSBbXG4gIFsxLCAwXSxcbiAgWy0xLCAwXSxcbiAgWzAsIDFdLFxuICBbMCwgLTFdLFxuXSBhcyBjb25zdDtcblxuZXhwb3J0IGNsYXNzIEx1bmdTaW0gZXh0ZW5kcyBFdmVudEVtaXR0ZXI8U2ltRXZlbnRzPiB7XG4gIHB1YmxpYyBjb2xzID0gR1JJRF9DT0xTO1xuICBwdWJsaWMgcm93cyA9IEdSSURfUk9XUztcbiAgcHVibGljIGdyaWQ6IEdyaWRDZWxsW11bXSA9IFtdO1xuICBwdWJsaWMgYnViYmxlczogTml0cm9nZW5CdWJibGVbXSA9IFtdO1xuICBwdWJsaWMgc2NyZWVuOiBHYW1lU2NyZWVuID0gJ3RpdGxlJztcbiAgcHVibGljIGxldmVsSW5kZXggPSAwO1xuICBwdWJsaWMgc2VsZWN0ZWRUb29sOiBUb29sSWQgPSAnYnJvbmNoaW9sZSc7XG4gIHB1YmxpYyBhdHAgPSAxNTA7XG4gIHB1YmxpYyBveHlnZW5hdGlvbiA9IDE4O1xuICBwdWJsaWMgcGVha094eWdlbmF0aW9uID0gMTg7XG4gIHB1YmxpYyBzdXN0YWluVGltZXIgPSAwO1xuICBwdWJsaWMgaHlwb3hpYVRpbWVyID0gMDtcbiAgcHVibGljIHN1cmZhY2VBcmVhID0gMDtcbiAgcHVibGljIHZvbHVtZVVzZWQgPSAwO1xuICBwdWJsaWMgdm9sdW1lQXZhaWxhYmxlID0gOTg7XG4gIHB1YmxpYyBzYVRvVlJhdGlvID0gMDtcbiAgcHVibGljIGZyYWN0dXJlZENvdW50ID0gMDtcbiAgcHVibGljIGVsYXBzZWQgPSAwO1xuICBwdWJsaWMgcGF1c2VkID0gZmFsc2U7XG4gIHB1YmxpYyB1cGdyYWRlczogVXBncmFkZXNTdGF0ZSA9IHsgZWxhc3RpYzogMCwgZW56eW1lOiAwLCBzY2FmZm9sZGluZzogMCB9O1xuXG4gIHB1YmxpYyBwcmVzc3VyZVBoYXNlID0gMDsgLy8gMCA9IGJhc2UgaW5zZXQsIDEgPSBleHRyYSBjb3JuZXIgcGluY2hcbiAgcHJpdmF0ZSBwcmVzc3VyZVRpbWVyID0gMDtcbiAgcHJpdmF0ZSBidWJibGVTcGF3blRpbWVyID0gMi41O1xuICBwcml2YXRlIG5leHRCdWJibGVJZCA9IDE7XG4gIHByaXZhdGUgcm5nU3RhdGUgPSAxMzM3O1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKCk7XG4gICAgdGhpcy5sb2FkTGV2ZWwoMCwgJ3RpdGxlJyk7XG4gIH1cblxuICBwdWJsaWMgZ2V0IGxldmVsKCk6IExldmVsQ29uZmlnIHtcbiAgICByZXR1cm4gTEVWRUxTW3RoaXMubGV2ZWxJbmRleF0gPz8gTEVWRUxTWzBdO1xuICB9XG5cbiAgcHJpdmF0ZSByYW5kKCk6IG51bWJlciB7XG4gICAgLy8gRGV0ZXJtaW5pc3RpYyBMQ0cgZm9yIHJlcHJvZHVjaWJsZSBzaW11bGF0aW9uc1xuICAgIHRoaXMucm5nU3RhdGUgPSAoTWF0aC5pbXVsKDE2NjQ1MjUsIHRoaXMucm5nU3RhdGUpICsgMTAxMzkwNDIyMykgPj4+IDA7XG4gICAgcmV0dXJuIHRoaXMucm5nU3RhdGUgLyA0Mjk0OTY3Mjk2O1xuICB9XG5cbiAgcHVibGljIGxvYWRMZXZlbChpZHg6IG51bWJlciwgbmV4dFNjcmVlbjogR2FtZVNjcmVlbiA9ICdwbGF5aW5nJyk6IHZvaWQge1xuICAgIHRoaXMubGV2ZWxJbmRleCA9IE1hdGgubWF4KDAsIE1hdGgubWluKExFVkVMUy5sZW5ndGggLSAxLCBpZHgpKTtcbiAgICBjb25zdCBjZmcgPSB0aGlzLmxldmVsO1xuICAgIHRoaXMuc2NyZWVuID0gbmV4dFNjcmVlbjtcbiAgICB0aGlzLmF0cCA9IGNmZy5zdGFydGluZ0F0cDtcbiAgICB0aGlzLm94eWdlbmF0aW9uID0gMTQ7XG4gICAgdGhpcy5wZWFrT3h5Z2VuYXRpb24gPSAxNDtcbiAgICB0aGlzLnN1c3RhaW5UaW1lciA9IDA7XG4gICAgdGhpcy5oeXBveGlhVGltZXIgPSAwO1xuICAgIHRoaXMuZWxhcHNlZCA9IDA7XG4gICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICB0aGlzLnVwZ3JhZGVzID0geyBlbGFzdGljOiAwLCBlbnp5bWU6IDAsIHNjYWZmb2xkaW5nOiAwIH07XG4gICAgdGhpcy5idWJibGVzID0gW107XG4gICAgdGhpcy5wcmVzc3VyZVBoYXNlID0gMDtcbiAgICB0aGlzLnByZXNzdXJlVGltZXIgPSBjZmcucHJlc3N1cmVJbnRlcnZhbDtcbiAgICB0aGlzLmJ1YmJsZVNwYXduVGltZXIgPSBjZmcuYnViYmxlU3Bhd25JbnRlcnZhbCA+IDAgPyAzLjIgOiA5OTk5O1xuICAgIHRoaXMucm5nU3RhdGUgPSAxMzM3ICsgdGhpcy5sZXZlbEluZGV4ICogOTc7XG5cbiAgICB0aGlzLmdyaWQgPSBbXTtcbiAgICBmb3IgKGxldCB5ID0gMDsgeSA8IHRoaXMucm93czsgeSsrKSB7XG4gICAgICBjb25zdCByb3c6IEdyaWRDZWxsW10gPSBbXTtcbiAgICAgIGZvciAobGV0IHggPSAwOyB4IDwgdGhpcy5jb2xzOyB4KyspIHtcbiAgICAgICAgY29uc3QgaXNSb290ID0geCA9PT0gUk9PVF9HWCAmJiB5ID09PSBST09UX0dZO1xuICAgICAgICBjb25zdCBpc0NvbXByZXNzZWQgPSB0aGlzLmlzQ2VsbENvbXByZXNzZWQoeCwgeSwgY2ZnLmJhc2VJbnNldCwgMCk7XG4gICAgICAgIHJvdy5wdXNoKHtcbiAgICAgICAgICBneDogeCxcbiAgICAgICAgICBneTogeSxcbiAgICAgICAgICB0eXBlOiBpc1Jvb3QgPyAncm9vdCcgOiBpc0NvbXByZXNzZWQgPyAnY29tcHJlc3NlZCcgOiAnZW1wdHknLFxuICAgICAgICAgIHZlbnRpbGF0ZWQ6IGlzUm9vdCxcbiAgICAgICAgICBmcmFjdHVyZWQ6IGZhbHNlLFxuICAgICAgICAgIHNoaWVsZGVkOiBmYWxzZSxcbiAgICAgICAgICBzdXJmYWNlQXJlYTogMCxcbiAgICAgICAgICBvcGVuTmVpZ2hib3JzOiAwLFxuICAgICAgICAgIHB1bHNlUGhhc2U6ICh4ICogMC41NSArIHkgKiAwLjczKSAlIChNYXRoLlBJICogMiksXG4gICAgICAgICAgcmVwYWlyUHJvZ3Jlc3M6IDAsXG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgICAgdGhpcy5ncmlkLnB1c2gocm93KTtcbiAgICB9XG5cbiAgICAvLyBTZWVkIHR3byBzdGFydGVyIGJyb25jaGlvbGVzIG9uIGxlZnQgJiByaWdodCBvZiByb290IHNvIHRoZSBwbGF5ZXIgaW1tZWRpYXRlbHkgc2VlcyBjb3JhbCBicmFuY2hpbmdcbiAgICB0aGlzLmdyaWRbUk9PVF9HWV1bUk9PVF9HWCAtIDFdLnR5cGUgPSAnYnJvbmNoaW9sZSc7XG4gICAgdGhpcy5ncmlkW1JPT1RfR1ldW1JPT1RfR1ggKyAxXS50eXBlID0gJ2Jyb25jaGlvbGUnO1xuXG4gICAgdGhpcy5yZWNvbXB1dGVUb3BvbG9neSgpO1xuICAgIHRoaXMuZW1pdCgnc3RhdGVDaGFuZ2VkJyk7XG4gIH1cblxuICBwdWJsaWMgaXNJbkJvdW5kcyhneDogbnVtYmVyLCBneTogbnVtYmVyKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIGd4ID49IDAgJiYgZ3ggPCB0aGlzLmNvbHMgJiYgZ3kgPj0gMCAmJiBneSA8IHRoaXMucm93cztcbiAgfVxuXG4gIHB1YmxpYyBnZXRDZWxsKGd4OiBudW1iZXIsIGd5OiBudW1iZXIpOiBHcmlkQ2VsbCB8IG51bGwge1xuICAgIGlmICghdGhpcy5pc0luQm91bmRzKGd4LCBneSkpIHJldHVybiBudWxsO1xuICAgIHJldHVybiB0aGlzLmdyaWRbZ3ldW2d4XTtcbiAgfVxuXG4gIHByaXZhdGUgaXNDZWxsQ29tcHJlc3NlZChneDogbnVtYmVyLCBneTogbnVtYmVyLCBiYXNlSW5zZXQ6IG51bWJlciwgcGhhc2U6IG51bWJlcik6IGJvb2xlYW4ge1xuICAgIGlmIChneCA9PT0gUk9PVF9HWCAmJiBneSA9PT0gUk9PVF9HWSkgcmV0dXJuIGZhbHNlO1xuICAgIGlmIChiYXNlSW5zZXQgPiAwKSB7XG4gICAgICBpZiAoXG4gICAgICAgIGd4IDwgYmFzZUluc2V0IHx8XG4gICAgICAgIGd4ID49IHRoaXMuY29scyAtIGJhc2VJbnNldCB8fFxuICAgICAgICBneSA8IGJhc2VJbnNldCB8fFxuICAgICAgICBneSA+PSB0aGlzLnJvd3MgLSBiYXNlSW5zZXRcbiAgICAgICkge1xuICAgICAgICByZXR1cm4gdHJ1ZTtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKHBoYXNlID4gMCkge1xuICAgICAgLy8gRGVlcC1zZWEgcHJlc3N1cmUgcGluY2ggc3F1ZWV6ZXMgdGhlIDQgaW5uZXIgY29ybmVycyBvZiB0aGUgcmVtYWluaW5nIGNhdml0eVxuICAgICAgY29uc3QgbWluWCA9IGJhc2VJbnNldDtcbiAgICAgIGNvbnN0IG1heFggPSB0aGlzLmNvbHMgLSAxIC0gYmFzZUluc2V0O1xuICAgICAgY29uc3QgbWluWSA9IGJhc2VJbnNldDtcbiAgICAgIGNvbnN0IG1heFkgPSB0aGlzLnJvd3MgLSAxIC0gYmFzZUluc2V0O1xuICAgICAgY29uc3QgZHggPSBNYXRoLm1pbihneCAtIG1pblgsIG1heFggLSBneCk7XG4gICAgICBjb25zdCBkeSA9IE1hdGgubWluKGd5IC0gbWluWSwgbWF4WSAtIGd5KTtcbiAgICAgIGlmIChkeCArIGR5IDw9IDEpIHJldHVybiB0cnVlO1xuICAgIH1cbiAgICByZXR1cm4gZmFsc2U7XG4gIH1cblxuICBwdWJsaWMgaXNDb25kdWN0aXZlKGNlbGw6IEdyaWRDZWxsIHwgbnVsbCk6IGJvb2xlYW4ge1xuICAgIGlmICghY2VsbCB8fCBjZWxsLmZyYWN0dXJlZCkgcmV0dXJuIGZhbHNlO1xuICAgIHJldHVybiAoXG4gICAgICBjZWxsLnR5cGUgPT09ICdyb290JyB8fFxuICAgICAgY2VsbC50eXBlID09PSAnYnJvbmNoaW9sZScgfHxcbiAgICAgIGNlbGwudHlwZSA9PT0gJ2FsdmVvbGknIHx8XG4gICAgICBjZWxsLnR5cGUgPT09ICdzdHJ1dCdcbiAgICApO1xuICB9XG5cbiAgcHVibGljIGNhblBsYWNlQXQoZ3g6IG51bWJlciwgZ3k6IG51bWJlciwgdG9vbDogVG9vbElkKTogeyBvazogYm9vbGVhbjsgcmVhc29uPzogc3RyaW5nIH0ge1xuICAgIGNvbnN0IGNlbGwgPSB0aGlzLmdldENlbGwoZ3gsIGd5KTtcbiAgICBpZiAoIWNlbGwpIHJldHVybiB7IG9rOiBmYWxzZSwgcmVhc29uOiAnT3V0IG9mIGJvdW5kcycgfTtcblxuICAgIGlmICh0b29sID09PSAncHJ1bmUnKSB7XG4gICAgICBpZiAoY2VsbC50eXBlID09PSAncm9vdCcpIHJldHVybiB7IG9rOiBmYWxzZSwgcmVhc29uOiAnQ2Fubm90IHBydW5lIHRyYWNoZWEgcm9vdCcgfTtcbiAgICAgIGlmIChjZWxsLnR5cGUgPT09ICdlbXB0eScgfHwgY2VsbC50eXBlID09PSAnY29tcHJlc3NlZCcpIHtcbiAgICAgICAgcmV0dXJuIHsgb2s6IGZhbHNlLCByZWFzb246ICdOb3RoaW5nIHRvIHBydW5lJyB9O1xuICAgICAgfVxuICAgICAgcmV0dXJuIHsgb2s6IHRydWUgfTtcbiAgICB9XG5cbiAgICBpZiAoY2VsbC50eXBlID09PSAnY29tcHJlc3NlZCcpIHtcbiAgICAgIHJldHVybiB7IG9rOiBmYWxzZSwgcmVhc29uOiAnQ29tcHJlc3NlZCBieSBoeWRyb3N0YXRpYyBwcmVzc3VyZScgfTtcbiAgICB9XG5cbiAgICAvLyBDbGlja2luZyBhIGZyYWN0dXJlZCBjZWxsIHdpdGggYW55IGJ1aWxkIHRvb2wgcmVwYWlycyBpdCBmb3IgMTAgQVRQXG4gICAgaWYgKGNlbGwuZnJhY3R1cmVkKSB7XG4gICAgICBpZiAodGhpcy5hdHAgPCAxMCkgcmV0dXJuIHsgb2s6IGZhbHNlLCByZWFzb246ICdOZWVkIDEwIEFUUCB0byByZXBhaXIgZnJhY3R1cmUnIH07XG4gICAgICByZXR1cm4geyBvazogdHJ1ZSB9O1xuICAgIH1cblxuICAgIGlmIChjZWxsLnR5cGUgIT09ICdlbXB0eScpIHtcbiAgICAgIHJldHVybiB7IG9rOiBmYWxzZSwgcmVhc29uOiAnQ2VsbCBvY2N1cGllZCAodXNlIFBydW5lIHRvIGNsZWFyKScgfTtcbiAgICB9XG5cbiAgICBjb25zdCBjb3N0ID0gVE9PTF9DT1NUU1t0b29sXTtcbiAgICBpZiAodGhpcy5hdHAgPCBjb3N0KSB7XG4gICAgICByZXR1cm4geyBvazogZmFsc2UsIHJlYXNvbjogYE5lZWQgJHtjb3N0fSBBVFBgIH07XG4gICAgfVxuXG4gICAgLy8gTXVzdCBiZSBhZGphY2VudCAoY2FyZGluYWxseSkgdG8gYW4gZXhpc3RpbmcgYWlyd2F5IHN0cnVjdHVyZSAocm9vdCwgYnJvbmNoaW9sZSwgc3RydXQsIG9yIGFsdmVvbGkpXG4gICAgbGV0IGhhc05laWdoYm9yQWlyd2F5ID0gZmFsc2U7XG4gICAgZm9yIChjb25zdCBbZHgsIGR5XSBvZiBDQVJESU5BTF9ESVJTKSB7XG4gICAgICBjb25zdCBuYiA9IHRoaXMuZ2V0Q2VsbChneCArIGR4LCBneSArIGR5KTtcbiAgICAgIGlmIChcbiAgICAgICAgbmIgJiZcbiAgICAgICAgKG5iLnR5cGUgPT09ICdyb290JyB8fFxuICAgICAgICAgIG5iLnR5cGUgPT09ICdicm9uY2hpb2xlJyB8fFxuICAgICAgICAgIG5iLnR5cGUgPT09ICdzdHJ1dCcgfHxcbiAgICAgICAgICBuYi50eXBlID09PSAnYWx2ZW9saScpXG4gICAgICApIHtcbiAgICAgICAgaGFzTmVpZ2hib3JBaXJ3YXkgPSB0cnVlO1xuICAgICAgICBicmVhaztcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKCFoYXNOZWlnaGJvckFpcndheSkge1xuICAgICAgcmV0dXJuIHsgb2s6IGZhbHNlLCByZWFzb246ICdNdXN0IGNvbm5lY3QgdG8gYW4gYWRqYWNlbnQgYWlyd2F5JyB9O1xuICAgIH1cblxuICAgIHJldHVybiB7IG9rOiB0cnVlIH07XG4gIH1cblxuICAvKiogUHJldmlldyB0aGUgU3VyZmFjZSBBcmVhIGRlbHRhIGlmIHBsYWNpbmcgYHRvb2xgIGF0IChneCwgZ3kpLiAqL1xuICBwdWJsaWMgcHJldmlld1N1cmZhY2VEZWx0YShneDogbnVtYmVyLCBneTogbnVtYmVyLCB0b29sOiBUb29sSWQpOiBudW1iZXIge1xuICAgIGlmICh0b29sID09PSAncHJ1bmUnKSByZXR1cm4gMDtcbiAgICBjb25zdCBjZWxsID0gdGhpcy5nZXRDZWxsKGd4LCBneSk7XG4gICAgaWYgKCFjZWxsIHx8IGNlbGwudHlwZSAhPT0gJ2VtcHR5JykgcmV0dXJuIDA7XG4gICAgY29uc3QgZWxhc3RpY011bHQgPSAxICsgdGhpcy51cGdyYWRlcy5lbGFzdGljICogMC4yMjtcbiAgICBsZXQgb3BlbiA9IDA7XG4gICAgZm9yIChjb25zdCBbZHgsIGR5XSBvZiBDQVJESU5BTF9ESVJTKSB7XG4gICAgICBjb25zdCBuYiA9IHRoaXMuZ2V0Q2VsbChneCArIGR4LCBneSArIGR5KTtcbiAgICAgIGlmIChuYiAmJiBuYi50eXBlID09PSAnZW1wdHknKSBvcGVuKys7XG4gICAgfVxuICAgIGlmICh0b29sID09PSAnYnJvbmNoaW9sZScpIHJldHVybiBNYXRoLnJvdW5kKDIuNSAqIGVsYXN0aWNNdWx0KTtcbiAgICBpZiAodG9vbCA9PT0gJ3N0cnV0JykgcmV0dXJuIE1hdGgucm91bmQoNCAqIGVsYXN0aWNNdWx0KTtcbiAgICBpZiAodG9vbCA9PT0gJ2FsdmVvbGknKSB7XG4gICAgICByZXR1cm4gTWF0aC5yb3VuZCgoMTQgKyBvcGVuICogNSkgKiBlbGFzdGljTXVsdCk7XG4gICAgfVxuICAgIHJldHVybiAwO1xuICB9XG5cbiAgcHVibGljIGFwcGx5VG9vbEF0KGd4OiBudW1iZXIsIGd5OiBudW1iZXIsIHRvb2w6IFRvb2xJZCA9IHRoaXMuc2VsZWN0ZWRUb29sKTogYm9vbGVhbiB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybiBmYWxzZTtcbiAgICBjb25zdCBjaGVjayA9IHRoaXMuY2FuUGxhY2VBdChneCwgZ3ksIHRvb2wpO1xuICAgIGlmICghY2hlY2sub2spIHtcbiAgICAgIGlmIChjaGVjay5yZWFzb24gJiYgdG9vbCAhPT0gJ3BydW5lJykge1xuICAgICAgICB0aGlzLmVtaXQoJ2FsZXJ0JywgY2hlY2sucmVhc29uLCAnd2FybicpO1xuICAgICAgfVxuICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cblxuICAgIGNvbnN0IGNlbGwgPSB0aGlzLmdyaWRbZ3ldW2d4XTtcblxuICAgIGlmICh0b29sID09PSAncHJ1bmUnKSB7XG4gICAgICBjb25zdCBwcmV2ID0gY2VsbC50eXBlO1xuICAgICAgY29uc3QgYmFzZUNvc3QgPVxuICAgICAgICBwcmV2ID09PSAnYnJvbmNoaW9sZSdcbiAgICAgICAgICA/IFRPT0xfQ09TVFMuYnJvbmNoaW9sZVxuICAgICAgICAgIDogcHJldiA9PT0gJ2FsdmVvbGknXG4gICAgICAgICAgICA/IFRPT0xfQ09TVFMuYWx2ZW9saVxuICAgICAgICAgICAgOiBwcmV2ID09PSAnc3RydXQnXG4gICAgICAgICAgICAgID8gVE9PTF9DT1NUUy5zdHJ1dFxuICAgICAgICAgICAgICA6IDA7XG4gICAgICBjb25zdCByZWZ1bmQgPSBNYXRoLnJvdW5kKGJhc2VDb3N0ICogMC41KTtcbiAgICAgIGNlbGwudHlwZSA9ICdlbXB0eSc7XG4gICAgICBjZWxsLmZyYWN0dXJlZCA9IGZhbHNlO1xuICAgICAgY2VsbC5yZXBhaXJQcm9ncmVzcyA9IDA7XG4gICAgICB0aGlzLmF0cCArPSByZWZ1bmQ7XG4gICAgICB0aGlzLnJlY29tcHV0ZVRvcG9sb2d5KCk7XG4gICAgICB0aGlzLmVtaXQoJ3BydW5lZCcsIGNlbGwsIHJlZnVuZCk7XG4gICAgICB0aGlzLmVtaXQoJ3N0YXRlQ2hhbmdlZCcpO1xuICAgICAgcmV0dXJuIHRydWU7XG4gICAgfVxuXG4gICAgLy8gUmVwYWlyIGZyYWN0dXJlZCBjZWxsXG4gICAgaWYgKGNlbGwuZnJhY3R1cmVkKSB7XG4gICAgICB0aGlzLmF0cCAtPSAxMDtcbiAgICAgIGNlbGwuZnJhY3R1cmVkID0gZmFsc2U7XG4gICAgICBjZWxsLnJlcGFpclByb2dyZXNzID0gMDtcbiAgICAgIHRoaXMucmVjb21wdXRlVG9wb2xvZ3koKTtcbiAgICAgIHRoaXMuZW1pdCgncmVwYWlyZWQnLCBjZWxsKTtcbiAgICAgIHRoaXMuZW1pdCgnc3RhdGVDaGFuZ2VkJyk7XG4gICAgICByZXR1cm4gdHJ1ZTtcbiAgICB9XG5cbiAgICBjb25zdCBjb3N0ID0gVE9PTF9DT1NUU1t0b29sXTtcbiAgICB0aGlzLmF0cCAtPSBjb3N0O1xuICAgIGNlbGwudHlwZSA9IHRvb2w7XG4gICAgY2VsbC5mcmFjdHVyZWQgPSBmYWxzZTtcbiAgICBjZWxsLnJlcGFpclByb2dyZXNzID0gMDtcbiAgICB0aGlzLnJlY29tcHV0ZVRvcG9sb2d5KCk7XG4gICAgdGhpcy5lbWl0KCdwbGFjZWQnLCBjZWxsLCB0b29sKTtcbiAgICB0aGlzLmVtaXQoJ3N0YXRlQ2hhbmdlZCcpO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHVibGljIGdldFVwZ3JhZGVDb3N0KGlkOiBVcGdyYWRlSWQpOiBudW1iZXIge1xuICAgIGNvbnN0IG1ldGEgPSBVUEdSQURFX01FVEFbaWRdO1xuICAgIGNvbnN0IGx2bCA9IHRoaXMudXBncmFkZXNbaWRdO1xuICAgIHJldHVybiBtZXRhLmJhc2VDb3N0ICsgbHZsICogbWV0YS5jb3N0U3RlcDtcbiAgfVxuXG4gIHB1YmxpYyBidXlVcGdyYWRlKGlkOiBVcGdyYWRlSWQpOiBib29sZWFuIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuIGZhbHNlO1xuICAgIGNvbnN0IG1ldGEgPSBVUEdSQURFX01FVEFbaWRdO1xuICAgIGNvbnN0IGN1ciA9IHRoaXMudXBncmFkZXNbaWRdO1xuICAgIGlmIChjdXIgPj0gbWV0YS5tYXhMZXZlbCkgcmV0dXJuIGZhbHNlO1xuICAgIGNvbnN0IGNvc3QgPSB0aGlzLmdldFVwZ3JhZGVDb3N0KGlkKTtcbiAgICBpZiAodGhpcy5hdHAgPCBjb3N0KSB7XG4gICAgICB0aGlzLmVtaXQoJ2FsZXJ0JywgYE5lZWQgJHtjb3N0fSBBVFAgZm9yICR7bWV0YS5uYW1lfWAsICd3YXJuJyk7XG4gICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuICAgIHRoaXMuYXRwIC09IGNvc3Q7XG4gICAgdGhpcy51cGdyYWRlc1tpZF0gPSBjdXIgKyAxO1xuICAgIHRoaXMucmVjb21wdXRlVG9wb2xvZ3koKTtcbiAgICB0aGlzLmVtaXQoJ3VwZ3JhZGVCb3VnaHQnLCBpZCwgdGhpcy51cGdyYWRlc1tpZF0pO1xuICAgIHRoaXMuZW1pdCgnYWxlcnQnLCBgJHttZXRhLm5hbWV9IEx2LiR7dGhpcy51cGdyYWRlc1tpZF19IGFjdGl2YXRlZCFgLCAnaW5mbycpO1xuICAgIHRoaXMuZW1pdCgnc3RhdGVDaGFuZ2VkJyk7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICBwdWJsaWMgcmVjb21wdXRlVG9wb2xvZ3koKTogdm9pZCB7XG4gICAgLy8gMS4gUmVzZXQgZmxhZ3NcbiAgICBsZXQgdm9sQXZhaWwgPSAwO1xuICAgIGxldCB2b2xVc2VkID0gMDtcbiAgICBsZXQgZnJhY3R1cmVkID0gMDtcblxuICAgIGZvciAobGV0IHkgPSAwOyB5IDwgdGhpcy5yb3dzOyB5KyspIHtcbiAgICAgIGZvciAobGV0IHggPSAwOyB4IDwgdGhpcy5jb2xzOyB4KyspIHtcbiAgICAgICAgY29uc3QgYyA9IHRoaXMuZ3JpZFt5XVt4XTtcbiAgICAgICAgYy52ZW50aWxhdGVkID0gZmFsc2U7XG4gICAgICAgIGMuc2hpZWxkZWQgPSBmYWxzZTtcbiAgICAgICAgYy5zdXJmYWNlQXJlYSA9IDA7XG4gICAgICAgIGMub3Blbk5laWdoYm9ycyA9IDA7XG4gICAgICAgIGlmIChjLnR5cGUgIT09ICdjb21wcmVzc2VkJyAmJiBjLnR5cGUgIT09ICdyb290Jykgdm9sQXZhaWwrKztcbiAgICAgICAgaWYgKGMudHlwZSA9PT0gJ2Jyb25jaGlvbGUnIHx8IGMudHlwZSA9PT0gJ2FsdmVvbGknIHx8IGMudHlwZSA9PT0gJ3N0cnV0Jykgdm9sVXNlZCsrO1xuICAgICAgICBpZiAoYy5mcmFjdHVyZWQpIGZyYWN0dXJlZCsrO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDIuIE1hcmsgM3gzIHNoaWVsZGVkIHpvbmVzIGFyb3VuZCBldmVyeSBpbnRhY3Qgc3RydXRcbiAgICBmb3IgKGxldCB5ID0gMDsgeSA8IHRoaXMucm93czsgeSsrKSB7XG4gICAgICBmb3IgKGxldCB4ID0gMDsgeCA8IHRoaXMuY29sczsgeCsrKSB7XG4gICAgICAgIGNvbnN0IGMgPSB0aGlzLmdyaWRbeV1beF07XG4gICAgICAgIGlmIChjLnR5cGUgPT09ICdzdHJ1dCcgJiYgIWMuZnJhY3R1cmVkKSB7XG4gICAgICAgICAgZm9yIChsZXQgZHkgPSAtMTsgZHkgPD0gMTsgZHkrKykge1xuICAgICAgICAgICAgZm9yIChsZXQgZHggPSAtMTsgZHggPD0gMTsgZHgrKykge1xuICAgICAgICAgICAgICBjb25zdCBuYiA9IHRoaXMuZ2V0Q2VsbCh4ICsgZHgsIHkgKyBkeSk7XG4gICAgICAgICAgICAgIGlmIChuYikgbmIuc2hpZWxkZWQgPSB0cnVlO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDMuIEJGUyB2ZW50aWxhdGlvbiBmcm9tIFRyYWNoZWEgUm9vdFxuICAgIGNvbnN0IHJvb3QgPSB0aGlzLmdyaWRbUk9PVF9HWV1bUk9PVF9HWF07XG4gICAgcm9vdC52ZW50aWxhdGVkID0gdHJ1ZTtcbiAgICBjb25zdCBxdWV1ZTogR3JpZENlbGxbXSA9IFtyb290XTtcbiAgICBsZXQgaGVhZCA9IDA7XG4gICAgd2hpbGUgKGhlYWQgPCBxdWV1ZS5sZW5ndGgpIHtcbiAgICAgIGNvbnN0IGN1ciA9IHF1ZXVlW2hlYWQrK107XG4gICAgICBmb3IgKGNvbnN0IFtkeCwgZHldIG9mIENBUkRJTkFMX0RJUlMpIHtcbiAgICAgICAgY29uc3QgbmIgPSB0aGlzLmdldENlbGwoY3VyLmd4ICsgZHgsIGN1ci5neSArIGR5KTtcbiAgICAgICAgaWYgKG5iICYmICFuYi52ZW50aWxhdGVkICYmIHRoaXMuaXNDb25kdWN0aXZlKG5iKSkge1xuICAgICAgICAgIG5iLnZlbnRpbGF0ZWQgPSB0cnVlO1xuICAgICAgICAgIHF1ZXVlLnB1c2gobmIpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gNC4gQ29tcHV0ZSBTdXJmYWNlIEFyZWEgd2l0aCBGcmFjdGFsIFRpcCAmIEV4cG9zdXJlIEJvbnVzXG4gICAgY29uc3QgZWxhc3RpY011bHQgPSAxICsgdGhpcy51cGdyYWRlcy5lbGFzdGljICogMC4yMjtcbiAgICBsZXQgdG90YWxTYSA9IDA7XG5cbiAgICBmb3IgKGxldCB5ID0gMDsgeSA8IHRoaXMucm93czsgeSsrKSB7XG4gICAgICBmb3IgKGxldCB4ID0gMDsgeCA8IHRoaXMuY29sczsgeCsrKSB7XG4gICAgICAgIGNvbnN0IGMgPSB0aGlzLmdyaWRbeV1beF07XG4gICAgICAgIGlmICghYy52ZW50aWxhdGVkIHx8IGMuZnJhY3R1cmVkKSBjb250aW51ZTtcblxuICAgICAgICBsZXQgb3BlbiA9IDA7XG4gICAgICAgIGZvciAoY29uc3QgW2R4LCBkeV0gb2YgQ0FSRElOQUxfRElSUykge1xuICAgICAgICAgIGNvbnN0IG5iID0gdGhpcy5nZXRDZWxsKHggKyBkeCwgeSArIGR5KTtcbiAgICAgICAgICBpZiAobmIgJiYgbmIudHlwZSA9PT0gJ2VtcHR5Jykgb3BlbisrO1xuICAgICAgICB9XG4gICAgICAgIGMub3Blbk5laWdoYm9ycyA9IG9wZW47XG5cbiAgICAgICAgaWYgKGMudHlwZSA9PT0gJ3Jvb3QnKSB7XG4gICAgICAgICAgYy5zdXJmYWNlQXJlYSA9IDY7XG4gICAgICAgIH0gZWxzZSBpZiAoYy50eXBlID09PSAnYnJvbmNoaW9sZScpIHtcbiAgICAgICAgICBjLnN1cmZhY2VBcmVhID0gMi41ICogZWxhc3RpY011bHQ7XG4gICAgICAgIH0gZWxzZSBpZiAoYy50eXBlID09PSAnc3RydXQnKSB7XG4gICAgICAgICAgYy5zdXJmYWNlQXJlYSA9IDQuMCAqIGVsYXN0aWNNdWx0O1xuICAgICAgICB9IGVsc2UgaWYgKGMudHlwZSA9PT0gJ2FsdmVvbGknKSB7XG4gICAgICAgICAgLy8gRnJhY3RhbCBib251czogZWFjaCBvcGVuIG5laWdoYm9yIGV4cG9zZXMgbW9yZSBjYXBpbGxhcnkgbWVtYnJhbmUhXG4gICAgICAgICAgY29uc3QgdGlwQm9udXMgPSBvcGVuICogNS4wO1xuICAgICAgICAgIGNvbnN0IHNoaWVsZEJvbnVzID0gYy5zaGllbGRlZCA/IDIuMCA6IDA7XG4gICAgICAgICAgYy5zdXJmYWNlQXJlYSA9ICgxNC4wICsgdGlwQm9udXMgKyBzaGllbGRCb251cykgKiBlbGFzdGljTXVsdDtcbiAgICAgICAgfVxuICAgICAgICB0b3RhbFNhICs9IGMuc3VyZmFjZUFyZWE7XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5zdXJmYWNlQXJlYSA9IHRvdGFsU2E7XG4gICAgdGhpcy52b2x1bWVVc2VkID0gdm9sVXNlZDtcbiAgICB0aGlzLnZvbHVtZUF2YWlsYWJsZSA9IE1hdGgubWF4KDEsIHZvbEF2YWlsKTtcbiAgICB0aGlzLnNhVG9WUmF0aW8gPSB2b2xVc2VkID4gMCA/IHRvdGFsU2EgLyB2b2xVc2VkIDogMDtcbiAgICB0aGlzLmZyYWN0dXJlZENvdW50ID0gZnJhY3R1cmVkO1xuICB9XG5cbiAgcHVibGljIHN0ZXAoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnBhdXNlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGNsYW1wZWREdCA9IE1hdGgubWluKGR0LCAwLjEpO1xuICAgIHRoaXMuZWxhcHNlZCArPSBjbGFtcGVkRHQ7XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuXG4gICAgY29uc3QgY2ZnID0gdGhpcy5sZXZlbDtcbiAgICBjb25zdCBlbnp5bWVNdWx0ID0gMSArIHRoaXMudXBncmFkZXMuZW56eW1lICogMC4zO1xuXG4gICAgLy8gMS4gRXF1aWxpYnJpdW0gQmxvb2QgT3h5Z2VuYXRpb25cbiAgICAvLyBFZmZlY3RpdmUgZ2FzIGV4Y2hhbmdlIGNvbWJpbmVzIFN1cmZhY2UgQXJlYSwgQW1iaWVudCBPMiwgRW56eW1lIHJhdGUsIGFuZCBTQTpWIGZyYWN0YWwgZWZmaWNpZW5jeVxuICAgIGNvbnN0IHJhdGlvQm9udXMgPSAxICsgTWF0aC5taW4oMC4yOCwgTWF0aC5tYXgoMCwgKHRoaXMuc2FUb1ZSYXRpbyAtIDgpICogMC4wMTgpKTtcbiAgICBjb25zdCBlZmZlY3RpdmVFeGNoYW5nZSA9XG4gICAgICB0aGlzLnN1cmZhY2VBcmVhICogY2ZnLmFtYmllbnRPMiAqICgxICsgdGhpcy51cGdyYWRlcy5lbnp5bWUgKiAwLjE0KSAqIHJhdGlvQm9udXM7XG4gICAgY29uc3QgdGFyZ2V0RXEgPSBNYXRoLm1pbigxMDAsIChlZmZlY3RpdmVFeGNoYW5nZSAvIGNmZy5tZXRhYm9saWNEZW1hbmQpICogMTAwKTtcblxuICAgIGNvbnN0IGFwcHJvYWNoUmF0ZSA9IDEuNiAqIGVuenltZU11bHQ7XG4gICAgdGhpcy5veHlnZW5hdGlvbiArPSAodGFyZ2V0RXEgLSB0aGlzLm94eWdlbmF0aW9uKSAqIE1hdGgubWluKDEsIGFwcHJvYWNoUmF0ZSAqIGNsYW1wZWREdCk7XG4gICAgdGhpcy5veHlnZW5hdGlvbiA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEwMCwgdGhpcy5veHlnZW5hdGlvbikpO1xuICAgIGlmICh0aGlzLm94eWdlbmF0aW9uID4gdGhpcy5wZWFrT3h5Z2VuYXRpb24pIHtcbiAgICAgIHRoaXMucGVha094eWdlbmF0aW9uID0gdGhpcy5veHlnZW5hdGlvbjtcbiAgICB9XG5cbiAgICAvLyAyLiBQYXNzaXZlIEJpby1BVFAgZ2VuZXJhdGlvbiBmcm9tIGFjdGl2ZSBhbHZlb2xpIGdhcyBleGNoYW5nZVxuICAgIGNvbnN0IGF0cFBlclNlYyA9ICgyLjggKyB0aGlzLnN1cmZhY2VBcmVhICogMC4wNDIpICogZW56eW1lTXVsdDtcbiAgICB0aGlzLmF0cCA9IE1hdGgubWluKDk5OSwgdGhpcy5hdHAgKyBhdHBQZXJTZWMgKiBjbGFtcGVkRHQpO1xuXG4gICAgLy8gMy4gQXV0by1yZXBhaXIgZnJhY3R1cmVkIGNlbGxzIHdoZW4gQ2VsbHVsYXIgU2NhZmZvbGRpbmcgdXBncmFkZSA+PSAxXG4gICAgaWYgKHRoaXMudXBncmFkZXMuc2NhZmZvbGRpbmcgPiAwICYmIHRoaXMuZnJhY3R1cmVkQ291bnQgPiAwKSB7XG4gICAgICBjb25zdCByZXBhaXJTcGVlZCA9IDAuMTQgKiB0aGlzLnVwZ3JhZGVzLnNjYWZmb2xkaW5nO1xuICAgICAgbGV0IGFueVJlcGFpcmVkID0gZmFsc2U7XG4gICAgICBmb3IgKGxldCB5ID0gMDsgeSA8IHRoaXMucm93czsgeSsrKSB7XG4gICAgICAgIGZvciAobGV0IHggPSAwOyB4IDwgdGhpcy5jb2xzOyB4KyspIHtcbiAgICAgICAgICBjb25zdCBjID0gdGhpcy5ncmlkW3ldW3hdO1xuICAgICAgICAgIGlmIChjLmZyYWN0dXJlZCkge1xuICAgICAgICAgICAgYy5yZXBhaXJQcm9ncmVzcyArPSByZXBhaXJTcGVlZCAqIGNsYW1wZWREdDtcbiAgICAgICAgICAgIGlmIChjLnJlcGFpclByb2dyZXNzID49IDEpIHtcbiAgICAgICAgICAgICAgYy5mcmFjdHVyZWQgPSBmYWxzZTtcbiAgICAgICAgICAgICAgYy5yZXBhaXJQcm9ncmVzcyA9IDA7XG4gICAgICAgICAgICAgIGFueVJlcGFpcmVkID0gdHJ1ZTtcbiAgICAgICAgICAgICAgdGhpcy5lbWl0KCdyZXBhaXJlZCcsIGMpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgaWYgKGFueVJlcGFpcmVkKSB0aGlzLnJlY29tcHV0ZVRvcG9sb2d5KCk7XG4gICAgfVxuXG4gICAgLy8gNC4gRGVlcC1TZWEgSHlkcm9zdGF0aWMgUHJlc3N1cmUgUHVsc2VcbiAgICBpZiAoY2ZnLnByZXNzdXJlUHVsc2UgJiYgY2ZnLnByZXNzdXJlSW50ZXJ2YWwgPiAwKSB7XG4gICAgICB0aGlzLnByZXNzdXJlVGltZXIgLT0gY2xhbXBlZER0O1xuICAgICAgaWYgKHRoaXMucHJlc3N1cmVUaW1lciA8PSAwKSB7XG4gICAgICAgIHRoaXMucHJlc3N1cmVUaW1lciA9IGNmZy5wcmVzc3VyZUludGVydmFsO1xuICAgICAgICB0aGlzLnByZXNzdXJlUGhhc2UgPSB0aGlzLnByZXNzdXJlUGhhc2UgPT09IDAgPyAxIDogMDtcbiAgICAgICAgdGhpcy5hcHBseVByZXNzdXJlUGhhc2UoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyA1LiBFcnJhdGljIE5pdHJvZ2VuIEJ1YmJsZXMgKERlZXAtU2VhIERpdmUpXG4gICAgaWYgKGNmZy5idWJibGVTcGF3bkludGVydmFsID4gMCkge1xuICAgICAgdGhpcy5idWJibGVTcGF3blRpbWVyIC09IGNsYW1wZWREdDtcbiAgICAgIGlmICh0aGlzLmJ1YmJsZVNwYXduVGltZXIgPD0gMCAmJiB0aGlzLmJ1YmJsZXMubGVuZ3RoIDwgY2ZnLm1heEJ1YmJsZXMpIHtcbiAgICAgICAgdGhpcy5idWJibGVTcGF3blRpbWVyID0gY2ZnLmJ1YmJsZVNwYXduSW50ZXJ2YWw7XG4gICAgICAgIHRoaXMuc3Bhd25OaXRyb2dlbkJ1YmJsZSgpO1xuICAgICAgfVxuICAgICAgdGhpcy51cGRhdGVCdWJibGVzKGNsYW1wZWREdCk7XG4gICAgfVxuXG4gICAgLy8gNi4gV2luIC8gU3VzdGFpbiBDaGVja1xuICAgIGlmICh0aGlzLm94eWdlbmF0aW9uID49IGNmZy50YXJnZXRPMiAtIDAuMSkge1xuICAgICAgdGhpcy5zdXN0YWluVGltZXIgKz0gY2xhbXBlZER0O1xuICAgICAgdGhpcy5oeXBveGlhVGltZXIgPSBNYXRoLm1heCgwLCB0aGlzLmh5cG94aWFUaW1lciAtIGNsYW1wZWREdCAqIDIpO1xuICAgICAgaWYgKHRoaXMuc3VzdGFpblRpbWVyID49IGNmZy5zdXN0YWluU2Vjb25kcykge1xuICAgICAgICB0aGlzLnN1c3RhaW5UaW1lciA9IGNmZy5zdXN0YWluU2Vjb25kcztcbiAgICAgICAgdGhpcy5zY3JlZW4gPSAnd2luJztcbiAgICAgICAgdGhpcy5lbWl0KCdsZXZlbFdvbicsIHRoaXMubGV2ZWxJbmRleCk7XG4gICAgICAgIHRoaXMuZW1pdCgnc3RhdGVDaGFuZ2VkJyk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zdXN0YWluVGltZXIgPSBNYXRoLm1heCgwLCB0aGlzLnN1c3RhaW5UaW1lciAtIGNsYW1wZWREdCAqIDAuNjUpO1xuICAgIH1cblxuICAgIC8vIDcuIENyaXRpY2FsIEh5cG94aWEgTG9zcyBDaGVjayAob25seSBpbiBEZWVwLVNlYSBEaXZlIGlmIGZyYWN0dXJlZCBhaXJ3YXlzIGNhdXNlIGNvbGxhcHNlKVxuICAgIGlmIChjZmcuYnViYmxlU3Bhd25JbnRlcnZhbCA+IDAgJiYgdGhpcy5mcmFjdHVyZWRDb3VudCA+PSAyICYmIHRoaXMub3h5Z2VuYXRpb24gPCAyNSkge1xuICAgICAgdGhpcy5oeXBveGlhVGltZXIgKz0gY2xhbXBlZER0O1xuICAgICAgaWYgKHRoaXMuaHlwb3hpYVRpbWVyID49IDEyKSB7XG4gICAgICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICAgICAgdGhpcy5lbWl0KCdsZXZlbExvc3QnLCB0aGlzLmxldmVsSW5kZXgpO1xuICAgICAgICB0aGlzLmVtaXQoJ3N0YXRlQ2hhbmdlZCcpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuaHlwb3hpYVRpbWVyID0gTWF0aC5tYXgoMCwgdGhpcy5oeXBveGlhVGltZXIgLSBjbGFtcGVkRHQpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYXBwbHlQcmVzc3VyZVBoYXNlKCk6IHZvaWQge1xuICAgIGNvbnN0IGNmZyA9IHRoaXMubGV2ZWw7XG4gICAgbGV0IGNydXNoZWRDb3VudCA9IDA7XG4gICAgZm9yIChsZXQgeSA9IDA7IHkgPCB0aGlzLnJvd3M7IHkrKykge1xuICAgICAgZm9yIChsZXQgeCA9IDA7IHggPCB0aGlzLmNvbHM7IHgrKykge1xuICAgICAgICBjb25zdCBjID0gdGhpcy5ncmlkW3ldW3hdO1xuICAgICAgICBjb25zdCBzaG91bGRDb21wcmVzcyA9IHRoaXMuaXNDZWxsQ29tcHJlc3NlZCh4LCB5LCBjZmcuYmFzZUluc2V0LCB0aGlzLnByZXNzdXJlUGhhc2UpO1xuICAgICAgICBpZiAoc2hvdWxkQ29tcHJlc3MgJiYgYy50eXBlICE9PSAnY29tcHJlc3NlZCcpIHtcbiAgICAgICAgICBpZiAoYy50eXBlID09PSAnYnJvbmNoaW9sZScgfHwgYy50eXBlID09PSAnYWx2ZW9saScgfHwgYy50eXBlID09PSAnc3RydXQnKSB7XG4gICAgICAgICAgICB0aGlzLmF0cCArPSAxNTtcbiAgICAgICAgICAgIGNydXNoZWRDb3VudCsrO1xuICAgICAgICAgIH1cbiAgICAgICAgICBjLnR5cGUgPSAnY29tcHJlc3NlZCc7XG4gICAgICAgICAgYy5mcmFjdHVyZWQgPSBmYWxzZTtcbiAgICAgICAgfSBlbHNlIGlmICghc2hvdWxkQ29tcHJlc3MgJiYgYy50eXBlID09PSAnY29tcHJlc3NlZCcpIHtcbiAgICAgICAgICBjLnR5cGUgPSAnZW1wdHknO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICAgIHRoaXMucmVjb21wdXRlVG9wb2xvZ3koKTtcbiAgICB0aGlzLmVtaXQoJ3ByZXNzdXJlU2hpZnQnLCB0aGlzLnByZXNzdXJlUGhhc2UgPT09IDEpO1xuICAgIGlmICh0aGlzLnByZXNzdXJlUGhhc2UgPT09IDEpIHtcbiAgICAgIHRoaXMuZW1pdChcbiAgICAgICAgJ2FsZXJ0JyxcbiAgICAgICAgY3J1c2hlZENvdW50ID4gMFxuICAgICAgICAgID8gYEh5ZHJvc3RhdGljIHN1cmdlIGNvbXByZXNzZWQgJHtjcnVzaGVkQ291bnR9IG91dGVyIGNlbGwocykhYFxuICAgICAgICAgIDogJ0h5ZHJvc3RhdGljIHByZXNzdXJlIHN1cmdlOiBjYXZpdHkgY29ybmVycyBjb25zdHJpY3RlZCEnLFxuICAgICAgICAnd2FybicsXG4gICAgICApO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmVtaXQoJ2FsZXJ0JywgJ0h5ZHJvc3RhdGljIHByZXNzdXJlIGVhc2VkIHNsaWdodGx5LicsICdpbmZvJyk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bk5pdHJvZ2VuQnViYmxlKCk6IHZvaWQge1xuICAgIGNvbnN0IGluc2V0ID0gdGhpcy5sZXZlbC5iYXNlSW5zZXQ7XG4gICAgY29uc3QgbWluWCA9IGluc2V0ICsgMC42O1xuICAgIGNvbnN0IG1heFggPSB0aGlzLmNvbHMgLSBpbnNldCAtIDAuNjtcbiAgICBjb25zdCBtaW5ZID0gaW5zZXQgKyAwLjY7XG4gICAgY29uc3QgbWF4WSA9IHRoaXMucm93cyAtIGluc2V0IC0gMC42O1xuXG4gICAgLy8gU3Bhd24gbmVhciBhIHJhbmRvbSBwZXJpbWV0ZXIgZWRnZSBkcmlmdGluZyB0b3dhcmQgaW50ZXJpb3JcbiAgICBjb25zdCBzaWRlID0gTWF0aC5mbG9vcih0aGlzLnJhbmQoKSAqIDQpO1xuICAgIGxldCB4ID0gUk9PVF9HWCArIDAuNTtcbiAgICBsZXQgeSA9IFJPT1RfR1kgKyAwLjU7XG4gICAgaWYgKHNpZGUgPT09IDApIHtcbiAgICAgIHggPSBtaW5YO1xuICAgICAgeSA9IG1pblkgKyB0aGlzLnJhbmQoKSAqIChtYXhZIC0gbWluWSk7XG4gICAgfSBlbHNlIGlmIChzaWRlID09PSAxKSB7XG4gICAgICB4ID0gbWF4WDtcbiAgICAgIHkgPSBtaW5ZICsgdGhpcy5yYW5kKCkgKiAobWF4WSAtIG1pblkpO1xuICAgIH0gZWxzZSBpZiAoc2lkZSA9PT0gMikge1xuICAgICAgeCA9IG1pblggKyB0aGlzLnJhbmQoKSAqIChtYXhYIC0gbWluWCk7XG4gICAgICB5ID0gbWluWTtcbiAgICB9IGVsc2Uge1xuICAgICAgeCA9IG1pblggKyB0aGlzLnJhbmQoKSAqIChtYXhYIC0gbWluWCk7XG4gICAgICB5ID0gbWF4WTtcbiAgICB9XG5cbiAgICBjb25zdCBhbmdsZSA9IE1hdGguYXRhbjIoUk9PVF9HWSArIDAuNSAtIHksIFJPT1RfR1ggKyAwLjUgLSB4KSArICh0aGlzLnJhbmQoKSAtIDAuNSkgKiAwLjk7XG4gICAgY29uc3Qgc3BlZWQgPSAwLjY1ICsgdGhpcy5yYW5kKCkgKiAwLjQ1O1xuICAgIGNvbnN0IGJ1YmJsZTogTml0cm9nZW5CdWJibGUgPSB7XG4gICAgICBpZDogdGhpcy5uZXh0QnViYmxlSWQrKyxcbiAgICAgIHgsXG4gICAgICB5LFxuICAgICAgdng6IE1hdGguY29zKGFuZ2xlKSAqIHNwZWVkLFxuICAgICAgdnk6IE1hdGguc2luKGFuZ2xlKSAqIHNwZWVkLFxuICAgICAgbGlmZTogMCxcbiAgICAgIG1heExpZmU6IDQuMiArIHRoaXMucmFuZCgpICogMS44LFxuICAgICAgcmFkaXVzOiAxLjE1LFxuICAgICAgd2FybmluZ1BsYXllZDogZmFsc2UsXG4gICAgfTtcbiAgICB0aGlzLmJ1YmJsZXMucHVzaChidWJibGUpO1xuICAgIHRoaXMuZW1pdCgnYnViYmxlU3Bhd24nLCBidWJibGUpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVCdWJibGVzKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBpbnNldCA9IHRoaXMubGV2ZWwuYmFzZUluc2V0O1xuICAgIGNvbnN0IG1pblggPSBpbnNldCArIDAuNTtcbiAgICBjb25zdCBtYXhYID0gdGhpcy5jb2xzIC0gaW5zZXQgLSAwLjU7XG4gICAgY29uc3QgbWluWSA9IGluc2V0ICsgMC41O1xuICAgIGNvbnN0IG1heFkgPSB0aGlzLnJvd3MgLSBpbnNldCAtIDAuNTtcblxuICAgIGZvciAobGV0IGkgPSB0aGlzLmJ1YmJsZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IGIgPSB0aGlzLmJ1YmJsZXNbaV07XG4gICAgICBiLmxpZmUgKz0gZHQ7XG5cbiAgICAgIC8vIEVycmF0aWMgd29iYmxlXG4gICAgICBiLnZ4ICs9ICh0aGlzLnJhbmQoKSAtIDAuNSkgKiAxLjYgKiBkdDtcbiAgICAgIGIudnkgKz0gKHRoaXMucmFuZCgpIC0gMC41KSAqIDEuNiAqIGR0O1xuICAgICAgY29uc3Qgc3BkID0gTWF0aC5oeXBvdChiLnZ4LCBiLnZ5KTtcbiAgICAgIGlmIChzcGQgPiAxLjI1KSB7XG4gICAgICAgIGIudnggPSAoYi52eCAvIHNwZCkgKiAxLjI1O1xuICAgICAgICBiLnZ5ID0gKGIudnkgLyBzcGQpICogMS4yNTtcbiAgICAgIH1cblxuICAgICAgYi54ICs9IGIudnggKiBkdDtcbiAgICAgIGIueSArPSBiLnZ5ICogZHQ7XG5cbiAgICAgIGlmIChiLnggPCBtaW5YKSB7XG4gICAgICAgIGIueCA9IG1pblg7XG4gICAgICAgIGIudnggPSBNYXRoLmFicyhiLnZ4KTtcbiAgICAgIH0gZWxzZSBpZiAoYi54ID4gbWF4WCkge1xuICAgICAgICBiLnggPSBtYXhYO1xuICAgICAgICBiLnZ4ID0gLU1hdGguYWJzKGIudngpO1xuICAgICAgfVxuICAgICAgaWYgKGIueSA8IG1pblkpIHtcbiAgICAgICAgYi55ID0gbWluWTtcbiAgICAgICAgYi52eSA9IE1hdGguYWJzKGIudnkpO1xuICAgICAgfSBlbHNlIGlmIChiLnkgPiBtYXhZKSB7XG4gICAgICAgIGIueSA9IG1heFk7XG4gICAgICAgIGIudnkgPSAtTWF0aC5hYnMoYi52eSk7XG4gICAgICB9XG5cbiAgICAgIGlmIChiLmxpZmUgPj0gYi5tYXhMaWZlKSB7XG4gICAgICAgIHRoaXMucG9wQnViYmxlKGIpO1xuICAgICAgICB0aGlzLmJ1YmJsZXMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcG9wQnViYmxlKGI6IE5pdHJvZ2VuQnViYmxlKTogdm9pZCB7XG4gICAgY29uc3QgZnJhY3R1cmVkOiBHcmlkQ2VsbFtdID0gW107XG4gICAgbGV0IGRlZmxlY3RlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHJlc2lzdENoYW5jZSA9IHRoaXMudXBncmFkZXMuc2NhZmZvbGRpbmcgKiAwLjI1OyAvLyB1cCB0byA3NSUgcmVzaXN0YW5jZSBhdCBMdjNcblxuICAgIGZvciAobGV0IHkgPSAwOyB5IDwgdGhpcy5yb3dzOyB5KyspIHtcbiAgICAgIGZvciAobGV0IHggPSAwOyB4IDwgdGhpcy5jb2xzOyB4KyspIHtcbiAgICAgICAgY29uc3QgYyA9IHRoaXMuZ3JpZFt5XVt4XTtcbiAgICAgICAgaWYgKGMudHlwZSAhPT0gJ2Jyb25jaGlvbGUnICYmIGMudHlwZSAhPT0gJ2FsdmVvbGknKSBjb250aW51ZTtcbiAgICAgICAgaWYgKGMuZnJhY3R1cmVkKSBjb250aW51ZTtcblxuICAgICAgICBjb25zdCBkaXN0ID0gTWF0aC5oeXBvdCh4ICsgMC41IC0gYi54LCB5ICsgMC41IC0gYi55KTtcbiAgICAgICAgaWYgKGRpc3QgPD0gYi5yYWRpdXMpIHtcbiAgICAgICAgICBpZiAoYy5zaGllbGRlZCkge1xuICAgICAgICAgICAgZGVmbGVjdGVkID0gdHJ1ZTtcbiAgICAgICAgICB9IGVsc2UgaWYgKHRoaXMucmFuZCgpID49IHJlc2lzdENoYW5jZSkge1xuICAgICAgICAgICAgYy5mcmFjdHVyZWQgPSB0cnVlO1xuICAgICAgICAgICAgYy5yZXBhaXJQcm9ncmVzcyA9IDA7XG4gICAgICAgICAgICBmcmFjdHVyZWQucHVzaChjKTtcbiAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgZGVmbGVjdGVkID0gdHJ1ZTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAoZnJhY3R1cmVkLmxlbmd0aCA+IDApIHtcbiAgICAgIHRoaXMucmVjb21wdXRlVG9wb2xvZ3koKTtcbiAgICAgIHRoaXMuZW1pdChcbiAgICAgICAgJ2FsZXJ0JyxcbiAgICAgICAgYE5pdHJvZ2VuIGJ1YmJsZSBmcmFjdHVyZWQgJHtmcmFjdHVyZWQubGVuZ3RofSBhaXJ3YXkgY2VsbChzKSEgQ2xpY2sgdG8gcmVwYWlyLmAsXG4gICAgICAgICdkYW5nZXInLFxuICAgICAgKTtcbiAgICB9IGVsc2UgaWYgKGRlZmxlY3RlZCkge1xuICAgICAgdGhpcy5lbWl0KCdhbGVydCcsICdSZWluZm9yY2VkIFNjYWZmb2xkaW5nIGRlZmxlY3RlZCBOaXRyb2dlbiBCdWJibGUhJywgJ2luZm8nKTtcbiAgICB9XG5cbiAgICB0aGlzLmVtaXQoJ2J1YmJsZVBvcCcsIGIueCwgYi55LCBmcmFjdHVyZWQsIGRlZmxlY3RlZCk7XG4gICAgdGhpcy5lbWl0KCdzdGF0ZUNoYW5nZWQnKTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRTbmFwc2hvdCgpOiBTaW1TbmFwc2hvdCB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBsZXZlbEluZGV4OiB0aGlzLmxldmVsSW5kZXgsXG4gICAgICBsZXZlbE5hbWU6IHRoaXMubGV2ZWwubmFtZSxcbiAgICAgIHNjb3JlOiBNYXRoLnJvdW5kKHRoaXMuc3VyZmFjZUFyZWEgKiAxMCksXG4gICAgICBsaXZlczogTWF0aC5tYXgoMCwgMyAtIHRoaXMuZnJhY3R1cmVkQ291bnQpLFxuICAgICAgb3h5Z2VuYXRpb246IE1hdGgucm91bmQodGhpcy5veHlnZW5hdGlvbiAqIDEwKSAvIDEwLFxuICAgICAgdGFyZ2V0TzI6IHRoaXMubGV2ZWwudGFyZ2V0TzIsXG4gICAgICBzdXN0YWluVGltZXI6IE1hdGgucm91bmQodGhpcy5zdXN0YWluVGltZXIgKiAxMDApIC8gMTAwLFxuICAgICAgc3VzdGFpbkdvYWw6IHRoaXMubGV2ZWwuc3VzdGFpblNlY29uZHMsXG4gICAgICBzdXJmYWNlQXJlYTogTWF0aC5yb3VuZCh0aGlzLnN1cmZhY2VBcmVhKSxcbiAgICAgIHZvbHVtZVVzZWQ6IHRoaXMudm9sdW1lVXNlZCxcbiAgICAgIHZvbHVtZUF2YWlsYWJsZTogdGhpcy52b2x1bWVBdmFpbGFibGUsXG4gICAgICBzYVRvVlJhdGlvOiBNYXRoLnJvdW5kKHRoaXMuc2FUb1ZSYXRpbyAqIDEwKSAvIDEwLFxuICAgICAgYXRwOiBNYXRoLmZsb29yKHRoaXMuYXRwKSxcbiAgICAgIHNlbGVjdGVkVG9vbDogdGhpcy5zZWxlY3RlZFRvb2wsXG4gICAgICB1cGdyYWRlczogeyAuLi50aGlzLnVwZ3JhZGVzIH0sXG4gICAgICBidWJibGVDb3VudDogdGhpcy5idWJibGVzLmxlbmd0aCxcbiAgICAgIGZyYWN0dXJlZENvdW50OiB0aGlzLmZyYWN0dXJlZENvdW50LFxuICAgICAgcHJlc3N1cmVQaGFzZTogdGhpcy5wcmVzc3VyZVBoYXNlLFxuICAgICAgcGxheWVyOiB7IHg6IFJPT1RfR1gsIHk6IFJPT1RfR1kgfSxcbiAgICB9O1xuICB9XG59XG4iLCAiaW1wb3J0IHsgTEVWRUxTLCBVUEdSQURFX01FVEEgfSBmcm9tICcuLi9sZXZlbHMnO1xuaW1wb3J0IHR5cGUgeyBMdW5nU2ltIH0gZnJvbSAnLi4vc2ltL0x1bmdTaW0nO1xuaW1wb3J0IHR5cGUgeyBTYXZlUHJvZ3Jlc3MsIFRvb2xJZCwgVXBncmFkZUlkIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIEh1ZENhbGxiYWNrcyB7XG4gIG9uU3RhcnQ6ICgpID0+IHZvaWQ7XG4gIG9uU2VsZWN0TGV2ZWw6IChpZHg6IG51bWJlcikgPT4gdm9pZDtcbiAgb25TZWxlY3RUb29sOiAodG9vbDogVG9vbElkKSA9PiB2b2lkO1xuICBvbkJ1eVVwZ3JhZGU6IChpZDogVXBncmFkZUlkKSA9PiB2b2lkO1xuICBvblRvZ2dsZU11dGU6ICgpID0+IGJvb2xlYW47XG4gIG9uUmVzZXQ6ICgpID0+IHZvaWQ7XG4gIG9uQ2xpY2tTb3VuZDogKCkgPT4gdm9pZDtcbn1cblxuZXhwb3J0IGNsYXNzIEh1ZENvbnRyb2xsZXIge1xuICBwcml2YXRlIHNpbTogTHVuZ1NpbTtcbiAgcHJpdmF0ZSBjYjogSHVkQ2FsbGJhY2tzO1xuICBwcml2YXRlIGFsZXJ0VGltZW91dDogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG5cbiAgcHJpdmF0ZSBodWRUb3A6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZEJvdHRvbTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdGl0bGVPdmVybGF5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBoZWxwTW9kYWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHdpbk1vZGFsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBsb3NzTW9kYWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGFsZXJ0QmFubmVyOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB6b25lU3RyaXA6IEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgbzJWYWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIG8yVGFyZ2V0OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBvMkJhckZpbGw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIG8yVGFyZ2V0TWFya2VyOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdXN0YWluRmlsbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbWV0cmljU2E6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIG1ldHJpY1ZvbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbWV0cmljUmF0aW86IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIG1ldHJpY0F0cDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuTXV0ZTogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSB0b29sQnV0dG9uczogSFRNTEJ1dHRvbkVsZW1lbnRbXTtcbiAgcHJpdmF0ZSB1cGdyYWRlQnV0dG9uczogSFRNTEJ1dHRvbkVsZW1lbnRbXTtcbiAgcHJpdmF0ZSB1bmxvY2tlZExldmVsID0gMDtcblxuICBjb25zdHJ1Y3RvcihzaW06IEx1bmdTaW0sIGNhbGxiYWNrczogSHVkQ2FsbGJhY2tzKSB7XG4gICAgdGhpcy5zaW0gPSBzaW07XG4gICAgdGhpcy5jYiA9IGNhbGxiYWNrcztcblxuICAgIHRoaXMuaHVkVG9wID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC10b3AnKSE7XG4gICAgdGhpcy5odWRCb3R0b20gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWJvdHRvbScpITtcbiAgICB0aGlzLnRpdGxlT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1vdmVybGF5JykhO1xuICAgIHRoaXMuaGVscE1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2hlbHAtbW9kYWwnKSE7XG4gICAgdGhpcy53aW5Nb2RhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd3aW4tbW9kYWwnKSE7XG4gICAgdGhpcy5sb3NzTW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbG9zcy1tb2RhbCcpITtcbiAgICB0aGlzLmFsZXJ0QmFubmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2FsZXJ0LWJhbm5lcicpITtcbiAgICB0aGlzLnpvbmVTdHJpcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd6b25lLXN0cmlwJykhO1xuXG4gICAgdGhpcy5vMlZhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdvMi12YWwnKSE7XG4gICAgdGhpcy5vMlRhcmdldCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdvMi10YXJnZXQnKSE7XG4gICAgdGhpcy5vMkJhckZpbGwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbzItYmFyLWZpbGwnKSE7XG4gICAgdGhpcy5vMlRhcmdldE1hcmtlciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdvMi10YXJnZXQtbWFya2VyJykhO1xuICAgIHRoaXMuc3VzdGFpbkZpbGwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VzdGFpbi1maWxsJykhO1xuICAgIHRoaXMubWV0cmljU2EgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWV0cmljLXNhJykhO1xuICAgIHRoaXMubWV0cmljVm9sID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21ldHJpYy12b2wnKSE7XG4gICAgdGhpcy5tZXRyaWNSYXRpbyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtZXRyaWMtcmF0aW8nKSE7XG4gICAgdGhpcy5tZXRyaWNBdHAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWV0cmljLWF0cCcpITtcbiAgICB0aGlzLmJ0bk11dGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICAgIHRoaXMudG9vbEJ1dHRvbnMgPSBBcnJheS5mcm9tKGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGwoJyN0b29sLWRvY2sgLnRvb2wtYnRuJykpO1xuICAgIHRoaXMudXBncmFkZUJ1dHRvbnMgPSBBcnJheS5mcm9tKGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGwoJyN1cGdyYWRlLWRvY2sgLnVwZy1idG4nKSk7XG5cbiAgICB0aGlzLmFkYXB0Q29udHJvbENvcHkoKTtcbiAgICB0aGlzLmJ1aWxkWm9uZUJ1dHRvbnMoKTtcbiAgICB0aGlzLmJpbmRDb250cm9scygpO1xuICAgIHRoaXMuc3luYygpO1xuICB9XG5cbiAgcHJpdmF0ZSBhZGFwdENvbnRyb2xDb3B5KCk6IHZvaWQge1xuICAgIGNvbnN0IGhpbnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29udHJvbC1oaW50Jyk7XG4gICAgaWYgKCFoaW50KSByZXR1cm47XG4gICAgY29uc3QgaXNDb2Fyc2UgPSB3aW5kb3cubWF0Y2hNZWRpYT8uKCcocG9pbnRlcjogY29hcnNlKScpPy5tYXRjaGVzO1xuICAgIGlmIChpc0NvYXJzZSkge1xuICAgICAgaGludC50ZXh0Q29udGVudCA9ICdUYXAgYWRqYWNlbnQgY2VsbHMgdG8gYnVpbGQgXHUyMDIyIFNlbGVjdCBQcnVuZSB0byByZWNsYWltIHNwYWNlJztcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkWm9uZUJ1dHRvbnMoKTogdm9pZCB7XG4gICAgdGhpcy56b25lU3RyaXAuaW5uZXJIVE1MID0gJyc7XG4gICAgTEVWRUxTLmZvckVhY2goKGx2bCwgaWR4KSA9PiB7XG4gICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGJ0bi5jbGFzc05hbWUgPSAnem9uZS1idG4nO1xuICAgICAgYnRuLmRhdGFzZXQubGV2ZWwgPSBTdHJpbmcoaWR4KTtcbiAgICAgIGJ0bi50ZXh0Q29udGVudCA9IGx2bC5zaG9ydE5hbWU7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuY2Iub25DbGlja1NvdW5kKCk7XG4gICAgICAgIHRoaXMuY2Iub25TZWxlY3RMZXZlbChpZHgpO1xuICAgICAgfSk7XG4gICAgICB0aGlzLnpvbmVTdHJpcC5hcHBlbmRDaGlsZChidG4pO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kQ29udHJvbHMoKTogdm9pZCB7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFydCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25DbGlja1NvdW5kKCk7XG4gICAgICB0aGlzLmNiLm9uU3RhcnQoKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4taGVscCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25DbGlja1NvdW5kKCk7XG4gICAgICB0aGlzLmhlbHBNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY2xvc2UtaGVscCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25DbGlja1NvdW5kKCk7XG4gICAgICB0aGlzLmhlbHBNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmVzZXQnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNiLm9uQ2xpY2tTb3VuZCgpO1xuICAgICAgdGhpcy5jYi5vblJlc2V0KCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bk11dGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBjb25zdCBtdXRlZCA9IHRoaXMuY2Iub25Ub2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLnNldE11dGVkVmlzdWFsKG11dGVkKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4td2luLXJlcGxheScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25DbGlja1NvdW5kKCk7XG4gICAgICB0aGlzLndpbk1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5jYi5vblNlbGVjdExldmVsKHRoaXMuc2ltLmxldmVsSW5kZXgpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi13aW4tbmV4dCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25DbGlja1NvdW5kKCk7XG4gICAgICB0aGlzLndpbk1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgY29uc3QgbmV4dElkeCA9ICh0aGlzLnNpbS5sZXZlbEluZGV4ICsgMSkgJSBMRVZFTFMubGVuZ3RoO1xuICAgICAgdGhpcy5jYi5vblNlbGVjdExldmVsKG5leHRJZHgpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1sb3NzLXJldHJ5Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYi5vbkNsaWNrU291bmQoKTtcbiAgICAgIHRoaXMubG9zc01vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5jYi5vblJlc2V0KCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnRvb2xCdXR0b25zLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBjb25zdCB0b29sID0gYnRuLmRhdGFzZXQudG9vbCBhcyBUb29sSWQ7XG4gICAgICAgIGlmICghdG9vbCkgcmV0dXJuO1xuICAgICAgICB0aGlzLmNiLm9uQ2xpY2tTb3VuZCgpO1xuICAgICAgICB0aGlzLmNiLm9uU2VsZWN0VG9vbCh0b29sKTtcbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgdGhpcy51cGdyYWRlQnV0dG9ucy5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgY29uc3QgaWQgPSBidG4uZGF0YXNldC51cGdyYWRlIGFzIFVwZ3JhZGVJZDtcbiAgICAgICAgaWYgKCFpZCkgcmV0dXJuO1xuICAgICAgICB0aGlzLmNiLm9uQnV5VXBncmFkZShpZCk7XG4gICAgICB9KTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRVbmxvY2tlZExldmVsKGxldmVsOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnVubG9ja2VkTGV2ZWwgPSBNYXRoLm1heCh0aGlzLnVubG9ja2VkTGV2ZWwsIGxldmVsKTtcbiAgICB0aGlzLnN5bmNab25lQnV0dG9ucygpO1xuICB9XG5cbiAgcHVibGljIGh5ZHJhdGVQcm9ncmVzcyhwcm9ncmVzczogU2F2ZVByb2dyZXNzKTogdm9pZCB7XG4gICAgdGhpcy51bmxvY2tlZExldmVsID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oTEVWRUxTLmxlbmd0aCAtIDEsIHByb2dyZXNzLnVubG9ja2VkTGV2ZWwpKTtcbiAgICB0aGlzLnN5bmNab25lQnV0dG9ucygpO1xuICB9XG5cbiAgcHVibGljIHNldE11dGVkVmlzdWFsKG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5idG5NdXRlLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnTVVURScgOiAnU0ZYJztcbiAgICB0aGlzLmJ0bk11dGUuc3R5bGUub3BhY2l0eSA9IG11dGVkID8gJzAuNicgOiAnMSc7XG4gIH1cblxuICBwdWJsaWMgc2hvd0FsZXJ0KHRleHQ6IHN0cmluZywgdG9uZTogJ2luZm8nIHwgJ3dhcm4nIHwgJ2RhbmdlcicgPSAnaW5mbycpOiB2b2lkIHtcbiAgICB0aGlzLmFsZXJ0QmFubmVyLnRleHRDb250ZW50ID0gdGV4dDtcbiAgICB0aGlzLmFsZXJ0QmFubmVyLmNsYXNzTmFtZSA9IGB2aXNpYmxlICR7dG9uZX1gO1xuICAgIGlmICh0aGlzLmFsZXJ0VGltZW91dCAhPT0gbnVsbCkge1xuICAgICAgd2luZG93LmNsZWFyVGltZW91dCh0aGlzLmFsZXJ0VGltZW91dCk7XG4gICAgfVxuICAgIHRoaXMuYWxlcnRUaW1lb3V0ID0gd2luZG93LnNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgdGhpcy5hbGVydEJhbm5lci5jbGFzc0xpc3QucmVtb3ZlKCd2aXNpYmxlJyk7XG4gICAgfSwgMzQwMCk7XG4gIH1cblxuICBwdWJsaWMgc2hvd1dpbk1vZGFsKCk6IHZvaWQge1xuICAgIGNvbnN0IGx2bCA9IHRoaXMuc2ltLmxldmVsO1xuICAgIGNvbnN0IGlzRmluYWwgPSB0aGlzLnNpbS5sZXZlbEluZGV4ID49IExFVkVMUy5sZW5ndGggLSAxO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd3aW4tZXllYnJvdycpIS50ZXh0Q29udGVudCA9IGx2bC5uYW1lO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd3aW4tdGl0bGUnKSEudGV4dENvbnRlbnQgPSBpc0ZpbmFsXG4gICAgICA/ICdNYXN0ZXIgQmlvLUVuZ2luZWVyISdcbiAgICAgIDogJ094eWdlbmF0aW9uIFN1c3RhaW5lZCEnO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd3aW4tZGVzYycpIS50ZXh0Q29udGVudCA9IGlzRmluYWxcbiAgICAgID8gJ1lvdSBjb25xdWVyZWQgU2VhIExldmVsLCBIaWdoLUFsdGl0dWRlIFBlYWssIGFuZCBEZWVwLVNlYSBEaXZlIHByZXNzdXJlISdcbiAgICAgIDogYCR7bHZsLm5hbWV9IHN0YWJpbGl6ZWQgZm9yICR7bHZsLnN1c3RhaW5TZWNvbmRzLnRvRml4ZWQoMCl9cy4gUmVhZHkgZm9yIHRoZSBuZXh0IGVudmlyb25tZW50IWA7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnd2luLXNhJykhLnRleHRDb250ZW50ID0gYCR7TWF0aC5yb3VuZCh0aGlzLnNpbS5zdXJmYWNlQXJlYSl9IG1cdTAwQjJgO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd3aW4tcmF0aW8nKSEudGV4dENvbnRlbnQgPSBgJHt0aGlzLnNpbS5zYVRvVlJhdGlvLnRvRml4ZWQoMSl9YDtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnd2luLW8yJykhLnRleHRDb250ZW50ID0gYCR7TWF0aC5yb3VuZCh0aGlzLnNpbS5wZWFrT3h5Z2VuYXRpb24pfSVgO1xuXG4gICAgY29uc3QgbmV4dEJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4td2luLW5leHQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICBuZXh0QnRuLnRleHRDb250ZW50ID0gaXNGaW5hbCA/ICdQbGF5IFpvbmUgMSBBZ2FpbicgOiAnTmV4dCBab25lIFx1MjE5Mic7XG4gICAgdGhpcy53aW5Nb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHB1YmxpYyBzaG93TG9zc01vZGFsKCk6IHZvaWQge1xuICAgIHRoaXMubG9zc01vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHVibGljIGhpZGVBbGxNb2RhbHMoKTogdm9pZCB7XG4gICAgdGhpcy5oZWxwTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy53aW5Nb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmxvc3NNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVIZWxwKCk6IHZvaWQge1xuICAgIHRoaXMuaGVscE1vZGFsLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHJpdmF0ZSBzeW5jWm9uZUJ1dHRvbnMoKTogdm9pZCB7XG4gICAgY29uc3QgYnRucyA9IEFycmF5LmZyb20odGhpcy56b25lU3RyaXAucXVlcnlTZWxlY3RvckFsbCgnLnpvbmUtYnRuJykpIGFzIEhUTUxCdXR0b25FbGVtZW50W107XG4gICAgYnRucy5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGNvbnN0IGlkeCA9IE51bWJlcihidG4uZGF0YXNldC5sZXZlbCk7XG4gICAgICBidG4uY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgaWR4ID09PSB0aGlzLnNpbS5sZXZlbEluZGV4KTtcbiAgICAgIC8vIEFsbG93IGp1bXBpbmcgdG8gdW5sb2NrZWQgem9uZXMgKFpvbmUgMSBhbHdheXMgdW5sb2NrZWQ7IGFsc28gdW5sb2NrIHNlcXVlbnRpYWxseSlcbiAgICAgIGJ0bi5kaXNhYmxlZCA9IGlkeCA+IHRoaXMudW5sb2NrZWRMZXZlbDtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBzeW5jKCk6IHZvaWQge1xuICAgIGNvbnN0IHNjcmVlbiA9IHRoaXMuc2ltLnNjcmVlbjtcbiAgICBjb25zdCBpc1RpdGxlID0gc2NyZWVuID09PSAndGl0bGUnO1xuXG4gICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIWlzVGl0bGUpO1xuICAgIHRoaXMuaHVkVG9wLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIGlzVGl0bGUpO1xuICAgIHRoaXMuaHVkQm90dG9tLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIGlzVGl0bGUpO1xuXG4gICAgY29uc3QgbHZsID0gdGhpcy5zaW0ubGV2ZWw7XG4gICAgY29uc3QgbzIgPSBNYXRoLnJvdW5kKHRoaXMuc2ltLm94eWdlbmF0aW9uKTtcbiAgICBjb25zdCBvblRhcmdldCA9IHRoaXMuc2ltLm94eWdlbmF0aW9uID49IGx2bC50YXJnZXRPMiAtIDAuMTtcblxuICAgIHRoaXMubzJWYWwudGV4dENvbnRlbnQgPSBgJHtvMn0lYDtcbiAgICB0aGlzLm8yVmFsLmNsYXNzTGlzdC50b2dnbGUoJ29uLXRhcmdldCcsIG9uVGFyZ2V0KTtcbiAgICB0aGlzLm8yVGFyZ2V0LnRleHRDb250ZW50ID0gYCR7bHZsLnRhcmdldE8yfSVgO1xuICAgIHRoaXMubzJCYXJGaWxsLnN0eWxlLndpZHRoID0gYCR7TWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCB0aGlzLnNpbS5veHlnZW5hdGlvbikpfSVgO1xuICAgIHRoaXMubzJUYXJnZXRNYXJrZXIuc3R5bGUubGVmdCA9IGAke2x2bC50YXJnZXRPMn0lYDtcblxuICAgIGNvbnN0IHN1c3RhaW5QY3QgPSBNYXRoLm1pbigxMDAsICh0aGlzLnNpbS5zdXN0YWluVGltZXIgLyBsdmwuc3VzdGFpblNlY29uZHMpICogMTAwKTtcbiAgICB0aGlzLnN1c3RhaW5GaWxsLnN0eWxlLndpZHRoID0gYCR7c3VzdGFpblBjdH0lYDtcblxuICAgIHRoaXMubWV0cmljU2EudGV4dENvbnRlbnQgPSBgJHtNYXRoLnJvdW5kKHRoaXMuc2ltLnN1cmZhY2VBcmVhKX0gbVx1MDBCMmA7XG4gICAgdGhpcy5tZXRyaWNWb2wudGV4dENvbnRlbnQgPSBgJHt0aGlzLnNpbS52b2x1bWVVc2VkfS8ke3RoaXMuc2ltLnZvbHVtZUF2YWlsYWJsZX1gO1xuICAgIHRoaXMubWV0cmljUmF0aW8udGV4dENvbnRlbnQgPSB0aGlzLnNpbS5zYVRvVlJhdGlvLnRvRml4ZWQoMSk7XG4gICAgdGhpcy5tZXRyaWNBdHAudGV4dENvbnRlbnQgPSBgJHtNYXRoLmZsb29yKHRoaXMuc2ltLmF0cCl9YDtcblxuICAgIHRoaXMuc3luY1pvbmVCdXR0b25zKCk7XG5cbiAgICB0aGlzLnRvb2xCdXR0b25zLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgY29uc3QgdG9vbCA9IGJ0bi5kYXRhc2V0LnRvb2wgYXMgVG9vbElkO1xuICAgICAgYnRuLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIHRvb2wgPT09IHRoaXMuc2ltLnNlbGVjdGVkVG9vbCk7XG4gICAgfSk7XG5cbiAgICAoWydlbGFzdGljJywgJ2VuenltZScsICdzY2FmZm9sZGluZyddIGFzIFVwZ3JhZGVJZFtdKS5mb3JFYWNoKChpZCkgPT4ge1xuICAgICAgY29uc3QgY3VyID0gdGhpcy5zaW0udXBncmFkZXNbaWRdO1xuICAgICAgY29uc3QgbWV0YSA9IFVQR1JBREVfTUVUQVtpZF07XG4gICAgICBjb25zdCBjb3N0ID0gdGhpcy5zaW0uZ2V0VXBncmFkZUNvc3QoaWQpO1xuICAgICAgY29uc3QgY29zdEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoYGNvc3QtJHtpZH1gKTtcbiAgICAgIGNvbnN0IHBpcHNFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKGBwaXBzLSR7aWR9YCk7XG4gICAgICBjb25zdCBidG4gPSB0aGlzLnVwZ3JhZGVCdXR0b25zLmZpbmQoKGIpID0+IGIuZGF0YXNldC51cGdyYWRlID09PSBpZCk7XG5cbiAgICAgIGlmIChjb3N0RWwpIHtcbiAgICAgICAgY29zdEVsLnRleHRDb250ZW50ID0gY3VyID49IG1ldGEubWF4TGV2ZWwgPyAnTUFYJyA6IGAke2Nvc3R9IEFUUGA7XG4gICAgICB9XG4gICAgICBpZiAocGlwc0VsKSB7XG4gICAgICAgIGNvbnN0IHBpcHMgPSBBcnJheS5mcm9tKHBpcHNFbC5xdWVyeVNlbGVjdG9yQWxsKCcudXBnLXBpcCcpKTtcbiAgICAgICAgcGlwcy5mb3JFYWNoKChwaXAsIGkpID0+IHBpcC5jbGFzc0xpc3QudG9nZ2xlKCdmaWxsZWQnLCBpIDwgY3VyKSk7XG4gICAgICB9XG4gICAgICBpZiAoYnRuKSB7XG4gICAgICAgIGJ0bi5kaXNhYmxlZCA9IGN1ciA+PSBtZXRhLm1heExldmVsIHx8IHRoaXMuc2ltLmF0cCA8IGNvc3Q7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCO0FBQUE7QUFBQTtBQUVBLFVBQUksTUFBTSxPQUFPLFVBQVU7QUFBM0IsVUFDSSxTQUFTO0FBU2IsZUFBUyxTQUFTO0FBQUEsTUFBQztBQVNuQixVQUFJLE9BQU8sUUFBUTtBQUNqQixlQUFPLFlBQVksdUJBQU8sT0FBTyxJQUFJO0FBTXJDLFlBQUksQ0FBQyxJQUFJLE9BQU8sRUFBRSxVQUFXLFVBQVM7QUFBQSxNQUN4QztBQVdBLGVBQVMsR0FBRyxJQUFJLFNBQVMsTUFBTTtBQUM3QixhQUFLLEtBQUs7QUFDVixhQUFLLFVBQVU7QUFDZixhQUFLLE9BQU8sUUFBUTtBQUFBLE1BQ3RCO0FBYUEsZUFBUyxZQUFZLFNBQVMsT0FBTyxJQUFJLFNBQVMsTUFBTTtBQUN0RCxZQUFJLE9BQU8sT0FBTyxZQUFZO0FBQzVCLGdCQUFNLElBQUksVUFBVSxpQ0FBaUM7QUFBQSxRQUN2RDtBQUVBLFlBQUksV0FBVyxJQUFJLEdBQUcsSUFBSSxXQUFXLFNBQVMsSUFBSSxHQUM5QyxNQUFNLFNBQVMsU0FBUyxRQUFRO0FBRXBDLFlBQUksQ0FBQyxRQUFRLFFBQVEsR0FBRyxFQUFHLFNBQVEsUUFBUSxHQUFHLElBQUksVUFBVSxRQUFRO0FBQUEsaUJBQzNELENBQUMsUUFBUSxRQUFRLEdBQUcsRUFBRSxHQUFJLFNBQVEsUUFBUSxHQUFHLEVBQUUsS0FBSyxRQUFRO0FBQUEsWUFDaEUsU0FBUSxRQUFRLEdBQUcsSUFBSSxDQUFDLFFBQVEsUUFBUSxHQUFHLEdBQUcsUUFBUTtBQUUzRCxlQUFPO0FBQUEsTUFDVDtBQVNBLGVBQVMsV0FBVyxTQUFTLEtBQUs7QUFDaEMsWUFBSSxFQUFFLFFBQVEsaUJBQWlCLEVBQUcsU0FBUSxVQUFVLElBQUksT0FBTztBQUFBLFlBQzFELFFBQU8sUUFBUSxRQUFRLEdBQUc7QUFBQSxNQUNqQztBQVNBLGVBQVNBLGdCQUFlO0FBQ3RCLGFBQUssVUFBVSxJQUFJLE9BQU87QUFDMUIsYUFBSyxlQUFlO0FBQUEsTUFDdEI7QUFTQSxNQUFBQSxjQUFhLFVBQVUsYUFBYSxTQUFTLGFBQWE7QUFDeEQsWUFBSSxRQUFRLENBQUMsR0FDVCxRQUNBO0FBRUosWUFBSSxLQUFLLGlCQUFpQixFQUFHLFFBQU87QUFFcEMsYUFBSyxRQUFTLFNBQVMsS0FBSyxTQUFVO0FBQ3BDLGNBQUksSUFBSSxLQUFLLFFBQVEsSUFBSSxFQUFHLE9BQU0sS0FBSyxTQUFTLEtBQUssTUFBTSxDQUFDLElBQUksSUFBSTtBQUFBLFFBQ3RFO0FBRUEsWUFBSSxPQUFPLHVCQUF1QjtBQUNoQyxpQkFBTyxNQUFNLE9BQU8sT0FBTyxzQkFBc0IsTUFBTSxDQUFDO0FBQUEsUUFDMUQ7QUFFQSxlQUFPO0FBQUEsTUFDVDtBQVNBLE1BQUFBLGNBQWEsVUFBVSxZQUFZLFNBQVMsVUFBVSxPQUFPO0FBQzNELFlBQUksTUFBTSxTQUFTLFNBQVMsUUFBUSxPQUNoQyxXQUFXLEtBQUssUUFBUSxHQUFHO0FBRS9CLFlBQUksQ0FBQyxTQUFVLFFBQU8sQ0FBQztBQUN2QixZQUFJLFNBQVMsR0FBSSxRQUFPLENBQUMsU0FBUyxFQUFFO0FBRXBDLGlCQUFTLElBQUksR0FBRyxJQUFJLFNBQVMsUUFBUSxLQUFLLElBQUksTUFBTSxDQUFDLEdBQUcsSUFBSSxHQUFHLEtBQUs7QUFDbEUsYUFBRyxDQUFDLElBQUksU0FBUyxDQUFDLEVBQUU7QUFBQSxRQUN0QjtBQUVBLGVBQU87QUFBQSxNQUNUO0FBU0EsTUFBQUEsY0FBYSxVQUFVLGdCQUFnQixTQUFTLGNBQWMsT0FBTztBQUNuRSxZQUFJLE1BQU0sU0FBUyxTQUFTLFFBQVEsT0FDaEMsWUFBWSxLQUFLLFFBQVEsR0FBRztBQUVoQyxZQUFJLENBQUMsVUFBVyxRQUFPO0FBQ3ZCLFlBQUksVUFBVSxHQUFJLFFBQU87QUFDekIsZUFBTyxVQUFVO0FBQUEsTUFDbkI7QUFTQSxNQUFBQSxjQUFhLFVBQVUsT0FBTyxTQUFTLEtBQUssT0FBTyxJQUFJLElBQUksSUFBSSxJQUFJLElBQUk7QUFDckUsWUFBSSxNQUFNLFNBQVMsU0FBUyxRQUFRO0FBRXBDLFlBQUksQ0FBQyxLQUFLLFFBQVEsR0FBRyxFQUFHLFFBQU87QUFFL0IsWUFBSSxZQUFZLEtBQUssUUFBUSxHQUFHLEdBQzVCLE1BQU0sVUFBVSxRQUNoQixNQUNBO0FBRUosWUFBSSxVQUFVLElBQUk7QUFDaEIsY0FBSSxVQUFVLEtBQU0sTUFBSyxlQUFlLE9BQU8sVUFBVSxJQUFJLFFBQVcsSUFBSTtBQUU1RSxrQkFBUSxLQUFLO0FBQUEsWUFDWCxLQUFLO0FBQUcscUJBQU8sVUFBVSxHQUFHLEtBQUssVUFBVSxPQUFPLEdBQUc7QUFBQSxZQUNyRCxLQUFLO0FBQUcscUJBQU8sVUFBVSxHQUFHLEtBQUssVUFBVSxTQUFTLEVBQUUsR0FBRztBQUFBLFlBQ3pELEtBQUs7QUFBRyxxQkFBTyxVQUFVLEdBQUcsS0FBSyxVQUFVLFNBQVMsSUFBSSxFQUFFLEdBQUc7QUFBQSxZQUM3RCxLQUFLO0FBQUcscUJBQU8sVUFBVSxHQUFHLEtBQUssVUFBVSxTQUFTLElBQUksSUFBSSxFQUFFLEdBQUc7QUFBQSxZQUNqRSxLQUFLO0FBQUcscUJBQU8sVUFBVSxHQUFHLEtBQUssVUFBVSxTQUFTLElBQUksSUFBSSxJQUFJLEVBQUUsR0FBRztBQUFBLFlBQ3JFLEtBQUs7QUFBRyxxQkFBTyxVQUFVLEdBQUcsS0FBSyxVQUFVLFNBQVMsSUFBSSxJQUFJLElBQUksSUFBSSxFQUFFLEdBQUc7QUFBQSxVQUMzRTtBQUVBLGVBQUssSUFBSSxHQUFHLE9BQU8sSUFBSSxNQUFNLE1BQUssQ0FBQyxHQUFHLElBQUksS0FBSyxLQUFLO0FBQ2xELGlCQUFLLElBQUksQ0FBQyxJQUFJLFVBQVUsQ0FBQztBQUFBLFVBQzNCO0FBRUEsb0JBQVUsR0FBRyxNQUFNLFVBQVUsU0FBUyxJQUFJO0FBQUEsUUFDNUMsT0FBTztBQUNMLGNBQUksU0FBUyxVQUFVLFFBQ25CO0FBRUosZUFBSyxJQUFJLEdBQUcsSUFBSSxRQUFRLEtBQUs7QUFDM0IsZ0JBQUksVUFBVSxDQUFDLEVBQUUsS0FBTSxNQUFLLGVBQWUsT0FBTyxVQUFVLENBQUMsRUFBRSxJQUFJLFFBQVcsSUFBSTtBQUVsRixvQkFBUSxLQUFLO0FBQUEsY0FDWCxLQUFLO0FBQUcsMEJBQVUsQ0FBQyxFQUFFLEdBQUcsS0FBSyxVQUFVLENBQUMsRUFBRSxPQUFPO0FBQUc7QUFBQSxjQUNwRCxLQUFLO0FBQUcsMEJBQVUsQ0FBQyxFQUFFLEdBQUcsS0FBSyxVQUFVLENBQUMsRUFBRSxTQUFTLEVBQUU7QUFBRztBQUFBLGNBQ3hELEtBQUs7QUFBRywwQkFBVSxDQUFDLEVBQUUsR0FBRyxLQUFLLFVBQVUsQ0FBQyxFQUFFLFNBQVMsSUFBSSxFQUFFO0FBQUc7QUFBQSxjQUM1RCxLQUFLO0FBQUcsMEJBQVUsQ0FBQyxFQUFFLEdBQUcsS0FBSyxVQUFVLENBQUMsRUFBRSxTQUFTLElBQUksSUFBSSxFQUFFO0FBQUc7QUFBQSxjQUNoRTtBQUNFLG9CQUFJLENBQUMsS0FBTSxNQUFLLElBQUksR0FBRyxPQUFPLElBQUksTUFBTSxNQUFLLENBQUMsR0FBRyxJQUFJLEtBQUssS0FBSztBQUM3RCx1QkFBSyxJQUFJLENBQUMsSUFBSSxVQUFVLENBQUM7QUFBQSxnQkFDM0I7QUFFQSwwQkFBVSxDQUFDLEVBQUUsR0FBRyxNQUFNLFVBQVUsQ0FBQyxFQUFFLFNBQVMsSUFBSTtBQUFBLFlBQ3BEO0FBQUEsVUFDRjtBQUFBLFFBQ0Y7QUFFQSxlQUFPO0FBQUEsTUFDVDtBQVdBLE1BQUFBLGNBQWEsVUFBVSxLQUFLLFNBQVMsR0FBRyxPQUFPLElBQUksU0FBUztBQUMxRCxlQUFPLFlBQVksTUFBTSxPQUFPLElBQUksU0FBUyxLQUFLO0FBQUEsTUFDcEQ7QUFXQSxNQUFBQSxjQUFhLFVBQVUsT0FBTyxTQUFTLEtBQUssT0FBTyxJQUFJLFNBQVM7QUFDOUQsZUFBTyxZQUFZLE1BQU0sT0FBTyxJQUFJLFNBQVMsSUFBSTtBQUFBLE1BQ25EO0FBWUEsTUFBQUEsY0FBYSxVQUFVLGlCQUFpQixTQUFTLGVBQWUsT0FBTyxJQUFJLFNBQVMsTUFBTTtBQUN4RixZQUFJLE1BQU0sU0FBUyxTQUFTLFFBQVE7QUFFcEMsWUFBSSxDQUFDLEtBQUssUUFBUSxHQUFHLEVBQUcsUUFBTztBQUMvQixZQUFJLENBQUMsSUFBSTtBQUNQLHFCQUFXLE1BQU0sR0FBRztBQUNwQixpQkFBTztBQUFBLFFBQ1Q7QUFFQSxZQUFJLFlBQVksS0FBSyxRQUFRLEdBQUc7QUFFaEMsWUFBSSxVQUFVLElBQUk7QUFDaEIsY0FDRSxVQUFVLE9BQU8sT0FDaEIsQ0FBQyxRQUFRLFVBQVUsVUFDbkIsQ0FBQyxXQUFXLFVBQVUsWUFBWSxVQUNuQztBQUNBLHVCQUFXLE1BQU0sR0FBRztBQUFBLFVBQ3RCO0FBQUEsUUFDRixPQUFPO0FBQ0wsbUJBQVMsSUFBSSxHQUFHLFNBQVMsQ0FBQyxHQUFHLFNBQVMsVUFBVSxRQUFRLElBQUksUUFBUSxLQUFLO0FBQ3ZFLGdCQUNFLFVBQVUsQ0FBQyxFQUFFLE9BQU8sTUFDbkIsUUFBUSxDQUFDLFVBQVUsQ0FBQyxFQUFFLFFBQ3RCLFdBQVcsVUFBVSxDQUFDLEVBQUUsWUFBWSxTQUNyQztBQUNBLHFCQUFPLEtBQUssVUFBVSxDQUFDLENBQUM7QUFBQSxZQUMxQjtBQUFBLFVBQ0Y7QUFLQSxjQUFJLE9BQU8sT0FBUSxNQUFLLFFBQVEsR0FBRyxJQUFJLE9BQU8sV0FBVyxJQUFJLE9BQU8sQ0FBQyxJQUFJO0FBQUEsY0FDcEUsWUFBVyxNQUFNLEdBQUc7QUFBQSxRQUMzQjtBQUVBLGVBQU87QUFBQSxNQUNUO0FBU0EsTUFBQUEsY0FBYSxVQUFVLHFCQUFxQixTQUFTLG1CQUFtQixPQUFPO0FBQzdFLFlBQUk7QUFFSixZQUFJLE9BQU87QUFDVCxnQkFBTSxTQUFTLFNBQVMsUUFBUTtBQUNoQyxjQUFJLEtBQUssUUFBUSxHQUFHLEVBQUcsWUFBVyxNQUFNLEdBQUc7QUFBQSxRQUM3QyxPQUFPO0FBQ0wsZUFBSyxVQUFVLElBQUksT0FBTztBQUMxQixlQUFLLGVBQWU7QUFBQSxRQUN0QjtBQUVBLGVBQU87QUFBQSxNQUNUO0FBS0EsTUFBQUEsY0FBYSxVQUFVLE1BQU1BLGNBQWEsVUFBVTtBQUNwRCxNQUFBQSxjQUFhLFVBQVUsY0FBY0EsY0FBYSxVQUFVO0FBSzVELE1BQUFBLGNBQWEsV0FBVztBQUt4QixNQUFBQSxjQUFhLGVBQWVBO0FBSzVCLFVBQUksZ0JBQWdCLE9BQU8sUUFBUTtBQUNqQyxlQUFPLFVBQVVBO0FBQUEsTUFDbkI7QUFBQTtBQUFBOzs7QUMvVUEsTUFBQUMsaUJBQW1COzs7QUM0RG5CLE1BQU0sMEJBQTBCO0FBR2hDLE1BQU0sbUJBQW1CLG9CQUFJLFFBQTJCO0FBRXhELFdBQVMsZ0JBQThDO0FBQ3JELFdBQVEsV0FBK0M7QUFBQSxFQUN6RDtBQUVBLFdBQVMsZ0JBQ1AsU0FDQSxJQUNZO0FBQ1osUUFBSSxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDakMsYUFBTyxRQUFRLE9BQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsSUFDM0Q7QUFDQSxXQUFPLElBQUksUUFBVyxDQUFDLFNBQVMsV0FBVztBQUN6QyxVQUFJLFVBQVU7QUFDZCxZQUFNLFFBQVEsV0FBVyxNQUFNO0FBQzdCLFlBQUksUUFBUztBQUNiLGtCQUFVO0FBQ1YseUJBQWlCLElBQUksT0FBTztBQUM1QixnQkFBUTtBQUFBLFVBQ047QUFBQSxRQUNGO0FBQ0EsZUFBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxNQUM1QyxHQUFHLHVCQUF1QjtBQUUxQixjQUFRLFFBQVEsRUFDYixLQUFLLEVBQUUsRUFDUDtBQUFBLFFBQ0MsQ0FBQyxVQUFVO0FBQ1QsdUJBQWEsS0FBSztBQUNsQixjQUFJLENBQUMsU0FBUztBQUNaLHNCQUFVO0FBQ1Ysb0JBQVEsS0FBSztBQUFBLFVBQ2Y7QUFBQSxRQUNGO0FBQUEsUUFDQSxDQUFDLFFBQVE7QUFDUCx1QkFBYSxLQUFLO0FBQ2xCLGNBQUksQ0FBQyxTQUFTO0FBQ1osc0JBQVU7QUFDVixtQkFBTyxHQUFHO0FBQUEsVUFDWjtBQUFBLFFBQ0Y7QUFBQSxNQUNGO0FBQUEsSUFDSixDQUFDO0FBQUEsRUFDSDtBQUVBLFdBQVMsaUJBQW9CLEtBQWEsY0FBb0I7QUFDNUQsUUFBSTtBQUNGLFlBQU0sTUFBTSxXQUFXLGNBQWMsUUFBUSxHQUFHO0FBQ2hELFVBQUksUUFBUSxRQUFRLFFBQVEsT0FBVyxRQUFPO0FBQzlDLGFBQU8sS0FBSyxNQUFNLEdBQUc7QUFBQSxJQUN2QixRQUFRO0FBQ04sYUFBTztBQUFBLElBQ1Q7QUFBQSxFQUNGO0FBRUEsV0FBUyxrQkFBa0IsS0FBYSxPQUFzQjtBQUM1RCxRQUFJO0FBQ0YsVUFBSSxVQUFVLFFBQVc7QUFDdkIsbUJBQVcsY0FBYyxXQUFXLEdBQUc7QUFDdkM7QUFBQSxNQUNGO0FBQ0EsWUFBTSxhQUFhLEtBQUssVUFBVSxLQUFLO0FBQ3ZDLFVBQUksZUFBZSxRQUFXO0FBQzVCLG1CQUFXLGNBQWMsUUFBUSxLQUFLLFVBQVU7QUFBQSxNQUNsRDtBQUFBLElBQ0YsUUFBUTtBQUFBLElBRVI7QUFBQSxFQUNGO0FBTUEsaUJBQXNCLFVBQWEsS0FBYSxjQUE2QjtBQUMzRSxVQUFNLFVBQVUsY0FBYyxHQUFHO0FBQ2pDLFFBQUksU0FBUyxLQUFLO0FBQ2hCLFVBQUk7QUFDRixjQUFNLFFBQVEsTUFBTTtBQUFBLFVBQWdCO0FBQUEsVUFBUyxNQUMzQyxRQUFRLElBQU8sS0FBSyxZQUFZO0FBQUEsUUFDbEM7QUFDQSxlQUFPLFVBQVUsUUFBUSxVQUFVLFNBQVksZUFBZTtBQUFBLE1BQ2hFLFFBQVE7QUFBQSxNQUVSO0FBQUEsSUFDRjtBQUNBLFdBQU8saUJBQWlCLEtBQUssWUFBWTtBQUFBLEVBQzNDO0FBTUEsaUJBQXNCLFVBQWEsS0FBYSxPQUFzQjtBQUNwRSxVQUFNLFVBQVUsY0FBYyxHQUFHO0FBQ2pDLFFBQUksU0FBUyxLQUFLO0FBQ2hCLFVBQUk7QUFDRixlQUFPLE1BQU0sZ0JBQWdCLFNBQVMsTUFBTSxRQUFRLElBQUksS0FBSyxLQUFLLENBQUM7QUFBQSxNQUNyRSxRQUFRO0FBQUEsTUFFUjtBQUFBLElBQ0Y7QUFDQSxzQkFBa0IsS0FBSyxLQUFLO0FBQzVCLFdBQU87QUFBQSxFQUNUO0FBb0JBLFdBQVMsNkJBQ1AsTUFDQSxTQUNNO0FBQ04sUUFBSSxTQUFTLFVBQWEsU0FBUyxLQUFNO0FBQ3pDLFFBQUksUUFBUSxLQUFLO0FBQ2Ysd0JBQWtCLFFBQVEsS0FBSyxJQUFJO0FBQUEsSUFDckMsV0FBVyxPQUFPLFNBQVMsWUFBWSxDQUFDLE1BQU0sUUFBUSxJQUFJLEdBQUc7QUFDM0QsaUJBQVcsQ0FBQyxHQUFHLENBQUMsS0FBSyxPQUFPLFFBQVEsSUFBK0IsR0FBRztBQUNwRSxZQUFJLE1BQU0sT0FBVyxtQkFBa0IsR0FBRyxDQUFDO0FBQUEsTUFDN0M7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUVBLGlCQUFlLHNCQUNiLE1BQ0EsU0FDZTtBQUNmLFFBQUksU0FBUyxVQUFhLFNBQVMsS0FBTTtBQUN6QyxRQUFJLFFBQVEsS0FBSztBQUNmLFlBQU0sVUFBVSxRQUFRLEtBQUssSUFBSTtBQUFBLElBQ25DLFdBQVcsT0FBTyxTQUFTLFlBQVksQ0FBQyxNQUFNLFFBQVEsSUFBSSxHQUFHO0FBQzNELFlBQU0sUUFBUTtBQUFBLFFBQ1osT0FBTyxRQUFRLElBQStCLEVBQzNDLE9BQU8sQ0FBQyxDQUFDLEVBQUUsQ0FBQyxNQUFNLE1BQU0sTUFBUyxFQUNqQyxJQUFJLENBQUMsQ0FBQyxHQUFHLENBQUMsTUFBTSxVQUFVLEdBQUcsQ0FBQyxDQUFDO0FBQUEsTUFDcEM7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQU9PLFdBQVMsaUJBQ2QsVUFDQSxVQUEyQixDQUFDLEdBQ2hCO0FBQ1osVUFBTSxVQUFVLGNBQWMsR0FBRztBQUNqQyxRQUFJLFNBQVMsY0FBYyxDQUFDLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUN6RCxhQUFPLFFBQVEsV0FBVyxPQUFPLFdBQVc7QUFDMUMsY0FBTSxPQUFPLE1BQU0sU0FBUyxNQUFNO0FBQ2xDLFlBQUksaUJBQWlCLElBQUksT0FBTyxHQUFHO0FBQ2pDLGdCQUFNLHNCQUFzQixNQUFNLE9BQU87QUFDekMsaUJBQU87QUFBQSxRQUNUO0FBSUEscUNBQTZCLE1BQU0sT0FBTztBQUMxQyxlQUFPO0FBQUEsTUFDVCxHQUFHLE9BQU87QUFBQSxJQUNaO0FBRUEsUUFBSSxXQUFXO0FBQ2YsVUFBTSxNQUFNLE9BQU8sV0FBbUI7QUFDcEMsVUFBSSxTQUFVO0FBQ2QsVUFBSTtBQUNGLGNBQU0sT0FBTyxNQUFNLFNBQVMsTUFBTTtBQUNsQyxjQUFNLHNCQUFzQixNQUFNLE9BQU87QUFBQSxNQUMzQyxTQUFTLE9BQU87QUFDZCxnQkFBUSxNQUFNLHdCQUF3QixLQUFLO0FBQUEsTUFDN0M7QUFBQSxJQUNGO0FBRUEsVUFBTSxRQUFRLElBQUksZ0JBQWdCO0FBQ2xDLFVBQU0sZUFBZSxFQUFDLFFBQVEsTUFBTSxPQUFNO0FBQzFDLFVBQU0sTUFBTyxXQUFxQztBQUNsRCxVQUFNLE1BQU8sV0FBaUM7QUFDOUMsU0FBSztBQUFBLE1BQ0g7QUFBQSxNQUNBLE1BQU07QUFDSixZQUFJLEtBQUssb0JBQW9CLFNBQVUsTUFBSyxJQUFJLGtCQUFrQjtBQUFBLE1BQ3BFO0FBQUEsTUFDQTtBQUFBLElBQ0Y7QUFDQSxTQUFLLGlCQUFpQixZQUFZLE1BQU0sS0FBSyxJQUFJLFVBQVUsR0FBRyxZQUFZO0FBRTFFLFVBQU0sY0FBYyxRQUFRLGNBQWM7QUFDMUMsUUFBSSxRQUErQztBQUNuRCxRQUFJLE9BQU8sU0FBUyxXQUFXLEtBQUssY0FBYyxHQUFHO0FBQ25ELFlBQU0sWUFBWSxLQUFLLElBQUksS0FBTSxXQUFXO0FBQzVDLGNBQVEsWUFBWSxNQUFNLEtBQUssSUFBSSxVQUFVLEdBQUcsU0FBUztBQUFBLElBQzNEO0FBRUEsV0FBTyxNQUFNO0FBQ1gsaUJBQVc7QUFDWCxZQUFNLE1BQU07QUFDWixVQUFJLFVBQVUsS0FBTSxlQUFjLEtBQUs7QUFBQSxJQUN6QztBQUFBLEVBQ0Y7OztBQ3ZNQSxXQUFTLFFBQVEsR0FBbUI7QUFDbEMsV0FBTyxPQUFPLFNBQVMsQ0FBQyxJQUFJLEtBQUssSUFBSSxHQUFHLEtBQUssSUFBSSxHQUFHLENBQUMsQ0FBQyxJQUFJO0FBQUEsRUFDNUQ7QUFFQSxpQkFBZSxjQUFjLEtBQXNDO0FBQ2pFLFVBQU0sTUFBTSxNQUFNLFVBQTBCLEtBQUssSUFBSTtBQUNyRCxXQUFPLE9BQU8sUUFBUSxZQUFZLE1BQU07QUFBQSxFQUMxQztBQUVBLFdBQVMsZUFBZSxLQUFhLE9BQXNCO0FBQ3pELFNBQUssVUFBVSxLQUFLLEtBQUs7QUFBQSxFQUMzQjtBQUdPLFdBQVMsWUFBWSxVQUF3QixDQUFDLEdBQWlCO0FBQ3BFLFFBQUksWUFBWSxRQUFRLFFBQVEsYUFBYSxHQUFHO0FBQ2hELFFBQUksWUFBWSxRQUFRLFFBQVEsYUFBYSxHQUFHO0FBQ2hELFFBQUksUUFBUSxRQUFRLFFBQVEsU0FBUyxLQUFLO0FBQzFDLFVBQU0saUJBQWlCLFFBQVE7QUFDL0IsVUFBTSxxQkFBcUIsS0FBSyxJQUFJLEdBQUcsUUFBUSxzQkFBc0IsRUFBRTtBQUN2RSxVQUFNLE1BQU0sUUFBUSxRQUFRLE1BQU0sWUFBWSxJQUFJO0FBRWxELFFBQUksTUFBMkI7QUFDL0IsUUFBSSxhQUE4QjtBQUNsQyxRQUFJLFVBQTJCO0FBQy9CLFFBQUksVUFBMkI7QUFDL0IsUUFBSSxXQUFXO0FBQ2YsUUFBSSxvQkFBb0I7QUFFeEIsVUFBTSxXQUFXLG9CQUFJLElBQXlCO0FBQzlDLFVBQU0sVUFBVSxvQkFBSSxJQUF5QjtBQUM3QyxVQUFNLGVBQWUsb0JBQUksSUFBMkI7QUFDcEQsVUFBTSxpQkFBaUIsb0JBQUksSUFBWTtBQUN2QyxVQUFNLGlCQUFpQixvQkFBSSxJQUF5QztBQUNwRSxVQUFNLFlBQVksb0JBQUksSUFBb0I7QUFFMUMsUUFBSSxhQUlPO0FBQ1gsUUFBSSxhQUF5RDtBQUM3RCxRQUFJLGdCQUErQjtBQUNuQyxRQUFJLGdCQUFnQjtBQUVwQixRQUFJLGdCQUFnQjtBQUNsQixXQUFLLGNBQWMsY0FBYyxFQUFFLEtBQUssQ0FBQyxVQUFVO0FBQ2pELFlBQUksQ0FBQyxZQUFZLENBQUMscUJBQXFCLFVBQVUsTUFBTTtBQUNyRCxrQkFBUTtBQUNSLG9CQUFVO0FBQUEsUUFDWjtBQUFBLE1BQ0YsQ0FBQztBQUFBLElBQ0g7QUFFQSxhQUFTLFlBQWtCO0FBQ3pCLFVBQUksV0FBWSxZQUFXLEtBQUssUUFBUSxRQUFRLElBQUk7QUFDcEQsVUFBSSxRQUFTLFNBQVEsS0FBSyxRQUFRO0FBQ2xDLFVBQUksUUFBUyxTQUFRLEtBQUssUUFBUTtBQUFBLElBQ3BDO0FBRUEsYUFBUyxnQkFBcUM7QUFDNUMsVUFBSSxTQUFVLFFBQU87QUFDckIsVUFBSSxJQUFLLFFBQU87QUFDaEIsWUFBTSxPQUNKLFFBQVEsa0JBQ1AsTUFBTTtBQUNMLGNBQU0sV0FDSixXQUFXLGdCQUNWLFdBQ0U7QUFDTCxZQUFJLENBQUMsU0FBVSxPQUFNLElBQUksTUFBTSwwQkFBMEI7QUFDekQsZUFBTyxJQUFJLFNBQVM7QUFBQSxNQUN0QjtBQUNGLFVBQUk7QUFDRixjQUFNLEtBQUs7QUFDWCxxQkFBYSxJQUFJLFdBQVc7QUFDNUIsa0JBQVUsSUFBSSxXQUFXO0FBQ3pCLGtCQUFVLElBQUksV0FBVztBQUN6QixnQkFBUSxRQUFRLFVBQVU7QUFDMUIsZ0JBQVEsUUFBUSxVQUFVO0FBQzFCLG1CQUFXLFFBQVEsSUFBSSxXQUFXO0FBQ2xDLGtCQUFVO0FBQ1YsZUFBTztBQUFBLE1BQ1QsUUFBUTtBQUNOLGNBQU07QUFDTixlQUFPO0FBQUEsTUFDVDtBQUFBLElBQ0Y7QUFFQSxtQkFBZSxXQUFXLEtBQWdEO0FBQ3hFLFVBQUk7QUFFRixjQUFNLE1BQU0sTUFBTSxNQUFNLE9BQU8sR0FBRyxDQUFDO0FBQ25DLFlBQUksQ0FBQyxJQUFJLEdBQUksUUFBTztBQUNwQixlQUFPLE1BQU0sSUFBSSxZQUFZO0FBQUEsTUFDL0IsUUFBUTtBQUNOLGVBQU87QUFBQSxNQUNUO0FBQUEsSUFDRjtBQUVBLG1CQUFlLGNBQWMsVUFBK0M7QUFDMUUsVUFBSSxTQUFVLFFBQU87QUFDckIsWUFBTSxTQUFTLFFBQVEsSUFBSSxRQUFRO0FBQ25DLFVBQUksT0FBUSxRQUFPO0FBQ25CLFlBQU0sV0FBVyxlQUFlLElBQUksUUFBUTtBQUM1QyxVQUFJLFNBQVUsUUFBTztBQUVyQixZQUFNLFFBQVEsWUFBWTtBQUN4QixZQUFJO0FBQ0YsZ0JBQU0sY0FBYyxhQUFhLElBQUksUUFBUTtBQUM3QyxjQUFJLGFBQWE7QUFDZixrQkFBTTtBQUNOLGdCQUFJLFNBQVUsUUFBTztBQUNyQixrQkFBTSxZQUFZLFFBQVEsSUFBSSxRQUFRO0FBQ3RDLGdCQUFJLFVBQVcsUUFBTztBQUFBLFVBQ3hCO0FBQ0EsZ0JBQU0sV0FBVyxjQUFjO0FBQy9CLGNBQUksQ0FBQyxTQUFVLFFBQU87QUFDdEIsY0FBSSxRQUFRLFNBQVMsSUFBSSxRQUFRO0FBQ2pDLGNBQUksQ0FBQyxPQUFPO0FBQ1YsZ0JBQUksZUFBZSxJQUFJLFFBQVEsRUFBRyxRQUFPO0FBQ3pDLGtCQUFNLFVBQVUsTUFBTSxXQUFXLFFBQVE7QUFDekMsZ0JBQUksQ0FBQyxXQUFXLFNBQVUsUUFBTztBQUNqQyxvQkFBUTtBQUFBLFVBQ1Y7QUFFQSxnQkFBTSxNQUFNLE1BQU0sU0FBUyxnQkFBZ0IsTUFBTSxNQUFNLENBQUMsQ0FBQztBQUN6RCxjQUFJLFNBQVUsUUFBTztBQUNyQixtQkFBUyxPQUFPLFFBQVE7QUFDeEIsa0JBQVEsSUFBSSxVQUFVLEdBQUc7QUFDekIsaUJBQU87QUFBQSxRQUNULFFBQVE7QUFDTixtQkFBUyxPQUFPLFFBQVE7QUFDeEIsaUJBQU87QUFBQSxRQUNULFVBQUU7QUFDQSx5QkFBZSxPQUFPLFFBQVE7QUFBQSxRQUNoQztBQUFBLE1BQ0YsR0FBRztBQUNILHFCQUFlLElBQUksVUFBVSxJQUFJO0FBQ2pDLGFBQU87QUFBQSxJQUNUO0FBRUEsYUFBUyxRQUFRLFNBQVMsR0FBUztBQUNqQztBQUNBLG1CQUFhO0FBQ2Isc0JBQWdCO0FBQ2hCLFVBQUksQ0FBQyxXQUFZO0FBQ2pCLFlBQU0sU0FBUztBQUNmLG1CQUFhO0FBQ2IsVUFBSTtBQUNGLFlBQUksU0FBUyxLQUFLLE9BQU8sT0FBTyxLQUFLLEtBQUsseUJBQXlCO0FBQ2pFLGdCQUFNLElBQUksSUFBSTtBQUNkLGlCQUFPLEtBQUssS0FBSyx3QkFBd0IsQ0FBQztBQUMxQyxpQkFBTyxLQUFLLEtBQUssaUJBQWlCLE9BQU8sS0FBSyxLQUFLLE9BQU8sQ0FBQztBQUMzRCxpQkFBTyxLQUFLLEtBQUssd0JBQXdCLEdBQUcsSUFBSSxTQUFTLEdBQUk7QUFDN0QsaUJBQU8sT0FBTyxLQUFLLElBQUksU0FBUyxHQUFJO0FBQUEsUUFDdEMsT0FBTztBQUNMLGlCQUFPLE9BQU8sS0FBSztBQUFBLFFBQ3JCO0FBQUEsTUFDRixRQUFRO0FBQUEsTUFFUjtBQUFBLElBQ0Y7QUFFQSxhQUFTLFlBQVksS0FBYSxNQUFzQixLQUFtQjtBQUN6RSxzQkFBZ0I7QUFDaEIsV0FBSyxjQUFjLEdBQUcsRUFBRSxLQUFLLENBQUMsV0FBVztBQUN2QyxZQUFJLFFBQVEsaUJBQWlCLGtCQUFrQixLQUFLO0FBQ2xELDBCQUFnQjtBQUFBLFFBQ2xCO0FBQ0EsWUFBSSxZQUFZLFFBQVEsaUJBQWlCLENBQUMsVUFBVSxDQUFDLE9BQU8sQ0FBQyxTQUFTO0FBQ3BFO0FBQUEsUUFDRjtBQUNBLFlBQUksSUFBSSxVQUFVLGFBQWE7QUFDN0IsdUJBQWEsRUFBQyxLQUFLLEtBQUk7QUFDdkI7QUFBQSxRQUNGO0FBQ0EsY0FBTSxTQUFTLElBQUksbUJBQW1CO0FBQ3RDLGNBQU0sT0FBTyxJQUFJLFdBQVc7QUFDNUIsY0FBTSxZQUFZLFFBQVEsS0FBSyxVQUFVLENBQUM7QUFDMUMsZUFBTyxTQUFTO0FBQ2hCLGVBQU8sT0FBTyxLQUFLLFFBQVE7QUFDM0IsZUFBTyxRQUFRLElBQUk7QUFDbkIsYUFBSyxRQUFRLE9BQU87QUFDcEIsY0FBTSxTQUFTLEtBQUssSUFBSSxHQUFHLEtBQUssVUFBVSxDQUFDO0FBQzNDLFlBQUksU0FBUyxLQUFLLEtBQUssS0FBSyx5QkFBeUI7QUFDbkQsZ0JBQU0sSUFBSSxJQUFJO0FBQ2QsZUFBSyxLQUFLLGlCQUFpQixHQUFHLENBQUM7QUFDL0IsZUFBSyxLQUFLLHdCQUF3QixXQUFXLElBQUksU0FBUyxHQUFJO0FBQUEsUUFDaEUsT0FBTztBQUNMLGVBQUssS0FBSyxRQUFRO0FBQUEsUUFDcEI7QUFDQSxlQUFPLFVBQVUsTUFBTTtBQUNyQixjQUFJLFlBQVksV0FBVyxRQUFRO0FBQ2pDLHlCQUFhO0FBQUEsVUFDZjtBQUFBLFFBQ0Y7QUFDQSxlQUFPLE1BQU07QUFDYixxQkFBYSxFQUFDLEtBQUssUUFBUSxLQUFJO0FBQUEsTUFDakMsQ0FBQztBQUFBLElBQ0g7QUFFQSxhQUFTLFFBQVEsVUFBa0IsT0FBdUIsQ0FBQyxHQUFTO0FBQ2xFLFVBQUksU0FBVTtBQUNkLFVBQUksWUFBWSxRQUFRLFlBQVksa0JBQWtCLFNBQVU7QUFDaEUsY0FBUSxLQUFLLFVBQVUsQ0FBQztBQUN4QixZQUFNLE1BQU0sRUFBRTtBQUNkLFlBQU0sV0FBVyxjQUFjO0FBQy9CLFVBQUksQ0FBQyxZQUFZLFNBQVMsVUFBVSxhQUFhO0FBQy9DLHFCQUFhLEVBQUMsS0FBSyxVQUFVLEtBQUk7QUFDakM7QUFBQSxNQUNGO0FBQ0Esa0JBQVksVUFBVSxNQUFNLEdBQUc7QUFBQSxJQUNqQztBQUVBLG1CQUFlLFNBQXdCO0FBQ3JDLFVBQUksU0FBVTtBQUNkLFlBQU0sV0FBVyxjQUFjO0FBQy9CLFVBQUksQ0FBQyxTQUFVO0FBQ2YsVUFBSSxTQUFTLFVBQVUsYUFBYTtBQUNsQyxZQUFJO0FBQ0YsZ0JBQU0sU0FBUyxPQUFPO0FBQUEsUUFDeEIsUUFBUTtBQUNOO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFDQSxVQUFJLFNBQVMsVUFBVSxXQUFXO0FBQ2hDLGNBQU0sTUFBTTtBQUNaLFlBQUksY0FBYyxDQUFDLFVBQVU7QUFDM0IsZ0JBQU0sRUFBQyxLQUFLLEtBQUksSUFBSTtBQUNwQix1QkFBYTtBQUNiLHNCQUFZLEtBQUssTUFBTSxhQUFhO0FBQUEsUUFDdEM7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUVBLFVBQU0sUUFBUSxJQUFJLGdCQUFnQjtBQUNsQyxVQUFNLE1BQU8sV0FBaUM7QUFDOUMsUUFBSSxLQUFLLGtCQUFrQjtBQUN6QixZQUFNLFlBQVksTUFBTTtBQUN0QixhQUFLLE9BQU87QUFBQSxNQUNkO0FBQ0EsVUFBSSxpQkFBaUIsZUFBZSxXQUFXLEVBQUMsUUFBUSxNQUFNLE9BQU0sQ0FBQztBQUNyRSxVQUFJLGlCQUFpQixXQUFXLFdBQVcsRUFBQyxRQUFRLE1BQU0sT0FBTSxDQUFDO0FBQUEsSUFDbkU7QUFFQSxXQUFPO0FBQUEsTUFDTCxJQUFJLFVBQVU7QUFDWixlQUFPO0FBQUEsTUFDVDtBQUFBLE1BQ0EsSUFBSSxVQUFVO0FBQ1osZUFBTztBQUFBLE1BQ1Q7QUFBQSxNQUNBLElBQUksVUFBVTtBQUNaLGVBQU87QUFBQSxNQUNUO0FBQUEsTUFDQTtBQUFBLE1BQ0EsTUFBTSxLQUFLLFFBQVE7QUFDakIsWUFBSSxTQUFVLFFBQU8sRUFBQyxRQUFRLENBQUMsR0FBRyxRQUFRLE9BQU8sS0FBSyxNQUFNLEVBQUM7QUFDN0QsY0FBTSxTQUFtQixDQUFDO0FBQzFCLGNBQU0sU0FBbUIsQ0FBQztBQUMxQixjQUFNLFFBQVE7QUFBQSxVQUNaLE9BQU8sUUFBUSxNQUFNLEVBQUUsSUFBSSxDQUFDLENBQUMsS0FBSyxHQUFHLE1BQU07QUFDekMsMkJBQWUsSUFBSSxHQUFHO0FBQ3RCLGtCQUFNLFFBQVEsWUFBWTtBQUN4QixvQkFBTSxRQUFRLE1BQU0sV0FBVyxHQUFHO0FBQ2xDLGtCQUFJLENBQUMsU0FBUyxVQUFVO0FBQ3RCLHVCQUFPLEtBQUssR0FBRztBQUNmO0FBQUEsY0FDRjtBQUNBLGtCQUFJLEtBQUs7QUFDUCxvQkFBSTtBQUNGLHdCQUFNLE1BQU0sTUFBTSxJQUFJLGdCQUFnQixNQUFNLE1BQU0sQ0FBQyxDQUFDO0FBQ3BELHNCQUFJLFVBQVU7QUFDWiwyQkFBTyxLQUFLLEdBQUc7QUFDZjtBQUFBLGtCQUNGO0FBQ0EsMEJBQVEsSUFBSSxLQUFLLEdBQUc7QUFDcEIseUJBQU8sS0FBSyxHQUFHO0FBQ2Y7QUFBQSxnQkFDRixRQUFRO0FBQ04seUJBQU8sS0FBSyxHQUFHO0FBQ2Y7QUFBQSxnQkFDRjtBQUFBLGNBQ0Y7QUFDQSx1QkFBUyxJQUFJLEtBQUssS0FBSztBQUN2QixxQkFBTyxLQUFLLEdBQUc7QUFBQSxZQUNqQixHQUFHO0FBQ0gsa0JBQU0sVUFBVSxLQUFLLFFBQVEsTUFBTTtBQUNqQyxrQkFBSSxhQUFhLElBQUksR0FBRyxNQUFNLFNBQVM7QUFDckMsNkJBQWEsT0FBTyxHQUFHO0FBQUEsY0FDekI7QUFBQSxZQUNGLENBQUM7QUFDRCx5QkFBYSxJQUFJLEtBQUssT0FBTztBQUM3QixtQkFBTztBQUFBLFVBQ1QsQ0FBQztBQUFBLFFBQ0g7QUFDQSxlQUFPLEVBQUMsUUFBUSxPQUFNO0FBQUEsTUFDeEI7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLE1BQ0EsUUFBUSxVQUFVLE9BQU8sQ0FBQyxHQUFHO0FBQzNCLFlBQUksWUFBWSxNQUFPO0FBQ3ZCLGNBQU0sV0FBVyxjQUFjO0FBQy9CLFlBQUksQ0FBQyxZQUFZLFNBQVMsVUFBVSxlQUFlLENBQUMsUUFBUztBQUM3RCxjQUFNLFNBQVMsS0FBSyxZQUFZO0FBQ2hDLGNBQU0sSUFBSSxJQUFJO0FBQ2QsY0FBTSxPQUFPLFVBQVUsSUFBSSxRQUFRO0FBQ25DLFlBQUksU0FBUyxLQUFLLFNBQVMsVUFBYSxJQUFJLE9BQU8sT0FBUTtBQUMzRCxrQkFBVSxJQUFJLFVBQVUsQ0FBQztBQUV6QixhQUFLLGNBQWMsUUFBUSxFQUFFLEtBQUssQ0FBQyxXQUFXO0FBQzVDLGNBQUksWUFBWSxTQUFTLENBQUMsVUFBVSxDQUFDLE9BQU8sQ0FBQyxRQUFTO0FBQ3RELGdCQUFNLFNBQVMsSUFBSSxtQkFBbUI7QUFDdEMsZ0JBQU0sT0FBTyxJQUFJLFdBQVc7QUFDNUIsaUJBQU8sU0FBUztBQUNoQixnQkFBTSxXQUFXLEtBQUssUUFBUTtBQUM5QixnQkFBTSxTQUFTLEtBQUssVUFBVTtBQUM5QixjQUFJLE9BQU8sY0FBYztBQUN2QixtQkFBTyxhQUFhLFFBQ2xCLFNBQVMsSUFDTCxLQUFLLElBQUksTUFBTSxZQUFZLEtBQUssT0FBTyxJQUFJLElBQUksS0FBSyxNQUFNLElBQzFEO0FBQUEsVUFDUjtBQUNBLGVBQUssS0FBSyxRQUFRLFFBQVEsS0FBSyxVQUFVLENBQUM7QUFDMUMsaUJBQU8sUUFBUSxJQUFJO0FBQ25CLGVBQUssUUFBUSxPQUFPO0FBQ3BCLGlCQUFPLE1BQU07QUFBQSxRQUNmLENBQUM7QUFBQSxNQUNIO0FBQUEsTUFDQSxTQUFTLE1BQU07QUFDYiw0QkFBb0I7QUFDcEIsZ0JBQVEsUUFBUSxJQUFJO0FBQ3BCLGtCQUFVO0FBQ1YsWUFBSSxlQUFnQixnQkFBZSxnQkFBZ0IsS0FBSztBQUFBLE1BQzFEO0FBQUEsTUFDQSxhQUFhO0FBQ1gsNEJBQW9CO0FBQ3BCLGdCQUFRLENBQUM7QUFDVCxrQkFBVTtBQUNWLFlBQUksZUFBZ0IsZ0JBQWUsZ0JBQWdCLEtBQUs7QUFDeEQsZUFBTztBQUFBLE1BQ1Q7QUFBQSxNQUNBLFNBQVMsTUFBTTtBQUFBLE1BQ2YsYUFBYSxRQUFRO0FBQ25CLG9CQUFZLFFBQVEsTUFBTTtBQUMxQixrQkFBVTtBQUFBLE1BQ1o7QUFBQSxNQUNBLGFBQWEsUUFBUTtBQUNuQixvQkFBWSxRQUFRLE1BQU07QUFDMUIsa0JBQVU7QUFBQSxNQUNaO0FBQUEsTUFDQSxVQUFVO0FBQ1IsbUJBQVc7QUFDWCxnQkFBUTtBQUNSLGNBQU0sTUFBTTtBQUNaLGNBQU0sVUFBVTtBQUNoQixjQUFNO0FBQ04scUJBQWE7QUFDYixrQkFBVTtBQUNWLGtCQUFVO0FBQ1YsYUFBSyxTQUFTLFFBQVEsRUFBRSxNQUFNLE1BQU07QUFBQSxRQUFDLENBQUM7QUFBQSxNQUN4QztBQUFBLElBQ0Y7QUFBQSxFQUNGOzs7QUMxYk8sTUFBTSxZQUFZO0FBQ2xCLE1BQU0sWUFBWTtBQUNsQixNQUFNLFVBQVU7QUFDaEIsTUFBTSxVQUFVO0FBRWhCLE1BQU0sYUFBcUM7QUFBQSxJQUNoRCxZQUFZO0FBQUEsSUFDWixTQUFTO0FBQUEsSUFDVCxPQUFPO0FBQUEsSUFDUCxPQUFPO0FBQUEsRUFDVDtBQUVPLE1BQU0sZUFHVDtBQUFBLElBQ0YsU0FBUztBQUFBLE1BQ1AsTUFBTTtBQUFBLE1BQ04sVUFBVTtBQUFBLE1BQ1YsVUFBVTtBQUFBLE1BQ1YsVUFBVTtBQUFBLE1BQ1YsTUFBTTtBQUFBLElBQ1I7QUFBQSxJQUNBLFFBQVE7QUFBQSxNQUNOLE1BQU07QUFBQSxNQUNOLFVBQVU7QUFBQSxNQUNWLFVBQVU7QUFBQSxNQUNWLFVBQVU7QUFBQSxNQUNWLE1BQU07QUFBQSxJQUNSO0FBQUEsSUFDQSxhQUFhO0FBQUEsTUFDWCxNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixVQUFVO0FBQUEsTUFDVixVQUFVO0FBQUEsTUFDVixNQUFNO0FBQUEsSUFDUjtBQUFBLEVBQ0Y7QUFFTyxNQUFNLFNBQXdCO0FBQUEsSUFDbkM7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLFdBQVc7QUFBQSxNQUNYLFVBQVU7QUFBQSxNQUNWLFdBQVc7QUFBQSxNQUNYLGlCQUFpQjtBQUFBLE1BQ2pCLFVBQVU7QUFBQSxNQUNWLGdCQUFnQjtBQUFBLE1BQ2hCLGFBQWE7QUFBQSxNQUNiLFdBQVc7QUFBQSxNQUNYLGVBQWU7QUFBQSxNQUNmLGtCQUFrQjtBQUFBLE1BQ2xCLHFCQUFxQjtBQUFBLE1BQ3JCLFlBQVk7QUFBQSxJQUNkO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sV0FBVztBQUFBLE1BQ1gsVUFBVTtBQUFBLE1BQ1YsV0FBVztBQUFBLE1BQ1gsaUJBQWlCO0FBQUEsTUFDakIsVUFBVTtBQUFBLE1BQ1YsZ0JBQWdCO0FBQUEsTUFDaEIsYUFBYTtBQUFBLE1BQ2IsV0FBVztBQUFBLE1BQ1gsZUFBZTtBQUFBLE1BQ2Ysa0JBQWtCO0FBQUEsTUFDbEIscUJBQXFCO0FBQUEsTUFDckIsWUFBWTtBQUFBLElBQ2Q7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixXQUFXO0FBQUEsTUFDWCxVQUFVO0FBQUEsTUFDVixXQUFXO0FBQUEsTUFDWCxpQkFBaUI7QUFBQSxNQUNqQixVQUFVO0FBQUEsTUFDVixnQkFBZ0I7QUFBQSxNQUNoQixhQUFhO0FBQUEsTUFDYixXQUFXO0FBQUEsTUFDWCxlQUFlO0FBQUEsTUFDZixrQkFBa0I7QUFBQSxNQUNsQixxQkFBcUI7QUFBQSxNQUNyQixZQUFZO0FBQUEsSUFDZDtBQUFBLEVBQ0Y7OztBQzFGQSxzQkFBbUI7QUF3QlosTUFBTSxZQUFOLGNBQXdCLGNBQUFDLFFBQU8sTUFBTTtBQUFBLElBQ2xDO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUVBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUVBLGNBQWMsb0JBQUksSUFBc0M7QUFBQSxJQUN4RCxnQkFBZ0Isb0JBQUksSUFBc0M7QUFBQSxJQUMxRCxZQUEyQixDQUFDO0FBQUEsSUFDNUIsaUJBQWtDLENBQUM7QUFBQSxJQUVuQyxXQUFXO0FBQUEsSUFDWCxTQUFTO0FBQUEsSUFDVCxTQUFTO0FBQUEsSUFDVCxTQUFTO0FBQUEsSUFDVCxTQUFTO0FBQUEsSUFFVCxZQUErQztBQUFBLElBQy9DLGFBQWE7QUFBQSxJQUNiLGdCQUFnQjtBQUFBLElBQ2hCLGVBQWU7QUFBQSxJQUNmO0FBQUEsSUFDQSxnQkFBbUMsQ0FBQztBQUFBLElBQ3BDLGNBQWM7QUFBQSxJQUV0QixjQUFjO0FBQ1osWUFBTSxFQUFFLEtBQUssWUFBWSxDQUFDO0FBQUEsSUFDNUI7QUFBQSxJQUVPLFlBQVksS0FBYyxPQUFxQixXQUE2QjtBQUNqRixXQUFLLE1BQU07QUFDWCxXQUFLLFFBQVE7QUFDYixXQUFLLFlBQVk7QUFBQSxJQUNuQjtBQUFBLElBRU8sVUFBZ0I7QUFDckIsV0FBSyxLQUFLLE1BQU0sWUFBWSx3Q0FBd0M7QUFDcEUsV0FBSyxLQUFLLE1BQU0sZ0JBQWdCLGlDQUFpQztBQUNqRSxXQUFLLEtBQUssTUFBTSxlQUFlLGdDQUFnQztBQUMvRCxXQUFLLEtBQUssTUFBTSxrQkFBa0IsbUNBQW1DO0FBQ3JFLFdBQUssS0FBSyxNQUFNLG1CQUFtQixvQ0FBb0M7QUFBQSxJQUN6RTtBQUFBLElBRU8sU0FBZTtBQUNwQixXQUFLLFlBQVksTUFBTTtBQUN2QixXQUFLLGNBQWMsTUFBTTtBQUN6QixXQUFLLFlBQVksQ0FBQztBQUNsQixXQUFLLGlCQUFpQixDQUFDO0FBQ3ZCLFdBQUssWUFBWTtBQUNqQixXQUFLLGNBQWM7QUFDbkIsV0FBSyxpQkFBaUI7QUFHdEIsV0FBSyxVQUFVLEtBQUssSUFBSSxNQUFNLEdBQUcsR0FBRyxVQUFVLEVBQUUsVUFBVSxLQUFLLEdBQUcsRUFBRSxTQUFTLENBQUM7QUFHOUUsV0FBSyxVQUFVLEtBQUssSUFBSSxTQUFTLEVBQUUsU0FBUyxDQUFDO0FBQzdDLFdBQUssVUFBVSxLQUFLLElBQUksU0FBUyxFQUFFLFNBQVMsQ0FBQztBQUM3QyxXQUFLLFFBQVEsS0FBSyxJQUFJLFNBQVMsRUFBRSxTQUFTLEVBQUU7QUFDNUMsV0FBSyxhQUFhLEtBQUssSUFBSSxTQUFTLEVBQUUsU0FBUyxFQUFFO0FBRWpELFdBQUssWUFBWSxLQUFLLElBQ25CLEtBQUssR0FBRyxHQUFHLElBQUk7QUFBQSxRQUNkLFlBQVk7QUFBQSxRQUNaLFVBQVU7QUFBQSxRQUNWLFdBQVc7QUFBQSxRQUNYLE9BQU87QUFBQSxRQUNQLGlCQUFpQjtBQUFBLFFBQ2pCLFNBQVMsRUFBRSxNQUFNLEdBQUcsT0FBTyxHQUFHLEtBQUssR0FBRyxRQUFRLEVBQUU7QUFBQSxNQUNsRCxDQUFDLEVBQ0EsVUFBVSxLQUFLLENBQUMsRUFDaEIsU0FBUyxFQUFFLEVBQ1gsV0FBVyxLQUFLO0FBR25CLFdBQUssTUFBTSxPQUFPLG1CQUFtQjtBQUVyQyxXQUFLLE1BQU0sR0FBRyxlQUFlLENBQUMsWUFBa0M7QUFDOUQsYUFBSyxZQUFZLEtBQUssYUFBYSxRQUFRLEdBQUcsUUFBUSxDQUFDO0FBQUEsTUFDekQsQ0FBQztBQUVELFdBQUssTUFBTSxHQUFHLGVBQWUsQ0FBQyxZQUFrQztBQUM5RCxhQUFLLE1BQU0sT0FBTztBQUNsQixZQUFJLEtBQUssSUFBSSxXQUFXLFVBQVc7QUFDbkMsY0FBTSxPQUFPLEtBQUssYUFBYSxRQUFRLEdBQUcsUUFBUSxDQUFDO0FBQ25ELFlBQUksQ0FBQyxLQUFNO0FBQ1gsYUFBSyxZQUFZO0FBQ2pCLFlBQUksUUFBUSxnQkFBZ0IsR0FBRztBQUM3QixlQUFLLElBQUksWUFBWSxLQUFLLElBQUksS0FBSyxJQUFJLE9BQU87QUFBQSxRQUNoRCxPQUFPO0FBQ0wsZUFBSyxJQUFJLFlBQVksS0FBSyxJQUFJLEtBQUssSUFBSSxLQUFLLElBQUksWUFBWTtBQUFBLFFBQzlEO0FBQUEsTUFDRixDQUFDO0FBRUQsV0FBSyxNQUFNLEdBQUcsV0FBVyxNQUFNO0FBQzdCLGFBQUssWUFBWTtBQUFBLE1BQ25CLENBQUM7QUFFRCxXQUFLLGNBQWM7QUFFbkIsV0FBSyxjQUFjLEtBQUssTUFBTSxPQUFPLEtBQUssTUFBTSxNQUFNO0FBQ3RELFdBQUssdUJBQXVCO0FBRTVCLFdBQUssZ0JBQWdCLENBQUMsYUFBa0M7QUFDdEQsYUFBSyxjQUFjLFNBQVMsT0FBTyxTQUFTLE1BQU07QUFDbEQsYUFBSyxxQkFBcUI7QUFBQSxNQUM1QjtBQUNBLFdBQUssTUFBTSxHQUFHLFVBQVUsS0FBSyxhQUFhO0FBRTFDLFdBQUssT0FBTyxLQUFLLFlBQVksTUFBTTtBQUNqQyxZQUFJLEtBQUssZUFBZTtBQUN0QixlQUFLLE1BQU0sSUFBSSxVQUFVLEtBQUssYUFBYTtBQUFBLFFBQzdDO0FBQ0EsYUFBSyxpQkFBaUI7QUFBQSxNQUN4QixDQUFDO0FBQUEsSUFDSDtBQUFBLElBRVEsbUJBQXlCO0FBQy9CLGlCQUFXLE1BQU0sS0FBSyxlQUFlO0FBQ25DLFdBQUc7QUFBQSxNQUNMO0FBQ0EsV0FBSyxnQkFBZ0IsQ0FBQztBQUFBLElBQ3hCO0FBQUEsSUFFUSxNQUNOLE9BQ0EsU0FDTTtBQUNOLFdBQUssSUFBSSxHQUFHLE9BQU8sT0FBZ0I7QUFDbkMsV0FBSyxjQUFjLEtBQUssTUFBTTtBQUM1QixhQUFLLElBQUksSUFBSSxPQUFPLE9BQWdCO0FBQUEsTUFDdEMsQ0FBQztBQUFBLElBQ0g7QUFBQSxJQUVRLGdCQUFzQjtBQUM1QixXQUFLLE1BQU0sVUFBVSxDQUFDLE1BQU0sU0FBUztBQUNuQyxhQUFLLHVCQUF1QjtBQUM1QixjQUFNLE1BQU0sS0FBSyxhQUFhLEtBQUssSUFBSSxLQUFLLEVBQUU7QUFDOUMsY0FBTSxRQUFRLFNBQVMsWUFBWSxXQUFXLFNBQVMsVUFBVSxVQUFXO0FBQzVFLGFBQUssV0FBVyxJQUFJLEdBQUcsSUFBSSxHQUFHLE9BQU8sRUFBRTtBQUN2QyxZQUFJLFNBQVMsV0FBVztBQUN0QixlQUFLLE1BQU0sUUFBUSxpQkFBaUIsRUFBRSxRQUFRLEtBQUssQ0FBQztBQUNwRCxlQUFLLGdCQUFnQixJQUFJLEdBQUcsSUFBSSxJQUFJLElBQUksSUFBSSxLQUFLLE1BQU0sS0FBSyxXQUFXLENBQUMsVUFBTyxTQUFTO0FBQUEsUUFDMUYsV0FBVyxTQUFTLFNBQVM7QUFDM0IsZUFBSyxNQUFNLFFBQVEsZUFBZSxFQUFFLFFBQVEsS0FBSyxDQUFDO0FBQ2xELGVBQUssZ0JBQWdCLElBQUksR0FBRyxJQUFJLElBQUksSUFBSSxpQkFBYyxTQUFTO0FBQUEsUUFDakUsT0FBTztBQUNMLGVBQUssTUFBTSxRQUFRLGdCQUFnQixFQUFFLFFBQVEsS0FBSyxDQUFDO0FBQUEsUUFDckQ7QUFDQSxrQkFBVSxVQUFVLEVBQUU7QUFBQSxNQUN4QixDQUFDO0FBRUQsV0FBSyxNQUFNLFVBQVUsQ0FBQyxNQUFNLFdBQVc7QUFDckMsYUFBSyx1QkFBdUI7QUFDNUIsY0FBTSxNQUFNLEtBQUssYUFBYSxLQUFLLElBQUksS0FBSyxFQUFFO0FBQzlDLGFBQUssV0FBVyxJQUFJLEdBQUcsSUFBSSxHQUFHLFNBQVUsQ0FBQztBQUN6QyxhQUFLLE1BQU0sUUFBUSxTQUFTLEVBQUUsUUFBUSxLQUFLLENBQUM7QUFDNUMsWUFBSSxTQUFTLEdBQUc7QUFDZCxlQUFLLGdCQUFnQixJQUFJLEdBQUcsSUFBSSxJQUFJLElBQUksSUFBSSxNQUFNLFFBQVEsU0FBUztBQUFBLFFBQ3JFO0FBQUEsTUFDRixDQUFDO0FBRUQsV0FBSyxNQUFNLFlBQVksQ0FBQyxTQUFTO0FBQy9CLGFBQUssdUJBQXVCO0FBQzVCLGNBQU0sTUFBTSxLQUFLLGFBQWEsS0FBSyxJQUFJLEtBQUssRUFBRTtBQUM5QyxhQUFLLFdBQVcsSUFBSSxHQUFHLElBQUksR0FBRyxTQUFVLEVBQUU7QUFDMUMsYUFBSyxNQUFNLFFBQVEsZUFBZSxFQUFFLE1BQU0sS0FBSyxDQUFDO0FBQ2hELGFBQUssZ0JBQWdCLElBQUksR0FBRyxJQUFJLElBQUksSUFBSSxZQUFZLFNBQVM7QUFBQSxNQUMvRCxDQUFDO0FBRUQsV0FBSyxNQUFNLGVBQWUsTUFBTTtBQUM5QixhQUFLLE1BQU0sUUFBUSxlQUFlLEVBQUUsUUFBUSxLQUFLLENBQUM7QUFBQSxNQUNwRCxDQUFDO0FBRUQsV0FBSyxNQUFNLGFBQWEsQ0FBQyxTQUFTLFNBQVMsV0FBVyxjQUFjO0FBQ2xFLGNBQU0sS0FBSyxLQUFLLFNBQVMsVUFBVSxLQUFLO0FBQ3hDLGNBQU0sS0FBSyxLQUFLLFNBQVMsVUFBVSxLQUFLO0FBQ3hDLGFBQUssV0FBVyxJQUFJLElBQUksVUFBVSxTQUFTLElBQUksV0FBVyxVQUFVLEVBQUU7QUFDdEUsYUFBSyxNQUFNLFFBQVEsY0FBYyxFQUFFLFFBQVEsS0FBSyxDQUFDO0FBQ2pELFlBQUksVUFBVSxTQUFTLEdBQUc7QUFDeEIsZUFBSyxRQUFRLEtBQUssTUFBTSxLQUFLLElBQUs7QUFDbEMsb0JBQVUsVUFBVSxFQUFFO0FBQUEsUUFDeEIsV0FBVyxXQUFXO0FBQ3BCLGVBQUssZ0JBQWdCLElBQUksS0FBSyxJQUFJLGFBQWEsU0FBUztBQUFBLFFBQzFEO0FBQUEsTUFDRixDQUFDO0FBRUQsV0FBSyxNQUFNLGlCQUFpQixDQUFDLGVBQWU7QUFDMUMsYUFBSyx1QkFBdUI7QUFDNUIsYUFBSyxRQUFRLEtBQUssTUFBTSxLQUFLLGFBQWEsT0FBUSxLQUFNO0FBQUEsTUFDMUQsQ0FBQztBQUVELFdBQUssTUFBTSxpQkFBaUIsTUFBTTtBQUNoQyxhQUFLLE1BQU0sUUFBUSxTQUFTO0FBQUEsTUFDOUIsQ0FBQztBQUVELFdBQUssTUFBTSxZQUFZLE1BQU07QUFDM0IsYUFBSyxNQUFNLFFBQVEsS0FBSztBQUFBLE1BQzFCLENBQUM7QUFFRCxXQUFLLE1BQU0sZ0JBQWdCLE1BQU07QUFDL0IsYUFBSyx1QkFBdUI7QUFBQSxNQUM5QixDQUFDO0FBQUEsSUFDSDtBQUFBLElBRVEsY0FBYyxPQUFlLFFBQXNCO0FBQ3pELFlBQU0saUJBQWlCLFNBQVM7QUFDaEMsWUFBTSxVQUFVLFNBQVMsT0FBTyxRQUFRO0FBQ3hDLFlBQU0sWUFBWSxpQkFBaUIsS0FBSyxVQUFVLEtBQUs7QUFDdkQsWUFBTSxlQUFlLGlCQUFpQixLQUFLLFVBQVUsS0FBSztBQUMxRCxZQUFNLGFBQWEsaUJBQWlCLEtBQUssVUFBVSxLQUFLO0FBRXhELFlBQU0sU0FBUyxLQUFLLElBQUksS0FBSyxRQUFRLGFBQWEsQ0FBQztBQUNuRCxZQUFNLFNBQVMsS0FBSyxJQUFJLEtBQUssU0FBUyxZQUFZLFlBQVk7QUFFOUQsV0FBSyxXQUFXLEtBQUssTUFBTSxLQUFLLElBQUksU0FBUyxXQUFXLFNBQVMsU0FBUyxDQUFDO0FBQzNFLFdBQUssV0FBVyxLQUFLLElBQUksSUFBSSxLQUFLLElBQUksSUFBSSxLQUFLLFFBQVEsQ0FBQztBQUV4RCxXQUFLLFNBQVMsS0FBSyxXQUFXO0FBQzlCLFdBQUssU0FBUyxLQUFLLFdBQVc7QUFDOUIsV0FBSyxTQUFTLEtBQUssT0FBTyxRQUFRLEtBQUssVUFBVSxHQUFHO0FBQ3BELFdBQUssU0FBUyxLQUFLLE1BQU0sYUFBYSxTQUFTLEtBQUssVUFBVSxHQUFHO0FBRWpFLFVBQUksS0FBSyxTQUFTO0FBQ2hCLGFBQUssUUFBUSxZQUFZLFFBQVEsS0FBSyxTQUFTLEdBQUc7QUFDbEQsY0FBTSxTQUFTLFFBQVEsS0FBSyxRQUFRO0FBQ3BDLGNBQU0sU0FBUyxTQUFTLEtBQUssUUFBUTtBQUNyQyxhQUFLLFFBQVEsU0FBUyxLQUFLLElBQUksUUFBUSxNQUFNLENBQUM7QUFBQSxNQUNoRDtBQUFBLElBQ0Y7QUFBQSxJQUVRLGFBQWEsSUFBWSxJQUFzQztBQUNyRSxhQUFPO0FBQUEsUUFDTCxHQUFHLEtBQUssVUFBVSxLQUFLLE9BQU8sS0FBSztBQUFBLFFBQ25DLEdBQUcsS0FBSyxVQUFVLEtBQUssT0FBTyxLQUFLO0FBQUEsTUFDckM7QUFBQSxJQUNGO0FBQUEsSUFFUSxhQUFhLElBQVksSUFBK0M7QUFDOUUsWUFBTSxLQUFLLEtBQUssT0FBTyxLQUFLLEtBQUssVUFBVSxLQUFLLFFBQVE7QUFDeEQsWUFBTSxLQUFLLEtBQUssT0FBTyxLQUFLLEtBQUssVUFBVSxLQUFLLFFBQVE7QUFDeEQsVUFBSSxLQUFLLEtBQUssTUFBTSxhQUFhLEtBQUssS0FBSyxNQUFNLFVBQVcsUUFBTztBQUNuRSxhQUFPLEVBQUUsSUFBSSxHQUFHO0FBQUEsSUFDbEI7QUFBQSxJQUVPLHlCQUErQjtBQUNwQyxVQUFJLENBQUMsS0FBSyxTQUFTLENBQUMsS0FBSyxNQUFNLFNBQVMsRUFBRztBQUMzQyxZQUFNLGFBQWEsb0JBQUksSUFBWTtBQUVuQyxlQUFTLElBQUksR0FBRyxJQUFJLFdBQVcsS0FBSztBQUNsQyxpQkFBUyxJQUFJLEdBQUcsSUFBSSxXQUFXLEtBQUs7QUFDbEMsZ0JBQU0sT0FBTyxLQUFLLElBQUksS0FBSyxDQUFDLEVBQUUsQ0FBQztBQUMvQixjQUFJLFNBQXdCO0FBQzVCLGNBQUksS0FBSyxTQUFTLE9BQVEsVUFBUztBQUFBLG1CQUMxQixLQUFLLFNBQVMsVUFBVyxVQUFTO0FBQUEsbUJBQ2xDLEtBQUssU0FBUyxRQUFTLFVBQVM7QUFFekMsZ0JBQU0sTUFBTSxHQUFHLENBQUMsSUFBSSxDQUFDO0FBQ3JCLGNBQUksQ0FBQyxPQUFRO0FBQ2IscUJBQVcsSUFBSSxHQUFHO0FBRWxCLGNBQUksTUFBTSxLQUFLLFlBQVksSUFBSSxHQUFHO0FBQ2xDLGNBQUksT0FBTyxJQUFJLFFBQVEsUUFBUSxRQUFRO0FBQ3JDLGdCQUFJLFFBQVE7QUFDWixrQkFBTTtBQUFBLFVBQ1I7QUFDQSxjQUFJLENBQUMsS0FBSztBQUNSLGtCQUFNLE1BQU0sS0FBSyxhQUFhLEdBQUcsQ0FBQztBQUNsQyxrQkFBTSxLQUFLLElBQUksTUFBTSxJQUFJLEdBQUcsSUFBSSxHQUFHLE1BQU0sRUFBRSxTQUFTLEtBQUssU0FBUyxTQUFTLEtBQUssQ0FBQztBQUNqRixpQkFBSyxZQUFZLElBQUksS0FBSyxHQUFHO0FBQUEsVUFDL0I7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUVBLGlCQUFXLENBQUMsR0FBRyxHQUFHLEtBQUssS0FBSyxZQUFZLFFBQVEsR0FBRztBQUNqRCxZQUFJLENBQUMsV0FBVyxJQUFJLENBQUMsR0FBRztBQUN0QixjQUFJLFFBQVE7QUFDWixlQUFLLFlBQVksT0FBTyxDQUFDO0FBQUEsUUFDM0I7QUFBQSxNQUNGO0FBRUEsV0FBSyxxQkFBcUI7QUFBQSxJQUM1QjtBQUFBLElBRVEsdUJBQTZCO0FBQ25DLGlCQUFXLENBQUMsR0FBRyxHQUFHLEtBQUssS0FBSyxZQUFZLFFBQVEsR0FBRztBQUNqRCxjQUFNLENBQUMsT0FBTyxLQUFLLElBQUksRUFBRSxNQUFNLEdBQUc7QUFDbEMsY0FBTSxLQUFLLE9BQU8sS0FBSztBQUN2QixjQUFNLEtBQUssT0FBTyxLQUFLO0FBQ3ZCLGNBQU0sTUFBTSxLQUFLLGFBQWEsSUFBSSxFQUFFO0FBQ3BDLFlBQUksWUFBWSxJQUFJLEdBQUcsSUFBSSxDQUFDO0FBQzVCLGNBQU0sT0FBTyxLQUFLLElBQUksUUFBUSxJQUFJLEVBQUU7QUFDcEMsY0FBTSxTQUFTLE1BQU0sU0FBUyxTQUFTLE9BQU8sTUFBTSxTQUFTLFlBQVksT0FBTztBQUNoRixjQUFNLFFBQVMsS0FBSyxXQUFXLFNBQVU7QUFDekMsWUFBSSxTQUFTLEtBQUs7QUFBQSxNQUNwQjtBQUFBLElBQ0Y7QUFBQSxJQUVRLFdBQVcsR0FBVyxHQUFXLE9BQWUsT0FBcUI7QUFDM0UsZUFBUyxJQUFJLEdBQUcsSUFBSSxPQUFPLEtBQUs7QUFDOUIsY0FBTSxNQUFPLEtBQUssS0FBSyxJQUFJLElBQUssUUFBUSxLQUFLLE9BQU8sSUFBSTtBQUN4RCxjQUFNLE1BQU0sS0FBSyxLQUFLLE9BQU8sSUFBSTtBQUNqQyxhQUFLLFVBQVUsS0FBSztBQUFBLFVBQ2xCO0FBQUEsVUFDQTtBQUFBLFVBQ0EsSUFBSSxLQUFLLElBQUksR0FBRyxJQUFJO0FBQUEsVUFDcEIsSUFBSSxLQUFLLElBQUksR0FBRyxJQUFJO0FBQUEsVUFDcEIsTUFBTTtBQUFBLFVBQ04sU0FBUyxPQUFPLEtBQUssT0FBTyxJQUFJO0FBQUEsVUFDaEMsUUFBUSxJQUFJLEtBQUssT0FBTyxJQUFJO0FBQUEsVUFDNUI7QUFBQSxRQUNGLENBQUM7QUFBQSxNQUNIO0FBQUEsSUFDRjtBQUFBLElBRVEsZ0JBQWdCLEdBQVcsR0FBVyxPQUFlLE9BQXFCO0FBQ2hGLFlBQU0sTUFBTSxLQUFLLElBQ2QsS0FBSyxHQUFHLEdBQUcsT0FBTztBQUFBLFFBQ2pCLFlBQVk7QUFBQSxRQUNaLFVBQVU7QUFBQSxRQUNWLFdBQVc7QUFBQSxRQUNYO0FBQUEsUUFDQSxRQUFRO0FBQUEsUUFDUixpQkFBaUI7QUFBQSxNQUNuQixDQUFDLEVBQ0EsVUFBVSxLQUFLLEdBQUcsRUFDbEIsU0FBUyxFQUFFO0FBRWQsV0FBSyxlQUFlLEtBQUs7QUFBQSxRQUN2QixNQUFNO0FBQUEsUUFDTixJQUFJO0FBQUEsUUFDSixNQUFNO0FBQUEsUUFDTixTQUFTO0FBQUEsTUFDWCxDQUFDO0FBQUEsSUFDSDtBQUFBLElBRU8sT0FBTyxPQUFlLE9BQXFCO0FBQ2hELFlBQU0sS0FBSyxLQUFLLElBQUksUUFBUSxLQUFNLElBQUk7QUFDdEMsV0FBSyxjQUFjO0FBRW5CLFdBQUssWUFBWSxFQUFFO0FBQ25CLFdBQUssSUFBSSxLQUFLLEVBQUU7QUFHaEIsV0FBSyxpQkFBaUI7QUFDdEIsWUFBTSxPQUFPLFFBQVEsSUFBSSxLQUFLLElBQUksU0FBUyxTQUFTO0FBQ3BELFVBQUksS0FBSyxpQkFBaUIsTUFBTTtBQUM5QixhQUFLLGdCQUFnQjtBQUNyQixhQUFLLHlCQUF5QjtBQUFBLE1BQ2hDO0FBRUEsV0FBSyx5QkFBeUIsRUFBRTtBQUNoQyxXQUFLLGtCQUFrQjtBQUN2QixXQUFLLG1CQUFtQjtBQUN4QixXQUFLLGtCQUFrQjtBQUN2QixXQUFLLGlCQUFpQjtBQUV0QixXQUFLLGdCQUFnQjtBQUNyQixVQUFJLEtBQUssZ0JBQWdCLE1BQU07QUFDN0IsYUFBSyxlQUFlO0FBQ3BCLGFBQUssVUFBVTtBQUFBLE1BQ2pCO0FBQUEsSUFDRjtBQUFBLElBRVEsWUFBWSxJQUFrQjtBQUNwQyxVQUFJLEtBQUssSUFBSSxXQUFXLFVBQVc7QUFDbkMsWUFBTSxPQUFPLFVBQVUsY0FBYztBQUNyQyxVQUFJLENBQUMsS0FBTTtBQUNYLFlBQU0sTUFBTSxNQUFNLEtBQUssSUFBSSxFQUFFLEtBQUssQ0FBQyxNQUFNLEtBQUssRUFBRSxTQUFTO0FBQ3pELFVBQUksQ0FBQyxJQUFLO0FBRVYsV0FBSyxjQUFjLEtBQUssSUFBSSxHQUFHLEtBQUssY0FBYyxFQUFFO0FBQ3BELFVBQUksS0FBSyxjQUFjLEVBQUc7QUFFMUIsWUFBTSxLQUFLLElBQUksS0FBSyxDQUFDLEtBQUs7QUFDMUIsWUFBTSxLQUFLLElBQUksS0FBSyxDQUFDLEtBQUs7QUFDMUIsVUFBSSxLQUFLO0FBQ1QsVUFBSSxLQUFLO0FBQ1QsVUFBSSxLQUFLLFFBQVEsSUFBSSxRQUFRLEVBQUUsR0FBRyxRQUFTLE1BQUs7QUFBQSxlQUN2QyxLQUFLLE9BQU8sSUFBSSxRQUFRLEVBQUUsR0FBRyxRQUFTLE1BQUs7QUFDcEQsVUFBSSxLQUFLLFFBQVEsSUFBSSxRQUFRLEVBQUUsR0FBRyxRQUFTLE1BQUs7QUFBQSxlQUN2QyxLQUFLLE9BQU8sSUFBSSxRQUFRLEVBQUUsR0FBRyxRQUFTLE1BQUs7QUFFcEQsVUFBSSxPQUFPLEtBQUssT0FBTyxHQUFHO0FBQ3hCLGNBQU0sTUFBTSxLQUFLLGFBQWEsRUFBRSxJQUFJLFNBQVMsSUFBSSxRQUFRO0FBQ3pELGFBQUssWUFBWTtBQUFBLFVBQ2YsSUFBSSxLQUFLLElBQUksR0FBRyxLQUFLLElBQUksWUFBWSxHQUFHLElBQUksS0FBSyxFQUFFLENBQUM7QUFBQSxVQUNwRCxJQUFJLEtBQUssSUFBSSxHQUFHLEtBQUssSUFBSSxZQUFZLEdBQUcsSUFBSSxLQUFLLEVBQUUsQ0FBQztBQUFBLFFBQ3REO0FBQ0EsYUFBSyxjQUFjO0FBQ25CO0FBQUEsTUFDRjtBQUVBLFlBQU0sUUFBMEMsQ0FBQyxjQUFjLFdBQVcsU0FBUyxPQUFPO0FBQzFGLFVBQUksSUFBSSxRQUFRLENBQUMsR0FBRyxTQUFTO0FBQzNCLGNBQU0sT0FBTyxNQUFNLFFBQVEsS0FBSyxJQUFJLFlBQVksSUFBSSxNQUFNLFNBQVMsS0FBSyxNQUFNO0FBQzlFLGFBQUssSUFBSSxlQUFlLE1BQU0sR0FBRztBQUNqQyxhQUFLLFVBQVU7QUFDZixhQUFLLGNBQWM7QUFBQSxNQUNyQixXQUFXLElBQUksUUFBUSxDQUFDLEdBQUcsU0FBUztBQUNsQyxjQUFNLE9BQU8sTUFBTSxRQUFRLEtBQUssSUFBSSxZQUFZLElBQUksS0FBSyxNQUFNO0FBQy9ELGFBQUssSUFBSSxlQUFlLE1BQU0sR0FBRztBQUNqQyxhQUFLLFVBQVU7QUFDZixhQUFLLGNBQWM7QUFBQSxNQUNyQixXQUFXLElBQUksUUFBUSxDQUFDLEdBQUcsV0FBVyxLQUFLLFdBQVc7QUFDcEQsYUFBSyxNQUFNLE9BQU87QUFDbEIsYUFBSyxJQUFJLFlBQVksS0FBSyxVQUFVLElBQUksS0FBSyxVQUFVLElBQUksS0FBSyxJQUFJLFlBQVk7QUFDaEYsYUFBSyxjQUFjO0FBQUEsTUFDckIsV0FBVyxJQUFJLFFBQVEsQ0FBQyxHQUFHLFdBQVcsS0FBSyxXQUFXO0FBQ3BELGFBQUssTUFBTSxPQUFPO0FBQ2xCLGFBQUssSUFBSSxZQUFZLEtBQUssVUFBVSxJQUFJLEtBQUssVUFBVSxJQUFJLE9BQU87QUFDbEUsYUFBSyxjQUFjO0FBQUEsTUFDckI7QUFBQSxJQUNGO0FBQUEsSUFFUSwyQkFBaUM7QUFDdkMsVUFBSSxLQUFLLFVBQVUsU0FBUyxHQUFJO0FBQ2hDLGVBQVMsSUFBSSxHQUFHLElBQUksV0FBVyxLQUFLO0FBQ2xDLGlCQUFTLElBQUksR0FBRyxJQUFJLFdBQVcsS0FBSztBQUNsQyxnQkFBTSxJQUFJLEtBQUssSUFBSSxLQUFLLENBQUMsRUFBRSxDQUFDO0FBQzVCLGNBQUksRUFBRSxTQUFTLGFBQWEsQ0FBQyxFQUFFLGNBQWMsRUFBRSxVQUFXO0FBQzFELGNBQUksS0FBSyxPQUFPLElBQUksS0FBTTtBQUMxQixnQkFBTSxNQUFNLEtBQUssYUFBYSxHQUFHLENBQUM7QUFDbEMsZ0JBQU0sT0FBTyxLQUFLLE9BQU8sSUFBSTtBQUM3QixlQUFLLFVBQVUsS0FBSztBQUFBLFlBQ2xCLEdBQUcsSUFBSSxLQUFLLEtBQUssT0FBTyxJQUFJLE9BQU8sS0FBSyxXQUFXO0FBQUEsWUFDbkQsR0FBRyxJQUFJLEtBQUssS0FBSyxPQUFPLElBQUksT0FBTyxLQUFLLFdBQVc7QUFBQSxZQUNuRCxLQUFLLEtBQUssT0FBTyxJQUFJLE9BQU87QUFBQSxZQUM1QixJQUFJLE1BQU0sS0FBSyxPQUFPLElBQUk7QUFBQSxZQUMxQixNQUFNO0FBQUEsWUFDTixTQUFTLE1BQU0sS0FBSyxPQUFPLElBQUk7QUFBQSxZQUMvQixRQUFRLE9BQU8sTUFBTTtBQUFBLFlBQ3JCLE9BQU8sT0FBTyxXQUFXO0FBQUEsVUFDM0IsQ0FBQztBQUFBLFFBQ0g7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUFBLElBRVEseUJBQXlCLElBQWtCO0FBQ2pELGVBQVMsSUFBSSxLQUFLLFVBQVUsU0FBUyxHQUFHLEtBQUssR0FBRyxLQUFLO0FBQ25ELGNBQU0sSUFBSSxLQUFLLFVBQVUsQ0FBQztBQUMxQixVQUFFLFFBQVE7QUFDVixZQUFJLEVBQUUsUUFBUSxFQUFFLFNBQVM7QUFDdkIsZUFBSyxVQUFVLE9BQU8sR0FBRyxDQUFDO0FBQzFCO0FBQUEsUUFDRjtBQUNBLFVBQUUsS0FBSyxFQUFFLEtBQUs7QUFDZCxVQUFFLEtBQUssRUFBRSxLQUFLO0FBQ2QsVUFBRSxNQUFNO0FBQ1IsVUFBRSxNQUFNO0FBQUEsTUFDVjtBQUVBLGVBQVMsSUFBSSxLQUFLLGVBQWUsU0FBUyxHQUFHLEtBQUssR0FBRyxLQUFLO0FBQ3hELGNBQU0sS0FBSyxLQUFLLGVBQWUsQ0FBQztBQUNoQyxXQUFHLFFBQVE7QUFDWCxZQUFJLEdBQUcsUUFBUSxHQUFHLFNBQVM7QUFDekIsYUFBRyxLQUFLLFFBQVE7QUFDaEIsZUFBSyxlQUFlLE9BQU8sR0FBRyxDQUFDO0FBQy9CO0FBQUEsUUFDRjtBQUNBLFdBQUcsS0FBSyxLQUFLLEdBQUcsS0FBSztBQUNyQixXQUFHLEtBQUssU0FBUyxJQUFJLEdBQUcsT0FBTyxHQUFHLE9BQU87QUFBQSxNQUMzQztBQUFBLElBQ0Y7QUFBQSxJQUVRLG9CQUEwQjtBQUNoQyxZQUFNLFlBQVksb0JBQUksSUFBWTtBQUNsQyxpQkFBVyxLQUFLLEtBQUssSUFBSSxTQUFTO0FBQ2hDLGtCQUFVLElBQUksRUFBRSxFQUFFO0FBQ2xCLFlBQUksTUFBTSxLQUFLLGNBQWMsSUFBSSxFQUFFLEVBQUU7QUFDckMsWUFBSSxDQUFDLEtBQUs7QUFDUixnQkFBTSxLQUFLLElBQUksTUFBTSxHQUFHLEdBQUcsaUJBQWlCLEVBQUUsU0FBUyxFQUFFO0FBQ3pELGVBQUssY0FBYyxJQUFJLEVBQUUsSUFBSSxHQUFHO0FBQUEsUUFDbEM7QUFDQSxjQUFNLEtBQUssS0FBSyxTQUFTLEVBQUUsSUFBSSxLQUFLO0FBQ3BDLGNBQU0sS0FBSyxLQUFLLFNBQVMsRUFBRSxJQUFJLEtBQUs7QUFDcEMsY0FBTSxVQUFVLEVBQUUsT0FBTyxFQUFFO0FBQzNCLGNBQU0sU0FBUyxJQUFJLEtBQUssSUFBSSxLQUFLLGNBQWMsSUFBSSxVQUFVLEdBQUcsS0FBSyxPQUFPLFVBQVU7QUFDdEYsWUFBSSxZQUFZLElBQUksRUFBRTtBQUN0QixZQUFJLFNBQVcsS0FBSyxXQUFXLE9BQVEsTUFBTyxNQUFNO0FBQ3BELFlBQUksWUFBWSxLQUFLLGFBQWEsTUFBTSxFQUFFLEVBQUU7QUFDNUMsWUFBSSxVQUFVLE1BQU07QUFDbEIsY0FBSSxRQUFRLFFBQVE7QUFBQSxRQUN0QixPQUFPO0FBQ0wsY0FBSSxVQUFVO0FBQUEsUUFDaEI7QUFBQSxNQUNGO0FBRUEsaUJBQVcsQ0FBQyxJQUFJLEdBQUcsS0FBSyxLQUFLLGNBQWMsUUFBUSxHQUFHO0FBQ3BELFlBQUksQ0FBQyxVQUFVLElBQUksRUFBRSxHQUFHO0FBQ3RCLGNBQUksUUFBUTtBQUNaLGVBQUssY0FBYyxPQUFPLEVBQUU7QUFBQSxRQUM5QjtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsSUFFUSxxQkFBMkI7QUFDakMsWUFBTSxhQUFhLFFBQVEsS0FBSyxJQUFJLFNBQVMsVUFBVTtBQUN2RCxpQkFBVyxDQUFDLEdBQUcsR0FBRyxLQUFLLEtBQUssWUFBWSxRQUFRLEdBQUc7QUFDakQsY0FBTSxDQUFDLE9BQU8sS0FBSyxJQUFJLEVBQUUsTUFBTSxHQUFHO0FBQ2xDLGNBQU0sT0FBTyxLQUFLLElBQUksUUFBUSxPQUFPLEtBQUssR0FBRyxPQUFPLEtBQUssQ0FBQztBQUMxRCxZQUFJLENBQUMsS0FBTTtBQUVYLGNBQU0sYUFBYSxLQUFLLFNBQVMsU0FBUyxPQUFPLEtBQUssU0FBUyxZQUFZLE9BQU87QUFDbEYsY0FBTSxZQUFhLEtBQUssV0FBVyxhQUFjO0FBRWpELFlBQUksS0FBSyxXQUFXO0FBQ2xCLGNBQUksUUFBUSxPQUFRO0FBQ3BCLGNBQUksU0FBUyxZQUFZLEdBQUc7QUFBQSxRQUM5QixXQUFXLENBQUMsS0FBSyxZQUFZO0FBQzNCLGNBQUksUUFBUSxPQUFRO0FBQ3BCLGNBQUksU0FBUyxZQUFZLElBQUk7QUFBQSxRQUMvQixXQUFXLEtBQUssU0FBUyxXQUFXO0FBQ2xDLGdCQUFNLE9BQU8sS0FBSyxJQUFJLEtBQUssYUFBYSxNQUFNLEtBQUssVUFBVTtBQUM3RCxjQUFJLFNBQVMsYUFBYSxJQUFJLE9BQU8sV0FBVztBQUVoRCxjQUFJLE9BQU8sS0FBSztBQUNkLGdCQUFJLFVBQVU7QUFBQSxVQUNoQixPQUFPO0FBQ0wsZ0JBQUksUUFBUSxRQUFRO0FBQUEsVUFDdEI7QUFBQSxRQUNGLFdBQVcsS0FBSyxTQUFTLFFBQVE7QUFDL0IsZ0JBQU0sT0FBTyxLQUFLLElBQUksS0FBSyxhQUFhLEdBQUc7QUFDM0MsY0FBSSxTQUFTLGFBQWEsSUFBSSxPQUFPLEtBQUs7QUFDMUMsY0FBSSxVQUFVO0FBQUEsUUFDaEIsT0FBTztBQUNMLGNBQUksVUFBVTtBQUNkLGNBQUksU0FBUyxTQUFTO0FBQUEsUUFDeEI7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUFBLElBRVEsb0JBQTBCO0FBQ2hDLFdBQUssUUFBUSxNQUFNO0FBQ25CLFdBQUssUUFBUSxNQUFNO0FBQ25CLFdBQUssTUFBTSxNQUFNO0FBRWpCLFlBQU0sS0FBSyxLQUFLO0FBQ2hCLFlBQU0sTUFBTTtBQUdaLFdBQUssUUFBUSxVQUFVLFFBQVUsSUFBSTtBQUNyQyxXQUFLLFFBQVE7QUFBQSxRQUNYLEtBQUssU0FBUztBQUFBLFFBQ2QsS0FBSyxTQUFTO0FBQUEsUUFDZCxLQUFLLFNBQVMsTUFBTTtBQUFBLFFBQ3BCLEtBQUssU0FBUyxNQUFNO0FBQUEsUUFDcEI7QUFBQSxNQUNGO0FBQ0EsV0FBSyxRQUFRLFVBQVUsR0FBRyxVQUFVLElBQUk7QUFDeEMsV0FBSyxRQUFRO0FBQUEsUUFDWCxLQUFLLFNBQVM7QUFBQSxRQUNkLEtBQUssU0FBUztBQUFBLFFBQ2QsS0FBSyxTQUFTLE1BQU07QUFBQSxRQUNwQixLQUFLLFNBQVMsTUFBTTtBQUFBLFFBQ3BCO0FBQUEsTUFDRjtBQUVBLFlBQU0sUUFBUSxNQUFNLE1BQU0sS0FBSyxJQUFJLEtBQUssYUFBYSxDQUFHO0FBR3hELGVBQVMsSUFBSSxHQUFHLElBQUksV0FBVyxLQUFLO0FBQ2xDLGlCQUFTLElBQUksR0FBRyxJQUFJLFdBQVcsS0FBSztBQUNsQyxnQkFBTSxJQUFJLEtBQUssSUFBSSxLQUFLLENBQUMsRUFBRSxDQUFDO0FBQzVCLGdCQUFNLEtBQUssS0FBSyxTQUFTLElBQUk7QUFDN0IsZ0JBQU0sS0FBSyxLQUFLLFNBQVMsSUFBSTtBQUU3QixjQUFJLEVBQUUsU0FBUyxjQUFjO0FBQzNCLGlCQUFLLFFBQVEsVUFBVSxTQUFVLE9BQU8sUUFBUSxJQUFJO0FBQ3BELGlCQUFLLFFBQVEsZ0JBQWdCLEtBQUssR0FBRyxLQUFLLEdBQUcsS0FBSyxHQUFHLEtBQUssR0FBRyxDQUFDO0FBQzlELGlCQUFLLFFBQVEsVUFBVSxLQUFLLFNBQVUsT0FBTyxRQUFRLElBQUk7QUFDekQsaUJBQUssUUFBUSxrQkFBa0IsS0FBSyxHQUFHLEtBQUssR0FBRyxLQUFLLEdBQUcsS0FBSyxHQUFHLENBQUM7QUFFaEUsaUJBQUssUUFBUSxVQUFVLEdBQUcsU0FBVSxJQUFJO0FBQ3hDLGlCQUFLLFFBQVEsWUFBWSxLQUFLLEdBQUcsS0FBSyxLQUFLLEdBQUcsS0FBSyxLQUFLLEdBQUcsS0FBSyxDQUFDO0FBQ2pFO0FBQUEsVUFDRjtBQUdBLGVBQUssUUFBUSxVQUFVLEdBQUcsVUFBVSxJQUFJO0FBQ3hDLGVBQUssUUFBUSxrQkFBa0IsS0FBSyxHQUFHLEtBQUssR0FBRyxLQUFLLEdBQUcsS0FBSyxHQUFHLENBQUM7QUFHaEUsY0FBSSxFQUFFLFVBQVU7QUFDZCxpQkFBSyxRQUFRLFVBQVUsU0FBVSxJQUFJO0FBQ3JDLGlCQUFLLFFBQVEsZ0JBQWdCLEtBQUssR0FBRyxLQUFLLEdBQUcsS0FBSyxHQUFHLEtBQUssR0FBRyxDQUFDO0FBQzlELGlCQUFLLFFBQVEsVUFBVSxHQUFHLFNBQVUsSUFBSTtBQUN4QyxpQkFBSyxRQUFRLGtCQUFrQixLQUFLLEdBQUcsS0FBSyxHQUFHLEtBQUssR0FBRyxLQUFLLEdBQUcsQ0FBQztBQUFBLFVBQ2xFO0FBR0EsY0FDRSxLQUFLLElBQUksV0FBVyxhQUNwQixLQUFLLElBQUksaUJBQWlCLFdBQzFCLEVBQUUsU0FBUyxTQUNYO0FBQ0Esa0JBQU0sUUFBUSxLQUFLLElBQUksV0FBVyxHQUFHLEdBQUcsS0FBSyxJQUFJLFlBQVk7QUFDN0QsZ0JBQUksTUFBTSxJQUFJO0FBQ1osbUJBQUssUUFBUSxVQUFVLFVBQVUsT0FBTyxRQUFRLElBQUk7QUFDcEQsbUJBQUssUUFBUSxnQkFBZ0IsS0FBSyxHQUFHLEtBQUssR0FBRyxLQUFLLEdBQUcsS0FBSyxHQUFHLENBQUM7QUFBQSxZQUNoRTtBQUFBLFVBQ0Y7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUdBLGVBQVMsSUFBSSxHQUFHLElBQUksV0FBVyxLQUFLO0FBQ2xDLGlCQUFTLElBQUksR0FBRyxJQUFJLFdBQVcsS0FBSztBQUNsQyxnQkFBTSxJQUFJLEtBQUssSUFBSSxLQUFLLENBQUMsRUFBRSxDQUFDO0FBQzVCLGNBQUksRUFBRSxTQUFTLFdBQVcsRUFBRSxTQUFTLGFBQWM7QUFFbkQsZ0JBQU0sS0FBSyxLQUFLLGFBQWEsR0FBRyxDQUFDO0FBQ2pDLGdCQUFNLGVBQWUsS0FBSyxNQUFNLElBQUksU0FBUyxJQUFJLE9BQU87QUFDeEQsZ0JBQU0sUUFBUSxLQUFLLElBQUksTUFBTSxPQUFPLGVBQWUsSUFBSTtBQUd2RCxnQkFBTSxZQUFnQztBQUFBLFlBQ3BDLENBQUMsSUFBSSxHQUFHLENBQUM7QUFBQSxZQUNULENBQUMsR0FBRyxJQUFJLENBQUM7QUFBQSxVQUNYO0FBQ0EscUJBQVcsQ0FBQyxJQUFJLEVBQUUsS0FBSyxXQUFXO0FBQ2hDLGtCQUFNLEtBQUssS0FBSyxJQUFJLFFBQVEsSUFBSSxFQUFFO0FBQ2xDLGdCQUFJLENBQUMsTUFBTSxHQUFHLFNBQVMsV0FBVyxHQUFHLFNBQVMsYUFBYztBQUM1RCxrQkFBTSxLQUFLLEtBQUssYUFBYSxJQUFJLEVBQUU7QUFDbkMsa0JBQU0sV0FBVyxFQUFFLGNBQWMsR0FBRyxjQUFjLENBQUMsRUFBRSxhQUFhLENBQUMsR0FBRztBQUN0RSxrQkFBTSxhQUFhLFdBQVcsV0FBVztBQUN6QyxrQkFBTSxhQUFhLFdBQVcsV0FBVztBQUN6QyxrQkFBTSxZQUFZLFdBQVcsV0FBVztBQUV4QyxrQkFBTSxRQUFRLEtBQUssSUFBSSxHQUFHLEtBQUssT0FBTyxLQUFLO0FBRTNDLGlCQUFLLFFBQVEsVUFBVSxRQUFRLEdBQUcsWUFBWSxXQUFXLE9BQU8sSUFBSTtBQUNwRSxpQkFBSyxRQUFRLFlBQVksR0FBRyxHQUFHLEdBQUcsR0FBRyxHQUFHLEdBQUcsR0FBRyxDQUFDO0FBRS9DLGlCQUFLLFFBQVEsVUFBVSxPQUFPLFlBQVksSUFBSTtBQUM5QyxpQkFBSyxRQUFRLFlBQVksR0FBRyxHQUFHLEdBQUcsR0FBRyxHQUFHLEdBQUcsR0FBRyxDQUFDO0FBRS9DLGlCQUFLLFFBQVEsVUFBVSxRQUFRLE1BQU0sWUFBWSxJQUFJO0FBQ3JELGlCQUFLLFFBQVEsWUFBWSxHQUFHLEdBQUcsR0FBRyxHQUFHLEdBQUcsR0FBRyxHQUFHLENBQUM7QUFFL0MsaUJBQUssUUFBUSxVQUFVLFFBQVEsTUFBTSxXQUFXLE9BQU8sUUFBUSxJQUFJO0FBQ25FLGlCQUFLLFFBQVEsWUFBWSxHQUFHLEdBQUcsR0FBRyxHQUFHLEdBQUcsR0FBRyxHQUFHLENBQUM7QUFBQSxVQUNqRDtBQUdBLGNBQUksRUFBRSxTQUFTLGNBQWM7QUFDM0Isa0JBQU0sUUFBUSxLQUFLLElBQUksR0FBRyxLQUFLLE9BQU8sS0FBSztBQUMzQyxrQkFBTSxVQUFVLEVBQUUsWUFBWSxXQUFXLEVBQUUsYUFBYSxXQUFXO0FBQ25FLGtCQUFNLFdBQVcsRUFBRSxZQUFZLFdBQVcsRUFBRSxhQUFhLFdBQVc7QUFFcEUsaUJBQUssUUFBUSxVQUFVLFNBQVMsSUFBSTtBQUNwQyxpQkFBSyxRQUFRLFdBQVcsR0FBRyxHQUFHLEdBQUcsR0FBRyxRQUFRLENBQUM7QUFDN0MsaUJBQUssUUFBUSxVQUFVLFNBQVMsSUFBSTtBQUNwQyxpQkFBSyxRQUFRLFdBQVcsR0FBRyxHQUFHLEdBQUcsR0FBRyxLQUFLO0FBQ3pDLGlCQUFLLFFBQVEsVUFBVSxVQUFVLElBQUk7QUFDckMsaUJBQUssUUFBUSxXQUFXLEdBQUcsR0FBRyxHQUFHLEdBQUcsUUFBUSxJQUFJO0FBQUEsVUFDbEQ7QUFHQSxjQUFJLEVBQUUsV0FBVztBQUNmLGlCQUFLLE1BQU0sVUFBVSxLQUFLLFVBQVUsSUFBSTtBQUN4QyxrQkFBTSxJQUFJLEtBQUs7QUFDZixpQkFBSyxNQUFNLFlBQVksR0FBRyxJQUFJLEdBQUcsR0FBRyxJQUFJLElBQUksS0FBSyxHQUFHLElBQUksSUFBSSxLQUFLLEdBQUcsSUFBSSxJQUFJLEdBQUc7QUFDL0UsaUJBQUssTUFBTSxZQUFZLEdBQUcsSUFBSSxJQUFJLEtBQUssR0FBRyxJQUFJLElBQUksS0FBSyxHQUFHLElBQUksSUFBSSxLQUFLLEdBQUcsSUFBSSxJQUFJLEdBQUc7QUFDckYsaUJBQUssTUFBTSxZQUFZLEdBQUcsSUFBSSxJQUFJLEtBQUssR0FBRyxJQUFJLElBQUksS0FBSyxHQUFHLElBQUksSUFBSSxLQUFLLEdBQUcsSUFBSSxJQUFJLEdBQUc7QUFHckYsaUJBQUssTUFBTSxVQUFVLEdBQUcsVUFBVSxPQUFPLFFBQVEsR0FBRztBQUNwRCxpQkFBSyxNQUFNLGFBQWEsR0FBRyxHQUFHLEdBQUcsR0FBRyxLQUFLLElBQUk7QUFBQSxVQUMvQztBQUFBLFFBQ0Y7QUFBQSxNQUNGO0FBR0EsaUJBQVcsS0FBSyxLQUFLLElBQUksU0FBUztBQUNoQyxjQUFNLEtBQUssS0FBSyxTQUFTLEVBQUUsSUFBSTtBQUMvQixjQUFNLEtBQUssS0FBSyxTQUFTLEVBQUUsSUFBSTtBQUMvQixjQUFNLE1BQU0sS0FBSyxJQUFJLEdBQUcsRUFBRSxPQUFPLEVBQUUsT0FBTztBQUMxQyxjQUFNLFNBQVMsRUFBRSxTQUFTO0FBRTFCLGFBQUssTUFBTSxVQUFVLEtBQUssTUFBTSxNQUFNLFdBQVcsVUFBVSxPQUFPLE1BQU0sR0FBRztBQUMzRSxhQUFLLE1BQU0sYUFBYSxJQUFJLElBQUksVUFBVSxNQUFNLE1BQU0sSUFBSTtBQUFBLE1BQzVEO0FBR0EsaUJBQVcsS0FBSyxLQUFLLFdBQVc7QUFDOUIsY0FBTSxRQUFRLEtBQUssSUFBSSxHQUFHLElBQUksRUFBRSxPQUFPLEVBQUUsT0FBTztBQUNoRCxhQUFLLE1BQU0sVUFBVSxFQUFFLE9BQU8sUUFBUSxHQUFHO0FBQ3pDLGFBQUssTUFBTSxXQUFXLEVBQUUsR0FBRyxFQUFFLEdBQUcsRUFBRSxNQUFNO0FBQUEsTUFDMUM7QUFBQSxJQUNGO0FBQUEsSUFFUSxtQkFBeUI7QUFDL0IsV0FBSyxXQUFXLE1BQU07QUFDdEIsVUFBSSxLQUFLLElBQUksV0FBVyxhQUFhLENBQUMsS0FBSyxXQUFXO0FBQ3BELGFBQUssVUFBVSxXQUFXLEtBQUs7QUFDL0I7QUFBQSxNQUNGO0FBRUEsWUFBTSxFQUFFLElBQUksR0FBRyxJQUFJLEtBQUs7QUFDeEIsWUFBTSxPQUF3QixLQUFLLElBQUksUUFBUSxJQUFJLEVBQUU7QUFDckQsVUFBSSxDQUFDLE1BQU07QUFDVCxhQUFLLFVBQVUsV0FBVyxLQUFLO0FBQy9CO0FBQUEsTUFDRjtBQUVBLFlBQU0sS0FBSyxLQUFLO0FBQ2hCLFlBQU0sS0FBSyxLQUFLLFNBQVMsS0FBSztBQUM5QixZQUFNLEtBQUssS0FBSyxTQUFTLEtBQUs7QUFDOUIsWUFBTSxRQUFRLEtBQUssSUFBSSxXQUFXLElBQUksSUFBSSxLQUFLLElBQUksWUFBWTtBQUUvRCxZQUFNLGNBQ0osS0FBSyxJQUFJLGlCQUFpQixVQUN0QixNQUFNLEtBQ0osVUFDQSxVQUNGLE1BQU0sS0FDSixVQUNBO0FBRVIsV0FBSyxXQUFXLFVBQVUsS0FBSyxhQUFhLElBQUk7QUFDaEQsV0FBSyxXQUFXLGtCQUFrQixLQUFLLEdBQUcsS0FBSyxHQUFHLEtBQUssR0FBRyxLQUFLLEdBQUcsQ0FBQztBQUNuRSxXQUFLLFdBQVcsVUFBVSxhQUFhLElBQUk7QUFDM0MsV0FBSyxXQUFXLGdCQUFnQixLQUFLLEdBQUcsS0FBSyxHQUFHLEtBQUssR0FBRyxLQUFLLEdBQUcsQ0FBQztBQUdqRSxVQUFJLEtBQUssSUFBSSxpQkFBaUIsV0FBVyxNQUFNLElBQUk7QUFDakQsYUFBSyxXQUFXLFVBQVUsS0FBSyxTQUFVLElBQUk7QUFDN0MsY0FBTSxLQUFLLEtBQUssSUFBSSxHQUFHLEtBQUssQ0FBQztBQUM3QixjQUFNLEtBQUssS0FBSyxJQUFJLEdBQUcsS0FBSyxDQUFDO0FBQzdCLGNBQU0sS0FBSyxLQUFLLElBQUksWUFBWSxHQUFHLEtBQUssQ0FBQztBQUN6QyxjQUFNLEtBQUssS0FBSyxJQUFJLFlBQVksR0FBRyxLQUFLLENBQUM7QUFDekMsYUFBSyxXQUFXO0FBQUEsVUFDZCxLQUFLLFNBQVMsS0FBSyxLQUFLO0FBQUEsVUFDeEIsS0FBSyxTQUFTLEtBQUssS0FBSztBQUFBLFdBQ3ZCLEtBQUssS0FBSyxLQUFLLEtBQUs7QUFBQSxXQUNwQixLQUFLLEtBQUssS0FBSyxLQUFLO0FBQUEsVUFDckI7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUdBLFVBQUksUUFBUTtBQUNaLFVBQUksS0FBSyxhQUFhLEtBQUssSUFBSSxpQkFBaUIsU0FBUztBQUN2RCxnQkFBUTtBQUFBLE1BQ1YsV0FBVyxNQUFNLE1BQU0sS0FBSyxJQUFJLGlCQUFpQixTQUFTO0FBQ3hELGNBQU0sUUFBUSxLQUFLLElBQUksb0JBQW9CLElBQUksSUFBSSxLQUFLLElBQUksWUFBWTtBQUN4RSxnQkFBUSxRQUFRLElBQUksSUFBSSxLQUFLLFdBQVE7QUFBQSxNQUN2QyxXQUFXLEtBQUssSUFBSSxpQkFBaUIsV0FBVyxNQUFNLElBQUk7QUFDeEQsZ0JBQVE7QUFBQSxNQUNWO0FBRUEsVUFBSSxPQUFPO0FBQ1QsYUFBSyxVQUFVLFFBQVEsS0FBSztBQUM1QixhQUFLLFVBQVUsWUFBWSxLQUFLLEtBQUssS0FBSyxLQUFLLElBQUksSUFBSSxLQUFLLENBQUMsQ0FBQztBQUM5RCxhQUFLLFVBQVUsV0FBVyxJQUFJO0FBQUEsTUFDaEMsT0FBTztBQUNMLGFBQUssVUFBVSxXQUFXLEtBQUs7QUFBQSxNQUNqQztBQUFBLElBQ0Y7QUFBQSxFQUNGOzs7QUN0eEJBLHFCQUF5QjtBQUd6QixNQUFPLHdCQUFRLGFBQUFDOzs7QUNpQ2YsTUFBTSxnQkFBZ0I7QUFBQSxJQUNwQixDQUFDLEdBQUcsQ0FBQztBQUFBLElBQ0wsQ0FBQyxJQUFJLENBQUM7QUFBQSxJQUNOLENBQUMsR0FBRyxDQUFDO0FBQUEsSUFDTCxDQUFDLEdBQUcsRUFBRTtBQUFBLEVBQ1I7QUFFTyxNQUFNLFVBQU4sY0FBc0Isc0JBQXdCO0FBQUEsSUFDNUMsT0FBTztBQUFBLElBQ1AsT0FBTztBQUFBLElBQ1AsT0FBcUIsQ0FBQztBQUFBLElBQ3RCLFVBQTRCLENBQUM7QUFBQSxJQUM3QixTQUFxQjtBQUFBLElBQ3JCLGFBQWE7QUFBQSxJQUNiLGVBQXVCO0FBQUEsSUFDdkIsTUFBTTtBQUFBLElBQ04sY0FBYztBQUFBLElBQ2Qsa0JBQWtCO0FBQUEsSUFDbEIsZUFBZTtBQUFBLElBQ2YsZUFBZTtBQUFBLElBQ2YsY0FBYztBQUFBLElBQ2QsYUFBYTtBQUFBLElBQ2Isa0JBQWtCO0FBQUEsSUFDbEIsYUFBYTtBQUFBLElBQ2IsaUJBQWlCO0FBQUEsSUFDakIsVUFBVTtBQUFBLElBQ1YsU0FBUztBQUFBLElBQ1QsV0FBMEIsRUFBRSxTQUFTLEdBQUcsUUFBUSxHQUFHLGFBQWEsRUFBRTtBQUFBLElBRWxFLGdCQUFnQjtBQUFBO0FBQUEsSUFDZixnQkFBZ0I7QUFBQSxJQUNoQixtQkFBbUI7QUFBQSxJQUNuQixlQUFlO0FBQUEsSUFDZixXQUFXO0FBQUEsSUFFbkIsY0FBYztBQUNaLFlBQU07QUFDTixXQUFLLFVBQVUsR0FBRyxPQUFPO0FBQUEsSUFDM0I7QUFBQSxJQUVBLElBQVcsUUFBcUI7QUFDOUIsYUFBTyxPQUFPLEtBQUssVUFBVSxLQUFLLE9BQU8sQ0FBQztBQUFBLElBQzVDO0FBQUEsSUFFUSxPQUFlO0FBRXJCLFdBQUssV0FBWSxLQUFLLEtBQUssU0FBUyxLQUFLLFFBQVEsSUFBSSxlQUFnQjtBQUNyRSxhQUFPLEtBQUssV0FBVztBQUFBLElBQ3pCO0FBQUEsSUFFTyxVQUFVLEtBQWEsYUFBeUIsV0FBaUI7QUFDdEUsV0FBSyxhQUFhLEtBQUssSUFBSSxHQUFHLEtBQUssSUFBSSxPQUFPLFNBQVMsR0FBRyxHQUFHLENBQUM7QUFDOUQsWUFBTSxNQUFNLEtBQUs7QUFDakIsV0FBSyxTQUFTO0FBQ2QsV0FBSyxNQUFNLElBQUk7QUFDZixXQUFLLGNBQWM7QUFDbkIsV0FBSyxrQkFBa0I7QUFDdkIsV0FBSyxlQUFlO0FBQ3BCLFdBQUssZUFBZTtBQUNwQixXQUFLLFVBQVU7QUFDZixXQUFLLFNBQVM7QUFDZCxXQUFLLFdBQVcsRUFBRSxTQUFTLEdBQUcsUUFBUSxHQUFHLGFBQWEsRUFBRTtBQUN4RCxXQUFLLFVBQVUsQ0FBQztBQUNoQixXQUFLLGdCQUFnQjtBQUNyQixXQUFLLGdCQUFnQixJQUFJO0FBQ3pCLFdBQUssbUJBQW1CLElBQUksc0JBQXNCLElBQUksTUFBTTtBQUM1RCxXQUFLLFdBQVcsT0FBTyxLQUFLLGFBQWE7QUFFekMsV0FBSyxPQUFPLENBQUM7QUFDYixlQUFTLElBQUksR0FBRyxJQUFJLEtBQUssTUFBTSxLQUFLO0FBQ2xDLGNBQU0sTUFBa0IsQ0FBQztBQUN6QixpQkFBUyxJQUFJLEdBQUcsSUFBSSxLQUFLLE1BQU0sS0FBSztBQUNsQyxnQkFBTSxTQUFTLE1BQU0sV0FBVyxNQUFNO0FBQ3RDLGdCQUFNLGVBQWUsS0FBSyxpQkFBaUIsR0FBRyxHQUFHLElBQUksV0FBVyxDQUFDO0FBQ2pFLGNBQUksS0FBSztBQUFBLFlBQ1AsSUFBSTtBQUFBLFlBQ0osSUFBSTtBQUFBLFlBQ0osTUFBTSxTQUFTLFNBQVMsZUFBZSxlQUFlO0FBQUEsWUFDdEQsWUFBWTtBQUFBLFlBQ1osV0FBVztBQUFBLFlBQ1gsVUFBVTtBQUFBLFlBQ1YsYUFBYTtBQUFBLFlBQ2IsZUFBZTtBQUFBLFlBQ2YsYUFBYSxJQUFJLE9BQU8sSUFBSSxTQUFTLEtBQUssS0FBSztBQUFBLFlBQy9DLGdCQUFnQjtBQUFBLFVBQ2xCLENBQUM7QUFBQSxRQUNIO0FBQ0EsYUFBSyxLQUFLLEtBQUssR0FBRztBQUFBLE1BQ3BCO0FBR0EsV0FBSyxLQUFLLE9BQU8sRUFBRSxVQUFVLENBQUMsRUFBRSxPQUFPO0FBQ3ZDLFdBQUssS0FBSyxPQUFPLEVBQUUsVUFBVSxDQUFDLEVBQUUsT0FBTztBQUV2QyxXQUFLLGtCQUFrQjtBQUN2QixXQUFLLEtBQUssY0FBYztBQUFBLElBQzFCO0FBQUEsSUFFTyxXQUFXLElBQVksSUFBcUI7QUFDakQsYUFBTyxNQUFNLEtBQUssS0FBSyxLQUFLLFFBQVEsTUFBTSxLQUFLLEtBQUssS0FBSztBQUFBLElBQzNEO0FBQUEsSUFFTyxRQUFRLElBQVksSUFBNkI7QUFDdEQsVUFBSSxDQUFDLEtBQUssV0FBVyxJQUFJLEVBQUUsRUFBRyxRQUFPO0FBQ3JDLGFBQU8sS0FBSyxLQUFLLEVBQUUsRUFBRSxFQUFFO0FBQUEsSUFDekI7QUFBQSxJQUVRLGlCQUFpQixJQUFZLElBQVksV0FBbUIsT0FBd0I7QUFDMUYsVUFBSSxPQUFPLFdBQVcsT0FBTyxRQUFTLFFBQU87QUFDN0MsVUFBSSxZQUFZLEdBQUc7QUFDakIsWUFDRSxLQUFLLGFBQ0wsTUFBTSxLQUFLLE9BQU8sYUFDbEIsS0FBSyxhQUNMLE1BQU0sS0FBSyxPQUFPLFdBQ2xCO0FBQ0EsaUJBQU87QUFBQSxRQUNUO0FBQUEsTUFDRjtBQUNBLFVBQUksUUFBUSxHQUFHO0FBRWIsY0FBTSxPQUFPO0FBQ2IsY0FBTSxPQUFPLEtBQUssT0FBTyxJQUFJO0FBQzdCLGNBQU0sT0FBTztBQUNiLGNBQU0sT0FBTyxLQUFLLE9BQU8sSUFBSTtBQUM3QixjQUFNLEtBQUssS0FBSyxJQUFJLEtBQUssTUFBTSxPQUFPLEVBQUU7QUFDeEMsY0FBTSxLQUFLLEtBQUssSUFBSSxLQUFLLE1BQU0sT0FBTyxFQUFFO0FBQ3hDLFlBQUksS0FBSyxNQUFNLEVBQUcsUUFBTztBQUFBLE1BQzNCO0FBQ0EsYUFBTztBQUFBLElBQ1Q7QUFBQSxJQUVPLGFBQWEsTUFBZ0M7QUFDbEQsVUFBSSxDQUFDLFFBQVEsS0FBSyxVQUFXLFFBQU87QUFDcEMsYUFDRSxLQUFLLFNBQVMsVUFDZCxLQUFLLFNBQVMsZ0JBQ2QsS0FBSyxTQUFTLGFBQ2QsS0FBSyxTQUFTO0FBQUEsSUFFbEI7QUFBQSxJQUVPLFdBQVcsSUFBWSxJQUFZLE1BQWdEO0FBQ3hGLFlBQU0sT0FBTyxLQUFLLFFBQVEsSUFBSSxFQUFFO0FBQ2hDLFVBQUksQ0FBQyxLQUFNLFFBQU8sRUFBRSxJQUFJLE9BQU8sUUFBUSxnQkFBZ0I7QUFFdkQsVUFBSSxTQUFTLFNBQVM7QUFDcEIsWUFBSSxLQUFLLFNBQVMsT0FBUSxRQUFPLEVBQUUsSUFBSSxPQUFPLFFBQVEsNEJBQTRCO0FBQ2xGLFlBQUksS0FBSyxTQUFTLFdBQVcsS0FBSyxTQUFTLGNBQWM7QUFDdkQsaUJBQU8sRUFBRSxJQUFJLE9BQU8sUUFBUSxtQkFBbUI7QUFBQSxRQUNqRDtBQUNBLGVBQU8sRUFBRSxJQUFJLEtBQUs7QUFBQSxNQUNwQjtBQUVBLFVBQUksS0FBSyxTQUFTLGNBQWM7QUFDOUIsZUFBTyxFQUFFLElBQUksT0FBTyxRQUFRLHFDQUFxQztBQUFBLE1BQ25FO0FBR0EsVUFBSSxLQUFLLFdBQVc7QUFDbEIsWUFBSSxLQUFLLE1BQU0sR0FBSSxRQUFPLEVBQUUsSUFBSSxPQUFPLFFBQVEsaUNBQWlDO0FBQ2hGLGVBQU8sRUFBRSxJQUFJLEtBQUs7QUFBQSxNQUNwQjtBQUVBLFVBQUksS0FBSyxTQUFTLFNBQVM7QUFDekIsZUFBTyxFQUFFLElBQUksT0FBTyxRQUFRLHFDQUFxQztBQUFBLE1BQ25FO0FBRUEsWUFBTSxPQUFPLFdBQVcsSUFBSTtBQUM1QixVQUFJLEtBQUssTUFBTSxNQUFNO0FBQ25CLGVBQU8sRUFBRSxJQUFJLE9BQU8sUUFBUSxRQUFRLElBQUksT0FBTztBQUFBLE1BQ2pEO0FBR0EsVUFBSSxvQkFBb0I7QUFDeEIsaUJBQVcsQ0FBQyxJQUFJLEVBQUUsS0FBSyxlQUFlO0FBQ3BDLGNBQU0sS0FBSyxLQUFLLFFBQVEsS0FBSyxJQUFJLEtBQUssRUFBRTtBQUN4QyxZQUNFLE9BQ0MsR0FBRyxTQUFTLFVBQ1gsR0FBRyxTQUFTLGdCQUNaLEdBQUcsU0FBUyxXQUNaLEdBQUcsU0FBUyxZQUNkO0FBQ0EsOEJBQW9CO0FBQ3BCO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFDQSxVQUFJLENBQUMsbUJBQW1CO0FBQ3RCLGVBQU8sRUFBRSxJQUFJLE9BQU8sUUFBUSxxQ0FBcUM7QUFBQSxNQUNuRTtBQUVBLGFBQU8sRUFBRSxJQUFJLEtBQUs7QUFBQSxJQUNwQjtBQUFBO0FBQUEsSUFHTyxvQkFBb0IsSUFBWSxJQUFZLE1BQXNCO0FBQ3ZFLFVBQUksU0FBUyxRQUFTLFFBQU87QUFDN0IsWUFBTSxPQUFPLEtBQUssUUFBUSxJQUFJLEVBQUU7QUFDaEMsVUFBSSxDQUFDLFFBQVEsS0FBSyxTQUFTLFFBQVMsUUFBTztBQUMzQyxZQUFNLGNBQWMsSUFBSSxLQUFLLFNBQVMsVUFBVTtBQUNoRCxVQUFJLE9BQU87QUFDWCxpQkFBVyxDQUFDLElBQUksRUFBRSxLQUFLLGVBQWU7QUFDcEMsY0FBTSxLQUFLLEtBQUssUUFBUSxLQUFLLElBQUksS0FBSyxFQUFFO0FBQ3hDLFlBQUksTUFBTSxHQUFHLFNBQVMsUUFBUztBQUFBLE1BQ2pDO0FBQ0EsVUFBSSxTQUFTLGFBQWMsUUFBTyxLQUFLLE1BQU0sTUFBTSxXQUFXO0FBQzlELFVBQUksU0FBUyxRQUFTLFFBQU8sS0FBSyxNQUFNLElBQUksV0FBVztBQUN2RCxVQUFJLFNBQVMsV0FBVztBQUN0QixlQUFPLEtBQUssT0FBTyxLQUFLLE9BQU8sS0FBSyxXQUFXO0FBQUEsTUFDakQ7QUFDQSxhQUFPO0FBQUEsSUFDVDtBQUFBLElBRU8sWUFBWSxJQUFZLElBQVksT0FBZSxLQUFLLGNBQXVCO0FBQ3BGLFVBQUksS0FBSyxXQUFXLFVBQVcsUUFBTztBQUN0QyxZQUFNLFFBQVEsS0FBSyxXQUFXLElBQUksSUFBSSxJQUFJO0FBQzFDLFVBQUksQ0FBQyxNQUFNLElBQUk7QUFDYixZQUFJLE1BQU0sVUFBVSxTQUFTLFNBQVM7QUFDcEMsZUFBSyxLQUFLLFNBQVMsTUFBTSxRQUFRLE1BQU07QUFBQSxRQUN6QztBQUNBLGVBQU87QUFBQSxNQUNUO0FBRUEsWUFBTSxPQUFPLEtBQUssS0FBSyxFQUFFLEVBQUUsRUFBRTtBQUU3QixVQUFJLFNBQVMsU0FBUztBQUNwQixjQUFNLE9BQU8sS0FBSztBQUNsQixjQUFNLFdBQ0osU0FBUyxlQUNMLFdBQVcsYUFDWCxTQUFTLFlBQ1AsV0FBVyxVQUNYLFNBQVMsVUFDUCxXQUFXLFFBQ1g7QUFDVixjQUFNLFNBQVMsS0FBSyxNQUFNLFdBQVcsR0FBRztBQUN4QyxhQUFLLE9BQU87QUFDWixhQUFLLFlBQVk7QUFDakIsYUFBSyxpQkFBaUI7QUFDdEIsYUFBSyxPQUFPO0FBQ1osYUFBSyxrQkFBa0I7QUFDdkIsYUFBSyxLQUFLLFVBQVUsTUFBTSxNQUFNO0FBQ2hDLGFBQUssS0FBSyxjQUFjO0FBQ3hCLGVBQU87QUFBQSxNQUNUO0FBR0EsVUFBSSxLQUFLLFdBQVc7QUFDbEIsYUFBSyxPQUFPO0FBQ1osYUFBSyxZQUFZO0FBQ2pCLGFBQUssaUJBQWlCO0FBQ3RCLGFBQUssa0JBQWtCO0FBQ3ZCLGFBQUssS0FBSyxZQUFZLElBQUk7QUFDMUIsYUFBSyxLQUFLLGNBQWM7QUFDeEIsZUFBTztBQUFBLE1BQ1Q7QUFFQSxZQUFNLE9BQU8sV0FBVyxJQUFJO0FBQzVCLFdBQUssT0FBTztBQUNaLFdBQUssT0FBTztBQUNaLFdBQUssWUFBWTtBQUNqQixXQUFLLGlCQUFpQjtBQUN0QixXQUFLLGtCQUFrQjtBQUN2QixXQUFLLEtBQUssVUFBVSxNQUFNLElBQUk7QUFDOUIsV0FBSyxLQUFLLGNBQWM7QUFDeEIsYUFBTztBQUFBLElBQ1Q7QUFBQSxJQUVPLGVBQWUsSUFBdUI7QUFDM0MsWUFBTSxPQUFPLGFBQWEsRUFBRTtBQUM1QixZQUFNLE1BQU0sS0FBSyxTQUFTLEVBQUU7QUFDNUIsYUFBTyxLQUFLLFdBQVcsTUFBTSxLQUFLO0FBQUEsSUFDcEM7QUFBQSxJQUVPLFdBQVcsSUFBd0I7QUFDeEMsVUFBSSxLQUFLLFdBQVcsVUFBVyxRQUFPO0FBQ3RDLFlBQU0sT0FBTyxhQUFhLEVBQUU7QUFDNUIsWUFBTSxNQUFNLEtBQUssU0FBUyxFQUFFO0FBQzVCLFVBQUksT0FBTyxLQUFLLFNBQVUsUUFBTztBQUNqQyxZQUFNLE9BQU8sS0FBSyxlQUFlLEVBQUU7QUFDbkMsVUFBSSxLQUFLLE1BQU0sTUFBTTtBQUNuQixhQUFLLEtBQUssU0FBUyxRQUFRLElBQUksWUFBWSxLQUFLLElBQUksSUFBSSxNQUFNO0FBQzlELGVBQU87QUFBQSxNQUNUO0FBQ0EsV0FBSyxPQUFPO0FBQ1osV0FBSyxTQUFTLEVBQUUsSUFBSSxNQUFNO0FBQzFCLFdBQUssa0JBQWtCO0FBQ3ZCLFdBQUssS0FBSyxpQkFBaUIsSUFBSSxLQUFLLFNBQVMsRUFBRSxDQUFDO0FBQ2hELFdBQUssS0FBSyxTQUFTLEdBQUcsS0FBSyxJQUFJLE9BQU8sS0FBSyxTQUFTLEVBQUUsQ0FBQyxlQUFlLE1BQU07QUFDNUUsV0FBSyxLQUFLLGNBQWM7QUFDeEIsYUFBTztBQUFBLElBQ1Q7QUFBQSxJQUVPLG9CQUEwQjtBQUUvQixVQUFJLFdBQVc7QUFDZixVQUFJLFVBQVU7QUFDZCxVQUFJLFlBQVk7QUFFaEIsZUFBUyxJQUFJLEdBQUcsSUFBSSxLQUFLLE1BQU0sS0FBSztBQUNsQyxpQkFBUyxJQUFJLEdBQUcsSUFBSSxLQUFLLE1BQU0sS0FBSztBQUNsQyxnQkFBTSxJQUFJLEtBQUssS0FBSyxDQUFDLEVBQUUsQ0FBQztBQUN4QixZQUFFLGFBQWE7QUFDZixZQUFFLFdBQVc7QUFDYixZQUFFLGNBQWM7QUFDaEIsWUFBRSxnQkFBZ0I7QUFDbEIsY0FBSSxFQUFFLFNBQVMsZ0JBQWdCLEVBQUUsU0FBUyxPQUFRO0FBQ2xELGNBQUksRUFBRSxTQUFTLGdCQUFnQixFQUFFLFNBQVMsYUFBYSxFQUFFLFNBQVMsUUFBUztBQUMzRSxjQUFJLEVBQUUsVUFBVztBQUFBLFFBQ25CO0FBQUEsTUFDRjtBQUdBLGVBQVMsSUFBSSxHQUFHLElBQUksS0FBSyxNQUFNLEtBQUs7QUFDbEMsaUJBQVMsSUFBSSxHQUFHLElBQUksS0FBSyxNQUFNLEtBQUs7QUFDbEMsZ0JBQU0sSUFBSSxLQUFLLEtBQUssQ0FBQyxFQUFFLENBQUM7QUFDeEIsY0FBSSxFQUFFLFNBQVMsV0FBVyxDQUFDLEVBQUUsV0FBVztBQUN0QyxxQkFBUyxLQUFLLElBQUksTUFBTSxHQUFHLE1BQU07QUFDL0IsdUJBQVMsS0FBSyxJQUFJLE1BQU0sR0FBRyxNQUFNO0FBQy9CLHNCQUFNLEtBQUssS0FBSyxRQUFRLElBQUksSUFBSSxJQUFJLEVBQUU7QUFDdEMsb0JBQUksR0FBSSxJQUFHLFdBQVc7QUFBQSxjQUN4QjtBQUFBLFlBQ0Y7QUFBQSxVQUNGO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFHQSxZQUFNLE9BQU8sS0FBSyxLQUFLLE9BQU8sRUFBRSxPQUFPO0FBQ3ZDLFdBQUssYUFBYTtBQUNsQixZQUFNLFFBQW9CLENBQUMsSUFBSTtBQUMvQixVQUFJLE9BQU87QUFDWCxhQUFPLE9BQU8sTUFBTSxRQUFRO0FBQzFCLGNBQU0sTUFBTSxNQUFNLE1BQU07QUFDeEIsbUJBQVcsQ0FBQyxJQUFJLEVBQUUsS0FBSyxlQUFlO0FBQ3BDLGdCQUFNLEtBQUssS0FBSyxRQUFRLElBQUksS0FBSyxJQUFJLElBQUksS0FBSyxFQUFFO0FBQ2hELGNBQUksTUFBTSxDQUFDLEdBQUcsY0FBYyxLQUFLLGFBQWEsRUFBRSxHQUFHO0FBQ2pELGVBQUcsYUFBYTtBQUNoQixrQkFBTSxLQUFLLEVBQUU7QUFBQSxVQUNmO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFHQSxZQUFNLGNBQWMsSUFBSSxLQUFLLFNBQVMsVUFBVTtBQUNoRCxVQUFJLFVBQVU7QUFFZCxlQUFTLElBQUksR0FBRyxJQUFJLEtBQUssTUFBTSxLQUFLO0FBQ2xDLGlCQUFTLElBQUksR0FBRyxJQUFJLEtBQUssTUFBTSxLQUFLO0FBQ2xDLGdCQUFNLElBQUksS0FBSyxLQUFLLENBQUMsRUFBRSxDQUFDO0FBQ3hCLGNBQUksQ0FBQyxFQUFFLGNBQWMsRUFBRSxVQUFXO0FBRWxDLGNBQUksT0FBTztBQUNYLHFCQUFXLENBQUMsSUFBSSxFQUFFLEtBQUssZUFBZTtBQUNwQyxrQkFBTSxLQUFLLEtBQUssUUFBUSxJQUFJLElBQUksSUFBSSxFQUFFO0FBQ3RDLGdCQUFJLE1BQU0sR0FBRyxTQUFTLFFBQVM7QUFBQSxVQUNqQztBQUNBLFlBQUUsZ0JBQWdCO0FBRWxCLGNBQUksRUFBRSxTQUFTLFFBQVE7QUFDckIsY0FBRSxjQUFjO0FBQUEsVUFDbEIsV0FBVyxFQUFFLFNBQVMsY0FBYztBQUNsQyxjQUFFLGNBQWMsTUFBTTtBQUFBLFVBQ3hCLFdBQVcsRUFBRSxTQUFTLFNBQVM7QUFDN0IsY0FBRSxjQUFjLElBQU07QUFBQSxVQUN4QixXQUFXLEVBQUUsU0FBUyxXQUFXO0FBRS9CLGtCQUFNLFdBQVcsT0FBTztBQUN4QixrQkFBTSxjQUFjLEVBQUUsV0FBVyxJQUFNO0FBQ3ZDLGNBQUUsZUFBZSxLQUFPLFdBQVcsZUFBZTtBQUFBLFVBQ3BEO0FBQ0EscUJBQVcsRUFBRTtBQUFBLFFBQ2Y7QUFBQSxNQUNGO0FBRUEsV0FBSyxjQUFjO0FBQ25CLFdBQUssYUFBYTtBQUNsQixXQUFLLGtCQUFrQixLQUFLLElBQUksR0FBRyxRQUFRO0FBQzNDLFdBQUssYUFBYSxVQUFVLElBQUksVUFBVSxVQUFVO0FBQ3BELFdBQUssaUJBQWlCO0FBQUEsSUFDeEI7QUFBQSxJQUVPLEtBQUssSUFBa0I7QUFDNUIsVUFBSSxLQUFLLE9BQVE7QUFDakIsWUFBTSxZQUFZLEtBQUssSUFBSSxJQUFJLEdBQUc7QUFDbEMsV0FBSyxXQUFXO0FBRWhCLFVBQUksS0FBSyxXQUFXLFVBQVc7QUFFL0IsWUFBTSxNQUFNLEtBQUs7QUFDakIsWUFBTSxhQUFhLElBQUksS0FBSyxTQUFTLFNBQVM7QUFJOUMsWUFBTSxhQUFhLElBQUksS0FBSyxJQUFJLE1BQU0sS0FBSyxJQUFJLElBQUksS0FBSyxhQUFhLEtBQUssS0FBSyxDQUFDO0FBQ2hGLFlBQU0sb0JBQ0osS0FBSyxjQUFjLElBQUksYUFBYSxJQUFJLEtBQUssU0FBUyxTQUFTLFFBQVE7QUFDekUsWUFBTSxXQUFXLEtBQUssSUFBSSxLQUFNLG9CQUFvQixJQUFJLGtCQUFtQixHQUFHO0FBRTlFLFlBQU0sZUFBZSxNQUFNO0FBQzNCLFdBQUssZ0JBQWdCLFdBQVcsS0FBSyxlQUFlLEtBQUssSUFBSSxHQUFHLGVBQWUsU0FBUztBQUN4RixXQUFLLGNBQWMsS0FBSyxJQUFJLEdBQUcsS0FBSyxJQUFJLEtBQUssS0FBSyxXQUFXLENBQUM7QUFDOUQsVUFBSSxLQUFLLGNBQWMsS0FBSyxpQkFBaUI7QUFDM0MsYUFBSyxrQkFBa0IsS0FBSztBQUFBLE1BQzlCO0FBR0EsWUFBTSxhQUFhLE1BQU0sS0FBSyxjQUFjLFNBQVM7QUFDckQsV0FBSyxNQUFNLEtBQUssSUFBSSxLQUFLLEtBQUssTUFBTSxZQUFZLFNBQVM7QUFHekQsVUFBSSxLQUFLLFNBQVMsY0FBYyxLQUFLLEtBQUssaUJBQWlCLEdBQUc7QUFDNUQsY0FBTSxjQUFjLE9BQU8sS0FBSyxTQUFTO0FBQ3pDLFlBQUksY0FBYztBQUNsQixpQkFBUyxJQUFJLEdBQUcsSUFBSSxLQUFLLE1BQU0sS0FBSztBQUNsQyxtQkFBUyxJQUFJLEdBQUcsSUFBSSxLQUFLLE1BQU0sS0FBSztBQUNsQyxrQkFBTSxJQUFJLEtBQUssS0FBSyxDQUFDLEVBQUUsQ0FBQztBQUN4QixnQkFBSSxFQUFFLFdBQVc7QUFDZixnQkFBRSxrQkFBa0IsY0FBYztBQUNsQyxrQkFBSSxFQUFFLGtCQUFrQixHQUFHO0FBQ3pCLGtCQUFFLFlBQVk7QUFDZCxrQkFBRSxpQkFBaUI7QUFDbkIsOEJBQWM7QUFDZCxxQkFBSyxLQUFLLFlBQVksQ0FBQztBQUFBLGNBQ3pCO0FBQUEsWUFDRjtBQUFBLFVBQ0Y7QUFBQSxRQUNGO0FBQ0EsWUFBSSxZQUFhLE1BQUssa0JBQWtCO0FBQUEsTUFDMUM7QUFHQSxVQUFJLElBQUksaUJBQWlCLElBQUksbUJBQW1CLEdBQUc7QUFDakQsYUFBSyxpQkFBaUI7QUFDdEIsWUFBSSxLQUFLLGlCQUFpQixHQUFHO0FBQzNCLGVBQUssZ0JBQWdCLElBQUk7QUFDekIsZUFBSyxnQkFBZ0IsS0FBSyxrQkFBa0IsSUFBSSxJQUFJO0FBQ3BELGVBQUssbUJBQW1CO0FBQUEsUUFDMUI7QUFBQSxNQUNGO0FBR0EsVUFBSSxJQUFJLHNCQUFzQixHQUFHO0FBQy9CLGFBQUssb0JBQW9CO0FBQ3pCLFlBQUksS0FBSyxvQkFBb0IsS0FBSyxLQUFLLFFBQVEsU0FBUyxJQUFJLFlBQVk7QUFDdEUsZUFBSyxtQkFBbUIsSUFBSTtBQUM1QixlQUFLLG9CQUFvQjtBQUFBLFFBQzNCO0FBQ0EsYUFBSyxjQUFjLFNBQVM7QUFBQSxNQUM5QjtBQUdBLFVBQUksS0FBSyxlQUFlLElBQUksV0FBVyxLQUFLO0FBQzFDLGFBQUssZ0JBQWdCO0FBQ3JCLGFBQUssZUFBZSxLQUFLLElBQUksR0FBRyxLQUFLLGVBQWUsWUFBWSxDQUFDO0FBQ2pFLFlBQUksS0FBSyxnQkFBZ0IsSUFBSSxnQkFBZ0I7QUFDM0MsZUFBSyxlQUFlLElBQUk7QUFDeEIsZUFBSyxTQUFTO0FBQ2QsZUFBSyxLQUFLLFlBQVksS0FBSyxVQUFVO0FBQ3JDLGVBQUssS0FBSyxjQUFjO0FBQ3hCO0FBQUEsUUFDRjtBQUFBLE1BQ0YsT0FBTztBQUNMLGFBQUssZUFBZSxLQUFLLElBQUksR0FBRyxLQUFLLGVBQWUsWUFBWSxJQUFJO0FBQUEsTUFDdEU7QUFHQSxVQUFJLElBQUksc0JBQXNCLEtBQUssS0FBSyxrQkFBa0IsS0FBSyxLQUFLLGNBQWMsSUFBSTtBQUNwRixhQUFLLGdCQUFnQjtBQUNyQixZQUFJLEtBQUssZ0JBQWdCLElBQUk7QUFDM0IsZUFBSyxTQUFTO0FBQ2QsZUFBSyxLQUFLLGFBQWEsS0FBSyxVQUFVO0FBQ3RDLGVBQUssS0FBSyxjQUFjO0FBQ3hCO0FBQUEsUUFDRjtBQUFBLE1BQ0YsT0FBTztBQUNMLGFBQUssZUFBZSxLQUFLLElBQUksR0FBRyxLQUFLLGVBQWUsU0FBUztBQUFBLE1BQy9EO0FBQUEsSUFDRjtBQUFBLElBRVEscUJBQTJCO0FBQ2pDLFlBQU0sTUFBTSxLQUFLO0FBQ2pCLFVBQUksZUFBZTtBQUNuQixlQUFTLElBQUksR0FBRyxJQUFJLEtBQUssTUFBTSxLQUFLO0FBQ2xDLGlCQUFTLElBQUksR0FBRyxJQUFJLEtBQUssTUFBTSxLQUFLO0FBQ2xDLGdCQUFNLElBQUksS0FBSyxLQUFLLENBQUMsRUFBRSxDQUFDO0FBQ3hCLGdCQUFNLGlCQUFpQixLQUFLLGlCQUFpQixHQUFHLEdBQUcsSUFBSSxXQUFXLEtBQUssYUFBYTtBQUNwRixjQUFJLGtCQUFrQixFQUFFLFNBQVMsY0FBYztBQUM3QyxnQkFBSSxFQUFFLFNBQVMsZ0JBQWdCLEVBQUUsU0FBUyxhQUFhLEVBQUUsU0FBUyxTQUFTO0FBQ3pFLG1CQUFLLE9BQU87QUFDWjtBQUFBLFlBQ0Y7QUFDQSxjQUFFLE9BQU87QUFDVCxjQUFFLFlBQVk7QUFBQSxVQUNoQixXQUFXLENBQUMsa0JBQWtCLEVBQUUsU0FBUyxjQUFjO0FBQ3JELGNBQUUsT0FBTztBQUFBLFVBQ1g7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUNBLFdBQUssa0JBQWtCO0FBQ3ZCLFdBQUssS0FBSyxpQkFBaUIsS0FBSyxrQkFBa0IsQ0FBQztBQUNuRCxVQUFJLEtBQUssa0JBQWtCLEdBQUc7QUFDNUIsYUFBSztBQUFBLFVBQ0g7QUFBQSxVQUNBLGVBQWUsSUFDWCxnQ0FBZ0MsWUFBWSxvQkFDNUM7QUFBQSxVQUNKO0FBQUEsUUFDRjtBQUFBLE1BQ0YsT0FBTztBQUNMLGFBQUssS0FBSyxTQUFTLHdDQUF3QyxNQUFNO0FBQUEsTUFDbkU7QUFBQSxJQUNGO0FBQUEsSUFFUSxzQkFBNEI7QUFDbEMsWUFBTSxRQUFRLEtBQUssTUFBTTtBQUN6QixZQUFNLE9BQU8sUUFBUTtBQUNyQixZQUFNLE9BQU8sS0FBSyxPQUFPLFFBQVE7QUFDakMsWUFBTSxPQUFPLFFBQVE7QUFDckIsWUFBTSxPQUFPLEtBQUssT0FBTyxRQUFRO0FBR2pDLFlBQU0sT0FBTyxLQUFLLE1BQU0sS0FBSyxLQUFLLElBQUksQ0FBQztBQUN2QyxVQUFJLElBQUksVUFBVTtBQUNsQixVQUFJLElBQUksVUFBVTtBQUNsQixVQUFJLFNBQVMsR0FBRztBQUNkLFlBQUk7QUFDSixZQUFJLE9BQU8sS0FBSyxLQUFLLEtBQUssT0FBTztBQUFBLE1BQ25DLFdBQVcsU0FBUyxHQUFHO0FBQ3JCLFlBQUk7QUFDSixZQUFJLE9BQU8sS0FBSyxLQUFLLEtBQUssT0FBTztBQUFBLE1BQ25DLFdBQVcsU0FBUyxHQUFHO0FBQ3JCLFlBQUksT0FBTyxLQUFLLEtBQUssS0FBSyxPQUFPO0FBQ2pDLFlBQUk7QUFBQSxNQUNOLE9BQU87QUFDTCxZQUFJLE9BQU8sS0FBSyxLQUFLLEtBQUssT0FBTztBQUNqQyxZQUFJO0FBQUEsTUFDTjtBQUVBLFlBQU0sUUFBUSxLQUFLLE1BQU0sVUFBVSxNQUFNLEdBQUcsVUFBVSxNQUFNLENBQUMsS0FBSyxLQUFLLEtBQUssSUFBSSxPQUFPO0FBQ3ZGLFlBQU0sUUFBUSxPQUFPLEtBQUssS0FBSyxJQUFJO0FBQ25DLFlBQU0sU0FBeUI7QUFBQSxRQUM3QixJQUFJLEtBQUs7QUFBQSxRQUNUO0FBQUEsUUFDQTtBQUFBLFFBQ0EsSUFBSSxLQUFLLElBQUksS0FBSyxJQUFJO0FBQUEsUUFDdEIsSUFBSSxLQUFLLElBQUksS0FBSyxJQUFJO0FBQUEsUUFDdEIsTUFBTTtBQUFBLFFBQ04sU0FBUyxNQUFNLEtBQUssS0FBSyxJQUFJO0FBQUEsUUFDN0IsUUFBUTtBQUFBLFFBQ1IsZUFBZTtBQUFBLE1BQ2pCO0FBQ0EsV0FBSyxRQUFRLEtBQUssTUFBTTtBQUN4QixXQUFLLEtBQUssZUFBZSxNQUFNO0FBQUEsSUFDakM7QUFBQSxJQUVRLGNBQWMsSUFBa0I7QUFDdEMsWUFBTSxRQUFRLEtBQUssTUFBTTtBQUN6QixZQUFNLE9BQU8sUUFBUTtBQUNyQixZQUFNLE9BQU8sS0FBSyxPQUFPLFFBQVE7QUFDakMsWUFBTSxPQUFPLFFBQVE7QUFDckIsWUFBTSxPQUFPLEtBQUssT0FBTyxRQUFRO0FBRWpDLGVBQVMsSUFBSSxLQUFLLFFBQVEsU0FBUyxHQUFHLEtBQUssR0FBRyxLQUFLO0FBQ2pELGNBQU0sSUFBSSxLQUFLLFFBQVEsQ0FBQztBQUN4QixVQUFFLFFBQVE7QUFHVixVQUFFLE9BQU8sS0FBSyxLQUFLLElBQUksT0FBTyxNQUFNO0FBQ3BDLFVBQUUsT0FBTyxLQUFLLEtBQUssSUFBSSxPQUFPLE1BQU07QUFDcEMsY0FBTSxNQUFNLEtBQUssTUFBTSxFQUFFLElBQUksRUFBRSxFQUFFO0FBQ2pDLFlBQUksTUFBTSxNQUFNO0FBQ2QsWUFBRSxLQUFNLEVBQUUsS0FBSyxNQUFPO0FBQ3RCLFlBQUUsS0FBTSxFQUFFLEtBQUssTUFBTztBQUFBLFFBQ3hCO0FBRUEsVUFBRSxLQUFLLEVBQUUsS0FBSztBQUNkLFVBQUUsS0FBSyxFQUFFLEtBQUs7QUFFZCxZQUFJLEVBQUUsSUFBSSxNQUFNO0FBQ2QsWUFBRSxJQUFJO0FBQ04sWUFBRSxLQUFLLEtBQUssSUFBSSxFQUFFLEVBQUU7QUFBQSxRQUN0QixXQUFXLEVBQUUsSUFBSSxNQUFNO0FBQ3JCLFlBQUUsSUFBSTtBQUNOLFlBQUUsS0FBSyxDQUFDLEtBQUssSUFBSSxFQUFFLEVBQUU7QUFBQSxRQUN2QjtBQUNBLFlBQUksRUFBRSxJQUFJLE1BQU07QUFDZCxZQUFFLElBQUk7QUFDTixZQUFFLEtBQUssS0FBSyxJQUFJLEVBQUUsRUFBRTtBQUFBLFFBQ3RCLFdBQVcsRUFBRSxJQUFJLE1BQU07QUFDckIsWUFBRSxJQUFJO0FBQ04sWUFBRSxLQUFLLENBQUMsS0FBSyxJQUFJLEVBQUUsRUFBRTtBQUFBLFFBQ3ZCO0FBRUEsWUFBSSxFQUFFLFFBQVEsRUFBRSxTQUFTO0FBQ3ZCLGVBQUssVUFBVSxDQUFDO0FBQ2hCLGVBQUssUUFBUSxPQUFPLEdBQUcsQ0FBQztBQUFBLFFBQzFCO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFBQSxJQUVRLFVBQVUsR0FBeUI7QUFDekMsWUFBTSxZQUF3QixDQUFDO0FBQy9CLFVBQUksWUFBWTtBQUNoQixZQUFNLGVBQWUsS0FBSyxTQUFTLGNBQWM7QUFFakQsZUFBUyxJQUFJLEdBQUcsSUFBSSxLQUFLLE1BQU0sS0FBSztBQUNsQyxpQkFBUyxJQUFJLEdBQUcsSUFBSSxLQUFLLE1BQU0sS0FBSztBQUNsQyxnQkFBTSxJQUFJLEtBQUssS0FBSyxDQUFDLEVBQUUsQ0FBQztBQUN4QixjQUFJLEVBQUUsU0FBUyxnQkFBZ0IsRUFBRSxTQUFTLFVBQVc7QUFDckQsY0FBSSxFQUFFLFVBQVc7QUFFakIsZ0JBQU0sT0FBTyxLQUFLLE1BQU0sSUFBSSxNQUFNLEVBQUUsR0FBRyxJQUFJLE1BQU0sRUFBRSxDQUFDO0FBQ3BELGNBQUksUUFBUSxFQUFFLFFBQVE7QUFDcEIsZ0JBQUksRUFBRSxVQUFVO0FBQ2QsMEJBQVk7QUFBQSxZQUNkLFdBQVcsS0FBSyxLQUFLLEtBQUssY0FBYztBQUN0QyxnQkFBRSxZQUFZO0FBQ2QsZ0JBQUUsaUJBQWlCO0FBQ25CLHdCQUFVLEtBQUssQ0FBQztBQUFBLFlBQ2xCLE9BQU87QUFDTCwwQkFBWTtBQUFBLFlBQ2Q7QUFBQSxVQUNGO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFFQSxVQUFJLFVBQVUsU0FBUyxHQUFHO0FBQ3hCLGFBQUssa0JBQWtCO0FBQ3ZCLGFBQUs7QUFBQSxVQUNIO0FBQUEsVUFDQSw2QkFBNkIsVUFBVSxNQUFNO0FBQUEsVUFDN0M7QUFBQSxRQUNGO0FBQUEsTUFDRixXQUFXLFdBQVc7QUFDcEIsYUFBSyxLQUFLLFNBQVMscURBQXFELE1BQU07QUFBQSxNQUNoRjtBQUVBLFdBQUssS0FBSyxhQUFhLEVBQUUsR0FBRyxFQUFFLEdBQUcsV0FBVyxTQUFTO0FBQ3JELFdBQUssS0FBSyxjQUFjO0FBQUEsSUFDMUI7QUFBQSxJQUVPLGNBQTJCO0FBQ2hDLGFBQU87QUFBQSxRQUNMLFFBQVEsS0FBSztBQUFBLFFBQ2IsWUFBWSxLQUFLO0FBQUEsUUFDakIsV0FBVyxLQUFLLE1BQU07QUFBQSxRQUN0QixPQUFPLEtBQUssTUFBTSxLQUFLLGNBQWMsRUFBRTtBQUFBLFFBQ3ZDLE9BQU8sS0FBSyxJQUFJLEdBQUcsSUFBSSxLQUFLLGNBQWM7QUFBQSxRQUMxQyxhQUFhLEtBQUssTUFBTSxLQUFLLGNBQWMsRUFBRSxJQUFJO0FBQUEsUUFDakQsVUFBVSxLQUFLLE1BQU07QUFBQSxRQUNyQixjQUFjLEtBQUssTUFBTSxLQUFLLGVBQWUsR0FBRyxJQUFJO0FBQUEsUUFDcEQsYUFBYSxLQUFLLE1BQU07QUFBQSxRQUN4QixhQUFhLEtBQUssTUFBTSxLQUFLLFdBQVc7QUFBQSxRQUN4QyxZQUFZLEtBQUs7QUFBQSxRQUNqQixpQkFBaUIsS0FBSztBQUFBLFFBQ3RCLFlBQVksS0FBSyxNQUFNLEtBQUssYUFBYSxFQUFFLElBQUk7QUFBQSxRQUMvQyxLQUFLLEtBQUssTUFBTSxLQUFLLEdBQUc7QUFBQSxRQUN4QixjQUFjLEtBQUs7QUFBQSxRQUNuQixVQUFVLEVBQUUsR0FBRyxLQUFLLFNBQVM7QUFBQSxRQUM3QixhQUFhLEtBQUssUUFBUTtBQUFBLFFBQzFCLGdCQUFnQixLQUFLO0FBQUEsUUFDckIsZUFBZSxLQUFLO0FBQUEsUUFDcEIsUUFBUSxFQUFFLEdBQUcsU0FBUyxHQUFHLFFBQVE7QUFBQSxNQUNuQztBQUFBLElBQ0Y7QUFBQSxFQUNGOzs7QUNqckJPLE1BQU0sZ0JBQU4sTUFBb0I7QUFBQSxJQUNqQjtBQUFBLElBQ0E7QUFBQSxJQUNBLGVBQThCO0FBQUEsSUFFOUI7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFFQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBRUE7QUFBQSxJQUNBO0FBQUEsSUFDQSxnQkFBZ0I7QUFBQSxJQUV4QixZQUFZLEtBQWMsV0FBeUI7QUFDakQsV0FBSyxNQUFNO0FBQ1gsV0FBSyxLQUFLO0FBRVYsV0FBSyxTQUFTLFNBQVMsZUFBZSxTQUFTO0FBQy9DLFdBQUssWUFBWSxTQUFTLGVBQWUsWUFBWTtBQUNyRCxXQUFLLGVBQWUsU0FBUyxlQUFlLGVBQWU7QUFDM0QsV0FBSyxZQUFZLFNBQVMsZUFBZSxZQUFZO0FBQ3JELFdBQUssV0FBVyxTQUFTLGVBQWUsV0FBVztBQUNuRCxXQUFLLFlBQVksU0FBUyxlQUFlLFlBQVk7QUFDckQsV0FBSyxjQUFjLFNBQVMsZUFBZSxjQUFjO0FBQ3pELFdBQUssWUFBWSxTQUFTLGVBQWUsWUFBWTtBQUVyRCxXQUFLLFFBQVEsU0FBUyxlQUFlLFFBQVE7QUFDN0MsV0FBSyxXQUFXLFNBQVMsZUFBZSxXQUFXO0FBQ25ELFdBQUssWUFBWSxTQUFTLGVBQWUsYUFBYTtBQUN0RCxXQUFLLGlCQUFpQixTQUFTLGVBQWUsa0JBQWtCO0FBQ2hFLFdBQUssY0FBYyxTQUFTLGVBQWUsY0FBYztBQUN6RCxXQUFLLFdBQVcsU0FBUyxlQUFlLFdBQVc7QUFDbkQsV0FBSyxZQUFZLFNBQVMsZUFBZSxZQUFZO0FBQ3JELFdBQUssY0FBYyxTQUFTLGVBQWUsY0FBYztBQUN6RCxXQUFLLFlBQVksU0FBUyxlQUFlLFlBQVk7QUFDckQsV0FBSyxVQUFVLFNBQVMsZUFBZSxVQUFVO0FBRWpELFdBQUssY0FBYyxNQUFNLEtBQUssU0FBUyxpQkFBaUIsc0JBQXNCLENBQUM7QUFDL0UsV0FBSyxpQkFBaUIsTUFBTSxLQUFLLFNBQVMsaUJBQWlCLHdCQUF3QixDQUFDO0FBRXBGLFdBQUssaUJBQWlCO0FBQ3RCLFdBQUssaUJBQWlCO0FBQ3RCLFdBQUssYUFBYTtBQUNsQixXQUFLLEtBQUs7QUFBQSxJQUNaO0FBQUEsSUFFUSxtQkFBeUI7QUFDL0IsWUFBTSxPQUFPLFNBQVMsZUFBZSxjQUFjO0FBQ25ELFVBQUksQ0FBQyxLQUFNO0FBQ1gsWUFBTSxXQUFXLE9BQU8sYUFBYSxtQkFBbUIsR0FBRztBQUMzRCxVQUFJLFVBQVU7QUFDWixhQUFLLGNBQWM7QUFBQSxNQUNyQjtBQUFBLElBQ0Y7QUFBQSxJQUVRLG1CQUF5QjtBQUMvQixXQUFLLFVBQVUsWUFBWTtBQUMzQixhQUFPLFFBQVEsQ0FBQyxLQUFLLFFBQVE7QUFDM0IsY0FBTSxNQUFNLFNBQVMsY0FBYyxRQUFRO0FBQzNDLFlBQUksWUFBWTtBQUNoQixZQUFJLFFBQVEsUUFBUSxPQUFPLEdBQUc7QUFDOUIsWUFBSSxjQUFjLElBQUk7QUFDdEIsWUFBSSxpQkFBaUIsU0FBUyxNQUFNO0FBQ2xDLGVBQUssR0FBRyxhQUFhO0FBQ3JCLGVBQUssR0FBRyxjQUFjLEdBQUc7QUFBQSxRQUMzQixDQUFDO0FBQ0QsYUFBSyxVQUFVLFlBQVksR0FBRztBQUFBLE1BQ2hDLENBQUM7QUFBQSxJQUNIO0FBQUEsSUFFUSxlQUFxQjtBQUMzQixlQUFTLGVBQWUsV0FBVyxHQUFHLGlCQUFpQixTQUFTLE1BQU07QUFDcEUsYUFBSyxHQUFHLGFBQWE7QUFDckIsYUFBSyxHQUFHLFFBQVE7QUFBQSxNQUNsQixDQUFDO0FBRUQsZUFBUyxlQUFlLFVBQVUsR0FBRyxpQkFBaUIsU0FBUyxNQUFNO0FBQ25FLGFBQUssR0FBRyxhQUFhO0FBQ3JCLGFBQUssVUFBVSxVQUFVLE9BQU8sUUFBUTtBQUFBLE1BQzFDLENBQUM7QUFFRCxlQUFTLGVBQWUsZ0JBQWdCLEdBQUcsaUJBQWlCLFNBQVMsTUFBTTtBQUN6RSxhQUFLLEdBQUcsYUFBYTtBQUNyQixhQUFLLFVBQVUsVUFBVSxJQUFJLFFBQVE7QUFBQSxNQUN2QyxDQUFDO0FBRUQsZUFBUyxlQUFlLFdBQVcsR0FBRyxpQkFBaUIsU0FBUyxNQUFNO0FBQ3BFLGFBQUssR0FBRyxhQUFhO0FBQ3JCLGFBQUssR0FBRyxRQUFRO0FBQUEsTUFDbEIsQ0FBQztBQUVELFdBQUssUUFBUSxpQkFBaUIsU0FBUyxNQUFNO0FBQzNDLGNBQU0sUUFBUSxLQUFLLEdBQUcsYUFBYTtBQUNuQyxhQUFLLGVBQWUsS0FBSztBQUFBLE1BQzNCLENBQUM7QUFFRCxlQUFTLGVBQWUsZ0JBQWdCLEdBQUcsaUJBQWlCLFNBQVMsTUFBTTtBQUN6RSxhQUFLLEdBQUcsYUFBYTtBQUNyQixhQUFLLFNBQVMsVUFBVSxJQUFJLFFBQVE7QUFDcEMsYUFBSyxHQUFHLGNBQWMsS0FBSyxJQUFJLFVBQVU7QUFBQSxNQUMzQyxDQUFDO0FBRUQsZUFBUyxlQUFlLGNBQWMsR0FBRyxpQkFBaUIsU0FBUyxNQUFNO0FBQ3ZFLGFBQUssR0FBRyxhQUFhO0FBQ3JCLGFBQUssU0FBUyxVQUFVLElBQUksUUFBUTtBQUNwQyxjQUFNLFdBQVcsS0FBSyxJQUFJLGFBQWEsS0FBSyxPQUFPO0FBQ25ELGFBQUssR0FBRyxjQUFjLE9BQU87QUFBQSxNQUMvQixDQUFDO0FBRUQsZUFBUyxlQUFlLGdCQUFnQixHQUFHLGlCQUFpQixTQUFTLE1BQU07QUFDekUsYUFBSyxHQUFHLGFBQWE7QUFDckIsYUFBSyxVQUFVLFVBQVUsSUFBSSxRQUFRO0FBQ3JDLGFBQUssR0FBRyxRQUFRO0FBQUEsTUFDbEIsQ0FBQztBQUVELFdBQUssWUFBWSxRQUFRLENBQUMsUUFBUTtBQUNoQyxZQUFJLGlCQUFpQixTQUFTLE1BQU07QUFDbEMsZ0JBQU0sT0FBTyxJQUFJLFFBQVE7QUFDekIsY0FBSSxDQUFDLEtBQU07QUFDWCxlQUFLLEdBQUcsYUFBYTtBQUNyQixlQUFLLEdBQUcsYUFBYSxJQUFJO0FBQUEsUUFDM0IsQ0FBQztBQUFBLE1BQ0gsQ0FBQztBQUVELFdBQUssZUFBZSxRQUFRLENBQUMsUUFBUTtBQUNuQyxZQUFJLGlCQUFpQixTQUFTLE1BQU07QUFDbEMsZ0JBQU0sS0FBSyxJQUFJLFFBQVE7QUFDdkIsY0FBSSxDQUFDLEdBQUk7QUFDVCxlQUFLLEdBQUcsYUFBYSxFQUFFO0FBQUEsUUFDekIsQ0FBQztBQUFBLE1BQ0gsQ0FBQztBQUFBLElBQ0g7QUFBQSxJQUVPLGlCQUFpQixPQUFxQjtBQUMzQyxXQUFLLGdCQUFnQixLQUFLLElBQUksS0FBSyxlQUFlLEtBQUs7QUFDdkQsV0FBSyxnQkFBZ0I7QUFBQSxJQUN2QjtBQUFBLElBRU8sZ0JBQWdCLFVBQThCO0FBQ25ELFdBQUssZ0JBQWdCLEtBQUssSUFBSSxHQUFHLEtBQUssSUFBSSxPQUFPLFNBQVMsR0FBRyxTQUFTLGFBQWEsQ0FBQztBQUNwRixXQUFLLGdCQUFnQjtBQUFBLElBQ3ZCO0FBQUEsSUFFTyxlQUFlLE9BQXNCO0FBQzFDLFdBQUssUUFBUSxjQUFjLFFBQVEsU0FBUztBQUM1QyxXQUFLLFFBQVEsTUFBTSxVQUFVLFFBQVEsUUFBUTtBQUFBLElBQy9DO0FBQUEsSUFFTyxVQUFVLE1BQWMsT0FBbUMsUUFBYztBQUM5RSxXQUFLLFlBQVksY0FBYztBQUMvQixXQUFLLFlBQVksWUFBWSxXQUFXLElBQUk7QUFDNUMsVUFBSSxLQUFLLGlCQUFpQixNQUFNO0FBQzlCLGVBQU8sYUFBYSxLQUFLLFlBQVk7QUFBQSxNQUN2QztBQUNBLFdBQUssZUFBZSxPQUFPLFdBQVcsTUFBTTtBQUMxQyxhQUFLLFlBQVksVUFBVSxPQUFPLFNBQVM7QUFBQSxNQUM3QyxHQUFHLElBQUk7QUFBQSxJQUNUO0FBQUEsSUFFTyxlQUFxQjtBQUMxQixZQUFNLE1BQU0sS0FBSyxJQUFJO0FBQ3JCLFlBQU0sVUFBVSxLQUFLLElBQUksY0FBYyxPQUFPLFNBQVM7QUFDdkQsZUFBUyxlQUFlLGFBQWEsRUFBRyxjQUFjLElBQUk7QUFDMUQsZUFBUyxlQUFlLFdBQVcsRUFBRyxjQUFjLFVBQ2hELHlCQUNBO0FBQ0osZUFBUyxlQUFlLFVBQVUsRUFBRyxjQUFjLFVBQy9DLDZFQUNBLEdBQUcsSUFBSSxJQUFJLG1CQUFtQixJQUFJLGVBQWUsUUFBUSxDQUFDLENBQUM7QUFFL0QsZUFBUyxlQUFlLFFBQVEsRUFBRyxjQUFjLEdBQUcsS0FBSyxNQUFNLEtBQUssSUFBSSxXQUFXLENBQUM7QUFDcEYsZUFBUyxlQUFlLFdBQVcsRUFBRyxjQUFjLEdBQUcsS0FBSyxJQUFJLFdBQVcsUUFBUSxDQUFDLENBQUM7QUFDckYsZUFBUyxlQUFlLFFBQVEsRUFBRyxjQUFjLEdBQUcsS0FBSyxNQUFNLEtBQUssSUFBSSxlQUFlLENBQUM7QUFFeEYsWUFBTSxVQUFVLFNBQVMsZUFBZSxjQUFjO0FBQ3RELGNBQVEsY0FBYyxVQUFVLHNCQUFzQjtBQUN0RCxXQUFLLFNBQVMsVUFBVSxPQUFPLFFBQVE7QUFBQSxJQUN6QztBQUFBLElBRU8sZ0JBQXNCO0FBQzNCLFdBQUssVUFBVSxVQUFVLE9BQU8sUUFBUTtBQUFBLElBQzFDO0FBQUEsSUFFTyxnQkFBc0I7QUFDM0IsV0FBSyxVQUFVLFVBQVUsSUFBSSxRQUFRO0FBQ3JDLFdBQUssU0FBUyxVQUFVLElBQUksUUFBUTtBQUNwQyxXQUFLLFVBQVUsVUFBVSxJQUFJLFFBQVE7QUFBQSxJQUN2QztBQUFBLElBRU8sYUFBbUI7QUFDeEIsV0FBSyxVQUFVLFVBQVUsT0FBTyxRQUFRO0FBQUEsSUFDMUM7QUFBQSxJQUVRLGtCQUF3QjtBQUM5QixZQUFNLE9BQU8sTUFBTSxLQUFLLEtBQUssVUFBVSxpQkFBaUIsV0FBVyxDQUFDO0FBQ3BFLFdBQUssUUFBUSxDQUFDLFFBQVE7QUFDcEIsY0FBTSxNQUFNLE9BQU8sSUFBSSxRQUFRLEtBQUs7QUFDcEMsWUFBSSxVQUFVLE9BQU8sVUFBVSxRQUFRLEtBQUssSUFBSSxVQUFVO0FBRTFELFlBQUksV0FBVyxNQUFNLEtBQUs7QUFBQSxNQUM1QixDQUFDO0FBQUEsSUFDSDtBQUFBLElBRU8sT0FBYTtBQUNsQixZQUFNLFNBQVMsS0FBSyxJQUFJO0FBQ3hCLFlBQU0sVUFBVSxXQUFXO0FBRTNCLFdBQUssYUFBYSxVQUFVLE9BQU8sVUFBVSxDQUFDLE9BQU87QUFDckQsV0FBSyxPQUFPLFVBQVUsT0FBTyxVQUFVLE9BQU87QUFDOUMsV0FBSyxVQUFVLFVBQVUsT0FBTyxVQUFVLE9BQU87QUFFakQsWUFBTSxNQUFNLEtBQUssSUFBSTtBQUNyQixZQUFNLEtBQUssS0FBSyxNQUFNLEtBQUssSUFBSSxXQUFXO0FBQzFDLFlBQU0sV0FBVyxLQUFLLElBQUksZUFBZSxJQUFJLFdBQVc7QUFFeEQsV0FBSyxNQUFNLGNBQWMsR0FBRyxFQUFFO0FBQzlCLFdBQUssTUFBTSxVQUFVLE9BQU8sYUFBYSxRQUFRO0FBQ2pELFdBQUssU0FBUyxjQUFjLEdBQUcsSUFBSSxRQUFRO0FBQzNDLFdBQUssVUFBVSxNQUFNLFFBQVEsR0FBRyxLQUFLLElBQUksR0FBRyxLQUFLLElBQUksS0FBSyxLQUFLLElBQUksV0FBVyxDQUFDLENBQUM7QUFDaEYsV0FBSyxlQUFlLE1BQU0sT0FBTyxHQUFHLElBQUksUUFBUTtBQUVoRCxZQUFNLGFBQWEsS0FBSyxJQUFJLEtBQU0sS0FBSyxJQUFJLGVBQWUsSUFBSSxpQkFBa0IsR0FBRztBQUNuRixXQUFLLFlBQVksTUFBTSxRQUFRLEdBQUcsVUFBVTtBQUU1QyxXQUFLLFNBQVMsY0FBYyxHQUFHLEtBQUssTUFBTSxLQUFLLElBQUksV0FBVyxDQUFDO0FBQy9ELFdBQUssVUFBVSxjQUFjLEdBQUcsS0FBSyxJQUFJLFVBQVUsSUFBSSxLQUFLLElBQUksZUFBZTtBQUMvRSxXQUFLLFlBQVksY0FBYyxLQUFLLElBQUksV0FBVyxRQUFRLENBQUM7QUFDNUQsV0FBSyxVQUFVLGNBQWMsR0FBRyxLQUFLLE1BQU0sS0FBSyxJQUFJLEdBQUcsQ0FBQztBQUV4RCxXQUFLLGdCQUFnQjtBQUVyQixXQUFLLFlBQVksUUFBUSxDQUFDLFFBQVE7QUFDaEMsY0FBTSxPQUFPLElBQUksUUFBUTtBQUN6QixZQUFJLFVBQVUsT0FBTyxVQUFVLFNBQVMsS0FBSyxJQUFJLFlBQVk7QUFBQSxNQUMvRCxDQUFDO0FBRUQsTUFBQyxDQUFDLFdBQVcsVUFBVSxhQUFhLEVBQWtCLFFBQVEsQ0FBQyxPQUFPO0FBQ3BFLGNBQU0sTUFBTSxLQUFLLElBQUksU0FBUyxFQUFFO0FBQ2hDLGNBQU0sT0FBTyxhQUFhLEVBQUU7QUFDNUIsY0FBTSxPQUFPLEtBQUssSUFBSSxlQUFlLEVBQUU7QUFDdkMsY0FBTSxTQUFTLFNBQVMsZUFBZSxRQUFRLEVBQUUsRUFBRTtBQUNuRCxjQUFNLFNBQVMsU0FBUyxlQUFlLFFBQVEsRUFBRSxFQUFFO0FBQ25ELGNBQU0sTUFBTSxLQUFLLGVBQWUsS0FBSyxDQUFDLE1BQU0sRUFBRSxRQUFRLFlBQVksRUFBRTtBQUVwRSxZQUFJLFFBQVE7QUFDVixpQkFBTyxjQUFjLE9BQU8sS0FBSyxXQUFXLFFBQVEsR0FBRyxJQUFJO0FBQUEsUUFDN0Q7QUFDQSxZQUFJLFFBQVE7QUFDVixnQkFBTSxPQUFPLE1BQU0sS0FBSyxPQUFPLGlCQUFpQixVQUFVLENBQUM7QUFDM0QsZUFBSyxRQUFRLENBQUMsS0FBSyxNQUFNLElBQUksVUFBVSxPQUFPLFVBQVUsSUFBSSxHQUFHLENBQUM7QUFBQSxRQUNsRTtBQUNBLFlBQUksS0FBSztBQUNQLGNBQUksV0FBVyxPQUFPLEtBQUssWUFBWSxLQUFLLElBQUksTUFBTTtBQUFBLFFBQ3hEO0FBQUEsTUFDRixDQUFDO0FBQUEsSUFDSDtBQUFBLEVBQ0Y7OztBUHJSQSxNQUFNLFdBQVc7QUFFakIsTUFBTSxlQUE2QjtBQUFBLElBQ2pDLGVBQWU7QUFBQSxJQUNmLGVBQWU7QUFBQSxJQUNmLGtCQUFrQixDQUFDO0FBQUEsSUFDbkIsZUFBZSxDQUFDO0FBQUEsRUFDbEI7QUFFQSxpQkFBZSxPQUFzQjtBQUVuQyxRQUFJLFNBQVMsT0FBTyxPQUFPO0FBQ3pCLFVBQUk7QUFDRixjQUFNLFNBQVMsTUFBTTtBQUFBLE1BQ3ZCLFFBQVE7QUFBQSxNQUVSO0FBQUEsSUFDRjtBQUVBLFVBQU0sTUFBTSxJQUFJLFFBQVE7QUFDeEIsVUFBTSxRQUFRLFlBQVk7QUFBQSxNQUN4QixXQUFXO0FBQUEsTUFDWCxXQUFXO0FBQUEsTUFDWCxnQkFBZ0I7QUFBQSxNQUNoQixvQkFBb0I7QUFBQSxJQUN0QixDQUFDO0FBR0QsU0FBSyxNQUFNLEtBQUs7QUFBQSxNQUNkLEtBQUs7QUFBQSxNQUNMLGNBQWM7QUFBQSxNQUNkLGVBQWU7QUFBQSxNQUNmLGFBQWE7QUFBQSxNQUNiLE9BQU87QUFBQSxNQUNQLE9BQU87QUFBQSxNQUNQLGFBQWE7QUFBQSxNQUNiLFlBQVk7QUFBQSxNQUNaLFNBQVM7QUFBQSxNQUNULEtBQUs7QUFBQSxNQUNMLE9BQU87QUFBQSxJQUNULENBQUM7QUFFRCxRQUFJLGFBQWE7QUFDakIsVUFBTSxxQkFBcUIsTUFBWTtBQUNyQyxZQUFNLE9BQU87QUFDYixVQUFJLENBQUMsWUFBWTtBQUNmLHFCQUFhO0FBQ2IsY0FBTSxRQUFRLE9BQU8sRUFBRSxNQUFNLE1BQU0sUUFBUSxNQUFNLFFBQVEsSUFBSSxDQUFDO0FBQUEsTUFDaEU7QUFBQSxJQUNGO0FBRUEsUUFBSSxXQUF5QixFQUFFLEdBQUcsYUFBYTtBQUUvQyxVQUFNLE1BQU0sSUFBSSxjQUFjLEtBQUs7QUFBQSxNQUNqQyxTQUFTLE1BQU07QUFDYiwyQkFBbUI7QUFDbkIsWUFBSSxVQUFVLElBQUksWUFBWSxTQUFTO0FBQ3ZDLFlBQUksY0FBYztBQUNsQixZQUFJLEtBQUs7QUFDVCxZQUFJLFVBQVUsSUFBSSxNQUFNLFVBQVUsTUFBTTtBQUFBLE1BQzFDO0FBQUEsTUFDQSxlQUFlLENBQUMsUUFBZ0I7QUFDOUIsMkJBQW1CO0FBQ25CLFlBQUksTUFBTSxTQUFTLGNBQWU7QUFDbEMsWUFBSSxVQUFVLEtBQUssU0FBUztBQUM1QixZQUFJLGNBQWM7QUFDbEIsWUFBSSxLQUFLO0FBQ1QsWUFBSSxVQUFVLElBQUksTUFBTSxVQUFVLE1BQU07QUFBQSxNQUMxQztBQUFBLE1BQ0EsY0FBYyxDQUFDLFNBQWlCO0FBQzlCLDJCQUFtQjtBQUNuQixZQUFJLGVBQWU7QUFDbkIsWUFBSSxLQUFLO0FBQUEsTUFDWDtBQUFBLE1BQ0EsY0FBYyxDQUFDLE9BQWtCO0FBQy9CLDJCQUFtQjtBQUNuQixZQUFJLFdBQVcsRUFBRTtBQUNqQixZQUFJLEtBQUs7QUFBQSxNQUNYO0FBQUEsTUFDQSxjQUFjLE1BQU07QUFDbEIsY0FBTSxPQUFPO0FBQ2IsZUFBTyxNQUFNLFdBQVc7QUFBQSxNQUMxQjtBQUFBLE1BQ0EsU0FBUyxNQUFNO0FBQ2IsMkJBQW1CO0FBQ25CLFlBQUksVUFBVSxJQUFJLFlBQVksU0FBUztBQUN2QyxZQUFJLGNBQWM7QUFDbEIsWUFBSSxLQUFLO0FBQ1QsWUFBSSxVQUFVLCtDQUErQyxNQUFNO0FBQUEsTUFDckU7QUFBQSxNQUNBLGNBQWMsTUFBTTtBQUNsQixjQUFNLE9BQU87QUFDYixjQUFNLFFBQVEsU0FBUyxFQUFFLFFBQVEsS0FBSyxDQUFDO0FBQUEsTUFDekM7QUFBQSxJQUNGLENBQUM7QUFFRCxRQUFJLGVBQWUsTUFBTSxRQUFRLENBQUM7QUFHbEMsVUFBTSxXQUFXLE1BQU0sVUFBaUMsVUFBVSxZQUFZO0FBQzlFLFFBQUksWUFBWSxPQUFPLGFBQWEsVUFBVTtBQUM1QyxpQkFBVztBQUFBLFFBQ1QsZUFBZTtBQUFBLFFBQ2YsZUFBZSxPQUFPLFNBQVMsU0FBUyxhQUFhLElBQ2pELEtBQUssSUFBSSxHQUFHLEtBQUssSUFBSSxPQUFPLFNBQVMsR0FBRyxPQUFPLFNBQVMsYUFBYSxDQUFDLENBQUMsSUFDdkU7QUFBQSxRQUNKLGtCQUNFLFNBQVMsb0JBQW9CLE9BQU8sU0FBUyxxQkFBcUIsV0FDOUQsRUFBRSxHQUFHLFNBQVMsaUJBQWlCLElBQy9CLENBQUM7QUFBQSxRQUNQLGVBQ0UsU0FBUyxpQkFBaUIsT0FBTyxTQUFTLGtCQUFrQixXQUN4RCxFQUFFLEdBQUcsU0FBUyxjQUFjLElBQzVCLENBQUM7QUFBQSxNQUNUO0FBQUEsSUFDRjtBQUNBLFFBQUksZ0JBQWdCLFFBQVE7QUFFNUIsUUFBSSxHQUFHLFNBQVMsQ0FBQyxNQUFNLFNBQVM7QUFDOUIsVUFBSSxVQUFVLE1BQU0sSUFBSTtBQUFBLElBQzFCLENBQUM7QUFFRCxRQUFJLEdBQUcsWUFBWSxDQUFDLFdBQVc7QUFDN0IsWUFBTSxlQUFlLEtBQUssSUFBSSxPQUFPLFNBQVMsR0FBRyxLQUFLLElBQUksU0FBUyxlQUFlLFNBQVMsQ0FBQyxDQUFDO0FBQzdGLGVBQVMsZ0JBQWdCO0FBQ3pCLGVBQVMsaUJBQWlCLE1BQU0sSUFBSSxLQUFLO0FBQUEsUUFDdkMsU0FBUyxpQkFBaUIsTUFBTSxLQUFLO0FBQUEsUUFDckMsS0FBSyxNQUFNLElBQUksYUFBYSxFQUFFLElBQUk7QUFBQSxNQUNwQztBQUNBLGVBQVMsY0FBYyxNQUFNLElBQUksS0FBSztBQUFBLFFBQ3BDLFNBQVMsY0FBYyxNQUFNLEtBQUs7QUFBQSxRQUNsQyxLQUFLLE1BQU0sSUFBSSxXQUFXO0FBQUEsTUFDNUI7QUFDQSxVQUFJLGlCQUFpQixZQUFZO0FBQ2pDLFVBQUksS0FBSztBQUNULFVBQUksYUFBYTtBQUNqQixXQUFLLFVBQVUsVUFBVSxRQUFRO0FBQUEsSUFDbkMsQ0FBQztBQUVELFFBQUksR0FBRyxhQUFhLE1BQU07QUFDeEIsVUFBSSxLQUFLO0FBQ1QsVUFBSSxjQUFjO0FBQUEsSUFDcEIsQ0FBQztBQUVELFFBQUksR0FBRyxnQkFBZ0IsTUFBTTtBQUMzQixVQUFJLEtBQUs7QUFBQSxJQUNYLENBQUM7QUFFRCxxQkFBaUIsT0FBTyxFQUFFLENBQUMsUUFBUSxHQUFHLFNBQVMsSUFBSSxFQUFFLFlBQVksS0FBTSxDQUFDO0FBR3hFLFdBQU8saUJBQWlCLFdBQVcsQ0FBQyxPQUFPO0FBQ3pDLFVBQUksR0FBRyxRQUFRLEtBQUs7QUFDbEIsWUFBSSxlQUFlO0FBQ25CLFlBQUksS0FBSztBQUFBLE1BQ1gsV0FBVyxHQUFHLFFBQVEsS0FBSztBQUN6QixZQUFJLGVBQWU7QUFDbkIsWUFBSSxLQUFLO0FBQUEsTUFDWCxXQUFXLEdBQUcsUUFBUSxLQUFLO0FBQ3pCLFlBQUksZUFBZTtBQUNuQixZQUFJLEtBQUs7QUFBQSxNQUNYLFdBQVcsR0FBRyxRQUFRLE9BQU8sR0FBRyxRQUFRLGVBQWUsR0FBRyxRQUFRLFVBQVU7QUFDMUUsWUFBSSxlQUFlO0FBQ25CLFlBQUksS0FBSztBQUFBLE1BQ1gsV0FBVyxHQUFHLFFBQVEsT0FBTyxHQUFHLFFBQVEsS0FBSztBQUMzQyxjQUFNLE9BQU87QUFDYixZQUFJLGVBQWUsTUFBTSxXQUFXLENBQUM7QUFBQSxNQUN2QyxXQUFXLEdBQUcsUUFBUSxPQUFPLEdBQUcsUUFBUSxLQUFLO0FBQzNDLFlBQUksSUFBSSxXQUFXLFVBQVcsS0FBSSxXQUFXO0FBQUEsTUFDL0MsV0FBVyxHQUFHLFFBQVEsV0FBVyxJQUFJLFdBQVcsU0FBUztBQUN2RCwyQkFBbUI7QUFDbkIsWUFBSSxVQUFVLElBQUksWUFBWSxTQUFTO0FBQ3ZDLFlBQUksY0FBYztBQUNsQixZQUFJLEtBQUs7QUFBQSxNQUNYO0FBQUEsSUFDRixDQUFDO0FBR0QsVUFBTSxZQUFZLElBQUksVUFBVTtBQUNoQyxjQUFVLFlBQVksS0FBSyxPQUFPLE1BQU0sSUFBSSxLQUFLLENBQUM7QUFFbEQsVUFBTSxPQUFPLElBQUksZUFBQUMsUUFBTyxLQUFLO0FBQUEsTUFDM0IsTUFBTSxlQUFBQSxRQUFPO0FBQUEsTUFDYixRQUFRO0FBQUEsTUFDUixpQkFBaUI7QUFBQSxNQUNqQixPQUFPO0FBQUEsUUFDTCxNQUFNLGVBQUFBLFFBQU8sTUFBTTtBQUFBLFFBQ25CLE9BQU8sT0FBTztBQUFBLFFBQ2QsUUFBUSxPQUFPO0FBQUEsTUFDakI7QUFBQSxNQUNBLFFBQVE7QUFBQSxRQUNOLFdBQVc7QUFBQSxRQUNYLGNBQWM7QUFBQSxNQUNoQjtBQUFBLE1BQ0EsT0FBTyxDQUFDLFNBQVM7QUFBQSxJQUNuQixDQUFDO0FBR0QsU0FBSyxRQUFRLGlCQUFpQixvQkFBb0IsQ0FBQyxNQUFNO0FBQ3ZELFFBQUUsZUFBZTtBQUFBLElBQ25CLENBQUM7QUFHRCxXQUFPLE9BQU87QUFBQSxNQUNaLElBQUksUUFBUTtBQUNWLGVBQU8sSUFBSSxZQUFZO0FBQUEsTUFDekI7QUFBQSxNQUNBLElBQUksU0FBaUI7QUFDbkIsY0FBTSxRQUFRLEtBQUssSUFBSSxHQUFHLEtBQUssS0FBSyxVQUFVLElBQUksQ0FBQztBQUNuRCxjQUFNLEtBQUssVUFBVTtBQUNyQixpQkFBUyxJQUFJLEdBQUcsSUFBSSxPQUFPLEtBQUs7QUFDOUIsY0FBSSxLQUFLLEVBQUU7QUFBQSxRQUNiO0FBQ0Esa0JBQVUsdUJBQXVCO0FBQ2pDLFlBQUksS0FBSztBQUFBLE1BQ1g7QUFBQSxNQUNBLFFBQVE7QUFDTixZQUFJLFNBQVM7QUFBQSxNQUNmO0FBQUEsTUFDQSxTQUFTO0FBQ1AsWUFBSSxTQUFTO0FBQUEsTUFDZjtBQUFBLE1BQ0EsWUFBWTtBQUNWLDJCQUFtQjtBQUNuQixZQUFJLFVBQVUsSUFBSSxZQUFZLFNBQVM7QUFDdkMsWUFBSSxjQUFjO0FBQ2xCLFlBQUksS0FBSztBQUFBLE1BQ1g7QUFBQSxNQUNBLFlBQVksS0FBYTtBQUN2QixpQkFBUyxnQkFBZ0IsS0FBSyxJQUFJLFNBQVMsZUFBZSxHQUFHO0FBQzdELFlBQUksaUJBQWlCLFNBQVMsYUFBYTtBQUMzQyxZQUFJLFVBQVUsS0FBSyxTQUFTO0FBQzVCLFlBQUksY0FBYztBQUNsQixZQUFJLEtBQUs7QUFBQSxNQUNYO0FBQUEsTUFDQSxXQUFXLE1BQWM7QUFDdkIsWUFBSSxlQUFlO0FBQ25CLFlBQUksS0FBSztBQUFBLE1BQ1g7QUFBQSxNQUNBLFFBQVEsSUFBWSxJQUFZO0FBQzlCLGNBQU0sS0FBSyxJQUFJLFlBQVksSUFBSSxJQUFJLElBQUksWUFBWTtBQUNuRCxZQUFJLEtBQUs7QUFDVCxlQUFPO0FBQUEsTUFDVDtBQUFBLE1BQ0EsV0FBVyxJQUFlO0FBQ3hCLGNBQU0sS0FBSyxJQUFJLFdBQVcsRUFBRTtBQUM1QixZQUFJLEtBQUs7QUFDVCxlQUFPO0FBQUEsTUFDVDtBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBRUEsT0FBSyxLQUFLOyIsCiAgIm5hbWVzIjogWyJFdmVudEVtaXR0ZXIiLCAiaW1wb3J0X3BoYXNlciIsICJQaGFzZXIiLCAiRXZlbnRFbWl0dGVyIiwgIlBoYXNlciJdCn0K
