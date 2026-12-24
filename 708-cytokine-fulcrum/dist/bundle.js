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

  // ../tmp/pf-build-phaser-shim-OQ1me8/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-OQ1me8/phaser-global-shim.cjs"(exports, module) {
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

  // src/audio.ts
  var ConsoleAudio = class {
    manager;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.62,
        muteStorageKey: "cytokine_fulcrum_muted",
        defaultSfxMinGapMs: 90
      });
    }
    async init() {
      if (this.loaded) return;
      this.loaded = true;
      await this.manager.load({
        bgm: "assets/audio/bgm_console.mp3",
        treg: "assets/audio/sfx_treg.wav",
        boost: "assets/audio/sfx_boost.wav",
        flush: "assets/audio/sfx_flush.wav",
        o2_alert: "assets/audio/sfx_o2_alert.wav",
        wave_clear: "assets/audio/sfx_wave_clear.wav",
        homeostasis: "assets/audio/sfx_homeostasis.wav",
        game_over: "assets/audio/sfx_game_over.wav"
      });
    }
    unlockAndStartBgm() {
      this.manager.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.36, fadeMs: 600 });
      }
    }
    playTreg() {
      this.manager.playSfx("treg", { volume: 0.55, jitter: 0.08, minGapMs: 180 });
    }
    playBoost() {
      this.manager.playSfx("boost", { volume: 0.48, jitter: 0.08, minGapMs: 180 });
    }
    playFlush() {
      this.manager.playSfx("flush", { volume: 0.85, jitter: 0.04, minGapMs: 400 });
    }
    playO2Alert(critical) {
      this.manager.playSfx("o2_alert", {
        volume: critical ? 0.65 : 0.4,
        rate: critical ? 1.18 : 0.96,
        minGapMs: critical ? 950 : 1800
      });
    }
    playWaveClear() {
      this.manager.playSfx("wave_clear", { volume: 0.72, minGapMs: 500 });
    }
    playHomeostasisChime() {
      this.manager.playSfx("homeostasis", { volume: 0.52, jitter: 0.05, minGapMs: 800 });
    }
    playGameOver() {
      this.manager.playSfx("game_over", { volume: 0.75, minGapMs: 500 });
    }
    toggleMute() {
      this.manager.unlock();
      return this.manager.toggleMute();
    }
    isMuted() {
      return this.manager.isMuted();
    }
    dispose() {
      this.manager.dispose();
    }
  };

  // src/waves.ts
  var WAVES = [
    {
      id: 1,
      name: "INITIAL VIREMIA",
      subtitle: "Viral replication detected \u2014 balance attack and T-Reg brakes",
      durationSec: 26,
      viralGrowthRate: 6.2,
      cytokineAmplification: 0.24,
      fluidAccumulationRate: 0.32,
      surgePulseInterval: 11,
      surgePulseStrength: 8
    },
    {
      id: 2,
      name: "CYTOKINE AMPLIFICATION",
      subtitle: "Feedback loop accelerating \u2014 guard against alveolar edema",
      durationSec: 28,
      viralGrowthRate: 7.4,
      cytokineAmplification: 0.31,
      fluidAccumulationRate: 0.38,
      surgePulseInterval: 9.5,
      surgePulseStrength: 10
    },
    {
      id: 3,
      name: "BIPHASIC SURGE",
      subtitle: "Rapid viral pulses \u2014 do not over-boost inflammation",
      durationSec: 30,
      viralGrowthRate: 8.3,
      cytokineAmplification: 0.36,
      fluidAccumulationRate: 0.43,
      surgePulseInterval: 8,
      surgePulseStrength: 13
    },
    {
      id: 4,
      name: "ALVEOLAR FLOOD",
      subtitle: "Capillary leak intensifying \u2014 use Emergency Flush wisely",
      durationSec: 30,
      viralGrowthRate: 9.1,
      cytokineAmplification: 0.42,
      fluidAccumulationRate: 0.5,
      surgePulseInterval: 7.5,
      surgePulseStrength: 14
    },
    {
      id: 5,
      name: "APEX CYTOKINE STORM",
      subtitle: "Final surge \u2014 hold the fulcrum to restore homeostasis",
      durationSec: 32,
      viralGrowthRate: 9.8,
      cytokineAmplification: 0.48,
      fluidAccumulationRate: 0.55,
      surgePulseInterval: 6.5,
      surgePulseStrength: 16
    }
  ];

  // src/hud.ts
  var DEFAULT_RECORD = {
    highScore: 0,
    bestWave: 0,
    victories: 0
  };
  var ConsoleHUD = class {
    sim;
    audio;
    record = { ...DEFAULT_RECORD };
    bannerTimer = null;
    gamepadRaf = null;
    prevGamepadFlush = false;
    prevGamepadPause = false;
    unsubAutoSave;
    // DOM elements
    hudTop = document.getElementById("hud-top");
    hudBottom = document.getElementById("hud-bottom");
    overlayTitle = document.getElementById("overlay-title");
    overlayPause = document.getElementById("overlay-pause");
    overlayEnd = document.getElementById("overlay-end");
    statusBanner = document.getElementById("status-banner");
    waveCounter = document.getElementById("wave-counter");
    waveName = document.getElementById("wave-name");
    waveBarFill = document.getElementById("wave-bar-fill");
    homeostasisMult = document.getElementById("homeostasis-mult");
    homeostasisFill = document.getElementById("homeostasis-fill");
    scoreVal = document.getElementById("score-val");
    btnStart = document.getElementById("btn-start");
    btnResume = document.getElementById("btn-resume");
    btnPauseRestart = document.getElementById("btn-pause-restart");
    btnRetry = document.getElementById("btn-retry");
    btnMute = document.getElementById("btn-mute");
    btnPause = document.getElementById("btn-pause");
    btnTreg = document.getElementById("btn-treg");
    btnBoost = document.getElementById("btn-boost");
    btnFlush = document.getElementById("btn-flush");
    tregPct = document.getElementById("treg-pct");
    tregBar = document.getElementById("treg-bar");
    boostState = document.getElementById("boost-state");
    boostBar = document.getElementById("boost-bar");
    flushStatus = document.getElementById("flush-status");
    flushBar = document.getElementById("flush-bar");
    titleRecord = document.getElementById("title-record");
    endEyebrow = document.getElementById("end-eyebrow");
    endTitle = document.getElementById("end-title");
    endReason = document.getElementById("end-reason");
    endScore = document.getElementById("end-score");
    endWaves = document.getElementById("end-waves");
    endBest = document.getElementById("end-best");
    constructor(sim, audio) {
      this.sim = sim;
      this.audio = audio;
      this.bindDOM();
      this.bindKeyboard();
      this.bindSimulationEvents();
      this.startGamepadPolling();
      this.hydrateSave();
      this.updateMuteLabel();
    }
    async hydrateSave() {
      try {
        const loaded = await loadState("cytokine_records", DEFAULT_RECORD);
        this.record = {
          highScore: Number.isFinite(loaded?.highScore) ? Number(loaded.highScore) : 0,
          bestWave: Number.isFinite(loaded?.bestWave) ? Number(loaded.bestWave) : 0,
          victories: Number.isFinite(loaded?.victories) ? Number(loaded.victories) : 0
        };
        this.refreshTitleRecord();
      } catch {
      }
      this.unsubAutoSave = registerAutoSave(
        () => ({
          cytokine_records: {
            highScore: Math.max(this.record.highScore, Math.round(this.sim.score)),
            bestWave: Math.max(this.record.bestWave, this.sim.waveIndex + 1),
            victories: this.record.victories
          }
        }),
        { intervalMs: 12e3 }
      );
    }
    refreshTitleRecord() {
      const best = this.record.highScore;
      this.titleRecord.textContent = best > 0 ? `BEST SCORE: ${best}  |  BEST WAVE: ${this.record.bestWave}/${WAVES.length}` : "HOMEOSTASIS ZONE BUILDS BONUS T-REG RESERVE";
    }
    persistRunRecord(victory) {
      const score = Math.round(this.sim.score);
      const waveReached = victory ? WAVES.length : this.sim.waveIndex + 1;
      let changed = false;
      if (score > this.record.highScore) {
        this.record.highScore = score;
        changed = true;
      }
      if (waveReached > this.record.bestWave) {
        this.record.bestWave = waveReached;
        changed = true;
      }
      if (victory) {
        this.record.victories += 1;
        changed = true;
      }
      if (changed) {
        void saveState("cytokine_records", this.record);
        this.refreshTitleRecord();
      }
    }
    bindDOM() {
      const startRun = () => {
        this.audio.unlockAndStartBgm();
        this.sim.startNewRun();
        const firstWave = WAVES[0];
        this.showBanner(`WAVE 1: ${firstWave.name}`, "cyan", 2600);
      };
      this.btnStart.addEventListener("click", startRun);
      this.btnRetry.addEventListener("click", startRun);
      this.btnPauseRestart.addEventListener("click", startRun);
      this.btnResume.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.sim.resume();
      });
      this.btnPause.addEventListener("click", () => {
        if (this.sim.screen === "playing") this.sim.pause();
        else if (this.sim.screen === "paused") this.sim.resume();
      });
      this.btnMute.addEventListener("click", () => {
        this.audio.toggleMute();
        this.updateMuteLabel();
      });
      const setTreg = (active) => {
        if (active) this.audio.unlockAndStartBgm();
        this.sim.setControls({ tregHold: active });
        this.btnTreg.classList.toggle("active", active);
      };
      this.btnTreg.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        setTreg(true);
      });
      this.btnTreg.addEventListener("pointerup", () => setTreg(false));
      this.btnTreg.addEventListener("pointerleave", () => setTreg(false));
      this.btnTreg.addEventListener("pointercancel", () => setTreg(false));
      const setBoost = (active) => {
        if (active) this.audio.unlockAndStartBgm();
        this.sim.setControls({ boostHold: active });
        this.btnBoost.classList.toggle("active", active);
      };
      this.btnBoost.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        setBoost(true);
      });
      this.btnBoost.addEventListener("pointerup", () => setBoost(false));
      this.btnBoost.addEventListener("pointerleave", () => setBoost(false));
      this.btnBoost.addEventListener("pointercancel", () => setBoost(false));
      this.btnFlush.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        this.audio.unlockAndStartBgm();
        if (this.sim.triggerFlush()) {
          navigator.vibrate?.(25);
        }
      });
    }
    bindKeyboard() {
      window.addEventListener("keydown", (e) => {
        if (e.repeat) return;
        const code = e.code;
        if (this.sim.screen === "title" && (code === "Enter" || code === "Space")) {
          e.preventDefault();
          this.btnStart.click();
          return;
        }
        if (code === "KeyP" || code === "Escape") {
          if (this.sim.screen === "playing") this.sim.pause();
          else if (this.sim.screen === "paused") this.sim.resume();
          return;
        }
        if (code === "KeyM") {
          this.audio.toggleMute();
          this.updateMuteLabel();
          return;
        }
        if (this.sim.screen !== "playing") return;
        if (code === "KeyA" || code === "ArrowLeft" || code === "Space") {
          e.preventDefault();
          this.audio.unlockAndStartBgm();
          this.sim.setControls({ tregHold: true });
          this.btnTreg.classList.add("active");
        } else if (code === "KeyD" || code === "ArrowRight") {
          e.preventDefault();
          this.audio.unlockAndStartBgm();
          this.sim.setControls({ boostHold: true });
          this.btnBoost.classList.add("active");
        } else if (code === "KeyE" || code === "KeyF") {
          e.preventDefault();
          this.audio.unlockAndStartBgm();
          this.sim.triggerFlush();
        }
      });
      window.addEventListener("keyup", (e) => {
        const code = e.code;
        if (code === "KeyA" || code === "ArrowLeft" || code === "Space") {
          this.sim.setControls({ tregHold: false });
          this.btnTreg.classList.remove("active");
        } else if (code === "KeyD" || code === "ArrowRight") {
          this.sim.setControls({ boostHold: false });
          this.btnBoost.classList.remove("active");
        }
      });
    }
    startGamepadPolling() {
      const poll = () => {
        if (this.sim.screen === "playing" && navigator.getGamepads) {
          const pads = navigator.getGamepads();
          const pad = pads?.[0];
          if (pad) {
            const axisX = pad.axes[0] ?? 0;
            const tregDown = Boolean(pad.buttons[0]?.pressed || pad.buttons[4]?.pressed || axisX < -0.4);
            const boostDown = Boolean(pad.buttons[1]?.pressed || pad.buttons[5]?.pressed || axisX > 0.4);
            const flushDown = Boolean(pad.buttons[2]?.pressed || pad.buttons[3]?.pressed);
            const pauseDown = Boolean(pad.buttons[9]?.pressed);
            if (tregDown || boostDown) {
              this.sim.setControls({ tregHold: tregDown, boostHold: boostDown });
            }
            if (flushDown && !this.prevGamepadFlush) {
              this.sim.triggerFlush();
            }
            if (pauseDown && !this.prevGamepadPause) {
              this.sim.pause();
            }
            this.prevGamepadFlush = flushDown;
            this.prevGamepadPause = pauseDown;
          }
        }
        this.gamepadRaf = requestAnimationFrame(poll);
      };
      this.gamepadRaf = requestAnimationFrame(poll);
    }
    bindSimulationEvents() {
      this.sim.on("stateChange", (snap) => this.render(snap));
      this.sim.on("tregDeploy", () => this.audio.playTreg());
      this.sim.on("boostPulse", () => this.audio.playBoost());
      this.sim.on("flush", (cleared) => {
        this.audio.playFlush();
        this.showBanner(`EMERGENCY FLUSH: -${Math.round(cleared)}% FLUID`, "cyan", 1800);
      });
      this.sim.on("surgePulse", () => {
        this.showBanner("VIRAL SURGE PULSE DETECTED", "danger", 1700);
      });
      this.sim.on("waveClear", (nextIdx, bonusReserve) => {
        this.audio.playWaveClear();
        const nextWave = WAVES[nextIdx];
        this.showBanner(`WAVE ${nextIdx + 1}: ${nextWave.name} (+${bonusReserve} T-REG BONUS)`, "emerald", 3e3);
      });
      this.sim.on("homeostasisTier", (mult) => {
        this.audio.playHomeostasisChime();
        this.showBanner(`HOMEOSTASIS BONUS ${mult.toFixed(1)}x`, "emerald", 1600);
      });
      this.sim.on("o2Alert", (level) => {
        this.audio.playO2Alert(level === 2);
      });
      this.sim.on("gameOver", (cause) => {
        this.audio.playGameOver();
        this.persistRunRecord(false);
        this.showEndScreen(false, cause);
      });
      this.sim.on("victory", () => {
        this.audio.playWaveClear();
        this.persistRunRecord(true);
        this.showEndScreen(true, "none");
      });
    }
    render(snap) {
      const isPlaying = snap.screen === "playing";
      const isPaused = snap.screen === "paused";
      this.overlayTitle.classList.toggle("hidden", snap.screen !== "title");
      this.overlayPause.classList.toggle("hidden", !isPaused);
      this.overlayEnd.classList.toggle("hidden", snap.screen !== "victory" && snap.screen !== "gameover");
      const showHud = isPlaying || isPaused;
      this.hudTop.classList.toggle("hidden", !showHud);
      this.hudBottom.classList.toggle("hidden", !showHud);
      if (!showHud) return;
      this.waveCounter.textContent = `WAVE ${snap.waveIndex} / ${snap.totalWaves}`;
      this.waveName.textContent = snap.waveName;
      this.waveBarFill.style.width = `${Math.round(snap.waveProgress * 100)}%`;
      this.homeostasisMult.textContent = `${snap.homeostasisMultiplier.toFixed(1)}x`;
      this.homeostasisFill.style.width = `${Math.round(snap.homeostasisMeter)}%`;
      this.scoreVal.textContent = String(snap.score);
      const tregRatio = Math.min(100, Math.round(snap.tregReserve / snap.tregMaxReserve * 100));
      this.tregPct.textContent = `${Math.round(snap.tregReserve)}/${snap.tregMaxReserve}`;
      this.tregBar.style.width = `${tregRatio}%`;
      this.btnTreg.disabled = snap.tregReserve < 2;
      this.boostState.textContent = snap.player.boostActive ? "ACTIVE" : "READY";
      this.boostBar.style.width = `${Math.round(snap.inflammation)}%`;
      const flushReady = snap.flushCooldown <= 0 && snap.alveolarFluid >= 6;
      this.btnFlush.disabled = !flushReady;
      if (snap.flushCooldown > 0) {
        this.flushStatus.textContent = `${snap.flushCooldown.toFixed(1)}s`;
        const pct = Math.round((snap.flushMaxCooldown - snap.flushCooldown) / snap.flushMaxCooldown * 100);
        this.flushBar.style.width = `${pct}%`;
      } else if (snap.alveolarFluid < 6) {
        this.flushStatus.textContent = "CLEAR";
        this.flushBar.style.width = "100%";
      } else {
        this.flushStatus.textContent = "READY";
        this.flushBar.style.width = "100%";
      }
    }
    showEndScreen(victory, cause) {
      const snap = this.sim.getSnapshot();
      this.endEyebrow.textContent = victory ? "PULMONARY EQUILIBRIUM ACHIEVED" : "SpO\u2082 CRITICAL // RESPIRATORY FAILURE";
      this.endTitle.textContent = victory ? "Homeostasis Restored" : "Respiratory Failure";
      this.endTitle.classList.toggle("victory", victory);
      this.endTitle.classList.toggle("failure", !victory);
      if (victory) {
        this.endReason.textContent = `You stabilized all ${WAVES.length} viral surge waves while keeping alveolar oxygen saturation intact.`;
      } else if (cause === "cytokine_storm") {
        this.endReason.textContent = "Runaway cytokine signals flooded the lung alveoli with fluid. Deploy T-Reg Brakes earlier or trigger Emergency Flush.";
      } else if (cause === "viral_rebound") {
        this.endReason.textContent = "Over-suppressing inflammation let the viral surge rebound and destroy alveolar gas exchange. Boost attack signals during surges.";
      } else {
        this.endReason.textContent = "Combined viral damage and alveolar edema collapsed oxygen saturation to 0%. Walk the balance fulcrum!";
      }
      this.endScore.textContent = String(snap.score);
      this.endWaves.textContent = `${victory ? WAVES.length : snap.waveIndex} / ${WAVES.length}`;
      this.endBest.textContent = String(Math.max(this.record.highScore, snap.score));
    }
    showBanner(message, tone, durationMs) {
      this.statusBanner.textContent = message;
      this.statusBanner.classList.remove("danger", "emerald");
      if (tone !== "cyan") this.statusBanner.classList.add(tone);
      this.statusBanner.classList.add("visible");
      if (this.bannerTimer !== null) {
        window.clearTimeout(this.bannerTimer);
      }
      this.bannerTimer = window.setTimeout(() => {
        this.statusBanner.classList.remove("visible");
        this.bannerTimer = null;
      }, durationMs);
    }
    updateMuteLabel() {
      this.btnMute.textContent = this.audio.isMuted() ? "MUTE" : "SFX";
    }
    dispose() {
      if (this.gamepadRaf !== null) cancelAnimationFrame(this.gamepadRaf);
      if (this.bannerTimer !== null) clearTimeout(this.bannerTimer);
      this.unsubAutoSave?.();
    }
  };

  // src/scenes/ConsoleScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var ConsoleScene = class extends import_phaser.default.Scene {
    sim;
    bg;
    alveoli;
    alveoliGlow;
    conduitsGfx;
    fluidGfx;
    fulcrumGfx;
    o2Gfx;
    fxGfx;
    virusPool = [];
    immunePool = [];
    tregPool = [];
    edemaBubbles = [];
    shockRings = [];
    alertIcons = [];
    // Canvas-rendered telemetry readouts integrated with the fulcrum & SpO2 column
    txtViral;
    txtImmune;
    txtFluid;
    txtZone;
    txtO2Pct;
    txtO2Label;
    // Layout geometry computed on resize
    cx = 640;
    cy = 310;
    alveoliScale = 0.56;
    alveoliRadius = 115;
    fulcrumX = 640;
    fulcrumY = 515;
    fulcrumHalfW = 190;
    o2X = 1140;
    o2Top = 120;
    o2Height = 360;
    o2Width = 34;
    flushFlash = 0;
    surgeFlash = 0;
    animTime = 0;
    boundResize;
    unsubs = [];
    constructor() {
      super({ key: "ConsoleScene" });
    }
    bindSimulation(sim) {
      this.sim = sim;
    }
    preload() {
      this.load.image("console_bg", "assets/backgrounds/console_bg.png");
      this.load.image("alveoli_cluster", "assets/sprites/alveoli_cluster.png");
      this.load.image("virus_cell", "assets/sprites/virus_cell.png");
      this.load.image("immune_cell", "assets/sprites/immune_cell.png");
      this.load.image("treg_cell", "assets/sprites/treg_cell.png");
      this.load.image("o2_alert_icon", "assets/sprites/o2_alert_icon.png");
    }
    create() {
      this.virusPool = [];
      this.immunePool = [];
      this.tregPool = [];
      this.edemaBubbles = [];
      this.shockRings = [];
      this.alertIcons = [];
      this.unsubs = [];
      this.flushFlash = 0;
      this.surgeFlash = 0;
      this.bg = this.add.image(0, 0, "console_bg").setOrigin(0.5, 0.5).setDepth(0);
      this.conduitsGfx = this.add.graphics().setDepth(2);
      this.alveoliGlow = this.add.graphics().setDepth(3);
      this.alveoli = this.add.image(this.cx, this.cy, "alveoli_cluster").setOrigin(0.5, 0.5).setDepth(4);
      this.fluidGfx = this.add.graphics().setDepth(5);
      for (let i = 0; i < 14; i++) {
        const sprite = this.add.image(this.cx, this.cy, "virus_cell").setDepth(6).setAlpha(0);
        this.virusPool.push({
          sprite,
          angle: i / 14 * Math.PI * 2,
          radius: 0.45 + i % 5 * 0.16,
          speed: 0.45 + i % 4 * 0.14,
          baseScale: 0.16 + i % 3 * 0.035,
          phase: i * 1.13
        });
      }
      for (let i = 0; i < 14; i++) {
        const sprite = this.add.image(this.cx, this.cy, "immune_cell").setDepth(7).setAlpha(0);
        this.immunePool.push({
          sprite,
          angle: i / 14 * Math.PI * 2 + 0.3,
          radius: 0.38 + i % 4 * 0.17,
          speed: -(0.52 + i % 3 * 0.18),
          baseScale: 0.17 + i % 3 * 0.035,
          phase: i * 1.47
        });
      }
      for (let i = 0; i < 10; i++) {
        const sprite = this.add.image(this.cx, this.cy, "treg_cell").setDepth(8).setAlpha(0);
        this.tregPool.push({
          sprite,
          angle: i / 10 * Math.PI * 2,
          radius: 0.55 + i % 3 * 0.15,
          speed: 0.8 + i % 3 * 0.2,
          baseScale: 0.16 + i % 2 * 0.03,
          phase: i * 0.9
        });
      }
      for (let i = 0; i < 16; i++) {
        this.edemaBubbles.push({
          xNorm: (Math.random() - 0.5) * 1.3,
          yNorm: Math.random(),
          r: 2.5 + Math.random() * 4.5,
          speed: 0.18 + Math.random() * 0.3
        });
      }
      this.fxGfx = this.add.graphics().setDepth(9);
      this.fulcrumGfx = this.add.graphics().setDepth(10);
      this.o2Gfx = this.add.graphics().setDepth(10);
      for (let i = 0; i < 2; i++) {
        const icon = this.add.image(0, 0, "o2_alert_icon").setOrigin(0.5, 0.5).setDepth(12).setAlpha(0);
        this.alertIcons.push(icon);
      }
      const labelStyle = {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: "13px",
        fontStyle: "bold",
        color: "#eaf6ff",
        stroke: "#050b14",
        strokeThickness: 3
      };
      const monoStyle = {
        fontFamily: '"Space Mono", monospace',
        fontSize: "16px",
        fontStyle: "bold",
        color: "#38e8ff",
        stroke: "#050b14",
        strokeThickness: 4
      };
      this.txtViral = this.add.text(0, 0, "VIRUS 34%", { ...labelStyle, color: "#ff6b85" }).setOrigin(0.5, 0.5).setDepth(12);
      this.txtImmune = this.add.text(0, 0, "CYTOKINES 36%", { ...labelStyle, color: "#ff964f" }).setOrigin(0.5, 0.5).setDepth(12);
      this.txtFluid = this.add.text(0, 0, "ALVEOLAR FLUID 10%", { ...labelStyle, color: "#7be0ff", fontSize: "12px" }).setOrigin(0.5, 0.5).setDepth(12);
      this.txtZone = this.add.text(0, 0, "HOMEOSTASIS", { ...labelStyle, color: "#34f5a5", fontSize: "12px" }).setOrigin(0.5, 0.5).setDepth(12);
      this.txtO2Pct = this.add.text(0, 0, "96%", monoStyle).setOrigin(0.5, 0.5).setDepth(12);
      this.txtO2Label = this.add.text(0, 0, "SpO\u2082", { ...labelStyle, color: "#9bc4df", fontSize: "12px" }).setOrigin(0.5, 0.5).setDepth(12);
      if (this.sim) {
        const onFlush = () => {
          this.flushFlash = 1;
          this.shockRings.push({
            x: this.cx,
            y: this.cy,
            radius: 25,
            maxRadius: this.alveoliRadius * 1.9,
            color: 3729663,
            alpha: 0.95
          });
        };
        const onTreg = () => {
          this.shockRings.push({
            x: this.cx,
            y: this.cy,
            radius: this.alveoliRadius * 1.35,
            maxRadius: 24,
            color: 3470757,
            alpha: 0.72
          });
        };
        const onBoost = () => {
          this.shockRings.push({
            x: this.cx,
            y: this.cy,
            radius: 30,
            maxRadius: this.alveoliRadius * 1.45,
            color: 16726876,
            alpha: 0.72
          });
        };
        const onSurge = () => {
          this.surgeFlash = 1;
          this.shockRings.push({
            x: this.cx,
            y: this.cy,
            radius: 18,
            maxRadius: this.alveoliRadius * 1.75,
            color: 16720469,
            alpha: 0.9
          });
        };
        this.sim.on("flush", onFlush);
        this.sim.on("tregDeploy", onTreg);
        this.sim.on("boostPulse", onBoost);
        this.sim.on("surgePulse", onSurge);
        this.unsubs.push(
          () => this.sim.off("flush", onFlush),
          () => this.sim.off("tregDeploy", onTreg),
          () => this.sim.off("boostPulse", onBoost),
          () => this.sim.off("surgePulse", onSurge)
        );
      }
      this.layoutScene(this.scale.width, this.scale.height);
      this.boundResize = (gameSize) => {
        this.layoutScene(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.boundResize);
      this.events.once("shutdown", () => {
        if (this.boundResize) {
          this.scale.off("resize", this.boundResize);
          this.boundResize = void 0;
        }
        for (const fn of this.unsubs) fn();
        this.unsubs = [];
      });
    }
    layoutScene(w, h) {
      if (!this.bg || !this.alveoli) return;
      const compactH = h < 480;
      const narrowW = w < 640;
      const bgScale = Math.max(w / 2048, h / 1024);
      this.bg.setPosition(w * 0.5, h * 0.5).setScale(bgScale);
      const topSafe = compactH ? 48 : 74;
      const bottomSafe = compactH ? 66 : 92;
      const usableH = Math.max(160, h - topSafe - bottomSafe);
      const o2MarginRight = narrowW ? 36 : compactH ? 48 : 68;
      this.o2X = w - o2MarginRight;
      this.o2Width = compactH ? 24 : 32;
      this.o2Height = Math.min(usableH * 0.78, compactH ? 195 : 350);
      this.o2Top = topSafe + (usableH - this.o2Height) * 0.5;
      this.cx = narrowW ? w * 0.43 : w * 0.46;
      this.cy = topSafe + usableH * (compactH ? 0.37 : 0.39);
      const maxAlveoliPx = Math.min(usableH * (compactH ? 0.58 : 0.54), (w - 140) * 0.48, 310);
      this.alveoliScale = Math.max(0.24, maxAlveoliPx / 512);
      this.alveoliRadius = maxAlveoliPx * 0.44;
      this.alveoli.setPosition(this.cx, this.cy).setScale(this.alveoliScale);
      this.fulcrumX = this.cx;
      this.fulcrumY = topSafe + usableH * (compactH ? 0.8 : 0.79);
      this.fulcrumHalfW = Math.min(w * 0.28, compactH ? 145 : 210);
      this.txtO2Label.setPosition(this.o2X, this.o2Top - (compactH ? 14 : 18));
      this.txtO2Pct.setPosition(this.o2X, this.o2Top + this.o2Height + (compactH ? 16 : 22));
      this.txtO2Pct.setFontSize(compactH ? "14px" : "17px");
      const iconScale = compactH ? 0.14 : 0.18;
      for (const icon of this.alertIcons) {
        icon.setScale(iconScale);
      }
    }
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.05);
      this.animTime += dt;
      if (this.sim) {
        this.sim.step(dt);
      }
      if (!this.sim) return;
      this.flushFlash = Math.max(0, this.flushFlash - dt * 1.6);
      this.surgeFlash = Math.max(0, this.surgeFlash - dt * 1.8);
      this.renderConduits();
      this.renderAlveoliAndFluid(dt);
      this.renderParticles(dt);
      this.renderShockRings(dt);
      this.renderFulcrum();
      this.renderO2Meter();
    }
    renderConduits() {
      const g = this.conduitsGfx;
      g.clear();
      const viralNorm = this.sim.viralLoad / 100;
      const inflamNorm = this.sim.inflammation / 100;
      const tregActive = this.sim.inputs.tregHold && this.sim.tregReserve > 1;
      const boostActive = this.sim.inputs.boostHold;
      const maxTiltRad = 0.23;
      const angle = this.sim.fulcrumAngle * maxTiltRad;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const leftX = this.fulcrumX - this.fulcrumHalfW * cos;
      const leftY = this.fulcrumY - this.fulcrumHalfW * sin;
      const rightX = this.fulcrumX + this.fulcrumHalfW * cos;
      const rightY = this.fulcrumY + this.fulcrumHalfW * sin;
      const leftPts = this.sampleQuad(leftX, leftY, leftX - 45, (leftY + this.cy) * 0.5, this.cx - this.alveoliRadius * 0.72, this.cy + 10, 18);
      g.lineStyle(boostActive ? 5 : 3, 16726876, 0.22 + viralNorm * 0.45);
      this.strokePolyline(g, leftPts);
      for (let i = 0; i < 3; i++) {
        const t = (this.animTime * (0.4 + viralNorm * 0.9) + i / 3) % 1;
        const p = this.evalQuad(leftX, leftY, leftX - 45, (leftY + this.cy) * 0.5, this.cx - this.alveoliRadius * 0.72, this.cy + 10, t);
        g.fillStyle(16731507, 0.55 + viralNorm * 0.45);
        g.fillCircle(p.x, p.y, 3.5 + viralNorm * 3);
      }
      const rightPts = this.sampleQuad(rightX, rightY, rightX + 45, (rightY + this.cy) * 0.5, this.cx + this.alveoliRadius * 0.72, this.cy + 10, 18);
      g.lineStyle(inflamNorm > 0.55 ? 5 : 3, 16743222, 0.22 + inflamNorm * 0.5);
      this.strokePolyline(g, rightPts);
      for (let i = 0; i < 3; i++) {
        const t = (this.animTime * (0.45 + inflamNorm * 1.1) + i / 3) % 1;
        const p = this.evalQuad(rightX, rightY, rightX + 45, (rightY + this.cy) * 0.5, this.cx + this.alveoliRadius * 0.72, this.cy + 10, t);
        g.fillStyle(16748098, 0.55 + inflamNorm * 0.45);
        g.fillCircle(p.x, p.y, 3.5 + inflamNorm * 3.5);
      }
      const cyBottom = this.fulcrumY - 12;
      g.lineStyle(tregActive ? 6 : 2.5, 3729663, tregActive ? 0.85 : 0.25);
      g.lineBetween(this.cx, cyBottom, this.cx, this.cy + this.alveoliRadius * 0.75);
      if (tregActive || this.sim.inHomeostasis) {
        for (let i = 0; i < 3; i++) {
          const t = (this.animTime * (tregActive ? 1.8 : 0.7) + i / 3) % 1;
          const py = import_phaser.default.Math.Linear(cyBottom, this.cy + this.alveoliRadius * 0.65, t);
          g.fillStyle(3729663, tregActive ? 0.95 : 0.5);
          g.fillCircle(this.cx, py, tregActive ? 5 : 3);
        }
      }
      const o2MidY = this.o2Top + this.o2Height * 0.5;
      const o2Norm = this.sim.oxygen / 100;
      const o2Color = o2Norm > 0.7 ? 3729663 : o2Norm > 0.42 ? 16758832 : 16726876;
      const o2Pts = this.sampleQuad(this.cx + this.alveoliRadius * 0.85, this.cy - 10, (this.cx + this.o2X) * 0.52, this.cy - 30, this.o2X - this.o2Width * 0.7, o2MidY, 16);
      g.lineStyle(2.5, o2Color, 0.28 + o2Norm * 0.3);
      this.strokePolyline(g, o2Pts);
      for (let i = 0; i < 2; i++) {
        const t = (this.animTime * (0.35 + o2Norm * 0.65) + i * 0.5) % 1;
        const p = this.evalQuad(this.cx + this.alveoliRadius * 0.85, this.cy - 10, (this.cx + this.o2X) * 0.52, this.cy - 30, this.o2X - this.o2Width * 0.7, o2MidY, t);
        g.fillStyle(o2Color, 0.85);
        g.fillCircle(p.x, p.y, 3.5);
      }
    }
    renderAlveoliAndFluid(dt) {
      const inflamNorm = this.sim.inflammation / 100;
      const fluidNorm = this.sim.alveolarFluid / 100;
      const o2Norm = this.sim.oxygen / 100;
      const breathFreq = 1.8 + (1 - o2Norm) * 2.8;
      const breathAmp = 0.032 + (1 - fluidNorm) * 0.018;
      const breath = 1 + Math.sin(this.animTime * breathFreq) * breathAmp;
      this.alveoli.setScale(this.alveoliScale * breath);
      if (this.flushFlash > 0.05) {
        this.alveoli.setTint(8976383);
      } else if (this.surgeFlash > 0.1 || inflamNorm > 0.68) {
        this.alveoli.setTint(16751272);
      } else if (this.sim.inHomeostasis) {
        this.alveoli.setTint(14090226);
      } else {
        this.alveoli.clearTint();
      }
      const glow = this.alveoliGlow;
      glow.clear();
      const haloColor = this.sim.inHomeostasis ? 3470757 : inflamNorm > 0.6 ? 16726876 : 3729663;
      glow.fillStyle(haloColor, 0.08 + 0.05 * Math.sin(this.animTime * 2.2));
      glow.fillCircle(this.cx, this.cy, this.alveoliRadius * 1.25);
      glow.lineStyle(1.5, haloColor, 0.3);
      glow.strokeCircle(this.cx, this.cy, this.alveoliRadius * 1.18);
      const fg = this.fluidGfx;
      fg.clear();
      const r = this.alveoliRadius * 0.94;
      if (fluidNorm > 0.02) {
        const clampedFluid = Math.min(0.97, fluidNorm);
        const fillHeight = r * 2 * clampedFluid;
        const topY = this.cy + r - fillHeight;
        const fluidColor = inflamNorm > 0.6 ? 16734830 : 3066111;
        const fluidAlpha = 0.24 + fluidNorm * 0.34;
        const sinTheta = import_phaser.default.Math.Clamp((topY - this.cy) / r, -0.98, 0.98);
        const rightAngle = Math.asin(sinTheta);
        const leftAngle = Math.PI - rightAngle;
        fg.fillStyle(fluidColor, fluidAlpha);
        fg.beginPath();
        const waveSteps = 16;
        const leftEdgeX = this.cx + Math.cos(leftAngle) * r;
        const rightEdgeX = this.cx + Math.cos(rightAngle) * r;
        for (let s = 0; s <= waveSteps; s++) {
          const frac = s / waveSteps;
          const x = import_phaser.default.Math.Linear(leftEdgeX, rightEdgeX, frac);
          const edgeFade = Math.sin(frac * Math.PI);
          const y = topY + Math.sin(this.animTime * 5 + frac * Math.PI * 3) * 3 * edgeFade;
          if (s === 0) fg.moveTo(x, y);
          else fg.lineTo(x, y);
        }
        const arcSteps = 28;
        for (let a = 1; a <= arcSteps; a++) {
          const ang = import_phaser.default.Math.Linear(rightAngle, leftAngle, a / arcSteps);
          fg.lineTo(this.cx + Math.cos(ang) * r, this.cy + Math.sin(ang) * r);
        }
        fg.closePath();
        fg.fillPath();
        fg.lineStyle(2.5, inflamNorm > 0.6 ? 16754355 : 9368575, 0.88);
        fg.beginPath();
        for (let s = 0; s <= waveSteps; s++) {
          const frac = s / waveSteps;
          const x = import_phaser.default.Math.Linear(leftEdgeX, rightEdgeX, frac);
          const edgeFade = Math.sin(frac * Math.PI);
          const y = topY + Math.sin(this.animTime * 5 + frac * Math.PI * 3) * 3 * edgeFade;
          if (s === 0) fg.moveTo(x, y);
          else fg.lineTo(x, y);
        }
        fg.strokePath();
        fg.fillStyle(14088703, 0.55);
        for (const b of this.edemaBubbles) {
          b.yNorm -= b.speed * dt * (0.6 + fluidNorm);
          if (b.yNorm < 0) {
            b.yNorm = 1;
            b.xNorm = (Math.random() - 0.5) * 1.4;
          }
          const by = topY + b.yNorm * fillHeight;
          const dy = by - this.cy;
          if (Math.abs(dy) < r * 0.9) {
            const maxW = Math.sqrt(Math.max(0, r * r - dy * dy)) * 0.82;
            const bx = this.cx + clampNorm(b.xNorm) * maxW;
            fg.fillCircle(bx, by, b.r * (0.7 + fluidNorm * 0.5));
          }
        }
      }
      this.txtFluid.setPosition(this.cx, this.cy + this.alveoliRadius * 1.13);
      this.txtFluid.setText(`ALVEOLAR FLUID ${Math.round(this.sim.alveolarFluid)}%`);
      this.txtFluid.setColor(this.sim.alveolarFluid > 55 ? "#ff7a92" : this.sim.alveolarFluid > 30 ? "#ffb830" : "#7be0ff");
    }
    renderParticles(dt) {
      const viralCount = Math.round(this.sim.viralLoad / 100 * this.virusPool.length);
      const immuneCount = Math.round(this.sim.inflammation / 100 * this.immunePool.length);
      const tregActive = this.sim.inputs.tregHold && this.sim.tregReserve > 1;
      const tregCount = tregActive ? this.tregPool.length : this.sim.inHomeostasis ? 4 : 2;
      const scaleFactor = this.alveoliScale / 0.56;
      for (let i = 0; i < this.virusPool.length; i++) {
        const p = this.virusPool[i];
        const active = i < viralCount;
        const targetAlpha = active ? 0.92 : 0;
        p.sprite.alpha += (targetAlpha - p.sprite.alpha) * Math.min(1, dt * 6);
        if (p.sprite.alpha < 0.02) continue;
        p.angle += p.speed * dt * (0.8 + this.sim.viralLoad / 100 * 0.9);
        const rad = this.alveoliRadius * p.radius * (1.15 - this.sim.viralLoad / 100 * 0.25);
        const x = this.cx + Math.cos(p.angle) * rad;
        const y = this.cy + Math.sin(p.angle) * rad * 0.85;
        p.sprite.setPosition(x, y);
        p.sprite.setScale(p.baseScale * scaleFactor * (0.92 + 0.12 * Math.sin(this.animTime * 4 + p.phase)));
        p.sprite.rotation = p.angle * 0.6;
      }
      for (let i = 0; i < this.immunePool.length; i++) {
        const p = this.immunePool[i];
        const active = i < immuneCount;
        const targetAlpha = active ? 0.92 : 0;
        p.sprite.alpha += (targetAlpha - p.sprite.alpha) * Math.min(1, dt * 6);
        if (p.sprite.alpha < 0.02) continue;
        p.angle += p.speed * dt * (0.8 + this.sim.inflammation / 100 * 1.1);
        const rad = this.alveoliRadius * p.radius * (1.2 - this.sim.inflammation / 100 * 0.35);
        const x = this.cx + Math.cos(p.angle) * rad;
        const y = this.cy + Math.sin(p.angle) * rad * 0.88;
        p.sprite.setPosition(x, y);
        p.sprite.setScale(p.baseScale * scaleFactor * (0.94 + 0.14 * Math.cos(this.animTime * 5 + p.phase)));
        p.sprite.rotation = -p.angle * 0.8;
      }
      for (let i = 0; i < this.tregPool.length; i++) {
        const p = this.tregPool[i];
        const active = i < tregCount;
        const targetAlpha = active ? tregActive ? 0.95 : 0.55 : 0;
        p.sprite.alpha += (targetAlpha - p.sprite.alpha) * Math.min(1, dt * 8);
        if (p.sprite.alpha < 0.02) continue;
        p.angle += p.speed * dt * (tregActive ? 1.8 : 0.65);
        const rad = this.alveoliRadius * (tregActive ? 0.88 : 1.12);
        const x = this.cx + Math.cos(p.angle) * rad;
        const y = this.cy + Math.sin(p.angle) * rad * 0.92;
        p.sprite.setPosition(x, y);
        p.sprite.setScale(p.baseScale * scaleFactor * (tregActive ? 1.12 : 0.88));
      }
    }
    renderShockRings(dt) {
      const g = this.fxGfx;
      g.clear();
      for (let i = this.shockRings.length - 1; i >= 0; i--) {
        const ring = this.shockRings[i];
        ring.radius += (ring.maxRadius - ring.radius) * Math.min(1, dt * 6.5);
        ring.alpha -= dt * 1.45;
        if (ring.alpha <= 0.02) {
          this.shockRings.splice(i, 1);
          continue;
        }
        g.lineStyle(3, ring.color, ring.alpha);
        g.strokeCircle(ring.x, ring.y, ring.radius);
      }
    }
    renderFulcrum() {
      const g = this.fulcrumGfx;
      g.clear();
      const fx = this.fulcrumX;
      const fy = this.fulcrumY;
      const hw = this.fulcrumHalfW;
      const maxTiltRad = 0.23;
      const angle = this.sim.fulcrumAngle * maxTiltRad;
      g.lineStyle(6, 3470757, this.sim.inHomeostasis ? 0.48 : 0.16);
      g.beginPath();
      g.arc(fx, fy, 46, -Math.PI * 0.62, -Math.PI * 0.38, false);
      g.strokePath();
      g.fillStyle(1254973, 0.95);
      g.lineStyle(2, this.sim.inHomeostasis ? 3470757 : 3729663, 0.8);
      g.beginPath();
      g.moveTo(fx, fy + 2);
      g.lineTo(fx - 20, fy + 26);
      g.lineTo(fx + 20, fy + 26);
      g.closePath();
      g.fillPath();
      g.strokePath();
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const lx = fx - hw * cos;
      const ly = fy - hw * sin;
      const rx = fx + hw * cos;
      const ry = fy + hw * sin;
      const beamColor = this.sim.inHomeostasis ? 3470757 : this.sim.fulcrumAngle > 0.35 ? 16743222 : this.sim.fulcrumAngle < -0.35 ? 16726876 : 3729663;
      g.lineStyle(9, beamColor, 0.22);
      g.lineBetween(lx, ly, rx, ry);
      g.lineStyle(4, beamColor, 0.95);
      g.lineBetween(lx, ly, rx, ry);
      g.fillStyle(2756380, 0.92);
      g.lineStyle(2, 16726876, 0.95);
      g.fillCircle(lx, ly, 14);
      g.strokeCircle(lx, ly, 14);
      g.fillStyle(16726876, 0.85);
      g.fillCircle(lx, ly, 4 + this.sim.viralLoad / 100 * 7);
      g.fillStyle(3020556, 0.92);
      g.lineStyle(2, 16747586, 0.95);
      g.fillCircle(rx, ry, 14);
      g.strokeCircle(rx, ry, 14);
      g.fillStyle(16747586, 0.85);
      g.fillCircle(rx, ry, 4 + this.sim.inflammation / 100 * 7);
      g.fillStyle(727597, 1);
      g.lineStyle(2.5, 3729663, 1);
      g.fillCircle(fx, fy, 9);
      g.strokeCircle(fx, fy, 9);
      const beadDist = this.sim.fulcrumAngle * (hw - 26);
      const bx = fx + beadDist * cos;
      const by = fy + beadDist * sin;
      g.fillStyle(16777215, 0.95);
      g.fillCircle(bx, by, 5.5);
      this.txtViral.setPosition(lx, ly + 25).setText(`VIRUS ${Math.round(this.sim.viralLoad)}%`);
      this.txtImmune.setPosition(rx, ry + 25).setText(`CYTOKINES ${Math.round(this.sim.inflammation)}%`);
      let zoneText = "HOMEOSTASIS";
      let zoneColor = "#34f5a5";
      if (!this.sim.inHomeostasis) {
        if (this.sim.inflammation > 60) {
          zoneText = "CYTOKINE STORM RISK";
          zoneColor = "#ff8c42";
        } else if (this.sim.viralLoad > 56) {
          zoneText = "VIRAL REBOUND";
          zoneColor = "#ff5a78";
        } else {
          zoneText = "STABILIZING...";
          zoneColor = "#38e8ff";
        }
      }
      this.txtZone.setPosition(fx, fy + 38).setText(zoneText).setColor(zoneColor);
    }
    renderO2Meter() {
      const g = this.o2Gfx;
      g.clear();
      const x = this.o2X - this.o2Width * 0.5;
      const y = this.o2Top;
      const w = this.o2Width;
      const h = this.o2Height;
      const o2Norm = this.sim.oxygen / 100;
      const alertLevel = this.sim.getO2AlertLevel();
      const fillColor = alertLevel === 2 ? 16726876 : alertLevel === 1 ? 16758832 : 3729663;
      g.fillStyle(529186, 0.9);
      g.lineStyle(2, alertLevel === 2 ? 16726876 : 3729663, alertLevel === 2 ? 0.95 : 0.45);
      g.fillRoundedRect(x, y, w, h, 10);
      g.strokeRoundedRect(x, y, w, h, 10);
      const y70 = y + h * (1 - 0.7);
      const y42 = y + h * (1 - 0.42);
      g.lineStyle(1.5, 16758832, 0.5);
      g.lineBetween(x - 4, y70, x + w + 4, y70);
      g.lineStyle(1.5, 16726876, 0.7);
      g.lineBetween(x - 4, y42, x + w + 4, y42);
      const pad = 4;
      const innerH = h - pad * 2;
      const fillH = Math.max(0, innerH * o2Norm);
      const fillY = y + h - pad - fillH;
      if (fillH > 1) {
        g.fillStyle(fillColor, 0.88);
        g.fillRoundedRect(x + pad, fillY, w - pad * 2, fillH, 6);
        g.fillStyle(16777215, 0.25);
        g.fillRect(x + pad + 3, fillY + 2, 4, Math.max(0, fillH - 4));
      }
      this.txtO2Pct.setText(`${Math.round(this.sim.oxygen)}%`);
      this.txtO2Pct.setColor(alertLevel === 2 ? "#ff5a78" : alertLevel === 1 ? "#ffb830" : "#38e8ff");
      for (let i = 0; i < this.alertIcons.length; i++) {
        const icon = this.alertIcons[i];
        const show = i === 0 && alertLevel >= 1 || i === 1 && alertLevel === 2;
        if (!show) {
          icon.setAlpha(0);
          continue;
        }
        const pulseSpeed = alertLevel === 2 ? 9.5 : 4.5;
        const pulse = 0.5 + 0.5 * Math.sin(this.animTime * pulseSpeed + i * Math.PI);
        const bx = x - (this.scale.height < 480 ? 24 : 34);
        const by = (i === 0 ? y42 : y70) + Math.sin(this.animTime * 3.5 + i * 2) * 6;
        icon.setPosition(bx, by);
        icon.setAlpha(0.4 + pulse * 0.6);
        g.lineStyle(2, alertLevel === 2 ? 16726876 : 16758832, pulse * 0.75);
        g.strokeCircle(bx, by, (this.scale.height < 480 ? 18 : 24) + pulse * 5);
      }
    }
    sampleQuad(x0, y0, cx, cy, x1, y1, steps) {
      const pts = [];
      for (let i = 0; i <= steps; i++) {
        pts.push(this.evalQuad(x0, y0, cx, cy, x1, y1, i / steps));
      }
      return pts;
    }
    evalQuad(x0, y0, cx, cy, x1, y1, t) {
      const inv = 1 - t;
      return {
        x: inv * inv * x0 + 2 * inv * t * cx + t * t * x1,
        y: inv * inv * y0 + 2 * inv * t * cy + t * t * y1
      };
    }
    strokePolyline(g, pts) {
      if (pts.length < 2) return;
      g.beginPath();
      g.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        g.lineTo(pts[i].x, pts[i].y);
      }
      g.strokePath();
    }
  };
  function clampNorm(v) {
    return v < -1 ? -1 : v > 1 ? 1 : v;
  }

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/simulation.ts
  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }
  var CytokineSimulation = class extends eventemitter3_default {
    screen = "title";
    score = 0;
    waveIndex = 0;
    waveElapsed = 0;
    elapsedSec = 0;
    oxygen = 96;
    viralLoad = 32;
    inflammation = 36;
    alveolarFluid = 10;
    tregReserve = 75;
    tregMaxReserve = 100;
    homeostasisMeter = 0;
    // 0..100
    homeostasisBonusReserve = 0;
    // 0..30 bonus reserve carried into next wave
    homeostasisMultiplier = 1;
    inHomeostasis = false;
    fulcrumAngle = 0;
    // -1..+1
    flushCooldown = 0;
    flushMaxCooldown = 8;
    failureCause = "none";
    inputs = { tregHold: false, boostHold: false };
    surgeTimer = 0;
    alertTimer = 0;
    tregSfxTimer = 0;
    boostSfxTimer = 0;
    lastHomeostasisTier = 0;
    viralDamageAccum = 0;
    stormDamageAccum = 0;
    constructor() {
      super();
    }
    startNewRun() {
      this.screen = "playing";
      this.score = 0;
      this.waveIndex = 0;
      this.waveElapsed = 0;
      this.elapsedSec = 0;
      this.oxygen = 96;
      this.viralLoad = 34;
      this.inflammation = 36;
      this.alveolarFluid = 10;
      this.tregMaxReserve = 100;
      this.tregReserve = 75;
      this.homeostasisMeter = 0;
      this.homeostasisBonusReserve = 0;
      this.homeostasisMultiplier = 1;
      this.inHomeostasis = true;
      this.fulcrumAngle = 0;
      this.flushCooldown = 0;
      this.failureCause = "none";
      this.inputs = { tregHold: false, boostHold: false };
      this.surgeTimer = 4.5;
      this.alertTimer = 0;
      this.tregSfxTimer = 0;
      this.boostSfxTimer = 0;
      this.lastHomeostasisTier = 0;
      this.viralDamageAccum = 0;
      this.stormDamageAccum = 0;
      this.emit("stateChange", this.getSnapshot());
    }
    pause() {
      if (this.screen === "playing") {
        this.screen = "paused";
        this.inputs.tregHold = false;
        this.inputs.boostHold = false;
        this.emit("stateChange", this.getSnapshot());
      }
    }
    resume() {
      if (this.screen === "paused") {
        this.screen = "playing";
        this.emit("stateChange", this.getSnapshot());
      }
    }
    setControls(partial) {
      if (partial.tregHold !== void 0) this.inputs.tregHold = partial.tregHold;
      if (partial.boostHold !== void 0) this.inputs.boostHold = partial.boostHold;
    }
    triggerFlush() {
      if (this.screen !== "playing") return false;
      if (this.flushCooldown > 0) return false;
      if (this.alveolarFluid < 6) return false;
      const cleared = Math.min(this.alveolarFluid, 46);
      this.alveolarFluid = clamp(this.alveolarFluid - cleared, 0, 100);
      this.oxygen = clamp(this.oxygen - 14, 1, 100);
      this.flushCooldown = this.flushMaxCooldown;
      this.score += Math.round(cleared * 2.5);
      this.emit("flush", cleared);
      this.emit("stateChange", this.getSnapshot());
      return true;
    }
    step(rawDt) {
      const dt = clamp(rawDt, 0, 0.1);
      if (this.screen === "title") {
        this.elapsedSec += dt;
        this.viralLoad = 32 + Math.sin(this.elapsedSec * 0.7) * 6;
        this.inflammation = 36 + Math.cos(this.elapsedSec * 0.65) * 7;
        this.alveolarFluid = 14 + Math.sin(this.elapsedSec * 0.45) * 4;
        this.fulcrumAngle = clamp((this.inflammation - this.viralLoad) / 48, -0.4, 0.4);
        return;
      }
      if (this.screen !== "playing") return;
      const wave = WAVES[this.waveIndex] ?? WAVES[WAVES.length - 1];
      this.elapsedSec += dt;
      this.waveElapsed += dt;
      if (this.flushCooldown > 0) {
        this.flushCooldown = Math.max(0, this.flushCooldown - dt);
      }
      this.surgeTimer += dt;
      if (this.surgeTimer >= wave.surgePulseInterval) {
        this.surgeTimer = 0;
        this.viralLoad = clamp(this.viralLoad + wave.surgePulseStrength, 0, 100);
        this.emit("surgePulse", wave.surgePulseStrength);
      }
      const tregActive = this.inputs.tregHold && this.tregReserve > 1;
      const boostActive = this.inputs.boostHold;
      if (tregActive) {
        const drain = 22 * dt;
        const used = Math.min(this.tregReserve, drain);
        this.tregReserve = clamp(this.tregReserve - used, 0, this.tregMaxReserve);
        this.inflammation = clamp(this.inflammation - 38 * dt, 0, 100);
        this.tregSfxTimer -= dt;
        if (this.tregSfxTimer <= 0) {
          this.tregSfxTimer = 0.24;
          this.emit("tregDeploy", 1);
        }
      } else {
        const regen = this.inHomeostasis ? 14.5 : 8.5;
        this.tregReserve = clamp(this.tregReserve + regen * dt, 0, this.tregMaxReserve);
        this.tregSfxTimer = 0;
      }
      if (boostActive) {
        this.inflammation = clamp(this.inflammation + 34 * dt, 0, 100);
        this.boostSfxTimer -= dt;
        if (this.boostSfxTimer <= 0) {
          this.boostSfxTimer = 0.24;
          this.emit("boostPulse", 1);
        }
      } else {
        this.boostSfxTimer = 0;
      }
      const viralGrowth = wave.viralGrowthRate * (0.45 + 0.55 * (1 - this.viralLoad / 115));
      const immuneSuppression = this.inflammation * 0.215;
      const reboundPenalty = this.inflammation < 18 ? (18 - this.inflammation) * 0.22 : 0;
      const dVirus = (viralGrowth + reboundPenalty - immuneSuppression) * dt;
      this.viralLoad = clamp(this.viralLoad + dVirus, 2, 100);
      const viralTrigger = Math.max(0, this.viralLoad - 22) * wave.cytokineAmplification;
      const runawayLoop = this.inflammation > 56 ? (this.inflammation - 56) * (0.14 + wave.id * 0.025) : 0;
      const naturalDecay = 3.6;
      const dInflam = (viralTrigger + runawayLoop - naturalDecay) * dt;
      this.inflammation = clamp(this.inflammation + dInflam, 0, 100);
      if (this.inflammation > 52) {
        const floodRate = (this.inflammation - 52) * wave.fluidAccumulationRate;
        this.alveolarFluid = clamp(this.alveolarFluid + floodRate * dt, 0, 100);
      } else {
        const drainRate = (52 - this.inflammation) * 0.16 + 1.8;
        this.alveolarFluid = clamp(this.alveolarFluid - drainRate * dt, 0, 100);
      }
      const viralO2Loss = this.viralLoad > 55 ? (this.viralLoad - 55) * 0.22 : 0;
      const fluidO2Loss = this.alveolarFluid > 24 ? (this.alveolarFluid - 24) * 0.28 : 0;
      this.viralDamageAccum += viralO2Loss * dt;
      this.stormDamageAccum += fluidO2Loss * dt;
      const o2Recovery = this.alveolarFluid < 35 && this.viralLoad < 60 ? 4.6 * (1 - this.alveolarFluid / 45) : 0.4;
      const dO2 = (o2Recovery - viralO2Loss - fluidO2Loss) * dt;
      this.oxygen = clamp(this.oxygen + dO2, 0, 100);
      const rawTilt = (this.inflammation - this.viralLoad) / 46;
      const stormBias = this.alveolarFluid > 55 ? (this.alveolarFluid - 55) / 110 : 0;
      const targetAngle = clamp(rawTilt + stormBias, -1, 1);
      this.fulcrumAngle += (targetAngle - this.fulcrumAngle) * Math.min(1, dt * 8);
      this.inHomeostasis = Math.abs(this.fulcrumAngle) < 0.36 && this.viralLoad < 56 && this.inflammation >= 22 && this.inflammation <= 60 && this.alveolarFluid < 42;
      if (this.inHomeostasis) {
        this.homeostasisMeter = clamp(this.homeostasisMeter + 12.5 * dt, 0, 100);
      } else {
        this.homeostasisMeter = clamp(this.homeostasisMeter - 7 * dt, 0, 100);
      }
      const tier = Math.floor(this.homeostasisMeter / 33.4);
      this.homeostasisMultiplier = Number((1 + tier * 0.5).toFixed(1));
      this.homeostasisBonusReserve = Math.round(this.homeostasisMeter / 100 * 30);
      if (tier > this.lastHomeostasisTier && tier > 0) {
        this.emit("homeostasisTier", this.homeostasisMultiplier);
      }
      this.lastHomeostasisTier = tier;
      const basePoints = this.inHomeostasis ? 28 : 10;
      this.score += basePoints * this.homeostasisMultiplier * dt;
      const alertLevel = this.getO2AlertLevel();
      if (alertLevel === 1 || alertLevel === 2) {
        this.alertTimer -= dt;
        if (this.alertTimer <= 0) {
          this.alertTimer = alertLevel === 2 ? 0.95 : 1.9;
          this.emit("o2Alert", alertLevel);
        }
      } else {
        this.alertTimer = 0;
      }
      if (this.oxygen <= 0) {
        this.oxygen = 0;
        this.screen = "gameover";
        if (this.stormDamageAccum > this.viralDamageAccum * 1.25) {
          this.failureCause = "cytokine_storm";
        } else if (this.viralDamageAccum > this.stormDamageAccum * 1.25) {
          this.failureCause = "viral_rebound";
        } else {
          this.failureCause = "combined";
        }
        this.emit("gameOver", this.failureCause);
        this.emit("stateChange", this.getSnapshot());
        return;
      }
      if (this.waveElapsed >= wave.durationSec) {
        this.score += Math.round(350 * this.homeostasisMultiplier);
        const bonusReserve = Math.max(10, this.homeostasisBonusReserve);
        if (this.waveIndex + 1 >= WAVES.length) {
          this.screen = "victory";
          this.score += Math.round(this.oxygen * 10);
          this.emit("victory");
          this.emit("stateChange", this.getSnapshot());
          return;
        } else {
          this.waveIndex += 1;
          this.waveElapsed = 0;
          this.surgeTimer = 3;
          this.tregMaxReserve = clamp(100 + Math.round(bonusReserve * 0.5), 100, 130);
          this.tregReserve = clamp(this.tregReserve + bonusReserve, 0, this.tregMaxReserve);
          this.oxygen = clamp(this.oxygen + 8, 0, 100);
          this.emit("waveClear", this.waveIndex, bonusReserve);
        }
      }
      this.emit("stateChange", this.getSnapshot());
    }
    getO2AlertLevel() {
      if (this.oxygen < 42) return 2;
      if (this.oxygen < 70) return 1;
      return 0;
    }
    getSnapshot() {
      const wave = WAVES[this.waveIndex] ?? WAVES[WAVES.length - 1];
      return {
        screen: this.screen,
        score: Math.round(this.score),
        lives: this.oxygen > 0 ? 1 : 0,
        waveIndex: this.waveIndex + 1,
        totalWaves: WAVES.length,
        waveName: wave.name,
        waveProgress: clamp(this.waveElapsed / wave.durationSec, 0, 1),
        elapsedSec: Number(this.elapsedSec.toFixed(2)),
        oxygen: Number(this.oxygen.toFixed(1)),
        viralLoad: Number(this.viralLoad.toFixed(1)),
        inflammation: Number(this.inflammation.toFixed(1)),
        alveolarFluid: Number(this.alveolarFluid.toFixed(1)),
        tregReserve: Number(this.tregReserve.toFixed(1)),
        tregMaxReserve: this.tregMaxReserve,
        homeostasisMeter: Number(this.homeostasisMeter.toFixed(1)),
        homeostasisBonusReserve: this.homeostasisBonusReserve,
        homeostasisMultiplier: this.homeostasisMultiplier,
        inHomeostasis: this.inHomeostasis,
        fulcrumAngle: Number(this.fulcrumAngle.toFixed(3)),
        flushCooldown: Number(this.flushCooldown.toFixed(2)),
        flushMaxCooldown: this.flushMaxCooldown,
        o2AlertLevel: this.getO2AlertLevel(),
        failureCause: this.failureCause,
        player: {
          x: Number((this.fulcrumAngle * 100).toFixed(1)),
          y: Number(this.oxygen.toFixed(1)),
          tregActive: this.inputs.tregHold && this.tregReserve > 1,
          boostActive: this.inputs.boostHold
        }
      };
    }
  };

  // src/main.ts
  async function bootstrap() {
    if (document.fonts?.ready) {
      try {
        await Promise.race([
          document.fonts.ready,
          new Promise((resolve) => setTimeout(resolve, 800))
        ]);
      } catch {
      }
    }
    const audio = new ConsoleAudio();
    void audio.init();
    const sim = new CytokineSimulation();
    const scene = new ConsoleScene();
    scene.bindSimulation(sim);
    const hud = new ConsoleHUD(sim, audio);
    const parent = document.getElementById("game-root");
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent,
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#070d17",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR",
        roundPixels: false
      },
      scene: [scene]
    });
    game.events.once("ready", () => {
      const canvas = game.canvas;
      if (canvas) {
        canvas.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
          sim.pause();
        });
      }
    });
    const handle = {
      get state() {
        return sim.getSnapshot();
      },
      sim(seconds) {
        const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          sim.step(dt);
        }
      },
      pause() {
        sim.pause();
      },
      resume() {
        sim.resume();
      },
      start() {
        audio.unlockAndStartBgm();
        sim.startNewRun();
      },
      restart() {
        audio.unlockAndStartBgm();
        sim.startNewRun();
      },
      triggerFlush() {
        return sim.triggerFlush();
      },
      setControls(inputs) {
        sim.setControls(inputs);
      }
    };
    window.game = handle;
    window.addEventListener("beforeunload", () => {
      hud.dispose();
      audio.dispose();
    });
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLU9RMW1lOC9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvLnRzIiwgIi4uL3NyYy93YXZlcy50cyIsICIuLi9zcmMvaHVkLnRzIiwgIi4uL3NyYy9zY2VuZXMvQ29uc29sZVNjZW5lLnRzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5tanMiLCAiLi4vc3JjL3NpbXVsYXRpb24udHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIm1vZHVsZS5leHBvcnRzID0gZ2xvYmFsVGhpcy5QaGFzZXI7XG4iLCAiJ3VzZSBzdHJpY3QnO1xuXG52YXIgaGFzID0gT2JqZWN0LnByb3RvdHlwZS5oYXNPd25Qcm9wZXJ0eVxuICAsIHByZWZpeCA9ICd+JztcblxuLyoqXG4gKiBDb25zdHJ1Y3RvciB0byBjcmVhdGUgYSBzdG9yYWdlIGZvciBvdXIgYEVFYCBvYmplY3RzLlxuICogQW4gYEV2ZW50c2AgaW5zdGFuY2UgaXMgYSBwbGFpbiBvYmplY3Qgd2hvc2UgcHJvcGVydGllcyBhcmUgZXZlbnQgbmFtZXMuXG4gKlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBFdmVudHMoKSB7fVxuXG4vL1xuLy8gV2UgdHJ5IHRvIG5vdCBpbmhlcml0IGZyb20gYE9iamVjdC5wcm90b3R5cGVgLiBJbiBzb21lIGVuZ2luZXMgY3JlYXRpbmcgYW5cbi8vIGluc3RhbmNlIGluIHRoaXMgd2F5IGlzIGZhc3RlciB0aGFuIGNhbGxpbmcgYE9iamVjdC5jcmVhdGUobnVsbClgIGRpcmVjdGx5LlxuLy8gSWYgYE9iamVjdC5jcmVhdGUobnVsbClgIGlzIG5vdCBzdXBwb3J0ZWQgd2UgcHJlZml4IHRoZSBldmVudCBuYW1lcyB3aXRoIGFcbi8vIGNoYXJhY3RlciB0byBtYWtlIHN1cmUgdGhhdCB0aGUgYnVpbHQtaW4gb2JqZWN0IHByb3BlcnRpZXMgYXJlIG5vdFxuLy8gb3ZlcnJpZGRlbiBvciB1c2VkIGFzIGFuIGF0dGFjayB2ZWN0b3IuXG4vL1xuaWYgKE9iamVjdC5jcmVhdGUpIHtcbiAgRXZlbnRzLnByb3RvdHlwZSA9IE9iamVjdC5jcmVhdGUobnVsbCk7XG5cbiAgLy9cbiAgLy8gVGhpcyBoYWNrIGlzIG5lZWRlZCBiZWNhdXNlIHRoZSBgX19wcm90b19fYCBwcm9wZXJ0eSBpcyBzdGlsbCBpbmhlcml0ZWQgaW5cbiAgLy8gc29tZSBvbGQgYnJvd3NlcnMgbGlrZSBBbmRyb2lkIDQsIGlQaG9uZSA1LjEsIE9wZXJhIDExIGFuZCBTYWZhcmkgNS5cbiAgLy9cbiAgaWYgKCFuZXcgRXZlbnRzKCkuX19wcm90b19fKSBwcmVmaXggPSBmYWxzZTtcbn1cblxuLyoqXG4gKiBSZXByZXNlbnRhdGlvbiBvZiBhIHNpbmdsZSBldmVudCBsaXN0ZW5lci5cbiAqXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHBhcmFtIHtCb29sZWFufSBbb25jZT1mYWxzZV0gU3BlY2lmeSBpZiB0aGUgbGlzdGVuZXIgaXMgYSBvbmUtdGltZSBsaXN0ZW5lci5cbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRUUoZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgdGhpcy5mbiA9IGZuO1xuICB0aGlzLmNvbnRleHQgPSBjb250ZXh0O1xuICB0aGlzLm9uY2UgPSBvbmNlIHx8IGZhbHNlO1xufVxuXG4vKipcbiAqIEFkZCBhIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfVxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gYWRkTGlzdGVuZXIoZW1pdHRlciwgZXZlbnQsIGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIGlmICh0eXBlb2YgZm4gIT09ICdmdW5jdGlvbicpIHtcbiAgICB0aHJvdyBuZXcgVHlwZUVycm9yKCdUaGUgbGlzdGVuZXIgbXVzdCBiZSBhIGZ1bmN0aW9uJyk7XG4gIH1cblxuICB2YXIgbGlzdGVuZXIgPSBuZXcgRUUoZm4sIGNvbnRleHQgfHwgZW1pdHRlciwgb25jZSlcbiAgICAsIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XSkgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBsaXN0ZW5lciwgZW1pdHRlci5fZXZlbnRzQ291bnQrKztcbiAgZWxzZSBpZiAoIWVtaXR0ZXIuX2V2ZW50c1tldnRdLmZuKSBlbWl0dGVyLl9ldmVudHNbZXZ0XS5wdXNoKGxpc3RlbmVyKTtcbiAgZWxzZSBlbWl0dGVyLl9ldmVudHNbZXZ0XSA9IFtlbWl0dGVyLl9ldmVudHNbZXZ0XSwgbGlzdGVuZXJdO1xuXG4gIHJldHVybiBlbWl0dGVyO1xufVxuXG4vKipcbiAqIENsZWFyIGV2ZW50IGJ5IG5hbWUuXG4gKlxuICogQHBhcmFtIHtFdmVudEVtaXR0ZXJ9IGVtaXR0ZXIgUmVmZXJlbmNlIHRvIHRoZSBgRXZlbnRFbWl0dGVyYCBpbnN0YW5jZS5cbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldnQgVGhlIEV2ZW50IG5hbWUuXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBjbGVhckV2ZW50KGVtaXR0ZXIsIGV2dCkge1xuICBpZiAoLS1lbWl0dGVyLl9ldmVudHNDb3VudCA9PT0gMCkgZW1pdHRlci5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICBlbHNlIGRlbGV0ZSBlbWl0dGVyLl9ldmVudHNbZXZ0XTtcbn1cblxuLyoqXG4gKiBNaW5pbWFsIGBFdmVudEVtaXR0ZXJgIGludGVyZmFjZSB0aGF0IGlzIG1vbGRlZCBhZ2FpbnN0IHRoZSBOb2RlLmpzXG4gKiBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UuXG4gKlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHVibGljXG4gKi9cbmZ1bmN0aW9uIEV2ZW50RW1pdHRlcigpIHtcbiAgdGhpcy5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICB0aGlzLl9ldmVudHNDb3VudCA9IDA7XG59XG5cbi8qKlxuICogUmV0dXJuIGFuIGFycmF5IGxpc3RpbmcgdGhlIGV2ZW50cyBmb3Igd2hpY2ggdGhlIGVtaXR0ZXIgaGFzIHJlZ2lzdGVyZWRcbiAqIGxpc3RlbmVycy5cbiAqXG4gKiBAcmV0dXJucyB7QXJyYXl9XG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuZXZlbnROYW1lcyA9IGZ1bmN0aW9uIGV2ZW50TmFtZXMoKSB7XG4gIHZhciBuYW1lcyA9IFtdXG4gICAgLCBldmVudHNcbiAgICAsIG5hbWU7XG5cbiAgaWYgKHRoaXMuX2V2ZW50c0NvdW50ID09PSAwKSByZXR1cm4gbmFtZXM7XG5cbiAgZm9yIChuYW1lIGluIChldmVudHMgPSB0aGlzLl9ldmVudHMpKSB7XG4gICAgaWYgKGhhcy5jYWxsKGV2ZW50cywgbmFtZSkpIG5hbWVzLnB1c2gocHJlZml4ID8gbmFtZS5zbGljZSgxKSA6IG5hbWUpO1xuICB9XG5cbiAgaWYgKE9iamVjdC5nZXRPd25Qcm9wZXJ0eVN5bWJvbHMpIHtcbiAgICByZXR1cm4gbmFtZXMuY29uY2F0KE9iamVjdC5nZXRPd25Qcm9wZXJ0eVN5bWJvbHMoZXZlbnRzKSk7XG4gIH1cblxuICByZXR1cm4gbmFtZXM7XG59O1xuXG4vKipcbiAqIFJldHVybiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0FycmF5fSBUaGUgcmVnaXN0ZXJlZCBsaXN0ZW5lcnMuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUubGlzdGVuZXJzID0gZnVuY3Rpb24gbGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBoYW5kbGVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmICghaGFuZGxlcnMpIHJldHVybiBbXTtcbiAgaWYgKGhhbmRsZXJzLmZuKSByZXR1cm4gW2hhbmRsZXJzLmZuXTtcblxuICBmb3IgKHZhciBpID0gMCwgbCA9IGhhbmRsZXJzLmxlbmd0aCwgZWUgPSBuZXcgQXJyYXkobCk7IGkgPCBsOyBpKyspIHtcbiAgICBlZVtpXSA9IGhhbmRsZXJzW2ldLmZuO1xuICB9XG5cbiAgcmV0dXJuIGVlO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIG51bWJlciBvZiBsaXN0ZW5lcnMgbGlzdGVuaW5nIHRvIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge051bWJlcn0gVGhlIG51bWJlciBvZiBsaXN0ZW5lcnMuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUubGlzdGVuZXJDb3VudCA9IGZ1bmN0aW9uIGxpc3RlbmVyQ291bnQoZXZlbnQpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnRcbiAgICAsIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmICghbGlzdGVuZXJzKSByZXR1cm4gMDtcbiAgaWYgKGxpc3RlbmVycy5mbikgcmV0dXJuIDE7XG4gIHJldHVybiBsaXN0ZW5lcnMubGVuZ3RoO1xufTtcblxuLyoqXG4gKiBDYWxscyBlYWNoIG9mIHRoZSBsaXN0ZW5lcnMgcmVnaXN0ZXJlZCBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7Qm9vbGVhbn0gYHRydWVgIGlmIHRoZSBldmVudCBoYWQgbGlzdGVuZXJzLCBlbHNlIGBmYWxzZWAuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuZW1pdCA9IGZ1bmN0aW9uIGVtaXQoZXZlbnQsIGExLCBhMiwgYTMsIGE0LCBhNSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gZmFsc2U7XG5cbiAgdmFyIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdXG4gICAgLCBsZW4gPSBhcmd1bWVudHMubGVuZ3RoXG4gICAgLCBhcmdzXG4gICAgLCBpO1xuXG4gIGlmIChsaXN0ZW5lcnMuZm4pIHtcbiAgICBpZiAobGlzdGVuZXJzLm9uY2UpIHRoaXMucmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGxpc3RlbmVycy5mbiwgdW5kZWZpbmVkLCB0cnVlKTtcblxuICAgIHN3aXRjaCAobGVuKSB7XG4gICAgICBjYXNlIDE6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCksIHRydWU7XG4gICAgICBjYXNlIDI6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEpLCB0cnVlO1xuICAgICAgY2FzZSAzOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiksIHRydWU7XG4gICAgICBjYXNlIDQ6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMyksIHRydWU7XG4gICAgICBjYXNlIDU6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMywgYTQpLCB0cnVlO1xuICAgICAgY2FzZSA2OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0LCBhNSksIHRydWU7XG4gICAgfVxuXG4gICAgZm9yIChpID0gMSwgYXJncyA9IG5ldyBBcnJheShsZW4gLTEpOyBpIDwgbGVuOyBpKyspIHtcbiAgICAgIGFyZ3NbaSAtIDFdID0gYXJndW1lbnRzW2ldO1xuICAgIH1cblxuICAgIGxpc3RlbmVycy5mbi5hcHBseShsaXN0ZW5lcnMuY29udGV4dCwgYXJncyk7XG4gIH0gZWxzZSB7XG4gICAgdmFyIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGhcbiAgICAgICwgajtcblxuICAgIGZvciAoaSA9IDA7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKGxpc3RlbmVyc1tpXS5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnNbaV0uZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICAgIHN3aXRjaCAobGVuKSB7XG4gICAgICAgIGNhc2UgMTogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQpOyBicmVhaztcbiAgICAgICAgY2FzZSAyOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEpOyBicmVhaztcbiAgICAgICAgY2FzZSAzOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEsIGEyKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgNDogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMiwgYTMpOyBicmVhaztcbiAgICAgICAgZGVmYXVsdDpcbiAgICAgICAgICBpZiAoIWFyZ3MpIGZvciAoaiA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaiA8IGxlbjsgaisrKSB7XG4gICAgICAgICAgICBhcmdzW2ogLSAxXSA9IGFyZ3VtZW50c1tqXTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICBsaXN0ZW5lcnNbaV0uZm4uYXBwbHkobGlzdGVuZXJzW2ldLmNvbnRleHQsIGFyZ3MpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHJldHVybiB0cnVlO1xufTtcblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbiA9IGZ1bmN0aW9uIG9uKGV2ZW50LCBmbiwgY29udGV4dCkge1xuICByZXR1cm4gYWRkTGlzdGVuZXIodGhpcywgZXZlbnQsIGZuLCBjb250ZXh0LCBmYWxzZSk7XG59O1xuXG4vKipcbiAqIEFkZCBhIG9uZS10aW1lIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gW2NvbnRleHQ9dGhpc10gVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uY2UgPSBmdW5jdGlvbiBvbmNlKGV2ZW50LCBmbiwgY29udGV4dCkge1xuICByZXR1cm4gYWRkTGlzdGVuZXIodGhpcywgZXZlbnQsIGZuLCBjb250ZXh0LCB0cnVlKTtcbn07XG5cbi8qKlxuICogUmVtb3ZlIHRoZSBsaXN0ZW5lcnMgb2YgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBPbmx5IHJlbW92ZSB0aGUgbGlzdGVuZXJzIHRoYXQgbWF0Y2ggdGhpcyBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBPbmx5IHJlbW92ZSB0aGUgbGlzdGVuZXJzIHRoYXQgaGF2ZSB0aGlzIGNvbnRleHQuXG4gKiBAcGFyYW0ge0Jvb2xlYW59IG9uY2UgT25seSByZW1vdmUgb25lLXRpbWUgbGlzdGVuZXJzLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUxpc3RlbmVyID0gZnVuY3Rpb24gcmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghdGhpcy5fZXZlbnRzW2V2dF0pIHJldHVybiB0aGlzO1xuICBpZiAoIWZuKSB7XG4gICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIHJldHVybiB0aGlzO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmIChsaXN0ZW5lcnMuZm4pIHtcbiAgICBpZiAoXG4gICAgICBsaXN0ZW5lcnMuZm4gPT09IGZuICYmXG4gICAgICAoIW9uY2UgfHwgbGlzdGVuZXJzLm9uY2UpICYmXG4gICAgICAoIWNvbnRleHQgfHwgbGlzdGVuZXJzLmNvbnRleHQgPT09IGNvbnRleHQpXG4gICAgKSB7XG4gICAgICBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gICAgfVxuICB9IGVsc2Uge1xuICAgIGZvciAodmFyIGkgPSAwLCBldmVudHMgPSBbXSwgbGVuZ3RoID0gbGlzdGVuZXJzLmxlbmd0aDsgaSA8IGxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAoXG4gICAgICAgIGxpc3RlbmVyc1tpXS5mbiAhPT0gZm4gfHxcbiAgICAgICAgKG9uY2UgJiYgIWxpc3RlbmVyc1tpXS5vbmNlKSB8fFxuICAgICAgICAoY29udGV4dCAmJiBsaXN0ZW5lcnNbaV0uY29udGV4dCAhPT0gY29udGV4dClcbiAgICAgICkge1xuICAgICAgICBldmVudHMucHVzaChsaXN0ZW5lcnNbaV0pO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vXG4gICAgLy8gUmVzZXQgdGhlIGFycmF5LCBvciByZW1vdmUgaXQgY29tcGxldGVseSBpZiB3ZSBoYXZlIG5vIG1vcmUgbGlzdGVuZXJzLlxuICAgIC8vXG4gICAgaWYgKGV2ZW50cy5sZW5ndGgpIHRoaXMuX2V2ZW50c1tldnRdID0gZXZlbnRzLmxlbmd0aCA9PT0gMSA/IGV2ZW50c1swXSA6IGV2ZW50cztcbiAgICBlbHNlIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfVxuXG4gIHJldHVybiB0aGlzO1xufTtcblxuLyoqXG4gKiBSZW1vdmUgYWxsIGxpc3RlbmVycywgb3IgdGhvc2Ugb2YgdGhlIHNwZWNpZmllZCBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gW2V2ZW50XSBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVBbGxMaXN0ZW5lcnMgPSBmdW5jdGlvbiByZW1vdmVBbGxMaXN0ZW5lcnMoZXZlbnQpIHtcbiAgdmFyIGV2dDtcblxuICBpZiAoZXZlbnQpIHtcbiAgICBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuICAgIGlmICh0aGlzLl9ldmVudHNbZXZ0XSkgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICB9IGVsc2Uge1xuICAgIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgICB0aGlzLl9ldmVudHNDb3VudCA9IDA7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8vXG4vLyBBbGlhcyBtZXRob2RzIG5hbWVzIGJlY2F1c2UgcGVvcGxlIHJvbGwgbGlrZSB0aGF0LlxuLy9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub2ZmID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lcjtcbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuYWRkTGlzdGVuZXIgPSBFdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uO1xuXG4vL1xuLy8gRXhwb3NlIHRoZSBwcmVmaXguXG4vL1xuRXZlbnRFbWl0dGVyLnByZWZpeGVkID0gcHJlZml4O1xuXG4vL1xuLy8gQWxsb3cgYEV2ZW50RW1pdHRlcmAgdG8gYmUgaW1wb3J0ZWQgYXMgbW9kdWxlIG5hbWVzcGFjZS5cbi8vXG5FdmVudEVtaXR0ZXIuRXZlbnRFbWl0dGVyID0gRXZlbnRFbWl0dGVyO1xuXG4vL1xuLy8gRXhwb3NlIHRoZSBtb2R1bGUuXG4vL1xuaWYgKCd1bmRlZmluZWQnICE9PSB0eXBlb2YgbW9kdWxlKSB7XG4gIG1vZHVsZS5leHBvcnRzID0gRXZlbnRFbWl0dGVyO1xufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IENvbnNvbGVBdWRpbyB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgQ29uc29sZUhVRCB9IGZyb20gJy4vaHVkJztcbmltcG9ydCB7IENvbnNvbGVTY2VuZSB9IGZyb20gJy4vc2NlbmVzL0NvbnNvbGVTY2VuZSc7XG5pbXBvcnQgeyBDeXRva2luZVNpbXVsYXRpb24gfSBmcm9tICcuL3NpbXVsYXRpb24nO1xuaW1wb3J0IHsgQ29udHJvbElucHV0cywgR2FtZUhhbmRsZSB9IGZyb20gJy4vdHlwZXMnO1xuXG5hc3luYyBmdW5jdGlvbiBib290c3RyYXAoKTogUHJvbWlzZTx2b2lkPiB7XG4gIC8vIFdhaXQgZm9yIG9mZmxpbmUgQGZvbnQtZmFjZSB0eXBvZ3JhcGh5IGJlZm9yZSBpbml0aWFsaXppbmcgY2FudmFzIHRleHRcbiAgaWYgKGRvY3VtZW50LmZvbnRzPy5yZWFkeSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBQcm9taXNlLnJhY2UoW1xuICAgICAgICBkb2N1bWVudC5mb250cy5yZWFkeSxcbiAgICAgICAgbmV3IFByb21pc2UoKHJlc29sdmUpID0+IHNldFRpbWVvdXQocmVzb2x2ZSwgODAwKSksXG4gICAgICBdKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIGNvbnRpbnVlIHdpdGggZmFsbGJhY2tcbiAgICB9XG4gIH1cblxuICBjb25zdCBhdWRpbyA9IG5ldyBDb25zb2xlQXVkaW8oKTtcbiAgdm9pZCBhdWRpby5pbml0KCk7XG5cbiAgY29uc3Qgc2ltID0gbmV3IEN5dG9raW5lU2ltdWxhdGlvbigpO1xuICBjb25zdCBzY2VuZSA9IG5ldyBDb25zb2xlU2NlbmUoKTtcbiAgc2NlbmUuYmluZFNpbXVsYXRpb24oc2ltKTtcblxuICBjb25zdCBodWQgPSBuZXcgQ29uc29sZUhVRChzaW0sIGF1ZGlvKTtcblxuICBjb25zdCBwYXJlbnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2FtZS1yb290JykhO1xuXG4gIGNvbnN0IGdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoe1xuICAgIHR5cGU6IFBoYXNlci5BVVRPLFxuICAgIHBhcmVudCxcbiAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGgsXG4gICAgaGVpZ2h0OiB3aW5kb3cuaW5uZXJIZWlnaHQsXG4gICAgYmFja2dyb3VuZENvbG9yOiAnIzA3MGQxNycsXG4gICAgc2NhbGU6IHtcbiAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICBhdXRvQ2VudGVyOiBQaGFzZXIuU2NhbGUuTk9fQ0VOVEVSLFxuICAgIH0sXG4gICAgcmVuZGVyOiB7XG4gICAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgICBtaXBtYXBGaWx0ZXI6ICdMSU5FQVJfTUlQTUFQX0xJTkVBUicsXG4gICAgICByb3VuZFBpeGVsczogZmFsc2UsXG4gICAgfSxcbiAgICBzY2VuZTogW3NjZW5lXSxcbiAgfSk7XG5cbiAgLy8gSGFuZGxlIFdlYkdMIGNvbnRleHQgbG9zcyBncmFjZWZ1bGx5XG4gIGdhbWUuZXZlbnRzLm9uY2UoJ3JlYWR5JywgKCkgPT4ge1xuICAgIGNvbnN0IGNhbnZhcyA9IGdhbWUuY2FudmFzO1xuICAgIGlmIChjYW52YXMpIHtcbiAgICAgIGNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICBzaW0ucGF1c2UoKTtcbiAgICAgIH0pO1xuICAgIH1cbiAgfSk7XG5cbiAgLy8gRXhwb3NlIGRldGVybWluaXN0aWMgaGFuZGxlIGZvciBhdXRvbWF0ZWQgdmVyaWZpY2F0aW9uICYgdHVuaW5nXG4gIGNvbnN0IGhhbmRsZTogR2FtZUhhbmRsZSA9IHtcbiAgICBnZXQgc3RhdGUoKSB7XG4gICAgICByZXR1cm4gc2ltLmdldFNuYXBzaG90KCk7XG4gICAgfSxcbiAgICBzaW0oc2Vjb25kczogbnVtYmVyKSB7XG4gICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGguY2VpbChzZWNvbmRzIC8gKDEgLyA2MCkpKTtcbiAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgIHNpbS5zdGVwKGR0KTtcbiAgICAgIH1cbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgc2ltLnBhdXNlKCk7XG4gICAgfSxcbiAgICByZXN1bWUoKSB7XG4gICAgICBzaW0ucmVzdW1lKCk7XG4gICAgfSxcbiAgICBzdGFydCgpIHtcbiAgICAgIGF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBzaW0uc3RhcnROZXdSdW4oKTtcbiAgICB9LFxuICAgIHJlc3RhcnQoKSB7XG4gICAgICBhdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgc2ltLnN0YXJ0TmV3UnVuKCk7XG4gICAgfSxcbiAgICB0cmlnZ2VyRmx1c2goKSB7XG4gICAgICByZXR1cm4gc2ltLnRyaWdnZXJGbHVzaCgpO1xuICAgIH0sXG4gICAgc2V0Q29udHJvbHMoaW5wdXRzOiBQYXJ0aWFsPENvbnRyb2xJbnB1dHM+KSB7XG4gICAgICBzaW0uc2V0Q29udHJvbHMoaW5wdXRzKTtcbiAgICB9LFxuICB9O1xuXG4gIHdpbmRvdy5nYW1lID0gaGFuZGxlO1xuXG4gIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdiZWZvcmV1bmxvYWQnLCAoKSA9PiB7XG4gICAgaHVkLmRpc3Bvc2UoKTtcbiAgICBhdWRpby5kaXNwb3NlKCk7XG4gIH0pO1xufVxuXG52b2lkIGJvb3RzdHJhcCgpO1xuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCBjbGFzcyBDb25zb2xlQXVkaW8ge1xuICBwcml2YXRlIHJlYWRvbmx5IG1hbmFnZXI6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5tYW5hZ2VyID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjM0LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjYyLFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdjeXRva2luZV9mdWxjcnVtX211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogOTAsXG4gICAgfSk7XG4gIH1cblxuICBhc3luYyBpbml0KCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICBhd2FpdCB0aGlzLm1hbmFnZXIubG9hZCh7XG4gICAgICBiZ206ICdhc3NldHMvYXVkaW8vYmdtX2NvbnNvbGUubXAzJyxcbiAgICAgIHRyZWc6ICdhc3NldHMvYXVkaW8vc2Z4X3RyZWcud2F2JyxcbiAgICAgIGJvb3N0OiAnYXNzZXRzL2F1ZGlvL3NmeF9ib29zdC53YXYnLFxuICAgICAgZmx1c2g6ICdhc3NldHMvYXVkaW8vc2Z4X2ZsdXNoLndhdicsXG4gICAgICBvMl9hbGVydDogJ2Fzc2V0cy9hdWRpby9zZnhfbzJfYWxlcnQud2F2JyxcbiAgICAgIHdhdmVfY2xlYXI6ICdhc3NldHMvYXVkaW8vc2Z4X3dhdmVfY2xlYXIud2F2JyxcbiAgICAgIGhvbWVvc3Rhc2lzOiAnYXNzZXRzL2F1ZGlvL3NmeF9ob21lb3N0YXNpcy53YXYnLFxuICAgICAgZ2FtZV9vdmVyOiAnYXNzZXRzL2F1ZGlvL3NmeF9nYW1lX292ZXIud2F2JyxcbiAgICB9KTtcbiAgfVxuXG4gIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMubWFuYWdlci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNiwgZmFkZU1zOiA2MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgcGxheVRyZWcoKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ3RyZWcnLCB7IHZvbHVtZTogMC41NSwgaml0dGVyOiAwLjA4LCBtaW5HYXBNczogMTgwIH0pO1xuICB9XG5cbiAgcGxheUJvb3N0KCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KCdib29zdCcsIHsgdm9sdW1lOiAwLjQ4LCBqaXR0ZXI6IDAuMDgsIG1pbkdhcE1zOiAxODAgfSk7XG4gIH1cblxuICBwbGF5Rmx1c2goKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ2ZsdXNoJywgeyB2b2x1bWU6IDAuODUsIGppdHRlcjogMC4wNCwgbWluR2FwTXM6IDQwMCB9KTtcbiAgfVxuXG4gIHBsYXlPMkFsZXJ0KGNyaXRpY2FsOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ28yX2FsZXJ0Jywge1xuICAgICAgdm9sdW1lOiBjcml0aWNhbCA/IDAuNjUgOiAwLjQsXG4gICAgICByYXRlOiBjcml0aWNhbCA/IDEuMTggOiAwLjk2LFxuICAgICAgbWluR2FwTXM6IGNyaXRpY2FsID8gOTUwIDogMTgwMCxcbiAgICB9KTtcbiAgfVxuXG4gIHBsYXlXYXZlQ2xlYXIoKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ3dhdmVfY2xlYXInLCB7IHZvbHVtZTogMC43MiwgbWluR2FwTXM6IDUwMCB9KTtcbiAgfVxuXG4gIHBsYXlIb21lb3N0YXNpc0NoaW1lKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KCdob21lb3N0YXNpcycsIHsgdm9sdW1lOiAwLjUyLCBqaXR0ZXI6IDAuMDUsIG1pbkdhcE1zOiA4MDAgfSk7XG4gIH1cblxuICBwbGF5R2FtZU92ZXIoKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ2dhbWVfb3ZlcicsIHsgdm9sdW1lOiAwLjc1LCBtaW5HYXBNczogNTAwIH0pO1xuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICB0aGlzLm1hbmFnZXIudW5sb2NrKCk7XG4gICAgcmV0dXJuIHRoaXMubWFuYWdlci50b2dnbGVNdXRlKCk7XG4gIH1cblxuICBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1hbmFnZXIuaXNNdXRlZCgpO1xuICB9XG5cbiAgZGlzcG9zZSgpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIuZGlzcG9zZSgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgV2F2ZUNvbmZpZyB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgV0FWRVM6IFdhdmVDb25maWdbXSA9IFtcbiAge1xuICAgIGlkOiAxLFxuICAgIG5hbWU6ICdJTklUSUFMIFZJUkVNSUEnLFxuICAgIHN1YnRpdGxlOiAnVmlyYWwgcmVwbGljYXRpb24gZGV0ZWN0ZWQgXHUyMDE0IGJhbGFuY2UgYXR0YWNrIGFuZCBULVJlZyBicmFrZXMnLFxuICAgIGR1cmF0aW9uU2VjOiAyNixcbiAgICB2aXJhbEdyb3d0aFJhdGU6IDYuMixcbiAgICBjeXRva2luZUFtcGxpZmljYXRpb246IDAuMjQsXG4gICAgZmx1aWRBY2N1bXVsYXRpb25SYXRlOiAwLjMyLFxuICAgIHN1cmdlUHVsc2VJbnRlcnZhbDogMTEsXG4gICAgc3VyZ2VQdWxzZVN0cmVuZ3RoOiA4LFxuICB9LFxuICB7XG4gICAgaWQ6IDIsXG4gICAgbmFtZTogJ0NZVE9LSU5FIEFNUExJRklDQVRJT04nLFxuICAgIHN1YnRpdGxlOiAnRmVlZGJhY2sgbG9vcCBhY2NlbGVyYXRpbmcgXHUyMDE0IGd1YXJkIGFnYWluc3QgYWx2ZW9sYXIgZWRlbWEnLFxuICAgIGR1cmF0aW9uU2VjOiAyOCxcbiAgICB2aXJhbEdyb3d0aFJhdGU6IDcuNCxcbiAgICBjeXRva2luZUFtcGxpZmljYXRpb246IDAuMzEsXG4gICAgZmx1aWRBY2N1bXVsYXRpb25SYXRlOiAwLjM4LFxuICAgIHN1cmdlUHVsc2VJbnRlcnZhbDogOS41LFxuICAgIHN1cmdlUHVsc2VTdHJlbmd0aDogMTAsXG4gIH0sXG4gIHtcbiAgICBpZDogMyxcbiAgICBuYW1lOiAnQklQSEFTSUMgU1VSR0UnLFxuICAgIHN1YnRpdGxlOiAnUmFwaWQgdmlyYWwgcHVsc2VzIFx1MjAxNCBkbyBub3Qgb3Zlci1ib29zdCBpbmZsYW1tYXRpb24nLFxuICAgIGR1cmF0aW9uU2VjOiAzMCxcbiAgICB2aXJhbEdyb3d0aFJhdGU6IDguMyxcbiAgICBjeXRva2luZUFtcGxpZmljYXRpb246IDAuMzYsXG4gICAgZmx1aWRBY2N1bXVsYXRpb25SYXRlOiAwLjQzLFxuICAgIHN1cmdlUHVsc2VJbnRlcnZhbDogOCxcbiAgICBzdXJnZVB1bHNlU3RyZW5ndGg6IDEzLFxuICB9LFxuICB7XG4gICAgaWQ6IDQsXG4gICAgbmFtZTogJ0FMVkVPTEFSIEZMT09EJyxcbiAgICBzdWJ0aXRsZTogJ0NhcGlsbGFyeSBsZWFrIGludGVuc2lmeWluZyBcdTIwMTQgdXNlIEVtZXJnZW5jeSBGbHVzaCB3aXNlbHknLFxuICAgIGR1cmF0aW9uU2VjOiAzMCxcbiAgICB2aXJhbEdyb3d0aFJhdGU6IDkuMSxcbiAgICBjeXRva2luZUFtcGxpZmljYXRpb246IDAuNDIsXG4gICAgZmx1aWRBY2N1bXVsYXRpb25SYXRlOiAwLjUwLFxuICAgIHN1cmdlUHVsc2VJbnRlcnZhbDogNy41LFxuICAgIHN1cmdlUHVsc2VTdHJlbmd0aDogMTQsXG4gIH0sXG4gIHtcbiAgICBpZDogNSxcbiAgICBuYW1lOiAnQVBFWCBDWVRPS0lORSBTVE9STScsXG4gICAgc3VidGl0bGU6ICdGaW5hbCBzdXJnZSBcdTIwMTQgaG9sZCB0aGUgZnVsY3J1bSB0byByZXN0b3JlIGhvbWVvc3Rhc2lzJyxcbiAgICBkdXJhdGlvblNlYzogMzIsXG4gICAgdmlyYWxHcm93dGhSYXRlOiA5LjgsXG4gICAgY3l0b2tpbmVBbXBsaWZpY2F0aW9uOiAwLjQ4LFxuICAgIGZsdWlkQWNjdW11bGF0aW9uUmF0ZTogMC41NSxcbiAgICBzdXJnZVB1bHNlSW50ZXJ2YWw6IDYuNSxcbiAgICBzdXJnZVB1bHNlU3RyZW5ndGg6IDE2LFxuICB9LFxuXTtcbiIsICJpbXBvcnQgeyBsb2FkU3RhdGUsIHNhdmVTdGF0ZSwgcmVnaXN0ZXJBdXRvU2F2ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgQ29uc29sZUF1ZGlvIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBDeXRva2luZVNpbXVsYXRpb24gfSBmcm9tICcuL3NpbXVsYXRpb24nO1xuaW1wb3J0IHsgRmFpbHVyZUNhdXNlLCBTYXZlUmVjb3JkLCBTaW1TbmFwc2hvdCB9IGZyb20gJy4vdHlwZXMnO1xuaW1wb3J0IHsgV0FWRVMgfSBmcm9tICcuL3dhdmVzJztcblxuY29uc3QgREVGQVVMVF9SRUNPUkQ6IFNhdmVSZWNvcmQgPSB7XG4gIGhpZ2hTY29yZTogMCxcbiAgYmVzdFdhdmU6IDAsXG4gIHZpY3RvcmllczogMCxcbn07XG5cbmV4cG9ydCBjbGFzcyBDb25zb2xlSFVEIHtcbiAgcHJpdmF0ZSByZWFkb25seSBzaW06IEN5dG9raW5lU2ltdWxhdGlvbjtcbiAgcHJpdmF0ZSByZWFkb25seSBhdWRpbzogQ29uc29sZUF1ZGlvO1xuICBwcml2YXRlIHJlY29yZDogU2F2ZVJlY29yZCA9IHsgLi4uREVGQVVMVF9SRUNPUkQgfTtcblxuICBwcml2YXRlIGJhbm5lclRpbWVyOiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBnYW1lcGFkUmFmOiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBwcmV2R2FtZXBhZEZsdXNoID0gZmFsc2U7XG4gIHByaXZhdGUgcHJldkdhbWVwYWRQYXVzZSA9IGZhbHNlO1xuICBwcml2YXRlIHVuc3ViQXV0b1NhdmU/OiAoKSA9PiB2b2lkO1xuXG4gIC8vIERPTSBlbGVtZW50c1xuICBwcml2YXRlIGh1ZFRvcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtdG9wJykhO1xuICBwcml2YXRlIGh1ZEJvdHRvbSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtYm90dG9tJykhO1xuICBwcml2YXRlIG92ZXJsYXlUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdvdmVybGF5LXRpdGxlJykhO1xuICBwcml2YXRlIG92ZXJsYXlQYXVzZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdvdmVybGF5LXBhdXNlJykhO1xuICBwcml2YXRlIG92ZXJsYXlFbmQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnb3ZlcmxheS1lbmQnKSE7XG4gIHByaXZhdGUgc3RhdHVzQmFubmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXR1cy1iYW5uZXInKSE7XG5cbiAgcHJpdmF0ZSB3YXZlQ291bnRlciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd3YXZlLWNvdW50ZXInKSE7XG4gIHByaXZhdGUgd2F2ZU5hbWUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnd2F2ZS1uYW1lJykhO1xuICBwcml2YXRlIHdhdmVCYXJGaWxsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3dhdmUtYmFyLWZpbGwnKSE7XG4gIHByaXZhdGUgaG9tZW9zdGFzaXNNdWx0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2hvbWVvc3Rhc2lzLW11bHQnKSE7XG4gIHByaXZhdGUgaG9tZW9zdGFzaXNGaWxsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2hvbWVvc3Rhc2lzLWZpbGwnKSE7XG4gIHByaXZhdGUgc2NvcmVWYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2NvcmUtdmFsJykhO1xuXG4gIHByaXZhdGUgYnRuU3RhcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuUmVzdW1lID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXN1bWUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5QYXVzZVJlc3RhcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXBhdXNlLXJlc3RhcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5SZXRyeSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmV0cnknKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5NdXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuUGF1c2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXBhdXNlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBidG5UcmVnID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi10cmVnJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuQm9vc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWJvb3N0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuRmx1c2ggPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWZsdXNoJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSB0cmVnUGN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RyZWctcGN0JykhO1xuICBwcml2YXRlIHRyZWdCYXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHJlZy1iYXInKSE7XG4gIHByaXZhdGUgYm9vc3RTdGF0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdib29zdC1zdGF0ZScpITtcbiAgcHJpdmF0ZSBib29zdEJhciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdib29zdC1iYXInKSE7XG4gIHByaXZhdGUgZmx1c2hTdGF0dXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZmx1c2gtc3RhdHVzJykhO1xuICBwcml2YXRlIGZsdXNoQmFyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2ZsdXNoLWJhcicpITtcblxuICBwcml2YXRlIHRpdGxlUmVjb3JkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLXJlY29yZCcpITtcbiAgcHJpdmF0ZSBlbmRFeWVicm93ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC1leWVicm93JykhO1xuICBwcml2YXRlIGVuZFRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC10aXRsZScpITtcbiAgcHJpdmF0ZSBlbmRSZWFzb24gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZW5kLXJlYXNvbicpITtcbiAgcHJpdmF0ZSBlbmRTY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQtc2NvcmUnKSE7XG4gIHByaXZhdGUgZW5kV2F2ZXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZW5kLXdhdmVzJykhO1xuICBwcml2YXRlIGVuZEJlc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZW5kLWJlc3QnKSE7XG5cbiAgY29uc3RydWN0b3Ioc2ltOiBDeXRva2luZVNpbXVsYXRpb24sIGF1ZGlvOiBDb25zb2xlQXVkaW8pIHtcbiAgICB0aGlzLnNpbSA9IHNpbTtcbiAgICB0aGlzLmF1ZGlvID0gYXVkaW87XG5cbiAgICB0aGlzLmJpbmRET00oKTtcbiAgICB0aGlzLmJpbmRLZXlib2FyZCgpO1xuICAgIHRoaXMuYmluZFNpbXVsYXRpb25FdmVudHMoKTtcbiAgICB0aGlzLnN0YXJ0R2FtZXBhZFBvbGxpbmcoKTtcbiAgICB0aGlzLmh5ZHJhdGVTYXZlKCk7XG4gICAgdGhpcy51cGRhdGVNdXRlTGFiZWwoKTtcbiAgfVxuXG4gIHByaXZhdGUgYXN5bmMgaHlkcmF0ZVNhdmUoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGxvYWRlZCA9IGF3YWl0IGxvYWRTdGF0ZTxQYXJ0aWFsPFNhdmVSZWNvcmQ+PignY3l0b2tpbmVfcmVjb3JkcycsIERFRkFVTFRfUkVDT1JEKTtcbiAgICAgIHRoaXMucmVjb3JkID0ge1xuICAgICAgICBoaWdoU2NvcmU6IE51bWJlci5pc0Zpbml0ZShsb2FkZWQ/LmhpZ2hTY29yZSkgPyBOdW1iZXIobG9hZGVkLmhpZ2hTY29yZSkgOiAwLFxuICAgICAgICBiZXN0V2F2ZTogTnVtYmVyLmlzRmluaXRlKGxvYWRlZD8uYmVzdFdhdmUpID8gTnVtYmVyKGxvYWRlZC5iZXN0V2F2ZSkgOiAwLFxuICAgICAgICB2aWN0b3JpZXM6IE51bWJlci5pc0Zpbml0ZShsb2FkZWQ/LnZpY3RvcmllcykgPyBOdW1iZXIobG9hZGVkLnZpY3RvcmllcykgOiAwLFxuICAgICAgfTtcbiAgICAgIHRoaXMucmVmcmVzaFRpdGxlUmVjb3JkKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBpZ25vcmUgc3RvcmFnZSBlcnJvcnNcbiAgICB9XG5cbiAgICB0aGlzLnVuc3ViQXV0b1NhdmUgPSByZWdpc3RlckF1dG9TYXZlKFxuICAgICAgKCkgPT4gKHtcbiAgICAgICAgY3l0b2tpbmVfcmVjb3Jkczoge1xuICAgICAgICAgIGhpZ2hTY29yZTogTWF0aC5tYXgodGhpcy5yZWNvcmQuaGlnaFNjb3JlLCBNYXRoLnJvdW5kKHRoaXMuc2ltLnNjb3JlKSksXG4gICAgICAgICAgYmVzdFdhdmU6IE1hdGgubWF4KHRoaXMucmVjb3JkLmJlc3RXYXZlLCB0aGlzLnNpbS53YXZlSW5kZXggKyAxKSxcbiAgICAgICAgICB2aWN0b3JpZXM6IHRoaXMucmVjb3JkLnZpY3RvcmllcyxcbiAgICAgICAgfSxcbiAgICAgIH0pLFxuICAgICAgeyBpbnRlcnZhbE1zOiAxMjAwMCB9LFxuICAgICk7XG4gIH1cblxuICBwcml2YXRlIHJlZnJlc2hUaXRsZVJlY29yZCgpOiB2b2lkIHtcbiAgICBjb25zdCBiZXN0ID0gdGhpcy5yZWNvcmQuaGlnaFNjb3JlO1xuICAgIHRoaXMudGl0bGVSZWNvcmQudGV4dENvbnRlbnQgPVxuICAgICAgYmVzdCA+IDBcbiAgICAgICAgPyBgQkVTVCBTQ09SRTogJHtiZXN0fSAgfCAgQkVTVCBXQVZFOiAke3RoaXMucmVjb3JkLmJlc3RXYXZlfS8ke1dBVkVTLmxlbmd0aH1gXG4gICAgICAgIDogJ0hPTUVPU1RBU0lTIFpPTkUgQlVJTERTIEJPTlVTIFQtUkVHIFJFU0VSVkUnO1xuICB9XG5cbiAgcHJpdmF0ZSBwZXJzaXN0UnVuUmVjb3JkKHZpY3Rvcnk6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCBzY29yZSA9IE1hdGgucm91bmQodGhpcy5zaW0uc2NvcmUpO1xuICAgIGNvbnN0IHdhdmVSZWFjaGVkID0gdmljdG9yeSA/IFdBVkVTLmxlbmd0aCA6IHRoaXMuc2ltLndhdmVJbmRleCArIDE7XG4gICAgbGV0IGNoYW5nZWQgPSBmYWxzZTtcbiAgICBpZiAoc2NvcmUgPiB0aGlzLnJlY29yZC5oaWdoU2NvcmUpIHtcbiAgICAgIHRoaXMucmVjb3JkLmhpZ2hTY29yZSA9IHNjb3JlO1xuICAgICAgY2hhbmdlZCA9IHRydWU7XG4gICAgfVxuICAgIGlmICh3YXZlUmVhY2hlZCA+IHRoaXMucmVjb3JkLmJlc3RXYXZlKSB7XG4gICAgICB0aGlzLnJlY29yZC5iZXN0V2F2ZSA9IHdhdmVSZWFjaGVkO1xuICAgICAgY2hhbmdlZCA9IHRydWU7XG4gICAgfVxuICAgIGlmICh2aWN0b3J5KSB7XG4gICAgICB0aGlzLnJlY29yZC52aWN0b3JpZXMgKz0gMTtcbiAgICAgIGNoYW5nZWQgPSB0cnVlO1xuICAgIH1cbiAgICBpZiAoY2hhbmdlZCkge1xuICAgICAgdm9pZCBzYXZlU3RhdGUoJ2N5dG9raW5lX3JlY29yZHMnLCB0aGlzLnJlY29yZCk7XG4gICAgICB0aGlzLnJlZnJlc2hUaXRsZVJlY29yZCgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYmluZERPTSgpOiB2b2lkIHtcbiAgICBjb25zdCBzdGFydFJ1biA9ICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuc2ltLnN0YXJ0TmV3UnVuKCk7XG4gICAgICBjb25zdCBmaXJzdFdhdmUgPSBXQVZFU1swXTtcbiAgICAgIHRoaXMuc2hvd0Jhbm5lcihgV0FWRSAxOiAke2ZpcnN0V2F2ZS5uYW1lfWAsICdjeWFuJywgMjYwMCk7XG4gICAgfTtcblxuICAgIHRoaXMuYnRuU3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBzdGFydFJ1bik7XG4gICAgdGhpcy5idG5SZXRyeS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIHN0YXJ0UnVuKTtcbiAgICB0aGlzLmJ0blBhdXNlUmVzdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIHN0YXJ0UnVuKTtcblxuICAgIHRoaXMuYnRuUmVzdW1lLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5zaW0ucmVzdW1lKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blBhdXNlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2ltLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB0aGlzLnNpbS5wYXVzZSgpO1xuICAgICAgZWxzZSBpZiAodGhpcy5zaW0uc2NyZWVuID09PSAncGF1c2VkJykgdGhpcy5zaW0ucmVzdW1lKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bk11dGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMudXBkYXRlTXV0ZUxhYmVsKCk7XG4gICAgfSk7XG5cbiAgICAvLyBIb2xkYWJsZSBULVJlZyBCcmFrZSBidXR0b24gKG1vdXNlICsgdG91Y2gpXG4gICAgY29uc3Qgc2V0VHJlZyA9IChhY3RpdmU6IGJvb2xlYW4pID0+IHtcbiAgICAgIGlmIChhY3RpdmUpIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuc2ltLnNldENvbnRyb2xzKHsgdHJlZ0hvbGQ6IGFjdGl2ZSB9KTtcbiAgICAgIHRoaXMuYnRuVHJlZy5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBhY3RpdmUpO1xuICAgIH07XG4gICAgdGhpcy5idG5UcmVnLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgKGUpID0+IHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIHNldFRyZWcodHJ1ZSk7XG4gICAgfSk7XG4gICAgdGhpcy5idG5UcmVnLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJ1cCcsICgpID0+IHNldFRyZWcoZmFsc2UpKTtcbiAgICB0aGlzLmJ0blRyZWcuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmxlYXZlJywgKCkgPT4gc2V0VHJlZyhmYWxzZSkpO1xuICAgIHRoaXMuYnRuVHJlZy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyY2FuY2VsJywgKCkgPT4gc2V0VHJlZyhmYWxzZSkpO1xuXG4gICAgLy8gSG9sZGFibGUgQm9vc3QgQXR0YWNrIGJ1dHRvbiAobW91c2UgKyB0b3VjaClcbiAgICBjb25zdCBzZXRCb29zdCA9IChhY3RpdmU6IGJvb2xlYW4pID0+IHtcbiAgICAgIGlmIChhY3RpdmUpIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuc2ltLnNldENvbnRyb2xzKHsgYm9vc3RIb2xkOiBhY3RpdmUgfSk7XG4gICAgICB0aGlzLmJ0bkJvb3N0LmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIGFjdGl2ZSk7XG4gICAgfTtcbiAgICB0aGlzLmJ0bkJvb3N0LmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgKGUpID0+IHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIHNldEJvb3N0KHRydWUpO1xuICAgIH0pO1xuICAgIHRoaXMuYnRuQm9vc3QuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcnVwJywgKCkgPT4gc2V0Qm9vc3QoZmFsc2UpKTtcbiAgICB0aGlzLmJ0bkJvb3N0LmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJsZWF2ZScsICgpID0+IHNldEJvb3N0KGZhbHNlKSk7XG4gICAgdGhpcy5idG5Cb29zdC5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyY2FuY2VsJywgKCkgPT4gc2V0Qm9vc3QoZmFsc2UpKTtcblxuICAgIC8vIFRhcCBFbWVyZ2VuY3kgRmx1c2ggYnV0dG9uXG4gICAgdGhpcy5idG5GbHVzaC5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIChlKSA9PiB7XG4gICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBpZiAodGhpcy5zaW0udHJpZ2dlckZsdXNoKCkpIHtcbiAgICAgICAgbmF2aWdhdG9yLnZpYnJhdGU/LigyNSk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRLZXlib2FyZCgpOiB2b2lkIHtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAoZS5yZXBlYXQpIHJldHVybjtcbiAgICAgIGNvbnN0IGNvZGUgPSBlLmNvZGU7XG5cbiAgICAgIGlmICh0aGlzLnNpbS5zY3JlZW4gPT09ICd0aXRsZScgJiYgKGNvZGUgPT09ICdFbnRlcicgfHwgY29kZSA9PT0gJ1NwYWNlJykpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLmJ0blN0YXJ0LmNsaWNrKCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgaWYgKGNvZGUgPT09ICdLZXlQJyB8fCBjb2RlID09PSAnRXNjYXBlJykge1xuICAgICAgICBpZiAodGhpcy5zaW0uc2NyZWVuID09PSAncGxheWluZycpIHRoaXMuc2ltLnBhdXNlKCk7XG4gICAgICAgIGVsc2UgaWYgKHRoaXMuc2ltLnNjcmVlbiA9PT0gJ3BhdXNlZCcpIHRoaXMuc2ltLnJlc3VtZSgpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmIChjb2RlID09PSAnS2V5TScpIHtcbiAgICAgICAgdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICAgIHRoaXMudXBkYXRlTXV0ZUxhYmVsKCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgaWYgKHRoaXMuc2ltLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG5cbiAgICAgIGlmIChjb2RlID09PSAnS2V5QScgfHwgY29kZSA9PT0gJ0Fycm93TGVmdCcgfHwgY29kZSA9PT0gJ1NwYWNlJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy5zaW0uc2V0Q29udHJvbHMoeyB0cmVnSG9sZDogdHJ1ZSB9KTtcbiAgICAgICAgdGhpcy5idG5UcmVnLmNsYXNzTGlzdC5hZGQoJ2FjdGl2ZScpO1xuICAgICAgfSBlbHNlIGlmIChjb2RlID09PSAnS2V5RCcgfHwgY29kZSA9PT0gJ0Fycm93UmlnaHQnKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICB0aGlzLnNpbS5zZXRDb250cm9scyh7IGJvb3N0SG9sZDogdHJ1ZSB9KTtcbiAgICAgICAgdGhpcy5idG5Cb29zdC5jbGFzc0xpc3QuYWRkKCdhY3RpdmUnKTtcbiAgICAgIH0gZWxzZSBpZiAoY29kZSA9PT0gJ0tleUUnIHx8IGNvZGUgPT09ICdLZXlGJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy5zaW0udHJpZ2dlckZsdXNoKCk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5dXAnLCAoZSkgPT4ge1xuICAgICAgY29uc3QgY29kZSA9IGUuY29kZTtcbiAgICAgIGlmIChjb2RlID09PSAnS2V5QScgfHwgY29kZSA9PT0gJ0Fycm93TGVmdCcgfHwgY29kZSA9PT0gJ1NwYWNlJykge1xuICAgICAgICB0aGlzLnNpbS5zZXRDb250cm9scyh7IHRyZWdIb2xkOiBmYWxzZSB9KTtcbiAgICAgICAgdGhpcy5idG5UcmVnLmNsYXNzTGlzdC5yZW1vdmUoJ2FjdGl2ZScpO1xuICAgICAgfSBlbHNlIGlmIChjb2RlID09PSAnS2V5RCcgfHwgY29kZSA9PT0gJ0Fycm93UmlnaHQnKSB7XG4gICAgICAgIHRoaXMuc2ltLnNldENvbnRyb2xzKHsgYm9vc3RIb2xkOiBmYWxzZSB9KTtcbiAgICAgICAgdGhpcy5idG5Cb29zdC5jbGFzc0xpc3QucmVtb3ZlKCdhY3RpdmUnKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc3RhcnRHYW1lcGFkUG9sbGluZygpOiB2b2lkIHtcbiAgICBjb25zdCBwb2xsID0gKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2ltLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmIG5hdmlnYXRvci5nZXRHYW1lcGFkcykge1xuICAgICAgICBjb25zdCBwYWRzID0gbmF2aWdhdG9yLmdldEdhbWVwYWRzKCk7XG4gICAgICAgIGNvbnN0IHBhZCA9IHBhZHM/LlswXTtcbiAgICAgICAgaWYgKHBhZCkge1xuICAgICAgICAgIGNvbnN0IGF4aXNYID0gcGFkLmF4ZXNbMF0gPz8gMDtcbiAgICAgICAgICBjb25zdCB0cmVnRG93biA9IEJvb2xlYW4ocGFkLmJ1dHRvbnNbMF0/LnByZXNzZWQgfHwgcGFkLmJ1dHRvbnNbNF0/LnByZXNzZWQgfHwgYXhpc1ggPCAtMC40KTtcbiAgICAgICAgICBjb25zdCBib29zdERvd24gPSBCb29sZWFuKHBhZC5idXR0b25zWzFdPy5wcmVzc2VkIHx8IHBhZC5idXR0b25zWzVdPy5wcmVzc2VkIHx8IGF4aXNYID4gMC40KTtcbiAgICAgICAgICBjb25zdCBmbHVzaERvd24gPSBCb29sZWFuKHBhZC5idXR0b25zWzJdPy5wcmVzc2VkIHx8IHBhZC5idXR0b25zWzNdPy5wcmVzc2VkKTtcbiAgICAgICAgICBjb25zdCBwYXVzZURvd24gPSBCb29sZWFuKHBhZC5idXR0b25zWzldPy5wcmVzc2VkKTtcblxuICAgICAgICAgIGlmICh0cmVnRG93biB8fCBib29zdERvd24pIHtcbiAgICAgICAgICAgIHRoaXMuc2ltLnNldENvbnRyb2xzKHsgdHJlZ0hvbGQ6IHRyZWdEb3duLCBib29zdEhvbGQ6IGJvb3N0RG93biB9KTtcbiAgICAgICAgICB9XG4gICAgICAgICAgaWYgKGZsdXNoRG93biAmJiAhdGhpcy5wcmV2R2FtZXBhZEZsdXNoKSB7XG4gICAgICAgICAgICB0aGlzLnNpbS50cmlnZ2VyRmx1c2goKTtcbiAgICAgICAgICB9XG4gICAgICAgICAgaWYgKHBhdXNlRG93biAmJiAhdGhpcy5wcmV2R2FtZXBhZFBhdXNlKSB7XG4gICAgICAgICAgICB0aGlzLnNpbS5wYXVzZSgpO1xuICAgICAgICAgIH1cbiAgICAgICAgICB0aGlzLnByZXZHYW1lcGFkRmx1c2ggPSBmbHVzaERvd247XG4gICAgICAgICAgdGhpcy5wcmV2R2FtZXBhZFBhdXNlID0gcGF1c2VEb3duO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgICB0aGlzLmdhbWVwYWRSYWYgPSByZXF1ZXN0QW5pbWF0aW9uRnJhbWUocG9sbCk7XG4gICAgfTtcbiAgICB0aGlzLmdhbWVwYWRSYWYgPSByZXF1ZXN0QW5pbWF0aW9uRnJhbWUocG9sbCk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRTaW11bGF0aW9uRXZlbnRzKCk6IHZvaWQge1xuICAgIHRoaXMuc2ltLm9uKCdzdGF0ZUNoYW5nZScsIChzbmFwKSA9PiB0aGlzLnJlbmRlcihzbmFwKSk7XG4gICAgdGhpcy5zaW0ub24oJ3RyZWdEZXBsb3knLCAoKSA9PiB0aGlzLmF1ZGlvLnBsYXlUcmVnKCkpO1xuICAgIHRoaXMuc2ltLm9uKCdib29zdFB1bHNlJywgKCkgPT4gdGhpcy5hdWRpby5wbGF5Qm9vc3QoKSk7XG4gICAgdGhpcy5zaW0ub24oJ2ZsdXNoJywgKGNsZWFyZWQpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUZsdXNoKCk7XG4gICAgICB0aGlzLnNob3dCYW5uZXIoYEVNRVJHRU5DWSBGTFVTSDogLSR7TWF0aC5yb3VuZChjbGVhcmVkKX0lIEZMVUlEYCwgJ2N5YW4nLCAxODAwKTtcbiAgICB9KTtcbiAgICB0aGlzLnNpbS5vbignc3VyZ2VQdWxzZScsICgpID0+IHtcbiAgICAgIHRoaXMuc2hvd0Jhbm5lcignVklSQUwgU1VSR0UgUFVMU0UgREVURUNURUQnLCAnZGFuZ2VyJywgMTcwMCk7XG4gICAgfSk7XG4gICAgdGhpcy5zaW0ub24oJ3dhdmVDbGVhcicsIChuZXh0SWR4LCBib251c1Jlc2VydmUpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVdhdmVDbGVhcigpO1xuICAgICAgY29uc3QgbmV4dFdhdmUgPSBXQVZFU1tuZXh0SWR4XTtcbiAgICAgIHRoaXMuc2hvd0Jhbm5lcihgV0FWRSAke25leHRJZHggKyAxfTogJHtuZXh0V2F2ZS5uYW1lfSAoKyR7Ym9udXNSZXNlcnZlfSBULVJFRyBCT05VUylgLCAnZW1lcmFsZCcsIDMwMDApO1xuICAgIH0pO1xuICAgIHRoaXMuc2ltLm9uKCdob21lb3N0YXNpc1RpZXInLCAobXVsdCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5SG9tZW9zdGFzaXNDaGltZSgpO1xuICAgICAgdGhpcy5zaG93QmFubmVyKGBIT01FT1NUQVNJUyBCT05VUyAke211bHQudG9GaXhlZCgxKX14YCwgJ2VtZXJhbGQnLCAxNjAwKTtcbiAgICB9KTtcbiAgICB0aGlzLnNpbS5vbignbzJBbGVydCcsIChsZXZlbCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5TzJBbGVydChsZXZlbCA9PT0gMik7XG4gICAgfSk7XG4gICAgdGhpcy5zaW0ub24oJ2dhbWVPdmVyJywgKGNhdXNlKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlHYW1lT3ZlcigpO1xuICAgICAgdGhpcy5wZXJzaXN0UnVuUmVjb3JkKGZhbHNlKTtcbiAgICAgIHRoaXMuc2hvd0VuZFNjcmVlbihmYWxzZSwgY2F1c2UpO1xuICAgIH0pO1xuICAgIHRoaXMuc2ltLm9uKCd2aWN0b3J5JywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5V2F2ZUNsZWFyKCk7XG4gICAgICB0aGlzLnBlcnNpc3RSdW5SZWNvcmQodHJ1ZSk7XG4gICAgICB0aGlzLnNob3dFbmRTY3JlZW4odHJ1ZSwgJ25vbmUnKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyKHNuYXA6IFNpbVNuYXBzaG90KTogdm9pZCB7XG4gICAgY29uc3QgaXNQbGF5aW5nID0gc25hcC5zY3JlZW4gPT09ICdwbGF5aW5nJztcbiAgICBjb25zdCBpc1BhdXNlZCA9IHNuYXAuc2NyZWVuID09PSAncGF1c2VkJztcblxuICAgIHRoaXMub3ZlcmxheVRpdGxlLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHNuYXAuc2NyZWVuICE9PSAndGl0bGUnKTtcbiAgICB0aGlzLm92ZXJsYXlQYXVzZS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhaXNQYXVzZWQpO1xuICAgIHRoaXMub3ZlcmxheUVuZC5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBzbmFwLnNjcmVlbiAhPT0gJ3ZpY3RvcnknICYmIHNuYXAuc2NyZWVuICE9PSAnZ2FtZW92ZXInKTtcblxuICAgIGNvbnN0IHNob3dIdWQgPSBpc1BsYXlpbmcgfHwgaXNQYXVzZWQ7XG4gICAgdGhpcy5odWRUb3AuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIXNob3dIdWQpO1xuICAgIHRoaXMuaHVkQm90dG9tLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFzaG93SHVkKTtcblxuICAgIGlmICghc2hvd0h1ZCkgcmV0dXJuO1xuXG4gICAgdGhpcy53YXZlQ291bnRlci50ZXh0Q29udGVudCA9IGBXQVZFICR7c25hcC53YXZlSW5kZXh9IC8gJHtzbmFwLnRvdGFsV2F2ZXN9YDtcbiAgICB0aGlzLndhdmVOYW1lLnRleHRDb250ZW50ID0gc25hcC53YXZlTmFtZTtcbiAgICB0aGlzLndhdmVCYXJGaWxsLnN0eWxlLndpZHRoID0gYCR7TWF0aC5yb3VuZChzbmFwLndhdmVQcm9ncmVzcyAqIDEwMCl9JWA7XG5cbiAgICB0aGlzLmhvbWVvc3Rhc2lzTXVsdC50ZXh0Q29udGVudCA9IGAke3NuYXAuaG9tZW9zdGFzaXNNdWx0aXBsaWVyLnRvRml4ZWQoMSl9eGA7XG4gICAgdGhpcy5ob21lb3N0YXNpc0ZpbGwuc3R5bGUud2lkdGggPSBgJHtNYXRoLnJvdW5kKHNuYXAuaG9tZW9zdGFzaXNNZXRlcil9JWA7XG4gICAgdGhpcy5zY29yZVZhbC50ZXh0Q29udGVudCA9IFN0cmluZyhzbmFwLnNjb3JlKTtcblxuICAgIC8vIFQtUmVnIFJlc2VydmUgYmFyXG4gICAgY29uc3QgdHJlZ1JhdGlvID0gTWF0aC5taW4oMTAwLCBNYXRoLnJvdW5kKChzbmFwLnRyZWdSZXNlcnZlIC8gc25hcC50cmVnTWF4UmVzZXJ2ZSkgKiAxMDApKTtcbiAgICB0aGlzLnRyZWdQY3QudGV4dENvbnRlbnQgPSBgJHtNYXRoLnJvdW5kKHNuYXAudHJlZ1Jlc2VydmUpfS8ke3NuYXAudHJlZ01heFJlc2VydmV9YDtcbiAgICB0aGlzLnRyZWdCYXIuc3R5bGUud2lkdGggPSBgJHt0cmVnUmF0aW99JWA7XG4gICAgdGhpcy5idG5UcmVnLmRpc2FibGVkID0gc25hcC50cmVnUmVzZXJ2ZSA8IDI7XG5cbiAgICAvLyBCb29zdCBpbmRpY2F0b3JcbiAgICB0aGlzLmJvb3N0U3RhdGUudGV4dENvbnRlbnQgPSBzbmFwLnBsYXllci5ib29zdEFjdGl2ZSA/ICdBQ1RJVkUnIDogJ1JFQURZJztcbiAgICB0aGlzLmJvb3N0QmFyLnN0eWxlLndpZHRoID0gYCR7TWF0aC5yb3VuZChzbmFwLmluZmxhbW1hdGlvbil9JWA7XG5cbiAgICAvLyBFbWVyZ2VuY3kgRmx1c2ggc3RhdHVzXG4gICAgY29uc3QgZmx1c2hSZWFkeSA9IHNuYXAuZmx1c2hDb29sZG93biA8PSAwICYmIHNuYXAuYWx2ZW9sYXJGbHVpZCA+PSA2O1xuICAgIHRoaXMuYnRuRmx1c2guZGlzYWJsZWQgPSAhZmx1c2hSZWFkeTtcbiAgICBpZiAoc25hcC5mbHVzaENvb2xkb3duID4gMCkge1xuICAgICAgdGhpcy5mbHVzaFN0YXR1cy50ZXh0Q29udGVudCA9IGAke3NuYXAuZmx1c2hDb29sZG93bi50b0ZpeGVkKDEpfXNgO1xuICAgICAgY29uc3QgcGN0ID0gTWF0aC5yb3VuZCgoKHNuYXAuZmx1c2hNYXhDb29sZG93biAtIHNuYXAuZmx1c2hDb29sZG93bikgLyBzbmFwLmZsdXNoTWF4Q29vbGRvd24pICogMTAwKTtcbiAgICAgIHRoaXMuZmx1c2hCYXIuc3R5bGUud2lkdGggPSBgJHtwY3R9JWA7XG4gICAgfSBlbHNlIGlmIChzbmFwLmFsdmVvbGFyRmx1aWQgPCA2KSB7XG4gICAgICB0aGlzLmZsdXNoU3RhdHVzLnRleHRDb250ZW50ID0gJ0NMRUFSJztcbiAgICAgIHRoaXMuZmx1c2hCYXIuc3R5bGUud2lkdGggPSAnMTAwJSc7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuZmx1c2hTdGF0dXMudGV4dENvbnRlbnQgPSAnUkVBRFknO1xuICAgICAgdGhpcy5mbHVzaEJhci5zdHlsZS53aWR0aCA9ICcxMDAlJztcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNob3dFbmRTY3JlZW4odmljdG9yeTogYm9vbGVhbiwgY2F1c2U6IEZhaWx1cmVDYXVzZSk6IHZvaWQge1xuICAgIGNvbnN0IHNuYXAgPSB0aGlzLnNpbS5nZXRTbmFwc2hvdCgpO1xuICAgIHRoaXMuZW5kRXllYnJvdy50ZXh0Q29udGVudCA9IHZpY3RvcnkgPyAnUFVMTU9OQVJZIEVRVUlMSUJSSVVNIEFDSElFVkVEJyA6ICdTcE9cdTIwODIgQ1JJVElDQUwgLy8gUkVTUElSQVRPUlkgRkFJTFVSRSc7XG4gICAgdGhpcy5lbmRUaXRsZS50ZXh0Q29udGVudCA9IHZpY3RvcnkgPyAnSG9tZW9zdGFzaXMgUmVzdG9yZWQnIDogJ1Jlc3BpcmF0b3J5IEZhaWx1cmUnO1xuICAgIHRoaXMuZW5kVGl0bGUuY2xhc3NMaXN0LnRvZ2dsZSgndmljdG9yeScsIHZpY3RvcnkpO1xuICAgIHRoaXMuZW5kVGl0bGUuY2xhc3NMaXN0LnRvZ2dsZSgnZmFpbHVyZScsICF2aWN0b3J5KTtcblxuICAgIGlmICh2aWN0b3J5KSB7XG4gICAgICB0aGlzLmVuZFJlYXNvbi50ZXh0Q29udGVudCA9IGBZb3Ugc3RhYmlsaXplZCBhbGwgJHtXQVZFUy5sZW5ndGh9IHZpcmFsIHN1cmdlIHdhdmVzIHdoaWxlIGtlZXBpbmcgYWx2ZW9sYXIgb3h5Z2VuIHNhdHVyYXRpb24gaW50YWN0LmA7XG4gICAgfSBlbHNlIGlmIChjYXVzZSA9PT0gJ2N5dG9raW5lX3N0b3JtJykge1xuICAgICAgdGhpcy5lbmRSZWFzb24udGV4dENvbnRlbnQgPSAnUnVuYXdheSBjeXRva2luZSBzaWduYWxzIGZsb29kZWQgdGhlIGx1bmcgYWx2ZW9saSB3aXRoIGZsdWlkLiBEZXBsb3kgVC1SZWcgQnJha2VzIGVhcmxpZXIgb3IgdHJpZ2dlciBFbWVyZ2VuY3kgRmx1c2guJztcbiAgICB9IGVsc2UgaWYgKGNhdXNlID09PSAndmlyYWxfcmVib3VuZCcpIHtcbiAgICAgIHRoaXMuZW5kUmVhc29uLnRleHRDb250ZW50ID0gJ092ZXItc3VwcHJlc3NpbmcgaW5mbGFtbWF0aW9uIGxldCB0aGUgdmlyYWwgc3VyZ2UgcmVib3VuZCBhbmQgZGVzdHJveSBhbHZlb2xhciBnYXMgZXhjaGFuZ2UuIEJvb3N0IGF0dGFjayBzaWduYWxzIGR1cmluZyBzdXJnZXMuJztcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5lbmRSZWFzb24udGV4dENvbnRlbnQgPSAnQ29tYmluZWQgdmlyYWwgZGFtYWdlIGFuZCBhbHZlb2xhciBlZGVtYSBjb2xsYXBzZWQgb3h5Z2VuIHNhdHVyYXRpb24gdG8gMCUuIFdhbGsgdGhlIGJhbGFuY2UgZnVsY3J1bSEnO1xuICAgIH1cblxuICAgIHRoaXMuZW5kU2NvcmUudGV4dENvbnRlbnQgPSBTdHJpbmcoc25hcC5zY29yZSk7XG4gICAgdGhpcy5lbmRXYXZlcy50ZXh0Q29udGVudCA9IGAke3ZpY3RvcnkgPyBXQVZFUy5sZW5ndGggOiBzbmFwLndhdmVJbmRleH0gLyAke1dBVkVTLmxlbmd0aH1gO1xuICAgIHRoaXMuZW5kQmVzdC50ZXh0Q29udGVudCA9IFN0cmluZyhNYXRoLm1heCh0aGlzLnJlY29yZC5oaWdoU2NvcmUsIHNuYXAuc2NvcmUpKTtcbiAgfVxuXG4gIHByaXZhdGUgc2hvd0Jhbm5lcihtZXNzYWdlOiBzdHJpbmcsIHRvbmU6ICdjeWFuJyB8ICdkYW5nZXInIHwgJ2VtZXJhbGQnLCBkdXJhdGlvbk1zOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXR1c0Jhbm5lci50ZXh0Q29udGVudCA9IG1lc3NhZ2U7XG4gICAgdGhpcy5zdGF0dXNCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgnZGFuZ2VyJywgJ2VtZXJhbGQnKTtcbiAgICBpZiAodG9uZSAhPT0gJ2N5YW4nKSB0aGlzLnN0YXR1c0Jhbm5lci5jbGFzc0xpc3QuYWRkKHRvbmUpO1xuICAgIHRoaXMuc3RhdHVzQmFubmVyLmNsYXNzTGlzdC5hZGQoJ3Zpc2libGUnKTtcblxuICAgIGlmICh0aGlzLmJhbm5lclRpbWVyICE9PSBudWxsKSB7XG4gICAgICB3aW5kb3cuY2xlYXJUaW1lb3V0KHRoaXMuYmFubmVyVGltZXIpO1xuICAgIH1cbiAgICB0aGlzLmJhbm5lclRpbWVyID0gd2luZG93LnNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgdGhpcy5zdGF0dXNCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgndmlzaWJsZScpO1xuICAgICAgdGhpcy5iYW5uZXJUaW1lciA9IG51bGw7XG4gICAgfSwgZHVyYXRpb25Ncyk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZU11dGVMYWJlbCgpOiB2b2lkIHtcbiAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSB0aGlzLmF1ZGlvLmlzTXV0ZWQoKSA/ICdNVVRFJyA6ICdTRlgnO1xuICB9XG5cbiAgcHVibGljIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuZ2FtZXBhZFJhZiAhPT0gbnVsbCkgY2FuY2VsQW5pbWF0aW9uRnJhbWUodGhpcy5nYW1lcGFkUmFmKTtcbiAgICBpZiAodGhpcy5iYW5uZXJUaW1lciAhPT0gbnVsbCkgY2xlYXJUaW1lb3V0KHRoaXMuYmFubmVyVGltZXIpO1xuICAgIHRoaXMudW5zdWJBdXRvU2F2ZT8uKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBDeXRva2luZVNpbXVsYXRpb24gfSBmcm9tICcuLi9zaW11bGF0aW9uJztcblxuaW50ZXJmYWNlIE9yYml0UGFydGljbGUge1xuICBzcHJpdGU6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgYW5nbGU6IG51bWJlcjtcbiAgcmFkaXVzOiBudW1iZXI7XG4gIHNwZWVkOiBudW1iZXI7XG4gIGJhc2VTY2FsZTogbnVtYmVyO1xuICBwaGFzZTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgRWRlbWFCdWJibGUge1xuICB4Tm9ybTogbnVtYmVyO1xuICB5Tm9ybTogbnVtYmVyO1xuICByOiBudW1iZXI7XG4gIHNwZWVkOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBTaG9ja1Jpbmcge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgcmFkaXVzOiBudW1iZXI7XG4gIG1heFJhZGl1czogbnVtYmVyO1xuICBjb2xvcjogbnVtYmVyO1xuICBhbHBoYTogbnVtYmVyO1xufVxuXG5leHBvcnQgY2xhc3MgQ29uc29sZVNjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHJpdmF0ZSBzaW0hOiBDeXRva2luZVNpbXVsYXRpb247XG5cbiAgcHJpdmF0ZSBiZyE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBhbHZlb2xpITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGFsdmVvbGlHbG93ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGNvbmR1aXRzR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGZsdWlkR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGZ1bGNydW1HZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgbzJHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgZnhHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG5cbiAgcHJpdmF0ZSB2aXJ1c1Bvb2w6IE9yYml0UGFydGljbGVbXSA9IFtdO1xuICBwcml2YXRlIGltbXVuZVBvb2w6IE9yYml0UGFydGljbGVbXSA9IFtdO1xuICBwcml2YXRlIHRyZWdQb29sOiBPcmJpdFBhcnRpY2xlW10gPSBbXTtcbiAgcHJpdmF0ZSBlZGVtYUJ1YmJsZXM6IEVkZW1hQnViYmxlW10gPSBbXTtcbiAgcHJpdmF0ZSBzaG9ja1JpbmdzOiBTaG9ja1JpbmdbXSA9IFtdO1xuXG4gIHByaXZhdGUgYWxlcnRJY29uczogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlW10gPSBbXTtcblxuICAvLyBDYW52YXMtcmVuZGVyZWQgdGVsZW1ldHJ5IHJlYWRvdXRzIGludGVncmF0ZWQgd2l0aCB0aGUgZnVsY3J1bSAmIFNwTzIgY29sdW1uXG4gIHByaXZhdGUgdHh0VmlyYWwhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSB0eHRJbW11bmUhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSB0eHRGbHVpZCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIHR4dFpvbmUhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSB0eHRPMlBjdCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIHR4dE8yTGFiZWwhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcblxuICAvLyBMYXlvdXQgZ2VvbWV0cnkgY29tcHV0ZWQgb24gcmVzaXplXG4gIHByaXZhdGUgY3ggPSA2NDA7XG4gIHByaXZhdGUgY3kgPSAzMTA7XG4gIHByaXZhdGUgYWx2ZW9saVNjYWxlID0gMC41NjtcbiAgcHJpdmF0ZSBhbHZlb2xpUmFkaXVzID0gMTE1O1xuICBwcml2YXRlIGZ1bGNydW1YID0gNjQwO1xuICBwcml2YXRlIGZ1bGNydW1ZID0gNTE1O1xuICBwcml2YXRlIGZ1bGNydW1IYWxmVyA9IDE5MDtcbiAgcHJpdmF0ZSBvMlggPSAxMTQwO1xuICBwcml2YXRlIG8yVG9wID0gMTIwO1xuICBwcml2YXRlIG8ySGVpZ2h0ID0gMzYwO1xuICBwcml2YXRlIG8yV2lkdGggPSAzNDtcblxuICBwcml2YXRlIGZsdXNoRmxhc2ggPSAwO1xuICBwcml2YXRlIHN1cmdlRmxhc2ggPSAwO1xuICBwcml2YXRlIGFuaW1UaW1lID0gMDtcblxuICBwcml2YXRlIGJvdW5kUmVzaXplPzogKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB2b2lkO1xuICBwcml2YXRlIHVuc3ViczogQXJyYXk8KCkgPT4gdm9pZD4gPSBbXTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcih7IGtleTogJ0NvbnNvbGVTY2VuZScgfSk7XG4gIH1cblxuICBwdWJsaWMgYmluZFNpbXVsYXRpb24oc2ltOiBDeXRva2luZVNpbXVsYXRpb24pOiB2b2lkIHtcbiAgICB0aGlzLnNpbSA9IHNpbTtcbiAgfVxuXG4gIHByZWxvYWQoKTogdm9pZCB7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdjb25zb2xlX2JnJywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9jb25zb2xlX2JnLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnYWx2ZW9saV9jbHVzdGVyJywgJ2Fzc2V0cy9zcHJpdGVzL2FsdmVvbGlfY2x1c3Rlci5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3ZpcnVzX2NlbGwnLCAnYXNzZXRzL3Nwcml0ZXMvdmlydXNfY2VsbC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2ltbXVuZV9jZWxsJywgJ2Fzc2V0cy9zcHJpdGVzL2ltbXVuZV9jZWxsLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgndHJlZ19jZWxsJywgJ2Fzc2V0cy9zcHJpdGVzL3RyZWdfY2VsbC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ28yX2FsZXJ0X2ljb24nLCAnYXNzZXRzL3Nwcml0ZXMvbzJfYWxlcnRfaWNvbi5wbmcnKTtcbiAgfVxuXG4gIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLnZpcnVzUG9vbCA9IFtdO1xuICAgIHRoaXMuaW1tdW5lUG9vbCA9IFtdO1xuICAgIHRoaXMudHJlZ1Bvb2wgPSBbXTtcbiAgICB0aGlzLmVkZW1hQnViYmxlcyA9IFtdO1xuICAgIHRoaXMuc2hvY2tSaW5ncyA9IFtdO1xuICAgIHRoaXMuYWxlcnRJY29ucyA9IFtdO1xuICAgIHRoaXMudW5zdWJzID0gW107XG4gICAgdGhpcy5mbHVzaEZsYXNoID0gMDtcbiAgICB0aGlzLnN1cmdlRmxhc2ggPSAwO1xuXG4gICAgLy8gMS4gQmFja2dyb3VuZFxuICAgIHRoaXMuYmcgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnY29uc29sZV9iZycpLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoMCk7XG5cbiAgICAvLyAyLiBGZWVkYmFjayBsb29wIGNvbmR1aXRzIChiZWhpbmQgYWx2ZW9saSlcbiAgICB0aGlzLmNvbmR1aXRzR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgyKTtcblxuICAgIC8vIDMuIEFsdmVvbGkgYW1iaWVudCBoYWxvICsgbWFpbiBhbHZlb2xpIHNwcml0ZSArIGR5bmFtaWMgZmx1aWQgb3ZlcmxheVxuICAgIHRoaXMuYWx2ZW9saUdsb3cgPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDMpO1xuICAgIHRoaXMuYWx2ZW9saSA9IHRoaXMuYWRkLmltYWdlKHRoaXMuY3gsIHRoaXMuY3ksICdhbHZlb2xpX2NsdXN0ZXInKS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDQpO1xuICAgIHRoaXMuZmx1aWRHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDUpO1xuXG4gICAgLy8gNC4gT3JiaXRpbmcgYmlvbG9naWNhbCBjZWxsIHBvb2xzXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAxNDsgaSsrKSB7XG4gICAgICBjb25zdCBzcHJpdGUgPSB0aGlzLmFkZC5pbWFnZSh0aGlzLmN4LCB0aGlzLmN5LCAndmlydXNfY2VsbCcpLnNldERlcHRoKDYpLnNldEFscGhhKDApO1xuICAgICAgdGhpcy52aXJ1c1Bvb2wucHVzaCh7XG4gICAgICAgIHNwcml0ZSxcbiAgICAgICAgYW5nbGU6IChpIC8gMTQpICogTWF0aC5QSSAqIDIsXG4gICAgICAgIHJhZGl1czogMC40NSArIChpICUgNSkgKiAwLjE2LFxuICAgICAgICBzcGVlZDogMC40NSArIChpICUgNCkgKiAwLjE0LFxuICAgICAgICBiYXNlU2NhbGU6IDAuMTYgKyAoaSAlIDMpICogMC4wMzUsXG4gICAgICAgIHBoYXNlOiBpICogMS4xMyxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMTQ7IGkrKykge1xuICAgICAgY29uc3Qgc3ByaXRlID0gdGhpcy5hZGQuaW1hZ2UodGhpcy5jeCwgdGhpcy5jeSwgJ2ltbXVuZV9jZWxsJykuc2V0RGVwdGgoNykuc2V0QWxwaGEoMCk7XG4gICAgICB0aGlzLmltbXVuZVBvb2wucHVzaCh7XG4gICAgICAgIHNwcml0ZSxcbiAgICAgICAgYW5nbGU6IChpIC8gMTQpICogTWF0aC5QSSAqIDIgKyAwLjMsXG4gICAgICAgIHJhZGl1czogMC4zOCArIChpICUgNCkgKiAwLjE3LFxuICAgICAgICBzcGVlZDogLSgwLjUyICsgKGkgJSAzKSAqIDAuMTgpLFxuICAgICAgICBiYXNlU2NhbGU6IDAuMTcgKyAoaSAlIDMpICogMC4wMzUsXG4gICAgICAgIHBoYXNlOiBpICogMS40NyxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMTA7IGkrKykge1xuICAgICAgY29uc3Qgc3ByaXRlID0gdGhpcy5hZGQuaW1hZ2UodGhpcy5jeCwgdGhpcy5jeSwgJ3RyZWdfY2VsbCcpLnNldERlcHRoKDgpLnNldEFscGhhKDApO1xuICAgICAgdGhpcy50cmVnUG9vbC5wdXNoKHtcbiAgICAgICAgc3ByaXRlLFxuICAgICAgICBhbmdsZTogKGkgLyAxMCkgKiBNYXRoLlBJICogMixcbiAgICAgICAgcmFkaXVzOiAwLjU1ICsgKGkgJSAzKSAqIDAuMTUsXG4gICAgICAgIHNwZWVkOiAwLjggKyAoaSAlIDMpICogMC4yLFxuICAgICAgICBiYXNlU2NhbGU6IDAuMTYgKyAoaSAlIDIpICogMC4wMyxcbiAgICAgICAgcGhhc2U6IGkgKiAwLjksXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICAvLyBFZGVtYSBidWJibGVzIGluc2lkZSBhbHZlb2xpXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAxNjsgaSsrKSB7XG4gICAgICB0aGlzLmVkZW1hQnViYmxlcy5wdXNoKHtcbiAgICAgICAgeE5vcm06IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDEuMyxcbiAgICAgICAgeU5vcm06IE1hdGgucmFuZG9tKCksXG4gICAgICAgIHI6IDIuNSArIE1hdGgucmFuZG9tKCkgKiA0LjUsXG4gICAgICAgIHNwZWVkOiAwLjE4ICsgTWF0aC5yYW5kb20oKSAqIDAuMyxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIC8vIDUuIFNob2Nrd2F2ZSBGWCBsYXllclxuICAgIHRoaXMuZnhHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDkpO1xuXG4gICAgLy8gNi4gQmFsYW5jZSBTY2FsZSBGdWxjcnVtICYgT3h5Z2VuIE1ldGVyIGxheWVyc1xuICAgIHRoaXMuZnVsY3J1bUdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMTApO1xuICAgIHRoaXMubzJHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDEwKTtcblxuICAgIC8vIDcuIEZsYXNoaW5nIE94eWdlbiBBbGVydCBCdWJibGUgaWNvbnMgbmV4dCB0byBTcE8yIG1ldGVyXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAyOyBpKyspIHtcbiAgICAgIGNvbnN0IGljb24gPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnbzJfYWxlcnRfaWNvbicpLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoMTIpLnNldEFscGhhKDApO1xuICAgICAgdGhpcy5hbGVydEljb25zLnB1c2goaWNvbik7XG4gICAgfVxuXG4gICAgLy8gOC4gSW50ZWdyYXRlZCBjb25zb2xlIGxhYmVsc1xuICAgIGNvbnN0IGxhYmVsU3R5bGU6IFBoYXNlci5UeXBlcy5HYW1lT2JqZWN0cy5UZXh0LlRleHRTdHlsZSA9IHtcbiAgICAgIGZvbnRGYW1pbHk6ICdcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJyxcbiAgICAgIGZvbnRTaXplOiAnMTNweCcsXG4gICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgIGNvbG9yOiAnI2VhZjZmZicsXG4gICAgICBzdHJva2U6ICcjMDUwYjE0JyxcbiAgICAgIHN0cm9rZVRoaWNrbmVzczogMyxcbiAgICB9O1xuXG4gICAgY29uc3QgbW9ub1N0eWxlOiBQaGFzZXIuVHlwZXMuR2FtZU9iamVjdHMuVGV4dC5UZXh0U3R5bGUgPSB7XG4gICAgICBmb250RmFtaWx5OiAnXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZScsXG4gICAgICBmb250U2l6ZTogJzE2cHgnLFxuICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICBjb2xvcjogJyMzOGU4ZmYnLFxuICAgICAgc3Ryb2tlOiAnIzA1MGIxNCcsXG4gICAgICBzdHJva2VUaGlja25lc3M6IDQsXG4gICAgfTtcblxuICAgIHRoaXMudHh0VmlyYWwgPSB0aGlzLmFkZC50ZXh0KDAsIDAsICdWSVJVUyAzNCUnLCB7IC4uLmxhYmVsU3R5bGUsIGNvbG9yOiAnI2ZmNmI4NScgfSkuc2V0T3JpZ2luKDAuNSwgMC41KS5zZXREZXB0aCgxMik7XG4gICAgdGhpcy50eHRJbW11bmUgPSB0aGlzLmFkZC50ZXh0KDAsIDAsICdDWVRPS0lORVMgMzYlJywgeyAuLi5sYWJlbFN0eWxlLCBjb2xvcjogJyNmZjk2NGYnIH0pLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoMTIpO1xuICAgIHRoaXMudHh0Rmx1aWQgPSB0aGlzLmFkZC50ZXh0KDAsIDAsICdBTFZFT0xBUiBGTFVJRCAxMCUnLCB7IC4uLmxhYmVsU3R5bGUsIGNvbG9yOiAnIzdiZTBmZicsIGZvbnRTaXplOiAnMTJweCcgfSkuc2V0T3JpZ2luKDAuNSwgMC41KS5zZXREZXB0aCgxMik7XG4gICAgdGhpcy50eHRab25lID0gdGhpcy5hZGQudGV4dCgwLCAwLCAnSE9NRU9TVEFTSVMnLCB7IC4uLmxhYmVsU3R5bGUsIGNvbG9yOiAnIzM0ZjVhNScsIGZvbnRTaXplOiAnMTJweCcgfSkuc2V0T3JpZ2luKDAuNSwgMC41KS5zZXREZXB0aCgxMik7XG4gICAgdGhpcy50eHRPMlBjdCA9IHRoaXMuYWRkLnRleHQoMCwgMCwgJzk2JScsIG1vbm9TdHlsZSkuc2V0T3JpZ2luKDAuNSwgMC41KS5zZXREZXB0aCgxMik7XG4gICAgdGhpcy50eHRPMkxhYmVsID0gdGhpcy5hZGQudGV4dCgwLCAwLCAnU3BPXHUyMDgyJywgeyAuLi5sYWJlbFN0eWxlLCBjb2xvcjogJyM5YmM0ZGYnLCBmb250U2l6ZTogJzEycHgnIH0pLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoMTIpO1xuXG4gICAgLy8gU3Vic2NyaWJlIHRvIHNpbXVsYXRpb24gdmlzdWFsIGV2ZW50c1xuICAgIGlmICh0aGlzLnNpbSkge1xuICAgICAgY29uc3Qgb25GbHVzaCA9ICgpID0+IHtcbiAgICAgICAgdGhpcy5mbHVzaEZsYXNoID0gMS4wO1xuICAgICAgICB0aGlzLnNob2NrUmluZ3MucHVzaCh7XG4gICAgICAgICAgeDogdGhpcy5jeCxcbiAgICAgICAgICB5OiB0aGlzLmN5LFxuICAgICAgICAgIHJhZGl1czogMjUsXG4gICAgICAgICAgbWF4UmFkaXVzOiB0aGlzLmFsdmVvbGlSYWRpdXMgKiAxLjksXG4gICAgICAgICAgY29sb3I6IDB4MzhlOGZmLFxuICAgICAgICAgIGFscGhhOiAwLjk1LFxuICAgICAgICB9KTtcbiAgICAgIH07XG4gICAgICBjb25zdCBvblRyZWcgPSAoKSA9PiB7XG4gICAgICAgIHRoaXMuc2hvY2tSaW5ncy5wdXNoKHtcbiAgICAgICAgICB4OiB0aGlzLmN4LFxuICAgICAgICAgIHk6IHRoaXMuY3ksXG4gICAgICAgICAgcmFkaXVzOiB0aGlzLmFsdmVvbGlSYWRpdXMgKiAxLjM1LFxuICAgICAgICAgIG1heFJhZGl1czogMjQsXG4gICAgICAgICAgY29sb3I6IDB4MzRmNWE1LFxuICAgICAgICAgIGFscGhhOiAwLjcyLFxuICAgICAgICB9KTtcbiAgICAgIH07XG4gICAgICBjb25zdCBvbkJvb3N0ID0gKCkgPT4ge1xuICAgICAgICB0aGlzLnNob2NrUmluZ3MucHVzaCh7XG4gICAgICAgICAgeDogdGhpcy5jeCxcbiAgICAgICAgICB5OiB0aGlzLmN5LFxuICAgICAgICAgIHJhZGl1czogMzAsXG4gICAgICAgICAgbWF4UmFkaXVzOiB0aGlzLmFsdmVvbGlSYWRpdXMgKiAxLjQ1LFxuICAgICAgICAgIGNvbG9yOiAweGZmM2I1YyxcbiAgICAgICAgICBhbHBoYTogMC43MixcbiAgICAgICAgfSk7XG4gICAgICB9O1xuICAgICAgY29uc3Qgb25TdXJnZSA9ICgpID0+IHtcbiAgICAgICAgdGhpcy5zdXJnZUZsYXNoID0gMS4wO1xuICAgICAgICB0aGlzLnNob2NrUmluZ3MucHVzaCh7XG4gICAgICAgICAgeDogdGhpcy5jeCxcbiAgICAgICAgICB5OiB0aGlzLmN5LFxuICAgICAgICAgIHJhZGl1czogMTgsXG4gICAgICAgICAgbWF4UmFkaXVzOiB0aGlzLmFsdmVvbGlSYWRpdXMgKiAxLjc1LFxuICAgICAgICAgIGNvbG9yOiAweGZmMjI1NSxcbiAgICAgICAgICBhbHBoYTogMC45LFxuICAgICAgICB9KTtcbiAgICAgIH07XG5cbiAgICAgIHRoaXMuc2ltLm9uKCdmbHVzaCcsIG9uRmx1c2gpO1xuICAgICAgdGhpcy5zaW0ub24oJ3RyZWdEZXBsb3knLCBvblRyZWcpO1xuICAgICAgdGhpcy5zaW0ub24oJ2Jvb3N0UHVsc2UnLCBvbkJvb3N0KTtcbiAgICAgIHRoaXMuc2ltLm9uKCdzdXJnZVB1bHNlJywgb25TdXJnZSk7XG5cbiAgICAgIHRoaXMudW5zdWJzLnB1c2goXG4gICAgICAgICgpID0+IHRoaXMuc2ltLm9mZignZmx1c2gnLCBvbkZsdXNoKSxcbiAgICAgICAgKCkgPT4gdGhpcy5zaW0ub2ZmKCd0cmVnRGVwbG95Jywgb25UcmVnKSxcbiAgICAgICAgKCkgPT4gdGhpcy5zaW0ub2ZmKCdib29zdFB1bHNlJywgb25Cb29zdCksXG4gICAgICAgICgpID0+IHRoaXMuc2ltLm9mZignc3VyZ2VQdWxzZScsIG9uU3VyZ2UpLFxuICAgICAgKTtcbiAgICB9XG5cbiAgICB0aGlzLmxheW91dFNjZW5lKHRoaXMuc2NhbGUud2lkdGgsIHRoaXMuc2NhbGUuaGVpZ2h0KTtcblxuICAgIHRoaXMuYm91bmRSZXNpemUgPSAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHtcbiAgICAgIHRoaXMubGF5b3V0U2NlbmUoZ2FtZVNpemUud2lkdGgsIGdhbWVTaXplLmhlaWdodCk7XG4gICAgfTtcbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCB0aGlzLmJvdW5kUmVzaXplKTtcblxuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuYm91bmRSZXNpemUpIHtcbiAgICAgICAgdGhpcy5zY2FsZS5vZmYoJ3Jlc2l6ZScsIHRoaXMuYm91bmRSZXNpemUpO1xuICAgICAgICB0aGlzLmJvdW5kUmVzaXplID0gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgZm9yIChjb25zdCBmbiBvZiB0aGlzLnVuc3VicykgZm4oKTtcbiAgICAgIHRoaXMudW5zdWJzID0gW107XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGxheW91dFNjZW5lKHc6IG51bWJlciwgaDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmJnIHx8ICF0aGlzLmFsdmVvbGkpIHJldHVybjtcblxuICAgIGNvbnN0IGNvbXBhY3RIID0gaCA8IDQ4MDtcbiAgICBjb25zdCBuYXJyb3dXID0gdyA8IDY0MDtcblxuICAgIC8vIENvdmVyIGJhY2tncm91bmQgcHJvcG9ydGlvbmFsbHlcbiAgICBjb25zdCBiZ1NjYWxlID0gTWF0aC5tYXgodyAvIDIwNDgsIGggLyAxMDI0KTtcbiAgICB0aGlzLmJnLnNldFBvc2l0aW9uKHcgKiAwLjUsIGggKiAwLjUpLnNldFNjYWxlKGJnU2NhbGUpO1xuXG4gICAgLy8gUmVzZXJ2ZSB0b3AgYmFyICh+NjhweCBkZXNrdG9wIC8gfjQ4cHggY29tcGFjdCkgYW5kIGJvdHRvbSBkZWNrICh+ODhweCBkZXNrdG9wIC8gfjY2cHggY29tcGFjdClcbiAgICBjb25zdCB0b3BTYWZlID0gY29tcGFjdEggPyA0OCA6IDc0O1xuICAgIGNvbnN0IGJvdHRvbVNhZmUgPSBjb21wYWN0SCA/IDY2IDogOTI7XG4gICAgY29uc3QgdXNhYmxlSCA9IE1hdGgubWF4KDE2MCwgaCAtIHRvcFNhZmUgLSBib3R0b21TYWZlKTtcblxuICAgIC8vIExlYXZlIHJvb20gb24gdGhlIHJpZ2h0IGZvciB0aGUgdmVydGljYWwgU3BPMiBjb2x1bW4gKyB3YXJuaW5nIGJ1YmJsZXNcbiAgICBjb25zdCBvMk1hcmdpblJpZ2h0ID0gbmFycm93VyA/IDM2IDogY29tcGFjdEggPyA0OCA6IDY4O1xuICAgIHRoaXMubzJYID0gdyAtIG8yTWFyZ2luUmlnaHQ7XG4gICAgdGhpcy5vMldpZHRoID0gY29tcGFjdEggPyAyNCA6IDMyO1xuICAgIHRoaXMubzJIZWlnaHQgPSBNYXRoLm1pbih1c2FibGVIICogMC43OCwgY29tcGFjdEggPyAxOTUgOiAzNTApO1xuICAgIHRoaXMubzJUb3AgPSB0b3BTYWZlICsgKHVzYWJsZUggLSB0aGlzLm8ySGVpZ2h0KSAqIDAuNTtcblxuICAgIC8vIENlbnRlciB0aGUgYWx2ZW9saSAmIGZ1bGNydW0gc2xpZ2h0bHkgbGVmdCBvZiB2aWV3cG9ydCBjZW50ZXIgc28gU3BPMiBtZXRlciBmZWVscyBiYWxhbmNlZFxuICAgIHRoaXMuY3ggPSBuYXJyb3dXID8gdyAqIDAuNDMgOiB3ICogMC40NjtcbiAgICB0aGlzLmN5ID0gdG9wU2FmZSArIHVzYWJsZUggKiAoY29tcGFjdEggPyAwLjM3IDogMC4zOSk7XG5cbiAgICBjb25zdCBtYXhBbHZlb2xpUHggPSBNYXRoLm1pbih1c2FibGVIICogKGNvbXBhY3RIID8gMC41OCA6IDAuNTQpLCAodyAtIDE0MCkgKiAwLjQ4LCAzMTApO1xuICAgIHRoaXMuYWx2ZW9saVNjYWxlID0gTWF0aC5tYXgoMC4yNCwgbWF4QWx2ZW9saVB4IC8gNTEyKTtcbiAgICB0aGlzLmFsdmVvbGlSYWRpdXMgPSBtYXhBbHZlb2xpUHggKiAwLjQ0O1xuICAgIHRoaXMuYWx2ZW9saS5zZXRQb3NpdGlvbih0aGlzLmN4LCB0aGlzLmN5KS5zZXRTY2FsZSh0aGlzLmFsdmVvbGlTY2FsZSk7XG5cbiAgICAvLyBCYWxhbmNlIFNjYWxlIEZ1bGNydW0gc2l0cyBkaXJlY3RseSBiZWxvdyB0aGUgYWx2ZW9saSBjbHVzdGVyXG4gICAgdGhpcy5mdWxjcnVtWCA9IHRoaXMuY3g7XG4gICAgdGhpcy5mdWxjcnVtWSA9IHRvcFNhZmUgKyB1c2FibGVIICogKGNvbXBhY3RIID8gMC44MCA6IDAuNzkpO1xuICAgIHRoaXMuZnVsY3J1bUhhbGZXID0gTWF0aC5taW4odyAqIDAuMjgsIGNvbXBhY3RIID8gMTQ1IDogMjEwKTtcblxuICAgIC8vIFBvc2l0aW9uIHN0YXRpYyBTcE8yIGxhYmVsc1xuICAgIHRoaXMudHh0TzJMYWJlbC5zZXRQb3NpdGlvbih0aGlzLm8yWCwgdGhpcy5vMlRvcCAtIChjb21wYWN0SCA/IDE0IDogMTgpKTtcbiAgICB0aGlzLnR4dE8yUGN0LnNldFBvc2l0aW9uKHRoaXMubzJYLCB0aGlzLm8yVG9wICsgdGhpcy5vMkhlaWdodCArIChjb21wYWN0SCA/IDE2IDogMjIpKTtcbiAgICB0aGlzLnR4dE8yUGN0LnNldEZvbnRTaXplKGNvbXBhY3RIID8gJzE0cHgnIDogJzE3cHgnKTtcblxuICAgIGNvbnN0IGljb25TY2FsZSA9IGNvbXBhY3RIID8gMC4xNCA6IDAuMTg7XG4gICAgZm9yIChjb25zdCBpY29uIG9mIHRoaXMuYWxlcnRJY29ucykge1xuICAgICAgaWNvbi5zZXRTY2FsZShpY29uU2NhbGUpO1xuICAgIH1cbiAgfVxuXG4gIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbihkZWx0YSAvIDEwMDAsIDAuMDUpO1xuICAgIHRoaXMuYW5pbVRpbWUgKz0gZHQ7XG5cbiAgICBpZiAodGhpcy5zaW0pIHtcbiAgICAgIHRoaXMuc2ltLnN0ZXAoZHQpO1xuICAgIH1cbiAgICBpZiAoIXRoaXMuc2ltKSByZXR1cm47XG5cbiAgICB0aGlzLmZsdXNoRmxhc2ggPSBNYXRoLm1heCgwLCB0aGlzLmZsdXNoRmxhc2ggLSBkdCAqIDEuNik7XG4gICAgdGhpcy5zdXJnZUZsYXNoID0gTWF0aC5tYXgoMCwgdGhpcy5zdXJnZUZsYXNoIC0gZHQgKiAxLjgpO1xuXG4gICAgdGhpcy5yZW5kZXJDb25kdWl0cygpO1xuICAgIHRoaXMucmVuZGVyQWx2ZW9saUFuZEZsdWlkKGR0KTtcbiAgICB0aGlzLnJlbmRlclBhcnRpY2xlcyhkdCk7XG4gICAgdGhpcy5yZW5kZXJTaG9ja1JpbmdzKGR0KTtcbiAgICB0aGlzLnJlbmRlckZ1bGNydW0oKTtcbiAgICB0aGlzLnJlbmRlck8yTWV0ZXIoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyQ29uZHVpdHMoKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMuY29uZHVpdHNHZng7XG4gICAgZy5jbGVhcigpO1xuXG4gICAgY29uc3QgdmlyYWxOb3JtID0gdGhpcy5zaW0udmlyYWxMb2FkIC8gMTAwO1xuICAgIGNvbnN0IGluZmxhbU5vcm0gPSB0aGlzLnNpbS5pbmZsYW1tYXRpb24gLyAxMDA7XG4gICAgY29uc3QgdHJlZ0FjdGl2ZSA9IHRoaXMuc2ltLmlucHV0cy50cmVnSG9sZCAmJiB0aGlzLnNpbS50cmVnUmVzZXJ2ZSA+IDE7XG4gICAgY29uc3QgYm9vc3RBY3RpdmUgPSB0aGlzLnNpbS5pbnB1dHMuYm9vc3RIb2xkO1xuXG4gICAgY29uc3QgbWF4VGlsdFJhZCA9IDAuMjM7XG4gICAgY29uc3QgYW5nbGUgPSB0aGlzLnNpbS5mdWxjcnVtQW5nbGUgKiBtYXhUaWx0UmFkO1xuICAgIGNvbnN0IGNvcyA9IE1hdGguY29zKGFuZ2xlKTtcbiAgICBjb25zdCBzaW4gPSBNYXRoLnNpbihhbmdsZSk7XG4gICAgY29uc3QgbGVmdFggPSB0aGlzLmZ1bGNydW1YIC0gdGhpcy5mdWxjcnVtSGFsZlcgKiBjb3M7XG4gICAgY29uc3QgbGVmdFkgPSB0aGlzLmZ1bGNydW1ZIC0gdGhpcy5mdWxjcnVtSGFsZlcgKiBzaW47XG4gICAgY29uc3QgcmlnaHRYID0gdGhpcy5mdWxjcnVtWCArIHRoaXMuZnVsY3J1bUhhbGZXICogY29zO1xuICAgIGNvbnN0IHJpZ2h0WSA9IHRoaXMuZnVsY3J1bVkgKyB0aGlzLmZ1bGNydW1IYWxmVyAqIHNpbjtcblxuICAgIC8vIExlZnQgZmVlZGJhY2sgbG9vcDogVmlyYWwgTG9hZCAtPiBBbHZlb2xpIChDcmltc29uL01hZ2VudGEpXG4gICAgY29uc3QgbGVmdFB0cyA9IHRoaXMuc2FtcGxlUXVhZChsZWZ0WCwgbGVmdFksIGxlZnRYIC0gNDUsIChsZWZ0WSArIHRoaXMuY3kpICogMC41LCB0aGlzLmN4IC0gdGhpcy5hbHZlb2xpUmFkaXVzICogMC43MiwgdGhpcy5jeSArIDEwLCAxOCk7XG4gICAgZy5saW5lU3R5bGUoYm9vc3RBY3RpdmUgPyA1IDogMywgMHhmZjNiNWMsIDAuMjIgKyB2aXJhbE5vcm0gKiAwLjQ1KTtcbiAgICB0aGlzLnN0cm9rZVBvbHlsaW5lKGcsIGxlZnRQdHMpO1xuXG4gICAgLy8gQW5pbWF0ZWQgcHVsc2VzIGFsb25nIHZpcmFsIGxvb3BcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDM7IGkrKykge1xuICAgICAgY29uc3QgdCA9ICh0aGlzLmFuaW1UaW1lICogKDAuNCArIHZpcmFsTm9ybSAqIDAuOSkgKyBpIC8gMykgJSAxO1xuICAgICAgY29uc3QgcCA9IHRoaXMuZXZhbFF1YWQobGVmdFgsIGxlZnRZLCBsZWZ0WCAtIDQ1LCAobGVmdFkgKyB0aGlzLmN5KSAqIDAuNSwgdGhpcy5jeCAtIHRoaXMuYWx2ZW9saVJhZGl1cyAqIDAuNzIsIHRoaXMuY3kgKyAxMCwgdCk7XG4gICAgICBnLmZpbGxTdHlsZSgweGZmNGQ3MywgMC41NSArIHZpcmFsTm9ybSAqIDAuNDUpO1xuICAgICAgZy5maWxsQ2lyY2xlKHAueCwgcC55LCAzLjUgKyB2aXJhbE5vcm0gKiAzKTtcbiAgICB9XG5cbiAgICAvLyBSaWdodCBmZWVkYmFjayBsb29wOiBDeXRva2luZSBTdG9ybSAtPiBBbHZlb2xpIChPcmFuZ2UtUmVkKVxuICAgIGNvbnN0IHJpZ2h0UHRzID0gdGhpcy5zYW1wbGVRdWFkKHJpZ2h0WCwgcmlnaHRZLCByaWdodFggKyA0NSwgKHJpZ2h0WSArIHRoaXMuY3kpICogMC41LCB0aGlzLmN4ICsgdGhpcy5hbHZlb2xpUmFkaXVzICogMC43MiwgdGhpcy5jeSArIDEwLCAxOCk7XG4gICAgZy5saW5lU3R5bGUoaW5mbGFtTm9ybSA+IDAuNTUgPyA1IDogMywgMHhmZjdiMzYsIDAuMjIgKyBpbmZsYW1Ob3JtICogMC41KTtcbiAgICB0aGlzLnN0cm9rZVBvbHlsaW5lKGcsIHJpZ2h0UHRzKTtcblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMzsgaSsrKSB7XG4gICAgICBjb25zdCB0ID0gKHRoaXMuYW5pbVRpbWUgKiAoMC40NSArIGluZmxhbU5vcm0gKiAxLjEpICsgaSAvIDMpICUgMTtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLmV2YWxRdWFkKHJpZ2h0WCwgcmlnaHRZLCByaWdodFggKyA0NSwgKHJpZ2h0WSArIHRoaXMuY3kpICogMC41LCB0aGlzLmN4ICsgdGhpcy5hbHZlb2xpUmFkaXVzICogMC43MiwgdGhpcy5jeSArIDEwLCB0KTtcbiAgICAgIGcuZmlsbFN0eWxlKDB4ZmY4ZTQyLCAwLjU1ICsgaW5mbGFtTm9ybSAqIDAuNDUpO1xuICAgICAgZy5maWxsQ2lyY2xlKHAueCwgcC55LCAzLjUgKyBpbmZsYW1Ob3JtICogMy41KTtcbiAgICB9XG5cbiAgICAvLyBDZW50ZXIgVC1SZWcgQW50aS1JbmZsYW1tYXRvcnkgQ29uZHVpdCAoQ3lhbi9FbWVyYWxkKVxuICAgIGNvbnN0IGN5Qm90dG9tID0gdGhpcy5mdWxjcnVtWSAtIDEyO1xuICAgIGcubGluZVN0eWxlKHRyZWdBY3RpdmUgPyA2IDogMi41LCAweDM4ZThmZiwgdHJlZ0FjdGl2ZSA/IDAuODUgOiAwLjI1KTtcbiAgICBnLmxpbmVCZXR3ZWVuKHRoaXMuY3gsIGN5Qm90dG9tLCB0aGlzLmN4LCB0aGlzLmN5ICsgdGhpcy5hbHZlb2xpUmFkaXVzICogMC43NSk7XG4gICAgaWYgKHRyZWdBY3RpdmUgfHwgdGhpcy5zaW0uaW5Ib21lb3N0YXNpcykge1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCAzOyBpKyspIHtcbiAgICAgICAgY29uc3QgdCA9ICh0aGlzLmFuaW1UaW1lICogKHRyZWdBY3RpdmUgPyAxLjggOiAwLjcpICsgaSAvIDMpICUgMTtcbiAgICAgICAgY29uc3QgcHkgPSBQaGFzZXIuTWF0aC5MaW5lYXIoY3lCb3R0b20sIHRoaXMuY3kgKyB0aGlzLmFsdmVvbGlSYWRpdXMgKiAwLjY1LCB0KTtcbiAgICAgICAgZy5maWxsU3R5bGUoMHgzOGU4ZmYsIHRyZWdBY3RpdmUgPyAwLjk1IDogMC41KTtcbiAgICAgICAgZy5maWxsQ2lyY2xlKHRoaXMuY3gsIHB5LCB0cmVnQWN0aXZlID8gNSA6IDMpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIE94eWdlbiB0cmFuc2ZlciBsaW5rOiBBbHZlb2xpIC0+IFNwTzIgTWV0ZXJcbiAgICBjb25zdCBvMk1pZFkgPSB0aGlzLm8yVG9wICsgdGhpcy5vMkhlaWdodCAqIDAuNTtcbiAgICBjb25zdCBvMk5vcm0gPSB0aGlzLnNpbS5veHlnZW4gLyAxMDA7XG4gICAgY29uc3QgbzJDb2xvciA9IG8yTm9ybSA+IDAuNyA/IDB4MzhlOGZmIDogbzJOb3JtID4gMC40MiA/IDB4ZmZiODMwIDogMHhmZjNiNWM7XG4gICAgY29uc3QgbzJQdHMgPSB0aGlzLnNhbXBsZVF1YWQodGhpcy5jeCArIHRoaXMuYWx2ZW9saVJhZGl1cyAqIDAuODUsIHRoaXMuY3kgLSAxMCwgKHRoaXMuY3ggKyB0aGlzLm8yWCkgKiAwLjUyLCB0aGlzLmN5IC0gMzAsIHRoaXMubzJYIC0gdGhpcy5vMldpZHRoICogMC43LCBvMk1pZFksIDE2KTtcbiAgICBnLmxpbmVTdHlsZSgyLjUsIG8yQ29sb3IsIDAuMjggKyBvMk5vcm0gKiAwLjMpO1xuICAgIHRoaXMuc3Ryb2tlUG9seWxpbmUoZywgbzJQdHMpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMjsgaSsrKSB7XG4gICAgICBjb25zdCB0ID0gKHRoaXMuYW5pbVRpbWUgKiAoMC4zNSArIG8yTm9ybSAqIDAuNjUpICsgaSAqIDAuNSkgJSAxO1xuICAgICAgY29uc3QgcCA9IHRoaXMuZXZhbFF1YWQodGhpcy5jeCArIHRoaXMuYWx2ZW9saVJhZGl1cyAqIDAuODUsIHRoaXMuY3kgLSAxMCwgKHRoaXMuY3ggKyB0aGlzLm8yWCkgKiAwLjUyLCB0aGlzLmN5IC0gMzAsIHRoaXMubzJYIC0gdGhpcy5vMldpZHRoICogMC43LCBvMk1pZFksIHQpO1xuICAgICAgZy5maWxsU3R5bGUobzJDb2xvciwgMC44NSk7XG4gICAgICBnLmZpbGxDaXJjbGUocC54LCBwLnksIDMuNSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJBbHZlb2xpQW5kRmx1aWQoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGluZmxhbU5vcm0gPSB0aGlzLnNpbS5pbmZsYW1tYXRpb24gLyAxMDA7XG4gICAgY29uc3QgZmx1aWROb3JtID0gdGhpcy5zaW0uYWx2ZW9sYXJGbHVpZCAvIDEwMDtcbiAgICBjb25zdCBvMk5vcm0gPSB0aGlzLnNpbS5veHlnZW4gLyAxMDA7XG5cbiAgICAvLyBCcmVhdGhpbmcgcmF0ZSBzcGVlZHMgdXAgYXMgb3h5Z2VuIGRyb3BzICh0YWNoeXBuZWEhKVxuICAgIGNvbnN0IGJyZWF0aEZyZXEgPSAxLjggKyAoMSAtIG8yTm9ybSkgKiAyLjg7XG4gICAgY29uc3QgYnJlYXRoQW1wID0gMC4wMzIgKyAoMSAtIGZsdWlkTm9ybSkgKiAwLjAxODtcbiAgICBjb25zdCBicmVhdGggPSAxICsgTWF0aC5zaW4odGhpcy5hbmltVGltZSAqIGJyZWF0aEZyZXEpICogYnJlYXRoQW1wO1xuICAgIHRoaXMuYWx2ZW9saS5zZXRTY2FsZSh0aGlzLmFsdmVvbGlTY2FsZSAqIGJyZWF0aCk7XG5cbiAgICAvLyBTdWJ0bGUgdGludCBzaGlmdDogaGVhbHRoeSBjeWFuLXdoaXRlIC0+IGluZmxhbWVkIGNyaW1zb24gLT4gZW1lcmdlbmN5IGZsdXNoIGJyaWdodCBjeWFuXG4gICAgaWYgKHRoaXMuZmx1c2hGbGFzaCA+IDAuMDUpIHtcbiAgICAgIHRoaXMuYWx2ZW9saS5zZXRUaW50KDB4ODhmN2ZmKTtcbiAgICB9IGVsc2UgaWYgKHRoaXMuc3VyZ2VGbGFzaCA+IDAuMSB8fCBpbmZsYW1Ob3JtID4gMC42OCkge1xuICAgICAgdGhpcy5hbHZlb2xpLnNldFRpbnQoMHhmZjlhYTgpO1xuICAgIH0gZWxzZSBpZiAodGhpcy5zaW0uaW5Ib21lb3N0YXNpcykge1xuICAgICAgdGhpcy5hbHZlb2xpLnNldFRpbnQoMHhkNmZmZjIpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmFsdmVvbGkuY2xlYXJUaW50KCk7XG4gICAgfVxuXG4gICAgLy8gQW1iaWVudCBjaGFtYmVyIHJpbmcgZ2xvdyBiZWhpbmQgYWx2ZW9saVxuICAgIGNvbnN0IGdsb3cgPSB0aGlzLmFsdmVvbGlHbG93O1xuICAgIGdsb3cuY2xlYXIoKTtcbiAgICBjb25zdCBoYWxvQ29sb3IgPSB0aGlzLnNpbS5pbkhvbWVvc3Rhc2lzXG4gICAgICA/IDB4MzRmNWE1XG4gICAgICA6IGluZmxhbU5vcm0gPiAwLjZcbiAgICAgICAgPyAweGZmM2I1Y1xuICAgICAgICA6IDB4MzhlOGZmO1xuICAgIGdsb3cuZmlsbFN0eWxlKGhhbG9Db2xvciwgMC4wOCArIDAuMDUgKiBNYXRoLnNpbih0aGlzLmFuaW1UaW1lICogMi4yKSk7XG4gICAgZ2xvdy5maWxsQ2lyY2xlKHRoaXMuY3gsIHRoaXMuY3ksIHRoaXMuYWx2ZW9saVJhZGl1cyAqIDEuMjUpO1xuICAgIGdsb3cubGluZVN0eWxlKDEuNSwgaGFsb0NvbG9yLCAwLjMpO1xuICAgIGdsb3cuc3Ryb2tlQ2lyY2xlKHRoaXMuY3gsIHRoaXMuY3ksIHRoaXMuYWx2ZW9saVJhZGl1cyAqIDEuMTgpO1xuXG4gICAgLy8gRHluYW1pYyBBbHZlb2xhciBGbHVpZCAocHVsbW9uYXJ5IGVkZW1hKSByZW5kZXJlZCBhcyBhIHNtb290aCBsaXF1aWQgcG9seWdvbiBpbnNpZGUgdGhlIGNpcmN1bGFyIGJhc2luXG4gICAgY29uc3QgZmcgPSB0aGlzLmZsdWlkR2Z4O1xuICAgIGZnLmNsZWFyKCk7XG5cbiAgICBjb25zdCByID0gdGhpcy5hbHZlb2xpUmFkaXVzICogMC45NDtcbiAgICBpZiAoZmx1aWROb3JtID4gMC4wMikge1xuICAgICAgY29uc3QgY2xhbXBlZEZsdWlkID0gTWF0aC5taW4oMC45NywgZmx1aWROb3JtKTtcbiAgICAgIGNvbnN0IGZpbGxIZWlnaHQgPSByICogMiAqIGNsYW1wZWRGbHVpZDtcbiAgICAgIGNvbnN0IHRvcFkgPSB0aGlzLmN5ICsgciAtIGZpbGxIZWlnaHQ7XG4gICAgICBjb25zdCBmbHVpZENvbG9yID0gaW5mbGFtTm9ybSA+IDAuNiA/IDB4ZmY1YTZlIDogMHgyZWM4ZmY7XG4gICAgICBjb25zdCBmbHVpZEFscGhhID0gMC4yNCArIGZsdWlkTm9ybSAqIDAuMzQ7XG5cbiAgICAgIGNvbnN0IHNpblRoZXRhID0gUGhhc2VyLk1hdGguQ2xhbXAoKHRvcFkgLSB0aGlzLmN5KSAvIHIsIC0wLjk4LCAwLjk4KTtcbiAgICAgIGNvbnN0IHJpZ2h0QW5nbGUgPSBNYXRoLmFzaW4oc2luVGhldGEpO1xuICAgICAgY29uc3QgbGVmdEFuZ2xlID0gTWF0aC5QSSAtIHJpZ2h0QW5nbGU7XG5cbiAgICAgIC8vIFNtb290aCBwb2x5Z29uOiBzdXJmYWNlIHdhdmUgbGVmdC0+cmlnaHQsIHRoZW4gY2lyY3VsYXIgYXJjIHJpZ2h0LT5ib3R0b20tPmxlZnRcbiAgICAgIGZnLmZpbGxTdHlsZShmbHVpZENvbG9yLCBmbHVpZEFscGhhKTtcbiAgICAgIGZnLmJlZ2luUGF0aCgpO1xuICAgICAgY29uc3Qgd2F2ZVN0ZXBzID0gMTY7XG4gICAgICBjb25zdCBsZWZ0RWRnZVggPSB0aGlzLmN4ICsgTWF0aC5jb3MobGVmdEFuZ2xlKSAqIHI7XG4gICAgICBjb25zdCByaWdodEVkZ2VYID0gdGhpcy5jeCArIE1hdGguY29zKHJpZ2h0QW5nbGUpICogcjtcbiAgICAgIGZvciAobGV0IHMgPSAwOyBzIDw9IHdhdmVTdGVwczsgcysrKSB7XG4gICAgICAgIGNvbnN0IGZyYWMgPSBzIC8gd2F2ZVN0ZXBzO1xuICAgICAgICBjb25zdCB4ID0gUGhhc2VyLk1hdGguTGluZWFyKGxlZnRFZGdlWCwgcmlnaHRFZGdlWCwgZnJhYyk7XG4gICAgICAgIGNvbnN0IGVkZ2VGYWRlID0gTWF0aC5zaW4oZnJhYyAqIE1hdGguUEkpO1xuICAgICAgICBjb25zdCB5ID0gdG9wWSArIE1hdGguc2luKHRoaXMuYW5pbVRpbWUgKiA1ICsgZnJhYyAqIE1hdGguUEkgKiAzKSAqIDMuMCAqIGVkZ2VGYWRlO1xuICAgICAgICBpZiAocyA9PT0gMCkgZmcubW92ZVRvKHgsIHkpO1xuICAgICAgICBlbHNlIGZnLmxpbmVUbyh4LCB5KTtcbiAgICAgIH1cbiAgICAgIGNvbnN0IGFyY1N0ZXBzID0gMjg7XG4gICAgICBmb3IgKGxldCBhID0gMTsgYSA8PSBhcmNTdGVwczsgYSsrKSB7XG4gICAgICAgIGNvbnN0IGFuZyA9IFBoYXNlci5NYXRoLkxpbmVhcihyaWdodEFuZ2xlLCBsZWZ0QW5nbGUsIGEgLyBhcmNTdGVwcyk7XG4gICAgICAgIGZnLmxpbmVUbyh0aGlzLmN4ICsgTWF0aC5jb3MoYW5nKSAqIHIsIHRoaXMuY3kgKyBNYXRoLnNpbihhbmcpICogcik7XG4gICAgICB9XG4gICAgICBmZy5jbG9zZVBhdGgoKTtcbiAgICAgIGZnLmZpbGxQYXRoKCk7XG5cbiAgICAgIC8vIEdsb3dpbmcgZmx1aWQgc3VyZmFjZSBtZW5pc2N1cyBsaW5lXG4gICAgICBmZy5saW5lU3R5bGUoMi41LCBpbmZsYW1Ob3JtID4gMC42ID8gMHhmZmE2YjMgOiAweDhlZjNmZiwgMC44OCk7XG4gICAgICBmZy5iZWdpblBhdGgoKTtcbiAgICAgIGZvciAobGV0IHMgPSAwOyBzIDw9IHdhdmVTdGVwczsgcysrKSB7XG4gICAgICAgIGNvbnN0IGZyYWMgPSBzIC8gd2F2ZVN0ZXBzO1xuICAgICAgICBjb25zdCB4ID0gUGhhc2VyLk1hdGguTGluZWFyKGxlZnRFZGdlWCwgcmlnaHRFZGdlWCwgZnJhYyk7XG4gICAgICAgIGNvbnN0IGVkZ2VGYWRlID0gTWF0aC5zaW4oZnJhYyAqIE1hdGguUEkpO1xuICAgICAgICBjb25zdCB5ID0gdG9wWSArIE1hdGguc2luKHRoaXMuYW5pbVRpbWUgKiA1ICsgZnJhYyAqIE1hdGguUEkgKiAzKSAqIDMuMCAqIGVkZ2VGYWRlO1xuICAgICAgICBpZiAocyA9PT0gMCkgZmcubW92ZVRvKHgsIHkpO1xuICAgICAgICBlbHNlIGZnLmxpbmVUbyh4LCB5KTtcbiAgICAgIH1cbiAgICAgIGZnLnN0cm9rZVBhdGgoKTtcblxuICAgICAgLy8gUmlzaW5nIGVkZW1hIGJ1YmJsZXMgaW5zaWRlIGZsdWlkXG4gICAgICBmZy5maWxsU3R5bGUoMHhkNmY5ZmYsIDAuNTUpO1xuICAgICAgZm9yIChjb25zdCBiIG9mIHRoaXMuZWRlbWFCdWJibGVzKSB7XG4gICAgICAgIGIueU5vcm0gLT0gYi5zcGVlZCAqIGR0ICogKDAuNiArIGZsdWlkTm9ybSk7XG4gICAgICAgIGlmIChiLnlOb3JtIDwgMCkge1xuICAgICAgICAgIGIueU5vcm0gPSAxO1xuICAgICAgICAgIGIueE5vcm0gPSAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAxLjQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYnkgPSB0b3BZICsgYi55Tm9ybSAqIGZpbGxIZWlnaHQ7XG4gICAgICAgIGNvbnN0IGR5ID0gYnkgLSB0aGlzLmN5O1xuICAgICAgICBpZiAoTWF0aC5hYnMoZHkpIDwgciAqIDAuOSkge1xuICAgICAgICAgIGNvbnN0IG1heFcgPSBNYXRoLnNxcnQoTWF0aC5tYXgoMCwgciAqIHIgLSBkeSAqIGR5KSkgKiAwLjgyO1xuICAgICAgICAgIGNvbnN0IGJ4ID0gdGhpcy5jeCArIGNsYW1wTm9ybShiLnhOb3JtKSAqIG1heFc7XG4gICAgICAgICAgZmcuZmlsbENpcmNsZShieCwgYnksIGIuciAqICgwLjcgKyBmbHVpZE5vcm0gKiAwLjUpKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIC8vIEZsdWlkIHBlcmNlbnRhZ2UgcmVhZG91dCB0dWNrZWQgY2xlYW5seSB1bmRlciB0aGUgYWx2ZW9saVxuICAgIHRoaXMudHh0Rmx1aWQuc2V0UG9zaXRpb24odGhpcy5jeCwgdGhpcy5jeSArIHRoaXMuYWx2ZW9saVJhZGl1cyAqIDEuMTMpO1xuICAgIHRoaXMudHh0Rmx1aWQuc2V0VGV4dChgQUxWRU9MQVIgRkxVSUQgJHtNYXRoLnJvdW5kKHRoaXMuc2ltLmFsdmVvbGFyRmx1aWQpfSVgKTtcbiAgICB0aGlzLnR4dEZsdWlkLnNldENvbG9yKHRoaXMuc2ltLmFsdmVvbGFyRmx1aWQgPiA1NSA/ICcjZmY3YTkyJyA6IHRoaXMuc2ltLmFsdmVvbGFyRmx1aWQgPiAzMCA/ICcjZmZiODMwJyA6ICcjN2JlMGZmJyk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclBhcnRpY2xlcyhkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgdmlyYWxDb3VudCA9IE1hdGgucm91bmQoKHRoaXMuc2ltLnZpcmFsTG9hZCAvIDEwMCkgKiB0aGlzLnZpcnVzUG9vbC5sZW5ndGgpO1xuICAgIGNvbnN0IGltbXVuZUNvdW50ID0gTWF0aC5yb3VuZCgodGhpcy5zaW0uaW5mbGFtbWF0aW9uIC8gMTAwKSAqIHRoaXMuaW1tdW5lUG9vbC5sZW5ndGgpO1xuICAgIGNvbnN0IHRyZWdBY3RpdmUgPSB0aGlzLnNpbS5pbnB1dHMudHJlZ0hvbGQgJiYgdGhpcy5zaW0udHJlZ1Jlc2VydmUgPiAxO1xuICAgIGNvbnN0IHRyZWdDb3VudCA9IHRyZWdBY3RpdmUgPyB0aGlzLnRyZWdQb29sLmxlbmd0aCA6IHRoaXMuc2ltLmluSG9tZW9zdGFzaXMgPyA0IDogMjtcblxuICAgIGNvbnN0IHNjYWxlRmFjdG9yID0gdGhpcy5hbHZlb2xpU2NhbGUgLyAwLjU2O1xuXG4gICAgLy8gVmlydXMgY2VsbHMgb3JiaXRpbmcgYW5kIHByZXNzaW5nIGlud2FyZFxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy52aXJ1c1Bvb2wubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLnZpcnVzUG9vbFtpXTtcbiAgICAgIGNvbnN0IGFjdGl2ZSA9IGkgPCB2aXJhbENvdW50O1xuICAgICAgY29uc3QgdGFyZ2V0QWxwaGEgPSBhY3RpdmUgPyAwLjkyIDogMDtcbiAgICAgIHAuc3ByaXRlLmFscGhhICs9ICh0YXJnZXRBbHBoYSAtIHAuc3ByaXRlLmFscGhhKSAqIE1hdGgubWluKDEsIGR0ICogNik7XG4gICAgICBpZiAocC5zcHJpdGUuYWxwaGEgPCAwLjAyKSBjb250aW51ZTtcblxuICAgICAgcC5hbmdsZSArPSBwLnNwZWVkICogZHQgKiAoMC44ICsgKHRoaXMuc2ltLnZpcmFsTG9hZCAvIDEwMCkgKiAwLjkpO1xuICAgICAgY29uc3QgcmFkID0gdGhpcy5hbHZlb2xpUmFkaXVzICogcC5yYWRpdXMgKiAoMS4xNSAtICh0aGlzLnNpbS52aXJhbExvYWQgLyAxMDApICogMC4yNSk7XG4gICAgICBjb25zdCB4ID0gdGhpcy5jeCArIE1hdGguY29zKHAuYW5nbGUpICogcmFkO1xuICAgICAgY29uc3QgeSA9IHRoaXMuY3kgKyBNYXRoLnNpbihwLmFuZ2xlKSAqIHJhZCAqIDAuODU7XG4gICAgICBwLnNwcml0ZS5zZXRQb3NpdGlvbih4LCB5KTtcbiAgICAgIHAuc3ByaXRlLnNldFNjYWxlKHAuYmFzZVNjYWxlICogc2NhbGVGYWN0b3IgKiAoMC45MiArIDAuMTIgKiBNYXRoLnNpbih0aGlzLmFuaW1UaW1lICogNCArIHAucGhhc2UpKSk7XG4gICAgICBwLnNwcml0ZS5yb3RhdGlvbiA9IHAuYW5nbGUgKiAwLjY7XG4gICAgfVxuXG4gICAgLy8gUHJvLWluZmxhbW1hdG9yeSBpbW11bmUgbWFjcm9waGFnZXMgc3dhcm1pbmcgaW50byBhbHZlb2xpXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLmltbXVuZVBvb2wubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLmltbXVuZVBvb2xbaV07XG4gICAgICBjb25zdCBhY3RpdmUgPSBpIDwgaW1tdW5lQ291bnQ7XG4gICAgICBjb25zdCB0YXJnZXRBbHBoYSA9IGFjdGl2ZSA/IDAuOTIgOiAwO1xuICAgICAgcC5zcHJpdGUuYWxwaGEgKz0gKHRhcmdldEFscGhhIC0gcC5zcHJpdGUuYWxwaGEpICogTWF0aC5taW4oMSwgZHQgKiA2KTtcbiAgICAgIGlmIChwLnNwcml0ZS5hbHBoYSA8IDAuMDIpIGNvbnRpbnVlO1xuXG4gICAgICBwLmFuZ2xlICs9IHAuc3BlZWQgKiBkdCAqICgwLjggKyAodGhpcy5zaW0uaW5mbGFtbWF0aW9uIC8gMTAwKSAqIDEuMSk7XG4gICAgICBjb25zdCByYWQgPSB0aGlzLmFsdmVvbGlSYWRpdXMgKiBwLnJhZGl1cyAqICgxLjIgLSAodGhpcy5zaW0uaW5mbGFtbWF0aW9uIC8gMTAwKSAqIDAuMzUpO1xuICAgICAgY29uc3QgeCA9IHRoaXMuY3ggKyBNYXRoLmNvcyhwLmFuZ2xlKSAqIHJhZDtcbiAgICAgIGNvbnN0IHkgPSB0aGlzLmN5ICsgTWF0aC5zaW4ocC5hbmdsZSkgKiByYWQgKiAwLjg4O1xuICAgICAgcC5zcHJpdGUuc2V0UG9zaXRpb24oeCwgeSk7XG4gICAgICBwLnNwcml0ZS5zZXRTY2FsZShwLmJhc2VTY2FsZSAqIHNjYWxlRmFjdG9yICogKDAuOTQgKyAwLjE0ICogTWF0aC5jb3ModGhpcy5hbmltVGltZSAqIDUgKyBwLnBoYXNlKSkpO1xuICAgICAgcC5zcHJpdGUucm90YXRpb24gPSAtcC5hbmdsZSAqIDAuODtcbiAgICB9XG5cbiAgICAvLyBSZWd1bGF0b3J5IFQtQ2VsbHMgY2FsbWluZyB0aGUgb3V0ZXIgcGVyaW1ldGVyXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLnRyZWdQb29sLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy50cmVnUG9vbFtpXTtcbiAgICAgIGNvbnN0IGFjdGl2ZSA9IGkgPCB0cmVnQ291bnQ7XG4gICAgICBjb25zdCB0YXJnZXRBbHBoYSA9IGFjdGl2ZSA/ICh0cmVnQWN0aXZlID8gMC45NSA6IDAuNTUpIDogMDtcbiAgICAgIHAuc3ByaXRlLmFscGhhICs9ICh0YXJnZXRBbHBoYSAtIHAuc3ByaXRlLmFscGhhKSAqIE1hdGgubWluKDEsIGR0ICogOCk7XG4gICAgICBpZiAocC5zcHJpdGUuYWxwaGEgPCAwLjAyKSBjb250aW51ZTtcblxuICAgICAgcC5hbmdsZSArPSBwLnNwZWVkICogZHQgKiAodHJlZ0FjdGl2ZSA/IDEuOCA6IDAuNjUpO1xuICAgICAgY29uc3QgcmFkID0gdGhpcy5hbHZlb2xpUmFkaXVzICogKHRyZWdBY3RpdmUgPyAwLjg4IDogMS4xMik7XG4gICAgICBjb25zdCB4ID0gdGhpcy5jeCArIE1hdGguY29zKHAuYW5nbGUpICogcmFkO1xuICAgICAgY29uc3QgeSA9IHRoaXMuY3kgKyBNYXRoLnNpbihwLmFuZ2xlKSAqIHJhZCAqIDAuOTI7XG4gICAgICBwLnNwcml0ZS5zZXRQb3NpdGlvbih4LCB5KTtcbiAgICAgIHAuc3ByaXRlLnNldFNjYWxlKHAuYmFzZVNjYWxlICogc2NhbGVGYWN0b3IgKiAodHJlZ0FjdGl2ZSA/IDEuMTIgOiAwLjg4KSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJTaG9ja1JpbmdzKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5meEdmeDtcbiAgICBnLmNsZWFyKCk7XG4gICAgZm9yIChsZXQgaSA9IHRoaXMuc2hvY2tSaW5ncy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcmluZyA9IHRoaXMuc2hvY2tSaW5nc1tpXTtcbiAgICAgIHJpbmcucmFkaXVzICs9IChyaW5nLm1heFJhZGl1cyAtIHJpbmcucmFkaXVzKSAqIE1hdGgubWluKDEsIGR0ICogNi41KTtcbiAgICAgIHJpbmcuYWxwaGEgLT0gZHQgKiAxLjQ1O1xuICAgICAgaWYgKHJpbmcuYWxwaGEgPD0gMC4wMikge1xuICAgICAgICB0aGlzLnNob2NrUmluZ3Muc3BsaWNlKGksIDEpO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cbiAgICAgIGcubGluZVN0eWxlKDMsIHJpbmcuY29sb3IsIHJpbmcuYWxwaGEpO1xuICAgICAgZy5zdHJva2VDaXJjbGUocmluZy54LCByaW5nLnksIHJpbmcucmFkaXVzKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckZ1bGNydW0oKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMuZnVsY3J1bUdmeDtcbiAgICBnLmNsZWFyKCk7XG5cbiAgICBjb25zdCBmeCA9IHRoaXMuZnVsY3J1bVg7XG4gICAgY29uc3QgZnkgPSB0aGlzLmZ1bGNydW1ZO1xuICAgIGNvbnN0IGh3ID0gdGhpcy5mdWxjcnVtSGFsZlc7XG4gICAgY29uc3QgbWF4VGlsdFJhZCA9IDAuMjM7IC8vIH4xMyBkZWdyZWVzIHZpc3VhbCB0aWx0XG4gICAgY29uc3QgYW5nbGUgPSB0aGlzLnNpbS5mdWxjcnVtQW5nbGUgKiBtYXhUaWx0UmFkO1xuXG4gICAgLy8gSG9tZW9zdGFzaXMgcmVmZXJlbmNlIGFyYyBiZWhpbmQgdGhlIHBpdm90XG4gICAgZy5saW5lU3R5bGUoNiwgMHgzNGY1YTUsIHRoaXMuc2ltLmluSG9tZW9zdGFzaXMgPyAwLjQ4IDogMC4xNik7XG4gICAgZy5iZWdpblBhdGgoKTtcbiAgICBnLmFyYyhmeCwgZnksIDQ2LCAtTWF0aC5QSSAqIDAuNjIsIC1NYXRoLlBJICogMC4zOCwgZmFsc2UpO1xuICAgIGcuc3Ryb2tlUGF0aCgpO1xuXG4gICAgLy8gRnVsY3J1bSB0cmlhbmd1bGFyIGJhc2UgcGVkZXN0YWxcbiAgICBnLmZpbGxTdHlsZSgweDEzMjYzZCwgMC45NSk7XG4gICAgZy5saW5lU3R5bGUoMiwgdGhpcy5zaW0uaW5Ib21lb3N0YXNpcyA/IDB4MzRmNWE1IDogMHgzOGU4ZmYsIDAuOCk7XG4gICAgZy5iZWdpblBhdGgoKTtcbiAgICBnLm1vdmVUbyhmeCwgZnkgKyAyKTtcbiAgICBnLmxpbmVUbyhmeCAtIDIwLCBmeSArIDI2KTtcbiAgICBnLmxpbmVUbyhmeCArIDIwLCBmeSArIDI2KTtcbiAgICBnLmNsb3NlUGF0aCgpO1xuICAgIGcuZmlsbFBhdGgoKTtcbiAgICBnLnN0cm9rZVBhdGgoKTtcblxuICAgIC8vIEJlYW0gZW5kcG9pbnRzIHJvdGF0ZWQgYXJvdW5kIHBpdm90XG4gICAgY29uc3QgY29zID0gTWF0aC5jb3MoYW5nbGUpO1xuICAgIGNvbnN0IHNpbiA9IE1hdGguc2luKGFuZ2xlKTtcbiAgICBjb25zdCBseCA9IGZ4IC0gaHcgKiBjb3M7XG4gICAgY29uc3QgbHkgPSBmeSAtIGh3ICogc2luO1xuICAgIGNvbnN0IHJ4ID0gZnggKyBodyAqIGNvcztcbiAgICBjb25zdCByeSA9IGZ5ICsgaHcgKiBzaW47XG5cbiAgICAvLyBCZWFtIGdsb3cgKyBjb3JlIGJhclxuICAgIGNvbnN0IGJlYW1Db2xvciA9IHRoaXMuc2ltLmluSG9tZW9zdGFzaXNcbiAgICAgID8gMHgzNGY1YTVcbiAgICAgIDogdGhpcy5zaW0uZnVsY3J1bUFuZ2xlID4gMC4zNVxuICAgICAgICA/IDB4ZmY3YjM2XG4gICAgICAgIDogdGhpcy5zaW0uZnVsY3J1bUFuZ2xlIDwgLTAuMzVcbiAgICAgICAgICA/IDB4ZmYzYjVjXG4gICAgICAgICAgOiAweDM4ZThmZjtcblxuICAgIGcubGluZVN0eWxlKDksIGJlYW1Db2xvciwgMC4yMik7XG4gICAgZy5saW5lQmV0d2VlbihseCwgbHksIHJ4LCByeSk7XG4gICAgZy5saW5lU3R5bGUoNCwgYmVhbUNvbG9yLCAwLjk1KTtcbiAgICBnLmxpbmVCZXR3ZWVuKGx4LCBseSwgcngsIHJ5KTtcblxuICAgIC8vIExlZnQgUGFuIChWaXJhbCBMb2FkKVxuICAgIGcuZmlsbFN0eWxlKDB4MmEwZjFjLCAwLjkyKTtcbiAgICBnLmxpbmVTdHlsZSgyLCAweGZmM2I1YywgMC45NSk7XG4gICAgZy5maWxsQ2lyY2xlKGx4LCBseSwgMTQpO1xuICAgIGcuc3Ryb2tlQ2lyY2xlKGx4LCBseSwgMTQpO1xuICAgIGcuZmlsbFN0eWxlKDB4ZmYzYjVjLCAwLjg1KTtcbiAgICBnLmZpbGxDaXJjbGUobHgsIGx5LCA0ICsgKHRoaXMuc2ltLnZpcmFsTG9hZCAvIDEwMCkgKiA3KTtcblxuICAgIC8vIFJpZ2h0IFBhbiAoQ3l0b2tpbmUgLyBJbW11bmUpXG4gICAgZy5maWxsU3R5bGUoMHgyZTE3MGMsIDAuOTIpO1xuICAgIGcubGluZVN0eWxlKDIsIDB4ZmY4YzQyLCAwLjk1KTtcbiAgICBnLmZpbGxDaXJjbGUocngsIHJ5LCAxNCk7XG4gICAgZy5zdHJva2VDaXJjbGUocngsIHJ5LCAxNCk7XG4gICAgZy5maWxsU3R5bGUoMHhmZjhjNDIsIDAuODUpO1xuICAgIGcuZmlsbENpcmNsZShyeCwgcnksIDQgKyAodGhpcy5zaW0uaW5mbGFtbWF0aW9uIC8gMTAwKSAqIDcpO1xuXG4gICAgLy8gQ2VudGVyIHBpdm90IHJpbmdcbiAgICBnLmZpbGxTdHlsZSgweDBiMWEyZCwgMSk7XG4gICAgZy5saW5lU3R5bGUoMi41LCAweDM4ZThmZiwgMSk7XG4gICAgZy5maWxsQ2lyY2xlKGZ4LCBmeSwgOSk7XG4gICAgZy5zdHJva2VDaXJjbGUoZngsIGZ5LCA5KTtcblxuICAgIC8vIFNsaWRpbmcgRXF1aWxpYnJpdW0gQmVhZCBhbG9uZyBiZWFtXG4gICAgY29uc3QgYmVhZERpc3QgPSB0aGlzLnNpbS5mdWxjcnVtQW5nbGUgKiAoaHcgLSAyNik7XG4gICAgY29uc3QgYnggPSBmeCArIGJlYWREaXN0ICogY29zO1xuICAgIGNvbnN0IGJ5ID0gZnkgKyBiZWFkRGlzdCAqIHNpbjtcbiAgICBnLmZpbGxTdHlsZSgweGZmZmZmZiwgMC45NSk7XG4gICAgZy5maWxsQ2lyY2xlKGJ4LCBieSwgNS41KTtcblxuICAgIC8vIFBvc2l0aW9uIGZ1bGNydW0gbGFiZWxzXG4gICAgdGhpcy50eHRWaXJhbC5zZXRQb3NpdGlvbihseCwgbHkgKyAyNSkuc2V0VGV4dChgVklSVVMgJHtNYXRoLnJvdW5kKHRoaXMuc2ltLnZpcmFsTG9hZCl9JWApO1xuICAgIHRoaXMudHh0SW1tdW5lLnNldFBvc2l0aW9uKHJ4LCByeSArIDI1KS5zZXRUZXh0KGBDWVRPS0lORVMgJHtNYXRoLnJvdW5kKHRoaXMuc2ltLmluZmxhbW1hdGlvbil9JWApO1xuXG4gICAgbGV0IHpvbmVUZXh0ID0gJ0hPTUVPU1RBU0lTJztcbiAgICBsZXQgem9uZUNvbG9yID0gJyMzNGY1YTUnO1xuICAgIGlmICghdGhpcy5zaW0uaW5Ib21lb3N0YXNpcykge1xuICAgICAgaWYgKHRoaXMuc2ltLmluZmxhbW1hdGlvbiA+IDYwKSB7XG4gICAgICAgIHpvbmVUZXh0ID0gJ0NZVE9LSU5FIFNUT1JNIFJJU0snO1xuICAgICAgICB6b25lQ29sb3IgPSAnI2ZmOGM0Mic7XG4gICAgICB9IGVsc2UgaWYgKHRoaXMuc2ltLnZpcmFsTG9hZCA+IDU2KSB7XG4gICAgICAgIHpvbmVUZXh0ID0gJ1ZJUkFMIFJFQk9VTkQnO1xuICAgICAgICB6b25lQ29sb3IgPSAnI2ZmNWE3OCc7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB6b25lVGV4dCA9ICdTVEFCSUxJWklORy4uLic7XG4gICAgICAgIHpvbmVDb2xvciA9ICcjMzhlOGZmJztcbiAgICAgIH1cbiAgICB9XG4gICAgdGhpcy50eHRab25lLnNldFBvc2l0aW9uKGZ4LCBmeSArIDM4KS5zZXRUZXh0KHpvbmVUZXh0KS5zZXRDb2xvcih6b25lQ29sb3IpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJPMk1ldGVyKCk6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLm8yR2Z4O1xuICAgIGcuY2xlYXIoKTtcblxuICAgIGNvbnN0IHggPSB0aGlzLm8yWCAtIHRoaXMubzJXaWR0aCAqIDAuNTtcbiAgICBjb25zdCB5ID0gdGhpcy5vMlRvcDtcbiAgICBjb25zdCB3ID0gdGhpcy5vMldpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLm8ySGVpZ2h0O1xuICAgIGNvbnN0IG8yTm9ybSA9IHRoaXMuc2ltLm94eWdlbiAvIDEwMDtcbiAgICBjb25zdCBhbGVydExldmVsID0gdGhpcy5zaW0uZ2V0TzJBbGVydExldmVsKCk7XG5cbiAgICBjb25zdCBmaWxsQ29sb3IgPSBhbGVydExldmVsID09PSAyID8gMHhmZjNiNWMgOiBhbGVydExldmVsID09PSAxID8gMHhmZmI4MzAgOiAweDM4ZThmZjtcblxuICAgIC8vIE91dGVyIGNhc2luZ1xuICAgIGcuZmlsbFN0eWxlKDB4MDgxMzIyLCAwLjkpO1xuICAgIGcubGluZVN0eWxlKDIsIGFsZXJ0TGV2ZWwgPT09IDIgPyAweGZmM2I1YyA6IDB4MzhlOGZmLCBhbGVydExldmVsID09PSAyID8gMC45NSA6IDAuNDUpO1xuICAgIGcuZmlsbFJvdW5kZWRSZWN0KHgsIHksIHcsIGgsIDEwKTtcbiAgICBnLnN0cm9rZVJvdW5kZWRSZWN0KHgsIHksIHcsIGgsIDEwKTtcblxuICAgIC8vIERhbmdlciB6b25lIHRocmVzaG9sZCB0aWNrcyAoNzAlIGFuZCA0MiUpXG4gICAgY29uc3QgeTcwID0geSArIGggKiAoMSAtIDAuNyk7XG4gICAgY29uc3QgeTQyID0geSArIGggKiAoMSAtIDAuNDIpO1xuICAgIGcubGluZVN0eWxlKDEuNSwgMHhmZmI4MzAsIDAuNSk7XG4gICAgZy5saW5lQmV0d2Vlbih4IC0gNCwgeTcwLCB4ICsgdyArIDQsIHk3MCk7XG4gICAgZy5saW5lU3R5bGUoMS41LCAweGZmM2I1YywgMC43KTtcbiAgICBnLmxpbmVCZXR3ZWVuKHggLSA0LCB5NDIsIHggKyB3ICsgNCwgeTQyKTtcblxuICAgIC8vIExpcXVpZCBPMiBmaWxsIGJhclxuICAgIGNvbnN0IHBhZCA9IDQ7XG4gICAgY29uc3QgaW5uZXJIID0gaCAtIHBhZCAqIDI7XG4gICAgY29uc3QgZmlsbEggPSBNYXRoLm1heCgwLCBpbm5lckggKiBvMk5vcm0pO1xuICAgIGNvbnN0IGZpbGxZID0geSArIGggLSBwYWQgLSBmaWxsSDtcblxuICAgIGlmIChmaWxsSCA+IDEpIHtcbiAgICAgIGcuZmlsbFN0eWxlKGZpbGxDb2xvciwgMC44OCk7XG4gICAgICBnLmZpbGxSb3VuZGVkUmVjdCh4ICsgcGFkLCBmaWxsWSwgdyAtIHBhZCAqIDIsIGZpbGxILCA2KTtcbiAgICAgIC8vIFNwZWN1bGFyIHZlcnRpY2FsIGhpZ2hsaWdodFxuICAgICAgZy5maWxsU3R5bGUoMHhmZmZmZmYsIDAuMjUpO1xuICAgICAgZy5maWxsUmVjdCh4ICsgcGFkICsgMywgZmlsbFkgKyAyLCA0LCBNYXRoLm1heCgwLCBmaWxsSCAtIDQpKTtcbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgbGl2ZSBTcE8yIHJlYWRvdXRcbiAgICB0aGlzLnR4dE8yUGN0LnNldFRleHQoYCR7TWF0aC5yb3VuZCh0aGlzLnNpbS5veHlnZW4pfSVgKTtcbiAgICB0aGlzLnR4dE8yUGN0LnNldENvbG9yKGFsZXJ0TGV2ZWwgPT09IDIgPyAnI2ZmNWE3OCcgOiBhbGVydExldmVsID09PSAxID8gJyNmZmI4MzAnIDogJyMzOGU4ZmYnKTtcblxuICAgIC8vIEZsYXNoaW5nIE94eWdlbiBBbGVydCBCdWJibGVzIHJpZ2h0IG5leHQgdG8gdGhlIG1ldGVyIVxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy5hbGVydEljb25zLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBpY29uID0gdGhpcy5hbGVydEljb25zW2ldO1xuICAgICAgY29uc3Qgc2hvdyA9IChpID09PSAwICYmIGFsZXJ0TGV2ZWwgPj0gMSkgfHwgKGkgPT09IDEgJiYgYWxlcnRMZXZlbCA9PT0gMik7XG4gICAgICBpZiAoIXNob3cpIHtcbiAgICAgICAgaWNvbi5zZXRBbHBoYSgwKTtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG4gICAgICBjb25zdCBwdWxzZVNwZWVkID0gYWxlcnRMZXZlbCA9PT0gMiA/IDkuNSA6IDQuNTtcbiAgICAgIGNvbnN0IHB1bHNlID0gMC41ICsgMC41ICogTWF0aC5zaW4odGhpcy5hbmltVGltZSAqIHB1bHNlU3BlZWQgKyBpICogTWF0aC5QSSk7XG4gICAgICBjb25zdCBieCA9IHggLSAodGhpcy5zY2FsZS5oZWlnaHQgPCA0ODAgPyAyNCA6IDM0KTtcbiAgICAgIGNvbnN0IGJ5ID0gKGkgPT09IDAgPyB5NDIgOiB5NzApICsgTWF0aC5zaW4odGhpcy5hbmltVGltZSAqIDMuNSArIGkgKiAyKSAqIDY7XG4gICAgICBpY29uLnNldFBvc2l0aW9uKGJ4LCBieSk7XG4gICAgICBpY29uLnNldEFscGhhKDAuNCArIHB1bHNlICogMC42KTtcblxuICAgICAgLy8gUHVsc2luZyBoYWxvIGJlaGluZCB3YXJuaW5nIGJ1YmJsZVxuICAgICAgZy5saW5lU3R5bGUoMiwgYWxlcnRMZXZlbCA9PT0gMiA/IDB4ZmYzYjVjIDogMHhmZmI4MzAsIHB1bHNlICogMC43NSk7XG4gICAgICBnLnN0cm9rZUNpcmNsZShieCwgYnksICh0aGlzLnNjYWxlLmhlaWdodCA8IDQ4MCA/IDE4IDogMjQpICsgcHVsc2UgKiA1KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNhbXBsZVF1YWQoXG4gICAgeDA6IG51bWJlciwgeTA6IG51bWJlcixcbiAgICBjeDogbnVtYmVyLCBjeTogbnVtYmVyLFxuICAgIHgxOiBudW1iZXIsIHkxOiBudW1iZXIsXG4gICAgc3RlcHM6IG51bWJlcixcbiAgKTogQXJyYXk8eyB4OiBudW1iZXI7IHk6IG51bWJlciB9PiB7XG4gICAgY29uc3QgcHRzOiBBcnJheTx7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0+ID0gW107XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPD0gc3RlcHM7IGkrKykge1xuICAgICAgcHRzLnB1c2godGhpcy5ldmFsUXVhZCh4MCwgeTAsIGN4LCBjeSwgeDEsIHkxLCBpIC8gc3RlcHMpKTtcbiAgICB9XG4gICAgcmV0dXJuIHB0cztcbiAgfVxuXG4gIHByaXZhdGUgZXZhbFF1YWQoXG4gICAgeDA6IG51bWJlciwgeTA6IG51bWJlcixcbiAgICBjeDogbnVtYmVyLCBjeTogbnVtYmVyLFxuICAgIHgxOiBudW1iZXIsIHkxOiBudW1iZXIsXG4gICAgdDogbnVtYmVyLFxuICApOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0ge1xuICAgIGNvbnN0IGludiA9IDEgLSB0O1xuICAgIHJldHVybiB7XG4gICAgICB4OiBpbnYgKiBpbnYgKiB4MCArIDIgKiBpbnYgKiB0ICogY3ggKyB0ICogdCAqIHgxLFxuICAgICAgeTogaW52ICogaW52ICogeTAgKyAyICogaW52ICogdCAqIGN5ICsgdCAqIHQgKiB5MSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBzdHJva2VQb2x5bGluZShnOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3MsIHB0czogQXJyYXk8eyB4OiBudW1iZXI7IHk6IG51bWJlciB9Pik6IHZvaWQge1xuICAgIGlmIChwdHMubGVuZ3RoIDwgMikgcmV0dXJuO1xuICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgZy5tb3ZlVG8ocHRzWzBdLngsIHB0c1swXS55KTtcbiAgICBmb3IgKGxldCBpID0gMTsgaSA8IHB0cy5sZW5ndGg7IGkrKykge1xuICAgICAgZy5saW5lVG8ocHRzW2ldLngsIHB0c1tpXS55KTtcbiAgICB9XG4gICAgZy5zdHJva2VQYXRoKCk7XG4gIH1cbn1cblxuZnVuY3Rpb24gY2xhbXBOb3JtKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiB2IDwgLTEgPyAtMSA6IHYgPiAxID8gMSA6IHY7XG59XG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICcuL2luZGV4LmpzJ1xuXG5leHBvcnQgeyBFdmVudEVtaXR0ZXIgfVxuZXhwb3J0IGRlZmF1bHQgRXZlbnRFbWl0dGVyXG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICdldmVudGVtaXR0ZXIzJztcbmltcG9ydCB7IENvbnRyb2xJbnB1dHMsIEZhaWx1cmVDYXVzZSwgR2FtZVNjcmVlbiwgU2ltU25hcHNob3QgfSBmcm9tICcuL3R5cGVzJztcbmltcG9ydCB7IFdBVkVTIH0gZnJvbSAnLi93YXZlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgU2ltRXZlbnRzIHtcbiAgc3RhdGVDaGFuZ2U6IChzbmFwOiBTaW1TbmFwc2hvdCkgPT4gdm9pZDtcbiAgdHJlZ0RlcGxveTogKGludGVuc2l0eTogbnVtYmVyKSA9PiB2b2lkO1xuICBib29zdFB1bHNlOiAoaW50ZW5zaXR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIGZsdXNoOiAoY2xlYXJlZEFtb3VudDogbnVtYmVyKSA9PiB2b2lkO1xuICBzdXJnZVB1bHNlOiAoc3RyZW5ndGg6IG51bWJlcikgPT4gdm9pZDtcbiAgd2F2ZUNsZWFyOiAod2F2ZUluZGV4OiBudW1iZXIsIGJvbnVzUmVzZXJ2ZTogbnVtYmVyKSA9PiB2b2lkO1xuICBob21lb3N0YXNpc1RpZXI6IChtdWx0aXBsaWVyOiBudW1iZXIpID0+IHZvaWQ7XG4gIG8yQWxlcnQ6IChsZXZlbDogMSB8IDIpID0+IHZvaWQ7XG4gIGdhbWVPdmVyOiAoY2F1c2U6IEZhaWx1cmVDYXVzZSkgPT4gdm9pZDtcbiAgdmljdG9yeTogKCkgPT4gdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAodjogbnVtYmVyLCBtaW46IG51bWJlciwgbWF4OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gdiA8IG1pbiA/IG1pbiA6IHYgPiBtYXggPyBtYXggOiB2O1xufVxuXG5leHBvcnQgY2xhc3MgQ3l0b2tpbmVTaW11bGF0aW9uIGV4dGVuZHMgRXZlbnRFbWl0dGVyPFNpbUV2ZW50cz4ge1xuICBwdWJsaWMgc2NyZWVuOiBHYW1lU2NyZWVuID0gJ3RpdGxlJztcbiAgcHVibGljIHNjb3JlID0gMDtcbiAgcHVibGljIHdhdmVJbmRleCA9IDA7XG4gIHB1YmxpYyB3YXZlRWxhcHNlZCA9IDA7XG4gIHB1YmxpYyBlbGFwc2VkU2VjID0gMDtcblxuICBwdWJsaWMgb3h5Z2VuID0gOTY7XG4gIHB1YmxpYyB2aXJhbExvYWQgPSAzMjtcbiAgcHVibGljIGluZmxhbW1hdGlvbiA9IDM2O1xuICBwdWJsaWMgYWx2ZW9sYXJGbHVpZCA9IDEwO1xuXG4gIHB1YmxpYyB0cmVnUmVzZXJ2ZSA9IDc1O1xuICBwdWJsaWMgdHJlZ01heFJlc2VydmUgPSAxMDA7XG4gIHB1YmxpYyBob21lb3N0YXNpc01ldGVyID0gMDsgLy8gMC4uMTAwXG4gIHB1YmxpYyBob21lb3N0YXNpc0JvbnVzUmVzZXJ2ZSA9IDA7IC8vIDAuLjMwIGJvbnVzIHJlc2VydmUgY2FycmllZCBpbnRvIG5leHQgd2F2ZVxuICBwdWJsaWMgaG9tZW9zdGFzaXNNdWx0aXBsaWVyID0gMS4wO1xuICBwdWJsaWMgaW5Ib21lb3N0YXNpcyA9IGZhbHNlO1xuICBwdWJsaWMgZnVsY3J1bUFuZ2xlID0gMDsgLy8gLTEuLisxXG5cbiAgcHVibGljIGZsdXNoQ29vbGRvd24gPSAwO1xuICBwdWJsaWMgcmVhZG9ubHkgZmx1c2hNYXhDb29sZG93biA9IDguMDtcblxuICBwdWJsaWMgZmFpbHVyZUNhdXNlOiBGYWlsdXJlQ2F1c2UgPSAnbm9uZSc7XG4gIHB1YmxpYyBpbnB1dHM6IENvbnRyb2xJbnB1dHMgPSB7IHRyZWdIb2xkOiBmYWxzZSwgYm9vc3RIb2xkOiBmYWxzZSB9O1xuXG4gIHByaXZhdGUgc3VyZ2VUaW1lciA9IDA7XG4gIHByaXZhdGUgYWxlcnRUaW1lciA9IDA7XG4gIHByaXZhdGUgdHJlZ1NmeFRpbWVyID0gMDtcbiAgcHJpdmF0ZSBib29zdFNmeFRpbWVyID0gMDtcbiAgcHJpdmF0ZSBsYXN0SG9tZW9zdGFzaXNUaWVyID0gMDtcbiAgcHJpdmF0ZSB2aXJhbERhbWFnZUFjY3VtID0gMDtcbiAgcHJpdmF0ZSBzdG9ybURhbWFnZUFjY3VtID0gMDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcigpO1xuICB9XG5cbiAgcHVibGljIHN0YXJ0TmV3UnVuKCk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIHRoaXMud2F2ZUluZGV4ID0gMDtcbiAgICB0aGlzLndhdmVFbGFwc2VkID0gMDtcbiAgICB0aGlzLmVsYXBzZWRTZWMgPSAwO1xuXG4gICAgdGhpcy5veHlnZW4gPSA5NjtcbiAgICB0aGlzLnZpcmFsTG9hZCA9IDM0O1xuICAgIHRoaXMuaW5mbGFtbWF0aW9uID0gMzY7XG4gICAgdGhpcy5hbHZlb2xhckZsdWlkID0gMTA7XG5cbiAgICB0aGlzLnRyZWdNYXhSZXNlcnZlID0gMTAwO1xuICAgIHRoaXMudHJlZ1Jlc2VydmUgPSA3NTtcbiAgICB0aGlzLmhvbWVvc3Rhc2lzTWV0ZXIgPSAwO1xuICAgIHRoaXMuaG9tZW9zdGFzaXNCb251c1Jlc2VydmUgPSAwO1xuICAgIHRoaXMuaG9tZW9zdGFzaXNNdWx0aXBsaWVyID0gMS4wO1xuICAgIHRoaXMuaW5Ib21lb3N0YXNpcyA9IHRydWU7XG4gICAgdGhpcy5mdWxjcnVtQW5nbGUgPSAwO1xuXG4gICAgdGhpcy5mbHVzaENvb2xkb3duID0gMDtcbiAgICB0aGlzLmZhaWx1cmVDYXVzZSA9ICdub25lJztcbiAgICB0aGlzLmlucHV0cyA9IHsgdHJlZ0hvbGQ6IGZhbHNlLCBib29zdEhvbGQ6IGZhbHNlIH07XG5cbiAgICB0aGlzLnN1cmdlVGltZXIgPSA0LjU7XG4gICAgdGhpcy5hbGVydFRpbWVyID0gMDtcbiAgICB0aGlzLnRyZWdTZnhUaW1lciA9IDA7XG4gICAgdGhpcy5ib29zdFNmeFRpbWVyID0gMDtcbiAgICB0aGlzLmxhc3RIb21lb3N0YXNpc1RpZXIgPSAwO1xuICAgIHRoaXMudmlyYWxEYW1hZ2VBY2N1bSA9IDA7XG4gICAgdGhpcy5zdG9ybURhbWFnZUFjY3VtID0gMDtcblxuICAgIHRoaXMuZW1pdCgnc3RhdGVDaGFuZ2UnLCB0aGlzLmdldFNuYXBzaG90KCkpO1xuICB9XG5cbiAgcHVibGljIHBhdXNlKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICB0aGlzLnNjcmVlbiA9ICdwYXVzZWQnO1xuICAgICAgdGhpcy5pbnB1dHMudHJlZ0hvbGQgPSBmYWxzZTtcbiAgICAgIHRoaXMuaW5wdXRzLmJvb3N0SG9sZCA9IGZhbHNlO1xuICAgICAgdGhpcy5lbWl0KCdzdGF0ZUNoYW5nZScsIHRoaXMuZ2V0U25hcHNob3QoKSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHJlc3VtZSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwYXVzZWQnKSB7XG4gICAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICAgIHRoaXMuZW1pdCgnc3RhdGVDaGFuZ2UnLCB0aGlzLmdldFNuYXBzaG90KCkpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzZXRDb250cm9scyhwYXJ0aWFsOiBQYXJ0aWFsPENvbnRyb2xJbnB1dHM+KTogdm9pZCB7XG4gICAgaWYgKHBhcnRpYWwudHJlZ0hvbGQgIT09IHVuZGVmaW5lZCkgdGhpcy5pbnB1dHMudHJlZ0hvbGQgPSBwYXJ0aWFsLnRyZWdIb2xkO1xuICAgIGlmIChwYXJ0aWFsLmJvb3N0SG9sZCAhPT0gdW5kZWZpbmVkKSB0aGlzLmlucHV0cy5ib29zdEhvbGQgPSBwYXJ0aWFsLmJvb3N0SG9sZDtcbiAgfVxuXG4gIHB1YmxpYyB0cmlnZ2VyRmx1c2goKTogYm9vbGVhbiB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybiBmYWxzZTtcbiAgICBpZiAodGhpcy5mbHVzaENvb2xkb3duID4gMCkgcmV0dXJuIGZhbHNlO1xuICAgIGlmICh0aGlzLmFsdmVvbGFyRmx1aWQgPCA2KSByZXR1cm4gZmFsc2U7XG5cbiAgICBjb25zdCBjbGVhcmVkID0gTWF0aC5taW4odGhpcy5hbHZlb2xhckZsdWlkLCA0Nik7XG4gICAgdGhpcy5hbHZlb2xhckZsdWlkID0gY2xhbXAodGhpcy5hbHZlb2xhckZsdWlkIC0gY2xlYXJlZCwgMCwgMTAwKTtcbiAgICAvLyBFbWVyZ2VuY3kgRmx1c2ggY2xlYXJzIGZsdWlkIHJhcGlkbHkgYXQgdGhlIGNvc3Qgb2YgYSB0ZW1wb3JhcnkgTzIgZHJvcFxuICAgIHRoaXMub3h5Z2VuID0gY2xhbXAodGhpcy5veHlnZW4gLSAxNCwgMSwgMTAwKTtcbiAgICB0aGlzLmZsdXNoQ29vbGRvd24gPSB0aGlzLmZsdXNoTWF4Q29vbGRvd247XG4gICAgdGhpcy5zY29yZSArPSBNYXRoLnJvdW5kKGNsZWFyZWQgKiAyLjUpO1xuXG4gICAgdGhpcy5lbWl0KCdmbHVzaCcsIGNsZWFyZWQpO1xuICAgIHRoaXMuZW1pdCgnc3RhdGVDaGFuZ2UnLCB0aGlzLmdldFNuYXBzaG90KCkpO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHVibGljIHN0ZXAocmF3RHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gY2xhbXAocmF3RHQsIDAsIDAuMSk7XG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICB0aGlzLmVsYXBzZWRTZWMgKz0gZHQ7XG4gICAgICAvLyBHZW50bGUgbGl2aW5nIGlkbGUgb3NjaWxsYXRpb24gb24gdGl0bGUgc2NyZWVuXG4gICAgICB0aGlzLnZpcmFsTG9hZCA9IDMyICsgTWF0aC5zaW4odGhpcy5lbGFwc2VkU2VjICogMC43KSAqIDY7XG4gICAgICB0aGlzLmluZmxhbW1hdGlvbiA9IDM2ICsgTWF0aC5jb3ModGhpcy5lbGFwc2VkU2VjICogMC42NSkgKiA3O1xuICAgICAgdGhpcy5hbHZlb2xhckZsdWlkID0gMTQgKyBNYXRoLnNpbih0aGlzLmVsYXBzZWRTZWMgKiAwLjQ1KSAqIDQ7XG4gICAgICB0aGlzLmZ1bGNydW1BbmdsZSA9IGNsYW1wKCh0aGlzLmluZmxhbW1hdGlvbiAtIHRoaXMudmlyYWxMb2FkKSAvIDQ4LCAtMC40LCAwLjQpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG5cbiAgICBjb25zdCB3YXZlID0gV0FWRVNbdGhpcy53YXZlSW5kZXhdID8/IFdBVkVTW1dBVkVTLmxlbmd0aCAtIDFdO1xuICAgIHRoaXMuZWxhcHNlZFNlYyArPSBkdDtcbiAgICB0aGlzLndhdmVFbGFwc2VkICs9IGR0O1xuXG4gICAgaWYgKHRoaXMuZmx1c2hDb29sZG93biA+IDApIHtcbiAgICAgIHRoaXMuZmx1c2hDb29sZG93biA9IE1hdGgubWF4KDAsIHRoaXMuZmx1c2hDb29sZG93biAtIGR0KTtcbiAgICB9XG5cbiAgICAvLyBQZXJpb2RpYyB2aXJhbCBzdXJnZSBwdWxzZSB3aXRoaW4gdGhlIHdhdmVcbiAgICB0aGlzLnN1cmdlVGltZXIgKz0gZHQ7XG4gICAgaWYgKHRoaXMuc3VyZ2VUaW1lciA+PSB3YXZlLnN1cmdlUHVsc2VJbnRlcnZhbCkge1xuICAgICAgdGhpcy5zdXJnZVRpbWVyID0gMDtcbiAgICAgIHRoaXMudmlyYWxMb2FkID0gY2xhbXAodGhpcy52aXJhbExvYWQgKyB3YXZlLnN1cmdlUHVsc2VTdHJlbmd0aCwgMCwgMTAwKTtcbiAgICAgIHRoaXMuZW1pdCgnc3VyZ2VQdWxzZScsIHdhdmUuc3VyZ2VQdWxzZVN0cmVuZ3RoKTtcbiAgICB9XG5cbiAgICAvLyBQbGF5ZXIgY29udHJvbHM6IFJlZ3VsYXRvcnkgVC1DZWxsIGJyYWtlIHZzIFByby1JbmZsYW1tYXRvcnkgc2lnbmFsIGJvb3N0XG4gICAgY29uc3QgdHJlZ0FjdGl2ZSA9IHRoaXMuaW5wdXRzLnRyZWdIb2xkICYmIHRoaXMudHJlZ1Jlc2VydmUgPiAxO1xuICAgIGNvbnN0IGJvb3N0QWN0aXZlID0gdGhpcy5pbnB1dHMuYm9vc3RIb2xkO1xuXG4gICAgaWYgKHRyZWdBY3RpdmUpIHtcbiAgICAgIGNvbnN0IGRyYWluID0gMjIgKiBkdDtcbiAgICAgIGNvbnN0IHVzZWQgPSBNYXRoLm1pbih0aGlzLnRyZWdSZXNlcnZlLCBkcmFpbik7XG4gICAgICB0aGlzLnRyZWdSZXNlcnZlID0gY2xhbXAodGhpcy50cmVnUmVzZXJ2ZSAtIHVzZWQsIDAsIHRoaXMudHJlZ01heFJlc2VydmUpO1xuICAgICAgLy8gVC1SZWdzIHN1cHByZXNzIGluZmxhbW1hdGlvbiBkaXJlY3RseSAmIGJyZWFrIHRoZSBjeXRva2luZSBzdG9ybSBsb29wXG4gICAgICB0aGlzLmluZmxhbW1hdGlvbiA9IGNsYW1wKHRoaXMuaW5mbGFtbWF0aW9uIC0gMzggKiBkdCwgMCwgMTAwKTtcbiAgICAgIHRoaXMudHJlZ1NmeFRpbWVyIC09IGR0O1xuICAgICAgaWYgKHRoaXMudHJlZ1NmeFRpbWVyIDw9IDApIHtcbiAgICAgICAgdGhpcy50cmVnU2Z4VGltZXIgPSAwLjI0O1xuICAgICAgICB0aGlzLmVtaXQoJ3RyZWdEZXBsb3knLCAxKTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgLy8gUGFzc2l2ZSBULVJlZyByZXNlcnZlIHJlZ2VuZXJhdGlvbiAoZmFzdGVyIGR1cmluZyBob21lb3N0YXNpcyEpXG4gICAgICBjb25zdCByZWdlbiA9IHRoaXMuaW5Ib21lb3N0YXNpcyA/IDE0LjUgOiA4LjU7XG4gICAgICB0aGlzLnRyZWdSZXNlcnZlID0gY2xhbXAodGhpcy50cmVnUmVzZXJ2ZSArIHJlZ2VuICogZHQsIDAsIHRoaXMudHJlZ01heFJlc2VydmUpO1xuICAgICAgdGhpcy50cmVnU2Z4VGltZXIgPSAwO1xuICAgIH1cblxuICAgIGlmIChib29zdEFjdGl2ZSkge1xuICAgICAgdGhpcy5pbmZsYW1tYXRpb24gPSBjbGFtcCh0aGlzLmluZmxhbW1hdGlvbiArIDM0ICogZHQsIDAsIDEwMCk7XG4gICAgICB0aGlzLmJvb3N0U2Z4VGltZXIgLT0gZHQ7XG4gICAgICBpZiAodGhpcy5ib29zdFNmeFRpbWVyIDw9IDApIHtcbiAgICAgICAgdGhpcy5ib29zdFNmeFRpbWVyID0gMC4yNDtcbiAgICAgICAgdGhpcy5lbWl0KCdib29zdFB1bHNlJywgMSk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYm9vc3RTZnhUaW1lciA9IDA7XG4gICAgfVxuXG4gICAgLy8gMS4gVmlyYWwgTG9hZCBkeW5hbWljczogZ3Jvd3MgbmF0dXJhbGx5LCBzdXBwcmVzc2VkIGJ5IGltbXVuZSBpbmZsYW1tYXRpb25cbiAgICAvLyBFcXVpbGlicml1bSBpbW11bmUgYXR0YWNrIGlzIH4zOC00NSBkZXBlbmRpbmcgb24gd2F2ZVxuICAgIGNvbnN0IHZpcmFsR3Jvd3RoID0gd2F2ZS52aXJhbEdyb3d0aFJhdGUgKiAoMC40NSArIDAuNTUgKiAoMSAtIHRoaXMudmlyYWxMb2FkIC8gMTE1KSk7XG4gICAgY29uc3QgaW1tdW5lU3VwcHJlc3Npb24gPSB0aGlzLmluZmxhbW1hdGlvbiAqIDAuMjE1O1xuICAgIC8vIFNsaWdodCByZWJvdW5kIHBlbmFsdHkgaWYgaW5mbGFtbWF0aW9uIGlzIGRhbmdlcm91c2x5IGxvdyAoPDE4KVxuICAgIGNvbnN0IHJlYm91bmRQZW5hbHR5ID0gdGhpcy5pbmZsYW1tYXRpb24gPCAxOCA/ICgxOCAtIHRoaXMuaW5mbGFtbWF0aW9uKSAqIDAuMjIgOiAwO1xuICAgIGNvbnN0IGRWaXJ1cyA9ICh2aXJhbEdyb3d0aCArIHJlYm91bmRQZW5hbHR5IC0gaW1tdW5lU3VwcHJlc3Npb24pICogZHQ7XG4gICAgdGhpcy52aXJhbExvYWQgPSBjbGFtcCh0aGlzLnZpcmFsTG9hZCArIGRWaXJ1cywgMiwgMTAwKTtcblxuICAgIC8vIDIuIEN5dG9raW5lIFBvc2l0aXZlIEZlZWRiYWNrIExvb3A6XG4gICAgLy8gSGlnaCB2aXJhbCBsb2FkIHRyaWdnZXJzIGluZmxhbW1hdG9yeSBzaWduYWxzOyBoaWdoIGluZmxhbW1hdGlvbiBzZWxmLWFtcGxpZmllcyAoY3l0b2tpbmUgc3Rvcm0hKVxuICAgIGNvbnN0IHZpcmFsVHJpZ2dlciA9IE1hdGgubWF4KDAsIHRoaXMudmlyYWxMb2FkIC0gMjIpICogd2F2ZS5jeXRva2luZUFtcGxpZmljYXRpb247XG4gICAgY29uc3QgcnVuYXdheUxvb3AgPSB0aGlzLmluZmxhbW1hdGlvbiA+IDU2ID8gKHRoaXMuaW5mbGFtbWF0aW9uIC0gNTYpICogKDAuMTQgKyB3YXZlLmlkICogMC4wMjUpIDogMDtcbiAgICBjb25zdCBuYXR1cmFsRGVjYXkgPSAzLjY7XG4gICAgY29uc3QgZEluZmxhbSA9ICh2aXJhbFRyaWdnZXIgKyBydW5hd2F5TG9vcCAtIG5hdHVyYWxEZWNheSkgKiBkdDtcbiAgICB0aGlzLmluZmxhbW1hdGlvbiA9IGNsYW1wKHRoaXMuaW5mbGFtbWF0aW9uICsgZEluZmxhbSwgMCwgMTAwKTtcblxuICAgIC8vIDMuIEFsdmVvbGFyIEZsdWlkIChQdWxtb25hcnkgRWRlbWEpOlxuICAgIC8vIEV4Y2VzcyBpbmZsYW1tYXRpb24gKD41Mikgc3VtbW9ucyBpbW11bmUgY2VsbHMgdGhhdCBmbG9vZCBhbHZlb2xpIHdpdGggZmx1aWRcbiAgICBpZiAodGhpcy5pbmZsYW1tYXRpb24gPiA1Mikge1xuICAgICAgY29uc3QgZmxvb2RSYXRlID0gKHRoaXMuaW5mbGFtbWF0aW9uIC0gNTIpICogd2F2ZS5mbHVpZEFjY3VtdWxhdGlvblJhdGU7XG4gICAgICB0aGlzLmFsdmVvbGFyRmx1aWQgPSBjbGFtcCh0aGlzLmFsdmVvbGFyRmx1aWQgKyBmbG9vZFJhdGUgKiBkdCwgMCwgMTAwKTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gTmF0dXJhbCBseW1waGF0aWMgZHJhaW5hZ2Ugd2hlbiBpbmZsYW1tYXRpb24gaXMgY29udHJvbGxlZFxuICAgICAgY29uc3QgZHJhaW5SYXRlID0gKDUyIC0gdGhpcy5pbmZsYW1tYXRpb24pICogMC4xNiArIDEuODtcbiAgICAgIHRoaXMuYWx2ZW9sYXJGbHVpZCA9IGNsYW1wKHRoaXMuYWx2ZW9sYXJGbHVpZCAtIGRyYWluUmF0ZSAqIGR0LCAwLCAxMDApO1xuICAgIH1cblxuICAgIC8vIDQuIExpdmUgT3h5Z2VuIFNhdHVyYXRpb24gKFNwTzIpOlxuICAgIC8vIERhbWFnZWQgYnkgaGlnaCB2aXJhbCBsb2FkICg+NTgpIEFORCBieSBhbHZlb2xhciBmbHVpZCAoPjI2KVxuICAgIGNvbnN0IHZpcmFsTzJMb3NzID0gdGhpcy52aXJhbExvYWQgPiA1NSA/ICh0aGlzLnZpcmFsTG9hZCAtIDU1KSAqIDAuMjIgOiAwO1xuICAgIGNvbnN0IGZsdWlkTzJMb3NzID0gdGhpcy5hbHZlb2xhckZsdWlkID4gMjQgPyAodGhpcy5hbHZlb2xhckZsdWlkIC0gMjQpICogMC4yOCA6IDA7XG4gICAgdGhpcy52aXJhbERhbWFnZUFjY3VtICs9IHZpcmFsTzJMb3NzICogZHQ7XG4gICAgdGhpcy5zdG9ybURhbWFnZUFjY3VtICs9IGZsdWlkTzJMb3NzICogZHQ7XG5cbiAgICAvLyBOYXR1cmFsIGdhcyBleGNoYW5nZSByZWNvdmVyeSB3aGVuIGx1bmdzIGFyZSByZWFzb25hYmx5IGNsZWFyXG4gICAgY29uc3QgbzJSZWNvdmVyeSA9IHRoaXMuYWx2ZW9sYXJGbHVpZCA8IDM1ICYmIHRoaXMudmlyYWxMb2FkIDwgNjBcbiAgICAgID8gNC42ICogKDEgLSB0aGlzLmFsdmVvbGFyRmx1aWQgLyA0NSlcbiAgICAgIDogMC40O1xuICAgIGNvbnN0IGRPMiA9IChvMlJlY292ZXJ5IC0gdmlyYWxPMkxvc3MgLSBmbHVpZE8yTG9zcykgKiBkdDtcbiAgICB0aGlzLm94eWdlbiA9IGNsYW1wKHRoaXMub3h5Z2VuICsgZE8yLCAwLCAxMDApO1xuXG4gICAgLy8gNS4gQmFsYW5jZSBTY2FsZSBGdWxjcnVtIEFuZ2xlICgtMSA9IFZpcmFsIFJlYm91bmQsIDAgPSBIb21lb3N0YXNpcywgKzEgPSBDeXRva2luZSBTdG9ybSlcbiAgICBjb25zdCByYXdUaWx0ID0gKHRoaXMuaW5mbGFtbWF0aW9uIC0gdGhpcy52aXJhbExvYWQpIC8gNDY7XG4gICAgY29uc3Qgc3Rvcm1CaWFzID0gdGhpcy5hbHZlb2xhckZsdWlkID4gNTUgPyAodGhpcy5hbHZlb2xhckZsdWlkIC0gNTUpIC8gMTEwIDogMDtcbiAgICBjb25zdCB0YXJnZXRBbmdsZSA9IGNsYW1wKHJhd1RpbHQgKyBzdG9ybUJpYXMsIC0xLCAxKTtcbiAgICB0aGlzLmZ1bGNydW1BbmdsZSArPSAodGFyZ2V0QW5nbGUgLSB0aGlzLmZ1bGNydW1BbmdsZSkgKiBNYXRoLm1pbigxLCBkdCAqIDgpO1xuXG4gICAgLy8gNi4gSG9tZW9zdGFzaXMgQm9udXMgWm9uZTpcbiAgICAvLyBPcHRpbWFsIGJhbGFuY2U6IGZ1bGNydW0gbmVhciBjZW50ZXIsIHZpcnVzIGNvbnRhaW5lZCwgaW5mbGFtbWF0aW9uIGJlbG93IHN0b3JtIHRocmVzaG9sZCwgZmx1aWQgY29udHJvbGxlZFxuICAgIHRoaXMuaW5Ib21lb3N0YXNpcyA9XG4gICAgICBNYXRoLmFicyh0aGlzLmZ1bGNydW1BbmdsZSkgPCAwLjM2ICYmXG4gICAgICB0aGlzLnZpcmFsTG9hZCA8IDU2ICYmXG4gICAgICB0aGlzLmluZmxhbW1hdGlvbiA+PSAyMiAmJlxuICAgICAgdGhpcy5pbmZsYW1tYXRpb24gPD0gNjAgJiZcbiAgICAgIHRoaXMuYWx2ZW9sYXJGbHVpZCA8IDQyO1xuXG4gICAgaWYgKHRoaXMuaW5Ib21lb3N0YXNpcykge1xuICAgICAgdGhpcy5ob21lb3N0YXNpc01ldGVyID0gY2xhbXAodGhpcy5ob21lb3N0YXNpc01ldGVyICsgMTIuNSAqIGR0LCAwLCAxMDApO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmhvbWVvc3Rhc2lzTWV0ZXIgPSBjbGFtcCh0aGlzLmhvbWVvc3Rhc2lzTWV0ZXIgLSA3LjAgKiBkdCwgMCwgMTAwKTtcbiAgICB9XG5cbiAgICBjb25zdCB0aWVyID0gTWF0aC5mbG9vcih0aGlzLmhvbWVvc3Rhc2lzTWV0ZXIgLyAzMy40KTsgLy8gMCwgMSwgMiwgM1xuICAgIHRoaXMuaG9tZW9zdGFzaXNNdWx0aXBsaWVyID0gTnVtYmVyKCgxICsgdGllciAqIDAuNSkudG9GaXhlZCgxKSk7XG4gICAgdGhpcy5ob21lb3N0YXNpc0JvbnVzUmVzZXJ2ZSA9IE1hdGgucm91bmQoKHRoaXMuaG9tZW9zdGFzaXNNZXRlciAvIDEwMCkgKiAzMCk7XG5cbiAgICBpZiAodGllciA+IHRoaXMubGFzdEhvbWVvc3Rhc2lzVGllciAmJiB0aWVyID4gMCkge1xuICAgICAgdGhpcy5lbWl0KCdob21lb3N0YXNpc1RpZXInLCB0aGlzLmhvbWVvc3Rhc2lzTXVsdGlwbGllcik7XG4gICAgfVxuICAgIHRoaXMubGFzdEhvbWVvc3Rhc2lzVGllciA9IHRpZXI7XG5cbiAgICAvLyBTY29yZSBhY2NydWFsXG4gICAgY29uc3QgYmFzZVBvaW50cyA9IHRoaXMuaW5Ib21lb3N0YXNpcyA/IDI4IDogMTA7XG4gICAgdGhpcy5zY29yZSArPSBiYXNlUG9pbnRzICogdGhpcy5ob21lb3N0YXNpc011bHRpcGxpZXIgKiBkdDtcblxuICAgIC8vIE94eWdlbiBhbGVydCBzb3VuZCBjYWRlbmNlXG4gICAgY29uc3QgYWxlcnRMZXZlbCA9IHRoaXMuZ2V0TzJBbGVydExldmVsKCk7XG4gICAgaWYgKGFsZXJ0TGV2ZWwgPT09IDEgfHwgYWxlcnRMZXZlbCA9PT0gMikge1xuICAgICAgdGhpcy5hbGVydFRpbWVyIC09IGR0O1xuICAgICAgaWYgKHRoaXMuYWxlcnRUaW1lciA8PSAwKSB7XG4gICAgICAgIHRoaXMuYWxlcnRUaW1lciA9IGFsZXJ0TGV2ZWwgPT09IDIgPyAwLjk1IDogMS45O1xuICAgICAgICB0aGlzLmVtaXQoJ28yQWxlcnQnLCBhbGVydExldmVsKTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5hbGVydFRpbWVyID0gMDtcbiAgICB9XG5cbiAgICAvLyBDaGVjayBsb3NzIGNvbmRpdGlvbjogUmVzcGlyYXRvcnkgRmFpbHVyZSAoU3BPMiA9PSAwJSlcbiAgICBpZiAodGhpcy5veHlnZW4gPD0gMCkge1xuICAgICAgdGhpcy5veHlnZW4gPSAwO1xuICAgICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgICAgaWYgKHRoaXMuc3Rvcm1EYW1hZ2VBY2N1bSA+IHRoaXMudmlyYWxEYW1hZ2VBY2N1bSAqIDEuMjUpIHtcbiAgICAgICAgdGhpcy5mYWlsdXJlQ2F1c2UgPSAnY3l0b2tpbmVfc3Rvcm0nO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLnZpcmFsRGFtYWdlQWNjdW0gPiB0aGlzLnN0b3JtRGFtYWdlQWNjdW0gKiAxLjI1KSB7XG4gICAgICAgIHRoaXMuZmFpbHVyZUNhdXNlID0gJ3ZpcmFsX3JlYm91bmQnO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5mYWlsdXJlQ2F1c2UgPSAnY29tYmluZWQnO1xuICAgICAgfVxuICAgICAgdGhpcy5lbWl0KCdnYW1lT3ZlcicsIHRoaXMuZmFpbHVyZUNhdXNlKTtcbiAgICAgIHRoaXMuZW1pdCgnc3RhdGVDaGFuZ2UnLCB0aGlzLmdldFNuYXBzaG90KCkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIENoZWNrIHdhdmUgY29tcGxldGlvblxuICAgIGlmICh0aGlzLndhdmVFbGFwc2VkID49IHdhdmUuZHVyYXRpb25TZWMpIHtcbiAgICAgIHRoaXMuc2NvcmUgKz0gTWF0aC5yb3VuZCgzNTAgKiB0aGlzLmhvbWVvc3Rhc2lzTXVsdGlwbGllcik7XG4gICAgICBjb25zdCBib251c1Jlc2VydmUgPSBNYXRoLm1heCgxMCwgdGhpcy5ob21lb3N0YXNpc0JvbnVzUmVzZXJ2ZSk7XG4gICAgICBpZiAodGhpcy53YXZlSW5kZXggKyAxID49IFdBVkVTLmxlbmd0aCkge1xuICAgICAgICB0aGlzLnNjcmVlbiA9ICd2aWN0b3J5JztcbiAgICAgICAgdGhpcy5zY29yZSArPSBNYXRoLnJvdW5kKHRoaXMub3h5Z2VuICogMTApO1xuICAgICAgICB0aGlzLmVtaXQoJ3ZpY3RvcnknKTtcbiAgICAgICAgdGhpcy5lbWl0KCdzdGF0ZUNoYW5nZScsIHRoaXMuZ2V0U25hcHNob3QoKSk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMud2F2ZUluZGV4ICs9IDE7XG4gICAgICAgIHRoaXMud2F2ZUVsYXBzZWQgPSAwO1xuICAgICAgICB0aGlzLnN1cmdlVGltZXIgPSAzLjA7XG4gICAgICAgIC8vIEhvbWVvc3Rhc2lzIEJvbnVzIGdyYW50cyBleHRyYSBzdGFydGluZyBULVJlZyByZXNlcnZlIGZvciB0aGUgbmV4dCBzdXJnZSB3YXZlIVxuICAgICAgICB0aGlzLnRyZWdNYXhSZXNlcnZlID0gY2xhbXAoMTAwICsgTWF0aC5yb3VuZChib251c1Jlc2VydmUgKiAwLjUpLCAxMDAsIDEzMCk7XG4gICAgICAgIHRoaXMudHJlZ1Jlc2VydmUgPSBjbGFtcCh0aGlzLnRyZWdSZXNlcnZlICsgYm9udXNSZXNlcnZlLCAwLCB0aGlzLnRyZWdNYXhSZXNlcnZlKTtcbiAgICAgICAgdGhpcy5veHlnZW4gPSBjbGFtcCh0aGlzLm94eWdlbiArIDgsIDAsIDEwMCk7XG4gICAgICAgIHRoaXMuZW1pdCgnd2F2ZUNsZWFyJywgdGhpcy53YXZlSW5kZXgsIGJvbnVzUmVzZXJ2ZSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5lbWl0KCdzdGF0ZUNoYW5nZScsIHRoaXMuZ2V0U25hcHNob3QoKSk7XG4gIH1cblxuICBwdWJsaWMgZ2V0TzJBbGVydExldmVsKCk6IDAgfCAxIHwgMiB7XG4gICAgaWYgKHRoaXMub3h5Z2VuIDwgNDIpIHJldHVybiAyO1xuICAgIGlmICh0aGlzLm94eWdlbiA8IDcwKSByZXR1cm4gMTtcbiAgICByZXR1cm4gMDtcbiAgfVxuXG4gIHB1YmxpYyBnZXRTbmFwc2hvdCgpOiBTaW1TbmFwc2hvdCB7XG4gICAgY29uc3Qgd2F2ZSA9IFdBVkVTW3RoaXMud2F2ZUluZGV4XSA/PyBXQVZFU1tXQVZFUy5sZW5ndGggLSAxXTtcbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIHNjb3JlOiBNYXRoLnJvdW5kKHRoaXMuc2NvcmUpLFxuICAgICAgbGl2ZXM6IHRoaXMub3h5Z2VuID4gMCA/IDEgOiAwLFxuICAgICAgd2F2ZUluZGV4OiB0aGlzLndhdmVJbmRleCArIDEsXG4gICAgICB0b3RhbFdhdmVzOiBXQVZFUy5sZW5ndGgsXG4gICAgICB3YXZlTmFtZTogd2F2ZS5uYW1lLFxuICAgICAgd2F2ZVByb2dyZXNzOiBjbGFtcCh0aGlzLndhdmVFbGFwc2VkIC8gd2F2ZS5kdXJhdGlvblNlYywgMCwgMSksXG4gICAgICBlbGFwc2VkU2VjOiBOdW1iZXIodGhpcy5lbGFwc2VkU2VjLnRvRml4ZWQoMikpLFxuICAgICAgb3h5Z2VuOiBOdW1iZXIodGhpcy5veHlnZW4udG9GaXhlZCgxKSksXG4gICAgICB2aXJhbExvYWQ6IE51bWJlcih0aGlzLnZpcmFsTG9hZC50b0ZpeGVkKDEpKSxcbiAgICAgIGluZmxhbW1hdGlvbjogTnVtYmVyKHRoaXMuaW5mbGFtbWF0aW9uLnRvRml4ZWQoMSkpLFxuICAgICAgYWx2ZW9sYXJGbHVpZDogTnVtYmVyKHRoaXMuYWx2ZW9sYXJGbHVpZC50b0ZpeGVkKDEpKSxcbiAgICAgIHRyZWdSZXNlcnZlOiBOdW1iZXIodGhpcy50cmVnUmVzZXJ2ZS50b0ZpeGVkKDEpKSxcbiAgICAgIHRyZWdNYXhSZXNlcnZlOiB0aGlzLnRyZWdNYXhSZXNlcnZlLFxuICAgICAgaG9tZW9zdGFzaXNNZXRlcjogTnVtYmVyKHRoaXMuaG9tZW9zdGFzaXNNZXRlci50b0ZpeGVkKDEpKSxcbiAgICAgIGhvbWVvc3Rhc2lzQm9udXNSZXNlcnZlOiB0aGlzLmhvbWVvc3Rhc2lzQm9udXNSZXNlcnZlLFxuICAgICAgaG9tZW9zdGFzaXNNdWx0aXBsaWVyOiB0aGlzLmhvbWVvc3Rhc2lzTXVsdGlwbGllcixcbiAgICAgIGluSG9tZW9zdGFzaXM6IHRoaXMuaW5Ib21lb3N0YXNpcyxcbiAgICAgIGZ1bGNydW1BbmdsZTogTnVtYmVyKHRoaXMuZnVsY3J1bUFuZ2xlLnRvRml4ZWQoMykpLFxuICAgICAgZmx1c2hDb29sZG93bjogTnVtYmVyKHRoaXMuZmx1c2hDb29sZG93bi50b0ZpeGVkKDIpKSxcbiAgICAgIGZsdXNoTWF4Q29vbGRvd246IHRoaXMuZmx1c2hNYXhDb29sZG93bixcbiAgICAgIG8yQWxlcnRMZXZlbDogdGhpcy5nZXRPMkFsZXJ0TGV2ZWwoKSxcbiAgICAgIGZhaWx1cmVDYXVzZTogdGhpcy5mYWlsdXJlQ2F1c2UsXG4gICAgICBwbGF5ZXI6IHtcbiAgICAgICAgeDogTnVtYmVyKCh0aGlzLmZ1bGNydW1BbmdsZSAqIDEwMCkudG9GaXhlZCgxKSksXG4gICAgICAgIHk6IE51bWJlcih0aGlzLm94eWdlbi50b0ZpeGVkKDEpKSxcbiAgICAgICAgdHJlZ0FjdGl2ZTogdGhpcy5pbnB1dHMudHJlZ0hvbGQgJiYgdGhpcy50cmVnUmVzZXJ2ZSA+IDEsXG4gICAgICAgIGJvb3N0QWN0aXZlOiB0aGlzLmlucHV0cy5ib29zdEhvbGQsXG4gICAgICB9LFxuICAgIH07XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCO0FBQUE7QUFBQTtBQUVBLFVBQUksTUFBTSxPQUFPLFVBQVU7QUFBM0IsVUFDSSxTQUFTO0FBU2IsZUFBUyxTQUFTO0FBQUEsTUFBQztBQVNuQixVQUFJLE9BQU8sUUFBUTtBQUNqQixlQUFPLFlBQVksdUJBQU8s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WUFBWSxlQUFBQSxRQUFPLE1BQU07QUFBQSxNQUMzQjtBQUFBLE1BQ0EsUUFBUTtBQUFBLFFBQ04sV0FBVztBQUFBLFFBQ1gsY0FBYztBQUFBLFFBQ2QsYUFBYTtBQUFBLE1BQ2Y7QUFBQSxNQUNBLE9BQU8sQ0FBQyxLQUFLO0FBQUEsSUFDZixDQUFDO0FBR0QsU0FBSyxPQUFPLEtBQUssU0FBUyxNQUFNO0FBQzlCLFlBQU0sU0FBUyxLQUFLO0FBQ3BCLFVBQUksUUFBUTtBQUNWLGVBQU8saUJBQWlCLG9CQUFvQixDQUFDLE1BQU07QUFDakQsWUFBRSxlQUFlO0FBQ2pCLGNBQUksTUFBTTtBQUFBLFFBQ1osQ0FBQztBQUFBLE1BQ0g7QUFBQSxJQUNGLENBQUM7QUFHRCxVQUFNLFNBQXFCO0FBQUEsTUFDekIsSUFBSSxRQUFRO0FBQ1YsZUFBTyxJQUFJLFlBQVk7QUFBQSxNQUN6QjtBQUFBLE1BQ0EsSUFBSSxTQUFpQjtBQUNuQixjQUFNLFFBQVEsS0FBSyxJQUFJLEdBQUcsS0FBSyxLQUFLLFdBQVcsSUFBSSxHQUFHLENBQUM7QUFDdkQsY0FBTSxLQUFLLFVBQVU7QUFDckIsaUJBQVMsSUFBSSxHQUFHLElBQUksT0FBTyxLQUFLO0FBQzlCLGNBQUksS0FBSyxFQUFFO0FBQUEsUUFDYjtBQUFBLE1BQ0Y7QUFBQSxNQUNBLFFBQVE7QUFDTixZQUFJLE1BQU07QUFBQSxNQUNaO0FBQUEsTUFDQSxTQUFTO0FBQ1AsWUFBSSxPQUFPO0FBQUEsTUFDYjtBQUFBLE1BQ0EsUUFBUTtBQUNOLGNBQU0sa0JBQWtCO0FBQ3hCLFlBQUksWUFBWTtBQUFBLE1BQ2xCO0FBQUEsTUFDQSxVQUFVO0FBQ1IsY0FBTSxrQkFBa0I7QUFDeEIsWUFBSSxZQUFZO0FBQUEsTUFDbEI7QUFBQSxNQUNBLGVBQWU7QUFDYixlQUFPLElBQUksYUFBYTtBQUFBLE1BQzFCO0FBQUEsTUFDQSxZQUFZLFFBQWdDO0FBQzFDLFlBQUksWUFBWSxNQUFNO0FBQUEsTUFDeEI7QUFBQSxJQUNGO0FBRUEsV0FBTyxPQUFPO0FBRWQsV0FBTyxpQkFBaUIsZ0JBQWdCLE1BQU07QUFDNUMsVUFBSSxRQUFRO0FBQ1osWUFBTSxRQUFRO0FBQUEsSUFDaEIsQ0FBQztBQUFBLEVBQ0g7QUFFQSxPQUFLLFVBQVU7IiwKICAibmFtZXMiOiBbIkV2ZW50RW1pdHRlciIsICJpbXBvcnRfcGhhc2VyIiwgIlBoYXNlciIsICJFdmVudEVtaXR0ZXIiLCAiUGhhc2VyIl0KfQo=
